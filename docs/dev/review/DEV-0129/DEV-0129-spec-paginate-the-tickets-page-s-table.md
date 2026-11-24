# Paginate the Tickets page's table

Mockup approved 2026-11-24: progress/mockup/index.html beside this file.

The Tickets page's table shows one page of tickets at a time, 50 by default. A footer under the table shows the range of the rows shown ("51 to 100 of 128"), a Rows per page menu (25, 50 or 100, kept in this browser) and Previous, page number and Next buttons. The page number is in the address (`/tickets?page=3`), so a reload, the browser's Back, a shared link and opening and closing a ticket keep it. A new search, filter, sort, Show archived or page size starts again from page 1, and a live update keeps the page unless it no longer exists. The paging belongs to `DataTable`, so every later table can page by setting two props, and the Planning page's groups (DEV-0132) reuse the address handling.

## Decisions

- **The table pages its rows in the browser.** `DataTable` cuts its sorted rows to the current page. Slicing the rows in the Tickets page was rejected: `DataTable` sorts its own items, so a page cut before the sort would hold the wrong rows. Server-side paging is out of scope: the page pages the list `GET /api/v1/tickets` already returns, which a local repository keeps small enough to load whole.
- **Vuetify's names and Vuetify's split.** `DataTable` takes `page`, `itemsPerPage` and `itemsPerPageOptions` (`v-model:page`, `v-model:items-per-page`), as `VDataTable` does. A `Pagination` control in `components/controls/` holds only the page buttons, with `modelValue` and `length`, as `VPagination` does, and a `DataTableFooter` in `components/display/` sets the Rows per page menu and the range around it, as `VDataTableFooter` does. One `Pagination` holding the menu, the range and the buttons, as the ticket first described it, was rejected because Vuetify's `VPagination` is the page buttons alone. The user approved the split on 2026-11-24.
- **One shared composable keeps the page in the address.** `usePageUrl(resetOn)` reads `?page=` from the current route and writes it with `router.replace`, as `useFilterUrl` writes the board's filters, and returns to page 1 when any of the refs it is given changes. A Tickets-only composable was rejected: the Planning page's groups (DEV-0132) need the same address handling, and the only Tickets-specific part is which state resets the page. The user chose the shared composable on 2026-11-24.
- **A page change replaces the history entry.** Back leaves the Tickets page and a return comes back to the page it showed; Back does not step through the pages one by one. A history entry per page was rejected: a page that a live update removes would leave a Back entry to a page that no longer exists, and the board's filters already change the address without history entries.
- **The table resets the page for its own controls, the page for its own state.** `DataTable` returns to page 1 when its sort or its page size changes, as Vuetify's `setItemsPerPage` does; `usePageUrl` returns to page 1 when the Tickets page's search text, filters or Show archived change. The table cannot tell a filter change from a live update by its items alone, so the page names the state that resets it.
- **The table moves to the last page when its page no longer exists, never while loading.** `DataTable` clamps the page to the last page when its rows shrink, as Vuetify's `providePagination` does. While `loading` is set it keeps the page, so a reload of `/tickets?page=8` is not clamped against an empty list. The Tickets page counts the table as loading until the first archived fetch settles while Show archived is on, so a shared link to a page of the archived list is not clamped against the shorter board list; the table draws its skeleton rows meanwhile.
- **The page size is kept with the rest of the view.** `itemsPerPage` joins the object under `diskette.tickets.view`, beside the filters, the sort and Show archived. A new `PREFERENCES` key was rejected: the view's object already holds the table's sort.
- **At most seven page slots.** With more than seven pages, the buttons are the first page, the last page and the current page with its neighbours, with an ellipsis for each gap, and always seven slots so the buttons never shift: "1 2 3 4 5 … 12", "1 … 4 5 6 … 12", "1 … 8 9 10 11 12".
- **The phone footer keeps the range.** At 760 px and narrower the footer's first line holds the Rows per page menu and the range, and its second line Previous, "Page 2 of 3" and Next. The ticket put the menu alone on its line; the range moves up beside it so the page's only count stays on a phone. The user approved this on 2026-11-24.
- **A mockup first.** A static mockup of the table's footer on a middle page, at 1440 px and 390 px, in both themes, is approved before the footer is built in Vue. The user approved it on 2026-11-24 with the current page button filled with the accent color, Previous and Next as icon buttons, and the footer inside the table's card under the last row.

