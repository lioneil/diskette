# Show only the active sprint's tickets on the board

*Mockup approved 2026-11-25: progress/mockup/index.html beside this file.*

While a project uses sprints and one is active, the web board shows only that sprint's tickets, with no Sprint filter to set or clear; every ticket in the repository stays on the Tickets page. With sprints on and no sprint active, the board shows every ticket under a "No active sprint" banner whose buttons plan a sprint or turn sprints off; with sprints off it shows every ticket and no banner. The Done lane shows every done ticket of the sprint, or the last 14 days while the board shows every ticket, and its Settings choice is gone. The app bar's sprint details offer one button, Open Planning, and the connection light becomes the same rounded square as the app bar's icon buttons.

## Decisions

- **A sprint scope in the shared board view.** A new composable, `useBoardSprint`, says which sprint scopes the board, and `useBoardView` and `useBoardFilters` keep only that sprint's tickets before any filter runs. Setting the board's `sprint` filter to the active sprint was rejected: it would save a user filter to storage and the address and keep a menu that must be hidden. Sending only the sprint's tickets from the server was rejected: the drawer and the Tickets page read the same ticket store.
- **The board loses its Sprint filter.** The `sprint` key leaves the board's filters, its menu and its address parameter. The Tickets page keeps its own Sprint filter. `useSprintFilter.js` goes with the last of its callers.
- **The Done column setting is dropped.** The user chose this on 2026-11-25. Inside a sprint the resolved lanes show every resolved ticket of the sprint, since the sprint is the window; while the board shows every ticket they show the last 14 days with Show all, as they do today. The Settings modal loses its Done column group and `PREFERENCES.done` goes. A value a browser saved under that key is left unread. Keeping the choice was rejected: inside a sprint it could only hide the sprint's own done tickets.
- **The banner takes the error banner's place.** `KanbanBoard.vue` shows it between the toolbar and the lanes, so its buttons are the Tab stops after the toolbar's controls and before the lanes. The ticket's "the board's first Tab stops" is read as first after the toolbar, which comes before the banner on the page.
- **The banner waits for the sprints to load.** It shows only once `useSprints` has loaded the sprints, so a board with an active sprint never flashes it, and never while the board shows its error banner.
- **Turn off sprints uses the sprints setting with its own toast.** `useSprintsSetting`'s `setUsingSprints` takes an optional message for the toast it shows after a successful save, so the banner can say "Sprints turned off. Turn them on again in Settings." while the Settings switch keeps "Sprints turned off".
- **The app bar's sprint details open Planning.** The user asked on 2026-11-25 that the details' button only offer to go to the Planning page. It reads "Open Planning", the label of the G then P shortcut, shows on every page and for a viewer, and closes the details as it opens Planning. The chip loses its accented state, which showed the removed filter.
- **Show on the board is for the active sprint only.** The drawer's sprint menu and the Planning page's sprint card menu offer it only for the active sprint, and it opens `/board`. The drawer's sprint crumb links to `/board` for the active sprint and to `/planning` for any other.
- **The connection light takes the icon buttons' box.** The user asked on 2026-11-25 for the same rounded square as the other app bar buttons. The light becomes 24 px with a 7 px corner, the box of `Button` with `icon` and `size="x-small"` (an 18 px icon, 2 px padding, a 1 px border), so the row lines up; today it is a 28 px circle.
- **A mockup first.** A static mockup of the board with no active sprint at 1440 px and 390 px in both themes, the viewer's banner, the sprint details with Open Planning and the app bar with the new light is approved before the Vue build. Browser automation is ruled out for this ticket, so the user opens the mockup.

## User Stories

**US-1. As someone working the current sprint**, _I want the board to open on the active sprint's tickets_, **so that** _I never filter it down to the sprint first_. Where: this ticket.

**US-2. As someone working the current sprint**, _I want the board's filters and ticket count to cover only the sprint's tickets, with no Sprint filter menu_, **so that** _the board has one scope_. Where: this ticket.

**US-3. As someone opening an old board link with a sprint filter in it**, _I want the board to load for the current state and drop the parameter_, **so that** _stale links still open the board_. Where: this ticket.

