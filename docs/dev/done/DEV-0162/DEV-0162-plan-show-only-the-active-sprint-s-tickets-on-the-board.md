# Show only the active sprint's tickets on the board

**Goal:** the web board shows only the active sprint's tickets, and every ticket when sprints are off or none is active; the app bar's sprint details open Planning, and the connection light becomes a rounded square.

**Architecture:** a new composable, `useBoardSprint`, says which sprint scopes the board; `useBoardView` and `useBoardFilters` keep only that sprint's tickets before the text and menu filters, and the board's `sprint` filter, its menu, its address parameter, the Done column setting and `useSprintFilter` are removed. A `BoardSprintBanner` molecule was built and then removed at the user's request on 2026-11-25; `Banner.vue` keeps the phone layout made for it. The app bar and menu changes are small edits to `SprintDetails`, `SprintChip`, `useSprintChip`, `useTicketBreadcrumbs`, `useSprintMenu` and `LiveStatus`.

**Tech stack:** Vue 3 (`<script setup>`), vue-router, Vitest with happy-dom and `@vue/test-utils`, ESLint, Prettier, Stylelint.

## Global constraints

- **Session constraints from the user (2026-11-25):** no browser automation for this ticket (no Claude in Chrome, Playwright or headless browser). Builds and tests are allowed again: a task runs the test files it names while it works, and its changed files through `npx eslint`, `npx prettier --check` and `npx stylelint` from `/storage/development/lioneil/diskette/web`; the controller runs `npm test` and `npm run lint` at each phase boundary.
- One whole-ticket review at the end, on Opus; no review after each task.
- Commits are Conventional Commits subjects only, with no trailer and no attribution of any kind. No ticket code, phase, task, AC or spec reference in source, tests or commit messages.
- No em dash or en dash anywhere, comments included.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`: `makeLayoutProps` defaults `gap` to `default` (12 px).
- Never add a class, a lint suppression or a rule exception only to make lint pass; use the primitive's prop or fix the markup. Before adding a component, search its kebab-case name as an existing class.
- Every `defineProps` key has a JSDoc comment, `defineEmits` has a call-signature `@type`, and every composable and helper has `@param` and `@returns`.
- Visible changes are only those the approved mockup shows (`progress/mockup/index.html` beside this plan); any other visible difference is a regression.
- Show every new test fails without the code it covers: break the line, run the test, watch it fail, restore it, and record the run in the report.

## Code grounding

- Removed on 2026-11-25 at the user's request (spec Amendments): `BoardSprintBanner.vue`, `useBoardSprintBanner.js`, `web/tests/BoardSprintBanner.test.js` and `web/tests/KanbanBoard.test.js` are deleted; `KanbanBoard.vue`, `useBoardScroll.js` (`focusBoard`) and `useSprintsSetting.js` (the toast `message`) are back to main with their tests; `useBoardSprint` loses `isMissing` and its tests. `Banner.vue`'s phone layout stays, for the error, offline and archive banners. The entries below that name the removed parts record the build before the removal.
- Create: `web/src/composables/useBoardSprint.js`: which sprint scopes the board, the scope predicate and whether the banner shows. Both `sprint` and `isMissing` wait for the meta (`useMeta().meta` not null), since the sprints setting is unknown until then and the sprints can load first (review fix).
  - Reuse: `useBoardEpics.js` `isOnBoard` is the closest unit, a predicate the board view and filters both apply; this one is separate because its input is the sprints and the sprints setting, not the epics switch. It reads `useSprints` (`active`, `isLoaded`) and `useSprintsSetting` (`isUsingSprints`).
  - Composable state: no state of its own; module-level computeds over the shared refs of `useSprints` and `useMeta`, as `useSprintsSetting.js` builds `isUsingSprints` at module level.
  - Events and docs: `@returns` documents `sprint`, `isInScope` and `isMissing`.
  - Tests: new `web/tests/useBoardSprint.test.js`, core.
  - Layers: web only. The server, API, CLI and MCP list the active sprint with `diskette list sprint=current` and the MCP `ticket_search` query `sprint=current`.
- Modify: `web/src/composables/useBoardView.js`: `DEFAULT_FILTERS` loses `sprint`; `viewColumns` applies `isInScope` beside `isOnBoard` and passes `recent` as null while `sprint` is set; `wire` loses the watcher that emptied a stale sprint filter; the `useSprintsSetting` import goes if nothing else uses it.
  - Shared defaults: `DEFAULT_FILTERS` is read by `useBoardFilters` (`anyMenuFilter`, `clear`), `useFilterUrl` (its keys) and `restore`; each follows the new key list. `useTicketView`'s `matchesFilters` skips a key it is not given, so it needs no change.
  - Tests: `web/tests/useBoardViewRestore.test.js` (the five sprint filter tests go, one test that a saved `sprint` list is ignored joins), `web/tests/useBoardViewDone.test.js`, a new `web/tests/useBoardViewSprint.test.js`, core.
- Modify: `web/src/composables/useBoardFilters.js`: `onBoard` also applies `isInScope`; `keys` is always `['type', 'priority', 'assignee', 'label']`; the `useSprintsSetting` import and its doc line go.
  - Tests: `web/tests/useBoardFilters.test.js`, whose four Sprint menu tests become one test that the menu keys never include `sprint` and one that the menus and count read only the active sprint's tickets, core.
- Modify: `web/src/composables/useFilterUrl.js`: an address with a `sprint` filter parameter is replaced with one that leaves it out.
  - Reuse: `useFilterQuery.js` parses `key[n]` names with `INDEXED = /^([a-z]+)\[(\d+)\]$/`; the drop matches the same pattern with the name `sprint`, so `sprint[0]` and `sprint[3]` both go.
  - Tests: new `web/tests/useFilterUrl.test.js`, core. No test file covers this composable today.
- Modify: `web/src/composables/useDoneWindow.js`: loses `SETTINGS`, `restore`, `setting`, the storage watcher, `scope`/`wire` and `source`; `windowStart(now)` returns `now - DAYS * DAY`; it keeps `DAYS`, `isShowingAll`, `windowStart` and `isRecent`.
  - Storage: `PREFERENCES.done` goes from `web/src/preferences.js`; a value a browser saved under `diskette.board.done` is left unread.
  - Tests: `web/tests/useDoneWindow.test.js` keeps the `isRecent` tests and the 14 days window test; the setting, sprint window and sprints off tests go. Core.
- Modify: `web/src/composables/useDoneLane.js`: `emptyText` loses the sprint branch; a lane with hidden tickets says "Nothing done in the last 14 days."
  - Tests: covered by `web/tests/KanbanColumn.test.js` if it asserts the copy; the implementer greps for "Nothing done this sprint yet." in `web/tests` and updates each hit.
- Modify: `web/src/components/settings/SettingsModal.vue`: the Board section loses the Done column `SettingsCard` and its `RadioGroup`; the file's top comment drops the Done column; `useDoneWindow`, `RadioGroup` and `RadioOption` imports go when nothing else uses them.
  - Tests: `web/tests/SettingsModal.test.js`: the three Done column tests go; "shows the Epics card after the Done column card" becomes a test that the Board section holds only the Epics card.
- Modify: `web/src/preferences.js`: `done` and its comment go.
- Modify: `web/src/composables/useSprintsSetting.js`: `setUsingSprints(isOn, message)` toasts `message` after a successful save when given.
  - Shared defaults: callers today (`SettingsModal.vue` through `SettingsProjectSection.vue`, the command palette if it calls it) pass one argument and keep today's toasts.
  - Tests: `web/tests/useSprintsSetting.test.js` gains the message case, core.
- Create: `web/src/components/board/BoardSprintBanner.vue`: the No active sprint banner.
  - Props: none.
  - Reuse: `Banner.vue` with its actions slot, as `KanbanBoard.vue` builds the error banner (`<Banner v-if="error && !error.offline" color="error" ...>` with a `Retry` `Button` in `#actions`). `useSprintDialog().open()` plans a sprint, as the command palette's "Plan a sprint" does in `useCommands.js`. `useSprintsSetting().setUsingSprints` turns sprints off.
  - Tier and composition: molecule; `Banner` (`color="info"`, `role="status"`, `title="No active sprint"`, `body="The board shows every ticket until a sprint starts."`) and two `Button`s in `#actions`, shown only while `useMeta().canWrite` is true: `Button color="info" variant="soft" size="x-small"` "Plan a sprint" and the same for "Turn off sprints", as the styling guide asks inside a colored container (the user chose it over the mockup's solid buttons on 2026-11-25). No native element.
  - Classes: none; the component needs no style of its own. `board-sprint-banner` is free in `web/src` if one is ever needed.
  - Events and docs: `defineEmits` with `@type {{ (e: 'off'): void }}`, emitted as Turn off sprints calls `setUsingSprints`; a top comment says what it shows and when.
  - Icons: none.
  - Tests: new `web/tests/BoardSprintBanner.test.js`, peripheral with real assertions on the copy, the viewer, the dialog and the toast.
- Create: `web/src/composables/useBoardSprintBanner.js`: `useBoardSprintBanner(onOff)` returns `plan()`, which opens the Plan a sprint dialog, and `turnOff()`, which calls `setUsingSprints(false, 'Sprints turned off. Turn them on again in Settings.')` and then `onOff`. Added in the build: `local/no-littering` keeps the handlers out of `BoardSprintBanner.vue`'s `<script setup>`.
  - Name: the banner's own composable takes the component's name (renamed from `useSprintBanner` in the review fixes).
  - Events and docs: it takes a callback, never `emit` (`BoardSprintBanner.vue` passes `() => emit('off')`, as `SprintDetails.vue` passes `() => emit('navigate')`); `@param` and `@returns` on the composable and each handler.
  - Tests: `web/tests/BoardSprintBanner.test.js`, through the component.
- Modify: `web/src/composables/useBoardScroll.js`: returns `focusBoard()` beside `onKeydown`; after the next tick it focuses the first card under `OPEN_LANES` or the toolbar's search inside the board's `main` element: its field while it is open, otherwise its `SearchHeaderButton` (review fix: the first version searched the whole document and missed the hidden button). Added in the build: the lint rules refuse exporting `OPEN_LANES` from a composable and a root constants file, so the focus move is beside the selector.
  - Tests: `web/tests/useBoardScroll.test.js` (first card of the first open lane, a collapsed lane skipped, the search's field and button fallbacks), core.
- Modify: `web/src/components/feedback/Banner.vue`: at the phone width (`max-width: 760px`) its row wraps, the text takes the full row and the actions go under it, as the approved mockup draws it. The row's `Flex` takes the class `banner-row` for the rule, since `Flex`'s `wrap` prop cannot depend on the width.
  - Shared defaults: every Banner with actions wraps the same way on a phone: the board's error banner (`KanbanBoard.vue`, Retry) and any other `#actions` user the implementer finds with `grep -rn "#actions" web/src`. Each is checked by the user at 390 px in the guide.
  - Tests: `web/tests/Banner.test.js` is unchanged; happy-dom lays nothing out, so the wrap is covered by User Testing Guide step 11.
- Modify: `web/src/components/board/KanbanBoard.vue`: renders `BoardSprintBanner` after `BoardToolbar` and before the lanes, inside the error banner's `FadeTransition`, only while `isMissing` is true and the error banner is not shown; on `off` it moves focus after the next tick to the first card in an open lane (`[data-kanban-column]:not([data-collapsed]) [data-card]`, the selector `useBoardScroll.js` holds as `OPEN_LANES`), or to the toolbar's search button (the `SearchHeaderButton` inside `BoardToolbar`) when no card shows.
  - Tests: `web/tests/BoardSprintBanner.test.js` covers the banner; `web/tests/KanbanBoard.test.js` (added in the review fixes) covers the banner's mount, the error banner's precedence and the `off` binding; the look at 390 px is User Testing Guide step 11.
- Modify: `web/src/components/shells/SprintDetails.vue`: drops `useSprintFilter`; one `Button color="primary" variant="solid" size="small"` reading "Open Planning" pushes `/planning` with `useRouter` and emits `navigate`; the doc comment's last sentence describes the new button.
  - Events and docs: `defineEmits` with `@type {{ (e: 'navigate'): void }}`.
  - Tests: new `web/tests/SprintDetails.test.js` (the button's label, the push to `/planning`, the emit), peripheral.
- Create: `web/src/composables/usePlanningRoute.js`: `usePlanningRoute(after?)` returns `openPlanning()`, which pushes `/planning` and calls `after`. Added in the build: `local/no-littering` (`web/eslint/rules/no-littering.js`) keeps a router call out of a component's `<script setup>`, and `useSprintDetails` holds only the details' text and numbers, with no router. It mirrors the `/planning` push in `useShortcuts.js` (`planning`).
  - Name: named after the route it manages (renamed from `useOpenPlanning` in the review fixes).
  - Tests: `web/tests/SprintDetails.test.js`, through the component.
- Modify: `web/src/components/shells/SprintChip.vue`: drops `filtering` and the `:active` binding; both `SprintDetails` uses get `@navigate="close(true)"`; the doc comment drops "accented while the board shows only the sprint's tickets".
  - Tests: `web/tests/SprintChip.test.js` (added in the review fixes): `navigate` closes the details and restores focus to the chip, in the popover and in the bottom sheet.
- Modify: `web/src/composables/useSprintChip.js`: drops `useSprintFilter`, `filtering` and its `@returns` line.
  - Tests: `web/tests/useSprintChip.test.js` loses any `filtering` assertion.
- Delete: `web/src/composables/useSprintFilter.js`, and the `useSprintFilter` describe block in `web/tests/useSprintDetails.test.js` with its imports.
- Modify: `web/src/composables/useTicketBreadcrumbs.js`: `boardLink` goes; the `BOARD` item is listed only when `ticket().sprint` equals `useSprints().active.value?.code`, and picking it pushes `/board`; `sprint.link` is `/board` for the active sprint and `/planning` for any other.
  - Tests: `web/tests/useTicketBreadcrumbs.test.js` ("lists Show on the board, then ..." and "opens the epic for Open and shows the sprint on the board for Show") and `web/tests/TicketBreadcrumbs.test.js` follow, core.
- Modify: `web/src/composables/useSprintMenu.js`: drops `useSprintFilter`; the `filter` item is listed only when `toValue(sprint).state === 'active'`, and picking it pushes `/board`; the doc comment follows.
  - Tests: `web/tests/useSprintMenu.test.js`, core.
- Modify: `web/src/styles/imago-tokens.css`: adds `--radius-icon-xs: 7px; /* ext: x-small icon buttons and the connection light */` after `--radius-xs`.
- Modify: `web/src/components/controls/Button.vue`: `.button-icon.button-x-small` takes `border-radius: var(--radius-icon-xs)` in place of `7px`; the value is unchanged.
- Modify: `web/src/components/containers/Sheet.vue`: `rounded` gains `'icon-x-small'` in its PropType and a `.sheet-rounded-icon-x-small { border-radius: var(--radius-icon-xs); }` rule after `.sheet-rounded-x-small`.
- Modify: `web/src/components/shells/LiveStatus.vue`: `rounded="icon-x-small"`; `.live-status` becomes 24 px by 24 px and loses `margin-right: 4px` and its phone rule; the doc comment says "A rounded square status light".
  - Tests: none today; User Testing Guide step 14 covers it.
- Modify: `web/src/composables/useColumnNavigation.js` (`countOf`), `web/src/composables/useTicketContextMenu.js` (`laneOf`) and `web/src/composables/useDrawerShortcuts.js` (`step`'s fallback lane): apply `useBoardSprint().isInScope` beside `isOnBoard` (review fix, AC-5 and AC-33). `othersInLane` keeps the whole lane, the space a move's position is read in.
  - Reuse: `isInScope` from `useBoardSprint.js`, as `useBoardFilters.js` applies it.
  - Tests: `web/tests/useColumnNavigation.test.js`, `web/tests/useTicketContextMenu.test.js`, `web/tests/useDrawerShortcuts.test.js`, each with a ticket outside the active sprint first in its lane, core.
- Modify (review fixes): `web/src/composables/useBoardFilters.js` builds its count with `useFormat().count(n, 'ticket')`, so one ticket reads "1 ticket"; `web/src/composables/useSprintMenu.js` names the Show item's key `board`; `web/src/components/settings/SettingsModal.vue`'s Epics hint with sprints on reads "Epics show while no sprint is active. The Planning page's Epics card lists every epic." (AC-34); `useBoardLoad.js`, `TicketBreadcrumbs.vue` and `useBoardView.js` comments follow the sprint scope.
  - Tests: `web/tests/useBoardFilters.test.js`, `web/tests/useSprintMenu.test.js`, `web/tests/SettingsModal.test.js`.
- Modify: `README.md`: line 7's Done column sentence and line 13's sprints-off paragraph describe the scoped board, the banner and the Done lane with no setting.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-33, AC-34 | VP-1 | Task 5, `web/tests/useBoardViewSprint.test.js`; the review fixes, `web/tests/useTicketContextMenu.test.js`, `web/tests/useDrawerShortcuts.test.js`, `web/tests/SettingsModal.test.js` |
| US-2 | AC-4, AC-5, AC-6 | VP-1 | Task 5, `web/tests/useBoardFilters.test.js`; the review fixes, `web/tests/useColumnNavigation.test.js` |
| US-3 | AC-7 | VP-1 | Task 6, `web/tests/useFilterUrl.test.js` |
| US-4 | AC-9, AC-10, AC-11 | VP-2 | Task 7, `web/tests/useBoardViewDone.test.js`, `web/tests/useDoneWindow.test.js`, `web/tests/SettingsModal.test.js` |
| US-5 | AC-2 | VP-1 | Task 5, `web/tests/useBoardSprint.test.js`, `web/tests/useBoardViewSprint.test.js` |
| US-6 | Removed | | |
| US-7 | Removed | | |
| US-8 | AC-3 | VP-1 | Task 5, `web/tests/useBoardSprint.test.js`, User Testing Guide step 9 |
| US-9 | AC-23, AC-24, AC-25 | VP-4 | Task 3, `web/tests/SprintDetails.test.js` |
| US-10 | AC-27, AC-28, AC-29, AC-30, AC-31 | VP-5 | Task 2, `web/tests/useTicketBreadcrumbs.test.js`, `web/tests/useSprintMenu.test.js` |
| US-11 | AC-8 | VP-1 | Task 5, `web/tests/useBoardViewSprint.test.js`, User Testing Guide step 6 |
| US-12 | AC-26 | VP-4 | Task 4, User Testing Guide step 14 |
| US-13 | AC-32 | VP-6 | Task 10 |
| None | AC-22 | VP-3 | Task 9's `Banner.vue` change, User Testing Guide step 11 |

## Phase 1: The mockup review

The user reviews the static mockup before any Vue is written. It can be judged on its own and gates the UI tasks.

### Task 1: The user's review of the mockup

**Kind:** peripheral (a static page outside the app)
**Breaking cases:** N/A: the user judges it by eye.

**Files:**

- Create: `docs/dev/in-progress/DEV-0162/progress/mockup/index.html`, `styles/mockup.css`, `styles/board.css` (built 2026-11-25, gitignored)

- [x] **Step 1: Build the mockup.** Built by a subagent on 2026-11-25 with the board, the banner, the viewer's banner, the sprint details with Open Planning and the new connection light, at 1440 px and 390 px in both themes, with a Compare to today switch.
- [x] **Step 2: The user approves it.** Record the approval and any change the user asks for at the top of the spec, as "Mockup approved <date>: progress/mockup/index.html beside this file", and amend the spec for any change in behaviour.

### Testing

- [x] **Unit** · N/A: a static page.
- [x] **Feature** · N/A: a static page.
- [x] **Verification** · the user's approval of the mockup, recorded in the spec.

##### Manual

N/A: the user opens `file:///storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0162/progress/mockup/index.html` and judges it.

## Phase 2: The app bar, the menus and the connection light

Removes every caller of `useSprintFilter` outside the board view, so the board's filter can go in Phase 3, and ships the app bar changes the user asked for. It can be tested on its own: the board still has its Sprint filter at the end of this phase, and the sprint details, menus and light behave as the spec says.

### Task 2: Show on the board for the active sprint only

**Kind:** core (menu rules)
**Breaking cases:** a ticket in a closed sprint while another sprint is active gets no Show item and a crumb that links to `/planning` (targets comparing with any sprint instead of the active one); a ticket in the active sprint when the sprints have not loaded yet gets no Show item and links to `/planning` (targets `active` being null).

**Files:**

- Modify: `web/src/composables/useTicketBreadcrumbs.js`
- Modify: `web/src/composables/useSprintMenu.js`
- Test: `web/tests/useTicketBreadcrumbs.test.js`, `web/tests/TicketBreadcrumbs.test.js`, `web/tests/useSprintMenu.test.js`

**Interfaces:**

- Consumes: `useSprints(): { sprints: Ref<Sprint[]>, active: ComputedRef<Sprint | null>, isLoaded: Ref<boolean>, loadSprints(): Promise<void> }`; a `Sprint` has `code`, `name`, `state` (`'planned' | 'active' | 'closed'`).
- Produces: `useTicketBreadcrumbs(...)` keeps its return shape; `sprint.link` is `'/board'` or `'/planning'` (null while unset); `menus.sprint` lists `{ key: BOARD, label: 'Show SPRINT-XXXX on the board', icon: IconColumns3, role: 'menuitem' }` first only for the active sprint. `useSprintMenu(sprint)` keeps `{ items, pick }`; `items` lists `{ key: 'filter', label: 'Show its tickets on the board', icon: IconColumns3 }` only for an active sprint, and `pick('filter')` calls `router.push('/board')`.

- [x] **Step 1: Write the tests.** In `useTicketBreadcrumbs.test.js`: "lists Show on the board first for the active sprint" (`menus.value.sprint[0].label === 'Show SPRINT-0002 on the board'` with SPRINT-0002 active); "lists no Show item for a sprint that is not active" (`menus.value.sprint.every((i) => i.key !== BOARD)`); "links the active sprint's crumb to the board and another sprint's to Planning" (`'/board'` and `'/planning'`); "goes to the board for Show" (the router's `push` gets `'/board'`). In `useSprintMenu.test.js`: "offers Show its tickets on the board only on the active card" (absent for `planned` and `closed`), "goes to the board for Show" (`push('/board')`). Update the two existing tests that assert `/board?sprint[0]=` and the unconditional item.
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/useTicketBreadcrumbs.test.js tests/TicketBreadcrumbs.test.js tests/useSprintMenu.test.js` fails on the Show item for a non-active sprint and on the `/board?sprint[0]=` link.
- [x] **Step 3: Implement.** In `useTicketBreadcrumbs.js` take `active` from the `useSprints()` call already there, list the Show item only when `t.sprint && t.sprint === active.value?.code`, set the crumb link from the same test, and push `'/board'` for `BOARD`. In `useSprintMenu.js` drop `useSprintFilter`, list the `filter` item only for `state === 'active'`, and make `pick('filter')` push `'/board'`. Update both doc comments.
- [x] **Step 4: Run them, watch them pass.** The same command passes.
- [x] **Step 5: Commit.** `feat(web): offer Show on the board for the active sprint only`

### Task 3: Open Planning in the sprint details

**Kind:** peripheral (UI wiring)
**Breaking cases:** opening the details on the Planning page and pressing Open Planning closes them with focus on the chip (targets a push to the current route doing nothing); on a phone the bottom sheet's Open Planning closes the sheet as well as the popover's does (targets wiring only one of the two `SprintDetails` uses).

**Files:**

- Modify: `web/src/components/shells/SprintDetails.vue`, `web/src/components/shells/SprintChip.vue`, `web/src/composables/useSprintChip.js`
- Create: `web/src/composables/useOpenPlanning.js` (renamed `usePlanningRoute.js` in the review fixes)
- Delete: `web/src/composables/useSprintFilter.js`
- Create: `web/tests/SprintDetails.test.js`
- Modify: `web/tests/useSprintDetails.test.js`, `web/tests/useSprintChip.test.js`

**Interfaces:**

- Consumes: `useRouter().push(path: string): Promise<void>`; `useSprintChip(chip, panel)` returns `close(restore?: boolean): void`.
- Produces: `SprintDetails` props unchanged (`sprint`, `days`), emits `navigate`; `useSprintChip` returns `{ active, days, label, isOpen, isPhone, pos, toggle, close, leave, keydown }`.

- [x] **Step 1: Write the tests.** `SprintDetails.test.js` mounts it with a router stub and a sprint `{ code: 'SPRINT-0006', name: 'Sprint 6', start: '2026-11-23', end: '2026-12-06', goal: 'Ship the sprint board', done_points: 3, scope_points: 21 }`: "shows one button, Open Planning" (one `button`, text `Open Planning`), "opens Planning and says so" (click: `push` gets `'/planning'`, `emitted('navigate')` has one entry).
- [x] **Step 2: Implement.** `SprintDetails.vue` per the Code grounding line; `SprintChip.vue` drops `filtering` and `:active`, and both `<SprintDetails>` tags get `@navigate="close(true)"`; `useSprintChip.js` drops `useSprintFilter` and `filtering`; delete `useSprintFilter.js` and the `useSprintFilter` describe block, its `useAnnounce`, `useBoardView`, `nextTick` and `afterEach` imports if nothing else in the file uses them, from `useSprintDetails.test.js`; drop any `filtering` assertion in `useSprintChip.test.js`.
- [x] **Step 3: Run them.** `npx vitest run tests/SprintDetails.test.js tests/useSprintDetails.test.js tests/useSprintChip.test.js` passes. Break the `push` line, watch "opens Planning and says so" fail, restore it.
- [x] **Step 4: Check nothing imports the deleted file.** `grep -rn "useSprintFilter" src tests` prints nothing.
- [x] **Step 5: Commit.** `feat(web): open Planning from the sprint details`

### Task 4: The connection light as a rounded square

**Kind:** peripheral (styling)
**Breaking cases:** the offline light (soft error, unplugged icon) is the same 24 px square as the live one (targets a size set only on one state); an x-small icon button keeps its 7 px corner after the token swap (targets a wrong token value).

**Files:**

- Modify: `web/src/styles/imago-tokens.css`, `web/src/components/controls/Button.vue`, `web/src/components/containers/Sheet.vue`, `web/src/components/shells/LiveStatus.vue`

- [x] **Step 1: Implement.** Add `--radius-icon-xs: 7px; /* ext: x-small icon buttons and the connection light */` after `--radius-xs` in `imago-tokens.css`; `Button.vue` `.button-icon.button-x-small` uses `var(--radius-icon-xs)`; `Sheet.vue` `rounded` gains `'icon-x-small'` in its PropType union and `.sheet-rounded-icon-x-small { border-radius: var(--radius-icon-xs); }` after `.sheet-rounded-x-small`; `LiveStatus.vue` passes `rounded="icon-x-small"`, sets `.live-status` to `width: 24px; height: 24px;`, removes `margin-right: 4px` and the `@media (max-width: 760px)` block, and its doc comment reads "A rounded square status light in the app bar".
- [x] **Step 2: Lint.** `npx stylelint src/components/shells/LiveStatus.vue src/components/containers/Sheet.vue src/components/controls/Button.vue src/styles/imago-tokens.css` passes.
- [x] **Step 3: Commit.** `style(web): make the connection light a rounded square`

Covered by: User Testing Guide step 14.

### Testing

- [x] **Unit** · `web/tests/useTicketBreadcrumbs.test.js`, `web/tests/TicketBreadcrumbs.test.js`, `web/tests/useSprintMenu.test.js`, `web/tests/SprintDetails.test.js`, `web/tests/useSprintDetails.test.js`, `web/tests/useSprintChip.test.js`: run together with `npx vitest run` and these six paths, all pass. Ran 2026-11-25: 6 files, 51 tests passed; full suite 195 files, 2075 tests passed; `npm run lint` (eslint, prettier, stylelint, cspell, vue-tsc) exit 0.
- [x] **Feature** · N/A: the web board has no feature test layer; the browser steps are the User Testing Guide's.
- [x] **Verification** · Spec VP-5 by its unit tests; VP-4's browser half waits for the User Testing Guide, which the user runs. AI half run 2026-11-25. AC-23: pass (VP-4, `SprintDetails.test.js`, both chip layouts render the same `SprintDetails`). AC-24: pass for the push and the emit (VP-4); the close is the user's, guide step 12. AC-25: pass by reading `SprintChip.vue`, no `active` binding (VP-4). AC-26: the user's, guide step 14 (VP-4). AC-27 to AC-31: pass (VP-5, `useTicketBreadcrumbs.test.js`, `TicketBreadcrumbs.test.js`, `useSprintMenu.test.js`); the browser look is the user's, guide step 13.

##### Manual *(covers VP-4, VP-5)*

N/A in this session: browser automation is ruled out, so the user runs User Testing Guide steps 12 to 14.

## Phase 3: The board's scope, the Done lane, the banner and the README

Narrows the board to the active sprint, removes its Sprint filter and the Done column setting, adds the banner and updates the README. It can be tested on its own once Phase 2 has removed `useSprintFilter`.

### Task 5: The board's sprint scope

**Kind:** core (which tickets the board shows)
**Breaking cases:** with sprints off and a sprint still active (DEV-0185 leaves it active), every ticket shows and `isMissing` is false (targets reading `active` without the setting); a ticket in the active sprint that is an epic stays hidden while Show epics is off (targets the sprint scope replacing `isOnBoard` instead of joining it).

**Files:**

- Create: `web/src/composables/useBoardSprint.js`, `web/tests/useBoardSprint.test.js`, `web/tests/useBoardViewSprint.test.js`
- Modify: `web/src/composables/useBoardView.js`, `web/src/composables/useBoardFilters.js`
- Test: `web/tests/useBoardFilters.test.js`, `web/tests/useBoardViewRestore.test.js`

**Interfaces:**

- Consumes: `useSprints(): { active: ComputedRef<Sprint | null>, isLoaded: Ref<boolean> }`; `useSprintsSetting(): { isUsingSprints: ComputedRef<boolean> }` (true until the meta loads); `useBoardEpics(): { isOnBoard: (t) => boolean }`.
- Produces: `useBoardSprint(): { sprint: ComputedRef<Sprint | null>, isInScope: (ticket: { sprint?: string }) => boolean, isMissing: ComputedRef<boolean> }`, where `sprint` is `isUsingSprints && active ? active : null`, `isInScope(t)` is `!sprint.value || t.sprint === sprint.value.code`, and `isMissing` is `isUsingSprints && isLoaded && !active`.

- [x] **Step 1: Write the tests.** `useBoardSprint.test.js`: "scopes the board to the active sprint", "scopes nothing with no active sprint", "scopes nothing while sprints are off, even with a sprint active", "is missing only while sprints are on, loaded and none is active" (false before the load). `useBoardViewSprint.test.js`, with tickets DEV-0001 (SPRINT-0002, In progress), DEV-0002 (SPRINT-0001), DEV-0003 (no sprint), DEV-0004 (SPRINT-0002, an epic): "shows only the active sprint's tickets" (only DEV-0001 with epics hidden), "shows every ticket with no active sprint", "widens when the sprint completes and narrows when one starts" (change the mocked sprints and assert `viewColumns` follows without remounting). `useBoardFilters.test.js`: the four Sprint menu tests become "never offers a Sprint menu" and "counts and offers only the active sprint's tickets" (count `'1 tickets'` style text as the composable builds it, and the Type menu lists only DEV-0001's type). `useBoardViewRestore.test.js`: the five sprint filter tests become "ignores a saved sprint filter" (a saved `{ filters: { sprint: ['SPRINT-0001'] } }` leaves `filters.sprint` undefined).
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/useBoardSprint.test.js tests/useBoardViewSprint.test.js tests/useBoardFilters.test.js tests/useBoardViewRestore.test.js` fails: the composable is a stub, the view shows every ticket, the menus include Sprint.
- [x] **Step 3: Implement.** Create `useBoardSprint.js` as the Produces line says, mirroring the module-level computed in `useSprintsSetting.js`. In `useBoardView.js` remove `sprint` from `DEFAULT_FILTERS`, apply `isInScope` with `isOnBoard`, set `recent` to null while `sprint.value` is set, and remove the stale sprint filter watcher. In `useBoardFilters.js` apply `isInScope` in `onBoard` and fix the keys.
- [x] **Step 4: Run them, watch them pass.** The same command passes, plus `npx vitest run tests/useBoardViewDone.test.js tests/useBoardViewEpics.test.js tests/useBoardViewLanes.test.js tests/useBoardViewManual.test.js tests/useBoardViewPriority.test.js tests/useBoardFilterAnnouncement.test.js`. Break `isInScope`'s comparison, watch "shows only the active sprint's tickets" fail, restore it.
- [x] **Step 5: Commit.** `feat(web): show only the active sprint's tickets on the board`

### Task 6: Drop a sprint filter from the board's address

**Kind:** core (the address sync)
**Breaking cases:** `/board?sprint[0]=SPRINT-0001&type[0]=bug` keeps `type[0]=bug` and drops only the sprint key (targets dropping every filter key); `/board/DEV-0001?sprint[0]=SPRINT-0001` keeps its path (targets writing `/board`).

**Files:**

- Modify: `web/src/composables/useFilterUrl.js`
- Create: `web/tests/useFilterUrl.test.js`

**Interfaces:**

- Consumes: `useRoute()`, `useRouter().replace(location)`; `useFilterQuery(keys, none): { buildQuery, parseFilters, pickFilterQuery }`.
- Produces: `useFilterUrl(): void`, unchanged.

- [x] **Step 1: Write the tests** with a memory-history router and a host component: "drops a sprint filter from the address" (`/board?sprint[0]=SPRINT-0001` becomes `/board` with `replace`, and `history.length` is unchanged), "keeps the other filters" (the first breaking case), "keeps the ticket path" (the second).
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/useFilterUrl.test.js` fails: the `sprint[0]` key stays.
- [x] **Step 3: Implement.** In the route watcher, before the comparison, when any query key matches `/^sprint\[\d+\]$/`, `router.replace` the same path with those keys left out and return; the next run of the watcher handles the rest.
- [x] **Step 4: Run them, watch them pass.** The same command passes. Break the pattern, watch "drops a sprint filter" fail, restore it.
- [x] **Step 5: Commit.** `feat(web): drop a sprint filter from old board links`

### Task 7: The Done lane with no setting

**Kind:** core (which done tickets show)
**Breaking cases:** inside a sprint, a sprint ticket resolved 30 days ago shows in Done and the lane offers no Show all (targets the window still applying); with no active sprint, a ticket resolved 13 days and 23 hours ago shows and one resolved 14 days and 1 hour ago is hidden behind Show all (targets the window's edge).

**Files:**

- Modify: `web/src/composables/useDoneWindow.js`, `web/src/composables/useDoneLane.js`, `web/src/components/settings/SettingsModal.vue`, `web/src/preferences.js`
- Test: `web/tests/useDoneWindow.test.js`, `web/tests/useBoardViewDone.test.js`, `web/tests/SettingsModal.test.js`

**Interfaces:**

- Consumes: `useBoardSprint(): { sprint: ComputedRef<Sprint | null> }`.
- Produces: `useDoneWindow(): { isShowingAll: Ref<boolean>, DAYS: number, windowStart: (now: number) => number, isRecent: (ticket: { resolved?: string }, start: number) => boolean }`; `windowStart(now)` is `now - 14 * 86400000`.

- [x] **Step 1: Write the tests.** `useBoardViewDone.test.js`: "shows every done ticket of the active sprint" (the first breaking case), "shows the last 14 days with no active sprint" (the second), replacing "uses the last 14 days with the days setting". `useDoneWindow.test.js`: the `setting`, sprint window and sprints off tests go; "is 14 days back" stays. `SettingsModal.test.js`: the three Done column tests go; "holds only the Epics card in the Board section" replaces "shows the Epics card after the Done column card".
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/useBoardViewDone.test.js tests/useDoneWindow.test.js tests/SettingsModal.test.js` fails on the sprint's old done ticket and on the Done column group.
- [x] **Step 3: Implement** per the Code grounding lines for these four files. `grep -rn "Nothing done this sprint yet\|PREFERENCES.done\|useDoneWindow().setting\|source" src tests` finds the last callers.
- [x] **Step 4: Run them, watch them pass.** The same command passes, plus `npx vitest run tests/KanbanColumn.test.js`.
- [x] **Step 5: Commit.** `feat(web): show the sprint's done tickets and drop the Done column setting`

### Task 8: A toast message for turning sprints off

**Removed on 2026-11-25** with the banner: `useSprintsSetting.js` and its test are back to main.

**Kind:** core (the setting's save)
**Breaking cases:** a refused save with a message toasts the server's message, never the given one (targets toasting the message in `finally`); two quick saves, the first with a message, toast the message only for the first (targets keeping the message in module state).

**Files:**

- Modify: `web/src/composables/useSprintsSetting.js`
- Test: `web/tests/useSprintsSetting.test.js`

**Interfaces:**

- Produces: `setUsingSprints(isOn: boolean, message?: string): Promise<void>`.

- [x] **Step 1: Write the tests:** "toasts the given message after a successful save" (`'Sprints turned off. Turn them on again in Settings.'`), and the two breaking cases.
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/useSprintsSetting.test.js` fails: the toast reads "Sprints turned off".
- [x] **Step 3: Implement.** Pass `message` into `save` and toast `message ?? (savedIsOn ? 'Sprints turned on' : 'Sprints turned off')` on success; update the JSDoc.
- [x] **Step 4: Run them, watch them pass.** The same command passes.
- [x] **Step 5: Commit.** `feat(web): let a sprints setting change name its own toast`

### Task 9: The No active sprint banner

**Removed on 2026-11-25** at the user's request: the banner, its composable, its test, `KanbanBoard.test.js` and `focusBoard` are gone, and `KanbanBoard.vue` is back to main. `Banner.vue`'s phone layout stays.

**Kind:** peripheral (UI), with tests on its behaviour
**Breaking cases:** a viewer's board shows the banner with no button at all (targets hiding only one button); pressing Turn off sprints twice quickly sends one save (targets a second press reaching `setUsingSprints` after the banner left; `setUsingSprints` already sends nothing when the value is current).

**Files:**

- Create: `web/src/components/board/BoardSprintBanner.vue`, `web/tests/BoardSprintBanner.test.js`, `web/src/composables/useSprintBanner.js` (renamed `useBoardSprintBanner.js` in the review fixes)
- Modify: `web/src/components/feedback/Banner.vue`, `web/src/components/board/KanbanBoard.vue`, `web/src/composables/useBoardScroll.js`

**Interfaces:**

- Consumes: `useSprintDialog(): { open(sprint?): void }`; `useSprintsSetting(): { setUsingSprints(isOn: boolean, message?: string): Promise<void> }`; `useMeta(): { canWrite: ComputedRef<boolean> }`; `useBoardSprint(): { isMissing: ComputedRef<boolean> }`.
- Produces: `BoardSprintBanner`, no props, emits `off`.

- [x] **Step 1: Write the tests.** `BoardSprintBanner.test.js`: "titles the banner and says what the board shows" (`role="status"`, "No active sprint", "The board shows every ticket until a sprint starts."), "offers Plan a sprint and Turn off sprints with write access", "shows no button to a viewer", "opens the Plan a sprint dialog" (`useSprintDialog().isOpen` true after the click), "turns sprints off with its toast and emits off" (`setUsingSprints` called with `false` and `'Sprints turned off. Turn them on again in Settings.'`, `emitted('off')` once).
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/BoardSprintBanner.test.js` fails against an empty component.
- [x] **Step 3: Implement.** `BoardSprintBanner.vue` per its Code grounding line. `Banner.vue`: at `max-width: 760px` its row wraps and `.banner-text` takes the full row (`flex: 1 1 100%`), using the `Flex` row's `wrap` prop if the rule cannot go on the Flex otherwise; read `Flex.vue` for how `wrap` is set. `KanbanBoard.vue`: render `<BoardSprintBanner v-else-if="isMissing" @off="focusBoard" />` after the error banner inside its `FadeTransition`, and `focusBoard` moves focus after `nextTick` to the first `[data-kanban-column]:not([data-collapsed]) [data-card]` in the board, or to the toolbar's search button.
- [x] **Step 4: Run them, watch them pass.** `npx vitest run tests/BoardSprintBanner.test.js tests/Banner.test.js` passes. Break the `canWrite` check, watch "shows no button to a viewer" fail, restore it.
- [x] **Step 5: Lint.** `npx eslint src/components/board/BoardSprintBanner.vue src/components/board/KanbanBoard.vue src/components/feedback/Banner.vue` and `npx stylelint` on the same files pass.
- [x] **Step 6: Commit.** `feat(web): nudge to plan a sprint when none is active`

### Task 10: The README

**Kind:** peripheral (docs)
**Breaking cases:** N/A: prose.

**Files:**

- Modify: `README.md`

- [x] **Step 1: Rewrite line 7** ("On the web board the Done column shows the tickets done in the active sprint, or in the last 14 days by a setting, and Show all done at its foot shows the rest.") to say the board shows the active sprint's tickets with every done ticket of the sprint in Done; with no active sprint it shows every ticket under a No active sprint banner, with the last 14 days in Done and Show all for the rest.
- [x] **Step 2: Rewrite line 13's list** of what sprints off hides: drop "the Done column's sprint choice", drop "the Sprint filter" from the board's parts (the Tickets page keeps its Sprint filter, column and sort), add the No active sprint banner, and drop "with the Done column choice as it was".
- [x] **Step 3: Commit.** `docs: describe the sprint board in the README`

### Testing

- [x] **Unit** · `npx vitest run tests/useBoardSprint.test.js tests/useBoardViewSprint.test.js tests/useBoardFilters.test.js tests/useBoardViewRestore.test.js tests/useFilterUrl.test.js tests/useBoardViewDone.test.js tests/useDoneWindow.test.js tests/SettingsModal.test.js tests/KanbanColumn.test.js tests/useSprintsSetting.test.js tests/BoardSprintBanner.test.js tests/Banner.test.js` passes. Ran 2026-11-25 at the phase boundary: full suite 199 files, 2069 tests passed; `npm run lint` exit 0.
- [x] **Feature** · N/A: the web board has no feature test layer; the browser steps are the User Testing Guide's.
- [x] **Verification** · Spec VP-1, VP-2, VP-3 and VP-6 by their unit tests and a read of the README; their browser halves wait for the User Testing Guide, which the user runs. AI half run 2026-11-25 after the review fixes: the ticket's 22 test files, 217 tests passed (the full suite last ran at 6e4b6aa: 201 files, 2085 tests, and `npm run lint` exit 0; the user then ruled out full runs, and the two later commits ran their own files and lint). AC-1, AC-2, AC-3: pass (VP-1, `useBoardSprint.test.js`, `useBoardViewSprint.test.js`). AC-4, AC-6: pass (VP-1, `useBoardFilters.test.js`). AC-5: pass (VP-1, `useBoardFilters.test.js`, `useColumnNavigation.test.js`). AC-7: pass (VP-1, `useFilterUrl.test.js`). AC-8: pass for the view (VP-1, `useBoardViewSprint.test.js`); live from the CLI is the user's, guide steps 6 and 12. AC-33: pass (VP-1, `useTicketContextMenu.test.js`, `useDrawerShortcuts.test.js`). AC-9, AC-10: pass (VP-2, `useBoardViewDone.test.js`). AC-11, AC-34: pass (VP-2, `SettingsModal.test.js`). AC-12: pass (VP-3, `BoardSprintBanner.test.js`, `KanbanBoard.test.js`, `useBoardSprint.test.js`). AC-13, AC-14, AC-15, AC-17: pass (VP-3, `BoardSprintBanner.test.js`). AC-16: the user's, guide step 8 (VP-3). AC-18: pass for the focus move (VP-3, `KanbanBoard.test.js`, `useBoardScroll.test.js`); in a browser, guide step 9. AC-19: pass (VP-3, `useSprintsSetting.test.js`). AC-20: pass (VP-3, `useBoardSprint.test.js`). AC-21: the user's, guide step 7 (VP-3). AC-22: the user's, guide step 11 (VP-3). AC-32: pass (VP-6, README lines 7 and 13 read on 2026-11-25). After the banner's removal on 2026-11-25: the full suite, 199 files and 2067 tests, passed; `npm run lint`, `npm run lint:rules` (247 passed) and `npm run build` exit 0; `gofmt -l` printed nothing, and `go vet ./...`, `go test ./...` and `go build ./cmd/diskette` exit 0. AC-12 to AC-21 are removed. AC-22: the user's, guide step 11 (VP-3). AC-32: pass (VP-6, README lines 7 and 13 read again).

##### Manual *(covers VP-1, VP-2, VP-3, VP-6)*

N/A in this session: browser automation is ruled out, so the user runs User Testing Guide steps 1 to 6, 9 to 11 and 16.

## User Testing Guide

*Unrehearsed: the user ruled out browser automation for this ticket, and builds again, in this session on 2026-11-25, so no agent drove the walkthrough. Its expected text comes from the code and the tests.*
*Amended 2026-11-25 after the banner's removal: steps 7, 8 and 15 removed, steps 6, 9, 11 and 16 changed, and not driven again.*
*Needs you: Setup step 1 (`make build` compiles), Setup step 4 (the server), and every Walkthrough step.*

### Setup

1. Build the branch's binary with the web board embedded:

   ```
   cd /storage/development/lioneil/diskette
   make build
   ```

2. Made the scratch project already, on 2026-11-25. To start again from a clean copy:

   ```
   rm -rf /tmp/dk-0162
   mkdir /tmp/dk-0162
   cd /tmp/dk-0162
   git init -q
   D=/storage/development/lioneil/diskette/diskette
   $D init --key ST --name Sprintboard
   ```

3. Added the tickets already, on 2026-11-25: twelve tickets, the first eight in the started SPRINT-0001, spread over the lanes, two done tickets dated 30 days back, and ST-0009 (in no sprint) first in To do. To repeat it after step 2:

   ```
   for t in "Plan the release" "Write the notes" "Fix the login" "Sort the backlog" "Tidy the board" "Ship the chip" "Close the epic" "Retire the flag" "Read the logs" "Draft the wiki" "Rename the key" "Clean the cache"; do $D new "$t" --type task; done
   $D sprint new "Sprint one" --goal "Ship the sprint board"
   $D sprint add SPRINT-0001 ST-0001 ST-0002 ST-0003 ST-0004 ST-0005 ST-0006 ST-0007 ST-0008
   $D sprint start SPRINT-0001
   $D move ST-0001 todo
   $D move ST-0002 todo
   $D move ST-0003 in-progress
   $D move ST-0004 in-progress
   $D move ST-0005 review
   $D move ST-0006 done
   $D move ST-0007 done
   $D move ST-0008 done
   $D move ST-0009 todo
   $D move ST-0010 in-progress
   $D move ST-0011 done
   $D move ST-0012 done
   $D move ST-0009 todo --index 0
   sed -i "s/^resolved: .*/resolved: 2026-10-26T09:00:00+08:00/" "$($D find ST-0008 | cut -f2)"
   sed -i "s/^resolved: .*/resolved: 2026-10-26T09:00:00+08:00/" "$($D find ST-0012 | cut -f2)"
   ```

4. Start the server in the foreground, and stop it with Ctrl+C when done:

   ```
   cd /tmp/dk-0162
   /storage/development/lioneil/diskette/diskette serve
   ```

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-6)*

1. Open the address `diskette serve` printed, at 1440 px. Expect the lanes to hold ST-0001 to ST-0008 only, the toolbar's count to read "8 tickets", and the sidebar's Board count to read 8. (US-1, US-2)
2. Open the toolbar's filter menus. Expect Type, Priority, Assignee and Label, and no Sprint menu; the Type menu lists Task only. Type "login" in the toolbar's search and expect "1 of 8 tickets"; clear it. (US-2)
3. Expect the Done lane to hold ST-0006, ST-0007 and ST-0008, the last resolved 30 days ago, and no Show all at its foot. (US-4)
4. Right-click ST-0001, the first card in To do (ST-0009, in no sprint, is first in the lane but hidden). Expect Move to the top disabled and Move to the bottom enabled. Press Escape. (US-1)
5. Open Settings. Expect the Board section to hold only the Epics card, with the hint "Epics show while no sprint is active. The Planning page's Epics card lists every epic.", and no Done column card. Close Settings. (US-4, US-1)
6. In a second terminal, complete the sprint:

   ```
   cd /tmp/dk-0162
   /storage/development/lioneil/diskette/diskette sprint complete SPRINT-0001
   ```

   Expect the board, without a reload, to show all 12 tickets with no banner; the sidebar's Board count to read 12; the Done lane to show ST-0006, ST-0007 and ST-0011 with Show all for ST-0008 and ST-0012; and the app bar to have no sprint chip. (US-11, US-5, US-4)
7. Removed on 2026-11-25 with the banner.
8. Removed on 2026-11-25 with the banner.
9. Open Settings and turn Use sprints off. Expect the toast "Sprints turned off" and all 12 tickets still on the board. Turn the switch back on. (US-8)
10. Open `/board?sprint[0]=SPRINT-0001` on the same address. Expect the address to become `/board`, and Back not to return to the old address. (US-3)
11. Narrow the window to 390 px, in the light and then the dark theme. Stop the server for a moment and expect the offline banner's icon to stay beside its text, with its button under them and no sideways scroll; start the server again.
12. In the second terminal, plan and start a second sprint with three tickets:

    ```
    /storage/development/lioneil/diskette/diskette sprint new "Sprint two"
    /storage/development/lioneil/diskette/diskette sprint add SPRINT-0002 ST-0001 ST-0002 ST-0003
    /storage/development/lioneil/diskette/diskette sprint start SPRINT-0002
    ```

    Expect the board to narrow to ST-0001, ST-0002 and ST-0003 and the sidebar's Board count to read 3. Open the app bar's sprint chip. Expect the details with one button, "Open Planning", and the chip not accented. Press it and expect the Planning page, the details closed and focus on the chip. Open the chip again on the Planning page and press Open Planning: expect the details to close with focus on the chip. Repeat at 390 px with the bottom sheet. (US-9, US-11)
13. Open ST-0001 and open its sprint crumb's menu. Expect "Show SPRINT-0002 on the board" first, opening `/board`. Open ST-0009, which is in no sprint, and expect no Show item. Open ST-0008, a done ticket left in the completed SPRINT-0001: expect no Show item, and its sprint crumb to open the Planning page. On the Planning page, expect "Show its tickets on the board" only in SPRINT-0002's card menu. (US-10)
14. Compare the connection light with the shortcuts and settings buttons beside it, live, then offline by stopping the server. Expect the same 24 px rounded square in both states, in both themes. Start the server again. (US-12)
15. Removed on 2026-11-25 with the banner.
16. Read the README's board lines. Expect the scoped board and the Done lane with no setting, and no banner. (US-13)

### Cleanup

1. Stop the server with Ctrl+C, then:

   ```
   rm -rf /tmp/dk-0162
   ```
