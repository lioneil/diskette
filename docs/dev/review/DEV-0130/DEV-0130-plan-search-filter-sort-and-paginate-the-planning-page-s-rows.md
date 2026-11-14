# Filter and sort the Planning page's rows

**Goal:** give the Planning page the board's filter menus, a sort control with a direction and a Done last toggle, the moves that go with them, and a phone fold, as the spec `DEV-0130-spec-search-filter-sort-and-paginate-the-planning-page-s-rows.md` in this folder states.

**Architecture:** the Planning page keeps its own view state (`usePlanningView.js`, saved under `diskette.planning.view`) and shares the filter test, the comparisons and the menu values with the board through a new `useTicketView.js`. Each group's rows go through three lists: `rowsFor` (rank order, which the server and the rank preview read), `viewRowsFor` (sorted, Done split) and `shownRowsFor` (filtered). Moves made on the view are mapped back to a rank-order position by anchors within the ticket's own part, so the server, the CLI and the MCP tools do not change.

**Tech stack:** Vue 3 (`<script setup>`, composables with module-level state), SortableJS, Vitest with happy-dom, ESLint with the project's `local/*` rules, Stylelint, Prettier.

## Global constraints

- Conventional Commits subject only, no trailers and no attribution of any kind, no ticket code, phase, task or criterion number in a source file, a test name or a source commit message. A commit whose diff is only files under `docs/dev/` may name `DEV-0130`.
- No em dash or en dash anywhere, code comments included. Comments and docstrings follow `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/`: a JSDoc comment on each `defineProps` key, a call-signature `@type` on `defineEmits`, `@param` and `@returns` on composables.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`: `makeLayoutProps` defaults `gap` to `default` (12 px).
- When a shared default changes, update every caller that spelled out the old value, and check every caller that relied on it.
- Never add a class, a lint suppression or a rule exception only to make lint pass. Use the primitive's prop, or fix the markup.
- Before adding a component, search for its kebab-case name as an existing class: `local/no-shared-class` gives a same-named class to the new component and fails every other user of it.
- A class is named after its component in whole words (`.planning-toolbar-filters` in `PlanningToolbar.vue`), never a `dk-` prefix; layout goes through `components/containers/`. Page containers are `*MainWindow.vue`. New UI is split into components, never inlined into a big template.
- Controls own their parts: a hint or a sub-part is a prop of the control, styled inside it.
- Uppercase text uses the sans face. Dialog and menu actions follow the existing components.
- A brief lists every visible change the user approved; any other visible difference is a regression to fix. The approved visible changes are: the Planning header spanning the main area as the Board's does, with the search, the filter menus, Clear, the divider, the sort button (an up or down arrow after the field for the direction) and Plan a sprint on one row, and the menus and the sort on a second line, pushed right, when the main area is under 1260 px; the Done split in sprint groups with a "Done · N" line above the first done row (done rows are not dimmed); the sorted line under the toolbar; the disabled top and bottom rows of the row menu while sorted; the Filter and sort button and its sheet at 760 px and below; the page's "No tickets match" with Clear filters; and nothing else.
- Servers run in the foreground and are stopped before the agent finishes; none is left running.
- Work on the branch `feature/DEV-0130-planning-filter-sort` in `/storage/development/lioneil/diskette`, made from an up-to-date `origin/main`; no worktree.
- An issue found while working this ticket is fixed in this ticket and noted in its progress notes; no new ticket.
- No per-task reviewer. One whole-branch review runs after the last phase.

## Code grounding

- Create: `web/src/composables/useTicketView.js`: the filter test, comparisons and menu values the board and the Planning page share.
- Create: `web/src/composables/usePlanningView.js`: the Planning filters, sort field, direction and Done last, saved in browser storage; the menus, the sort rows and the sort's words.
- Create: `web/src/components/planning/PlanningToolbar.vue`: the search field, filter menus, Clear and sort in the Planning header.
- Create: `web/src/components/planning/PlanningFilterMenu.vue`: the phone's Filter and sort button and its bottom sheet.
- Create: `web/src/components/planning/PlanningSortedNote.vue`: the line that says why reordering is off.
- Create: `web/src/components/planning/PlanningNoMatch.vue`: the page's "No tickets match" with Clear filters.
- Modify: `web/src/preferences.js` (the `PREFERENCES` object): add `planningView: 'diskette.planning.view'`.
- Modify: `web/src/composables/useBoardView.js:10-78` (`PRIORITY_RANK`, `NONE`, `matchesOrNone`, `matchesFilters`, `compareCodes`): import them from `useTicketView.js`; its return value does not change.
- Modify: `web/src/composables/useBoardFilters.js:25-30` (`values`): use `menuValues` from `useTicketView.js`.
- Modify: `web/src/composables/useStepSelect.js:11-22` (`stepTarget`): skip rows with `skipStep`.
- Modify: `web/src/composables/useDropMenu.js` (the `MenuItem` typedef at the top, `pick` at about line 313, `pickSub` at about line 331): `skipStep` and a per-item `keepOpen` for a submenu.
- Modify: `web/src/components/board/SortControl.vue`: take `items`, `label` and `name` as props and emit `pick` and `step`.
- Modify: `web/src/components/board/BoardToolbar.vue:50` (`<SortControl />`): pass what `useBoardSort` gives.
- Modify: `web/src/composables/usePlanningFilter.js` (`isFiltering`, `shownRowsFor`, `matchText`, `placeAmongShown`): the three lists, the menus in the filter, the mapping within a part, `clearAll`, `countShown`.
- Modify: `web/src/composables/usePlanningFilterAnnouncement.js` (`announceMatches` and its watcher): announce menu and sort changes too.
- Modify: `web/src/composables/usePlanningRowMoves.js` (`placeText` at about line 189, `toEdge` at about line 218, `onMoveKey` at about line 232): parts, sorted moves.
- Modify: `web/src/composables/usePlanningSortable.js` (`onStart` at about line 53, `drop` at about line 65, `create` at about line 90, the watchers at the end): `sort` follows `canReorder`, sorted drops send no position, the drag start announcement.
- Modify: `web/src/composables/usePlanningRowMenu.js` (`items`, the `top` and `bottom` rows): disabled while sorted, first and last of the part.
- Modify: `web/src/components/planning/PlanningMainWindow.vue:58-81` (the `PageHeader` and its `SearchInput`): `PlanningToolbar`, `PlanningSortedNote`, `PlanningNoMatch`.
- Test: `web/tests/usePlanningView.test.js` (new): sort rules, natural directions, Done split, storage.
- Test: `web/tests/usePlanningFilter.test.js`: menus filter, the mapping within a part, both clamps, `clearAll`, menu and sort announcements.
- Test: `web/tests/usePlanningRowMoves.test.js`: sorted Alt+arrows, parts in planning order, `toEdge` within a part.
- Test: `web/tests/usePlanningSortable.test.js`: `sort` option, sorted drop sends no position, drag start announcement.
- Test: `web/tests/usePlanningRowMenu.test.js`: disabled top and bottom rows with the hint.
- Test: `web/tests/useStepSelect.test.js`, `web/tests/useDropMenu.test.js`: `skipStep`, a kept-open submenu.
- Test: `web/tests/PlanningMainWindow.test.js`: no match and Clear filters, read-only viewer with filters and sort.
- Unchanged and proving the move: `web/tests/useBoardView*.test.js`, `web/tests/useFilterMenu.test.js`.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2 | VP-1 | Tasks 3, 4, 5, 11; `usePlanningFilter.test.js` |
| US-2 | AC-1, AC-3 | VP-1 | Tasks 5, 11; `usePlanningFilter.test.js` |
| US-3 | AC-4, AC-5, AC-6, AC-38, AC-40, AC-41, AC-42 | VP-2, VP-6, VP-7 | Tasks 3, 4, 10, 11; `usePlanningView.test.js`; User Testing Guide steps 3, 5 |
| US-4 | AC-7, AC-8, AC-9, AC-39 | VP-3 | Tasks 4, 5, 11; `usePlanningView.test.js`, `usePlanningFilter.test.js` (`doneFrom`) |
| US-5 | AC-10, AC-11, AC-12, AC-13, AC-14 | VP-4 | Tasks 5, 7, 8, 9; `usePlanningFilter.test.js`, `usePlanningRowMoves.test.js` |
| US-6 | AC-15, AC-16, AC-17, AC-18, AC-19 | VP-5 | Tasks 7, 8, 9, 11; `usePlanningRowMoves.test.js`, `usePlanningSortable.test.js`, `usePlanningRowMenu.test.js` |
| US-7 | AC-20, AC-21, AC-22 | VP-6 | Tasks 9, 10, 11; `useStepSelect.test.js` |
| US-8 | AC-21, AC-23, AC-24, AC-25 | VP-5, VP-6 | Tasks 6, 8; `usePlanningFilter.test.js`, `usePlanningSortable.test.js` |
| US-9 | AC-26, AC-27, AC-28 | VP-7 | Tasks 9, 11; `useDropMenu.test.js` |
| US-10 | AC-29, AC-30 | VP-8 | Task 4; `usePlanningView.test.js` |
| US-11 | AC-31, AC-32, AC-33 | VP-9 | Tasks 5, 11; `PlanningMainWindow.test.js` |
| US-12 | AC-9, AC-34, AC-35, AC-36 | VP-3, VP-10 | Tasks 5, 7; `usePlanningRowMoves.test.js` (conflict); User Testing Guide steps 7, 21, 23 |
| US-13 | AC-37 | VP-11 | Task 11; `PlanningMainWindow.test.js` |

## Confidence notes

- Shared rules: move the private helpers of `useBoardView.js:10-78` into `useTicketView.js` and keep `useBoardView`'s return value, mirroring how `usePlanningRanks.js` exposes `byRank` to both pages. Rejected: a generic view factory (rewrites the board's state). High confidence: the board's tests pin the behaviour.
- Planning view state: mirror `useBoardView.js:95-130` (module-level `reactive`, `restore`, `save`, a watcher in a detached `effectScope`). High confidence.
- Mapping within a part: extend the anchor rule of `usePlanningFilter.js:35-44` (`placeAmongShown`); the server's `insertAt` (`internal/domain/move.go:237`) places before the view member at the position or after the last, so a rank-order index from the anchors is what it expects. High confidence; the worked examples in Task 5 are the tests.
- Sorted drag: SortableJS's `sort: false` keeps a list from reordering itself while it still takes drops from the same `group` (`usePlanningSortable.js:90-110`). Medium-high confidence: the test in Task 8 checks the option and the handler; the User Testing Guide checks the real drag.
- Kept-open submenu on a phone: `useDropMenu.js` `pick` closes when `sheet` is true (about line 326); the change reads the open submenu's parent `keepOpen`. Medium confidence on focus after the pick on a phone; the guide checks it.
- Untested while planning: no code in this plan was run; each task's tests are the check.

## Phase 1: Mockup and component shapes

The approved look and the approved component shapes, before any component is written. The logic phases (2 and 3) may run while the user reviews.

### Task 1: Static mockup

**Kind:** peripheral (a throwaway HTML page)
**Breaking cases:** a toolbar at 1440 px holding the search, five filter menus with one chosen, Clear, the divider, the sort button and Plan a sprint without wrapping out of the 880 px container (targets the header overflowing); the 390 px header with the title, Plan a sprint, the search and Filter and sort with no sideways scroll (targets the phone fold).

**Files:**

- Create: `docs/dev/in-progress/DEV-0130/progress/mockup/index.html` (the `progress/` folder is gitignored)

**Interfaces:**

- Consumes: the board's tokens and component looks, copied from the running app (`web/src/styles/` and the rendered `BoardToolbar`, `FilterPopover`, `SortControl`, `SprintGroup`, `PlanningRows`).
- Produces: one HTML file with a theme switch (light, dark) and a width switch (1440, 390).

- [x] **Step 1: Build the mockup.** One static page, today's Planning page look kept, showing: the header at 1440 px with the search, Type, Priority (one value chosen, badge 1), Assignee, Label, Column, Clear, a divider, the sort button reading Priority with its direction, and Plan a sprint; the sort menu open with Planning order, Priority (checked), Points, Type, Assignee, Code, Last update, a separator, Ascending (checked), Descending, a separator, Done last (checked); the sorted line "Sorted by Priority. Drag a row onto another group to move it."; an active sprint with two open rows and two done rows after them; a Backlog group whose header reads "8 tickets, 21 points · 3 of 8 match"; a group reading "No tickets match"; the page-level "No tickets match" with Clear filters as a second state; and at 390 px the header with Filter and sort (badge 1) and its bottom sheet open on Priority's values. Both themes.
- [x] **Step 2: Show the user.** Publish the mockup as a private Artifact (or hand over the absolute path `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0130/progress/mockup/index.html`), list where it differs from today's page, and wait for approval. Record the approved choices (where the sorted line is drawn, how the button shows the direction, how the no-match state looks) in the progress note `docs/dev/in-progress/DEV-0130/progress/` and in the Amendments of the spec when they change a criterion.

### Task 2: Component shapes

**Kind:** peripheral (a document for approval)
**Breaking cases:** N/A: no code.

**Files:**

- Create: the shapes in the progress note `docs/dev/in-progress/DEV-0130/progress/shapes.md`

**Interfaces:**

- Consumes: the approved mockup.
- Produces: one pseudo-code shape per new or changed component: `SortControl.vue`, `PlanningToolbar.vue`, `PlanningFilterMenu.vue`, `PlanningSortedNote.vue`, `PlanningNoMatch.vue`, `PlanningMainWindow.vue` (the header part), each with its tier, root element, the atoms and molecules it composes, props, slots, emits and its own classes.

- [x] **Step 1: Write the shapes.** Mirror the shape format of the DEV-0153 spec (a fenced block per component: name, props, slots, the element tree). `PlanningToolbar` mirrors `BoardToolbar.vue` (a `Flex` with `role="toolbar"` and `aria-label="Filter and sort"`, `SearchInput`, a `Flex` of `FilterPopover`, a `Button` Clear with `IconX`, a vertical `Divider`, `SortControl`). `PlanningFilterMenu` is a `DropMenu` with a `Button` trigger and a `Badge`.
- [x] **Step 2: Show the user and wait for approval.** No component is written or briefed before the user approves the shapes.

### Testing

- [x] **Unit** · N/A: no code in this phase.
- [x] **Feature** · N/A: no code in this phase.
- [x] **Verification** · the user approved the mockup (with the full-width header) and the shapes on 2026-11-14; the shapes are in `docs/dev/in-progress/DEV-0130/progress/shapes.md`.

##### Manual

N/A: the user's review of the mockup and the shapes is this phase's check.

## Phase 2: Shared rules and the Planning view

The logic under the page: the shared rules, the Planning view state, and the three lists of a group. After this phase the sprint groups list their done tickets last (Done last defaults to on); nothing else on the page changes.

### Task 3: Shared rules in `useTicketView.js`

**Kind:** core (the filter test and the comparisons both pages sort and filter by)
**Breaking cases:** a ticket with no assignee under the assignee filter holding only `NONE` must match (targets `matchesOrNone`); codes `ABC-0009` and `ABC-0010` must compare as 9 before 10 (targets a string comparison).

**Files:**

- Create: `web/src/composables/useTicketView.js`
- Modify: `web/src/composables/useBoardView.js:10-78`, `web/src/composables/useBoardFilters.js:25-30`
- Test: `web/tests/useBoardViewManual.test.js`, `useBoardViewPriority.test.js`, `useBoardViewRestore.test.js`, `useBoardViewDone.test.js`, `useBoardViewLanes.test.js`, `useFilterMenu.test.js` (unchanged)

**Interfaces:**

- Consumes: `useTicketMatch().matchesText(ticket, query: string) -> boolean` from `web/src/composables/useTicketMatch.js`.
- Produces:

```js
useTicketView() -> {
  NONE: string,                                   // '\u0000none', the filter value for no assignee, no sprint
  PRIORITY_RANK: Record<string, number>,          // { Critical: 0, High: 1, Medium: 2, Low: 3, Trivial: 4 }
  matchesFilters: (ticket, filters: Partial<Record<'type'|'priority'|'assignee'|'label'|'sprint'|'column', string[]>>) => boolean,
  compareCodes: (a: string, b: string) => number,
  menuValues: (tickets: object[], chosen: string[], pick: (t) => (string | undefined)[]) => string[],
}
```

- [x] **Step 1: Move the helpers.** Create `useTicketView.js` with `NONE`, `PRIORITY_RANK`, `matchesOrNone`, `matchesFilters` and `compareCodes` moved verbatim from `useBoardView.js:10-47`, and `menuValues` from `useBoardFilters.js:25-30` (the values on the tickets, plus any chosen value other than `NONE`). `matchesFilters` gains one line: `if (f.column?.length && !f.column.includes(t.column)) return false;`. `useBoardView.js` and `useBoardFilters.js` import them; `useBoardView`'s returned `NONE` and `PRIORITY_RANK` are the imported ones.
- [x] **Step 2: Run the board's tests.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useBoardViewManual.test.js tests/useBoardViewPriority.test.js tests/useBoardViewRestore.test.js tests/useBoardViewDone.test.js tests/useBoardViewLanes.test.js tests/useFilterMenu.test.js` → all pass, unchanged.
- [x] **Step 3: Show the tests can fail.** In `useTicketView.js`, change `compareCodes`'s `Number(ma[2]) - Number(mb[2])` to `ma[2].localeCompare(mb[2])` and `matchesOrNone`'s `!value && chosen.includes(NONE)` to `false`; run the Step 2 command and see failures in `useBoardViewManual.test.js` or `useBoardViewPriority.test.js` (a code sort) and in a filter test; restore both lines and run again → pass. If no test fails for one of the two lines, add a test for it to `useBoardViewPriority.test.js` (codes `ABC-0009`, `ABC-0010`, sorted by Code, expect 9 first; an Unassigned filter keeping an unassigned ticket).
- [x] **Step 4: Commit.** `git add -A && git commit -m "refactor(web): share the board's filter test and comparisons"`

