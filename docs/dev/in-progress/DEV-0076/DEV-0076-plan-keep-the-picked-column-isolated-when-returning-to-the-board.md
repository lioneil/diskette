# Keep the picked column isolated when returning to the board from the Planning page

**Expected.** DEV-0052's spec, Decisions, "Columns in the sidebar", amended on 2026-11-20 by this bug: when the user picks a column in the sidebar on the Planning page, the board shall open with only that column shown, whether or not it was already the one left open, and the row's tooltip there shall read "Show only Review". When a route guard keeps the Planning page open (the drawer's Discard confirm answered with Keep editing), the lanes shall stay as they were. On the board, picking the column that is already the one left open still opens every column, with the tooltip "Show every column". The code broke the isolation the decision states; the decision was silent on the tooltip and on a cancelled leave, so it gained both.

**Where.** `web/src/composables/useColumnNavigation.js` (`goTo`), and the column rows' `title` in `web/src/components/sidebar/Sidebar.vue`.

## Code grounding

Layers: web only. The server, the API, the CLI and the MCP tools keep no collapsed lanes: they are browser state in `useBoardView` (`collapsed`, saved per project folder).

- Modify: `web/src/composables/useColumnNavigation.js` (`goTo`, new `isOpeningAll`): `isOpeningAll` is true when picking the column opens every lane again, which is only on the board for the column left open. `goTo` reads it once, before the push changes the view, and calls the toggling `isolateColumn` unless the column is already isolated and the pick keeps it so. From the Planning page it returns before touching the lanes when the push resolves with a navigation failure.
  - Reuse: `isolated` and `isolateColumn` from `useBoardView` (`web/src/composables/useBoardView.js`), and `view` from `useCurrentView`, already destructured in this composable. vue-router's `router.push` resolves with a `NavigationFailure` when a guard cancels the leave (`useEditGuard`'s `onBeforeRouteLeave`, `web/src/composables/useEditGuard.js`). No new state.
  - Events and docs: the composable's `@returns` gains `isOpeningAll: (name: string) => boolean` and a sentence for it; the comments give the reason for the rule.
  - Composable state: none added; `useBoardView` keeps the shared `collapsed` set.
  - Tests: `web/tests/useColumnNavigation.test.js` (extend), bug. Its route mock becomes reactive and its `push` mock navigates, as `web/tests/usePlanningNavigation.test.js` mocks the route, so a test sees the view change after the push.
- Modify: `web/src/components/sidebar/Sidebar.vue`: the column row's `title` reads `isOpeningAll` in place of `isolated`, so the isolated row on the Planning page reads "Show only Review". Its `active` binding keeps reading `isolated`, so the row still marks the lane left open.
  - Tier and composition: container; no element, prop or class added. Classes: none. Icons: none. Storage: none.
  - Shared defaults: `useColumnNavigation` has one caller, `Sidebar.vue`.
  - Tests: new `web/tests/Sidebar.test.js`, bug: the title binding on `/board` and on `/planning`, mounted as `web/tests/KanbanCard.test.js` mounts a component with `createApp`.
- Test: `web/tests/useColumnNavigation.test.js` and `web/tests/Sidebar.test.js`: the regression tests under Verification.

## Root cause

`goTo` sends the Planning page to the board and then calls `isolateColumn`, which toggles:

```js
const goTo = async (name) => {
  if (view.value === 'planning') await router.push('/board');
  isolateColumn(name);
  ...
};
```

```js
const isolateColumn = (name) => {
  const open = isolated(name);
  collapsed.clear();
  if (!open) for (const n of shownNames()) if (n !== name) collapsed.add(n);
};
```

The collapsed lanes live in `useBoardView`'s module-level `collapsed` set, which the Planning page keeps. With Review already the only open lane, `isolated` is true for it, so `isolateColumn` clears the set and the board opens with every column. The toggle is right on the board, where the lanes are in view; from the Planning page the user cannot see them and picks the column to reach it. The row's `title` reads `isolated` the same way, so on the Planning page the isolated row offers "Show every column".

`goTo` also ignores the result of `router.push`. With an unsaved edit in the drawer at `/planning/<code>`, `useEditGuard` asks the Discard confirm, and Keep editing cancels the leave: the push resolves with a navigation failure, the page stays, and `goTo` still changes the lanes and saves them to browser storage.

## Fix

- `isOpeningAll`: returned beside `isolated`:

  ```js
  const isOpeningAll = (name) => view.value === 'board' && isolated(name);
  ```

- `goTo`: reads `isOpeningAll` and `isolated` for the column before the push; on the Planning page, pushes `/board` and returns when the push resolves with a failure; then calls `isolateColumn` unless the column is isolated and the pick is not opening every lane. The scroll and `closeSheet` run after it as today.
- `Sidebar.vue`: the column row's `title`:

  ```vue
  :title="isOpeningAll(c.name) ? 'Show every column' : `Show only ${columnTitle(c.name)}`"
  ```

## Verification

