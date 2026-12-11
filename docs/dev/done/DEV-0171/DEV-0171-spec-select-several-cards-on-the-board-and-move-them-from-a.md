# Select several cards on the board and move them from a floating toolbar

**Code:** DEV-0171 · **Date:** 2026-12-10 · **Ticket:** [DEV-0171-ticket-select-several-cards-on-the-board-and-move-them-from-a.md](DEV-0171-ticket-select-several-cards-on-the-board-and-move-them-from-a.md) · **Mockup:** [mockup/index.html](mockup/index.html)

A writer on the board selects several cards with Ctrl or Command click, Shift click, the keyboard or, on a phone, the card menu and a tap, and moves them to a lane in one action from a floating selection bar or the card menu. The bar shows how many cards and points are selected, a batch reports the cards it could not move, and the selection stays for the next action. The board reuses the generic parts DEV-0088 made for the Planning page: `useMultiSelect`, `SelectionBar`, `SelectionBarMenu`, `SelectionBarAction` and `useToolbarNavigation`. The server, the API, the CLI and MCP are unchanged.

## Decisions

Settled at the design review on 2026-12-10:

- **One request per ticket.** The board writes a batch as one `POST /api/v1/tickets/{code}/move` per ticket through `useTicketWrites().move`, in board order, each sent after the one before it is answered. The move route takes one code (`move` and `moveRequest` in `internal/httpserver/writes.go`), and `diskette move` and the MCP move tool keep moving one ticket at a time. A batch route is not added: the server is local, and each write is a quick file write.
- **Only shown cards are selected.** A card that a filter, the Done lane's recent-only window, a collapsed lane or a live update hides leaves the selection and is not selected again when it returns, so a batch never moves a ticket the user cannot see.
- **Cards already in the target lane stay.** Move to skips a selected card that is already in the chosen lane and counts only the cards it moved.
- **The server's reason in the toast.** A refusal is toasted as the server words it, as a sentence, so "INK-0007 follows its tickets." reaches the user. A 409 reads "DEV-0042 changed elsewhere." The move route sends no file hash, so a 409 is rare; an epic that follows its tickets and a ticket deleted elsewhere are the usual refusals.
- **No `aria-selected`.** The ticket asked for `aria-selected` on a card within an `aria-multiselectable` lane. Neither attribute is allowed on a `list` or a `listitem`, as DEV-0088 found for the Planning rows. The word "selected" at the end of the card's accessible name, the tint and the announcements carry the selection. This amends the ticket's Accessibility item.
- **Select and Deselect in the card menu at every width.** The ticket put Select in the card menu at 390 px only. The user picked "Select in the card menu: (b) at every width" in the mockup review, so a writer without modifier keys on any device can start a selection. This amends the ticket's Responsive layout item.
- **A tap toggles only at phone widths.** At 760 px and below, while any card is selected, a tap toggles the card. Above 760 px a plain click opens the ticket, as today.
- **The shared bar's layout at 390 px.** The ticket said the bar spans the width at 390 px. The shared `SelectionBar` stays centered, shows its buttons' icons only while the labeled bar would not fit the window, and scrolls sideways inside itself when its buttons do not fit, as it does on the Planning page. The bar is one component for both pages.
- **A plain click is left to DEV-0169.** Whether a plain click selects a card alone and clears the rest is the ticket's open question. DEV-0169 (double-click to open, in the backlog) frees the single click, so the question is settled there. Until then a plain click opens the ticket.
- **Componentized.** The generic parts are DEV-0088's. The board parts compose them: `useBoardSelection`, `useCardSelect`, `useBoardSelectionKeys`, `useBoardBatchMoves` and `BoardSelectionBar`. The two parts of `usePlanningBatch.js` that hold nothing of the Planning page, the shared busy and progress state and the sentence that gives the refused tickets' reasons, move into a new `useBatch.js`, which `usePlanningBatch` and the board both use. Rejected: copying them into the board (about 60 duplicated lines, copied again by DEV-0172), and one generic selection-and-batch layer for both pages (it reopens five Planning composables that shipped this week).
- **Mockup.** Approved on 2026-12-10 with the `--accent-soft` tint, as on the Planning page, and the Select pick above.
- **Estimate.** Stays at 5 points.
- **No highlight after a move.** The approved mockup also drew an accent ring on each card a move placed and a warning flash on a refused card. The user chose on 2026-12-11 to leave both out: they were a mockup aid, and the board keeps today's single-card move with no highlight.

