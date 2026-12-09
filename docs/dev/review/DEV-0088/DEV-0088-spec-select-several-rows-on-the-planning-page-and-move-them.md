# Select several rows on the Planning page and move them together

**Code:** DEV-0088 · **Date:** 2026-12-09 · **Ticket:** [DEV-0088-ticket-select-several-rows-on-the-planning-page-and-move-them.md](DEV-0088-ticket-select-several-rows-on-the-planning-page-and-move-them.md) · **Mockup:** [mockup/index.html](mockup/index.html)

A writer on the Planning page selects several ticket rows, with a checkbox, Ctrl or Command and Shift clicks, the keyboard or a long press, and moves them in one action from a floating selection bar or the row menu: into a sprint or the Backlog, or to the top or bottom of each ticket's group. The bar shows how many tickets and points are selected, a batch reports the tickets it could not move, and the selection stays for the next action. The selection bar, the button inside it, the selection state and the toolbar keys are generic, so the bulk actions of DEV-0090, the board (DEV-0171) and the Tickets page reuse them. The server, the API, the CLI and MCP are unchanged.

## Decisions

Settled at the design review on 2026-12-09:

- **One request per ticket.** The page writes a batch as one `PATCH /api/v1/tickets/{code}` per ticket through `useTicketWrites.saveEdit`, in page order, each sent after the one before it is answered, so the positions never race. Chosen over a new batch route with several codes in `diskette edit` and MCP `ticket_update` (an atomic write, but server, CLI and MCP work for a local server where each write is a quick file write) and over sending the requests together (faster, but the positions race and the order is lost). The CLI already moves several tickets with `diskette sprint add SPRINT CODE...` and `diskette sprint remove CODE...`.
- **Only shown rows are selected.** A row that a filter, a collapsed group or a live update hides leaves the selection, so a batch never moves a ticket the user cannot see.
- **Closed sprints take no part.** A closed sprint's rows have no checkbox and cannot be selected, as their row menu offers no move, and a closed sprint is never a target.
- **Tickets already in the target stay.** Move to sprint leaves a selected ticket that is already in the target group where it is, and counts only the tickets it moved.
- **Done tickets sent to the Backlog.** They leave the page and the selection, as a single move does today; the summary toast says so and offers Undo, which puts them back in the sprints they came from.
- **Sorted rows.** While the page sorts by anything but planning order, Move to the top and Move to the bottom are disabled with the row menu's hint, "Sorted by <sort>. Sort by planning order to reorder."
- **No `aria-selected`.** The ticket asked for `aria-selected` on rows in an `aria-multiselectable` list. Neither attribute is allowed on `role="list"` or `listitem`, and a `listbox` would break the buttons inside each row. The checkbox's checked state, the word "selected" at the end of the row button's name, and the announcements carry the selection instead.
- **Componentized.** The generic parts are `SelectionBar`, `SelectionBarAction`, `useMultiSelect` and `useToolbarNavigation`; the Planning parts compose them. The Move to sprint list is taken out of the row menu into `usePlanningTargets`, so the menu and the bar share one list.
- **Mockup.** Approved on 2026-12-09 with the selected tint set to (a), the `--accent-soft` fill. Its menus float at every width, a done ticket sent to the Backlog leaves the selection, and the selection's menu items use `arrow-up-to-line` and `arrow-down-to-line`.
- **Estimate.** Raised from 5 to 8 points on 2026-12-09 for the generic components and composables.

## User Stories

**US-1. As a writer**, _I want a checkbox to show when I point at or focus a row_, **so that** _I can tell rows can be selected_. Where: this ticket.

**US-2. As a writer**, _I want to tick rows, Ctrl or Command click to toggle one and Shift click to select a range across groups_, **so that** _I pick a sprint's tickets with the mouse_. Where: this ticket.

**US-3. As a keyboard user**, _I want X, Shift with Up or Down, Mod+A and Escape on a focused row_, **so that** _I select without a mouse_. Where: this ticket.

**US-4. As a writer on a phone**, _I want the checkboxes always shown and a long press to select a row_, **so that** _selection works without hover_. Where: this ticket.

**US-5. As a writer**, _I want a floating bar that reads "3 selected · 8 points"_, **so that** _I see what a sprint gains before I move the tickets_. Where: this ticket.

