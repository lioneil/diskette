# Sorting per lane

**Goal:** A lane can have its own sort, picked from its menu, and Done starts with the newest finished ticket at the top.

**Architecture:** `useBoardView` holds each lane's pick, gives the sort in effect and sorts each lane after grouping. `useLaneSort` turns that into menu rows, a label and a pick, which the lane menu and a head button share. The three ways to reorder by hand read the sort of the lane.

**Tech stack:** Vue 3 single file components, Vitest, SortableJS as it is used today.

## Global constraints

- No server, API, CLI or MCP change, and no new dependency.
- No new test file (CLAUDE.md, Testing effort). An existing test changes only where its markup, copy or exports change.
- No ticket code, phase or task label in a source file, comment or commit message. Commits are a Conventional Commits subject in the imperative, with no trailer and no attribution.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`. No class, suppression or rule exception is added only to pass lint.
- The visible changes are those of the mockup, `docs/dev/in-progress/DEV-0182/mockup/index.html`, and no others. The times on its cards are a review aid and are not built.
- States to check in a real browser before hand-off: hover, focus, an open menu, both themes, 1440 px and 390 px.
- Built on the branch of the lane menu once that work is merged: it needs `LaneMenu.vue`, `useLaneMenu.js` and `focusLaneActions`.
- The copy, whole: "Sort by", "Same as the board", "Recently done", "Sorted by <sort>", "<Lane> sorted by <sort>", "<Lane> follows the board's sort", "Sort <Lane> by <rank order's name> to reorder". The rank order's name is Planning order, or Board order while sprints are off.

## Code grounding

- Create: `web/src/composables/useFolderStorage.js`: the reader and writer of one folder's entry under a storage key.
  - Reuse: it replaces `readLanes` and `saveLanes`' own storage code in `useBoardView.js`. `useDrawerCollapse.js` and `usePlanningCollapse.js` have the same code inside them and are left as they are.
- Create: `web/src/composables/useLaneSorts.js`: the lane picks and their storage, `laneSort` and `setLaneSort`, as `useDrawerCollapse.js` keeps its choices by project folder.
- Modify: `web/src/composables/useBoardView.js`: `sortOf`, and the sort moved from the whole list into each lane in `viewColumns`.
  - Reuse: `sortTickets` and `compare` stay and are called per lane.
  - Composable state: the picks are at module level in `useLaneSorts.js`, watched in a `wire` in its own detached `effectScope`.
  - Storage: `PREFERENCES.laneSorts`, saved by folder as the collapsed lanes are, through one shared reader and writer: other folders' entries are kept, and an unreadable value or a sort the lane does not offer gives the default.
  - Shared defaults: `sort` keeps its meaning, the board's sort, for `useBoardSort.js` and `BoardToolbar.vue`.
- Modify: `web/src/composables/useDoneWindow.js`: export `resolvedAt(ticket)`, the time `isRecent` parses today.
- Modify: `web/src/preferences.js`: `laneSorts: 'diskette.board.lane-sorts'`, commented "each lane's own sort, by project folder".
- Create: `web/src/composables/useLaneSort.js`: a lane's rows, label and pick.
  - Reuse: labels from `useBoardSort.js`, whose `sortItems` already swaps in Board order while sprints are off; `useAnnounce.js` for the announcement. `useBoardSort` itself does not fit because it reads and writes the one board sort.
  - Events and docs: `@param` and `@returns`.
- Create: `web/src/composables/useLaneOrder.js`: the sorts a lane offers, the shown name of the sort in effect and the sentence that refuses a reorder, shared by `useLaneSort.js` and the three ways to reorder.
- Create: `web/src/components/board/LaneSortButton.vue`: the head's icon button and its menu.
  - Props: `name` and `title`, as `LaneMenu.vue` declares them.
  - Reuse: `DropMenu` and `Button`. `SortControl.vue` does not fit: it draws its text and a chevron and steps its choice from the closed button.
  - Tier and composition: molecule, with no native element.
  - Classes: `lane-sort-button`, for the open state, and `lane-sort-button-icon`, for the accent color; nothing else in `web/src` uses the names.
  - Icons: `IconArrowUpDown` exists.
- Modify: `web/src/composables/useLaneMenu.js`: the Sort by row after Collapse lane, and its picks.
- Modify: `web/src/components/board/KanbanColumn.vue`: `LaneSortButton` after the count, while the lane is open and has its own sort; the count drawn by the shared `Badge` right after the title.
- Modify: `web/src/composables/useLaneSortable.js` (`drop`), `useCardMoveKeys.js` (`moveWithin`) and `useTicketContextMenu.js` (`items`): read `sortOf(column)` in place of `sort.field`.
- Tests: `useBoardViewRestore.test.js`, `useLaneSortable.test.js`, `useCardMoveKeys.test.js` and `useTicketContextMenu.test.js` set the board's sort on lanes with no pick, so they pass unchanged.
- Layers: web board only. `resolved` already reaches the board on each ticket, as `isRecent` reads it.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-3, AC-4, AC-18, AC-19 | VP-1, VP-5 | Tasks 1 and 2; guide steps 4, 5 and 12 |
| US-2 | AC-2, AC-5, AC-6 | VP-1, VP-2 | Tasks 1 and 2; guide steps 1 and 2 |
| US-3 | AC-8, AC-9, AC-20 | VP-3 | Task 2; guide steps 3 and 6 |
| US-4 | AC-7 | VP-1 | Tasks 1 and 2; guide step 7 |
| US-5 | AC-10, AC-11 | VP-4 | Task 1; guide step 8 and phase Manual step 3 |
| US-6 | AC-12, AC-13, AC-14, AC-15 | VP-5 | Task 3; guide steps 9 to 11 |
| US-7 | AC-16, AC-17 | VP-3 | Task 2; guide step 7 and phase Manual step 2 |

Confidence: high. Rejected: a sort stored in the config, since a sort is one person's view, and sorting inside `KanbanColumn.vue`, which would leave `viewColumns` in an order the selection and the arrow keys do not share. Untested: nothing in SortableJS changes.

## Phase 1: Lane sorts

### Task 1: Each lane's sort in the board's view

**Kind:** core (the order every lane shows)
**Breaking cases:** a done ticket with no `resolved`, or an unreadable one, must be last (targets a NaN compare, which leaves the order undefined); "Same as the board" picked on Done must survive a reload (targets a saved value that reads as no pick).

**Files:**

- Modify: `web/src/composables/useBoardView.js`, `web/src/composables/useDoneWindow.js`, `web/src/preferences.js`

**Interfaces:**

- Consumes: `columns: { name: string, hidden?: boolean, resolved?: boolean }[]`, `sort.field`.
- Produces: `laneSort(name): string | null` (the lane's own sort, its default included, or null while it follows the board), `sortOf(name): string`, `setLaneSort(name, field: string)` where `field` is a sort or `'board'`; `resolvedAt(ticket): number`, NaN when unreadable.

- [x] **Step 1: Take `resolvedAt` out of `isRecent`** and have `isRecent` call it.
- [x] **Step 2: Add the picks and the three functions.** The rule:

  ```
  pick = picks[name]
  'board'                                     -> null
  one of SORT_FIELDS                          -> pick
  'resolved' on a resolved column             -> 'resolved'
  anything else, on a resolved column         -> 'resolved'
  anything else                               -> null
  sortOf(name) = laneSort(name) ?? sort.field
  ```

- [x] **Step 3: Sort per lane.** `groupByColumn` receives the filtered tickets in rank order, and each lane's list is then sorted by `{ field: sortOf(name) }`. `compare` gains `resolved`: later times first, and an unreadable time after every readable one. Equal times return 0, so `sortTickets` keeps rank order.
- [x] **Step 4: Save and restore** beside the collapsed lanes, in the shape:

  ```
  { "/work/a": { "todo": "priority", "done": "board" } }
  ```

  Saving writes only the lanes the project has.
- [x] **Step 5: Run the board's tests,** `cd web && npx vitest run tests/useBoardView tests/useDoneWindow.test.js`. A test that expects done tickets in rank order now needs the Recently done order; change its expectation and name each one in the report.
- [x] **Step 6: Commit.** `feat(web): sort each board lane on its own`

**Covered by:** the board's existing tests and User Testing Guide steps 1, 2, 5, 7 and 8. Under the repository's Testing effort rule no new case is added, since the sort writes nothing.

### Task 2: Sort by in the menu and the head

**Kind:** peripheral (UI wiring)
**Breaking cases:** "Same as the board" picked from the head's button removes that button, so focus must go to the lane's actions button (targets focus lost to the page); a lane set to the same sort as the board still shows its button (targets a check that compares the two sorts).

**Files:**

- Create: `web/src/composables/useLaneSort.js`, `web/src/components/board/LaneSortButton.vue`
- Modify: `web/src/composables/useLaneMenu.js`, `web/src/components/board/KanbanColumn.vue`

**Interfaces:**

- Consumes: `laneSort(name)`, `setLaneSort(name, field)`; `focusLaneActions(column): Promise<void>` in `useBoardFocus.js`; `useBoardSort().sortItems`, rows of `{ key, label, checked }`.
- Produces: `useLaneSort(name, title)` returning `{ items: ComputedRef<MenuItem[]>, label: ComputedRef<string | null>, pick: (key: string) => void }`. Row keys are `sort:board`, `sort:manual`, `sort:priority`, `sort:code`, `sort:updated` and `sort:resolved`, so the lane menu can tell them from its own.

- [x] **Step 1: Write `useLaneSort`.** Each row has `role: 'menuitemradio'` and `checked`. `sort:resolved` is listed for a resolved column only. `pick` sets the sort, announces it and, when the lane now follows the board, focuses the actions button on the next tick.
- [x] **Step 2: Add Sort by to `useLaneMenu`** after `fold`: key `sort`, `IconArrowUpDown`, `submenu` the rows, `submenuLabel` "Sort <title> by". Picks that start with `sort:` go to `useLaneSort`.
- [x] **Step 3: Write `LaneSortButton.vue`:**

  ```
  DropMenu (items, role="menuitemradio", keep-open=false, aria-label="Sort <title> by", @pick)
    #trigger
      Button.lane-sort-button (icon, size="x-small", aria-haspopup="menu", aria-expanded, aria-label and title "Sorted by <label>")
        IconArrowUpDown
  ```

  Its color is `var(--accent)`. The closed button's arrow keys do nothing, so `keys` is not bound.
- [x] **Step 4: Place it in `KanbanColumn.vue`** after the count, with `v-if` on an open lane whose `label` is not null.
- [x] **Step 5: Run** `cd web && npx vitest run tests/KanbanColumn.test.js` and expect it to pass.
- [x] **Step 6: Commit.** `feat(web): pick a lane's sort from its menu`

