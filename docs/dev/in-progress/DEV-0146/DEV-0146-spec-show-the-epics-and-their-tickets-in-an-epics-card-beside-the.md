# Show the epics and their tickets in an Epics card beside the Planning page's sprints

**Reworked 2026-11-17** (`progress/rework.md`, approved by the user): the card is a flat list whose epics open in the ticket drawer, it has a "New epic" button and Shift+N, the active and planned sprint cards and the Backlog card have a + that files a ticket there, and the New ticket modal takes fixed fields. The Filter epics field, the expanded tickets and the epic funnel button are removed. Where the text below describes them (the first paragraph, the Decisions on the Filter epics field, the highlight, the tickets under an epic, the expanded state, the ticket line and the funnel, and the Design sections for them), `progress/rework.md` and the criteria above are the source of truth.

The Planning page gets an Epics card beside its sprints and the Backlog. The card lists every epic with its progress, filters its epics from a search field in its header, and opens each epic into its tickets grouped by sprint. "Show only its tickets" on an epic adds it to a new Epic filter in the Planning header, so the sprint and Backlog groups narrow to that epic's tickets through the filter machinery the page already has. Below 1024 px of main area the card moves into a side sheet opened from an "Epics" button, and into a bottom sheet on a phone. Two small fixes are made in the same branch: the New ticket modal's fields render at one height, and the board's sort menu calls the manual order "Planning order", as the Planning page does.

## Decisions

- **The page is one centered block of two sections.** The main column (880 px at most) and the Epics card (320 px) are 24 px apart inside a block at most 1268 px wide (880 + 24 + 320 + 44 of page padding), centered. The main column gives up width below that and the card keeps 320 px. Approved in the mockup on 2026-11-16, which replaced the ticket's "two columns".
- **The breakpoint measures the layout's `main` container.** `web/src/layouts/default.vue` sets `container: main / inline-size` on `#main`, and `PlanningMainWindow.vue` and `BoardToolbar.vue` already use `@container main` rules, so the 1024 px breakpoint follows the main area, which is 232 px narrower than the window while the nav sidebar is open. The phone case uses the board's phone query, `(max-width: 760px)` (`useMediaQuery` in `web/src/composables/useMediaQuery.js`, as `ItemDetail.vue` and `useSidebar.js` use it). Rejected: a viewport media query for 1024 px, which would show two sections in a main area of 792 px.
- **The narrowing is an Epic filter, with no chip.** The ticket's "Epic: DEV-0094" chip is replaced. "Show only its tickets" adds the epic's code to a new `epic` key of `filters` in `web/src/composables/usePlanningView.js`, next to `type`, `priority`, `assignee`, `label` and `column`. The ticket's Additional Information says the narrowing joins the Planning filters when they ship first, and they did (DEV-0130). The filter is a list, like the others, so several epics can be picked. It matches a ticket whose `parent` is in the list, through one added line in `matchesFilters` (`web/src/composables/useTicketView.js`). The board's filters have no `epic` key, so the board is unchanged. The existing Clear button, the saved `diskette.planning.view` state, the groups' "N of M match" counts (`matchText` in `usePlanningFilter.js`) and the phone's Filter and sort menu (`usePlanningFilterMenu.js` builds one row per entry of `menus`) all follow with no change of their own. Rejected: a separate chip and separate state, which would repeat what the filters do.
- **The Epic menu's options are the epics the card lists.** In the card's order: open epics in planning order, then done epics. An epic chosen earlier that is gone stays in the list so it can be cleared, as `menuValues` keeps any chosen value for the other menus. Each option reads the epic's code and title.
- **The Filter epics field filters the card only.** It is a `SearchInput` (`web/src/components/controls/SearchInput.vue`) with `clearable` and `shortcut` false, so "/" keeps focusing the page's search. Its text is a module-level ref that lasts until the page is reloaded and is never saved, as the page's own text is (`text` in `usePlanningFilter.js`). The page's Clear button empties the page's text and menus (`clearAll`) and leaves the Filter epics text, which belongs to the card. It is not part of `isFiltering`, so the page's "No tickets match" message does not react to it. Matching is the page's rule, `matchesText` (`web/src/composables/useTicketMatch.js`): the code or title contains the trimmed, lowercased text.
- **Matches are marked with `HighlightedText`.** The mark is the one the command palette uses (`HighlightedText.vue` with `parts` from `useTicketSearch.js`). Epic titles are already semibold, so a match in a title also takes a 2 px accent underline, as the mockup draws it.
- **One shared function counts an epic's tickets.** `web/src/composables/useEpicProgress.js` is created here, in the web board, and DEV-0114 (the epic's drawer) and DEV-0054 (the Epics page and the `parent=` list filter) reuse it. A ticket belongs to an epic when its `parent` is the epic's code. Done means its column is in `workflow.resolved` (`columns` of `useBoard`). Tickets in the hidden columns are left out because `listTickets()` in `web/src/api/tickets.js` sends no `all` flag, so `/api/v1/tickets` never returns them (`tickets` in `internal/httpserver/api.go`: "all=1 takes in the hidden columns"). An epic in a hidden column is not listed for the same reason. The function returns the epic's tickets, done and total counts, done and total points, and the done percentage by tickets.
- **Epics are listed from the tickets the page already loads.** `useBoard().ordered` (`web/src/composables/useBoard.js`) holds every loaded ticket by rank and then code, so `type: 'epic'` tickets in it are in planning order. An epic is done when its column is in `workflow.resolved`.
- **The tickets under an epic follow the groups of the page.** Groups in order: the active sprint, each planned sprint by code (`usePlanningGroups` gives `active`, `planned`, `closed`, `backlog`), the Backlog (every ticket of the epic with no sprint, done tickets included), and the closed sprints together under a collapsed "Closed sprints" heading with a count, newest first inside. A group with no ticket of the epic is left out. Tickets in a group are in planning order.
- **The card's state is kept per project folder.** The expanded epics and whether the Done heading is open are kept under a new `PREFERENCES` key in `web/src/preferences.js`, `planningEpics: 'diskette.planning.epics'`, as `usePlanningCollapse.js` keeps the group choices: `{ [project folder]: { expanded: [codes], done: boolean } }`, with only the epics the project still has. Restoring keeps the default (nothing expanded, Done closed) for any part it cannot read. The expanded state of the closed-sprints heading inside an epic is not kept.
- **The sheets are the ticket drawer's panel.** The side sheet and the bottom sheet use `DrawerPanel` (`web/src/components/shells/DrawerPanel.vue`) with `handles` false, `border="s"` on a side sheet and `border="t"` on the bottom sheet, and `SheetGrabber` (`web/src/components/containers/SheetGrabber.vue`) on the bottom sheet, as `ItemDetail.vue` does with `isPhone`. They are teleported to `#overlays` with `Scrim`, as the drawer is in `PlanningMainWindow.vue`. `DrawerPanel` declares `panel` as required and reads it only while the handles show, so the plan decides what to pass. The side sheet is 360 px wide; the bottom sheet is 80% of the window high.
- **Opening a ticket from a sheet closes the sheet.** The drawer is the page's one overlay, so the sheet closes when a ticket line in it is picked and the drawer opens.
- **A ticket line is the card's own.** `TicketLine` (`web/src/components/ticket/TicketLine.vue`) is one line, `TypeGlyph`, code and an ellipsed title, and the mockup stacks the code over a title of up to two lines. The card's line is built from `TypeGlyph`, `StatusDot` (`web/src/components/feedback/StatusDot.vue`, which is `aria-hidden`) and `Badge`. The column's name reaches a screen reader as visually hidden text in the line.
- **Keyboard: the epic is a roving tab stop and its funnel button follows it in Tab order.** The funnel is a button on the epic, so the board gains no new key.
- **Fixes in this branch.** A default `SelectButton` is 32 px high inside its 1 px borders, 34 px, the height of a default `TextField` and a default `Button`, with 41 px (44 px on a phone) before. The board's sort item `manual` is labelled "Planning order", and the move hint reads "Switch to Planning order to reorder". The sort key stays `manual`, so saved board views keep working. Both changes are in the working tree already and are covered by US-16 and US-17.
- **No server, API, CLI or MCP change.** See Layers.