**US-6. As a writer**, _I want Move to sprint to send the selection to the end of a sprint or the Backlog in page order, with one toast giving the new total_, **so that** _I fill or clear a sprint in one step_. Where: this ticket.

**US-7. As a writer**, _I want Move to the top and Move to the bottom to put the selection together at that edge of each ticket's group_, **so that** _I prioritize several tickets at once_. Where: this ticket.

**US-8. As a writer**, _I want the row menu of a selected row to act on the whole selection_, **so that** _a right click works the way the bar does_. Where: this ticket.

**US-9. As a writer**, _I want a partly refused batch to move the rest and keep the refused rows selected, with a toast that names them_, **so that** _I know what to retry_. Where: this ticket.

**US-10. As a writer**, _I want the selection to stay after a move and clear on Escape, Clear selection, a reload or leaving the page_, **so that** _I can run a second action on the same tickets_. Where: this ticket.

**US-11. As a screen reader user**, _I want each selection change and each batch result announced_, **so that** _I know what is selected and what moved_. Where: this ticket.

**US-12. As a viewer without write access**, _I want no checkboxes, keys or bar_, **so that** _I am not offered actions the server refuses_. Where: this ticket.

**US-13. As a user**, _I want the Keyboard shortcuts modal to list the selection keys_, **so that** _I can find them_. Where: this ticket.

**US-14. As a writer**, _I want to drag a selection_, **so that** _I move it with the mouse in one gesture_. Where: sibling: DEV-0089, Drag a selection of rows on the Planning page.

**US-15. As a writer**, _I want to archive, delete or retag a selection_, **so that** _I clean up several tickets at once_. Where: sibling: DEV-0090, Archive, delete or retag several selected rows on the Planning page.

**US-16. As a CLI user**, _I want to move several tickets into or out of a sprint_, **so that** _I plan from a terminal_. Where: exists: `diskette sprint add` and `diskette sprint remove` in `internal/cli`.

## Acceptance Criteria