**US-4. As someone working the current sprint**, _I want the Done lane to show every done ticket of the sprint, or the last 14 days with Show all while no sprint is active_, **so that** _I have no window setting to manage_. Where: this ticket.

**US-5. As someone whose project uses sprints with none active**, _I want every ticket under a "No active sprint" banner with Plan a sprint and Turn off sprints_, **so that** _I can plan the next sprint or stop using sprints from the board_. Where: this ticket.

**US-6. As a keyboard user**, _I want the banner's buttons to be the Tab stops after the toolbar and before the lanes, with focus back on Plan a sprint when its dialog closes and on the first card after Turn off sprints_, **so that** _I use the banner without a mouse_. Where: this ticket.

**US-7. As a viewer without write access**, _I want the banner with no buttons_, **so that** _I am never offered an action I cannot take_. Where: this ticket.

**US-8. As someone whose project uses no sprints**, _I want every ticket and no banner_, **so that** _the board stays a plain Kanban board_. Where: this ticket.

**US-9. As someone checking the sprint from the app bar**, _I want the sprint details' one button to open the Planning page_, **so that** _I reach the sprint's planning from the chip_. Where: this ticket.

**US-10. As someone in the ticket drawer or on the Planning page**, _I want Show on the board only for the active sprint, opening the board_, **so that** _I am never offered a board view that no longer exists_. Where: this ticket.

**US-11. As someone with the board open while the CLI, an agent or another browser changes the sprint**, _I want the board to narrow or widen without a reload_, **so that** _it always shows the current sprint_. The board follows within the live update's own delay. Where: this ticket.

**US-12. As anyone looking at the app bar**, _I want the connection light to be the same rounded square as the icon buttons beside it_, **so that** _the bar reads as one row_. Where: this ticket.

**US-13. As a reader of the README**, _I want its board section to describe the sprint board, the banner and the Done lane_, **so that** _the docs match the board_. Where: this ticket.

## Acceptance Criteria

- AC-1: While sprints are on and a sprint is active, the board shall show in its lanes only the tickets whose sprint is the active sprint. (US-1)
- AC-2: While sprints are on and no sprint is active, the board shall show every ticket in its lanes. (US-5)
- AC-3: While sprints are off, the board shall show every ticket in its lanes. (US-8)
- AC-4: The board's toolbar shall offer no Sprint filter menu. (US-2)
- AC-5: While a sprint is active, the board toolbar's count and the sidebar's Board count shall count only the active sprint's tickets. (US-2)
- AC-6: While a sprint is active, the board's filter menus shall offer the values held by the active sprint's tickets, plus any value chosen earlier. (US-2)
- AC-7: When the board's address holds a `sprint` filter parameter, the board shall replace the address with one that leaves the parameter out, adding no history entry. (US-3)
- AC-8: When a sprint starts or completes, or a ticket joins or leaves the active sprint, from the CLI, an agent or another browser, the board shall change its lanes to match without a reload. (US-11)
- AC-9: While a sprint is active, the board's resolved lanes shall show every resolved ticket of the sprint, with no Show all toggle. (US-4)
- AC-10: While no sprint scopes the board, the board's resolved lanes shall show the tickets resolved in the last 14 days, with Show all for the rest. (US-4)
- AC-11: The Settings modal shall offer no Done column setting. (US-4)
- AC-12: While sprints are on, the sprints have loaded and no sprint is active, the board shall show a status banner titled "No active sprint" with the body "The board shows every ticket until a sprint starts." between its toolbar and its lanes. (US-5)
- AC-13: While the banner shows on a board with write access, the banner shall offer the buttons "Plan a sprint" and "Turn off sprints", in the banner's info color with the soft variant. (US-5)
- AC-14: While the board has no write access, the banner shall show no buttons. (US-7)
- AC-15: When Plan a sprint is pressed, the board shall open the Plan a sprint dialog. (US-5)
- AC-16: When the Plan a sprint dialog opened from the banner closes without planning, the board shall return focus to the Plan a sprint button. (US-6)
- AC-17: When Turn off sprints is pressed, the board shall turn the project's sprints setting off and toast "Sprints turned off. Turn them on again in Settings." (US-5)
- AC-18: When Turn off sprints is pressed, the board shall remove the banner and move focus to the first card in an open lane, or to the toolbar's search button when no card shows. (US-6)
- AC-19: If the server refuses to turn sprints off, then the board shall toast the server's message and show the banner again. (US-5)
- AC-20: While sprints are off, the board shall show no banner. (US-8)
- AC-21: The banner's buttons shall come after the toolbar's controls and before the lanes in Tab order. (US-6)
- AC-22: While the window is 390 px wide, the banner shall wrap its text and buttons within the window with no sideways page scroll. (US-5)
- AC-23: The app bar's sprint details, in the popover and in the phone's bottom sheet, shall offer one button, "Open Planning". (US-9)
- AC-24: When Open Planning is pressed, the app bar shall close the sprint details and open the Planning page. (US-9)
- AC-25: The app bar's sprint chip shall show no accented state. (US-9)
- AC-26: The app bar's connection light shall be a 24 px square with a 7 px corner radius, live and offline. (US-12)
- AC-27: While a ticket's sprint is the active sprint, the drawer's sprint menu shall offer "Show SPRINT-XXXX on the board", which opens the board. (US-10)
- AC-28: While a ticket's sprint is not the active sprint, the drawer's sprint menu shall offer no Show on the board item. (US-10)
- AC-29: The drawer's sprint crumb shall link to the board for the active sprint and to the Planning page for any other sprint. (US-10)
- AC-30: The Planning page's sprint card menu shall offer "Show its tickets on the board" only on the active sprint's card. (US-10)
- AC-31: When "Show its tickets on the board" is picked, the Planning page shall open the board. (US-10)
- AC-32: The README's board section shall describe the board showing the active sprint's tickets, the No active sprint banner and the Done lane with no setting. (US-13)
- AC-33: While a sprint is active, a card menu's Move to the top and Move to the bottom, and the drawer's previous and next ticket keys for a ticket the board does not show, shall read a lane as only the active sprint's tickets in it. (US-1)
- AC-34: While sprints are on, the Settings modal's "Show epics on the board" switch shall have the hint "Epics show while no sprint is active. The Planning page's Epics card lists every epic." (US-1)

