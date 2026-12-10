# Archive, delete or retag selected Planning rows

**Code:** DEV-0090 · **Date:** 2026-12-10 · **Ticket:** [DEV-0090-ticket-archive-delete-or-retag-several-selected-rows-on-the.md](DEV-0090-ticket-archive-delete-or-retag-several-selected-rows-on-the.md) · **Mockup:** [/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0090/mockup/index.html](/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0090/mockup/index.html)

A writer with several rows selected on the Planning page sets their priority, sets or clears their assignee, archives them or deletes them permanently, from the selection bar or from the row menu of a selected row. Priority and Assignee are menus that apply the pick to every selected ticket. Archive and Delete permanently, in a More actions menu on the bar, ask once with the tickets listed, and Delete permanently asks for the count to be typed. Each action is one write per ticket in page order with one toast, the progress shows in the bar, a partly refused batch applies the rest and keeps the refused rows selected, and at phone width the bar folds its extra buttons into More actions. The server, the API, the CLI and MCP are unchanged.

## Decisions

Settled at the design review on 2026-12-10:

- **One batch frame for moves and edits.** The frame `usePlanningBatchMoves` runs a batch in (one batch at a time with its `progress` and `isBusy`, the live reloads held with `useLiveUpdates().hold()` and released after, the `write` that retries a 409 once when only `hash`, `rank` and `updated` differ, the snapshot of the selection in page order, the summary toast and announcement, the focus restore) is lifted into a new `web/src/composables/usePlanningBatch.js`. `web/src/composables/usePlanningBatchEdits.js` adds `setField(field, value)`, `archive()` and `remove()` on that frame, and `usePlanningBatchMoves` keeps its moves on it. Moves and edits share the one busy state, so they never overlap. Chosen over adding the four actions to `usePlanningBatchMoves.js`, which is 373 lines and would mix moves with removals, and over a server batch route, since DEV-0088 settled on one request per ticket with the server, the API, the CLI and MCP unchanged.
- **Priority and Assignee are edits with a hash.** Each sends one `PATCH /api/v1/tickets/{code}` per ticket with the card's hash, in page order, each after the one before it is answered, through the batch `write`. A ticket changed elsewhere is refused, refreshed from the server and stays selected. A ticket that already has the picked value is skipped without a write and without a pause in the progress.
- **Archive and Delete permanently are removals with no hash.** Each sends one `DELETE /api/v1/tickets/{code}` per ticket (with `?hard=1` for delete) in page order after one confirmation. The server takes no hash for them (`remove` in `internal/httpserver/writes.go`), so a removal cannot detect a change made elsewhere, and a refusal carries the server's reason. "Changed elsewhere" applies to Priority and Assignee only.
- **A silent mode for archive and remove.** `useTicketWrites.archive` and `remove` toast once per ticket today. They gain a silent mode like `saveEdit`'s empty `said`, so a batch shows one toast, and every existing caller keeps its toast.
- **The confirmations reuse `ConfirmDialog`.** They go through `useConfirmDialog().ask` with `items` (code, title and points) and, for delete, `typed` set to the count. No new component. The ticket asked for a list of codes; the list with titles and points is the approved mockup's pick, and it is the list `ConfirmDialogItems` already draws.
- **The phone bar folds.** At the width where `DropMenu` becomes a bottom sheet (760 px and narrower, `isPhone` in `useDropMenu.js`), the bar keeps Move to sprint, Priority, More actions and Clear selection, as icons only. More actions then holds Select all, Move to the top, Move to the bottom, Assignee (a submenu), a separator, Archive and Delete permanently. Chosen over scrolling the bar sideways, which the ticket forbids, and over a second row of buttons.
- **Assignee is the name.** The bar button and the row menu item read "Assignee", and its submenu's accessible name is "Assignee of 3 tickets", beside "Priority of 3 tickets". Chosen over "Assign to", the board card's wording, because the button names a field the way Priority does.
- **Labels hide before the bar overflows.** While the window is narrower than the width the bar needs with its labels, every bar button shows its icon alone and its text is its tooltip. The mockup measures the full bar at about 1137 px, so the labels hide below about 1161 px. The criterion states the behavior; the plan picks the mechanism, a fixed breakpoint or a measured overflow. `SelectionBar` is generic and the board's selection bar (DEV-0171) will reuse it, so a measured overflow in `SelectionBar` is worth weighing against a breakpoint in `SelectionBarAction`.
- **No undo and no new shortcut.** A removal has no Undo, and no key archives or deletes directly, so removals stay deliberate. The two confirmations are the guard.
- **Estimate.** Raised from 3 to 5 points on 2026-12-10: two menus, two confirmations, the phone fold, the shared batch frame and its tests.
- **Mockup approved on 2026-12-10** with these picks: the phone fold, "Assignee" as the button text, the confirm dialog's list with code, title and points, and icon-only buttons below the width the labels need.

