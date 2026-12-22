# Give each board lane a context menu

**Goal:** Each board lane has a menu, opened by a button, a right click or the keyboard, that collapses lanes and adds a ticket.

**Architecture:** `useLaneMenu` builds the rows and runs a pick through the lane functions `useBoardView` already has. `LaneMenu.vue` composes `DropMenu` and `OverflowButton`, and `KanbanColumn.vue` opens it with `useContextMenu`, as `SprintGroup.vue` does for a sprint.

**Tech stack:** Vue 3 single file components, Vitest, the board's own containers.

## Global constraints

- No server, API, CLI or MCP change, and no new dependency.
- No new test file (CLAUDE.md, Testing effort). An existing test changes only where its markup, copy or exports change.
- No ticket code, phase or task label in a source file, comment or commit message. Commits are a Conventional Commits subject in the imperative, with no trailer and no attribution.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`. No class, suppression or rule exception is added only to pass lint.
- The visible changes are those of the mockup, `docs/dev/in-progress/DEV-0182/mockup/index.html`, and no others. The times on its cards are a review aid and are not built.
- States to check in a real browser before hand-off: hover, focus, an open menu, both themes, 1440 px and 390 px.

## Code grounding

- Create: `web/src/composables/useLaneScroll.js`: the scroll to a lane once the others have collapsed.
- Create: `web/src/composables/useLaneMenu.js`: the lane menu's rows and picks.
  - Reuse: mirrors `useSprintMenu` in `useSprintMenu.js`. It calls `isolated`, `isolateColumn`, `toggleColumn` and `collapsed` of `useBoardView.js`, `open(column)` of `useNewTicketModal.js` (as `KanbanColumn.vue` does), `canWrite` of `useMeta.js` and `announce` of `useAnnounce.js`. A new composable is needed because no menu acts on a lane.
  - Events and docs: `@param` and `@returns`.
  - Composable state: none of its own.
  - Tests: none; the rows are a short list. `useBoardViewLanes.test.js` covers saving the collapsed lanes; no test calls `isolated` or `isolateColumn` once the sidebar list's tests go, and Testing effort asks for none.
- Create: `web/src/components/board/LaneMenu.vue`: the lane's `DropMenu` and its button.
  - Props: `name` (the lane's column name) and `title` (its shown title). No factory in `web/src/props/` declares these. Whether the lane is collapsed comes from `useLaneMenu`, which reads it from `useBoardView`.
  - Reuse: `OverflowButton.vue` for the button and `DropMenu.vue` for the menu, as in `SprintGroup.vue`'s `#actions`; `useDropMenuHandle` for what it exposes, as `EpicsMenu.vue` uses it; `useComponentElement` for the button's element.
  - Tier and composition: molecule made of a container and a control, with no native element.
  - Classes: none.
  - Events and docs: no emits; JSDoc on each prop. It exposes `show(el, from, at)` and `button`.
- Create: `web/src/components/icons/IconFoldHorizontal.vue` and `IconUnfoldHorizontal.vue`.
  - Icons: neither exists in `web/src/components/icons/`. Lucide `fold-horizontal` and `unfold-horizontal`, in the format of `IconColumns3.vue`.
- Modify: `web/src/components/board/KanbanColumn.vue`: mount `LaneMenu` after the collapse button, and bind the gestures.
  - Reuse: `useContextMenu(menu, anchor)` in `useContextMenu.js`.
  - Classes: none added.
- Modify: `web/src/composables/useContextMenu.js`: an optional `ignore` selector, so the lane leaves a card's right click to the card.
  - Shared defaults: the other callers pass two arguments and behave as before.
- Modify: `web/src/composables/useBoardFocus.js`: add `focusLaneActions(column)`.
  - Reuse: `focusToggle` in the same file, whose lookup it shares.
- Modify: `web/src/composables/useShortcutTable.js:32`: the Menu key row's label.
- Rename: `web/src/composables/useColumnNavigation.js` to `useBoardCount.js`, keeping `total` only.
- Modify: `web/src/components/sidebar/NavRow.vue`: remove the `href` anchor row, which only `SidebarColumns.vue` used.
  - Shared defaults: `Sidebar.vue` reads `total`; `SidebarColumns.vue` is the only reader of the rest, and nothing mounts it.
- Delete: `web/src/components/sidebar/SidebarColumns.vue`, `web/tests/SidebarColumns.test.js`.
- Test: `web/tests/useColumnNavigation.test.js`, `web/tests/useShortcutTable.test.js`: follow the changed exports and label.
- Layers: web board only. Collapsing is a browser view, and New ticket already has `diskette new --column`, the MCP create tool and `POST /api/v1/tickets`.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-5 | VP-1, VP-2 | Tasks 1 and 2; guide step 2 |
| US-2 | AC-2, AC-3 | VP-1 | Task 2; guide steps 3 and 4 |
| US-3 | AC-4, AC-12, AC-13, AC-16 | VP-1, VP-2, VP-4 | Tasks 1, 2 and 3; guide steps 5 and 10 |
| US-4 | AC-6, AC-7, AC-8, AC-9, AC-14, AC-17, AC-18 | VP-2 | Task 1; guide steps 6 to 8 |
| US-5 | AC-10 | VP-3 | Task 1; guide step 9 |
| US-6 | AC-11 | VP-3 | Task 1; phase Manual step 4 |
| US-7 | AC-15 | VP-4 | Task 2; guide step 11 |

