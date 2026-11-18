# Filter and sort the Planning page's rows

The Planning page gets the board's filter menus (type, priority, assignee, label and column) and a sort control beside the search field it already has. Every open and planned sprint and the Backlog narrow to the rows that match and order them by planning order, priority, points, type, assignee, code or last update, in either direction, with a Done last toggle that keeps a sprint's finished tickets under the work left. Dragging to reorder a group works in planning order; under any other sort a ticket still moves between groups and keeps its rank. The filters and the sort are remembered in this browser, apart from the board's, and at phone width they fold into one Filter and sort button.

## Decisions

- **Done last: the page maps positions, the server stays as it is.** The server counts a move's `position` in the group's rank order, where resolved tickets are mixed in. The page sends the position that places the ticket between the two neighbours the viewer sees, with the anchor mapping `placeAmongShown` in `usePlanningFilter.js` already uses for the search filter. Rejected: having the server read a group open-first, which changes what `position` means in the API, the MCP tools and `diskette edit --position`, and still leaves `diskette list` in rank order. Chosen with the user on 2026-11-14.
- **Done last is a toggle, on by default, under every sort.** It is the last row of the sort menu, a checkbox row. On: each group lists its open tickets, then its tickets in a resolved column, each part in the chosen order. Off: each group is one list in the chosen order, so planning order with Done last off is today's rank order. The user chose a separate toggle over Done last in planning order only.
- **Direction as rows in the sort menu.** The menu lists the seven fields, a separator, Ascending and Descending, a separator, then Done last. One button, one Tab stop, and the phone's bottom sheet takes the same rows. Rejected: a separate direction button, a second Tab stop and a second control to fold on a phone.
- **Reordering inside a group only in planning order, ascending.** `canReorder` is `field === 'planning' && direction === 'asc'`. Planning order Descending is offered, since every field has both directions, and counts as a sort. In this spec, "sorted" means any sort but planning order, ascending.
- **A part with no other row keeps the rank.** A move into a group that has no row of the ticket's own part (a done ticket into the Backlog, an open ticket into a sprint of done tickets) sends no position, so the ticket keeps its rank: it is the only member of its part there, and any rank shows it in the same place.
- **Sorted moves keep the rank.** While the rows are sorted, a move to another group sends no position: a drag onto another group, the row menu's Move to sprint, and Alt+Up or Alt+Down, which moves the ticket straight into the previous or next shown group. The user chose this over Alt+arrows only announcing that reordering is off. The row menu's Move to the top and Move to the bottom of its group are disabled with a hint.
- **Sort rules.** Ties keep planning order. Missing values (no priority, no points, no assignee, no rank) go last in both directions. Picking a field sets its natural direction: Descending for Last update (newest first), Ascending for every other field. Priority Ascending is Critical first. Type sorts by name, as the Type menu lists it. Assignee sorts by handle. Code and Points compare as numbers.
- **The filters match the board's.** Type, Priority, Assignee (with Unassigned), Label and Column. A row matches when, for every menu with a choice, it has one of the chosen values, and it matches the search text. A menu offers the values on the loaded tickets, plus any chosen earlier that no ticket has any more, so it can be unticked. The Column menu offers the project's columns that are not hidden, in workflow order, titled as the board titles them.
- **The search stays as DEV-0085 built it.** Its text lasts until the page is reloaded and is not saved. The filter menus, the sort field, its direction and Done last are saved under `diskette.planning.view` (`PREFERENCES.planningView`), one entry for every project folder, as the board's view is. The toolbar's Clear clears the menus, as the board's does; the page's Clear filters, shown when nothing matches, clears the menus and the search text.
- **Shared rules, separate state.** The filter test, the comparisons and the menu values move out of `useBoardView.js` and `useBoardFilters.js` into `useTicketView.js`, which both pages import. The board's behaviour does not change. Rejected: one view factory both pages create, which rewrites the board's view, lanes and Done window state for a Planning ticket.
- **The board's controls are reused.** The Planning toolbar uses `SearchInput` and `FilterPopover` as they are. `SortControl` takes its rows, its label and its spoken name as props and emits `pick` and `step`; `BoardToolbar` passes what `useBoardSort` gives it today.
- **Phone fold.** At 760 px and below, the board's phone width, the filter menus and the sort fold into one Filter and sort button beside the search field, with a badge counting the menus that have a choice. It opens a `DropMenu` bottom sheet: Type, Priority, Assignee, Label and Column, each opening its values, a separator, and Sort, opening the sort rows. A filter's values stay open after a pick for more picks, so `DropMenu` gains a per-item setting that keeps a submenu open.
- **Why reordering is off.** While sorted, a line under the toolbar reads "Sorted by Priority. Drag a row onto another group to move it.", with the sort's field name. A drag that starts while sorted announces "Sorted by Priority. Drop the ticket on another group to move it." The mockup settles where the line is drawn.
- **Mockup, then component shapes.** A static mockup of the page at 1440 px and 390 px, in both themes, with a filter and a sort applied and the sorted line shown, is approved before any component is written. The pseudo-code shape of every new or changed component is approved after the mockup. Both were approved on 2026-11-14; the shapes are in this ticket's `progress/shapes.md`.
- **Full-width header.** The Planning header spans the main area, as the Board's does: the title on the left, then the search, the filter menus, Clear, the sort and Plan a sprint pushed right, on one row. When the main area is under 1260 px (a 1440 px window with the sidebar open gives 1208 px), the menus and the sort take a second line, pushed right, as `BoardToolbar` does under 940 px. The rows stay in the 880 px page column. Chosen by the user on the mockup over a second header row inside the page column.
- **Direction on the sort button.** An up arrow after the field for Ascending, a down arrow for Descending; the button is named "Sort by Priority, ascending". The board's sort button passes no direction and is unchanged.
- **A Done divider.** While Done last is on and open rows come first, a "Done · N" line (uppercase, sans, dim, hidden from screen readers) is drawn above a group's first done row. Without it, a sort by Priority that starts again at Critical in the done part reads as a broken sort. Done rows are not dimmed.
- **The phone sheet's rows in a composable.** `usePlanningFilterMenu.js` builds the Filter and sort sheet's rows and routes its picks, and is tested on its own.
- **Size.** 8 points, up from 5, for the shared `SortControl`, the phone fold menu, and the Done last mapping in drag, keyboard moves and the row menu.