## User Stories

**US-1. As someone planning a sprint**, _I want an Epics card beside the sprints and the Backlog_, **so that** _I see the larger work while I plan the sprints_. Where: this ticket.

**US-2. As someone planning a sprint**, _I want the card to list every epic with its progress_, **so that** _I know how far each epic is_. Where: this ticket.

**US-3. As someone planning a sprint**, _I want an epic's tickets counted by one rule_, **so that** _the card, the drawer and the Epics page report the same numbers_. Where: this ticket.

**US-4. Removed 2026-11-17.** The Filter epics field went with the expanded tree: the card is a short list. Where: none.

**US-5. Removed 2026-11-17.** Epics no longer expand into their tickets in the card: an epic opens in the ticket drawer (US-6), where DEV-0114 lists its tickets. Where: none.

**US-6. As someone reading the epics**, _I want to open an epic from the card in the ticket drawer_, **so that** _I read or change it without leaving the page_. Where: exists: `web/src/components/planning/PlanningMainWindow.vue` renders `ItemDetail` for the route's ticket code (`useTicketRoute`); the card only sets the route. The epic's ticket list in the drawer is DEV-0114.

**US-7. As someone planning an epic's remaining work into sprints**, _I want to narrow the sprints and the Backlog to one epic's tickets with the page header's Epic filter_, **so that** _I place only its tickets_. Where: this ticket.

**US-8. As someone on a narrower window or a phone**, _I want the card in a sheet opened from an "Epics" button_, **so that** _the card does not crowd the sprints_. Where: this ticket.

**US-9. As someone who remembers how I left the card**, _I want the Done heading kept_, **so that** _the card is as I left it after a reload_. Where: this ticket.

**US-10. As someone using only the keyboard**, _I want to reach and operate the card, its New epic button, the group + buttons, the New epic shortcut and its sheet without a mouse_, **so that** _every part of the feature works from the keyboard_. Where: this ticket.

**US-11. As someone using a screen reader**, _I want the card's structure, each epic's counts, the + buttons and the narrowing announced_, **so that** _I know what the card shows and what changed_. Where: this ticket.

**US-12. As someone opening the page with no epics, a slow load or a failed load**, _I want the card to say what is happening_, **so that** _an empty card is never a mystery_. Where: this ticket.

**US-13. As someone with the page open while an epic or a ticket changes from the CLI, an agent or another browser**, _I want the card to update without a reload_, **so that** _the page stays true without my help_. Where: exists: `web/src/composables/useBoard.js` holds the tickets that the board's live updates reload (`useLiveUpdates`), and the card derives everything from them.

**US-14. As a viewer without write access**, _I want to read the card and open its epics_, **so that** _I get the same overview_. Where: this ticket.

**US-15. As the person who approved the design**, _I want the built card, sheets, modals and + buttons to match the approved list mockup_, **so that** _no visible difference is a surprise_. Where: this ticket.

**US-16. As someone filing a ticket in the New ticket modal**, _I want every field the same height_, **so that** _the form lines up_. Where: this ticket.

**US-17. As someone moving a card on the board under a sort other than the manual order**, _I want the sort and the hint to call it "Planning order"_, **so that** _the board and the Planning page name the same order the same way_. Where: this ticket.

**US-18. As someone planning a sprint**, _I want to create an epic from the Epics card or with Shift+N_, **so that** _I start a larger piece of work where I plan it_. Where: this ticket (moved here from DEV-0147).

**US-19. As someone planning a sprint**, _I want a + on each active and planned sprint card and on the Backlog card that files a ticket there_, **so that** _I add work to the sprint or the Backlog I am looking at_. Where: this ticket.

**US-20. As someone filing a ticket from the card or from a group**, _I want the fields that place the work fixed in the New ticket modal_, **so that** _the ticket is filed where I pressed +_. Where: this ticket.

## Acceptance Criteria