## Design

### `useBoardSprint`: the board's sprint scope

A new composable, `web/src/composables/useBoardSprint.js`, built on `useSprints` (`active`, `isLoaded`), `useSprintsSetting` (`isUsingSprints`) and `useMeta`. It returns `sprint`, the active sprint while sprints are on and null otherwise; `isInScope(ticket)`, true for every ticket while `sprint` is null and for a ticket whose `sprint` is the active sprint's code otherwise; and `isMissing`, true while sprints are on, the sprints have loaded and none is active. It holds no state of its own, so live updates reach it through `useSprints`: `useLiveUpdates` already reloads the sprints on a sprint event and the tickets on a ticket event (AC-8). Unit tests cover the three states and the predicate.

### `useBoardView` and `useBoardFilters`: the scoped board

`viewColumns` applies `isInScope` next to `isOnBoard`, before the text and menu filters, and skips the Done window while `sprint` is set (AC-1 to AC-3, AC-9). `DEFAULT_FILTERS` loses `sprint`, and the watcher that emptied a stale sprint filter goes. `useBoardFilters` builds its menus and its total from the scoped tickets and drops the `sprint` menu key (AC-4 to AC-6). A saved view's `sprint` list is never read, since `restore` reads only `DEFAULT_FILTERS` keys. Tests extend the existing board view and filters tests.

### `useFilterUrl`: the stale parameter

On every address it reads, the composable replaces an address holding a `sprint` filter parameter with one that leaves it out, through `router.replace`, so the history gains no entry (AC-7). The other keys keep today's two-way sync. Tests extend its existing test file.

### `useDoneWindow`, `useDoneLane`, `SettingsModal.vue` and `preferences.js`: the Done lane

`useDoneWindow` keeps `DAYS`, `isShowingAll`, `windowStart` and `isRecent`, and loses its `setting`, `source`, storage and watcher; `windowStart` is always 14 days before now. `useDoneLane` loses the "Nothing done this sprint yet." copy. The Settings modal loses the Done column radio group and its comment, and `PREFERENCES` loses `done` (AC-10, AC-11). Tests that covered the setting go; the 14-day window keeps its tests.