## User Stories

**US-1. As a writer on the board**, _I want Ctrl or Command click to toggle a card and Shift click to select a run of cards across lanes_, **so that** _I pick several cards with the mouse_. Where: this ticket.

**US-2. As a writer**, _I want selected cards tinted and a floating bar that reads "3 selected · 8 points"_, **so that** _I see what I picked_. Where: this ticket.

**US-3. As a writer**, _I want Move to on the bar to send every selected card to a lane, with one toast "Moved 3 tickets to Done"_, **so that** _advancing a lane takes one action_. Where: this ticket.

**US-4. As a writer**, _I want the card menu opened on a selected card to act on the whole selection_, **so that** _a right click works the way the bar does_. Where: this ticket.

**US-5. As a keyboard user**, _I want X, Shift+Up or Down within a lane, Mod+A for the lane and Escape on a focused card_, **so that** _I select without a mouse_. Where: this ticket.

**US-6. As a writer without modifier keys, such as on a phone**, _I want Select and Deselect in a card's menu, and at phone widths a tap that toggles a card once one is selected_, **so that** _selection works without Ctrl, Command or Shift_. Where: this ticket.

**US-7. As a writer**, _I want a partly refused batch to move the rest, keep the refused cards selected and name them in the toast_, **so that** _I know what to retry_. Where: this ticket.

**US-8. As a writer**, _I want the selection to stay after a move, follow live updates, and clear on Escape, Clear selection, a reload or leaving the board_, **so that** _I can run another action on the same cards_. Where: this ticket.

**US-9. As a screen reader user**, _I want each selection change and each batch result announced_, **so that** _I know what is selected and what moved_. Where: this ticket.

**US-10. As a viewer without write access**, _I want no tint, keys, bar or Select item_, **so that** _I am not offered actions the server refuses_. Where: this ticket.

**US-11. As a user**, _I want the Keyboard shortcuts modal's Selection group to cover the board_, **so that** _I can find the keys_. Where: this ticket.

**US-12. As a writer**, _I want to set priority, assign, archive or delete a selection of cards_, **so that** _I clean up several at once_. Where: sibling: DEV-0172, Archive, delete or retag several selected cards on the board.

## Acceptance Criteria

