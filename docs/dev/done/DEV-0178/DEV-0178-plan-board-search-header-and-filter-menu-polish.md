# Board search header and filter menu polish

**Goal:** The Board page's search becomes a `SearchHeader` (a magnifier button that turns the whole page header into a search field), the Type filter menu leads its rows with type glyphs, and an empty filter menu shows a dimmed row such as "No labels".

**Architecture:** `SearchHeader` is one organism in `shells/` that draws `SearchHeaderButton` and `SearchHeaderField` (molecules in `controls/`) around a default and an `append` slot, with its state, focus rules and magnifier motion in a per-instance `useSearchHeader` composable. `PageHeader`'s title becomes optional and a new `PageHeaderTitle` draws the heading, so the Board puts its title inside `SearchHeader`. The menus change in `DropMenu` (a `noDataText` row), `useFilterMenu` and `FilterPopover` (the `type` slot), and the menu definitions of `useBoardFilters` and `usePlanningView`.

**Tech stack:** Vue 3 `<script setup>`, Vitest with happy-dom (`npm test` in `web/`), ESLint with the local rules, Stylelint, Prettier, cspell and vue-tsc (`npm run lint` in `web/`), the Gesso tokens in `web/src/styles/`.

**Spec:** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0178/DEV-0178-spec-board-search-header-and-filter-menu-polish.md`. **Mockup (approved 2026-11-20):** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0178/mockup/index.html`; its `<script>` (the `searchHeader` function) is the reference for the motion and the focus rules, and `styles/search-header.css` for the sizes.

## Global constraints

- Branch `feature/DEV-0178-search-header` in `/storage/development/lioneil/diskette`. Commits are Conventional Commits subjects only, with no trailer and no AI attribution of any kind, and name no ticket code, phase, task or spec in source, tests or commit messages of source changes.
- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` before writing code; `docs/wiki/coding/` is an installed copy and is never edited.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`; `makeLayoutProps` defaults `gap` to 12 px.
- Never add a class, a lint suppression or a rule exception only to make lint pass; use the primitive's prop or fix the markup.
- Before adding a component or a class, search its kebab-case name in `web/src`; `local/no-shared-class` gives a class to the component with the longest kebab-case name that equals it or starts it with a hyphen, so `SearchHeader.vue` writes no class starting `search-header-button` or `search-header-field`.
- Props come from the factories in `web/src/props/` where one declares them; names follow Vuetify (`persistentClear`, `click:clear`, `noDataText`).
- Every `defineProps` key has a JSDoc comment, every `defineEmits` a call-signature `@type`, every composable and helper `@param` and `@returns`.
- No em dash or en dash in code, comments, strings or commit messages.
- UI copy, exactly: "Filter by code or title", "Filter by code or title (/)", "Clear search", "No labels", "No types", "No priorities", "No epics", "No items", "No tickets match", "1 ticket matches", "N tickets match".
- Visible changes approved: the search button in place of the field; the full-width search header; its motion; the clear button at the search button's size (36 px, 40 px at phone width, 18 px icon); the one-row search header at 390 px; the type glyphs; the empty menu row. Any other visible difference is a regression.
- Before hand-off, check in a real browser: hover, focus, an open menu, the dark theme and 390 px. happy-dom lays nothing out.
- Any server runs in the foreground and is stopped before the agent finishes.

## Code grounding

