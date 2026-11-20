# Search the Planning page's Epics card from a search field in its header

**Goal:** The Planning page's Epics card gets a `SearchHeader` (a magnifier button before New epic that turns the card's header into a search field), Shift+F opens it at every width, and the query narrows the open and the Done epics by code or title.

**Architecture:** The query is module state in `usePlanningEpics`, which narrows its `open` and `done` lists, so the side card, the sheet's card and the list's keyboard Tab stops all read one query. A new `usePlanningEpicsSearch` routes Shift+F: it opens the Epics sheet when the main area is narrow, and the card the request is for opens its `SearchHeader` through the header's exposed `open()`. A new `usePlanningEpicsSearchHeader` wires a card to that request, reports whether the side card can search, and moves focus from the field to the first epic on Down. `SearchHeader` gains `hideButton` for the card's loading, error and no-epics states. Phase 2 turns the Planning page header's filter field into a `SearchHeader`, as `BoardToolbar.vue` did for the Board, once the user approves its mockup.

**Tech stack:** Vue 3 `<script setup>`, Vitest with happy-dom (`npm test` in `web/`), ESLint with the local rules, Stylelint, Prettier, cspell and vue-tsc (`npm run lint` in `web/`), the Gesso tokens in `web/src/styles/`.

**Spec:** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0175/DEV-0175-spec-search-the-planning-page-s-epics-card-from-a-search-field-in.md`. **Design (approved 2026-11-18):** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0175/DEV-0175-design-search-the-planning-page-s-epics-card-from-a-search-field-in.md`. **Mockup:** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0175/mockup/index.html`, with its Width, Theme and State switches.

## Global constraints

- Branch `feature/DEV-0175-epics-card-search` in `/storage/development/lioneil/diskette`, already checked out. Commits are Conventional Commits subjects only, with no trailer and no AI attribution of any kind, and name no ticket code, phase, task or spec in source, tests or commit messages of source changes.
- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` before writing code; `docs/wiki/coding/` is an installed copy and is never edited.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`; `makeLayoutProps` defaults `gap` to 12 px.
- Never add a class, a lint suppression or a rule exception only to make lint pass; use the primitive's prop or fix the markup.
- Before adding a class, search its kebab-case name in `web/src`; `local/no-shared-class` gives a class to the component whose kebab-case name equals it or starts it with a hyphen.
- Every `defineProps` key has a JSDoc comment, every `defineEmits` a call-signature `@type`, every composable and helper `@param` and `@returns`.
- No em dash or en dash in code, comments, strings or commit messages.
- UI copy, exactly: "Search epics", "Search epics (Shift+F)" (the title `SearchHeaderButton` builds from the label and the shortcut), "No epics match" (shown and announced), "No epics yet." (unchanged), "1 epic matches", "N epics match" (announced), "Search the epics" (the shortcuts modal row).
- Visible changes approved: the search button before New epic, 36 px and 40 px at phone width; the full-width search field in the card's header at the header's height; its motion; "No epics match" in the list; the Done heading hidden when no done epic matches; the Shift+F row in the Keyboard shortcuts modal. Any other visible difference is a regression.
- Before hand-off, check in a real browser: hover, focus, an open menu, the dark theme and 390 px. happy-dom lays nothing out.
- Any server runs in the foreground and is stopped before the agent finishes.

## Code grounding

- Modify: `web/src/composables/usePlanningEpics.js` (the module computeds and `usePlanningEpics`): a module-level `query` ref; `open` and `done` narrowed by it; a new `noMatch` computed.
  - Reuse: `useTicketMatch.js` `matchesText(ticket, query)`, which takes the text already trimmed and lowercased and matches title or code; the Board's `useBoardView.js` `filterTickets` uses it the same way.
  - Composable state: `query` is module state beside `doneChoice`, read by every caller; no new watcher.
  - Shared defaults: `epics` and `none` stay unnarrowed, because `usePlanningView.js` (the Epic filter menu's options, `const { epics } = usePlanningEpics()`) and the card's count badge read every epic. `visibleCodes` has no reader outside its test and follows the narrowed lists. `usePlanningEpicsNavigation.js` `listOf` reads `open`, `done` and `doneShown`, so the first shown epic takes Tab with no change there.
  - Events and docs: the `@returns` type gains `query: import('vue').Ref<string>` and `noMatch: import('vue').ComputedRef<boolean>`, and its sentence says `open` and `done` hold the epics that match the query.
  - Tests: extends `web/tests/usePlanningEpics.test.js`; core (it decides which epics the card lists).
  - Layers: web only. The server, API, CLI and MCP are unchanged: `diskette list type=epic <text>` already finds epics by text.
- Modify: `web/src/components/shells/SearchHeader.vue`: a `hideButton` prop.
  - Props: adds `hideButton: { type: Boolean, default: false }` after `wrap`, with the JSDoc "Leaves the search button out, for a host that cannot be searched yet; an open field stays open." No factory declares it; the name follows Vuetify's `hide-*` props (`hideDetails`, `hideNoData`).
  - Reuse: `useSearchHeader.js` copes with a missing button already: `buttonSpot()` returns undefined, so `open()` skips the flight and `finish()` focuses nothing.
  - Shared defaults: `BoardToolbar.vue` passes nothing and keeps its button.
  - Tests: extends `web/tests/SearchHeader.test.js`; peripheral.
- Modify: `web/src/composables/usePlanningEpicsSheetState.js`: `wide` becomes module state here, returned with `sheetOpen` and `closeSheet`.
  - Composable state: module ref `wide = ref(true)`, as `sheetOpen` is; the JSDoc says the layout writes it and the Shift+F request reads it.
  - Tests: covered by `web/tests/usePlanningEpicsLayout.test.js` and `web/tests/usePlanningEpicsSearch.test.js`.
- Modify: `web/src/composables/usePlanningEpicsLayout.js` (`usePlanningEpicsLayout`): takes `wide` from `usePlanningEpicsSheetState()` in place of its own `ref(true)`, and adds `watch(sheetOpen, (now) => { if (!now) query.value = ''; })` with `query` from `usePlanningEpics()`.
  - Shared defaults: the returned `wide` keeps its name and meaning, so `PlanningMainWindow.vue` is unchanged.
  - Tests: extends `web/tests/usePlanningEpicsLayout.test.js`; core (the query's lifetime).
- Create: `web/src/composables/usePlanningEpicsSearch.js`: Shift+F's request to open an Epics card's search.
  - Reuse: no composable routes a key to one of two mounted cards. The closest is `usePlanningEpicsNavigation.js`'s `rememberOpener` and `takeOpener`, a remember-then-take pair in module state; `take` here follows it.
  - Composable state: module refs `requested = ref(false)` and `available = ref(false)`; no watcher.
  - Events and docs: `@returns` for `requested`, `available`, `request` and `take`.
  - Tests: new `web/tests/usePlanningEpicsSearch.test.js`; core (it decides which surface opens).
- Create: `web/src/composables/usePlanningEpicsSearchHeader.js`: a card's side of the search: it writes `available` for the side card, takes the request meant for its card, and handles Down in the field.
  - Reuse: `usePlanningEpicsOpen.js` is the card-side composable that takes `props` and `emit`; this one takes `props`, the `searchable` computed, the header's template ref and the card's root element from `useComponentElement`, the way `usePlanningEpicMenu` takes `root`.
  - Composable state: per card; the `watch` calls run in the card's own scope, and `onScopeDispose` resets `available` to false when the side card unmounts.
  - Events and docs: `@param` for each argument, `@returns {{ onHeaderKeydown: (e: KeyboardEvent) => void }}`.
  - Tests: covered by `web/tests/PlanningEpics.test.js`; core for the take (which card opens), tested there.
- Modify: `web/src/composables/usePlanningEpicsSheet.js` (the `props.open` watcher): reads `usePlanningEpicsSearch().requested` before `await nextTick()` and skips focusing `[data-epics-close]` when it was true.
  - Tests: covered by `web/tests/PlanningEpics.test.js` through the sheet case, and by the User Testing Guide.
- Create: `web/src/composables/usePlanningEpicsAnnouncement.js`: announces the number of matching epics 500 ms after typing pauses.
  - Reuse: a copy of `useBoardFilterAnnouncement.js`'s shape (module `scope` and `timer`, one `watch` on the query in a detached `effectScope`, `onScopeDispose(() => clearTimeout(timer))`), counting `open.value.length + done.value.length` from `usePlanningEpics()`, worded with `useFormat().count(n, 'epic')`.
  - Composable state: as `useBoardFilterAnnouncement.js`: the watcher is created once, so the side card and the sheet's card both call it and the matches are announced once.
  - Tests: new `web/tests/usePlanningEpicsAnnouncement.test.js`, mirroring `web/tests/useBoardFilterAnnouncement.test.js`; core.
- Modify: `web/src/components/planning/PlanningEpics.vue`: the header becomes `SearchHeader`; "No epics match"; the search wiring.
  - Reuse: `SearchHeader` (`web/src/components/shells/SearchHeader.vue`), as `BoardToolbar.vue` uses it; `EmptyMessage` with `centered`, as "No epics yet." is drawn.
  - Tier and composition: an organism; `Flex` (the header row), `SearchHeader`, `Badge`, `Button`, `EmptyMessage`, as today. The `h2` title stays a native heading, as today.
  - Classes: `planning-epics-actions` and its rule are removed (New epic moves into `SearchHeader`'s `append` slot, and the `actions` slot follows `SearchHeader` in the header row); `.planning-epics-count`'s `margin-left: 8px` is removed, because `SearchHeader`'s closed face is a `Flex gap="small"` (8 px). No new class.
  - Icons: `IconSearch` comes with `SearchHeaderButton`; `IconPlus` stays on New epic.
  - Events and docs: emits unchanged; the component's JSDoc names the search button and the field.
  - Tests: extends `web/tests/PlanningEpics.test.js`; peripheral (wiring), with the take covered there as core.
- Modify: `web/src/composables/useShortcutTable.js` (`GROUPS`, the `planning` group): the row `{ keys: ['Shift', 'F'], label: 'Search the epics', key: 'F', action: 'searchEpics' }` after New epic, with no `write` flag.
  - Shared defaults: `matches()` treats an uppercase letter row as Shift held, so `f` alone matches nothing and Shift+F10 (key `F10`) still matches no letter row.
  - Tests: extends `web/tests/useShortcutTable.test.js`; core.
- Modify: `web/src/composables/useShortcuts.js` (`actions`): `searchEpics: () => { if (view.value !== 'planning' || !request()) return false; }` with `request` from `usePlanningEpicsSearch()`; the JSDoc sentence on N and Shift+N names Shift+F too.
  - Tests: extends `web/tests/useShortcutsGo.test.js`; core.
- Modify: `web/src/components/planning/PlanningMainWindow.vue` (the `PageHeader` block and its styles): `SearchHeader` in place of the `title` prop and the `SearchInput`.
  - Reuse: `BoardToolbar.vue`, which holds `PageHeader wrap` > `SearchHeader` (`v-model`, `label`, `shortcut="/"`, `wrap`) > `PageHeaderTitle` and the tools in `append`; `PageHeader`'s `title` is optional since DEV-0178.
  - Tier and composition: page; `PageHeader`, `SearchHeader`, `PageHeaderTitle`, `PlanningToolbar`, `PlanningEpicsButton`, `Button`, `Kbd`, as today less `SearchInput`.
  - Classes: `planning-main-window-filter` and its rules go; a `planning-main-window-search` class on the `SearchHeader` lets the page's styles tell its header's `[data-open]` from the Epics card's (searched in `web/src`, no hit). The rules under 1260 px and at 760 px move to the slot content as the approved mockup lays it out; `--planning-main-window-header` gets a value for `.planning-main-window:has(.planning-main-window-search[data-open])`.
  - Shared defaults: `PlanningEpicsButton.vue` and `PlanningToolbar.vue` keep their own `order` and `margin-left` rules, which the mockup may change; each change is listed in the brief.
  - Tests: extends `web/tests/PlanningMainWindow.test.js` (its three `input[aria-label="Filter tickets"]` cases move to the search button and field); peripheral.
- Modify: `web/src/composables/usePlanningFilter.js` (`onFieldKeydown`, returned and documented): removed, since `SearchHeaderField` handles Escape; `web/tests/usePlanningFilter.test.js` drops its `onFieldKeydown` case (lines 400 to 420).
- Test: `web/tests/usePlanningEpics.test.js`, `web/tests/SearchHeader.test.js`, `web/tests/usePlanningEpicsLayout.test.js`, `web/tests/usePlanningEpicsSearch.test.js` (new), `web/tests/usePlanningEpicsAnnouncement.test.js` (new), `web/tests/useShortcutTable.test.js`, `web/tests/useShortcutsGo.test.js`, `web/tests/PlanningEpics.test.js`.

Confidence notes: the sheet's focus order (Task 3) rests on the sheet's `props.open` watcher running before the sheet's card takes the request after render; Task 6's sheet test proves it. One edge stays: a side card left open with a query, then narrowed, then the sheet opened and closed, comes back open and empty when the window widens again, since `SearchHeader` reads its open state from the query only when it mounts. It shows an empty field with the full list and closes on the next focus out.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3 | VP-1 | Task 2, Task 6, `web/tests/PlanningEpics.test.js`, `web/tests/SearchHeader.test.js` |
| US-2 | AC-4, AC-5, AC-7, AC-22, AC-23, AC-25 | VP-1, VP-2, VP-4 | Task 3, Task 5, Task 6, `web/tests/useShortcutsGo.test.js`, User Testing Guide steps 3 to 5 |
| US-3 | AC-8, AC-9, AC-10, AC-11, AC-12, AC-40 | VP-1 | Task 1, Task 6, `web/tests/usePlanningEpics.test.js`, User Testing Guide steps 6 to 9 |
| US-4 | AC-13, AC-14, AC-15, AC-16, AC-17, AC-19, AC-24, AC-25, AC-39 | VP-1, VP-2, VP-4 | Task 6, `web/tests/PlanningEpics.test.js`, User Testing Guide steps 10 and 11 |
| US-5 | AC-18 | VP-1 | Task 6, `web/tests/PlanningEpics.test.js` |
| US-6 | AC-6, AC-19, AC-20, AC-26, AC-38 | VP-2, VP-4, VP-6 | Task 3, Task 6, `web/tests/usePlanningEpicsSearch.test.js`, User Testing Guide steps 13 to 15 |
| US-7 | AC-1, AC-21 | VP-1, VP-3 | Task 4, `web/tests/usePlanningEpicsAnnouncement.test.js` |
| US-8 | AC-27 | VP-5 | Task 6, `web/tests/PlanningEpics.test.js`, User Testing Guide step 16 |
| US-9 | AC-28 | VP-5 | Task 5, `web/tests/useShortcutTable.test.js`, User Testing Guide step 12 |
| US-10 | AC-29, AC-30, AC-31, AC-32, AC-33, AC-34, AC-35, AC-36, AC-37, AC-38 | VP-6 | Task 7, `web/tests/PlanningMainWindow.test.js`, User Testing Guide steps 17 to 22 |

## Phase 1: Search the Epics card

The whole feature is one slice: the card, its shortcut and its sheet ship and are tested together.

### Task 1: The query in usePlanningEpics

**Kind:** core (decides which epics the card lists)
**Breaking cases:** the query `"  dev-0017 "` (spaces and lowercase) must match the epic `DEV-0017` by code, targeting a query compared untrimmed or case-sensitively; a query that matches only a done epic must leave `open` empty, `done` holding it and `noMatch` false, targeting a `noMatch` that reads only the open list.

**Files:**

- Modify: `web/src/composables/usePlanningEpics.js`
- Test: `web/tests/usePlanningEpics.test.js`

**Interfaces:**

- Consumes: `useTicketMatch().matchesText(ticket: { code?: string, title?: string }, query: string) => boolean`, where `query` is already trimmed and lowercased and an empty text matches every ticket.
- Produces: `usePlanningEpics()` returns `{ open, done, epics, visibleCodes, none, noMatch, query, doneShown, toggleDone }`, with `query: Ref<string>` (module state, `''` at load) and `noMatch: ComputedRef<boolean>` (`!none.value && open.value.length + done.value.length === 0`).

- [x] **Step 1: Write the failing tests** in `web/tests/usePlanningEpics.test.js`, in the existing `describe('the epics of the Planning page')`:
  - `'narrows the open and the done epics by code or title, trimmed and ignoring case'`: with the file's fixtures, set `query.value` to a title fragment in another case and to a code with spaces around it; assert the codes of `open` and `done`.
  - `'keeps every epic in epics and none while a query narrows the lists'`: a query that matches nothing leaves `epics.value.length` at its full count and `none.value` false.
  - `'says noMatch only when the project has epics and none matches'`: `noMatch` false for an empty query, true for `'zzz'`, false for a query that matches only a done epic, and false for a project with no epic and any query.
  - `'lists only the matching visible codes'`: with the Done heading open, `visibleCodes` holds the matching open and done codes only.
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/usePlanningEpics.test.js` fails on the first assertion of each new case (for the first: `expected [ 'E-1', 'E-2', … ] to deeply equal [ 'E-2' ]`).
- [x] **Step 3: Implement.** In `usePlanningEpics.js`, add `const query = ref('')` beside `doneChoice`, take `matchesText` from `useTicketMatch()`, build `const visible` as today, then `const matching = computed(() => { const q = query.value.trim().toLowerCase(); return visible.value.filter((t) => matchesText(t, q)); })`. `open` and `done` filter `matching`; `epics` keeps every visible epic, open ones first, built from `visible` with `isResolved` in place of the narrowed lists; `none` reads `epics`; `noMatch` as in Interfaces. Update the `@returns` JSDoc.
- [x] **Step 4: Run them, watch them pass.** Same command.
- [x] **Step 5: Commit.** `feat(web): narrow the Planning epics by a search query`

