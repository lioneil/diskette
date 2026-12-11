# Archive, delete or retag selected cards

**Code:** DEV-0172 · **Date:** 2026-12-11 · **Ticket:** [DEV-0172-ticket-archive-delete-or-retag-several-selected-cards-on-the-board.md](DEV-0172-ticket-archive-delete-or-retag-several-selected-cards-on-the-board.md) · **Mockup:** [/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0172/mockup/index.html](/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0172/mockup/index.html)

A writer with several cards selected on the board sets their priority, sets or clears their assignee, archives them or deletes them permanently, from the selection bar or from the card menu of a selected card. Priority and Assign to are menus that apply the pick to every selected ticket. Archive and Delete permanently, in a More actions menu on the bar, ask once with the tickets listed, and Delete permanently asks for the count to be typed. Each action is one write per ticket in board order with one toast, the progress shows in the bar, a partly refused batch applies the rest and keeps the refused cards selected, and at phone width the bar folds Assign to and the removals into More actions. These are the actions the Planning page gives its selected rows, on the board's selection. The server, the API, the CLI and MCP are unchanged.

## Decisions

Settled at the design review on 2026-12-11:

- **The board follows the Planning page's split.** The frame `useBoardBatchMoves` runs a batch in (the selection taken in board order, the live reloads held with `useLiveUpdates().hold()` and released after, the busy state and `progress` from `useBatch`, the focus restore) is lifted into a new `web/src/composables/useBoardBatch.js`, as `usePlanningBatch.js` holds the Planning page's. A new `web/src/composables/useBoardBatchEdits.js` adds `setField(field, value)`, `archive()` and `remove()` on that frame, and `useBoardBatchMoves` keeps its moves on it. Moves and edits share the one busy state in `useBatch`, so they never overlap. Chosen over one batch-edits composable for both pages, whose selections, orders and focus rules differ, and over adding the actions to `useBoardBatchMoves.js`, which would then move, edit and remove.
- **Logic both pages use moves into `useBatch.js`.** The write with its one retry on a neighbor's change (`write` and `isUnchanged` in `usePlanningBatch.js`), the sentences of an edit batch and of a removal batch (in `usePlanningBatchEdits.js`), and the Priority and Assignee items of a selection (`usePlanningBatchItems.js`) are used by the board too, so they become shared code that both pages call, with what differs (the card lookup, what a refused card does, the selected cards) passed in. The review checklist's pure-logic rule requires it: logic several composables use becomes a composable. The edit and removal batches themselves (the skip of a ticket that has the value, the write loop, the confirmation, the report and the search for the ticket to focus after a removal) are shared too, in `web/src/composables/useBatchEdits.js`, and each page passes its selection, its write, where each ticket is drawn and how to focus a ticket or its lane or group (settled at the whole-ticket review). The Planning page's behavior and its tests stay as they are. This differs from the design review's note that the Planning code would stay untouched: only the files that hold its code change.
- **Priority and Assign to are edits with a hash.** Each sends one `PATCH /api/v1/tickets/{code}` per ticket with the card's hash, in board order (lanes left to right, cards top to bottom), each after the one before it is answered. A 409 is retried once with the fresh hash when the ticket differs from the card only in `hash`, `rank` and `updated`; otherwise the ticket is refused as changed elsewhere, its card is refreshed from the server's copy, and it stays selected. A ticket that already has the picked value is skipped without a write and without a pause in the progress.
- **Archive and Delete permanently are removals with no hash.** Each sends one `DELETE /api/v1/tickets/{code}` per ticket (with `?hard=1` for delete) in board order after one confirmation, through `useTicketWrites().archive` and `remove` with `{ isSilent: true }`, which make no toast of their own. A refusal carries the server's reason.
- **The confirmations exist.** `confirmArchiveAll` and `confirmDeleteAll` in `web/src/composables/useTicketRemoval.js` ask for several tickets with the list and the typed count, and ask the one-ticket question when one ticket is selected. No new dialog.
- **The phone bar folds as the Planning bar does.** At 760 px and narrower (`useMediaQuery('(max-width: 760px)')`, as `usePlanningSelectionBar.js` reads it), the bar keeps Move to, Priority, More actions and Clear selection, and More actions holds Assign to (a submenu), a separator, Archive and Delete permanently. The user's pick (a) at the mockup review, over the ticket's fold of Priority into More actions too, so both pages fold alike.
- **Assign to is the board's name.** The bar button and the card menu item read "Assign to", as the board card's own menu does, and the submenu is named "Assign 3 tickets to". The Planning page keeps "Assignee".
- **Only Delete permanently is red.** Archive keeps the menu's text color, as in the card menu and the Planning bar. The ticket's "Archive and Delete permanently in the danger color" read as both; the approved mockup shows only Delete in red.
- **Focus after a removal follows the single card's rule.** `removeCard` in `web/src/composables/useTicketContextMenu.js` focuses the card after the removed one in its lane, else the one before, else the lane's fold button. A batch applies it to the run: the card below the last removed card in its lane, else the card above the first removed card in its lane, else that lane's fold button.
- **Epics are tickets here.** The board can show epics, so a selection can hold one. It is archived or deleted like any ticket; a question for several tickets has no epic note, and a refusal from the server is reported with its reason.
- **No undo and no new shortcut.** A removal has no Undo, and no key archives or deletes, so removals stay deliberate. The two confirmations are the guard.
- **Estimate.** Raised from 3 to 5 points on 2026-12-11: two bar menus and More actions, the selection menu's four items, the board's batch frame, the logic shared with the Planning page, the focus across lanes and its tests. DEV-0090 was raised to 5 for the same set on the Planning page.
- **Mockup approved on 2026-12-11** with pick (a) for the narrow bar.