### `BoardSprintBanner.vue` and `KanbanBoard.vue`: the banner

A new molecule in `web/src/components/board/`, made of `Banner` (`color="info"`, `role="status"`, the title and body of AC-12) and, in its actions slot, two `Button`s while `canWrite` is true: "Plan a sprint" (primary) runs `useSprintDialog().open()`, and "Turn off sprints" runs `setUsingSprints(false, …)` with the banner's toast. `useOverlay` already gives focus back to the control that opened a dialog when it closes (`open` keeps `document.activeElement`, `close` focuses it), which covers AC-16. `setUsingSprints` changes the meta before the server answers, so the banner leaves at once; it emits `off` as it calls `setUsingSprints`, and `KanbanBoard.vue` moves focus to the first card in an open lane, found with the selector `useBoardScroll` uses (`[data-kanban-column]:not([data-collapsed]) [data-card]`), or to the toolbar's search button when none shows (AC-18). A refused save puts `isUsingSprints` back to true, so the banner shows again (AC-19). `KanbanBoard.vue` renders it with `isMissing`, after the toolbar and before the lanes, in the error banner's `FadeTransition`, and never with the error banner (AC-12 to AC-15, AC-17, AC-20, AC-21). The banner's actions wrap at 390 px (AC-22). Tests: a new `BoardSprintBanner` test for the buttons, the viewer and the two actions.

### `useSprintsSetting`: the banner's toast

`setUsingSprints(isOn, message)` takes an optional toast for a successful save; without it the toast stays "Sprints turned on" or "Sprints turned off". A refused save toasts the server's message as today (AC-17, AC-19). Its test file gains the message case.

### `SprintDetails.vue`, `SprintChip.vue` and `useSprintChip.js`: the app bar

`SprintDetails` drops `useSprintFilter` and shows one solid primary small button, "Open Planning", which pushes `/planning` and emits `navigate`, so the chip closes the details with focus back on the chip (AC-23, AC-24). `useSprintChip` loses `filtering`, and the chip loses its `active` binding (AC-25). Tests extend the existing chip and details tests.

### `LiveStatus.vue`: the connection light

The light keeps its `Sheet` with the soft success or error color and its icons, and takes the icon buttons' box: 24 px square with a 7 px corner (AC-26). The pulse keeps its ring, now following the square corner.

### `useTicketBreadcrumbs.js` and `useSprintMenu.js`: Show on the board

The drawer's sprint menu lists the Show item only when the ticket's sprint is the active sprint, and the item and the crumb's link for that sprint go to `/board`; the crumb links to `/planning` for any other sprint (AC-27 to AC-29). The Planning card menu lists "Show its tickets on the board" only when the card's sprint is active, and picking it pushes `/board` (AC-30, AC-31). Tests extend both composables' tests.

### Removed: `useSprintFilter.js`

Its callers (`SprintDetails.vue`, `useSprintChip.js`, `useSprintMenu.js`) no longer need it, so the file and its test go.

### Unchanged layers

The server, the API, the CLI and the MCP tools are unchanged: `diskette list sprint=current` and the MCP `ticket_search` query `sprint=current` already list the active sprint's tickets. The Keyboard shortcuts modal is unchanged: no shortcut names the board's Sprint filter.

### README

The board section's Done column sentence and the sprints-off paragraph change to describe the scoped board, the banner and the Done lane with no setting (AC-32).

## Verification Plan

### VP-1: The board's scope (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-33)

- **Preconditions:** a scratch copy of a project with tickets in an active sprint, in another sprint and in no sprint, served by `diskette serve`; the same project with no active sprint; the same project with `sprints: false`.
- **Expectations:** with a sprint active the lanes, count and filter menus cover only its tickets and there is no Sprint menu; with none active, or sprints off, every ticket shows; a `/board?sprint[0]=…` address loads with the parameter gone; starting, completing or changing the sprint from the CLI changes the open board.
- **Verified when:** the unit suite's scope, filter and address tests pass, and in a browser the lanes, count and menus match the sprint's tickets in each state, the address has no `sprint` key and the CLI changes show without a reload.

### VP-2: The Done lane (covers AC-9, AC-10, AC-11, AC-34)

