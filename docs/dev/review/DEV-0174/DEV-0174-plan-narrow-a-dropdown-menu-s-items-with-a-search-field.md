# Narrow a dropdown menu's items with a search field

**Goal:** A `DropMenu` with `searchable` shows a search field that narrows its items as the user types, and the assignee and epic menus of the drawer and the New ticket modal, and the Assignee, Label and Sprint filter menus of the Board, Tickets and Planning toolbars, turn it on. A checkbox menu with the field also opens with a Select all row that ticks every item the query leaves listed.

**Architecture:** `useDropMenu` holds the query and narrows the list it already builds as `view`, so every index it hands out stays an index into the narrowed list. `useDropMenu` also adds a Select all row and a separator to the top of a searchable checkbox menu and emits `pickAll`, which `FilterPopover` applies to its model. `DropMenu` draws the field above an inner list with role `menu` only when `searchable` is set. The props `searchable` and `searchAriaLabel` come from a new `makeSearchableProps` factory that `DropMenu`, `FilterPopover`, `FieldChip` and `SelectField` spread. The item builders mark the rows that clear a value as `pinned`, and the filter menu definitions name each searchable menu.

**Tech stack:** Vue 3 `<script setup>`, Vitest with happy-dom (`npm test` in `web/`), ESLint with the local rules, Stylelint, Prettier, cspell and vue-tsc (`npm run lint` in `web/`), the Gesso tokens in `web/src/styles/`.