- Modify: `web/src/components/containers/DropMenu.vue` (the panel's row loop under `<Flex direction="column" gap="none">`): draw one empty row when `items` is empty.
  - Props: adds `noDataText: { type: String, default: 'No items' }` beside `maxWidth`; `makeItemsProps` is unchanged.
  - Reuse: the row is a `Button unstyled` with `role="menuitem"`, `aria-disabled="true"` and `tabindex="-1"`, as the disabled rows are drawn today; `useDropMenu`'s `rows()` selects `[role^="menuitem"]`, so `show` focuses it through `focusRow(0)` with no change to `useDropMenu.js`.
  - Tier and composition: molecule, unchanged.
  - Classes: `drop-menu-empty`, searched in `web/src` with no hit; owned by `DropMenu`.
  - Events and docs: no new event; the JSDoc comment at the top of the script gains one sentence on the empty row.
  - Shared defaults: every `DropMenu` caller gets "No items" when it passes no items; today none opens empty except the filter menus.
  - Tests: extends `web/tests/DropMenu.test.js`; peripheral.
  - Layers: web only.
- Modify: `web/src/composables/useFilterMenu.js` (`useFilterMenu`): each item carries the option's `type`.
  - Reuse: `DropMenu` draws its `type` slot for a row with `type` (the `<slot v-else-if="row.raw.type" name="type">` line), as `TicketTypeMenu.vue` fills it with `TypeGlyph`.
  - Events and docs: the `@param` and `@returns` types gain `type?: string`.
  - Tests: extends `web/tests/useFilterMenu.test.js`; core (it maps the data every filter menu shows).
- Modify: `web/src/components/board/FilterPopover.vue`: fills the `type` slot with `TypeGlyph` and passes `noDataText` to `DropMenu`.
  - Props: adds `noDataText: { type: String, default: undefined }`, so an omitted text leaves `DropMenu`'s default; the `options` type gains `type?: string`.
  - Reuse: the slot line is `TicketTypeMenu.vue`'s `<template #type="{ item }"><TypeGlyph :ticket-type="item.type" /></template>`.
  - Icons: `TypeGlyph` (`web/src/components/ticket/TypeGlyph.vue`), which draws `IconLightbulb`, `IconSquareCheck`, `IconBug` and `IconZap`.
  - Tests: covered by `web/tests/DropMenu.test.js` and the User Testing Guide; peripheral.
- Modify: `web/src/composables/useBoardFilters.js` (`menus`) and `web/src/composables/usePlanningView.js` (`menus`): Type options carry `type: v`; the Type, Priority and Label menus carry `noDataText` "No types", "No priorities" and "No labels".
  - Events and docs: the `@returns` menu type gains `noDataText?: string` and the option type `type?: string`. `useBoardFilters` also returns `shown` (the number of tickets the lanes show, its existing `shown` computed) for the announcement.
  - Tests: covered by `web/tests/useFilterMenu.test.js` and the User Testing Guide; peripheral.
- Modify: `web/src/components/board/BoardToolbar.vue` and `web/src/components/planning/PlanningToolbar.vue` (the `FilterPopover` loops): pass `:no-data-text="m.noDataText"`.
- Modify: `web/src/components/controls/SearchInput.vue`: `persistentClear` and `click:clear`.
  - Props: adds `persistentClear: { type: Boolean, default: false }` after `clearable`; `makeColorProps` and `makeVariantProps` unchanged.
  - Reuse: the clear `Button` and `useSearchInput`'s `clear` stay; a new `onClear` emits `click:clear` first, then calls `clear`, so a listener can read the text the field held.
  - Classes: at `size="large"` the clear button takes the icon `Button`'s own size (36 px, 40 px at phone width) in place of the 18 px square, through a `.search-input-size-large` rule in `SearchInput.vue`. The command palette's `SearchInput` (`CommandPaletteDialog.vue`, `size="large"`, not `clearable`) draws no clear button, so it is unaffected.
  - Events and docs: `defineEmits(['click:clear'])` with `@type {{ (e: 'click:clear'): void }}`.
  - Shared defaults: the Board's and Planning's fields keep `persistentClear` off and look as today.
  - Tests: extends `web/tests/SearchInput.test.js`; core (the order of the event and the clearing is what `SearchHeaderField` relies on).
- Create: `web/src/components/shells/PageHeaderTitle.vue`: the page's `h1`, with the look `page-header-title` has in `PageHeader.vue` today (22 px, `line-height: 1.1`, no wrap, `var(--text)`, `--fs-title-sm` at 760 px).
  - Tier and composition: an `h1` text element and its slot; allowed in `shells/`.
  - Classes: `page-header-title`, moved from `PageHeader.vue`, which no longer writes it.
  - Tests: `web/tests/PageHeader.test.js`; peripheral.
- Modify: `web/src/components/shells/PageHeader.vue`: `title` becomes `{ type: String, default: '' }`, drawn through `<PageHeaderTitle v-if="title">`.
  - Shared defaults: callers `BoardToolbar.vue` (stops passing `title`) and `PlanningMainWindow.vue` (keeps `title="Planning"`, unchanged).
- Create: `web/src/components/controls/SearchHeaderButton.vue`: the icon button that opens the search header.
  - Props: `label` (String, required), `shortcut` (String, default `null`).
  - Reuse: `Button` with `icon`, as the New epic button in `PlanningEpics.vue`; `IconSearch`.
  - Tier and composition: molecule (`Button`, `IconSearch`).
  - Classes: none; `data-component="SearchHeaderButton"` for tests.
  - Events and docs: no own event; the click falls through to `Button`. Exposes `focus()` and `magnifier()` (the icon's element).
  - Icons: `IconSearch` (`web/src/components/icons/IconSearch.vue`).
- Create: `web/src/components/controls/SearchHeaderField.vue`: the full-width field.
  - Props: `label` (required), `placeholder` (default `''`); `v-model` for the text.
  - Reuse: `SearchInput` with `size="large"`, `variant="plain"` (no border, no fill and no focus ring, as the palette's field), `clearable`, `persistent-clear`, `:shortcut="false"`.
  - Tier and composition: molecule (`SearchInput`).
  - Classes: `search-header-field` only if a look is missing after the props, searched in `web/src` with no hit.
  - Events and docs: `defineEmits(['close'])` with `@type {{ (e: 'close', focusButton: boolean): void }}`: `close(true)` on Escape (with `preventDefault`, so the ticket drawer behind keeps its Escape) and on `click:clear` with an empty field; `close(false)` on `focusout` with an empty field when `relatedTarget` is outside the field. Exposes `focus()` and `magnifier()`.
- Create: `web/src/composables/useSearchHeader.js`: the open state, the focus moves and the magnifier's flight.
  - Composable state: per instance (one per `SearchHeader`); no module state, no watcher outside the component's scope; the running close animation is cancelled with `onScopeDispose`. Reduced motion read through `useMediaQuery('(prefers-reduced-motion: reduce)')`, as `useDrawerStack.js` does.
  - Reuse: the motion is the mockup's `searchHeader` function, with the Web Animations API (`element.animate`), skipped when `animate` is missing (happy-dom) or motion is reduced.
  - Tests: `web/tests/SearchHeader.test.js`; core.
- Create: `web/src/components/shells/SearchHeader.vue`: the organism.
  - Props: `label` (required), `placeholder` (default `''`, meaning the label), `shortcut` (String, default `null`), `wrap` (Boolean, default `false`: lets the closed face wrap onto further lines, as `PageHeader`'s `wrap` does for its row); `v-model` for the query. Exposes `open()`.
  - Reuse: binds "/" with `useSearchShortcut(shallowRef({ focus: open }), () => props.shortcut === '/')` (`web/src/composables/useSearchShortcut.js`, unchanged), as `SearchInput` binds it today; a host binds any other key through the app's shortcut table and `open()`.
  - Tier and composition: organism: `Flex` (`align="center"`, `gap="none"`), `SearchHeaderButton`, `SearchHeaderField`, two slots; the closed face is a `Flex` with `v-show`.
  - Classes: `search-header`, `search-header-closed`, `search-header-spacer`, each searched in `web/src` with no hit.
  - Tests: `web/tests/SearchHeader.test.js`; core.
- Create: `web/src/composables/useBoardFilterAnnouncement.js`: announces the Board's matches 500 ms after the query last changed.
  - Reuse: mirrors `usePlanningFilterAnnouncement.js` (`ANNOUNCE_DELAY = 500`, `announceMatches`, `later`), reading `useBoardFilters().shown` and `useBoardView().text`, announcing through `useAnnounce`.
  - Composable state: one timer per caller, cleared with `onScopeDispose`.
  - Tests: new `web/tests/useBoardFilterAnnouncement.test.js`; core.
- Modify: `web/src/components/board/BoardToolbar.vue`: `SearchHeader` replaces `SearchInput`, and `useBoardFilterAnnouncement()` is called once in its setup.
  - Classes: `board-toolbar-filter` goes; `board-toolbar-tools`, `board-toolbar-filterbar` and the 940 px container rule stay on the `append` slot's content.
- Storage: no browser storage key.
- Layers: web only. The server, the API, the CLI and the MCP tools are unchanged: the query filters in the browser (`useBoardView.js` `filterTickets`), and the menus are built from the loaded tickets.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-19, AC-20 | VP-4 | Task 1, `web/tests/DropMenu.test.js`; Task 2 |
| US-2 | AC-18 | VP-4 | Task 2, `web/tests/useFilterMenu.test.js` |
| US-3 | AC-1, AC-21 | VP-1, VP-5 | Task 6, `web/tests/SearchHeader.test.js` |
| US-4 | AC-2, AC-3, AC-13, AC-15, AC-16, AC-17 | VP-1, VP-3 | Task 5, Task 6, `web/tests/SearchHeader.test.js` |
| US-6 | AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-14, AC-23 | VP-1, VP-3 | Task 3, Task 5, `web/tests/SearchInput.test.js`, `web/tests/SearchHeader.test.js` |
| US-7 | AC-11 | VP-1 | Task 5, `web/tests/SearchHeader.test.js` |
| US-8 | AC-1, AC-12, AC-20 | VP-1, VP-2, VP-4 | Task 6, `web/tests/useBoardFilterAnnouncement.test.js` |
| US-9 | AC-22 | VP-1 | Task 5, `web/tests/SearchHeader.test.js` |

## Phase 1: Mockup

Done: the mockup at `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0178/mockup/index.html`, approved by the user on 2026-11-20 after the clear button was sized like the search button.

### Testing

- [x] **Unit** · N/A: a static mockup.
- [x] **Feature** · N/A: a static mockup.
- [x] **Verification** · The user approved the mockup on 2026-11-20.

##### Manual

N/A: the user reviewed the mockup in the browser.

## Phase 2: The filter menus

The Type menu's glyphs and the empty row, on the Board and the Planning page's desktop toolbar. It ships alone: the menus change and the search field is untouched.

### Task 1: The empty row in DropMenu

**Kind:** peripheral (a component's look and focus)
**Breaking cases:** Enter on the empty row emits no `pick` and throws nothing, since no item stands behind it (targets `pick(i)` reading an item that does not exist); a menu whose items go from none to one while open replaces the empty row with that item (targets a row kept after the list changes).

**Files:**

- Modify: `web/src/components/containers/DropMenu.vue`
- Test: `web/tests/DropMenu.test.js`

**Interfaces:**

- Consumes: `useDropMenu(props, onPick, panel, onStep, subPanel)` returning `{ show, itemRows, ... }`; `rows()` selects `[role^="menuitem"]` in the panel and `show` calls `focusRow(0)` for a checkbox menu.
- Produces: `DropMenu` prop `noDataText: string` (default `'No items'`).

- [x] **Step 1: Write the tests** in `web/tests/DropMenu.test.js`, using its `open(items, { props })` helper:
  - `it('draws noDataText as one disabled row when it has no items')`: `open([], { props: { noDataText: 'No labels' } })`; the panel holds exactly one `[role="menuitem"]`, its text is `No labels` and it has `aria-disabled="true"`.
  - `it('says No items when it has no items and no text')`: `open([])`; the one row reads `No items`.
  - `it('focuses the empty row when it opens')`: `document.activeElement` is the empty row.
  - `it('picks nothing from the empty row')`: dispatch `keydown` Enter and a click on it; no `pick` was emitted and the menu is still open.
- [x] **Step 2: Run them, watch them fail:** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/DropMenu.test.js`; the first fails on the count of `[role="menuitem"]` (0, expected 1).
- [x] **Step 3: Implement.** In the main panel's `Flex`, after the row loop, draw when `items.length === 0`:

  ```
  Button (unstyled, role="menuitem", aria-disabled="true", tabindex="-1").drop-menu-item.drop-menu-empty
    Flex (tag="span", align="center", gap="small").drop-menu-row
      Block (tag="span").drop-menu-label-text   {{ noDataText }}
  ```

  It has no `@click`. Style `.drop-menu-empty` in the scoped style: `color: var(--text-dim)`, `cursor: default`, and no hover or focus background (`.drop-menu-empty:hover, .drop-menu-empty:focus-visible { background: transparent; }`); its font and padding are `.drop-menu-item`'s. Add `noDataText` to `defineProps` with its JSDoc ("The text of the one row a menu with no items shows.") and a sentence to the comment above `defineProps`.
- [x] **Step 4: Run them, watch them pass:** the same command.
- [x] **Step 5: Commit:** `feat(web): show an empty row in a menu with no items`.

### Task 2: Type glyphs and empty texts in the filter menus

**Kind:** core (`useFilterMenu` maps the data of every filter menu)
**Breaking cases:** a type outside the four, such as `story`, draws `TypeGlyph`'s dim task icon and keeps its label (targets a missing icon); the Planning page's phone Filter and sort submenu keeps its rows as today, with no glyph and no empty row (targets `usePlanningFilterMenu.js`, which reads `menus` too).

**Files:**

- Modify: `web/src/composables/useFilterMenu.js`, `web/src/components/board/FilterPopover.vue`, `web/src/composables/useBoardFilters.js`, `web/src/composables/usePlanningView.js`, `web/src/components/board/BoardToolbar.vue`, `web/src/components/planning/PlanningToolbar.vue`
- Test: `web/tests/useFilterMenu.test.js`

**Interfaces:**

- Consumes: `useFilterMenu(options: () => { value, label, prio?, handle?, nobody? }[], selection: Ref<string[]>) -> { items, pick }`; `DropMenu`'s `type` slot, which receives `{ item }` for a row with `type`; `DropMenu`'s `noDataText` prop from Task 1.
- Produces: options and items with `type?: string`; menu definitions with `noDataText?: string`; `FilterPopover` prop `noDataText`.

- [x] **Step 1: Write the test** in `web/tests/useFilterMenu.test.js`: `it('passes each option\'s type to its item')`: options `[{ value: 'bug', label: 'Bug', type: 'bug' }, { value: 'High', label: 'High', prio: 'high' }]`; `items.value[0].type` is `'bug'` and `items.value[1].type` is `undefined`.
- [x] **Step 2: Run it, watch it fail:** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useFilterMenu.test.js`; fails with `expected undefined to be 'bug'`.
- [x] **Step 3: Implement.**
  - `useFilterMenu.js`: add `type: o.type` to each item, and `type?: string` to both JSDoc types.
  - `FilterPopover.vue`: import `TypeGlyph`; add `<template #type="{ item }"><TypeGlyph :ticket-type="item.type" /></template>` beside the `priority` template; add the `noDataText` prop with JSDoc ("The text the menu shows when it has no choices.") and pass `:no-data-text="noDataText"` to `DropMenu`; add `type?: string` to the `options` type.
  - `useBoardFilters.js` and `usePlanningView.js`: the Type options become `{ value: v, label: cap(v), type: v }`; add `noDataText: 'No types'` to Type, `'No priorities'` to Priority and `'No labels'` to Label; update the `@returns` types.
  - `BoardToolbar.vue` and `PlanningToolbar.vue`: add `:no-data-text="m.noDataText"` to the `FilterPopover` loop.
- [x] **Step 4: Run it, watch it pass:** the same command, then the whole suite: `npx vitest run`.
- [x] **Step 5: Commit:** `feat(web): lead the Type filter rows with their glyphs and name empty menus`.

### Testing

- [x] **Unit** · `web/tests/DropMenu.test.js`: the empty row's text, default, focus and no pick. `web/tests/useFilterMenu.test.js`: `type` passes through.
- [x] **Feature** · N/A: the web suite has no feature layer; the Manual drives the real board.
- [x] **Verification** · Spec VP-4 holds, driven in headless Chrome on 2026-11-20 (`progress/verification-report.md`).
  - AC-18: pass (VP-4)
  - AC-19: pass (VP-4)
  - AC-20: pass (VP-4)

##### Manual *(covers VP-4)*

1. Build the branch: `cd /storage/development/lioneil/diskette && make build`.
2. Make a scratch project with no labels:

   ```
   rm -rf /tmp/search-header-guide
   mkdir /tmp/search-header-guide
   cd /tmp/search-header-guide
   git init -q
   D=/storage/development/lioneil/diskette/diskette
   $D init --key ABC --name Search
   $D new "Cart totals" --type feature
   $D new "Coupon rounding off by one cent" --type bug --priority High
   $D new "Bump the Go toolchain" --type task --priority Low
   $D new "Checkout" --type epic
   $D sprint new "S1"
   ```

3. Run `$D serve --port 7799` in the foreground and open http://127.0.0.1:7799/board at 1440 px.
4. Open the Type menu. Expect Bug, Feature and Task, each led by its glyph (a red bug, a lightbulb, a checked square), and no Epic while the board hides epics.
5. Open the Label menu. Expect one dimmed row, "No labels", with the focus on it; press Enter: nothing happens; press Escape: the menu closes and focus is on the Label button.
6. Repeat steps 4 and 5 at 390 px (the menus are bottom sheets) and in the dark theme.
7. Open http://127.0.0.1:7799/planning at 1440 px and open its Type and Label menus. Expect the same glyphs and "No labels".
8. Stop the server with Ctrl+C.

## Phase 3: The search header

`SearchInput`'s new clear behaviour, `PageHeaderTitle`, `SearchHeader` with its parts, and the Board's header built from them. It ships alone on top of Phase 2.

### Task 3: SearchInput's persistent clear button and click:clear

**Kind:** core (the event's order is what `SearchHeaderField` reads)
**Breaking cases:** a press on an empty field with `persistentClear` still emits `click:clear` (targets an emit guarded by the text); `click:clear` arrives while the model still holds the text (targets emitting after the clear).

**Files:**

- Modify: `web/src/components/controls/SearchInput.vue`
- Test: `web/tests/SearchInput.test.js`

**Interfaces:**

- Consumes: `useSearchInput(model, input, clearable) -> { clear, onKeydown }`.
- Produces: prop `persistentClear: boolean`; event `click:clear`, emitted before the field empties.

- [x] **Step 1: Write the tests** in `web/tests/SearchInput.test.js`:
  - `it('shows the clear button on an empty field with persistentClear')`: `clearable`, `persistentClear`, model `''`; a button named `Clear search` exists and no `/` hint.
  - `it('emits click:clear before it empties the field')`: model `'pla'`, `onClick:clear` records the model's value at the time; after a click the recorded value is `'pla'` and the model is `''`.
  - `it('emits click:clear from an empty field')`: model `''`, `persistentClear`; a click emits once.
- [x] **Step 2: Run them, watch them fail:** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/SearchInput.test.js`; the first fails finding no `Clear search` button.
- [x] **Step 3: Implement.** Add the prop with JSDoc ("Shows the clear button whenever the field shows, empty or not, in place of the "/" hint."), `defineEmits` with its `@type`, an `onClear` that emits then calls `clear()`, and the conditions `props.clearable && (model || props.persistentClear)` on the `append` template and the button. At `size="large"` the clear button is the icon `Button`'s size: add `.search-input-size-large .search-input-clear.search-input-clear { width: 36px; height: 36px; padding: 0; border-radius: var(--radius-sm); }` after the 18 px rule, and inside the 760 px media query `{ width: 40px; height: 40px; margin-right: 0; }`; draw its `IconX` with no `size` attribute at `size="large"`, so it takes the button's 18 px (`IconX size="small"` stays for the other sizes). Check it in the browser against the mockup's clear button.
- [x] **Step 4: Run them, watch them pass:** the same command.
- [x] **Step 5: Commit:** `feat(web): keep the search field's clear button shown on request`.

### Task 4: PageHeaderTitle and an optional page title

**Kind:** peripheral (markup moved between components)
**Breaking cases:** the Planning page header keeps its "Planning" heading at 22 px, and `--fs-title-sm` at 760 px (targets the moved styles); a `PageHeader` with no title draws no empty `h1` (targets an empty heading read by a screen reader).

**Files:**

- Create: `web/src/components/shells/PageHeaderTitle.vue`
- Modify: `web/src/components/shells/PageHeader.vue`
- Test: `web/tests/PageHeader.test.js`

**Interfaces:**

- Produces: `PageHeaderTitle` with a default slot; `PageHeader` prop `title: string` (default `''`).

- [x] **Step 1: Write the test** in `web/tests/PageHeader.test.js`: `it('draws no heading without a title')`: mount with no `title` and slot text `Board`; no `h1` exists and the slot text shows. The existing `renders the title in an h1 and the slot after it` stays.
- [x] **Step 2: Implement.** `PageHeaderTitle.vue`: `<h1 class="page-header-title"><slot /></h1>` with the `.page-header-title` rules and its 760 px rule moved from `PageHeader.vue`, and a JSDoc comment. `PageHeader.vue`: `title` default `''`, its JSDoc says a page that puts its heading in the slot leaves it out, and `<PageHeaderTitle v-if="title">{{ title }}</PageHeaderTitle>`.
- [x] **Step 3: Run them:** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/PageHeader.test.js`.
- [x] **Step 4: Commit:** `refactor(web): draw the page heading through PageHeaderTitle`.

### Task 5: SearchHeader, its button, its field and useSearchHeader

**Kind:** core (the open state and the focus rules)
**Breaking cases:** a click on the clear button of an empty field closes the search header and focuses the button, even though the input's `focusout` fires first with the clear button as `relatedTarget` (targets closing on blur before the click registers); pressing "/" while the search header is open with text kept focuses the field with no second flight (targets `open()` run twice).

**Files:**

- Create: `web/src/components/controls/SearchHeaderButton.vue`, `web/src/components/controls/SearchHeaderField.vue`, `web/src/composables/useSearchHeader.js`, `web/src/components/shells/SearchHeader.vue`
- Test: `web/tests/SearchHeader.test.js`

**Interfaces:**

- Consumes: `SearchInput` props `label`, `placeholder`, `size`, `variant`, `clearable`, `persistentClear`, `shortcut`, its `v-model` and its `click:clear` event (emitted before the field empties); `useSearchShortcut(input: Ref<{ focus: () => void } | null>, enabled?: () => boolean)`; `useMediaQuery(query: string) -> Ref<boolean>`.
- Produces:
  - `SearchHeaderButton` props `label: string`, `shortcut: string | null`; exposes `focus()` and `magnifier(): Element | null`.
  - `SearchHeaderField` props `label: string`, `placeholder: string`, `v-model: string`; emits `close(focusButton: boolean)`; exposes `focus()` and `magnifier()`.
  - `useSearchHeader(model: Ref<string>, button: Ref, field: Ref) -> { isOpen: Ref<boolean>, open: () => Promise<void>, close: (focusButton: boolean) => void }`.
  - `SearchHeader` props `label: string`, `placeholder: string` (default `''`, meaning the label), `shortcut: string | null`, `wrap: boolean`; `v-model: string`; slots `default` and `append`; exposes `open()`.

- [x] **Step 1: Write the tests** in a new `web/tests/SearchHeader.test.js` (happy-dom, `createApp` and `h` as `web/tests/SearchInput.test.js` mounts), with `window.matchMedia` stubbed to `matches: true` for reduced motion. Each mounts `SearchHeader` with `label: 'Filter by code or title'`, `shortcut: '/'`, a `v-model` ref, a default slot `Board` and an `append` slot `Menus`:
  - `it('shows the slots and a named button while closed')`: `Board` and `Menus` show; a button named `Filter by code or title` with `title` `Filter by code or title (/)` and `aria-keyshortcuts` `/`; no input.
  - `it('opens with focus in the field when the button is clicked')`: after the click, `Board` and `Menus` are hidden (`display: none`), an input named `Filter by code or title` has the focus and its placeholder is `Filter by code or title`.
  - `it('opens on "/"')`: a `keydown` `/` on `document.body` opens it with focus in the field.
  - `it('starts open when the query is set')`: model `'pla'` at mount; the input shows `pla`.
  - `it('empties the field and keeps it open on clear with text')`: open, model `'pla'`, click `Clear search`; model `''`, still open, focus in the input.
  - `it('closes and focuses the button on clear with no text')`: open with `''`, dispatch `focusout` on the input with `relatedTarget` the clear button, then click it; closed, focus on the search button.
  - `it('closes with an empty query on Escape and focuses the button')`: open, model `'pla'`, `keydown` Escape in the input; model `''`, closed, focus on the button, and the event's `defaultPrevented` is true.
  - `it('closes when focus leaves an empty field')`: open with `''`, `focusout` with `relatedTarget` an outside button; closed, and focus is not moved to the search button.
  - `it('stays open when focus leaves a field with text')`: the same with model `'pla'`; still open.
  - `it('works without PageHeader')`: mount `SearchHeader` alone in a `div`, with the default slot `Epics` and the `append` slot `+`; the root has the `search-header` class, and a click on the button opens the field.
- [x] **Step 2: Run them, watch them fail:** first create `web/src/components/shells/SearchHeader.vue` as a stub that renders only its default slot, so the run fails on assertions and not on a missing file; then `cd /storage/development/lioneil/diskette/web && npx vitest run tests/SearchHeader.test.js`. Expect `shows the slots and a named button while closed` to fail finding no button named `Filter by code or title`.
- [x] **Step 3: Implement.**
  - `SearchHeaderButton.vue`: `Button` with `icon`, `:aria-label="label"`, `:title="shortcut ? \`${label} (${shortcut})\` : label"`, `:aria-keyshortcuts="shortcut || undefined"`, `data-component="SearchHeaderButton"`, holding `IconSearch`; `useTemplateRef` and `defineExpose({ focus, magnifier })`.
  - `SearchHeaderField.vue`: `SearchInput` as the Code grounding gives it, `v-model` passed through. `onKeydown` (bound with `@keydown`, which goes to the input): on Escape, `preventDefault()`, set the model to `''`, emit `close(true)`. On `click:clear`, emit `close(true)` when the model is `''` (it still holds the text when the event arrives, so a field that held text only empties). On `focusout`, emit `close(false)` when the model is `''` and `event.relatedTarget` is not inside the field's root.
  - `useSearchHeader.js`: `isOpen = ref(model.value !== '')`. `open()`: when open, focus the field and return; else read the button's `magnifier()` rect, set `isOpen`, `await nextTick()`, focus the field, and unless motion is reduced or `animate` is missing, animate the field's magnifier from the button's rect to its own (`[{ transform: translate(dx, dy) }, { transform: 'none' }]`, 280 ms, the `--ease-out` token read with `getComputedStyle(document.documentElement)`). `close(focusButton)`: guarded against a close already running; with reduced motion, finish at once; else animate the field's magnifier back to the button's spot (240 ms, `fill: 'forwards'`) and finish when it ends. Finishing sets the model to `''`, `isOpen` to false and, after `nextTick`, focuses the button when `focusButton`. Cancel a running animation in `onScopeDispose`. The fades are CSS in `SearchHeader.vue`. The mockup's `searchHeader` function is the reference.
  - `SearchHeader.vue`: `Flex.search-header` (`align="center"`, `gap="none"`) holding a closed face `Flex.search-header-closed` (`v-show="!isOpen"`, `align="center"`, `gap="default"`, `:wrap="wrap"`) with the default slot, a `Block.search-header-spacer` (`flex: 1`), `SearchHeaderButton` and the `append` slot; and `SearchHeaderField` (`v-if="isOpen"`, `flex: 1`, `@close="close"`). Bind "/" with `useSearchShortcut(shallowRef({ focus: open }), () => props.shortcut === '/')`. The fades follow the approved timings: the closed face out over `--dur-instant`, the field's text and clear button in over `--dur` after 120 ms, none under `prefers-reduced-motion: reduce`. `defineExpose({ open })`.
- [x] **Step 4: Run them, watch them pass:** the same command, then `npx vitest run`.
- [x] **Step 5: Commit:** `feat(web): add SearchHeader, a header that turns into a search field`.

### Task 6: The Board's header and the announcement

**Kind:** core (the announcement's timing and wording)
**Breaking cases:** typing `p`, `pl`, `pla` within 500 ms announces once, with the count for `pla` (targets one announcement per key); leaving the Board for Planning and coming back with `pla` set shows the search header open with `pla` (targets state lost on remount).

**Files:**

- Create: `web/src/composables/useBoardFilterAnnouncement.js`
- Modify: `web/src/components/board/BoardToolbar.vue`, `web/src/composables/useBoardFilters.js`
- Test: `web/tests/useBoardFilterAnnouncement.test.js`

**Interfaces:**

- Consumes: `useBoardView() -> { text: Ref<string>, ... }`; `useBoardFilters() -> { menus, anyMenuFilter, filtering, count, clear, shown }` (`shown: ComputedRef<number>`, added here); `useAnnounce() -> { message, announce(text: string): Promise<void> }`; `useFormat() -> { count(n: number, word: string): string, ... }`; `SearchHeader` from Task 5.
- Produces: `useBoardFilterAnnouncement(): void`.

- [x] **Step 1: Write the tests** in `web/tests/useBoardFilterAnnouncement.test.js`, with `vi.useFakeTimers()`, mocking `useBoardFilters` to return `shown` as a ref and spying on `useAnnounce().announce`, mirroring `web/tests/usePlanningFilter.test.js`'s mounting:
  - `it('announces the matches 500 ms after the query changes')`: set `text` to `'pla'` with `shown` 12; nothing at 499 ms; `12 tickets match` at 500 ms.
  - `it('announces once for a burst of typing')`: `p`, `pl`, `pla` 100 ms apart; one announcement.
  - `it('says No tickets match and 1 ticket matches')`: `shown` 0, then 1.
- [x] **Step 2: Run them, watch them fail:** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useBoardFilterAnnouncement.test.js`, against a stub composable that announces nothing; fails expecting `12 tickets match`.
- [x] **Step 3: Implement.**
  - `useBoardFilters.js`: return `shown`, with its `@returns` line ("the number of tickets the lanes show").
  - `useBoardFilterAnnouncement.js`: mirror `usePlanningFilterAnnouncement.js`'s `ANNOUNCE_DELAY`, `later` and wording, watching `text` and reading `shown`.
  - `BoardToolbar.vue`: replace `SearchInput` and `PageHeader`'s `title` with:

    ```
    PageHeader (wrap)
      SearchHeader (v-model="text", label="Filter by code or title", shortcut="/", wrap)
        PageHeaderTitle   Board
        Block (tag="span", aria-live="polite").board-toolbar-count   {{ count }}
        template #append
          Flex (role="toolbar", aria-label="Filter and sort").board-toolbar-tools
            Flex.board-toolbar-filterbar   (FilterPopover loop, Clear, Divider, SortControl as today)
    ```

    Drop `board-toolbar-filter` and its rules; keep the 940 px container rule so the menus take their own row when the main area is narrow; call `useBoardFilterAnnouncement()` once.
- [x] **Step 4: Run them, watch them pass:** the same command, then `npx vitest run` and `npm run lint`.
- [x] **Step 5: Commit:** `feat(web): turn the board's search into a header search button`.

### Testing

- [x] **Unit** · `web/tests/SearchInput.test.js`: the persistent clear button and the event's order. `web/tests/PageHeader.test.js`: no heading without a title. `web/tests/SearchHeader.test.js`: the ten cases of Task 5. `web/tests/useBoardFilterAnnouncement.test.js`: timing and wording.
- [x] **Feature** · N/A: the web suite has no feature layer; the Manual drives the real board.
- [x] **Verification** · Spec VP-1, VP-2 and VP-3 hold, driven in headless Chrome on 2026-11-20 with the suite at 168 files and 1656 tests passing (`progress/verification-report.md`). VP-5 holds in the web app with the viewer simulated; the real viewer on a second device is the User Testing Guide's Walkthrough step 12.
  - AC-1: pass (VP-1)
  - AC-2: pass (VP-1)
  - AC-3: pass (VP-1)
  - AC-4: pass (VP-1)
  - AC-5: pass (VP-1)
  - AC-6: pass (VP-1)
  - AC-7: pass (VP-1)
  - AC-8: pass (VP-1)
  - AC-9: pass (VP-1)
  - AC-10: pass (VP-1)
  - AC-11: pass (VP-1)
  - AC-12: pass (VP-1, VP-2)
  - AC-13: pass (VP-3)
  - AC-14: pass (VP-3)
  - AC-15: pass (VP-3)
  - AC-16: pass (VP-3)
  - AC-17: pass (VP-3)
  - AC-21: pass (VP-5, viewer simulated)
  - AC-22: pass (VP-1)
  - AC-23: pass (VP-1)

##### Manual *(covers VP-1, VP-3, VP-5)*

1. Build the branch: `cd /storage/development/lioneil/diskette && make build`.
2. Use the scratch project at `/tmp/search-header-guide` (make it as in Phase 2's Manual step 2 if it is gone), run `/storage/development/lioneil/diskette/diskette serve --port 7799` from it in the foreground, and open http://127.0.0.1:7799/board in Chrome at 1440 px.
3. Expect the header: "Board", "3 tickets", the magnifier button, Type, Priority, Assignee, Label, Sprint, the divider and the sort. Hover the button: the tooltip reads "Filter by code or title (/)".
4. Click it. Expect the magnifier to slide to the header's start, the field to span the header with "Filter by code or title" as its placeholder and the caret in it, the header's height unchanged, and a clear button the size of the search button.
5. Type `coupon`. Expect only "Coupon rounding off by one cent" on the board; after a pause a screen reader (or the live region in the DevTools accessibility pane) says "1 ticket matches".
6. Click the clear button. Expect the field empty, open, with the caret. Click it again. Expect the header back and the focus on the search button.
7. Press `/`. Expect the field open. Type `cart`, press Tab. Expect the field kept open with `cart`. Click in the field and press Escape. Expect the header back, the board unfiltered and the focus on the search button.
8. Press `/`, type `cart`, and press Tab to leave the field. Press `G` then `P` to open the Planning page, then `G` then `B` to come back. Expect the field open with `cart`. Click in the field and press Escape.
9. Open the field, click the board below with the field empty. Expect the header back, and the focus not on the search button.
10. At 390 px: expect two header rows closed (title row with the button, menus row) and one row open. In the dark theme, check the closed header and its tooltip, then open the search: the magnifier slides and the field spans the header. Turn on reduced motion (DevTools Rendering, `prefers-reduced-motion: reduce`), close the search and open it again with the button: the headers swap with no slide and no fade.
11. Needs a second device. Stop the server and run `/storage/development/lioneil/diskette/diskette serve --host 0.0.0.0 --port 7799` from `/tmp/search-header-guide` in the foreground; without `--allow-writes`, a browser on another device is a viewer, while this machine keeps write access even at its LAN address. On the second device open `http://<the address hostname -I prints first>:7799/board`. Expect the read-only badge in the app bar. Open the search, type `coupon` and expect only "Coupon rounding off by one cent"; open the Label menu and expect "No labels".
12. Stop the server with Ctrl+C.

## User Testing Guide

*Rehearsed 2026-11-20: driven once, 6 steps corrected and re-driven.*
*Needs you: Setup step 4 and Walkthrough step 12 (a second device on your network, for the read-only viewer).*

### Setup

1. Build the branch with the web: `cd /storage/development/lioneil/diskette && make build`.
2. Make a scratch project (never the source repo):

   ```
   rm -rf /tmp/search-header-guide
   mkdir /tmp/search-header-guide
   cd /tmp/search-header-guide
   git init -q
   D=/storage/development/lioneil/diskette/diskette
   $D init --key ABC --name Search
   $D new "Cart totals" --type feature
   $D new "Coupon rounding off by one cent" --type bug --priority High
   $D new "Bump the Go toolchain" --type task --priority Low
   $D new "Checkout" --type epic
   $D sprint new "S1"
   ```

3. Run `$D serve --port 7799` in the foreground (Ctrl+C stops it) and open http://127.0.0.1:7799/board in Chrome at a window 1440 px wide.
4. Needs you (only for Walkthrough step 12): a second device on the same network, such as a phone, to open the board as a viewer.

### Walkthrough *(covers VP-1 to VP-5)*

1. US-1: open the Label menu. Expect one dimmed row, "No labels", focused and read as a disabled item. Press Enter: nothing happens. Press Escape: the menu closes and the focus is on the Label button.
2. US-2: open the Type menu. Expect Bug, Feature and Task, each led by its glyph.
3. US-3: expect the magnifier button after "3 tickets" and before the Type menu, with the tooltip "Filter by code or title (/)".
4. US-4: press `/`. Expect the field across the whole header with the caret in it, the magnifier sliding from the button.
5. US-5: type `COUPON`. Expect only "Coupon rounding off by one cent".
6. US-8: pause. Expect the announcement "1 ticket matches" (DevTools accessibility pane, or a screen reader).
7. US-6: press Tab. Expect the field kept with `COUPON`. Click the clear button: the field empties and keeps the caret. Click it again: the header comes back with the focus on the search button.
8. US-7: press `/`, type `cart`, and press Tab to leave the field. Press `G` then `P`, then `G` then `B`. Expect the field open with `cart`. Click in the field and press Escape: the header comes back and the focus is on the search button.
9. US-4 at 390 px: narrow the window to 390 px. Expect the header on two rows; open the search: one row with the field; the clear button and the search button are 40 px.
10. Open http://127.0.0.1:7799/planning. Expect its "Planning" heading as before, 22 px at 1440 px, and its own search field unchanged; its Type menu has the glyphs and its Label menu says "No labels".
11. US-9: `SearchHeader` serves the Epics card in DEV-0175, which is not built yet; nothing to run here.
12. Needs you, read-only viewer (VP-5): stop the server and run `$D serve --host 0.0.0.0 --port 7799` in the foreground. On the second device, open `http://<the address hostname -I prints first>:7799/board`. Expect the read-only badge in the app bar, the search button, and the search narrowing the board to "Coupon rounding off by one cent" when you type `coupon`.

### Cleanup

1. Stop the server with Ctrl+C.
2. `rm -rf /tmp/search-header-guide`
