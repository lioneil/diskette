# List every ticket in the repository on a Tickets page

**Goal:** a Tickets page at `/tickets` that lists every ticket of the project in one sortable, filterable table in the Planning page's look, with the ticket drawer, live updates and a Show archived switch.

**Architecture:** a generic `DataTable` in `components/display/` (Vuetify's prop names, built from the existing `PlainTable` parts) sorts its rows in the browser and moves focus between rows. The page's state (filters, sort, switch, search text, the archived fetch) is module state in `useTicketsView`, read by `TicketsHeader`, `TicketsTable` and `TicketsMainWindow` in `components/tickets/`. The filter menu lists and the phone Filter and sort menu become shared code that the board and the Planning page call with no change in what they show.

**Tech stack:** Vue 3 (`<script setup>`), vue-router, Vitest with happy-dom, ESLint with the repo's `local/*` rules, Stylelint, Prettier, cspell, vue-tsc; Go only for building the binary that serves the board.

## Global constraints

- The spec is `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0086/DEV-0086-spec-list-every-ticket-in-the-repository-on-a-tickets-page.md`. Its Acceptance Criteria are the bar; a behaviour change found while building amends it first (the criterion in place plus an `## Amendments` entry).
- Before writing code, read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/`. Never edit `docs/wiki/coding/`.
- Branch: `feature/DEV-0086-tickets-page`. Commits are Conventional Commits subjects only (`feat(web): …`, `refactor(web): …`, `test(web): …`), with no trailer, no AI attribution and no ticket code, phase, task or spec wording in a source file, a test name or a commit that changes source.
- No em dash or en dash anywhere, code comments and UI copy included. UI copy is exactly the strings this plan gives.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`.
- Never add a class, a lint suppression or a rule exception only to make lint pass; use the primitive's prop or fix the markup. Search `web/src` for a class's kebab-case name before using it (`local/no-shared-class`).
- No native layout, list, table or control element in a component that imports another component (`local/molecule-elements` in the generic folders, `vue/no-restricted-html-elements` elsewhere): use `Block`, `Flex`, `Grid`, `List`, `ListItem`, `PlainTable` and its parts, `Button`, `Switch`.
- Every `defineProps` key has a JSDoc comment, `defineEmits` has a call-signature `@type`, and every composable and helper has `@param` and `@returns`.
- Shared composable state is module-level; watchers are created once in a detached `effectScope`, as `web/src/composables/usePlanningView.js` (`wire`, `scope`) does.
- Every new test is shown to fail without the code it covers: break the covered line, run the test, watch it fail, restore the line. Record each run in the task report.
- Servers run in the foreground and are stopped before the agent finishes. Never touch port 7700.
- A UI task checks, in a real browser: hover, focus, an open menu, the dark theme and 390 px. happy-dom lays nothing out.
- Run each command from `/storage/development/lioneil/diskette/web` unless the step says otherwise: one test file with `npx vitest run tests/<File>.test.js`, the suite with `npm test`, every linter with `npm run lint`.

## Code grounding

- Create: `web/src/composables/useFilterMenus.js`: builds the filter menu list for the keys a page shows.
  - Reuse: the two copies it replaces, `useBoardFilters` (`menus`, `web/src/composables/useBoardFilters.js`) and `usePlanningView` (`menus`, `web/src/composables/usePlanningView.js`); `menuValues`, `NONE` and `PRIORITY_RANK` from `useTicketView`; `cap` from `useFormat`; `columnTitle` from `useBoard`.
  - Events and docs: `@param` and `@returns` on `useFilterMenus` and `buildMenus`.
  - Shared defaults: `useBoardFilters` and `usePlanningView` change to call it; their menus stay the same.
  - Tests: new `web/tests/useFilterMenus.test.js`, core. `web/tests/BoardToolbar.test.js` and `web/tests/usePlanningView.test.js` stay unchanged and green.
  - Layers: web only. The server, API, CLI and MCP are unchanged.
- Modify: `web/src/composables/useBoardFilters.js`: `menus` calls `buildMenus(onBoard.value, filters, ['type', 'priority', 'assignee', 'label', 'sprint'])`.
- Modify: `web/src/composables/usePlanningView.js`: `menus` calls `buildMenus(nonEpics, filters, ['type', 'priority', 'assignee', 'label', 'column'], { columns: names })` and appends its own Epic menu.
- Create: `web/src/components/board/FilterSortMenu.vue` (moved with `git mv` from `web/src/components/planning/PlanningFilterMenu.vue`): the phone's one Filter and sort button and menu.
  - Props: `...makeItemsProps({ itemTitle: { default: 'label' }, itemValue: { default: 'key' } })`, passed through to `DropMenu`, as `web/src/components/board/SortControl.vue` does; `count` (Number, default 0); `disabled` (Boolean).
  - Reuse: `PlanningFilterMenu.vue` itself, with its call to `usePlanningFilterMenu` moved out to the caller.
  - Tier and composition: molecule of `DropMenu`, `Button`, `Badge`, `IconSlidersHorizontal`, `PriorityMark`.
  - Classes: `.filter-sort-menu-button` (renamed from `.planning-filter-menu-button`); searched, no match in `web/src`.
  - Events and docs: `defineEmits` with `@type {(e: 'pick', key: string) => void}`.
  - Icons: `IconSlidersHorizontal`, existing.
  - Tests: covered by `web/tests/useFilterSortMenu.test.js` for its items and by the Planning header's existing tests; peripheral.
- Create: `web/src/composables/useFilterSortMenu.js` (moved with `git mv` from `web/src/composables/usePlanningFilterMenu.js`): the phone menu's rows and picks for any view.
  - Reuse: `usePlanningFilterMenu`, with the view passed in.
  - Shared defaults: its only caller, `PlanningFilterMenu.vue`, becomes `PlanningToolbar.vue`.
  - Tests: `web/tests/usePlanningFilterMenu.test.js` moves to `web/tests/useFilterSortMenu.test.js`, core.
- Modify: `web/src/components/planning/PlanningToolbar.vue`: renders `FilterSortMenu` with `useFilterSortMenu(usePlanningView())`.
- Create: `web/src/composables/useDataTable.js`: `DataTable`'s own composable (the coding guide names it after the component): the rows, the focus keys and the sort presses, with the comparison, ordering and next sort as private functions above it. It takes `onSort` and `onRow` callbacks, and `DataTable.vue` decides what they emit. (Reshaped after the whole-ticket review; it was `useDataTableRows.js` beside a helper file.)
  - Reuse: `useDataTable` for the order and the next sort; `useMediaQuery` for the stacked layout.
  - Tests: covered by `web/tests/DataTable.test.js`, core.
- Create: `web/src/components/display/TableSortButton.vue`: a sortable heading's button with its arrow (`size="x-small"`), out of `DataTable.vue`. Modify: `PlainTable.vue` (`hideCaption`) and `TableHead.vue` (`visuallyHidden`), so the hidden caption and the stacked heading row are drawn inside the table parts. (Added after the whole-ticket review.)
  - Reuse: none fits. `usePlanningView`'s `orderPart` orders by a fixed field table for one page; this one orders any items by any key with per-key comparisons.
  - Events and docs: `@param` and `@returns` on each helper.
  - Tests: new `web/tests/useDataTable.test.js`, core.
- Create: `web/src/components/display/DataTable.vue`: the generic sortable table with keyboard rows and a stacked phone layout.
  - Headers: `{ key, title, sortable, align, width, primary, stackHidden, stackEnd }`; `width` and `stackEnd` were added after the browser check against the approved mockup (fixed columns; assignee and points at the end of the stacked line). Without a `loading` slot it draws eight skeleton rows with a bar per shown column.
  - Props: `...makeItemsProps({ itemValue: { default: 'id' } })`; its own `headers`, `sortBy`, `mustSort`, `customKeySort`, `caption`, `stack`, `loading`, `noDataText`. `itemTitle` is unused by a table and stays the factory's.
  - Reuse: `PlainTable`, `TableHead`, `TableBody`, `TableRow`, `TableCell` (`web/src/components/display/`), the coding guide's `DataTable` sketch (`docs/wiki/coding/vue/components.md`, the `components/display/DataTable.vue` example), `useMediaQuery`.
  - Tier and composition: organism in `display/` (it imports components, so `local/molecule-elements` applies): `Sheet` card, `PlainTable` parts, `Button` for sortable headings, `VisuallyHidden`, the arrow icons.
  - Classes: `.data-table`, `.data-table-stacked`, `.data-table-heading`, `.data-table-sort`, `.data-table-row`, `.data-table-cell`; each searched, no match in `web/src`.
  - Events and docs: `defineEmits(['update:sortBy', 'click:row'])` with `@type {{(e: 'update:sortBy', value: { key: string, order: 'asc' | 'desc' }[]): void; (e: 'click:row', event: Event, row: { item: object, index: number }): void}}` and a list of the events above it, as `web/src/components/board/SortControl.vue` types its two; JSDoc on every prop; `defineExpose({ focusRow })`.
  - Icons: `IconArrowUp`, `IconArrowDown`, `IconArrowUpDown`, existing.
  - Tests: new `web/tests/DataTable.test.js`, core.
- Create: `web/src/composables/useTickets.js`: the Tickets page's load and module-level state, read by the header, the toolbar and the table. `web/src/composables/useTicketsPage.js` marks the page open and loads on mount. (Reshaped after the whole-ticket review.)
  - Reuse: `usePlanning` (`web/src/composables/usePlanning.js`): the same `settled` ref and `onMounted(reload)`.
  - Tests: new `web/tests/useTickets.test.js`, core, mirroring `web/tests/usePlanning.test.js`.
- Create: `web/src/composables/useTicketsView.js`: the page's filters, sort, switch, search text, archived fetch, rows and counts.
  - Reuse: `usePlanningView` (restore, save, `wire`, detached scope), `usePlanningFilter` (module-level text), `matchesText` (`useTicketMatch`), `matchesFilters` and `compareCodes` (`useTicketView`), `buildMenus` (`useFilterMenus`), `listTickets` (`web/src/api/tickets.js`), `pulse` (`useLiveUpdates`).
  - Composable state: module-level `filters`, `sortBy`, `archived`, `text`, `archive`, `archiveError`, `archiveLoaded`; one detached `effectScope` holding the save watcher, the archive watcher and the pulse watcher.
  - Storage: new key `PREFERENCES.ticketsView` = `diskette.tickets.view` holding `{ filters, sortBy, archived }`; restore keeps the default for each part it cannot read.
  - Tests: new `web/tests/useTicketsView.test.js`, core.
- Create: `web/src/composables/useTicketsAnnouncement.js`: announces the count and the sort.
  - Reuse: `usePlanningFilterAnnouncement` (`web/src/composables/usePlanningFilterAnnouncement.js`): the 500 ms delay and one wait at a time; `useAnnounce`.
  - Composable state: one timer per page scope, released with `onScopeDispose`, as the mirrored composable does.
  - Tests: new `web/tests/useTicketsAnnouncement.test.js`, core, mirroring `web/tests/useBoardFilterAnnouncement.test.js`.
- Modify: `web/src/preferences.js`: adds `ticketsView: 'diskette.tickets.view'` with the comment `// the Tickets page's filters, sort and Show archived switch`.
- Create: `web/src/components/tickets/TicketsTable.vue`: the page's `DataTable` with the ticket cells.
  - Reuse: `DataTable`; cells from `PlanningRow.vue`: `TypeGlyph`, `ColumnStatus`, `PriorityMark`, `Avatar`, `Badge`, `VisuallyHidden`; `AvatarLabel`, `RelativeTime`, `TicketLine`; `useTicketRoute().open`.
  - Tier and composition: container in the `tickets` feature folder.
  - Classes: `.tickets-table` plus one class per cell part named `tickets-table-<part>`; searched, no match.
  - Events and docs: no emits; JSDoc on the component's one exposed method.
  - Tests: covered by `web/tests/TicketsMainWindow.test.js` and the User Testing Guide; peripheral.
- Create: `web/src/components/tickets/TicketsHeader.vue`: the page header: the title and the search (the count left at the user's review; the pagination footer shows it). `web/src/components/tickets/TicketsToolbar.vue` holds the menus, Clear, the switch and the phone menu, as `PlanningToolbar.vue` does, and `web/src/components/tickets/TicketsNoMatch.vue` the no-match text with Clear filters. (Split after the whole-ticket review.)
  - Reuse: `PlanningHeader.vue` and `PlanningToolbar.vue` (layout, `PageHeader sticky wrap`, `SearchHeader`, `FilterPopover`s, Clear, `Divider`), `BoardToolbar.vue` (the count's look), `Switch`, `FilterSortMenu`, `useMediaQuery('(max-width: 760px)')`.
  - Props: `state` (`'loading' | 'error' | 'empty' | 'ready'`, required), as `PlanningHeader` takes it.
  - Classes: `.tickets-header`, `.tickets-header-filters`, `.tickets-header-clear`, `.tickets-header-divider`; searched, no match.
  - Tests: covered by `web/tests/TicketsMainWindow.test.js` and the User Testing Guide; peripheral.
- Create: `web/src/components/tickets/TicketsMainWindow.vue`: the page: header, states, table and drawer.
  - Reuse: `PlanningMainWindow.vue` (scroller, centered column, states, drawer teleport), `EmptyState`, `Banner`, `useRetryButton`, `useNewTicketModal().open('')` as `usePlanningNewTicket` calls it, `ItemDetail`, `Scrim`, `FadeTransition`, `useTicketRoute`.
  - Classes: `.tickets-main-window`, `.tickets-main-window-page`, `.tickets-main-window-art`, `.tickets-main-window-art-error`, `.tickets-main-window-command`; searched, no match.
  - Tests: new `web/tests/TicketsMainWindow.test.js`, peripheral, mirroring `web/tests/PlanningMainWindow.test.js`.
- Create: `web/src/components/illustrations/IllustrationTickets.vue`: the sidebar and empty state art, the Streamline Freehand Accounting Invoice drawing without its dollar sign (the user's choice at review), in the two tones and the format of `IllustrationPlanning.vue`, with `viewBox="-2 -2 28 28"` so it stands as tall as the Planning drawing (about 20.5 of 24 units).
- Create: `web/src/composables/useTicketsTable.js`: opens a row's ticket and forwards `focusRow`, out of `TicketsTable.vue` as `local/no-littering` requires.
- Create: `web/src/composables/useTicketsDrawerFocus.js`: returns focus to the closed ticket's row through `focusRow`, which focuses the first shown row when the ticket left, out of `TicketsMainWindow.vue` for the same rule.
- Modify: `web/src/composables/useLiveUpdates.js`: a `reloaded` counter that `reloadAll` raises, so the archived list follows a reconnect; `pulse` stays as it was, since `LiveStatus` and `useLivePulse` ring on it. (Added after the whole-ticket review.)
- Create: `web/src/pages/tickets/[code].vue`: calls `useRecentRecorder()` and renders `TicketsMainWindow`, as `web/src/pages/planning/[code].vue` does.
- Modify: `web/src/router.js`: the `/tickets/:code?` route.
- Modify: `web/src/composables/useCurrentView.js`: returns `'tickets'` for `/tickets` and its ticket routes.
  - Shared defaults: callers that branch on the view: `Sidebar.vue` (`view === 'board'`, unaffected), `useDocumentTitle.js` (titles the tab "Diskette tickets", correct as is), `useShortcuts.js` (the Planning-only rows test `view !== 'planning'`, correct as is), `useCommands.js` (`view === 'planning'`, correct as is), `useTicketRoute.js` (its `base()` gains `/tickets`), `useColumnNavigation.js` (`goTo` is called only by `SidebarColumns.vue`, which nothing renders since the Columns section left the sidebar; unchanged).
- Modify: `web/src/composables/useTicketRoute.js`: `base()` returns `/tickets` for the Tickets view; only the board's routes keep the filter query.
- Modify: `web/src/components/sidebar/Sidebar.vue`: the Tickets `NavRow` after Planning.
- Modify: `web/src/composables/useShortcutTable.js`: the G then T row; the "/" and Esc rows' labels.
- Modify: `web/src/composables/useShortcuts.js`: the `tickets` action, and its doc comment names G then T.
- Modify: `web/src/composables/useDocumentTitle.js`: its doc comment names the Tickets page; its code already titles the tab "<name> tickets".
- Modify: `web/src/composables/useCommands.js`: "Go to Tickets" after "Go to Planning", icon `IconTable` (existing).
- Test: `web/tests/useTicketRoute.test.js`, `web/tests/useShortcutTable.test.js`, `web/tests/useShortcutsGo.test.js`, `web/tests/useCommands.test.js`, `web/tests/Sidebar.test.js`: each extended for the new view.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-45 | VP-1 | Task 6, Task 11; `web/tests/Sidebar.test.js`, `web/tests/useShortcutsGo.test.js`, `web/tests/useShortcutTable.test.js`, `web/tests/useCommands.test.js` |
| US-2 | AC-4, AC-5, AC-6, AC-28 | VP-2 | Task 5, Task 7, Task 9, Task 10; `web/tests/useTicketsView.test.js`, `web/tests/DataTable.test.js` |
| US-3 | AC-9, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-27, AC-43, AC-46 | VP-3, VP-5, VP-10 | Task 4, Task 5, Task 7; `web/tests/useDataTable.test.js`, `web/tests/DataTable.test.js`, `web/tests/useTicketsView.test.js` |
| US-4 | AC-14, AC-15, AC-16, AC-17, AC-18, AC-19, AC-20, AC-43, AC-44 | VP-4, VP-5, VP-10, VP-11 | Task 2, Task 7, Task 9; `web/tests/useFilterMenus.test.js`, `web/tests/useTicketsView.test.js` |
| US-5 | AC-14, AC-15, AC-21, AC-33, AC-40 | VP-5 | Task 7, Task 10; `web/tests/useTicketsView.test.js` |
| US-6 | AC-22, AC-23, AC-24 | VP-6 | Task 6, Task 10; `web/tests/useTicketRoute.test.js`, `web/tests/DataTable.test.js` |
| US-7 | AC-17, AC-24, AC-25, AC-26, AC-27 | VP-6 | Task 5, Task 9; `web/tests/DataTable.test.js` |
| US-8 | AC-29, AC-30, AC-31, AC-44 | VP-7, VP-11 | Task 3, Task 5, Task 9; `web/tests/useFilterSortMenu.test.js`, `web/tests/DataTable.test.js` |
| US-9 | AC-32, AC-33 | VP-8, VP-5 | Task 5, Task 7; `web/tests/useTicketsView.test.js`, `web/tests/DataTable.test.js` |
| US-10 | AC-34 | VP-8 | Task 10; User Testing Guide step 21 |
| US-11 | AC-35, AC-36, AC-37, AC-38, AC-39, AC-40 | VP-9, VP-5 | Task 7, Task 10; `web/tests/useTickets.test.js`, `web/tests/TicketsMainWindow.test.js` |
| US-12 | AC-5, AC-13, AC-41, AC-42, AC-46 | VP-2, VP-3, VP-4 | Task 5, Task 8; `web/tests/DataTable.test.js`, `web/tests/useTicketsAnnouncement.test.js` |

## Phase 1: The mockup

A static mockup of the Tickets page that the user approves before any Vue UI is built. It can be reviewed on its own in a browser.

### Task 1: Tickets page mockup

**Kind:** peripheral (a gitignored design file)
**Breaking cases:** a title longer than the Title column at 1440 px must ellipse on one line (long input, targets a row that grows two lines tall); a filter that matches nothing must show the no-match row with Clear filters (empty result, targets a table with no body)

**Files:**

- Create: `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0086/progress/mockup/index.html` and its `styles/` folder (the `progress/` folder is gitignored by `/docs/dev/**/progress/*` in the root `.gitignore`).

**Interfaces:**

- Consumes: the Planning page mockup at `/storage/development/lioneil/diskette/docs/dev/done/DEV-0168/progress/mockup/` (`index.html` and `styles/`), which draws today's Planning header and rows at 1440 px and 390 px in both themes.
- Produces: a mockup the user approves, with a note under the frame naming what to look at.

- [x] **Step 1: Copy the base.** Copy `/storage/development/lioneil/diskette/docs/dev/done/DEV-0168/progress/mockup/` to `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0086/progress/mockup/` and read its `index.html` whole.
- [x] **Step 2: Draw the page.** A subagent (Sonnet) builds it from the brief in this step and writes its report to `/storage/development/lioneil/diskette/docs/sdd/DEV-0086-mockup-report.md`. The brief states:
  - The page: the Planning page's sticky header with the title "Tickets", the count beside it ("183 tickets", or "12 of 183 tickets" while filtered), the magnifier search with the "/" hint (label "Filter by code or title"), the menus Type, Priority, Assignee, Label, Sprint and Column, Clear while a menu has a value, a strong vertical divider, and a `Switch` labelled "Show archived". The page column is centered with a 1268 px maximum width and the Planning page's padding (16px 22px 40px; 16px 16px 32px at 760 px and narrower).
  - The table: one bordered card like a Planning group, caption "Tickets" visually hidden, a heading row Code, Title, Type, Column, Priority, Assignee, Sprint, Points, Updated in the uppercase sans face, each a button with an arrow after it (up-down while unsorted, up or down on the sorted heading); Points right-aligned. Rows: the code in the dim tabular face; the title on one line with an ellipsis; the type glyph and "Feature"; the column dot and "In progress"; the priority mark and "High"; the avatar and "lioneil", or the nobody avatar and "Unassigned" in the dim color; "SPRINT-0006" or blank; the points badge or blank; "2h ago" with the full date in a tooltip. Row hover and focus as the Planning rows draw them. The heading row stays under the page header while the page scrolls.
  - 390 px: the menus, Clear and the switch become one "Filter and sort" button with the count badge; the heading row is hidden; each row is two lines, the type glyph, code and title first, then the column dot, priority mark, avatar and points badge with no names; no sideways scroll.
  - Data: 40 rows from this repository's tickets (`diskette list --json` from `/storage/development/lioneil/diskette`), with at least one ticket with no assignee, one with no sprint, one with no points, one epic and one with a title past 80 characters.
  - Control strip (above the frame): Width 1440 or 390; Theme light or dark; Sort (Updated descending, Title ascending, Priority descending); Filter (None, "Priority: High" applied, "No match" with the search text `zzz`); State (Ready, Loading with skeleton rows, Empty with the illustration and "No tickets yet." and New ticket, Error with "Cannot load the tickets." and Retry, Archived error with the banner "Cannot load the archived tickets." and Retry); Show archived on or off (on adds the Archived ticket DEV-0143 and "Archived" to the Column menu).
  - The note under the frame: what to look at (the heading row and its arrows, the cells, the phone rows, the count, the states, both themes), and the open questions: whether Type shows its name beside the glyph, and whether Assignee shows the handle beside the avatar.
  - Checks: Playwright from `/storage/development/codrasil/itinerarium/node_modules/playwright-core` with the cached Chromium in `~/.cache/ms-playwright`, from `file://`, at 1440 and 390 in both themes and every State and Filter value: no console errors and `scrollWidth` equal to the frame's width at 390. The agent looks at the 1440 light sorted, 1440 dark filtered and 390 dark screenshots itself and fixes what looks wrong. No git commit; edit nothing outside the mockup folder and the report.
- [x] **Step 3: Read the report and the screenshots,** fix what the report flags, and show the user the path `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0086/progress/mockup/index.html`.
- [x] **Step 4: Rounds with the user.** Each correction is one change, one line back, then wait (the fast tuning loop). Every visible decision the user makes is recorded in the spec's Decisions or Amendments.
- [x] **Step 5: Record the approval.** Add the line `Mockup approved <date>: progress/mockup/index.html beside this file.` under the spec's title, and commit the spec with `docs: record the DEV-0086 mockup approval`.

### Testing

- [x] **Unit** · N/A: a static design file.
- [x] **Feature** · N/A: a static design file.
- [x] **Verification** · The user approved the mockup, and the spec's title line records the date. Approved 2026-11-23.

##### Manual *(covers no VP: the mockup is the design gate before VP-2 and VP-7)*

1. Open `file:///storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0086/progress/mockup/index.html` in Chrome.
2. Expect the page at 1440 px, light theme, sorted by Updated descending, with 40 rows.
3. Set Width to 390; expect two-line rows and the Filter and sort button, and no sideways scroll.
4. Set Theme to dark at both widths; expect the same layout in the dark tokens.
5. Cleanup: nothing; the folder is gitignored.

## Phase 2: Shared filter menus

The filter menu builder and the phone Filter and sort menu become shared code. The board and the Planning page show exactly what they show today; this phase ships and is tested alone.

### Task 2: `useFilterMenus`

**Kind:** core (the values and order every filter menu offers)
**Breaking cases:** a Priority value that `PRIORITY_RANK` does not know, such as `Urgent`, must sort after Trivial (an unknown value, targets a NaN comparison); a Column value chosen earlier that the project no longer has must stay offered after the current columns (a stale choice, targets a menu that drops a chosen value)

**Files:**

- Create: `web/src/composables/useFilterMenus.js`
- Modify: `web/src/composables/useBoardFilters.js` (`menus`), `web/src/composables/usePlanningView.js` (`menus`)
- Test: `web/tests/useFilterMenus.test.js`

**Interfaces:**

- Consumes: `menuValues(tickets: object[], chosen: string[], pick: (ticket) => (string | undefined)[]) => string[]`, `NONE`, `PRIORITY_RANK` from `useTicketView()`; `cap(text: string) => string` from `useFormat()`; `columnTitle(name: string) => string` from `useBoard()`.
- Produces:

```js
/**
 * @typedef {{ value: string, label: string, prio?: string, handle?: string, nobody?: boolean, type?: string }} MenuOption
 * @typedef {{ key: string, label: string, options: MenuOption[], noDataText?: string }} FilterMenu
 */
// useFilterMenus() => { buildMenus }
// buildMenus(
//   tickets: object[],
//   filters: Record<string, string[]>,
//   keys: ('type' | 'priority' | 'assignee' | 'label' | 'sprint' | 'column')[],
//   options?: { columns?: string[] },
// ) => FilterMenu[]
```

  Each key gives one menu, in the order of `keys`, built exactly as today's code builds it:
  - `type`: label `Type`, noDataText `No types`, values sorted by name, `{ value, label: cap(value), type: value }`.
  - `priority`: label `Priority`, noDataText `No priorities`, sorted by `PRIORITY_RANK[v] ?? 99`, `{ value, label: value, prio: value.toLowerCase() }`.
  - `assignee`: label `Assignee`, no noDataText, sorted by name, `{ value, label: value, handle: value }`, then `{ value: NONE, label: 'Unassigned', nobody: true }`.
  - `label`: label `Label`, noDataText `No labels`, values from `t.labels ?? []`, sorted by name, `{ value, label: value }`.
  - `sprint`: label `Sprint`, no noDataText, sorted by name, `{ value, label: value }`, then `{ value: NONE, label: 'No sprint' }`.
  - `column`: label `Column`, no noDataText, `[...options.columns, ...filters.column not in options.columns]`, each `{ value, label: columnTitle(value) }`.

- [x] **Step 1: Write the tests** in `web/tests/useFilterMenus.test.js`: `builds the menus in the order of the keys`; `sorts priorities by rank with an unknown one last` (tickets with `Low`, `Urgent`, `Critical` give `['Critical', 'Low', 'Urgent']`); `adds Unassigned and No sprint after the names`; `offers a chosen value that no ticket has any more`; `offers the given columns, then a chosen column the project no longer has` (`columns: ['backlog', 'done']`, chosen `['gone']` gives values `['backlog', 'done', 'gone']` with labels `['Backlog', 'Done', 'Gone']`); `leaves noDataText off the Assignee, Sprint and Column menus`.
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/useFilterMenus.test.js`: each fails because `buildMenus` is not yet written (write the file first with `buildMenus` returning `[]`, so the failures are assertions).
- [x] **Step 3: Implement** `buildMenus` in `web/src/composables/useFilterMenus.js` by moving the option-building code out of `useBoardFilters.menus` and `usePlanningView.menus`. Then `useBoardFilters.menus` returns `buildMenus(onBoard.value, filters, ['type', 'priority', 'assignee', 'label', 'sprint'])`, and `usePlanningView.menus` returns `[...buildMenus(tickets.value.filter((t) => t.type !== 'epic'), filters, ['type', 'priority', 'assignee', 'label', 'column'], { columns: names }), epicMenu]` with `names` and the Epic menu built as today. Remove the helpers the move orphans (`values`, `byName`) from both files.
- [x] **Step 4: Run them, watch them pass.** `npx vitest run tests/useFilterMenus.test.js tests/BoardToolbar.test.js tests/usePlanningView.test.js tests/FilterPopover.test.js`: all pass, with the board and Planning tests unchanged.
- [x] **Step 5: Show each test can fail.** Break the `?? 99` fallback, the `NONE` row and the `gone` append in turn, run the file, watch the matching test fail, restore.
- [x] **Step 6: Commit.** `refactor(web): build every filter menu in one composable`

### Task 3: `FilterSortMenu` and `useFilterSortMenu`

**Kind:** core (the phone menu's rows and picks, which the Planning page and the Tickets page share)
**Breaking cases:** a filter value holding a colon, such as `epic:DEV-1`, must toggle only that value (a value with the key separator, targets the split on the first colon); a pick of an extra row's key must reach the view's `pickExtra` and never `pickSort` (a key that is neither a menu nor a sort field, targets the fall-through)

**Files:**

- Move: `web/src/components/planning/PlanningFilterMenu.vue` to `web/src/components/board/FilterSortMenu.vue` (`git mv`)
- Move: `web/src/composables/usePlanningFilterMenu.js` to `web/src/composables/useFilterSortMenu.js` (`git mv`)
- Move: `web/tests/usePlanningFilterMenu.test.js` to `web/tests/useFilterSortMenu.test.js` (`git mv`)
- Modify: `web/src/components/planning/PlanningToolbar.vue`

**Interfaces:**

- Consumes: the Planning view from `usePlanningView()`: `filters`, `menus`, `anyMenuFilter`, `clear()`, `sortItems`, `pickSort(key)`.
- Produces:

```js
// useFilterSortMenu(view: {
//   filters: Record<string, string[]>,
//   menus: ComputedRef<FilterMenu[]>,
//   anyMenuFilter: ComputedRef<boolean>,
//   clear: () => void,
//   sortItems: ComputedRef<object[]>,
//   pickSort: (key: string) => void,
//   extraItems?: ComputedRef<{ key: string, label: string, role: 'menuitemcheckbox', checked: boolean }[]>,
//   pickExtra?: (key: string) => void,
// }) => { items: ComputedRef<object[]>, pick: (key: string) => void, count: ComputedRef<number> }
```

  `items` is today's list (each menu with its submenu, a separator, the Sort submenu), then, when `extraItems` has rows, a separator and those rows, then Clear filters while any menu has a value, as today. `pick(key)`: `clear` clears; a key whose part before the first colon is a menu's key toggles that value; a key in `extraItems` calls `pickExtra(key)`; any other key calls `pickSort(key)`.

  `FilterSortMenu.vue` props: `...makeItemsProps({ itemTitle: { default: 'label' }, itemValue: { default: 'key' } })` passed to `DropMenu`, `count` (Number, default 0), `disabled` (Boolean, default false); emits `pick` with the key.

- [x] **Step 1: Move the files** with `git mv`, rename the class to `.filter-sort-menu-button`, the composable to `useFilterSortMenu(view)`, and update the test's imports and its calls to `useFilterSortMenu(usePlanningView())`. Its assertions stay as they are.
- [x] **Step 2: Add the tests** to `web/tests/useFilterSortMenu.test.js`: `adds the extra rows after the sort` (an `extraItems` row `{ key: 'archived', label: 'Show archived', role: 'menuitemcheckbox', checked: false }` comes after the Sort row and a separator, and before Clear filters); `sends an extra row's pick to pickExtra` (pick `archived` calls `pickExtra('archived')` once and `pickSort` never).
- [x] **Step 3: Run them, watch the new ones fail.** `npx vitest run tests/useFilterSortMenu.test.js`: the two new tests fail on their assertions, the moved ones pass.
- [x] **Step 4: Implement** the extra rows and `pickExtra` in `useFilterSortMenu.js`, `FilterSortMenu.vue`'s props, emit and pass-through, and in `PlanningToolbar.vue` `const { items, pick, count } = useFilterSortMenu(usePlanningView())` with `<FilterSortMenu v-if="isPhone" :items="items" :count="count" :disabled="disabled" @pick="pick" />`.
- [x] **Step 5: Run the Planning and menu tests.** `npx vitest run tests/useFilterSortMenu.test.js tests/PlanningMainWindow.test.js tests/DropMenu.test.js`: all pass.
- [x] **Step 6: Show each new test can fail.** Break the extra rows' append and the `pickExtra` branch in turn, run, watch the matching test fail, restore.
- [x] **Step 7: Commit.** `refactor(web): share the phone's filter and sort menu`

### Testing

- [x] **Unit** · `web/tests/useFilterMenus.test.js` (the six menus, rank order with an unknown priority last, Unassigned and No sprint, stale choices, given columns); `web/tests/useFilterSortMenu.test.js` (today's cases plus the extra rows and `pickExtra`).
- [x] **Feature** · N/A: no route or API changes in this phase.
- [x] **Verification** · Spec VP-11: `npm test` passes with `BoardToolbar.test.js`, `usePlanningView.test.js` and `PlanningMainWindow.test.js` unchanged, `npm run lint` passes, and this phase's Manual shows the same menus as `main`.
  - AC-44: pass (VP-11). 2026-11-23 at 9c90453: 24 menu comparisons with an `origin/main` build match (board, Planning, the 390 px Filter and sort menu); the board and Planning tests are unchanged against `origin/main`; `npm test` 184 files, 1915 passed; lint exit 0.

##### Manual *(covers VP-11)*

1. From `/storage/development/lioneil/diskette`, build: `cd web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`.
2. Make a scratch copy: `rm -rf /tmp/tickets-page-try && mkdir /tmp/tickets-page-try && cp -a .diskette docs /tmp/tickets-page-try/`.
3. In `/tmp/tickets-page-try`, run `/tmp/diskette serve --port 7761` in the foreground and open `http://127.0.0.1:7761/board` at 1440 px.
4. Build `origin/main` for comparison: `rm -rf /tmp/diskette-main-src && mkdir /tmp/diskette-main-src && git -C /storage/development/lioneil/diskette archive origin/main | tar -x -C /tmp/diskette-main-src && cd /tmp/diskette-main-src/web && npm ci && npm run build && cd .. && go build -o /tmp/diskette-main ./cmd/diskette`; copy the tickets again with `rm -rf /tmp/tickets-page-main && cp -a /tmp/tickets-page-try /tmp/tickets-page-main`, and in `/tmp/tickets-page-main` run `/tmp/diskette-main serve --port 7762` in the foreground.
5. Open Type, Priority, Assignee, Label and Sprint on `http://127.0.0.1:7761/board` and on `http://127.0.0.1:7762/board` side by side; expect the same values in the same order.
6. Open `/planning` on both; open Type, Priority, Assignee, Label, Column and Epic; expect the same values in the same order.
7. Resize both to 390 px; open Filter and sort; expect the same rows, and a pick in each submenu filtering the same rows.
8. Cleanup: stop both servers with Ctrl+C; `rm -rf /tmp/diskette-main-src /tmp/diskette-main /tmp/tickets-page-main /tmp/tickets-page-try`.

## Phase 3: `DataTable`

The generic table, tested alone with unit and component tests. Nothing renders it until Phase 4.

### Task 4: `useDataTable` helpers

**Kind:** core (the ordering every sortable table relies on)
**Breaking cases:** sorting `[{ p: 10 }, { p: 9 }, { p: '' }, { p: 2 }]` by `p` descending must give `10, 9, 2, ''` (numbers compared as numbers with an empty value last in a descending sort, targets string comparison and a sign flip on empties); sorting twice, ascending then descending, from the same `items` must give the exact reverse of the non-empty values (reused state, targets compounding a sorted array)

**Files:**

- Create: `web/src/composables/useDataTable.js`
- Test: `web/tests/useDataTable.test.js`

**Interfaces:**

- Produces: `useDataTable() => { compareValues, sortItems, nextSortBy, isEmpty }`, with this code (the ordering rule is the decision):

```js
/** @param {unknown} v @returns {boolean} */
const isEmpty = (v) => v === null || v === undefined || v === '';

/** @param {unknown} a @param {unknown} b @returns {number} */
const compareValues = (a, b) => {
  const an = typeof a === 'number' ? a : Number(a);
  const bn = typeof b === 'number' ? b : Number(b);
  if (!Number.isNaN(an) && !Number.isNaN(bn)) return an - bn;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
};

/**
 * @param {object[]} items
 * @param {{ key: string, order: 'asc' | 'desc' }[]} sortBy
 * @param {Record<string, (a: unknown, b: unknown) => number>} [customKeySort]
 * @returns {object[]}
 */
const sortItems = (items, sortBy, customKeySort = {}) => {
  const by = sortBy[0];
  if (!by) return [...items];
  const compare = customKeySort[by.key] ?? compareValues;
  const sign = by.order === 'desc' ? -1 : 1;
  return items
    .map((item, i) => ({ item, i, v: item[by.key] }))
    .sort((a, b) => {
      if (isEmpty(a.v) && isEmpty(b.v)) return a.i - b.i;
      if (isEmpty(a.v)) return 1;
      if (isEmpty(b.v)) return -1;
      return sign * compare(a.v, b.v) || a.i - b.i;
    })
    .map((x) => x.item);
};

/**
 * @param {{ key: string, order: 'asc' | 'desc' }[]} sortBy
 * @param {string} key
 * @param {boolean} mustSort
 * @returns {{ key: string, order: 'asc' | 'desc' }[]}
 */
const nextSortBy = (sortBy, key, mustSort) => {
  const now = sortBy[0];
  if (now?.key !== key) return [{ key, order: 'asc' }];
  if (now.order === 'asc') return [{ key, order: 'desc' }];
  return mustSort ? [{ key, order: 'asc' }] : [];
};
```

- [x] **Step 1: Write the tests** in `web/tests/useDataTable.test.js`: `compares numbers as numbers` (`compareValues(9, 10) < 0`, `compareValues('9', '10') < 0`); `compares text with numeric parts` (`compareValues('DEV-0009', 'DEV-0010') < 0`, `compareValues('b', 'A') > 0`); `puts empty values last in both directions` (the first breaking case, and ascending gives `2, 9, 10, ''`); `keeps ties in arrival order` (two items with `p: 1` keep their order in both directions); `uses a custom comparison for its key` (`customKeySort: { p: (a, b) => b - a }` ascending gives `10, 9, 2`); `never changes the items passed in` (the input array's order is the same after `sortItems`); `returns a copy when nothing sorts` (`sortItems(items, [])` is a new array in the same order); `steps a heading ascending, then descending` (`nextSortBy([], 'a', false)` is `[{ key: 'a', order: 'asc' }]`, then `desc`); `clears the sort on a third press without mustSort` (`nextSortBy([{ key: 'a', order: 'desc' }], 'a', false)` is `[]`); `returns to ascending on a third press with mustSort`; `sorts another heading ascending`.
- [x] **Step 2: Run them, watch them fail.** With the file exporting `useDataTable` returning stubs (`sortItems` returning `items`, `nextSortBy` returning `sortBy`, `compareValues` returning `0`): `npx vitest run tests/useDataTable.test.js` fails on the assertions.
- [x] **Step 3: Implement** the code in this task's Interfaces, with the `@param` and `@returns` JSDoc filled in prose as `useTicketView.js` writes it.
- [x] **Step 4: Run them, watch them pass.** Same command.
- [x] **Step 5: Commit.** `feat(web): add the data table's sort helpers`

### Task 5: `DataTable`

**Kind:** core (sorting, row focus and the stacked roles that every later table uses)
**Breaking cases:** when the focused row's item leaves `items` (a ticket deleted elsewhere), focus must stay on the row now at the same index, or the last row when the list got shorter than that index (an edit sequence, targets a tabindex lost from every row); with `stack` set and the phone query matching, every `tr` must have `role="row"` and every `td` `role="cell"` (a width change, targets a table that loses its roles under CSS `display`)

**Files:**

- Create: `web/src/components/display/DataTable.vue`
- Test: `web/tests/DataTable.test.js`

**Interfaces:**

- Consumes: `useDataTable() => { sortItems(items, sortBy, customKeySort), nextSortBy(sortBy, key, mustSort) }`; `useMediaQuery(query: string) => Ref<boolean>` (`web/src/composables/useMediaQuery.js`); `PlainTable` (`caption` prop), `TableHead`, `TableBody`, `TableRow`, `TableCell` (`header`, `scope` props), all in `web/src/components/display/`.
- Produces:

```js
defineProps({
  ...makeItemsProps({ itemValue: { default: 'id' } }),
  /** The columns: the key each cell reads, its heading, whether it sorts, its alignment, whether it leads a stacked row, and whether a stacked row leaves it out. */
  headers: { type: /** @type {PropType<{ key: string, title: string, sortable?: boolean, align?: 'start' | 'end', primary?: boolean, stackHidden?: boolean }[]>} */ (Array), required: true },
  /** The sort, one entry: the key and the direction. */
  sortBy: { type: /** @type {PropType<{ key: string, order: 'asc' | 'desc' }[]>} */ (Array), default: () => [] },
  /** Whether a third press on the sorted heading keeps a sort, so the table always has one. */
  mustSort: { type: Boolean, default: false },
  /** A comparison for the values of a key, used in place of the default one. */
  customKeySort: { type: /** @type {PropType<Record<string, (a: unknown, b: unknown) => number>>} */ (Object), default: () => ({}) },
  /** The caption, read by assistive technology and visually hidden. */
  caption: { type: String, default: '' },
  /** Whether each row stacks into two lines at 760 px and narrower. */
  stack: { type: Boolean, default: false },
  /** Whether the rows are loading; the loading slot replaces the body. */
  loading: { type: Boolean, default: false },
  /** The text the body shows when there are no items. */
  noDataText: { type: String, default: 'No data' },
});
// emits: 'update:sortBy' (value), 'click:row' (event, { item, index })
// slots: `item.<key>` ({ item, index, stacked }), `header.<key>` ({ header }), `no-data`, `loading`
// exposed: focusRow(value: unknown) => void
```

  Behaviour, drawn with `PlainTable`, `TableHead`, `TableBody`, `TableRow` and `TableCell` inside a bordered `Sheet` (`border`, `rounded="default"`) with no `overflow` set, so the sticky heading row works:
  - `shown` is `sortItems(items, sortBy, customKeySort)`, recomputed on every change; each `TableRow` is keyed by `item[itemValue]`.
  - A sortable heading's `th` (`TableCell header scope="col"`) holds a `Button` with the `header.<key>` slot or the title, then `IconArrowUp` (ascending), `IconArrowDown` (descending) or `IconArrowUpDown` (unsorted), `aria-hidden`; the `th` has `aria-sort="ascending"` or `"descending"` while sorted and no `aria-sort` otherwise. A press emits `update:sortBy` with `nextSortBy(sortBy, header.key, mustSort)`. A heading with `sortable: false` is plain text.
  - The heading row is `position: sticky; top: var(--data-table-sticky-top, 0)` with the card's background.
  - Rows: one `tr` has `tabindex="0"` (the focused value, else the first row) and every other `-1`. ArrowUp, ArrowDown, Home and End on a row move focus and call `.focus()`; Enter and a click emit `click:row` and make that row the focused one. When `items` changes and the focused value is gone, the focused value becomes the row now at its old index, else the last row. `focusRow(value)` makes that row focused and calls `.focus()` after `nextTick`.
  - `loading` replaces the body with one row whose cell spans every column and holds the `loading` slot; no items gives one such row with the `no-data` slot or `noDataText`.
  - Stacked (`stack` and `useMediaQuery('(max-width: 760px)')`): the root has `.data-table-stacked`; the rule `.data-table-stacked .data-table-heading` hides `thead` with the declarations of `.visually-hidden` in `web/src/components/display/VisuallyHidden.vue` (`position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%)`), so assistive technology still reads the headings; `stackHidden` cells are not rendered; each `tr` is a two-line grid, the `primary` cell on the first line, the others in a row on the second; `table`, `thead`, `tbody`, `tr`, `th` and `td` have explicit `role` attributes (`table`, `rowgroup`, `row`, `columnheader`, `cell`); the `item.<key>` slots get `stacked: true`.

- [x] **Step 1: Write the tests** in `web/tests/DataTable.test.js`, mounting with the helpers `web/tests/PlainTable.test.js` uses: `renders a column heading per header with scope col`; `marks the sorted heading with aria-sort and the arrow`; `emits the next sort when a heading is pressed` (unsorted to asc, asc to desc, desc to `[]` without `mustSort`, desc to asc with it); `draws a heading with sortable false as text`; `orders the rows by the sort with empty values last`; `fills a cell from its item slot`; `emits click:row on a press and on Enter`; `moves focus with Up, Down, Home and End`; `keeps one row in the Tab order`; `keeps focus on the same index when the focused item leaves`; `focuses the row focusRow names`; `shows the no-data slot when there are no items`; `shows the loading slot while loading`; `stacks with roles and leaves out stackHidden cells` (with `window.matchMedia` stubbed to match `(max-width: 760px)`).
- [x] **Step 2: Run them, watch them fail.** With `DataTable.vue` rendering only `PlainTable` and its caption: `npx vitest run tests/DataTable.test.js` fails on the assertions.
- [x] **Step 3: Implement** `DataTable.vue` by this task's Behaviour list, mirroring the coding guide's `DataTable` sketch for the markup and `PlanningRow.vue` for the row focus look (`:focus-visible` ring from the tokens).
- [x] **Step 4: Run them, watch them pass.** Same command, then `npm run lint`.
- [x] **Step 5: Show the branch tests can fail.** Break the `aria-sort` binding, the `mustSort` branch, the index fallback and the stacked `role` binding in turn, run, watch the matching test fail, restore.
- [x] **Step 6: Commit.** `feat(web): add a sortable data table`

### Testing

- [x] **Unit** · `web/tests/useDataTable.test.js` (number and text comparison, empty values last in both directions, ties, custom comparisons, no mutation, the sort steps with and without `mustSort`); `web/tests/DataTable.test.js` (headings, `aria-sort`, sort events, slots, `click:row`, row keys, focus kept, `focusRow`, no-data and loading, stacked roles).
- [x] **Feature** · N/A: nothing renders the table until Phase 4.
- [x] **Verification** · N/A: the table's VP items (VP-3, VP-6, VP-7) are verified on the page in Phase 4.

##### Manual

N/A: the component is verified through the Tickets page in Phase 4.

## Phase 4: The Tickets page

The page, its route, its state, the sidebar entry, the shortcut and the palette command. It ships the feature.

### Task 6: Route, current view and ticket route

**Kind:** core (which page an address shows, and where the drawer's routes go)
**Breaking cases:** `/ticketsx` must stay the board view (a near-miss path, targets a regex with no boundary); opening a ticket from `/tickets` with a board filter in the address query must go to `/tickets/DEV-0042` with no query (targets the board's filter query following the drawer onto another page)

**Files:**

- Modify: `web/src/router.js`, `web/src/composables/useCurrentView.js`, `web/src/composables/useTicketRoute.js`, `web/src/preferences.js`
- Create: `web/src/pages/tickets/[code].vue`, rendering `PageHeader title="Tickets"` and calling `useRecentRecorder()`; Task 10 replaces the header with `TicketsMainWindow`.
- Test: `web/tests/useTicketRoute.test.js`

**Interfaces:**

- Produces: `useCurrentView() => { view: ComputedRef<'board' | 'planning' | 'tickets'> }` with `/^\/tickets(\/|$)/` giving `tickets`; `useTicketRoute().open(code)` going to `/tickets/<code>` and `close()` to `/tickets` on the Tickets view, each with no query; `PREFERENCES.ticketsView === 'diskette.tickets.view'`.

- [x] **Step 1: Write the tests** in `web/tests/useTicketRoute.test.js`, mirroring its Planning cases: `opens a ticket under /tickets on the Tickets page`; `closes to /tickets`; `drops the board's filter query on the Tickets page` (route `/tickets?type[0]=bug`, `open('DEV-0042')` pushes `{ path: '/tickets/DEV-0042' }`); `keeps /ticketsx on the board`.
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/useTicketRoute.test.js`: the new cases fail on the pushed path.
- [x] **Step 3: Implement.** `router.js` adds `const TicketsPage = () => import('@/pages/tickets/[code].vue');` and `{ path: '/tickets/:code?', component: TicketsPage }` after Planning. `useCurrentView` tests the Planning pattern, then `/^\/tickets(\/|$)/`, else `board`, and its JSDoc and `@type` name the three views. `useTicketRoute`: `base()` returns `/planning`, `/tickets` or `/board` by the view; `go` keeps `pickFilterQuery(route.query)` only on the board. `preferences.js` adds the key after `planningClosed`'s neighbours, with its comment.
- [x] **Step 4: Run them, watch them pass.** Same command.
- [x] **Step 5: Show each can fail.** Break the `(\/|$)` boundary and the board-only query in turn, run, watch the matching test fail, restore.
- [x] **Step 6: Commit.** `feat(web): add the tickets route`

### Task 7: `useTickets` and `useTicketsView`

**Kind:** core (the page's rows, counts, kept view, archived fetch and state)
**Breaking cases:** two archived fetches that answer out of order (the first slower) must leave the second's tickets listed (a race, targets a stale response winning); a saved view `{ "filters": { "type": ["bug"], "priority": "High" }, "sortBy": [{ "key": "nope", "order": "asc" }], "archived": "yes" }` must restore the Type filter and keep the defaults for Priority, the sort and the switch (partly unreadable storage, targets an all-or-nothing restore)

**Files:**

- Create: `web/src/composables/useTickets.js`, `web/src/composables/useTicketsView.js`
- Test: `web/tests/useTickets.test.js`, `web/tests/useTicketsView.test.js`

**Interfaces:**

- Consumes: `useBoard() => { tickets: Ref<Ticket[]>, columns: ComputedRef<Column[]>, error: Ref<ApiError | null>, load: () => Promise<void>, columnTitle }`; `listTickets(q?: string, all?: boolean) => Promise<Ticket[]>` (`web/src/api/tickets.js`); `useLiveUpdates() => { pulse: Ref<number>, … }`; `matchesText(ticket, query) => boolean`; `matchesFilters(ticket, filters) => boolean`, `compareCodes(a, b) => number`, `PRIORITY_RANK` from `useTicketView()`; `buildMenus(tickets, filters, keys, { columns })` from `useFilterMenus()`; `PREFERENCES.ticketsView`.
- Produces:

```js
// useTickets() => { state: ComputedRef<'loading' | 'error' | 'empty' | 'ready'>, reload: () => Promise<void> }
//   loads the board's tickets on mount, as usePlanning does; error when the load failed and no ticket is loaded;
//   loading until the first load settles (a return visit with tickets loaded starts settled); empty when no ticket is
//   listed and the archived list (when loaded) is empty; else ready.

// useTicketsView() => {
//   text: Ref<string>,
//   filters: { type: string[], priority: string[], assignee: string[], label: string[], sprint: string[], column: string[] },
//   sortBy: Ref<{ key: string, order: 'asc' | 'desc' }[]>,     // default [{ key: 'updated', order: 'desc' }]
//   archived: Ref<boolean>,                                    // default false
//   menus: ComputedRef<FilterMenu[]>,                          // the six menus over the source tickets
//   anyMenuFilter: ComputedRef<boolean>, isFiltering: ComputedRef<boolean>,
//   clear: () => void,                                         // empties every menu
//   clearAll: () => void,                                      // empties the text and every menu
//   rows: ComputedRef<Ticket[]>,                               // the source tickets that pass the text and the menus
//   listed: ComputedRef<number>, count: ComputedRef<string>,
//   archiveError: Ref<ApiError | null>, retryArchive: () => Promise<void>,
//   customKeySort: Record<'code' | 'priority' | 'column' | 'sprint' | 'updated', (a, b) => number>,
//   sortItems: ComputedRef<object[]>, pickSort: (key: string) => void, sortSaid: ComputedRef<string>,
//   extraItems: ComputedRef<object[]>, pickExtra: (key: string) => void,
// }
```

  The rules, written as code where a description could go wrong:

```js
const SORT_FIELDS = [
  { key: 'code', label: 'Code' }, { key: 'title', label: 'Title' }, { key: 'type', label: 'Type' },
  { key: 'column', label: 'Column' }, { key: 'priority', label: 'Priority' }, { key: 'assignee', label: 'Assignee' },
  { key: 'sprint', label: 'Sprint' }, { key: 'points', label: 'Points' }, { key: 'updated', label: 'Updated' },
];

// The source is the archived list only once it has loaded without an error; until then, and after a failed fetch,
// the board's tickets are listed.
const source = computed(() => (archived.value && archiveLoaded.value && !archiveError.value ? archive.value : tickets.value));

// Only the latest fetch may write: a slower earlier answer is dropped.
let latest = 0;
const fetchArchive = async () => {
  const mine = ++latest;
  try {
    const list = await listTickets('', true);
    if (mine !== latest) return;
    archive.value = list;
    archiveLoaded.value = true;
    archiveError.value = null;
  } catch (e) {
    if (mine !== latest) return;
    archiveError.value = e;
  }
};

const customKeySort = {
  code: compareCodes,
  sprint: compareCodes,
  priority: (a, b) => (PRIORITY_RANK[a] ?? 99) - (PRIORITY_RANK[b] ?? 99),
  column: (a, b) => order(a) - order(b), // order(name): its index in useBoard().columns, else columns.length
  updated: (a, b) => (Date.parse(a) || 0) - (Date.parse(b) || 0),
};

// "128 tickets", "1 ticket", "12 of 128 tickets", "1 of 1 ticket": the noun follows the last number.
const noun = (n) => (n === 1 ? 'ticket' : 'tickets');
const count = computed(() =>
  isFiltering.value ? `${rows.value.length} of ${listed.value} ${noun(listed.value)}` : `${listed.value} ${noun(listed.value)}`,
);
```

  Also: `isFiltering` is `text.value.trim() !== '' || anyMenuFilter.value`; `rows` filters `source` with `matchesText(t, text.value.trim().toLowerCase())` and `matchesFilters(t, filters)`; `menus` is `buildMenus(source.value, filters, ['type', 'priority', 'assignee', 'label', 'sprint', 'column'], { columns })` with `columns` the project's column names outside hidden ones, or every column name while `archived` is on; `sortItems` is the fields as `menuitemradio` rows checked by `sortBy`, a separator, then Ascending and Descending (`asc`, `desc`, `skipStep: true`), as `usePlanningView.sortItems` builds its rows; `pickSort(field)` sets `[{ key: field, order: 'asc' }]` and `pickSort('asc' | 'desc')` sets the order; `sortSaid` is `Sorted by <label>, ascending` or `descending`; `extraItems` is `[{ key: 'archived', label: 'Show archived', role: 'menuitemcheckbox', checked: archived.value }]` and `pickExtra('archived')` toggles `archived`. The detached scope holds three watchers: the save of `{ filters, sortBy, archived }` (deep), `archived` (fetch when it turns on, `immediate: true` so a restored `true` fetches on first use), and `pulse` (fetch while `archived` is on). `restore` mirrors `usePlanningView`'s: each filter key kept when it is an array of strings, `sortBy` kept when it is a one-entry array whose key is in `SORT_FIELDS` and whose order is `asc` or `desc`, `archived` kept when it is a boolean.

- [x] **Step 1: Write the tests.** `web/tests/useTicketsView.test.js`, with `listTickets` and `useLiveUpdates` mocked as `web/tests/usePlanningView.test.js` and `web/tests/useLiveUpdates.test.js` mock their modules: `lists the board's tickets by default`; `narrows the rows by code or title`; `narrows the rows by every menu with a value`; `counts the listed and shown tickets` (`'183 tickets'`, `'1 ticket'`, `'12 of 183 tickets'`); `offers the six menus with the hidden columns while Show archived is on`; `fetches every column when Show archived turns on`; `fetches again when the live pulse rises while it is on, and never while it is off`; `keeps the second of two fetches that answer out of order`; `keeps listing the board's tickets when the archived fetch fails`; `saves the filters, the sort and the switch`; `restores each readable part and keeps the default for the rest` (the second breaking case); `orders priorities, columns, codes, sprints and times with customKeySort`; `picks a sort field ascending and a direction`. `web/tests/useTickets.test.js`, mirroring `web/tests/usePlanning.test.js`: `is loading until the first load settles`; `is error when the load failed and nothing is listed`; `is empty with no tickets`; `is ready with tickets`; `starts ready on a return visit with tickets loaded`.
- [x] **Step 2: Run them, watch them fail.** With both files exporting their functions returning empty values: `npx vitest run tests/useTicketsView.test.js tests/useTickets.test.js` fails on the assertions.
- [x] **Step 3: Implement** both composables by this task's rules, with module state reset between tests the way `web/tests/usePlanningView.test.js` resets `usePlanningView`'s (`vi.resetModules()` and a fresh import).
- [x] **Step 4: Run them, watch them pass.** Same command.
- [x] **Step 5: Show each branch can fail.** Break the `mine !== latest` guard, the error fallback in `source`, the `pulse` watcher's `archived` test, the per-part restore and the `noun` rule in turn, run, watch the matching test fail, restore.
- [x] **Step 6: Commit.** `feat(web): add the tickets page's view state`

### Task 8: `useTicketsAnnouncement`

**Kind:** core (what a screen reader hears after a change)
**Breaking cases:** three keystrokes 100 ms apart must give one announcement 500 ms after the last (a burst, targets an announcement per keystroke); a sort change must announce "Sorted by Title, ascending" even while no filter is set (targets an announcement only while filtering)

**Files:**

- Create: `web/src/composables/useTicketsAnnouncement.js`
- Test: `web/tests/useTicketsAnnouncement.test.js`

**Interfaces:**

- Consumes: `useTicketsView() => { text, filters, archived, sortBy, count, sortSaid }`; `useAnnounce() => { announce: (text: string) => Promise<void> }`.
- Produces: `useTicketsAnnouncement() => void`: 500 ms after `text`, `filters` (deep) or `archived` last changed, `announce(count.value)`; 500 ms after `sortBy` changed, `announce(sortSaid.value)`; one wait at a time, the newer replacing the older; the timer cleared with `onScopeDispose`, as `usePlanningFilterAnnouncement` does.

- [x] **Step 1: Write the tests** in `web/tests/useTicketsAnnouncement.test.js` with fake timers, mirroring `web/tests/useBoardFilterAnnouncement.test.js`: `announces the count once after typing pauses`; `announces the count after a menu or the switch changes`; `announces the sort after it changes`; `stops waiting when the page's scope ends`.
- [x] **Step 2: Run them, watch them fail.** With the composable empty: `npx vitest run tests/useTicketsAnnouncement.test.js` fails on `announce` never called.
- [x] **Step 3: Implement** by mirroring `web/src/composables/usePlanningFilterAnnouncement.js`.
- [x] **Step 4: Run them, watch them pass.** Same command.
- [x] **Step 5: Commit.** `feat(web): announce the tickets page's count and sort`

### Task 9: `TicketsTable` and `TicketsHeader`

**Kind:** peripheral (wiring and markup over the tested table and view)
**Breaking cases:** at 390 px with every filter menu set, the header must not scroll the page sideways (a crowded header, targets overflow at phone width); a ticket with no assignee, sprint or points must show "Unassigned" and two blank cells (missing values, targets an empty avatar or a "undefined" cell)

**Files:**

- Create: `web/src/components/tickets/TicketsTable.vue`, `web/src/components/tickets/TicketsHeader.vue`

**Interfaces:**

- Consumes: `DataTable` (props `items`, `itemValue`, `headers`, `sortBy` with `v-model:sort-by`, `mustSort`, `customKeySort`, `caption`, `stack`, `loading`, `noDataText`; slots `item.<key>` with `{ item, index, stacked }`, `no-data`, `loading`; emits `click:row`; exposes `focusRow(value)`); `useTicketsView() => { text, filters, sortBy, archived, menus, anyMenuFilter, clear, clearAll, rows, count, customKeySort, sortItems, pickSort, extraItems, pickExtra }`; `useFilterSortMenu(view) => { items, pick, count }`; `FilterSortMenu` (props `items`, `count`, `disabled`; emits `pick`); `useTicketRoute() => { open(code) }`; `SearchHeader` (`v-model`, `label`, `shortcut`, `wrap`, `hideButton`); `PageHeader` (`sticky`, `wrap`); `FilterPopover` (`v-model`, `label`, `options`, `noDataText`, `disabled`); `Switch` (`v-model`, `label`, `disabled`).
- Produces: `TicketsTable` with one prop `state` and an exposed `focusRow(code)`; `TicketsHeader` with one prop `state`.

- [x] **Step 1: Build `TicketsTable.vue`.** It renders `DataTable` with `caption="Tickets"`, `item-value="code"`, `must-sort`, `stack`, `:loading="state === 'loading'"`, `v-model:sort-by="sortBy"`, `:custom-key-sort="customKeySort"`, `:items="rows"`, `@click:row="(e, { item }) => open(item.code)"`, and these headers:

```js
const HEADERS = [
  { key: 'code', title: 'Code', stackHidden: true },
  { key: 'title', title: 'Title', primary: true },
  { key: 'type', title: 'Type', stackHidden: true },
  { key: 'column', title: 'Column' },
  { key: 'priority', title: 'Priority' },
  { key: 'assignee', title: 'Assignee' },
  { key: 'sprint', title: 'Sprint', stackHidden: true },
  { key: 'points', title: 'Points', align: 'end' },
  { key: 'updated', title: 'Updated', stackHidden: true },
];
```

  Cells, each as the approved mockup draws it: `item.title` is `TicketLine` (glyph, code, title) while `stacked`, else the title with an ellipsis and the full title in `title`; `item.type` is `TypeGlyph` and the capitalized type; `item.column` is `ColumnStatus`; `item.priority` is `PriorityMark` and the name, and while stacked the mark with a `VisuallyHidden` "<name> priority"; `item.assignee` is `AvatarLabel` with the handle, or the nobody `Avatar` and "Unassigned" in the dim color, and while stacked the avatar alone with a `VisuallyHidden` "assigned to <handle>" or "unassigned", as `PlanningRow.vue` does; `item.sprint` is the code or nothing; `item.points` is the `Badge` or nothing, with a `VisuallyHidden` "<n> points" while stacked; `item.updated` is `RelativeTime`. While loading, the table shows `DataTable`'s own skeleton rows, a bar in each shown column. The `no-data` slot is "No tickets match" and a `Button` "Clear filters" calling `clearAll()`. The component exposes `focusRow` by forwarding to the `DataTable` ref. Copy the heading look, the cell spacing and the dim colors from the approved mockup.
- [x] **Step 2: Build `TicketsHeader.vue`** by mirroring `PlanningHeader.vue`: `PageHeader sticky wrap`, `SearchHeader` (`v-model="text"`, `label="Filter by code or title"`, `shortcut="/"`, `wrap`, `:hide-button="state !== 'ready'"`) with `PageHeaderTitle` "Tickets" and the count (`.tickets-header-count`, styled as `.board-toolbar-count` in `BoardToolbar.vue`, with no `aria-live` because `useTicketsAnnouncement` reads it); in `#append`, while `useMediaQuery('(max-width: 760px)')` is false, the six `FilterPopover`s over `menus` bound to `filters[m.key]`, Clear while `anyMenuFilter`, a `Divider vertical strong`, and `Switch` "Show archived" on `archived`, in one `Flex role="toolbar" aria-label="Filter and sort"` as `PlanningToolbar.vue` lays them out; while it is true, `FilterSortMenu` with `useFilterSortMenu(view)` where `view` is the `useTicketsView()` object. The menus, Clear and the switch are disabled while `state` is `error` or `empty`.
- [x] **Step 3: Lint.** `npm run lint`: passes with no new suppression or exception.
- [x] **Step 4: Commit.** `feat(web): add the tickets table and header`

Covered by: `web/tests/TicketsMainWindow.test.js` (Task 10) and User Testing Guide steps 4 to 18.

### Task 10: `TicketsMainWindow`, the page and the illustration

**Kind:** peripheral (page composition over tested parts; its state rendering is tested)
**Breaking cases:** closing the drawer of a ticket deleted while it was open must focus the first row (a row that left the table, targets focus lost to the body); the empty state for a reader must show the `diskette new` command and no button (a read-only board, targets a writer's control shown to a viewer)

**Files:**

- Create: `web/src/components/tickets/TicketsMainWindow.vue`, `web/src/components/illustrations/IllustrationTickets.vue`
- Modify: `web/src/pages/tickets/[code].vue` (renders `TicketsMainWindow`)
- Test: `web/tests/TicketsMainWindow.test.js`

**Interfaces:**

- Consumes: `useTickets() => { state, reload }`; `useTicketsView() => { archived, archiveError, retryArchive }`; `useTicketsAnnouncement() => void`; `useRetryButton(onRetry) => { isWorking, retry }`; `useMeta() => { canWrite }`; `useNewTicketModal() => { open(name: string, preset?) }`; `useTicketRoute() => { code, close }`; `TicketsTable` (prop `state`, exposed `focusRow(code)`); `TicketsHeader` (prop `state`).
- Produces: the page component.

- [x] **Step 1: Write the tests** in `web/tests/TicketsMainWindow.test.js`, mirroring `web/tests/PlanningMainWindow.test.js`'s mounts and mocks: `shows skeleton rows while loading`; `shows the error state with Retry, which loads again`; `shows the empty state with New ticket for a writer`; `shows the diskette new command and no button for a reader`; `shows the archived banner with Retry and keeps the table`; `opens the drawer for the address's ticket`; `focuses the closed ticket's row, or the first row when it left`.
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/TicketsMainWindow.test.js` fails with the component not yet written (write it first rendering `TicketsHeader` only, so the failures are assertions).
- [x] **Step 3: Implement** `TicketsMainWindow.vue` by mirroring `PlanningMainWindow.vue`: a `Block` scroller (`flex: 1; min-height: 0; overflow-y: auto`) that sets `--data-table-sticky-top` to the header's height at each width, as `PlanningMainWindow` sets `--planning-main-window-header`; `TicketsHeader :state`; a page column (`max-width: 1268px; margin: 0 auto; padding: 16px 22px 40px`, `16px 16px 32px` at 760 px and narrower); by `state`: `error` is `EmptyState text="Cannot load the tickets." role="alert"` with a solid Retry (`useRetryButton(reload)`); `empty` is `EmptyState` with `IllustrationTickets` and, for a writer, the text "No tickets yet." and a primary solid Button with `IconPlus` "New ticket" calling `open('')`, or for a reader "No tickets yet. Create one with" and the command `diskette new` in a `Sheet tag="code"` as the Planning page draws `diskette sprint new`; otherwise the archived `Banner color="error" title="Cannot load the archived tickets."` with a Retry calling `retryArchive` while `archived && archiveError`, then `TicketsTable :state`. The drawer is `Teleport to="#overlays" defer` with `Scrim v-if="code" clear @close="close"` and `ItemDetail` in `FadeTransition`, as on the Planning page. A watcher on `code` calls `table.value.focusRow(previous)` after `nextTick` when `code` goes from a value to empty. It calls `useTicketsAnnouncement()` once. `IllustrationTickets.vue` mirrors `IllustrationPlanning.vue`'s SVG size, stroke and its two tones (`currentColor` and `var(--illustration-tint)`), drawing a table card of three rows.
- [x] **Step 4: Run them, watch them pass.** Same command, then `npm run lint`.
- [x] **Step 5: Show the focus test can fail.** Break the first-row fallback, run, watch it fail, restore.
- [x] **Step 6: Commit.** `feat(web): add the tickets page`

### Task 11: Sidebar, shortcut and palette

**Kind:** peripheral (entries in existing lists, each covered by an existing test file)
**Breaking cases:** G then T pressed while the ticket drawer is open must open `/tickets` and close the drawer by the route change, as G then P does (an overlay already open, targets a sequence swallowed by the drawer); G then T while typing in the search field must type the letters (targets a shortcut that steals typing)

**Files:**

- Modify: `web/src/components/sidebar/Sidebar.vue`, `web/src/composables/useShortcutTable.js`, `web/src/composables/useShortcuts.js`, `web/src/composables/useCommands.js`, `web/src/composables/useDocumentTitle.js` (its doc comment)
- Test: `web/tests/Sidebar.test.js`, `web/tests/useShortcutTable.test.js`, `web/tests/useShortcutsGo.test.js`, `web/tests/useCommands.test.js`

**Interfaces:**

- Consumes: `NavRow` (`to`, `active`; `#icon` slot), `useCurrentView().view`, `router.push(path)`.
- Produces: the sidebar entry, the shortcut row `{ keys: ['G', 'then', 'T'], label: 'Open Tickets', sequence: ['g', 't'], action: 'tickets' }`, the action `tickets: () => router.push('/tickets')`, the palette command `{ label: 'Go to Tickets', icon: IconTable, kbd: ['G', 'then', 'T'], run }` after Go to Planning, and the labels `Filter the board, the Planning page or the Tickets page` ("/") and `Clear the filter on the board, the Planning page or the Tickets page` (Esc).

- [x] **Step 1: Write the tests.** `web/tests/Sidebar.test.js`: `links Tickets after Planning and marks it current on /tickets and /tickets/DEV-0042`. `web/tests/useShortcutTable.test.js`: `lists G then T as Open Tickets` and the two labels. `web/tests/useShortcutsGo.test.js`: `opens Tickets on G then T`, mirroring its G then P case. `web/tests/useCommands.test.js`: `lists Go to Tickets after Go to Planning and opens /tickets`.
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/Sidebar.test.js tests/useShortcutTable.test.js tests/useShortcutsGo.test.js tests/useCommands.test.js`: the new cases fail on their assertions.
- [x] **Step 3: Implement.** `Sidebar.vue` adds `<NavRow to="/tickets" :active="view === 'tickets'" @click="closeSheet()">` with `<IllustrationTickets class="sidebar-nav-art" />` and the text "Tickets", after the Planning row. `useShortcutTable.js` adds the row after G then P and changes the two labels. `useShortcuts.js` adds the `tickets` action after `planning`. `useCommands.js` imports `IconTable` and adds the command after Go to Planning with `close({ restore: false })` then `router.push('/tickets')`, as its neighbours do.
- [x] **Step 4: Run them, watch them pass.** Same command, then `npm test` and `npm run lint` in full.
- [x] **Step 5: Commit.** `feat(web): reach the tickets page from the sidebar, a shortcut and the palette`

### Testing

- [x] **Unit** · `web/tests/useTicketRoute.test.js` (Tickets routes, no board query, `/ticketsx`); `web/tests/useTicketsView.test.js` (rows, counts, menus, archived fetch, pulse refetch, the out-of-order race, failure fallback, storage round trip and partial restore, `customKeySort`, sort picks); `web/tests/useTickets.test.js` (states); `web/tests/useTicketsAnnouncement.test.js` (count and sort announcements, one wait, scope end); `web/tests/TicketsMainWindow.test.js` (states, drawer, focus return); `web/tests/Sidebar.test.js`, `web/tests/useShortcutTable.test.js`, `web/tests/useShortcutsGo.test.js`, `web/tests/useCommands.test.js` (the entry, G then T, the labels, the palette command).
- [x] **Feature** · N/A: the repo has no browser test suite; this phase's Manual and the User Testing Guide test the page in a real browser.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4, VP-5, VP-6, VP-7, VP-8, VP-9, VP-10: tick only after each Verified when holds (the `verification` skill). Run 2026-11-23 at 9c90453 (`docs/sdd/DEV-0086-verification-report.md`), VP-10 at 53782db with 200 tickets. After the user's review (adbb1d7: the three-press sort, no header count, the invoice art, the heading widths and focus ring), VP-2, VP-3 and VP-4 were checked again by `docs/sdd/DEV-0086-user-review-fix-report.md` and the guide's re-driven steps.
  - AC-1, AC-2, AC-3, AC-45: pass (VP-1).
  - AC-4, AC-5, AC-6, AC-28: pass (VP-2). AC-7 and AC-8 removed at review: the header shows no count (`shows no count in the header, at rest or while filtering`). 183 rows equal `diskette list --json`, 0 cell mismatches.
  - AC-9, AC-10, AC-11, AC-12, AC-13, AC-27, AC-42, AC-46: pass (VP-3). 18 of 18 sorts match AC-12's order. Three presses on Title and on Updated give ascending, descending and none, kept after a reload, with "Sort cleared" announced (`clears the sort on a third press of a heading, and keeps it cleared after a reload`, `saves a cleared sort and restores it as cleared`, `says the sort is cleared, and checks no sort row while it is`).
  - AC-16, AC-17, AC-18, AC-19, AC-20, AC-41: pass (VP-4), AC-20 as amended for the open search field.
  - AC-14, AC-15, AC-21, AC-33, AC-40: pass (VP-5). 184 rows with the switch on equal `diskette list --all --json`.
  - AC-22, AC-23, AC-24, AC-25, AC-26: pass (VP-6).
  - AC-29, AC-30, AC-31: pass (VP-7). `scrollWidth` 390 at 390 px in both themes.
  - AC-32, AC-34: pass (VP-8). CLI changes showed in under 1.8 s with the view kept; the read-only board refused a POST with 403.
  - AC-35, AC-36, AC-37, AC-38, AC-39: pass (VP-9).
  - AC-43: pass (VP-10), as amended: at 200 tickets the worst of six runs is 139 ms for a sort, 62 ms for a narrowing menu, 54 ms for a search keystroke, and 234 ms and 225 ms for the returns to every row.

##### Manual *(covers VP-1 to VP-10)*

1. From `/storage/development/lioneil/diskette`, build: `cd web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`.
2. Make a scratch copy: `rm -rf /tmp/tickets-page-try && mkdir /tmp/tickets-page-try && cp -a .diskette docs /tmp/tickets-page-try/`.
3. In `/tmp/tickets-page-try`, run `/tmp/diskette serve --port 7761` in the foreground; open `http://127.0.0.1:7761/board` at 1440 px.
4. VP-1: press the sidebar's Tickets, then go back and press G then T, then open the command palette with Ctrl+Shift+P and run Go to Tickets; expect `/tickets` each time, the entry with `aria-current="page"` there and on `/tickets/DEV-0086`, and the shortcuts modal (`?`) listing "Open Tickets" with G then T and the two new labels.
5. VP-2: expect "183 tickets" (`/tmp/diskette list --json` from the scratch copy, counted, gives the same number; DEV-0143 is Archived and absent), the nine headings, and the heading row visible after pressing End on a row.
6. VP-3: press Title, Title again, Priority and Points; expect ascending, descending, Critical first, and the tickets with no points last in both directions; expect `aria-sort` on the sorted heading only.
7. VP-4: choose Priority High and Column Done; expect "16 of 183 tickets" and the same 16 codes as `/tmp/diskette list priority=High column=done --json`. Press "/" and type `planning`; the open field covers the header row, as on the board and the Planning page; expect only DEV-0131. Clear the field and close it with Escape, press Clear, then search `planning` again; expect the 27 tickets with "planning" in the code or title (`diskette list planning` also matches the body, so it counts more).
8. VP-5: turn Show archived on; expect "184 tickets", DEV-0143 listed and Archived in the Column menu; in a second terminal in the scratch copy run `/tmp/diskette move DEV-0141 archived`; expect DEV-0141's Column cell to read Archived without a reload; reload the page; expect the sort, the menus and the switch restored.
9. VP-6: with the keyboard only, Tab from the search button through the menus, the switch and the headings to the table; press Down three times and Enter; expect the drawer at `/tickets/<that code>`; press Escape; expect `/tickets` and focus on the same row; open `http://127.0.0.1:7761/tickets/DEV-0086` directly; expect the drawer open over the table.
10. VP-7: resize to 390 px in both themes; expect two-line rows, the Filter and sort button holding the menus, the sort and Show archived, and `document.documentElement.scrollWidth === window.innerWidth`.
11. VP-8: with Show archived off, sorted by Title and filtered by `planning`, run `/tmp/diskette new "Planning check row"`, `/tmp/diskette edit <its code> --priority High`, then `/tmp/diskette delete <its code> --hard --yes`; expect the row to appear, change and leave with the sort, the text and the focused row kept.
12. VP-9: filter by `zzz`; expect "No tickets match" and Clear filters. In DevTools, open Network request blocking (Ctrl+Shift+P, "Show Network request blocking"), add `*/api/v1/tickets*` and reload; expect skeleton rows, then "Cannot load the tickets." and Retry; remove the pattern and press Retry; expect the table. Stop the server; in `/tmp/tickets-empty` (`mkdir /tmp/tickets-empty && cd /tmp/tickets-empty && /tmp/diskette init --key EM --name Empty`) run `/tmp/diskette serve --port 7763`; open `http://127.0.0.1:7763/tickets`; expect the Tickets illustration, "No tickets yet." and New ticket.
13. VP-10: stop the server and make a 200-ticket copy: `rm -rf /tmp/tickets-speed && cp -a /tmp/tickets-page-try /tmp/tickets-speed && cd /tmp/tickets-speed && for i in $(seq 1 17); do /tmp/diskette new "Speed check ticket $i" > /dev/null; done`, then run `/tmp/diskette serve --port 7764` there and open `http://127.0.0.1:7764/tickets`; expect "200 tickets"; time six runs each of pressing Title, typing `x`, choosing Priority High, choosing it again to return every row, and clearing the search; expect the narrowing inputs at 200 ms or less and the returns to every row at 250 ms or less, from the input to after the next paint.
14. Cleanup: stop every server with Ctrl+C; `rm -rf /tmp/tickets-page-try /tmp/tickets-empty /tmp/tickets-speed`.

## User Testing Guide

*Rehearsed 2026-11-23: driven once, 1 step corrected and re-driven. After the user's review, steps 4, 7, 9, 11, 13, 15, 17, 20 and 23 driven again, 2 steps corrected and re-driven.*
*Needs you: step 21 (a second device on your network for the read-only board).*

### Setup

1. Done already: `/tmp/diskette` holds this branch. To redo it, from `/storage/development/lioneil/diskette`:

   ```
   cd web
   npm run build
   cd ..
   go build -o /tmp/diskette ./cmd/diskette
   ```

2. Done already: `/tmp/tickets-page-try` holds a copy of this repository's 183 tickets. To redo it:

   ```
   rm -rf /tmp/tickets-page-try
   mkdir /tmp/tickets-page-try
   cp -a /storage/development/lioneil/diskette/.diskette /storage/development/lioneil/diskette/docs /tmp/tickets-page-try/
   ```

3. Done already: `/tmp/tickets-empty` is an empty project. To redo it:

   ```
   rm -rf /tmp/tickets-empty
   mkdir /tmp/tickets-empty
   cd /tmp/tickets-empty
   /tmp/diskette init --key EM --name Empty
   ```

4. Done already: `/tmp/tickets-speed` holds 200 tickets for the speed check. To redo it:

   ```
   rm -rf /tmp/tickets-speed
   cp -a /tmp/tickets-page-try /tmp/tickets-speed
   cd /tmp/tickets-speed
   for i in $(seq 1 17); do /tmp/diskette new "Speed check ticket $i" > /dev/null; done
   ```

5. In `/tmp/tickets-page-try`, run `/tmp/diskette serve --port 7761` in the foreground and open `http://127.0.0.1:7761/board` in Chrome at 1440 px.

### Walkthrough *(covers VP-1 to VP-10)*

1. US-1: in the sidebar, under Planning, press Tickets. Expect `http://127.0.0.1:7761/tickets` and the Tickets entry marked current.
2. US-1: press `g` then `b`, then `g` then `t`. Expect the board, then the Tickets page. Go back to the board, open any card in the drawer, and press `g` then `t`; expect the Tickets page with no drawer open.
3. US-1: press Ctrl+Shift+P, type `tickets`, press Enter on Go to Tickets. Expect the Tickets page. Press `?` and expect "Open Tickets" with G then T under Go to.
4. US-2: expect the header to read "Tickets" with no count beside it, the invoice drawing on the sidebar's Tickets row, and the table's headings Code, Title, Type, Column, Priority, Assignee, Sprint, Points, Updated. Expect DEV-0143 absent.
5. US-2: find a row with no assignee, no sprint and no points; expect "Unassigned" and two blank cells. Hover an Updated cell; expect the full date.
6. US-2: scroll to the bottom; expect the heading row still under the page header.
7. US-3: expect the Updated heading's down arrow and the most recently changed ticket first. Press Title; expect "A document kind made outside the board…" first. Press Title again; expect "Write, reply to, edit and delete comments…" first. Press Title a third time; expect the neutral arrow on every heading and the rows in the planning order (by rank, then code), DEV-0106 "Read components as material…" first. Hover the Updated heading; expect its text and arrow inside the gray hover background.
8. US-3: press Priority; expect a Critical ticket first. Press Points twice; expect a 13-point ticket first and the tickets with no points last.
9. US-3: reload the page; expect the Points descending sort kept. Press Points again; expect no sorted heading. Reload; expect the table still unsorted.
10. US-4: press `/`, type `gt` and expect the two letters in the field, "No tickets match" with Clear filters (no code or title holds "gt"), and no move to another page. The open field covers the header row, as on the board and the Planning page. Clear it and press Escape to close it.
11. US-4: open Priority, choose High; open Column, choose Done. Expect 16 rows, each High and Done, and Clear in the header. Press `/` and type `planning`; expect only DEV-0131. Clear the field, press Escape, then press Clear; expect the menus emptied and every ticket back.
12. US-4 and US-11: type `zzz` in the search field; expect "No tickets match" and Clear filters. Press Clear filters; expect every ticket back.
13. US-5: turn Show archived on. Expect DEV-0143 listed, and Archived offered in the Column menu. Reload; expect the switch still on.
14. US-6: press the row of DEV-0086. Expect the drawer open at `/tickets/DEV-0086`. Press Escape; expect `/tickets` and the DEV-0086 row focused.
15. US-7: from the address bar, press Tab until the search button has focus, then through the menus, the switch and the nine headings to the table, with each heading's focus ring whole. Press Down twice, End, Home, then Enter. Expect the drawer on the first row's ticket; close it.
16. US-7: Tab to the Title heading and press Space; expect the sort to change.
17. US-8: resize the window to 390 px. Expect each row on two lines (glyph, code and title, then column, priority, avatar and points), the Filter and sort button, and no sideways scroll. Open Filter and sort; choose Sort, Title; expect the rows sorted by title. Choose a value in Type, Priority, Assignee and Column; expect the count badge on the button reading 4 and still no sideways scroll.
18. US-8: switch to the dark theme (Settings, Theme) at 390 px and at 1440 px; expect the same layout in the dark colors.
19. US-9: at 1440 px, turn Show archived off; sorted by Title, with `check` in the search field, in a second terminal run from `/tmp/tickets-page-try`:

    ```
    /tmp/diskette new "Live check row"
    ```

    Expect "Live check row" to appear in its sorted place, with the search text and sort kept. Run `/tmp/diskette edit <its code> --priority High` and expect its Priority cell to change. Press its row to open it in the drawer, run `/tmp/diskette delete <its code> --hard --yes`, press Escape, and expect the row gone and focus on the first row.
20. US-11: stop the server, run `/tmp/diskette serve --port 7763` in `/tmp/tickets-empty`, and open `http://127.0.0.1:7763/tickets`. Expect the invoice drawing, "No tickets yet." and New ticket. Press New ticket; expect the new ticket form. Close it, stop the server.
21. US-10, needs you: in `/tmp/tickets-page-try` run `/tmp/diskette serve --host 0.0.0.0 --port 7799` in the foreground. On a second device on your network, open `http://<the address hostname -I prints first>:7799/tickets`; this machine counts as the writer at any of its own addresses. Expect the read-only badge, the same table, and a ticket opening with no edit controls.
22. US-11: back on this machine at `http://127.0.0.1:7799/tickets`, open DevTools, press Ctrl+Shift+P, run "Show Network request blocking", add the pattern `*/api/v1/tickets*` and reload. Expect skeleton rows, briefly, then "Cannot load the tickets." and Retry. Remove the pattern and press Retry; expect the table. Stop the server.
23. Speed: in `/tmp/tickets-speed` run `/tmp/diskette serve --port 7764` and open `http://127.0.0.1:7764/tickets` at 1440 px. The table lists the copy's 200 tickets. Press Title and type a letter in the search field; expect each change to show at once (under 200 ms). Clear the field; expect every row back within about a quarter of a second. Stop the server.

### Cleanup

1. Stop any server still running with Ctrl+C, then:

   ```
   rm -rf /tmp/tickets-page-try /tmp/tickets-empty /tmp/tickets-speed
   ```