## User Stories

**US-1. As a sprint planner**, _I want filter menus for type, priority, assignee, label and column beside the Planning search field_, **so that** _every group narrows to the tickets that matter for the decision_. Where: this ticket.

**US-2. As a sprint planner**, _I want each group's header to keep its whole-group tally and say how many rows match_, **so that** _I know what the filters hide_. Where: this ticket.

**US-3. As a sprint planner**, _I want to sort every group's rows by planning order, priority, points, type, assignee, code or last update, ascending or descending_, **so that** _I can order the rows by the field I am deciding on_. Where: this ticket.

**US-4. As someone reading a sprint**, _I want a Done last toggle, on by default and the last row of the sort menu, that lists resolved tickets after the open ones under any sort_, **so that** _the work left stays on top_. Where: this ticket.

**US-5. As a sprint planner**, _I want a drag or a keyboard move in planning order to place the ticket between the two neighbours I see, with Done last on_, **so that** _the Done split never breaks reordering_. Where: this ticket.

**US-6. As a planner on a sorted view**, _I want reordering inside a group off with the reason shown, while a drag onto another group, the row menu and Alt+Up or Alt+Down still move tickets between groups and keep their rank_, **so that** _a sort never rewrites the planning order_. Where: this ticket.

**US-7. As a keyboard user**, _I want Tab to reach the search, the filters and the sort, and the arrows to step the closed sort button's field_, **so that** _none of it needs a mouse_. Where: this ticket.

**US-8. As a screen reader user**, _I want every filter or sort change announced, and a drag on a sorted view to say why it cannot reorder_, **so that** _I know what changed_. Where: this ticket.

**US-9. As a planner on a phone**, _I want the filters and the sort folded into one Filter and sort button that opens a bottom sheet_, **so that** _the 390 px page never scrolls sideways_. Where: this ticket.

