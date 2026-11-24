# Paginate the Tickets page's table

**Goal:** the Tickets table shows one page of tickets at a time, with a footer holding a Rows per page menu, the range and the page buttons, and the page kept in the address.

**Architecture:** `DataTable` cuts its sorted rows to a page and draws a `DataTableFooter` (the Rows per page `SelectField`, the range and a `Pagination` control) under them, with Vuetify's prop names. A shared `usePageUrl(resetOn)` keeps the page in `?page=` with `router.replace`; the Tickets page binds it, keeps the page size in its saved view, and `useTicketRoute` carries `page` when a ticket opens and closes.

**Tech stack:** Vue 3 with `<script setup>`, Vue Router 4, Vitest with `@vue/test-utils` and happy-dom, Playwright for the mockup checks, Chrome DevTools for the browser checks.

Spec: `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0129/DEV-0129-spec-paginate-the-tickets-page-s-table.md`.

## Global constraints

- Every brief includes `/storage/development/lioneil/diskette/docs/wiki/work/review-checklist.md` verbatim for reviewers, and the lessons in the project `CLAUDE.md` under "Lessons for agent briefs" plus the Briefs and premises, Tests and Testing guides lessons in `docs/wiki/work/retro-lessons.md` for implementers.
- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` before writing code.
- Prop names match Vuetify's: `page`, `itemsPerPage`, `itemsPerPageOptions` on `DataTable`; `modelValue` and `length` on `Pagination`.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`; `makeLayoutProps` defaults `gap` to 12 px.
- Class names are whole words prefixed with their component's kebab-case name, searched in `web/src` before use; no class, lint suppression or rule exception added only to pass lint.
- A control's parts (its label, its hint) are props of the control, laid out in the control's scoped style; the footer never builds a label for the select.
- No item code, phase, task or criterion label in source, tests or commit messages. Commits are Conventional Commits subjects with no trailers and no attribution of any kind.
- Servers run in the foreground and are stopped before an agent finishes.
- The visible changes approved for this ticket: the footer under the Tickets table (the Rows per page menu, the range, the page buttons), its two-line phone layout, and skeleton rows while the first archived fetch runs with Show archived on. Any other visible difference is a regression.

## Code grounding

- Create: `web/src/composables/usePagination.js`: the slots of the `Pagination` control.
  - Reuse: nothing in `web/src` computes page slots (`grep -rn "pagination" web/src` finds nothing). The seven-slot rule follows `VPagination`'s window with `totalVisible` 7.
  - Events and docs: `@param` and `@returns` on `usePagination`, as `useDataTable.js` documents `useDataTable`.
  - Composable state: none at module level; computed from the props it is given, as `useDataTable(props, …)` is.
  - Tests: new `web/tests/usePagination.test.js`; core (the slot rule).
  - Layers: web only. The server, API, CLI and MCP are unchanged: the page pages the list `listTickets` in `web/src/api/tickets.js` already returns.
- Create: `web/src/components/controls/Pagination.vue`: the page buttons in a `nav` named "Pagination".
  - Props: no factory declares `modelValue` or `length`; they are declared in the component with Vuetify's names, as `VPagination` names them.
  - Reuse: `Button` (`web/src/components/controls/Button.vue`) with `icon` and `aria-label` for Previous and Next, as `CloseButton.vue` uses it; `useMediaQuery('(max-width: 760px)')` as `useDataTable.js` uses it.
  - Tier and composition: a molecule in `controls/`: `Flex` (tag `nav`) holding `Button` atoms, `IconChevronLeft` and `IconChevronRight`, and a `Block` (tag `span`) for each ellipsis and for "Page N of M"; no native element where an atom exists.
  - Classes: `.pagination`, `.pagination-page`, `.pagination-gap`, `.pagination-status`; `grep -rn "pagination" web/src` returns nothing today.
  - Events and docs: `defineEmits(['update:modelValue'])` with `@type {(e: 'update:modelValue', page: number) => void}`; a JSDoc comment on each prop.
  - Icons: the existing `IconChevronLeft.vue` and `IconChevronRight.vue` in `web/src/components/icons/`.
  - Tests: new `web/tests/Pagination.test.js`; core (names, `aria-current`, disabled ends).
