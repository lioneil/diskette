# Show the epics and their tickets in an Epics card beside the Planning page's sprints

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

**US-4. As someone with many epics**, _I want to filter the card's epics by code or title_, **so that** _I find one without scrolling_. Where: this ticket.

**US-5. As someone planning a sprint**, _I want to expand an epic into its tickets grouped by sprint_, **so that** _I see which of its tickets are planned and which are still in the Backlog_. Where: this ticket.

**US-6. As someone reading an epic's tickets**, _I want to open one in the ticket drawer_, **so that** _I read or change it without leaving the page_. Where: exists: `web/src/components/planning/PlanningMainWindow.vue` renders `ItemDetail` for the route's ticket code (`useTicketRoute`); the card only sets the route.

**US-7. As someone planning an epic's remaining work into sprints**, _I want to narrow the sprints and the Backlog to one epic's tickets with an Epic filter_, **so that** _I place only its tickets_. Where: this ticket.

**US-8. As someone on a narrower window or a phone**, _I want the card in a sheet opened from an "Epics" button_, **so that** _the card does not crowd the sprints_. Where: this ticket.

**US-9. As someone who remembers how I left the card**, _I want the expanded epics and the Done heading kept_, **so that** _the card is as I left it after a reload_. Where: this ticket.

**US-10. As someone using only the keyboard**, _I want to reach and operate the card, its search field, its Epic filter button and its sheet without a mouse_, **so that** _every part of the feature works from the keyboard_. Where: this ticket.

**US-11. As someone using a screen reader**, _I want the card's structure, each epic's filter state, its filtering and its narrowing announced_, **so that** _I know what the card shows and what changed_. Where: this ticket.

**US-12. As someone opening the page with no epics, a slow load or a failed load**, _I want the card to say what is happening_, **so that** _an empty card is never a mystery_. Where: this ticket.

**US-13. As someone with the page open while an epic or a ticket changes from the CLI, an agent or another browser**, _I want the card to update without a reload_, **so that** _the page stays true without my help_. Where: exists: `web/src/composables/useBoard.js` holds the tickets that the board's live updates reload (`useLiveUpdates`), and the card derives everything from them.

**US-14. As a viewer without write access**, _I want to read the card, expand epics, open tickets and narrow the page_, **so that** _I get the same overview_. Where: this ticket.

**US-15. As the person who approved the design**, _I want the built card, sheets and Epic filter to match the approved mockup_, **so that** _no visible difference is a surprise_. Where: this ticket.

**US-16. As someone filing a ticket in the New ticket modal**, _I want every field the same height_, **so that** _the form lines up_. Where: this ticket.

**US-17. As someone moving a card on the board under a sort other than the manual order**, _I want the sort and the hint to call it "Planning order"_, **so that** _the board and the Planning page name the same order the same way_. Where: this ticket.

## Acceptance Criteria

