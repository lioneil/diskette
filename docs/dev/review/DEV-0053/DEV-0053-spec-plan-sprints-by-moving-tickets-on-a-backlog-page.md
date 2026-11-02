# Move tickets between sprints and the backlog on the Planning page

**Code:** DEV-0053 · **Date:** 2026-11-02 · **Ticket:** [DEV-0053-ticket-plan-sprints-by-moving-tickets-on-a-backlog-page.md](DEV-0053-ticket-plan-sprints-by-moving-tickets-on-a-backlog-page.md)

## Summary

A writer moves tickets between the groups of the Planning page (the active sprint, each planned sprint and the Backlog) by dragging a row, with Alt+Up and Alt+Down, or from a ⋯ row menu whose "Move to sprint" opens a submenu. A reorder happens within the tickets of the ticket's own column in its group. Each group heading shows its ticket count and point total, which change as tickets move, and the headings of the source and target groups show the totals a drag would produce. The query language gains `sprint=none`, which the Backlog group's rows match in `diskette list`, `ticket_search` and `GET /api/v1/tickets?q=`. The writes use routes that exist: `PATCH /api/v1/tickets/{code}` with `sprint` for a move between groups and `POST /api/v1/tickets/{code}/move` with `position` for the order. Go changes only `sprint=none`.

## Decisions

From the ticket and the approved mockup (`progress/mockup/index.html`), decided on 2026-11-02:

- The row menu has a real submenu. "Move to sprint ›" opens a second panel beside the menu. Right, Enter or a click opens it, and Left or Escape closes it back to the menu item. At desktop width, pointing at the item opens it after about 100 ms with focus staying on the item, pointing at another item closes it after about 200 ms unless the pointer reaches the submenu first, and it opens to the right, or to the left when the window has no room. On a phone the bottom sheet's content is replaced by the submenu, with a back row "‹ Move to sprint" at its top. `DropMenu` has no submenu today, so the build adds one.
- A group lists its rows by column in workflow order (the board's column order), then by lane order. A reorder moves a ticket only among the tickets of its own column in that group, in the lane order the board shows.
- Moving into or out of the active sprint asks for no confirmation. The toast names the active sprint and its new total.
- The row stops being one `Button`. It becomes a container holding the row button and a ⋯ button, since a button cannot hold another. DEV-0082 later adds cell buttons to that container.
- The estimate stays 8 points.

Choices this spec makes where the code and the ticket leave room:

- **Data.** The page adds no server call. Rows read the board's tickets (`useBoard().tickets`), which the server lists in workflow column order, then lane order, then code. Each ticket has its `hash`, which a move sends as `expected_hash`.
- **Row order.** `usePlanningGroups.rowsFor` keeps the order of the board's array and sorts it stably by the column's index in `useBoard().columns`, replacing DEV-0052's order by code. The Backlog's rows are the open tickets with no sprint in that order. The lane of a column (`lane(column)`) is every ticket of that column on the board, in array order, whichever group it is in. A lane position is global to the column, so a group's rows of one column appear in the same relative order as in the lane.
- **Where a moved ticket appears.** A ticket keeps its column when its sprint changes, so it appears inside its column's run of rows in the target group. A drop or a key that names a place inside the target's run for that column puts it there. A target group with no ticket of that column gets the ticket in that column's place, and its lane position does not change.
- **Lane position for a move.** For a neighbor ticket of the same column in the target group, the position is `dropPosition(lane(column), code, { after, before })` from `useDropPosition`, the function the board's drag uses. With no neighbor of that column in the target, no position is sent. A move between groups is two writes in order: the sprint change (`PATCH`, which returns the new hash), then the reorder (`POST .../move` in the ticket's own column, quiet). `useTicketWrites` runs a ticket's writes in the order made.
- **Drop targets.** Only the active sprint, the planned sprints and the Backlog are drop targets and only when expanded. A closed sprint's rows have no handle, no drag and no move items, and no ticket can be dropped on them, because the server refuses to put a ticket in or take one out of a closed sprint. A collapsed group takes no drop: the writer expands it first or uses the menu.
- **Done tickets and the Backlog.** A ticket in a resolved column can be moved to the Backlog by drag, Alt+Up or Alt+Down and the Move to sprint submenu, so a mistaken move can be reverted (decided 2026-11-02). The Backlog lists open tickets only, so the row leaves the page and the source sprint's tally drops. The move toasts "Moved DEV-0058 to the backlog. Done tickets are not listed there." with an **Undo** button, and the announcement is "DEV-0058 moved to the backlog. Done tickets are not listed there. Undo is in the notification." Undo puts the ticket back in the sprint it came from, with a sprint write that sends the ticket's new hash. A 409 on Undo shows the existing conflict toast.
- **Toast action.** `toast(message, kind, { action: { label, run } })` in `web/src/composables/useToast.js`. `web/src/components/controls/Toaster.vue` draws the action as a small ghost button after the message, in the accent color, weight 600. A toast with an action stays 8 seconds and others keep 2.6 seconds, and its timer waits while the pointer is over the toast or focus is inside it. Pressing the action runs it and dismisses the toast. The button is reached by Tab and named by its label. The approved mockup shows it: the overlay "Done ticket to the backlog" in `progress/mockup/index.html`.
- **Reorder keys at a column edge.** Alt+Up on a ticket that is first among its column's tickets in the group, but not the first row of the group, does nothing and announces "DEV-0035 is first among In progress tickets in SPRINT-0003". Alt+Down is the same at the last. Only the first row of the group moves into the previous group (the end of its column's run there) and only the last row of the group moves into the next group (the start of its column's run there), as the ticket's fourth criterion says. The first group has no previous group and the last has no next group, so the key does nothing there and announces the edge. The groups in page order are the active sprint, the planned sprints by code, then the Backlog, skipping collapsed groups and closed sprints.
- **Move to the top and bottom of its group.** These menu items move the ticket to the first or last place among its column's tickets in the group. They are disabled, with a hint, when it is already there.
- **Toasts and announcements.** A move between two groups that are not the active sprint toasts "Moved DEV-0042 to SPRINT-0003" or "Moved DEV-0042 to the backlog". A move into the active sprint toasts "Added DEV-0042 to the active sprint SPRINT-0002, now 24 points" and a move out of it, to any group, toasts "Removed DEV-0042 from the active sprint SPRINT-0002, now 19 points", each with the active sprint's new point total. The announcement is "DEV-0042 moved to SPRINT-0003, which now has 5 tickets and 18 points" with the receiving group's new tally, "DEV-0042 moved to the backlog, which now has 4 tickets and 9 points" for the Backlog, and "DEV-0042 moved to position 2 of 4 in In progress in SPRINT-0003" for a reorder. A refused move announces and toasts the reason. A reorder picked from the row menu (Move to the top or bottom of its group) toasts "Moved DEV-0042 to the top of SPRINT-0003" or "Moved DEV-0042 to the bottom of the backlog". A done ticket moved to the Backlog toasts the Undo wording of the previous bullet.
- **Conflict.** A move between groups is saved with the ticket's hash, through `useTicketWrites.saveEdit`, which hands a 409 back without a retry. The row goes back, the ticket is fetched and put on its row, and a toast reads "DEV-0042 changed elsewhere. Its row is up to date; move it again." The reorder write sends no hash, so it has no 409.
- **Live updates held.** `useLiveUpdates.hold` is called when a drag starts and `release` after the save is answered, as `useLaneSortable` does, so the board's reload cannot replace rows under SortableJS.
- **Row structure.** `PlanningRow` renders a container (`dk-planning-row`) holding the row button (`dk-planning-row-button`, a `Button` with `data-row`, `data-list` and the existing click) and a ⋯ button (`dk-planning-row-actions`, `aria-label="Actions for DEV-0042"`, `aria-haspopup="menu"`, `aria-expanded`). The container is a flex row with a 2 px gap, a hover background, and the row button takes the remaining width. The ⋯ button has the `ghost sm icon-only` Gesso classes, a 4 px right margin, and is hidden (opacity 0) until the container is hovered, has focus within, the menu is open or the row is the focus ring row. On a phone it is always shown, 40 px by 40 px. The ⋯ button of the roving row takes Tab (`tabindex` 0) and the others do not (-1). The row button keeps the grid of DEV-0052 (`grip glyph code title status priority assignee points`). A source row while dragging is at 40 percent opacity.
- **Row menu.** One `PlanningRowMenu` component, mounted once by `PlanningView` on `DropMenu`, serves every row. A right click on a row's container, the Menu key or Shift+F10 on the row button, or a press of the ⋯ button opens it for that row (`useContextMenu`). For a writer on an open or planned group's row it holds, in order: Open (`IconExternalLink`), Move to sprint (`IconTimer`, a chevron, a submenu), Move to the top of its group and Move to the bottom of its group (`IconArrowUpDown`), a separator, and Copy link (`IconLink`). A reader, and any row of a closed sprint, gets Open and Copy link. The submenu lists the active sprint (with an Active badge), each planned sprint by code, a separator and Backlog, the ticket's current group ticked at the right end (a radio row). Picking an item closes the menu and returns focus to the moved row in its new place.
- **Submenu in `DropMenu`.** An item with a `submenu` array of items shows a chevron at its right end and `aria-haspopup="menu"` with `aria-expanded`. Click, Right or Enter opens its panel beside the menu, and at desktop width so does pointing at the item for about 100 ms, with focus moving to the hovered item and staying in the main panel (Right or Enter then moves it into the panel). Pointing at another item of the main panel closes an open panel after about 200 ms, and reaching the panel before that cancels the close. A phone has no hover. The timers are cleared when the menu closes and on unmount. The panel opens beside the menu, its top level with the item, to the right when `pr.right + 4 + width` fits the window less 8 px, otherwise to the left, clamped to the window vertically. The panel is a `role="menu"` with an `aria-label` from the item (`submenu-label`, "Move DEV-0042 to"). Up, Down, Home and End move inside it, Left or Escape closes it and returns focus to the parent item, and Escape with no submenu open closes the menu as before. A mousedown inside either panel is not an outside click. A pick in the submenu emits the same `pick` event with the child's key and closes both panels. On a phone the submenu replaces the sheet's items under a first row "‹ Move to sprint" (`IconChevronLeft`, role `menuitem`) that returns to the menu with focus on the parent item. `DropMenu` also gains an item `{ separator: true }` (a `role="separator"` line that the arrows skip) and a `badge` text on an item, both of which the mockup draws. Two icons are new: `IconChevronRight` and `IconChevronLeft`.
- **Drag.** SortableJS, in the way `useLaneSortable` uses it. Every open or planned group's list and the Backlog's list are one Sortable group (`diskette-planning`). Every list accepts any ticket, so a done ticket can be dropped on the Backlog, and the drop runs the same move as the menu and the keys. `forceFallback` is on so the lifted row can be styled: a rotated card with an accent border and the float shadow, offset below and to the right of the pointer. The ghost element is styled as the drop line: a 2 px accent line with an 8 px dot at its left end, the row's content hidden, and no height of its own (a negative bottom margin cancels the border), so the line adds nothing to its list. While a row is dragged, a faded copy of it (opacity 0.4, `aria-hidden`, inert, no `data-code`) stays at its original place in its source list, so no list changes height when the drag starts and the pointer stays over a list; the copy is removed when the drag ends or the list is destroyed. `onMove` refuses a place outside the run of rows of the dragged ticket's column in the target group, so the line snaps to the nearest place inside the run, or to that column's place in a group that has none. The drop line has at least 3:1 contrast against both themes, which uses the `--accent` token. `animation` is 0 under `prefers-reduced-motion`. A touch drag starts after a 150 ms press (`delayOnTouchOnly`). An empty group accepts a drop through `emptyInsertThreshold` on its list.
- **Would-be tallies.** While a drag is in progress `usePlanningDrag` holds `{ code, from, to }`. The headings of `from` and `to` show their tally as it would be after the drop, in the accent color (a `would` class, bold), "N tickets, P points" for the source minus the ticket and for the target plus it. When `to` is `from` the tally does not change.
- **Collapse.** Rows of a collapsed group are not in the page, so keyboard moves skip collapsed groups and the roving focus list is unchanged from DEV-0052.
- **Keys.** `useShortcutTable`'s "On the Planning page" group gains one row `{ keys: ['Alt', '↑', '↓'], label: 'Move the focused ticket', write: true }`, listed for the Keyboard shortcuts modal and left out for a reader. It has no `action`, because `useBacklogMoves.onMoveKey` runs it from the page's keydown, as `useCardMoves.onMoveKey` runs the board's. Only Up and Down take Alt, since Alt+Left and Alt+Right are Back and Forward. The row's Menu key and Shift+F10 come from `useContextMenu`. The palette gets no entry.
- **Focus.** After a keyboard move or a menu move, focus is on the moved ticket's row button in its new place, after the page has drawn it (`nextTick`, as `useCardMoves` does with `preventScroll`). After a drag it is left where the pointer put it, as on the board.
- **Read-only board.** A reader sees no handle, no drag (the Sortables are disabled), no effect from Alt+Up or Alt+Down, and a row menu of Open and Copy link. The server refuses their writes with 403 as before.
- **Empty groups.** An empty sprint group stays a drop target and says "No tickets. Drag tickets here." to a writer and "No tickets." to a reader, replacing DEV-0052's "No tickets in this sprint.". An empty Backlog says "No tickets." to everyone, as the ticket words it, and stays a drop target.
- **Backlog rows by query.** The Backlog's rows stay computed in the browser from the board's tickets, which the live reload keeps fresh. The `sprint=none` query is the CLI, MCP and API way to list the same group (with `status` terms for the open ones).

## Design

### Query language

`ParseQuery` in `internal/index/query.go` reads `sprint=none` as the empty sprint value, so `Query.Sprints` holds `""`. The index's `in("sprint", ...)` already matches the empty string, because the `sprint` column is `NOT NULL` and holds `""` for a ticket in no sprint. `domain.Tickets` leaves an empty sprint value as it is and resolves every other value with `SprintCode`. `none` can be repeated with sprint codes (`sprint=none sprint=SPRINT-0003` is the union of the two). The help of `diskette list` (`internal/cli/list.go`) and the `query` description of `ticket_search` (`internal/mcpserver/tools.go`) mention `sprint=none`. The HTTP route, the CLI and the MCP tool share `ParseQuery`, so all three take it with no other change.

### Components and composables

| Name | Kind | Change |
|---|---|---|
| `PlanningRow.vue` | component | becomes the row container with the row button and the ⋯ button, a `menu` event path through `usePlanningRowMenu`, the lifted and source styles |
| `PlanningRows.vue` | component | renders each `li` with `data-row-item`, the empty text for a writer or a reader, and creates the list's Sortable through `usePlanningSortable` |
| `SprintGroup.vue`, `BacklogGroup.vue` | components | show `wouldTally` while a drag involves the group, and pass `draggable` (an open or planned group, or the Backlog) to the rows |
| `PlanningRowMenu.vue` | component | the one row menu on `DropMenu`, with its items from `usePlanningRowMenu` |
| `DropMenu.vue` | component | submenu, separator, badge, back row |
| `useDropMenu.js` | composable | submenu state, placement, keys, outside click, phone replacement |
| `usePlanningGroups.js` | composable | column then lane order, `lane(column)`, `groupOf(code)`, `tallyAfter(group, code)`, `groupsInOrder()` |
| `usePlanningRowMenu.js` | composable | the menu's items for a ticket (Backlog included for a done ticket), the shared `show` for a row and the picks |
| `useBacklogMoves.js` | composable | `moveToGroup`, `reorder`, `toEdge`, `stepAcross`, `onMoveKey`, the announcements and toasts |
| `usePlanningDrag.js` | composable | the shared drag state for the would-be tallies |
| `usePlanningSortable.js` | composable | SortableJS on a group's list and the drop into `useBacklogMoves` |
| `useTicketWrites.js` | composable | `move` takes an optional toast text (empty for none), and `saveEdit` an optional toast action |
| `useToast.js` | composable | `toast(message, kind, { action })`, the 8 second stay for a toast with an action, pause and resume of its timer, dismiss |
| `Toaster.vue` | component | draws the action button, pauses the timer on pointer and focus, runs the action and dismisses |
| `useShortcutTable.js` | composable | the Alt+Up and Alt+Down row |
| `usePlanningNavigation.js` | composable | the Alt keys are handed to `onMoveKey`, the Menu key and Shift+F10 to `useContextMenu` |

### Data flow of a move

1. A drop, a key or a menu pick names the ticket, the target group and, for a drop or a key, the neighbor ticket of the same column in the target.
2. `useBacklogMoves.moveToGroup(code, group, place)` refuses a closed target and a collapsed target for a key. It computes the target's tally after the move for the words of the toast and the announcement.
3. It calls `saveEdit(code, { sprint }, hash, said)` with the sprint code, or `''` for the Backlog, and the ticket's hash from the board. The card changes group at once and goes back on failure.
4. With a neighbor, it then calls `move(code, column, position, false, '')` with the position from `dropPosition`. A failure here toasts the server's message and leaves the ticket in its new group.
5. It announces the move and, after the page has drawn it, focuses the row. For a done ticket sent to the Backlog the toast has an Undo action whose run sends the sprint write back to the source sprint with the ticket's new hash.
6. `useLiveUpdates` reloads the tickets and the sprints on the events the writes cause. The own-hash check in `useTicketWrites` stops the echo of the board's own write from reading as a change.

A reorder within a group (`reorder(code, neighbor, up)`) calls `move(code, column, dropPosition(...))` and announces the position among the column's tickets in the group.

### Writes and the sprint file

Putting a ticket in or taking it out of the active sprint is `PATCH ... sprint`, which the server records in that sprint file's `added` and `removed` lists with the time, as `diskette sprint add` and `remove` do. The page adds no code for that. VP-4 checks it.

### Menus

| Item | Key | Who | Action |
|---|---|---|---|
| Open | `open` | all | opens `/planning/<code>` |
| Move to sprint | `move-to` | writers, open and planned groups | opens the submenu |
| Move to the top of its group | `top` | writers, same | `toEdge(code, 'top')` |
| Move to the bottom of its group | `bottom` | writers, same | `toEdge(code, 'bottom')` |
| Copy link | `copy-link` | all | `copyTicketLink(code)` |
| SPRINT-0002 (Active), SPRINT-0003, Backlog | `to:<group code>` | submenu | `moveToGroup`, the current one ticked |

### Keys

| Keys | Action | Scope |
|---|---|---|
| Alt+Up, Alt+Down | move the focused ticket one place among its column's tickets, or into the neighboring group at the group's top or bottom | a row, writers |
| Menu key, Shift+F10 | open the row menu | a row |
| Right, Enter | open the submenu | on Move to sprint |
| Left, Escape | close the submenu | in the submenu |

### Error handling

| Case | Result |
|---|---|
| The server refuses a move (422, 403, closed sprint) | the row goes back, a warning toast with the server's message, announced |
| 409 on the sprint write | the row goes back, the ticket is fetched and settled, the conflict toast |
| The reorder fails after the sprint write succeeded | a warning toast, the ticket stays in its new group in its column's place |
| A drop on a closed sprint or a collapsed group | not a drop target, nothing is sent |
| 409 on Undo of a done ticket's move to the Backlog | the existing conflict toast, the ticket is fetched and settled, and it stays out of the sprint |
| The ticket vanished (deleted elsewhere) | `move` and `saveEdit` return null without a request when the board has no such card; a 404 shows the server's message and the live reload removes the row |

### Testing

Composables hold the behavior and are unit tested in Vitest with happy-dom (no component test library). `DropMenu`'s submenu is tested through `useDropMenu` with a mounted test component, as `tests/useDropMenu.test.js` does. The Go change is tested in `internal/index/query_test.go`, `internal/domain/domain_test.go`, the CLI, the MCP tools and the HTTP route. Layout, drag and the focus ring are driven in the browser in each phase's Manual and in the User Testing Guide.

## Acceptance Criteria

The ticket's ten criteria are the requirements, numbered as the ticket numbers them:

1. Given write access, when the user drags a row into another group, then the ticket's sprint changes (cleared for the Backlog group), both headings' tallies update at once, and the change is saved with the hash the page read. A ticket moved into or out of the active sprint is logged in that sprint file's `added` or `removed` list with the time.
2. While a row is dragged, the group under it shows a drop line between rows, and the headings of the source and target groups show the totals the move would produce.
3. Given write access, when the user drags a row within its group, or presses Alt+Up or Alt+Down on it, then it moves one place among the tickets of its own column in that group, and the order holds after a reload and matches the board's lane order.
4. Given a focused row at the top or bottom of its group, when the user presses Alt+Up or Alt+Down, then the ticket moves into the previous or next group, at its end or its start.
5. Each row has a ⋯ menu, also opened as its context menu, with "Move to sprint", which lists the active and planned sprints and Backlog with the current one ticked. Picking one moves the ticket there.
6. Each move is announced, for example "DEV-0042 moved to SPRINT-0003, which now has 5 tickets and 18 points".
7. Given a viewer without write access, then no row can be dragged or moved from the keyboard or its menu.
8. Given the page is open, when a ticket's sprint, points or column changes from the CLI, an agent or another browser, then its row and the tallies update without a reload.
9. The query language takes `sprint=none` for the tickets in no sprint, in `diskette list`, `ticket_search` and `GET /api/v1/tickets?q=`.
10. Given a ticket changed elsewhere while it was dragged, when the save gets 409, then the row goes back, the ticket reloads and a toast says it changed elsewhere.

## Feature checklist coverage

| Checklist item | Covered by |
|---|---|
| Settings entry | N/A (no setting) |
| Keyboard shortcut | VP-7 (Alt+Up and Alt+Down, the modal row) and VP-8 (left out for a reader) |
| Context menu entry | VP-3 and VP-11 |
| Keyboard navigation | VP-11, VP-7 for focus after a move, and VP-12 for the Undo button |
| Accessibility | VP-11, the announcements in VP-3, VP-7 and VP-12, and the Undo button's name in VP-12 |
| Components and styling | VP-5, VP-11 and the final lint and build |
| Responsive layout | VP-11 |
| Read-only board | VP-8 |
| Empty, loading and error states | VP-5 (empty groups), VP-10 (the conflict and the refusals), VP-12 (the Undo toast and its conflict) |
| Live updates | VP-9 |
| CLI, MCP and API parity | VP-1 and VP-3 to VP-7 (each move matches the CLI command in the ticket) |
| Documentation | VP-1 (the help text) and VP-7 (the modal) |

## Verification Plan

### VP-1: `sprint=none` in the CLI, MCP and API (AC9)

- **Preconditions:** a scratch project with tickets in an active sprint, a planned sprint and no sprint, in several columns; the Go tests.
- **Expectations:** `diskette list sprint=none` lists exactly the tickets with no sprint, in column then lane order, `diskette list sprint=none status=todo` narrows them, `diskette list sprint=none sprint=SPRINT-0002` is the union, `ticket_search` with `query` `sprint=none` and `GET /api/v1/tickets?q=sprint%3Dnone` return the same set, and `sprint=SPRINT-0002` and `sprint=current` give what they gave before. `diskette list --help` and the `query` description of `ticket_search` mention `sprint=none`.
- **Verified when:** `go test ./...` passes the query, domain, CLI, MCP and HTTP cases and the Manual steps show the listings.

### VP-2: The row container and the group order (AC3)

- **Preconditions:** a scratch project whose active sprint has tickets in Todo, In progress and Done, entered in an order that differs from the code order; the web tests.
- **Expectations:** a group lists its rows by column in workflow order, then by lane order, and the order matches the board's lanes for those tickets. A row shows its row button and a ⋯ button that appears on hover, on focus within, or always on a phone. The row's `aria-label` of the ⋯ button reads "Actions for DEV-0042". The roving Tab stop is one row button and its ⋯ button per list. Enter on a row button opens the drawer as before.
- **Verified when:** `npm test` passes the grouping and rows tests and the Manual steps show the order against the board.

### VP-3: The row menu, the submenu and a move from the menu (AC1, AC5, AC6)

- **Preconditions:** a served scratch project with an active sprint, two planned sprints and a Backlog with tickets, write access.
- **Expectations:** the ⋯ button, a right click, the Menu key and Shift+F10 open the menu with Open, Move to sprint, the top and bottom items, a separator and Copy link. Move to sprint opens a submenu with the active sprint (Active badge), each planned sprint, a separator and Backlog, the current group ticked. At 1440 px it opens beside the menu and flips to the left when the right side has no room; on a phone it replaces the sheet under the back row "‹ Move to sprint". Picking SPRINT-0003 changes the ticket's sprint (`diskette show` and `diskette list sprint=SPRINT-0003` agree), moves the row, updates both tallies, toasts "Moved DEV-0042 to SPRINT-0003", announces "DEV-0042 moved to SPRINT-0003, which now has N tickets and P points" and focuses the row in its new group. Picking Backlog clears the sprint. A row of a closed sprint has Open and Copy link only.
- **Verified when:** `npm test` passes the menu and moves tests and the Manual steps show the CLI state and the announcement.

### VP-4: The active sprint's file records the move (AC1)

- **Preconditions:** a served scratch project with an active sprint.
- **Expectations:** moving a Backlog ticket into the active sprint toasts "Added DEV-0042 to the active sprint SPRINT-0002, now N points" with the sprint's new total, asks no confirmation, and the sprint file (`diskette sprint show SPRINT-0002`) lists the ticket in `added` with a time. Moving it out lists it in `removed`.
- **Verified when:** the Manual steps show the toast and `sprint show` output, and `npm test` passes the toast wording cases.

### VP-5: Drag between groups with the drop line and the would-be tallies (AC1, AC2)

- **Preconditions:** a served scratch project with an active sprint, a planned sprint, a closed sprint, an empty planned sprint and a Backlog.
- **Expectations:** while a row is dragged, the row stays at its place, faded, and a 2 px accent line with a dot shows between rows of the group under the pointer, inside the run of the dragged ticket's column, and the source and target headings show the would-be tally in the accent color. A closed sprint and a collapsed group take no drop, and the Backlog takes a done ticket as it takes an open one (VP-12 checks the result). Dropping saves the new sprint (cleared for the Backlog), the tallies settle at the shown values and the lifted row, line and accent are gone. Dropping on the empty planned sprint works, and its text before the drop reads "No tickets. Drag tickets here.".
- **Verified when:** `npm test` passes the drag state and drop tests and the Manual steps show the line, the tallies and the CLI state.

### VP-6: Reorder by dragging within a group (AC3)

- **Preconditions:** a group with three tickets in one column and others in other columns.
- **Expectations:** a drag within the group moves the ticket among its own column's tickets only, the line cannot leave that run, and `diskette move CODE COLUMN --index N` ordering and a reload show the same order, matching the board's lane.
- **Verified when:** `npm test` passes the position tests and the Manual steps show the order after a reload and on the board.

### VP-7: Alt+Up and Alt+Down, at the edges, announced (AC3, AC4, AC6)

- **Preconditions:** a served scratch project with groups in page order the active sprint, SPRINT-0003 and the Backlog.
- **Expectations:** Alt+Up or Alt+Down moves the focused ticket one place among its column's tickets in the group, announced "DEV-0042 moved to position 2 of 4 in In progress in SPRINT-0002", with focus on it. At the edge of its column's run (not the group's edge) nothing moves and the edge is announced. The first row of a group moves into the previous group and the last row into the next, announced with the receiving group's tally, with focus on the row in its new place. The first group's first row and the last group's last row do nothing and say so. The Keyboard shortcuts modal lists "Alt, Up, Down: Move the focused ticket" under "On the Planning page" for a writer.
- **Verified when:** `npm test` passes the key and shortcut-table tests and the Manual steps show the moves, the announcements and the modal.

### VP-8: A viewer without write access (AC7)

- **Preconditions:** the board served read-only.
- **Expectations:** rows have no handle and cannot be dragged, Alt+Up and Alt+Down do nothing, the row menu holds Open and Copy link, the Keyboard shortcuts modal leaves the Alt row out, and an empty group says "No tickets.". A direct `PATCH` or `POST .../move` gets 403.
- **Verified when:** `npm test` passes the read-only cases and the Manual steps show the reader's page.

### VP-9: Live updates (AC8)

- **Preconditions:** the page open, a second terminal for the CLI.
- **Expectations:** `diskette sprint add`, `sprint remove`, `edit --points` and `move` for a ticket change its row's group, order, points badge and the tallies within a second, with no reload. A reload waits while a row is dragged and runs after the drop.
- **Verified when:** the Manual steps show each change and the held reload.

### VP-10: A change elsewhere while dragging (AC10)

- **Preconditions:** a served scratch project, a second terminal.
- **Expectations:** start a drag, change the ticket from the CLI (`diskette edit CODE --points 2`), drop. The save gets 409, the row goes back to its group, the ticket's row shows the new points and a toast reads "DEV-0042 changed elsewhere. Its row is up to date; move it again.". Moving it again works.
- **Verified when:** `npm test` passes the conflict case and the Manual steps show the row, the points and the toast.

### VP-11: Keyboard navigation, accessibility and layout (AC5)

- **Preconditions:** a served scratch project; the page at 1440 px and 390 px, in light and dark.
- **Expectations:** the menu and submenu are used with the keyboard alone (Down and Up between items, Right or Enter opens the submenu, Left or Escape closes it to the item, Escape again closes the menu and focus returns to the row's ⋯ button or row button, whichever had it). The submenu's items are `menuitemradio` with `aria-checked`, the parent item has `aria-haspopup` and `aria-expanded`, the drop line is at least 3:1 against each theme and the lifted row is readable, animation is off with reduced motion. At 1440 px a row is one line, the handle shows on hover, and the ⋯ button on hover or focus. At 390 px a row wraps, the handle is hidden, the ⋯ button is always shown at 40 px, the menu is a bottom sheet and the submenu replaces it under the back row, and there is no sideways page scroll at either width.
- **Verified when:** the Manual steps and the eslint, stylelint and build checks pass.

### VP-12: A done ticket to the backlog, with Undo (AC1, AC3, AC6)

- **Preconditions:** a served scratch project with an active sprint holding a ticket in a Done column, a planned sprint, a Backlog and write access.
- **Expectations:** the Done ticket's Move to sprint submenu lists Backlog. Picking it, dragging the row onto the Backlog, or pressing Alt+Down on the last row of the last planned sprint when that row is a done ticket, moves it: the row leaves the page, the source sprint's tally drops, `diskette show` reports no sprint, the toast reads "Moved DEV-0058 to the backlog. Done tickets are not listed there." with an Undo button, and the announcement is "DEV-0058 moved to the backlog. Done tickets are not listed there. Undo is in the notification." The toast stays 8 seconds while others stay 2.6, and its timer waits while the pointer is over it or focus is inside it. Tab reaches the Undo button, which is named "Undo". Pressing it puts the ticket back in the sprint it came from (its row and the tally return, `diskette show` agrees) and dismisses the toast. When the ticket was changed from the CLI between the move and Undo, Undo gets 409 and shows the conflict toast. Move to the top or Move to the bottom of its group from the row menu toasts "Moved DEV-0042 to the top of SPRINT-0003" or "Moved DEV-0042 to the bottom of the backlog".
- **Verified when:** `npm test` passes the toast action, timer, Undo and wording cases and the Manual steps show the toast, the Undo and the CLI state.