**US-10. As a returning planner**, _I want the filters, the sort, its direction and Done last kept in this browser, apart from the board's_, **so that** _the page opens as I left it_. Where: this ticket.

**US-11. As a planner whose filters match nothing**, _I want "No tickets match" with a Clear filters button_, **so that** _one click brings the rows back_. Where: this ticket.

**US-12. As a planner watching live**, _I want tickets changed by the CLI, an agent or another browser to join, leave and re-sort in place, within 100 ms for a 500-ticket project_, **so that** _the view stays true without a reload_. Where: this ticket.

**US-13. As a read-only viewer**, _I want to search, filter and sort as a writer does_, **so that** _I can read the plan my way_. Where: this ticket.

**US-14. As a planner with a long backlog**, _I want each group paginated_, **so that** _a long group does not run the page long_. Where: sibling: Paginate the Planning page's groups (DEV-0132).

## Acceptance Criteria

- AC-1: The Planning page shall keep the search field, its "/" shortcut and its match count as DEV-0085 built them. (US-1, US-2)
- AC-2: When the viewer chooses values in the Type, Priority, Assignee, Label or Column filter menu, the Planning page shall list in every group only the rows that have a chosen value of every menu with a choice and match the search text. (US-1)
- AC-3: While a filter menu has a choice or the search field has text, each group's header shall show its whole-group tally and "N of M match". (US-2)
- AC-4: When the viewer picks a sort field (Planning order, Priority, Points, Type, Assignee, Code or Last update), the Planning page shall order the rows inside each group by that field in the chosen direction, with ties in planning order and missing values last in both directions. (US-3)
- AC-5: When the viewer picks a sort field, the sort control shall set Descending for Last update and Ascending for every other field. (US-3)
- AC-6: When the viewer picks Ascending or Descending, the Planning page shall order every group's rows by the current field in that direction. (US-3)
- AC-7: While Done last is on, the Planning page shall list each group's open tickets first and its tickets in a resolved column after them, each part in the chosen order. (US-4)
- AC-8: While Done last is off, the Planning page shall list each group's rows as one list in the chosen order. (US-4)
- AC-9: When a ticket moves into or out of a resolved column, the Planning page shall move its row between the open part and the done part without a reload. (US-4, US-12)
- AC-10: While the rows are in planning order, ascending, when the viewer drops a row or moves it with Alt+Up or Alt+Down between two rows of a group, the Planning page shall send the position that places the ticket between those two rows in the planning order. (US-5)
- AC-11: While Done last is on and the rows are in planning order, ascending, if the viewer drops an open ticket among the done rows, then the Planning page shall place it last among the open rows. (US-5)
- AC-12: While Done last is on and the rows are in planning order, ascending, if the viewer drops a done ticket among the open rows, then the Planning page shall place it first among the done rows. (US-5)
- AC-13: While Done last is on and the rows are in planning order, ascending, when the viewer presses Alt+Up on the first row or Alt+Down on the last row of the ticket's part, the Planning page shall move the ticket into the previous or next shown group, to the bottom of that group's same part when moving up and to its top when moving down. (US-5)
- AC-14: While Done last is on and the rows are in planning order, ascending, when the viewer picks Move to the top or Move to the bottom of its group, the Planning page shall move the ticket to the first or last row of its part. (US-5)
- AC-15: While the rows are sorted by anything but planning order, ascending, the Planning page shall not reorder rows inside a group by drag. (US-6)
- AC-16: While the viewer can write and the rows are sorted by anything but planning order, ascending, the Planning page shall show "Sorted by <field>. Drag a row onto another group to move it." above the groups. (US-6)
- AC-17: While the rows are sorted, when the viewer moves a ticket to another group by drag, by the row menu's Move to sprint or by Alt+Up or Alt+Down, the Planning page shall change the ticket's sprint and keep its rank. (US-6)
- AC-18: While the rows are sorted, when the viewer presses Alt+Up or Alt+Down on any row, the Planning page shall move the ticket into the previous or next shown group, or announce that it is the first or last ticket when there is none. (US-6)
- AC-19: While the rows are sorted, the row menu shall show Move to the top and Move to the bottom of its group disabled, with the hint "Sorted by <field>. Sort by planning order to reorder." (US-6)
- AC-20: The Planning header shall put the search field, each filter menu, Clear when a menu has a choice, the sort button and Plan a sprint in Tab order, in that order, before the rows. (US-7)
- AC-21: When the closed sort button has focus and the viewer presses Up, Down, Home or End, the sort control shall step the sort field without opening the menu and announce the new field. (US-7, US-8)
- AC-22: When the viewer presses Escape in an open filter or sort menu, the menu shall close and return focus to its button. (US-7)
- AC-23: When a filter menu's choice changes or Clear is used, the Planning page shall announce how many tickets match. (US-8)
- AC-24: When the sort field, the direction or Done last changes, the Planning page shall announce the new sort, such as "Sorted by Priority, ascending, Done last". (US-8)
- AC-25: While the rows are sorted, when a drag starts, the Planning page shall announce "Sorted by <field>. Drop the ticket on another group to move it." (US-8)
- AC-26: Where the window is 760 px wide or less, the Planning page shall show one Filter and sort button in place of the filter menus and the sort button, which opens a bottom sheet with a row for each filter menu and one for Sort. (US-9)
- AC-27: Where the window is 760 px wide or less, when the viewer picks a value in a filter's rows of the bottom sheet, the sheet shall stay open on that filter's values. (US-9)
- AC-28: The Planning page shall have no sideways page scroll at 1440 px and at 390 px, in both themes, with filters and a sort applied. (US-9)
- AC-29: When the viewer changes a filter menu, the sort field, the direction or Done last, the Planning page shall keep the change under `diskette.planning.view` in browser storage, apart from the board's view, and restore it when the page is next opened. (US-10)
- AC-30: If the stored Planning view is missing, unreadable, or names an unknown sort field or direction, then the Planning page shall use the default for each part it cannot read: no filters, Planning order, Ascending, Done last on. (US-10)
- AC-31: While a filter is set, the Planning page shall show "No tickets match" in each group that has rows and none that match, under the group's header. (US-11)
- ~~AC-32: While a filter is set and no shown group has a matching row, the Planning page shall show "No tickets match" with a Clear filters button above the groups. (US-11)~~ (removed 2026-11-18, see Amendments)
- ~~AC-33: When the viewer clicks Clear filters, the Planning page shall clear the search text and every filter menu. (US-11)~~ (removed 2026-11-18, see Amendments)
- AC-34: When a ticket is created, changed, moved or removed by the CLI, an agent or another browser, the Planning page shall show it where the current sort and filters put it, without a reload. (US-12)
- AC-35: When a filter or the sort changes on a project of 500 tickets, the Planning page shall update the rows in the page's DOM within 100 ms. (US-12)
- AC-36: If a move conflicts with a change made elsewhere, then the Planning page shall keep the server's order and show the existing "<code> changed elsewhere" warning. (US-12)
- AC-37: While the viewer has no write access, the Planning page shall offer the search, the filters and the sort, and no drag or move. (US-13)
- AC-38: The board's toolbar shall keep its sort button's look, choices and behaviour once `SortControl` takes its rows as props. (US-3)
- AC-39: While Done last is on and a group shows an open row and a done row, the Planning page shall draw "Done · N" above the group's first done row, N being the done rows shown. (US-4)
- AC-40: Where the main area is 1260 px wide or more, the Planning header shall show the title, the search, the filter menus, Clear, the sort button and Plan a sprint on one row. (US-1, US-3)
- AC-41: Where the main area is under 1260 px and the window is wider than 760 px, the Planning header shall show the filter menus and the sort button on a second line, pushed right. (US-1, US-3)
- AC-42: The Planning sort button shall show an up arrow after the field for Ascending and a down arrow for Descending, and be named "Sort by <field>, ascending" or "Sort by <field>, descending". (US-3, US-8)
- AC-43: While the Planning page has no sprints or cannot load, its header shall show the search field (with its Clear search button), the filter menus (the Filter and sort button on a phone), Clear while a kept filter has a choice, and the sort button in their usual places, disabled, and the Epics button in its place, enabled while the page has no sprints (the Epics card still lists the epics) and disabled while the page cannot load. (US-1, US-3, US-7, US-9)