- AC-1: While the layout's main area is 1024 px wide or wider, the Planning page shall show its main column and the Epics card as two sections 24 px apart, in one block at most 1268 px wide, centered in the main area. (US-1)
- AC-2: While the main area is 1024 px wide or wider, the Epics card shall be 320 px wide. (US-1)
- AC-3: While the main area is 1024 px wide or wider, the Epics card shall stay in view under the page header as the main column scrolls. (US-1)
- AC-4: While the Epics card is taller than the window, the card shall scroll its epic list on its own. (US-1)
- AC-5: The Epics card shall have a header row with the title "Epics" and a count badge of the epics it lists. (US-1)
- AC-6: Removed 2026-11-17: the Filter epics field went with the expanded tree.
- AC-7: The Epics card shall list every epic outside the hidden columns, the open epics in planning order. (US-2)
- AC-8: The Epics card shall list the done epics, those in a column of `workflow.resolved`, under a "Done" heading that is collapsed until the viewer opens it. (US-2)
- AC-9: The Epics card shall show each epic as one button with the epic glyph, its code, its title, a progress bar of its tickets done over its tickets, and the counts "6 of 14 tickets done, 31 of 66 points" with the epic's own numbers, "ticket" and "point" in the singular for 1. (US-2, US-3)
- AC-10: The epic counting function shall count as an epic's tickets those whose `parent` is the epic's code and that are in no hidden column. (US-3)
- AC-11: The epic counting function shall count a ticket as done when its column is in `workflow.resolved`. (US-3)
- AC-12: The Epics card shall take every epic's counts from the one `useEpicProgress` composable that DEV-0114 and DEV-0054 reuse. (US-3)
- AC-13: Removed 2026-11-17: the Filter epics field went with the expanded tree.
- AC-14: Removed 2026-11-17: the Filter epics field went with the expanded tree.
- AC-15: Removed 2026-11-17: the Filter epics field went with the expanded tree.
- AC-16: Removed 2026-11-17: the Filter epics field went with the expanded tree.
- AC-17: Removed 2026-11-17: the Filter epics field went with the expanded tree.
- AC-18: Removed 2026-11-17: the Filter epics field went with the expanded tree.
- AC-19: Removed 2026-11-17: the Filter epics field went with the expanded tree.
- AC-20: Removed 2026-11-17: the Filter epics field went with the expanded tree.
- AC-21: Removed 2026-11-17: an epic opens in the ticket drawer, whose ticket list is DEV-0114.
- AC-22: Removed 2026-11-17: an epic opens in the ticket drawer, whose ticket list is DEV-0114.
- AC-23: Removed 2026-11-17: an epic opens in the ticket drawer, whose ticket list is DEV-0114.
- AC-24: Removed 2026-11-17: an epic opens in the ticket drawer, whose ticket list is DEV-0114.
- AC-25: When an epic's button in the Epics card is pressed, the Planning page shall open that epic in the ticket drawer over the page. (US-6)
- AC-26: When the drawer opened from an epic's button in the card is closed, the Epics card shall return focus to that epic's button. (US-6, US-10)
- AC-27: The Planning header's filter menus shall include an "Epic" menu after Column, with the epics the card lists as its options in the card's order, each option reading the epic's code and title. (US-7)
- AC-28: Removed 2026-11-17: the epic funnel button went with the expanded tree, and the Epic filter is set from the Epic menu only.
- AC-29: Removed 2026-11-17: the epic funnel button went with the expanded tree, and the Epic filter is set from the Epic menu only.
- AC-30: Removed 2026-11-17: the epic funnel button went with the expanded tree, and the Epic filter is set from the Epic menu only.
- AC-31: While the Epic filter holds codes, the Planning page's groups shall list only the tickets whose `parent` is one of those codes, with each group's match count, such as "26 of 52 match", following. (US-7)
- AC-32: When Clear is pressed in the Planning header, the Planning page shall empty the Epic filter with the other filters. (US-7)
- AC-33: While the viewport is 760 px wide or narrower, the Planning page's Filter and sort menu shall list the Epic filter's epics under an "Epic" row, as it does for the other filters. (US-7, US-8)
- AC-34: When the page restarts in the same browser, the Planning page shall restore the Epic filter with the other filters and keep an empty Epic filter for any part it cannot read. (US-7)
- AC-35: While the main area is narrower than 1024 px, the Planning page shall hide the Epics card and show an "Epics" button in the page header. (US-8)
- AC-36: When the "Epics" button is pressed, the Planning page shall open the card as a side sheet, 360 px wide, over a scrim. (US-8)
- AC-37: While the viewport is 760 px wide or narrower, when the "Epics" button is pressed, the Planning page shall open the card as a bottom sheet with a grabber, 80% of the window high, over a scrim. (US-8)
- AC-38: The side sheet and the bottom sheet shall show the card's title, count badge, the "New epic" button for a writer, and a close button in one header row, the close button last. (US-8, US-18)
- AC-39: When Escape is pressed, the scrim is picked or the close button is pressed in a sheet, the sheet shall close and return focus to the "Epics" button. (US-8, US-10)
- AC-40: When the main area grows to 1024 px or wider while a sheet is open, the Planning page shall close the sheet and show the card beside the sprints. (US-8)
- AC-41: When an epic's button in a sheet is pressed, the sheet shall close and the epic shall open in the ticket drawer. (US-6, US-8)
- AC-42: When the viewer opens or closes the Done heading, the Epics card shall save the choice under `diskette.planning.epics` for the project folder. (US-9)
- AC-43: When the page loads, the Epics card shall restore the saved Done heading, ignore a saved `expanded` value from an earlier build, and keep the closed Done heading for any part it cannot read. (US-9)
- AC-44: While focus is in the Epics card, the card shall put its "New epic" button, then its open epics as one Tab stop, then the Done heading, then, while they show, its done epics as one Tab stop in Tab order, and Tab from the card shall reach the next control after it. (US-10)
- AC-45: When Up or Down is pressed on an epic's button, the Epics card shall move focus to the previous or next epic in the same list, stopping at the ends of the open list and of the done list, and Home or End shall move it to the first or last. (US-10)
- AC-46: Removed 2026-11-17: epics no longer expand, so Right and Enter open the epic instead (AC-49).
- AC-47: Removed 2026-11-17: epics no longer expand, so Right and Enter open the epic instead (AC-49).
- AC-48: Removed 2026-11-17: ticket lines left the card.
- AC-49: When Enter or Space is pressed on an epic's button, the Planning page shall open that epic in the ticket drawer. (US-6, US-10)
- AC-50: The Epics card shall be a `complementary` landmark named "Epics", its open epics a list named "Epics" and its done epics a list named "Done epics". (US-11)
- AC-51: The Epics card shall hide each epic's progress bar from assistive technology, the counts beside it giving the same numbers. (US-11)
- AC-52: When the Epic filter changes, the Planning page shall announce the number of tickets that match through `useAnnounce`, as it does for the other filters. (US-7, US-11)
- AC-53: Removed 2026-11-17: the Filter epics field went with the expanded tree.
- AC-54: The Epics card shall use the board's color tokens and focus rings in both themes. (US-11)
- AC-55: If the project has no epic, then the Epics card shall read "No epics yet." and, for a writer, show the "New epic" button in its header. (US-12, US-18)
- AC-56: If an epic has no ticket, then its counts shall read "0 of 0 tickets done, 0 of 0 points". (US-12)
- AC-57: While the Planning page loads, the Epics card shall show its header with no count and no "New epic" button, and three epic placeholders as a skeleton. (US-12)
- AC-58: If the Planning page fails to load, then the Epics card shall show the page's error state in place of the epic list, with no count and no "New epic" button. (US-12)
- AC-59: When a ticket's parent, column, sprint or points change, or an epic is added, archived or deleted, from the CLI, an agent or another browser, the Epics card shall update its counts and its list without a reload. (US-13)
- AC-60: While the board is read-only, the Epics card shall show no "New epic" button and shall let the viewer open epics in the ticket drawer, read-only. (US-14)
- AC-61: The Epics card, the sheets, the New epic and New ticket modals and the group + buttons shall match the mockup at `progress/mockup-list/index.html` that the user approved on 2026-11-17, in the states default, done epics open, sheet, modal, sprint modal, read-only, empty and loading. (US-15)
- AC-62: The New ticket modal's default `SelectButton` shall be 34 px high, the height of a default `TextField` and a default `Button`, on a phone as well. (US-16)
- AC-63: The board's sort menu shall name the manual order "Planning order". (US-17)
- AC-64: When a card is moved under a sort other than Planning order, the board shall say "Switch to Planning order to reorder", in the toast and in the screen reader announcement. (US-17)
- AC-65: Removed 2026-11-17: the epic funnel button went with the expanded tree.
- AC-66: Removed 2026-11-17: the epic funnel button went with the expanded tree.
- AC-67: Removed 2026-11-17: ticket lines left the card.
- AC-68: Removed 2026-11-17: epics no longer expand.
- AC-69: When the drawer opened from an epic's button in a sheet is closed, the Planning page shall return focus to the "Epics" button. (US-6, US-10)
- AC-70: While the board may write and the Planning page has loaded, the Epics card shall show a + icon button at the right edge of its header, named "New epic" and titled "New epic". (US-18)
- AC-71: While the Planning page loads or failed to load, the Epics card shall show no + button. (US-12, US-18)
- AC-72: When the "New epic" button is pressed, the Planning page shall open the New ticket modal titled "New epic", with Type fixed to Epic and Sprint at "No sprint", in the first shown lane. (US-18, US-20)
- AC-73: When the New epic modal creates its epic, the Planning page shall open the epic in the ticket drawer and the Epics card shall list it. (US-18)
- AC-74: When Shift+N is pressed on the Planning page with write access, with no menu, dialog or typing field active, the Planning page shall open New epic as the "New epic" button does, and N shall keep opening Plan a sprint. (US-18, US-10)
- AC-75: The Keyboard shortcuts modal's "On the Planning page" group shall list a "New epic" row with Shift+N, marked as needing write access. (US-18)
- AC-76: While the board may write, each active and each planned sprint card shall show a + icon button in its header's actions, after the Start or Complete sprint button and before the more button, named "New ticket in <sprint name>" and titled "New ticket". (US-19)
- AC-77: While the board may write, a closed sprint card shall show no + button, and while the viewport is 760 px wide or narrower, the Start or Complete sprint button shall be in the card's body and the + button shall stay in the header. (US-19)
- AC-78: While the board may write, the Backlog card shall show a + icon button in its header's actions, named "New ticket in the Backlog" and titled "New ticket". (US-19)
- AC-79: When a sprint card's + button or the Backlog's + button is pressed, the Planning page shall open the New ticket modal titled "New ticket", with Sprint fixed to that sprint ("No sprint" for the Backlog) and with the Epic item of the Type menu disabled. (US-19, US-20)
- AC-80: When the modal opened from a group's + button creates its ticket, the ticket shall be filed in that sprint, or in no sprint for the Backlog, so it joins that card, and it shall open in the ticket drawer over the page. (US-19)
- AC-81: While the board is read-only, the Planning page shall show no + button on any sprint card, on the Backlog card or in the Epics card, and Shift+N shall do nothing. (US-18, US-19)
- AC-82: When the New ticket modal is opened with preset fields, the modal shall start with those fields set over its blank form and keep them fixed until it is opened again, and the lane button and the C shortcut shall keep opening it with no fixed field and the title "New ticket". (US-20)
- AC-83: While a field of the New ticket modal is fixed, its control shall be disabled, keep the text at full contrast and be skipped by Tab, and while Sprint is fixed the Epic item of the Type menu shall be disabled. (US-20)
- AC-84: When the "New epic" button in the sheet is pressed, the Planning page shall close the sheet with focus on the "Epics" button and then open the "New epic" modal, so that Cancel or Escape returns focus to the "Epics" button. (US-18)
- AC-85: When the drawer showing an epic is closed and it was opened from neither the Epics card nor its sheet, as after New epic creates the epic, the Planning page shall return focus to that epic's button in the card while the card shows. (US-10, US-18)
- AC-86: While the Epics sheet is open, the board's keyboard shortcuts shall do nothing, as while a modal is open, and Escape shall close the sheet. (US-8, US-10)

