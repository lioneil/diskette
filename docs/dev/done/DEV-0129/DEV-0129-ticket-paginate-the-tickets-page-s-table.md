---
title: Paginate the Tickets page's table
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
created: 2026-11-06T03:54:54+08:00
updated: 2026-11-24T18:23:00+08:00
links: {blocks: [DEV-0132]}
rank: 78848
sprint: SPRINT-0006
assignee: lioneil
resolved: 2026-11-24T18:23:00+08:00
---

The Tickets page's table (DEV-0086) shows one page of tickets at a time, with a page size menu and Previous, page number and Next controls, as a standard index page. Requested by the user on 2026-11-06 and split from DEV-0086 so the table can ship first.

### Need / Pain / Gain

DEV-0086 lists every ticket in one table. A repository with hundreds of tickets makes that table long to scroll and slow to scan, and nothing tells the reader where they are in it. Pages give a fixed, linkable position in the list and a range that says how much is left.

### Business Value

The Tickets page reads like the index pages people know from other trackers: a page of rows, a range, and controls to move through the rest, which keeps it fast and easy to share a position in.

### User Story

As anyone using the board, I want the Tickets table split into pages so I can move through a long list and share a link to the page I am on.

### Acceptance Criteria

1. [ ] The table shows one page of tickets at a time, 50 by default, with a page size menu (25, 50, 100) kept in browser storage.
2. [ ] A footer under the table shows the range ("51 to 100 of 128") and Previous, page number and Next controls; Previous is disabled on the first page and Next on the last. The range is the page's only count: the Tickets page header shows none.
3. [ ] The page number is in the URL (`/tickets?page=3`), so a reload, the browser's Back and a shared link keep it. Opening a row keeps the page (`/tickets/<code>?page=3`), and closing the drawer returns to it.
4. [ ] Changing the search, a filter, the sort, Show archived or the page size returns to page 1.
5. [ ] A live update keeps the current page; when tickets leave so that the page no longer exists, the table moves to the last page.
6. [ ] With 500 tickets listed, a change of sort, search text, filter menu or page redraws the table within 200 ms, from the input to the next paint. DEV-0086 measured its one-page table at 500 tickets: a sort took 255 ms and a filter back to the full list 482 ms (medians), from about 30 components per row and about 125 ms of layout for the whole table; a page of rows removes both.

### Feature checklist

#### Settings entry

N/A: no Settings modal entry. The page size is remembered in browser storage, like the table's sort.

#### Keyboard shortcut

None: the footer controls are reached by Tab, and Page Up and Page Down stay with the page scroll.

#### Context menu entry

N/A

#### Keyboard navigation

After the table, Tab reaches the page size menu (the arrows change it without opening, like a native select) and the Previous, page number and Next buttons; Enter or Space presses them. Changing the page moves focus to the table's first row. Home and End in the table go to the first and last row of the page.

#### Accessibility

The footer is a `nav` named "Pagination", the current page button has `aria-current="page"`, and Previous and Next have accessible names. A page change announces the range ("Showing 51 to 100 of 128") through `useAnnounce`. Focus rings and contrast use the board's tokens in both themes. No motion.

#### Components and styling

A new `Pagination` control in `controls/` (page size menu, range and page buttons) so later index pages reuse it, built from the existing `Button` and select controls. A mockup of the table's footer on a middle page, at 1440 px and 390 px, in both themes, is approved before the UI is built.

#### Responsive layout

At 1440 px the footer shows the page size menu, the range and the page buttons on one line. At 390 px it shows Previous, "Page 2 of 3" and Next, with the page size menu on its own line. No sideways page scroll.

#### Read-only board

Unchanged: paging only reads.

#### Empty, loading and error states

No footer while loading, for an empty repository, for a filter with no match, or on a failed load. A single page of results hides the page buttons and keeps the range.

#### Live updates

A change from the CLI, an agent or another browser updates the rows and the range in place and keeps the page, moving to the last page when the current one no longer exists.

#### CLI, MCP and API parity

Browser only: the page paginates over the list `GET /api/v1/tickets?q=…&all=1` already returns, which a local repository keeps small enough to load whole. `diskette list` and the MCP list tool are unchanged.

#### Bulk operations

N/A: paging selects nothing.

#### Documentation

None beyond DEV-0086's.

### Out of Scope

- Server-side pagination (`limit` and `offset` on the API, MCP and CLI).
- Infinite scroll.

### Additional Information

- Builds on DEV-0086's `DataTable.vue` (`web/src/components/display/`), `TicketsTable.vue` and the `/tickets/:code?` route in `web/src/router.js`. The page controls belong to `DataTable`, so every later table gets them.
- Related: DEV-0086.