- AC-1: When the user Ctrl+clicks (Command+click on a Mac) a card, the board shall toggle the card and shall not open the ticket or the card's link in a new tab or window. (US-1)
- AC-2: When the user Shift+clicks a card, the board shall select every shown card from the last toggled card to this one, across lanes, in board order, keeping the cards selected before that card was toggled and dropping the cards a longer range added before, and shall start no text range. (US-1)
- AC-3: When the user clicks a card with no modifier key above 760 px, or with no card selected, the board shall open the ticket as it does today. (US-1)
- AC-4: A selected card shall show the `--accent-soft` fill, and a stronger accent tint while hovered or while its menu is open; its accessible name shall end in "selected"; the card open in the drawer shall keep its accent border and ring, whether or not it is selected. (US-2, US-9)
- AC-5: While one or more cards are selected, a toolbar named "Selected tickets" shall float 20 px above the bottom of the window, centered, and read "3 selected · 8 points" ("1 selected · 1 point") as plain text, and while a batch runs it shall read "Moving 2 of 3". (US-2)
- AC-6: The bar shall hold, in order, Move to, a vertical separator and an icon-only Clear selection, and while the labeled bar would not fit the window its buttons shall show their icons only and keep their accessible names; the bar shall be one Tab stop after the board's content, and Left, Right, Home and End shall move focus among its enabled buttons. (US-2, US-3, US-5)
- AC-7: Move to shall open a menu of the lanes the board shows, with none checked, and a lane the board collapses or hides shall not be listed. (US-3)
- AC-8: When the user picks a lane from Move to, the board shall move each selected card that is not already in that lane, in board order, each sent after the one before it is answered and with no position, and toast "Moved 3 tickets to Done" ("Moved 1 ticket to Done") using the lane's title. (US-3)
- AC-9: When every selected card is already in the picked lane, the board shall send no request and toast "DEV-0042 is already in Done" for one card or "Those tickets are already in Done" for several. (US-3)
- AC-10: While a batch runs, every button of the bar shall be disabled, the card menu's Move to shall be disabled, the selection shall not change by a click or a key, and live reloads shall wait until the batch ends. (US-2, US-3)
- AC-11: When the card menu opens on a selected card while two or more cards are selected, it shall be titled "3 tickets", be named "Actions for 3 tickets" and offer only Move to, a submenu named "Move 3 tickets to" with none checked, whose pick acts as the bar's Move to does. (US-4)
- AC-12: When the card menu opens on an unselected card, it shall act on that card alone as today and leave the selection as it is. (US-4)
- AC-13: When a card has focus, X shall toggle it. (US-5)
- AC-14: When a card has focus, Shift+Up and Shift+Down shall move focus to the card above or below in the same lane without wrapping and make the selection the cards selected before the anchor was set plus the range from the anchor to that card, toggling the focused card first when it is not selected. (US-5)
- AC-15: When a card has focus, Mod+A shall select every shown card of its lane, and when focus is in a text field Mod+A shall select the field's text. (US-5)
- AC-16: When the user presses Escape while cards are selected and no dialog, menu or popover is open, the board shall clear the selection and do nothing else with that key press; in the ticket drawer's fields and in a text field other than the board's filter field, Escape shall act on the field. (US-5, US-8)
- AC-17: When a writer opens the menu of a card that is not selected or is the only card selected, the menu shall offer Select on an unselected card or Deselect on a selected one, after Open, at every width. (US-6)
- AC-18: At 760 px and below, while any card is selected, a tap on a card shall toggle it and not open the ticket, and a long press shall open the card menu. (US-6)
- AC-19: When some moves of a batch are refused, the board shall keep the moves that were saved, put each refused card back, keep it selected, and toast "Moved 2 of 3 tickets." followed by the server's reason as a sentence, or "DEV-0042 changed elsewhere." for a 409. (US-7)
- AC-20: When every move of a batch is refused, the board shall toast "Could not move the tickets." followed by the server's reason. (US-7)
- AC-21: After a batch, the selection shall hold the cards it held, except those moved into a collapsed lane; focus shall stay where it was, and when it was on a moved card it shall follow the card to its new place, or to the lane's fold button when that lane is collapsed. (US-8)
- AC-22: A selected card changed elsewhere shall stay selected and show its new values; a selected card that stops being shown, through a filter, a collapsed lane or a live update, shall leave the selection and the count shall update. (US-8)
- AC-23: The selection shall clear on Clear selection, Escape, a reload and leaving the board, and no part of it shall be stored. (US-8)
- AC-24: The board shall announce "DEV-0042 selected, 3 selected", "DEV-0042 deselected, 2 selected", "5 selected" after a range or Mod+A, "Selection cleared", and each batch's toast text. (US-9)
- AC-25: While the board has no write access, it shall show no tint, no bar and no Select item, X, Shift with Up or Down, Mod+A and Escape shall do nothing new, and a Ctrl, Command or Shift click shall do what the browser does with a link. (US-10)
- AC-26: The Keyboard shortcuts modal shall list one "Selection" group for the board and the Planning page, on boards with write access and with sprints on or off, with X (toggle the focused ticket), Shift with Up or Down (extend the selection), Mod+A (select the lane's or the group's tickets, "the lane's tickets" with sprints off) and Esc (clear the selection). (US-11)
- AC-27: When the bar leaves while one of its buttons has focus, focus shall return to the element that had it before focus entered the bar, when that element is still on the page; the bar is shared, so the Planning page does the same. (US-5, US-8)
- AC-28: While the bar shows, the board shall leave room below its lanes so that the bar covers no card and no lane button. (US-2)

## Design

### `useBatch`, shared

A new `web/src/composables/useBatch.js` takes two parts out of `usePlanningBatch.js` that hold nothing of the Planning page: the module-level `progress` and `isBusy` (one batch at a time, read by the bar and the menus) and `reasons` (with its `sentence` and the `LIST` formatter), which gives the refused tickets' reasons as "DEV-0042 changed elsewhere." and the server's message as a sentence. It exports `progress`, `isBusy`, `advance(done, total)` and `reasons(outcome)`. `usePlanningBatch` imports them and keeps `run`, `write`, `restoreFocus` and the rest, so the Planning page behaves as today and its tests pass unchanged. The board's batch reads the same state, so a board batch and a Planning batch never run together.