- **Preconditions:** the VP-1 project, with a done ticket in the active sprint resolved more than 14 days ago and done tickets in no sprint of both ages.
- **Expectations:** inside the sprint the Done lane shows all of the sprint's done tickets with no Show all; with no sprint active it shows the last 14 days with Show all; Settings has no Done column group.
- **Verified when:** the Done window and lane tests pass, and in a browser the Done lane and Settings match in both states.

### VP-3: The No active sprint banner (covers AC-12, AC-13, AC-14, AC-15, AC-16, AC-17, AC-18, AC-19, AC-20, AC-21, AC-22)

- **Preconditions:** the VP-1 project with no active sprint, served writable and read-only; a writable copy where the settings write is refused.
- **Expectations:** the banner shows with its copy between the toolbar and the lanes; its buttons show only with write access and follow the toolbar in Tab order; Plan a sprint opens the dialog and focus returns to it on close; Turn off sprints toasts its message, the banner leaves and focus moves to the first card; a refusal toasts the server's message and the banner shows again; sprints off shows no banner; at 390 px nothing scrolls sideways.
- **Verified when:** the banner and sprints setting tests pass, and in a browser each expectation holds at 1440 px and 390 px in both themes.

### VP-4: The app bar (covers AC-23, AC-24, AC-25, AC-26)

- **Preconditions:** the VP-1 project with an active sprint.
- **Expectations:** the sprint details show one "Open Planning" button, which closes them and opens Planning; the chip has no accented state; the connection light is a 24 px square with a 7 px corner, live and offline.
- **Verified when:** the chip and details tests pass, and in a browser the popover, the phone sheet and the light match the approved mockup.

### VP-5: Show on the board (covers AC-27, AC-28, AC-29, AC-30, AC-31)

- **Preconditions:** the VP-1 project with tickets in the active sprint and in another sprint.
- **Expectations:** the drawer's sprint menu and the Planning card menu offer Show on the board only for the active sprint and it opens `/board`; the crumb links to the board for the active sprint and to Planning for another.
- **Verified when:** the breadcrumbs and sprint menu tests pass, and in a browser both menus and the crumb behave as stated.

### VP-6: The README (covers AC-32)

- **Preconditions:** the branch's README.
- **Expectations:** the board section describes the scoped board, the banner and the Done lane with no setting, and no longer mentions the Done column choice.
- **Verified when:** a read of the section finds each of the three and no mention of the Done column setting.

## Amendments

- 2026-11-25, planning: AC-18 changed from "When Turn off sprints has turned sprints off, the board shall remove the banner and move focus to the first card in an open lane, or to the toolbar's search field when no card shows" to "When Turn off sprints is pressed, the board shall remove the banner and move focus to the first card in an open lane, or to the toolbar's search button when no card shows". `setUsingSprints` changes the meta before the server answers, so the banner leaves at the press, and the toolbar's search is a button (`SearchHeader.vue`, `SearchHeaderButton`) until it opens.
- 2026-11-25, planning: AC-19 changed from "keep the banner" to "show the banner again". The banner leaves at the press for the same reason, and a refused save puts the meta back.
- 2026-11-25, review: AC-5 changed from "the board toolbar's count shall count only the active sprint's tickets" to "the board toolbar's count and the sidebar's Board count shall count only the active sprint's tickets". The sidebar's Board count (`useColumnNavigation.js`, `countOf`) read 12 beside a toolbar reading 8.
- 2026-11-25, review: AC-33 added. The card menu (`useTicketContextMenu.js`, `laneOf`) and the drawer's ticket steps (`useDrawerShortcuts.js`, `step`) read a lane with the epic scope only, so Move to the top stayed enabled on the first card the board shows.
- 2026-11-25, review: AC-13 changed from "shall offer the buttons "Plan a sprint" and "Turn off sprints"" to add "in the banner's info color with the soft variant". The approved mockup drew them solid; the user chose the styling guide's rule (`docs/wiki/coding/vue/styling.md`, "Content in a colored container takes the soft variant") on 2026-11-25.
- 2026-11-25, review: AC-34 added. An epic cannot join a sprint (`internal/domain/sprints.go`, `sprintRule`), so inside a sprint the switch has no visible effect; the user chose on 2026-11-25 to say so in its hint.