- AC-1: While the board has write access, when the pointer is over a row or the row has focus, the Planning page shall show a checkbox at the start of the row, before the drag handle and outside the row button; while any row is selected, every selectable row shall show its checkbox; below 760 px every selectable row shall show it. Ticking it shall toggle the row. (US-1, US-4)
- AC-2: A row of a closed sprint shall have no checkbox and shall not be selected by any click, key, Select all or Mod+A. (US-1, US-2)
- AC-3: When the user Ctrl+clicks (Command+click on a Mac) a row, the page shall toggle the row and not open the ticket; when the user Shift+clicks a row or its checkbox, the page shall select every shown selectable row from the last toggled row to this one, across groups, in page order, keeping the rows selected before that row was toggled and dropping the rows a longer range added before; a plain click shall open the ticket as today. (US-2)
- AC-4: When a row has focus, X shall toggle it; Shift+Up and Shift+Down shall move focus to the row above or below and make the selection the rows selected before the anchor was set plus the range from the anchor to that row, so moving back toward the anchor shrinks it; Mod+A shall select every shown selectable row of the focused row's group. (US-3)
- AC-5: When the user presses Escape while rows are selected and no menu or dialog is open, the page shall clear the selection and do nothing else with that key press. (US-3, US-10)
- AC-6: When the user holds a touch on a row for half a second, the page shall toggle the row and not open the ticket. (US-4)
- AC-7: A selected row shall show the `--accent-soft` fill, and a stronger accent tint while hovered or while its menu is open, and its row button's accessible name shall end in "selected". (US-2, US-11)
- AC-8: While one or more rows are selected, a toolbar named "Selected tickets" shall float 20 px above the bottom of the window, centered, with: the count and points ("3 selected · 8 points", "1 selected · 1 point") as plain text; Select all; a separator; Move to sprint; Move to the top; Move to the bottom; a separator; and an icon-only Clear selection. It shall slide up as it appears and slide away when the selection empties, and appear and leave without the slide under reduced motion. (US-5)
- AC-9: Select all shall select every shown selectable row on the page, and shall be disabled when all of them are selected. (US-5)
- AC-10: The selection bar shall be one Tab stop after the page's content; Left, Right, Home and End shall move focus among its enabled buttons. (US-3)
- AC-11: Below 640 px the bar's buttons shall show their icons only and keep their accessible names; the bar shall be at most the window's width less 12 px on each side, scroll sideways inside itself when its buttons do not fit, and never make the page scroll sideways. (US-4, US-5)
- AC-12: When the user picks a sprint or the Backlog from Move to sprint, the page shall move each selected ticket that is not already in that group to its end, in page order, and toast "Moved 3 tickets to SPRINT-0003, now 21 points" (for the Backlog, "Moved 3 tickets to the backlog"). (US-6)
- AC-13: When the batch sends a done ticket to the Backlog, the ticket shall leave the page and the selection, the toast shall add "1 done ticket is not listed there." and offer Undo, and Undo shall put each such ticket back in the sprint it came from. (US-6)
- AC-14: When the user picks Move to the top or Move to the bottom, the page shall place the selected tickets of each group together at that edge of the part of the group they are in (the open rows, or the done rows below the Done line), keeping their page order, and toast "Moved 3 tickets to the top of their groups" or "Moved 3 tickets to the bottom of their groups". While the rows are sorted, both buttons shall be disabled with the hint "Sorted by <sort>. Sort by planning order to reorder." (US-7)
- AC-15: While a batch runs, the count shall read "Moving 2 of 3", every button of the bar shall be disabled, and live reloads shall wait until the batch ends. (US-5, US-9)
- AC-16: When the row menu opens on a selected row while two or more rows are selected, it shall be titled "3 tickets" and offer only Move to sprint, Move to the top and Move to the bottom, which act as the bar's buttons do; opened on an unselected row, it shall act on that row alone as today and leave the selection as it is. (US-8)
- AC-17: When some writes of a batch are refused, the page shall keep the moves that were saved, show each refused ticket as the server has it, keep it selected, and toast "Moved 2 of 3 tickets. DEV-0042 changed elsewhere." for a conflict, or the server's reason for another refusal; when every write is refused, it shall toast "Could not move the tickets." with the server's reason. (US-9)
- AC-18: After a batch, the selection shall hold the same tickets and focus shall stay where it was. The selection shall clear on Clear selection, a reload and leaving the page. A selected row that stops being shown, through a filter, a collapsed group (including a ticket the batch moved into one) or a live update, shall leave the selection. (US-10)
- AC-19: The page shall announce "DEV-0042 selected, 3 selected", "DEV-0042 deselected, 2 selected", "5 selected" after a range, Select all or Mod+A, "Selection cleared", and each batch's toast text. (US-11)
- AC-20: While the board has no write access, the page shall show no checkboxes and no bar, and X, Shift with Up or Down, Mod+A, Ctrl or Command click, Shift click and a long press shall do nothing new. (US-12)
- AC-21: The Keyboard shortcuts modal shall list a "Selection" group, on boards with write access and sprints on, with X (toggle the focused ticket), Shift with Up or Down (extend the selection), Mod+A (select the group's tickets) and Esc (clear the selection). (US-13)

## Design

### `useMultiSelect`, generic

A new `web/src/composables/useMultiSelect.js` exports `useMultiSelect(order)`, where `order` is a getter of the codes that can be selected, in the order a range follows. It returns `selected` (a readonly ref of the selected codes in `order`'s order), `isSelected(code)`, `toggle(code)` (sets the anchor), `extendTo(code)` (adds every code from the anchor to `code` in `order`, and keeps the anchor), `selectMany(codes)`, `clear()` and `count`. A watcher drops any selected code that leaves `order`. It holds no domain knowledge, so a board lane or a table can use it. It is named apart from the existing `useSelection.js`, which reads and writes one checkbox's model. Unit tests cover a toggle, a range in both directions, a range with no anchor (toggles the one row), the drop of a code that leaves the order, and `selected` keeping `order`'s order.

### `useToolbarNavigation`, generic

A new `web/src/composables/useToolbarNavigation.js` exports `useToolbarNavigation(toolbar)`, where `toolbar` is the toolbar element's ref. It keeps one enabled button at `tabindex="0"` and the rest at `-1`, and its `onKeydown` moves focus with Left and Right (wrapping) and Home and End, skipping disabled buttons; when the focused button becomes disabled, the next enabled one takes the Tab stop. Unit tests cover each key, the wrap, the skip and the hand-over.

### `SelectionBar`, generic container

A new `web/src/components/containers/SelectionBar.vue`, modeled on imago's `SelectionBar.vue`. It teleports to the body a fixed, click-through `Flex` strip 20 px above the bottom edge that centers a `Sheet` tray (border `--border-strong`, rounded, the float shadow) inside a new `SlideYReverseTransition`, which slides it up from the bottom. The tray is `role="toolbar"` and takes `aria-label` as a plain attribute through `useSplitAttrs`. Props: `active` (whether the tray shows) and `text` (the count it draws as plain text). The default slot holds the actions; `Divider` with `vertical` separates their groups. It binds `useToolbarNavigation` on the tray. The tray is at most the window's width less 24 px and scrolls sideways inside itself. Its z-index is below the menus and dialogs, so a menu opened from it, and a confirm dialog, cover it. Component tests cover the tray's presence with `active`, the count's text and its lack of a live region, the toolbar's name and the keys.

### `SelectionBarAction`, generic molecule

A new `web/src/components/controls/SelectionBarAction.vue`: a ghost, small `Button` with an `icon` slot and a `text` prop drawn beside the icon and hidden below 640 px; the button's `aria-label` and `title` are `text`, so its name stays when the text hides. It spreads `makeColorProps` (for DEV-0090's danger Delete) and `makeDisabledProps`, and passes other attributes, such as `aria-haspopup` and `aria-expanded`, to the button. Clear selection uses it with a hidden text in every width.

### `usePlanningSelection`

A new `web/src/composables/usePlanningSelection.js` holds one module-level `useMultiSelect` whose order is the page's shown selectable rows: every group in page order that is not collapsed or closed, each group's shown rows (filter applied), read from `usePlanningRows.js`'s `shownCodes(list)`. It adds `selectGroup(group)`, `selectAll()`, `points` (the sum of the selected tickets' points), `canSelect` (write access), and announcements through `useAnnounce` in the AC-19 wording. The selection is created in a detached `effectScope` and cleared when the Planning page unmounts; it is never stored, so a reload starts empty. Unit tests cover the order across groups, the exclusion of collapsed and closed groups, the drop on a filter change, `points`, and the announcements.

