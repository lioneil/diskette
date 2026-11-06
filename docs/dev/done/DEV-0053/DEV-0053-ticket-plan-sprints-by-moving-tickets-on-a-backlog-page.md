---
title: Move tickets between sprints and the backlog on the Planning page
type: feature
priority: Medium
reporter: lioneil
points: 8
parent: DEV-0017
sprint: SPRINT-0002
created: 2026-11-01T15:07:49+08:00
updated: 2026-11-02T18:54:02+08:00
resolved: 2026-11-02T18:54:02+08:00
rank: 89088
---

On the Planning page (DEV-0052), a writer moves tickets between the groups, the active sprint, each planned sprint and the Backlog, by dragging their rows or from the keyboard, and reorders them within a group. A row menu with "Move to sprint" does the same where there is no drag and no Alt key, as on a phone. Each group's heading shows its ticket count and point total, which update as tickets move.

### Need / Pain / Gain

The board groups tickets by column, so it cannot show how many points each planned sprint holds, which is the number sprint planning works from. A ticket joins a sprint one at a time, through the Sprint field in the ticket drawer (`web/src/composables/useTicketFields.js`) or `diskette sprint add`. Planning the next sprint means opening ticket after ticket and adding up points by hand, or reading `diskette sprint show` in a terminal. The Planning page shows the groups and their totals; this ticket lets the tickets move between them.

### Business Value

Planning becomes one screen: the planned sprints and the backlog side by side with live point totals, and tickets dragged into a sprint until its total looks right. This is the planning surface DEV-0017 asks for, and it writes the same sprint fields as the CLI, so the sprint files record the scope as before.

### User Story

As someone planning the next sprint, I want to move tickets between the sprints and the backlog on the Planning page and see each group's point total change, so that I can fill a sprint to a sensible size in one place.

### Acceptance Criteria

1. [ ] **Given** write access, **when** the user drags a row into another group, **then** the ticket's sprint changes (cleared for the Backlog group), both headings' tallies update at once, and the change is saved with the hash the page read. A ticket moved into or out of the active sprint is logged in that sprint file's `added` or `removed` list with the time, as any membership change is.
2. [ ] While a row is dragged, the group under it shows a drop line between rows, and the headings of the source and target groups show the totals the move would produce.
3. [ ] **Given** write access, **when** the user drags a row within its group, or presses Alt+Up or Alt+Down on it, **then** it moves one place among the tickets of its own column in that group, and the order holds after a reload and matches the board's lane order.
4. [ ] **Given** a focused row at the top or bottom of its group, **when** the user presses Alt+Up or Alt+Down, **then** the ticket moves into the previous or next group, at its end or its start.
5. [ ] Each row has a ⋯ menu, also opened as its context menu, with "Move to sprint", which lists the active and planned sprints and Backlog with the current one ticked. Picking one moves the ticket there, so a phone, which has no drag and no Alt key, can plan sprints.
6. [ ] Each move is announced, for example "DEV-0042 moved to SPRINT-0003, which now has 5 tickets and 18 points".
7. [ ] **Given** a viewer without write access, **then** no row can be dragged or moved from the keyboard or its menu.
8. [ ] **Given** the page is open, **when** a ticket's sprint, points or column changes from the CLI, an agent or another browser, **then** its row and the tallies update without a reload.
9. [ ] The query language takes `sprint=none` for the tickets in no sprint, in `diskette list`, `ticket_search` and `GET /api/v1/tickets?q=`.
10. [ ] **Given** a ticket changed elsewhere while it was dragged, **when** the save gets 409, **then** the row goes back, the ticket reloads and a toast says it changed elsewhere.

### Feature checklist

#### Settings entry

N/A: nothing here is a setting. Which groups are collapsed stays the per-viewer preference DEV-0052 keeps in browser storage under `diskette.planning.collapsed` (`web/src/preferences.js`).

#### Keyboard shortcut

On the Planning page, Alt+Up and Alt+Down move the focused ticket (writers only). Only the vertical arrows are used with Alt, since Alt+Left and Alt+Right are Back and Forward in browsers on Windows and Linux. The `G` sequences and `N` belong to DEV-0052. Checked against `web/src/composables/useShortcutTable.js`: the table gains an "On the Planning page" row for Alt+Up and Alt+Down beside the group DEV-0052 adds, listed by the Keyboard shortcuts modal. The command palette needs no new entry.