- AC-1: While the layout's main area is 1024 px wide or wider, the Planning page shall show its main column and the Epics card as two sections 24 px apart, in one block at most 1268 px wide, centered in the main area. (US-1)
- AC-2: While the main area is 1024 px wide or wider, the Epics card shall be 320 px wide. (US-1)
- AC-3: While the main area is 1024 px wide or wider, the Epics card shall stay in view under the page header as the main column scrolls. (US-1)
- AC-4: While the Epics card is taller than the window, the card shall scroll its epic list on its own. (US-1)
- AC-5: The Epics card shall have a header row with the title "Epics", a count badge of the epics it lists, and the Filter epics field. (US-1, US-4)
- AC-6: The Filter epics field shall grow to fill the rest of the header row after the count, 24 px from the count, with no "/" hint. (US-4)
- AC-7: The Epics card shall list every epic outside the hidden columns, the open epics in planning order. (US-2)
- AC-8: The Epics card shall list the done epics, those in a column of `workflow.resolved`, under a "Done" heading that is collapsed until the viewer opens it. (US-2)
- AC-9: The Epics card shall show each epic's code, its title, a progress bar of its tickets done over its tickets, and the counts "18 of 26 tickets done, 99 of 120 points" with the epic's own numbers. (US-2, US-3)
- AC-10: The epic counting function shall count as an epic's tickets those whose `parent` is the epic's code and that are in no hidden column. (US-3)
- AC-11: The epic counting function shall count a ticket as done when its column is in `workflow.resolved`. (US-3)
- AC-12: The Epics card shall take every epic's counts from the one `useEpicProgress` composable that DEV-0114 and DEV-0054 reuse. (US-3)
- AC-13: When text is typed in the Filter epics field, the Epics card shall list only the epics whose code or title contains the text, ignoring case, done epics included. (US-4)
- AC-14: While the Filter epics text matches a done epic, the Epics card shall show the Done heading open. (US-4)
- AC-15: While the Filter epics field holds text, the Epics card shall mark the matched text in each listed epic's code and title with `HighlightedText`. (US-4)
- AC-16: While the Filter epics field holds text, the count badge shall read "N of M", with N the matching epics and M every epic. (US-4)
- AC-17: If no epic matches the Filter epics text, then the Epics card shall read "No epics match." under the field. (US-4, US-12)
- AC-18: The Filter epics text shall last until the page is reloaded and shall not be saved to browser storage. (US-4)
- AC-19: The Filter epics field shall leave "/" to the page's search field. (US-4, US-10)
- AC-20: When Escape is pressed in the Filter epics field while it holds text, the field shall clear its text. (US-4, US-10)
- AC-21: When an epic is expanded, the Epics card shall list its tickets top-down under the active sprint, each planned sprint, and the Backlog, each as its own heading, in planning order inside each. (US-5)
- AC-22: When an epic is expanded, the Epics card shall list the epic's tickets in closed sprints under a "Closed sprints" heading with their count, collapsed until the viewer opens it. (US-5)
- AC-23: When an expanded epic has no ticket in a group, the Epics card shall leave that group's heading out. (US-5)
- AC-24: The Epics card shall show each ticket line with its type glyph, code, title of up to two lines, column dot and points badge. (US-5)
- AC-25: When a ticket line in the Epics card is picked, the Planning page shall open that ticket in the ticket drawer. (US-6)
- AC-26: When the drawer opened from a ticket line is closed, the Epics card shall return focus to that ticket line. (US-6, US-10)
- AC-27: The Planning header's filter menus shall include an "Epic" menu after Column, with the epics the card lists as its options in the card's order, each option reading the epic's code and title. (US-7)
- AC-28: When "Show only its tickets" is pressed on an epic that is not in the Epic filter, the Planning page shall add the epic's code to the Epic filter. (US-7)
- AC-29: When "Show all tickets" is pressed on an epic that is in the Epic filter, the Planning page shall remove the epic's code from the Epic filter. (US-7)
- AC-30: While an epic is in the Epic filter, the Epics card shall mark that epic as picked with the accent tint and border. (US-7)
- AC-31: While the Epic filter holds codes, the Planning page's groups shall list only the tickets whose `parent` is one of those codes, with each group's match count, such as "26 of 52 match", following. (US-7)
- AC-32: When Clear is pressed in the Planning header, the Planning page shall empty the Epic filter with the other filters. (US-7)
- AC-33: While the viewport is 760 px wide or narrower, the Planning page's Filter and sort menu shall list the Epic filter's epics under an "Epic" row, as it does for the other filters. (US-7, US-8)
- AC-34: When the page restarts in the same browser, the Planning page shall restore the Epic filter with the other filters and keep an empty Epic filter for any part it cannot read. (US-7)
- AC-35: While the main area is narrower than 1024 px, the Planning page shall hide the Epics card and show an "Epics" button in the page header. (US-8)
- AC-36: When the "Epics" button is pressed, the Planning page shall open the card as a side sheet, 360 px wide, over a scrim. (US-8)
- AC-37: While the viewport is 760 px wide or narrower, when the "Epics" button is pressed, the Planning page shall open the card as a bottom sheet with a grabber, 80% of the window high, over a scrim. (US-8)
- AC-38: The side sheet and the bottom sheet shall show the card's title, count badge, Filter epics field and a close button in one header row, with the field between the count and the close button. (US-8)
- AC-39: When Escape is pressed, the scrim is picked or the close button is pressed in a sheet, the sheet shall close and return focus to the "Epics" button. (US-8, US-10)
- AC-40: When the main area grows to 1024 px or wider while a sheet is open, the Planning page shall close the sheet and show the card beside the sprints. (US-8)
- AC-41: When a ticket line in a sheet is picked, the sheet shall close and the ticket drawer shall open. (US-6, US-8)
- AC-42: When the viewer expands or collapses an epic or opens or closes the Done heading, the Epics card shall save the choice under `diskette.planning.epics` for the project folder. (US-9)
- AC-43: When the page loads, the Epics card shall restore the saved expanded epics and Done heading, keep each part it cannot read at its default, and drop an epic the project no longer has. (US-9)
- AC-44: While focus is in the Epics card, the card's epics shall be one Tab stop, the focused epic's "Show only its tickets" button and, while it is expanded, its "Closed sprints" heading shall follow it in Tab order, and Tab from the card shall reach the next control after it. (US-10)
- AC-45: When Up or Down is pressed on an epic or a ticket line, the Epics card shall move focus to the previous or next epic or ticket line in the same list, and Home or End shall move it to the first or last. (US-10)
- AC-46: When Enter or Right is pressed on a collapsed epic, the Epics card shall expand it and move focus to its first ticket line, and when the epic has no ticket, the card shall expand it and keep focus on the epic. (US-10)
- AC-47: When Enter or Right is pressed on an expanded epic, the Epics card shall move focus to its first ticket line. (US-10)
- AC-48: When Left is pressed on a ticket line, the Epics card shall move focus to its epic. (US-10)
- AC-49: When Enter is pressed on a ticket line, the Planning page shall open that ticket in the ticket drawer. (US-6, US-10)
- AC-50: The Epics card shall be a `complementary` landmark named "Epics" and its epic list a tree, with `aria-expanded` on each epic. (US-11)
- AC-51: The Epics card shall hide each epic's progress bar from assistive technology, the counts beside it giving the same numbers. (US-11)
- AC-52: When the Epic filter changes, the Planning page shall announce the number of tickets that match through `useAnnounce`, as it does for the other filters. (US-7, US-11)
- AC-53: When the Filter epics text pauses for 500 ms, the Epics card shall announce "N epics match", "1 epic matches" or "No epics match" through `useAnnounce`. (US-4, US-11)
- AC-54: The Epics card shall use the board's color tokens and focus rings in both themes, and shall follow reduced motion for the expand motion. (US-11)
- AC-55: If the project has no epic, then the Epics card shall read "No epics yet." with no Filter epics field. (US-12)
- AC-56: If an epic has no ticket, then its expanded body shall read "No tickets yet." and its counts shall read "0 of 0 tickets done, 0 of 0 points". (US-12)
- AC-57: While the Planning page loads, the Epics card shall show its header and three epic placeholders as a skeleton. (US-12)
- AC-58: If the Planning page fails to load, then the Epics card shall show the page's error state in place of the epic list. (US-12)
- AC-59: When a ticket's parent, column, sprint or points change, or an epic is added, archived or deleted, from the CLI, an agent or another browser, the Epics card shall update its counts, its grouped tickets and its list without a reload. (US-13)
- AC-60: While the board is read-only, the Epics card shall let the viewer expand epics, filter epics, open tickets and pick an epic for the Epic filter. (US-14)
- AC-61: The Epics card, the sheets and the Epic filter shall match the mockup at `progress/mockup/` that the user approved on 2026-11-16, at 1440 px, 1208 px, 900 px and 390 px in both themes. (US-15)
- AC-62: The New ticket modal's default `SelectButton` shall be 34 px high, the height of a default `TextField` and a default `Button`, on a phone as well. (US-16)
- AC-63: The board's sort menu shall name the manual order "Planning order". (US-17)
- AC-64: When a card is moved under a sort other than Planning order, the board shall say "Switch to Planning order to reorder", in the toast and in the screen reader announcement. (US-17)
- AC-65: While an epic is in the Epic filter, the epic's filter button shall have `aria-pressed` true and the accessible name "Show all tickets: <code>", and otherwise `aria-pressed` false and the name "Show only its tickets: <code>". (US-7, US-11)
- AC-66: While an epic is picked, the Epics card shall keep that epic's filter button visible, and otherwise show it on hover and on focus. (US-7)
- AC-67: The Epics card shall give each ticket line a hidden text with its column's name. (US-11)
- AC-68: When Left is pressed on an expanded epic, the Epics card shall collapse the epic. (US-10)
- AC-69: When the drawer opened from a ticket line in a sheet is closed, the Planning page shall return focus to the "Epics" button. (US-6, US-10)