### `usePlanningTargets`

The Move to sprint list in `usePlanningRowMenu.js`'s `targets(from)` moves to a new `web/src/composables/usePlanningTargets.js`, which returns the items for a group the ticket is in (checked) or for a selection (nothing checked, since the tickets may come from several groups). The row menu and the bar use it. The row menu's tests pass unchanged.

### `usePlanningBatchMoves`

A new `web/src/composables/usePlanningBatchMoves.js` exports `moveTo(group)`, `toEdge(edge)`, `progress` (`{ done, total }` or null) and `isBusy`. It snapshots the selected codes in page order and writes each one through `useTicketWrites().saveEdit(code, fields, hash, '')`, waiting for each answer:

- `moveTo`: skips tickets already in `group`; for each other ticket, `fields` are `{ sprint, position }` with `position` the end of the group as the moves before it left it, or `{ sprint }` alone for a done ticket going to the Backlog.
- `toEdge`: groups the tickets by group and part (`usePlanningFilter.partOf`), and writes each set at its part's edge in page order with `placeAmong`, as `usePlanningRowMoves.toEdge` does for one ticket.

It holds the live reloads with `useLiveUpdates().hold()` for the batch and releases them at the end, as a drag does. A 409 calls `settleConflict`, which `usePlanningRowMoves` now exports, without its own warning; the batch's toast names the refused codes. It then toasts and announces once, with Undo for done tickets sent to the Backlog. `saveEdit` makes no toast when `said` is the empty string, as `move` already does; every existing caller passes text, so none changes. Unit tests cover the write order and fields of each action, the skip of tickets already in the target, the part edges, the progress, a conflict and an error mid-batch, a batch where every write is refused, the done tickets' Undo, the hold and release, and `saveEdit`'s silent case.

### `PlanningSelectionBar`

A new `web/src/components/planning/PlanningSelectionBar.vue`, placed once in `PlanningMainWindow.vue`, renders `SelectionBar` with `aria-label="Selected tickets"`, `active` while the selection or a batch is not empty, and `text` from `usePlanningSelection` or, while a batch runs, `progress`. Its actions are `SelectionBarAction`s: Select all (`list-checks`), Move to sprint (`timer` with a chevron, opening a `DropMenu` of `usePlanningTargets` above the bar), Move to the top (`arrow-up-to-line`), Move to the bottom (`arrow-down-to-line`) and Clear selection (`x`). Icons missing from `web/src/components/icons/` are added as Lucide icons in the format the icons guide gives. The component is absent for a viewer.

