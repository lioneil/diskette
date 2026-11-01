---
title: Plan sprints by moving tickets on a Backlog page
type: feature
priority: Medium
reporter: lioneil
points: 8
parent: DEV-0017
sprint: SPRINT-0002
created: 2026-11-01T15:07:49+08:00
updated: 2026-11-01T15:11:55+08:00
---

A Backlog page lists every open ticket in groups: the active sprint, each planned sprint, and the backlog (tickets in no sprint), each group headed by its ticket count and point total. A writer moves tickets between groups by dragging them or from the keyboard, and reorders them within a group.

### Need / Pain / Gain

The board groups tickets by column, so it cannot show how many points each planned sprint holds, which is the number sprint planning works from. A ticket joins a sprint one at a time, through the Sprint field in the ticket drawer (`web/src/composables/useTicketFields.js`) or `diskette sprint add`. Planning the next sprint means opening ticket after ticket and adding up points by hand, or reading `diskette sprint show` in a terminal.

### Business Value

Planning becomes one screen: the planned sprints and the backlog side by side with live point totals, and tickets dragged into a sprint until its total looks right. This is the planning surface DEV-0017 asks for, and it writes the same sprint fields as the CLI, so the sprint files record the scope as before.

### User Story

As someone planning the next sprint, I want to see the open tickets grouped by sprint with their point totals and move them between sprints, so that I can fill a sprint to a sensible size in one place.

### Acceptance Criteria

1. [ ] **Given** the sidebar, **when** the user picks Backlog, **then** `/backlog` opens, and the Backlog entry in the Views navigation carries `aria-current="page"`.
2. [ ] The page shows, in order, the active sprint (when one is active), each planned sprint in code order, and a Backlog group of the open tickets in no sprint. An open ticket is one whose column is not in `workflow.resolved` (`done` and `archived` in `.diskette/config.yml`). Closed sprints are never a group.
3. [ ] Each group's heading shows its name, its code and dates for a sprint, and "N tickets, P points" (the wording of the CLI's `tally`). A ticket without points adds nothing to the total and shows no points badge.
4. [ ] Each row shows the ticket's type glyph, code, title, column, priority, assignee and points.
5. [ ] **Given** write access, **when** the user drags a row into another group, **then** the ticket's sprint changes (cleared for the Backlog group), both totals update at once, and the change is saved with the hash the page read. A ticket moved into or out of the active sprint is logged in that sprint file's `added` or `removed` list with the time, as any membership change is.
6. [ ] **Given** write access, **when** the user drags a row within its group, or presses Alt+Up or Alt+Down on it, **then** it moves one place among the tickets of its own column in that group, and the order holds after a reload and matches the board's lane order.
7. [ ] **Given** a focused row at the top or bottom of its group, **when** the user presses Alt+Up or Alt+Down, **then** the ticket moves into the previous or next group, at its end or its start.
8. [ ] Up and Down move focus between rows across the groups, Enter opens the focused ticket in the ticket drawer, and closing the drawer returns focus to its row.
9. [ ] Each move is announced, for example "DEV-0042 moved to SPRINT-0003, which now has 5 tickets and 18 points".
10. [ ] **Given** a viewer without write access, **then** the groups and totals show, and no row can be dragged or moved from the keyboard.
11. [ ] **Given** the page is open, **when** a ticket's sprint, points or column changes from the CLI, an agent or another browser, **then** its row and the totals update without a reload.

### Feature checklist

#### Settings entry

N/A: nothing on the page is a setting. The collapsed groups are a per-viewer convenience kept in browser storage under a new `PREFERENCES` key, `diskette.backlog.collapsed`, by project folder as `lanes` is (`web/src/preferences.js`).

#### Keyboard shortcut

`G` then `L` opens the Backlog page from any page (L for list, since `G` then `B` is the board). On the page, Alt+Up and Alt+Down move the focused ticket (writers only). Only the vertical arrows are used with Alt, since Alt+Left and Alt+Right are Back and Forward in browsers on Windows and Linux. Checked against `web/src/composables/useShortcutTable.js`: `l` is free on the board and the drawer's `l` (labels) only runs while the drawer is open, where the `G` sequence takes the key first. The table gains `G` then `L` in the "Go to" group and an "On the Backlog page" group (Up and Down, Alt+Up and Alt+Down, Enter), listed by the Keyboard shortcuts modal. The command palette gains "Go to the backlog". If DEV-0052 has not shipped, this ticket adds the two-key sequences.

#### Context menu entry

Each row has a context menu, opened by a right click, the Menu key or Shift+F10 on the focused row, holding in this order: Open (`IconExternalLink`), Move to (a submenu of the active sprint, each planned sprint and Backlog, the current one ticked, with `IconTimer`), Move to the top of its group and Move to the bottom of its group (`IconArrowUpDown`), and Copy link (`IconLink`). Move to is also the keyboard way to send a ticket several groups away. Escape closes the submenu first, then the menu, and returns focus to the row. The component is the one DEV-0037 introduces for cards; whichever ticket ships first builds it on `DropMenu`.

#### Keyboard navigation

Tab order: the list of rows as one Tab stop (roving `tabindex`, landing on the last focused row), then the group headings' collapse toggles in order. In the list, Up and Down move between rows and skip collapsed groups, Home and End go to the first and last row, Up from a group's first row reaches its heading, where Enter or Space collapses or expands it. Enter on a row opens the drawer, and Escape in the drawer returns focus to the row. After a keyboard move, focus stays on the moved ticket in its new place.

