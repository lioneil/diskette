---
title: Select several cards on the board and move them from a floating toolbar
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
created: 2026-11-17T21:34:35+08:00
updated: 2026-12-11T09:21:26+08:00
links: {blocks: [DEV-0172, DEV-0229], relates: [DEV-0088]}
sprint: SPRINT-0008
rank: 21324
resolved: 2026-12-11T09:21:26+08:00
---

### Goal

**As someone triaging the board**, _I want to Shift+click a run of cards, see a floating toolbar for them, and move them to another lane together_, **so that** _advancing or clearing a lane takes one action_.

### Need / Pain / Gain

Every action on the board acts on one card: a drag, the drawer, and DEV-0037's context menu. Moving five finished cards to Done is five drags. DEV-0088 brings a selection and a floating selection bar to the Planning page; the board has neither. Requested by the user on 2026-11-17 ("shift+click selects multiple then a floating toolbar will appear").

### Business Value

A triage pass becomes one action per decision: pick the cards, then move them together.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

The Planning page's keys from DEV-0088, on a focused card: X toggles it, Shift+Up and Shift+Down extend the selection within its lane, Mod+A selects every shown card in its lane, and Escape clears the selection before it does anything else. Each is checked against the board's shortcuts in `web/src/composables/useShortcutTable.js` and the browser's reserved keys before the build; Mod+A is taken only while focus is on a card, so text fields keep it. The keys join the "Selection" group of the Keyboard shortcuts modal, marked as needing write access.

#### Context menu entry

DEV-0037's menu opened on a selected card acts on the whole selection: its title reads "3 tickets" and it offers Move to. Opened on an unselected card, it acts on that card alone.

#### Keyboard navigation

Selection is part of the card, which keeps its one Tab stop. The toolbar is a `role="toolbar"` after the board in Tab order, with Left and Right between its buttons. After a move, focus stays on the card it was on, in its new lane.

#### Accessibility

A selected card has `aria-selected="true"` within a lane marked `aria-multiselectable`. Changes are announced: "DEV-0042 selected, 3 selected", "Selection cleared", and the toast's text after a move. The toolbar is named "Selected tickets", and its count is a polite live region. The selected card's tint and the toolbar meet contrast in both themes.

#### Components and styling

Ctrl+click (Command+click on a Mac) toggles a card, and Shift+click selects every shown card from the last toggled card to this one, in board order across lanes. A selected card takes the selection tint. The toolbar is DEV-0088's selection bar, the same component for both surfaces, made by whichever of the two tickets is built first. It slides up at the bottom center of the window and reads "3 selected · 8 points", then Move to (a submenu of the visible lanes), a separator and an icon-only Clear selection. A mockup of a selection and the toolbar is approved before the build.

#### Responsive layout

At 1440 px the toolbar floats at the bottom center. At 390 px it spans the width above the bottom edge, and a card's context menu offers Select, which starts a selection; while any card is selected, a tap toggles a card. No sideways scroll.

#### Read-only board

No selection, no selection keys and no toolbar.

#### Empty, loading and error states

Moving toasts "Moved 3 tickets to Done". A batch where some moves are refused moves the rest, puts the refused cards back, keeps them selected and toasts "Moved 2 of 3 tickets. DEV-0042 changed elsewhere."

#### Live updates

A selected card changed elsewhere stays selected and shows its new values; a removed card leaves the selection and the count updates.

#### CLI, MCP and API parity

Browser only: the board sends one move per ticket through the existing `/api/v1` route; `diskette move` and the MCP move tool keep moving one ticket at a time.

#### Bulk operations

This ticket is the board's selection and its first bulk action, Move to. DEV-0172 adds Priority, Assign to, Archive and Delete permanently for a selection.

#### Documentation

The Keyboard shortcuts modal's "Selection" group. No README or wiki change.

### Out of Scope

- Archive, delete, priority and assignee for a selection: DEV-0172.
- Dragging a selection of cards (DEV-0089 drags a selection of Planning rows).
- One selection across the board and the Planning page.

### Additional information

- Source: the user's request in chat on 2026-11-17.
- Design: a mockup of selected cards and the toolbar, approved before the build.
- Related: DEV-0088 (the same selection model and bar on the Planning page), DEV-0089, DEV-0172 (blocked by this ticket), DEV-0169 (a single click stops opening the drawer), DEV-0037 (the card's context menu).
- Where: `web/src/components/board/KanbanCard.vue`, `web/src/components/board/KanbanColumn.vue`, `web/src/components/board/KanbanBoard.vue`, `web/src/composables/useShortcutTable.js`.
- Open questions: whether a plain click on a card selects it alone, clearing the rest, once DEV-0169 frees the single click.