### Rows

`PlanningRow.vue` draws a `Checkbox` (`web/src/components/controls/Checkbox.vue`, the native box) before the drag handle and outside the row button, with `aria-label="Select DEV-0042"`, `tabindex="-1"` and no details, for a writer on a row that is not in a closed sprint. It adds the `planning-row-selected` class and the hidden "selected" at the end of the button's name. A new `usePlanningRowSelect(code)` gives the row its click handler (a Ctrl or Command click toggles, a Shift click extends, a plain click opens) and the `useLongPress` handlers, so the row file only binds them. `PlanningRows.vue` passes whether the row is selectable.

### Keys

A new `usePlanningSelectionKeys()` gives the Planning root a key handler for X, Shift+Up and Shift+Down, and Mod+A on a focused row, and listens for Escape in the capture phase on the window while a selection exists and no menu or dialog is open, so it clears the selection before the filter's and the drawer's handlers see the key. The keys read their rows from `useShortcutTable`'s new `selection` group, scope `planning-selection`, with `write: true` and `sprint: true`, which the Keyboard shortcuts modal lists.

### Row menu

`usePlanningRowMenu.items(code)`, when `code` is selected and two or more rows are selected, returns a title "3 tickets" and three items: Move to sprint (the selection's targets), Move to the top and Move to the bottom (disabled with the sorted hint while sorted). `pick` sends them to `usePlanningBatchMoves`. Otherwise the menu is as today.

### Error handling

A refused write rolls the card back through `saveEdit`, and the batch goes on with the next ticket. A conflict refreshes the ticket from the server. The summary toast reports the refused codes and keeps them selected. A viewer never gets the controls; the server refuses its writes with 403 as today.

## Verification Plan

### VP-1: Selecting with the mouse and touch (covers AC-1, AC-2, AC-3, AC-6, AC-7)

- **Preconditions:** a scratch project served by the rebuilt binary with an active sprint (open and done rows), a planned sprint, Backlog rows and a closed sprint; the writer at 127.0.0.1.
- **Expectations:** checkboxes show on hover and focus, then on every selectable row once one is selected, and always at 390 px; closed-sprint rows have none; Ctrl or Command click and Shift click select as the ACs say without opening the drawer; a plain click opens the ticket; a long press in touch emulation toggles; selected rows show the soft fill.
- **Verified when:** each behaviour is observed at 1440 and 390 px in both themes, a Shift click across two groups selects exactly the rows between in page order, and the row button's name ends in "selected".

### VP-2: Selecting with the keyboard (covers AC-4, AC-5, AC-10, AC-21)

- **Preconditions:** as VP-1.
- **Expectations:** X, Shift with Up or Down and Mod+A select as described; Escape clears the selection first and, pressed again, does what it does today; the bar is one Tab stop and the arrows, Home and End move between its enabled buttons; the shortcuts modal lists the Selection group.
- **Verified when:** each key's result matches its AC, Mod+A in the filter field still selects the field's text, and the modal's group reads the four rows.

### VP-3: The bar (covers AC-8, AC-9, AC-11, AC-15)

- **Preconditions:** as VP-1.
- **Expectations:** the bar slides up with the count and points, holds the buttons in order, Select all selects every selectable row and then disables, the bar shows icons only at 390 px and fits the window, a batch shows "Moving N of M" with the buttons disabled, and reduced motion drops the slide.
- **Verified when:** the bar matches the approved mockup in both themes at 1440 and 390 px, the page's width equals the window's, and the progress text is observed during a batch of at least five tickets.

### VP-4: Moving a selection (covers AC-12, AC-13, AC-14, AC-16, AC-18)

- **Preconditions:** as VP-1, rows sorted by planning order, then sorted by priority for the last check.
- **Expectations:** Move to sprint appends the tickets in page order and skips those already there; done tickets sent to the Backlog leave with the toast's Undo working; top and bottom gather each group's tickets at their part's edge; the row menu on a selected row offers the three items and acts on all; the selection and focus stay after each; while sorted, top and bottom are disabled with the hint.
- **Verified when:** the order of the rows and the `sprint` and `rank` in the scratch project's ticket files match the expected order after each action, and each toast's text matches its AC.

### VP-5: Refusals and live changes (covers AC-17, AC-18)

- **Preconditions:** as VP-1; one selected ticket edited through the CLI after the page loaded and before the live update reaches it (or the live update held), and a second run with the server stopped.
- **Expectations:** the batch moves the rest, refreshes the refused row, keeps it selected and toasts the partial wording; with the server stopped, "Could not move the tickets." with the reason; a selected row hidden by the filter, a collapse or a CLI archive leaves the selection and the count drops.
- **Verified when:** the toasts read as AC-17 gives them, the refused ticket's file is the CLI's version, and the count matches the shown selected rows after each change.

### VP-6: Announcements and read-only (covers AC-19, AC-20)

- **Preconditions:** as VP-1, plus a reader through the LAN address.
- **Expectations:** the live region announces each change in the AC-19 wording; the reader sees no checkboxes or bar and the selection keys, modifier clicks and long press do nothing new.
- **Verified when:** the announcer's text matches after each action, and the reader's page has no checkbox or toolbar element.

## Amendments

- 2026-12-09, at planning: the bar slides in through a new `SlideYReverseTransition.vue` (Vuetify's name), since `SlideYTransition.vue` enters 4 px from the top with no leave animation and is shared by `Checkbox`, `Switch` and `ControlDetails`.
- 2026-12-09, at planning: a position write can respace a neighbor's rank (`planRanks` in `internal/domain/move.go`) and so change its hash. On a 409 the batch fetches the ticket and, when it differs from the card only in `hash`, `rank` and `updated`, retries once with the fresh hash; any other difference is a conflict (AC-17).
- 2026-12-09, at planning: `saveEdit` with `said` as the empty string makes neither the success toast nor the failure toast, so a batch shows one summary toast (AC-17). No existing caller passes the empty string.
- 2026-12-09, at planning: the Planning page has no pagination, so AC-18's list of ways a row stops being shown is a filter, a collapsed group and a live update. A ticket the batch moves into a collapsed group stops being shown and leaves the selection (AC-18 changed).
- 2026-12-09, at planning: the selection's order is `usePlanningRows.js`'s shown rows, which that composable now exports as `shownCodes(list)`.
- 2026-12-09, at planning: copy the ACs did not give, taken from the mockup: Move to the top or bottom says "its group" when the selection is in one group ("Moved 2 tickets to the top of its group"); a selection already in the target toasts "DEV-0042 is already in SPRINT-0003" or "Those tickets are already in SPRINT-0003"; a selection already at the edge toasts "DEV-0042 is already at the top of its group" or "Those tickets are already at the top of their groups"; Undo toasts "Move undone". Toasts stay where `Toaster.vue` puts them.
- 2026-12-09, at the Phase 2 check: a hovered selected row, and one whose menu is open, shows a stronger tint, `color-mix(in srgb, var(--accent) 14%, var(--accent-soft))`, as the approved mockup's `.is-selected:hover` rule draws it (AC-7 changed: the fill stays visibly selected while hovered).
- 2026-12-09, at planning: the row checkbox keeps `Checkbox.vue`'s 14 px box and the bar's gap is `x-small`, the nearest tokens to the mockup's 16 px box and 6 px gap.
- 2026-12-09, at review: the user asked for a Shift click on a row's checkbox to select the range too, as a Shift click on the row does (AC-3 changed). A plain click on the checkbox still toggles only its row and sets the range anchor.
- 2026-12-09, at review: the bar's count is plain text, with no live region, since the selection's announcements already give each change and each batch result; a toggle was read twice and a batch read "Moving N of M" for every ticket (AC-8 changed).
- 2026-12-09, at review: a range shrinks back toward its anchor as in a file manager. The selection is the rows selected when the anchor was set, after the toggle that set it, plus every row from the anchor to the range's end; Shift+Down twice then Shift+Up once leaves the anchor and one row (AC-3 and AC-4 changed).
- 2026-12-09, at review: the progress count of a move to a group leaves out the tickets already in the target, which are skipped without a pause, so a batch that writes 8 of 14 tickets counts "Moving 1 of 8" to "Moving 8 of 8" (AC-15 changed).
- 2026-12-09, at review: toast copy for the top and bottom of a group names the group by the tickets in it: "its group" for one ticket, "their group" for several tickets in one group, "their groups" for several groups ("Moved 2 tickets to the top of their group", "Those tickets are already at the bottom of their group", "Moved 1 ticket to the top of its group"). This refines the planning amendment that gave "its group" for one group.