- [x] Failing test first: the cases below join the `jumping to a column` block, each starting from an empty `collapsed` set with the route mock reactive and its `push` navigating, and run with:

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/useColumnNavigation.test.js tests/Sidebar.test.js
  ```

  - `keeps an isolated column isolated when picked from the Planning page`: `todo` isolated, the route at `/planning`, then `goTo` on `todo`: `todo` is still isolated and `done` is still collapsed. Record Failure seen, and show that it fails when `goTo` reads `isOpeningAll` after the push.
  - `isolates a column picked from the Planning page`: nothing collapsed, the route at `/planning`, then `goTo` on `todo`: `todo` is isolated.
  - `opens every column when the isolated one is picked on the board`: `todo` isolated, the route at `/board`, then `goTo` on `todo`: nothing is collapsed.
  - `tells whether picking a column opens every lane`: `isOpeningAll` is true on `/board` for the isolated column, false on `/planning` for it, and false on `/board` for a column that is not isolated. Record Failure seen for the `/planning` case.
  - `leaves the lanes as they were when a guard keeps the Planning page`: nothing collapsed, the route at `/planning`, `push` resolving with a failure and leaving the route: nothing is collapsed and the route is still `/planning`. Record Failure seen.
  - In `web/tests/Sidebar.test.js`: with `todo` isolated, the Todo row's `title` is "Show every column" on `/board` and "Show only Todo" on `/planning`. Record Failure seen with the binding reading `isolated`.
  - Failure seen: keeps an isolated column isolated when picked from the Planning page: `expect(isolated('todo')).toBe(true)` (expected false to be true), before the fix. Now passes.
  - Failure seen: tells whether picking a column opens every lane: `expect(useColumnNavigation().opensAll('todo')).toBe(false)` (expected true to be false), with the function stubbed as `isolated` alone. Now passes under its new name.
  - Failure seen (review fixes): keeps an isolated column isolated when picked from the Planning page, with the reactive route and a navigating `push`, fails at `expect(isolated('todo')).toBe(true)` (expected false to be true) when `goTo` decides the toggle after the push; the earlier plain route mock let that mutant pass.
  - Failure seen (review fixes): leaves the lanes as they were when a guard keeps the Planning page: `expect(useBoardView().collapsed.size).toBe(0)` (expected 1 to be +0), before the guard check. Now passes.
  - Failure seen (review fixes): offers to show only the column on the Planning page, in `web/tests/Sidebar.test.js`: `expect(todoTitle()).toBe('Show only Todo')` (expected 'Show every column' to be 'Show only Todo'), with the binding reading `isolated`. Now passes.
- [ ] Repro: the ticket's steps to reproduce, run again in Chrome on a scratch project: the board opens with Review still isolated, and the Review row's tooltip on the Planning page reads "Show only Review".
- [ ] Happy path still works: on the board, picking the isolated column opens every column with the tooltip "Show every column"; picking another column isolates it; at 390 px the sidebar sheet closes after the pick.
- [x] Regression test passes:

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run
  npm run lint
  npm run lint:rules
  npm run build
  ```
  - at 34e36c0: vitest 164 files, 1619 tests passed; `npm run lint`, `npm run lint:rules` (247 pass, 0 fail) and `npm run build` exit 0.

## User Testing Guide

*Rehearsed 2026-11-20: steps 1 to 6 driven once at 973c65d, 0 steps broke; step 6 reworded to name the Toggle sidebar button. Step 7 added after the review; not yet driven.*
*Needs you: nothing.*

### Setup

1. Build the branch:

   ```
   cd /storage/development/lioneil/diskette
   make build
   ```

2. Make a scratch project with a ticket in Backlog and one in Review:

   ```
   rm -rf /tmp/isolate-review
   mkdir /tmp/isolate-review
   cd /tmp/isolate-review
   git init -q
   D=/storage/development/lioneil/diskette/diskette
   $D init --key ISO --name Isolate
   $D new "First"
   $D new "Second"
   $D move ISO-0002 review
   ```

3. Run the board in the foreground (Ctrl+C stops it):

   ```
   $D serve --port 7759
   ```

### Walkthrough

1. Open http://localhost:7759/board at 1440 px and pick Review in the sidebar's Columns list: only the Review lane is open. Hover the Review row: the tooltip reads "Show every column".
2. Pick Planning in the sidebar, then hover the Review row: the tooltip reads "Show only Review".
3. Pick Review: the board opens with only the Review lane open.
4. Pick Review again: every lane opens.
5. Pick Planning, then pick Backlog: the board opens with only the Backlog lane open.
6. Narrow the window to 390 px, open the sidebar sheet with the Toggle sidebar button at the top left, pick Planning, open the sheet again and pick Backlog: the sheet closes and the board shows only the Backlog lane.
7. Widen the window to 1440 px and pick Planning. Open First from its row, click its title in the drawer and type a few letters without saving. Pick Review in the sidebar: the Discard confirm opens. Choose Keep editing: the Planning page stays, with the drawer open and the edit kept. Then pick Board in the sidebar and choose Discard: the board shows only the Backlog lane, as step 6 left it.

### Cleanup

1. Stop the server with Ctrl+C and run:

   ```
   rm -rf /tmp/isolate-review
   ```