## Design

### Layers

The web board only. Everything the card shows comes from the tickets the page already loads: `useBoard().tickets` and `ordered` (`listTickets()` in `web/src/api/tickets.js`, whose `Ticket` carries `parent`, `sprint`, `column`, `points`, `type`), `columns` with `resolved` and `hidden` from the meta (`web/src/api/meta.js`), and the sprints from `useSprints`. The server, the API, the CLI and the MCP tools need no change:
- The server and `/api/v1/tickets` already return every ticket with its `parent` (`parent TEXT` in `internal/index/index.go`, `Parent` in `internal/httpserver/writes.go`) and leave the hidden columns out unless `all=1`.
- The CLI and agents can list an epic's tickets once DEV-0054 adds `parent=` to the list query. No `parent` term exists in `internal/index` today, so this ticket does not claim it.
- DEV-0054's Epics page and DEV-0114's drawer reuse `useEpicProgress`. Their server-side counting, if any, is their own work.

### The epic counting: `web/src/composables/useEpicProgress.js`

Created here. Takes the epic's code and returns `{ tickets, done, total, donePoints, totalPoints, percent }` from `useBoard`'s `tickets` and `columns`: the tickets whose `parent` is the code, done when `columns` marks their column `resolved`, `percent` the rounded done over total, 0 when total is 0 (AC-9, AC-10, AC-11, AC-12, AC-56). Tickets with no points count 0 points. Tests: `web/tests/useEpicProgress.test.js`, with a ticket of another epic, a done ticket, one with no points and an epic with none.

