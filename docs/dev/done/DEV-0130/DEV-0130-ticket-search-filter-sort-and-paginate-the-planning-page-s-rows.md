---
title: Filter and sort the Planning page's rows
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 8
created: 2026-11-06T04:07:22+08:00
updated: 2026-11-15T01:03:28+08:00
links: {blocks: [DEV-0132], relates: [DEV-0085]}
rank: 18391
sprint: SPRINT-0004
resolved: 2026-11-15T01:03:28+08:00
---

The Planning page's sprint and backlog groups get filter menus and sorting next to the search field they already have, so a long backlog or sprint can be narrowed and ordered like a standard index page. Requested by the user on 2026-11-06; pagination is split out to DEV-0132.

### Need / Pain / Gain

The Planning page (`/planning`) lists each open and planned sprint and the Backlog as groups of rows in planning order. DEV-0085 added a search field that narrows every group's rows by code or title (`usePlanningFilter.js`). Nothing filters by type, priority, assignee, label or column, nothing sorts by anything but the planning order. A sprint's finished tickets stay where their rank puts them, mixed in with the open ones, so the work left in a sprint is harder to read. Planning a sprint means scrolling past tickets that do not matter for the decision.

### Business Value

Sprint planning gets faster on a real backlog: the planner narrows to what matters (high priority bugs, unestimated tickets, one assignee's work), and orders it by the field being decided on.

### User Story

As someone planning a sprint, I want to search, filter and sort the Planning page's rows so I can find the tickets that belong in the sprint without scrolling the whole backlog.

### Acceptance Criteria

1. [ ] The search field (DEV-0085) keeps working as it does, and its "/" shortcut and match counts stay.
2. [ ] Filter menus for type, priority, assignee, label and column, matching the board's, narrow every group's rows; each group's header keeps its totals for the whole group and says how many rows match, as the search does today.
3. [ ] A sort control, the board's `SortControl` taking its rows as props, orders the rows inside each group by planning order (the default), priority, points, type, assignee, code or last update, with Ascending and Descending rows in the same menu. The sort, its direction, Done last and the filters are kept in browser storage.
4. [ ] A Done last toggle, on by default and the last row of the sort menu, lists each group's open tickets first and its tickets in a resolved column (Done) after them, each part in the chosen order; off, each group is one list in that order. A ticket that moves into or out of a resolved column moves between the two parts without a reload.
5. [ ] While the rows are sorted by anything but planning order, ascending, dragging to reorder inside a group is off and says why; moving a ticket to another group (drag onto a group, the row menu's Move to sprint, or Alt+Up and Alt+Down, which go straight to the previous or next group) still works and keeps the ticket's planning rank.
6. [ ] A ticket moved into a group, or changed by the CLI, an agent or another browser, appears where the sort puts it and leaves or joins the filtered rows without a reload.

### Feature checklist

#### Settings entry

N/A: no Settings modal entry. The sort and the filters are remembered in browser storage for the Planning page, apart from the board's.

#### Keyboard shortcut

"/" keeps focusing the search field. No new shortcut: the filter menus and the sort control are reached by Tab. Checked against the board's and the browser's keys: nothing new is bound.

#### Context menu entry

The Planning row menu keeps its items. While the rows are sorted, Move to the top and Move to the bottom of its group are disabled with the hint "Sorted by Priority. Sort by planning order to reorder."; Move to sprint keeps the ticket's rank.

#### Keyboard navigation

Tab reaches the search field, the filter menus, the sort control, then each group's rows. The closed sort button steps its field with the arrows without opening, like a native select; Enter or Space opens a menu, Escape closes it and returns focus to it. Alt+Up and Alt+Down on a row reorder it in planning order, and move it straight to the previous or next group while sorted.

#### Accessibility

The filter and sort controls have accessible names and show their current values. A filter or sort change announces the matching count through `useAnnounce`. The disabled drag in criterion 4 is announced, not only shown. Contrast and focus rings use the board's tokens in both themes; reduced motion keeps the existing rules.

#### Components and styling

Reuses the board toolbar's `SearchInput`, `FilterPopover` and `SortControl` (which takes its rows as props). New: `PlanningToolbar`, `PlanningFilterMenu` (the phone's Filter and sort sheet), `PlanningNoMatch` and `PlanningSortedNote`. A mockup of the Planning page at 1440 px and 390 px, in both themes, with a filter and a sort applied, is approved before the UI is built.

#### Responsive layout

At 1440 px the search, filters and sort share the toolbar row. At 760 px and below (390 px included) the filters and the sort fold into one Filter and sort button that opens a bottom sheet. No sideways page scroll.

#### Read-only board

A viewer without write access can search, filter and sort; dragging and moving stay off for them as today.

#### Empty, loading and error states

A filter that matches nothing in a group shows that group's "No tickets match" line and keeps its header; when nothing matches anywhere, the page shows "No tickets match" with a Clear filters button. Loading and error states are unchanged.

#### Live updates

Changes from the CLI, an agent or another browser update the rows in place under the current search, filters and sort, as criterion 5 says. A conflicting move keeps the server's order and shows the existing conflict toast.

#### CLI, MCP and API parity

Browser only: the filters and the sort are a view over the tickets the page already loads. `diskette list` already filters and sorts in the terminal.

#### Bulk operations

N/A for this ticket: selecting several rows is DEV-0088, DEV-0089 and DEV-0090; their selection follows the filtered, sorted rows.

#### Documentation

The README's tour of the Planning page once DEV-0084 writes it.

### Out of Scope

- Pagination, which DEV-0132 adds.
- Sorting the closed sprints.
- Saving named views.

### Additional Information

- How the planning order works since DEV-0133: `planOrder` and the lane order (`order:`) are gone. Every ticket has one `rank:` (sparse, step 1024) shared by the board and the Planning page; a group lists its members by rank, then code, unranked last (`less` in `internal/index/index.go`, `ordered` in `useBoard`, `rowsFor` in `usePlanningGroups.js`). A reorder gives the moved ticket a rank between its new neighbours in the view (`planPlace`, `insertAt` and `planRanks` in `internal/domain/move.go`). Only the Backlog leaves resolved tickets out (`isOpen`); a sprint group lists them in rank order with the open ones.
- Done last and reordering: the server counts a move's position in the group's rank order, which still mixes resolved tickets in. With done last in the view, a drag among the open rows must send a position the server places between the same two neighbours the user sees (map the view position to the rank order, or have the server read the group in the same open-first order). A drag among the done rows reorders them among themselves; dropping an open ticket among the done rows places it last among the open ones.
- Where: `web/src/composables/usePlanningFilter.js` (the search), `web/src/composables/usePlanningGroups.js` (`rowsFor`, the planning order), `web/src/composables/usePlanningSortable.js` (drag), `web/src/components/planning/PlanningMainWindow.vue`, `BacklogGroup.vue`, `SprintGroup.vue`, `PlanningRows.vue`.
- Followed by DEV-0132 (pagination).
- Related: DEV-0085 (the search), DEV-0088 (selecting rows), DEV-0053 (moving tickets).