## User Stories

**US-1. As a writer with cards selected**, _I want Priority, Assign to and More actions on the selection bar_, **so that** _I reach every bulk edit and removal where Move to already is_. Where: this ticket.

**US-2. As a writer**, _I want one pick to set the priority of every selected card_, **so that** _I raise or lower a run of tickets in one step_. Where: this ticket.

**US-3. As a writer**, _I want one pick to assign or unassign every selected card_, **so that** _I hand a person's share over in one step_. Where: this ticket.

**US-4. As a writer**, _I want to archive the selection after one confirmation that lists the tickets_, **so that** _I clear stale cards without a dialog for each_. Where: this ticket.

**US-5. As a writer**, _I want to delete the selection permanently after typing its count_, **so that** _a mass delete is deliberate_. Where: this ticket.

**US-6. As a writer**, _I want the card menu of a selected card to offer the same actions_, **so that** _a right click works the way the bar does_. Where: this ticket.

**US-7. As a keyboard user**, _I want Left and Right to reach the new buttons, Escape or Cancel to return focus to what opened a menu or dialog, and a removal to leave focus on the next card_, **so that** _I never lose my place_. Where: this ticket.

**US-8. As a writer**, _I want the bar to show how far the writes are and the lane counts to update at once_, **so that** _I see the batch at work_. Where: this ticket.

**US-9. As a writer on a phone at 390 px**, _I want the bar to fold Assign to and the removals into More actions_, **so that** _the bar fits without sideways scroll_. Where: this ticket.

**US-10. As a writer whose batch is partly refused**, _I want the rest applied, the refused cards kept selected and a toast that names the reason_, **so that** _I know what to retry_. Where: this ticket.

**US-11. As a screen reader user**, _I want each result announced_, **so that** _I hear what changed_. Where: this ticket.

**US-12. As a writer watching the board**, _I want a selected card changed elsewhere to show its new values, and one removed elsewhere to leave the selection_, **so that** _the selection never holds a stale card_. Where: exists: `useMultiSelect` in `web/src/composables/useMultiSelect.js` drops a code the board's list no longer holds, and the live reloads redraw a changed card.

**US-13. As a viewer without write access**, _I want no selection, no bar and none of these items_, **so that** _I am not offered actions the server refuses_. Where: exists: `web/src/components/board/BoardSelectionBar.vue` (`v-if="canWrite"`) and `isBatch` in `web/src/composables/useBoardSelectionMenu.js`.

**US-14. As a CLI or MCP user acting on several tickets**, _I want a command that takes several codes_, **so that** _I groom from a terminal_. Where: N/A: browser only, following DEV-0088's one request per ticket; a shell loop over `diskette edit` and `diskette delete` does it.

## Acceptance Criteria

