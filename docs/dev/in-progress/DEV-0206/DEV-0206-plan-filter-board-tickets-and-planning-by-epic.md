# Filter Board, Tickets and Planning by epic

**Goal:** The Board, Tickets and Planning pages each draw one shared `EpicFilter` menu among their header filters, with a No epic row and a search field, and the phone's Filter and sort menu lists Epic on Planning and Tickets.

**Architecture:** `useEpicFilter` builds the menu's options from `useEpics` (open epics, resolved epics, chosen codes no epic has any more, then No epic as `NONE` marked `pinned`, listed only when an epic or a choice exists). `EpicFilter` is an organism in `epics/` made of `FilterPopover`, with search on (Select all is automatic) and the "No epics" empty row. `matchesFilters` tests `epic` so that `NONE` selects non-epic tickets with no parent, the Board and Tickets filters gain an `epic` key, the three toolbars draw `EpicFilter` after their menus loop, Planning's inline Epic menu goes, and `useFilterSortMenu` adds the Epic submenu from the same composable.

**Tech stack:** Vue 3 `<script setup>`, Vitest with happy-dom (`npm test` in `web/`), ESLint with the local rules, Stylelint, Prettier, cspell and vue-tsc (`npm run lint` in `web/`), the Gesso tokens in `web/src/styles/`.

**Spec:** `/Users/lioneil/Code/lioneil/diskette/docs/dev/in-progress/DEV-0206/DEV-0206-spec-filter-board-tickets-and-planning-by-epic.md`. **Mockup (shared, approved by the user on 2026-12-05 with its Rows control set to Checkbox):** `/Users/lioneil/Code/lioneil/diskette/docs/dev/done/DEV-0174/mockup/index.html`, the reference for the rows, the search field, Select all, the empty states and the keys.

**Depends on:** the dropdown search field, merged: `web/src/props/makeSearchableProps.js` declares `searchable` and `searchAriaLabel`, which `FilterPopover.vue` passes to `DropMenu.vue`. `useDropMenuSearch.js` (called by `useDropMenu.js`) narrows the list, adds the Select all row to every searchable checkbox menu with something to tick, lists the `pinned` rows under it, then a separator, and draws "No matches" after them. `DropMenu.vue` draws its `noDataText` row only while `items` is empty. `FilterPopover.vue` handles `pickAll` through `useFilterMenu.js`. `useFilterMenus.js` shows the pattern: the Assignee, Label and Sprint definitions set `searchable` and `searchAriaLabel`, and the Unassigned and No sprint options set `pinned: true`. Branch from an up-to-date `origin/main`.

## Global constraints