**Covered by:** User Testing Guide steps 3 to 7.

### Task 3: Reordering follows the lane

**Kind:** core (a move writes ticket ranks)
**Breaking cases:** with the board in Priority and Todo in Planning order, a drag in Todo must write the dropped position (targets a leftover read of the board's sort); a card dropped from Todo into Done must go to the end of Done's rank (targets reading the source lane's sort).

**Files:**

- Modify: `web/src/composables/useLaneSortable.js`, `web/src/composables/useCardMoveKeys.js`, `web/src/composables/useTicketContextMenu.js`

**Interfaces:**

- Consumes: `sortOf(name): string`, `laneSort(name): string | null`, `useBoardSort().orderName`, `columnTitle(name)`.

- [x] **Step 1: Replace each `sort.field` read.** `drop` uses the lane it drops into, `e.to.dataset.column`; `moveWithin` uses `column`; the card menu uses `card.column`, and its hint takes the label of `sortOf(card.column)`.
- [x] **Step 2: Word the refusal** in the toast and the announcement: "Sort Done by Planning order to reorder" while `laneSort(column)` is not null, else today's "Switch to Planning order to reorder".
- [x] **Step 3: Search `web/src` for other reads of the board's `sort.field`** and confirm that only `useBoardSort.js` and `useBoardView.js` have one.
- [x] **Step 4: Run** `cd web && npx vitest run tests/useLaneSortable.test.js tests/useCardMoveKeys.test.js tests/useTicketContextMenu.test.js` and expect them to pass unchanged.
- [x] **Step 5: Commit.** `feat(web): reorder a lane by its own sort`

**Covered by:** the three existing tests and User Testing Guide steps 9 to 11.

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
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4 and VP-5.

##### Manual *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

1. Make the scratch project of the User Testing Guide's Setup, remove the `resolved:` line from LN-0007's ticket file, and serve the board in the foreground on port 7790. Expect Done to list LN-0006, LN-0005, LN-0007 after "Show all done".
2. Drive the User Testing Guide's Walkthrough in headless Chrome at 1440 px in both themes and at 390 px, reading the live region after each pick.
3. Set the storage key `diskette.board.lane-sorts` to `not json`, reload, and expect Done in Recently done, Todo in the board's sort, and no console error.
4. Serve with `./board serve --port 7790 --host 0.0.0.0` and open the board from another address, such as a second device or a proxy with its own source address, because the server gives its own machine write access through any address. Expect Sort by to work and a drag to do nothing.
5. Stop the server and remove `/tmp/lane-demo`.

## User Testing Guide

*Rehearsed 2026-12-22: driven once, 3 steps corrected and re-driven.*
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

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

1. Open http://localhost:7790/board in a private window. Expect Done to list LN-0006, LN-0007, LN-0005, the last one finished at the top.
2. In a second terminal finish another ticket, and expect it at the top of Done:

   ```
   cd /tmp/lane-demo
   ./board move LN-0004 done
   ```

3. Point at the arrows icon in Done's head. Expect the tooltip "Sorted by Recently done". No other lane has the icon.
4. Open Todo's menu, then Sort by. Expect "Same as the board" ticked, then Board order, Priority, Code and Recently updated.
5. Pick Priority. Expect LN-0003, LN-0002, LN-0001 in Todo, the icon in its head, and the other lanes unchanged.
6. Press the icon in Todo's head. Expect the same choices with Priority ticked. Press Escape.
7. In Done's menu pick Sort by, then Same as the board. Expect LN-0004, LN-0005, LN-0006, LN-0007, no icon in Done's head, and focus on Done's ellipsis button.
8. Reload. Expect Todo still by Priority and Done still in the board's order. Set Done back to Recently done.
9. Drag LN-0001 to the top of Todo. Expect it to return and the message "Sort Todo by Board order to reorder".
10. In Todo's menu pick Sort by, then Board order. Set the board's own sort, the last control in the bar above the lanes, to Priority. Drag LN-0003 to the top of Todo and expect it to stay there.
11. Drag LN-0002 from Todo to Done. Expect it at the top of Done.
12. Check that sorting changes no file: run the command in `/tmp/lane-demo`, change a few lane sorts, and run it again. Expect the same output:

    ```
    cd /tmp/lane-demo
    find docs/dev -name '*-ticket-*.md' | sort | xargs md5sum | md5sum
    ```

Not in this build: a drag that switches a sorted lane to Board order, which is DEV-0205.

### Cleanup

1. Stop the board with Ctrl+C, then remove the scratch project:

   ```
   rm -rf /tmp/lane-demo
   ```