### `useBoardSelection`

A new `web/src/composables/useBoardSelection.js` holds one module-level `useMultiSelect` in a detached `effectScope`, as `usePlanningSelection.js` does. Its order is the cards as the board draws them: the lanes of `useBoardView().viewColumns` that are not in `collapsed`, left to right, and each lane's `tickets` top to bottom, so the filters, the sort and the Done lane's recent-only window all apply. The order is empty without write access (`useMeta().canWrite`). `useMultiSelect` drops a code that leaves the order and does not select it again when it returns, which is the rule for a filter, a collapsed lane and a live update that removes a card or moves it into a collapsed or hidden lane.

It returns `selected`, `count`, `text`, `canSelect`, `isSelected`, `toggle`, `extendTo`, `selectLane(column)`, `clear` and `points`. `text` is "3 selected · 8 points" ("1 selected · 1 point"), the points of the selected tickets added up, worded by `useFormat().count`. It announces through `useAnnounce` in the AC-24 wording. The selection clears with no announcement when the board page unmounts (a `clearOnLeave` option, as `usePlanningSelection` has), and is never stored, so a reload starts empty. Unit tests are not added for it: it is `useMultiSelect` over a list, and DEV-0088's tests cover the range rule.

### `useCardSelect`

A new `web/src/composables/useCardSelect.js` exports `useCardSelect(code)`, which gives `KanbanCard.vue` its click handling, as `usePlanningRowSelect.js` does for a row. It returns `isSelected`, `isSelecting`, `onClick`, `onMousedown`, the long press handlers (kept as `KanbanCard.vue` binds them today) and `isBusy`.

- `onClick` toggles on Ctrl or Command, extends on Shift, and calls `preventDefault` in both so the card's link opens no tab or window; a plain click opens the drawer as today. At 760 px and below (`window.matchMedia('(max-width: 760px)')`, the board's phone width, the `@media (max-width: 760px)` rule in `KanbanColumn.vue`), while any card is selected, a plain click toggles the card instead.
- `onMousedown` prevents a Shift mousedown so no text range starts across the cards the range covers.
- A click while a batch runs changes nothing in the selection.
- A viewer's card never selects, so every click opens the ticket or does what the browser does with the link.

### `useBoardSelectionKeys`

A new `web/src/composables/useBoardSelectionKeys.js` exports `useBoardSelectionKeys()`, as `usePlanningSelectionKeys.js` does for the Planning page. The board root binds its `onKeydown` on `KanbanBoard.vue`'s columns container. The existing `useBoardScroll` handler runs under `@keydown.exact` and returns when Shift, Ctrl or Meta is held, so Shift+Arrow and Mod+A reach the new handler with no conflict; X has no handler there.

- On a focused card (`[data-card]`), X toggles it, and Shift+Up and Shift+Down move focus to the card above or below in the same lane, with no wrap past the lane's ends, and extend the selection to it, toggling the focused card first when it is not selected. Mod+A selects every shown card of the focused card's lane, and the handler takes it only while focus is on a card, so a text field keeps it. The keys read their rows from the `selection` group in `useShortcutTable` (`findRow('selection', e)`).
- Escape is a capture-phase listener on the window, added while the board is mounted, so it runs before the board's filter and the drawer. It leaves the key alone while `useOverlay().isAnyOpen` is true, while a popover is open (`[data-popover]`), while a batch runs, in the ticket drawer's fields (`[data-drawer]`), and in any text field (`useShortcutTable().isTyping`) other than the board's own filter field, the `SearchHeader` named "Filter by code or title" in `BoardToolbar.vue`. That field has no marker attribute today, so the work adds one for the check, as `data-planning-search` serves the Planning page.
- The keys do nothing while a batch runs or for a viewer.

### Shortcut table

In `useShortcutTable.js` the Selection group is one group for both pages. Its `scope` changes from `planning-selection` to `selection` (the one caller is `findRow('planning-selection', e)` in `usePlanningSelectionKeys.js`, which changes with it), it loses the group-level `sprint: true` so the modal lists it when sprints are off, and the Mod+A row reads "Select the lane's or the group's tickets" with `offLabel` "Select the lane's tickets". `visibleGroups` already swaps a row's `offLabel` in when `isUsingSprints` is false. The X, Shift with Up or Down, and Esc rows keep their labels, and every row stays `write: true`. The Esc row's comment names the board as well as the Planning page. `web/tests/useShortcutTable.test.js` is extended for the shared group: it is listed with sprints off, and the Mod+A label follows `isUsingSprints`.