## Design

### Files

- Create `web/src/composables/useTicketView.js`, `web/src/composables/usePlanningView.js`, `web/src/composables/usePlanningFilterMenu.js`, `web/src/components/planning/PlanningToolbar.vue`, `web/src/components/planning/PlanningFilterMenu.vue`, `web/src/components/planning/PlanningDoneDivider.vue`, `web/src/components/planning/PlanningNoMatch.vue`, `web/src/components/planning/PlanningSortedNote.vue` (the line of AC-16), and the Lucide icons `IconArrowUp.vue`, `IconArrowDown.vue`, `IconSlidersHorizontal.vue` and `IconFunnel.vue` in `web/src/components/icons/`.
- Modify `web/src/preferences.js` (`planningView`), `web/src/composables/useBoardView.js` and `useBoardFilters.js` (import the shared rules), `web/src/components/board/SortControl.vue` and `BoardToolbar.vue` (props), `web/src/composables/useDropMenu.js` and `web/src/components/containers/DropMenu.vue` (a submenu that stays open, arrows that step the fields only), `web/src/composables/usePlanningFilter.js`, `usePlanningFilterAnnouncement.js`, `usePlanningRowMoves.js`, `usePlanningRowMenu.js`, `usePlanningSortable.js`, `web/src/components/planning/PlanningMainWindow.vue`, `PlanningMatch.vue`, `SprintGroup.vue`, `BacklogGroup.vue`.
- The server, the CLI and the MCP tools do not change.