## User Stories

**US-1. As anyone using the board**, _I want the Tickets table to show one page of 50 tickets with "51 to 100 of 128" under it_, **so that** _a long list is quick to scan and I know where I am in it_. Where: this ticket.

**US-2. As anyone using the board**, _I want Previous, page number and Next buttons under the table_, **so that** _I can move through the rest of the list_. Where: this ticket.

**US-3. As anyone using the board**, _I want to pick 25, 50 or 100 rows per page and have this browser remember it_, **so that** _the page fits how I read_. Where: this ticket.

**US-4. As anyone sharing a position**, _I want the page in the address (`/tickets?page=3`), kept on a reload, on Back, and when I open and close a ticket_, **so that** _a link or a return brings me to the same rows_. Where: this ticket.

**US-5. As anyone narrowing the list**, _I want a new search, filter, sort, Show archived or page size to start from page 1_, **so that** _I never land on an empty or unrelated page_. Where: this ticket.

**US-6. As anyone watching the board**, _I want a live update to keep my page, and to move to the last page when mine no longer exists_, **so that** _the CLI or an agent never pulls me away_. Where: this ticket.

**US-7. As a keyboard or screen reader user**, _I want the page buttons to be a navigation named "Pagination" with the current page marked, focus on the first row after a page change, and the range announced_, **so that** _I can page without a mouse and know what changed_. Where: this ticket.

**US-8. As a phone user at 390 px**, _I want a compact two-line footer_, **so that** _paging works with no sideways scroll_. Where: this ticket.

**US-9. As anyone with 500 tickets**, _I want a sort, search, filter or page change to redraw the table within 200 ms_, **so that** _the table feels instant_. Where: this ticket.

## Acceptance Criteria

- AC-1: While the table has rows and is not loading, the `DataTable` shall show only the rows of the current page, `itemsPerPage` rows in sort order. (US-1)
- AC-2: The Tickets page shall show 50 rows per page until the viewer picks another page size. (US-1, US-3)
- AC-3: While the table has rows and is not loading, the `DataTable` shall show a footer under the table with the range of the rows shown over the rows the search and filters leave, such as "51 to 100 of 128". (US-1)
- AC-4: The Tickets page header shall show no count. (US-1)
- AC-5: While the rows fill more than one page, the footer shall show Previous, the page number buttons and Next. (US-2)
- AC-6: While there are more than seven pages, the `Pagination` shall show seven slots: the first page, the last page, the current page and its neighbours, and an ellipsis for each gap, such as "1 2 3 4 5 … 12", "1 … 4 5 6 … 12" and "1 … 8 9 10 11 12". (US-2)
- AC-7: While the first page is shown, the `Pagination` shall disable Previous. (US-2)
- AC-8: While the last page is shown, the `Pagination` shall disable Next. (US-2)
- AC-9: When a page number button, Previous or Next is pressed, the `DataTable` shall show that page. (US-2)
- AC-10: While the rows fit on one page, the footer shall hide the `Pagination` and keep the range and the Rows per page menu. (US-1, US-3)
- AC-11: When the viewer picks 25, 50 or 100 in the Rows per page menu, the `DataTable` shall show that many rows per page. (US-3)
- AC-12: When the page size changes, the Tickets page shall keep it in this browser's storage under `diskette.tickets.view`, so a reload shows the same page size. (US-3)
- AC-13: If the stored page size is missing or is not 25, 50 or 100, then the Tickets page shall show 50 rows per page and keep the rest of the stored view. (US-3)
- AC-14: When the page changes to a page other than 1, the Tickets page shall write it to the address as `?page=N` without adding a history entry. (US-4)
- AC-15: When the page changes to page 1, the Tickets page shall remove `page` from the address. (US-4)
- AC-16: When the Tickets page loads with `?page=N` in the address and N is one of its pages, the page shall show page N. (US-4)
- AC-17: If `?page=` is not a whole number of 1 or more, then the Tickets page shall show page 1 with no `page` in the address. (US-4)
- AC-18: When a row is opened on a page other than 1, the address shall keep the page, such as `/tickets/DEV-0042?page=3`. (US-4)
- AC-19: When the drawer closes, the address shall return to the page it was opened from, such as `/tickets?page=3`. (US-4)
- AC-20: When the viewer leaves the Tickets page and comes back with the browser's Back, the Tickets page shall show the page it showed before. (US-4)
- AC-21: When the search text, a filter menu, the sort, Show archived or the page size changes, the Tickets page shall show page 1. (US-5)
- AC-22: When a live update changes the rows and the current page still exists, the Tickets page shall keep the current page. (US-6)
- AC-23: If a change leaves fewer pages than the current page number, then the `DataTable` shall show the last page. (US-6)
- AC-24: While the table is loading, including while Show archived is on and its first fetch has not settled, the `DataTable` shall keep the page number the address gives. (US-4, US-6)
- AC-25: While the page is loading, while the repository has no tickets, while no ticket matches the search and filters, and after a failed load, the Tickets page shall show no footer. (US-1)
- AC-26: The `Pagination` shall be a `nav` element named "Pagination". (US-7)
- AC-27: The `Pagination` shall mark the current page's button with `aria-current="page"`. (US-7)
- AC-28: The `Pagination` shall name Previous "Previous page", Next "Next page" and each page number button "Page N". (US-7)
- AC-29: When the page changes from the footer, the `DataTable` shall move focus to the first row of the new page. (US-7)
- AC-30: When the page or the page size changes from the footer, the `DataTable` shall announce the range through `useAnnounce`, such as "Showing 51 to 100 of 128". (US-7)
- AC-31: When Tab leaves the table, the footer shall take focus in this order: the Rows per page menu, Previous, each page number button, then Next. (US-7)
- AC-32: While the Rows per page menu is closed and focused, the arrow keys shall change the page size without opening it. (US-7)
- AC-33: When Home or End is pressed on a row, the `DataTable` shall move focus to the first or the last row of the current page. (US-7)
- AC-34: When the drawer closes, the Tickets page shall return focus to the ticket's row when it is on the current page, and to the first row of the page when it is not. (US-7)
- AC-35: The footer's text shall have a contrast of at least 4.5:1 against its background in both themes. (US-7)
- AC-36: At wider than 760 px, the footer shall show the Rows per page menu, the range and the `Pagination` on one line. (US-8)
- AC-37: At 760 px and narrower, the footer shall show the Rows per page menu and the range on its first line, and Previous, "Page 2 of 3" and Next on its second line. (US-8)
- AC-38: At 390 px, the Tickets page shall have no sideways scroll. (US-8)
- AC-39: With 500 tickets listed, a change of sort, search text, filter menu or page shall redraw the table within 200 ms, from the input event to after the next paint. (US-9)
- AC-40: When Enter or Space is pressed on a footer button, the footer shall press that button. (US-7)