Confidence: high. Every part mirrors one that ships today. Untested: focus after a pick that removes the button from the page, which Task 1 handles with a next tick focus.

## Phase 1: The lane menu

### Task 1: Rows, picks and icons

**Kind:** peripheral (menu rows over functions that exist)
**Breaking cases:** Collapse other lanes picked on a lane that is itself collapsed must open that lane (targets a pick that only collapses the rest); Collapse lane must leave focus on the Expand button (targets focus lost with the removed button).

**Files:**

- Create: `web/src/composables/useLaneMenu.js`, `web/src/components/icons/IconFoldHorizontal.vue`, `web/src/components/icons/IconUnfoldHorizontal.vue`
- Modify: `web/src/composables/useBoardFocus.js`

**Interfaces:**

- Consumes: `isolated(name): boolean`, `isolateColumn(name)`, `toggleColumn(name)`, `collapsed: Set<string>`; `focusToggle(column): Promise<void>`; `useNewTicketModal().open(column)`.
- Produces: `useLaneMenu(name, title)`, both `MaybeRefOrGetter<string>`, returning `{ items: ComputedRef<MenuItem[]>, pick: (key: string) => void }`; `focusLaneActions(column): Promise<void>`, which focuses `[data-lane-actions]` in the lane.

- [x] **Step 1: Write the two icons** with these paths:

  ```
  fold-horizontal:   M2 12h6 | M22 12h-6 | M12 2v2 | M12 8v2 | M12 14v2 | M12 20v2 | m19 9-3 3 3 3 | m5 15 3-3-3-3
  unfold-horizontal: M16 12h6 | M8 12H2 | M12 2v2 | M12 8v2 | M12 14v2 | M12 20v2 | m19 15 3-3-3-3 | m5 9-3 3 3 3
  ```

- [x] **Step 2: Write `useLaneMenu`.** The rows, in order:

  ```
  others     Collapse other lanes (IconFoldHorizontal), or Show every lane (IconUnfoldHorizontal) while isolated(name)
  fold       Collapse lane, or Expand lane while collapsed (IconChevronsLeftRight)
  separator  writer only
  new        New ticket (IconPlus), writer only
  ```

  `pick` runs on `nextTick`, because `DropMenu` returns focus to its opener right after the pick. `others` calls `isolateColumn`, announces "Showing only <title>" or "Showing every lane", and scrolls `#col-<name>` to the board's left edge with `scrollIntoView({ inline: 'start', block: 'nearest' })` when the lane now stands alone. `others` and `fold` then call `focusToggle` when the lane is collapsed and `focusLaneActions` when it is open. `new` opens the modal.

- [x] **Step 3: Commit.** `feat(web): add the lane menu's actions`

**Covered by:** User Testing Guide steps 6 to 9.

### Task 2: The menu on the lane

**Kind:** peripheral (UI wiring)
**Breaking cases:** a right click on a card must open one menu, the card's (targets the event reaching the lane from `KanbanCard.vue`, which does not stop it); a right click on a collapsed lane must open the menu while its button is absent (targets a null anchor).

**Files:**

- Create: `web/src/components/board/LaneMenu.vue`
- Modify: `web/src/components/board/KanbanColumn.vue`

**Interfaces:**

- Consumes: `useLaneMenu(name, title)` returning `{ items, pick }`; `useContextMenu(menu, anchor)` returning `{ onContextmenu, onKeydown }`, which calls `menu.show(anchor, from, at)`.
- Produces: `LaneMenu` with props `name`, `title`, `collapsed`, exposing `show` and `button`.

- [x] **Step 1: Write `LaneMenu.vue`:**

  ```
  DropMenu (items, role="menuitem", keep-open=false, aria-label="Lane actions for <title>", @pick)
    #trigger
      OverflowButton (v-if not collapsed, size="x-small", aria-label="Lane actions for <title>", title="Lane actions", data-lane-actions)
  ```

- [x] **Step 2: Wire `KanbanColumn.vue`.** `LaneMenu` follows the collapse button in `CardHeader`. The anchor given to `useContextMenu` is the menu's button, or the collapse button while the lane is collapsed. The `Card` root binds `contextmenu` through a handler that returns when `e.target.closest('[data-card]')` matches; `CardHeader` binds `keydown`.
- [x] **Step 3: Run the lane's test,** `cd web && npx vitest run tests/KanbanColumn.test.js`, and expect it to pass.
- [x] **Step 4: Commit.** `feat(web): give each board lane a context menu`