## User Stories

**US-1. As a writer with rows selected**, _I want Priority, Assignee and More actions on the selection bar_, **so that** _I reach every bulk edit and removal from one place_. Where: this ticket.

**US-2. As a writer**, _I want one pick to set the priority of every selected ticket_, **so that** _I raise or lower a run of tickets in one step_. Where: this ticket.

**US-3. As a writer**, _I want one pick to assign or unassign every selected ticket_, **so that** _I hand a person's share over in one step_. Where: this ticket.

**US-4. As a writer**, _I want to archive the selection after one confirmation that lists the tickets_, **so that** _I clear stale tickets without a dialog for each_. Where: this ticket.

**US-5. As a writer**, _I want to delete the selection permanently after typing its count_, **so that** _a mass delete is deliberate_. Where: this ticket.

**US-6. As a writer**, _I want the row menu of a selected row to offer the same actions_, **so that** _a right click works the way the bar does_. Where: this ticket.

**US-7. As a keyboard user**, _I want Left and Right to reach the new buttons, Escape or Cancel to return focus to what opened a menu or dialog, and a removal to leave focus on the next row_, **so that** _I never lose my place_. Where: this ticket.

**US-8. As a writer**, _I want the bar to show how far the writes are and the group tallies to update at once_, **so that** _I see the batch at work_. Where: this ticket.

**US-9. As a writer whose batch is partly refused**, _I want the rest applied, the refused rows kept selected and a toast that names the reason_, **so that** _I know what to retry_. Where: this ticket.

**US-10. As a writer on a phone at 390 px**, _I want the bar to fold its extra buttons into More actions_, **so that** _the bar fits without sideways scroll_. Where: this ticket.

**US-11. As a screen reader user**, _I want each result announced_, **so that** _I hear what changed_. Where: this ticket.

**US-12. As a viewer without write access**, _I want no selection, no bar and none of these items_, **so that** _I am not offered actions the server refuses_. Where: exists: `web/src/components/planning/PlanningSelectionBar.vue` (`v-if="canWrite"`) and `isBatch` in `web/src/composables/usePlanningRowMenu.js`.

**US-13. As a CLI or MCP user acting on several tickets**, _I want a command that takes several codes_, **so that** _I tidy from a terminal_. Where: N/A: browser only, following DEV-0088's one request per ticket; a shell loop over `diskette edit` and `diskette delete` does it.

## Acceptance Criteria

