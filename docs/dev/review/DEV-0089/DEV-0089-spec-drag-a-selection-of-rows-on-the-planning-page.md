# Drag a selection of rows on the Planning page

**Code:** DEV-0089 · **Date:** 2026-12-10 · **Ticket:** [DEV-0089-ticket-drag-a-selection-of-rows-on-the-planning-page.md](DEV-0089-ticket-drag-a-selection-of-rows-on-the-planning-page.md) · **Mockup:** [mockup/index.html](mockup/index.html)

A writer with several rows selected on the Planning page drags one of the selected rows, and the whole selection goes with it: the lifted row shows how many tickets it holds, the other selected rows fade where they are, the drop line and the group headings show where the tickets would go and what each group would total, and on the drop the tickets are placed together at the drop line in their page order. The drop sends the same writes as DEV-0088's selection bar, so its progress, its refusals and its toast are the bar's. Dragging an unselected row still moves that row alone. The server, the API, the CLI and MCP are unchanged.

## Decisions

Settled at the design review on 2026-12-10:

- **The selection follows the one-row drag.** `usePlanningSortable` keeps SortableJS dragging the row under the pointer, the other selected rows fade through a Vue class read from the drag state, the lifted copy shows a count badge that `PlanningRow` renders, and the drop runs a batch through `usePlanningBatchMoves`. Chosen over SortableJS's MultiDrag plugin, whose own selection (`selectedClass`, click to select) would duplicate `usePlanningSelection` and whose moved nodes Vue would have to put back, and over a custom pointer drag that replaces SortableJS, which is too large for the ticket and would rebuild the one-row drag.
- **The bar's writes.** The drop writes one `PATCH /api/v1/tickets/{code}` per ticket through `useTicketWrites.saveEdit`, in page order, each after the one before it is answered, as DEV-0088 settled for the bar.
- **Placement.** The first selected ticket goes where the drop line is, counted among the rows that are not selected; each next one goes right after the one before it. A selection from several groups joins the target group. Tickets already in the target are reordered with `{ position }` alone.
- **Done tickets.** Under Done last a done ticket keeps to the done part, as one row does. Done tickets dropped on the Backlog leave the page and the toast offers Undo, as the bar's Move to sprint does.
- **Sorted rows.** While the page sorts by anything but planning order, a drop on another group moves the selection as the bar's Move to sprint does, and a drop on the group that holds every selected ticket makes no request.
- **Faded rows keep their contrast.** The ticket asks that faded rows keep their text contrast in every theme, and the dragged row's own place fades with `opacity: 0.4` today, which lowers its text below 4.5:1. The mockup proposes a fade that keeps the text at 4.5:1 or more, and the dragged row's place takes the same style, so every selected row looks alike during the drag.
- **Mockup first.** The lifted row with its badge, the faded rows, the drop line and the tallies are approved in a mockup before the UI is built.
- **Mockup approved on 2026-12-10** with the recommended choices. The faded style is (a), dim text: the row's fill is removed, the title takes `--text-dim`, the type glyph, priority mark, status dot and drag handle are at half opacity, and the avatar's fill is at half strength with its initials in `--text-dim`; its lowest text contrast is 4.82 (Imago Light), 5.18 (Imago Dark), 4.83 (Retro Light) and 5.18 (Retro Dark). The count badge is a solid `primary` `Badge`, 22 px, at the lifted row's top end corner with a 2 px `--surface` ring. The lifted copy is 48 px narrower than its list, so the badge stays inside the window at 390 px; amended at review on 2026-12-10 to narrow only where the rows use their three-line layout (a list under 560 px), and to keep today's full width wherever a row is one line.
- **Estimate.** 3 points, since DEV-0088 built the batch writes; raised to 5 on 2026-12-10 for the review fixes and Escape cancelling a drag (4 is not on the Fibonacci scale).
- **Escape cancels a drag.** Decided by the user at review on 2026-12-10: a selection dragged from several groups had no drop that leaves it where it was, and a move has no Undo, so Escape calls off any Planning drag, one row or a selection. SortableJS has no cancel call; the page ends its drag through the drop event SortableJS listens for and skips the writes.

## User Stories

**US-1. As a writer with several rows selected**, _I want to press a selected row and drag it_, **so that** _the whole selection lifts with it_. Where: this ticket.

**US-2. As a writer dragging a selection**, _I want the lifted row to show how many tickets I hold and the other selected rows to fade where they are_, **so that** _I can see what the drop will move_. Where: this ticket.

