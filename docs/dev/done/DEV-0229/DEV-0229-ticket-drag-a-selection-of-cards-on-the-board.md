---
title: Drag a selection of cards on the board
type: feature
priority: Medium
reporter: lioneil
labels: [v1, web]
points: 5
created: 2026-12-11T09:20:31+08:00
updated: 2026-12-28T19:51:46+08:00
links: {relates: [DEV-0089]}
rank: 21954
sprint: SPRINT-0012
resolved: 2026-12-28T19:51:46+08:00
---

### Goal

**As a writer moving several cards**, _I want dragging one selected card to carry every selected card to the lane I drop it in_, **so that** _the drag I use for one card works for a selection_.

### Need / Pain / Gain

DEV-0171 lets a writer select cards and move them from the selection bar or the card menu. Dragging a selected card still moves that card alone and leaves the rest of the selection where it was. The user met this while reviewing DEV-0171 on 2026-12-11: "I was expecting dragging the cards will just work, instead it only dragged a single card." DEV-0089 gives the Planning page the same drag for a selection of rows.

### Business Value

The selection and the drag agree: a writer who selected five cards drags them to Done in one gesture, or, in Planning order, drops them together at an exact place in a lane.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

None new. The keyboard moves a selection through the bar's Move to and the card menu from DEV-0171.

#### Context menu entry

Unchanged.

#### Keyboard navigation

Unchanged: the drag is a pointer gesture, and its keyboard equivalent is DEV-0171's Move to. Focus stays on the dragged card after the drop, as it does for one card.

#### Accessibility

The drop is announced with the batch's toast text, "Moved 3 tickets to Done". The count badge is hidden from screen readers, which hear the announcement. Faded cards keep their text contrast in both themes. Under reduced motion the lifted card shows no animation.

#### Components and styling

`useLaneSortable.js` handles several cards as `usePlanningSortable.js` handles several Planning rows. The lifted card shows the `Badge` atom with the count, as `PlanningRow.vue` does, and the other selected cards fade in place in their lanes. A mockup of the lifted selection, its badge and the faded cards is approved before the UI is built.

#### Responsive layout

At 390 px a selected card drags as one card does today, and the selection moves with it. No sideways scroll.

#### Read-only board

Unchanged: a viewer can neither select nor drag, and the server refuses the writes with 403.

#### Empty, loading and error states

The same as the bar's Move to: the cards show in their new lane while the writes wait, and the toast reads "Moved 3 tickets to Done". A partly refused drop keeps the saved moves, puts each refused card back, keeps it selected and toasts "Moved 2 of 3 tickets. DEV-0042 changed elsewhere.", or the server's reason, such as "INK-0007 follows its tickets.".

#### Live updates

Live reloads wait while the selection is dragged and until every write is answered, as they do for one card. Lane counts update as each move is saved.

#### CLI, MCP and API parity

Browser only: the drop sends one existing move per ticket, `diskette move` and its `/api/v1` route, as the bar's Move to does.

#### Bulk operations

This ticket is the drag form of DEV-0171's bulk move. Dragging a selected card while other cards are selected lifts all of them, from any lane. Dragging an unselected card drags it alone and keeps the selection. In Planning order (Board order while sprints are off) the cards land together at the drop place, in board order; under another sort they join the lane as one dropped card does. A drop within the card's own lane under another sort toasts "Switch to Planning order to reorder", as it does for one card.

#### Documentation

N/A: no help text, README or wiki page describes the drag.

### Out of Scope

- Escape to cancel a drag on the board, which the Planning page has from DEV-0089.
- Selecting cards by dragging a box around them.

### Additional information

- Source: the user's review of DEV-0171 in chat on 2026-12-11.
- Design: a mockup of the lifted selection, its count badge and the faded cards, approved before the build.
- Related: DEV-0171 (blocks this ticket: it adds the board's selection), DEV-0089 (the same drag on the Planning page), DEV-0172 (the other bulk actions on a board selection).
- Where: `web/src/composables/useLaneSortable.js` (`drop`, `onStart`), `web/src/components/board/KanbanCard.vue` (the `.kanban-card-drag` styles), `web/src/composables/useBoardBatchMoves.js` (`moveTo`), and `web/src/composables/usePlanningSortable.js` with `web/src/composables/usePlanningDrag.js` (the Planning page's selection drag to mirror).
- Open questions: none.