- AC-1: While one or more rows are selected, the selection bar shall show, after Move to the bottom and a divider, Priority and Assignee as menu buttons (icons `signal` and `user`, each with a chevron), a More actions button (icon `ellipsis`, icon only) and, after a divider, Clear selection. (US-1)
- AC-2: When the writer opens More actions, the bar shall list Archive (icon `archive`) and Delete permanently (icon `trash-2`, in the danger color). (US-1, US-4, US-5)
- AC-3: While the window is narrower than the width the bar needs to show its labels, the selection bar shall show every button as its icon alone, with its text as its tooltip and its accessible name. (US-10)
- AC-4: While the window is 760 px wide or narrower, the selection bar shall keep Move to sprint, Priority, More actions and Clear selection, and More actions shall list Select all, Move to the top, Move to the bottom, Assignee (a submenu), a separator, Archive and Delete permanently. (US-10)
- AC-5: While the window is 760 px wide or narrower, the More actions menu shall open as the bottom sheet every `DropMenu` becomes at that width. (US-10)
- AC-6: When the writer opens the row menu of a selected row while two or more rows are selected, the menu shall be titled "3 tickets" (the count) and list Move to sprint, Move to the top and Move to the bottom, a separator, Priority and Assignee as submenus, a separator, Archive and Delete permanently (in the danger color). (US-6)
- AC-7: The Priority submenu shall list Critical, High, Medium, Low and Trivial, and the Assignee submenu the team's handles and then Unassigned; each item shall show as checked only when every selected ticket has that value, Unassigned only when none has an assignee. (US-2, US-3)
- AC-8: The submenus of the bar and of the row menu shall be named "Priority of 3 tickets" and "Assignee of 3 tickets", with the selection's count. (US-2, US-3, US-11)
- AC-9: When the writer picks a priority, the Planning page shall set that priority on every selected ticket that has another one, one write per ticket in page order, each after the one before it is answered, and toast "Set priority High on 3 tickets"; with one ticket selected, the toast names it: "Set priority High on DEV-0042". (US-2)
- AC-10: When the writer picks a handle or Unassigned, the Planning page shall set or clear the assignee of every selected ticket that has another one, in the same way, and toast "Assigned 3 tickets to lioneil" or "Unassigned 3 tickets"; with one ticket selected, "Assigned DEV-0042 to lioneil" or "Unassigned DEV-0042". (US-3)
- AC-11: When every selected ticket already has the picked priority or assignee, the Planning page shall send no request and toast "Those tickets already have priority High", "Those tickets are already assigned to lioneil" or "Those tickets are already unassigned"; with one ticket selected, the toast names it: "DEV-0042 already has priority High", "DEV-0042 is already assigned to lioneil" or "DEV-0042 is already unassigned". (US-2, US-3)
- AC-12: When the writer chooses Archive, the Planning page shall ask "Archive 3 tickets?" with the message "They move to the archived column, hidden from the board.", the tickets listed with code, title and points, and the buttons Cancel and Archive, Cancel having focus; with one ticket selected, it shall ask the one-ticket question of the row menu, "Archive DEV-0042?" with "It moves to the archived column, hidden from the board." and no list. (US-4)
- AC-13: When the writer chooses Delete permanently, the Planning page shall ask "Delete 3 tickets permanently?" with the message "This removes their folders with their documents and comments.", the tickets listed with code, title and points, the field "Type 3 to confirm" with focus, and the buttons Cancel and Delete (in the danger color), Delete being disabled until the field reads the count; with one ticket selected, it shall ask the one-ticket question of the row menu, "Delete DEV-0042 permanently?" with "This removes the ticket's folder with its documents and comments.", no list, the field "Type DEV-0042 to confirm" and Delete in the danger color, as every permanent delete of a ticket shows it. (US-5)
- AC-14: When the writer confirms Archive or Delete, the Planning page shall send one `DELETE /api/v1/tickets/{code}` per ticket in page order, with `?hard=1` for Delete, each after the one before it is answered, and toast "Archived 3 tickets" or "Deleted 3 tickets"; with one ticket selected, "Archived DEV-0042" or "Deleted DEV-0042", as the row menu toasts. (US-4, US-5)
- AC-15: When a removal ends, the Planning page shall take the removed tickets off the page and out of the selection, keep the refused ones selected, and update the tally of each group at once. (US-4, US-5, US-8)
- AC-16: If the writer cancels a confirmation or presses Escape, then the Planning page shall send no request, keep the selection and return focus to the button or row that opened it. (US-7)
- AC-17: While a batch runs, the selection bar shall show "Updating 2 of 3", "Archiving 2 of 3" or "Deleting 2 of 3" as its count, and every bar button and every selection item of the row menu shall be disabled. (US-8)
- AC-18: While a batch of Priority, Assignee, Archive or Delete runs, the Planning page shall hold the live reloads until the last write is answered, and a move and an edit shall never run together. (US-8)
- AC-19: If the server refuses some tickets of a Priority or Assignee batch, then the Planning page shall apply the rest, keep the refused tickets selected and toast and announce, as a warning, "Set priority High on 2 of 3 tickets. DEV-0044 changed elsewhere.", the count in a success toast being the tickets written. (US-9)
- AC-20: If the server refuses a ticket of an Archive or Delete batch, then the Planning page shall remove the rest, keep the refused ticket selected and toast and announce, as a warning, "Archived 2 of 3 tickets." followed by the server's reason, its first letter capitalized and a full stop added, such as "Archived 2 of 3 tickets. No ticket DEV-0042.". (US-9)
- AC-21: If the server refuses every ticket of a batch, then the Planning page shall toast and announce, as a warning, "Could not update the tickets.", "Could not archive the tickets." or "Could not delete the tickets." followed by the server's reason; with one ticket selected, "Could not update DEV-0042.", "Could not archive DEV-0042." or "Could not delete DEV-0042." followed by the reason. (US-9)
- AC-22: When a Priority or Assignee batch ends, the Planning page shall return focus to the button or row that opened the menu and keep the same tickets selected. (US-7)
- AC-23: When a removal ends, the Planning page shall focus the row below the last removed row in its group, else the row above the first removed row in its group, else that group's chevron. (US-7)
- AC-24: When a batch ends, the Planning page shall announce its result through the live region with the toast's sentence. (US-11)
- AC-25: While the viewer has no write access, the Planning page shall show no selection, no bar and none of these items, and the server shall refuse the writes with 403. (US-12)
- AC-26: The Planning page shall show no sideways page scroll at 1440 px and at 390 px with any of these menus or dialogs open. (US-10)