### Task 4: The Planning view state, `usePlanningView.js`

**Kind:** core (the sort rules and the kept view)
**Breaking cases:** sort by Points Descending with tickets of 5, 2, no points and 13 points must give 13, 5, 2, then the unestimated one (targets missing values sorting first in one direction); a stored view of `{"sort":{"field":"size","direction":"up","doneLast":"yes"},"filters":{"type":"bug"}}` must give Planning order, Ascending, Done last on and no type filter (targets trusting storage).

**Files:**

- Create: `web/src/composables/usePlanningView.js`
- Modify: `web/src/preferences.js`
- Test: `web/tests/usePlanningView.test.js` (new)

**Interfaces:**

- Consumes: `useTicketView() -> { NONE: string, PRIORITY_RANK: Record<string, number>, compareCodes(a: string, b: string) -> number, menuValues(tickets, chosen: string[], pick: (t) => (string | undefined)[]) -> string[] }`; `useBoard() -> { tickets: Ref<Ticket[]>, columns: ComputedRef<{ name, resolved?, hidden? }[]>, columnTitle: (name) => string }`; `useFormat().cap(text) -> string`; `PREFERENCES` from `web/src/preferences.js`.
- Produces:

```js
usePlanningView() -> {
  filters: { type: string[], priority: string[], assignee: string[], label: string[], column: string[] },
  sort: { field: 'planning'|'priority'|'points'|'type'|'assignee'|'code'|'updated', direction: 'asc'|'desc', doneLast: boolean },
  menus: ComputedRef<{ key: string, label: string, options: { value, label, prio?, handle?, nobody? }[] }[]>,
  anyMenuFilter: ComputedRef<boolean>,
  clear: () => void,                         // empties every menu
  sortItems: ComputedRef<MenuItem[]>,
  sortLabel: ComputedRef<string>,            // the field's label, such as 'Priority'
  sortName: ComputedRef<string>,             // 'Priority', or 'Planning order, descending'
  sortSaid: ComputedRef<string>,             // 'Sorted by Priority, ascending, Done last'
  pickSort: (key: string) => void,
  canReorder: ComputedRef<boolean>,          // field 'planning' and direction 'asc'
  orderRows: (rows: Ticket[], isResolved: (t: Ticket) => boolean, by?: typeof sort) => Ticket[],
  DEFAULT_SORT: { field: 'planning', direction: 'asc', doneLast: true },
}
```