**US-3. As a writer dragging a selection**, _I want the drop line to follow the pointer and each group's heading to show the tally it would have after the drop_, **so that** _I can pick the place before I let go_. Where: this ticket.

**US-4. As a writer**, _I want the dropped tickets placed together at the drop line in their page order, with one toast that gives the count and the target's new total_, **so that** _one gesture plans them_. Where: this ticket.

**US-5. As a writer with a selection**, _I want dragging an unselected row to move that row alone and keep my selection_, **so that** _I can tidy around a selection without losing it_. Where: this ticket.

**US-6. As a writer whose drop is partly refused**, _I want the refused rows put back and named in the toast_, **so that** _I know which tickets to move again_. Where: this ticket.

**US-11. As a writer who changes their mind during a drag**, _I want Escape to call the drag off_, **so that** _no ticket moves_. Where: this ticket.

**US-7. As a screen reader user**, _I want the drop announced with the count and the place_, **so that** _I hear what happened_. Where: this ticket.

**US-8. As a writer on a phone**, _I want to touch and hold a selected row and then drag it to lift the selection_, **so that** _the drag works the same at 390 px_. Where: this ticket.

**US-9. As a viewer without write access**, _I want no drag at all_, **so that** _the page stays read-only_. Where: exists: `web/src/composables/usePlanningSortable.js`, whose Sortable is disabled while `canWrite` is false.

**US-10. As a keyboard user**, _I want to move a selection without a drag_, **so that** _the drag's result is open to me_. Where: exists: `web/src/components/planning/PlanningSelectionBar.vue` and the row menu from DEV-0088.

## Acceptance Criteria

- AC-1: While two or more rows are selected, when the writer starts dragging a selected row, the Planning page shall show a badge with the number of selected tickets on the lifted copy of that row. (US-1, US-2)
- AC-2: While a selection is dragged, the Planning page shall show every selected row in place, the dragged row's own place included, in the faded style the mockup approves. (US-2)
- AC-3: While a selection is dragged, the faded rows shall keep their text at a contrast of 4.5:1 or more in every theme. (US-2)
- AC-4: While a selection is dragged, the drop line shall follow the pointer to any place in an open or planned sprint or the Backlog, as it does for one row. (US-3)
- AC-5: While a selection is dragged over a group, the heading of that group and of every other group the drop would take a selected ticket from shall show the tally the group would have after the drop, counting every selected ticket. (US-3)
- AC-6: When a selection is dropped, the Planning page shall place the selected tickets together in their page order, the first at the drop line among the rows that are not selected and each next one right after the one before it. (US-4)
- AC-7: When a dropped selection takes at least one ticket into another group, the Planning page shall toast the bar's move summary, such as "Moved 3 tickets to SPRINT-0003, now 12 points", counting every selected ticket the drop placed. (US-4)
- AC-8: When a selection is dropped in the group that already holds every selected ticket, the Planning page shall toast "Moved 3 tickets to position 4 in SPRINT-0003", the position being the first ticket's place among the group's rows. (US-4)
- AC-9: When every write of a dropped selection is answered with success, the Planning page shall announce the count and the place, such as "3 tickets moved to position 4 of 9 in SPRINT-0003", with "shown" after the total while a filter is on, as one row's move says it, and the toast's sentence about done tickets when any left the page. (US-7)
- AC-10: When the drop would leave every selected ticket where it is, the Planning page shall make no request and show no toast. (US-4)
- AC-11: When the writer drags an unselected row, or a selected row while it is the only one selected, the Planning page shall drag that row alone, as it does today, and leave the selection unchanged. (US-5)
- AC-12: If the server refuses a ticket of a dropped selection, then the Planning page shall show that ticket's row where it was before the drop. (US-6)
- AC-13: If the server refuses some or all tickets of a dropped selection, then the Planning page shall toast and announce the bar's refusal summary, such as "Moved 2 of 3 tickets. DEV-0042 changed elsewhere.". (US-6)
- AC-14: When every write of a dropped selection is answered, the Planning page shall focus the dragged row, or, when that row has left the page, the row or chevron the bar's moves focus. (US-4, US-7)
- AC-15: While a selection is dragged and until every write of its drop is answered, the Planning page shall hold the live reloads. (US-4)
- AC-16: While the rows are sorted by anything but planning order, when a selection is dropped on a group that does not hold every selected ticket, the Planning page shall move the selection as the bar's Move to sprint does. (US-4)
- AC-17: While the rows are sorted by anything but planning order, when the writer starts dragging a selection, the Planning page shall announce "Sorted by <sort>. Drop the tickets on another group to move them." (US-7)
- AC-18: While a touch screen is used, when the writer touches and holds a selected row and then drags it, the Planning page shall lift the selection as AC-1 and AC-2 describe. (US-8)
- AC-19: The count badge on the lifted row shall be hidden from screen readers. (US-7)
- AC-20: While the system asks for reduced motion, the Planning page shall fade the selected rows and lift the row with no transition. (US-2)
- AC-21: While the viewer has no write access, the Planning page shall offer no drag, as it does today. (US-9)
- AC-22: While a drag of one row or of a selection is in progress, when the writer presses Escape, the Planning page shall cancel the drag, leaving every row where it was before the drag and sending no request. (US-11)
- AC-23: While a drag is in progress, when the writer presses Escape, the Planning page shall keep the selection as it was. (US-11)
- AC-24: The Keyboard shortcuts modal shall list Esc as "Cancel a drag" in its "On the Planning page" group. (US-11)