- AC-1: While one or more cards are selected, the board selection bar shall show, after Move to and a divider, Priority and Assign to as menu buttons (icons `signal` and `user`, each with a chevron), a More actions button (icon `ellipsis`, icon only) and, after a divider, Clear selection. (US-1)
- AC-2: When the writer opens More actions, the bar shall list Archive (icon `archive`) and Delete permanently (icon `trash-2`, in the danger color). (US-1, US-4, US-5)
- AC-3: While the window is too narrow for the bar's labels, the board selection bar shall show every button as its icon alone, with its text as its tooltip and its accessible name. (US-9)
- AC-4: While the window is 760 px wide or narrower, the board selection bar shall keep Move to, Priority, More actions and Clear selection, and More actions shall list Assign to (a submenu), a separator, Archive and Delete permanently. (US-9)
- AC-5: While the window is 760 px wide or narrower, the More actions menu shall open as the bottom sheet every `DropMenu` becomes at that width. (US-9)
- AC-6: When the writer opens the card menu of a selected card while two or more cards are selected, the menu shall be titled "3 tickets" (the count) and list Move to, a separator, Priority and Assign to as submenus, a separator, Archive and Delete permanently (in the danger color). (US-6)
- AC-7: The Priority submenu shall list Critical, High, Medium, Low and Trivial, and the Assign to submenu the team's handles and then Unassigned; each item shall show as checked only when every selected ticket has that value, Unassigned only when none has an assignee. (US-2, US-3)
- AC-8: The submenus of the bar and of the card menu shall be named "Priority of 3 tickets" and "Assign 3 tickets to", with the selection's count. (US-2, US-3, US-11)
- AC-9: When the writer picks a priority, the board shall set that priority on every selected ticket that has another one, one write per ticket in board order, each after the one before it is answered, and toast "Set priority High on 3 tickets"; with one ticket selected, the toast names it: "Set priority High on DEV-0042". (US-2)
- AC-10: When the writer picks a handle or Unassigned, the board shall set or clear the assignee of every selected ticket that has another one, in the same way, and toast "Assigned 3 tickets to lioneil" or "Unassigned 3 tickets"; with one ticket selected, "Assigned DEV-0042 to lioneil" or "Unassigned DEV-0042". (US-3)
- AC-11: When every selected ticket already has the picked priority or assignee, the board shall send no request and toast "Those tickets already have priority High", "Those tickets are already assigned to lioneil" or "Those tickets are already unassigned"; with one ticket selected, "DEV-0042 already has priority High", "DEV-0042 is already assigned to lioneil" or "DEV-0042 is already unassigned". (US-2, US-3)
- AC-12: When the writer chooses Archive, the board shall ask "Archive 3 tickets?" with the message "They move to the archived column, hidden from the board.", the tickets listed with code, title and points, and the buttons Cancel and Archive, Cancel having focus; with one ticket selected, it shall ask the card menu's one-ticket question, "Archive DEV-0042?" with "It moves to the archived column, hidden from the board." (or the epic note for an epic with tickets) and no list. (US-4)
- AC-13: When the writer chooses Delete permanently, the board shall ask "Delete 3 tickets permanently?" with the message "This removes their folders with their documents and comments.", the tickets listed with code, title and points, the field "Type 3 to confirm" with focus, and the buttons Cancel and Delete (in the danger color), Delete being disabled until the field reads the count; with one ticket selected, it shall ask the card menu's one-ticket question, "Delete DEV-0042 permanently?" with "This removes the ticket's folder with its documents and comments.", no list and the field "Type DEV-0042 to confirm". (US-5)
- AC-14: When the writer confirms Archive or Delete, the board shall send one `DELETE /api/v1/tickets/{code}` per ticket in board order, with `?hard=1` for Delete, each after the one before it is answered, and toast "Archived 3 tickets" or "Deleted 3 tickets"; with one ticket selected, "Archived DEV-0042" or "Deleted DEV-0042". (US-4, US-5)
- AC-15: When a removal ends, the board shall take the removed cards off their lanes and out of the selection, keep the refused ones selected, and update each lane's count at once. (US-4, US-5, US-8)
- AC-16: If the writer cancels a confirmation or presses Escape, then the board shall send no request, keep the selection and return focus to the button or card that opened it. (US-7)
- AC-17: While a batch runs, the board selection bar shall show "Updating 2 of 3", "Archiving 2 of 3" or "Deleting 2 of 3" as its count, and every bar button and every item of the selection's card menu shall be disabled. (US-8)
- AC-18: While a batch of Priority, Assign to, Archive or Delete runs, the board shall hold the live reloads until the last write is answered, and a move and an edit shall never run together. (US-8)
- AC-19: If the server refuses some tickets of a Priority or Assign to batch, then the board shall apply the rest, keep the refused tickets selected and toast and announce, as a warning, "Set priority High on 2 of 3 tickets. DEV-0044 changed elsewhere.", the count in a success toast being the tickets written; a card the board's filters hide once it shows the picked value leaves the selection, as a card hidden during a move does, and shows again unselected if the server refuses it. (US-10)
- AC-20: If the server refuses a ticket of an Archive or Delete batch, then the board shall remove the rest, keep the refused ticket selected and toast and announce, as a warning, "Archived 2 of 3 tickets." followed by the server's reason, its first letter capitalized and a full stop added, such as "Archived 2 of 3 tickets. No ticket DEV-0042.". (US-10)
- AC-21: If the server refuses every ticket of a batch, then the board shall toast and announce, as a warning, "Could not update the tickets.", "Could not archive the tickets." or "Could not delete the tickets." followed by the server's reason; with one ticket selected, "Could not update DEV-0042.", "Could not archive DEV-0042." or "Could not delete DEV-0042." followed by the reason. (US-10)
- AC-22: When a Priority or Assign to batch ends, the board shall return focus to the button or card that opened the menu and keep the same tickets selected; when the filters hid every edited card so the bar left, or hid the card that opened the menu, focus shall go to the first card of the batch still drawn, else to the fold button of that card's lane. (US-7)
- AC-23: When a removal ends with a card removed, the board shall focus the card below the last removed card in its lane, else the card above the first removed card in its lane, else that lane's fold button; when none was removed, the button or card that opened the question. (US-7)
- AC-24: When a batch ends, the board shall announce its result through the live region with the toast's sentence. (US-11)
- AC-25: When focus is in the selection bar, Left and Right shall move it across every button, the new ones included. (US-7)
- AC-26: While a card is selected, the board shall show the values a change made elsewhere gives it, and drop a card removed elsewhere from the selection. (US-12)
- AC-27: While the viewer has no write access, the board shall show no selection, no bar and none of these items, and the server shall refuse the writes with 403. (US-13)
- AC-28: The board shall show no sideways page scroll at 1440 px and at 390 px with any of these menus or dialogs open. (US-9)

