---
title: Navigate the whole kanban board from the keyboard
type: feature
priority: Medium
reporter: lioneil
labels: [Quality of Life]
created: 2026-10-29T09:52:30+08:00
updated: 2026-10-29T09:52:30+08:00
---

Make the board fully operable from the keyboard: Down arrow in the search field moves focus onto the board, and from there the arrow keys and a few more reach every card and lane without the mouse.

### Need / Pain / Gain

Arrow keys already move between cards once a card has focus (`onKeydown` in `web/src/components/kanban/KanbanBoard.vue`), but there is no quick way onto the board. From the search field, Tab walks through every toolbar filter first. Lane headers (collapse, isolate) are outside the arrow-key movement, and nothing leads back from the board to the search field. Someone who searches, then wants to open the result, has to reach for the mouse.

### Business Value

Search, pick and open becomes a keyboard-only flow, which is how the people who live in the terminal and the command palette already work. It also makes the board usable for anyone who cannot use a pointer.

### User Story

As a keyboard-first user, I want to move from the search field onto the board and around it with the arrow keys, so that I can find and open a ticket without touching the mouse.

### Acceptance Criteria

1. [ ] **Given** focus is in the board search field, **when** the user presses Down arrow, **then** focus moves to the first card of the first expanded lane that has cards, with its focus ring visible and the card scrolled into view.
2. [ ] **Given** a card has focus, **then** Up and Down move within the lane, Left and Right move to the neighboring expanded lane with cards, landing on the same row or that lane's last card (as today), and Home and End jump to the first and last card of the lane.
3. [ ] **Given** the first card of a lane has focus, **when** the user presses Up arrow, **then** focus moves to that lane's header, where Enter or Space collapses or expands it and the isolate action is reachable from the keyboard. Down from the header returns to the first card.
4. [ ] Enter on a focused card opens its ticket in the drawer, and closing the drawer returns focus to that card (as today).
5. [ ] Escape on the board, or the `/` key, returns focus to the search field with its text selected.
6. [ ] The board takes a single Tab stop (roving `tabindex`): Tab from the search field still reaches the toolbar filters, and Tab into the board lands on the last focused card rather than walking every card.
7. [ ] With no cards on the board (an empty project, or a search that matches nothing), Down arrow in the search field does nothing and nothing errors.
8. [ ] The keys are listed in the keyboard shortcuts dialog.

### Out of Scope

- Moving cards between lanes or reordering them from the keyboard, which belongs with drag-and-drop editing (DEV-0016).
- Keyboard navigation inside the ticket drawer.

### Additional Information

- Design: none. The focus ring is the board's existing one.
- Related: DEV-0023 (clipped focus ring in the toolbar), DEV-0025 (search clear button, which shares the search field's Escape key), DEV-0016 (keyboard card moves), DEV-0004 (web board).
- Open questions: should Escape in the search field clear the text (DEV-0025) and a second Escape leave the field, or should the two keys stay separate? A single rule across both tickets avoids the conflict.