**Spec:** `/Users/lioneil/Code/lioneil/diskette/docs/dev/in-progress/DEV-0174/DEV-0174-spec-narrow-a-dropdown-menu-s-items-with-a-search-field.md`. **Mockup (awaiting the user's approval):** `/Users/lioneil/Code/lioneil/diskette/docs/dev/in-progress/DEV-0174/mockup/index.html`; its `menus.js` is the reference for the keys and the Select all row.

## Global constraints

- Branch `feature/DEV-0174-dropdown-menu-search` in `/Users/lioneil/Code/lioneil/diskette`. Commits are Conventional Commits subjects only, with no trailer and no AI attribution of any kind, and name no ticket code, phase, task or spec in source, tests or commit messages of source changes.
- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` before writing code; `docs/wiki/coding/` is an installed copy and is never edited.
- Props come from the factories in `web/src/props/` where one declares them. A key a factory declares is never written again after the spread.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`; `makeLayoutProps` defaults `gap` to 12 px.
- Never add a class, a lint suppression or a rule exception only to make lint pass. Search each new class name in `web/src` before using it; `local/no-shared-class` gives `drop-menu-search`, `drop-menu-list`, `drop-menu-body` and `drop-menu-searchable` to `DropMenu` as the component with the longest kebab-case name that starts them.
- Every `defineProps` key has a JSDoc comment, every `defineEmits` a call-signature `@type`, every composable and helper `@param` and `@returns`.
- When a shared default or signature changes, update every caller that spelled out the old value and check every caller that relied on it.
- A claim that the code already does something cites the file and function; a claim about a library is proven by running it with the pinned version.
- A native input inside the row's `Button` breaks the HTML content model for buttons; the `Checkbox` in a row is display only (`aria-hidden`, `inert`, `tabindex` -1, no pointer events), as the user accepted. Radio rows keep their check mark; the body editor's task lists are out of scope.
- No em dash or en dash in code, comments, strings or commit messages.
- UI copy, exactly: "No matches"; the announcements "No matches", "1 match", "N matches"; the Select all labels "Select all" and "Deselect all" with the counts "1 match" and "N matches"; the field names "Search assignees", "Search epics", "Search labels", "Search sprints".
- Visible changes in the mockup, once the user approves it: the search field above the list of the listed menus, the "No matches" row, the Select all row, a native checkbox at the start of every checkbox row in the app (the filter menus, the phone Filter and sort submenus, Planning's Done last, the Tickets phone menu's Show archived) in place of the end check mark, the clearing rows right under Select all, and the field under the grabber of the phone sheet. Any other visible difference is a regression, including any change to a menu that does not set `searchable`.
- Before hand-off, check in a real browser: hover, focus, an open menu, the dark theme and 390 px, for the searchable menus and for each checkbox row the sweep changes (the phone submenus, Done last, Show archived). happy-dom lays nothing out.
- Any server runs in the foreground and is stopped before the agent finishes.

## Code grounding

- Create: `web/src/props/makeSearchableProps.js`: the `searchable` and `searchAriaLabel` props.
  - Props: it is the factory. It declares `searchable: { type: Boolean, default: false }` and `searchAriaLabel: { type: String, default: '' }` in a `searchableProps` object and returns `applyDefaults(searchableProps, defaults)`. It is a concept that `DropMenu`, `FilterPopover`, `FieldChip` and `SelectField` share, and that DEV-0206's `EpicFilter` passes on, so a factory is required.
  - Reuse: `web/src/props/makeHintProps.js` (`makeHintProps`) is the closest: one concept, `usePropDefaults().applyDefaults`, a JSDoc on each key and on the exported function.
  - Tier and composition: a props factory, no component.
  - Events and docs: JSDoc on both keys; `@param` and `@returns` on `makeSearchableProps`.
  - Shared defaults: new, so no caller spelled out an old value.
  - Tests: new `web/tests/makeSearchableProps.test.js`, shaped like `web/tests/makeHintProps.test.js`; peripheral.
  - Layers: web only.
- Modify: `web/src/composables/useDropMenu.js` (`useDropMenu`, `view`, `show`, `close`, `keydown`, `pick`, `hoverItem`): the field's keys and the hand-off to `useDropMenuSearch`.
  - Reuse: the narrowed list is a second computed after `view`, read by `useItems` (`itemRows`) and by `pick`, `hoverItem`, `rowIndex` and `itemOf`, which already read `view.value`. The announcement mirrors `useBoardFilterAnnouncement.js` (`ANNOUNCE_DELAY = 500`, `announce` from `useAnnounce`); the query, narrowing, Select all row and announcement live in the new `useDropMenuSearch` so that `useDropMenu` keeps one concern, the open state, placement, keys and submenus; the field's keys stay in `useDropMenu` because they share the roving focus.
  - Composable state: per instance. `query` is a `ref` made in `useDropMenuSearch`, which `useDropMenu` calls in the component's setup, so its watcher stops with the component; the timer is released in the `onScopeDispose` of `useDropMenuSearch`. No module-level state, as for the rest of `useDropMenu`.
  - Events and docs: `MenuItem` gains `pinned`; the `props` `@param` gains `searchable?: boolean`; the signature gains an optional sixth parameter `onPickAll: (keys: string[], checked: boolean) => void`; `MenuItem` also gains `bulk?: boolean` and `note?: string`, and `checked` may be `'mixed'`; the `@returns` gains `query: Ref<string>` and `hasNoMatches: ComputedRef<boolean>`; each added helper has a comment, and the file's top comment gains one paragraph on the field.
  - Shared defaults: the signature gains `onPickAll` as a trailing optional parameter after `subPanel`, and `props.searchable` is optional, so a caller that passes no `searchable` (`web/tests/useDropMenu.test.js` `setup`; `DropMenu.vue` passes `(keys, checked) => emit('pickAll', keys, checked)`) behaves as today. `triggerKeydown` reads `props.items`, never the narrowed list.
  - Tests: extends `web/tests/useDropMenu.test.js`; core (every searchable menu reads it).
  - Layers: web only.
- Create: `web/src/composables/useDropMenuSearch.js` (`useDropMenuSearch`): the query, the narrowing, the Select all row with `pickAll`, `hasNoMatches` and the match announcement.
  - Reuse: it takes the pieces of `useDropMenu` that the search used (`listed`, `sub`, `isOpen`) as arguments and returns `view`, so `useItems` and every index read in `useDropMenu` are unchanged; the announcement mirrors `useBoardFilterAnnouncement.js` (`ANNOUNCE_DELAY = 500`, `announce` from `useAnnounce`).
  - Composable state: per instance; the watcher on `query` is made in the caller's setup and the timer is released with `onScopeDispose`; no module-level state.
  - Events and docs: `@param` and `@returns` on `useDropMenuSearch` and on the module's `tidy` helper, a comment on each private helper, booleans named `hasQuery`, `hasNoMatches` and `isAllTicked`.
  - Tests: new `web/tests/useDropMenuSearch.test.js` for the guards that belong to it, with the existing cases kept in `web/tests/useDropMenu.test.js`; core.
  - Layers: web only.
- Create: `web/src/components/containers/DropMenuList.vue`: the element that holds a menu's rows, written as its own file because the `no-littering` rule rejects an inline component.
  - Props: `scrolls` (Boolean) says whether the rows are drawn in their own scrolling list with role `menu`, and `ariaLabel` names that list. It spreads no factory, since no factory holds a prop with this meaning and it draws neither `searchable` nor `searchAriaLabel`.
  - Reuse: `Flex` for the list element; `DropMenu.vue` is its only caller and passes `:scrolls="searchable"`.
  - Tier and composition: a container; a slot for the rows; with `scrolls` off it draws the slot and no element, so a menu that is not searchable has the markup it always had.
  - Classes: `drop-menu-list`, searched in `web/src` with no other hit.
  - Events and docs: JSDoc on both props and a component comment.
  - Tests: new `web/tests/DropMenuList.test.js`; peripheral.
  - Layers: web only.
- Modify: `web/src/components/containers/DropMenu.vue` (`defineProps`, the template of the main panel, the scoped style): the field, the inner list and "No matches".
  - Props: spreads `...makeSearchableProps()` beside `makeItemsProps`; passes `props` to `useDropMenu`, which reads `searchable`. Both new props are documented by the factory.
  - Reuse: `SearchInput` (`web/src/components/controls/SearchInput.vue`) at `size="small"`, `clearable`, `:shortcut="false"`, as `SearchHeaderField.vue` passes `:shortcut="false"` and `clearable`; the dim row is `DropMenuRow` with the `drop-menu-empty` class that the `noDataText` row has today (`<DropMenuRow v-if="!items.length" ... class="drop-menu-empty">`); the grabber is `SheetGrabber`.
  - Tier and composition: container, unchanged; it gains `SearchInput` (atom) beside `Sheet`, `Flex`, `DropMenuRow` and `SheetGrabber`. No native element is added.
  - Classes: `drop-menu-searchable` (the panel), `drop-menu-body`, `drop-menu-search` (the field's root) and `drop-menu-list` (the inner list), each searched in `web/src` with no hit; all belong to `DropMenu`. `.drop-menu-searchable` is a flex column with `overflow: hidden`; `.drop-menu-list` has `min-height: 0` and `overflow-y: auto`; `.drop-menu-search` has the panel's 5 px gutter as margin; the phone rules of `.drop-menu.drop-menu-phone` apply unchanged, and the phone panel's `padding` still wraps the field.
  - Events and docs: `defineEmits` gains `pickAll` and its `@type` gains `(e: 'pickAll', keys: string[], checked: boolean): void`; the comment above `defineProps` gains a paragraph on `searchable`, the "No matches" row and the Select all row.
  - Shared defaults: every `DropMenu` caller leaves `searchable` off and renders as today; the markup change applies only when it is set.
  - Tests: extends `web/tests/DropMenu.test.js`; peripheral (markup and attributes).
  - Layers: web only.
- Create: `web/src/components/controls/Checkbox.vue`: the native checkbox control.
  - Props: spreads `...makeControlProps()` (`label`, `errorMessages`, `hideDetails`, `hint`, `disabled`), as `Switch.vue` does, and declares one own prop, `indeterminate` (Boolean, default `false`; Vuetify's name), which no factory declares. `v-model` is `defineModel({ type: Boolean, default: false })`.
  - Reuse: `Switch.vue` is the closest: `useSplitAttrs` (class and style to the root, other attributes to the input), `useControlHint`, `useErrorMessages`, `useControlDetails`, `useDescribedBy`, `ControlHint`, `ControlErrorMessages`. `ControlSelection.vue` is not reused: its input is hidden at `opacity: 0` behind a drawn visual, and this control shows the browser's own box. A new control is needed because no checkbox exists in `web/src/components/controls/`.
  - Tier and composition: molecule: a root `label` around the native `input`, the label text and the details line from the atoms above; the root is the `label` element a form control uses (`ControlSelection.vue` also uses one).
  - Classes: `checkbox`, `checkbox-input`, `checkbox-details`, each searched in `web/src` with no hit as a whole word; they belong to `Checkbox` by its name. The input has `accent-color: var(--accent)`, 14 px, and `cursor: pointer`.
  - Events and docs: no own event; `update:modelValue` through `defineModel`; JSDoc on `indeterminate` and a component comment as `Switch.vue` has. The input's `indeterminate` DOM property is set by binding `:indeterminate`, which Vue sets as a property, so no template ref or `watchEffect` is needed.
  - Tests: new `web/tests/Checkbox.test.js`; peripheral (a control built on a native element).
  - Layers: web only.
- Modify: `web/src/components/containers/DropMenuRow.vue`: draws `Checkbox` first for a `menuitemcheckbox` row, the end tick for a radio row only, and `row.note` after the label.
  - Props: no new prop; `row` gains `note` and `bulk` in its JSDoc list. The `aria-checked` binding already passes `row.checked`, so `'mixed'` renders as the string. The box gets `:model-value="row.checked === true"`, `:indeterminate="row.checked === 'mixed'"`, `hide-details`, `aria-hidden="true"`, `inert` and `tabindex="-1"`; it takes `Checkbox`'s shared control props and passes none through.
  - Reuse: `Checkbox` from this ticket; the end tick branch (`<Flex v-else-if="role !== 'menuitem'" ... class="drop-menu-row-tick">`) narrows to `role === 'menuitemradio'`.
  - Tier and composition: molecule, gaining `Checkbox` beside `Avatar`, `Badge`, `StatusDot` and `Button`.
  - Classes: `drop-menu-row-box` (a `pointer-events: none` wrapper rule, if the `Checkbox` root needs one) and `drop-menu-row-note`, each searched in `web/src` with no hit; both belong to `DropMenuRow` through the `drop-menu-row` prefix.
  - Shared defaults: every row whose role is `menuitemcheckbox`, from any caller, now draws the box and no end tick. The callers are the `DropMenu` default role (`role` prop, `menuitemcheckbox`), `useFilterSortMenu.js` (the submenu rows, `role: 'menuitemcheckbox'`), `usePlanningView.js` (`sortItems`, the `done-last` row), `useTicketsView.js` (`extraItems`, the `archived` row) and every `FilterPopover`. Radio rows (`role: 'menuitemradio'`) and action rows keep their look. A menu that mixes radio and checkbox rows, as the Planning sort menu does, shows the box on the checkbox row only.
  - Tests: extends `web/tests/DropMenu.test.js` and `web/tests/SortControl.test.js`, and adds `web/tests/FilterSortMenu.test.js` (no test file exists for it today); peripheral.
  - Layers: web only.
- Modify: `web/src/components/board/FilterPopover.vue`: spreads the factory, passes both props to `DropMenu`, and handles `pickAll`.
  - Props: `...makeSearchableProps()` beside `makeDisabledProps()`; passes `:searchable="searchable"` and `:search-aria-label="searchAriaLabel"` to `DropMenu`. This pass-through is the interface DEV-0206's `EpicFilter` builds on. It also adds `@pick-all="pickAll"` from `useFilterMenu`; Select all needs no prop, since it is on for every searchable checkbox menu.
  - Reuse: `FilterPopover` already passes `:no-data-text="noDataText"` to `DropMenu`; the new props go on the same line group. `options` gains `pinned?: boolean` in its type.
  - Tests: extends `web/tests/FilterPopover.test.js`; peripheral.
  - Layers: web only.
- Modify: `web/src/components/ticket/FieldChip.vue`: spreads the factory and passes both props to its `DropMenu`.
  - Props: `...makeSearchableProps()`; passes them in the `<DropMenu v-else-if="items && !to">` branch, as it passes `itemTitle` and `itemValue`. The chip draws no field on its own; a chip with no `items` ignores both.
  - Tests: extends `web/tests/FieldChip.test.js`; peripheral.
- Modify: `web/src/components/controls/SelectField.vue`: spreads the factory and passes both props to its `DropMenu`.
  - Props: `...makeSearchableProps()` beside `makeControlProps()` and `makeItemsProps`; passes `:searchable` and `:search-aria-label`. `SelectField` is a form control, and the field narrows its menu only; the closed button keeps the arrow stepping.
  - Tests: extends `web/tests/SelectField.test.js`; peripheral.
- Modify: `web/src/composables/useFieldMenus.js` (`assigneeItems`, `epicItems`): the Unassigned and No epic rows gain `pinned: true`.
- Modify: `web/src/composables/useTicketBreadcrumbs.js` (the epic crumb's items, the `OPEN` row built as `Open ${t.parent}`): the Open row gains `pinned: true`, so it stays listed under any query.
  - Reuse: the rows are the existing literals `{ key: '', label: 'Unassigned', nobody: true }` and `{ key: '', label: 'No epic' }`; `mark` copies every key, so `pinned` survives.
  - Shared defaults: callers `useNewTicketModal.js` (`menus.assignee`, `parentItems`), `useTicketFields.js` (`menus.assignee`), `useTicketBreadcrumbs.js` (`menus.epic`) and `useTicketContextMenu.js` (the assignee submenu, which maps items to its own shape and ignores `pinned`) all receive the extra key and none reads it except `useDropMenu`. `sprintItems` is unchanged: no sprint menu of this ticket is searchable.
  - Tests: extends `web/tests/useFieldMenus.test.js`; core (the data every field menu reads).
- Modify: `web/src/composables/useFilterMenus.js` (`buildMenus` builders `assignee`, `label`, `sprint`) and `web/src/composables/useFilterMenu.js` (`useFilterMenu`): the Unassigned and No sprint options gain `pinned: true`, the three menus gain `searchable: true` and `searchAriaLabel`, and each item copies `pinned`.
  - Reuse: `useFilterMenu` returns `pickAll(values, on)` beside `pick` (the union or the removal on `selection`, as `pick` toggles one value), and already maps each option field to an item (`handle`, `nobody`, `prio`, `type`); `pinned: o.pinned` joins them. `FilterMenu` and `MenuOption` typedefs gain `searchable?`, `searchAriaLabel?` and `pinned?`.
  - Shared defaults: callers `useBoardFilters.js`, `usePlanningView.js` and `useTicketsView.js` pass `buildMenus` results straight to the toolbars; `useFilterSortMenu.js` (the phone Filter and sort menu) builds its submenu rows from `m.options` field by field and ignores the new keys, so its submenus get no field and no pinned behaviour. The Planning page's own `epicMenu` object in `usePlanningView.js` is unchanged.
  - Tests: extends `web/tests/useFilterMenus.test.js` and `web/tests/useFilterMenu.test.js`; core.
- Modify: `web/src/components/board/BoardToolbar.vue`, `web/src/components/tickets/TicketsToolbar.vue` and `web/src/components/planning/PlanningToolbar.vue` (the `FilterPopover` loops): pass `:searchable="m.searchable"` and `:search-aria-label="m.searchAriaLabel"`.
  - Reuse: each loop already passes `:no-data-text="m.noDataText"`; the new bindings follow it.
  - Tests: extends `web/tests/BoardToolbar.test.js`; no test file exists for the Tickets and Planning toolbars, so they are covered by the User Testing Guide; peripheral.
- Modify: `web/src/components/ticket/TicketMeta.vue` (the assignee `FieldChip`) and `web/src/components/ticket/TicketBreadcrumbs.vue` (the epic `FieldChip`): add `searchable` and the names "Search assignees" and "Search epics".
  - Shared defaults: the chips keep `:items="canWrite ? menus.assignee : null"` and `epicItems`, so a viewer gets a read-only chip and no menu.
  - Tests: extends `web/tests/TicketMeta.test.js` and `web/tests/TicketBreadcrumbs.test.js`; peripheral.
- Modify: `web/src/components/board/NewTicketModal.vue` (`rows`, the `SelectField` in the loop): the assignee and parent entries gain `search` text and the `SelectField` gets `:searchable="!!s.search"` and `:search-aria-label="s.search"`.
  - Reuse: the `rows` entries already carry `field` and `label`; `search` is a third key read by the same loop.
  - Tests: extends `web/tests/NewTicketModal.test.js`; peripheral.
- Storage: no browser storage key; the open menu holds the query, which is cleared on close.
- Icons: the field's magnifier and clear icon are `SearchInput`'s own (`IconSearch`, `IconX`); no new icon.
- Layers: web only. The server (`internal/`), the API, the CLI and the MCP tools are unchanged: `assigneeItems`, `epicItems` and `buildMenus` build the lists in the browser from `meta.team`, the loaded tickets and the sprints, and `diskette list` keeps its own query terms.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 | VP-1 | Task 1, Task 7, `web/tests/makeSearchableProps.test.js`, `web/tests/DropMenu.test.js` |
| US-2 | AC-2, AC-3 | VP-1, VP-2 | Task 3, Task 6, `web/tests/useDropMenu.test.js` |
| US-3 | AC-4, AC-5 | VP-1 | Task 3, `web/tests/useDropMenu.test.js` |
| US-4 | AC-6, AC-7 | VP-1 | Task 3, Task 7, Task 9, `web/tests/useDropMenu.test.js`, `web/tests/DropMenu.test.js` |
| US-5 | AC-8, AC-9, AC-10, AC-21, AC-29 | VP-2 | Task 6, `web/tests/useDropMenu.test.js` |
| US-6 | AC-11, AC-12 | VP-2 | Task 3, Task 6, `web/tests/useDropMenu.test.js` |
| US-7 | AC-13 | VP-1 | Task 3, `web/tests/useDropMenu.test.js` |
| US-8 | AC-14, AC-15 | VP-3 | Task 3, Task 7, `web/tests/useDropMenu.test.js`, `web/tests/DropMenu.test.js` |
| US-9 | AC-16, AC-17 | VP-4 | Task 9, Task 10, `web/tests/useFilterMenus.test.js`, `web/tests/TicketMeta.test.js`, `web/tests/NewTicketModal.test.js` |
| US-10 | AC-18 | VP-4 | Task 8, `web/tests/FilterPopover.test.js` |
| US-11 | AC-19 | VP-5 | Phase 1 mockup, Task 7, the Manual in Phase 2 |
| US-12 | AC-20 | VP-6 | Task 10, `web/tests/BoardToolbar.test.js`, `web/tests/TicketMeta.test.js` |
| US-13 | AC-22, AC-23, AC-24, AC-25, AC-26, AC-27, AC-28, AC-33, AC-34 | VP-7 | Task 4, Task 5, Task 8, `web/tests/useDropMenu.test.js`, `web/tests/DropMenu.test.js`, `web/tests/useFilterMenu.test.js`, `web/tests/FilterPopover.test.js` |
| US-14 | AC-31, AC-32, AC-35 | VP-9 | Task 5, Task 10, `web/tests/DropMenu.test.js`, `web/tests/FilterSortMenu.test.js`, `web/tests/SortControl.test.js` |
| US-15 | AC-30 | VP-8 | Task 2, `web/tests/Checkbox.test.js` |

## Phase 1: Mockup

Done: the mockup at `/Users/lioneil/Code/lioneil/diskette/docs/dev/in-progress/DEV-0174/mockup/index.html`, approved by the user on 2026-12-05 with its Rows control set to "Checkbox". It shows the assignee menu and the epic filter menu with no query, with a query and with a query that matches nothing, at 1440 px and 390 px and in both themes, with the Select all row, the checkbox rows and the clearing row under Select all. Its `menus.js` (`menuKeys` and the `data-bulk` row) is the reference for the keys and for the Select all states; `styles/` holds the sizes.

### Testing

- [x] **Unit** · N/A: a static mockup.
- [x] **Feature** · N/A: a static mockup.
- [x] **Verification** · The user approved the mockup on 2026-12-05, with checkbox rows.

##### Manual

N/A: the user reviewed the mockup in the browser.

## Phase 2: The field in DropMenu

`makeSearchableProps`, the narrowing and keys in `useDropMenu`, the field in `DropMenu`, and the pass-through in `FilterPopover`, `FieldChip` and `SelectField`. It ships alone: no caller turns `searchable` on yet, so every menu looks and behaves as today and the unit suite proves the field.

### Task 1: The makeSearchableProps factory

**Kind:** peripheral (a declaration of two props, as `makeHintProps` is)
**Breaking cases:** `searchAriaLabel` takes a default by name and `searchable` stays `false` when only the label is given (targets a default written over the wrong key); two calls return separate objects (targets a shared mutable default).

**Files:**

- Create: `web/src/props/makeSearchableProps.js`
- Test: `web/tests/makeSearchableProps.test.js`

**Interfaces:**

- Consumes: `usePropDefaults().applyDefaults(props, defaults)`.
- Produces: `makeSearchableProps(defaults?: { searchable?: boolean, searchAriaLabel?: string })` returning `{ searchable, searchAriaLabel }` options to spread into `defineProps`.

- [x] **Step 1: Write the failing test** in `web/tests/makeSearchableProps.test.js`, as `makeHintProps.test.js` is written: `it('declares searchable and searchAriaLabel')` (keys, `Boolean` with `false`, `String` with `''`), `it('takes a default by name')` (`makeSearchableProps({ searchAriaLabel: 'Search epics' }).searchAriaLabel.default` is `'Search epics'` and `searchable.default` is `false`), `it('returns a fresh object each call')`.
- [x] **Step 2: Run it, watch it fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/makeSearchableProps.test.js`; it fails to import `@/props/makeSearchableProps.js`.
- [x] **Step 3: Implement** `web/src/props/makeSearchableProps.js` as `makeHintProps.js` is written, with the JSDoc of both keys ("Whether the menu shows a search field above its list." and "The search field's accessible name, such as `Search assignees`.") and of the function.
- [x] **Step 4: Run it, watch it pass:** the same command, then `npm run lint:js` and `npm run lint:types`.
- [x] **Step 5: Commit.** `feat(web): add a props factory for a searchable menu`

### Task 2: The Checkbox control

**Kind:** peripheral (a control built on a native element)
**Breaking cases:** `indeterminate` set after mount changes the input's DOM property and clearing it resets it (targets a property read once at mount); a click on the input updates `v-model` and does not clear `indeterminate` by itself in the DOM only (targets the property and the prop drifting apart); `disabled` disables the input (targets a prop not bound).

**Files:**

- Create: `web/src/components/controls/Checkbox.vue`
- Test: `web/tests/Checkbox.test.js`

**Interfaces:**

- Consumes: `makeControlProps()`, `useSplitAttrs`, `useControlHint`, `useErrorMessages`, `useControlDetails`, `useDescribedBy`, as `Switch.vue` does.
- Produces: `Checkbox` with `v-model` (Boolean), `indeterminate` (Boolean, default `false`), and the control props `label`, `hint`, `errorMessages`, `hideDetails`, `disabled`.

- [x] **Step 1: Write the failing tests** in `web/tests/Checkbox.test.js`, mounted as `web/tests/ControlAtoms.test.js` mounts controls: `it('draws a native checkbox input')` (`input[type="checkbox"]`, visible: no `opacity: 0` class on it), `it('follows v-model')` (clicking toggles `modelValue` through `onUpdate:modelValue`), `it('sets the indeterminate property from the prop')` (property `true`, then `false` after the prop clears, updated after mount), `it('draws its label and hint')`, `it('disables the input')`, `it('sends other attributes to the input and class to the root')`.
- [x] **Step 2: Run them, watch them fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/Checkbox.test.js`; fails to import `@/components/controls/Checkbox.vue`.
- [x] **Step 3: Implement** `Checkbox.vue` as `Switch.vue` is written (see Code grounding), with `:indeterminate` bound on the input.
- [x] **Step 4: Run them, watch them pass:** the same command, then `npm run lint`.
- [x] **Step 5: Commit.** `feat(web): add a native checkbox control`

### Task 3: Narrowing in useDropMenu

**Kind:** core (every searchable menu reads this list)
**Breaking cases:** a query that matches only a pinned row's label does not show "No matches" (targets `noMatches` counting a pinned row that is only kept for being pinned); a heading whose items all drop is removed while a heading with one match stays, and a separator between two dropped groups does not double (targets the heading and separator passes); `pick(i)` after narrowing picks the item at index `i` of the narrowed list (targets an index read from `props.items`); a `searchable: false` menu with a query set is not narrowed (targets the opt-in guard); a pause shorter than 500 ms between two keystrokes announces once (targets a timer not cleared on each change).

**Files:**

- Modify: `web/src/composables/useDropMenu.js`
- Test: `web/tests/useDropMenu.test.js`

**Interfaces:**

- Consumes: `view` (the items, or on a phone with a submenu open, a back row and the submenu's items), `useItems`, `useAnnounce().announce`.
- Produces: `useDropMenu(props, onPick, panel, onStep, subPanel)` with optional `props.searchable`, returning also `query: Ref<string>` and `noMatches: ComputedRef<boolean>`; `MenuItem.pinned?: boolean`; `view` and `itemRows` read the narrowed list.

- [x] **Step 1: Write the failing tests** in `web/tests/useDropMenu.test.js`, extending `setup` to take `searchable` into `props`:
  - `it('narrows by label, ignoring case and the spaces around the query')`: items Alice, Bob, Carol, query `' AL '`; `itemRows` titles are `['Alice']`.
  - `it('does not narrow a menu that is not searchable')`: the same query with `searchable: false` lists all three.
  - `it('keeps a heading only while an item under it matches')`: `[heading H1, Alice, heading H2, Bob]`, query `bo`; rows are `[H2, Bob]`.
  - `it('leaves no separator first, last or doubled')`: `[Alice, separator, Bob, separator, separator, Carol, separator]` with query `a` shows Alice, Carol and the separators only between them, one at most.
  - `it('keeps pinned rows under any query')`: `[Alice, Bob, { key: '', label: 'Unassigned', pinned: true }]`, query `zzz`; rows are `[Unassigned]` and `noMatches` is true.
  - `it('does not call it no matches when only a pinned label matches')`: query `una`; `noMatches` is false.
  - `it('is not no matches for an empty query or a menu with no items')`.
  - `it('picks the item at the narrowed index')`: query `bo`, `menu.pick(0)` calls `onPick('bob')`.
  - `it('clears the query when the menu closes and when it opens')`.
  - `it('narrows again when the items change while open')`: set `props.items` to a longer list with a query held; the rows follow.
  - `it('announces the number of matches 500 ms after typing pauses')`, with fake timers: query `a` then `al` 300 ms apart announces once, after 500 ms from the last, `1 match`; `zzz` announces `No matches`; `a` over three matches announces `3 matches`; emptying the query announces nothing.
- [x] **Step 2: Run them, watch them fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/useDropMenu.test.js`; the first fails with `menu.query` undefined.
- [x] **Step 3: Implement** in `web/src/composables/useDropMenu.js`:
  - `query = ref('')` and `needle = computed(() => query.value.trim().toLowerCase())`.
  - Rename the existing `view` computed to `listed` and add `view = computed(...)` that returns `listed.value` unless `props.searchable && needle.value`, and otherwise applies the three passes of the spec's Design (keep matching or pinned plain items; keep a heading with a kept row before the next heading; drop leading, trailing and repeated separators). A helper `holds(item)` reads `String(item[props.itemTitle] ?? '').toLowerCase().includes(needle.value)`.
  - `noMatches = computed(() => !!props.searchable && !!needle.value && props.items.length > 0 && !view.value.some((it) => !it.separator && !it.heading && holds(it)))`.
  - `show()` and `close()` set `query.value = ''` (before `isOpen` flips in `close`).
  - The announcement: a `watch(query, ...)` that clears the timer, and when `needle.value` is set and the menu is open starts a 500 ms timeout (`const ANNOUNCE_DELAY = 500;` beside `OPEN_DELAY`) that calls `announce` with the count of plain items in `view` for which `holds` is true: `No matches`, `1 match` or `${n} matches`; clear the timer in `close` and `onScopeDispose`.
  - Mirror `useBoardFilterAnnouncement.js` for the delay and phrasing shape; update the `@param`, `@returns` and `MenuItem` JSDoc and the top comment.
  - Return `query` and `noMatches`.
- [x] **Step 4: Run them, watch them pass:** the same command. Then break each guard once (the `searchable` check, the pinned clause of `noMatches`, the separator pass, the timer clear) and watch its test fail, and restore it.
- [x] **Step 5: Commit.** `feat(web): narrow a drop menu's items by a typed query`

### Task 4: Select all in useDropMenu

**Kind:** core (the bulk pick changes what a filter selects)
**Breaking cases:** Select all with a pinned row and a disabled row ticks neither (targets the target filter); under a query it ticks only the listed matches and shows their count (targets targets read from `props.items`); with every target ticked the row reads "Deselect all" and a pick unticks, with some ticked `checked` is `'mixed'` (targets the three-state rule); the pinned rows come right under it and a separator follows them, with no separator doubled when the pinned row was last in the source list (targets the reorder and the second separator pass); the row is not listed in a radio menu, in a menu with no target, with a submenu open, or when the menu is not searchable, and the pinned rows keep their place there (targets each guard); a pick on it calls `onPickAll` once and never `onPick`.

**Files:**

- Modify: `web/src/composables/useDropMenu.js`, `web/src/components/containers/DropMenu.vue`
- Test: `web/tests/useDropMenu.test.js`

**Interfaces:**

- Consumes: the narrowed list from Task 3, `pick(i)`.
- Produces: `useDropMenu(props, onPick, panel, onStep, subPanel, onPickAll)`; at the head of `view`, the row `{ key: 'select-all', label, bulk: true, role: 'menuitemcheckbox', checked: boolean | 'mixed', note? }`, the pinned rows, and a separator; `DropMenu` event `pickAll(keys, checked)`; `MenuItem.bulk` and `MenuItem.note`.

- [x] **Step 1: Write the failing tests** in `web/tests/useDropMenu.test.js` (checkbox role, `searchable`):
  - `it('lists Select all, the pinned rows and a separator first')`: items `[Alice, Bob, separator, Unassigned (pinned)]`; rows are `[Select all, Unassigned, separator, Alice, Bob]`, with no trailing separator left behind.
  - `it('keeps the pinned rows in place for a radio menu')` and `it('lists no Select all for a radio menu, a menu that is not searchable, or one with no ticking target')`.
  - `it('ticks the targets and not a pinned or disabled row')`: `menu.pick(0)` calls `onPickAll` once with the keys of the plain items only and `true`, and `onPick` is not called.
  - `it('reads Deselect all once every target is ticked, and unticks')`: `pick(0)` calls `onPickAll(keys, false)`.
  - `it('is mixed while some targets are ticked')`: `checked` is `'mixed'`, with none `false`, with all `true`.
  - `it('acts on the matches and counts them under a query')`: query `a` over Alice, Carol, Bob; the row's `note` is `2 matches` and `pick(0)` passes their two keys; with one match the note is `1 match`; with no query `note` is undefined.
  - `it('lists no Select all and keeps the pinned rows after No matches when nothing matches')`.
- [x] **Step 2: Run them, watch them fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/useDropMenu.test.js`; the first fails with `raw.bulk` undefined.
- [x] **Step 3: Implement.** In `useDropMenu.js` add `bulked = computed(...)` after the narrowed list: compute `targets` (plain items that are not `pinned`, `disabled` or `submenu`), and when `props.searchable`, `props.role === 'menuitemcheckbox'`, `sub.value < 0` and `targets.length` return `[bulkRow, ...pinnedRows, { separator: true }, ...rest]`, where `pinnedRows` are the narrowed list's pinned items in order and `rest` is the narrowed list without them, its separators cleaned again; otherwise return the narrowed list. `view` is that list, so `itemRows`, `pick`, `hoverItem`, `rowIndex` and `itemOf` read it. `pick(i)`: for `it.bulk`, call `onPickAll(targets.map((t) => t[props.itemValue]), !all)` and refocus the row as `props.keepOpen` does for a pick. In `DropMenu.vue` add `pickAll` to `defineEmits` with its call-signature `@type` and pass `(keys, checked) => emit('pickAll', keys, checked)` as the sixth argument. Update the JSDoc and the top comments.
- [x] **Step 4: Run them, watch them pass:** the same command, then `npm run lint:js`, `npm run lint:rules` and `npm run lint:types`. Break the target filter, the `'mixed'` branch, the reorder and the radio guard once each, watch their tests fail, and restore them.
- [x] **Step 5: Commit.** `feat(web): add a Select all row to a searchable checkbox menu`

### Task 5: Checkbox rows in DropMenuRow

**Kind:** peripheral (markup, attributes and look)
**Breaking cases:** a `menuitemcheckbox` row draws one `input` of type `checkbox`, before the glyph or avatar, with `aria-hidden`, `inert` and `tabindex` -1, and no end tick (targets the template); a `menuitemradio` row draws no input and keeps its tick (targets the role test); the row's `aria-checked` stays `true`, `false` or `mixed` while the box's checked and indeterminate properties follow it (targets a box that drifts from the row); a click on the box area picks the row once (targets pointer events reaching the input); the Select all row shows its note after the label.

**Files:**

- Modify: `web/src/components/containers/DropMenuRow.vue`
- Test: `web/tests/DropMenu.test.js`, `web/tests/SortControl.test.js`, new `web/tests/FilterSortMenu.test.js`

**Interfaces:**

- Consumes: `Checkbox` from Task 2; rows with `role`, `checked` (`true`, `false` or `'mixed'`) and `note` from Task 4.
- Produces: the markup of Code grounding for `DropMenuRow`.

- [x] **Step 1: Write the failing tests:**
  - `DropMenu.test.js`: `it('leads a checkbox row with a display only native box')` (one `input[type="checkbox"]` in the row, first in its content, `aria-hidden="true"`, `inert`, `tabindex="-1"`, `checked` true for a ticked row, no `.drop-menu-row-tick`); `it('keeps the end tick on a radio row and draws no box')`; `it('draws the mixed state as an indeterminate box and aria-checked mixed')`; `it('picks the row once when the box is clicked')`; `it('shows the note after the label')`; `it('draws the box before the avatar')` for a row with `handle`.
  - `SortControl.test.js`: `it('draws the box on Done last and the tick on the radio rows')` for the Planning sort menu.
  - `FilterSortMenu.test.js`: `it('draws a box on each submenu row and on Show archived')`, opening the menu with a filter submenu and an `extraItems` row.
- [x] **Step 2: Run them, watch them fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/DropMenu.test.js tests/SortControl.test.js tests/FilterSortMenu.test.js`; the first fails finding no `input`.
- [x] **Step 3: Implement** in `DropMenuRow.vue` as Code grounding says: `Checkbox` first in `.drop-menu-row-content` when `role === 'menuitemcheckbox'`, the end tick only when `role === 'menuitemradio'`, `row.note` after the label text, the scoped rules for `drop-menu-row-box` and `drop-menu-row-note`. Update the comment above `defineProps`.
- [x] **Step 4: Run them, watch them pass:** the same command, then `npx vitest run` and `npm run lint`, which includes `lint:css` and the local rules.
- [x] **Step 5: Commit.** `feat(web): lead checkbox menu rows with a native checkbox`

### Task 6: The field's keys and focus in useDropMenu

**Kind:** core (focus and key rules every searchable menu depends on)
**Breaking cases:** Enter with a query that matches nothing but a pinned row picks nothing and the menu stays open (targets Enter picking the first listed row, pinned or not); Up on the first row focuses the field and does not wrap to the last row (targets the existing `focusRow(i - 1)` wrap); a letter typed in the field does not jump focus to a row (targets the typeahead branch); a checkbox pick by Enter in the field leaves focus in the field (targets `pick`'s `focusRow` call); a closed radio trigger steps through every item after a query was typed and the menu closed (targets `stepTarget` reading the narrowed list); Enter in the field skips the Select all row and picks the first match (targets Enter taking `rows()[0]`); Enter and Space on a checkbox row keep focus on that row, and Home and End reach the first and last row, Select all included.

**Files:**

- Modify: `web/src/composables/useDropMenu.js`
- Test: `web/tests/useDropMenu.test.js`

**Interfaces:**

- Consumes: `keydown(e)` on the panel, `rows()` (`[role^="menuitem"]` in the panel), `focusRow`, `pick(i)`, `close(restore)`; the field is the `input` inside `.drop-menu-search` in the panel.
- Produces: no new export; `show()` focuses the field of a searchable menu; `keydown` handles the field and Up on the first row.

- [x] **Step 1: Write the failing tests** in `web/tests/useDropMenu.test.js`, with a panel element holding an `input` inside a `.drop-menu-search` element and menu rows (`role="menuitemradio"` or `menuitemcheckbox`), mounted as the existing `show` tests do:
  - `it('focuses the field when a searchable menu opens, even with a checked item')`.
  - `it('moves focus to the first row on Down in the field')` (Select all in a checkbox menu, the first item otherwise), and `it('moves focus to the field on Up from the first row')`; Up from the second row still focuses the first.
  - `it('picks the first matching item on Enter in the field')`: `onPick` receives its key; a radio menu closes and `opener` regains focus; a checkbox menu stays open and focus stays on the input.
  - `it('picks nothing on Enter when only a pinned row is listed')` and `it('skips a disabled first match')`.
  - `it('lets Home, End, Left and Right reach the input')`: no `preventDefault`.
  - `it('does not jump to a row when a letter is typed in the field')`, and `it('stops a typed letter from reaching the window')`.
  - `it('skips Select all on Enter in the field')`: a checkbox menu with the row listed; Enter calls `onPick` with the first item's key and `onPickAll` is not called.
  - `it('keeps focus on a checkbox row after Enter or Space')`, and `it('focuses the first and last row on Home and End from a row')`.
  - `it('closes on Tab from the field')`.
  - `it('steps a closed radio trigger through every item after a query')`: type `al`, close, `triggerKeydown` with ArrowDown steps to the second item of the full list.
- [x] **Step 2: Run them, watch them fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/useDropMenu.test.js`; the first fails because focus is on a row, not the input.
- [x] **Step 3: Implement.** `show()` focuses `panel.value?.querySelector('.drop-menu-search input')` when `props.searchable` and the field exists, and the first or checked row otherwise. `keydown`: at the top, when `e.target` is that input, run a field branch (ArrowDown focuses `rows()[0]` and prevents default; Enter picks the first listed non-disabled plain item that matches and is not the bulk row, or any when the query is empty, by calling `pick` with its index in `view`, and keeps focus in the input for a menu that stays open by passing a `keepFocus` flag to `pick`; Tab falls through to the existing close; any other key returns, with `e.stopPropagation()` for a printable key). In the row branch, ArrowUp on the first row of a searchable menu focuses the field. Skip the typeahead branch for the field. `pick(i, keepFocus = false)` skips its `focusRow` call when `keepFocus` is true; `DropMenu.vue` calls it as `pick(i)` from clicks, unchanged.
- [x] **Step 4: Run them, watch them pass:** the same command, then the whole file and `npx vitest run` for the suite. Break the pinned-only guard and the Up rule once each, watch their tests fail, and restore them.
- [x] **Step 5: Commit.** `feat(web): move focus between a drop menu's search field and its rows`

### Task 7: The field in DropMenu

**Kind:** peripheral (markup, attributes and look)
**Breaking cases:** a menu with `searchable` off has the same single element with role `menu` and no input (targets the template branch); with `searchable` on, the input is not inside the element with role `menu` and the list has the `ariaLabel` (targets a field placed in the list); "No matches" is not a `menuitem` and is not in the arrows' reach (targets the role).

**Files:**

- Modify: `web/src/components/containers/DropMenu.vue`
- Test: `web/tests/DropMenu.test.js`

**Interfaces:**

- Consumes: `useDropMenu` returning `query` and `noMatches`; `makeSearchableProps()`.
- Produces: `DropMenu` props `searchable` and `searchAriaLabel`; markup per the spec's Design.

- [x] **Step 1: Write the failing tests** in `web/tests/DropMenu.test.js`, using its `open(items, { phone, props })` helper:
  - `it('draws no field without searchable')`: no `input` in the body; one `[role="menu"]`.
  - `it('draws a field above the list when searchable')`: an `input` named by `searchAriaLabel`, outside every `[role="menu"]`, before the list in document order; the list has the `aria-label` from `ariaLabel`.
  - `it('focuses the field on open')`.
  - `it('shows No matches, a separator, then the pinned row in a radio menu')` and `it('shows the pinned row, a separator, then No matches in a checkbox menu, with no Select all')`: type `zzz` into the input; the radio list reads `No matches` (no `menuitem` role), a separator, then the pinned row, and the checkbox list reads the pinned row, a separator, then `No matches`.
  - `it('lists only matches after typing')`.
  - `it('puts the grabber before the field on a phone')`.
  - `it('keeps the noDataText row for a menu with no items')`.
  - `it('draws Select all first in a searchable checkbox menu, with the pinned row and a separator after it')`: the first `menuitemcheckbox` reads `Select all` with `aria-checked` `false`, and the second row is the pinned one; with one item ticked `mixed`; with all `true` and the text `Deselect all`; a radio menu draws none.
  - `it('shows the match count after the label under a query')`: query `a` shows `2 matches` in the row.
  - `it('emits pickAll once when Select all is clicked')`: the event carries the unpinned keys and `true`.
- [x] **Step 2: Run them, watch them fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/DropMenu.test.js`; the first searchable case fails finding no `input`.
- [x] **Step 3: Implement.** Spread `makeSearchableProps()` into `defineProps`. In the template, branch the panel on `searchable`: the `Sheet` gets `:role="searchable ? undefined : 'menu'"` and `:aria-label="searchable ? undefined : ariaLabel || undefined"`, the class `drop-menu-searchable`, and an inner `Flex` (`direction="column"`, `gap="none"`, class `drop-menu-body`) holding the grabber (phone), the `SearchInput` (`v-model="query"`, `size="small"`, `clearable`, `:shortcut="false"`, `:aria-label="searchAriaLabel"`, class `drop-menu-search`) and the list `Flex` (class `drop-menu-list`, `role="menu"`, the `ariaLabel`). Move the existing row loop and the `noDataText` row into the list through one shared template fragment, so a menu without `searchable` renders the loop where it is now. Draw "No matches" as a `DropMenuRow` with `:row="{ label: 'No matches' }"`, `title="No matches"`, `role="presentation"`, class `drop-menu-empty` and `v-if="noMatches"`, before the loop. Add the scoped rules from Code grounding. Update the comment above `defineProps`.
- [x] **Step 4: Run them, watch them pass:** the same command, then `npm run lint`, which includes `lint:css` and the local rules (`npm run lint:rules`).
- [x] **Step 5: Commit.** `feat(web): show a search field in a drop menu`

### Task 8: Pass the props through filter menus, chips and selects

**Kind:** peripheral (prop forwarding)
**Breaking cases:** `FilterPopover` with `searchable` and `searchAriaLabel` opens a menu with the field named so, and without them opens none (targets a prop not forwarded); `FieldChip` with `items` forwards both and a chip with `to` or `readOnly` draws no field (targets the wrong template branch); `pickAll` with `on` true adds the values once and keeps those already chosen, and with `on` false removes only those values (targets a replace instead of a union or a removal).

**Files:**

- Modify: `web/src/components/board/FilterPopover.vue`, `web/src/components/ticket/FieldChip.vue`, `web/src/components/controls/SelectField.vue`, `web/src/composables/useFilterMenu.js`
- Test: `web/tests/FilterPopover.test.js`, `web/tests/FieldChip.test.js`, `web/tests/SelectField.test.js`, `web/tests/useFilterMenu.test.js`

**Interfaces:**

- Consumes: `makeSearchableProps()`, `DropMenu`'s two props and its `pickAll` event from Tasks 4 and 7.
- Produces: the same two props on `FilterPopover`, `FieldChip` and `SelectField`; `useFilterMenu(options, selection)` returning also `pickAll(values: string[], on: boolean): void`; `FilterPopover` applying `pickAll` from its `DropMenu`.

- [x] **Step 1: Write the failing tests:** in `FilterPopover.test.js`, `it('shows a named search field when searchable')` (`open({ options, searchable: true, searchAriaLabel: 'Search labels' })`; an input named `Search labels` exists) and `it('shows no field by default')`, and `it('ticks every listed label from Select all and unticks them from Deselect all')` (open a searchable `FilterPopover` over three options, click the Select all row, expect the model to hold all three and the row to read `Deselect all`; type a query, click it, expect only the matches added); in `useFilterMenu.test.js`, `it('adds values on pickAll and keeps the rest')` and `it('removes only the given values')`; in `FieldChip.test.js` and `SelectField.test.js`, the same pair for the menu each opens.
- [x] **Step 2: Run them, watch them fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/FilterPopover.test.js tests/FieldChip.test.js tests/SelectField.test.js`; each searchable case fails finding no input.
- [x] **Step 3: Implement** the spread of `makeSearchableProps()` and the two bindings on the `DropMenu` in each file, with the placement in Code grounding. `FilterPopover`'s `options` type gains `pinned?: boolean`.
- [x] **Step 4: Run them, watch them pass:** the same command, then `npx vitest run`.
- [x] **Step 5: Commit.** `feat(web): pass the search field props through filter menus, chips and selects`

### Testing

- [x] **Unit** · `web/tests/makeSearchableProps.test.js`, `web/tests/useDropMenu.test.js` (narrowing, headings, separators, pinned, no matches, picks, close, change while open, announcement, keys, focus, stepping), `web/tests/DropMenu.test.js` (markup, names, "No matches", grabber order), `web/tests/Checkbox.test.js` (the control), `web/tests/SortControl.test.js` and `web/tests/FilterSortMenu.test.js` (checkbox rows in the sweep menus), `web/tests/FilterPopover.test.js`, `web/tests/FieldChip.test.js`, `web/tests/SelectField.test.js`, `web/tests/useFilterMenu.test.js` (pass-through and `pickAll`); Select all in `useDropMenu.test.js` and `DropMenu.test.js`.
- [x] **Feature** · N/A: the web suite has no feature layer; Phase 3's Manual runs the real board.
- [x] **Verification** · Verified 2026-12-05: `npx vitest run` 214 files, 2200 passed, 0 failed; `npm run lint` and `npm run lint:rules` exit 0; the pinned clause of `noMatches` broken fails "does not call it no matches when only a pinned label matches" and passes again restored; `searchable` appears only in `DropMenu.vue`, `DropMenuList.vue`, `FilterPopover.vue`, `FieldChip.vue` and `SelectField.vue`. Spec VP-1 (AC-1, AC-3, AC-4, AC-5, AC-6, AC-7, AC-13), VP-2 (AC-2, AC-8 to AC-12, AC-21) and VP-3 (AC-14, AC-15) and VP-7 (AC-22 to AC-28, AC-33, AC-34), VP-8 (AC-30) and VP-9 (AC-31, AC-32, AC-35) hold at unit level, and AC-18 of VP-4. AC-29 of VP-2 holds at unit level.

##### Manual *(covers VP-1, VP-2, VP-3, VP-7, VP-8, VP-9)*

1. Run the whole suite and read the totals: `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run`. Expect 0 failed.
2. Run the lint set and read the exit code of each: `npm run lint` and `npm run lint:rules`. Expect exit code 0.
3. Open `web/tests/useDropMenu.test.js`, break the pinned clause of `noMatches` and run `npx vitest run tests/useDropMenu.test.js`. Expect the "does not call it no matches when only a pinned label matches" case to fail; restore the line and run it again.
4. Confirm no caller sets `searchable` yet: `grep -rn "searchable" web/src --include='*.vue'` lists only `DropMenu.vue`, `FilterPopover.vue`, `FieldChip.vue` and `SelectField.vue`.

## Phase 3: Turn the field on

The pinned rows, the searchable filter menu definitions and the callers that set `searchable`. It ships on top of Phase 2 and is the part a person sees.

### Task 9: Pinned rows and searchable filter menus

**Kind:** core (the data every field and filter menu reads)
**Breaking cases:** the Unassigned row of the Assignee filter keeps `pinned` after `useFilterMenu` maps it, and a Label option has none (targets a field dropped by the mapping); the phone Filter and sort submenu rows get no `pinned` and no field (targets `useFilterSortMenu` reading the new keys); `mark` keeps `pinned` on Unassigned and No epic after a pick changes the checked row (targets `mark` rebuilding the item).

**Files:**

- Modify: `web/src/composables/useFieldMenus.js`, `web/src/composables/useFilterMenus.js`, `web/src/composables/useFilterMenu.js`
- Test: `web/tests/useFieldMenus.test.js`, `web/tests/useFilterMenus.test.js`, `web/tests/useFilterMenu.test.js`

**Interfaces:**

- Consumes: `mark(items, current)`, `buildMenus(tickets, filters, keys, options)`, `useFilterMenu(options, selection)`.
- Produces: items and options with `pinned?: boolean`; filter menu definitions with `searchable?: boolean` and `searchAriaLabel?: string`; `MenuItem`'s `pinned` is read by `useDropMenu`.

- [x] **Step 1: Write the failing tests:**
  - `useFieldMenus.test.js`: `it('pins Unassigned')` (`assigneeItems(team, '')` last item has `pinned: true`, no other has), `it('pins No epic')` (`epicItems`), and in the `useTicketBreadcrumbs` tests `it('pins the Open row')`, and `it('keeps the pin when the checked item changes')`.
  - `useFilterMenus.test.js`: `it('makes the Assignee, Label and Sprint menus searchable with their names')` (`searchable` true and `searchAriaLabel` of "Search assignees", "Search labels", "Search sprints"; Type, Priority and Column menus have neither) and `it('pins Unassigned and No sprint')`.
  - `useFilterMenu.test.js`: `it('passes pinned from an option to its item')`.
- [x] **Step 2: Run them, watch them fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/useFieldMenus.test.js tests/useFilterMenus.test.js tests/useFilterMenu.test.js`; the first fails on `pinned` being undefined.
- [x] **Step 3: Implement** the changes named in Code grounding, and update the typedefs and `@returns` text.
- [x] **Step 4: Run them, watch them pass:** the same command, then `npx vitest run tests/useFilterSortMenu.test.js tests/useTicketContextMenu.test.js` to confirm the phone submenu rows and the context menu are unchanged.
- [x] **Step 5: Commit.** `feat(web): mark the rows that clear a value and name the searchable filter menus`

### Task 10: Set the field on in the menus

**Kind:** peripheral (wiring)
**Breaking cases:** a viewer (`can_write` false) gets the field in a filter menu and a read-only drawer chip with no menu (targets a chip that keeps its items); the Type, Priority and Column filter menus and the drawer's sprint chip draw no field (targets `searchable` bound on the wrong loop item); the New ticket modal's Type, Priority, Lane, Sprint and Key selects draw none (targets `!!s.search` for a field without it).

**Files:**

- Modify: `web/src/components/board/BoardToolbar.vue`, `web/src/components/tickets/TicketsToolbar.vue`, `web/src/components/planning/PlanningToolbar.vue`, `web/src/components/ticket/TicketMeta.vue`, `web/src/components/ticket/TicketBreadcrumbs.vue`, `web/src/components/board/NewTicketModal.vue`
- Test: `web/tests/BoardToolbar.test.js`, `web/tests/TicketMeta.test.js`, `web/tests/TicketBreadcrumbs.test.js`, `web/tests/NewTicketModal.test.js`

**Interfaces:**

- Consumes: the menu definitions' `searchable` and `searchAriaLabel` (Task 9) and the props of Task 8.
- Produces: the listed menus draw the field.

- [x] **Step 1: Write the failing tests:**
  - `BoardToolbar.test.js`: `it('opens the Assignee and Label menus with a named search field')` and `it('opens the Type menu with no field')`.
  - `TicketMeta.test.js`: `it('opens the assignee menu with a field named Search assignees')`, and the Priority menu with none; a viewer's chips are plain text.
  - `TicketBreadcrumbs.test.js`: `it('opens the epic menu with a field named Search epics')` and the sprint menu with none.
  - `NewTicketModal.test.js`: `it('gives the Assignee and Epic selects a search field and no other select')`.
- [x] **Step 2: Run them, watch them fail:** `cd /Users/lioneil/Code/lioneil/diskette/web && npx vitest run tests/BoardToolbar.test.js tests/TicketMeta.test.js tests/TicketBreadcrumbs.test.js tests/NewTicketModal.test.js`; each searchable case fails finding no input.
- [x] **Step 3: Implement** the bindings named in Code grounding.
- [x] **Step 4: Run them, watch them pass:** the same command, then `npx vitest run`, `npm run lint` and `npm run lint:rules`.
- [x] **Step 5: Commit.** `feat(web): search the assignee, epic, label and sprint menus`

### Testing

- [x] **Unit** · `web/tests/useFieldMenus.test.js`, `web/tests/useFilterMenus.test.js`, `web/tests/useFilterMenu.test.js` (pinned and searchable data), `web/tests/BoardToolbar.test.js`, `web/tests/TicketMeta.test.js`, `web/tests/TicketBreadcrumbs.test.js`, `web/tests/NewTicketModal.test.js` (wiring).
- [x] **Feature** · N/A: the web suite has no feature layer; the Manual drives the real board.
- [x] **Verification** · Verified 2026-12-05: the User Testing Guide driven in headless Chromium against a scratch project, Walkthrough steps 1 to 15 at 1440 px and 390 px in light and dark, 11 passed as written and 4 corrected in the guide and re-driven, no product defect; the read-only view checked by forcing `can_write` false; `npx vitest run` 2236 passed with 2 failures in tests that also fail on `origin/main` (SearchHeader motion); `npm run lint` and `npm run lint:rules` exit 0. Steps 16 (a real phone) and 17 (a second device) need the user. Spec VP-1 to VP-9 hold, driven in a real browser with the states hover, focus, an open menu, the dark theme and 390 px checked.

##### Manual *(covers VP-1 to VP-9)*

1. Build the branch with the web: `cd /Users/lioneil/Code/lioneil/diskette && make build`.
2. Make the scratch project from the User Testing Guide's Setup and serve it in the foreground on port 7799.
3. Run the Walkthrough at 1440 px, then at 390 px and in the dark theme, and record each expected result as seen.
4. Stop the server with Ctrl+C and remove the scratch project.

## User Testing Guide

*Rehearsed 2026-12-05: driven once, 4 steps corrected and re-driven.*

*Needs you: Walkthrough step 16 (a real phone for the on-screen keyboard) and step 17 (a second device for the read-only viewer), or nothing else.*

### Setup

1. Build the branch with the web:

   ```
   cd /Users/lioneil/Code/lioneil/diskette
   make build
   ```

2. Make a scratch project (never the source repo):

   ```
   rm -rf /tmp/search-menu-guide
   mkdir /tmp/search-menu-guide
   cd /tmp/search-menu-guide
   git init -q
   D=/Users/lioneil/Code/lioneil/diskette/diskette
   $D init --key ABC --name Search
   $D team add alice --name "Alice Ng"
   $D team add bob --name "Bob Lee"
   $D team add carol --name "Carol Diaz"
   $D team add dmitri --name "Dmitri Ivanov"
   $D team add erin --name "Erin Walsh"
   $D sprint new "Alpha"
   $D sprint new "Beta"
   $D new "Checkout" --type epic
   $D new "Search" --type epic
   $D new "Billing" --type epic
   $D new "Cart totals" --label ui --assignee alice --sprint SPRINT-0001
   $D new "Coupon rounding" --type bug --label api --assignee bob --sprint SPRINT-0002
   $D new "Invoice export" --label docs --assignee carol
   $D new "Unowned task" --type task
   $D new "Old idea" --type task
   $D delete ABC-0008 --yes
   ```

3. Serve it in the foreground (Ctrl+C stops it) and open the board in Chrome at a window 1440 px wide:

   ```
   $D serve --port 7799
   ```

   Open http://127.0.0.1:7799/board.

4. Needs you (steps 16 and 17 only): a phone and a second device on your network.

### Walkthrough *(covers VP-1 to VP-9)*

1. US-9 and US-1: on the Board, open the Assignee filter menu. Expect a search field above the list, with the caret in it, named "Search assignees" in the accessibility pane, and, in order, the rows Select all, Unassigned, a separator, alice, bob, carol (the list includes only people who have tickets, shown by handle), each with a native box at its start and no check mark at its end. Open Type and Priority: no field.
2. US-2: type `AL`. Expect Select all with `1 match`, Unassigned, a separator, then alice. Move the pointer over the list and type one more letter: focus stays in the field and the query refines.
3. US-4: type `zzz`. Expect Unassigned, a separator, then a dim "No matches" row, and no Select all. Press Down: focus goes to Unassigned, not to the dim row. In the drawer's Assignee menu the order is "No matches", a separator, then Unassigned.
4. US-5 and US-6: clear the field with the clear button, type `a`, press Down, then Up. Expect focus on Select all, then back in the field. Press Down twice, then Up twice: the same. With the caret in the field press Enter: the first match (not Select all) is ticked, the menu stays open and the query stays. Press Escape: the menu closes and focus is on the Assignee button. Open it again: the field is empty and every person is listed.
5. US-8: type `bo`, pause one second. Expect the announcement "1 match" (DevTools accessibility pane or a screen reader).
6. US-9: open the Label menu (field named "Search labels") and type `d`; expect docs only. Escape.
7. US-13: open the Label menu with no query. Expect a first row `Select all` with an empty native box, then a separator, then api, docs, ui (the Label menu has no clearing row). Click Select all: expect all three boxes ticked, the row reading `Deselect all` with a checked box, the Label button showing 3, and focus on the row. Click it again: all unticked. Tick `docs` alone: the Select all box shows the browser's dash (indeterminate), and the accessibility pane shows `aria-checked` mixed on the row. Click the box itself: the row toggles once, the box takes no focus. Type `i`: expect `Select all` with `2 matches` (api and ui); click it: only those two are added and `docs` keeps its tick. Type `zzz`: expect "No matches" and no Select all row. Open the Assignee filter menu: Select all ticks alice, bob and carol and never Unassigned, which is directly under it (the order is Select all, Unassigned, separator, the people). Press Down from the field: focus is on Select all; press Enter in the field with a query instead: the first match is ticked, not Select all. On a row press Space: the row ticks and focus stays on it; Home and End go to the first and last row; Up on the first row returns to the field.
8. US-14: check the other checkbox rows. At 390 px open the Filter and sort menu on the Tickets page: each filter row opens a submenu whose rows lead with a native box and have no end check mark, and Show archived leads with a box; tick it and expect archived tickets to appear. Open Planning at 390 px and open its Filter and sort menu: the same. At 1440 px open Planning's Sort menu: the Field and Direction rows keep their end check mark, and Done last leads with a box. Click the Done last row and its box area: the row toggles once each click.
9. US-9: open http://127.0.0.1:7799/tickets and open the Sprint menu. Expect a field named "Search sprints", the rows SPRINT-0001 and SPRINT-0002, and No sprint pinned under the query `zzz`. Escape. Open http://127.0.0.1:7799/planning: its Assignee and Label menus have the field, and it has no Sprint menu.
10. US-9 and US-2: open a ticket's drawer from the board. Click the Assignee chip: the field is focused and named "Search assignees"; type `er` and press Enter. Expect the assignee to become erin and the menu to close with focus on the chip.
11. US-9: in the drawer, open the epic crumb (Shift+E). Expect a field named "Search epics" and the rows "Open <epic>" (when the ticket has an epic), ABC-0001 Checkout, ABC-0002 Search, ABC-0003 Billing and No epic. Type `bill`: ABC-0003 Billing and No epic remain. Open the sprint crumb and the Type and Priority chips: no field.
12. US-9: press C to open the New ticket modal. Open Assignee: field with focus; open Epic: field named "Search epics"; Type, Priority, Lane and Sprint have none.
13. US-7: with the Assignee filter menu open, run `$D team add frank --name "Frank Moss"` in another terminal, give frank a ticket with `$D new "Fresh" --assignee frank`, and type `fra` in the field. Expect frank to appear and narrow with the query.
14. US-11: narrow the window to 390 px wide and about 400 px tall (a taller sheet fits the whole list, so nothing scrolls) and open the Assignee filter menu. Expect a bottom sheet with the grabber, then the field, then the list; scroll the list and expect the field to stay in place; expect no sideways page scroll.
15. Check the states at 1440 px and 390 px, in light and dark: hover a row (including a checkbox row), tab to the field (visible focus ring), open each searchable menu and each checkbox menu from step 8, and read the contrast of the field's text and the "No matches" row.
16. Needs you, US-11: open the board on a phone, open the Assignee menu and tap the field. Expect the on-screen keyboard to leave the field and the first matches visible above it.
17. Needs you, US-12 and VP-6: stop the server and run `$D serve --host 0.0.0.0 --port 7799`. On the second device open `http://<this machine's address>:7799/board`. Expect the read-only badge, the Assignee and Label menus with the field, and the drawer's assignee and epic chips as plain text.

### Cleanup

1. Stop the server with Ctrl+C.
2. Remove the scratch project:

   ```
   rm -rf /tmp/search-menu-guide
   ```