### Shared rules: `useTicketView.js`

What `useBoardView.js` and `useBoardFilters.js` keep private today and both pages need: `NONE`, `PRIORITY_RANK`, `matchesFilters(ticket, filters)` over any of the keys `type`, `priority`, `assignee`, `label`, `sprint`, `column`, `compareCodes`, and `menuValues(tickets, chosen, pick)`, the values a menu offers. The board's tests (`useBoardView*.test.js`, `useFilterMenu.test.js`) pass unchanged; that is the test of the move.

### Planning view state: `usePlanningView.js`

Module-level state shared by every caller, as `useBoardView` keeps it: `filters { type, priority, assignee, label, column }` and `sort { field, direction, doneLast }`, defaulting to no filters and `{ field: 'planning', direction: 'asc', doneLast: true }`. A watcher in a detached effect scope saves both under `PREFERENCES.planningView`; the module restores them when it loads, keeping the default for any part storage cannot give (AC-30). It returns `filters`, `sort`, `menus` (built as the board builds them, with Column in place of Sprint), `anyMenuFilter`, `clear()`, `sortItems` (the seven fields as radio rows, a separator, Ascending and Descending as radio rows, a separator, Done last as a checkbox row), `sortLabel`, `sortSaid` (the words AC-24 announces), `pickSort(key)` (a field sets its natural direction, a direction sets the direction, `done-last` flips Done last), `canReorder`, and `orderRows(rows, isResolved)`, the sort of AC-4 to AC-8. Tests: every field in both directions, missing values last both ways, ties in planning order, natural directions, the Done split on and off, and restore from missing, malformed and unknown storage.

### The rows of a group: `usePlanningFilter.js`

Three lists per group. `rowsFor(group)` in `usePlanningGroups.js` stays the group in rank order, which the server and the rank preview in `useTicketWrites.js` (`plannedRanks`, `viewRanks`) read. `viewRowsFor(group)` is `orderRows(rowsFor(group))`. `shownRowsFor(group)` is `viewRowsFor` narrowed by the search text and the menus. `isFiltering` is true when the text or a menu is set, so `PlanningMatch`, the groups' "No tickets match" line and the announcement cover the menus as well. `placeAmongShown(code, group, shownIndex)` maps a place among the shown rows to a place in `rowsFor` whenever the two orders differ, by the anchor rule it uses today; with Done last on it first clamps the index into the ticket's own part (AC-11, AC-12). It also gives the parts' bounds for the keyboard moves. Tests: the mapping with and without Done last and with a filter, both clamps, and a move into another group's open part.