The sort rows, keys and labels, verbatim:

```js
const FIELDS = [
  { key: 'planning', label: 'Planning order', natural: 'asc' },
  { key: 'priority', label: 'Priority', natural: 'asc' },
  { key: 'points', label: 'Points', natural: 'asc' },
  { key: 'type', label: 'Type', natural: 'asc' },
  { key: 'assignee', label: 'Assignee', natural: 'asc' },
  { key: 'code', label: 'Code', natural: 'asc' },
  { key: 'updated', label: 'Last update', natural: 'desc' },
];
// sortItems
[
  ...FIELDS.map((f) => ({ key: f.key, label: f.label, role: 'menuitemradio', checked: sort.field === f.key })),
  { separator: true },
  { key: 'asc', label: 'Ascending', role: 'menuitemradio', checked: sort.direction === 'asc', skipStep: true },
  { key: 'desc', label: 'Descending', role: 'menuitemradio', checked: sort.direction === 'desc', skipStep: true },
  { separator: true },
  { key: 'done-last', label: 'Done last', role: 'menuitemcheckbox', checked: sort.doneLast },
]
```

The order rule, verbatim, because its precedence is the decision:

```js
// The value a field sorts by, or null when the ticket has none. Rows arrive in planning order, so a tie keeps it.
const KEY = {
  planning: (t) => t.rank ?? null,
  priority: (t) => PRIORITY_RANK[t.priority] ?? null,
  points: (t) => t.points ?? null,
  type: (t) => t.type || null,
  assignee: (t) => t.assignee || null,
  code: (t) => t.code,
  updated: (t) => {
    const ms = Date.parse(t.updated || '');
    return Number.isNaN(ms) ? null : ms;
  },
};

const compareKeys = (field, a, b) => {
  if (field === 'code') return compareCodes(a, b);
  if (typeof a === 'string') return a.localeCompare(b);
  return a - b;
};

// Missing values go last in both directions; ties keep the order the rows arrived in.
const orderPart = (rows, field, direction) => {
  const sign = direction === 'desc' ? -1 : 1;
  return rows
    .map((t, i) => ({ t, i, k: KEY[field](t) }))
    .sort((a, b) => {
      if (a.k === null || b.k === null) return a.k === b.k ? a.i - b.i : a.k === null ? 1 : -1;
      return sign * compareKeys(field, a.k, b.k) || a.i - b.i;
    })
    .map((x) => x.t);
};

const orderRows = (rows, isResolved, by = sort) => {
  if (!by.doneLast) return orderPart(rows, by.field, by.direction);
  return [
    ...orderPart(rows.filter((t) => !isResolved(t)), by.field, by.direction),
    ...orderPart(rows.filter(isResolved), by.field, by.direction),
  ];
};
```

- [x] **Step 1: Write the tests** in `web/tests/usePlanningView.test.js`, loading fresh modules per test (`vi.resetModules()`, `localStorage.clear()`), as `web/tests/usePlanningFilter.test.js` does in its `load()`:
  - `orders by each field in both directions with missing values last`: tickets `A-1` (rank 3072, priority High, points 5, type task, assignee bea, updated 2026-11-10), `A-2` (rank 1024, priority Low, points 2, type bug, assignee ari, updated 2026-11-12), `A-3` (no rank, no priority, no points, type feature, no assignee, no updated), `A-4` (rank 2048, priority Critical, points 13, type task, assignee bea, updated 2026-11-11), given in planning order `A-2, A-4, A-1, A-3`. Expect: Priority asc `A-4, A-1, A-2, A-3`, desc `A-2, A-1, A-4, A-3`; Points asc `A-2, A-1, A-4, A-3`, desc `A-4, A-1, A-2, A-3`; Type asc `A-2, A-3, A-4, A-1`, desc `A-4, A-1, A-3, A-2`; Assignee asc `A-2, A-4, A-1, A-3`, desc `A-4, A-1, A-2, A-3`; Code asc `A-1, A-2, A-3, A-4`, desc `A-4, A-3, A-2, A-1`; Last update asc `A-1, A-4, A-2, A-3`, desc `A-2, A-4, A-1, A-3`; Planning asc `A-2, A-4, A-1, A-3`, desc `A-1, A-4, A-2, A-3`.
  - `puts done tickets last while Done last is on`: open `A-2, A-1`, done `A-4` (rank 1536), planning order `A-2, A-4, A-1`, Done last on, Planning asc → `A-2, A-1, A-4`; Done last off → `A-2, A-4, A-1`; Priority asc with Done last on → `A-1, A-2, A-4`.
  - `sets the natural direction when a field is picked`: `pickSort('updated')` → `sort.direction === 'desc'`; `pickSort('priority')` → `'asc'`; `pickSort('desc')` → `'desc'`, field unchanged; `pickSort('done-last')` twice → `doneLast` false then true.
  - `can reorder only in planning order, ascending`: default true; `pickSort('desc')` → false; `pickSort('asc')`, `pickSort('points')` → false.
  - `says the sort`: Priority asc Done last on → `sortSaid` `Sorted by Priority, ascending, Done last`; Planning desc Done last off → `sortSaid` `Sorted by Planning order, descending` and `sortName` `Planning order, descending`.
  - `keeps the view in its own storage key`: set a type filter and `pickSort('points')`, await `nextTick()`, expect `JSON.parse(localStorage.getItem('diskette.planning.view'))` to equal `{ filters: { type: ['bug'], priority: [], assignee: [], label: [], column: [] }, sort: { field: 'points', direction: 'asc', doneLast: true } }`, and `localStorage.getItem('diskette.board.view')` to be `null`.
  - `restores what it can read and defaults the rest`: storage `{"sort":{"field":"size","direction":"up","doneLast":"yes"},"filters":{"type":"bug","label":["ui"]}}` → field `planning`, direction `asc`, doneLast `true`, `filters.type` `[]`, `filters.label` `['ui']`; storage `not json` → the defaults; a `localStorage.getItem` that throws → the defaults.
  - `offers the project's shown columns in workflow order`: columns `backlog, todo, in-progress, done (resolved), archived (hidden)` → Column options `Backlog, Todo, In progress, Done`; a chosen `review` that is no column any more is listed after them.
- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/usePlanningView.test.js` → FAIL on the first assertion of each test against a stub `usePlanningView.js` that returns the defaults and an `orderRows` that returns `rows` unchanged (a missing-module error does not count; write the stub first).
- [x] **Step 3: Implement.** Add `planningView: 'diskette.planning.view'` to `PREFERENCES` in `web/src/preferences.js` with the comment `// the Planning page's filters and sort`. Write `usePlanningView.js` mirroring `useBoardView.js:95-130` and `172-191`: module-level `reactive` state, `restore()` at load (each filter key kept only when it is an array of strings; `field` kept only when it is a `FIELDS` key; `direction` only when `asc` or `desc`; `doneLast` only when a boolean; every read in `try`), `save()` on a deep watch of `[filters, sort]` created once inside a detached `effectScope(true)`. Build `menus` as `useBoardFilters.js:33-75` builds them, with `menuValues`, and replace the Sprint menu with `{ key: 'column', label: 'Column', options }` from the non-hidden columns in workflow order (`columnTitle(name)` labels), followed by any chosen value that is no column. `pickSort(key)`: a `FIELDS` key sets `field` and `direction = natural`; `asc` or `desc` sets `direction`; `done-last` flips `doneLast`. `sortLabel` is the field's label; `sortName` is the label, with `, descending` added only for `planning` with `desc`; `sortSaid` is `Sorted by ${label}, ${direction === 'asc' ? 'ascending' : 'descending'}` plus `, Done last` when on. Use the order rule above verbatim.
- [x] **Step 4: Run them, watch them pass.** Same command → PASS.
- [x] **Step 5: Commit.** `git add -A && git commit -m "feat(web): keep the Planning page's filters and sort"`

### Task 5: The rows of a group, `usePlanningFilter.js`

**Kind:** core (which rows show, and where a move goes)
**Breaking cases:** with Done last on, a sprint in rank order `o1 (1024), d1 (1536, done), o2 (2048), d2 (3072, done)`, a done ticket `d3` dropped at view index 2 (before `d1`) must get rank-order position 1 (right before `d1`), not 4 (targets anchoring on the previous row across the part boundary); a sprint `o1 (1024), d1 (1536, done), o2 (2048), o3 (2560), d2 (3072, done)` with a filter showing `o1`, `o3` and `d2`, and `o1` dropped at shown index 1, must get position 3, right after `o3` and past the hidden `o2` (targets the mapping with a filter and parts together).

**Files:**

- Modify: `web/src/composables/usePlanningFilter.js`
- Modify: `web/src/components/planning/PlanningMatch.vue` only if its text needs the new `isFiltering` (it reads `isFiltering` and `matchText`, so it should need nothing)
- Test: `web/tests/usePlanningFilter.test.js`

**Interfaces:**

- Consumes: `usePlanningGroups() -> { rowsFor: (group: { code }) => Ticket[] /* rank order */, groupsInOrder: () => object[], closed: ComputedRef<object[]> }`; `useBoard() -> { tickets, columns }`; `useTicketMatch().matchesText(t, query) -> boolean`; `useTicketView().matchesFilters(t, filters) -> boolean`; `usePlanningView() -> { filters, sort, anyMenuFilter, clear, orderRows(rows, isResolved) }`.
- Produces:

```js
usePlanningFilter() -> {
  text: Ref<string>,
  isFiltering: ComputedRef<boolean>,                       // text or any menu
  viewRowsFor: (group) => Ticket[],                        // rowsFor, ordered by the sort with the Done split
  shownRowsFor: (group) => Ticket[],                       // viewRowsFor narrowed by the text and the menus
  matchText: (group) => string,                            // 'N of M match', '' for an empty group
  partOf: (code: string, group, rows: Ticket[]) => { rows: Ticket[], offset: number },
  placeAmong: (code: string, group, rows: Ticket[], index: number) => number | null,
  placeAmongShown: (code: string, group, shownIndex: number) => number | null,
  countShown: (groups: object[]) => number,
  clearAll: () => void,                                    // the text and every menu
  onFieldKeydown: (e: KeyboardEvent) => void,
}
```

The mapping, verbatim, because the anchor and the clamp are the decision:

```js
const isResolved = (t) => resolved.value.has(t.column);

// The rows of the ticket's own part (open or done) among rows, and where that part starts in rows. With Done last
// off, the part is every row.
const partOf = (code, group, rows) => {
  const card = tickets.value.find((t) => t.code === code);
  if (!sort.doneLast || !card) return { rows, offset: 0 };
  const done = isResolved(card);
  const offset = done ? rows.filter((t) => !isResolved(t)).length : 0;
  return { rows: rows.filter((t) => isResolved(t) === done), offset };
};

// The place in the group's rank order of a ticket put at index of rows, a view of the group that may include it.
// The index is clamped into the ticket's part; the ticket goes right after the part row before it, or right before
// the part's first row. Null when the part has no other row.
const placeAmong = (code, group, rows, index) => {
  const { rows: part, offset } = partOf(code, group, rows.filter((t) => t.code !== code));
  if (part.length === 0) return null;
  const p = Math.min(Math.max(index - offset, 0), part.length);
  const whole = rowsFor(group).filter((t) => t.code !== code);
  const anchor = p > 0 ? part[p - 1] : part[0];
  const at = whole.findIndex((t) => t.code === anchor.code);
  return p > 0 ? at + 1 : at;
};

const placeAmongShown = (code, group, shownIndex) => placeAmong(code, group, shownRowsFor(group), shownIndex);
```

`partOf` takes rows without the ticket when `placeAmong` calls it, so `offset` counts the other open rows. `onMoveKey` and `toEdge` call `partOf` with rows that include the ticket.

- [x] **Step 1: Write the tests** in `web/tests/usePlanningFilter.test.js`, extending its `load()` fixture (columns `todo` and `done` with `resolved: true`; tickets in `SPRINT-0003`):
  - `narrows every group by the menus and the text together`: set `usePlanningView().filters.type = ['bug']` with two bugs in the sprint, one titled `Coupon field`; `shownRowsFor(sprint)` lists both; set `text.value = 'coupon'` → only that one; `matchText(sprint)` reads `1 of 5 match`.
  - `lists done tickets after the open ones`: add `PLN-0012` (done, rank 1536) to the sprint; `viewRowsFor(sprint)` ends with `PLN-0012`; `rowsFor` still has it second.
  - `places a drop between the neighbours shown, within the ticket's part`: the sprint `o1 (1024), d1 (1536, done), o2 (2048), d2 (3072, done)`, view `o1, o2, d1, d2`. `placeAmongShown('o1', sprint, 1)` (o1 below o2) → `2` (rank order without o1 is `d1, o2, d2`, right after `o2`). A done `d3` from another sprint, `placeAmongShown('d3', sprint, 2)` → `1` (right before `d1`). An open `o3` from another sprint at shown index `3` (among the done rows) → `3` (right after `o2`, last among the open). A done `d3` at shown index `0` (among the open rows) → `1` (first among the done).
  - `maps with a filter and parts together`: a sprint `o1 (1024), d1 (1536, done), o2 (2048), o3 (2560), d2 (3072, done)` with a label filter that `o1`, `o3` and `d2` have; `placeAmongShown('o1', sprint, 1)` → `3` (rank order without `o1` is `d1, o2, o3, d2`, right after `o3`).
  - `returns null when the ticket's part has no other row`: a sprint with `o1` and `d1`; `placeAmongShown('o1', sprint, 0)` → `null`.
  - `clears the text and the menus`: set text and a filter, `clearAll()`, both empty.
  - `counts the shown rows of groups`: `countShown([sprint, backlog])` equals the sum of `shownRowsFor` lengths.
  - The existing tests of the file pass unchanged (the identity mapping: with no filter and no done ticket, `placeAmongShown(code, group, i)` is `i`).
- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/usePlanningFilter.test.js` → the new tests FAIL on their assertions (`viewRowsFor`, `placeAmong` and the others are not yet functions: write them as stubs returning `rowsFor(group)` and `shownIndex` first, so the failure is an assertion).
- [x] **Step 3: Implement.** In `usePlanningFilter.js`: `isFiltering` is `query !== '' || anyMenuFilter`; `viewRowsFor(group)` is `orderRows(rowsFor(group), isResolved)`; `shownRowsFor(group)` is `viewRowsFor(group).filter((t) => matchesText(t, query) && matchesFilters(t, filters))`; `matchText` counts `shownRowsFor` of `rowsFor` as today; the mapping above verbatim; `countShown(groups)` sums `shownRowsFor(g).length`; `clearAll()` sets `text.value = ''` and calls `clear()`. `resolved` is a `computed` set of the resolved column names, as in `usePlanningGroups.js:36`. Update the JSDoc of the composable for the new members. If `npx vitest` shows `viewRowsFor` dominating a 500-ticket timing in Phase 5, cache it per group in a `computed` `Map` keyed by group code.
- [x] **Step 4: Run them, watch them pass.** Same command → PASS.
- [x] **Step 5: Commit.** `git add -A && git commit -m "feat(web): filter the Planning page's rows by the menus and list done tickets last"`

### Task 6: Announce filter and sort changes

**Kind:** core (what a screen reader hears; the words are the behaviour)
**Breaking cases:** two menu changes within one tick must give one announcement of the final count (targets announcing a stale count); a sort change while a filter is set must announce the sort words, then later filter changes still announce counts (targets one watcher swallowing the other).

**Files:**

- Modify: `web/src/composables/usePlanningFilterAnnouncement.js`
- Test: `web/tests/usePlanningFilter.test.js` (its announcement tests, which mount `usePlanningFilterAnnouncement`)

**Interfaces:**

- Consumes: `usePlanningFilter() -> { text, isFiltering, countShown(groups) -> number }`; `usePlanningView() -> { filters, sort, sortSaid: ComputedRef<string> }`; `usePlanningGroups() -> { closed, groupsInOrder }`; `usePlanningCollapse() -> { closedOpen: Ref<boolean> }`; `useAnnounce() -> { announce(text) }`.
- Produces: nothing new; the announcements `No tickets match`, `1 ticket matches`, `N tickets match`, and `sortSaid` (such as `Sorted by Priority, ascending, Done last`).

- [x] **Step 1: Write the tests.** `announces the count when a menu changes`: set `filters.priority = ['High']`, advance the fake timers by 500 ms (`vi.useFakeTimers()`, as the file's text test does), with two of the `load()` fixture's tickets given `priority: 'High'`, expect `useAnnounce().message.value` to be `2 tickets match`; then `clear()` and advance → `7 tickets match` (the five rows of `SPRINT-0003` and the two Backlog rows; the closed sprint is collapsed). `announces the sort`: `pickSort('priority')`, advance 500 ms → `Sorted by Priority, ascending, Done last`.
- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/usePlanningFilter.test.js -t "announces"` → the two new tests FAIL (the message stays the previous text).
- [x] **Step 3: Implement.** Keep the 500 ms wait on `text`. Add a deep watch on `filters` that schedules the count announcement with the same timer (one pending announcement at a time, `clearTimeout` first), announcing the count whether or not a filter is still set. Add a watch on `() => sortSaid.value` that schedules `announce(sortSaid.value)` on the same timer. The count is `countShown([...groupsInOrder(), ...(closedOpen.value ? closed.value : [])])`.
- [x] **Step 4: Run them, watch them pass.** Same command → PASS.
- [x] **Step 5: Commit.** `git add -A && git commit -m "feat(web): announce the Planning page's filter and sort changes"`

### Testing

- [x] **Unit** · `web/tests/usePlanningView.test.js`: every field both ways, missing last, Done split, natural directions, `canReorder`, `sortSaid`, storage key, restore from bad storage, Column options. `web/tests/usePlanningFilter.test.js`: menus with text, done last in `viewRowsFor`, the four mapping cases, the filter plus parts case, null for an empty part, `clearAll`, `countShown`, the menu and sort announcements. The board's `useBoardView*.test.js` and `useFilterMenu.test.js` pass unchanged.
- [x] **Feature** · N/A: no route or screen changes in this phase beyond the sprint groups' Done split, which Phase 5's Manual checks in the browser.
- [x] **Verification** · Spec VP-2 (the unit half), VP-3 (the order half), VP-8 (the storage half). Full suite: `cd /storage/development/lioneil/diskette/web && npm test` → 0 failed.

##### Manual

N/A: the page's controls arrive in Phase 4; Phase 5's Manual drives this logic through them.

## Phase 3: Moves on the view

Drag, keyboard and row-menu moves follow the view: within a part in planning order, and between groups only while sorted.

### Task 7: Keyboard moves and Move to top or bottom, `usePlanningRowMoves.js`

**Kind:** core (where a ticket goes and what is written)
**Breaking cases:** sorted by Priority, Alt+Down on the middle row of the active sprint must move the ticket into the next group with no `position` sent (targets a sorted reorder rewriting ranks); planning order with Done last on, Alt+Down on the last open row must move the ticket to the top of the next group's open part, not past the done rows of its own group (targets stepping across the part boundary).