#### Accessibility

Each group is a `section` labelled by its heading, and its rows are a list. A row's accessible name reads "DEV-0042, Plan sprints by moving tickets, 3 points, In progress". Drag handles are `aria-hidden`, since Alt+Up, Alt+Down and the Move to submenu do the same from the keyboard. `useAnnounce` reads each move with the receiving group's new total, and a refused move reads its reason. The column is shown by its name beside the status dot, never by color alone. Focus rings and contrast use the board's tokens in both themes. SortableJS animation is off under `prefers-reduced-motion`.

#### Components and styling

Reuses `TypeGlyph`, `PriorityMark`, `Avatar`, the `status-dot` and `dk-count` styles of the sidebar, `SectionLabel`, `DropMenu`, `SkeletonLines`, `useAnnounce`, `useDropPosition`, and SortableJS in the way `useLaneSortable` uses it (holding live reloads while a row is dragged), with Gesso's `badge` and `accordion` classes. New: `web/src/pages/backlog/index.vue` and its route, a `BacklogGroup` and a `BacklogRow` component, and a `useBacklogMoves` composable for the drag and keyboard moves, in the manner of `useCardMoves`. The mockup at `progress/mockup/` is approved before the UI is built.

#### Responsive layout

At 1440 px a row is one line with every field. At 390 px a row takes two lines, the code, priority and points on the first and the title on the second, and the column shows as its status dot with the column name as its accessible name; the assignee avatar stays on the first line. On a touch screen a drag starts after a long press so the page still scrolls, and each row shows a ⋯ button that opens the row's menu, so Move to works without dragging. No sideways scroll at either width.

#### Read-only board

A viewer without write access (`can_write` false) sees the groups, the rows and the totals. Rows have no drag handle, Alt+Up and Alt+Down do nothing and are left out of the Keyboard shortcuts modal, and the menu holds only Open and Copy link. The server refuses `PATCH /api/v1/tickets/{code}` and `POST /api/v1/tickets/{code}/move` with 403.

#### Empty, loading and error states

- Loading: skeleton rows from `SkeletonLines`.
- No open tickets: "No open tickets."
- An empty group stays a drop target and says "No tickets. Drag tickets here." to a writer, "No tickets." to a reader.
- No planned sprint: the Backlog group's heading links to the Sprints page with "Plan a sprint to move tickets into it."
- Load error: "Cannot load the backlog." with a Retry button.
- Toasts: "Moved DEV-0042 to SPRINT-0003", "Moved DEV-0042 to the backlog", "Added DEV-0042 to the active sprint SPRINT-0002, now 24 points". A refused move puts the row back and toasts the server's message.

#### Live updates

The page reads the board's tickets (`useBoard`) and the sprints (`useSprints`), which `useLiveUpdates` reloads on every event, so a ticket moved from the CLI, an agent or another browser changes group and totals within the debounce. Reloads wait while a row is dragged and until its save is answered (`hold` and `release`). A save carries the row's hash; a 409 puts the row back, reloads the ticket and toasts "DEV-0042 changed elsewhere. Its row is up to date; move it again."

#### CLI, MCP and API parity

- Moving between groups: `diskette sprint add SPRINT CODE` and `diskette sprint remove CODE`, the MCP tools `sprint_add` and `sprint_remove`, and the `sprint` field of `PATCH /api/v1/tickets/{code}`.
- Reordering: `diskette move CODE COLUMN --index N`, `ticket_move` with `position`, and `POST /api/v1/tickets/{code}/move`.
- Listing a group: `diskette list sprint=SPRINT-0003`. The query language has no value for "no sprint" (`internal/index/query.go`, and `internal/domain/list.go` resolves every sprint value to a code), so this ticket adds `sprint=none`, which `diskette list`, `ticket_search` and `GET /api/v1/tickets?q=` all take.

#### Documentation

The help for `diskette list` and the `query` description of `ticket_search` (`internal/mcpserver/tools.go`) mention `sprint=none`. The Keyboard shortcuts modal lists the new keys. No README or wiki page changes.

### Out of Scope

- Selecting several tickets and moving them together.
- Planning, starting or completing a sprint here, which is the Sprints page (DEV-0052).
- Search and filters on the Backlog page.
- A rank that orders tickets across columns.

### Additional Information

- Parent: DEV-0017. Blocked by DEV-0051 (sprint routes and the sprint hash).
- Related: DEV-0052 (Sprints page), DEV-0037 (card context menu), DEV-0016 (drag and drop on the board, `useLaneSortable`), DEV-0026 (keyboard navigation).
- Breaking point at 8 points: the read-only grouped view with its totals, the sidebar entry and `sprint=none` (about 3), and moving tickets by drag, keyboard and context menu with the reorder (about 5). Split there if the work runs long.
- Open question: ordering within a group. The files keep an order per column (`order`, set by `Move` with a position) and nothing across columns, so a group lists its tickets by column in workflow order, then by lane order, and a reorder moves a ticket only among the tickets of its own column. A free order across columns would need a new rank field in every ticket file, which is out of scope here and would push the estimate past 8.
- Open question: should a move into or out of the active sprint ask for confirmation, since it changes the scope the burndown (DEV-0055) reports? Proposed: no confirmation, and the toast names the active sprint and its new total.