- Modify: `web/src/components/controls/SelectField.vue`: two props, `inline` and `size`.
  - Props: `makeControlProps()` and `makeItemsProps(…)` stay as spread; `inline` (Boolean, default false: "Draws the label beside the button on one line.") and `size` (`'small' | 'default'`, default `'default'`, passed to `SelectButton`'s existing `size`) are declared after them. No factory declares either.
  - Reuse: `SelectButton.vue` already takes `size`; `SelectField` passes it through.
  - Tier and composition: unchanged; with `inline` the root `Grid` lays the `ControlLabel` and the button in one row in `SelectField`'s scoped style.
  - Classes: `.select-field-inline`, searched: none in `web/src` today.
  - Shared defaults: the one caller, `NewTicketModal.vue`, passes neither prop and keeps today's look.
  - Tests: `web/tests/SelectField.test.js` gains the inline class and the size passed to the button; peripheral.
- Modify: `web/src/components/controls/ControlLabel.vue`: an `inline` prop for a label beside its control (added while building, after `SelectField` first restyled the label through a borrowed class).
  - Props: `inline` (Boolean, default false), declared in the component; no factory declares it.
  - Classes: `.control-label-inline`, searched: none in `web/src` before.
  - Shared defaults: every existing `ControlLabel` passes no `inline` and keeps its look.
  - Tests: `web/tests/ControlAtoms.test.js`; peripheral.
- Create: `web/src/components/display/DataTableFooter.vue`: the Rows per page menu, the range and the `Pagination`.
  - Props: `page`, `itemsPerPage`, `itemsPerPageOptions` (Vuetify's names) and `itemsLength` (Vuetify's name for the count of all items); no factory declares them.
  - Reuse: `SelectField` with `inline`, `size="small"`, `hide-details`; `Pagination`; `useAnnounce` (`web/src/composables/useAnnounce.js`) for the range.
  - Tier and composition: a molecule in `display/`: `Flex` (`justify="space-between"`, `wrap`) holding `SelectField`, a `Block` (tag `span`) for the range, and `Pagination`.
  - Classes: `.data-table-footer`, `.data-table-footer-range`; searched: none in `web/src` today.
  - Events and docs: `update:page` and `update:itemsPerPage` with a call-signature `@type`; a JSDoc comment on each prop.
  - Composable state: `useDataTableFooter(props, emit)` in `web/src/composables/useDataTableFooter.js` returns the range text, the page count, the select's items and value, and the handlers; no module-level state.
  - Tests: new `web/tests/DataTableFooter.test.js` and `web/tests/useDataTableFooter.test.js`; core (the range and the announcement).
- Modify: `web/src/composables/useDataTable.js` (`useDataTable`): the page cut, the page count, the clamp, the resets and focus after a footer page change.
  - Reuse: the existing `shown`, `tabbable`, `rowAt`, `focusRow` and the `watch(shown, …)` that keeps focus; the page cut follows `usePaginatedItems` in Vuetify's `VDataTable/composables/paginate.mjs`, and the clamp its `providePagination`.
  - Events and docs: the `@param props` and `@returns` blocks gain `page`, `itemsPerPage`, `loading`, `pageCount`, `sorted`, `onPage` and `onItemsPerPage`.
  - Shared defaults: `shown` becomes the rows of the current page; every reader of `shown` (the template's rows and the keys in `onKeydown`, `tabbable` and `focusRow`) wants the page. `DataTable` is used only by `TicketsTable.vue`.
  - Tests: `web/tests/useDataTable.test.js` gains the paging cases; core.
- Modify: `web/src/components/display/DataTable.vue`: the three props, two events and the footer.
  - Props: `page` (Number, default 1), `itemsPerPage` (Number, default 10) and `itemsPerPageOptions` (Array of numbers, default `[10, 25, 50, 100]`) declared after `makeItemsProps(…)`, with Vuetify's names and defaults (Vuetify's "All" option is left out).
  - Tier and composition: an organism in `display/`; the footer goes after `PlainTable` inside the `Sheet`.
  - Events and docs: `update:page` and `update:itemsPerPage` join the existing call-signature `@type`.
  - Shared defaults: the one caller, `TicketsTable.vue`, passes all three.
  - Tests: `web/tests/DataTable.test.js` gains the footer cases; core.
- Create: `web/src/composables/usePageUrl.js`: the page in `?page=`.
  - Reuse: `useFilterUrl.js` (`useFilterUrl`) writes the board's filters with `router.replace({ path: route.path, query })`, keeping the other query keys; `usePageUrl` writes the same way.
  - Events and docs: `@param resetOn` and `@returns` on `usePageUrl`.
  - Composable state: no module-level state; its watchers are created in the calling component's setup and end with its scope, as `useTicketsDrawerFocus` (`web/src/composables/useTicketsDrawerFocus.js`) does.
  - Tests: new `web/tests/usePageUrl.test.js`, mocking `vue-router` as `web/tests/useTicketRoute.test.js` does; core.
- Modify: `web/src/composables/useTicketRoute.js` (`useTicketRoute`, its `go`): keep the `page` key of the address on open and close.
  - Shared defaults: `open` and `close` keep their signatures; the board still keeps its filter keys through `pickFilterQuery`. `go` now always pushes a `query`, so the exact `push` assertions in `web/tests/useCommandPalette.test.js`, `web/tests/useNewTicketModal.test.js` and `web/tests/usePlanningRowMenu.test.js` expect `query: {}` (missed at planning, fixed in the build).
  - Tests: `web/tests/useTicketRoute.test.js`; core.
- Modify: `web/src/composables/useTicketsView.js`: `itemsPerPage` in the saved view, and `isArchivePending`.
  - Storage: no new `PREFERENCES` key; `itemsPerPage` joins the object under `PREFERENCES.ticketsView` (`diskette.tickets.view`). `restore` keeps 50 unless the stored value is 25, 50 or 100, and keeps every other readable part, as it does for `filters`, `sortBy` and `archived`.
  - Composable state: `itemsPerPage` is module-level beside `sortBy`; the `save` watcher in `wire()` (the detached `effectScope`) adds it.
  - Shared defaults: `web/tests/useTicketsView.test.js` asserts the whole saved object (`toEqual` on the stored JSON); its expected objects gain `itemsPerPage: 50`.
  - Tests: `web/tests/useTicketsView.test.js`; core.
- Modify: `web/src/components/tickets/TicketsTable.vue`: bind the page and the page size.
  - Reuse: `usePageUrl([text, filters, archived])`; `useTicketsView()` for `itemsPerPage` and `isArchivePending`.
  - Tests: `web/tests/TicketsMainWindow.test.js` gains the footer on the page; peripheral (wiring).
- Unchanged: `useTicketsDrawerFocus.js` (`focusRow` already focuses the first row the table shows when no row has the code), `useTicketsAnnouncement.js`, `TicketsHeader.vue` (it shows no count today), `preferences.js`.

**Confidence notes.** High for the slot rule, the page cut and the address handling (each mirrors a cited file). The one race: `router.replace` resolves after the click, so the page prop changes a tick later; the focus and the announcement wait for the prop to change (Tasks 4 and 5 spell this out). The plan's code was not run; each task's tests check it.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-4, AC-10, AC-25 | VP-1, VP-5 | Tasks 4, 5, 8, 9; `web/tests/useDataTable.test.js`, `web/tests/DataTableFooter.test.js` |
| US-2 | AC-5, AC-6, AC-7, AC-8, AC-9 | VP-1 | Tasks 2, 5; `web/tests/usePagination.test.js`, `web/tests/Pagination.test.js` |
| US-3 | AC-2, AC-10, AC-11, AC-12, AC-13 | VP-2 | Tasks 3, 4, 8; `web/tests/useTicketsView.test.js` |
| US-4 | AC-14, AC-15, AC-16, AC-17, AC-18, AC-19, AC-20, AC-24 | VP-3, VP-4 | Tasks 6, 7, 9; `web/tests/usePageUrl.test.js`, `web/tests/useTicketRoute.test.js` |
| US-5 | AC-21 | VP-4 | Tasks 5, 6, 9; `web/tests/useDataTable.test.js`, `web/tests/usePageUrl.test.js` |
| US-6 | AC-22, AC-23, AC-24 | VP-4 | Tasks 5, 8, 9; `web/tests/useDataTable.test.js` |
| US-7 | AC-26 to AC-35, AC-40 | VP-6 | Tasks 2, 3, 4, 5; `web/tests/Pagination.test.js`, `web/tests/DataTable.test.js`, `web/tests/useDataTableFooter.test.js` |
| US-8 | AC-36, AC-37, AC-38 | VP-7 | Tasks 1, 2, 4 |
| US-9 | AC-39 | VP-8 | Task 9, Phase 3 Manual step 11 |

## Phase 1: The mockup

A static mockup of the table's footer that the user approves before any footer UI is built in Vue. It can be reviewed on its own in a browser.

### Task 1: Footer mockup

**Kind:** peripheral (a gitignored design file)
**Breaking cases:** a page size of 25 on a 500-ticket list gives 20 pages, so the window must read "1 … 9 10 11 … 20" with no wrap at 1440 px (long input, targets buttons that wrap); a filter leaving 7 rows must show "1 to 7 of 7" and no page buttons (one page, targets buttons drawn for a single page)

**Files:**

- Create: `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0129/progress/mockup/index.html` and its `styles/` folder (the `progress/` folder is gitignored by `/docs/dev/**/progress/*` in the root `.gitignore`).

**Interfaces:**

- Consumes: the Tickets page mockup at `/storage/development/lioneil/diskette/docs/dev/done/DEV-0086/progress/mockup/` (`index.html` and `styles/` with `imago-tokens.css`, `mockup.css`, `tickets.css`), which draws the Tickets page's header and table at 1440 px and 390 px in both themes.
- Produces: a mockup the user approves, with a note under the frame naming what to look at.

- [x] **Step 1: Copy the base.** Copy the DEV-0086 mockup folder to `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0129/progress/mockup/` without its `.png` files, and read its `index.html` whole.
- [x] **Step 2: Draw the footer.** A subagent (Sonnet) builds it from the brief in this step and writes its report to `/storage/development/lioneil/diskette/docs/sdd/DEV-0129-mockup-report.md`. The brief states:
  - Today's page: the header and the table as the built Tickets page draws them today, with no count in the header. Run the built board to compare: from `/storage/development/lioneil/diskette`, build with `cd web`, `npm run build`, `cd ..`, `go build -o /tmp/diskette ./cmd/diskette`, then in a scratch copy (`rm -rf /tmp/pagination-mockup`, `mkdir /tmp/pagination-mockup`, `cp -a .diskette docs /tmp/pagination-mockup/`, `cd /tmp/pagination-mockup`) run `/tmp/diskette serve --port 7770` in the foreground, open `http://127.0.0.1:7770/tickets`, and stop the server before finishing. Where the DEV-0086 mockup differs from the built page above the table, the built page wins.
  - The footer, inside the table's bordered card under the last row, separated by the row border: at 1440 px one line with the Rows per page menu at the start (the label "Rows per page" beside a small select showing "50" with the chevron), the range "51 to 100 of 183" in the dim text, and at the end the page buttons: Previous (chevron left, icon only), "1 2 3 4" with page 2 current, Next (chevron right, icon only). The current page has a filled look from the board's tokens (the accent or the selected surface), the others the ghost button look; Previous and Next are disabled on the first and the last page.
  - At 390 px two lines: the Rows per page menu and the range on the first; Previous, "Page 2 of 4" and Next on the second, centered or spread as reads best. No sideways scroll.
  - Control strip (above the frame): Width 1440 or 390; Theme light or dark; Page (1, 2, 4 of the 183 tickets at 50 rows); Rows per page (25, 50, 100; changing it returns to page 1); Data (183 tickets, 500 tickets, a filter leaving 7 rows); the 500-ticket data shows the seven-slot window: "1 2 3 4 5 … 10" on page 1, "1 … 4 5 6 … 10" on page 5, "1 … 6 7 8 9 10" on page 10. State: Ready, Menu open (the Rows per page menu open with 50 checked), Focus (the focus ring on page button 3), Hover (page button 3 hovered).
  - The rows shown follow the page: 50 rows from this repository's tickets (`diskette list --json` from `/storage/development/lioneil/diskette`), the next 50 on page 2.
  - The note under the frame: what to look at (the footer's line at 1440 px, the two lines at 390 px, the current page's look, the disabled ends, the menu, both themes) and the one open choice: the current page's look, filled with the accent or with the selected surface.
  - Checks: Playwright from `/storage/development/codrasil/itinerarium/node_modules/playwright-core` with the cached Chromium in `~/.cache/ms-playwright`, from `file://`, at 1440 and 390 in both themes and every Page, Data and State value: no console errors, and `scrollWidth` equal to the frame's width at 390. The agent looks at the 1440 light page 2, 1440 dark 500-ticket page 5 and 390 dark page 2 screenshots itself and fixes what looks wrong. No git commit; edit nothing outside the mockup folder and the report.
- [x] **Step 3: Read the report and the screenshots,** fix what the report flags, and show the user the path `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0129/progress/mockup/index.html`.
- [x] **Step 4: Rounds with the user.** Each correction is one change, one line back, then wait (the fast tuning loop). Every visible decision the user makes is recorded in the spec's Decisions or Amendments.
- [x] **Step 5: Record the approval.** Add the line `Mockup approved <date>: progress/mockup/index.html beside this file.` under the spec's title, and commit the spec with `docs: record the DEV-0129 mockup approval`.

### Testing

- [x] **Unit** · N/A: a static design file.
- [x] **Feature** · N/A: a static design file.
- [x] **Verification** · The user approved the mockup, and the spec's title line records the date. Approved 2026-11-24.

##### Manual *(covers no VP: the mockup is the design gate before VP-1, VP-6 and VP-7)*

1. Open `file:///storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0129/progress/mockup/index.html` in Chrome.
2. Expect the Tickets page at 1440 px, light theme, on page 2 with "51 to 100 of 183" and the footer on one line.
3. Set Width to 390; expect the two-line footer with "Page 2 of 4" and no sideways scroll.
4. Set Data to 500 tickets and Page to 5; expect "1 … 4 5 6 … 10".
5. Set Theme to dark at both widths; expect the same layout in the dark tokens.
6. Cleanup: nothing; the folder is gitignored.

## Phase 2: `DataTable` pages its rows

The generic parts: the `Pagination` control, the inline `SelectField`, the `DataTableFooter` and the paging in `DataTable`. They are proven by unit tests on their own; the Tickets page does not page yet because it passes no page props until Phase 3.

### Task 2: `usePagination` and `Pagination`

**Kind:** core (the slot rule decides which pages a viewer can reach)
**Breaking cases:** page 4 of 10 must give `[1, 2, 3, 4, 5, 'end', 10]` and page 7 of 10 `[1, 'start', 6, 7, 8, 9, 10]` (the edges of the window, targets an off-by-one at the switch between the three shapes); a length of 8 must already use the window, and a length of 7 must not (the boundary, targets `<` written for `<=`)

**Files:**

- Create: `web/src/composables/usePagination.js`
- Create: `web/src/components/controls/Pagination.vue`
- Test: `web/tests/usePagination.test.js`, `web/tests/Pagination.test.js`

**Interfaces:**

- Consumes: `useMediaQuery(query: string) => Ref<boolean>` from `web/src/composables/useMediaQuery.js`; `Button` props `variant`, `size`, `icon`, `disabled`, `aria-label`.
- Produces: `usePagination(props: { modelValue: number, length: number }) => { slots: ComputedRef<(number | 'start' | 'end')[]>, isPhone: Ref<boolean> }`, where `'start'` and `'end'` are the ellipses before and after the current page's neighbours.
- Produces: `<Pagination :model-value="page" :length="pageCount" @update:model-value="…" />`.

The slot rule, verbatim:

```js
const slots = computed(() => {
  const { modelValue: page, length } = props;
  if (length <= 7) return Array.from({ length }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 'end', length];
  if (page >= length - 3) return [1, 'start', length - 4, length - 3, length - 2, length - 1, length];
  return [1, 'start', page - 1, page, page + 1, 'end', length];
});
```

- [x] **Step 1: Write the tests.** `usePagination.test.js`: "lists every page up to seven" (`length` 7 gives `[1..7]`), "windows eight pages and more" (`length` 8, page 1 gives `[1, 2, 3, 4, 5, 'end', 8]`), "keeps the window at the start through page 4", "centres the window on a middle page" (page 5 of 10 gives `[1, 'start', 4, 5, 6, 'end', 10]`), "keeps the window at the end from length minus 3" (page 7 of 10). `Pagination.test.js`: "is a nav named Pagination" (`nav[aria-label="Pagination"]`), "marks the current page" (only the page 2 button has `aria-current="page"`), "names its buttons" ("Previous page", "Next page", "Page 3"), "disables Previous on the first page and Next on the last", "emits the page pressed" (pressing "Page 3" and Next on page 1 emit `update:modelValue` with 3 and 2), "hides each ellipsis from assistive technology" (`aria-hidden="true"`), "draws Page N of M on a phone" (with `matchMedia` mocked true, the text "Page 2 of 4" and no page number buttons).
- [x] **Step 2: Run them, watch them fail** on their assertions against a stub `usePagination` that returns `{ slots: computed(() => []) }` and a stub `Pagination.vue` with an empty `nav`:

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/usePagination.test.js tests/Pagination.test.js
  ```

- [x] **Step 3: Implement.** `usePagination.js` with the rule above and `useMediaQuery('(max-width: 760px)')`. `Pagination.vue`: a `Flex` with `tag="nav"`, `align="center"`, `gap="x-small"`, `aria-label="Pagination"` and class `.pagination`; Previous is a `Button` (`variant="ghost"`, `size="small"`, `icon`, `aria-label="Previous page"`, disabled on page 1) with `IconChevronLeft`; each number slot is a `Button` (`size="small"`, class `.pagination-page`, `aria-label="Page N"`, `aria-current="page"` and the approved current look on the current page); each `'start'` or `'end'` slot is a `Block` tag `span` with class `.pagination-gap`, `aria-hidden="true"`, text `…`; Next mirrors Previous with `IconChevronRight` and "Next page". While `isPhone`, the number slots are replaced by a `Block` tag `span` with class `.pagination-status` reading "Page N of M". Spacing, sizes and the current page's look come from the approved mockup.
- [x] **Step 4: Run them, watch them pass** with the same command, then `npm run lint`.
- [x] **Step 5: Commit.** `feat(web): add the Pagination control`

### Task 3: `SelectField` draws its label inline

**Kind:** peripheral (layout and a passed-through size)
**Breaking cases:** N/A: two props passed to existing markup; Phase 3 Manual step 6 checks the label beside the menu at 1440 px and 390 px.

**Files:**

- Modify: `web/src/components/controls/SelectField.vue`
- Test: `web/tests/SelectField.test.js`

**Interfaces:**

- Consumes: `SelectButton` prop `size: 'small' | 'default'`.
- Produces: `SelectField` props `inline: boolean` (default false) and `size: 'small' | 'default'` (default `'default'`).

- [x] **Step 1: Add the tests.** "lays its label beside the button with inline" (the root has `.select-field-inline`); "passes its size to the button" (`size="small"` gives the `SelectButton` the class `.select-button-small`).
- [x] **Step 2: Implement.** Declare both props with a JSDoc comment each after the spread factories. The root `Grid` gets `.select-field-inline` while `inline`; the scoped style lays it out as one row (`grid-auto-flow: column`, `align-items: center`, `justify-content: start`) with the label's normal weight and the dim text as the mockup draws it. Pass `size` to `SelectButton`.
- [x] **Step 3: Run the tests and lint:**

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/SelectField.test.js
  npm run lint
  ```

- [x] **Step 4: Commit.** `feat(web): let SelectField draw its label inline`

### Task 4: `useDataTableFooter` and `DataTableFooter`

**Kind:** core (the range is the page's only count)
**Breaking cases:** 183 items at 50 on page 4 must read "151 to 183 of 183" (a short last page, targets `page * itemsPerPage` printed as the end); a page size change must announce the range of page 1 at the new size, after the props change (reused state, targets announcing the old range before the parent updates)

**Files:**

- Create: `web/src/composables/useDataTableFooter.js`
- Create: `web/src/components/display/DataTableFooter.vue`
- Test: `web/tests/useDataTableFooter.test.js`, `web/tests/DataTableFooter.test.js`

**Interfaces:**

- Consumes: `useAnnounce() => { announce: (text: string) => Promise<void> }`; `SelectField` props `label`, `name`, `items` (`{ key: string, label: string, checked: boolean }[]`), `value`, `inline`, `size`, `hideDetails`, events `pick(key: string)` and `step(key: string)`; `<Pagination :model-value :length @update:model-value>`.
- Produces: `useDataTableFooter(props: { page: number, itemsPerPage: number, itemsPerPageOptions: number[], itemsLength: number }, emit) => { range: ComputedRef<string>, length: ComputedRef<number>, sizeItems: ComputedRef<{ key: string, label: string, checked: boolean }[]>, setPage: (page: number) => void, setItemsPerPage: (key: string) => void }`.
- Produces: `<DataTableFooter :page :items-per-page :items-per-page-options :items-length @update:page @update:items-per-page />`.

Rules, verbatim:

```js
const length = computed(() => Math.max(1, Math.ceil(props.itemsLength / props.itemsPerPage)));
const range = computed(() => {
  const first = (props.page - 1) * props.itemsPerPage + 1;
  const last = Math.min(props.page * props.itemsPerPage, props.itemsLength);
  return `${first} to ${last} of ${props.itemsLength}`;
});
```

The announcement waits for the parent: `setPage` and `setItemsPerPage` set a pending flag and emit; a `watch(() => [props.page, props.itemsPerPage], …, { flush: 'post' })` announces `Showing ${range.value}` and clears the flag only while it is set. A change that did not come from the footer (a clamp, a reset, a live update) announces nothing.

- [x] **Step 1: Write the tests.** `useDataTableFooter.test.js`: "reads the range of the first, a middle and the last page" (183 at 50: "1 to 50 of 183", "51 to 100 of 183", "151 to 183 of 183"); "counts at least one page" (0 items gives `length` 1); "checks the current size" (`sizeItems` for 50 of `[25, 50, 100]`); "announces the range after a page change from the footer" (`setPage(2)`, then the props change, then `announce` called with "Showing 51 to 100 of 183"); "announces nothing for a page change from outside" (props change with no `setPage`). `DataTableFooter.test.js`: "shows the range"; "leaves out the Pagination on one page" (40 items at 50); "emits update:page from the Pagination"; "emits update:itemsPerPage as a number from the menu's pick and step" (key `'25'` emits 25).
- [x] **Step 2: Run them, watch them fail** against stubs (`range` returning `''`, an empty footer):

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/useDataTableFooter.test.js tests/DataTableFooter.test.js
  ```

- [x] **Step 3: Implement.** `useDataTableFooter.js` with the rules above and `@param` and `@returns`. `DataTableFooter.vue`: a `Flex` (`align="center"`, `justify="space-between"`, `wrap`, `gap` from the mockup) with class `.data-table-footer`, holding a `SelectField` (`label="Rows per page"`, `name="Rows per page"`, `inline`, `size="small"`, `hide-details`, `:items="sizeItems"`, `:value="String(itemsPerPage)"`, `@pick` and `@step` calling `setItemsPerPage`), a `Block` tag `span` with class `.data-table-footer-range` showing `range`, and `Pagination` (`v-if="length > 1"`, `:model-value="page"`, `:length="length"`, `@update:model-value="setPage"`). At 760 px and narrower the scoped style puts the menu and the range on the first line and the `Pagination` alone on the second, as the approved mockup draws it.
- [x] **Step 4: Run them, watch them pass** with the same command, then `npm run lint`.
- [x] **Step 5: Commit.** `feat(web): add DataTableFooter`

### Task 5: `DataTable` pages its rows

**Kind:** core (which rows a viewer sees, the clamp and the resets)
**Breaking cases:** a live update that drops the list from 183 to 120 rows while on page 4 must emit `update:page` with 3, and the same drop while `loading` must emit nothing (sequence of edits, targets a clamp during a load); a heading press on page 3 must emit `update:page` with 1, and a second press on page 1 must emit nothing (reused state, targets an emit loop)

**Files:**

- Modify: `web/src/composables/useDataTable.js`
- Modify: `web/src/components/display/DataTable.vue`
- Test: `web/tests/useDataTable.test.js`, `web/tests/DataTable.test.js`

**Interfaces:**

- Consumes: `useDataTable(props, root, onSort, onRow)` as it is today, where `props` gains `page: number`, `itemsPerPage: number`, `loading: boolean`; `<DataTableFooter :page :items-per-page :items-per-page-options :items-length @update:page @update:items-per-page />`.
- Produces: `useDataTable(props, root, onSort, onRow, onPage, onItemsPerPage)` returning today's fields plus `sorted: ComputedRef<object[]>`, `pageCount: ComputedRef<number>`, `setPage: (page: number) => void` and `setItemsPerPage: (size: number) => void`; `shown` is now the rows of the current page.
- Produces: `DataTable` props `page` (Number, default 1), `itemsPerPage` (Number, default 10), `itemsPerPageOptions` (Array, default `() => [10, 25, 50, 100]`), events `update:page(page: number)` and `update:itemsPerPage(size: number)`.

Rules, verbatim:

```js
const sorted = computed(() => sortItems(props.items, props.sortBy, props.customKeySort));
const pageCount = computed(() => Math.max(1, Math.ceil(sorted.value.length / props.itemsPerPage)));
const shown = computed(() => {
  const start = (props.page - 1) * props.itemsPerPage;
  return sorted.value.slice(start, start + props.itemsPerPage);
});
// The page moves to the last page when the rows shrink below it, but never while loading.
watch(
  [pageCount, () => props.page, () => props.loading],
  () => {
    if (!props.loading && props.page > pageCount.value) onPage(pageCount.value);
  },
  { immediate: true },
);
// A new sort or page size starts again from page 1.
watch([() => props.sortBy, () => props.itemsPerPage], () => {
  if (props.page !== 1) onPage(1);
}, { deep: true });
```

Focus after a footer page change waits for the new rows: `setPage` sets a pending flag and calls `onPage`; a `watch(() => props.page, …, { flush: 'post' })` focuses `rowAt(0)` and sets `focused` to the first shown row's value, then clears the flag, only while it is set.

- [x] **Step 1: Write the tests.** `useDataTable.test.js`: "shows the rows of the current page" (120 items, page 2 at 50 gives items 51 to 100 in sort order); "sorts across every page" (a sort puts the last item first on page 1); "counts the pages" (120 at 50 is 3; 0 items is 1); "moves to the last page when the rows shrink" (page 4 of 183, items cut to 120, `onPage` called with 3); "keeps the page while loading" (`loading` true, nothing called); "starts again from page 1 on a new sort" and "on a new page size"; "calls nothing when already on page 1"; "moves Home and End within the page" (End on page 2's first row focuses page 2's last row). `DataTable.test.js`: "draws the footer under the rows"; "draws no footer while loading"; "draws no footer with no rows"; "emits update:page from the footer"; "focuses the first row of the new page once the page changes" (emit, then set the `page` prop, then the first row of the new page holds focus).
- [x] **Step 2: Run them, watch them fail** on their assertions (today's `shown` returns every row and no footer is drawn):

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/useDataTable.test.js tests/DataTable.test.js
  ```

- [x] **Step 3: Implement.** In `useDataTable.js`, rename today's sorted list to `sorted`, add `pageCount`, `shown`, the two watchers, `setPage` with the pending focus, and `setItemsPerPage(size)` calling `onItemsPerPage(size)`; update the JSDoc `@param props` and `@returns`. In `DataTable.vue`, declare the three props with a JSDoc comment each, add `update:page` and `update:itemsPerPage` to the `@type` and `defineEmits`, pass `(page) => emit('update:page', page)` and `(size) => emit('update:itemsPerPage', size)` to `useDataTable`, and draw `DataTableFooter` after `PlainTable` inside the `Sheet` while `!props.loading && sorted.length`, with `:items-length="sorted.length"`, `@update:page="setPage"` and `@update:items-per-page="setItemsPerPage"`.
- [x] **Step 4: Run them, watch them pass** with the same command, then the whole suite and lint:

  ```
  npm test
  npm run lint
  ```

- [x] **Step 5: Commit.** `feat(web): page DataTable's rows`

### Testing

- [x] **Unit** · `web/tests/usePagination.test.js` (the window at the start, middle and end, 7 and 8 pages); `web/tests/useDataTableFooter.test.js` (the range on the first, a middle and a short last page, the announcement only after a footer change); `web/tests/useDataTable.test.js` (the page cut, the count, the clamp held while loading, the resets, Home and End on a page).
- [x] **Feature** · `web/tests/Pagination.test.js` (nav name, `aria-current`, names, disabled ends, emits, phone status); `web/tests/DataTableFooter.test.js` (range, one page, emits); `web/tests/DataTable.test.js` (the footer shown and hidden, focus after a page change); `web/tests/SelectField.test.js` (inline, size).
- [x] **Verification** · Spec VP-1's unit-test bar (the `useDataTable`, `Pagination`, `usePagination` and `DataTableFooter` tests pass); VP-1 in the browser is checked in Phase 3, when the Tickets page passes the page props. Run 2026-11-24 at fc7698f: the eight Phase 2 test files 97 passed; `npm test` and `npm run lint` exit 0. AC-1, AC-5 to AC-10: pass in unit tests (VP-1); the browser half of VP-1 stays open in Phase 3.

##### Manual

N/A: the Tickets page passes no page props until Phase 3, so nothing pages in the browser yet; Phase 3's Manual covers VP-1 to VP-8.

## Phase 3: The Tickets page pages

The page in the address, the page size in the saved view, the page kept when a ticket opens and closes, and the Tickets table bound to them. This phase ships the feature.

### Task 6: `usePageUrl`

**Kind:** core (reads and writes the address)
**Breaking cases:** `?page=2.5`, `?page=0`, `?page=-2`, `?page=abc` and `?page=1` must each read 1 and be removed from the address with the other query keys kept (bad input, targets `parseInt` reading `2.5` as 2); a reset while on page 1 with no `page` key must not call `router.replace` (reused state, targets a replace on every keystroke)

**Files:**

- Create: `web/src/composables/usePageUrl.js`
- Test: `web/tests/usePageUrl.test.js`

**Interfaces:**

- Consumes: `useRoute()` (`path`, `query`) and `useRouter()` (`replace`) from `vue-router`.
- Produces: `usePageUrl(resetOn: (import('vue').Ref<unknown> | object)[]) => import('vue').WritableComputedRef<number>`.

Rules, verbatim:

```js
// A whole number of 1 or more is a page; anything else reads as page 1.
const readPage = (value) => (typeof value === 'string' && /^[1-9]\d*$/.test(value) ? Number(value) : 1);

const write = (n) => {
  const { page: _drop, ...rest } = route.query;
  const query = n > 1 ? { ...rest, page: String(n) } : rest;
  if (String(route.query.page ?? '') === String(query.page ?? '')) return;
  router.replace({ path: route.path, query });
};
```

On setup, and whenever `route.query.page` changes, a `page` key that reads as 1 is removed with `write(1)`. `resetOn` is watched with `{ deep: true }`; a change calls `write(1)`.

- [x] **Step 1: Write the tests,** mocking `vue-router` with a hoisted `route` and `replace` as `web/tests/useTicketRoute.test.js` does with `push`: "reads a whole page from the address" (`'3'` gives 3); "reads every other value as page 1" (`undefined`, `'0'`, `'-2'`, `'abc'`, `'2.5'`, `'1'`); "removes a page that reads as 1, keeping the other keys" (`{ page: '0', x: 'y' }` replaces with `{ x: 'y' }`); "writes a page with replace" (setting 4 replaces with `{ page: '4' }` on the same path); "drops the key for page 1"; "returns to page 1 when a ref in resetOn changes" and "when a reactive object in resetOn changes deep"; "replaces nothing on a reset already on page 1".
- [x] **Step 2: Run them, watch them fail** against a stub returning `computed(() => 1)`:

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/usePageUrl.test.js
  ```

- [x] **Step 3: Implement** `usePageUrl.js` with the rules above, a writable `computed` (`get` reads `readPage(route.query.page)`, `set` calls `write`), and `@param` and `@returns`.
- [x] **Step 4: Run them, watch them pass** with the same command, then `npm run lint`.
- [x] **Step 5: Commit.** `feat(web): keep a page number in the address with usePageUrl`

### Task 7: `useTicketRoute` keeps the page

**Kind:** core (opening and closing a ticket changes the address)
**Breaking cases:** on `/tickets?page=3` opening `DEV-0042` must push `{ path: '/tickets/DEV-0042', query: { page: '3' } }`, and closing must push `{ path: '/tickets', query: { page: '3' } }` (the real entry point, targets the page lost on the round trip); on the board with filters and a page, both kinds of key must be kept (two query sources, targets one overwriting the other)

**Files:**

- Modify: `web/src/composables/useTicketRoute.js`
- Test: `web/tests/useTicketRoute.test.js`

**Interfaces:**

- Consumes: `pickFilterQuery(query: object) => object` from `useFilterQuery(keys, NONE)`.
- Produces: unchanged signatures `open(code: string)` and `close()`; `go(path)` now pushes `{ path, query: { ...(board ? pickFilterQuery(route.query) : {}), ...(route.query.page ? { page: route.query.page } : {}) } }`.

- [x] **Step 1: Write the tests** in the existing `describe('the ticket route')`: "keeps the page when a ticket opens and closes on the Tickets page" (the first breaking case); "keeps the filters and the page on the board".
- [x] **Step 2: Run them, watch them fail** (today's `go` pushes `{ path }` with no query on the Tickets page):

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/useTicketRoute.test.js
  ```

- [x] **Step 3: Implement** the new `go` in `useTicketRoute.js` and update its JSDoc sentence on what the address keeps.
- [x] **Step 4: Run them, watch them pass** with the same command.
- [x] **Step 5: Commit.** `feat(web): keep the page when a ticket opens or closes`

### Task 8: `useTicketsView` keeps the page size

**Kind:** core (browser storage restore)
**Breaking cases:** a stored view with `itemsPerPage: 30` and a valid sort must restore the sort and 50 rows (partly bad storage, targets one bad key resetting the whole view); turning Show archived on must make `isArchivePending` true until the fetch settles, and a live refetch afterwards must leave it false (reused state, targets skeleton rows on every live update)

**Files:**

- Modify: `web/src/composables/useTicketsView.js`
- Test: `web/tests/useTicketsView.test.js`

**Interfaces:**

- Consumes: today's `restore`, `save`, `archived`, `isArchiveLoaded`, `archiveError`, `isFetchingArchive`.
- Produces: `useTicketsView()` adds `itemsPerPage: Ref<number>` (default 50, saved) and `isArchivePending: ComputedRef<boolean>`, where `isArchivePending = archived.value && !isArchiveLoaded.value && !archiveError.value`.

- [x] **Step 1: Write the tests:** "keeps 50 rows per page by default"; "saves the page size" (setting 25 stores `itemsPerPage: 25` in `diskette.tickets.view`); "restores a page size of 25, 50 or 100"; "keeps 50 for any other stored value and restores the rest" (the first breaking case); "is pending until the first archived fetch settles" (the second breaking case). Update the two existing `toEqual` assertions on the stored object to include `itemsPerPage: 50`.
- [x] **Step 2: Run them, watch them fail:**

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/useTicketsView.test.js
  ```

- [x] **Step 3: Implement.** A module-level `itemsPerPage = ref(50)` beside `sortBy`; in `restore`, `if ([25, 50, 100].includes(saved.itemsPerPage)) itemsPerPage.value = saved.itemsPerPage;`; `save` and its watcher in `wire()` include `itemsPerPage`; add `isArchivePending`; return both and add them to the `@returns` block.
- [x] **Step 4: Run them, watch them pass** with the same command, then `npm test` and `npm run lint`.
- [x] **Step 5: Commit.** `feat(web): remember the Tickets page's page size`

### Task 9: The Tickets table pages

**Kind:** peripheral (wiring the parts the earlier tasks tested)
**Breaking cases:** a reload of `/tickets?page=3` with Show archived on must still show page 3 once the archived list loads (the real entry point, targets a clamp against the board list); a search keystroke on page 3 must show page 1 of the matches (sequence of edits, targets a page past the filtered rows). Phase 3 Manual steps 7 and 9 run both, and User Testing Guide step 7 runs the second.

**Files:**

- Modify: `web/src/components/tickets/TicketsTable.vue`
- Test: `web/tests/TicketsMainWindow.test.js`

**Interfaces:**

- Consumes: `usePageUrl(resetOn) => WritableComputedRef<number>`; `useTicketsView()` fields `text`, `filters`, `archived`, `itemsPerPage`, `isArchivePending`; `DataTable` props `page`, `itemsPerPage`, `itemsPerPageOptions`, `loading`.
- Produces: the Tickets page's table bound to the address and the saved page size.

- [x] **Step 1: Implement.** In `TicketsTable.vue`: `const page = usePageUrl([text, filters, archived]);`, then on `DataTable` add `v-model:page="page"`, `v-model:items-per-page="itemsPerPage"`, `:items-per-page-options="[25, 50, 100]"` and set `:loading="state === 'loading' || isArchivePending"`. Update the component's JSDoc sentence to say the table shows one page.
- [x] **Step 2: Add the test** in `TicketsMainWindow.test.js`, with the router mocked as the file already does: "pages the Tickets table" (60 tickets show 50 rows and "1 to 50 of 60"; pressing Next calls `replace` with `{ page: '2' }`).
- [x] **Step 3: Run the suite and lint:**

  ```
  cd /storage/development/lioneil/diskette/web
  npm test
  npm run lint
  cd ..
  go test ./...
  ```

- [x] **Step 4: Commit.** `feat(web): page the Tickets table`

### Testing

- [x] **Unit** · `web/tests/usePageUrl.test.js` (good and bad values, the replace keeping other keys, page 1 dropping the key, resets from a ref and a reactive object); `web/tests/useTicketsView.test.js` (the page size saved, restored and defaulted, `isArchivePending`).
- [x] **Feature** · `web/tests/useTicketRoute.test.js` (the page kept on open and close, with the board's filters); `web/tests/TicketsMainWindow.test.js` (the footer on the page, Next writing the address).
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4, VP-5, VP-6, VP-7 and VP-8: tick only after each Verified when holds (the `verification` skill). Run 2026-11-24 at b2dbaf3 in headless Chromium (`docs/sdd/DEV-0129-verification-report.md`); the archived hold of AC-24 re-checked with 100 archived tickets during the guide rehearsal (`docs/sdd/DEV-0129-rehearsal-report.md`): two pages off, four on, a reload of page 4 kept `?page=4`. `npm test` 1998 passed and `npm run lint` clean at 6ec922c.
  - AC-1 to AC-10: pass (VP-1); AC-11 to AC-13: pass (VP-2); AC-14 to AC-20: pass (VP-3); AC-21 to AC-24: pass (VP-4); AC-25: pass (VP-5); AC-26 to AC-35 and AC-40: pass (VP-6), range contrast 5.92 and 5.85; AC-36 to AC-38: pass (VP-7); AC-39: pass (VP-8), worst of six 88 ms Title, 88 ms search key, 80 ms Priority pick, 96 ms Next.
  - Looks against the mockup: page buttons 33 by 29 px and Previous and Next 28 px at 1440 px, 44 px at 390 px (the mockup draws 32 px and 40 px); tighter gaps between the page buttons; the Rows per page button keeps the select's gray fill in the light theme; at 390 px its menu opens as the board's bottom sheet.

##### Manual *(covers VP-1 to VP-8)*

1. From `/storage/development/lioneil/diskette`, build:

   ```
   cd web
   npm run build
   cd ..
   go build -o /tmp/diskette ./cmd/diskette
   ```

2. Make a scratch copy of this repository's tickets and count them (expect a number from 151 to 200, called N below):

   ```
   rm -rf /tmp/pagination-try
   mkdir /tmp/pagination-try
   cp -a .diskette docs /tmp/pagination-try/
   cd /tmp/pagination-try
   /tmp/diskette list --json | jq length
   ```

3. In `/tmp/pagination-try` run `/tmp/diskette serve --port 7771` in the foreground and open `http://127.0.0.1:7771/tickets` in Chrome at 1440 px with the default view (clear `localStorage['diskette.tickets.view']` in DevTools first).
4. VP-1: expect 50 rows, "1 to 50 of N" and the buttons Previous (disabled), 1, 2, 3, 4 and Next; press Next, then 4, then Previous; expect "51 to 100 of N", "151 to N of N" with Next disabled, then "101 to 150 of N"; expect no count in the header. Choose Priority High; expect "1 to M of M" and no page buttons; press Clear.
5. VP-3: on page 3 expect `?page=3`; reload; expect page 3; open a row; expect `/tickets/<code>?page=3`; press Escape; expect `/tickets?page=3`; press the sidebar's Board, then the browser's Back; expect page 3. In DevTools run `history.length` just before a Next press and again just after it; expect the same number (an address typed or a link followed adds an entry, as it should). Open `http://127.0.0.1:7771/tickets?page=0`, then `?page=abc`, then `?page=2.5`; expect page 1 with no `page` in the address each time.
6. VP-2: pick 25 in Rows per page; expect 25 rows, page 1 and "1 to 25 of N"; reload; expect 25. In DevTools set `localStorage['diskette.tickets.view']` to `{"itemsPerPage":30,"sortBy":[{"key":"title","order":"asc"}]}` and reload; expect 50 rows sorted by Title. Expect the label "Rows per page" beside the menu, as the approved mockup draws it.
7. VP-4: on page 3 press `/` to open the search field and type `a`; expect page 1. Go back to page 3 and choose a filter, press a heading, turn Show archived on, and change Rows per page, going back to page 3 before each; expect page 1 after each. Turn Show archived off, set Rows per page to 50 and press Updated twice (ascending, then descending). On page 3, in a second terminal in `/tmp/pagination-try` run `/tmp/diskette edit DEV-0001 --priority Low`; expect page 3 kept.
8. VP-6 and VP-7: with the keyboard only, press End on a row to focus the page's last row, then Tab; expect Rows per page, Previous, the page numbers and Next in order. Press Down on the closed Rows per page button; expect 100 rows per page without the menu opening; press Up; expect 50 again. Press Enter on page 2; expect focus on the first row and the app's live region reading "Showing 51 to 100 of N" (DevTools Accessibility pane). Tab to Next and press Space; expect page 3. Press End on a row; expect the page's last row. Open a row, press Escape; expect focus back on it. In the Accessibility pane expect the `nav` named "Pagination", `aria-current="page"` on the current page and the names "Previous page", "Next page" and "Page 3". Check the range text's contrast with DevTools' color picker in both themes (at least 4.5:1), and hover, focus and the open menu in both themes. Resize to 390 px on page 2; expect the menu and the range on the first line, Previous, "Page 2 of 4" and Next on the second, and `document.documentElement.scrollWidth === window.innerWidth`. Resize back to 1440 px.
9. VP-4: go to page 4 (the last). In the second terminal delete tickets until N falls under 151:

   ```
   cd /tmp/pagination-try
   for c in $(/tmp/diskette list --json | jq -r '.[-40:][].code'); do /tmp/diskette delete "$c" --hard --yes; done
   ```

   Two epics refuse a hard delete ("move them to another epic first"), which is expected. Expect the table on page 3, the new last page, and `?page=3`. Then archive 60 tickets, so the list with Show archived on has a page more than the board's list:

   ```
   for c in $(/tmp/diskette list --json | jq -r '.[:60][].code'); do /tmp/diskette delete "$c" --yes; done
   ```

   Expect two pages with Show archived off. Turn Show archived on; expect three pages; go to page 3 and reload; expect skeleton rows, then page 3 with `?page=3` kept (the board's list alone has two pages, so a clamp against it would show page 2).
10. VP-5: search `zzz`; expect "No tickets match" and no footer. In DevTools block `*/api/v1/tickets*` (Network request blocking) and reload; expect skeleton rows and no footer, then "Cannot load the tickets." and no footer; remove the block. Stop the server; make an empty project and serve it:

   ```
   rm -rf /tmp/pagination-empty
   mkdir /tmp/pagination-empty
   cd /tmp/pagination-empty
   /tmp/diskette init --key EM --name Empty
   /tmp/diskette serve --port 7773
   ```

   Open `http://127.0.0.1:7773/tickets`; expect "No tickets yet." and no footer. Stop the server.
11. VP-8: make a 500-ticket copy and serve it:

    ```
    rm -rf /tmp/pagination-speed
    cp -a /tmp/pagination-try /tmp/pagination-speed
    cd /tmp/pagination-speed
    n=$(/tmp/diskette list --json | jq length)
    for i in $(seq 1 $((500 - n))); do /tmp/diskette new "Speed check ticket $i" > /dev/null; done
    /tmp/diskette serve --port 7772
    ```

    Open `http://127.0.0.1:7772/tickets` at 1440 px with 50 rows per page; expect "1 to 50 of 500" and the buttons "1 2 3 4 5 … 10"; go to page 5 and expect "1 … 4 5 6 … 10", then page 10 and expect "1 … 6 7 8 9 10" (VP-1's window). In the DevTools Performance panel record six runs each of pressing Title, typing `x` in the search field, choosing Priority High, and pressing Next; expect each interaction's duration (input to next paint) at 200 ms or less, the worst of six. Stop the server.
12. Cleanup: stop every server with Ctrl+C, then:

    ```
    rm -rf /tmp/pagination-try /tmp/pagination-empty /tmp/pagination-speed /tmp/pagination-mockup
    ```

## User Testing Guide

*Rehearsed 2026-11-24: driven once, 4 steps corrected and re-driven.*
*Needs you: nothing.*

### Setup

1. Done already: `/tmp/diskette` holds this branch. To redo it, from `/storage/development/lioneil/diskette`:

   ```
   cd web
   npm run build
   cd ..
   go build -o /tmp/diskette ./cmd/diskette
   ```

2. Done already: `/tmp/pagination-try` holds a copy of this repository's tickets. To redo it:

   ```
   rm -rf /tmp/pagination-try
   mkdir /tmp/pagination-try
   cp -a /storage/development/lioneil/diskette/.diskette /storage/development/lioneil/diskette/docs /tmp/pagination-try/
   ```

3. Done already: `/tmp/pagination-speed` holds 500 tickets. To redo it:

   ```
   rm -rf /tmp/pagination-speed
   cp -a /tmp/pagination-try /tmp/pagination-speed
   cd /tmp/pagination-speed
   n=$(/tmp/diskette list --json | jq length)
   for i in $(seq 1 $((500 - n))); do /tmp/diskette new "Speed check ticket $i" > /dev/null; done
   ```

4. In `/tmp/pagination-try`, run `/tmp/diskette serve --port 7771` in the foreground and open `http://127.0.0.1:7771/tickets` in Chrome at 1440 px.

### Walkthrough *(covers VP-1 to VP-8)*

1. US-1: expect 50 rows and, under the table, "Rows per page 50", "1 to 50 of 183" (the copy's count) and the page buttons.
2. US-2: press Next; expect "51 to 100 of 183" and page 2 marked current. Press 4; expect "151 to 183 of 183" with Next disabled. Press Previous; expect page 3.
3. US-4: expect `?page=3` in the address. Reload; expect page 3.
4. US-4: open any row; expect the address `/tickets/<code>?page=3`. Press Escape; expect `/tickets?page=3` and focus on that row.
5. US-4: press Board in the sidebar, then the browser's Back; expect page 3.
6. US-3: pick 25 in Rows per page; expect page 1, 25 rows and "1 to 25 of 183". Reload; expect 25 rows. Pick 50 again.
7. US-5: go to page 3, press the magnifier in the header (or `/`) and type `plan`; expect page 1 of the matches (32 of 183, one page).
8. US-5: clear the search, go to page 3, press the Title heading; expect page 1, sorted by Title.
9. US-6: go to page 3. In a second terminal in `/tmp/pagination-try` run `/tmp/diskette edit DEV-0001 --priority Low`; expect page 3 kept.
10. US-6: go to page 4. In the second terminal remove the last 40 tickets:

    ```
    cd /tmp/pagination-try
    for c in $(/tmp/diskette list --json | jq -r '.[-40:][].code'); do /tmp/diskette delete "$c" --hard --yes; done
    ```

    Two epics refuse a hard delete ("move them to another epic first"), which is expected; 145 tickets remain. Expect page 3, now the last, and `?page=3`.
11. US-7: with the keyboard, Tab from the table to Rows per page, Previous, the numbers and Next; press Enter on a page number; expect focus on the first row of that page.
12. US-8: resize the window to 390 px; expect the menu and the range on one line, Previous, "Page 3 of 3" and Next on the next, and no sideways scroll. Switch to the dark theme (Settings, Theme, Dark) and check both lines.
13. US-9: stop the server. In `/tmp/pagination-speed` run `/tmp/diskette serve --port 7772` and open `http://127.0.0.1:7772/tickets` at 1440 px; expect "1 to 50 of 500" and "1 2 3 4 5 … 10". Press Title, type a letter in the search field, and press Next; expect each change to show at once (under 200 ms). Stop the server.

### Cleanup

1. Stop the server with Ctrl+C if one is running, then:

   ```
   rm -rf /tmp/pagination-try /tmp/pagination-speed
   ```