### Moves on a sorted view: `usePlanningRowMoves.js`, `usePlanningSortable.js`, `usePlanningRowMenu.js`

While `canReorder` is false: SortableJS runs with `sort: false`, set live through `option`, so rows still drop on other groups; a drop on another group, Alt+Up or Alt+Down and Move to sprint call `moveToGroup` with no position; `reorder` and `toEdge` do nothing; Alt+Up or Alt+Down goes straight to the previous or next shown group (AC-18); the row menu's top and bottom rows are `disabled` with the AC-19 hint; a drag start announces AC-25. While `canReorder` is true, Alt+Up and Alt+Down step within the ticket's part and leave it into the next group at either end (AC-13), and `toEdge` goes to the ends of the part (AC-14). Tests: a sorted Alt+Down sends `{ sprint }` with no position; a sorted drop on another group does the same; the disabled menu rows; Alt+arrows at the ends of a part.

### The toolbar: `PlanningToolbar.vue`, `PlanningFilterMenu.vue`, `SortControl.vue`

`PlanningToolbar` holds the filter menus, Clear, a divider and the shared `SortControl`, built as `BoardToolbar`'s are; in `PlanningMainWindow`'s full-width header it is drawn between the search field and Plan a sprint, which stay where they are. At 760 px and below it shows `PlanningFilterMenu`, the Filter and sort button with its bottom sheet, beside the search field. `SortControl` takes `items`, `label`, `direction` and `name` and emits `pick` and `step`; with no `direction` it draws today's button; the arrows on the closed button step the fields only (AC-21). `PlanningRows` takes `doneFrom`, the index of the first done row, and draws `PlanningDoneDivider` above it (AC-39). The approved shapes are in this ticket's `progress/shapes.md`.

### Empty, loading and error states

A group with rows and no match shows "No tickets match" under its header, as the search does today. When no shown group has a match, each group says so and the page adds no message above them (amended 2026-11-18). Loading and error states do not change. Every move's toast and conflict warning stays as it is.

### Feature checklist

- Settings entry: none; the view is kept in browser storage.
- Keyboard shortcut: none new; "/" still focuses the search field.
- Context menu entry: the row menu's Move to the top and Move to the bottom are disabled while sorted (AC-19).
- Keyboard navigation: AC-13, AC-18, AC-20 to AC-22.
- Accessibility: the filter and sort buttons name their values; AC-21, AC-23 to AC-25; focus rings and contrast use the board's tokens in both themes; reduced motion keeps the existing rules.
- Responsive layout: AC-26 to AC-28.
- Read-only board: AC-37.
- Live updates: AC-34 to AC-36.
- CLI, MCP and API parity: browser only; `diskette list` already filters and sorts in a terminal.
- Bulk operations: selecting rows is DEV-0088 to DEV-0090; their selection follows the shown rows.
- Documentation: the README's Planning page tour, when DEV-0084 writes it, and any wiki page that describes the Planning page's search.

## Verification Plan

### VP-1: Filters and match counts (covers AC-1, AC-2, AC-3)

- **Preconditions:** a scratch project with an active sprint, a planned sprint and a Backlog, holding tickets of at least two types, three priorities, two assignees and unassigned, two labels, and columns todo, in-progress and done; a writer.
- **Expectations:** each filter menu narrows every group together with the search text; headers keep the whole-group tally and add "N of M match"; "/" still focuses the search.
- **Verified when:** for one choice in each menu, and for two menus and the search together, every group lists exactly the matching tickets, and each header's tally and match count agree with a count of the scratch tickets.

### VP-2: Sort fields and directions (covers AC-4, AC-5, AC-6, AC-38)

- **Preconditions:** the VP-1 project, some tickets with no priority, no points and no assignee.
- **Expectations:** each field orders every group in both directions with ties in planning order and missing values last; picking a field sets its natural direction; the board's sort button looks and behaves as before.
- **Verified when:** the unit tests of `usePlanningView` pass for every field and direction, a browser check of Priority, Points and Last update in both directions matches them, and the board's sort menu shows its four choices and sorts as on `main`.