## Design

### `DataTable` and `useDataTable`

- New props, with Vuetify's names: `page` (Number, default 1, `v-model:page`), `itemsPerPage` (Number, default 10, `v-model:items-per-page`) and `itemsPerPageOptions` (Array of numbers, default `[10, 25, 50, 100]`). New events: `update:page` and `update:itemsPerPage`, added to the call-signature `@type` of `defineEmits`.
- `useDataTable` keeps the sorted rows and cuts them to the page: rows `(page - 1) * itemsPerPage` to `page * itemsPerPage`. Up, Down, Home and End move between the rows of the current page, Tab reaches one of them, and `focusRow` picks the first of them when no row has the value it is given.
- The page count is `ceil(rows / itemsPerPage)`, at least 1. When the page is past the last page and `loading` is false, the table emits `update:page` with the last page.
- When `sortBy` or `itemsPerPage` changes, the table emits `update:page` with 1, unless it is already 1.
- A page change from the footer emits `update:page` and, once the new page is drawn, moves focus to its first row. A page size change from the footer emits `update:itemsPerPage`.
- The footer is drawn under the rows, inside the table's sheet, while `loading` is false and the rows are not empty.
- Tests: `web/tests/useDataTable.test.js` (the page cut, the page count, the clamp and its hold while loading, the resets on sort and page size, Home and End on a page) and `web/tests/DataTable.test.js` (the footer shown and hidden, `update:page` from the footer, focus on the first row).

### `Pagination` and `usePagination`

- A control in `components/controls/`, made of `Button` atoms: a `nav` named "Pagination" holding Previous (`IconChevronLeft`, named "Previous page"), the page number buttons ("Page N", the current one with `aria-current="page"`) and Next (`IconChevronRight`, named "Next page"). An ellipsis is text hidden from assistive technology.
- Props: `modelValue` (Number, the current page) and `length` (Number, the page count), as `VPagination` names them. Event: `update:modelValue` with the page pressed.
- `usePagination` computes the slots: every page while `length` is seven or fewer; else seven slots by the rule in Decisions.
- At 760 px and narrower it draws Previous, "Page N of M" and Next.
- Tests: a new `web/tests/Pagination.test.js` and `web/tests/usePagination.test.js` (the slots at the start, the middle and the end, `aria-current`, the names, Previous and Next disabled at the ends, `update:modelValue`).

