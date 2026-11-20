# Keep the picked column isolated when returning to the board from the Planning page

**Expected.** DEV-0052's spec, Decisions, "Columns in the sidebar": a column row in the sidebar on the Planning page goes to the board first and then isolates the column. When the user picks a column in the sidebar on the Planning page, the board shall open with only that column shown, whether or not it was already the one left open. The row's tooltip on the Planning page shall name that action ("Show only Review"). On the board, picking the column that is already the one left open still opens every column, with the tooltip "Show every column". The code breaks a decision the spec states, so the spec stays unchanged.

**Where.** `web/src/composables/useColumnNavigation.js` (`goTo`), and the column rows' `title` in `web/src/components/sidebar/Sidebar.vue`.

## Code grounding

Layers: web only. The server, the API, the CLI and the MCP tools keep no collapsed lanes: they are browser state in `useBoardView` (`collapsed`, saved per project folder).

- Modify: `web/src/composables/useColumnNavigation.js` (`goTo`): from the Planning page it goes to the board and isolates the column only when it is not already the one left open; on the board it keeps the toggle. A new returned function, `opensAll`, is true when picking the column opens every lane again: the view is the board and `isolated` holds for the column.
  - Reuse: `isolated` and `isolateColumn` from `useBoardView` (`web/src/composables/useBoardView.js`), and `view` from `useCurrentView`, already destructured in this composable. No new state.
  - Events and docs: the composable's `@returns` gains `opensAll: (name: string) => boolean` and a sentence for it; the comment above `goTo` is reworded to the new rule.
  - Composable state: none added; `useBoardView` keeps the shared `collapsed` set.
  - Tests: `web/tests/useColumnNavigation.test.js` (extend), bug.
- Modify: `web/src/components/sidebar/Sidebar.vue`: the column row's `title` reads `opensAll` in place of `isolated`, so the isolated row on the Planning page reads "Show only Review". Its `active` binding keeps reading `isolated`, so the row still marks the lane left open.
  - Tier and composition: container; no element, prop or class added. Classes: none. Icons: none. Storage: none.
  - Shared defaults: `useColumnNavigation` has one caller, `Sidebar.vue`.
- Test: `web/tests/useColumnNavigation.test.js`: the regression tests under Verification.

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

## Fix

- `goTo`: on the Planning page, it pushes `/board` and calls `isolateColumn` only when `isolated` is false for the column; on the board, it calls `isolateColumn` as today. The scroll and `closeSheet` run in both cases.
- `opensAll`: returned beside `isolated`:

  ```js
  const opensAll = (name) => view.value === 'board' && isolated(name);
  ```

- `Sidebar.vue`: the column row's `title`:

  ```vue
  :title="opensAll(c.name) ? 'Show every column' : `Show only ${columnTitle(c.name)}`"
  ```

## Verification

- [ ] Failing test first: the cases below join the `jumping to a column` block, each starting from an empty `collapsed` set, and run with:

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/useColumnNavigation.test.js
  ```

  - `keeps an isolated column isolated when picked from the Planning page`: `todo` isolated, the route at `/planning`, then `goTo` on `todo`: `todo` is still isolated and `done` is still collapsed. Record Failure seen.
  - `isolates a column picked from the Planning page`: nothing collapsed, the route at `/planning`, then `goTo` on `todo`: `todo` is isolated.
  - `opens every column when the isolated one is picked on the board`: `todo` isolated, the route at `/board`, then `goTo` on `todo`: nothing is collapsed.
  - `tells whether picking a column opens every lane`: `opensAll` is true on `/board` for the isolated column, false on `/planning` for it, and false on `/board` for a column that is not isolated. Record Failure seen for the `/planning` case.
- [ ] Repro: the ticket's steps to reproduce, run again in Chrome on a scratch project: the board opens with Review still isolated, and the Review row's tooltip on the Planning page reads "Show only Review".
- [ ] Happy path still works: on the board, picking the isolated column opens every column with the tooltip "Show every column"; picking another column isolates it; at 390 px the sidebar sheet closes after the pick.
- [ ] Regression test passes:

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run
  npm run lint
  npm run lint:rules
  npm run build
  ```

## User Testing Guide

*Unrehearsed.*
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
6. Narrow the window to 390 px, open the sidebar sheet, pick Planning, open the sheet again and pick Backlog: the sheet closes and the board shows only the Backlog lane.

### Cleanup

1. Stop the server with Ctrl+C and run:

   ```
   rm -rf /tmp/isolate-review
   ```