#### Context menu entry

Each ticket row has a context menu, also opened by its ⋯ button, a right click, the Menu key or Shift+F10 on the focused row, holding in this order: Open (`IconExternalLink`), Move to sprint (a submenu of the active sprint, each planned sprint and Backlog, the current one ticked, with `IconTimer`, a chevron at the right end and `aria-haspopup="menu"`), Move to the top of its group and Move to the bottom of its group (`IconArrowUpDown`), and Copy link (`IconLink`). Move to sprint is the way to send a ticket several groups away, and the only way on a phone. Escape closes the submenu first, then the menu, and returns focus to the row. The menu is built on `DropMenu`, which this ticket gives a submenu: a second panel beside the menu, opened by a click, Right or Enter on the item and closed by Left or Escape, to the right of the menu or to the left when the window has no room. DEV-0037 reuses the submenu for the card menu. On a phone the menu rises as a bottom sheet and the submenu replaces the sheet's content, under a back row "‹ Move to sprint".

#### Keyboard navigation

DEV-0052 gives the rows one Tab stop (roving `tabindex`) with Up, Down, Home and End between rows and Enter to open the drawer. This ticket adds Alt+Up and Alt+Down, and the Menu key and Shift+F10 for the row menu. After a keyboard move, focus stays on the moved ticket in its new place. After a move from the menu, focus returns to the row in its new group.

#### Accessibility

A row's accessible name reads "DEV-0042, Plan sprints by moving tickets, 3 points, In progress". Drag handles stay `aria-hidden`, since Alt+Up, Alt+Down and Move to sprint do the same from the keyboard. `useAnnounce` reads each move with the receiving group's new total, and a refused move reads its reason. A done ticket moved to the Backlog says "Undo is in the notification", and the toast's Undo button is reached by Tab and named by its label. The drop line has a contrast of at least 3:1 against both themes. SortableJS animation is off under `prefers-reduced-motion`.

#### Components and styling

Reuses the `PlanningRow`, `SprintGroup` and `BacklogGroup` components of DEV-0052, `DropMenu`, `useAnnounce`, `useDropPosition`, and SortableJS in the way `useLaneSortable` uses it (holding live reloads while a row is dragged), with Gesso's `badge` classes. New: a `useBacklogMoves` composable for the drag, keyboard and menu moves, in the manner of `useCardMoves`, a row container on `PlanningRow` that holds the row button and the ⋯ button, a submenu in `DropMenu`, and a drop line style, and an optional action on a toast (`toast(message, kind, { action: { label, run } })` in `useToast.js`, drawn by `Toaster.vue` as a small ghost button in the accent color, weight 600). The mockup at `progress/mockup/` is approved for this ticket, and shows the row with its ⋯ button, the row menu and its submenu, the lifted row, the drop line and the heading tally while dragging.

#### Responsive layout

At 1440 px a row is one line with every field and the drag handle appears on hover and focus. At 390 px a row wraps onto further lines, the handle is hidden, and each row shows its ⋯ button, which opens the row's menu as a bottom sheet so Move to sprint works without dragging. On a touch screen a drag may start after a long press so the page still scrolls. No sideways scroll at either width.

#### Read-only board

A viewer without write access (`can_write` false) sees the groups, rows and tallies. Rows have no drag handle, Alt+Up and Alt+Down do nothing and are left out of the Keyboard shortcuts modal, and the row menu holds only Open and Copy link. The server refuses `PATCH /api/v1/tickets/{code}` and `POST /api/v1/tickets/{code}/move` with 403.

#### Empty, loading and error states

- Loading and load error are the Planning page's (DEV-0052).
- An empty group stays a drop target and says "No tickets. Drag tickets here." to a writer, "No tickets." to a reader.
- No open tickets: the Backlog group says "No tickets."
- Toasts: "Moved DEV-0042 to SPRINT-0003", "Moved DEV-0042 to the backlog", "Added DEV-0042 to the active sprint SPRINT-0002, now 24 points". A reorder picked from the row menu toasts "Moved DEV-0042 to the top of SPRINT-0003" or "Moved DEV-0042 to the bottom of the backlog". A refused move puts the row back and toasts the server's message.
- A done ticket moved to the Backlog toasts "Moved DEV-0058 to the backlog. Done tickets are not listed there." with an **Undo** button, which puts the ticket back in the sprint it came from. A toast with an action stays 8 seconds, and its timer waits while the pointer is over it or focus is inside it. A 409 on Undo shows the conflict toast.