### `KanbanCard`

The card's class `kanban-card-selected`, which marks the card open in the drawer (`selected` is `code.value === props.ticket.code`), is renamed `kanban-card-open`, with its computed renamed to match, so "selected" means one thing. The selection takes the name `kanban-card-selected`: the `--accent-soft` fill of `planning-row-selected` in `PlanningRow.vue`, and the stronger tint, `color-mix(in srgb, var(--accent) 14%, var(--accent-soft))`, while hovered or while the card's menu is open (`kanban-card-menu-open`). A card can be both open and selected, and then shows the fill with the open card's accent border and ring. The card's name ends in a `VisuallyHidden` "selected" while it is selected. The card has no `aria-selected`. It binds `useCardSelect` for its click, mousedown and long press, and stays one Tab stop.

### `BoardSelectionBar`

A new `web/src/components/board/BoardSelectionBar.vue`, placed once in `KanbanBoard.vue`, renders `SelectionBar` with `aria-label="Selected tickets"`, `active` while a card is selected or a batch runs, and the count line, or "Moving 2 of 3" from `useBatch`'s `progress` while a batch runs, as `PlanningSelectionBar.vue` does. Its actions are a `SelectionBarMenu` for Move to (icon `columns-3`, `IconColumns3`, a menu of the lanes the board shows, none checked), a vertical `Divider` and an icon-only `SelectionBarAction` for Clear selection (icon `x`, `IconX`). Every button is disabled while a batch runs. The component is absent for a viewer (`v-if="canWrite"`). There is no Select all. The lane items are built as the card menu builds its own (`laneItems` in `useFieldMenus.js`) with none checked, limited to lanes `useBoardView` shows. A pick calls `useBoardBatchMoves().moveTo(column)`.

### `useBoardBatchMoves`

A new `web/src/composables/useBoardBatchMoves.js` exports `moveTo(column)`, `progress` and `isBusy`, as `usePlanningBatchMoves.js` does for the Planning page. A viewer, a batch already running or an empty selection makes no request.

- It takes the selected codes in board order, skips the cards already in `column` (counting only the rest in the progress, "Moving 1 of 2"), and moves each other card with `useTicketWrites().move(code, column, null, false, '', { isSilent: true })`, each sent after the one before it is answered. With no position, each card keeps its rank and the moved cards keep their order relative to each other in the new lane, as a single Move to does today (`pick` in `useTicketContextMenu.js` calls `moveTo(code, value, null)`).
- It holds the live reloads with `useLiveUpdates().hold()` and releases them in a `finally` when the batch ends.
- `move` in `useTicketWrites.js` gains a silent mode, written as the same `{ isSilent }` option `archive` and `remove` take. It makes no success toast (the empty `said` already does that) and, on a refusal, rolls the card and its neighbors back as it does now and returns `{ error }` instead of toasting the message through `fail`. Every existing caller is unchanged and still gets the saved ticket, or null after a toast. The rollback of a refused card is `move`'s own, so a refused card is drawn where it was and stays selected.
- A 409 is recorded as a conflict and any other refusal with its message; `useBatch.reasons` words both. The epic follow announcement `move` makes for a moved epic is kept.

What `usePlanningBatchMoves.moveTo` does when every selected ticket is already in the target group: it pushes all of them into `outcome.stayed`, loops over none, and `run`'s `report` sees `stayed.length > 0` and toasts "DEV-0042 is already in SPRINT-0003" or "Those tickets are already in SPRINT-0003" (the backlog is "the backlog") with `summary`, and announces the same text, with no request. The board mirrors it: when every selected card is already in the lane the batch sends nothing and toasts and announces "DEV-0042 is already in Done" or "Those tickets are already in Done" (AC-9). A mixed batch toasts only the moved count, as the Planning page does.

After the batch it toasts and announces once, with the lane's title from `useBoard().columnTitle`:

- all moved: "Moved 3 tickets to Done" ("Moved 1 ticket to Done");
- some refused: "Moved 2 of 3 tickets. INK-0007 follows its tickets." (the cards already in the lane are left out of both counts);
- all refused: "Could not move the tickets." and the server's reason.

