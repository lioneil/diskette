# List every ticket in the repository on a Tickets page

Mockup approved 2026-11-23: progress/mockup/index.html beside this file.

A Tickets page at `/tickets` lists every ticket of the project in one table, in the Planning page's look: the same sticky header with the title, the count, the "/" search field, the filter menus and, on a phone, the Filter and sort menu, and rows drawn with the same parts as the Planning rows. Pressing a column heading sorts the table, the search field and six filter menus narrow it, and a Show archived switch adds the tickets of hidden columns such as Archived. A row opens the ticket in the drawer at `/tickets/<code>`. The table follows the board's live updates, and the sort, the filters and the switch are kept in the browser.

## Decisions

- **A table in the Planning page's style.** The page draws one card of rows with a heading row (Code, Title, Type, Column, Priority, Assignee, Sprint, Points, Updated) whose headings sort it. Planning's rows with a Sort menu in the header were rejected: nine fields read better under column headings, and a heading with `aria-sort` tells a screen reader which column orders the table. The user chose this on 2026-11-23.
- **A generic `DataTable` in `components/display/`.** It is built from the existing `PlainTable`, `TableHead`, `TableBody`, `TableRow` and `TableCell`, as the coding guide's `DataTable` example sketches, and uses Vuetify's names (`headers`, `items`, `itemValue`, `sortBy`, `mustSort`, `customKeySort`, `noDataText`, the `item.<key>` and `header.<key>` slots, `click:row`). A one-off `TicketsTable` drawing its own headings was rejected: pagination (DEV-0129) and every later table would repeat the sort headings, the row keys and the stacked layout.
- **The table sorts its rows in the browser.** `DataTable` orders `items` by `sortBy` itself, starting from the order the items arrive in each time, so a change of direction never compounds: values compare as numbers when both are numbers and otherwise with locale collation with numeric parts, empty values go last in both directions, ties keep the arrival order, and `customKeySort` gives a key its own comparison. The Tickets page passes comparisons for Code (`compareCodes`), Priority (`PRIORITY_RANK`), Column (the project's workflow order), Sprint (`compareCodes`) and Updated (the parsed time). Handing the ordering to the caller was rejected because every caller would write it again; the Planning page keeps its own ordering in `usePlanningView` unchanged.
- **Three presses per heading.** Pressing a heading sorts by that column ascending, pressing it again sorts it descending, and a third press clears the sort: the rows return to the planning order (by rank, then code) and every heading shows the neutral arrow, as Vuetify's table does without `mustSort`. The default is Updated, descending, and a cleared sort is kept like any other. On a phone the Filter and sort menu then checks no field and no direction, and a direction chosen with no field sorts by Updated. The user chose the third press at review on 2026-11-23.
- **The heading row stays in view with CSS.** It is `position: sticky` under the page header inside the page's scroller. A copy of the heading row positioned by script was rejected as needless with a single scroller.
- **A stacked layout at 760 px and narrower.** With `stack`, each row becomes two lines: the cell of the header marked `primary` on the first line, then the other cells in order on the second, with no labels, as the Planning rows look; a header marked `stackHidden` is left out (Code and Type, whose glyph and code join the title's line, and Sprint and Updated). The heading row is visually hidden and stays in the table for assistive technology, with one heading for each drawn cell so each cell is read under its own heading, and its sort buttons leave the Tab order, since the sort moves into the Filter and sort menu. While stacked, the table's elements keep their roles through explicit `role` attributes, because a browser may drop a table element's role when CSS changes its `display`.
- **The rows come from the board's tickets.** With Show archived off, the rows are `useBoard().tickets`, which the live updates already reload. With it on, the page fetches `listTickets('', true)` and fetches it again each time the live updates' `pulse` rises. A second store of tickets for the page was rejected: the board's store already loads and refreshes them.
- **One filter menu builder.** The menu lists that `useBoardFilters` and `usePlanningView` each build today become one composable, `useFilterMenus`, that the board, the Planning page and the Tickets page call with the menus they show. The board's and the Planning page's menus stay as they are.
- **One phone Filter and sort menu.** `PlanningFilterMenu` and `usePlanningFilterMenu` become `FilterSortMenu` and `useFilterSortMenu`, used by the Planning page and the Tickets page. The Planning page's menu stays as it is; the Tickets page's adds a Show archived row.
- **The filters are kept like the Planning page's.** The sort, the filter menus and the Show archived switch are kept in browser storage under `diskette.tickets.view`; the search text lasts until the page is reloaded, as on the Planning page.
- **No count on the page.** The Tickets entry in the sidebar has no count, like the Planning entry, and the page header has none: the pagination footer (DEV-0129) shows the range and the total. The count is still announced after a change (AC-41).
- **A mockup first.** A static mockup of the page at 1440 px and 390 px, in both themes, with a sorted column and a filter applied, is approved before the page is built in Vue.

## User Stories

**US-1. As anyone using the board**, _I want to open Tickets from the sidebar or with G then T_, **so that** _the whole project is one step away_. Where: this ticket.

**US-2. As anyone using the board**, _I want every ticket outside hidden columns in one table with the columns Code, Title, Type, Column, Priority, Assignee, Sprint, Points and Updated_, **so that** _I can review the whole project in one place_. Where: this ticket.

**US-3. As a reviewer**, _I want to sort by pressing a column heading, ascending, then descending, then back to unsorted, with Updated descending by default and the sort remembered in this browser_, **so that** _I can find what is unestimated, oldest or most urgent_. Where: this ticket.

**US-4. As a reviewer**, _I want the search field ("/") and the Type, Priority, Assignee, Label, Sprint and Column menus, with Clear_, **so that** _I can narrow the table the way I narrow the board_. Where: this ticket.

**US-5. As a reviewer**, _I want a Show archived switch, remembered in this browser, that adds the tickets of hidden columns_, **so that** _I can find archived work_. Where: this ticket.

**US-6. As anyone using the board**, _I want pressing a row to open the ticket in the drawer at `/tickets/<code>`, with focus back on the row when the drawer closes_, **so that** _I can review tickets one after another_. Where: this ticket.

**US-7. As a keyboard user**, _I want Tab to reach the search field, the menus, the switch, the column headings and then the table as one stop, with Up, Down, Home, End and Enter inside it_, **so that** _I can use the page without a mouse_. Where: this ticket.

**US-8. As a phone user**, _I want each row stacked on two lines as the Planning rows are at 390 px, with Sprint and Updated hidden and the sort in the Filter and sort menu_, **so that** _the page works on a phone with no sideways scroll_. Where: this ticket.

**US-9. As anyone using the board**, _I want a ticket that the CLI, an agent or another browser creates, changes, moves or deletes to appear, update or leave the table without a reload, keeping my sort, filters and focused row_, **so that** _the table is never stale_. Where: this ticket.

**US-10. As a viewer without write access**, _I want the same table, with tickets opening read-only in the drawer_, **so that** _I can review the project without changing it_. Where: this ticket.

**US-11. As anyone using the board**, _I want clear loading, empty, no-match and error states_, **so that** _I always know what the table is showing_. Where: this ticket.

**US-12. As a screen reader user**, _I want a caption, column headings, `aria-sort` on the sorted heading, and the new count or sort announced after a change_, **so that** _I know what the table shows and what changed_. Where: this ticket.

**US-13. As a reviewer of a large project**, _I want the table split into pages_, **so that** _a long list stays fast to scan_. Where: sibling: DEV-0129 (Paginate the Tickets page's table).

## Acceptance Criteria

- AC-1: The sidebar shall show a Tickets entry under Planning that opens `/tickets` and is marked current while the address is `/tickets` or `/tickets/<code>`. (US-1)
- AC-2: When the user presses G then T outside a text field, the board shall open `/tickets`. (US-1)
- AC-3: The Keyboard shortcuts modal shall list G then T as "Open Tickets" in its Go to rows, and the "/" row shall read "Filter the board, the Planning page or the Tickets page". (US-1)
- AC-4: While Show archived is off, the Tickets page shall list every ticket outside the project's hidden columns, epics and resolved tickets included, one row per ticket. (US-2)
- AC-5: The Tickets page's table shall have the columns Code, Title, Type, Column, Priority, Assignee, Sprint, Points and Updated, and the caption "Tickets". (US-2, US-12)
- AC-6: A row shall show the ticket's code; its title; its type's glyph and name; its column's dot and title; its priority's mark and name; its assignee's avatar and handle, or "Unassigned"; its sprint's code, or nothing; its points, or nothing; and how long ago it was updated, with the full date in its tooltip. (US-2)
- AC-7: Removed 2026-11-23: the page header shows no count.
- AC-8: Removed 2026-11-23: the page header shows no count.
- AC-9: When a browser opens the Tickets page with no saved sort, the table shall be sorted by Updated, descending. (US-3)
- AC-10: When the user presses a sortable heading other than the sorted one, the table shall sort by that column, ascending. (US-3)
- AC-11: When the user presses a heading sorted ascending, the table shall sort by it descending. (US-3)
- AC-12: The table shall order Priority by rank (Critical first when ascending), Column by the project's workflow order, Code and Sprint by prefix and then number, Updated by time, Points as numbers, and Title, Type and Assignee alphabetically, with tickets that have no value last in both directions and ties in the board's ticket order. (US-3)
- AC-13: The sorted heading shall have `aria-sort` set to `ascending` or `descending` and an arrow in the same direction, and every other sortable heading shall show the neutral sort arrow. (US-3, US-12)
- AC-14: When the user changes the sort, the filter menus or the Show archived switch, the page shall save them in browser storage under `diskette.tickets.view`, a cleared sort included, and a reload shall restore them. (US-3, US-4, US-5)
- AC-15: If the saved view cannot be read, in whole or in part, then the page shall use the default for each part it cannot read. (US-3, US-4, US-5)
- AC-16: When the user types in the search field, the table shall show only the tickets whose code or title contain the text, ignoring case. (US-4)
- AC-17: When the user presses "/" outside a text field on the Tickets page, the page shall focus the search field. (US-4, US-7)
- AC-18: The page header shall offer the filter menus Type, Priority, Assignee, Label, Sprint and Column, each offering the values the listed tickets have plus any value chosen earlier, with Unassigned in Assignee and No sprint in Sprint. (US-4)
- AC-19: When the user chooses values in the filter menus, the table shall show only the tickets that match a chosen value in every menu that has one. (US-4)
- AC-20: While any filter menu has a value chosen and the search field is closed, the page header shall show Clear, which empties every menu when pressed. (US-4)
- AC-21: When the user turns Show archived on, the table shall add the tickets of the project's hidden columns, and the Column menu shall offer the hidden columns. (US-5)
- AC-22: When the user presses a row or presses Enter on the focused row, the page shall open that ticket in the drawer over the table and change the address to `/tickets/<code>`. (US-6)
- AC-23: When the user opens `/tickets/<code>` directly, the page shall show the table with that ticket open in the drawer. (US-6)
- AC-24: When the drawer closes, the page shall return the address to `/tickets` and focus the row of the ticket it showed, or the first row when that ticket is no longer listed. (US-6, US-7)
- AC-25: Tab shall reach, in order, the search button (or the search field while it is open), the filter menus, Clear when shown, the Show archived switch, each sortable heading, and then the table as one stop on the focused row. (US-7)
- AC-26: While a row has focus, Up and Down shall move focus to the previous and next row, Home and End to the first and last row, and Enter shall open the focused row. (US-7)
- AC-27: When a sortable heading has focus, Enter and Space shall sort by it as a press does. (US-3, US-7)
- AC-28: While the table is scrolled, the heading row shall stay visible under the page header. (US-2)
- AC-29: While the window is 760 px wide or narrower, each row shall show its type glyph, code and title on the first line and its column, priority, assignee and points on the second, without the Sprint and Updated cells. (US-8)
- AC-30: While the window is 760 px wide or narrower, the page header shall replace the filter menus, Clear and the switch with one Filter and sort button whose menu lists each filter menu, the sort fields with Ascending and Descending, Show archived, and Clear filters while any menu has a value. (US-8)
- AC-31: While the window is 390 px wide, the page shall not scroll sideways. (US-8)
- AC-32: When a ticket is created, changed, moved or deleted by the CLI, an agent or another browser, the table shall show the change without a reload, keeping the sort, the filters, the search text and the focused row. (US-9)
- AC-33: While Show archived is on, when any ticket changes elsewhere, the page shall fetch the tickets of every column again and show the change. (US-5, US-9)
- AC-34: While the board is read-only, the Tickets page shall list and filter the same tickets and open them read-only in the drawer. (US-10)
- AC-35: While the tickets are loading for the first time, the table shall show skeleton rows with a bar in each column, marked busy. (US-11)
- AC-36: While no ticket is listed, the page shall show the Tickets illustration with "No tickets yet." and, for a writer, a New ticket button that opens the new ticket form. (US-11)
- AC-37: While the project has no tickets and the board is read-only, the page shall show "No tickets yet. Create one with" followed by the command `diskette new`. (US-11)
- AC-38: While the search text or the filter menus match no listed ticket, the table shall show "No tickets match" and a Clear filters button that empties the search text and every menu. (US-11)
- AC-39: If the tickets cannot be loaded, then the page shall show "Cannot load the tickets." and a Retry button that loads them again. (US-11)
- AC-40: If the tickets of the hidden columns cannot be loaded while Show archived is on, then the page shall show an error banner "Cannot load the archived tickets." with Retry, and keep listing the tickets outside hidden columns. (US-5, US-11)
- AC-41: When the search text, a filter menu or the Show archived switch changes, the page shall announce the new count 500 ms after the last change, such as "12 of 128 tickets". (US-12)
- AC-42: When the sort changes, the page shall announce it, such as "Sorted by Title, ascending", or "Sort cleared" when the sort is cleared. (US-12)
- AC-43: With 200 tickets listed, a change of sort, or of search text or a filter menu that narrows the rows, shall redraw the table within 200 ms, and a change that returns every row within 250 ms. (US-3, US-4)
- AC-44: The board's and the Planning page's filter menus and the Planning page's Filter and sort menu shall offer the same menus, values and order as before this change. (US-4, US-8)
- AC-45: The command palette shall list "Go to Tickets" with the keys G then T, after Go to Planning, which opens `/tickets` when run. (US-1)
- AC-46: When the user presses a heading sorted descending, the table shall clear the sort and list the rows in the planning order (by rank, then code), with the neutral sort arrow on every sortable heading and no `aria-sort`. (US-3, US-12)

## Design

### Route, page and current view

`web/src/router.js` adds `{ path: '/tickets/:code?', component: TicketsPage }`, with `TicketsPage` loading `web/src/pages/tickets/[code].vue`, which calls `useRecentRecorder()` and renders `TicketsMainWindow`, as `pages/planning/[code].vue` does. `useCurrentView` returns `tickets` for `/tickets` and its ticket routes, and `useTicketRoute`'s base is `/tickets` for that view, so `open(code)` goes to `/tickets/<code>` and `close()` to `/tickets`. Tested in the existing `useCurrentView` and `useTicketRoute` tests.

### Sidebar and shortcuts

`Sidebar.vue` adds a `NavRow` to `/tickets` after Planning, active while the view is `tickets`, with a new `IllustrationTickets.vue`, the Streamline Freehand Accounting Invoice drawing without its dollar sign, in the two tones of the other nav illustrations. `useShortcutTable.js` adds `{ keys: ['G', 'then', 'T'], label: 'Open Tickets', sequence: ['g', 't'], action: 'tickets' }` after the Planning row, and `useShortcuts.js` maps `tickets` to `router.push('/tickets')`, and `useCommands.js` adds "Go to Tickets" (`IconTable`, keys G then T) after Go to Planning. The "/" row's label becomes "Filter the board, the Planning page or the Tickets page", and the Esc row's label names the Tickets page too. Tested in the existing shortcut table and shortcuts tests.

### `DataTable`

A new component, `web/src/components/display/DataTable.vue`, drawn with `PlainTable` and its parts in a bordered `Sheet` card like a Planning group.

- Props: `headers` (array of `{ key, title, sortable = true, align = 'start', width, primary = false, stackHidden = false, stackEnd = false }`, where `width` is the column's width in pixels as Vuetify's headers take it, and `stackEnd` puts the cell at the end of the stacked second line), `items` and `itemValue` from `makeItemsProps` (with `itemValue` defaulting to `id`), `sortBy` (array of `{ key, order: 'asc' | 'desc' }`, `v-model:sortBy`), `mustSort` (Boolean), `customKeySort` (object of comparison functions by key), `caption` (String), `stack` (Boolean), `loading` (Boolean) and `noDataText` (String).
- Slots: `item.<key>` (`{ item, index, stacked }`) for a cell, `header.<key>` (`{ header }`) for a heading, `no-data` for the body while `items` is empty, and `loading` for the body while `loading` is true; without a `loading` slot, the table draws eight skeleton rows with a bar in each shown column.
- Event: `click:row` with `(event, { item, index })`, fired by a press on a row or Enter on the focused row. Enter's default action is prevented, so a control that takes focus from the handler is not pressed by the same keystroke.
- Sorting: a sortable heading's text is a `Button` inside the `th`, with the arrow icon after it (`IconArrowUp`, `IconArrowDown`, or `IconArrowUpDown` while unsorted); the `th` has `aria-sort` while sorted. A press emits the next `sortBy`: with `mustSort`, by the rule in Decisions; without it, a third press on the sorted heading empties `sortBy` and the rows keep the order they arrive in, as Vuetify's table does. The shown rows are `items` ordered by `sortBy` with the comparison in Decisions, recomputed from `items` on every change.
- Rows: each `tr` is keyed by its `itemValue`. One row at a time has `tabindex="0"` and the others `-1`; Up, Down, Home and End move focus, and the focused row's key is kept when `items` changes, falling back to the row at the same index, then the last row. A `focusRow(value)` method is exposed so a caller can return focus to a row.
- Columns: while any header has a `width`, the table has a fixed layout, so sorting or filtering never moves a column; the primary column takes the width the others leave, and its text ends in an ellipsis.
- Heading row: `position: sticky; top: var(--data-table-sticky-top, 0)`, with a background so rows scroll under it.
- Stack: while `stack` is set and `useMediaQuery('(max-width: 760px)')` matches, the table is stacked: `thead` is visually hidden, each `tr` is a two-line grid (the primary cell's line, then the other cells in a row), `stackHidden` cells are not drawn, and the `table`, `tr`, `th` and `td` keep explicit `role` attributes.
- Tests: a new `web/tests/DataTable.test.js` for the headings (`scope`, `aria-sort`, arrows), the sort cycle with and without `mustSort`, the comparison (numbers, collation, empty last in both directions, ties, `customKeySort`), the slots, `click:row` from a press and from Enter, the row keys, focus kept across an `items` change, and the stacked roles.

### `useTicketsView`

A new composable, `web/src/composables/useTicketsView.js`, holding the page's state at module level as `usePlanningView` does: `filters` (`type`, `priority`, `assignee`, `label`, `sprint`, `column`), `sortBy` (default `[{ key: 'updated', order: 'desc' }]`) and `archived` (default `false`), saved together under `PREFERENCES.ticketsView` (`diskette.tickets.view`) by one watcher created once in a detached `effectScope`, and restored part by part with the default kept for any part it cannot read. The search text is a module-level ref, like `usePlanningFilter`'s.

- `rows`: the source tickets (`useBoard().tickets`, or the fetched list of every column while `archived` is on) filtered with `matchesText` and `matchesFilters`.
- `listed`: the count of source tickets; `count`: "128 tickets", "1 ticket" or "12 of 128 tickets".
- The archived list: fetched with `listTickets('', true)` when `archived` turns on, again 150 ms after the last rise of `useLiveUpdates().pulse` while it is on and the page is open (a return to the page with it on fetches once), with its own `error` and `retry`. Turning it on clears the previous list and error until the fetch answers.
- `state`: `loading` until the board's tickets first load, `error` when that load failed and nothing is listed, `empty` when the project has no tickets, else `ready`.
- Announcements through `useAnnounce`: the count 500 ms after the search text, a menu or the switch last changed, and the sort's sentence when `sortBy` changes.
- Tests: a new `web/tests/useTicketsView.test.js` for the filtering, the counts and their wording, the storage round trip and partial restore, the archived fetch and refetch on `pulse`, and the states.

### `useFilterMenus`

A new composable, `web/src/composables/useFilterMenus.js`, building the menu list from the tickets, the chosen filters and the keys a page shows, with the option shapes and order `useBoardFilters` and `usePlanningView` build today: Type by name, Priority by rank, Assignee by name with Unassigned last, Label by name, Sprint by name with No sprint last, and Column from the column names the caller passes plus any chosen earlier. `useBoardFilters` calls it for Type, Priority, Assignee, Label and Sprint over the board's tickets; `usePlanningView` calls it for Type, Priority, Assignee, Label and Column and keeps its Epic menu; the Tickets page calls it for all six, passing the columns outside hidden ones, or every column while Show archived is on. The existing `useBoardFilters` and `usePlanningView` tests stay green unchanged, and a new `web/tests/useFilterMenus.test.js` covers each menu's values and order.

### `FilterSortMenu`

`PlanningFilterMenu.vue` becomes `web/src/components/board/FilterSortMenu.vue`, taking `items` and `count` as props and emitting `pick`, and `usePlanningFilterMenu.js` becomes `useFilterSortMenu.js`, taking the view's filters, menus, sort items and picks and an optional list of extra rows. The Planning header passes its view and gets the same menu as today; the Tickets header passes its view, the sort fields with Ascending and Descending, and a Show archived row with `role: 'menuitemcheckbox'`. The existing Planning menu test moves with the files and stays green.

### `TicketsHeader`

A new component, `web/src/components/tickets/TicketsHeader.vue`, laid out as `PlanningHeader.vue`: `PageHeader sticky wrap`, `SearchHeader` (label "Filter by code or title", shortcut "/"), `PageHeaderTitle` "Tickets", then in the append slot the six `FilterPopover`s, Clear, a `Divider` and a `Switch` "Show archived"; at 760 px and narrower, `FilterSortMenu` takes the place of the menus, Clear and the switch. The search button shows while the state is `ready`; the menus and Clear are disabled while it is `error` or `empty`, and the switch stays enabled, as the approved mockup draws it, so a project whose tickets are all in hidden columns can list them.

### `TicketsTable`

A new component, `web/src/components/tickets/TicketsTable.vue`, rendering `DataTable` with `caption="Tickets"`, `item-value="code"`, `must-sort`, `stack`, `v-model:sort-by` bound to the view's `sortBy`, the headers in AC-5 (Title primary; Code, Type, Sprint and Updated `stackHidden`), the `customKeySort` comparisons from Decisions, and cell slots: `TicketLine` for the primary cell while stacked, `TypeGlyph` with the type's name, `ColumnStatus`, `PriorityMark` with the priority's name, `AvatarLabel` (or the nobody avatar with "Unassigned"), the sprint code, the points `Badge`, and `RelativeTime`. While stacked, the second line shows the dot, the priority mark, the avatar and the points without their names, each with a `VisuallyHidden` name as `PlanningRow` has. `click:row` opens the ticket with `useTicketRoute().open`.

### `TicketsMainWindow`

A new component, `web/src/components/tickets/TicketsMainWindow.vue`, with the Planning page's scroller and centered column: `TicketsHeader`, then by `state` the table's skeleton rows, the error `EmptyState` with Retry (`useRetryButton`), the empty `EmptyState` with `IllustrationTickets` and New ticket (`useNewTicketModal`) or the `diskette new` command for a reader, or the archived error `Banner` and `TicketsTable` with its `no-data` slot holding "No tickets match" and Clear filters. The drawer is `Scrim` and `ItemDetail` teleported to `#overlays`, as on the Planning page; when it closes, the window calls the table's `focusRow` with the closed code.

## Verification Plan

### VP-1: Reaching the page (covers AC-1, AC-2, AC-3, AC-45)

- **Preconditions:** `diskette serve` on a scratch copy of this repository's tickets, opened in a browser at 1440 px.
- **Expectations:** the sidebar's Tickets entry, G then T and the palette's Go to Tickets open `/tickets`, the entry is marked current there and on `/tickets/<code>`, and the shortcuts modal lists the new and changed rows.
- **Verified when:** each path opens `/tickets`, the entry has `aria-current="page"` on both addresses, and the modal's rows read as AC-3 states; the shortcut table, command and router tests pass.

### VP-2: The table and its rows (covers AC-4, AC-5, AC-6, AC-28)

- **Preconditions:** the scratch copy, with tickets in every column including Done and Archived, an epic, a ticket with no assignee, sprint or points.
- **Expectations:** the table lists every ticket outside hidden columns with the nine columns and the cell contents AC-6 names, and the heading row stays under the page header while scrolling.
- **Verified when:** the row count equals `diskette list --json` without `--all`, no Archived ticket is listed, the empty cells are blank, and the heading row is visible after scrolling to the last row.

### VP-3: Sorting (covers AC-9, AC-10, AC-11, AC-12, AC-13, AC-27, AC-42, AC-46)

- **Preconditions:** the scratch copy with a fresh browser profile.
- **Expectations:** the table opens sorted by Updated, descending; each heading sorts ascending on its first press, descending on the next and clears the sort on the third, by the order AC-12 gives; `aria-sort` and the arrows follow; Enter and Space sort as a press; the sort is announced.
- **Verified when:** the `DataTable` tests for the cycle and the comparison pass, and in the browser the first and last rows of each column's sort match the order AC-12 gives, with the empty values last in both directions.

### VP-4: Search and filters (covers AC-16, AC-17, AC-18, AC-19, AC-20, AC-41)

- **Preconditions:** the scratch copy at 1440 px.
- **Expectations:** "/" focuses the field; typing narrows the rows by code or title; each menu offers the values AC-18 gives and narrows the rows; Clear empties the menus; the count "N of M tickets" is announced.
- **Verified when:** the `useTicketsView` and `useFilterMenus` tests pass, and in the browser a search and a two-menu filter show the rows `diskette list` returns for the same query.

### VP-5: Show archived and the kept view (covers AC-14, AC-15, AC-21, AC-33, AC-40)

- **Preconditions:** the scratch copy with at least one Archived ticket.
- **Expectations:** the switch adds the Archived tickets and the hidden columns to the Column menu; an archive by the CLI while it is on shows without a reload; a failed fetch shows the banner and keeps the other rows; a reload restores the sort, the menus and the switch, and an unreadable saved value gives the defaults.
- **Verified when:** the `useTicketsView` tests for the fetch, the refetch on `pulse`, the failure and the storage restore pass, and in the browser the row count with the switch on equals `diskette list --all --json`.

### VP-6: The drawer and keyboard (covers AC-22, AC-23, AC-24, AC-25, AC-26)

- **Preconditions:** the scratch copy at 1440 px, keyboard only.
- **Expectations:** Tab follows the order AC-25 gives; the arrow keys, Home and End move between rows; Enter and a press open the drawer at `/tickets/<code>`; a direct visit to `/tickets/<code>` opens it; closing it returns to `/tickets` with focus on the row.
- **Verified when:** each step behaves as stated in the browser, and the `DataTable` key tests pass.

### VP-7: The phone layout (covers AC-29, AC-30, AC-31)

- **Preconditions:** the scratch copy at 390 px in both themes.
- **Expectations:** each row is two lines as AC-29 gives, the Filter and sort button holds the menus, the sort and Show archived, and the page has no sideways scroll.
- **Verified when:** in the browser `document.documentElement.scrollWidth` equals the window's width, the rows show the two lines, and each menu row works.

### VP-8: Live updates and the read-only board (covers AC-32, AC-34)

- **Preconditions:** the scratch copy served once with write access and once read-only, with the page open, sorted by Title and filtered.
- **Expectations:** `diskette new`, `diskette edit`, `diskette move` and `diskette delete` from a terminal show in the table without a reload, keeping the sort, the filters, the search text and the focused row; a read-only board lists the same rows and opens tickets read-only.
- **Verified when:** each command's change shows within the live update's delay with the view unchanged, and the read-only drawer has no edit controls.

### VP-9: Loading, empty, no-match and error states (covers AC-35, AC-36, AC-37, AC-38, AC-39)

- **Preconditions:** a scratch project with no tickets, served with and without write access; the scratch copy with the browser blocking `/api/v1/tickets` before the page loads.
- **Expectations:** the skeleton rows while loading, the empty state for a writer and for a reader, the no-match row with Clear filters, and the error state with Retry, each with the copy the criteria give.
- **Verified when:** each state shows its copy in the browser, and the `useTicketsView` state tests pass.

### VP-10: Speed (covers AC-43)

- **Preconditions:** a scratch project with 200 tickets, the page open at 1440 px.
- **Expectations:** a sort, a search keystroke and a menu choice that narrow the rows each redraw the table within 200 ms; a menu choice or a cleared search that returns every row redraws it within 250 ms.
- **Verified when:** the browser's timing from the input event to after the next paint is within those limits for each, the worst of six runs.

### VP-11: The board and the Planning page unchanged (covers AC-44)

- **Preconditions:** the branch built, the scratch copy served.
- **Expectations:** the board's menus, the Planning page's menus and the Planning page's Filter and sort menu offer the same menus, values and order as on `main`.
- **Verified when:** the full web suite passes with the existing board and Planning tests unchanged, and the menus match `main` side by side in the browser.

## Amendments

- 2026-11-23, planning: AC-45 added. The command palette lists Go to the board and Go to Planning, so the Tickets page needs its own entry to be reached the same ways.
- 2026-11-23, planning: VP-9's preconditions changed from "the server stopped after the page loads" to "the browser blocking `/api/v1/tickets` before the page loads". A server stopped after a load leaves the tickets listed, so the error state never shows.
- 2026-11-23, mockup: AC-7 changed from "While no filter text and no menu value is set" to "While tickets are listed and no filter text and no menu value is set". The approved mockup shows no count while the tickets load, while the project has none and after a failed load.
- 2026-11-23, mockup: AC-35 changed from "skeleton rows marked busy" to "skeleton rows with a bar in each column, marked busy", as the approved mockup draws them; `DataTable` draws them when no `loading` slot is given.
- 2026-11-23, mockup: AC-39 changed from "the server error illustration with "Cannot load the tickets."" to "Cannot load the tickets."". The approved mockup draws no illustration, and the server error illustration reads 503 when the browser is offline.
- 2026-11-23, implementation: `DataTable` headers take `width` and `stackEnd`, and a table with widths has a fixed layout, as the approved mockup's columns are fixed. Enter on a row prevents its default action: in Chromium the drawer's close button took focus during the keystroke and the same keystroke pressed it, closing the drawer it had opened.
- 2026-11-23, review: the stacked layout's heading row has one heading per drawn cell and keeps its sort buttons out of the Tab order. With every heading drawn over five cells, a screen reader read each cell under the wrong heading, and Tab stopped nine times on hidden buttons.
- 2026-11-23, review: AC-36 changed from "While the project has no tickets" to "While no ticket is listed", and the Show archived switch stays enabled in the empty and error states, as the approved mockup draws it. A project whose tickets were all in hidden columns showed the empty state with the one control that lists them disabled.
- 2026-11-23, review: the archived refetch waits 150 ms after the last live event, as the board's reload does, and runs only while the page is open; a return to the page with the switch on fetches once. Each event in a burst started a full fetch, and the fetches went on from the other pages.
- 2026-11-23, verification: AC-8 and AC-20 changed from "While filter text or a menu value is set" and "While any filter menu has a value chosen" to add "and the search field is closed". The open search field covers the header row, as the approved mockup draws it and as the board and the Planning page do, and a field holding text stays open; the count is announced while it is open (AC-41).
- 2026-11-23, verification: AC-43 changed from "With 500 tickets listed, a change of sort, search text or filter menu shall redraw the table within 200 ms" to the 200-ticket bar above, and VP-10 with it. At 500 tickets a sort took 255 ms and a return to the full list 482 ms (medians); three fixes failed, since the cost is about 30 components per row and the layout of the whole table. The user chose to keep every ticket on one page here and move the 500-ticket bar to DEV-0129, which pages the table. At 200 tickets the medians are 122 ms for a sort and 223 ms for a return to the full list, the cost of mounting the rows again.
- 2026-11-23, review: AC-7 and AC-8 removed, with the count in US-2 and US-4: the page header shows no count. The user moved the count to the pagination footer of DEV-0129, whose range shows the total; the count is still announced after a change (AC-41).
- 2026-11-23, review: AC-11 changed from "When the user presses the sorted heading, the table shall reverse the sort's direction" to "When the user presses a heading sorted ascending, the table shall sort by it descending"; AC-46 added for the third press, which clears the sort; AC-14 keeps a cleared sort and AC-42 announces "Sort cleared". The user asked for a third press that returns the table to unsorted.
- 2026-11-23, review: the Tickets illustration is the Streamline Freehand Accounting Invoice drawing without its dollar sign, as the user chose; the first drawing read lighter than the Planning one at 20 px.
