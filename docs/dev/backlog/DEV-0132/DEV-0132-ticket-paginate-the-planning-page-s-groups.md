---
title: Paginate the Planning page's groups
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 3
created: 2026-11-06T08:08:16+08:00
updated: 2026-11-08T23:41:43+08:00
links: {relates: [DEV-0131]}
rank: 21848
sprint: SPRINT-0004
---

Each sprint and the Backlog on the Planning page shows one page of rows at a time, so a long group can be paged like a standard index page. Requested by the user on 2026-11-06 and split from DEV-0130, which brings filters and sorting first.

### Need / Pain / Gain

A large Backlog or sprint on the Planning page (`/planning`) is one long list of rows, so planning means scrolling past tickets the planner is not deciding on. Pages under each group keep the page short and give a range that says how much is left.

### Business Value

Sprint planning stays fast on a real backlog: the planner works through one page of rows at a time, already narrowed and ordered by DEV-0130's filters and sort.

### User Story

As someone planning a sprint, I want each group on the Planning page split into pages so I can work through a long backlog without scrolling it all.

### Acceptance Criteria

1. [ ] Each group shows one page of rows at a time, 25 by default, with Previous, page number and Next controls and the range ("26 to 50 of 64") under the group; a group that fits on one page shows no page controls. Each group's header keeps its totals for the whole group.
2. [ ] Changing the search, a filter or the sort returns every group to its first page.
3. [ ] A ticket moved into a group goes to the page where its place falls, and that group shows the page with the moved ticket so the move can be seen; the source group keeps its page, or moves to its last page when its page no longer exists.
4. [ ] A change from the CLI, an agent or another browser updates the rows in place and keeps each group's page, moving to the last page when it no longer exists.
5. [ ] Dragging a row onto another group still works when that group shows another page, and reordering inside a group stays within the page shown.

### Feature checklist

#### Settings entry

N/A: no Settings modal entry. The page size is the same for every group and is not configurable in this ticket.

#### Keyboard shortcut

None: each group's page controls are reached by Tab. Nothing new is bound.

#### Context menu entry

Unchanged: the Planning row menu's moves follow criterion 3.

#### Keyboard navigation

After a group's rows, Tab reaches its Previous, page number and Next buttons; Enter or Space presses them. Changing a group's page moves focus to its first row. Moving a row by the keyboard keeps focus on the moved row on the page it lands on.

#### Accessibility

Each group's page controls are a `nav` named after the group ("Backlog pages"), with `aria-current="page"` on the current page and accessible names on Previous and Next. A page change announces the group and the range through `useAnnounce`. Focus rings and contrast use the board's tokens in both themes; reduced motion keeps the existing rules.

#### Components and styling

Reuses the `Pagination` control DEV-0129 adds in `controls/`, without its page size menu. A mockup of a paged Backlog and a paged sprint at 1440 px and 390 px, in both themes, is approved before the UI is built.

#### Responsive layout

At 1440 px a group's page controls sit under its rows with the range. At 390 px they show Previous, "Page 2 of 3" and Next. No sideways page scroll.

#### Read-only board

A viewer without write access can page every group; moving stays off for them as today.

#### Empty, loading and error states

A group with no rows, or no matching rows, shows no page controls. Loading and error states are unchanged.

#### Live updates

As criterion 4 says. A conflicting move keeps the server's order and shows the existing conflict toast, on the page where the ticket ends up.

#### CLI, MCP and API parity

Browser only: the pages are a view over the tickets the page already loads.

#### Bulk operations

N/A for this ticket: a selection from DEV-0088 follows the rows shown, and selecting across pages is left to that ticket.

#### Documentation

The README's tour of the Planning page once DEV-0084 writes it.

### Out of Scope

- A page size menu.
- Paging the closed sprints.
- Server-side pagination.

### Additional Information

- Where: `web/src/composables/usePlanningGroups.js` (`rowsFor`), `web/src/composables/usePlanningFilter.js` (`shownRowsFor`, `placeAmongShown`), `web/src/composables/usePlanningSortable.js` (drag), `web/src/composables/usePlanningRowMoves.js`, `web/src/components/planning/BacklogGroup.vue`, `SprintGroup.vue`, `PlanningRows.vue`.
- Needs DEV-0130 (paging resets on its filters and sort) and DEV-0129 (the `Pagination` control).
- Related: DEV-0131 (no scroll on a move).