The toast is a warning when any card is refused and a success otherwise. Moved cards stay selected, unless their new lane is collapsed, which drops them through the selection's order. Focus stays where it was; when it was on a moved card (the card-menu path), it follows the card to its new place, or to the lane's fold button when that lane is collapsed, as `moveTo` in `useTicketContextMenu.js` does for one card (`focusCard` and `focusToggle` there).

### Card menu

In `useTicketContextMenu.js`, a writer's single-card menu gets Select (an unselected card) or Deselect (a selected card) after Open, at every width, with the existing `IconSquareCheck.vue` (the Lucide `square-check`, which `TypeGlyph.vue` already imports). A pick toggles the card through `useBoardSelection`. Opened on a selected card while two or more cards are selected, `items(code)` returns a heading "3 tickets" and Move to (a submenu of the shown lanes with none checked, `submenuLabel` "Move 3 tickets to"), disabled while a batch runs, and `pick` sends a `lane:` key to `useBoardBatchMoves`. Opened on an unselected card, the menu is today's and leaves the selection as it is. A viewer's menu is as today. The heading is a `{ heading: true }` item, which `DropMenu.vue` draws as it draws the Planning row menu's "3 tickets" title, and `TicketContextMenu.vue` names the menu "Actions for 3 tickets" in place of "Actions for DEV-0042" while it acts on the selection.

### Live updates

The selection is a set of codes, so a card changed elsewhere keeps its place in it and the card shows its new values. A card removed elsewhere, or moved into a collapsed or hidden lane, leaves `useBoardView().viewColumns` and so the order, and `useMultiSelect` drops it. The count line follows.

### Read-only board

For a viewer the order is empty, `BoardSelectionBar` is absent, the keys return at the first check and the card menu gets no Select item, so the card keeps its link behavior for every click.

### Layers

The server, the API, the CLI and MCP are unchanged. The server's `Move` in `internal/domain/move.go` refuses an epic that does not follow its tickets through `follows`, which gives "INK-0007 follows its tickets" with the hint "move its tickets instead"; that message is the reason a batch toasts.

### Error handling

A refused move rolls the card back through `move`, and the batch goes on with the next card. A 409 is toasted as a conflict by name. The summary toast names the refused cards and keeps them selected. A viewer never gets the controls; the server refuses its writes with 403 as today.

### Tests

The repo adds tests only for tricky UI or business-critical logic. One unit test file, `web/tests/useBoardBatchMoves.test.js`, covers the write order, the skipped cards, a partly refused batch and its toast, and a batch where every move is refused. The existing `web/tests/useShortcutTable.test.js` is extended for the shared Selection group. The Planning page's tests pass unchanged after the move into `useBatch`.

## Verification Plan

### VP-1: Selecting with the mouse and touch (covers AC-1, AC-2, AC-3, AC-4, AC-18)

- **Preconditions:** a scratch project served by the rebuilt binary with cards in at least three lanes, one epic, and a collapsed lane; the writer at 127.0.0.1; a second window at 390 px or touch emulation.
- **Expectations:** Ctrl or Command click and Shift click select as the criteria say without opening the drawer or a new tab; a plain click opens the ticket; selected cards show the soft fill, a stronger one on hover, and the open card keeps its accent border while selected; at 390 px a tap toggles once a card is selected and a long press opens the card menu.
- **Verified when:** each behavior is observed at 1440 and 390 px in both themes, a Shift click across two lanes selects exactly the cards between in board order, each card's name ends in "selected", and no text range starts on a Shift press.

### VP-2: Selecting with the keyboard (covers AC-13, AC-14, AC-15, AC-16, AC-26)

- **Preconditions:** as VP-1.
- **Expectations:** X, Shift with Up or Down and Mod+A select as described and Shift+Up and Down stop at a lane's ends; Escape clears the selection first and, pressed again, does what it does today; Escape in the drawer's fields and in a text field acts on the field, and in the filter field clears the selection first; the Keyboard shortcuts modal lists the Selection group with sprints on and off.
- **Verified when:** each key's result matches its criterion, Mod+A in the filter field still selects the field's text, and the modal's group reads the four rows with the Mod+A label "Select the lane's tickets" when sprints are off.