### Task 2: SearchHeader can leave its button out

**Kind:** peripheral (a display prop)
**Breaking cases:** a header opened while the button shows, then given `hideButton`, must keep its field open with the query, targeting a prop that closes the field.

**Files:**

- Modify: `web/src/components/shells/SearchHeader.vue`
- Test: `web/tests/SearchHeader.test.js`

**Interfaces:**

- Produces: `SearchHeader` prop `hideButton: { type: Boolean, default: false }`.

- [x] **Step 1: Write the failing test** in `web/tests/SearchHeader.test.js`: `'leaves the search button out with hideButton and keeps both slots'`: mounted with `hideButton`, no `[data-component="SearchHeaderButton"]` is rendered, and the default and `append` slot contents are.
- [x] **Step 2: Run it, watch it fail.** `cd web && npx vitest run tests/SearchHeader.test.js` fails on `expected <button …> to be null`.
- [x] **Step 3: Implement.** Add the prop with its JSDoc ("Leaves the search button out, for a host that cannot be searched yet; an open field stays open.") and `v-if="!props.hideButton"` on `SearchHeaderButton`.
- [x] **Step 4: Run it, watch it pass.** Same command.
- [x] **Step 5: Commit.** `feat(web): let a search header leave its button out`

### Task 3: Route Shift+F's request to the shown card