### `DataTableFooter`

- A molecule in `components/display/`: the Rows per page menu (`SelectField`, its label "Rows per page", its items the table's `itemsPerPageOptions`), the range ("A to B of N") and the `Pagination`, which it leaves out while there is one page.
- Props: `page`, `pageCount` (the table's page count, so it is computed once), `itemsPerPage`, `itemsPerPageOptions` and `itemsLength`, with `DataTable`'s defaults. Events: `update:page` and `update:itemsPerPage`.
- `useDataTableFooter(props, onPage, onItemsPerPage)` computes the range and the menu's items. A press on the current page or a pick of the current size changes nothing. Once a page change from the footer has reached its props, or a page size change has reached them together with the reset to page 1, it announces "Showing A to B of N" through `useAnnounce`; a change from elsewhere (a clamp, a reset, a live update) announces nothing.
- Layout by the responsive criteria AC-36 and AC-37; the approved mockup sets the spacing, the order on the line and the colors.
- Tests: new `web/tests/DataTableFooter.test.js` and `web/tests/useDataTableFooter.test.js` (the range on the first, a middle and the last page, the `Pagination` left out on one page, the events, the announcement).

### `usePageUrl`

- `usePageUrl(resetOn)` returns a writable computed page. Reading parses `route.query.page`: a whole number of 1 or more is the page, and anything else is 1. Writing calls `router.replace` with the current path and query, setting `page` for a page past 1 and removing it for page 1.
- When the address holds a `page` that reads as 1 (`0`, `-2`, `abc`, `2.5`, `1`), the composable removes it with `router.replace`.
- `resetOn` is a list of refs or reactive objects; a change to any of them (deep) writes page 1.
- Called once from the component that draws the table; its watchers end with that component's scope.
- Tests: a new `web/tests/usePageUrl.test.js` (reading good and bad values, the replace with the other query keys kept, page 1 removing the key, a reset from a ref and from a reactive object).

### `useTicketRoute`

- Opening and closing a ticket keeps the `page` key of the address on every view, beside the board's filter keys: `/tickets?page=3` opens `/tickets/DEV-0042?page=3` and closes back to `/tickets?page=3`.
- Tests: `web/tests/useTicketRoute.test.js` gains the open and the close with a page.

### The Tickets page

- `useTicketsView` adds `itemsPerPage` (default 50) to the saved view; restoring it keeps 50 unless the stored value is 25, 50 or 100. It also returns whether the first archived fetch is still running while Show archived is on.
- `TicketsTable` calls `usePageUrl([text, filters, archived])` and binds `v-model:page`, `v-model:items-per-page` and `:items-per-page-options="[25, 50, 100]"` on its `DataTable`. Its `loading` is the page loading or the first archived fetch running.
- `useTicketsDrawerFocus` is unchanged: `focusRow` already picks the first row the table shows when no row has the code, which is now the first row of the page.
- Tests: `web/tests/useTicketsView.test.js` (the page size saved, restored and defaulted) and `web/tests/TicketsMainWindow.test.js` (the footer on a page of the Tickets page, the address written by a page change).

## Verification Plan

### VP-1: Paging and the footer (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10)

- **Preconditions:** `diskette serve` on a scratch copy of this repository's tickets (N listed, between 151 and 200, so four pages of 50), opened in a browser at 1440 px with the default view; and a second scratch copy topped up to 500 tickets.
- **Expectations:** the table shows 50 rows with "1 to 50 of N" and the page buttons under them; pressing Next, a page number and Previous moves between the pages; the 500-ticket copy shows the seven-slot window; a filter that leaves fewer than 50 rows shows "1 to M of M" with no page buttons.
- **Verified when:** each page shows the expected rows in sort order and the expected range, Previous is disabled on page 1 and Next on page 4, the 500-ticket copy shows "1 2 3 4 5 … 10", "1 … 4 5 6 … 10" and "1 … 6 7 8 9 10" on pages 1, 5 and 10 at 50 rows per page, the header shows no count, and the unit tests for `useDataTable`, `Pagination`, `usePagination` and `DataTableFooter` pass.

### VP-2: Page size (covers AC-11, AC-12, AC-13)

- **Preconditions:** the scratch copy of this repository's tickets in a browser.
- **Expectations:** picking 25 shows 25 rows and the page count for 25, a reload keeps 25, and a stored value of 30 or an unreadable stored view shows 50 rows.
- **Verified when:** the row count, the range and `localStorage['diskette.tickets.view']` match after each step, and the `useTicketsView` tests pass.

### VP-3: The address (covers AC-14, AC-15, AC-16, AC-17, AC-18, AC-19, AC-20)

- **Preconditions:** the scratch copy of this repository's tickets in a browser.
- **Expectations:** moving to page 3 writes `?page=3` without a history entry, page 1 removes it, a reload and a pasted link keep page 3, opening and closing a row keeps the page in the address, Back from the board returns to page 3, and `?page=0`, `?page=abc` and `?page=2.5` show page 1 with no `page` in the address.
- **Verified when:** the address and the shown range match each expectation, `history.length` does not grow on a page change, and the `usePageUrl` and `useTicketRoute` tests pass.

### VP-4: Resets and live updates (covers AC-21, AC-22, AC-23, AC-24)

- **Preconditions:** the scratch copy of this repository's tickets in a browser on page 3, and a terminal in the project for the CLI.
- **Expectations:** a search keystroke, a filter menu choice, a heading press, the Show archived switch and a page size change each return to page 1; `diskette edit` on a ticket keeps page 3; deleting enough tickets with the CLI that page 3 no longer exists moves to page 2; a reload of `?page=3` and a reload of a page of the archived list with Show archived on keep the page from the address.
- **Verified when:** the address and the range match each expectation, and the `useDataTable` and `usePageUrl` tests pass.

### VP-5: States (covers AC-25)

- **Preconditions:** a scratch project with no tickets, the scratch copy of this repository's tickets, and the tickets request blocked in the browser for the failed load.
- **Expectations:** no footer while loading, in the empty project, for a search with no match, and after a failed load.
- **Verified when:** the footer is absent in each state, and the `DataTable` and `TicketsMainWindow` tests pass.

### VP-6: Keyboard and screen reader (covers AC-26, AC-27, AC-28, AC-29, AC-30, AC-31, AC-32, AC-33, AC-34, AC-35, AC-40)

- **Preconditions:** the scratch copy of this repository's tickets in a browser in both themes, with the accessibility tree open in the developer tools.
- **Expectations:** Tab from the table reaches the Rows per page menu, Previous, the page numbers and Next in that order; the arrows step the closed menu; Enter and Space press the buttons; a page change focuses the first row and the live region reads "Showing 51 to 100 of 128"; Home and End stay on the page; closing the drawer returns focus to the ticket's row, or to the first row when the ticket left the page.
- **Verified when:** the order, the names, `aria-current`, the focus after each action and the live region's text match, the measured text contrast is at least 4.5:1 in both themes, and the `Pagination` and `DataTable` tests pass.

### VP-7: Layout (covers AC-36, AC-37, AC-38)

- **Preconditions:** the scratch copy of this repository's tickets in a browser at 1440 px and 390 px, in both themes.
- **Expectations:** at 1440 px the footer is one line; at 390 px its first line holds the menu and the range and its second Previous, "Page 2 of 3" and Next, as the approved mockup draws them.
- **Verified when:** the footer matches the mockup at both widths in both themes, and `document.documentElement.scrollWidth` equals the window's width at 390 px.

### VP-8: Speed (covers AC-39)

- **Preconditions:** `diskette serve` on a scratch project with 500 tickets, opened in Chrome at 1440 px with 50 rows per page.
- **Expectations:** a heading press, a search keystroke, a filter menu choice and a Next press each redraw the table within 200 ms.
- **Verified when:** the time from the input event to after the next paint is within 200 ms for each, the worst of six runs, measured as DEV-0086 measured its table.

## Amendments

- 2026-11-24, planning: VP-1 to VP-7 changed from a project seeded with 128 tickets to a scratch copy of this repository's tickets, and VP-1's seven-slot check from a 600-ticket project to the 500-ticket copy VP-8 uses (pages 1, 5 and 10 of 10). The repository's own tickets give four pages without a seeding script, and one 500-ticket copy serves both checks.