### VP-3: The bar and Move to (covers AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-21, AC-27, AC-28)

- **Preconditions:** as VP-1, with a lane that has at least five cards for the batch, and a lane tall enough to reach the bottom of the window.
- **Expectations:** the bar slides up with the count and points and holds Move to, a separator and Clear selection; Move to lists the shown lanes with none checked; a pick moves the cards not already there in board order and toasts the count with the lane's title; a pick of a lane that holds every selected card sends nothing and says so; during a batch of five the count reads "Moving N of M" and every button is disabled; the selection stays, except cards moved into a collapsed lane; focus stays; the bar fits the window at 390 px and one Tab stop reaches it, with Left, Right, Home and End moving among its buttons; Clear selection, or Escape on a bar button, puts focus back on the element it came from, such as a focused card; with the bar up, the last card and the New ticket button of the tallest lane can be scrolled clear of the bar and clicked.
- **Verified when:** the bar matches the approved mockup in both themes at 1440 and 390 px, the page's width equals the window's, the progress text is observed during the batch, and the `column` and `rank` in the scratch project's ticket files match the expected order after the move.

### VP-4: The card menu (covers AC-11, AC-12, AC-17)

- **Preconditions:** as VP-1.
- **Expectations:** the menu of an unselected card offers Select after Open at 1440 and 390 px and Deselect once it is selected; the menu opened on a selected card with others selected is headed "3 tickets" and offers Move to, which acts on all and focuses the moved card where it went; the menu opened on an unselected card acts on that card alone and leaves the selection as it is.
- **Verified when:** each menu's items match its criterion, a pick of Move to on the focused moved card leaves focus on it in its lane or on the fold button of a collapsed lane, and the selection count is unchanged after the single-card menu.

### VP-5: Refusals and live changes (covers AC-19, AC-20, AC-22, AC-23)

- **Preconditions:** as VP-1, with an epic whose tickets are in another lane so a move of the epic is refused, and a second run with the server stopped; a selected ticket edited or archived through the CLI while the live update is held.
- **Expectations:** the batch moves the rest, puts the refused card back, keeps it selected and toasts the partial wording with the server's reason; with the server stopped, "Could not move the tickets." with the reason; a selected card hidden by a filter or a collapse, or archived through the CLI, leaves the selection and the count drops; a selected card edited through the CLI keeps its place and shows its new values; Clear selection, Escape, a reload and leaving the board empty the selection.
- **Verified when:** the toasts read as AC-19 and AC-20 give them, the refused ticket's file is unchanged, and the count matches the shown selected cards after each change.

### VP-6: Announcements and read-only (covers AC-24, AC-25)

- **Preconditions:** as VP-1, plus a reader: another device opening the board through the serving machine's LAN address, with the server on `--host 0.0.0.0` and no `--allow-writes`.
- **Expectations:** the live region announces each change in the AC-24 wording and each batch's toast text; the reader sees no tint, bar or Select item, and the selection keys and the modifier clicks do nothing new.
- **Verified when:** the announcer's text matches after each action, and the reader's page has no toolbar element and a Ctrl click on a card does what the browser does with a link.

## Amendments

- 2026-12-10, planning: AC-11 changed from "it shall be titled "3 tickets" and offer only Move to" to "it shall be titled "3 tickets", be named "Actions for 3 tickets" and offer only Move to". The menu kept the name of the card it opened on while it acts on the whole selection.
- 2026-12-10, implementation: AC-6 changed from "below 640 px its buttons shall show their icons only" to "while the labeled bar would not fit the window its buttons shall show their icons only". The shared `SelectionBar` hides its labels only when they would overflow the window (`useSelectionBarCompact`), and the board's two buttons fit at 390 px; the approved mockup had drawn the older 640 px rule.
- 2026-12-10, review: AC-27 added. Clear selection removed the bar with focus in it and left focus on the page body, so a keyboard user's next Tab started from the top; the spec said nothing on where focus goes.
- 2026-12-10, review: AC-28 added. The bar floated over the foot of a full-height lane, so its New ticket and Show all buttons could not be clicked while cards were selected; the approved mockup and the Planning page both leave room below.
- 2026-12-10, review: AC-10 unchanged; the card menu's Select or Deselect and its single-card Move to are disabled while a batch runs, which the criterion already required.