### VP-3: Done last (covers AC-7, AC-8, AC-9, AC-39)

- **Preconditions:** a sprint whose done tickets have ranks between its open ones.
- **Expectations:** with Done last on, the done rows come after the open ones under planning order and under one other sort; with it off, they mix in by the sort; moving a ticket to done or out of it from the drawer moves its row between the parts at once.
- **Verified when:** the row order in the page matches the order the spec's rules give for both settings, the "Done · N" line is above the first done row with N right while Done last is on and absent while it is off, and a column change from the drawer and one from the CLI each move the row with no reload.

### VP-4: Reordering in planning order with Done last (covers AC-10, AC-11, AC-12, AC-13, AC-14)

- **Preconditions:** the VP-3 sprint, planning order ascending, Done last on, a writer.
- **Expectations:** drops and Alt+arrow moves place the ticket between the neighbours shown; an open ticket dropped among done rows goes last among the open ones, and a done ticket among open rows first among the done ones; Alt+arrows at the end of a part go to the next group; top and bottom go to the ends of the part.
- **Verified when:** after each move, a reload shows the same order the page showed, and the moved ticket file's `rank:` is between those of its two shown neighbours.

### VP-5: Moves on a sorted view (covers AC-15, AC-16, AC-17, AC-18, AC-19, AC-25)

- **Preconditions:** the VP-1 project sorted by Priority, a writer, a screen reader or the live region read from the page.
- **Expectations:** a drag cannot reorder inside a group and shows the sorted line; a drag onto another group, Move to sprint and Alt+Up or Alt+Down move the ticket between groups; the row menu's top and bottom rows are disabled with the hint; a drag start is announced.
- **Verified when:** every move changes the moved ticket's `sprint:` (and its `updated:` stamp), leaves its `rank:` and every other ticket file unchanged, and the line, the hint and the announcement read as the criteria give them.

### VP-6: Keyboard and announcements (covers AC-20, AC-21, AC-22, AC-23, AC-24, AC-42)

- **Preconditions:** the VP-1 project, keyboard only, the live region observed.
- **Expectations:** Tab goes search, filter menus, Clear, sort, Plan a sprint, rows; the sort button shows and names its direction; the arrows step the closed sort button's field; Escape closes a menu onto its button; filter and sort changes are announced.
- **Verified when:** each step reaches the named control with a visible focus ring, and the live region holds the count or the sort words after each change.

### VP-7: Header layout and phone fold (covers AC-26, AC-27, AC-28, AC-40, AC-41)

- **Preconditions:** the window at 390 px, then 1440 px, in the light and the dark theme, with a filter and a sort applied.
- **Expectations:** at 1440 px with the sidebar closed the header is one row; with the sidebar open (1208 px of main area) the menus and the sort take a second line, pushed right; at 390 px the filters and the sort are one Filter and sort button whose bottom sheet holds every filter and the sort, and a filter's values stay open after a pick; at both widths nothing scrolls sideways.
- **Verified when:** the header's rows read as given at 1440 px with the sidebar closed and open, `document.documentElement.scrollWidth` equals the window's width at 1440 px and 390 px and in both themes, and two picks in one filter's values need one opening of the sheet.

### VP-8: Kept in this browser (covers AC-29, AC-30)

- **Preconditions:** a filter, a sort, Descending and Done last off chosen on the Planning page; the board's own filters set differently.
- **Expectations:** a reload restores the Planning view and the board's view separately; a bad stored value gives the defaults for the parts it spoils.
- **Verified when:** after a reload both pages show their own choices, and with `diskette.planning.view` set to malformed JSON, then to an unknown field, the page opens with the defaults for those parts and no console error.

### VP-9: No match (covers AC-31)

- **Preconditions:** the VP-1 project with a filter that matches rows in one group only, then one that matches none.
- **Expectations:** groups without a match say "No tickets match" under their header, with no match anywhere too, and no message shows above the groups.
- **Verified when:** the messages read as given.

