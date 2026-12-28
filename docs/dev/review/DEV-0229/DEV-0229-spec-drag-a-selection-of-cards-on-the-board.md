# Drag a selection of cards on the board

Dragging one selected card carries every selected card to the lane it is dropped in. The Planning page has the same drag for rows (DEV-0089). The ticket's Feature checklist holds the details, and this spec states the bar.

## Decisions

- **The lifted card is a stack of cards with the count.** The user chose it on 2026-12-28 over one card with the count.
- **The drop place is the empty outline of one card**, as it is today. The user chose it on 2026-12-28 over an outline that says "3 tickets".
- **The other selected cards fade in place.** They lose their fill and shadow, the title is dimmed, and the icons are at half strength, as on the Planning page.
- **The board draws the lifted card itself**, as the Planning page does. A browser's own drag picture differs between browsers and cannot be relied on to show the stack and the count. The same drawing serves one card, which then looks like the "Today's look" of the mockup in every browser.
- **The drop uses the selection bar's batch.** It sends one move for each ticket in board order, with the same progress, toast and refusals.
- **A drop where the card was lifted changes nothing**, wherever the other selected cards are. The board has no Escape for a drag, so this is the way to call one off.
- **An epic in the selection never blocks the drag.** The server refuses an epic that follows its tickets, and the toast gives the reason. An epic dragged alone is stopped at the lane, as it is today.

## User Stories

**US-1. As a writer with several cards selected**, _I want to drag one of them and carry all of them_, **so that** _the drag I use for one card works for a selection_. Where: this ticket.

**US-2. As a writer dragging a selection**, _I want to see how many cards I hold and which ones_, **so that** _I know what the drop will move_. Where: this ticket.

**US-3. As a writer**, _I want the dropped cards placed together where I let go_, **so that** _I can order a lane in one gesture_. Where: this ticket.

**US-4. As a writer whose drop is partly refused**, _I want the refused cards put back and named_, **so that** _I know what to move again_. Where: this ticket.

**US-5. As a writer with a selection**, _I want dragging an unselected card to move that card alone_, **so that** _I keep my selection_. Where: this ticket.

**US-6. As someone who uses the keyboard or a screen reader**, _I want to move the selection and hear the result_, **so that** _I need no drag_. Where: exists: `web/src/components/board/BoardSelectionBar.vue`; the announcement of the drop is this ticket.

## Acceptance Criteria

- AC-1: When a writer drags a selected card while other cards are selected, the board shall lift all of them, from any lane, and show the dragged card as a stack with the number of selected cards. (US-1, US-2)
- AC-2: While a selection is dragged, the board shall fade the other selected cards in place, with their text at a contrast of 4.5:1 or more in the four themes. (US-2)
- AC-3: When a selection is dropped in a lane in Planning order (Board order while sprints are off), the board shall place its cards together at the drop place in board order. Cards hidden by a filter shall keep their places. (US-3)
- AC-4: When a selection is dropped in another lane that has another sort, the board shall move its cards into the lane as the bar's Move to does. (US-1)
- AC-5: When a selection is dropped in the dragged card's own lane and that lane has another sort, the board shall change nothing and show the toast it shows for one card, such as "Switch to Planning order to reorder". (US-3)
- AC-6: When a selection is dropped where the dragged card was lifted, or where its cards already are, the board shall send no request and show no toast. (US-3)
- AC-7: When every move is saved, the board shall toast and announce "Moved 3 tickets to Done", counting every card the drop placed, and keep the cards selected. (US-1, US-6)
- AC-8: If the server refuses a move, then the board shall keep the saved moves, put the refused card back, keep it selected and give the bar's summary, such as "Moved 2 of 3 tickets. DEV-0042 changed elsewhere." (US-4)
- AC-9: When a writer drags an unselected card, or the only selected card, the board shall move that card alone and keep the selection. (US-5)
- AC-10: When the moves are answered, the board shall focus the dragged card, or the fold button of its lane while the lane is collapsed. (US-6)
- AC-11: While a selection is dragged and until every move is answered, the live reloads shall wait, and no card shall be draggable while a batch runs. (US-1)
- AC-12: The count on the lifted card shall be hidden from screen readers, and with reduced motion the cards shall move aside with no animation. (US-6)
- AC-13: At 390 px, touching and holding a selected card and then dragging it shall lift the selection, with no sideways page scroll. (US-1)
- AC-14: A viewer without write access shall be offered no drag, as today. (US-1)
- AC-15: After any drag, the release shall not open a ticket, and a plain click shall still open one. (US-1)
- AC-16: While a card is dragged, the board shall ignore every key press, and Escape shall leave the selection as it is. (US-1)
- AC-17: When the writer leaves the board during a drag, the board shall end the drag, send no request and leave nothing of the lifted card on the next page. (US-1)

## Verification Plan

### VP-1: The drag (covers AC-1 to AC-3, AC-9, AC-12, AC-15 to AC-17)
- **Preconditions:** a served scratch board in Planning order with cards selected in two lanes, at 1440 px.
- **Expectations:** the lifted selection matches the approved mockup with (b) for the lifted card and (a) for the drop place.
- **Verified when:** the drag was seen in the four themes, the contrast was measured, and the order in the lane and on disk matches the drop.

### VP-2: The other drops (covers AC-4 to AC-7, AC-10, AC-11)
- **Preconditions:** the same board, with one lane in another sort.
- **Expectations:** each drop does what its criterion says.
- **Verified when:** the requests sent, the toasts, the announcement and the focused element match for each.

### VP-3: Refusals (covers AC-8)
- **Preconditions:** a selection that holds an epic with tickets, and one ticket the server refuses because it changed.
- **Expectations:** the refused cards go back and the others stay moved.
- **Verified when:** the toast names each reason and the refused cards are still selected.

### VP-4: Phone and viewer (covers AC-13, AC-14)
- **Preconditions:** the same board at 390 px with touch, and a board opened by a viewer.
- **Expectations:** the hold and drag lifts the selection, and a viewer can lift nothing.
- **Verified when:** both were driven in a browser.

## Amendments

- 2026-12-28, implementation: a mouse drag starts after 10 px of movement, the distance a touch drag already waits for, so a click that trembles stays a click (AC-15).
- 2026-12-28, implementation: the board stops snapping to its lanes while a card is dragged, so holding a card near the edge scrolls the board at 390 px (AC-13).
- 2026-12-28, implementation: a card released outside every lane goes to the last place the outline was, as it does today.
- 2026-12-28, review: AC-16 added. A browser's own mouse drag did this before, and a filter typed during a drag could make another card disappear until a reload.
- 2026-12-28, review: AC-17 added. Leaving during a drag left the lifted card on every page until a reload.