## Design

### Batch frame, `usePlanningBatch`

`web/src/composables/usePlanningBatch.js` holds what `usePlanningBatchMoves.js` keeps in `run`, `write`, `reasons` and `restoreFocus`, with the module-level `progress` and `isBusy`: the snapshot of the selection in page order, `hold()` and `release()` around the work, the `write(code, fields, outcome)` that retries a 409 once when `isUnchanged` finds only `NEIGHBOR_FIELDS` differing, the refusal reasons, and the focus restore. `usePlanningBatchMoves` imports it and keeps its moves and its summaries; nothing about a move changes, so its tests run as they are. The frame is the one that decides "one batch at a time", which is how moves and edits never overlap (AC-18).

### Edits and removals, `usePlanningBatchEdits`

`web/src/composables/usePlanningBatchEdits.js` returns `setField(field, value)`, `archive()` and `remove()`, plus `progress` and `isBusy`.

`setField('priority' | 'assignee', value)` runs the frame. For each selected code in page order it skips a card that already has the value (counted as already set, with no write and no pause in `progress`) and otherwise writes `{ [field]: value }` through the batch `write`, so the card's hash is sent and a 409 is retried once or refused and refreshed through `settleConflict`. The summary reads from the outcome: the written count, the already-set sentence when nothing was written and nothing refused, and the refusal sentences of AC-19 and AC-21, whose reasons come from the frame's `reasons`.