## Design

### Shared batch logic, `useBatch`

`web/src/composables/useBatch.js` already holds the busy state, `progress`, `advance` and `reasons` both pages use. It gains, lifted from the Planning page with no change of behavior:

- `write(code, fields, outcome, { cardOf, onConflict })`: the `saveEdit` with the card's hash, the one retry when `isUnchanged` finds only `hash`, `rank` and `updated` differing, the refusal recorded in `outcome` (a conflict as `{ code, conflict: true }`, any other error with its message), and the saved ticket or null. `onConflict(code, fresh)` is what the caller does with a refused card: the Planning page passes its `settleConflict`; the board patches the card with the server's copy it already fetched.
- The sentence of an edit batch (the field, the value, the code when one ticket is selected, and the outcome) and the sentence of a removal batch (the verb words, the code when one is selected, and the outcome), as `usePlanningBatchEdits.js` builds them today.
- The Priority and Assign to items of a selection, given the selected cards and the team: the radio rows of `useFieldMenus`, keyed `priority:` and `assignee:`, checked when every selected card shares the value. `usePlanningBatchItems.js` keeps its interface and calls it.

The plan places each piece (in `useBatch.js` or a sibling composable named for it), and the Planning tests (`usePlanningBatchEdits`, `usePlanningBatchMoves`) run unchanged against it.

### Board batch frame, `useBoardBatch`

`web/src/composables/useBoardBatch.js` holds what `useBoardBatchMoves.js` keeps in `run`, `cardOf` and its focus restore: the snapshot of the selection in board order, `hold()` and `release()` around the work, the busy state from `useBatch`, and a `restore` hook a batch can pass to put focus where it needs. `useBoardBatchMoves` imports it and keeps its moves, its summaries and its focus rule; its tests run as they are.

### Edits and removals, `useBoardBatchEdits`

`web/src/composables/useBoardBatchEdits.js` returns `setField(field, value)`, `archive()` and `remove()`.

`setField('priority' | 'assignee', value)` runs the frame. For each selected code in board order it skips a card that already has the value and otherwise writes `{ [field]: value }` through the shared `write`. The summary is the shared edit sentence; the toast is a warning when a ticket was refused, and the same sentence is announced. Focus goes back to the element that had it, as the move batch does when the selection stays.