### The epics list and its state: `web/src/composables/usePlanningEpics.js`

Shared state, as `usePlanningCollapse.js` does it: module-level refs, watchers created once in a detached `effectScope`, restored from storage once the project folder (`meta.dir`) is known. It provides the open and done epics (`type: 'epic'` tickets of `ordered`, split by `resolved`, AC-7, AC-8), the codes the card shows, whether the project has no epic, and the Done heading's state (AC-42, AC-43). Only the Done choice is saved, under `PREFERENCES.planningEpics` in `web/src/preferences.js`, as `{ [dir]: { done } }`; an `expanded` value saved by an earlier build is ignored and dropped at the first save. Tests: `web/tests/usePlanningEpics.test.js` (order, done epics, the Done heading, restore with unreadable storage).

### The Epic filter: `usePlanningView.js`, `useTicketView.js`

`DEFAULT_FILTERS` gains `epic: []`, so `restore` reads it and `clear` empties it (AC-32, AC-34). `matchesFilters` gains `if (f.epic?.length && !f.epic.includes(t.parent)) return false;` (AC-31). `menus` gains the `epic` entry after `column`, built from the open and done epics in the card's order, with the chosen codes that are gone kept (AC-27). `usePlanningFilterMenu.js` needs no change (AC-33), and the page's `watch(filters, ..., { deep: true })` in `usePlanningFilterAnnouncement.js` announces the new match count (AC-52). The Epic menu in the page header is the only way to set the filter; the card has no filter control. Tests extend `web/tests/usePlanningView.test.js` and `web/tests/usePlanningFilter.test.js`.

### The page: `PlanningMainWindow.vue` and the components of the card

`.planning-main-window-page` is the centered block of two sections (AC-1 to AC-4). The card is sticky at the page header's height plus the page's 16 px padding, and its list scrolls on its own. The components follow the list mockup the user approved (`progress/mockup-list/index.html`):
- `PlanningEpics.vue`, the card: a `Sheet` with a header row holding the title, the count badge, the New epic + button for a writer and, in a sheet, the close button 8 px after it; under the header, the list of open epics, the Done heading with the done epics, and the empty, loading and error states (AC-5, AC-7, AC-8, AC-55, AC-57, AC-58, AC-70).
- `PlanningEpic.vue`, one epic as a single button: the epic glyph, code, title, a `ProgressBar` (`color="success"`, the default 6 px, `aria-hidden`, AC-51) and the counts (AC-9, AC-25).
- `PlanningEpicsSheet.vue` and the "Epics" button: the sheet as `DrawerPanel` with `SheetGrabber` (AC-35 to AC-41). The sheet's + closes the sheet, puts focus on the Epics button and then opens the New epic modal, so Cancel and Escape return focus there (AC-84).
- The New ticket modal takes a preset of fixed fields. New epic fixes the type to epic and the sprint to none, and a group's + fixes the sprint (AC-72, AC-76 to AC-80). Each sprint card and the Backlog card gain a + in their header actions, shown for a writer (AC-76 to AC-80, AC-83).
- `usePlanningEpicsLayout.js`: measures `#main` with a `ResizeObserver`, as `useSlideGroup.js` observes its element and releases it with `onScopeDispose`, and provides whether the main area is 1024 px or wider and whether the sheet is open. A change to wide closes the sheet (AC-40). The card and the button show and hide through an `@container main` rule at 1024 px so the first paint needs no script.
- `usePlanningEpicsSheetState.js`: the sheet's open state at module level, which the layout writes and the shortcut handler reads, so no board shortcut runs while the sheet is open (AC-86).
- `usePlanningEpicsNavigation.js`: Up, Down, Home and End inside a list, stopping at its ends (AC-45), and one Tab stop per list, the last focused epic of the list or else its first (AC-44). Enter and Space are the button's own keys (AC-49).
- `usePlanningNavigation.js`: when the drawer closes, focus goes to the Epics button for an epic opened from the sheet, to the epic's button for one opened from the card, and otherwise to the row of the ticket, then to the epic's visible button when the ticket is an epic, then to the row that takes Tab (AC-26, AC-69, AC-85).

Classes are named after their component in whole words, searched in `web/src` first, as `CLAUDE.md` requires. The card passes `gap="none"` to any new `Flex` that replaces markup with no gap. UI states checked in a real browser before hand-off: hover, focus, an open menu, the dark theme and 390 px.

### The fixes

`SelectButton.vue`: `.select-button-default .select-button-button` has `height: 32px` and `padding: 0 28px 0 11px` (the working-tree change), which is 34 px with its borders. The small and phone rules are checked in the browser. `useBoardSort.js` labels the `manual` sort "Planning order", and `useLaneSortable.js` (toast) and `useCardMoveKeys.js` (announcement) say "Switch to Planning order to reorder". Tests that spell the old words are updated in the same branch.

### Feature checklist