## Design

### Drag state, `usePlanningDrag`

`web/src/composables/usePlanningDrag.js` keeps one drag for the page. `begin(code, from, codes)` records the codes the drag moves: the dragged code alone, or the selection in page order when the dragged row is selected and two or more rows are. The drag gains `codes`, and a new `isFaded(code)` tells a row whether it is one of a selection's codes during a drag. `shownTally(group, rows)` shows the after-drop tally for the target group and for every group that holds one of the codes, when the drop changes that group's rows; the target counts its rows plus the codes it lacks (the Backlog adding only open tickets), and every other group counts its rows minus the codes it holds. The tally comes from `usePlanningGroups.tallyAfter(group, codes, target)`, which today takes one code and toggles it; it takes the list of codes and the target group instead, and its two callers change with it: `usePlanningDrag.shownTally` and `usePlanningRowMoves`'s move announcement, which passes its one code and its target.

### Drag and drop, `usePlanningSortable`

`web/src/composables/usePlanningSortable.js` reads `usePlanningSelection` in `onStart`: a selected row with two or more rows selected starts a selection drag, which passes the selection to `begin` and, while sorted, announces the plural sorted note. The drop of a one-row drag is unchanged. The drop of a selection drag puts the dragged node back where Vue rendered it, as today, reads the drop index among the target list's shown rows with every selected row left out, and calls `usePlanningBatchMoves().moveToPlace(group, index, code)` with the dragged code; while sorted it calls `moveTo(group)` for another group and nothing for the group that holds every selected ticket. The live reloads are held from the drag start, as today, and released once the batch is answered.

### Batch writes, `usePlanningBatchMoves`

`web/src/composables/usePlanningBatchMoves.js` gains `moveToPlace(group, index, lead)`, run through the existing `run` frame, so it takes the selection in page order, holds the live reloads, reports progress in the selection bar, retries a 409 once when only a neighbor's write changed the ticket, and keeps going past a refused ticket. For each ticket in page order it reads the group's rows again, works out the place right after the ticket placed before it (the first at `index` among the shown rows that are not selected, through `usePlanningFilter.placeAmong`, which keeps a done ticket in its part under Done last), and writes `{ sprint, position }` for a ticket from another group, `{ position }` for a ticket already in the group, or `{ sprint }` alone for a done ticket sent to the Backlog, whose Undo is the bar's. A ticket already at its place is counted as placed and not written. The summary follows AC-7, AC-8 and AC-13, the announcement follows AC-9, and the focus goes to the `lead` row when the batch ends (AC-14) through `restoreFocus`, which takes the row to prefer. Unit tests extend the existing batch moves test with the write order and fields of a drop from two groups into a third, a drop that reorders within one group, a drop that changes nothing, and a refusal in the middle of a drop.

### Rows, `PlanningRow` and `PlanningRows`

`web/src/components/planning/PlanningRow.vue` adds the faded class while `isFaded(ticket.code)` holds, and renders a `Badge` with the selection's count, `aria-hidden="true"`, while its row is selected and two or more rows are; the badge shows only inside the lifted copy, which SortableJS 1.15.7 builds by cloning the row before its `start` event fires, so the badge is in the copy from the first frame. `web/src/components/planning/PlanningRows.vue` gives the dragged row's own place (`planning-rows-origin`) the same faded style. The badge's place on the lifted row and the faded style follow the approved mockup. Under reduced motion the fade has no transition.

### Layers

The server (`internal/`), the API, the CLI and the MCP tools are unchanged: the drop sends the writes `PATCH /api/v1/tickets/{code}` already takes, as the selection bar does. The read-only board is unchanged: `usePlanningSortable` disables the Sortable while `canWrite` is false, and the server refuses a viewer's writes with 403.

