---
title: Select several rows on the Planning page and move them together
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 8
parent: DEV-0017
created: 2026-11-02T22:09:01+08:00
updated: 2026-12-09T20:10:38+08:00
links: {relates: [DEV-0089, DEV-0090, DEV-0053, DEV-0083, DEV-0085]}
rank: 19960
sprint: SPRINT-0008
resolved: 2026-12-09T20:10:38+08:00
---

A writer selects several rows on the Planning page and moves them in one action: into a sprint or the Backlog, or to the top or bottom of their group. Requested by the user on 2026-11-02, who named the Planning page as the first place that needs bulk operations.

### Need / Pain / Gain

Every action on the Planning page today acts on one row: the row menu, Alt+Up and Alt+Down, and a drag. Planning a sprint means moving a dozen Backlog tickets into it, and each one takes its own menu, submenu and pick, or its own drag. The page has no notion of a selection, and neither has the board.

### Business Value

Sprint planning shrinks from one action per ticket to one action per decision: pick the tickets that go into the sprint, then move them together.

### User Story

As a writer planning a sprint, I want to select several rows and move them together so I can fill a sprint or clear one in a single step.

### Acceptance Criteria

1. [ ] **Given** write access, **when** the user points at a row or focuses it, **then** a checkbox shows at the start of the row; once any row is selected every row shows its checkbox. Ticking it selects the row.
2. [ ] Ctrl+click (Command+click on a Mac) on a row toggles it, and Shift+click selects every shown row from the last toggled row to this one, across groups, in page order.
3. [ ] On a focused row, X toggles the row, Shift+Up and Shift+Down extend the selection to the row above or below, and Mod+A selects every shown row of the focused row's group. Escape clears the selection before it does anything else.
4. [ ] While rows are selected, a floating selection bar slides up at the bottom center of the window, modeled on imago's `SelectionBar.vue`. It reads "3 selected · 8 points", then holds Select all (every shown row on the page), a separator, Move to sprint (the row menu's submenu of open and planned sprints and the Backlog), Move to the top, Move to the bottom, a separator and an icon-only Clear selection. It slides away when the selection empties.
5. [ ] Move to sprint puts the selected tickets at the end of the target group in their current page order, and toasts "Moved 3 tickets to SPRINT-0003" with the target's new total. Move to the top or bottom places them together at that edge of each ticket's own group, keeping their order.
6. [ ] The selection survives the move, so a second action applies to the same tickets, and clears on Escape, Clear selection, a reload or leaving the page.
7. [ ] A batch where some writes are refused moves the rest, puts the refused rows back, keeps them selected and toasts "Moved 2 of 3 tickets. DEV-0042 changed elsewhere."
8. [ ] **Given** no write access, **then** the page shows no checkboxes, no selection keys and no selection bar.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

X toggles the focused row, Shift+Up and Shift+Down extend, Mod+A selects the focused group's shown rows, and Escape clears. X and Shift+arrows are free on the Planning page; Mod+A is the browser's select-all, taken only while focus is on a row, so text fields keep it. A new "Selection" group in the Keyboard shortcuts modal lists the four, marked as needing write access.

#### Context menu entry

A row's menu opened on a selected row acts on the whole selection: its title reads "3 tickets" and it offers Move to sprint, Move to the top and Move to the bottom. Opened on an unselected row it acts on that row alone, as today.

#### Keyboard navigation

The checkbox is part of the row and takes no Tab stop of its own: the row keeps its single stop and X toggles it. The selection bar is a toolbar after the page's content in Tab order, with Left and Right moving between its buttons. After a move, focus stays on the row it was on.

#### Accessibility

Each checkbox is named "Select DEV-0042". A selected row has `aria-selected="true"` within a list marked `aria-multiselectable`. Changes are announced: "DEV-0042 selected, 3 selected", "Selection cleared", and the toast's text after a move. The bar's tint and the selected row's tint meet contrast in both themes. The bar is a `role="toolbar"` named "Selected tickets", and its count is a polite live region. Under reduced motion the bar appears without its slide.

#### Components and styling

A new generic `SelectionBar` component, modeled on imago's `SelectionBar.vue`: teleported to the body, a click-through strip across the window that centers a floating tray 20 px above the bottom edge, a slide-up transition, the count in a live region, separators between button groups, ghost buttons with the danger variant for a destructive action, and icon-only buttons on a phone that keep their accessible names. While a batch runs, the count reads "Moving 2 of 3" and every button is disabled. Here it is built from `Sheet` and `Flex`, with the page passing in its actions, so DEV-0090 and the Tickets page (DEV-0086) use the same bar; its tier and props are settled in the shapes. Move to sprint reuses the row menu's `DropMenu`. The checkbox reuses `ControlSelection`. Selected rows get a whole-word class, `planning-row-selected`. The bar, the checkbox column and a selected row get a mockup the user approves before the UI is built.

#### Responsive layout

At 1440 px the bar floats 20 px above the bottom edge, centered and as wide as its content. At 390 px it is at most the window's width less 12 px on each side, above the safe area; its buttons show icons only, and it scrolls sideways inside itself if it still does not fit. The checkboxes always show on a phone, since a phone has no hover, and a long press on a row selects it. The page never scrolls sideways.

#### Read-only board

A viewer sees no checkboxes or bar and the keys do nothing; the server refuses the writes with 403 as today.

#### Empty, loading and error states

While the writes wait the bar's buttons are disabled and read "Moving 3 tickets". A partly refused batch reports as in AC 7; a fully refused one toasts "Could not move the tickets" with the server's reason.

#### Live updates

A selected ticket that another writer archives, deletes or moves out of the page leaves the selection, and the bar's count updates. A live reload waits while a batch is in progress, as it does during a drag.

#### CLI, MCP and API parity

`diskette sprint add SPRINT CODE...` and `diskette sprint remove CODE...` already move several tickets. The design decides whether the page sends one `PATCH /api/v1/tickets/{code}` per ticket in order or a new batch route, and whether `diskette edit` and the MCP `ticket_update` tool take several codes for `--sprint` and `--position`.

#### Bulk operations

This ticket adds the selection the other bulk actions build on: DEV-0089 drags a selection and DEV-0090 archives, deletes and edits one.

#### Documentation

The Keyboard shortcuts modal's new group; `--help` text for any CLI flag that gains several codes.

### Out of Scope

- Dragging several rows at once (DEV-0089).
- Archiving, deleting or editing the fields of several rows (DEV-0090).
- Selection on the board's lanes and on the Tickets page (DEV-0086).
- Alt+Up and Alt+Down for a selection.

### Additional Information

- Where: `web/src/components/planning/PlanningRows.vue` and `PlanningRow.vue` (checkbox, selected state), `web/src/composables/useBacklogMoves.js` (moves of several tickets, rollback), `web/src/composables/usePlanningRowMenu.js` (the menu on a selection), `web/src/composables/useShortcutTable.js` (the new group).
- With DEV-0085's search, Mod+A selects only the rows the filter shows, so "filter, select all, move" plans a sprint in three steps.
- Related: DEV-0053 (row menu and moves), DEV-0083 (free order and positions), DEV-0085 (search), DEV-0087 (archive and delete from the row menu).