- **Settings entry:** none. Whether the Done heading is open is kept under `diskette.planning.epics`; the Epic filter is kept with the other filters under `diskette.planning.view`.
- **Keyboard shortcut:** Shift+N on the Planning page opens New epic (AC-74, AC-75), checked against `web/src/composables/useShortcutTable.js`: N is Plan a sprint and Shift+N is free. "/" keeps focusing the page's search.
- **Context menu entry:** none here; DEV-0147 adds the epic's menu.
- **Keyboard navigation:** AC-26, AC-39, AC-44, AC-45, AC-49, AC-74. After the main column, the card's "New epic" button, then its open epics as one Tab stop, then the Done heading, then, while they show, its done epics as one Tab stop; below 1024 px the "Epics" button, whose sheet Escape closes with focus back on the button. Each + button is a control in its group's header actions, in Tab order after the Start or Complete button.
- **Accessibility:** AC-50 to AC-52, AC-54, AC-70, AC-76, AC-78. The + buttons are named "New epic", "New ticket in <sprint name>" and "New ticket in the Backlog"; a fixed field of the modal keeps full-contrast text.
- **Components and styling:** `Sheet`, `ProgressBar`, `TypeGlyph`, `Badge`, `Button`, `DrawerPanel`, `SheetGrabber`, `Scrim`, `FilterPopover`, `SelectButton`; the user approved the list mockup (AC-61).
- **Responsive layout:** AC-1, AC-35 to AC-41, with no sideways page scroll at 390 px.
- **Read-only board:** AC-60, AC-81. A viewer opens epics and sees no + button anywhere.
- **Empty, loading and error states:** AC-55 to AC-58, AC-71. Toasts: none new.
- **Live updates:** AC-59, through `useBoard`'s tickets.
- **CLI, MCP and API parity:** none needed (Layers).
- **Bulk operations:** N/A, the card opens one epic and a + files one ticket.
- **Documentation:** none. The board's sort name appears in the board wiki page only if a page spells "Manual order"; the plan greps `docs/wiki` and `web/` for it.

## Verification Plan

### VP-1: Two sections, the card and its list (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12, AC-56)

- **Preconditions:** this repo's own project on the board in a browser at a main area of 1440 px and of 1208 px (a 1440 px window with the nav sidebar open), light theme, with one epic that has no ticket (a scratch copy, never the source repo).
- **Expectations:** two sections 24 px apart in a centered block; the card 320 px wide, sticky while the page scrolls, its list scrolling alone when it is tall; open epics in planning order, each one button; done epics under a collapsed Done heading; each epic's counts equal the counts of `diskette list` for its tickets (outside the hidden columns), with "ticket" and "point" in the singular for 1.
- **Verified when:** the measured widths are 880 px or less, 24 px and 320 px; the block is at most 1268 px; the counts of three epics equal the CLI's done and total tickets and points; the empty epic reads "0 of 0 tickets done, 0 of 0 points"; `useEpicProgress` is the one function behind the card (the unit test passes).

### VP-2: Removed 2026-11-17

Removed 2026-11-17: it checked the Filter epics field (AC-6, AC-13 to AC-20, AC-53), which the list card does not have.

### VP-3: Removed 2026-11-17

Removed 2026-11-17: it checked expanding an epic into its tickets (AC-21 to AC-24), which the list card does not do. The epic's ticket list is DEV-0114's.

### VP-4: Epic filter and narrowing (covers AC-27, AC-31, AC-32, AC-33, AC-34, AC-52)

- **Preconditions:** the same board at 1440 px and at 390 px.
- **Expectations:** the Epic menu follows Column and lists the card's epics in its order; picking an epic in it narrows the groups with "N of M match"; picking it again removes it; Clear empties it; a reload restores it; on a phone the Filter and sort menu has an Epic row. The card has no control that sets the filter.
- **Verified when:** with the epic picked, every listed row's ticket has that parent and the Epic button's badge reads 1; the group counts equal the filtered rows; Clear leaves no Epic value; a reload with an epic picked shows it picked; the live region read "N tickets match".

### VP-5: Sheets below 1024 px (covers AC-35, AC-36, AC-37, AC-38, AC-39, AC-40, AC-41)

- **Preconditions:** the board at a main area of 900 px and at a 390 px viewport.
- **Expectations:** no card and an "Epics" button in the header; the button opens a 360 px side sheet over a scrim, and at 390 px a bottom sheet with a grabber; the header row holds title, count, the "New epic" button for a writer and the close button, in that order; Escape, the scrim and the close button close it with focus on the "Epics" button; pressing an epic closes the sheet and opens the drawer; widening to 1024 px closes an open sheet.
- **Verified when:** each of the three closes returns focus to the button; the sheet's header order is title, count, +, close; an epic pressed in the sheet closes it and opens its drawer; resizing past 1024 px leaves no sheet and shows the card.

### VP-6: Remembered state (covers AC-42, AC-43)

- **Preconditions:** the board in a browser, the storage empty.
- **Expectations:** opening the Done heading is saved under `diskette.planning.epics` for the project folder; a reload restores it; unreadable storage leaves the heading closed; a saved `expanded` value from an earlier build is ignored.
- **Verified when:** the key holds `done: true`; after a reload Done is open; after the key is set to unreadable text, the card loads with Done closed and no error; after the key is set to `{"<dir>":{"expanded":["ABC-0001"],"done":false}}` the card loads with Done closed and no epic expanded.

### VP-7: Keyboard (covers AC-26, AC-39, AC-44, AC-45, AC-49, AC-69, AC-74, AC-85, AC-86)

- **Preconditions:** the board with several epics, using only the keyboard.
- **Expectations:** Tab reaches the "New epic" button, then the open epics as one stop, then the Done heading, then the done epics as one stop while they show, then leaves the card; Up, Down, Home and End move among the epics and stop at the ends of the open and the done lists; Enter or Space on an epic opens the drawer, and closing it returns focus to that epic's button; Shift+N opens New epic with no menu or modal open and stays quiet while one is; N still opens Plan a sprint; closing the drawer of an epic New epic created puts focus on its button in the card; while the Epics sheet is open, N, Shift+N, C and ? do nothing.
- **Verified when:** each key does what the criterion says, with the focus ring visible, and focus is on the epic's button after the drawer closes, or on the "Epics" button when the drawer was opened from a sheet.