## Design

### Layers

The web board only. Everything the card shows comes from the tickets the page already loads: `useBoard().tickets` and `ordered` (`listTickets()` in `web/src/api/tickets.js`, whose `Ticket` carries `parent`, `sprint`, `column`, `points`, `type`), `columns` with `resolved` and `hidden` from the meta (`web/src/api/meta.js`), and the sprints from `useSprints`. The server, the API, the CLI and the MCP tools need no change:
- The server and `/api/v1/tickets` already return every ticket with its `parent` (`parent TEXT` in `internal/index/index.go`, `Parent` in `internal/httpserver/writes.go`) and leave the hidden columns out unless `all=1`.
- The CLI and agents can list an epic's tickets once DEV-0054 adds `parent=` to the list query. No `parent` term exists in `internal/index` today, so this ticket does not claim it.
- DEV-0054's Epics page and DEV-0114's drawer reuse `useEpicProgress`. Their server-side counting, if any, is their own work.

### The epic counting: `web/src/composables/useEpicProgress.js`

Created here. Takes the epic's code and returns `{ tickets, done, total, donePoints, totalPoints, percent }` from `useBoard`'s `tickets` and `columns`: the tickets whose `parent` is the code, done when `columns` marks their column `resolved`, `percent` the rounded done over total, 0 when total is 0 (AC-9, AC-10, AC-11, AC-12, AC-56). Tickets with no points count 0 points. Tests: `web/tests/useEpicProgress.test.js`, with a ticket of another epic, a done ticket, one with no points and an epic with none.