- Branch `feature/DEV-0206-epic-filter` in `/Users/lioneil/Code/lioneil/diskette`. Commits are Conventional Commits subjects only, with no trailer and no AI attribution of any kind, and name no ticket code, phase, task, criterion or docs path in source, tests or commit messages.
- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` before writing code; `docs/wiki/coding/` is an installed copy and is never edited.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`; `makeLayoutProps` defaults `gap` to 12 px. `EpicFilter` adds none.
- Never add a class, a lint suppression or a rule exception only to make lint pass; use the primitive's prop or fix the markup.
- Before adding a component or a class, search its kebab-case name in `web/src`; `EpicFilter.vue` writes no class.
- A prop a factory in `web/src/props/` declares comes from that factory with no exception. Names follow Vuetify.
- Every `defineProps` key has a JSDoc comment, every `defineEmits` a call-signature `@type`, every composable and helper `@param` and `@returns`. A composable reads a ref or getter input with `toValue()`.
- When a shared default or signature changes, every caller that spelled out the old value or relied on it is updated and checked.
- No em dash or en dash in code, comments, strings or commit messages.
- UI copy, exactly: "Epic", "Search epics", "No epic", "No epics".
- Visible changes approved: the Epic button on the Board and the Tickets page; a checkbox starting every row, followed on an epic row by the epic glyph (dim for a resolved epic), code and title, with no check mark at the end (the Planning page's menu gains these too); the order Select all, No epic, a separator, then the epics; the "No epics" row, shown alone in a project with no epic; the search field; Epic as a submenu of the phone's Filter and sort menu on Planning and Tickets, with a checkbox, code and title per epic, no glyph, and No epic last. Any other visible difference is a regression.
- Before hand-off, check in a real browser, on all three pages: hover, focus, an open menu, the dark theme and 390 px. happy-dom lays nothing out.
- Any server runs in the foreground and is stopped before the agent finishes.
- Spec decisions that bind the build: the Epic menu is not one of a page's `menus`; the Board's announcement (`useBoardFilterAnnouncement`) is unchanged; filtering toasts nothing.

## Code grounding

- Modify: `web/src/composables/useTicketView.js` (`matchesFilters`): the `epic` line becomes `if (f.epic?.length && !matchesEpic(f.epic, t)) return false;`.
  - Reuse: `NONE` and the `assignee` and `sprint` lines' pattern in the same file; a private `matchesEpic(chosen, t)` returns `chosen.includes(t.parent) || (chosen.includes(NONE) && t.type !== 'epic' && !t.parent)`, since `matchesOrNone` would pass an epic ticket as having no epic.
  - Events and docs: the `matchesFilters` JSDoc in the file's comment block gains a sentence that `NONE` in `epic` selects a ticket that is not an epic and has no parent.
  - Shared defaults: callers `filterTickets` in `useBoardView.js`, `rows` in `useTicketsView.js` and `usePlanningFilter.js` pass an `epic` list that never held `NONE`, so their results are unchanged for every list that exists today.
  - Tests: new `web/tests/useTicketView.test.js`; core (every page's filter runs through it).
  - Layers: web only; the ticket's `parent` field is written by the server as today.
- Create: `web/src/composables/useEpicFilter.js`: the Epic menu's options for a list of chosen codes, in the shape of a `FilterMenu` (`useFilterMenus.js`).
  - Reuse: `useEpics` (`web/src/composables/useEpics.js`, `epics`), which already orders the open epics, then the resolved ones, of the columns the board shows, and is what Planning's inline `epicMenu` in `usePlanningView.js` reads today; `useTicketView` for `NONE`. A new composable is needed because three toolbars and the phone menu share the list and `usePlanningView` is the only unit that builds it.
  - Events and docs: `@param` and `@returns` on the export; the typedef of an option is `MenuOption` from `useFilterMenus.js` (it already has `pinned`), unchanged. No epic is `{ value: NONE, label: 'No epic', pinned: true }`, as `useFilterMenus.js` writes Unassigned and No sprint; `useFilterMenu.js` copies `pinned` onto the menu item and `useDropMenuSearch.js` reads it.
  - Composable state: none of its own; each caller gets a computed over the shared `epics`, with no watcher. Mirrors `useFilterMenu.js` (`options` as a getter, `computed` inside the function). Input read with `toValue()`.
  - Storage: none.
  - Tests: new `web/tests/useEpicFilter.test.js`, which takes over the Epic cases of `web/tests/usePlanningView.test.js`; core.
  - Layers: web only. The epics come from `useBoard.js` `tickets`, which `useLiveUpdates.js` reloads.
- Modify: `web/src/composables/useBoardView.js` (`DEFAULT_FILTERS`): gains `epic: []`.
  - Reuse: `restore`, `save`, `filtering`, `anyMenuFilter` in `useBoardFilters.js`, `clear`, and `useFilterUrl.js` and `useFilterQuery.js` all read `Object.keys(DEFAULT_FILTERS)`, so no other line changes.
  - Events and docs: the JSDoc types of `filters` and `DEFAULT_FILTERS` in the `@returns` gain `epic: string[]`.
  - Storage: key `PREFERENCES.boardView` (`diskette.board.view`), no new key; `restore` skips a key whose saved list is not an array of strings, so an unreadable `epic` keeps `[]` and the other keys still read.
  - Shared defaults: the callers of `DEFAULT_FILTERS` are `useBoardFilters.js`, `useFilterUrl.js` and the tests that spell it out (`web/tests/useBoardViewRestore.test.js`, `web/tests/useBoardFilters.test.js`, `web/tests/useFilterUrl.test.js`); each is checked.
  - Tests: extends `web/tests/useBoardViewRestore.test.js`, `web/tests/useBoardFilters.test.js` and `web/tests/useFilterUrl.test.js`; core.
- Modify: `web/src/composables/useTicketsView.js` (`filters`, restore, `anyMenuFilter`, `clear`): `filters` gains `epic: []`; a new `FILTER_KEYS` (`[...MENU_KEYS, 'epic']`) drives `restore`, `anyMenuFilter` and `clear`, while `MENU_KEYS` keeps naming the menus `buildMenus` makes.
  - Reuse: `restore`'s per-key loop, unchanged.
  - Events and docs: the `filters` type in the `@returns` gains `epic: string[]`.
  - Storage: key `PREFERENCES.ticketsView` (`diskette.tickets.view`), no new key; the per-key check leaves `[]` for an unreadable list.
  - Shared defaults: `menuKeys` and `buildMenus` keep reading `MENU_KEYS`; `useTicketsAnnouncement.js` watches `filters` deeply and so counts `epic` with no change.
  - Tests: extends `web/tests/useTicketsView.test.js`; core.
- Create: `web/src/components/epics/EpicFilter.vue`: the Epic menu of a page header.
  - Props: spreads `makeDisabledProps()` (`web/src/props/makeDisabledProps.js`) for `disabled`; `v-model` for the chosen codes; passes `disabled` through to `FilterPopover`. It declares no other prop; `searchable`, `searchAriaLabel` (`makeSearchableProps`, which `FilterPopover` spreads) and `noDataText` are fixed attributes on `FilterPopover`. Select all has no prop: `useDropMenuSearch.js` adds it to every searchable checkbox menu.
  - Reuse: `FilterPopover.vue`, which draws the button, the count badge, the disabled state, its `noDataText` prop and, through its `#type` slot filling `TypeGlyph`, the epic glyph for an option with `type: 'epic'`; `useEpicFilter` for the options. A new component is needed so the three pages share one menu. Consumes from the merged dropdown menu: the native `Checkbox` (`web/src/components/controls/Checkbox.vue`) that `DropMenuRow.vue` draws at the start of every `menuitemcheckbox` row, `view` in `useDropMenuSearch.js` (Select all, then the `pinned` rows, then a separator, then the rest, so `useEpicFilter` keeps No epic last in its options and the menu shows Select all, No epic, a separator, then the epics, and with a query that matches no epic No epic, a separator, then "No matches"), `searchable` and `searchAriaLabel` (also the field's placeholder), `pickAll` through `FilterPopover.vue` and `useFilterMenu.js`, and the dim, unfocusable row `DropMenu.vue` draws from `noDataText` only while `items` is empty. A project with no epic therefore gets that row alone: `useEpicFilter` lists no No epic then.
  - Tier and composition: organism in `epics/`, made of `FilterPopover`; no native element.
  - Classes: none.
  - Events and docs: no event of its own; the JSDoc comment above `defineProps` says what the component is, and the `defineModel` line follows `FilterPopover.vue`'s.
  - Composable state: none of its own; calls `useEpicFilter` once.
  - Storage: none; the page's view saves the model.
  - Icons: the epic glyph is `TypeGlyph` `epic` (`IconZap`), which already exists in `web/src/components/icons/`.
  - Shared defaults: none changed.
  - Tests: new `web/tests/EpicFilter.test.js`, mounting it as `FilterPopover.test.js` mounts its component; core for the shared menu.
  - Layers: web only.
- Modify: `web/src/components/board/BoardToolbar.vue`, `web/src/components/tickets/TicketsToolbar.vue` and `web/src/components/planning/PlanningToolbar.vue` (the `FilterPopover` loop's `Flex`): draw `EpicFilter` after the loop, inside the scrolling filter row.
  - Props: `v-model="filters.epic"`; Tickets passes `:disabled="!canFilter"` and Planning `:disabled="disabled"`, as their loops do; the Board passes none.
  - Reuse: `EpicFilter`; the toolbars' own `.board-toolbar-filters`, `.tickets-toolbar-filters` and `.planning-toolbar-filters` rules, unchanged.
  - Tier and composition: container, unchanged.
  - Classes: none added.
  - Shared defaults: `FilterSortMenu` stays the phone's menu on Tickets and Planning, and the Board keeps its row at every width.
  - Tests: extends `web/tests/BoardToolbar.test.js`, `web/tests/TicketsMainWindow.test.js` and `web/tests/PlanningMainWindow.test.js`; peripheral.
- Modify: `web/src/composables/usePlanningView.js` (`menus`): the inline `epicMenu`, `epicCodes`, `epicGone` and the `useEpics` import go.
  - Events and docs: the `@returns` text about the Epic menu's epics goes; `menus` lists the five menus `buildMenus` makes. The `filters.epic` key and `DEFAULT_FILTERS` stay.
  - Storage: `PREFERENCES.planningView` unchanged; a saved `epic` list still restores.
  - Shared defaults: the callers of `menus` are `PlanningToolbar.vue` (its loop) and `useFilterSortMenu(usePlanningView())`, which now adds Epic itself.
  - Tests: the Epic cases of `web/tests/usePlanningView.test.js` move to `useEpicFilter.test.js`; the menu-order case there now lists five keys; core.
- Modify: `web/src/composables/useFilterSortMenu.js` (`useFilterSortMenu`): reads `useEpicFilter(() => filters.epic)` and appends its menu to the page's menus in `count`, `items` and `pick`.
  - Reuse: the existing `menus.value.map` row shape, so Epic is one more menu in the list. That shape copies `prio`, `handle` and `nobody` onto a submenu row and neither `type` nor `pinned`, so the Epic submenu has a checkbox, code and title per epic with no glyph and No epic last in the order `useEpicFilter` gives; `FilterSortMenu.vue` stays as it is, with no `#type` slot, because a glyph would also appear in the Type submenu.
  - Events and docs: the `view` param type is unchanged; the JSDoc says the Epic menu is added after the page's menus.
  - Shared defaults: callers `TicketsToolbar.vue` and `PlanningToolbar.vue` pass views whose `filters` have `epic` (Task 3 and `DEFAULT_FILTERS` of `usePlanningView`).
  - Tests: extends `web/tests/useFilterSortMenu.test.js`; core.
- Test: `web/tests/useEpicFilter.test.js`, `web/tests/EpicFilter.test.js`, `web/tests/useTicketView.test.js`: the rules, the options and the shared menu.
- Layers: web only. The server, the API, the CLI and the MCP tools are unchanged: the filter runs in the browser over the loaded tickets (`useBoard.js`), and `diskette list` filters with its own query terms.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-4, AC-5, AC-25 | VP-1, VP-2 | Task 2, Task 3, Task 4, Task 6, `web/tests/useEpicFilter.test.js`, `web/tests/BoardToolbar.test.js` |
| US-2 | AC-6, AC-7 | VP-3 | Task 3, Task 6, `web/tests/TicketsMainWindow.test.js` |
| US-3 | AC-2, AC-8, AC-9, AC-10 | VP-4 | Task 5, `web/tests/PlanningMainWindow.test.js`, `web/tests/usePlanningView.test.js` |
| US-4 | AC-11, AC-12, AC-13 | VP-1, VP-5 | Task 1, Task 2, `web/tests/useTicketView.test.js`, `web/tests/useEpicFilter.test.js` |
| US-5 | AC-14, AC-15, AC-16, AC-26 | VP-6, VP-6b | Task 4, `web/tests/EpicFilter.test.js` |
| US-6 | AC-17, AC-18 | VP-7 | Task 5, `web/tests/useFilterSortMenu.test.js` |
| US-7 | AC-19, AC-20 | VP-8 | Task 3, `web/tests/useBoardViewRestore.test.js`, `web/tests/useTicketsView.test.js` |
| US-8 | AC-21, AC-22 | VP-9 | Task 3, `web/tests/useFilterUrl.test.js` |
| US-9 | AC-23 | VP-10 | Task 6, the User Testing Guide |
| US-10 | AC-24 | VP-1, VP-10 | Task 2, the User Testing Guide |

## Phase 1: The epic filter data

The rule that selects tickets with no epic, the options builder, and the `epic` key on the Board and Tickets pages. It ships alone: the filters work and the Board's address can hold `epic` keys, and no page shows a new menu.

### Task 1: matchesFilters reads No epic

**Kind:** core (every page's filter runs through it)
**Breaking cases:** `NONE` alone passes a non-epic ticket with no `parent`, fails an epic ticket (which has no parent) and fails a ticket whose parent is an epic (targets using `matchesOrNone`, which would pass the epic ticket); an empty `epic` list filters nothing (targets the `length` guard).

**Files:**

- Modify: `web/src/composables/useTicketView.js`
- Test: `web/tests/useTicketView.test.js` (new)

**Interfaces:**

- Consumes: `matchesFilters(ticket, filters)` and `NONE` from `useTicketView()`; `NONE`; a private `matchesEpic(chosen, ticket)`.
- Produces: `matchesFilters` with `filters.epic` accepting `NONE`.

- [x] **Step 1: Write the failing test** in `web/tests/useTicketView.test.js`, a new file with `const { matchesFilters, NONE } = useTicketView()`:
  - `it('passes a ticket whose parent is chosen')`: `{ parent: 'E-1' }` with `{ epic: ['E-1'] }` is true, with `{ epic: ['E-2'] }` false.
  - `it('passes a non-epic ticket with no parent when No epic is chosen')`: `{ type: 'task' }` with `{ epic: [NONE] }` is true; `{ type: 'task', parent: 'E-1' }` with `{ epic: [NONE] }` is false.
  - `it('does not pass an epic ticket for No epic')`: `{ type: 'epic' }` with `{ epic: [NONE] }` is false.
  - `it('passes both groups when No epic and an epic are chosen')`: `{ type: 'task' }` and `{ type: 'task', parent: 'E-1' }` pass `{ epic: [NONE, 'E-1'] }`; `{ type: 'task', parent: 'E-2' }` fails it.
  - `it('filters nothing with no epic chosen')`: `{ epic: [] }` passes `{}` and `{ parent: 'E-1' }`.
- [x] **Step 2: Run it, watch it fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/useTicketView.test.js`; the No epic case fails with `expected false to be true`.
- [x] **Step 3: Implement.** In `matchesFilters`, change the `epic` line to `if (f.epic?.length && !matchesEpic(f.epic, t)) return false;` and add the private `matchesEpic` above it; add the sentence to the JSDoc. Mirrors the `assignee` line.
- [x] **Step 4: Run it, watch it pass:** the same command, then `npx vitest run tests/usePlanningFilter.test.js tests/useTicketsView.test.js tests/useBoardViewEpics.test.js`. Break the line again to see the No epic case fail, then restore it.
- [x] **Step 5: Commit:** `feat(web): let the epic filter select tickets with no epic`.

### Task 2: The Epic menu's options

**Kind:** core (three toolbars and the phone menu share the list)
**Breaking cases:** a chosen code no epic has appears by its code and not as a row with a title (targets the gone-code branch); a project with no epic and no choice returns no options, and adds no "No epics" option, since `DropMenu` draws that row from `noDataText` only while it has no items (targets an option row that arrows could focus, and a pinned No epic that would hide the row); an epic filed while the composable is live joins the options (targets a snapshot instead of a computed).

**Files:**

- Create: `web/src/composables/useEpicFilter.js`
- Test: `web/tests/useEpicFilter.test.js` (new)

**Interfaces:**

- Consumes: `useEpics()` returning `{ epics: ComputedRef<{ code: string, title: string }[]> }`; `useTicketView()` returning `{ NONE }`.
- Produces: `useEpicFilter(chosen)`, where `chosen` is a ref or getter of a list of codes, returning `{ menu }`, a computed holding `key` (`'epic'`), `label` (`'Epic'`) and `options` (a list of `MenuOption`).

- [x] **Step 1: Write the failing tests.** In `web/tests/useEpicFilter.test.js`, loading fresh modules as `usePlanningView.test.js` does (`vi.resetModules()`, `useMeta().meta.value = { dir, columns }`, `useBoard().tickets.value = [...]`), with epics `E-1` (title "Title one", column `done`, a resolved column) and `E-2` ("Title two"):
  - `it('lists the open epics, then the resolved ones, each as code and title, then the pinned No epic')`: options equal `[{ value: 'E-2', label: 'E-2 Title two', type: 'epic' }, { value: 'E-1', label: 'E-1 Title one', type: 'epic' }, { value: NONE, label: 'No epic', pinned: true }]`.
  - `it('lists a chosen code no epic has by its code')`: chosen `['E-9']` gives `{ value: 'E-9', label: 'E-9' }` after the epics and before No epic, with no "No epics" option; with no epic at all, chosen `['E-9']` lists the gone code and No epic.
  - `it('lists nothing when there is no epic and no chosen code')`: options equal `[]`, with no "No epics" option; and `it('keeps No epic listed while it is chosen')`: with no epic and chosen `[NONE]`, options equal `[{ value: NONE, label: 'No epic', pinned: true }]`.
  - `it('names the menu Epic with the key epic')`: `menu.value.key` is `'epic'`, `label` is `'Epic'`.
  - `it('follows the tickets')`: set the tickets with no epic, read the options, then push an epic; the options now list it.
  - `it('reads a getter and a ref for the chosen codes')`.
  
- [x] **Step 2: Run them, watch them fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/useEpicFilter.test.js`; it fails to import `useEpicFilter.js`.
- [x] **Step 3: Implement.**
  - `useEpicFilter.js`: `const { epics } = useEpics()`; `const { NONE } = useTicketView()`; `menu` is a computed of `{ key: 'epic', label: 'Epic', options }` where the options are `epics.value` mapped to `{ value: t.code, label: \`${t.code} ${t.title}\`, type: 'epic' }`, then the chosen codes (read with `toValue(chosen)`) that no epic has, mapped to `{ value: v, label: v }`, then, when any of those is listed or `NONE` is chosen, `{ value: NONE, label: 'No epic', pinned: true }`. Skip a chosen `NONE` among the gone codes. Mirror `useFilterMenus.js` for the `MenuOption` typedef. JSDoc with `@param` and `@returns`.
- [x] **Step 4: Run them, watch them pass:** the same command. Remove the gone-code branch, watch its case fail, restore it.
- [x] **Step 5: Commit:** `feat(web): build the Epic filter menu's options`.

### Task 3: The epic filter on the Board and the Tickets page

**Kind:** core (restore, save, Clear, the count and the address all read these keys)
**Breaking cases:** a saved view with `"epic":"E-1"` (a string) keeps `[]` and still restores `type` (targets the per-key validity check); `clear` on the Tickets page empties `epic` (targets a loop over `MENU_KEYS`); an address with `epic[0]=none` sets `NONE` and the one the board writes reads back the same (targets the `NONE` text mapping in `useFilterQuery`).

**Files:**

- Modify: `web/src/composables/useBoardView.js`, `web/src/composables/useTicketsView.js`
- Test: `web/tests/useBoardViewRestore.test.js`, `web/tests/useBoardFilters.test.js`, `web/tests/useFilterUrl.test.js`, `web/tests/useTicketsView.test.js`

**Interfaces:**

- Consumes: `useBoardView()` returning `{ filters, DEFAULT_FILTERS, ... }`; `useTicketsView()` returning `{ filters, anyMenuFilter, clear, rows, ... }`; `useFilterQuery(keys, none)`.
- Produces: `filters.epic: string[]` on both views, in `DEFAULT_FILTERS` of the Board and `FILTER_KEYS` of the Tickets page.

- [x] **Step 1: Write the failing tests**, each in the file's own `load` style:
  - `useBoardViewRestore.test.js`: `it('restores a saved epic filter')` (storage `{"filters":{"epic":["E-1"]}}` gives `['E-1']`); `it('keeps [] for an epic filter it cannot read and still reads the others')` (`{"filters":{"epic":"E-1","type":["bug"]}}` gives `epic` `[]` and `type` `['bug']`).
  - `useBoardFilters.test.js`: `it('counts an epic as a filter')`: `filters.epic = ['E-1']` makes `anyMenuFilter` true and `filtering` true, `count` reads "1 of N tickets", and `clear()` empties it.
  - `useFilterUrl.test.js`: `it('writes the chosen epics to the address')` (`filters.epic = ['E-1', NONE]` gives `epic[0]=E-1&epic[1]=none`); `it('reads epic keys from the address')`.
  - `useTicketsView.test.js`: `it('restores a saved epic filter and keeps [] for what it cannot read')`; `it('narrows the rows to the tickets of a chosen epic')`; `it('narrows the rows to the tickets with no epic')`; `it('clear empties the epic filter with the others')`; `it('counts the epic filter as a menu filter')` (`anyMenuFilter` true).
- [x] **Step 2: Run them, watch them fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/useBoardViewRestore.test.js tests/useBoardFilters.test.js tests/useFilterUrl.test.js tests/useTicketsView.test.js`; each new case fails on `filters.epic` being `undefined`.
- [x] **Step 3: Implement.** `useBoardView.js`: `DEFAULT_FILTERS = { type: [], priority: [], assignee: [], label: [], epic: [] }` and the JSDoc types. `useTicketsView.js`: add `epic: []` to `filters`, a `FILTER_KEYS` constant after `MENU_KEYS`, read by `restore`, `anyMenuFilter` and `clear`; update the `filters` type in the `@returns`. Leave `menuKeys`, `buildMenus` and `MENU_KEYS` as they are.
- [x] **Step 4: Run them, watch them pass:** the same command, then the whole suite: `npx vitest run`. Replace `FILTER_KEYS` with `MENU_KEYS` in `clear`, watch its case fail, restore.
- [x] **Step 5: Commit:** `feat(web): keep an epic filter on the board and the tickets page`.

### Testing

- [x] **Unit** · `web/tests/useTicketView.test.js`, `web/tests/useEpicFilter.test.js`, `web/tests/useBoardViewRestore.test.js`, `web/tests/useBoardFilters.test.js`, `web/tests/useFilterUrl.test.js`, `web/tests/useTicketsView.test.js`.
- [ ] **Feature** · N/A: the web suite has no feature layer; the Manual drives the real board.
- [x] **Verification** · Spec VP-1 and the read half of VP-9 hold.

##### Manual *(covers VP-1, VP-9)*

1. Build the branch: `cd /Users/lioneil/Code/lioneil/diskette && make build`.
2. Make the scratch project of the User Testing Guide's Setup (steps 2 and 3) and run `$D serve --port 7799` in the foreground.
3. Open `http://127.0.0.1:7799/board?epic[0]=ABC-0001` at 1440 px. Expect the lanes to show only "Cart totals" and "Coupon rounding off by one cent", and the count to read "2 of 5 tickets".
4. Open `http://127.0.0.1:7799/board?epic[0]=none`. Expect "Bump the Go toolchain" alone.
5. Open `http://127.0.0.1:7799/board` and expect all five tickets, then `http://127.0.0.1:7799/planning` and `http://127.0.0.1:7799/tickets` and expect them as before, with no new menu.
6. Stop the server with Ctrl+C.

## Phase 2: The Epic menu on the pages

`EpicFilter`, Planning's switch to it with the phone's Epic submenu, and the Board's and Tickets page's menus. The shared mockup is approved in the dropdown menu ticket. Task 4 builds the component and nothing draws it yet, Task 5 swaps Planning's menu for it and adds the phone submenu, and Task 6 adds it to the Board and the Tickets page.

### Task 4: The EpicFilter component

**Kind:** core (every page's Epic menu is this component)
**Breaking cases:** a query that matches no epic still lists No epic (targets the search filter dropping the clearing row); a pick of a gone code's row toggles it out of the model (targets a row with no title); the disabled flag disables the button and the menu cannot open (targets a `disabled` not passed through); Select all ticks the listed epics and never No epic (targets No epic losing `pinned`, which would let Select all tick it); a project with no epic shows the "No epics" row alone (targets `noDataText` not passed, or a No epic option that always lists).

**Files:**

- Create: `web/src/components/epics/EpicFilter.vue`
- Test: `web/tests/EpicFilter.test.js` (new)

**Interfaces:**

- Consumes: `FilterPopover` props `text`, `options`, `disabled`, `searchable`, `searchAriaLabel`, `noDataText` and its `v-model`; the Select all row, the pinned order and "No matches" that `useDropMenuSearch.js` builds for a searchable checkbox menu (No epic, the pinned row, goes under Select all while `useEpicFilter` keeps it last in its options); the checkbox rows of `DropMenuRow.vue`; the empty row `DropMenu.vue` draws from `noDataText` while `items` is empty; `useEpicFilter(chosen)` returning `{ menu }`.
- Produces: `EpicFilter` with `v-model: string[]` and `disabled: boolean`.

- [x] **Step 1: Write the failing tests** in `web/tests/EpicFilter.test.js`, mounting as `FilterPopover.test.js` does (a `matchMedia` stub, a mounted app, the button clicked, the panel in `document.body`), after seeding the epics `E-1` (resolved) and `E-2` through `useBoard`:
  - `it('draws Epic on its button, with the count of the chosen epics')`.
  - `it('lists Select all, No epic, then the epics, each row starting with a checkbox')`: the panel's `[role="menuitemcheckbox"]` texts are `Select all`, `No epic`, `E-2 Title two`, `E-1 Title one` (a separator sits after No epic); every row's first element is a `Checkbox`, the two epic rows then hold a `.type-glyph-epic` and the others none, and no row ends in a check mark.
  - `it('updates the model when a row is picked')`.
  - `it('shows a search field named Search epics')`: `input[aria-label="Search epics"]` is in the panel, has focus and has the placeholder `Search epics`.
  - `it('narrows the rows by code or title, ignoring case')`: type `TWO` and only `E-2 Title two` and `No epic` remain.
  - `it('keeps No epic under a query that matches nothing')`: the rows are No epic, a separator, then the `.drop-menu-empty` row "No matches", with no Select all.
  - `it('picks nothing when Enter is pressed in the empty field')`: the model stays empty; after typing `two`, Enter picks `E-2`.
  - `it('disables the button and opens no menu when disabled')`.
  - `it('shows the dimmed No epics row alone when there is no epic')`: the one row reads `No epics` with `aria-disabled="true"`, and there is no `No epic` row and no Select all.
  - `it('lists Select all first and ticks every listed epic, leaving No epic')`: after the pick the model holds `E-2` and `E-1` and not `NONE`; with the query `two` it holds `E-2` only.
- [x] **Step 2: Run it, watch it fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/EpicFilter.test.js`; it fails to import `EpicFilter.vue`.
- [x] **Step 3: Implement.** `EpicFilter.vue` with the block order script, template, style (no style block): spread `makeDisabledProps()`; `const model = defineModel({ type: Array, required: true })`; `const { menu } = useEpicFilter(model)`; the template is one `FilterPopover` with `v-model="model"`, `:text="menu.label"`, `:options="menu.options"`, `searchable`, `search-aria-label="Search epics"`, `no-data-text="No epics"` and `:disabled="disabled"`. Mirrors `FilterPopover.vue`'s macros and JSDoc.
- [x] **Step 4: Run it, watch it pass:** the same command; remove `searchable` and see the field cases fail, restore it; remove `pinned` from No epic in `useEpicFilter.js` and see the Select all case fail, restore it.
- [x] **Step 5: Commit:** `feat(web): add the shared Epic filter menu`.

### Task 5: Planning's Epic menu and the phone's Epic submenu

**Kind:** core (Planning's menu is replaced and the phone menu changes on two pages)
**Breaking cases:** Planning's `menus` lists five keys and no `epic`, while the desktop toolbar still shows an Epic button (targets the old inline menu left in place or the button dropped); the phone menu's Epic row on Tickets and on Planning toggles `filters.epic` and counts in the badge (targets a pick routed to the sort); a project with no epic has an Epic submenu of one dimmed "No epics" row that a pick ignores, with no phantom No epic (targets a pinned row that always lists, and a pick on the empty row that reaches the sort); a saved Planning view with `epic: ['E-1']` still filters the rows after the swap (targets the restore).

**Files:**

- Modify: `web/src/composables/usePlanningView.js`, `web/src/composables/useFilterSortMenu.js`, `web/src/components/planning/PlanningToolbar.vue`
- Test: `web/tests/usePlanningView.test.js`, `web/tests/useFilterSortMenu.test.js`, `web/tests/PlanningMainWindow.test.js`

**Interfaces:**

- Consumes: `useEpicFilter(chosen)`; `useFilterSortMenu(view)` with `view.filters`, `view.menus`; `EpicFilter`.
- Produces: `usePlanningView().menus` with five entries; `useFilterSortMenu(view).items` with `menu:epic` after the page's menus and its picks keyed `epic` and the value.

- [x] **Step 1: Write the failing tests.**
  - `usePlanningView.test.js`: change the menu-order case to expect `['type', 'priority', 'assignee', 'label', 'column']`, and delete the Epic menu cases that moved to `useEpicFilter.test.js` (the options, `noDataText`, the gone code); keep the `clear` and restore cases.
  - `useFilterSortMenu.test.js`: update the first case to expect `menu:epic` after the page's menus and before the separator; add `it('lists the epics with No epic last in its submenu')` (rows `epic:E-2`, `epic:E-1`, then the No epic row keyed `epic:${NONE}`, each `menuitemcheckbox`, with no `type` and no `pinned` on a row), `it('toggles an epic and counts it')` (`pick('epic:E-1')` sets `filters.epic` to `['E-1']` and `count` is 1), `it('picks No epic')`, `it('gives an Epic menu with no options one dimmed No epics row that a pick ignores')`, and `it('clears the epic with Clear filters')`; add the same list and pick cases for `useTicketsView()` with Epic after Column.
  - `PlanningMainWindow.test.js`: `it('draws one Epic button after Column, and a pick narrows the rows')`.
- [x] **Step 2: Run them, watch them fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/usePlanningView.test.js tests/useFilterSortMenu.test.js tests/PlanningMainWindow.test.js`; the menu-order case fails with six keys, and the new submenu cases fail on a missing `epic:` row for Tickets.
- [x] **Step 3: Implement.**
  - `usePlanningView.js`: delete `epicCodes`, `epicGone`, `epicMenu` and the `useEpics` import; `menus` returns the `buildMenus` result alone; fix the JSDoc.
  - `useFilterSortMenu.js`: `const { menu: epicFilter } = useEpicFilter(() => filters.epic)`; `const all = computed(() => [...menus.value, epicFilter.value])`; `count`, `items` and `pick` read `all` in place of `menus`; fix the JSDoc.
  - `PlanningToolbar.vue`: import `EpicFilter` and draw `EpicFilter` with `v-model` on `filters.epic` and `disabled` passed through, after the `FilterPopover` loop, inside `.planning-toolbar-filters`.
- [x] **Step 4: Run them, watch them pass:** the same command, then `npx vitest run`. Search `web/src` for `epicMenu` and find nothing.
- [x] **Step 5: Commit:** `feat(web): use the shared Epic menu on the Planning page and the phone menu`.

### Task 6: The Epic menu on the Board and the Tickets page

**Kind:** peripheral (two toolbars draw a tested component; the unit cases cover the wiring and the Manual covers the look)
**Breaking cases:** the Tickets page's Epic button is disabled while no ticket is listed, with the page's other menus (targets a `disabled` not passed); the Board's button shows while the board hides epic cards and still lists the epics (targets the menu reading the board's lanes in place of `useEpics`).

**Files:**

- Modify: `web/src/components/board/BoardToolbar.vue`, `web/src/components/tickets/TicketsToolbar.vue`
- Test: `web/tests/BoardToolbar.test.js`, `web/tests/TicketsMainWindow.test.js`

**Interfaces:**

- Consumes: `EpicFilter`; `filters.epic` of `useBoardView()` and `useTicketsView()`.
- Produces: the Board's and Tickets page's Epic button.

- [x] **Step 1: Write the failing tests.**
  - `BoardToolbar.test.js`: `it('narrows the board to the tickets of every listed epic after Select all, leaving out a ticket with no epic')`; `it('draws the Epic menu after Label and before Clear')` (the buttons in the filter row read Type, Priority, Assignee, Label, Epic, and Clear follows when a filter is chosen); `it('lists the epics while the board hides epic cards, and a pick narrows the board')`.
  - `TicketsMainWindow.test.js`: `it('draws the Epic menu after Column')`; `it('disables the Epic button while no ticket is listed')`; `it('narrows the table to a chosen epic's tickets')`.
- [x] **Step 2: Run them, watch them fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/BoardToolbar.test.js tests/TicketsMainWindow.test.js`; each fails on the missing Epic button.
- [x] **Step 3: Implement.** In each toolbar import `EpicFilter` and draw it after the `FilterPopover` loop, inside the scrolling filter `Flex`: with `v-model` on `filters.epic` on both, and `disabled` bound to `!canFilter` on the Tickets page. The Board's `filters` comes from its existing `useBoardView()` call; the Tickets page's from `useTicketsView()`.
- [x] **Step 4: Run them, watch them pass:** the same command, then the whole suite `npx vitest run`, then `npm run lint` in `web/`.
- [x] **Step 5: Commit:** `feat(web): add the Epic menu to the Board and Tickets pages`.

### Testing

- [x] **Unit** · `web/tests/EpicFilter.test.js`, `web/tests/usePlanningView.test.js`, `web/tests/useFilterSortMenu.test.js`, `web/tests/PlanningMainWindow.test.js`, `web/tests/BoardToolbar.test.js`, `web/tests/TicketsMainWindow.test.js`.
- [ ] **Feature** · N/A: the web suite has no feature layer; the Manual drives the real board.
- [x] **Verification** · Spec VP-2 to VP-6b, VP-7, VP-8, VP-10 and VP-11, and the write half of VP-9, hold. VP-10's read-only viewer half needs a second device and is Walkthrough step 14, for the user.

##### Manual *(covers VP-2 to VP-11)*

1. Build the branch: `cd /Users/lioneil/Code/lioneil/diskette && make build`.
2. Make the scratch project of the User Testing Guide's Setup and run `$D serve --port 7799` in the foreground.
3. Open `http://127.0.0.1:7799/board` at 1440 px. Expect an Epic button after Label. Open it: expect Select all, "No epic", a separator, then "ABC-0001 Checkout" and "ABC-0002 Onboarding", each row starting with a checkbox and each epic row continuing with the epic glyph, with no check mark at the end.
4. Pick "ABC-0001 Checkout". Expect the badge 1, the lanes holding "Cart totals" and "Coupon rounding off by one cent", the count "2 of 5 tickets", and the address `?epic[0]=ABC-0001`.
5. Pick "No epic" as well. Expect "Bump the Go toolchain" to join, and the address to hold `epic[1]=none`.
6. Click Clear. Expect all five tickets, the badge gone and the address with no `epic` key. Reload after picking an epic again: expect it still chosen.
7. Open `http://127.0.0.1:7799/tickets` and `http://127.0.0.1:7799/planning`: pick an epic on each, expect the narrowed rows, reload, expect it kept, click Clear.
8. Resize to 390 px on `/planning` and `/tickets`: open Filter and sort, expect Epic after the other menus, its submenu with a checkbox row per epic by code and title with no glyph, then No epic, a pick toggling an epic and the badge counting it. On `/board` at 390 px expect the Epic menu as a bottom sheet.
9. Open the Epic menu and activate Select all, its first row. Expect both epics ticked, No epic unticked, the four tickets with a parent in the lanes and "Bump the Go toolchain" gone, and the row reading Deselect all. Activate it again to clear. Then type `onb`: expect "ABC-0002 Onboarding" and "No epic". Type `zzz`: expect "No epic", a separator and the dim "No matches" row, with no Select all. Clear the field and press Enter: nothing is picked.
10. In a second terminal run `$D new "Payments" --type epic` in the scratch project: open the Epic menu again with no reload and expect "ABC-0008 Payments".
11. For each page check hover, focus (Tab to Epic, Enter, Escape), an open menu and the dark theme, at 1440 px and 390 px, with no sideways page scroll.
12. Stop the server with Ctrl+C.

## User Testing Guide

*Rehearsed 2026-12-05: driven once, 9 steps corrected and re-driven.*
*Needs you: Walkthrough step 14 (a second device on your network, for the read-only viewer).*

### Setup

1. Build the branch with the web:

   ```
   cd /Users/lioneil/Code/lioneil/diskette
   make build
   ```
2. Make a scratch project (never the source repo):

   ```
   rm -rf /tmp/epic-filter-guide
   mkdir /tmp/epic-filter-guide
   cd /tmp/epic-filter-guide
   git init -q
   D=/Users/lioneil/Code/lioneil/diskette/diskette
   $D init --key ABC --name Epics
   $D new "Checkout" --type epic
   $D new "Onboarding" --type epic
   $D new "Cart totals" --parent ABC-0001
   $D new "Coupon rounding off by one cent" --type bug --parent ABC-0001
   $D new "Welcome email" --parent ABC-0002
   $D new "Bump the Go toolchain" --type task
   $D new "Print receipts" --parent ABC-0002
   $D sprint new "Sprint 1"
   ```

3. Resolve one epic so the menu shows an open and a resolved epic. An epic follows its tickets, so move its two tickets first:

   ```
   $D move ABC-0005 done
   $D move ABC-0007 done
   $D move ABC-0002 done
   ```

4. Run the server in the foreground (Ctrl+C stops it) and open `http://127.0.0.1:7799/board` in Chrome at a window 1440 px wide:

   ```
   $D serve --port 7799
   ```
5. Needs you (only for Walkthrough step 14): a second device on the same network, such as a phone.

### Walkthrough *(covers VP-1 to VP-11)*

1. US-1: on the Board, find the Epic button after Label. Open it. Expect Select all, "No epic", a separator, then "ABC-0001 Checkout" and "ABC-0002 Onboarding" (resolved), each row starting with a checkbox and each epic row continuing with the epic glyph, with no check mark at the end. The Board hides epic cards, and the menu still lists them.
2. US-1: pick "ABC-0001 Checkout". Expect the badge 1 on the button, only "Cart totals" and "Coupon rounding off by one cent" in the lanes, the count "2 of 5 tickets", and `epic[0]=ABC-0001` in the address.
3. US-4: also pick "No epic". Expect "Bump the Go toolchain" to join the lanes. Uncheck "ABC-0001 Checkout": expect "Bump the Go toolchain" alone.
4. US-5: uncheck "No epic", then activate Select all, the first row. Expect both epics ticked, No epic unticked, the four tickets with an epic in the lanes and "Bump the Go toolchain" gone, and the row reading Deselect all; activate it again to clear. Then type `onb` in the search field. Expect "ABC-0002 Onboarding" and "No epic". Type `zzz`: expect "No epic", a separator and the dim "No matches" row, with no Select all. Clear the field and press Enter: nothing is picked. Press Escape: the menu closes and the focus is on the Epic button.
5. US-7: click Clear. Expect all five tickets and the badge gone. Pick "ABC-0001 Checkout" and reload: expect it still chosen.
6. US-8: open `http://127.0.0.1:7799/board?epic[0]=ABC-0002`. Expect "Welcome email" and "Print receipts" and the Epic badge 1. Open `http://127.0.0.1:7799/board?epic[0]=none`: expect "Bump the Go toolchain" alone.
7. US-2: open `http://127.0.0.1:7799/tickets`. Expect the Epic button after Column. Pick "ABC-0001 Checkout": the table narrows to two rows; click Clear; reload with an epic picked and expect it kept.
8. US-3: open `http://127.0.0.1:7799/planning`. Expect the Epic button after Column with the same rows and glyphs as the Board's, and the epic you picked narrowing the list. Check the saved choice: pick an epic, reload, expect it kept.
9. US-6: narrow the window to 390 px on `/planning`. Open Filter and sort and choose Epic. Expect its submenu with both epics by code and title, with no glyph, then No epic, and no search field or Select all; pick one and expect the badge to count it. Repeat on `/tickets`. Choose Clear filters and expect Epic emptied.
10. US-1 at 390 px: on `/board` open Epic. Expect a bottom sheet with the search field at its top.
11. US-10: leave the Epic menu closed. In a second terminal run:

   ```
   cd /tmp/epic-filter-guide
   D=/Users/lioneil/Code/lioneil/diskette/diskette
   $D new "Payments" --type epic
   ```

   Open the Epic menu: expect "ABC-0008 Payments" with no reload.
12. States: on each page, Tab to the Epic button (the last menu before Clear) and press Enter, Down, Space and Escape; move the mouse over a row; repeat in the dark theme and at 390 px. Expect a visible focus ring and hover tint, readable text and no sideways page scroll.
13. US-4 with no epics: stop the server and make an empty project:

   ```
   rm -rf /tmp/epic-filter-empty
   mkdir /tmp/epic-filter-empty
   cd /tmp/epic-filter-empty
   git init -q
   D=/Users/lioneil/Code/lioneil/diskette/diskette
   $D init --key ABC --name Empty
   $D new "A task" --type task
   $D sprint new "Sprint 1"
   $D serve --port 7799
   ```

   Open the Epic menu on the Board. Expect one dimmed row "No epics" with no "No epic" row and no Select all. Press Enter on it, then click it: nothing is picked. At 390 px on `/planning` and `/tickets`, open Filter and sort and choose Epic: expect one dimmed "No epics" row, and a click picks nothing.
14. Needs you, read-only viewer (US-9): stop the server and run this in the foreground:

   ```
   cd /tmp/epic-filter-guide
   D=/Users/lioneil/Code/lioneil/diskette/diskette
   $D serve --host 0.0.0.0 --port 7799
   ```

   On the second device open the board's address on your network, from the warning the server prints when it starts, with `/board` at the end. Expect the read-only badge, the Epic button, and the menu narrowing the board to an epic's tickets.

### Cleanup

1. Stop the server with Ctrl+C.
2. Remove the scratch projects:

   ```
   rm -rf /tmp/epic-filter-guide /tmp/epic-filter-empty
   ```