### VP-8: Accessibility (covers AC-50, AC-51, AC-52, AC-54, AC-70, AC-76, AC-78)

- **Preconditions:** the board in both themes, with the accessibility tree and the live region inspected.
- **Expectations:** the card is a `complementary` landmark named "Epics"; the open epics are a list named "Epics" and the done epics a list named "Done epics"; the progress bar is hidden from assistive technology; the + buttons are named "New epic", "New ticket in <sprint name>" and "New ticket in the Backlog"; contrast and focus rings hold in both themes.
- **Verified when:** the landmark and lists appear in the accessibility tree, each + button has its name, and the live region reads the Epic filter's announcement of VP-4.

### VP-9: Empty, loading, error and read-only states (covers AC-55, AC-56, AC-57, AC-58, AC-60, AC-71, AC-81)

- **Preconditions:** a scratch project with no epics; a project loading slowly; a stopped server; a read-only board (`can_write` false).
- **Expectations:** "No epics yet." with the "New epic" button for a writer; a skeleton of the header and three placeholders with no count and no +; the page's error state in the card with no count and no +; a read-only viewer can open epics and sees no + on the card, any sprint card or the Backlog, and Shift+N does nothing.
- **Verified when:** each state shows its text and its buttons; on the read-only board no + button exists and an epic opens the drawer.

### VP-10: Live updates (covers AC-59)

- **Preconditions:** the board open on the Planning page, and a terminal on the same project.
- **Expectations:** `diskette edit` changing a ticket's parent, column, sprint or points, and `diskette new --type epic`, update the card without a reload.
- **Verified when:** within a few seconds the epic's counts and the epic list change to match the CLI's output.

### VP-11: The approved mockup (covers AC-61)

- **Preconditions:** the mockup at `docs/dev/in-progress/DEV-0146/progress/mockup-list/index.html` and the built board, at 1440 px, 1208 px, 900 px and 390 px, light and dark, in the states default, done epics open, sheet, modal, sprint modal, read-only, empty and loading.
- **Expectations:** the card, the sheets, the New epic and New ticket modals and the group + buttons match the mockup, with no other visible difference.
- **Verified when:** the user sees no difference in a side-by-side check in a real browser (a no-change visual check by the user, with no scripted capture), hover, focus, an open menu, the dark theme and 390 px included.

### VP-12: Field height in the New ticket modal (covers AC-62)

- **Preconditions:** the board in a browser at 1440 px and 390 px, the New ticket modal open.
- **Expectations:** the modal's text fields, buttons and select buttons are one height.
- **Verified when:** the computed height of every default-size control in the modal is 34 px, on a phone as well, and the focused and open states do not change it.

### VP-13: Planning order wording (covers AC-63, AC-64)

- **Preconditions:** the board in a browser with a sort other than Planning order chosen.
- **Expectations:** the sort menu names the manual order "Planning order"; moving a card by drag or by keyboard says "Switch to Planning order to reorder".
- **Verified when:** the sort menu has no "Manual order" item, a saved board view with sort `manual` loads as Planning order, the toast and the live region read the new words, and `grep -rn "Manual order" web/src` finds nothing.

### VP-14: Opening an epic from the card (covers AC-25, AC-26, AC-41, AC-49)

- **Preconditions:** the board at 1440 px and at 900 px, with epics that have tickets.
- **Expectations:** pressing an epic in the card, or Enter or Space on it, opens it in the ticket drawer over the page; closing the drawer returns focus to that epic's button; from the sheet, the sheet closes and focus returns to the "Epics" button.
- **Verified when:** the drawer shows the epic's code; `document.activeElement` is the epic's `[data-epic]` button after Escape; from a sheet it is the `[data-epics-button]`.

### VP-15: New epic (covers AC-70, AC-72, AC-73, AC-74, AC-75, AC-82, AC-83, AC-84)

- **Preconditions:** a writable board on the Planning page at 1440 px and 390 px.
- **Expectations:** the + in the card header and Shift+N open the New ticket modal titled "New epic", Type fixed to Epic and disabled at full contrast and skipped by Tab, Sprint "No sprint" and disabled; creating files the epic, opens it in the drawer and adds it to the card; the C shortcut and a lane's button still open "New ticket" with every field open; the Keyboard shortcuts modal lists "New epic" with Shift+N for a writer.
- **Verified when:** the modal's title and the two disabled controls read as stated, Tab skips them, the new epic's code is in the card and the drawer, and `diskette list --type epic` shows it.

### VP-16: A ticket from a group's + (covers AC-76, AC-77, AC-78, AC-79, AC-80, AC-83)

- **Preconditions:** a writable board with an active sprint, a planned sprint, a closed sprint and the Backlog, at 1440 px and 390 px.
- **Expectations:** the active and planned sprint cards have a + after Start or Complete and before the more button, the closed sprint has none, the Backlog has one; each opens "New ticket" with Sprint fixed to that group and the Epic item of Type disabled; creating files the ticket in that group and opens it in the drawer; at 390 px the Start or Complete button is in the card's body and the + stays in the header.
- **Verified when:** the new ticket's `sprint` equals the group's code (empty for the Backlog) in `diskette list`, and its row is in that card.

## Amendments

- 2026-11-16, design: AC-69 added. A ticket opened from a sheet closes the sheet first (AC-41), so its line is gone when the drawer closes; the user chose the "Epics" button as the place focus returns to. The user also approved, with the shapes, each closed sprint as its own heading inside an epic's "Closed sprints" fold, newest first; arrow keys that stop at the end of the open and the done epic lists; and the card shown when the project has no sprint.
- 2026-11-16, review: AC-44 changed from "the focused epic's "Show only its tickets" button shall follow it in Tab order" to "the focused epic's "Show only its tickets" button and, while it is expanded, its "Closed sprints" heading shall follow it in Tab order". The whole-ticket review found every funnel and every expanded epic's fold to be a Tab stop; the fold needs a keyboard path, so it follows its epic as the funnel does.