`archive()` and `remove()` ask first through `useTicketRemoval`, which gains `confirmArchiveAll(codes)` and `confirmDeleteAll(codes)`: each calls `useConfirmDialog().ask` with the title, message, `action`, `items` (the selected cards' code, title and points) and, for delete, `typed` set to the count as text. Cancel resolves false, and the batch sends nothing and restores focus (AC-16). On a yes, the frame runs one `useTicketWrites.archive(code, { silent: true })` or `remove(code, { silent: true })` per ticket in page order. The silent mode is an option object that leaves the toast out and still removes the card from `tickets` on success, and it returns the error for the batch to record; the drawer's and the row menu's calls pass nothing and keep their toast. A removal that succeeds drops the code from the selection through `usePlanningSelection`, so the removed tickets leave the page and the selection together and a refused ticket stays selected.

The server's reasons arrive as the `message` of the error. The not-found reason for a ticket that is gone is `no ticket DEV-0042`, from `Service.Get` in `internal/domain/service.go`. The frame's `reasons` gives each reason as a sentence, its first letter capitalized and a full stop added, so the toast reads "No ticket DEV-0042."; the move batches gain the same. The Planning page lists no epics (`withoutEpics` in `web/src/composables/usePlanningGroups.js`), so a selection never holds one, and the epic wording of the one-ticket archive confirmation and the server's refusal to delete an epic with tickets never apply to a batch.

Focus after a removal follows the single-row rule in `removeRow` and `selectorAfterLeaving` in `usePlanningRowMoves.js`, applied to the batch: the row below the last removed row in its group, else the row above the first removed row in its group, else the group's chevron, chosen before the writes and read again after them, since a neighbor may also have left.

### Bar, `PlanningSelectionBar` and `usePlanningSelectionBar`

`web/src/components/planning/PlanningSelectionBar.vue` adds Priority and Assignee as `DropMenu`s with the same trigger pattern as Move to sprint, and a More actions `DropMenu` whose trigger is an icon-only `SelectionBarAction`. `usePlanningSelectionBar.js` adds `priorityItems()`, `assigneeItems()`, `moreItems()`, their pick handlers (each starts the batch a tick after the menu closes, as `onPickTarget` does), the phone flag, and the count text, which reads "Updating", "Archiving" or "Deleting" from the running batch's verb as it now reads "Moving". The items come from `useFieldMenus` (`priorityItems(current)` and `assigneeItems(team, current)`), which `useTicketContextMenu.js` already feeds to the board card's Priority and Assign to submenus. For a selection they pass the value every selected ticket shares, or none, so the check shows only when all agree (AC-7).

At the phone width the bar reads `isPhone`, the 760 px media query `useDropMenu.js` already holds, and drops Select all, Move to the top, Move to the bottom and Assignee from its row, which More actions then lists (AC-4). The labels of the other buttons hide through `SelectionBarAction`, whose own rule already hides its text at 640 px; AC-3 raises that to the width the bar needs. The mechanism, a fixed breakpoint or a measured overflow in `SelectionBar`, is the plan's choice, and it must serve the board's bar (DEV-0171) too. Each hidden label stays the button's `title` and `aria-label`, which `SelectionBarAction` already sets from `text`.

### Row menu, `usePlanningRowMenu`

`batchItems()` in `web/src/composables/usePlanningRowMenu.js` adds, after the moves, a separator, Priority and Assignee as submenus (`submenuLabel` "Priority of 3 tickets" and "Assignee of 3 tickets"), a separator, Archive (icon `archive`) and Delete permanently (icon `trash-2`, `danger`), all disabled while `isBusy`. `pick` routes `priority:`, `assignee:`, `archive` and `delete` keys to the batch when `isBatch(code)` holds, as it routes `top`, `bottom` and `to:` today. A row that is not part of a selection keeps its one-row menu and its confirmations unchanged.

### Layers

The server (`internal/`), the API (`/api/v1`), the CLI and the MCP tools are unchanged: the batches send the `PATCH` and `DELETE` requests those routes already take. A viewer sees nothing new, since `PlanningSelectionBar.vue` renders only for `canWrite` and `isBatch` needs it, and the server answers a viewer's writes with 403.

### Error handling

A refused Priority or Assignee write rolls its card back through `saveEdit`, a conflict refreshes the card through `settleConflict`, and the batch goes on with the next ticket. A refused removal leaves its card in place and in the selection, records the server's message and goes on. The summary toast and announcement name the refused codes or the reason, as the move batches do.

### Tests

By the project's testing effort, unit tests cover the new business logic only: `usePlanningBatchEdits` for the write order and fields of a priority batch with a ticket skipped for already having the value, a conflict in the middle, a removal batch with one refusal, the silent mode leaving the toast out, and the summaries. The existing `usePlanningBatchMoves` tests run unchanged against the lifted frame. No test per component; the menus, dialogs and the fold are checked in a real browser (VP-1 to VP-6).

## Verification Plan

### VP-1: Bar buttons and widths (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-26)

- **Preconditions:** a writer on the Planning page of a project with sprints and a Backlog, three rows selected; a desktop browser at 1440 px, 800 px and 1200 px, and a 390 px viewport; the light and dark themes.
- **Expectations:** at 1440 px the bar shows the buttons in the order of AC-1 with their labels. At 800 px every button shows its icon alone with its text as its tooltip. At 390 px the bar keeps Move to sprint, Priority, More actions and Clear selection as icons, and More actions opens as a bottom sheet listing the items of AC-4. More actions lists Archive and Delete permanently, the latter in the danger color. There is no sideways page scroll at any width.
- **Verified when:** each expectation is seen in a real browser in both themes, and the labels show at 1200 px and hide below the width the bar needs.

### VP-2: Priority and Assignee (covers AC-7, AC-8, AC-9, AC-10, AC-11, AC-17, AC-18, AC-22, AC-24)

- **Preconditions:** as VP-1, with the selected tickets holding a mix of priorities and assignees, one pair holding the value to be picked; a screen reader or the live region readable; the network panel open.
- **Expectations:** the Priority and Assignee menus check an item only when every selected ticket has it, and are named "Priority of 3 tickets" and "Assignee of 3 tickets". A pick sends one PATCH per ticket that has another value, in page order, with no request for the tickets that already have it, shows "Updating 2 of 3" while it runs with every bar button disabled, then toasts and announces "Set priority High on 3 tickets" or "Assigned 3 tickets to lioneil" with the count written. Picking the value all tickets already have sends nothing and toasts the already-set sentence. Focus returns to the opening button and the selection holds the same tickets. A live update sent from the CLI during the batch appears only after the last write is answered.
- **Verified when:** the browser, its network panel and the live region show each expectation, and the unit tests for the priority batch pass.

### VP-3: Archive and Delete permanently (covers AC-12, AC-13, AC-14, AC-15, AC-16, AC-17, AC-23, AC-24)

- **Preconditions:** as VP-1, in a scratch copy of a project, with tickets in two groups selected, one in the middle of a group; a keyboard.
- **Expectations:** Archive asks "Archive 3 tickets?" with the listed tickets and Cancel focused; Cancel and Escape send nothing and return focus to More actions. Confirming sends one DELETE per ticket in page order, shows "Archiving 2 of 3" while it runs, takes the rows off the page and out of the selection, updates the group tallies at once, toasts and announces "Archived 3 tickets", and focuses the row below the last removed row in its group, else the row above the first, else the group's chevron. Delete permanently asks "Delete 3 tickets permanently?" with the field "Type 3 to confirm" focused and Delete disabled until the count is typed, then sends `?hard=1` requests and toasts "Deleted 3 tickets". The same two actions from the row menu of a selected row behave alike.
- **Verified when:** the browser and its network panel show each expectation for archive and delete, from the bar and the row menu, and the removed tickets are archived or gone in the project folder.

### VP-4: Refusals (covers AC-19, AC-20, AC-21)

- **Preconditions:** as VP-3, with one selected ticket changed from the CLI after the selection was made, and another removed from the CLI.
- **Expectations:** a priority batch applies the other tickets, keeps the changed ticket selected and refreshed, and toasts and announces "Set priority High on 2 of 3 tickets. DEV-0044 changed elsewhere." as a warning. An archive batch that meets the removed ticket archives the rest, keeps the refused row selected and toasts "Archived 2 of 3 tickets. No ticket DEV-0042." as a warning. A batch whose every ticket is refused toasts "Could not archive the tickets." with the reason, and the unit tests for the conflict and the refused removal pass.
- **Verified when:** the browser and the live region show each message, and the refused rows are still selected.

### VP-5: Keyboard and screen reader (covers AC-6, AC-8, AC-16, AC-22, AC-23, AC-24)

- **Preconditions:** as VP-3, driven with the keyboard only and a screen reader or the live region.
- **Expectations:** Left and Right reach every new button, Enter and the arrows work the menus, the row menu of a selected row opens with the Menu key or Shift+F10 and lists the items of AC-6, Escape closes a menu or a dialog and returns focus to its opener, and each result is announced once.
- **Verified when:** the whole flow runs with no mouse, focus is never lost, and the live region shows each result.

### VP-6: Read-only board (covers AC-25)

- **Preconditions:** a second browser without write access, and a request made to the server as a viewer.
- **Expectations:** the viewer sees no checkbox, no selection, no bar and none of the items; a PATCH or DELETE sent to the server is answered 403.
- **Verified when:** the browser and the response show each expectation.

## Amendments

- 2026-12-10, planning: AC-11 changed from the plural sentence alone to add the one-ticket sentence naming the code. The bar shows from one selected row, and "Those tickets" misreads for one, as the move batches already name a single ticket.
- 2026-12-10, planning: AC-12 and AC-13 changed to ask the row menu's one-ticket questions when one ticket is selected. "Type 1 to confirm" is a weaker guard than typing the code, which the one-row delete asks for.
- 2026-12-10, review: AC-9, AC-10, AC-14 and AC-21 changed to name the ticket when one is selected. The one-ticket questions of AC-12 and AC-13 name it, so a toast reading "Archived 1 ticket" after "Archive DEV-0042?" mismatched the row menu's own "Archived DEV-0042".
- 2026-12-10, review: AC-13 changed to give the one-ticket question a Delete in the danger color. The user chose one color for every permanent delete, so the drawer, the board card and the row menu show the same red Delete as the batch question.
