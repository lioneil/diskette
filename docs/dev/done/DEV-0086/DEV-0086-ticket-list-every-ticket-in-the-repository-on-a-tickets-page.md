---
title: List every ticket in the repository on a Tickets page
type: feature
priority: High
reporter: lioneil
labels: [web]
points: 8
created: 2026-11-02T21:52:34+08:00
updated: 2026-11-23T23:05:01+08:00
links: {blocks: [DEV-0129, DEV-0162, DEV-0186], relates: [DEV-0082, DEV-0085, DEV-0057]}
rank: 23526
sprint: SPRINT-0006
assignee: lioneil
resolved: 2026-11-23T23:05:01+08:00
---

A Tickets page lists every ticket in the repository in one table that can be searched, filtered and sorted, including done tickets from closed sprints and, on request, archived ones. Requested by the user on 2026-11-02, who asked whether the board needs a Backlog page or a page showing every ticket.

### Need / Pain / Gain

The board (`/board`) shows the columns that are not hidden, one lane per column, and the Planning page (`/planning`) shows the open and planned sprints and the Backlog of open tickets with no sprint. Tickets in a hidden column such as Archived appear on neither, and done tickets will leave the board once DEV-0057 limits the Done column to recent work. The command palette finds one ticket at a time by code or title, and nothing lists tickets by priority, assignee, points or last change across the whole repository. `diskette list --all` does this in the terminal, and the API already serves it (`GET /api/v1/tickets?q=…&all=1`, `listTickets(q, all)` in `web/src/api/tickets.js`).

A separate Backlog page is left out: it would repeat the Backlog group of the Planning page.

### Business Value

One place to answer questions about the whole project: what is unestimated, what an assignee holds, what changed this week, what was archived. It is the board's equivalent of `diskette list`.

### User Story

As anyone using the board, I want to see every ticket in one sortable, filterable table so I can find and review tickets across all columns and sprints.

### Acceptance Criteria

1. [ ] **Given** the board, **when** the user opens Tickets from the sidebar or presses G then T, **then** `/tickets` shows one table of every ticket outside hidden columns, with the columns Code, Title, Type, Column, Priority, Assignee, Sprint, Points and Updated.
2. [ ] Pressing a column heading sorts by it, ascending, then descending, then back to unsorted, with Updated descending by default; the sort is kept in browser storage.
3. [ ] The page's search field and filter menus (type, priority, assignee, label, sprint, column) match the board's, with "/" focusing the search field. A Show archived switch adds the tickets of hidden columns.
4. [ ] Pressing a row opens the ticket in the drawer on top of the table, as the board and the Planning page do, at `/tickets/<code>`.
5. [ ] The page header shows how many tickets the table lists ("128 tickets", or "12 of 128 tickets" with a filter).
6. [ ] A ticket created, changed, moved or deleted by the CLI, an agent or another browser appears, updates or leaves the table without a reload.

### Feature checklist

#### Settings entry

N/A: no option. The sort and the Show archived switch are remembered in browser storage, like the board's sort.

#### Keyboard shortcut

G then T opens the page, beside G then P (Planning) and G then B (the board), and gets its row in the Keyboard shortcuts modal's Go to section. "/" focuses the search field. Neither is a browser-reserved key.

#### Context menu entry

N/A for this ticket: rows open the drawer, whose More actions menu holds Copy link, Copy file path, Archive and Delete permanently. A row context menu can follow once the Planning row menu's items are settled.

#### Keyboard navigation

Tab reaches the search field, the filter menus, the Show archived switch, the column headings (Enter or Space sorts) and then the table as one stop. Up and Down move between rows, Home and End to the first and last, Enter opens the focused row in the drawer, and closing the drawer returns focus to that row.

#### Accessibility

The table is a native `table` with a caption naming the page, `scope="col"` headings and `aria-sort` on the sorted heading. A sort or filter change announces the new count through `useAnnounce`. Focus rings and contrast use the board's tokens in both themes. No motion.

#### Components and styling

Reuses `SearchInput`, `FilterPopover` and `SortControl` patterns from the board toolbar, `TypeGlyph`, `PriorityMark`, `Avatar`, the status dot and the points badge from the Planning rows, and the drawer. The table is a new component, `TicketTable.vue`, since no page draws a table today. A mockup of the page at 1440 px and 390 px, in both themes, with a sorted column and a filter applied, is approved before the UI is built.

#### Responsive layout

At 1440 px every column shows. At 390 px each row stacks as the Planning rows do: type, code and title on the first line, column, priority, assignee and points on the second, and the Sprint and Updated columns hide; the sort moves into a dropdown. No sideways page scroll.

#### Read-only board

A viewer without write access sees the same table and opens tickets read-only in the drawer. The page only reads, so the server refuses nothing new.

#### Empty, loading and error states

Loading shows skeleton rows. A repository with no tickets shows an illustration and "No tickets yet", with New ticket for a writer. A filter with no match shows "No tickets match" and a Clear filters button. A failed load shows the board's error illustration with Retry.

#### Live updates

The table refreshes from the board's live updates, as the board and the Planning page do, keeping the sort, the filter and the focused row.

#### CLI, MCP and API parity

Unchanged: `diskette list [QUERY] --all`, the MCP list tool and `GET /api/v1/tickets?q=…&all=1` already return the same tickets.

#### Bulk operations

N/A for this ticket: selecting several rows is out of scope, below.

#### Documentation

The Keyboard shortcuts modal's G then T row, and the README's tour of the board once DEV-0084 writes it.

### Out of Scope

- Editing fields from a row, which DEV-0082 brings to the Planning rows first.
- Selecting several rows to change them at once.
- Choosing which columns the table shows, or saving named views.
- A separate Backlog page.
- Pagination, which DEV-0129 adds on top of this table.

### Additional Information

- Where: `web/src/router.js` (the `/tickets/:code?` route), `web/src/components/sidebar/Sidebar.vue` (the link), `web/src/composables/useShortcutTable.js` (G then T), `web/src/composables/useBoardView.js` and `useBoardFilters.js` (search and filters to share), `web/src/api/tickets.js` (`listTickets(q, all)`).
- Followed by DEV-0129 (pagination).
- Related: DEV-0082 (editing from Planning rows), DEV-0085 (search on the Planning page), DEV-0084 (the README).