**Files:**

- Modify: `web/src/composables/usePlanningRowMoves.js`
- Test: `web/tests/usePlanningRowMoves.test.js`

**Interfaces:**

- Consumes: `usePlanningFilter() -> { isFiltering, viewRowsFor(group), shownRowsFor(group), partOf(code, group, rows) -> { rows, offset }, placeAmong(code, group, rows, index) -> number | null, placeAmongShown(code, group, shownIndex) -> number | null }`; `usePlanningView() -> { canReorder: ComputedRef<boolean> }`; `usePlanningGroups() -> { rowsFor, groupOf, groupsInOrder, backlog, active, tallyAfter }`; `usePlanningCollapse() -> { isCollapsed(group) }`.
- Produces: the same `usePlanningRowMoves()` return value: `{ onMoveKey, moveToGroup, reorder, toEdge, removeRow }`.

The keyboard rule, verbatim:

```js
const onMoveKey = async (e) => {
  // ... the existing guards up to `e.preventDefault()` stay as they are
  const up = ARROWS[e.key];
  const shown = groupsInOrder().filter((g) => g.code === from.code || !isCollapsed(g));
  const target = shown[shown.findIndex((g) => g.code === from.code) + (up ? -1 : 1)];
  if (!canReorder.value) {
    if (!target) return announce(`${code} is the ${up ? 'first' : 'last'} ticket`);
    return moveToGroup(code, target, null, { animate: true });
  }
  const view = shownRowsFor(from);
  const { rows, offset } = partOf(code, from, view);
  const at = rows.findIndex((t) => t.code === code);
  const next = at + (up ? -1 : 1);
  if (rows[next]) return reorder(code, placeAmongShown(code, from, offset + next), undefined, { animate: true });
  if (!target) return announce(`${code} is the ${up ? 'first' : 'last'} ticket`);
  // Into the same part of the next group, filter or not: its bottom when moving up, its top when moving down.
  const into = viewRowsFor(target);
  const { rows: part, offset: start } = partOf(code, target, into);
  await moveToGroup(code, target, placeAmong(code, target, into, up ? start + part.length : start), { animate: true });
};
```

- [x] **Step 1: Write the tests** in `web/tests/usePlanningRowMoves.test.js`, using its existing fixture and its fake `saveEdit` spy:
  - `moves a sorted ticket straight into the next group, keeping its rank`: `usePlanningView().pickSort('priority')`; dispatch Alt+ArrowDown on the middle row of the active sprint; expect the spy called with fields `{ sprint: '' }` for the Backlog (no `position` key).
  - `says it is the last ticket when a sorted ticket has no next group`: sorted, Alt+ArrowDown on a Backlog row → announcement `<code> is the last ticket`, no write.
  - `steps within the open part and leaves it into the next group`: planning order, Done last on, a sprint `o1, o2, d1 (done)`; Alt+ArrowDown on `o2` → a write moving it to the next shown group with `position` equal to the place of that group's first open row in its rank order (`0` for the Backlog); with the sprint the first shown group, Alt+ArrowUp on `d1` (the only done row) → the announcement `d1 is the first ticket` and no write.
  - `moves to the top or bottom of the ticket's part`: planning order, Done last on, sprint rank order `o1 (1024), d1 (1536, done), o2 (2048)`; `toEdge('o1', 'bottom')` → a write with `position: 2` (right after `o2` in the rank order without `o1`: `d1, o2`); `toEdge('d1', 'top')` → no write (it is the only done row).
  - `does nothing for top or bottom while sorted`: sorted, `toEdge('o1', 'bottom')` → no write.
  - The existing tests pass unchanged.
- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/usePlanningRowMoves.test.js` → the new tests FAIL on the spy's arguments (today Alt+Down reorders within the group, and `toEdge` uses the whole group).
- [x] **Step 3: Implement.** `onMoveKey` as above. `toEdge(code, edge)`: return when `!canReorder.value`; `const view = viewRowsFor(groupOf(code))`; `const { rows, offset } = partOf(code, group, view)`; return when `rows.length < 2` or the ticket is already at that end of `rows`; `reorder(code, placeAmong(code, group, view, edge === 'top' ? offset : offset + rows.length - 1), `Moved ${code} to the ${edge === 'top' ? 'top' : 'bottom'} of ${nameOf(group)}`, { animate: true })`. `placeText` reads the place after the move from the view: the 1-based index of the ticket in `isFiltering ? shownRowsFor(group) : viewRowsFor(group)`, of that list's length, with ` shown` before ` in` when filtering (`position 2 of 5 shown in SPRINT-0003`). `reorder` and `place` return without a write while `!canReorder.value`.
- [x] **Step 4: Run them, watch them pass.** Same command → PASS.
- [x] **Step 5: Commit.** `git add -A && git commit -m "feat(web): move Planning rows by the view's order and keep the rank while sorted"`

### Task 8: Drag on a sorted view, `usePlanningSortable.js`

**Kind:** core (what a drop writes)
**Breaking cases:** sorted, a drop of a row into another group at the second place must call `moveToGroup` with a `null` position (targets a sorted drop sending a view index as a rank position); switching from Priority back to Planning order while the page is open must set the SortableJS `sort` option back to `true` (targets the option set once at create).

**Files:**

- Modify: `web/src/composables/usePlanningSortable.js`
- Test: `web/tests/usePlanningSortable.test.js`

**Interfaces:**

- Consumes: `usePlanningView() -> { canReorder: ComputedRef<boolean>, sortName: ComputedRef<string> }`; `usePlanningFilter() -> { shownRowsFor, placeAmongShown }`; `usePlanningRowMoves() -> { moveToGroup(code, group, position = null, { animate }), reorder(code, position, said, { animate }) }`; `useAnnounce() -> { announce(text) }`.
- Produces: the same `usePlanningSortable(list, draggable)`.

- [x] **Step 1: Write the tests** in `web/tests/usePlanningSortable.test.js`, with its existing SortableJS mock:
  - `creates the list with sort off while sorted`: `pickSort('priority')` before mount; the options given to `Sortable.create` have `sort: false`.
  - `turns sort back on when the order goes back to planning`: after mount, `pickSort('planning')`, `await nextTick()`; the instance's `option` was called with `('sort', true)`.
  - `sends no position for a sorted drop on another group`: sorted, simulate `onEnd` with `from` the sprint list and `to` the Backlog list, the item at index 1 → `moveToGroup` called with `(code, backlogGroup, null)`.
  - `ignores a sorted drop in the same group`: sorted, `from === to` → no `reorder` call.
  - `announces why a sorted drag cannot reorder`: sorted, simulate `onStart` → `useAnnounce().message.value` is `Sorted by Priority. Drop the ticket on another group to move it.`
- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/usePlanningSortable.test.js` → the new tests FAIL (no `sort` option today; a sorted drop sends `placeAmongShown`'s index).
- [x] **Step 3: Implement.** In `create`, pass `sort: canReorder.value`; add `watch(canReorder, (on) => sortable?.option('sort', on))` beside the `canWrite` watcher. In `onStart`, after `begin(...)`, `if (!canReorder.value) announce(\`Sorted by ${sortName.value}. Drop the ticket on another group to move it.\`)`. In `drop`, when `e.from === e.to` and `!canReorder.value`, return after `end()`; for another group, pass `canReorder.value && rows.length > 1 ? placeAmongShown(code, group, position) : null`.
- [x] **Step 4: Run them, watch them pass.** Same command → PASS.
- [x] **Step 5: Commit.** `git add -A && git commit -m "feat(web): keep Planning drags between groups while the rows are sorted"`

### Task 9: Row menu while sorted, `usePlanningRowMenu.js`

**Kind:** core (which moves the menu offers)
**Breaking cases:** sorted by Last update, the top row of the menu must be disabled with the hint `Sorted by Last update. Sort by planning order to reorder.` even for a ticket that is not first (targets the old `Already first` test winning); in planning order with Done last on, the first done row's menu must show Move to the top as `Already first` (targets the whole group's first row).

**Files:**

- Modify: `web/src/composables/usePlanningRowMenu.js`
- Test: `web/tests/usePlanningRowMenu.test.js`

**Interfaces:**

- Consumes: `usePlanningView() -> { canReorder, sortName }`; `usePlanningFilter() -> { viewRowsFor(group), partOf(code, group, rows) -> { rows, offset } }`; `usePlanningGroups() -> { groupOf, groupsInOrder }`.
- Produces: the same `usePlanningRowMenu(menu)`; the `top` and `bottom` items read:

```js
const sorted = !canReorder.value;
const hint = `Sorted by ${sortName.value}. Sort by planning order to reorder.`;
const { rows: part } = partOf(code, from, viewRowsFor(from));
const first = part[0]?.code === code;
const last = part.at(-1)?.code === code;
// top
{ key: 'top', label: 'Move to the top of its group', icon: IconArrowUpDown, disabled: sorted || first, hint: sorted ? hint : first ? 'Already first' : undefined }
// bottom
{ key: 'bottom', label: 'Move to the bottom of its group', icon: IconArrowUpDown, disabled: sorted || last, hint: sorted ? hint : last ? 'Already last' : undefined }
```