`archive()` and `remove()` snapshot the selected cards (code, title, points) and, for each, its lane and the codes drawn in that lane, then ask through `confirmArchiveAll` or `confirmDeleteAll`. Cancel resolves false, and the batch sends nothing and leaves focus with the opener. On a yes the frame runs `archive(code, { isSilent: true })` or `remove(code, { isSilent: true })` per ticket in board order; a removed card is taken out of `tickets`, so its lane and the selection (through `useMultiSelect`) no longer hold it, and a refused card stays in both. The summary is the shared removal sentence. Focus then goes, from the lane snapshots, to the card below the last removed card in its lane that stayed, else the card above the first removed card in its lane that stayed, else that lane's fold button (`focusCard` and `focusToggle` in `useBoardFocus.js`); with nothing removed, back to the opener.

### Bar, `BoardSelectionBar` and `useBoardSelectionBar`

`web/src/components/board/BoardSelectionBar.vue` adds, after Move to and a `Divider`, Priority and Assign to as `SelectionBarMenu`s and More actions as an icon-only `SelectionBarMenu`, as `PlanningSelectionBar.vue` draws its own; Priority's items show their `PriorityMark`. `useBoardSelectionBar.js` adds `isPhone`, the items and names of the three menus, and the pick handlers, each starting the batch a tick after the menu closes as `onPickTarget` does; the count text already reads the running batch's verb. At 760 px and narrower the row drops Assign to, and More actions lists it first, with a separator. The labels hide through `SelectionBar`'s measured fit (`useSelectionBarCompact.js`), which already serves both bars (AC-3), and Left and Right already move across the bar's buttons (AC-25).

### Card menu, `useBoardSelectionMenu`

`items()` in `web/src/composables/useBoardSelectionMenu.js` adds, after Move to, a separator, Priority and Assign to as submenus (`submenuLabel` "Priority of 3 tickets" and "Assign 3 tickets to"), a separator, Archive (icon `archive`) and Delete permanently (icon `trash-2`, `danger`), all disabled while a batch runs. `pick(code, key)` takes the `priority:`, `assignee:`, `archive` and `delete` keys for the selection when `isBatch(code)` holds, as it takes `lane:` keys today, so `useTicketContextMenu.js` never handles them as one card's. A card that is not part of a selection of two or more keeps its one-card menu.

### Layers

The server (`internal/`), the API (`/api/v1`), the CLI and the MCP tools are unchanged: the batches send the `PATCH` and `DELETE` requests those routes already take, one per ticket. A viewer sees nothing new, since `BoardSelectionBar.vue` renders only for `canWrite` and `isBatch` needs it, and the server answers a viewer's writes with 403.

### Error handling

A refused Priority or Assign to write rolls its card back through `saveEdit`, a conflict refreshes the card from the server's copy, and the batch goes on with the next ticket. A refused removal leaves its card in place and in the selection, records the server's message and goes on. The summary toast and announcement name the refused codes or the reason, as the move batch does.

### Tests

By the project's testing effort, the new batch logic, which the user cannot watch ticket by ticket, gets one unit file, `web/tests/useBoardBatchEdits.test.js`: a priority batch across two lanes with a ticket skipped for already having the value and a conflict in the middle, and an archive batch with one refusal and the focus that follows it. The existing `useBoardBatchMoves`, `usePlanningBatchEdits` and `usePlanningBatchMoves` tests run unchanged against the lifted code. No test per component; the bar, the menus, the dialogs and the fold are checked in a real browser (VP-1 to VP-6).

## Verification Plan

### VP-1: Bar buttons and widths (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-28)

- **Preconditions:** a writer on the board of a project with a team, three cards selected across two lanes; a desktop browser at 1440 px, 700 px and 500 px, and a 390 px viewport; the light and dark themes.
- **Expectations:** at 1440 px the bar shows the buttons in the order of AC-1 with their labels, and More actions lists Archive and Delete permanently, the latter in the danger color. Where the labels do not fit, every button shows its icon alone with its text as its tooltip. At 390 px the bar keeps Move to, Priority, More actions and Clear selection as icons, and More actions opens as a bottom sheet listing the items of AC-4. There is no sideways page scroll at any width with a menu or dialog open.
- **Verified when:** each expectation is seen in a real browser in both themes.

### VP-2: Priority and Assign to (covers AC-7, AC-8, AC-9, AC-10, AC-11, AC-17, AC-18, AC-22, AC-24, AC-26)

