---
title: Filter and sort the Planning page's rows
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
created: 2026-11-06T04:07:22+08:00
updated: 2026-11-06T08:08:33+08:00
links: {blocks: [DEV-0132], relates: [DEV-0085]}
rank: 79872
---

The Planning page's sprint and backlog groups get filter menus and sorting next to the search field they already have, so a long backlog or sprint can be narrowed and ordered like a standard index page. Requested by the user on 2026-11-06; pagination is split out to DEV-0132.

### Need / Pain / Gain

The Planning page (`/planning`) lists each open and planned sprint and the Backlog as groups of rows in planning order. DEV-0085 added a search field that narrows every group's rows by code or title (`usePlanningFilter.js`). Nothing filters by type, priority, assignee, label or column, nothing sorts by anything but the planning order. Planning a sprint means scrolling past tickets that do not matter for the decision.

### Business Value

Sprint planning gets faster on a real backlog: the planner narrows to what matters (high priority bugs, unestimated tickets, one assignee's work), and orders it by the field being decided on.

### User Story

As someone planning a sprint, I want to search, filter and sort the Planning page's rows so I can find the tickets that belong in the sprint without scrolling the whole backlog.

### Acceptance Criteria

1. [ ] The search field (DEV-0085) keeps working as it does, and its "/" shortcut and match counts stay.
2. [ ] Filter menus for type, priority, assignee, label and column, matching the board's, narrow every group's rows; each group's header keeps its totals for the whole group and says how many rows match, as the search does today.
3. [ ] A sort control orders the rows inside each group by planning order (the default), priority, points, type, assignee, code or last update, ascending or descending. The sort and the filters are kept in browser storage.
4. [ ] While the rows are sorted by anything but planning order, dragging to reorder inside a group is off and says why; moving a ticket to another group (drag onto a group, the row menu or the keyboard) still works and keeps the ticket's planning rank.
5. [ ] A ticket moved into a group, or changed by the CLI, an agent or another browser, appears where the sort puts it and leaves or joins the filtered rows without a reload.

### Feature checklist

#### Settings entry

N/A: no Settings modal entry. The sort and the filters are remembered in browser storage for the Planning page, apart from the board's.

#### Keyboard shortcut

"/" keeps focusing the search field. No new shortcut: the filter menus and the sort control are reached by Tab. Checked against the board's and the browser's keys: nothing new is bound.

#### Context menu entry

Unchanged: the Planning row menu keeps its items. A move from the row menu respects the sort as in criterion 4.

#### Keyboard navigation

Tab reaches the search field, the filter menus, the sort control, then each group's rows. A dropdown changes its value with the arrows without opening, like a native select; Enter or Space opens it, Escape closes it and returns focus to it.

#### Accessibility

The filter and sort controls have accessible names and show their current values. A filter or sort change announces the matching count through `useAnnounce`. The disabled drag in criterion 4 is announced, not only shown. Contrast and focus rings use the board's tokens in both themes; reduced motion keeps the existing rules.

#### Components and styling

Reuses the board toolbar's filter menus and sort control and the Planning page's search field. A mockup of the Planning page at 1440 px and 390 px, in both themes, with a filter and a sort applied, is approved before the UI is built.

#### Responsive layout

At 1440 px the search, filters and sort share the toolbar row. At 390 px the filters and the sort fold into one Filter and sort button that opens a bottom sheet. No sideways page scroll.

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

- Where: `web/src/composables/usePlanningFilter.js` (the search), `web/src/composables/usePlanningGroups.js` (`rowsFor`, the planning order), `web/src/composables/usePlanningSortable.js` (drag), `web/src/components/planning/PlanningMainWindow.vue`, `BacklogGroup.vue`, `SprintGroup.vue`, `PlanningRows.vue`.
- Followed by DEV-0132 (pagination).
- Related: DEV-0085 (the search), DEV-0088 (selecting rows), DEV-0053 (moving tickets).