### The epics list and its state: `web/src/composables/usePlanningEpics.js`

Shared state, as `usePlanningCollapse.js` does it: module-level refs, watchers created once in a detached `effectScope`, restored from storage once the project folder (`meta.dir`) is known. It provides the open and done epics (`type: 'epic'` tickets of `ordered`, split by `resolved`, AC-7, AC-8), the Filter epics text and the epics that match it (AC-13 to AC-18), the expanded set and the Done heading's state (AC-42, AC-43), and the epic's tickets by group (AC-21 to AC-23, using `usePlanningGroups`' `active`, `planned`, `closed`). The Done heading opens while a done epic matches the text and is otherwise the viewer's choice (AC-14). The announcement of AC-53 is a watcher with the 500 ms pause of `usePlanningFilterAnnouncement.js` (`ANNOUNCE_DELAY`), cleared with `onScopeDispose`. `PREFERENCES.planningEpics` is added to `web/src/preferences.js` with a comment. Tests: `web/tests/usePlanningEpics.test.js` (order, search, done epics, the Done heading, grouping, restore with unreadable storage).

### The Epic filter: `usePlanningView.js`, `useTicketView.js`

`DEFAULT_FILTERS` gains `epic: []`, so `restore` reads it and `clear` empties it (AC-32, AC-34). `matchesFilters` gains `if (f.epic?.length && !f.epic.includes(t.parent)) return false;` (AC-31). `menus` gains the `epic` entry after `column`, built from the open and done epics in the card's order, with the chosen codes that are gone kept (AC-27). `usePlanningFilterMenu.js` needs no change (AC-33), and the page's `watch(filters, ..., { deep: true })` in `usePlanningFilterAnnouncement.js` announces the new match count (AC-52). The card's funnel button adds or removes the epic's code in `filters.epic` (AC-28, AC-29, AC-30). Tests extend `web/tests/usePlanningView.test.js` and `web/tests/usePlanningFilter.test.js`.

### The page: `PlanningMainWindow.vue` and the components of the card

`.planning-main-window-page` becomes the centered block of two sections (AC-1 to AC-4). The card is sticky at the page header's height plus the page's 16 px padding, and its list scrolls on its own. The components are named here and their shapes (files and pseudo-code) are approved by the user before any is written:
- `PlanningEpics.vue`, the card: a `Sheet` with the header row, the `SearchInput`, the tree, and the empty, loading and no-match states (AC-5, AC-6, AC-17, AC-55, AC-57, AC-58).
- `PlanningEpic.vue`, one epic: the chevron, summary, `ProgressBar` (`color="success"`, the default 6 px, `aria-hidden`, AC-51) and the funnel button (AC-9, AC-28 to AC-30, AC-65, AC-66).
- `PlanningEpicTickets.vue` and `PlanningEpicTicket.vue`: the grouped tickets and one ticket line (AC-21 to AC-24).
- `PlanningEpicsSheet.vue` and the "Epics" button: the sheet as `DrawerPanel` with `SheetGrabber` (AC-35 to AC-41).
- `usePlanningEpicsLayout.js`: measures `#main` with a `ResizeObserver`, as `useSlideGroup.js` observes its element and releases it with `onScopeDispose`, and provides whether the main area is 1024 px or wider, whether the sheet is open, and the phone state from `useMediaQuery('(max-width: 760px)')`. A change to wide closes the sheet (AC-40). The card and the button show and hide through an `@container main` rule at 1024 px so the first paint needs no script.
- `usePlanningEpicsNavigation.js`: the roving tabindex and keys of AC-44 to AC-49, as `usePlanningNavigation.js` does for the rows, with `usePlanningFocus.js`'s pattern of focusing after the next tick. Focus returns to the ticket line when the drawer closes (AC-26). Neither the drawer nor `useTicketRoute` returns focus to an opener today, so this is new work here; the plan confirms this in the browser before it adds code.

Classes are named after their component in whole words, searched in `web/src` first, as `CLAUDE.md` requires. The card passes `gap="none"` to any new `Flex` that replaces markup with no gap. UI states checked in a real browser before hand-off: hover, focus, an open menu, the dark theme and 390 px.

### The fixes

`SelectButton.vue`: `.select-button-default .select-button-button` has `height: 32px` and `padding: 0 28px 0 11px` (the working-tree change), which is 34 px with its borders. The small and phone rules are checked in the browser. `useBoardSort.js` labels the `manual` sort "Planning order", and `useLaneSortable.js` (toast) and `useCardMoveKeys.js` (announcement) say "Switch to Planning order to reorder". Tests that spell the old words are updated in the same branch.

### Feature checklist

- **Settings entry:** none. The expanded epics and the Done heading are kept under `diskette.planning.epics`; the Epic filter is kept with the other filters under `diskette.planning.view`.
- **Keyboard shortcut:** none new. "/" keeps focusing the page's search (AC-19).
- **Context menu entry:** none here; DEV-0147 adds the epic's menu.
- **Keyboard navigation:** AC-19, AC-20, AC-26, AC-39, AC-44 to AC-49, AC-68. After the page's search, the Epics button (below 1024 px) or, after the main column, the card's search field, then its epics. Escape in a sheet closes it and focus returns to the "Epics" button.
- **Accessibility:** AC-50 to AC-54, AC-65, AC-67. The funnel button has the accessible name "Show only its tickets: DEV-0017" and "Show all tickets: DEV-0017" while picked.
- **Components and styling:** `Sheet`, `ProgressBar`, `TypeGlyph`, `StatusDot`, `Badge`, `SearchInput`, `HighlightedText`, `DrawerPanel`, `SheetGrabber`, `Scrim`, `FilterPopover`; new components are listed above. The mockup is approved (AC-61).
- **Responsive layout:** AC-1, AC-35 to AC-41, with no sideways page scroll at 390 px.
- **Read-only board:** AC-60. The card has no write action, so `can_write` changes nothing.
- **Empty, loading and error states:** AC-17, AC-55 to AC-58. Toasts: none.
- **Live updates:** AC-59, through `useBoard`'s tickets.
- **CLI, MCP and API parity:** none needed (Layers).
- **Bulk operations:** N/A, the card reads epics.
- **Documentation:** none. The board's sort name appears in the board wiki page only if a page spells "Manual order"; the plan greps `docs/wiki` and `web/` for it.

## Verification Plan

### VP-1: Two sections, the card and its list (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12, AC-56)

- **Preconditions:** this repo's own project on the board in a browser at a main area of 1440 px and of 1208 px (a 1440 px window with the nav sidebar open), light theme, with one epic that has no ticket (a scratch copy, never the source repo).
- **Expectations:** two sections 24 px apart in a centered block; the card 320 px wide, sticky while the page scrolls, its list scrolling alone when it is tall; open epics in planning order; done epics under a collapsed Done heading; each epic's counts equal the counts of `diskette list` for its tickets (outside the hidden columns).
- **Verified when:** the measured widths are 880 px or less, 24 px and 320 px; the block is at most 1268 px; the counts of three epics equal the CLI's done and total tickets and points; the empty epic reads "0 of 0 tickets done, 0 of 0 points"; `useEpicProgress` is the one function behind the card (the unit test passes).

### VP-2: Filter epics (covers AC-6, AC-13, AC-14, AC-15, AC-16, AC-17, AC-18, AC-19, AC-20, AC-53)

- **Preconditions:** the same board with open and done epics.
- **Expectations:** the field is in the header row after the count, 24 px from it; typing narrows by code or title, case-insensitive, done epics included; matches are marked; the count reads "N of M"; no match reads "No epics match."
- **Verified when:** a text that matches a done epic opens the Done heading and marks the match; an unmatched text shows "No epics match." and the badge "0 of M"; "/" focuses the page's search; Escape clears the text; a reload empties the field; the screen reader announcement reads the count after a pause (read in the live region).

### VP-3: Expanding an epic (covers AC-21, AC-22, AC-23, AC-24, AC-25, AC-41)

- **Preconditions:** an epic with tickets in the active sprint, a planned sprint, the Backlog and a closed sprint.
- **Expectations:** the groups appear in that order, in planning order inside each; the closed sprints fold under a collapsed heading with a count; a group with no ticket is absent; each line has glyph, code, title of two lines, dot and points; picking a line opens the drawer.
- **Verified when:** the headings and lines match `diskette list parent=<code>` after DEV-0054 or the board's own data; picking a line opens the drawer for its code.

### VP-4: Epic filter and narrowing (covers AC-27, AC-28, AC-29, AC-30, AC-31, AC-32, AC-33, AC-34, AC-52, AC-65, AC-66)

- **Preconditions:** the same board at 1440 px and at 390 px.
- **Expectations:** the Epic menu follows Column and lists the card's epics in its order; the funnel adds the epic to the Epic filter, marks it picked and narrows the groups with "N of M match"; pressing it again removes it; Clear empties it; a reload restores it; on a phone the Filter and sort menu has an Epic row.
- **Verified when:** with the epic picked, every listed row's ticket has that parent and the Epic button's badge reads 1; the group counts equal the filtered rows; Clear leaves no Epic value; a reload with an epic picked shows it picked; the live region read "N tickets match".

### VP-5: Sheets below 1024 px (covers AC-35, AC-36, AC-37, AC-38, AC-39, AC-40)

- **Preconditions:** the board at a main area of 900 px and at a 390 px viewport.
- **Expectations:** no card and an "Epics" button in the header; the button opens a 360 px side sheet over a scrim, and at 390 px a bottom sheet with a grabber; the header row holds title, count, field and close button; Escape, the scrim and the close button close it with focus on the "Epics" button; widening to 1024 px closes an open sheet.
- **Verified when:** each of the three closes returns focus to the button; the sheet's header order is title, count, field, close; resizing past 1024 px leaves no sheet and shows the card.

### VP-6: Remembered state (covers AC-18, AC-42, AC-43)

- **Preconditions:** the board in a browser, the storage empty.
- **Expectations:** expanding two epics and opening Done is saved under `diskette.planning.epics` for the project folder; a reload restores them; unreadable storage leaves the defaults; an epic that is gone is dropped.
- **Verified when:** the key holds the two codes and `done: true`; after a reload both are expanded and Done is open; after the key is set to unreadable text, the card loads with nothing expanded and no error; archiving an epic and reloading removes its code from the key.

### VP-7: Keyboard (covers AC-19, AC-20, AC-26, AC-39, AC-44, AC-45, AC-46, AC-47, AC-48, AC-49, AC-68, AC-69)

- **Preconditions:** the board with several epics, one with tickets, using only the keyboard.
- **Expectations:** the epics are one Tab stop; Tab goes to the focused epic's funnel button, then out of the card; Up, Down, Home and End move among epics, or among an epic's ticket lines; Enter or Right expands and moves into the tickets; Left returns to the epic from a ticket line and collapses an expanded epic; Enter on a ticket line opens the drawer, and closing it returns focus to the line.
- **Verified when:** each key does what the criterion says, with the focus ring visible, and focus is on the ticket line after the drawer closes, or on the "Epics" button when the drawer was opened from a sheet.

### VP-8: Accessibility (covers AC-50, AC-51, AC-52, AC-53, AC-54, AC-65, AC-67)

- **Preconditions:** the board in both themes, with the accessibility tree and the live region inspected.
- **Expectations:** the card is a `complementary` landmark named "Epics"; the epic list is a tree with `aria-expanded`; the progress bar is hidden from assistive technology; each ticket line's accessible name includes its column; contrast and focus rings hold in both themes; the expand motion stops under reduced motion.
- **Verified when:** the tree and landmark appear in the accessibility tree, the funnel's name and `aria-pressed` match the picked state, the live region reads the announcements of VP-2 and VP-4, and no animation runs with `prefers-reduced-motion: reduce`.

### VP-9: Empty, loading, error and read-only states (covers AC-55, AC-56, AC-57, AC-58, AC-60)

- **Preconditions:** a scratch project with no epics; a project loading slowly; a stopped server; a read-only board (`can_write` false).
- **Expectations:** "No epics yet." with no field; a skeleton of the header and three placeholders; the page's error state in the card; a read-only viewer can still expand, filter, open and pick.
- **Verified when:** each state shows its text; on the read-only board the funnel and the expand work and no write control exists.

### VP-10: Live updates (covers AC-59)

- **Preconditions:** the board open on the Planning page, and a terminal on the same project.
- **Expectations:** `diskette edit` changing a ticket's parent, column, sprint or points, and `diskette new --type epic`, update the card without a reload.
- **Verified when:** within a few seconds the epic's counts, its grouped tickets and the epic list change to match the CLI's output.

### VP-11: The approved mockup (covers AC-61)

- **Preconditions:** the mockup at `docs/dev/in-progress/DEV-0146/progress/mockup/index.html` and the built board, at 1440 px, 1208 px, 900 px and 390 px, light and dark, in the states default, one epic expanded, an epic picked, Done open, sheet, search, no match, no tickets, no epics and loading.
- **Expectations:** the card, the sheets and the Epic filter match the mockup, with no other visible difference.
- **Verified when:** the user sees no difference in a side-by-side check in a real browser (a no-change visual check by the user, with no scripted capture), hover, focus, an open menu, the dark theme and 390 px included.

### VP-12: Field height in the New ticket modal (covers AC-62)

- **Preconditions:** the board in a browser at 1440 px and 390 px, the New ticket modal open.
- **Expectations:** the modal's text fields, buttons and select buttons are one height.
- **Verified when:** the computed height of every default-size control in the modal is 34 px, on a phone as well, and the focused and open states do not change it.

### VP-13: Planning order wording (covers AC-63, AC-64)

- **Preconditions:** the board in a browser with a sort other than Planning order chosen.
- **Expectations:** the sort menu names the manual order "Planning order"; moving a card by drag or by keyboard says "Switch to Planning order to reorder".
- **Verified when:** the sort menu has no "Manual order" item, a saved board view with sort `manual` loads as Planning order, the toast and the live region read the new words, and `grep -rn "Manual order" web/src` finds nothing.

## Amendments

- 2026-11-16, design: AC-69 added. A ticket opened from a sheet closes the sheet first (AC-41), so its line is gone when the drawer closes; the user chose the "Epics" button as the place focus returns to. The user also approved, with the shapes, each closed sprint as its own heading inside an epic's "Closed sprints" fold, newest first; arrow keys that stop at the end of the open and the done epic lists; and the card shown when the project has no sprint.
- 2026-11-16, review: AC-44 changed from "the focused epic's "Show only its tickets" button shall follow it in Tab order" to "the focused epic's "Show only its tickets" button and, while it is expanded, its "Closed sprints" heading shall follow it in Tab order". The whole-ticket review found every funnel and every expanded epic's fold to be a Tab stop; the fold needs a keyboard path, so it follows its epic as the funnel does.