- **Preconditions:** as VP-1, with the selected tickets holding a mix of priorities and assignees, one of them already holding the value to be picked; the live region readable; the network panel open.
- **Expectations:** the Priority and Assign to menus check an item only when every selected ticket has it, and are named "Priority of 3 tickets" and "Assign 3 tickets to". A pick sends one PATCH per ticket that has another value, in board order, with no request for the ticket that already has it, shows "Updating 1 of 2" while it runs with every bar button disabled, then toasts and announces "Set priority High on 2 tickets" or "Assigned 2 tickets to lioneil". Picking the value every ticket already has sends nothing and toasts the already sentence. Focus returns to the opening button and the selection holds the same tickets. With the board filtered to unassigned cards, assigning the selection hides the cards, the bar leaves, and focus goes to the fold button of the first card's lane. A change made from the CLI during the batch appears on its card after the last write is answered, and the card stays selected.
- **Verified when:** the browser, its network panel and the live region show each expectation, and `web/tests/useBoardBatchEdits.test.js` passes.

### VP-3: Archive and Delete permanently (covers AC-12, AC-13, AC-14, AC-15, AC-16, AC-17, AC-23, AC-24, AC-26)

- **Preconditions:** as VP-1, in a scratch copy of a project, with cards in two lanes selected, one in the middle of a lane and one at the bottom of another; a keyboard.
- **Expectations:** Archive asks "Archive 3 tickets?" with the listed tickets and Cancel focused; Cancel and Escape send nothing and return focus to More actions. Confirming sends one DELETE per ticket in board order, shows "Archiving 2 of 3" while it runs, takes the cards off their lanes and out of the selection, updates the lane counts at once, toasts and announces "Archived 3 tickets", and focuses the card below the last removed card in its lane, else the card above the first, else the lane's fold button. Delete permanently asks "Delete 3 tickets permanently?" with "Type 3 to confirm" focused and Delete disabled until the count is typed, then sends `?hard=1` requests and toasts "Deleted 3 tickets". One selected card gets the one-ticket questions and toasts naming it. The same two actions from the card menu of a selected card behave alike, and a card deleted from the CLI while selected leaves the selection.
- **Verified when:** the browser and its network panel show each expectation for archive and delete, from the bar and the card menu, and the removed tickets are archived or gone in the project folder.

### VP-4: Refusals (covers AC-19, AC-20, AC-21)

- **Preconditions:** as VP-3, with one selected ticket changed from the CLI while the batch is held, and another removed from the CLI before an archive.
- **Expectations:** a priority batch applies the other tickets, keeps the changed ticket selected and shows its new values, and toasts and announces "Set priority High on 2 of 3 tickets. DEV-0044 changed elsewhere." as a warning. An archive batch that meets the removed ticket archives the rest and toasts "Archived 2 of 3 tickets." with the server's reason as a warning. A batch whose every ticket is refused toasts "Could not archive the tickets." with the reason.
- **Verified when:** the browser and the live region show each message, the refused cards are still selected, and `web/tests/useBoardBatchEdits.test.js` passes its conflict and refusal cases.

### VP-5: Keyboard and screen reader (covers AC-6, AC-8, AC-16, AC-22, AC-23, AC-24, AC-25)

- **Preconditions:** as VP-3, driven with the keyboard only and the live region readable.
- **Expectations:** Left and Right reach every bar button, Enter and the arrows work the menus, the card menu of a selected card opens with the Menu key or Shift+F10 and lists the items of AC-6, Escape closes a menu or a dialog and returns focus to its opener, a removal leaves focus on the card AC-23 names, and each result is announced once.
- **Verified when:** the whole flow runs with no mouse, focus is never lost to the page, and the live region shows each result.

### VP-6: Read-only board (covers AC-27)

- **Preconditions:** a browser without write access to the board, and a request made to the server as that viewer.
- **Expectations:** the viewer sees no selection, no bar and none of the items; a PATCH or DELETE sent to the server is answered 403.
- **Verified when:** the browser and the response show each expectation.

## Amendments

- 2026-12-11, implementation: VP-1 Preconditions changed from "1440 px and 900 px" to "1440 px, 700 px and 500 px". The board's bar with its labels is 637 px wide, so it fits at 900 px and its labels show; folded at 760 px and narrower it is 504 px wide, so the labels hide below about 528 px. The criterion (AC-3) is unchanged.
- 2026-12-11, review: AC-19 changed to add that a card the filters hide once edited leaves the selection, and shows again unselected if refused. `useMultiSelect` drops a code its list no longer holds and never selects it again, as the move batch already lets happen; selecting refused cards again would need a new selection API for one edge case.
- 2026-12-11, review: AC-22 changed to add where focus goes when the filters hide the edited cards: the first card of the batch still drawn, else the fold button of its lane, as the Planning page's batch frame does for its rows and chevrons. Filtering to the unassigned and then assigning the selection is the main triage use, and focus fell to the page body.
