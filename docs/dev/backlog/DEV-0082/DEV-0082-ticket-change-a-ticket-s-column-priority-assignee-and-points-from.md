---
title: Change a ticket's column, priority, assignee and points from its row on the Planning page
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 8
created: 2026-11-02T13:26:50+08:00
updated: 2026-11-04T16:13:43+08:00
links: {relates: [DEV-0052, DEV-0053, DEV-0037, DEV-0071]}
sprint: SPRINT-0005
rank: 37888
---

A writer changes a ticket's column, priority, assignee and points straight from its row on the Planning page, from a dropdown on each of those four cells, without opening the drawer. Requested by the user on 2026-11-02 after trying the page: the four cells look like controls, and pressing one opens the drawer.

### Need / Pain / Gain

`web/src/components/planning/PlanningRow.vue` draws the whole row as one `Button` whose click opens the ticket in the drawer (`useTicketRoute().open`). The column, the priority mark, the avatar and the points badge are plain `span`s inside it, so a press anywhere opens the drawer, and changing four tickets' points during planning takes four drawer round trips. Points matter most here: sprint planning is where tickets get estimated, and the sprint tallies on this page are the number being balanced.

No open ticket covers it. DEV-0053 gives each row a ⋯ menu with Open, Move to sprint, move to the top or the bottom of its group, and Copy link. DEV-0037 puts Priority and Assign to in the kanban card's context menu, for cards only.

### Business Value

Planning becomes one pass down the list: estimate, assign, reprioritise and move tickets in place, watching the sprint tallies change, with the drawer kept for reading and writing the body.

### User Story

As a writer planning a sprint, I want to set a ticket's column, priority, assignee and points from its row so I can plan the whole list without opening each ticket.

### Acceptance Criteria

1. [ ] **Given** write access, **when** the user presses a row's column, priority, assignee or points cell, **then** a dropdown opens on that cell, and pressing anywhere else in the row still opens the drawer.
2. [ ] The column dropdown lists the board's columns with their dots and the current one ticked. The priority dropdown lists Critical, High, Medium, Low and Trivial with their marks. The assignee dropdown lists Unassigned and each team member by avatar and name. The points dropdown lists None, 1, 2, 3, 5, 8 and 13.
3. [ ] Picking a value saves it with the hash the page read, updates the row and the group's "N tickets, P points" tally at once, and toasts the CLI's wording. A refused or conflicting save puts the old value back and shows the reason, as the drawer's fields do.
4. [ ] A ticket without points shows an empty points cell a writer can press to estimate it, so an unestimated ticket can be estimated from its row.
5. [ ] Moving a ticket to a resolved column keeps it in its sprint group (the rows of a sprint include its done tickets); in the Backlog group it leaves the list, since the Backlog lists open tickets only, and the toast says where it went.
6. [ ] **Given** no write access, **then** the four cells read as they do today and a press anywhere in the row opens the drawer.

### Feature checklist

#### Settings entry

N/A: no option. The dropdowns follow write access.

#### Keyboard shortcut

None new. The rows stay one Tab stop with Up and Down between rows (DEV-0052); inside the focused row, Left and Right move between the row itself and its four cells, and Enter or Space on a cell opens its dropdown. The Keyboard shortcuts modal's Planning rows gain a line for Left and Right.

#### Context menu entry

The row's context menu from DEV-0053 gains Column, Priority, Assign to and Points as submenus after Move to sprint, with the icons the drawer's chips use, so the menu and the cells offer the same changes. If this ships before DEV-0053, the context menu items move to DEV-0053.

#### Keyboard navigation

Up and Down between rows as today; Left and Right between the row and its cells, starting from the row; Enter or Space opens a cell's dropdown; inside it, the arrows move, Enter picks and Escape closes, returning focus to the cell. A dropdown changes its value with the arrows without opening when the cell is focused, like a native select. After a pick focus stays on the cell.

#### Accessibility

Each cell is a button named for its field and value ("Column: Todo", "Priority: Medium", "Assignee: John Lioneil Dionisio" or "Assignee: unassigned", "Points: 3" or "Points: none"), with `aria-haspopup="listbox"`. This also covers the names DEV-0071 asks for on these cells. The row's own name stays its type, code and title. A change is announced through `useAnnounce`. Focus rings and contrast use the board's tokens in both themes.

#### Components and styling

The row stops being one `Button`: it becomes a container holding a bare button for the type, code and title (which opens the drawer) and four cell buttons, since a button cannot hold other buttons. The dropdowns reuse `DropMenu` and the drawer's menu items from `useTicketFields.js`; the cells take the square ghost style of DEV-0064 if it has shipped. A mockup of the row at rest, on hover, with a cell focused and with each dropdown open, at 1440 px and 390 px and in both themes, is approved before the UI is built.

#### Responsive layout

At 1440 px the cells keep today's positions. At 390 px the row wraps as today and the cells keep a 44 px touch target, with each dropdown rising as a bottom sheet (DEV-0065). No sideways scroll.

#### Read-only board

A viewer without write access sees the cells as text with no dropdown and no hover state; the server refuses the write routes with 403 as today.

#### Empty, loading and error states

An empty points cell shows a dim dash to a writer and nothing to a reader. While a save waits the cell shows the new value and ignores a second pick on that field; a failed save puts the old value back with a warning toast giving the server's reason.

#### Live updates

A change from the CLI, an agent or another browser updates the row and the tallies without a reload, as rows do today. A save that meets a newer hash shows the conflict the drawer uses and keeps the page's value until the user chooses.

#### CLI, MCP and API parity

Unchanged: `diskette move`, `diskette edit --priority/--assignee/--points`, the matching MCP tools and the `/api/v1` ticket routes already make these changes.

#### Documentation

The Keyboard shortcuts modal's Left and Right line, and the Planning page wiki section if one exists by then.

### Out of Scope

- Editing the title, type or labels from the row.
- Changing several selected rows at once.
- The same cells on the kanban card, which DEV-0037's context menu covers.

### Additional Information

- Where: `web/src/components/planning/PlanningRow.vue` (the row `Button` and the four `span` cells), `web/src/composables/usePlanningRows.js` and `usePlanningNavigation.js` (roving focus), `web/src/composables/useTicketFields.js` (the drawer's menus and their writes), `web/src/composables/useTicketWrites.js` (`patchCard`).
- Related: DEV-0053 (the row's ⋯ menu), DEV-0037 (the card's Priority and Assign to), DEV-0071 (accessible names on these cells), DEV-0064 (square ghost dropdowns), DEV-0052 (the Planning page).