- 2026-11-17, review: AC-5 changed from "the title "Epics", a count badge of the epics it lists, and the Filter epics field" to "the title "Epics" and a count badge of the epics it lists". The Filter epics field left the card with the rework (progress/rework.md, decision 3).
- 2026-11-17, review: AC-6, AC-13, AC-14, AC-15, AC-16, AC-17, AC-18, AC-19, AC-20 and AC-53 removed. The Filter epics field, its marks, its count, its empty state, its text and its announcement went with the expanded tree; the card is a short list.
- 2026-11-17, review: AC-21, AC-22, AC-23 and AC-24 removed. An epic no longer expands into its tickets in the card; it opens in the ticket drawer, whose ticket list is DEV-0114.
- 2026-11-17, review: AC-28, AC-29, AC-30, AC-65 and AC-66 removed. The epic funnel button went with the expanded tree, and the Epic filter is set from the Epic menu only.
- 2026-11-17, review: AC-46, AC-47, AC-48 and AC-68 removed. Epics no longer expand and the card has no ticket lines; Enter, Space and the click open the epic (AC-49).
- 2026-11-17, review: AC-67 removed. The card has no ticket lines to carry a column name.
- 2026-11-17, review: AC-9 changed from "each epic's code, its title, a progress bar ... and the counts "18 of 26 tickets done, 99 of 120 points"" to "each epic as one button with the epic glyph, its code, its title, a progress bar ... and the counts "6 of 14 tickets done, 31 of 66 points", singular for 1". The epic is one button that opens the drawer.
- 2026-11-17, review: AC-25 changed from "When a ticket line in the Epics card is picked ... open that ticket" to "When an epic's button in the Epics card is pressed ... open that epic". The card lists epics only.
- 2026-11-17, review: AC-26 changed from "return focus to that ticket line" to "return focus to that epic's button". The card has no ticket lines.
- 2026-11-17, review: AC-38 changed from "the Filter epics field between the count and the close button" to "the "New epic" button for a writer, and a close button, the close button last". The sheet shows the card's new header.
- 2026-11-17, review: AC-41 changed from "When a ticket line in a sheet is picked" to "When an epic's button in a sheet is pressed". The sheet lists epics only.
- 2026-11-17, review: AC-42 changed from "expands or collapses an epic or opens or closes the Done heading ... save the choice" to "opens or closes the Done heading ... save the choice", and AC-43 changed from "restore the saved expanded epics and Done heading ... and drop an epic the project no longer has" to "restore the saved Done heading, ignore a saved `expanded` value from an earlier build". Epics no longer expand, so only the Done choice is kept.
- 2026-11-17, review: AC-44 changed from "the focused epic's "Show only its tickets" button and ... its "Closed sprints" heading shall follow it in Tab order" to "the "New epic" button, then its epics as one Tab stop, then the Done heading in Tab order". The funnel and the fold left the card; the + button joined it.
- 2026-11-17, review: AC-45 changed from "Up or Down is pressed on an epic or a ticket line ... in the same list" to "on an epic's button ... stopping at the ends of the open list and of the done list". The card has no ticket lines.
- 2026-11-17, review: AC-49 changed from "When Enter is pressed on a ticket line" to "When Enter or Space is pressed on an epic's button". Enter and Space are the epic button's own keys.
- 2026-11-17, review: AC-50 changed from "its epic list a tree, with `aria-expanded` on each epic" to "its open epics a list named "Epics" and its done epics a list named "Done epics"". The tree role went with the expansion.
- 2026-11-17, review: AC-54 changed from "...and shall follow reduced motion for the expand motion" to "...in both themes". Nothing in the card expands.
- 2026-11-17, review: AC-55 changed from "No epics yet." "with no Filter epics field" to "and, for a writer, show the "New epic" button". AC-56 changed from "its expanded body shall read "No tickets yet." and its counts ..." to "its counts shall read ...". AC-57 and AC-58 changed to add "no count and no "New epic" button". The card has no field and no expanded body, and gains the + button.
- 2026-11-17, review: AC-59 changed from "update its counts, its grouped tickets and its list" to "update its counts and its list". The card has no grouped tickets.
- 2026-11-17, review: AC-60 changed from "let the viewer expand epics, filter epics, open tickets and pick an epic for the Epic filter" to "show no "New epic" button and ... open epics in the ticket drawer, read-only". The card has no expansion, field or funnel.
- 2026-11-17, review: AC-61 changed from "the mockup at `progress/mockup/` that the user approved on 2026-11-16 ... in both themes" to "the mockup at `progress/mockup-list/index.html` that the user approved on 2026-11-17 ... in the states default, done epics open, sheet, modal, sprint modal, read-only, empty and loading". The list mockup supersedes the tree mockup for the card.
- 2026-11-17, review: AC-69 changed from "the drawer opened from a ticket line in a sheet" to "the drawer opened from an epic's button in a sheet". The sheet lists epics only.
- 2026-11-17, review: AC-70 to AC-83 added, and US-18 to US-20 added. The card's "New epic" button and Shift+N move here from DEV-0147, the + on the active and planned sprint cards and the Backlog card is new, and the New ticket modal takes preset, fixed fields (progress/rework.md, decisions 10 to 16).
- 2026-11-17, review: US-4 and US-5 removed, US-6, US-7, US-9 to US-15 reworded, and VP-2 and VP-3 removed, VP-1, VP-4 to VP-11 changed, VP-14 to VP-16 added. They follow the criteria above.
- 2026-11-17, review: AC-84 added. The sheet traps Tab and the modal has its own trap, so the sheet's + closes the sheet first, as opening an epic from the sheet does (AC-41), and the modal's opener is the "Epics" button that still exists after the sheet closes.
- 2026-11-17, review: AC-44 changed from "then its epics as one Tab stop, then the Done heading" to "then its open epics as one Tab stop, then the Done heading, then, while they show, its done epics as one Tab stop". With one stop for both lists and arrows that stop at each list's end, no key reached a done epic while an open epic existed.
- 2026-11-17, review: AC-85 added. A new epic's drawer has no opener in the card, and an epic has no row, so focus fell to the first row of the main column.
- 2026-11-17, review: AC-86 added. The sheet is a modal dialog with its own focus trap, and a shortcut that opened a modal over it left two traps fighting over Tab.