**Covered by:** User Testing Guide steps 2 to 5 and 11.

### Task 3: Shortcut row and dead code

**Kind:** peripheral (copy and removal)
**Breaking cases:** N/A: a label edit and the removal of unmounted code.

**Files:**

- Modify: `web/src/composables/useShortcutTable.js`, `web/src/composables/useColumnNavigation.js`, `web/tests/useShortcutTable.test.js`, `web/tests/useColumnNavigation.test.js`
- Delete: `web/src/components/sidebar/SidebarColumns.vue`, `web/tests/SidebarColumns.test.js`

**Interfaces:**

- Produces: `useColumnNavigation(): { total: ComputedRef<number> }`.

- [x] **Step 1:** Change the row's label to "Open the focused card's or lane's menu", and the label the test looks up.
- [x] **Step 2:** Delete the two sidebar files. Reduce `useColumnNavigation` to `total` with its docs and imports, drop the "jumping to a column" tests, and keep the counting tests on `total`. Search `web/src` for each removed name before removing it.
- [x] **Step 3:** Run `cd web && npx vitest run tests/useShortcutTable.test.js tests/useColumnNavigation.test.js tests/Sidebar.test.js` and expect them to pass.
- [x] **Step 4: Commit.** `refactor(web): remove the unmounted sidebar column list`

### Testing

- [x] **Unit** · the full checks pass after the user signs off:

  ```
  cd web
  npm run lint
  npm run lint:rules
  npm test
  npm run build
  ```

- [x] **Feature** · N/A: no server or API change.
- [x] **Verification** · Spec VP-1, VP-2, VP-3 and VP-4.

##### Manual *(covers VP-1, VP-2, VP-3, VP-4)*

1. Make the scratch project of the User Testing Guide's Setup and serve it in the foreground on port 7790.
2. Drive the User Testing Guide's Walkthrough in headless Chrome at 1440 px in both themes.
3. Repeat at 390 px, and expect `document.documentElement.scrollWidth` to equal the window's width.
4. Serve with `./board serve --port 7790 --host 0.0.0.0` and open the board from another address, such as a second device or a proxy with its own source address, because the server gives its own machine write access through any address. Expect a menu with only the two collapse rows.
5. Stop the server and remove `/tmp/lane-demo`.

## User Testing Guide

*Rehearsed 2026-12-22: driven once, 2 steps corrected and re-driven.*
*Needs you: Setup step 2, the board in your own terminal.*

### Setup

1. Build the branch and make a scratch project, from the repository root (already run at hand-off; the folder can be deleted and made again):

   ```
   make build
   rm -rf /tmp/lane-demo
   mkdir /tmp/lane-demo
   cp diskette /tmp/lane-demo/board
   cd /tmp/lane-demo
   ./board init --key LN --name Lanes
   ./board sprint off
   ./board new "Toast covers the footer" --column todo --priority Trivial
   ./board new "Split the board store" --column todo --priority Low
   ./board new "Drawer loses focus on save" --column todo --priority Critical
   ./board new "Sprint dates wrong" --column in-progress --priority High
   ./board new "Document the shortcuts" --priority Low
   ./board new "Archive loses the epic link" --priority High
   ./board new "Upgrade the test runner"
   ./board move LN-0005 done
   sleep 1
   ./board move LN-0007 done
   sleep 1
   ./board move LN-0006 done
   ```

2. Start the board in a terminal of your own, and stop it with Ctrl+C when done:

   ```
   cd /tmp/lane-demo
   ./board serve --port 7790
   ```

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4)*

1. Open http://localhost:7790/board.
2. Press the ellipsis button at the right end of Todo's head. Expect Collapse other lanes, Collapse lane, a line and New ticket.
3. Press Escape, then right-click Todo's head. Expect the same menu at the pointer.
4. Right-click the card LN-0001. Expect the card's menu alone.
5. Press Escape. Focus is on the card, so press Shift+Tab until Todo's collapse button has it, then press Shift+F10. Expect the lane's menu. Press Escape and expect focus back on the collapse button. Do the same on New ticket at Todo's foot.
6. In Todo's menu pick Collapse other lanes. Expect Todo open, every other lane collapsed, and focus on Todo's ellipsis button.
7. Right-click the collapsed Done lane and pick Expand lane. Expect Done to open.
8. Pick Collapse other lanes in Todo's menu, open it again and expect Show every lane as its first row. Pick it and expect every lane open.
9. In In Progress's menu pick New ticket. Expect the New ticket modal with In Progress chosen. Close it.
10. Press ? and expect "Open the focused card's or lane's menu" in the list.
11. Narrow the window to 390 px and open a lane's menu. Expect a sheet from the bottom of the window.
12. Not in this build: sorting a lane from this menu, which is the next ticket.

### Cleanup

1. Stop the board with Ctrl+C, then remove the scratch project:

   ```
   rm -rf /tmp/lane-demo
   ```