#### Live updates

The page reads the board's tickets (`useBoard`) and the sprints (`useSprints`), which `useLiveUpdates` reloads on every event, so a ticket moved from the CLI, an agent or another browser changes group and tallies within the debounce. Reloads wait while a row is dragged and until its save is answered (`hold` and `release`). A save carries the row's hash; a 409 puts the row back, reloads the ticket and toasts "DEV-0042 changed elsewhere. Its row is up to date; move it again."

#### CLI, MCP and API parity

- Moving between groups: `diskette sprint add SPRINT CODE` and `diskette sprint remove CODE`, the MCP tools `sprint_add` and `sprint_remove`, and the `sprint` field of `PATCH /api/v1/tickets/{code}`.
- Reordering: `diskette move CODE COLUMN --index N`, `ticket_move` with `position`, and `POST /api/v1/tickets/{code}/move`.
- Listing a group: `diskette list sprint=SPRINT-0003`. The query language has no value for "no sprint" (`internal/index/query.go`, and `internal/domain/list.go` resolves every sprint value to a code), so this ticket adds `sprint=none`, which `diskette list`, `ticket_search` and `GET /api/v1/tickets?q=` all take.

#### Documentation

The help for `diskette list` and the `query` description of `ticket_search` (`internal/mcpserver/tools.go`) mention `sprint=none`. The Keyboard shortcuts modal lists the new keys. No README or wiki page changes.

### Out of Scope

- Selecting several tickets and moving them together.
- Planning, starting or completing a sprint, the page, its route, its sidebar entry and its `G` sequences, which are DEV-0052.
- Search and filters on the Planning page.
- A rank that orders tickets across columns.

### Additional Information

- Parent: DEV-0017. Blocked by DEV-0052 (the Planning page) and DEV-0051 (sprint routes and the sprint hash).
- Related: DEV-0037 (card context menu), DEV-0016 (drag and drop on the board, `useLaneSortable`), DEV-0026 (keyboard navigation), DEV-0055 (burndown, which reports the scope these moves change).
- Decided at the mockup review (2026-11-02): the row ⋯ menu with "Move to sprint" is how a ticket moves where there is no drag and no Alt key.
- Breaking point at 8 points: `sprint=none` with its CLI, MCP and API parity (about 2), moving by drag with the drop indicator and live tallies (about 3), and the keyboard and row menu moves with the reorder (about 3). Split there if the work runs long.
- Decided at the design review (2026-11-02): the row menu has a real submenu. "Move to sprint ›" opens a second panel beside the menu (Right or Enter opens it, Left or Escape closes it back to the menu item). At desktop width it opens to the right, or to the left when the window has no room. On a phone the bottom sheet's content is replaced by the submenu, with a back row "‹ Move to sprint" at its top. `DropMenu` has no submenu today, so this ticket adds one.
- Decided at the design review (2026-11-02): a group lists its rows by column in workflow order (the board's column order), then by lane order. A reorder (a drag within a group, Alt+Up or Alt+Down, or top or bottom of group) moves a ticket only among the tickets of its own column in that group, in the lane order the board shows. A free order across columns would need a new rank field in every ticket file, which is out of scope here.
- Decided at the design review (2026-11-02): moving into or out of the active sprint asks for no confirmation. The toast names the active sprint and its new total.
- Decided at the design review (2026-11-02): the row stops being one `Button`. It becomes a container holding the row button and a ⋯ button, since a button cannot hold another. DEV-0082 later adds cell buttons to that container.
- Decided at the design review (2026-11-02): the estimate stays 8 points.
- Decided on 2026-11-02, after the mockup review: a done ticket (in a resolved column) can be moved to the Backlog by drag, Alt+Up or Alt+Down, or the Move to sprint submenu, so a mistaken move can be reverted. The Backlog still lists open tickets only, so the row leaves the page and the source sprint's tally drops. The move toasts "Moved DEV-0058 to the backlog. Done tickets are not listed there." with an **Undo** button, and the announcement is "DEV-0058 moved to the backlog. Done tickets are not listed there. Undo is in the notification." Toasts gain an optional action, shown in the mockup overlay "Done ticket to the backlog".