### Error handling

A refused write rolls its card back through `saveEdit`, and the batch goes on with the next ticket. A conflict refreshes the ticket from the server through `settleConflict`. The summary toast names the refused codes and keeps the selection.

## Verification Plan

### VP-1: Lifting a selection (covers AC-1, AC-2, AC-3, AC-4, AC-11, AC-18, AC-19, AC-20)

- **Preconditions:** a writer on the Planning page of a project with an active sprint, a planned sprint and a Backlog, each with several tickets; three rows selected across two groups; a desktop browser and a 390 px touch viewport; the light and dark themes; reduced motion on and off.
- **Expectations:** dragging a selected row lifts it with a badge reading 3, the other two selected rows and the dragged row's place show faded with readable text, and the drop line follows the pointer into every open or planned group. Dragging an unselected row, or the only selected row, lifts that row alone with no badge and leaves the selection as it was. On the touch viewport a touch, hold and drag on a selected row lifts the selection. The badge has no accessible name in the accessibility tree. With reduced motion the fade and the lift have no transition.
- **Verified when:** each expectation is seen in a real browser in both themes and at both widths, and the faded rows' text measures 4.5:1 or more against their background in every theme.

### VP-2: Tallies while dragging (covers AC-5)

- **Preconditions:** as VP-1, with the selected tickets' points known.
- **Expectations:** over a group that lacks some selected tickets, its heading shows its tally plus those tickets, and the heading of each group that holds selected tickets shows its tally minus them; over the group that holds every selected ticket, no heading changes.
- **Verified when:** every heading's tally during the drag matches the tally the page shows after the drop.

### VP-3: Dropping a selection (covers AC-6, AC-7, AC-8, AC-9, AC-10, AC-14, AC-15)

- **Preconditions:** as VP-1, with a screen reader or the live region readable, and the unit suite for `usePlanningBatchMoves`.
- **Expectations:** a drop into another group places the three tickets together at the drop line in page order, toasts "Moved 3 tickets to SPRINT-0003, now N points" and announces their position; a drop within the group that holds them toasts "Moved 3 tickets to position P in SPRINT-0003"; a drop that changes nothing sends no request; focus is on the dragged row afterward; a live update sent from the CLI during the drag and its writes appears only after the last write is answered.
- **Verified when:** the browser shows each expectation, the network panel shows one PATCH per moved ticket in page order and none for the unchanged drop, and the unit tests for the drop's write order and fields pass.

### VP-4: Sorted rows (covers AC-16, AC-17)

- **Preconditions:** as VP-1, with the page sorted by priority.
- **Expectations:** starting a selection drag announces the plural sorted note; a drop on another group moves the selection there as the bar's Move to sprint does; a drop on the group that holds every selected ticket sends no request.
- **Verified when:** the announcement, the tickets' groups after the drop and the network panel match the expectations.

### VP-5: Refusals and read-only (covers AC-12, AC-13, AC-21)

- **Preconditions:** as VP-1, with one selected ticket changed from the CLI after the selection was made; and a second browser without write access.
- **Expectations:** the drop places the other tickets, puts the changed ticket's row back where it was, and toasts and announces "Moved 2 of 3 tickets. DEV-0042 changed elsewhere."; the viewer's rows cannot be dragged.
- **Verified when:** the browser shows each expectation, and the unit test for a refusal in the middle of a drop passes.

### VP-6: Cancelling a drag (covers AC-22, AC-23, AC-24)

- **Preconditions:** as VP-1, with three rows selected across two groups.
- **Expectations:** pressing Escape while dragging a selection, or one unselected row, over another group ends the drag; every row is where it was, the faded rows and the badge are gone, no request is sent, and the selection is unchanged; releasing the mouse afterward opens no ticket and moves nothing. The Keyboard shortcuts modal lists Esc as "Cancel a drag" under On the Planning page.
- **Verified when:** the browser and its network panel show each expectation, for a selection drag and a one-row drag.

## Amendments

- 2026-12-10, review: AC-22, AC-23 and AC-24 added, with US-11 and VP-6. A selection dragged from several groups could not be called off, and a move has no Undo; the user chose Escape to cancel any Planning drag.
- 2026-12-10, review: the Decision on the lifted copy's width changed from "48 px narrower than its list" to "48 px narrower only where the rows use their three-line layout". The narrower copy took the three-line layout while the rows under it were one line, for lists 560 to 607 px wide; the user chose to narrow on phones only.