- [x] **Step 1: Write the tests.** `disables top and bottom while sorted, with the hint`: `pickSort('updated')`; `items(code)` for a middle row → `top` and `bottom` both `disabled: true`, `hint: 'Sorted by Last update. Sort by planning order to reorder.'`. `reads first and last within the ticket's part`: planning order, Done last on, sprint `o1, o2, d1 (done), d2 (done)` → `d1`'s `top` is `disabled` with `Already first`; `o2`'s `bottom` is `disabled` with `Already last`.
- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/usePlanningRowMenu.test.js` → the new tests FAIL on `disabled`.
- [x] **Step 3: Implement.** Replace the `shown = rowsFor(from)` reads in `items` with the block above; remove `rowsFor` from the destructure when nothing else uses it.
- [x] **Step 4: Run them, watch them pass.** Same command → PASS.
- [x] **Step 5: Commit.** `git add -A && git commit -m "feat(web): disable reordering in the Planning row menu while sorted"`

### Testing

- [x] **Unit** · `web/tests/usePlanningRowMoves.test.js`: sorted Alt+Down into the Backlog with no position, the last-ticket announcement, stepping within the open part and leaving it, `toEdge` within a part, no `toEdge` while sorted. `web/tests/usePlanningSortable.test.js`: `sort: false` at create, the option turned back on, a sorted drop with a null position, a sorted same-group drop ignored, the drag start announcement. `web/tests/usePlanningRowMenu.test.js`: disabled rows with the hint, first and last within a part.
- [x] **Feature** · N/A: the drag and keyboard moves are driven in the browser in Phase 5's Manual.
- [x] **Verification** · Spec VP-4 and VP-5 (the unit halves). Full suite: `cd /storage/development/lioneil/diskette/web && npm test` → 0 failed.

##### Manual

N/A: the controls that set a sort arrive in Phase 4; Phase 5's Manual drives these moves.

## Phase 4: The toolbar and the page

The visible controls, built to the approved mockup and shapes. Gate: Phase 1's Verification box is ticked before any task here starts.

### Task 10: `DropMenu` stepping and kept-open submenus

**Kind:** core (the menu's keyboard and pick rules every menu uses)
**Breaking cases:** a closed sort button on Priority, Down pressed three times, must step Points, Type, Assignee and never Ascending (targets stepping into the direction rows); on a phone, picking two values in a kept-open submenu must leave the sheet open on that submenu after each pick (targets `pick` closing because `sheet` is true).

**Files:**

- Modify: `web/src/composables/useStepSelect.js`, `web/src/composables/useDropMenu.js`, `web/src/components/containers/DropMenu.vue` (its header comment lists the item members)
- Test: `web/tests/useStepSelect.test.js`, `web/tests/useDropMenu.test.js`

**Interfaces:**

- Consumes: nothing new.
- Produces: `MenuItem` gains `skipStep?: boolean` ("Whether the arrows on a closed radio menu's trigger pass over the item") and `keepOpen?: boolean` ("Whether the item's submenu stays open after a pick, for more picks").

- [x] **Step 1: Write the tests.** In `useStepSelect.test.js`: `skips rows marked skipStep`: items Planning order (checked), Priority, Ascending (`skipStep`), Descending (`skipStep`), Done last (`role: 'menuitemcheckbox'`) → `End` gives Priority, `ArrowDown` from Priority gives null. In `useDropMenu.test.js`: `keeps a submenu open after a pick when its item says so`: phone width (the file's existing phone helper), an item `{ key: 'type', label: 'Type', keepOpen: true, submenu: [{ key: 'type:bug', label: 'Bug' }, { key: 'type:task', label: 'Task' }] }`; open the menu, open the submenu, `pick` the Bug row → `onPick` called with `type:bug` and `isOpen.value` still `true` with the back row first in `view`; same at desktop width with `pickSub(0)` → still open. And `closes after a submenu pick by default`: the same item without `keepOpen` → closed.
- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useStepSelect.test.js tests/useDropMenu.test.js` → the new tests FAIL (`End` gives Done last's neighbour Descending; the sheet closes).
- [x] **Step 3: Implement.** `stepTarget` filters out `it.skipStep`. In `useDropMenu.js` `pick`: when `sheet` and `props.items[sub.value]?.keepOpen`, call `onPick` and refocus the picked row with `nextTick(() => focusRow(rowIndex(i)))` in place of closing; `pickSub`: when the parent item has `keepOpen`, refocus the picked child in the submenu panel in place of `close(true)`. Document both members in the `MenuItem` typedef and in `DropMenu.vue`'s header comment.
- [x] **Step 4: Run them, watch them pass.** Same command → PASS.
- [x] **Step 5: Commit.** `git add web && git commit -m "feat(web): let menus skip rows when stepping and keep a submenu open"`

### Task 10b: A shared `SortControl` with a direction

**Kind:** peripheral (a control's markup and props; its menu rules are Task 10's)
**Breaking cases:** the board's sort button with no `direction` must look exactly as on `main` (User Testing Guide step 5 and a side-by-side look at the Board); the Planning sort button on Last update, Descending must read "Last update" with a down arrow and be named "Sort by Last update, descending" (User Testing Guide step 4).

**Files:**

- Modify: `web/src/components/board/SortControl.vue`, `web/src/components/board/BoardToolbar.vue`
- Create: `web/src/components/icons/IconArrowUp.vue`, `web/src/components/icons/IconArrowDown.vue` (Lucide `arrow-up`, `arrow-down`, in the format of `IconArrowUpDown.vue`, following `docs/wiki/coding/vue/icons.md`)

**Interfaces:**

- Consumes: `useBoardSort() -> { sortItems: ComputedRef<{ key, label, checked }[]>, sortLabel: ComputedRef<string>, pickSort(key) }`.
- Produces: `SortControl` props from `...makeItemsProps({ items: { type: MenuItem[] }, itemTitle: { default: 'label' }, itemValue: { default: 'key' } })` (the menu's rows, passed on to `DropMenu` with `itemTitle` and `itemValue`; `makeItemsProps` takes the options a component overrides, as `makeVariantProps` does), `label: string` (required, the current choice drawn on the button), `direction: 'asc' | 'desc'` (optional; draws `IconArrowUp` or `IconArrowDown` after the label and names the button `Sort by ${label}, ascending|descending`), `name: string` (default `'Sort by'`, what a screen reader hears before a choice stepped from the closed button); emits `pick(key: string)` and `step(key: string)`; JSDoc on each prop and a call-signature `@type` on `defineEmits`.

- [x] **Step 1: Implement** to the approved shape in `docs/dev/in-progress/DEV-0130/progress/shapes.md` (SortControl section): `DropMenu :items role="menuitemradio" :keep-open="false" :name @pick @step`, the trigger `Button` as today plus the direction icon `.sort-control-direction` and the `aria-label` only when `direction` is set. `BoardToolbar.vue` calls `useBoardSort()` and renders `<SortControl :items="sortItems" :label="sortLabel" @pick="pickSort" @step="pickSort" />`.
- [x] **Step 2: Check.** `cd /storage/development/lioneil/diskette/web && npm test && npm run lint` → 0 failed, lint clean. Covered by: User Testing Guide steps 4 and 5, and the board's tests.
- [x] **Step 3: Commit.** `git add web && git commit -m "feat(web): let the sort control take its choices and show a direction"`

### Task 11a: The phone sheet's rows and the Done divider's index

**Kind:** core (which rows the sheet offers, what a pick changes, where the divider goes)
**Breaking cases:** a pick of `assignee:\u0000none` (the Unassigned value, which holds no colon after its prefix but a NUL) must toggle `NONE` in the assignee filter (targets splitting the key at the wrong colon or dropping the NUL); `doneFrom` of rows `o1, o2, d1` with Done last off must be `-1` (targets drawing the divider over a mixed list).

**Files:**

- Create: `web/src/composables/usePlanningFilterMenu.js`
- Modify: `web/src/composables/usePlanningFilter.js` (add `doneFrom`)
- Test: `web/tests/usePlanningFilterMenu.test.js` (new), `web/tests/usePlanningFilter.test.js`

**Interfaces:**

- Consumes: `usePlanningView() -> { filters, menus: ComputedRef<{ key, label, options: { value, label, prio?, handle?, nobody? }[] }[]>, anyMenuFilter, clear(), sortItems, pickSort(key) }`.
- Produces:

```js
usePlanningFilterMenu() -> {
  items: ComputedRef<MenuItem[]>,   // one row per menu, a separator, Sort, and Clear filters while a menu has a choice
  pick: (key: string) => void,
  count: ComputedRef<number>,       // the menus with a choice
}
// one row per menu
{ key: `menu:${m.key}`, label: m.label, keepOpen: true, submenuLabel: m.label, badge: n ? String(n) : undefined,
  submenu: m.options.map((o) => ({ key: `${m.key}:${o.value}`, label: o.label, prio: o.prio, handle: o.handle,
                                   nobody: o.nobody, role: 'menuitemcheckbox', checked: filters[m.key].includes(o.value) })) }
// then
{ separator: true }, { key: 'menu:sort', label: 'Sort', submenuLabel: 'Sort by', submenu: sortItems.value }
// while anyMenuFilter
{ separator: true }, { key: 'clear', label: 'Clear filters' }
// pick: 'clear' -> clear(); a key whose prefix before the first ':' is a menu key toggles the rest in that menu;
// any other key -> pickSort(key)

usePlanningFilter().doneFrom: (rows: Ticket[]) => number   // the index of the first resolved row while Done last is on, else -1
```

- [x] **Step 1: Write the tests.** `usePlanningFilterMenu.test.js`: `lists a row per menu, then Sort`: keys `menu:type, menu:priority, menu:assignee, menu:label, menu:column`, a separator, `menu:sort`; no Clear filters. `toggles a value in its menu`: `pick('type:bug')` twice → `filters.type` is `['bug']` then `[]`. `toggles Unassigned`: `pick(\`assignee:${NONE}\`)` → `filters.assignee` is `[NONE]`. `passes sort keys to the sort`: `pick('updated')` → `sort.field` `updated`, `sort.direction` `desc`. `offers Clear filters while a menu has a choice`: after a type pick the last row is `clear`; `pick('clear')` → every menu empty; `count` is `1` with one menu chosen. In `usePlanningFilter.test.js`: `doneFrom` of `o1, o2, d1, d2` → `2` with Done last on, `-1` with it off; of `o1, o2` → `-1`.
- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/usePlanningFilterMenu.test.js tests/usePlanningFilter.test.js` against stubs (`items` empty, `pick` a no-op, `doneFrom` returning `-1`) → FAIL at the assertions.
- [x] **Step 3: Implement** the composable and `doneFrom` as above.
- [x] **Step 4: Run them, watch them pass.** Same command → PASS; then `npm test` and `npm run lint` clean.
- [x] **Step 5: Commit.** `git add web && git commit -m "feat(web): build the Planning page's filter and sort sheet"`

### Task 11b: The Planning toolbar and page components

**Kind:** peripheral (markup and wiring over the composables already built)
**Breaking cases:** the header at a 1440 px window with the sidebar closed, all five menus holding a choice and the sort on Last update, must stay on one row with no sideways scroll, and with the sidebar open must move the menus and the sort to a second line (User Testing Guide step 5); a read-only viewer must see every filter and the sort and no sorted line or drag handle (`PlanningMainWindow.test.js`).

**Files:**

- Create: `web/src/components/planning/PlanningToolbar.vue`, `PlanningFilterMenu.vue`, `PlanningDoneDivider.vue`, `PlanningSortedNote.vue`, `PlanningNoMatch.vue`; `web/src/components/icons/IconSlidersHorizontal.vue`, `IconFunnel.vue` (Lucide `sliders-horizontal`, `funnel`)
- Modify: `web/src/components/planning/PlanningMainWindow.vue` (the `PageHeader` and its styles), `PlanningRows.vue` (`doneFrom`), `SprintGroup.vue` and `BacklogGroup.vue` (pass `doneFrom`)
- Test: `web/tests/PlanningMainWindow.test.js`

**Interfaces:**

- Consumes: `usePlanningView() -> { filters, sort, menus, anyMenuFilter, clear, sortItems, sortLabel, sortName, pickSort, canReorder }`; `usePlanningFilter() -> { isFiltering, countShown(groups), clearAll(), doneFrom(rows) }`; `usePlanningFilterMenu() -> { items, pick, count }`; `usePlanningGroups() -> { groupsInOrder, closed, rowsFor }`; `usePlanningCollapse() -> { closedOpen }`; `useMeta() -> { canWrite }`; `useMediaQuery('(max-width: 760px)')`; `FilterPopover` (props `label`, `options`, `v-model: string[]`); `SortControl` (props `items`, `label`, `direction`, `name`; emits `pick`, `step`).
- Produces: the components in the approved shapes, `docs/dev/in-progress/DEV-0130/progress/shapes.md`. The strings, verbatim: the toolbar's `aria-label="Filter and sort"`; `Clear`; the phone button `Filter and sort`; the divider `Done · ${count}`; the note `Sorted by <strong>${sortName}</strong>. Drag a row onto another group to move it.`; the page message title `No tickets match`, text `No ticket in a sprint or the backlog matches the search and filters.`, button `Clear filters`.

- [x] **Step 1: Write the tests** in `web/tests/PlanningMainWindow.test.js`, with its existing mount helper: `shows No tickets match and Clear filters when nothing matches`: set a Label filter to a label no ticket has → the page shows `No tickets match` and a `Clear filters` button; click it → the label filter and the search text are empty and the rows are back. `offers the filters and the sort to a read-only viewer`: `can_write` false → the five filter buttons and the sort button are there, no sorted note after `pickSort('priority')`, and no row has a drag handle. `shows why reordering is off while sorted`: a writer, `pickSort('priority')` → the page shows `Sorted by Priority. Drag a row onto another group to move it.` `draws the Done line above the first done row`: a sprint with two open and one done row → `Done · 1` before the done row; after `pickSort('done-last')` → no such line.
- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/PlanningMainWindow.test.js` → the new tests FAIL (no such text).
- [x] **Step 3: Build the components** to the approved shapes. `PlanningMainWindow`: `PageHeader title="Planning" sticky wrap` (no `width="container"`), its children the `SearchInput` as today, `PlanningToolbar` (same `v-if` as the search), and Plan a sprint as today; the toolbar takes a second line, pushed right, under `@container main (max-width: 1260px)` as `BoardToolbar.vue` does under 940 px; on a phone the title and Plan a sprint share the first line and the search and Filter and sort the second (order, as today's phone header); `scroll-padding-top` follows the bar's measured height for one line, two lines under 1260 px, and the phone. `PlanningToolbar` mirrors `BoardToolbar.vue`'s filter bar (the scroller with the focus-ring room, Clear, the vertical `Divider`, `SortControl :items="sortItems" :label="sortLabel" :direction="sort.direction" @pick="pickSort" @step="pickSort"`), and is `PlanningFilterMenu` on a phone. `PlanningRows` draws a `ListItem` with no `data-code` holding `PlanningDoneDivider` before the row at `doneFrom`. Before naming each class, search `web/src` for it so `local/no-shared-class` passes.
- [x] **Step 4: Run them, watch them pass.** Same command → PASS. Then `cd /storage/development/lioneil/diskette/web && npm test && npm run lint && npm run lint:rules` → 0 failed, 0 lint errors.
- [x] **Step 5: Commit.** `git add web && git commit -m "feat(web): filter and sort the Planning page's rows from its toolbar"`

### Testing

- [x] **Unit** · `web/tests/useStepSelect.test.js`: `skipStep`. `web/tests/useDropMenu.test.js`: a kept-open submenu on a phone and at desktop width, closed by default.
- [x] **Feature** · `web/tests/PlanningMainWindow.test.js`: no match with Clear filters, the read-only viewer's toolbar, the sorted note.
- [x] **Verification** · Spec VP-1, VP-6, VP-7, VP-9, VP-11 (the test halves); `npm test` 1198 passed, `npm run lint` exit 0, `npm run lint:rules` 247 passed. VP-7 in the browser: 55 px one row at 1440 px with the sidebar closed, 95 px two lines with it open, 390 px two lines in both themes, no sideways scroll (rehearsal-2).

##### Manual *(covers VP-7)*

1. `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o diskette ./cmd/diskette`.
2. Make a small scratch project and serve it in the foreground: `rm -rf /tmp/dk-0130m && mkdir /tmp/dk-0130m && cd /tmp/dk-0130m && git init -q && /storage/development/lioneil/diskette/diskette init --key ABC && /storage/development/lioneil/diskette/diskette sprint new "Sprint one" && /storage/development/lioneil/diskette/diskette new "One" --sprint SPRINT-0001 && /storage/development/lioneil/diskette/diskette serve --port 7730`.
3. Open http://127.0.0.1:7730/planning at 1440 px wide; expect the search, Type, Priority, Assignee, Label, Column, the divider, the sort button reading Planning order, and Plan a sprint in the header.
4. Resize to 390 px; expect the title and Plan a sprint on the first line, the search and Filter and sort on the second, and `document.documentElement.scrollWidth === innerWidth` in the console.
5. Stop the server with Ctrl+C, then `rm -rf /tmp/dk-0130m`.

## Phase 5: Verification and hand-off

### Task 12: Verify, rehearse and hand off

**Kind:** peripheral (checks and documents)
**Breaking cases:** N/A: no code.

**Files:**

- Modify: this plan (the boxes), the spec (Amendments, if any), `docs/dev/in-progress/DEV-0130/progress/` (the verification notes)

**Interfaces:**

- Consumes: the built branch.
- Produces: ticked Verification boxes, the User Testing Guide's rehearsal line.

- [x] **Step 1: Run the full checks.** `cd /storage/development/lioneil/diskette/web && npm test && npm run lint && npm run lint:rules && npm run build`, then `cd .. && go test ./...` → 0 failed each.
- [x] **Step 2: Drive the spec's Verification Plan** with the `verification` skill, VP-1 to VP-11, using the User Testing Guide's Setup; record each `Verified when` result in the progress note.
- [x] **Step 3: Whole-branch review.** One Opus review of `git diff origin/main...HEAD`; fix each confirmed finding in this ticket and re-check it.
- [x] **Step 4: Rehearse the User Testing Guide** with a subagent from the user's starting state, driving it once and re-driving only the steps that broke; write the rehearsal line in its preamble.
- [x] **Step 5: Documentation.** No README or wiki page describes the Planning page's search today (`grep -rn "Planning" README.md docs/wiki` has no hits); the README tour is DEV-0084's. Note this in the progress note; no file changes.
- [x] **Step 6: Commit the docs and move the ticket to review.** `/tmp/diskette move DEV-0130 review`, `git add -A docs/dev && git commit -m "docs: move DEV-0130 to review"`.

### Testing

- [x] **Unit** · the whole suite: `cd /storage/development/lioneil/diskette/web && npm test` → 1198 passed, 0 failed.
- [x] **Feature** · `go test ./...` → exit 0 (the server is unchanged; this proves it).
- [x] **Verification** · Spec VP-1 to VP-11, each `Verified when` met, using the `verification` skill. Driven in Chromium by two rehearsals (`progress/rehearsal.md`, `progress/rehearsal-2.md`) and the unit and component tests:
  - AC-1, AC-2, AC-3: pass (VP-1)
  - AC-4, AC-5, AC-6, AC-38: pass (VP-2)
  - AC-7, AC-8, AC-9, AC-39: pass (VP-3)
  - AC-10, AC-11, AC-12, AC-13, AC-14: pass (VP-4)
  - AC-15, AC-16, AC-17, AC-18, AC-19, AC-25: pass (VP-5); a drag out and back leaves no row twice
  - AC-20, AC-21, AC-22, AC-23, AC-24, AC-42: pass (VP-6)
  - AC-26, AC-27, AC-28, AC-40, AC-41: pass (VP-7)
  - AC-29, AC-30: pass (VP-8)
  - AC-31, AC-32, AC-33: pass (VP-9)
  - AC-34, AC-35, AC-36: pass (VP-10); 26 to 80 ms to the DOM update on 500 tickets; the conflict path by `usePlanningRowMoves.test.js`
  - AC-37: pass (VP-11) by `PlanningMainWindow.test.js`; the second-device browser check is the User Testing Guide's step 24, which needs the user

##### Manual *(covers VP-1 to VP-11)*

1. Follow the User Testing Guide below from Setup step 1 to Cleanup; each Walkthrough step names the VP it proves.

## User Testing Guide

*Rehearsed 2026-11-14: driven once, 7 steps corrected and re-driven (Setup 2 and Walkthrough 5, 8, 13, 15, 18, 21).*
*Needs you: Setup step 4 and Walkthrough step 24 (a second device on your network for the read-only viewer), or nothing if you skip VP-11's browser check.*

### Setup

1. Build the binary with the web app from the branch, and define `dk` for it, in every terminal you use:

   ```bash
   cd /storage/development/lioneil/diskette && git checkout feature/DEV-0130-planning-filter-sort && make build
   dk() { /storage/development/lioneil/diskette/diskette "$@"; }
   ```

2. Make a scratch project with a team, an active and a planned sprint, and tickets of mixed types, priorities, points, assignees, labels and columns:

   ```bash
   rm -rf /tmp/dk-0130 && mkdir /tmp/dk-0130 && cd /tmp/dk-0130 && git init -q && git config user.email tester@example.com && git config user.name Tester && dk init --key ABC
   dk team add ari --name "Ari Lane" && dk team add bea --name "Bea Moss" && dk whoami ari
   dk sprint new "Sprint one" && dk sprint start SPRINT-0001 && dk sprint new "Sprint two"
   dk new "Pay with a saved card" --type feature --priority High --points 5 --assignee ari --label payments --column todo --sprint SPRINT-0001
   dk new "Fix the total rounding" --type bug --priority Critical --points 3 --assignee bea --label payments --column in-progress --sprint SPRINT-0001
   dk new "Cart icon badge" --type task --priority Low --points 2 --label ui --column done --sprint SPRINT-0001
   dk new "Coupon field" --type feature --priority Medium --points 8 --assignee ari --label ui --column todo --sprint SPRINT-0001
   dk new "Empty cart message" --type task --priority Medium --column done --sprint SPRINT-0001
   dk new "Order history" --type feature --priority High --points 13 --assignee bea --column todo --sprint SPRINT-0002
   dk new "Wishlist page" --type feature --priority Low --label ui --column backlog
   dk new "Refund flow" --type bug --priority High --points 5 --assignee ari --label payments --column backlog
   dk new "Gift cards" --type feature --priority Trivial --column backlog
   git add -A && git commit -qm init
   ```

3. Start the board in the foreground: `cd /tmp/dk-0130 && dk serve --port 7730`, and open http://127.0.0.1:7730/planning in a 1440 px wide window. Keep a second terminal in `/tmp/dk-0130` for the CLI steps.
4. Needs you, for the read-only steps only: run `dk serve --port 7731 --host <your LAN address>` in a third terminal and open `http://<your LAN address>:7731/planning` on a phone or another computer on the same network.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-6, VP-7, VP-8, VP-9, VP-10, VP-11)*

1. US-1, US-2 (VP-1): open Priority in the header and tick High. Expect Sprint one to list only Pay with a saved card, Sprint two to list Order history, and the Backlog to list Refund flow; Sprint one's header keeps `5 tickets, 18 points` and adds `1 of 5 match`.
2. Type `refund` in the search field. Expect only the Backlog to list a row (Refund flow), Sprint one and Sprint two to say `No tickets match` under their headers. Clear the search with its x, then press `/` and expect the search field to take focus.
3. US-3 (VP-2): click Clear. Open the sort button and pick Points. Expect each group ordered by points, smallest first, with Empty cart message, Wishlist page and Gift cards (no points) last in their parts; open the menu again and pick Descending; expect largest first and the no-points rows still last.
4. Pick Last update in the sort menu. Expect Descending checked (newest first), and the sort button to read Last update with a down arrow after it. Pick Planning order and Ascending.
5. With all five menus holding one choice each and the sort on Last update, and the sidebar closed, expect the header to span the main area on one row: Planning on the left, then the search, the five menus, Clear, the sort and Plan a sprint on the right, with no sideways scroll (in the console, `document.documentElement.scrollWidth === innerWidth` is `true`). Open the sidebar; expect the menus and the sort on a second line, pushed right, and the title, the search and Plan a sprint on the first. Compare the Board page's header: its sort button looks as before. Click Clear and pick Planning order, Ascending.
6. US-4 (VP-3): in planning order with Done last checked, expect Sprint one to list Pay with a saved card, Fix the total rounding, Coupon field, then a `DONE · 2` line, then Cart icon badge and Empty cart message. Untick Done last; expect the line gone and Pay with a saved card, Fix the total rounding, Cart icon badge, Coupon field, Empty cart message (the code order of unranked tickets). Tick it again.
7. In the second terminal: `dk move ABC-0004 done`. Expect Coupon field to move under the open rows into the done part with no reload. Then `dk move ABC-0004 todo`.
8. US-5 (VP-4): drag Coupon field above Pay with a saved card. Expect it first; reload and expect the same order; `grep '^rank:' docs/dev/*/ABC-0004/*.md docs/dev/*/ABC-0001/*.md` prints only ABC-0004's `rank: 1024` (a ticket with a rank comes before the unranked ones, and ABC-0001 has none).
9. Drag Pay with a saved card down among the done rows (between Cart icon badge and Empty cart message). Expect it to become the last open row, above Cart icon badge.
10. Focus the Coupon field row (Tab to the rows, arrows to it), press Alt+Down until it is the last open row, then Alt+Down once more. Expect it to move into Sprint two, at the top. Press Alt+Up to bring it back to the bottom of Sprint one's open part.
11. Open the row menu of Empty cart message (right-click, or Shift+F10 on the row) and pick Move to the top of its group. Expect it to become the first done row, still under the open rows.
12. US-6 (VP-5): pick Priority in the sort menu. Expect the line `Sorted by Priority. Drag a row onto another group to move it.` under the toolbar. Try to drag Coupon field above Fix the total rounding; expect the row to go back where it was.
13. In the second terminal, `git add -A && git commit -qm before-sorted-moves`. Drag Refund flow from the Backlog onto Sprint two. Expect it in Sprint two where Priority puts it; `git diff` shows its `sprint:` and `updated:` lines changed, no `rank:` line, and no other ticket file.
14. Focus Order history in Sprint two and press Alt+Down. Expect it in the Backlog; `git diff` still shows no `rank:` line changed. Press Alt+Up to send it back.
15. Open the row menu of any Sprint one row. Expect Move to the top and Move to the bottom of its group dimmed, with the tooltip `Sorted by Priority. Sort by planning order to reorder.` Move to sprint still works: its submenu lists `SPRINT-0001` (Active), `SPRINT-0002` and `Backlog`; send the row to `SPRINT-0002` and back to `SPRINT-0001`.
16. US-7, US-8 (VP-6): reload, then press Tab from the address bar until the search field has focus; keep pressing Tab and expect Type, Priority, Assignee, Label, Column, the sort button, then Plan a sprint, each with a focus ring, all before any row; the sort button's name reads `Sort by Points, ascending` (or the current sort). On the sort button press Down; expect the field to change to Points without the menu opening. Press Enter, then Escape; expect the menu closed and focus back on the sort button.
17. With a screen reader on (Orca, or the live region `[aria-live]` read in the console), tick a Label value and expect `N tickets match`; pick Code in the sort menu and expect `Sorted by Code, ascending, Done last`. Start a drag on a row; expect `Sorted by Code. Drop the ticket on another group to move it.`
18. US-9 (VP-7): resize to 390 px. Expect Filter and sort beside the search field, with a badge `1`. Tap it; expect a bottom sheet with Type, Priority, Assignee, Label, Column, Sort, and Clear filters. Open Type and tick Bug, then Feature; expect the sheet to stay open on Type's values after each tick. Check `document.documentElement.scrollWidth === innerWidth` in both themes (Settings, Theme).
19. US-10 (VP-8): back at 1440 px, set Assignee to Ari, sort by Points Descending, untick Done last. Open the Board page and set its Priority filter to Low. Reload the Planning page; expect Ari, Points Descending, Done last off. Open the Board; expect only its Low filter. In the console, `localStorage.setItem('diskette.planning.view', 'not json')` and reload; expect no filters, Planning order, Ascending, Done last on, and no console error.
20. US-11 (VP-9): set Label to payments and type `wishlist`. Expect `No tickets match` above the groups with a Clear filters button; click it; expect every group's rows back and the search empty.
21. US-12 (VP-10): sort by Priority and set Type to Bug. In the second terminal, `dk new "Broken coupon" --type bug --priority Critical --sprint SPRINT-0001 --column todo`. Expect the row in Sprint one right after Fix the total rounding (both Critical; the tie keeps planning order, and a new ticket has no rank) with no reload. `dk edit ABC-0010 --type task` and expect the row to leave; `dk delete ABC-0010` (it archives the ticket) and expect no row to change and Sprint one's tally to drop by one ticket.
22. A conflicting move cannot be timed by hand against the live updates; the `changed elsewhere` path is unchanged and proven by the conflict tests in `web/tests/usePlanningRowMoves.test.js`, which Phase 5 runs.
23. For the timing, in the console run `performance.mark('a')`, pick Points in the sort menu, then `performance.mark('b'); performance.measure('sort', 'a', 'b')` after the rows change; on this small project expect well under 100 ms. The 500-ticket timing is in the agent's verification notes.
24. US-13 (VP-11), needs Setup step 5: on the second device, open Planning, set Type to Feature and sort by Points. Expect the rows to change as in the first window, no drag handles, and Alt+Down to change nothing.
25. US-14: pagination of long groups is DEV-0132 and is not in this branch.

### Cleanup

1. Stop each `dk serve` with Ctrl+C.
2. `rm -rf /tmp/dk-0130`
3. The browser storage these steps wrote belongs to http://127.0.0.1:7730 and http://<your LAN address>:7731 only; your own board on its usual port keeps its views.