**Kind:** core (decides which surface opens and the query's lifetime)
**Breaking cases:** a second `take` after the first must return false, and a new `request()` after that must be taken again, targeting a request flag that is never cleared or never set again; `request()` while `available` is false must neither open the sheet nor set `requested`, targeting a sheet opened over a card that cannot search.

**Files:**

- Modify: `web/src/composables/usePlanningEpicsSheetState.js`
- Modify: `web/src/composables/usePlanningEpicsLayout.js`
- Modify: `web/src/composables/usePlanningEpicsSheet.js`
- Create: `web/src/composables/usePlanningEpicsSearch.js`
- Test: `web/tests/usePlanningEpicsSearch.test.js` (new), `web/tests/usePlanningEpicsLayout.test.js`

**Interfaces:**

- Consumes: `usePlanningEpicsSheetState() => { sheetOpen: Ref<boolean>, closeSheet: (options?: { restoreFocus?: boolean }) => Promise<void> }`, which gains `wide: Ref<boolean>` (module state, `true` at load); `usePlanningEpics().query: Ref<string>`.
- Produces: `usePlanningEpicsSearch() => { requested: Ref<boolean>, available: Ref<boolean>, request: () => boolean, take: (sheet: boolean) => boolean }`.

```js
// usePlanningEpicsSearch.js: the rule, verbatim
const request = () => {
  if (!available.value) return false;
  requested.value = true;
  if (!wide.value) sheetOpen.value = true;
  return true;
};

// The side card takes a request while the area is wide; the sheet's card while it is narrow.
const take = (sheet) => {
  if (!requested.value || sheet === wide.value) return false;
  requested.value = false;
  return true;
};
```

- [x] **Step 1: Write the failing tests.** New `web/tests/usePlanningEpicsSearch.test.js` (happy-dom, `vi.resetModules()` per case, as `web/tests/usePlanningEpicsLayout.test.js` loads its modules):
  - `'asks nothing and opens nothing while no card can search'`: `request()` returns false, `requested` and `sheetOpen` stay false.
  - `'asks the side card while the area is wide'`: `available` true, `wide` true; `request()` is true, `sheetOpen` stays false, `take(true)` is false, `take(false)` is true, then `take(false)` is false.
  - `'opens the sheet and asks its card while the area is narrow'`: `wide` false; `request()` opens the sheet; `take(false)` is false, `take(true)` is true once.
  - `'takes a new request after the last was taken'`.
  - In `web/tests/usePlanningEpicsLayout.test.js`: `'empties the epics query when the sheet closes'` (open the sheet, set `query`, close it with `onSheetClose(true)`, `query.value` is `''`) and `'writes the shared width'` (`usePlanningEpicsSheetState().wide` follows the observer's 1023 px and 1024 px entries).
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/usePlanningEpicsSearch.test.js tests/usePlanningEpicsLayout.test.js`: the new file fails to import until the module exists, so first add `usePlanningEpicsSearch.js` exporting a stub whose `request` and `take` return false, then see `'asks the side card while the area is wide'` fail on `expected false to be true`, and the layout cases fail on `expected 'abc' to be ''` and on `wide` staying true.
- [x] **Step 3: Implement.** Move `wide` into `usePlanningEpicsSheetState.js` as module state and return it; `usePlanningEpicsLayout.js` reads it from there and adds the query watcher (`watch(sheetOpen, (now) => { if (!now) query.value = ''; })`). Write `usePlanningEpicsSearch.js` with the rule in this task's code block and its JSDoc. In `usePlanningEpicsSheet.js`'s `props.open` watcher, read `const searching = requested.value;` before `await nextTick()`, and focus `[data-epics-close]` only when `searching` is false; add one sentence to its JSDoc ("When Shift+F opened the sheet, the card's search field takes the focus").
- [x] **Step 4: Run them, watch them pass.** Same command, then the whole suite: `cd web && npm test`.
- [x] **Step 5: Commit.** `feat(web): route the epics search key to the card that shows`

### Task 4: Announce the matching epics

**Kind:** core (timed announcement wording)
**Breaking cases:** three query changes 200 ms apart must announce once, 500 ms after the last, targeting a timer that is not reset; emptying the query during the wait must announce nothing, targeting a pending announcement left running.

**Files:**

- Create: `web/src/composables/usePlanningEpicsAnnouncement.js`
- Test: `web/tests/usePlanningEpicsAnnouncement.test.js` (new)

**Interfaces:**

- Consumes: `usePlanningEpics() => { open, done, query, … }`; `useAnnounce() => { message: Ref<string>, announce: (text: string) => Promise<void> }`; `useFormat().count(n: number, noun: string) => string` (`count(12, 'epic')` is `'12 epics'`).
- Produces: `usePlanningEpicsAnnouncement() => void`.

- [x] **Step 1: Write the failing tests**, mirroring `web/tests/useBoardFilterAnnouncement.test.js` (fake timers, a bare app that calls the composable, `vi.resetModules()` per case), with `usePlanningEpics` mocked to return `query` and `open` and `done` refs the test sets: `'announces the matches 500 ms after the query changes'` (two open and one done match give `'3 epics match'` at 500 ms and nothing at 499 ms), `'says 1 epic matches and No epics match'`, `'announces once after a burst of typing'`, `'announces nothing for an emptied query'`.
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/usePlanningEpicsAnnouncement.test.js`, with a stub export that does nothing: `expected '' to be '3 epics match'`.
- [x] **Step 3: Implement** the composable as `useBoardFilterAnnouncement.js` is written, with "No epics match", "1 epic matches" and `` `${count(n, 'epic')} match` ``, and `if (query.value.trim())` before the timer.
- [x] **Step 4: Run them, watch them pass.** Same command.
- [x] **Step 5: Commit.** `feat(web): announce the matching epics while searching`

### Task 5: The Shift+F shortcut

**Kind:** core (key routing)
**Breaking cases:** plain `f` and Shift+F10 must not run the row, targeting a letter match that ignores Shift or swallows the menu key; Shift+F must be left unhandled (no `preventDefault`) when `request()` returns false, targeting a key swallowed on a card with no search button.

**Files:**

- Modify: `web/src/composables/useShortcutTable.js`
- Modify: `web/src/composables/useShortcuts.js`
- Test: `web/tests/useShortcutTable.test.js`, `web/tests/useShortcutsGo.test.js`

**Interfaces:**

- Consumes: `usePlanningEpicsSearch().request: () => boolean`.
- Produces: the table row `{ keys: ['Shift', 'F'], label: 'Search the epics', key: 'F', action: 'searchEpics' }` in the `planning` group after `newEpic`; the `searchEpics` action in `useShortcuts`.

- [x] **Step 1: Write the failing tests.** In `web/tests/useShortcutTable.test.js`: `'finds Shift+F as Search the epics on the Planning page, for a viewer too, and no row for plain f or Shift+F10'`. In `web/tests/useShortcutsGo.test.js`, a `describe('Shift+F on the Planning page')` mocking `@/composables/usePlanningEpicsSearch.js` with a `request` spy, mirroring the existing `describe('Shift+N on the Planning page')`: it asks for the search with Shift+F on the Planning page and prevents the default; it leaves the key alone off the Planning page, while a menu, a dialog or a field takes keys, and while the Epics sheet is open; it works for a viewer; it does not prevent the default when `request` returns false.
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/useShortcutTable.test.js tests/useShortcutsGo.test.js`: `expected undefined to match object { label: 'Search the epics' }` and `expected "spy" to be called 1 times`.
- [x] **Step 3: Implement** the row and the action (`searchEpics: () => { if (view.value !== 'planning' || !request()) return false; }`), and name Shift+F in `useShortcuts`' JSDoc beside Shift+N.
- [x] **Step 4: Run them, watch them pass.** Same command.
- [x] **Step 5: Commit.** `feat(web): open the epics search with Shift+F`

### Task 6: The Epics card's search header

**Kind:** peripheral (the card's wiring), with the take of a request tested as core
**Breaking cases:** a query that matches only a done epic while the Done heading is closed must show the Done heading with count 1, still closed, and no "No epics match" (User Testing Guide step 8); Shift+F at 390 px must open the sheet with the field focused and the close button shown (User Testing Guide step 13).

**Files:**

- Create: `web/src/composables/usePlanningEpicsSearchHeader.js`
- Modify: `web/src/components/planning/PlanningEpics.vue`
- Test: `web/tests/PlanningEpics.test.js`

**Interfaces:**

- Consumes: `usePlanningEpics() => { open, done, epics, none, noMatch, query, doneShown, toggleDone }`; `usePlanningEpicsSearch() => { requested, available, request, take }`; `usePlanningEpicsAnnouncement() => void`; `SearchHeader` props `v-model` (string), `label`, `shortcut`, `hideButton`, slots default and `append`, exposed `open(): Promise<void>`.
- Produces: `usePlanningEpicsSearchHeader({ sheet: () => boolean, searchable: Ref<boolean>, header: Ref<{ open: () => Promise<void> } | null>, root: Ref<HTMLElement | null> }) => { onHeaderKeydown: (e: KeyboardEvent) => void }`.

The card's header, as a shape:

```
Flex.planning-epics-header (align center, gap small, @keydown onHeaderKeydown)
  SearchHeader (ref header, v-model query, label "Search epics", shortcut "Shift+F", hide-button !searchable)
    h2.planning-epics-title  Epics
    Badge.planning-epics-count (v-if not loading and not error)  epics.length
    #append
      Button (v-if canWrite and not loading and not error; icon, aria-label "New epic", aria-keyshortcuts "Shift+N", title "New epic", data-epics-new, @click onNew)
        IconPlus
  slot name="actions"
```

The list area adds `EmptyMessage (centered) No epics match` as `v-else-if="noMatch"` after the `none` branch; the open list, the Done heading and the done list keep their markup and read the narrowed `open` and `done`.

`usePlanningEpicsSearchHeader` does three things:

```js
// The side card says whether Shift+F can open a search.
if (!sheet()) {
  watch(searchable, (now) => { available.value = now; }, { immediate: true });
  onScopeDispose(() => { available.value = false; });
}
// The card a request is for opens its field once it has rendered.
watch(requested, () => { if (take(sheet())) header.value?.open(); }, { immediate: true, flush: 'post' });
// Down in the field moves to the first epic the card lists.
const onHeaderKeydown = (e) => {
  if (e.key !== 'ArrowDown' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.tagName !== 'INPUT') return;
  const first = root.value?.querySelector('[data-epic]');
  if (!first) return;
  e.preventDefault();
  first.focus();
};
```

- [x] **Step 1: Write the failing tests** in `web/tests/PlanningEpics.test.js`, with the file's `mount()` helper:
  - `'shows a search button named Search epics, titled with Shift+F, before New epic in Tab order'`: the button's `aria-label`, `title` "Search epics (Shift+F)", `aria-keyshortcuts` "Shift+F", and its index before `[data-epics-new]` among the card's buttons.
  - `'shows no search button while loading, on error, or with no epics'`.
  - `'opens the search field with focus when the search button is pressed'`: `[data-open]` on the search header and `document.activeElement` is the field's input named "Search epics".
  - `'narrows both lists as the user types, and keeps the Done heading as the viewer left it'`: type `'sprint'` (matching the open `E-1` "Plan sprints" and the done `E-5` "Sprint archive"); the open list holds `E-1`; the Done heading reads 1 and stays collapsed.
  - `'hides the Done heading when no done epic matches'` and `'shows No epics match when nothing matches'`.
  - `'moves focus to the first epic on Down from the field'`.
  - `'closes on Escape, empties the query and focuses the search button'`, with the Escape event's `defaultPrevented` true, which keeps the sheet open.
  - `'opens its own search when Shift+F asks the side card'`: set `available`, `wide` true, call `request()`; after `nextTick` twice the field has focus. And for a `sheet` mount with `wide` false: the sheet's card takes it.
  - `'reports whether the side card can search'`: `available` is true for a ready card with epics and false while loading and with no epics.
  - `'shows a viewer the search button, and the title and count on closing'`.
  - Update `'puts the New epic button, the open list stop, …'` to start with the search button, and `'spaces the New epic button and the actions slot by 8 px'` to the new header (`flex-gap-small` on the header row).
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/PlanningEpics.test.js`: the first new case fails on `expected null not to be null` (no search button).
- [x] **Step 3: Implement.** Write `usePlanningEpicsSearchHeader.js` from this task's code block with its JSDoc. In `PlanningEpics.vue`: the header shape in this task; `const searchable = computed(() => (props.state === 'ready' || props.state === 'empty') && !none.value)`; `const header = useTemplateRef('header')`; call `usePlanningEpicsAnnouncement()` and `usePlanningEpicsSearchHeader({ sheet: () => props.sheet, searchable, header, root })`; the "No epics match" branch; remove `.planning-epics-actions` and the count's `margin-left`; update the component's JSDoc to name the search button and the field.
- [x] **Step 4: Run them, watch them pass.** Same command, then `cd web && npm test` and `cd web && npm run lint`.
- [x] **Step 5: Check in a real browser** on a scratch project in `/tmp` (`diskette init --key ABC`, four `diskette new "…" --type epic`, `diskette sprint new "S1"`, one epic moved to `done`), served with `diskette serve --port 7798` in the foreground: the closed header (hover and focus ring on the search button and +), the open header empty, with a query and with no match, at 1440 px and in the 390 px sheet, in the light and the dark theme, and an epic's open menu while a query narrows the list. Compare each with `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0175/mockup/index.html`. Stop the server before finishing.
- [x] **Step 6: Commit.** `feat(web): search the Planning epics from the card's header`

### Testing

- [x] **Unit** · `web/tests/usePlanningEpics.test.js` (the narrowed lists, `noMatch`), `web/tests/usePlanningEpicsSearch.test.js` (the request and the take), `web/tests/usePlanningEpicsLayout.test.js` (the query emptied on sheet close, the shared width), `web/tests/usePlanningEpicsAnnouncement.test.js` (the three phrasings, one announcement per burst), `web/tests/useShortcutTable.test.js` (the Shift+F row).
- [x] **Feature** · `web/tests/PlanningEpics.test.js` (the card's button, field, lists, Down, Escape, the request in the side card and the sheet, a viewer), `web/tests/SearchHeader.test.js` (`hideButton`), `web/tests/useShortcutsGo.test.js` (Shift+F on the Planning page); `cd web && npm test` and `cd web && npm run lint` pass.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4 and VP-5; tick only after each Verified when holds (use the `verification` skill). Driven in headless Chrome on 2026-11-21 at 1440, 1000 and 390 px in both themes, with the suite at 174 files and 1775 tests passing; AC-27 with the viewer simulated by rewriting `/api/v1/meta`.
  - AC-1: pass (VP-1)
  - AC-2: pass (VP-1)
  - AC-3: pass (VP-1)
  - AC-4: pass (VP-1)
  - AC-5: pass (VP-2)
  - AC-6: pass (VP-2)
  - AC-7: pass (VP-2)
  - AC-8: pass (VP-1)
  - AC-9: pass (VP-1)
  - AC-10: pass (VP-1)
  - AC-11: pass (VP-1)
  - AC-12: pass (VP-1)
  - AC-13: pass (VP-1)
  - AC-14: pass (VP-1)
  - AC-15: pass (VP-1)
  - AC-16: pass (VP-1)
  - AC-17: pass (VP-1)
  - AC-18: pass (VP-1)
  - AC-19: pass (VP-2)
  - AC-20: pass (VP-2)
  - AC-21: pass (VP-3)
  - AC-22: pass (VP-4)
  - AC-23: pass (VP-4)
  - AC-24: pass (VP-4)
  - AC-25: pass (VP-4)
  - AC-26: pass (VP-4)
  - AC-27: pass (VP-5)
  - AC-28: pass (VP-5)

##### Manual *(covers VP-1, VP-2, VP-4, VP-5)*

1. Build the branch with the web: `cd /storage/development/lioneil/diskette && make build`.
2. Make a scratch project and serve it in the foreground:

   ```
   rm -rf /tmp/epics-search-check
   mkdir /tmp/epics-search-check
   cd /tmp/epics-search-check
   git init -q
   D=/storage/development/lioneil/diskette/diskette
   $D init --key ABC --name Epics
   $D new "Checkout flow" --type epic
   $D new "Coupon engine" --type epic
   $D new "Search the archive" --type epic
   $D new "Billing cleanup" --type epic
   $D new "Cart totals" --type feature
   $D sprint new "S1"
   $D move ABC-0004 done
   $D serve --port 7798
   ```
3. Open http://127.0.0.1:7798/planning in headless Chrome at 1440 px. Expect the Epics card's header to read "Epics", "4", the magnifier button and +.
4. Click the magnifier. Expect the field across the header, 60 px tall, its magnifier 16 px from the card's left edge, and the caret in it.
5. Type `OU`. Expect "Checkout flow" and "Coupon engine" only, and no Done heading.
6. Type to `coupon`, press Down. Expect focus on "Coupon engine".
7. Click the field, press Escape. Expect the header back with focus on the magnifier button.
8. Press Shift+F, type `zzz`. Expect "No epics match". Press Escape.
9. Resize to 390 px, press Shift+F. Expect the Epics sheet with the field open and focused, 64 px tall, and the close button beside it. Press Escape: the field closes and the sheet stays. Close the sheet with its close button.
10. Repeat steps 4 to 9 in the dark theme and with reduced motion emulated; expect no slide and no fade with reduced motion.
11. Cleanup: stop the server with Ctrl+C and `rm -rf /tmp/epics-search-check`.

## Phase 2: The Planning page header's search

The Planning page header's filter field becomes a `SearchHeader`. It ships on its own: Phase 1's card works with today's header, and this phase changes only the page header. **Gate:** the user approves the Planning header mockup at `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0175/mockup/planning-header.html` before Task 7 starts; the approved layout at 1440 px, 1100 px and 390 px is copied into Task 7's brief.

### Task 7: The Planning page header as a SearchHeader

**Kind:** peripheral (the page header's markup and layout)
**Breaking cases:** "/" with focus on a planning row must open the page header's field and leave the Epics card's header closed, targeting a "/" bound twice (User Testing Guide step 18); a filter text set, then G then B and G then P, must show the page header's field open with the text, targeting a header that opens empty over a narrowed page (User Testing Guide step 19).

**Files:**

- Modify: `web/src/components/planning/PlanningMainWindow.vue`
- Modify: `web/src/composables/usePlanningFilter.js`
- Test: `web/tests/PlanningMainWindow.test.js`, `web/tests/usePlanningFilter.test.js`

**Interfaces:**

- Consumes: `SearchHeader` props `v-model` (string), `label`, `placeholder`, `shortcut`, `wrap`, `hideButton`, slots default and `append`; `PageHeaderTitle` (an `h1` with a default slot); `usePlanningFilter() => { text: Ref<string>, … }`.
- Produces: no new interface; `usePlanningFilter()` no longer returns `onFieldKeydown`.

The page header, as a shape:

```
PageHeader (sticky, wrap)
  SearchHeader.planning-main-window-search (v-model text, label "Filter by code or title", shortcut "/", wrap, hide-button state is not ready)
    PageHeaderTitle  Planning
    #append
      PlanningToolbar.planning-main-window-toolbar (disabled as today)
      PlanningEpicsButton (as today)
      Button.planning-main-window-plan (v-if canWrite, as today)
```

- [x] **Step 1: Write the failing tests** in `web/tests/PlanningMainWindow.test.js`: the header shows a button named "Filter by code or title" titled "Filter by code or title (/)" once the page is ready and none while it loads or has no sprint (replacing the two `.disabled` cases); clicking it opens a field named "Filter by code or title" with focus; typing narrows the groups (replacing the `input[aria-label="Filter tickets"]` case at line 170); Escape in the field closes it with focus on the button; a page mounted with `text` already set shows the field open with the text.
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/PlanningMainWindow.test.js`: `expected null not to be null` for the button.
- [x] **Step 3: Implement** the shape above in `PlanningMainWindow.vue` with the approved mockup's layout rules, remove `onFieldKeydown` from `usePlanningFilter.js` and its test, and give `--planning-main-window-header` the open header's measured height under `.planning-main-window:has(.planning-main-window-search[data-open])` at each width.
- [x] **Step 4: Run them, watch them pass.** `cd web && npm test` and `cd web && npm run lint`.
- [x] **Step 5: Check in a real browser** on a scratch project in `/tmp` with an epic, a feature, a bug and a sprint, served with `diskette serve --port 7798` in the foreground: closed and open at 1440 px, 1100 px and 390 px, both themes, hover and focus on the search button, an open filter menu, and the Epics card's top 16 px under the open header at 1440 px. Compare each with the approved mockup. Stop the server before finishing.
- [x] **Step 6: Commit.** `feat(web): open the Planning filter across the page header`

### Testing

- [x] **Unit** · `web/tests/usePlanningFilter.test.js` passes without the `onFieldKeydown` case.
- [x] **Feature** · `web/tests/PlanningMainWindow.test.js` (the button, the field, Escape, a kept text); `cd web && npm test` and `cd web && npm run lint` pass.
- [x] **Verification** · Spec VP-6; tick only after its Verified when holds (use the `verification` skill). Driven in headless Chrome on 2026-11-21 (`progress/verify6-report.md`, then after the review fixes `progress/rehearsal.md`) at 1440, 1100, 760, 640 and 390 px in both themes, with the suite at 175 files and 1790 tests passing; the viewer and the loading state simulated by rewriting the API responses.
  - AC-29: pass (VP-6)
  - AC-30: pass (VP-6)
  - AC-31: pass (VP-6)
  - AC-32: pass (VP-6)
  - AC-33: pass (VP-6)
  - AC-34: pass (VP-6)
  - AC-35: pass (VP-6), the header 1 to 2 px under the mockup's heights at 1440 and 1100 px, from the real 32 px controls
  - AC-36: pass (VP-6)
  - AC-37: pass (VP-6)
  - AC-38: pass (VP-6)
  - AC-39: pass (VP-2)
  - AC-40: pass (VP-2)

##### Manual *(covers VP-6)*

1. Build the branch with the web: `cd /storage/development/lioneil/diskette && make build`.
2. Make a scratch project and serve it in the foreground:

   ```
   rm -rf /tmp/planning-header-check
   mkdir /tmp/planning-header-check
   cd /tmp/planning-header-check
   git init -q
   D=/storage/development/lioneil/diskette/diskette
   $D init --key ABC --name Epics
   $D new "Checkout flow" --type epic
   $D new "Cart totals" --type feature
   $D new "Coupon rounding off by one cent" --type bug
   $D sprint new "S1"
   $D serve --port 7798
   ```

3. Open http://127.0.0.1:7798/planning in headless Chrome at 1440 px. Expect "Planning", the magnifier, the filter menus, the sort and Plan a sprint on one row, as the approved mockup shows.
4. Press `/`. Expect the field across the page header with the caret in it, and the Epics card's top 16 px below the header.
5. Type `coupon`. Expect only "Coupon rounding off by one cent" in the backlog.
6. Press Escape. Expect the header back with focus on the magnifier.
7. Resize to 1100 px and to 390 px and repeat steps 4 to 6 at each; expect the layouts of the approved mockup and no sideways scroll.
8. Cleanup: stop the server with Ctrl+C and `rm -rf /tmp/planning-header-check`.

### Review fixes

The whole-branch review (2026-11-21, `progress/final-review.md`) found five Important and eleven Minor issues; the spec's Amendments record the behaviour they changed (AC-35, AC-37 to AC-40). The fixes, in commits `cb3f23a` to `0b87c86`, added `web/src/components/planning/PlanningHeader.vue` (the page header, extracted from `PlanningMainWindow.vue`) and `web/src/components/planning/PlanningEpicsHeader.vue` (the card's header row, extracted from `PlanningEpics.vue`), and `web/tests/PlanningEpicsSheet.test.js`. Left as they are: Escape after every epic is removed mid-search leaves focus on the page, and the header heights are 1 to 2 px under the mockup's numbers because the real controls are 32 px.

## User Testing Guide

*Rehearsed 2026-11-21: driven once, 2 steps corrected and re-driven.*
*Needs you: Setup step 4 and Walkthrough step 16 (a second device on your network, for the read-only viewer).*

### Setup

1. Build the branch with the web: `cd /storage/development/lioneil/diskette && make build`.
2. Make a scratch project (never the source repo):

   ```
   rm -rf /tmp/epics-search-guide
   mkdir /tmp/epics-search-guide
   cd /tmp/epics-search-guide
   git init -q
   D=/storage/development/lioneil/diskette/diskette
   $D init --key ABC --name Epics
   $D new "Checkout flow" --type epic
   $D new "Coupon engine" --type epic
   $D new "Search the archive" --type epic
   $D new "Billing cleanup" --type epic
   $D new "Cart totals" --type feature
   $D sprint new "S1"
   $D move ABC-0004 done
   ```

   The epics are ABC-0001 "Checkout flow", ABC-0002 "Coupon engine", ABC-0003 "Search the archive" and ABC-0004 "Billing cleanup" (done).

3. Run `$D serve --port 7799` in the foreground (Ctrl+C stops it) and open http://127.0.0.1:7799/planning in Chrome at a window 1440 px wide.
4. Needs you (only for Walkthrough step 16): a second device on the same network, such as a phone, to open the board as a viewer.
5. For Walkthrough steps 17 to 20, add a ticket to filter: `$D new "Coupon rounding off by one cent" --type bug` in `/tmp/epics-search-guide`.

### Walkthrough *(covers VP-1 to VP-5)*

1. US-1: expect the Epics card's header to read "Epics", "4", a magnifier button and +, with the tooltip "Search epics (Shift+F)" on the magnifier.
2. US-1: click the magnifier in the page header (left of the filter menus), press Escape, then press Tab until the focus ring is on the Epics card's magnifier; the next Tab goes to +.
3. US-2: press Enter on the magnifier. Expect the field across the card's header with the caret in it, the magnifier sliding to the left edge, and the title, the count and + gone.
4. Press Escape, then press Space on the magnifier: the field opens again. Press Escape.
5. US-2: click on an empty part of the page and press Shift+F. Expect the field open with the caret in it.
6. US-3: type `OU`. Expect "Checkout flow" and "Coupon engine" only, and no Done heading.
7. Clear the text with the clear button (the field stays open with the caret), then type `ABC-0003`. Expect "Search the archive" only.
8. US-3: clear the text and type `bill`. Expect no open epic, the Done heading with 1, still closed. Open it: "Billing cleanup" shows.
9. US-3: type to `billzz`. Expect "No epics match". Clear the text and type `cart` (a feature, not an epic): "No epics match" again.
10. US-3, live update: clear the text and type `ledger`, then in a second terminal in `/tmp/epics-search-guide` run `/storage/development/lioneil/diskette/diskette edit ABC-0002 --title "Coupon ledger"`. Expect "Coupon ledger" to appear in the narrowed list within a few seconds.
11. US-4: press Tab twice to leave the field (the first Tab reaches its clear button). Expect the field kept with `ledger` and the narrowed list. Click in the field, empty it with Backspace, and click elsewhere on the page: the header comes back. Press Shift+F, then click the clear button on the empty field: the header comes back with the focus on the magnifier.
12. US-5 and US-9: press Shift+F, type `c`, press Down. Expect the focus on the first listed epic. Press `?`. Expect the Keyboard shortcuts modal's "On the Planning page" group to list Shift F, "Search the epics". Close it.
13. US-6: narrow the window to 390 px wide and press Shift+F. Expect the Epics sheet from the bottom with the field open, focused, and the close button at its right.
14. US-4 and US-6: type `co`, press Escape. Expect the field closed and the sheet still open. Press Escape again: the sheet closes.
15. US-6: open the sheet with the Epics button and expect the header closed with no query, so closing the sheet emptied it. Close the sheet.
16. Needs you, read-only viewer (VP-5): stop the server and run `$D serve --host 0.0.0.0 --port 7799` in the foreground. On the second device, open `http://<the address hostname -I prints first>:7799/planning`. Expect the read-only badge in the app bar and the magnifier with no + in the Epics card (or the Epics sheet on a phone); search `bill`, press Escape, and expect the title and the count back, with no +.

17. US-10: stop the server, run `$D serve --port 7799` in the foreground again, and on this machine at 1440 px open http://127.0.0.1:7799/planning. Expect the page header to read "Planning", a magnifier titled "Filter by code or title (/)", the filter menus, the sort and Plan a sprint, laid out as the approved Planning header mockup shows.
18. US-10: click on a sprint row, then press `/`. Expect the field across the whole page header with the caret in it, and the Epics card's header still closed. Type `coupon`: only "Coupon rounding off by one cent" shows in the backlog, and a pause announces "1 ticket matches".
19. US-10: press Tab out of the field, then press `G` then `B`, and `G` then `P`. Expect the page header's field open with `coupon`. Click in it and press Escape: the header comes back with the focus on the magnifier.
20. US-10: narrow the window to 1100 px and then to 390 px; at each, press `/`, expect the one-row field of the approved mockup and no sideways scroll, and press Escape.
21. US-6 and US-10: set the window to 800 px wide. Press `/`, type `c`, and press Tab to leave the field: the page header stays open with `c`. Press Shift+F: the Epics sheet opens with its field focused. Press Escape twice. Expect the sheet closed and the focus back in the page header's field, which still holds `c`. Press Escape: the page header closes.
22. US-10: press Shift+F, then Down to move to the first epic in the sheet, and press `/`. Expect nothing to change behind the sheet. Press Escape: the sheet closes, the page header is still closed, and the focus is on the Epics button.

### Cleanup

1. Stop the server with Ctrl+C.
2. `rm -rf /tmp/epics-search-guide`