### VP-10: Live updates and speed (covers AC-34, AC-35, AC-36)

- **Preconditions:** the page open with a filter and a sort applied; a second browser and the CLI on the same project; a 500-ticket scratch project for the timing.
- **Expectations:** tickets created, edited, moved or removed elsewhere join, leave and re-sort in place; a conflicting move keeps the server's order with the existing warning; a filter or sort change redraws within 100 ms.
- **Verified when:** each change elsewhere shows on the page with no reload in the place the rules give, the conflict shows the "changed elsewhere" warning, and the time from a filter change and from a sort change to the rows' DOM update on the 500-ticket project is under 100 ms.

### VP-11: Read-only viewer (covers AC-37)

- **Preconditions:** the page served to a viewer without write access.
- **Expectations:** the search, the filters and the sort work; no drag handle, no drag and no keyboard move.
- **Verified when:** the filters and the sort change the rows as for a writer, and Alt+Down and a drag attempt change no file.

### VP-12: The header with no sprints (covers AC-43)

- **Preconditions:** a project with tickets and no sprint, served, at 1440 px and at 390 px; the same page with the sprints request failing.
- **Expectations:** the header keeps the search field, the filter menus (the Filter and sort button at 390 px) and the sort button where a page with sprints has them, each disabled; the Epics button is in its place, enabled with no sprints and disabled when the page cannot load; Plan a sprint stays enabled for a writer.
- **Verified when:** each disabled control is in the header with the `disabled` attribute, Tab passes over them, the Epics button opens the Epics sheet at 390 px with no sprints, and the header's layout matches a page with sprints.

## Amendments

- 2026-11-14, planning: VP-5 changed from "every move changes only the ticket's `sprint:` in its file" to "every move changes the moved ticket's `sprint:` (and its `updated:` stamp), leaves its `rank:` and every other ticket file unchanged". Every edit also writes the `updated:` stamp.
- 2026-11-14, implementation: AC-16 changed from "While the rows are sorted ... under the toolbar" to "While the viewer can write and the rows are sorted ... above the groups". A read-only viewer cannot drag; the approved mockup draws the line in the page column.
- 2026-11-14, implementation: AC-20 changed from "the search field, each filter menu, Clear when a menu has a choice, and the sort button in Tab order before the rows" to the same with Plan a sprint after the sort button. The approved full-width header puts Plan a sprint after the toolbar.
- 2026-11-14, implementation: AC-39, AC-40, AC-41 and AC-42 added; VP-3, VP-6 and VP-7 cover them. From the approved mockup: the Done divider, the full-width header and its second line under 1260 px, and the arrow for the sort's direction.
- 2026-11-14, review: AC-39 changed from "a group shows a done row" to "a group shows an open row and a done row". In a closed sprint or a fully done sprint there is no sort to restart, so the line above the first row says nothing.
- 2026-11-14, review: AC-35 changed from "redraw the rows within 100 ms" to "update the rows in the page's DOM within 100 ms", and VP-10's timing bar with it. Measured on 500 tickets: 26 to 80 ms to the DOM update, 140 to 190 ms to the repaint, which drawing 500 rows costs (caching the sort gave no gain). The user chose the DOM bar and left the paint time to the pagination of DEV-0132.
- 2026-11-17, bug DEV-0164: AC-43 added. The spec was silent on the header while the page has no sprints or cannot load, and the build hid the search field, the filter menus, the sort button and (on an error) the Epics button; the user asked for them shown and disabled. The Epics button stays enabled with no sprints, because the Epics card lists the epics then and the button is how a narrow window reaches it. Clear and the search field's Clear search button are disabled with the controls they clear, as the phone's Filter and sort menu already holds Clear.
- 2026-11-18, bug DEV-0147: AC-32 and AC-33 removed, with the design paragraph and the part of VP-9 that described them. With no match anywhere, the page showed "No tickets match" above groups that each said it too; the user asked for one empty state, and the groups' messages stay because each keeps its header, its "0 of N match" count and its Complete and + buttons. The toolbar's Clear and the search field's Clear search button clear the filters.
