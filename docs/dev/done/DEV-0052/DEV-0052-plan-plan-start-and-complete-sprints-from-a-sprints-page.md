# Plan, start and complete sprints from a Planning page: Implementation Plan

**Code:** DEV-0052 · **Date:** 2026-11-02 · **Ticket:** [DEV-0052-ticket-plan-start-and-complete-sprints-from-a-sprints-page.md](DEV-0052-ticket-plan-start-and-complete-sprints-from-a-sprints-page.md) · **Spec:** [DEV-0052-spec-plan-start-and-complete-sprints-from-a-sprints-page.md](DEV-0052-spec-plan-start-and-complete-sprints-from-a-sprints-page.md)

**Estimate:** 8 points: 3 phases and 18 tasks.

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes for tracking.

**Goal:** Add a Planning page to the web board where a writer plans, edits, starts and completes sprints and reads every sprint's tickets and the backlog, with the keys, menus, states and form-modal fixes the ticket lists.

**Design:** The ticket's design and the mockup at `docs/dev/in-progress/DEV-0052/progress/mockup/index.html` are approved, so there is no mockup phase. The spec has the page structure, the write table, the choices made where the code left room and the Verification Plan.

**Architecture:** The page adds no server code. `useSprints` and `useBoard` already hold every sprint and ticket and `useLiveUpdates` reloads both on every event. New composables derive the groups (`usePlanningGroups`), remember the collapsed groups (`usePlanningCollapse`), move focus through the rows (`usePlanningRows`, `usePlanningNavigation`) and send the four sprint writes (`useSprintWrites`) for the dialog (`useSprintDialog`), the Start and Complete buttons (`useSprintActions`) and the menus (`useSprintMenu`, `useContextMenu`). New components in `src/components/planning/` render them. `useTicketRoute` learns the `/planning` view so the ticket drawer opens at `/planning/<code>`.

**Tech stack:** Vue 3.5 `<script setup>`, vue-router 4, Vitest 5 with happy-dom (no component test library, so behavior is tested in composables), ESLint with the repo's own rules in `web/eslint/rules/`, Prettier, Stylelint, cspell.

## Global Constraints

- Commits are Conventional Commits, subject line only, with no trailer and no attribution of any kind (no `Co-Authored-By`, no generated-with line, no session URL). No ticket code, phase, task, Acceptance Criterion, spec or `docs/` path in code, comments, test names or commit subjects. Use `feat(web): ...`, `fix(web): ...` and `test(web): ...` subjects.
- Comments and JSDoc are plain sentences in the style of the surrounding file, with no em dash, no en dash and no negative parallelism. Whole words in class names (`dk-sprint-group-head`, not `dk-sg-hd`).
- A component's `<script setup>` holds imports, macros, composable calls and reactive declarations only (the `no-littering` rule). Behavior goes in a composable. An event handler in a template is a method reference or one call.
- A composable file is `src/composables/useX.js` and exports one named function, `useX` (the `composable-shape` rule), with JSDoc `@param` and `@returns`. A component documents its props with `@typedef {Object} Props` and `@type {Props}` as `SprintDetails.vue` does.
- A `dk-*` class is written by one component only and styled in that component's `<style scoped>`, never in `src/styles/app.css` (the `no-shared-class` and `no-global-component-class` rules). Gesso classes (`card`, `badge`, `btn`, `bar`, `empty`, `page-head`, `field`, `input`, `dialog`) are used as they are.
- Files go where `eslint/rules/folder-structure.js` allows: `src/components/<folder>/<Name>.vue`, `src/composables/useX.js`, `src/pages/planning/[code].vue`, `src/api/<name>.js`, tests in `web/tests/<name>.test.js`.
- Tests that need the DOM or `localStorage` start with `// @vitest-environment happy-dom`. A test of a composable that holds module state loads it with `vi.resetModules()` and a dynamic `import()`, as `tests/useSprints.test.js` does.
- At the end of every task: run `cd /storage/development/lioneil/diskette/web && npx prettier --write <the files the task changed>`, then `npx vitest run 2>&1 | tail -15` shows every test file passed, and `npx eslint <the same files>` prints no error (the two `vue/one-component-per-file` warnings in `tests/useDropMenu.test.js` are expected). The code in this plan is written to Prettier's output, so `--write` changes nothing or only the line breaks of a long template.
- Ticket codes such as `DEV-0010` and sprint codes such as `SPRINT-0002` in tests are sample data for the board's own tickets and sprints, as in the existing tests.
- Writes go through the existing server routes. No Go file changes in this plan.

## Code grounding

- Create: `web/src/composables/useCurrentView.js`: `'board'` or `'planning'` from the route path.
- Create: `web/src/composables/usePlanningGroups.js`: the active, planned and closed sprints, the Backlog, each group's rows, tallies and the plan for completing a sprint.
- Create: `web/src/composables/usePlanningCollapse.js`: which groups are collapsed and whether Closed sprints is open, kept in `localStorage`.
- Create: `web/src/composables/usePlanning.js`: loads the page and names its state (`loading`, `error`, `empty`, `ready`).
- Create: `web/src/composables/usePlanningRows.js`, `usePlanningNavigation.js`: roving tab stops, arrow keys and focus back to a row.
- Create: `web/src/composables/useSprintGroup.js`: one card's rows, tally, dates, days and state text.
- Create: `web/src/composables/usePlanningFocus.js`, `useSprintWrites.js`, `useSprintDialog.js`, `useSprintActions.js`, `useSprintMenu.js`, `useContextMenu.js`, `useKeySequence.js`.
- Create: `web/src/components/planning/PlanningView.vue`, `SprintGroup.vue`, `BacklogGroup.vue`, `PlanningRows.vue`, `PlanningRow.vue`, `SprintDialog.vue`; `web/src/components/shells/SprintProgress.vue`; `web/src/components/icons/IconPencil.vue`, `IconGripVertical.vue`; `web/src/pages/planning/[code].vue`.
- Modify: `web/src/router.js:5-8`: the `/planning/:code?` route.
- Modify: `web/src/preferences.js`: two keys.
- Modify: `web/src/api/sprints.js:3`: `createSprint`, `editSprint`, `startSprint`, `completeSprint` beside `listSprints`.
- Modify: `web/src/composables/useSprints.js`: `error` and `loaded`.
- Modify: `web/src/composables/useTicketRoute.js:8-19`, `useDocumentTitle.js`, `useColumnNavigation.js:19-24`: the Planning view.
- Modify: `web/src/components/sidebar/Sidebar.vue:14-19,36-42`: the Planning entry and `aria-current`.
- Modify: `web/src/components/shells/SprintDetails.vue`: uses `SprintProgress`.
- Modify: `web/src/composables/useConfirm.js:13-21`, `web/src/components/controls/ConfirmDialog.vue`: an `items` list and a form around the typed field.
- Modify: `web/src/composables/useDropMenu.js:44-66,118-122`, `web/src/components/controls/DropMenu.vue`: a point to open at and disabled items.
- Modify: `web/src/composables/useShortcutTable.js`, `useShortcuts.js`, `useCommands.js`, `web/src/components/shortcuts/ShortcutsModal.vue:31-37`, `web/src/components/command/CommandPaletteDialog.vue:78-80`.
- Modify: `web/src/components/board/NewTicketModal.vue:19-21`, `web/src/styles/app.css`: the form-modal rules.
- Test: `web/tests/`: one file per composable named below, plus additions to `useSprints.test.js`, `useShortcutTable.test.js` and `useDropMenu.test.js`.

Unchanged and relied on: `useLiveUpdates.js` (reloads tickets and sprints on every event), `useBoard.js`, `useMeta.js` (`canWrite`, `meta.dir`, `meta.columns[].resolved`), `useSprintDays.js`, `useSprintDetails.js`, `useSprintFilter.js`, `useFormat.js` (`count`), `useToast.js`, `useAnnounce.js`, `useOverlay.js`, `useCopy.js`, `useRetryButton.js`, `ConflictNotice.vue`, `ItemDetail.vue`, the illustrations.

## Confidence

- **Rows need no server change.** `api.Ticket` has `sprint`, `column`, `points`, `priority`, `assignee` and `type`, and the default `GET /api/v1/tickets` leaves out archived tickets, so `useBoard().tickets` gives every row. `api.Sprint` from `GET /api/v1/sprints` has `hash`, `done_points`, `scope_points`, `state` and `goal` (`internal/api/api.go:93-113`), which gives every card. Mirrors `SprintChip.vue`, which reads the same list.
- **Open versus resolved.** `api.Column` has `resolved` (`internal/api/api.go`, `Column`), filled from `workflow.resolved`, so the page never hard-codes `done` and `archived`.
- **The completion rule.** `CompleteSprint` moves unresolved tickets to the lowest-numbered planned sprint, else out of any sprint (`internal/domain/sprints.go:594-640`), and the CLI prints `completed X: N points done, M tickets moved to Y` (`internal/cli/sprint.go:208-215`). The confirmation and the toast reproduce both.
- **Sequence keys beat the drawer's keys.** `useShortcuts` registers its `keydown` listener on `document` when the app mounts, before the drawer registers its own (`useDrawerShortcuts.js:73`), and the drawer returns on `e.defaultPrevented`. A second key that the sequence handles and prevents never reaches the drawer's `p`. Rejected alternative: a capture-phase listener, which would also change the order for every other key.
- **Context menu on DropMenu.** `DropMenu.show(el, opener)` already opens a menu without its trigger (`DropMenu.vue`, used by `TicketMenu.vue`). Adding an optional point to `show` is the smallest change that places a menu at the pointer. Rejected alternative: a second menu component, which the ticket forbids.
- **`useSprints` swallows load errors** (`useSprints.js:18-24`), so the error state needs `error` and `loaded` there. Rejected alternative: calling `listSprints` again inside the page, which would give two sources for the same list.
- **Untested here.** The plan was not applied to a scratch copy. Each task's run steps are the check, and Phase 3's Manual runs the keys in a browser.

## Batching

- Phase 1 tasks 1 to 3 go to one implementer (task 2 reads task 1's `useSprints` fields and task 3 reads task 2's groups).
- Phase 1 tasks 4 to 7 go to one implementer after task 3.
- Phase 2 tasks 8 to 10 go to one implementer; tasks 11 to 14 go to one implementer after them.
- Phase 3 tasks 15 and 16 go to one implementer; tasks 17 and 18 go to one implementer after Phase 2.
- One Opus whole-branch review runs after task 18. No review runs between tasks.

---

## Phase 1: The Planning page, read-only

A reader can open `/planning` from the sidebar, see every sprint, its card, its rows and the backlog, collapse groups, open a ticket in the drawer at `/planning/<code>`, and see the loading, error and empty states. No control changes a sprint yet. Testable alone with `npx vitest run` and the served board.

### Task 1: Preference keys, sprint load state and the current view

**Files:**
- Modify: `web/src/preferences.js`, `web/src/composables/useSprints.js`, `web/src/composables/useTicketRoute.js`, `web/src/composables/useDocumentTitle.js`
- Create: `web/src/composables/useCurrentView.js`
- Test: `web/tests/useSprints.test.js`, `web/tests/useTicketRoute.test.js`

**Interfaces:**
- Produces: `useSprints() -> { sprints, active, loaded: Ref<boolean>, error: Ref<Error | null>, loadSprints, reloadSprints }`
- Produces: `useCurrentView() -> { view: ComputedRef<'board' | 'planning'> }`
- Produces: `useTicketRoute() -> { code, isOpen, open(code), close() }`, where `open` and `close` go to `/planning...` when `view` is `'planning'`

- [x] **Step 1: Write the failing tests.** Append to `web/tests/useSprints.test.js`, inside the existing `describe('useSprints', ...)` block:

```js
  it('records a failed load, and clears it with the next success', async () => {
    listSprints.mockRejectedValueOnce(new Error('down'));
    const { error, loaded, loadSprints } = await load();
    await loadSprints();
    expect(error.value.message).toBe('down');
    expect(loaded.value).toBe(false);
    listSprints.mockResolvedValueOnce([{ code: 'S1', state: 'planned' }]);
    await loadSprints();
    expect(error.value).toBeNull();
    expect(loaded.value).toBe(true);
  });
```

Create `web/tests/useTicketRoute.test.js`:

```js
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { route, push } = vi.hoisted(() => ({ route: { path: '/board', params: {}, query: {} }, push: vi.fn() }));
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));

import { useCurrentView } from '@/composables/useCurrentView.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

describe('the current view', () => {
  it.each([
    ['/board', 'board'],
    ['/board/DEV-0001', 'board'],
    ['/planning', 'planning'],
    ['/planning/DEV-0001', 'planning'],
    ['/planningx', 'board'],
  ])('reads %s as the %s', (path, view) => {
    route.path = path;
    expect(useCurrentView().view.value).toBe(view);
  });
});

describe('the ticket route', () => {
  beforeEach(() => {
    push.mockReset();
    route.path = '/board';
    route.params = {};
    route.query = {};
  });

  it('opens and closes a ticket on the board', () => {
    const { open, close } = useTicketRoute();
    open('DEV-0001');
    expect(push).toHaveBeenLastCalledWith(expect.objectContaining({ path: '/board/DEV-0001' }));
    close();
    expect(push).toHaveBeenLastCalledWith(expect.objectContaining({ path: '/board' }));
  });

  it('opens and closes a ticket on the Planning page, with no board filters in the address', () => {
    route.path = '/planning';
    route.query = { sprint: 'SPRINT-0001' };
    const { open, close } = useTicketRoute();
    open('DEV-0001');
    expect(push).toHaveBeenLastCalledWith({ path: '/planning/DEV-0001' });
    close();
    expect(push).toHaveBeenLastCalledWith({ path: '/planning' });
  });

  it('reads the open ticket from the route on both views', () => {
    route.path = '/planning/DEV-0002';
    route.params = { code: 'DEV-0002' };
    const { code, isOpen } = useTicketRoute();
    expect(code.value).toBe('DEV-0002');
    expect(isOpen.value).toBe(true);
  });
});
```

- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useSprints.test.js tests/useTicketRoute.test.js` → FAIL (`error` is undefined, `useCurrentView.js` not found).
- [x] **Step 3: Implement.** In `web/src/preferences.js` add before the closing `});`:

```js
  // the groups the viewer collapsed or expanded on the Planning page, by project folder
  planningCollapsed: 'diskette.planning.collapsed',
  // whether the Closed sprints toggle on the Planning page is open
  planningClosed: 'diskette.planning.closed',
```

Create `web/src/composables/useCurrentView.js`:

```js
import { computed } from 'vue';
import { useRoute } from 'vue-router';

/**
 * Which page the address shows: the Planning page for /planning and its ticket routes, the board for any other path.
 * @returns {{ view: import('vue').ComputedRef<'board' | 'planning'> }} The view's name.
 */
export function useCurrentView() {
  const route = useRoute();
  /** @type {import('vue').ComputedRef<'board' | 'planning'>} */
  const view = computed(() => (/^\/planning(\/|$)/.test(route.path) ? 'planning' : 'board'));
  return { view };
}
```

Replace `web/src/composables/useSprints.js` from `/** @type {import('vue').Ref<object[]>} */` to the end with:

```js
/** @type {import('vue').Ref<object[]>} */
const sprints = ref([]);
/** @type {import('vue').Ref<Error | null>} */
const error = ref(null);
/** @type {import('vue').Ref<boolean>} */
const loaded = ref(false);
/** @type {import('vue').ComputedRef<object | null>} */
const active = computed(() => sprints.value.find((sprint) => sprint.state === 'active') ?? null);
let loading = null;
let latest = 0;

/**
 * Keeps a fetched list as the shared one and clears the last failure.
 * @param {object[]} list - The sprints the server answered.
 * @returns {void}
 */
function accept(list) {
  sprints.value = list;
  loaded.value = true;
  error.value = null;
}

/**
 * Loads the sprints once, and again on the next call after a failure. A response older than the latest request is
 * ignored. A failure is kept in `error`.
 * @returns {Promise<void>} Resolves when the load has finished.
 */
function loadSprints() {
  const request = ++latest;
  loading ??= listSprints()
    .then((list) => {
      if (request === latest) accept(list);
    })
    .catch((e) => {
      loading = null;
      error.value = e;
    });
  return loading;
}

/**
 * Fetches the sprints again, and keeps the old list when the request fails. A response older than the latest request
 * is ignored. A failure is kept in `error`.
 * @returns {Promise<void>} Resolves when the request has finished.
 */
function reloadSprints() {
  const request = ++latest;
  return listSprints()
    .then((list) => {
      if (request === latest) accept(list);
    })
    .catch((e) => {
      error.value = e;
    });
}

/**
 * The shared sprint list and the calls that load it.
 * @returns {{
 *   sprints: import('vue').Ref<object[]>,
 *   active: import('vue').ComputedRef<object | null>,
 *   loaded: import('vue').Ref<boolean>,
 *   error: import('vue').Ref<Error | null>,
 *   loadSprints: () => Promise<void>,
 *   reloadSprints: () => Promise<void>,
 * }} The sprints, the active one, whether a load has ever succeeded, the last failure, and the load and reload calls.
 */
export function useSprints() {
  return { sprints, active, loaded, error, loadSprints, reloadSprints };
}
```

Replace the body of `useTicketRoute` in `web/src/composables/useTicketRoute.js` (keep the imports and add `import { useCurrentView } from '@/composables/useCurrentView.js';` after the `useBoardView` import):

```js
// The route names the open ticket; opening another replaces it and closing it returns to the page it opened over,
// the board or the Planning page. The board keeps its filters in the address; the Planning page has none. This is
// the one place that reads the code from the route.
export function useTicketRoute() {
  const route = useRoute();
  const router = useRouter();
  const { view } = useCurrentView();
  const { DEFAULT_FILTERS, NONE } = useBoardView();
  const { pickFilterQuery } = useFilterQuery(Object.keys(DEFAULT_FILTERS), NONE);
  const code = computed(() => route.params.code || '');
  const isOpen = computed(() => code.value !== '');
  const base = () => (view.value === 'planning' ? '/planning' : '/board');
  const go = (path) =>
    router.push(view.value === 'planning' ? { path } : { path, query: pickFilterQuery(route.query) });
  const open = (c) => go(`${base()}/${encodeURIComponent(c)}`);
  const close = () => go(base());
  return { code, isOpen, open, close };
}
```

Replace `web/src/composables/useDocumentTitle.js`:

```js
import { watch } from 'vue';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useMeta } from '@/composables/useMeta.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

// The tab names the open ticket by its code, and the page otherwise: the board or the Planning page.
export function useDocumentTitle() {
  const { meta } = useMeta();
  const { code } = useTicketRoute();
  const { view } = useCurrentView();
  watch(
    [meta, code, view],
    ([m, c, v]) => {
      if (c) document.title = c;
      else if (m) document.title = `${m.name} ${v}`;
    },
    { immediate: true },
  );
}
```

- [x] **Step 4: Run them, watch them pass.** `npx vitest run tests/useSprints.test.js tests/useTicketRoute.test.js` → PASS, then `npx vitest run 2>&1 | tail -8` → every file passed.
- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/preferences.js web/src/composables web/tests && git commit -m "feat(web): read the Planning view from the route and record sprint load failures"`

### Task 2: The groups of the Planning page

**Files:**
- Create: `web/src/composables/usePlanningGroups.js`
- Test: `web/tests/usePlanningGroups.test.js`

**Interfaces:**
- Consumes: `useBoard() -> { tickets: Ref<Ticket[]>, columns: ComputedRef<{name, resolved?, hidden?}[]> }`, `useSprints() -> { sprints: Ref<Sprint[]> }`, `useFormat() -> { count(n, noun): string }`
- Produces: `usePlanningGroups() -> { active, planned, closed, quiet, hasSprints, backlog, rowsFor(group), tally(rows), completion(code) }` where `backlog` is `{ code: 'backlog', name: 'Backlog', state: 'backlog' }`, `rowsFor(group)` is the group's tickets in code order, `tally(rows)` is `"3 tickets, 10 points"`, `quiet` is true when no sprint is active or planned, and `completion(code)` is `{ open: Ticket[], points: number, target: Sprint | null }`

- [x] **Step 1: Write the failing test.** Create `web/tests/usePlanningGroups.test.js`:

```js
// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useSprints } from '@/composables/useSprints.js';

const columns = [
  { name: 'backlog' },
  { name: 'todo' },
  { name: 'done', resolved: true },
  { name: 'archived', resolved: true, hidden: true },
];
const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'backlog',
  type: 'task',
  priority: 'Medium',
  ...extra,
});

function seed() {
  useMeta().meta.value = { columns };
  useSprints().sprints.value = [
    { code: 'SPRINT-0003', state: 'planned', name: 'Next' },
    { code: 'SPRINT-0001', state: 'closed', name: 'Old' },
    { code: 'SPRINT-0002', state: 'active', name: 'Now' },
    { code: 'SPRINT-0004', state: 'planned', name: 'Later' },
    { code: 'SPRINT-0000', state: 'closed', name: 'Older' },
  ];
  useBoard().tickets.value = [
    ticket('DEV-0010', { sprint: 'SPRINT-0002', points: 5 }),
    ticket('DEV-0009', { sprint: 'SPRINT-0002', column: 'done', points: 3 }),
    ticket('DEV-0011', { sprint: 'SPRINT-0003' }),
    ticket('DEV-0012', { sprint: 'SPRINT-0001', column: 'done', points: 2 }),
    ticket('DEV-0013', { points: 1 }),
    ticket('DEV-0014', { points: 4, column: 'todo' }),
    ticket('DEV-0015', { column: 'done' }),
  ];
}

describe('the Planning groups', () => {
  beforeEach(seed);

  it('orders the sprints: the active one, the planned ones by code, the closed ones newest first', () => {
    const { active, planned, closed } = usePlanningGroups();
    expect(active.value.code).toBe('SPRINT-0002');
    expect(planned.value.map((s) => s.code)).toEqual(['SPRINT-0003', 'SPRINT-0004']);
    expect(closed.value.map((s) => s.code)).toEqual(['SPRINT-0001', 'SPRINT-0000']);
  });

  it('lists a sprint rows by ticket number, and the open tickets of no sprint in the backlog', () => {
    const { planned, active, backlog, rowsFor } = usePlanningGroups();
    expect(rowsFor(active.value).map((t) => t.code)).toEqual(['DEV-0009', 'DEV-0010']);
    expect(rowsFor(planned.value[0]).map((t) => t.code)).toEqual(['DEV-0011']);
    expect(rowsFor(backlog).map((t) => t.code)).toEqual(['DEV-0013', 'DEV-0014']);
  });

  it('tallies tickets and points, and counts a ticket without points as none', () => {
    const { active, planned, backlog, rowsFor, tally } = usePlanningGroups();
    expect(tally(rowsFor(active.value))).toBe('2 tickets, 8 points');
    expect(tally(rowsFor(planned.value[0]))).toBe('1 ticket, 0 points');
    expect(tally(rowsFor(backlog))).toBe('2 tickets, 5 points');
    expect(tally([ticket('X-1', { points: 1 })])).toBe('1 ticket, 1 point');
    expect(tally([])).toBe('0 tickets, 0 points');
  });

  it('plans a completion: the open tickets, their points and the lowest planned sprint', () => {
    const { completion } = usePlanningGroups();
    const plan = completion('SPRINT-0002');
    expect(plan.open.map((t) => t.code)).toEqual(['DEV-0010']);
    expect(plan.points).toBe(5);
    expect(plan.target.code).toBe('SPRINT-0003');
  });

  it('sends the open tickets to the backlog when no sprint is planned', () => {
    useSprints().sprints.value = [{ code: 'SPRINT-0002', state: 'active', name: 'Now' }];
    expect(usePlanningGroups().completion('SPRINT-0002').target).toBeNull();
  });

  it('is quiet with only closed sprints, and has sprints once any exists', () => {
    const groups = usePlanningGroups();
    expect(groups.quiet.value).toBe(false);
    useSprints().sprints.value = [{ code: 'SPRINT-0001', state: 'closed', name: 'Old' }];
    expect(groups.quiet.value).toBe(true);
    expect(groups.hasSprints.value).toBe(true);
    useSprints().sprints.value = [];
    expect(groups.hasSprints.value).toBe(false);
  });

  it('follows a reload of the tickets and the sprints', () => {
    const { backlog, rowsFor } = usePlanningGroups();
    expect(rowsFor(backlog)).toHaveLength(2);
    useBoard().tickets.value = [ticket('DEV-0020')];
    expect(rowsFor(backlog).map((t) => t.code)).toEqual(['DEV-0020']);
  });
});
```

- [x] **Step 2: Run it, watch it fail.** `npx vitest run tests/usePlanningGroups.test.js` → FAIL ("Failed to resolve import usePlanningGroups.js").
- [x] **Step 3: Implement.** Create `web/src/composables/usePlanningGroups.js`:

```js
import { computed } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useSprints } from '@/composables/useSprints.js';

// Codes compare as numbers, so DEV-0009 comes before DEV-0010.
const byCode = (a, b) => a.code.localeCompare(b.code, undefined, { numeric: true });
const sum = (rows) => rows.reduce((total, t) => total + (t.points ?? 0), 0);
const BACKLOG = Object.freeze({ code: 'backlog', name: 'Backlog', state: 'backlog' });

/**
 * The groups of the Planning page, derived from the shared sprint list and the board's tickets, so a live reload of
 * either changes the page. A sprint's rows are the tickets whose sprint is its code; the backlog's rows are the open
 * tickets in no sprint, a ticket being open when its column is not one the project marks resolved.
 * @returns {{
 *   active: import('vue').ComputedRef<object | null>,
 *   planned: import('vue').ComputedRef<object[]>,
 *   closed: import('vue').ComputedRef<object[]>,
 *   quiet: import('vue').ComputedRef<boolean>,
 *   hasSprints: import('vue').ComputedRef<boolean>,
 *   backlog: { code: string, name: string, state: string },
 *   rowsFor: (group: { code: string }) => object[],
 *   tally: (rows: object[]) => string,
 *   completion: (code: string) => { open: object[], points: number, target: object | null },
 * }} The active sprint, the planned sprints by code, the closed sprints newest first, whether no sprint is active or
 *   planned, whether any sprint exists, the backlog group, a group's rows, a tally such as "3 tickets, 10 points", and
 *   what completing a sprint moves and where.
 */
export function usePlanningGroups() {
  const { tickets, columns } = useBoard();
  const { sprints } = useSprints();
  const { count } = useFormat();

  const resolved = computed(() => new Set(columns.value.filter((c) => c.resolved).map((c) => c.name)));
  const isOpen = (ticket) => !resolved.value.has(ticket.column);

  const bySprint = computed(() => {
    const map = new Map();
    for (const ticket of [...tickets.value].sort(byCode)) {
      if (!ticket.sprint) continue;
      if (!map.has(ticket.sprint)) map.set(ticket.sprint, []);
      map.get(ticket.sprint).push(ticket);
    }
    return map;
  });
  const backlogRows = computed(() => tickets.value.filter((t) => !t.sprint && isOpen(t)).sort(byCode));

  const active = computed(() => sprints.value.find((s) => s.state === 'active') ?? null);
  // A sprint whose state is neither active nor closed is planned, as the server reads it.
  const planned = computed(() =>
    sprints.value.filter((s) => s.state !== 'active' && s.state !== 'closed').sort(byCode),
  );
  const closed = computed(() => sprints.value.filter((s) => s.state === 'closed').sort((a, b) => byCode(b, a)));
  const quiet = computed(() => !active.value && planned.value.length === 0);
  const hasSprints = computed(() => sprints.value.length > 0);

  const rowsFor = (group) => (group.code === BACKLOG.code ? backlogRows.value : (bySprint.value.get(group.code) ?? []));
  const tally = (rows) => `${count(rows.length, 'ticket')}, ${count(sum(rows), 'point')}`;

  // Completing a sprint moves its open tickets to the lowest-numbered planned sprint, or out of any sprint.
  function completion(code) {
    const open = (bySprint.value.get(code) ?? []).filter(isOpen);
    return { open, points: sum(open), target: planned.value[0] ?? null };
  }

  return { active, planned, closed, quiet, hasSprints, backlog: BACKLOG, rowsFor, tally, completion };
}
```

- [x] **Step 4: Run it, watch it pass.** `npx vitest run tests/usePlanningGroups.test.js` → 7 passed.
- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/composables/usePlanningGroups.js web/tests/usePlanningGroups.test.js && git commit -m "feat(web): derive the Planning groups from the sprints and the board's tickets"`

### Task 3: Collapsed groups and the Closed sprints toggle

**Files:**
- Create: `web/src/composables/usePlanningCollapse.js`
- Test: `web/tests/usePlanningCollapse.test.js`

**Interfaces:**
- Consumes: `useMeta() -> { meta }` (`meta.value.dir`), `useSprints() -> { sprints, loaded }`, `usePlanningGroups() -> { backlog }`, `PREFERENCES.planningCollapsed` (`'diskette.planning.collapsed'`), `PREFERENCES.planningClosed` (`'diskette.planning.closed'`)
- Produces: `usePlanningCollapse() -> { isCollapsed(group: { code, state }): boolean, toggle(group): void, closedOpen: Ref<boolean>, toggleClosed(): void }`

- [x] **Step 1: Write the failing test.** Create `web/tests/usePlanningCollapse.test.js`:

```js
// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const COLLAPSED = 'diskette.planning.collapsed';
const CLOSED = 'diskette.planning.closed';
const active = { code: 'SPRINT-0002', state: 'active' };
const closed = { code: 'SPRINT-0001', state: 'closed' };
const backlog = { code: 'backlog', state: 'backlog' };

// A fresh copy of the modules each time, since the choices are created when they load.
async function load(dir = '/work/a') {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  useMeta().meta.value = { dir, columns: [] };
  useSprints().sprints.value = [active, closed];
  useSprints().loaded.value = true;
  await nextTick();
  return (await import('@/composables/usePlanningCollapse.js')).usePlanningCollapse();
}

const saved = () => JSON.parse(localStorage.getItem(COLLAPSED));

describe('the collapsed Planning groups', () => {
  beforeEach(() => localStorage.clear());

  it('start expanded, except a closed sprint', async () => {
    const { isCollapsed } = await load();
    expect(isCollapsed(active)).toBe(false);
    expect(isCollapsed(backlog)).toBe(false);
    expect(isCollapsed(closed)).toBe(true);
  });

  it('flip with a toggle and are saved for the folder', async () => {
    const { isCollapsed, toggle } = await load();
    toggle(active);
    toggle(closed);
    await nextTick();
    expect(isCollapsed(active)).toBe(true);
    expect(isCollapsed(closed)).toBe(false);
    expect(saved()['/work/a']).toEqual({ 'SPRINT-0002': true, 'SPRINT-0001': false });
  });

  it('come back for the same folder and not for another', async () => {
    localStorage.setItem(
      COLLAPSED,
      JSON.stringify({ '/work/a': { backlog: true }, '/work/b': { 'SPRINT-0002': true } }),
    );
    const same = await load('/work/a');
    expect(same.isCollapsed(backlog)).toBe(true);
    expect(same.isCollapsed(active)).toBe(false);
  });

  it('drop a sprint that no longer exists', async () => {
    localStorage.setItem(COLLAPSED, JSON.stringify({ '/work/a': { 'SPRINT-0009': true, 'SPRINT-0002': true } }));
    await load('/work/a');
    expect(saved()['/work/a']).toEqual({ 'SPRINT-0002': true });
  });

  it('leave every group at its default when the saved value is malformed', async () => {
    localStorage.setItem(COLLAPSED, '{not json');
    const { isCollapsed } = await load();
    expect(isCollapsed(active)).toBe(false);
    expect(isCollapsed(closed)).toBe(true);
  });
});

describe('the Closed sprints toggle', () => {
  beforeEach(() => localStorage.clear());

  it('starts closed, opens with a toggle and is remembered', async () => {
    const first = await load();
    expect(first.closedOpen.value).toBe(false);
    first.toggleClosed();
    await nextTick();
    expect(localStorage.getItem(CLOSED)).toBe('true');
    const again = await load();
    expect(again.closedOpen.value).toBe(true);
  });
});
```

- [x] **Step 2: Run it, watch it fail.** `npx vitest run tests/usePlanningCollapse.test.js` → FAIL (module not found).
- [x] **Step 3: Implement.** Create `web/src/composables/usePlanningCollapse.js`:

```js
import { reactive, ref, watch } from 'vue';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useSprints } from '@/composables/useSprints.js';
import { PREFERENCES } from '@/preferences.js';

// The viewer's explicit choices, { [group code]: true when collapsed }, kept in this browser per project folder. A group
// with no choice follows its default: a closed sprint is collapsed and every other group is expanded.
const choices = reactive({});

function readAll() {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFERENCES.planningCollapsed) ?? 'null');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

function readClosed() {
  try {
    return localStorage.getItem(PREFERENCES.planningClosed) === 'true';
  } catch {
    return false;
  }
}

const closedOpen = ref(readClosed());
const { meta } = useMeta();
const { sprints, loaded } = useSprints();
const { backlog } = usePlanningGroups();
let restored = false;

const known = (code) => code === backlog.code || sprints.value.some((s) => s.code === code);

// Writes this folder's entry with only the groups the project still has.
function save() {
  const dir = meta.value?.dir;
  if (!restored || !dir) return;
  const kept = Object.fromEntries(Object.entries(choices).filter(([code]) => known(code)));
  try {
    localStorage.setItem(PREFERENCES.planningCollapsed, JSON.stringify({ ...readAll(), [dir]: kept }));
  } catch {
    // storage may be full or blocked; the choices are just not remembered
  }
}

// Restores this folder's choices once the folder and the sprints are known. A sprint that no longer exists is dropped.
watch(
  [() => meta.value?.dir, loaded],
  ([dir, ready]) => {
    if (restored || !dir || !ready) return;
    restored = true;
    const saved = readAll()[dir];
    if (saved && typeof saved === 'object') {
      for (const [code, collapsed] of Object.entries(saved)) {
        if (known(code) && typeof collapsed === 'boolean') choices[code] = collapsed;
      }
    }
    save();
  },
  { immediate: true },
);

watch(choices, save, { deep: true });

watch(closedOpen, (open) => {
  try {
    localStorage.setItem(PREFERENCES.planningClosed, String(open));
  } catch {
    // storage may be full or blocked; the toggle is just not remembered
  }
});

/**
 * Which Planning groups the viewer has collapsed, and whether the Closed sprints toggle is open, both kept in this
 * browser.
 * @returns {{
 *   isCollapsed: (group: { code: string, state: string }) => boolean,
 *   toggle: (group: { code: string, state: string }) => void,
 *   closedOpen: import('vue').Ref<boolean>,
 *   toggleClosed: () => void,
 * }} Whether a group is collapsed, a switch for it, whether Closed sprints is open, and its switch.
 */
export function usePlanningCollapse() {
  const isCollapsed = (group) => choices[group.code] ?? group.state === 'closed';
  const toggle = (group) => {
    choices[group.code] = !isCollapsed(group);
  };
  const toggleClosed = () => {
    closedOpen.value = !closedOpen.value;
  };
  return { isCollapsed, toggle, closedOpen, toggleClosed };
}
```

- [x] **Step 4: Run it, watch it pass.** `npx vitest run tests/usePlanningCollapse.test.js` → 6 passed.
- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/composables/usePlanningCollapse.js web/tests/usePlanningCollapse.test.js && git commit -m "feat(web): remember the collapsed Planning groups and the Closed sprints toggle"`

### Task 4: Roving rows and keyboard navigation

**Files:**
- Create: `web/src/composables/usePlanningRows.js`, `web/src/composables/usePlanningNavigation.js`
- Test: `web/tests/usePlanningRows.test.js`, `web/tests/usePlanningNavigation.test.js`

**Interfaces:**
- Consumes: `usePlanningGroups() -> { active, planned, closed, backlog, hasSprints, rowsFor(group) }`, `usePlanningCollapse() -> { isCollapsed(group), closedOpen }`, `useTicketRoute() -> { code }`
- Produces: `usePlanningRows() -> { isTabbable(list: 'main' | 'closed', code): boolean, stepFrom(list, code, key): string | undefined, remember(list, code): void }`
- Produces: `usePlanningNavigation() -> { onKeydown(e: KeyboardEvent): void, onFocusin(e: FocusEvent): void }`. A row element has `data-row="<ticket code>"` and `data-list="main" | "closed"`.

- [x] **Step 1: Write the failing tests.** Create `web/tests/usePlanningRows.test.js`:

```js
// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';

const columns = [{ name: 'backlog' }, { name: 'todo' }, { name: 'done', resolved: true }];
const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'backlog',
  type: 'task',
  priority: 'Medium',
  ...extra,
});
const planned = { code: 'SPRINT-0003', state: 'planned' };
const closed = { code: 'SPRINT-0001', state: 'closed' };

// A fresh copy of the modules each time, since the remembered rows and the choices are created when they load.
async function load() {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/w', columns };
  useSprints().sprints.value = [{ code: 'SPRINT-0002', state: 'active' }, planned, closed];
  useSprints().loaded.value = true;
  useBoard().tickets.value = [
    ticket('DEV-0009', { sprint: 'SPRINT-0002' }),
    ticket('DEV-0010', { sprint: 'SPRINT-0002' }),
    ticket('DEV-0011', { sprint: 'SPRINT-0003' }),
    ticket('DEV-0012', { sprint: 'SPRINT-0001', column: 'done' }),
    ticket('DEV-0013'),
    ticket('DEV-0014'),
  ];
  await nextTick();
  const { usePlanningCollapse } = await import('@/composables/usePlanningCollapse.js');
  const { usePlanningRows } = await import('@/composables/usePlanningRows.js');
  return { rows: usePlanningRows(), collapse: usePlanningCollapse() };
}

describe('the Planning rows', () => {
  it('make the first row the one Tab stop until a row is focused', async () => {
    const { rows } = await load();
    expect(['DEV-0009', 'DEV-0010', 'DEV-0011', 'DEV-0013', 'DEV-0014'].map((c) => rows.isTabbable('main', c))).toEqual(
      [true, false, false, false, false],
    );
  });

  it('move the Tab stop to the row last focused, and back to the first when its group collapses', async () => {
    const { rows, collapse } = await load();
    rows.remember('main', 'DEV-0011');
    expect(rows.isTabbable('main', 'DEV-0011')).toBe(true);
    expect(rows.isTabbable('main', 'DEV-0009')).toBe(false);
    collapse.toggle(planned);
    expect(rows.isTabbable('main', 'DEV-0009')).toBe(true);
  });

  it('step between rows across the groups, skipping a collapsed group', async () => {
    const { rows, collapse } = await load();
    expect(rows.stepFrom('main', 'DEV-0010', 'ArrowDown')).toBe('DEV-0011');
    expect(rows.stepFrom('main', 'DEV-0011', 'ArrowUp')).toBe('DEV-0010');
    collapse.toggle(planned);
    expect(rows.stepFrom('main', 'DEV-0010', 'ArrowDown')).toBe('DEV-0013');
  });

  it('stop at the ends, and jump with Home and End', async () => {
    const { rows } = await load();
    expect(rows.stepFrom('main', 'DEV-0009', 'ArrowUp')).toBe('DEV-0009');
    expect(rows.stepFrom('main', 'DEV-0014', 'ArrowDown')).toBe('DEV-0014');
    expect(rows.stepFrom('main', 'DEV-0011', 'Home')).toBe('DEV-0009');
    expect(rows.stepFrom('main', 'DEV-0011', 'End')).toBe('DEV-0014');
    expect(rows.stepFrom('main', 'DEV-0011', 'PageDown')).toBeUndefined();
  });

  it('keep the closed sprints rows as their own list, empty until the toggle and the sprint are open', async () => {
    const { rows, collapse } = await load();
    expect(rows.isTabbable('closed', 'DEV-0012')).toBe(false);
    collapse.toggleClosed();
    expect(rows.isTabbable('closed', 'DEV-0012')).toBe(false);
    collapse.toggle(closed);
    expect(rows.isTabbable('closed', 'DEV-0012')).toBe(true);
  });
});
```

Create `web/tests/usePlanningNavigation.test.js`:

```js
// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const route = await vi.hoisted(async () => {
  const { reactive } = await import('vue');
  return reactive({ path: '/planning', params: { code: '' }, query: {} });
});
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push: () => {} }) }));

const columns = [{ name: 'backlog' }];
const ticket = (code, sprint) => ({ code, title: code, column: 'backlog', type: 'task', priority: 'Medium', sprint });

async function load() {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/w', columns };
  useSprints().sprints.value = [{ code: 'SPRINT-0002', state: 'active' }];
  useSprints().loaded.value = true;
  useBoard().tickets.value = [ticket('DEV-0009', 'SPRINT-0002'), ticket('DEV-0010', 'SPRINT-0002')];
  await nextTick();
  document.body.innerHTML = `
    <button data-row="DEV-0009" data-list="main"></button>
    <button data-row="DEV-0010" data-list="main"></button>`;
  const { usePlanningNavigation } = await import('@/composables/usePlanningNavigation.js');
  return usePlanningNavigation();
}

const row = (code) => document.querySelector(`[data-row="${code}"]`);
const key = (target, name, extra = {}) => ({ target, key: name, preventDefault: vi.fn(), ...extra });

describe('Planning navigation', () => {
  beforeEach(() => {
    route.params = { code: '' };
  });

  it('moves focus to the next row with the arrow keys', async () => {
    const { onKeydown } = await load();
    const e = key(row('DEV-0009'), 'ArrowDown');
    onKeydown(e);
    expect(document.activeElement).toBe(row('DEV-0010'));
    expect(e.preventDefault).toHaveBeenCalled();
  });

  it('leaves a key alone outside a row or with a modifier held', async () => {
    const { onKeydown } = await load();
    const outside = key(document.body, 'ArrowDown');
    onKeydown(outside);
    expect(outside.preventDefault).not.toHaveBeenCalled();
    const held = key(row('DEV-0009'), 'ArrowDown', { altKey: true });
    onKeydown(held);
    expect(held.preventDefault).not.toHaveBeenCalled();
  });

  it('remembers the focused row as the Tab stop of its list', async () => {
    const { onFocusin } = await load();
    onFocusin({ target: row('DEV-0010') });
    const { usePlanningRows } = await import('@/composables/usePlanningRows.js');
    expect(usePlanningRows().isTabbable('main', 'DEV-0010')).toBe(true);
  });

  it('returns focus to the row of a ticket whose drawer closes', async () => {
    await load();
    route.params = { code: 'DEV-0010' };
    await nextTick();
    route.params = { code: '' };
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(row('DEV-0010'));
  });
});
```

- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/usePlanningRows.test.js tests/usePlanningNavigation.test.js` → FAIL (modules not found).
- [x] **Step 3: Implement.** Create `web/src/composables/usePlanningRows.js`:

```js
import { computed, reactive } from 'vue';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';

// The row each list last had focus on. The open groups' rows and the closed sprints' rows are two lists, each one Tab
// stop, so Tab passes from the first list to the Closed sprints toggle and on.
const current = reactive({ main: '', closed: '' });

/**
 * The rows the Planning page shows, as lists of ticket codes in page order with collapsed groups left out, and the
 * roving Tab stop on each list.
 * @returns {{
 *   isTabbable: (list: 'main' | 'closed', code: string) => boolean,
 *   stepFrom: (list: 'main' | 'closed', code: string, key: string) => string | undefined,
 *   remember: (list: 'main' | 'closed', code: string) => void,
 * }} Whether a row takes Tab, the row a key moves to, and a note of the row that has focus.
 */
export function usePlanningRows() {
  const { active, planned, closed, backlog, hasSprints, rowsFor } = usePlanningGroups();
  const { isCollapsed, closedOpen } = usePlanningCollapse();

  const shown = (groups) => groups.filter((g) => !isCollapsed(g)).flatMap((g) => rowsFor(g).map((t) => t.code));
  const codes = {
    main: computed(() =>
      shown([...(active.value ? [active.value] : []), ...planned.value, ...(hasSprints.value ? [backlog] : [])]),
    ),
    closed: computed(() => (closedOpen.value ? shown(closed.value) : [])),
  };

  // The row last focused takes Tab while it is shown; otherwise the first row does.
  const isTabbable = (list, code) => {
    const rows = codes[list].value;
    return (rows.includes(current[list]) ? current[list] : rows[0]) === code;
  };

  const remember = (list, code) => {
    current[list] = code;
  };

  // Up and Down move one row and stop at the ends; Home and End go to the first and last row.
  function stepFrom(list, code, key) {
    const rows = codes[list].value;
    const at = rows.indexOf(code);
    if (key === 'ArrowDown') return rows[Math.min(at + 1, rows.length - 1)];
    if (key === 'ArrowUp') return rows[Math.max(at - 1, 0)];
    if (key === 'Home') return rows[0];
    if (key === 'End') return rows.at(-1);
    return undefined;
  }

  return { isTabbable, stepFrom, remember };
}
```

Create `web/src/composables/usePlanningNavigation.js`:

```js
import { nextTick, watch } from 'vue';
import { usePlanningRows } from '@/composables/usePlanningRows.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

const KEYS = new Set(['ArrowUp', 'ArrowDown', 'Home', 'End']);

/**
 * The keyboard handling of the Planning rows: arrow keys, Home and End between rows, the remembered Tab stop, and
 * focus back on a row when the ticket drawer opened from it closes. Enter and Space open the ticket through the
 * row's own click. The page binds the two handlers on its root.
 * @returns {{ onKeydown: (e: KeyboardEvent) => void, onFocusin: (e: FocusEvent) => void }} The root's key and focus
 *   handlers.
 */
export function usePlanningNavigation() {
  const { stepFrom, remember } = usePlanningRows();
  const { code } = useTicketRoute();

  const rowOf = (el) => el?.closest?.('[data-row]');
  const focusRow = (ticket) => document.querySelector(`[data-row="${ticket}"]`)?.focus();

  function onKeydown(e) {
    const row = rowOf(e.target);
    if (!row || !KEYS.has(e.key) || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    const to = stepFrom(row.dataset.list, row.dataset.row, e.key);
    if (to) focusRow(to);
  }

  function onFocusin(e) {
    const row = rowOf(e.target);
    if (row) remember(row.dataset.list, row.dataset.row);
  }

  watch(code, (now, was) => {
    if (was && !now) nextTick(() => focusRow(was));
  });

  return { onKeydown, onFocusin };
}
```

- [x] **Step 4: Run them, watch them pass.** `npx vitest run tests/usePlanningRows.test.js tests/usePlanningNavigation.test.js` → 9 passed.
- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/composables/usePlanningRows.js web/src/composables/usePlanningNavigation.js web/tests/usePlanningRows.test.js web/tests/usePlanningNavigation.test.js && git commit -m "feat(web): move through the Planning rows with the keyboard"`

### Task 5: The shared progress bar, two icons and the ticket rows

**Files:**
- Create: `web/src/components/shells/SprintProgress.vue`, `web/src/components/icons/IconGripVertical.vue`, `web/src/components/icons/IconPencil.vue`, `web/src/components/planning/PlanningRow.vue`, `web/src/components/planning/PlanningRows.vue`
- Modify: `web/src/components/shells/SprintDetails.vue`
- Test: none of its own (markup and styles); `npm run lint`, `lint:rules` and the build in Step 4 check it, and the Manual at the end of this phase shows it.

**Interfaces:**
- Consumes: `useSprintDetails(sprint) -> { range, done }`, `usePlanningRows() -> { isTabbable(list, code) }`, `useTicketRoute() -> { open(code) }`, `useBoard() -> { columnDot(name), columnTitle(name) }`
- Produces: `<SprintProgress :sprint :days />` (a sprint with `done_points` and `scope_points`; `days` as `sprintDays` returns it), `<PlanningRows :id :rows :list :handle :empty />`, `<PlanningRow :ticket :handle :list :tabbable />`

- [x] **Step 1: The progress component.** Create `web/src/components/shells/SprintProgress.vue`. The markup and styles are the bar, pace tick and numbers that `SprintDetails.vue` holds today, moved so the Planning cards draw the same thing:

```vue
<script setup>
import { useSprintDetails } from '@/composables/useSprintDetails.js';

/**
 * A sprint's progress: the bar is how many of its points are done, the tick on it is how much of its time has gone, so
 * a bar short of its tick is behind pace, and the numbers say the same in text. The bar is decorative.
 *
 * @typedef {Object} Props
 * @property {Object} sprint - The sprint: `done_points` and `scope_points`.
 * @property {Object} days - Where today is in it: `text`, `late` and `pace` (null draws no tick), from `sprintDays`.
 */

/** @type {Props} */
const props = defineProps({
  sprint: { type: Object, required: true },
  days: { type: Object, required: true },
});

const { done } = useSprintDetails(() => props.sprint);
</script>

<template>
  <div class="dk-sprint-progress">
    <span class="dk-sprint-track" aria-hidden="true">
      <span class="bar"><span :style="{ width: `${done}%` }"></span></span>
      <span v-if="days.pace !== null" class="dk-sprint-pace" :style="{ left: `${days.pace * 100}%` }"></span>
    </span>
    <div class="dk-sprint-numbers">
      <span
        ><b>{{ sprint.done_points }}</b> of {{ sprint.scope_points }} points done</span
      >
      <span v-if="days.text" :class="{ 'dk-sprint-late': days.late }">{{ days.text }}</span>
    </div>
  </div>
</template>

<style scoped>
.dk-sprint-progress {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 4px;
}
.dk-sprint-track {
  position: relative;
  display: block;
}
.dk-sprint-track .bar {
  display: block;
  height: 8px;
}
.dk-sprint-track .bar > span {
  background: var(--success);
}
.dk-sprint-pace {
  position: absolute;
  top: -4px;
  bottom: -4px;
  width: 2px;
  margin-left: -1px;
  border-radius: 1px;
  background: var(--text);
}
.dk-sprint-numbers {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 8px;
  font-size: var(--fs-sm);
  font-variant-numeric: tabular-nums;
  color: var(--text-dim);
}
.dk-sprint-numbers b {
  color: var(--text);
  font-weight: 600;
}
.dk-sprint-numbers .dk-sprint-late {
  color: var(--warning);
  font-weight: 600;
}
</style>
```

Edit `web/src/components/shells/SprintDetails.vue`. Add `import SprintProgress from '@/components/shells/SprintProgress.vue';` after the `Button` import. Change `const { range, done } = useSprintDetails(() => props.sprint);` to `const { range } = useSprintDetails(() => props.sprint);`. Replace this template block:

```vue
    <span class="dk-sprint-track" aria-hidden="true">
      <span class="bar"><span :style="{ width: `${done}%` }"></span></span>
      <span v-if="days.pace !== null" class="dk-sprint-pace" :style="{ left: `${days.pace * 100}%` }"></span>
    </span>
    <div class="dk-sprint-numbers">
      <span
        ><b>{{ sprint.done_points }}</b> of {{ sprint.scope_points }} points done</span
      >
      <span v-if="days.text" :class="{ 'dk-sprint-late': days.late }">{{ days.text }}</span>
    </div>
```

with `    <SprintProgress :sprint="sprint" :days="days" />`. Delete these rules from its `<style scoped>`: `.dk-sprint-track`, `.dk-sprint-track .bar`, `.dk-sprint-track .bar > span`, `.dk-sprint-pace`, `.dk-sprint-numbers`, `.dk-sprint-numbers b` and `.dk-sprint-numbers .dk-sprint-late`.

- [x] **Step 2: The icons.** Create `web/src/components/icons/IconGripVertical.vue`:

```vue
<!-- Lucide "grip-vertical", https://lucide.dev/icons/grip-vertical -->
<template>
  <svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="9" cy="12" r="1" />
    <circle cx="9" cy="5" r="1" />
    <circle cx="9" cy="19" r="1" />
    <circle cx="15" cy="12" r="1" />
    <circle cx="15" cy="5" r="1" />
    <circle cx="15" cy="19" r="1" />
  </svg>
</template>
```

Create `web/src/components/icons/IconPencil.vue`:

```vue
<!-- Lucide "pencil", https://lucide.dev/icons/pencil -->
<template>
  <svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
    <path
      d="M21.174 6.812a1 1 0 00-3.986-3.987L3.842 16.174a2 2 0 00-.5.83l-1.321 4.352a.5.5 0 00.623.622l4.353-1.32a2 2 0 00.83-.497z"
    />
    <path d="m15 5 4 4" />
  </svg>
</template>
```

- [x] **Step 3: The row and the row list.** Create `web/src/components/planning/PlanningRow.vue`:

```vue
<script setup>
import Avatar from '@/components/controls/Avatar.vue';
import Button from '@/components/controls/Button.vue';
import IconGripVertical from '@/components/icons/IconGripVertical.vue';
import PriorityMark from '@/components/ticket/PriorityMark.vue';
import TypeGlyph from '@/components/ticket/TypeGlyph.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * One ticket in a Planning group: its type, code, title, column, priority, assignee and points. A press opens the
 * ticket in the drawer. The drag handle only shows the row can be moved once moving arrives; it does nothing yet.
 *
 * @typedef {Object} Props
 * @property {Object} ticket - The ticket: `code`, `title`, `type`, `column`, `priority`, `assignee` and `points`.
 * @property {boolean} [handle=false] - Whether the drag handle shows, on hover and focus.
 * @property {'main' | 'closed'} [list='main'] - The row list the row belongs to, one Tab stop each.
 * @property {boolean} [tabbable=false] - Whether this is the one row of its list that Tab reaches.
 */

/** @type {Props} */
defineProps({
  ticket: { type: Object, required: true },
  handle: { type: Boolean, default: false },
  list: { type: String, default: 'main' },
  tabbable: { type: Boolean, default: false },
});

const { columnDot, columnTitle } = useBoard();
const { open } = useTicketRoute();
</script>

<template>
  <Button
    variant="bare"
    :class="['dk-planning-row', { 'dk-planning-row-handled': handle }]"
    :tabindex="tabbable ? 0 : -1"
    :data-row="ticket.code"
    :data-list="list"
    @click="open(ticket.code)"
  >
    <span v-if="handle" class="dk-planning-row-handle" aria-hidden="true"><IconGripVertical /></span>
    <TypeGlyph class="dk-planning-row-glyph" :type="ticket.type" />
    <span class="dk-planning-row-code">{{ ticket.code }}</span>
    <span class="dk-planning-row-title">{{ ticket.title }}</span>
    <span class="dk-planning-row-status">
      <span class="status-dot" :style="{ '--dot': columnDot(ticket.column) }" aria-hidden="true"></span>
      {{ columnTitle(ticket.column) }}
    </span>
    <span class="dk-planning-row-priority">
      <PriorityMark :level="ticket.priority" />
      <span class="sr-only">{{ ticket.priority }} priority</span>
    </span>
    <span class="dk-planning-row-assignee">
      <Avatar v-if="ticket.assignee" :handle="ticket.assignee" />
      <Avatar v-else nobody />
    </span>
    <span v-if="ticket.points" class="dk-planning-row-points" :title="`${ticket.points} points`">{{
      ticket.points
    }}</span>
  </Button>
</template>

<style scoped>
.dk-planning-row {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr) auto auto auto 26px;
  grid-template-areas: 'glyph code title status priority assignee points';
  align-items: center;
  gap: 4px 10px;
  width: 100%;
  padding: 8px;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--text);
  font: inherit;
  font-size: var(--fs-md);
  text-align: left;
  cursor: pointer;
}
.dk-planning-row-handled {
  grid-template-columns: 16px auto auto minmax(0, 1fr) auto auto auto 26px;
  grid-template-areas: 'handle glyph code title status priority assignee points';
  padding-left: 4px;
}
.dk-planning-row:hover {
  background: var(--hover);
}
.dk-planning-row:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: -2px;
  background: var(--hover);
}
.dk-planning-row-handle {
  grid-area: handle;
  display: inline-flex;
  color: var(--text-dim);
  opacity: 0;
  cursor: grab;
  transition: opacity var(--dur-instant) var(--ease);
}
.dk-planning-row:hover .dk-planning-row-handle,
.dk-planning-row:focus-visible .dk-planning-row-handle {
  opacity: 1;
}
.dk-planning-row-handle .i {
  width: 16px;
  height: 16px;
}
.dk-planning-row-glyph {
  grid-area: glyph;
}
.dk-planning-row-code {
  grid-area: code;
  min-width: 56px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.dk-planning-row-title {
  grid-area: title;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dk-planning-row-status {
  grid-area: status;
  min-width: 92px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--fs-xs);
  color: var(--text-dim);
  white-space: nowrap;
}
.dk-planning-row-priority {
  grid-area: priority;
  display: inline-flex;
}
.dk-planning-row-assignee {
  grid-area: assignee;
  display: inline-flex;
}
.dk-planning-row-points {
  grid-area: points;
  justify-self: end;
  padding: 0 6px;
  border-radius: 9px;
  background: var(--hover);
  font-size: var(--fs-xs);
  font-weight: 600;
}

/* On a phone a row takes three short lines, and the handle is left out */
@media (max-width: 760px) {
  .dk-planning-row,
  .dk-planning-row-handled {
    grid-template-columns: auto auto minmax(0, 1fr) auto auto 26px;
    grid-template-areas:
      'glyph code . priority assignee points'
      'title title title title title title'
      'status status status status status status';
    padding-left: 8px;
  }
  .dk-planning-row-handle {
    display: none;
  }
}
</style>
```

Create `web/src/components/planning/PlanningRows.vue`:

```vue
<script setup>
import PlanningRow from '@/components/planning/PlanningRow.vue';
import { usePlanningRows } from '@/composables/usePlanningRows.js';

/**
 * The ticket rows of one Planning group, as a list. An empty group says why it is empty instead.
 *
 * @typedef {Object} Props
 * @property {string} id - The list's id, which the group's chevron controls.
 * @property {Object[]} rows - The tickets, in the order to show them.
 * @property {string} empty - What the list says when it has no rows.
 * @property {'main' | 'closed'} [list='main'] - The row list the rows belong to, one Tab stop each.
 * @property {boolean} [handle=false] - Whether each row shows its drag handle.
 */

/** @type {Props} */
defineProps({
  id: { type: String, required: true },
  rows: { type: Array, required: true },
  empty: { type: String, required: true },
  list: { type: String, default: 'main' },
  handle: { type: Boolean, default: false },
});

const { isTabbable } = usePlanningRows();
</script>

<template>
  <ul :id="id" class="dk-planning-rows">
    <li v-for="t in rows" :key="t.code">
      <PlanningRow :ticket="t" :list="list" :handle="handle" :tabbable="isTabbable(list, t.code)" />
    </li>
    <li v-if="!rows.length" class="dk-planning-none">{{ empty }}</li>
  </ul>
</template>

<style scoped>
.dk-planning-rows {
  list-style: none;
  margin: 0;
  padding: 4px 8px 8px;
  border-top: 1px solid var(--border);
}
.dk-planning-none {
  padding: 14px 8px 8px 36px;
  font-size: var(--fs-md);
  color: var(--text-dim);
}
</style>
```

- [x] **Step 4: Check it.** `cd /storage/development/lioneil/diskette/web && npx eslint src/components src/composables && npx prettier --check src/components && npm run lint:rules 2>&1 | tail -5 && npx stylelint "src/components/**/*.vue" && npx vitest run 2>&1 | tail -6` → no lint output, the rule tests pass, every test file passed.
- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/components && git commit -m "feat(web): add the Planning ticket rows and share the sprint progress bar"`

### Task 6: The sprint and backlog groups

**Files:**
- Create: `web/src/composables/useSprintGroup.js`, `web/src/components/planning/SprintGroup.vue`, `web/src/components/planning/BacklogGroup.vue`
- Test: `web/tests/useSprintGroup.test.js`

**Interfaces:**
- Consumes: `usePlanningGroups() -> { rowsFor, tally, backlog, quiet }`, `useSprintDetails(sprint) -> { range }`, `useSprintDays() -> { sprintDays(sprint, today), todayISO() }`, `usePlanningCollapse() -> { isCollapsed(group), toggle(group) }`, `useMeta() -> { canWrite }`
- Produces: `useSprintGroup(sprint: MaybeRefOrGetter<Sprint>) -> { rows, summary, dates, days, stateText }` where `days` is `{ text, short, late, pace }` for the active sprint and the no-days value (`pace: null`) for any other
- Produces: `<SprintGroup :sprint :closed />`, `<BacklogGroup />`

- [x] **Step 1: Write the failing test.** Create `web/tests/useSprintGroup.test.js`:

```js
// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSprintDays } from '@/composables/useSprintDays.js';
import { useSprintGroup } from '@/composables/useSprintGroup.js';

const { todayISO } = useSprintDays();
const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'backlog',
  type: 'task',
  priority: 'Medium',
  ...extra,
});

describe('a sprint group', () => {
  beforeEach(() => {
    useMeta().meta.value = { columns: [{ name: 'backlog' }, { name: 'done', resolved: true }] };
    useBoard().tickets.value = [
      ticket('DEV-0001', { sprint: 'SPRINT-0002', points: 5 }),
      ticket('DEV-0002', { sprint: 'SPRINT-0002', column: 'done', points: 3 }),
      ticket('DEV-0003'),
    ];
  });

  it('lists its rows and tallies them', () => {
    const { rows, summary } = useSprintGroup({ code: 'SPRINT-0002', state: 'active' });
    expect(rows.value.map((t) => t.code)).toEqual(['DEV-0001', 'DEV-0002']);
    expect(summary.value).toBe('2 tickets, 8 points');
  });

  it('writes the state as text', () => {
    const text = (state) => useSprintGroup({ code: 'S', state }).stateText.value;
    expect([text('active'), text('planned'), text('closed'), text('odd')]).toEqual([
      'Active',
      'Planned',
      'Closed',
      'Planned',
    ]);
  });

  it('shows the dates as a range, or says there are none', () => {
    const dated = useSprintGroup({ code: 'S', state: 'planned', start: '2026-11-02', end: '2026-11-15' });
    expect(dated.dates.value).toMatch(/^\w+ \d+ to \w+ \d+$/);
    expect(useSprintGroup({ code: 'S', state: 'planned' }).dates.value).toBe('No dates');
  });

  it('counts days only for the active sprint', () => {
    const today = todayISO();
    const active = useSprintGroup({ code: 'S', state: 'active', start: today, end: today });
    expect(active.days.value.text).toBe('Ends today');
    const planned = useSprintGroup({ code: 'S', state: 'planned', start: today, end: today });
    expect(planned.days.value).toEqual({ text: '', short: '', late: false, pace: null });
  });
});
```

- [x] **Step 2: Run it, watch it fail.** `npx vitest run tests/useSprintGroup.test.js` → FAIL (module not found).
- [x] **Step 3: Implement.** Create `web/src/composables/useSprintGroup.js`:

```js
import { computed, toValue } from 'vue';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useSprintDays } from '@/composables/useSprintDays.js';
import { useSprintDetails } from '@/composables/useSprintDetails.js';

const STATES = { active: 'Active', planned: 'Planned', closed: 'Closed' };
const NO_DAYS = Object.freeze({ text: '', short: '', late: false, pace: null });

/**
 * What a sprint's card on the Planning page shows besides the sprint's own fields.
 * @param {import('vue').MaybeRefOrGetter<{ code: string, state: string, start?: string, end?: string }>} sprint - The
 *   sprint.
 * @returns {{
 *   rows: import('vue').ComputedRef<object[]>,
 *   summary: import('vue').ComputedRef<string>,
 *   dates: import('vue').ComputedRef<string>,
 *   days: import('vue').ComputedRef<{ text: string, short: string, late: boolean, pace: number | null }>,
 *   stateText: import('vue').ComputedRef<string>,
 * }} The sprint's tickets in code order, their tally, its dates as "Nov 2 to Nov 15" or "No dates", the days left and
 *   pace for the active sprint (none for any other), and its state as text.
 */
export function useSprintGroup(sprint) {
  const { rowsFor, tally } = usePlanningGroups();
  const { range } = useSprintDetails(sprint);
  const { sprintDays, todayISO } = useSprintDays();

  const rows = computed(() => rowsFor(toValue(sprint)));
  const summary = computed(() => tally(rows.value));
  const dates = computed(() => range.value || 'No dates');
  const days = computed(() => {
    const current = toValue(sprint);
    return current.state === 'active' ? sprintDays(current, todayISO()) : NO_DAYS;
  });
  // A sprint whose state is neither active nor closed is planned, as the server reads it.
  const stateText = computed(() => STATES[toValue(sprint).state] ?? STATES.planned);

  return { rows, summary, dates, days, stateText };
}
```

Create `web/src/components/planning/SprintGroup.vue`:

```vue
<script setup>
import { computed, useId } from 'vue';
import Button from '@/components/controls/Button.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import PlanningRows from '@/components/planning/PlanningRows.vue';
import SprintProgress from '@/components/shells/SprintProgress.vue';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { useSprintGroup } from '@/composables/useSprintGroup.js';

/**
 * A sprint on the Planning page: its card (name, code, state, dates, tally, goal and progress) with its ticket rows
 * under it. The chevron collapses the rows.
 *
 * @typedef {Object} Props
 * @property {Object} sprint - The sprint, as `GET /api/v1/sprints` lists it.
 * @property {boolean} [closed=false] - Whether the group is inside Closed sprints, which sets its heading level and
 *   its Tab stop.
 */

/** @type {Props} */
const props = defineProps({
  sprint: { type: Object, required: true },
  closed: { type: Boolean, default: false },
});

const id = useId();
const { canWrite } = useMeta();
const { isCollapsed, toggle } = usePlanningCollapse();
const { rows, summary, dates, days, stateText } = useSprintGroup(() => props.sprint);
const collapsed = computed(() => isCollapsed(props.sprint));
</script>

<template>
  <article
    :class="['card', 'dk-sprint-group', { 'dk-sprint-group-active': sprint.state === 'active' }]"
    :data-group="sprint.code"
    :aria-labelledby="`${id}-name`"
  >
    <div class="dk-sprint-group-head">
      <Button
        class="dk-sprint-group-chevron"
        icon-only
        data-chevron
        :aria-expanded="!collapsed"
        :aria-controls="`${id}-rows`"
        :aria-label="`Tickets of ${sprint.name}`"
        @click="toggle(sprint)"
      >
        <IconChevronDown />
      </Button>
      <div class="dk-sprint-group-titles">
        <component :is="closed ? 'h3' : 'h2'" :id="`${id}-name`">{{ sprint.name }}</component>
        <div class="dk-sprint-group-sub">
          <span class="badge">{{ sprint.code }}</span>
          <span :class="['badge', { soft: sprint.state === 'active' }]">{{ stateText }}</span>
          <span>{{ dates }}</span>
          <span>{{ summary }}</span>
        </div>
      </div>
    </div>
    <div class="dk-sprint-group-body">
      <p v-if="sprint.goal" class="dk-sprint-group-goal">{{ sprint.goal }}</p>
      <SprintProgress :sprint="sprint" :days="days" />
    </div>
    <PlanningRows
      v-if="!collapsed"
      :id="`${id}-rows`"
      :rows="rows"
      :list="closed ? 'closed' : 'main'"
      :handle="canWrite && sprint.state !== 'closed'"
      empty="No tickets in this sprint."
    />
  </article>
</template>

<style scoped>
.dk-sprint-group-active {
  border-color: color-mix(in srgb, var(--accent) 50%, var(--border));
}
.dk-sprint-group-head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px 12px 6px 8px;
}
.dk-sprint-group-chevron {
  margin-top: 1px;
}
.dk-sprint-group-chevron .i {
  width: 16px;
  height: 16px;
  transform: rotate(-90deg);
  transition: transform var(--dur) var(--ease);
}
.dk-sprint-group-chevron[aria-expanded='true'] .i {
  transform: none;
}
.dk-sprint-group-titles {
  flex: 1;
  min-width: 0;
  padding-top: 3px;
}
.dk-sprint-group-titles :is(h2, h3) {
  margin: 0;
  font-family: var(--font-serif);
  font-size: var(--fs-title-sm);
  font-weight: 600;
  line-height: 1.2;
  color: var(--heading);
  overflow-wrap: anywhere;
}
.dk-sprint-group-sub {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  margin-top: 6px;
  font-size: var(--fs-sm);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.dk-sprint-group-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 4px 16px 14px 44px;
}
.dk-sprint-group-goal {
  margin: 0;
  font-size: var(--fs-md);
  line-height: var(--lh-body);
  color: var(--text);
  overflow-wrap: anywhere;
}
@media (max-width: 760px) {
  .dk-sprint-group-body {
    padding-left: 16px;
  }
}
</style>
```

Create `web/src/components/planning/BacklogGroup.vue`:

```vue
<script setup>
import { computed, useId } from 'vue';
import Button from '@/components/controls/Button.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import PlanningRows from '@/components/planning/PlanningRows.vue';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';

/**
 * The backlog on the Planning page: the open tickets in no sprint, under a heading with their tally and, when no
 * sprint is active or planned, a hint to plan one. It has no bar, no state and no Start.
 */

const id = useId();
const { canWrite } = useMeta();
const { backlog, quiet, rowsFor, tally } = usePlanningGroups();
const { isCollapsed, toggle } = usePlanningCollapse();
const rows = computed(() => rowsFor(backlog));
const collapsed = computed(() => isCollapsed(backlog));
</script>

<template>
  <article class="card dk-backlog-group" :data-group="backlog.code" :aria-labelledby="`${id}-name`">
    <div class="dk-backlog-group-head">
      <Button
        class="dk-backlog-group-chevron"
        icon-only
        data-chevron
        :aria-expanded="!collapsed"
        :aria-controls="`${id}-rows`"
        aria-label="Tickets of the Backlog"
        @click="toggle(backlog)"
      >
        <IconChevronDown />
      </Button>
      <div class="dk-backlog-group-titles">
        <h2 :id="`${id}-name`">Backlog</h2>
        <div class="dk-backlog-group-sub">
          <span>{{ tally(rows) }}</span>
        </div>
        <p v-if="quiet" class="dk-backlog-group-hint">Plan a sprint to move tickets into it.</p>
      </div>
    </div>
    <PlanningRows v-if="!collapsed" :id="`${id}-rows`" :rows="rows" :handle="canWrite" empty="No tickets." />
  </article>
</template>

<style scoped>
.dk-backlog-group-head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px 12px 10px 8px;
}
.dk-backlog-group-chevron {
  margin-top: 1px;
}
.dk-backlog-group-chevron .i {
  width: 16px;
  height: 16px;
  transform: rotate(-90deg);
  transition: transform var(--dur) var(--ease);
}
.dk-backlog-group-chevron[aria-expanded='true'] .i {
  transform: none;
}
.dk-backlog-group-titles {
  flex: 1;
  min-width: 0;
  padding-top: 3px;
}
.dk-backlog-group-titles h2 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: var(--fs-title-sm);
  font-weight: 600;
  line-height: 1.2;
  color: var(--heading);
}
.dk-backlog-group-sub {
  margin-top: 6px;
  font-size: var(--fs-sm);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.dk-backlog-group-hint {
  margin: 6px 0 0;
  font-size: var(--fs-md);
  color: var(--text-dim);
}
</style>
```

- [x] **Step 4: Run the test and the checks.** `npx vitest run tests/useSprintGroup.test.js` → 4 passed, then `npx eslint src && npx prettier --check src && npx stylelint "src/**/*.{vue,css}"` → no output.
- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/composables/useSprintGroup.js web/src/components/planning web/tests/useSprintGroup.test.js && git commit -m "feat(web): add the sprint and backlog groups of the Planning page"`

### Task 7: The page model, the page, the route and the sidebar entry

**Files:**
- Create: `web/src/composables/usePlanning.js`, `web/src/components/planning/PlanningView.vue`, `web/src/pages/planning/[code].vue`
- Modify: `web/src/router.js`, `web/src/components/sidebar/Sidebar.vue`, `web/src/composables/useColumnNavigation.js`
- Test: `web/tests/usePlanning.test.js`, `web/tests/useColumnNavigation.test.js`

**Interfaces:**
- Consumes: `useBoard() -> { load, error, tickets }`, `useSprints() -> { loadSprints, loaded, error }`, `usePlanningGroups() -> { hasSprints }`
- Produces: `usePlanning() -> { state: ComputedRef<'loading' | 'error' | 'empty' | 'ready'>, reload(): Promise<void> }`; it loads the tickets and the sprints when its component mounts
- Produces: `useColumnNavigation().goTo(name)` goes to `/board` first when the Planning page is current

- [x] **Step 1: Write the failing tests.** Create `web/tests/usePlanning.test.js`:

```js
// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const listSprints = vi.fn();
const listTickets = vi.fn();
const getMeta = vi.fn();
vi.mock('@/api/sprints.js', () => ({ listSprints: (...args) => listSprints(...args) }));
vi.mock('@/api/tickets.js', () => ({ listTickets: (...args) => listTickets(...args) }));
vi.mock('@/api/meta.js', () => ({ getMeta: (...args) => getMeta(...args) }));

// Runs usePlanning inside a mounted component, since it loads on mount.
async function mount() {
  vi.resetModules();
  const { usePlanning } = await import('@/composables/usePlanning.js');
  let result;
  createApp({
    setup() {
      result = usePlanning();
      return () => h('div');
    },
  }).mount(document.createElement('div'));
  return result;
}

// Lets every pending promise settle, then the page redraw.
const settle = async () => {
  await new Promise((resolve) => setTimeout(resolve));
  await nextTick();
};

describe('the Planning page state', () => {
  beforeEach(() => {
    listSprints.mockReset();
    listTickets.mockReset();
    getMeta.mockReset();
    getMeta.mockResolvedValue({ name: 'Demo', dir: '/w', columns: [], team: [], can_write: true });
    listTickets.mockResolvedValue([]);
  });

  it('is loading until the sprints and the tickets have arrived, then ready', async () => {
    listSprints.mockResolvedValue([{ code: 'SPRINT-0001', state: 'active' }]);
    const page = await mount();
    expect(page.state.value).toBe('loading');
    await settle();
    expect(page.state.value).toBe('ready');
  });

  it('is empty when the project has no sprint', async () => {
    listSprints.mockResolvedValue([]);
    const page = await mount();
    await settle();
    expect(page.state.value).toBe('empty');
  });

  it('is an error when the sprints cannot be loaded, and recovers when a reload works', async () => {
    listSprints.mockRejectedValue(new Error('down'));
    const page = await mount();
    await settle();
    expect(page.state.value).toBe('error');
    listSprints.mockResolvedValue([{ code: 'SPRINT-0001', state: 'planned' }]);
    await page.reload();
    await settle();
    expect(page.state.value).toBe('ready');
  });

  it('is an error when the tickets cannot be loaded and there are none to show', async () => {
    listSprints.mockResolvedValue([{ code: 'SPRINT-0001', state: 'planned' }]);
    listTickets.mockRejectedValue(new Error('down'));
    const page = await mount();
    await settle();
    expect(page.state.value).toBe('error');
  });
});
```

Create `web/tests/useColumnNavigation.test.js`:

```js
// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { route, push } = vi.hoisted(() => ({ route: { path: '/board', params: {}, query: {} }, push: vi.fn() }));
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));

import { useColumnNavigation } from '@/composables/useColumnNavigation.js';
import { useMeta } from '@/composables/useMeta.js';

describe('jumping to a column', () => {
  beforeEach(() => {
    push.mockReset();
    useMeta().meta.value = { dir: '/w', columns: [{ name: 'todo' }, { name: 'done' }] };
  });

  it('goes to the board first from the Planning page', async () => {
    route.path = '/planning';
    await useColumnNavigation().goTo('todo');
    expect(push).toHaveBeenCalledWith('/board');
  });

  it('stays on the board when it is already there', async () => {
    route.path = '/board';
    await useColumnNavigation().goTo('todo');
    expect(push).not.toHaveBeenCalled();
  });
});
```

- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/usePlanning.test.js tests/useColumnNavigation.test.js` → FAIL (`usePlanning.js` not found; `push` never called).
- [x] **Step 3: Implement the model.** Create `web/src/composables/usePlanning.js`:

```js
import { computed, onMounted, ref } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useSprints } from '@/composables/useSprints.js';

/**
 * The Planning page's load and its state. It loads the board's tickets and the sprints when its component mounts, and
 * again on reload. The state is loading until both have arrived (a return visit with the sprints already loaded skips
 * it), error when no sprint was ever loaded and a load failed or the board has no tickets because their load failed,
 * empty when the project has no sprint, and ready otherwise. A failed reload of a page that has loaded leaves it as it
 * is.
 * @returns {{
 *   state: import('vue').ComputedRef<'loading' | 'error' | 'empty' | 'ready'>,
 *   reload: () => Promise<void>,
 * }} The page's state and a call that loads it again.
 */
export function usePlanning() {
  const { load, error: ticketError, tickets } = useBoard();
  const { loadSprints, loaded, error: sprintError } = useSprints();
  const { hasSprints } = usePlanningGroups();
  const settled = ref(loaded.value);

  async function reload() {
    await Promise.all([load(), loadSprints()]);
    settled.value = true;
  }

  const state = computed(() => {
    if ((!loaded.value && sprintError.value) || (ticketError.value && tickets.value.length === 0)) return 'error';
    if (!settled.value) return 'loading';
    return hasSprints.value ? 'ready' : 'empty';
  });

  onMounted(reload);
  return { state, reload };
}
```

Edit `web/src/composables/useColumnNavigation.js`: add `import { useRouter } from 'vue-router';` and `import { useCurrentView } from '@/composables/useCurrentView.js';` with the other imports, add `const router = useRouter();` and `const { view } = useCurrentView();` after `const { closeSheet } = useSidebar();`, and change the start of `goTo`:

```js
  // Collapses every other lane so the column stands alone, or opens them all again when it already
  // does, and brings the column to the left edge of the board. From the Planning page it goes to the board first.
  async function goTo(name) {
    if (view.value === 'planning') await router.push('/board');
    isolateColumn(name);
```

- [x] **Step 4: The view, the page, the route and the sidebar.** Create `web/src/components/planning/PlanningView.vue`:

```vue
<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Button from '@/components/controls/Button.vue';
import SkeletonLines from '@/components/controls/SkeletonLines.vue';
import IconChevronDown from '@/components/icons/IconChevronDown.vue';
import IllustrationServerError from '@/components/illustrations/IllustrationServerError.vue';
import IllustrationSprints from '@/components/illustrations/IllustrationSprints.vue';
import BacklogGroup from '@/components/planning/BacklogGroup.vue';
import SprintGroup from '@/components/planning/SprintGroup.vue';
import ItemDetail from '@/components/ticket/ItemDetail.vue';
import { useMeta } from '@/composables/useMeta.js';
import { usePlanning } from '@/composables/usePlanning.js';
import { usePlanningCollapse } from '@/composables/usePlanningCollapse.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { usePlanningNavigation } from '@/composables/usePlanningNavigation.js';
import { useRetryButton } from '@/composables/useRetryButton.js';
import { useTicketRoute } from '@/composables/useTicketRoute.js';

/**
 * The Planning page: the active sprint, each planned sprint and the backlog as groups, the closed sprints in a
 * collapsed group at the bottom, and the loading, error and empty states. The ticket drawer opens over it.
 */

const { state, reload } = usePlanning();
const { working, retry } = useRetryButton(reload);
const { canWrite } = useMeta();
const { active, planned, closed } = usePlanningGroups();
const { closedOpen, toggleClosed } = usePlanningCollapse();
const { onKeydown, onFocusin } = usePlanningNavigation();
const { code, close } = useTicketRoute();
</script>

<template>
  <div class="dk-planning" @keydown="onKeydown" @focusin="onFocusin">
    <div class="dk-planning-page">
      <div class="page-head">
        <div class="top">
          <h1>Planning</h1>
          <div class="actions"></div>
        </div>
      </div>

      <ul v-if="state === 'loading'" class="dk-planning-list" aria-busy="true" aria-label="Loading the planning page">
        <li v-for="n in 3" :key="n" class="card dk-planning-skeleton" aria-hidden="true">
          <SkeletonLines title :widths="['', '100%', '100%', '100%']" />
        </li>
      </ul>

      <div v-else-if="state === 'error'" class="empty dk-planning-error" role="alert">
        <div class="dk-planning-art"><IllustrationServerError /></div>
        <p>Cannot load the sprints.</p>
        <div class="actions">
          <Button variant="outline" :disabled="working" :aria-busy="working" @click="retry">Retry</Button>
        </div>
      </div>

      <div v-else-if="state === 'empty'" class="empty">
        <div class="dk-planning-art"><IllustrationSprints /></div>
        <p v-if="canWrite">No sprints yet.</p>
        <p v-else>No sprints yet. Plan one with <code>diskette sprint new</code>.</p>
      </div>

      <template v-else>
        <ul class="dk-planning-list" aria-label="Active and planned sprints, and the backlog">
          <li v-if="active"><SprintGroup :sprint="active" /></li>
          <li v-for="s in planned" :key="s.code"><SprintGroup :sprint="s" /></li>
          <li><BacklogGroup /></li>
        </ul>
        <h2 v-if="closed.length" class="dk-planning-closed-head">
          <Button
            variant="bare"
            class="dk-planning-closed-toggle"
            :aria-expanded="closedOpen"
            aria-controls="planning-closed"
            @click="toggleClosed"
          >
            <IconChevronDown /> Closed sprints <span class="badge">{{ closed.length }}</span>
          </Button>
        </h2>
        <ul
          v-if="closed.length && closedOpen"
          id="planning-closed"
          class="dk-planning-list dk-planning-closed"
          aria-label="Closed sprints"
        >
          <li v-for="s in closed" :key="s.code"><SprintGroup :sprint="s" closed /></li>
        </ul>
      </template>
    </div>
  </div>

  <Teleport to="#dk-overlays" defer>
    <div v-if="code" class="dk-planning-scrim" aria-hidden="true" @click="close"></div>
    <FadeTransition>
      <ItemDetail v-if="code" :code="code" @close="close" />
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.dk-planning {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
}
.dk-planning-page {
  max-width: 880px;
  margin: 0 auto;
  padding: 0 22px 40px;
  box-sizing: border-box;
}
.dk-planning-page .page-head {
  padding-left: 0;
  padding-right: 0;
}
.dk-planning-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  list-style: none;
  margin: 0;
  padding: 0;
}
.dk-planning-skeleton {
  padding: 16px;
}
.dk-planning-closed-head {
  margin: 16px 0 0;
  font-size: inherit;
  font-family: var(--font-sans);
}
.dk-planning-closed-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px 6px 4px;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--text-dim);
  font-family: var(--font-sans);
  font-size: var(--fs-xs);
  font-weight: 600;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  cursor: pointer;
}
.dk-planning-closed-toggle:hover {
  background: var(--hover);
  color: var(--text);
}
.dk-planning-closed-toggle:focus-visible {
  outline: var(--focus-width) solid var(--accent);
  outline-offset: var(--focus-offset);
}
.dk-planning-closed-toggle .i {
  width: 14px;
  height: 14px;
  transform: rotate(-90deg);
  transition: transform var(--dur) var(--ease);
}
.dk-planning-closed-toggle[aria-expanded='true'] .i {
  transform: none;
}
.dk-planning-closed-toggle .badge {
  font-family: var(--font-sans);
}
.dk-planning-closed {
  margin-top: 12px;
}

/* The empty and error states hold an illustration over a plain paragraph. Its two tones follow the text and the accent,
   and the error state draws the accent in the danger color. */
.dk-planning-art :deep(.dk-fi) {
  display: inline-flex;
  width: 96px;
  height: 96px;
  margin-bottom: 4px;
}
.dk-planning-art :deep(.ink) {
  fill: currentColor;
}
.dk-planning-art :deep(.tint) {
  fill: var(--accent);
}
.dk-planning-error :deep(.tint) {
  fill: var(--error);
}
.empty code {
  padding: 1px 5px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--surface-2);
  font-family: var(--font-mono);
  font-size: 0.92em;
}

/* The ticket drawer slides over the page, above a clear scrim that keeps the page at full brightness */
.dk-planning-scrim {
  position: absolute;
  inset: 0;
  z-index: 2;
  background: transparent;
}

@media (max-width: 760px) {
  .dk-planning-page {
    padding: 0 16px 32px;
  }
  .dk-planning-scrim {
    position: fixed;
    z-index: calc(var(--z-sheet) - 1);
  }
}
</style>
```

Create `web/src/pages/planning/[code].vue`:

```vue
<script setup>
import PlanningView from '@/components/planning/PlanningView.vue';
import { useOpenTicket } from '@/composables/useOpenTicket.js';

useOpenTicket();
</script>

<template>
  <PlanningView />
</template>
```

Edit `web/src/router.js`: add after the board route

```js
    { path: '/planning/:code?', component: () => import('@/pages/planning/[code].vue') },
```

Edit `web/src/components/sidebar/Sidebar.vue`. Replace the import `import IllustrationSprints from '@/components/illustrations/IllustrationSprints.vue';` with `import IllustrationPlanning from '@/components/illustrations/IllustrationPlanning.vue';` and move it above `IllustrationReports` so the imports stay in order. Add `import { useCurrentView } from '@/composables/useCurrentView.js';` after the `useColumnNavigation` import and `const { view } = useCurrentView();` after `const { meta } = useMeta();`. Delete the first entry of `later`:

```js
  { name: 'Sprints', glyph: IllustrationSprints, hint: 'Comes with sprint planning' },
```

Replace the Views `<nav>`:

```vue
    <nav aria-label="Views">
      <router-link
        class="nav-row"
        to="/board"
        :aria-current="view === 'board' ? 'page' : undefined"
        @click="closeSheet()"
      >
        <IllustrationBoard /> Board
        <span class="dk-count">{{ total }}</span>
      </router-link>
      <router-link
        class="nav-row"
        to="/planning"
        :aria-current="view === 'planning' ? 'page' : undefined"
        @click="closeSheet()"
      >
        <IllustrationPlanning /> Planning
      </router-link>
    </nav>
```

- [x] **Step 5: Run everything, then commit.** `cd /storage/development/lioneil/diskette/web && npx vitest run 2>&1 | tail -8` → every file passed (the new `usePlanning` and `useColumnNavigation` tests included); `npx eslint . && npx prettier --check . && npx stylelint "src/**/*.{vue,css}" && npm run lint:rules 2>&1 | tail -3` → no output and the rule tests pass; `npm run build 2>&1 | tail -5` → built. Then `cd /storage/development/lioneil/diskette && git add web/src web/tests && git commit -m "feat(web): add the Planning page with its sidebar entry and drawer route"`

### Testing

- [x] **Unit** · `web/tests/useSprints.test.js` (a failed load is recorded and cleared), `useTicketRoute.test.js` (view and drawer routes), `usePlanningGroups.test.js` (order, rows, tallies, completion, reload), `usePlanningCollapse.test.js` (defaults, persistence, pruning, the toggle), `usePlanningRows.test.js` and `usePlanningNavigation.test.js` (roving stop, arrows, focus return), `useSprintGroup.test.js` (dates, days, state text), `usePlanning.test.js` (the four states), `useColumnNavigation.test.js` (goes to the board first).
- [x] **Feature** · N/A: the web board has no component test library, so page behavior is covered by the composable tests above and the Manual below.
- [x] **Verification** · Spec VP-1, VP-2, VP-3 and VP-4. Tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-1, VP-2, VP-3, VP-4)*
1. Build the board and the binary: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`. Expect no error output.
2. Make the scratch project. In a terminal run:

```bash
d=/tmp/diskette; rm -rf /tmp/planning-demo && mkdir /tmp/planning-demo && cd /tmp/planning-demo && git init -q
$d init --key PLN --name "Planning demo" && $d team add lioneil --name "Demo User" && $d whoami lioneil
$d sprint new "Warm up" --goal "Set up the shop." --start 2026-10-19 --end 2026-11-01
$d new "Create the catalog" --points 3 --type task --column done --sprint SPRINT-0001
$d sprint start SPRINT-0001 && $d sprint complete SPRINT-0001
$d sprint new "Checkout polish" --goal "Ship the checkout flow." --start $(date +%F) --end $(date -d '+13 days' +%F)
$d sprint new "Cart fixes"
$d new "Pay with a saved card" --points 5 --type feature --assignee lioneil --sprint SPRINT-0002
$d new "Fix the total rounding" --points 3 --type bug --priority High --column in-progress --sprint SPRINT-0002
$d new "Address form hints" --points 2 --type task --column done --sprint SPRINT-0002
$d new "Empty cart message" --points 1 --type task --sprint SPRINT-0003
$d new "Wishlist page" --type feature
$d new "Gift wrap option" --points 3 --type feature
$d sprint start SPRINT-0002
```

   Expect the last line to print `started SPRINT-0002, 10 points committed`.
3. In the same terminal, still in `/tmp/planning-demo`, start the server in the foreground (never on port 7700): `/tmp/diskette serve --port 7759`. Leave it running; stop it with Ctrl+C at the end.
4. Open http://127.0.0.1:7759/board in a browser. Expect the sidebar's Views navigation to list Board, then Planning with a drawing, and the Later section to list Reports, Wiki and Chat only, with no Sprints.
5. Click Planning. Expect the address `http://127.0.0.1:7759/planning`, the tab title `Planning demo planning`, and Planning marked as the current page. In DevTools run `[...document.querySelectorAll('nav[aria-label=Views] a[aria-current=page]')].map(a => a.textContent.trim())` and expect `["Planning"]`. Click Board and expect `["Board"]` with the same query.
6. Back on Planning, read the page top to bottom. Expect, in order: an `h1` "Planning"; a group "Checkout polish" with the badges `SPRINT-0002` and `Active`, a date range from today to 13 days later (`Nov 2 to Nov 15` when run on 2 November 2026), "3 tickets, 10 points", the goal "Ship the checkout flow.", a bar with the line "2 of 10 points done" and "13 days left"; a group "Cart fixes" with `SPRINT-0003`, `Planned`, "No dates", "1 ticket, 1 point" and "0 of 1 points done"; a group "Backlog" with "2 tickets, 3 points" and no bar and no state badge; then a collapsed toggle "CLOSED SPRINTS 1".
7. In the Checkout polish group expect three rows in code order: `PLN-0002` Pay with a saved card (feature glyph, status Backlog, a points badge 5, an avatar), `PLN-0003` Fix the total rounding (bug glyph, status In progress, High priority mark, badge 3, an empty avatar), `PLN-0004` Address form hints (status Done, badge 2). In the Backlog expect `PLN-0006` Wishlist page with no points badge and `PLN-0007` Gift wrap option with badge 3.
8. Press Tab until a row has focus. Expect one row ringed, and one more Tab leaving the rows for the Closed sprints toggle. Press Down and Up and expect focus to move between the rows across the groups, Home and End to the first and last row. Press Enter on `PLN-0007` and expect the ticket drawer over the page, the address `/planning/PLN-0007`, and the page behind unchanged.
9. Press Escape. Expect the drawer closed, the address `/planning`, and the ring on the `PLN-0007` row.
10. Click the chevron of "Cart fixes". Expect its rows to hide and `aria-expanded` false. Click "CLOSED SPRINTS". Expect `Warm up` (`SPRINT-0001`, `Closed`, "1 ticket, 3 points", "3 of 3 points done") collapsed under it; click its chevron and expect the row `PLN-0001`. Reload the page. Expect Cart fixes still collapsed, Closed sprints still open and Warm up collapsed again. In DevTools run `localStorage.getItem('diskette.planning.closed')` and expect `"true"`.
11. Stop the server with Ctrl+C. Make two more scratch projects and serve each in turn. Run `d=/tmp/diskette; rm -rf /tmp/planning-empty && mkdir /tmp/planning-empty && cd /tmp/planning-empty && git init -q && $d init --key EMP --name "Empty"` then `/tmp/diskette serve --port 7759`, open http://127.0.0.1:7759/planning and expect only the empty state: a drawing, "No sprints yet." and no Backlog group. Stop it, then run `d=/tmp/diskette; rm -rf /tmp/planning-closed && mkdir /tmp/planning-closed && cd /tmp/planning-closed && git init -q && $d init --key CLS --name "Closed only" && $d sprint new "Only one" --start 2026-10-19 --end 2026-11-01 && $d new "Shipped" --column done --sprint SPRINT-0001 && $d sprint start SPRINT-0001 && $d sprint complete SPRINT-0001 && $d new "Waiting"` and `/tmp/diskette serve --port 7759`. Open the page and expect the Backlog heading "Backlog", "1 ticket, 0 points" and "Plan a sprint to move tickets into it.", and the Closed sprints toggle with 1.
12. With the closed-only server running, open DevTools, Network, right-click the request `sprints` and pick Block request URL, reload. Expect the error state: a drawing, "Cannot load the sprints." and a Retry button. Unblock the URL and click Retry. Expect the groups. Then set the Network throttle to Slow 4G and reload; expect three skeleton cards before the groups.
13. Stop the server with Ctrl+C. Cleanup: `rm -rf /tmp/planning-empty /tmp/planning-closed` (keep `/tmp/planning-demo` for the next phase).

---

## Phase 2: Plan, edit, start and complete sprints

A writer can plan a sprint, edit it through the dialog (with the conflict notice), start a planned sprint, and complete the active one after a confirmation that lists the open tickets. The ⋯ menu opens on each card. The form modals share one control height and the red required asterisk. Testable alone: Phase 1 is in place and this phase adds the controls.

### Task 8: The sprint writes

**Files:**
- Modify: `web/src/api/sprints.js`
- Create: `web/src/composables/useSprintWrites.js`
- Test: `web/tests/sprintsApi.test.js`, `web/tests/useSprintWrites.test.js`

**Interfaces:**
- Consumes: `send(method, url, body?) -> Promise<object | null>` from `web/src/api/client.js`, which throws an `Error` with `status`, `hint`, `hash` and `content`
- Produces: `createSprint(fields)`, `editSprint(code, fields, expectedHash)`, `startSprint(code)`, `completeSprint(code)` in `web/src/api/sprints.js`
- Produces: `useSprintWrites() -> { plan(fields), edit(code, fields, hash), start(code), complete(code) }`. Each resolves to the sprint the server answered, or `null` after toasting a refusal. `edit` throws the error when its status is 409. Each success reloads the sprints and the tickets, toasts and announces.

- [x] **Step 1: Write the failing tests.** Create `web/tests/sprintsApi.test.js`:

```js
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { completeSprint, createSprint, editSprint, startSprint } from '@/api/sprints.js';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);
const answer = (body, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

describe('the sprint write calls', () => {
  beforeEach(() => fetchMock.mockReset());

  it('plans a sprint with a POST of its fields', async () => {
    fetchMock.mockImplementation(() => answer({ code: 'SPRINT-0004' }, 201));
    expect(await createSprint({ name: 'Next', goal: 'Ship it.' })).toEqual({ code: 'SPRINT-0004' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/sprints');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ name: 'Next', goal: 'Ship it.' });
  });

  it('edits a sprint with a PATCH of the changed fields and the hash they started from', async () => {
    fetchMock.mockImplementation(() => answer({ code: 'SPRINT-0003' }));
    await editSprint('SPRINT-0003', { end: '2026-11-29' }, 'h1');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/sprints/SPRINT-0003');
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body)).toEqual({ end: '2026-11-29', expected_hash: 'h1' });
  });

  it('starts and completes a sprint with a POST and no body', async () => {
    fetchMock.mockImplementation(() => answer({ code: 'SPRINT-0003' }));
    await startSprint('SPRINT-0003');
    await completeSprint('SPRINT-0002');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/sprints/SPRINT-0003/start');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/v1/sprints/SPRINT-0002/complete');
    expect(fetchMock.mock.calls.every(([, init]) => init.method === 'POST' && init.body === undefined)).toBe(true);
  });

  it('throws the server message with the status and the current hash on a conflict', async () => {
    fetchMock.mockImplementation(() =>
      answer({ error: { code: 'conflict', message: 'SPRINT-0003 changed since it was read', hash: 'h2' } }, 409),
    );
    await expect(editSprint('SPRINT-0003', { name: 'X' }, 'h1')).rejects.toMatchObject({ status: 409, hash: 'h2' });
  });
});
```

Create `web/tests/useSprintWrites.test.js`:

```js
// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  listSprints: vi.fn(),
  createSprint: vi.fn(),
  editSprint: vi.fn(),
  startSprint: vi.fn(),
  completeSprint: vi.fn(),
}));
vi.mock('@/api/sprints.js', () => api);
vi.mock('@/api/tickets.js', () => ({ listTickets: () => Promise.resolve([]) }));
vi.mock('@/api/meta.js', () => ({
  getMeta: () => Promise.resolve({ name: 'Demo', dir: '/w', columns: [], team: [], can_write: true }),
}));

async function load() {
  vi.resetModules();
  api.listSprints.mockResolvedValue([]);
  const { useSprintWrites } = await import('@/composables/useSprintWrites.js');
  const { useToast } = await import('@/composables/useToast.js');
  const { useAnnounce } = await import('@/composables/useAnnounce.js');
  return { writes: useSprintWrites(), toasts: useToast().toasts, heard: useAnnounce().message };
}

const settle = async () => {
  for (let i = 0; i < 4; i++) await nextTick();
};

describe('the sprint writes', () => {
  beforeEach(() => Object.values(api).forEach((fn) => fn.mockReset()));

  it('plans a sprint, loads the lists again, toasts and announces it', async () => {
    api.createSprint.mockResolvedValue({ code: 'SPRINT-0004' });
    const { writes, toasts, heard } = await load();
    const saved = await writes.plan({ name: 'Next' });
    await settle();
    expect(api.createSprint).toHaveBeenCalledWith({ name: 'Next' });
    expect(saved.code).toBe('SPRINT-0004');
    expect(api.listSprints).toHaveBeenCalled();
    expect(toasts.value.at(-1)).toMatchObject({ message: 'Planned SPRINT-0004', kind: 'success' });
    expect(heard.value).toBe('Planned SPRINT-0004');
  });

  it('edits a sprint with the hash it was read with', async () => {
    api.editSprint.mockResolvedValue({ code: 'SPRINT-0003' });
    const { writes, toasts } = await load();
    await writes.edit('SPRINT-0003', { goal: 'More.' }, 'h1');
    expect(api.editSprint).toHaveBeenCalledWith('SPRINT-0003', { goal: 'More.' }, 'h1');
    expect(toasts.value.at(-1).message).toBe('Saved SPRINT-0003');
  });

  it('throws a conflict from an edit and toasts any other refusal', async () => {
    const { writes, toasts } = await load();
    api.editSprint.mockRejectedValueOnce(Object.assign(new Error('changed'), { status: 409, hash: 'h2' }));
    await expect(writes.edit('SPRINT-0003', {}, 'h1')).rejects.toMatchObject({ hash: 'h2' });
    api.editSprint.mockRejectedValueOnce(
      Object.assign(new Error('end 2026-11-01 is before start 2026-11-16'), { status: 422 }),
    );
    expect(await writes.edit('SPRINT-0003', {}, 'h1')).toBeNull();
    expect(toasts.value.at(-1)).toMatchObject({
      message: 'end 2026-11-01 is before start 2026-11-16',
      kind: 'warning',
    });
  });

  it('says how many points a started sprint committed', async () => {
    const { writes, toasts } = await load();
    api.startSprint.mockResolvedValueOnce({ code: 'SPRINT-0002', scope_points: 21 });
    await writes.start('SPRINT-0002');
    expect(toasts.value.at(-1).message).toBe('Started SPRINT-0002, 21 points committed');
    api.startSprint.mockResolvedValueOnce({ code: 'SPRINT-0003', scope_points: 1 });
    await writes.start('SPRINT-0003');
    expect(toasts.value.at(-1).message).toBe('Started SPRINT-0003, 1 point committed');
  });

  it('says where a completed sprint sent its open tickets, in the CLI wording', async () => {
    const { writes, toasts, heard } = await load();
    api.completeSprint.mockResolvedValueOnce({
      code: 'SPRINT-0002',
      done_points: 13,
      moved: [
        { code: 'A', to: 'SPRINT-0003' },
        { code: 'B', to: 'SPRINT-0003' },
        { code: 'C', to: 'SPRINT-0003' },
      ],
    });
    await writes.complete('SPRINT-0002');
    await settle();
    expect(toasts.value.at(-1).message).toBe('Completed SPRINT-0002: 13 points done, 3 tickets moved to SPRINT-0003');
    expect(heard.value).toBe('Completed SPRINT-0002, 3 tickets moved to SPRINT-0003');
    api.completeSprint.mockResolvedValueOnce({ code: 'SPRINT-0003', done_points: 1, moved: [{ code: 'D' }] });
    await writes.complete('SPRINT-0003');
    expect(toasts.value.at(-1).message).toBe('Completed SPRINT-0003: 1 point done, 1 ticket moved to the backlog');
    api.completeSprint.mockResolvedValueOnce({ code: 'SPRINT-0004', done_points: 0, moved: [] });
    await writes.complete('SPRINT-0004');
    expect(toasts.value.at(-1).message).toBe('Completed SPRINT-0004: 0 points done, no tickets moved');
  });
});
```

- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/sprintsApi.test.js tests/useSprintWrites.test.js` → FAIL (`createSprint` is not a function; module not found).
- [x] **Step 3: Implement.** Replace `web/src/api/sprints.js`:

```js
import { json, send } from '@/api/client.js';

const sprintUrl = (code, rest = '') => `/api/v1/sprints/${encodeURIComponent(code)}${rest}`;

export const listSprints = () => json('/api/v1/sprints');

// fields holds name and any of goal, start and end, the dates as YYYY-MM-DD.
export const createSprint = (fields) => send('POST', '/api/v1/sprints', fields);

// fields holds only the fields to change. expectedHash is the hash of the sprint file the change started from.
export const editSprint = (code, fields, expectedHash) =>
  send('PATCH', sprintUrl(code), { ...fields, expected_hash: expectedHash });

export const startSprint = (code) => send('POST', sprintUrl(code, '/start'));

export const completeSprint = (code) => send('POST', sprintUrl(code, '/complete'));
```

Create `web/src/composables/useSprintWrites.js`:

```js
import { completeSprint, createSprint, editSprint, startSprint } from '@/api/sprints.js';
import { useAnnounce } from '@/composables/useAnnounce.js';
import { useBoard } from '@/composables/useBoard.js';
import { useFormat } from '@/composables/useFormat.js';
import { useSprints } from '@/composables/useSprints.js';
import { useToast } from '@/composables/useToast.js';

/**
 * The four changes the Planning page makes to a sprint. A change that works loads the sprints and the tickets again
 * (completing a sprint moves tickets), toasts, and has a screen reader say so, with the CLI's wording. One the server
 * refuses toasts the server's message and resolves to null.
 * @returns {{
 *   plan: (fields: object) => Promise<object | null>,
 *   edit: (code: string, fields: object, hash: string) => Promise<object | null>,
 *   start: (code: string) => Promise<object | null>,
 *   complete: (code: string) => Promise<object | null>,
 * }} Each change, resolving to the sprint the server answered, or null when it was refused. `edit` throws instead when
 *   the sprint changed since `hash` (status 409), for the dialog's conflict notice.
 */
export function useSprintWrites() {
  const { reloadSprints } = useSprints();
  const { load } = useBoard();
  const { toast } = useToast();
  const { announce } = useAnnounce();
  const { count } = useFormat();

  const refresh = () => Promise.all([reloadSprints(), load()]);
  const said = (text, heard = text) => {
    toast(text);
    announce(heard);
  };
  const refused = (e) => {
    toast(e.message, 'warning');
    return null;
  };

  async function plan(fields) {
    try {
      const saved = await createSprint(fields);
      await refresh();
      said(`Planned ${saved.code}`);
      return saved;
    } catch (e) {
      return refused(e);
    }
  }

  async function edit(code, fields, hash) {
    try {
      const saved = await editSprint(code, fields, hash);
      await refresh();
      said(`Saved ${code}`);
      return saved;
    } catch (e) {
      if (e.status === 409) throw e;
      return refused(e);
    }
  }

  async function start(code) {
    try {
      const saved = await startSprint(code);
      await refresh();
      said(`Started ${code}, ${count(saved.scope_points, 'point')} committed`);
      return saved;
    } catch (e) {
      return refused(e);
    }
  }

  async function complete(code) {
    try {
      const saved = await completeSprint(code);
      await refresh();
      const moved = saved.moved ?? [];
      const tail = moved.length
        ? `${count(moved.length, 'ticket')} moved to ${moved[0].to || 'the backlog'}`
        : 'no tickets moved';
      said(`Completed ${code}: ${count(saved.done_points, 'point')} done, ${tail}`, `Completed ${code}, ${tail}`);
      return saved;
    } catch (e) {
      return refused(e);
    }
  }

  return { plan, edit, start, complete };
}
```

- [x] **Step 4: Run them, watch them pass.** `npx vitest run tests/sprintsApi.test.js tests/useSprintWrites.test.js` → 9 passed.
- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/api/sprints.js web/src/composables/useSprintWrites.js web/tests/sprintsApi.test.js web/tests/useSprintWrites.test.js && git commit -m "feat(web): plan, edit, start and complete sprints through the API"`

### Task 9: A list of tickets in the confirm dialog

**Files:**
- Modify: `web/src/composables/useConfirm.js:13-21`, `web/src/components/controls/ConfirmDialog.vue`
- Test: `web/tests/useConfirm.test.js`

**Interfaces:**
- Produces: `useConfirm().ask({ title, message, action, cancel?, typed?, items? })`, where `items` is `Array<{ code: string, title: string, points: number | null }>` (default `[]`) that the dialog lists between its title and its message; `request.value.items` always an array

- [x] **Step 1: Write the failing test.** Create `web/tests/useConfirm.test.js`:

```js
// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

async function load() {
  vi.resetModules();
  return (await import('@/composables/useConfirm.js')).useConfirm();
}

describe('the confirm dialog request', () => {
  it('keeps the items it is asked to list', async () => {
    const confirm = await load();
    const items = [{ code: 'DEV-0001', title: 'One', points: 3 }];
    const answer = confirm.ask({ title: 'Complete?', message: 'Move 1 open ticket', action: 'Complete', items });
    expect(confirm.request.value.items).toEqual(items);
    confirm.confirm();
    expect(await answer).toBe(true);
  });

  it('lists nothing by default', async () => {
    const confirm = await load();
    const answer = confirm.ask({ title: 'Archive?', message: 'Sure?', action: 'Archive' });
    expect(confirm.request.value.items).toEqual([]);
    confirm.cancel();
    expect(await answer).toBe(false);
  });
});
```

- [x] **Step 2: Run it, watch it fail.** `npx vitest run tests/useConfirm.test.js` → FAIL (`items` is undefined).
- [x] **Step 3: Implement.** In `web/src/composables/useConfirm.js` change the top comment's last sentence and `ask`:

```js
// The app's one confirm dialog. ask shows it and resolves true when the user confirms, and false when they cancel or
// close it. typed, when set, is the text to type before the confirm button works, such as a ticket's code. items, when
// given, are tickets as { code, title, points } that the dialog lists between its title and its message.
```

```js
function ask({ title, message, action, cancel = 'Cancel', typed = '', items = [] }) {
  settle?.(false);
  request.value = { title, message, action, cancel, typed, items };
```

In `web/src/components/controls/ConfirmDialog.vue` replace the line `<p class="dk-confirm-text">{{ request.message }}</p>` with:

```vue
        <ul v-if="request.items.length" class="dk-confirm-items">
          <li v-for="item in request.items" :key="item.code">
            <span class="dk-confirm-code">{{ item.code }}</span>
            <span class="dk-confirm-title">{{ item.title }}</span>
            <span class="dk-confirm-points">{{ item.points ? `${item.points} pts` : '' }}</span>
          </li>
        </ul>
        <p class="dk-confirm-text">{{ request.message }}</p>
```

and add to its `<style scoped>`:

```css
.dk-confirm-items {
  list-style: none;
  margin: 0;
  padding: 4px;
  max-height: 320px;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
}
.dk-confirm-items li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 10px;
  align-items: baseline;
  padding: 6px 8px;
  font-size: var(--fs-md);
  color: var(--text);
}
.dk-confirm-code,
.dk-confirm-points {
  font-size: var(--fs-xs);
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}
.dk-confirm-points {
  font-weight: 600;
}
.dk-confirm-title {
  overflow-wrap: anywhere;
}
.dk-confirm-items + .dk-confirm-text {
  margin: 14px 0 0;
}
```

- [x] **Step 4: Run it, watch it pass.** `npx vitest run tests/useConfirm.test.js` → 2 passed; `npx eslint src/components/controls src/composables && npx prettier --check src/components/controls src/composables` → no output.
- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/composables/useConfirm.js web/src/components/controls/ConfirmDialog.vue web/tests/useConfirm.test.js && git commit -m "feat(web): list tickets in the confirm dialog"`

### Task 10: Focus after a change and the sprint dialog's state

**Files:**
- Create: `web/src/composables/usePlanningFocus.js`, `web/src/composables/useSprintDialog.js`
- Test: `web/tests/useSprintDialog.test.js`

**Interfaces:**
- Consumes: `useSprintWrites() -> { plan, edit }`, `useSprints() -> { sprints, reloadSprints }`, `useOverlay() -> { active, open(name), close() }`, `useCopy() -> { copy(text, said) }`
- Produces: `usePlanningFocus() -> { focusGroup(code): Promise<void> }`, which focuses the chevron of the group whose element has `data-group="<code>"` once the page has drawn
- Produces: `useSprintDialog() -> { isOpen, title, code, form: Ref<{name, start, end, goal}>, error, conflict: Ref<{hash} | null>, busy, startLocked, endLocked, endRequired, open(sprint?), close(), submit(), takeTheirs(), keepMine(), copyMine() }`. `open()` plans a sprint; `open(sprint)` edits it

- [x] **Step 1: Write the failing test.** Create `web/tests/useSprintDialog.test.js`:

```js
// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  listSprints: vi.fn(),
  createSprint: vi.fn(),
  editSprint: vi.fn(),
  startSprint: vi.fn(),
  completeSprint: vi.fn(),
}));
vi.mock('@/api/sprints.js', () => api);
vi.mock('@/api/tickets.js', () => ({ listTickets: () => Promise.resolve([]) }));
vi.mock('@/api/meta.js', () => ({
  getMeta: () => Promise.resolve({ name: 'Demo', dir: '/w', columns: [], team: [], can_write: true }),
}));

const cart = {
  code: 'SPRINT-0003',
  name: 'Cart',
  state: 'planned',
  start: '2026-11-15',
  end: '2026-11-28',
  goal: 'Fewer bugs.',
  hash: 'h1',
};

async function load() {
  vi.resetModules();
  api.listSprints.mockResolvedValue([cart]);
  const { useSprintDialog } = await import('@/composables/useSprintDialog.js');
  const { useToast } = await import('@/composables/useToast.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  return { dialog: useSprintDialog(), toasts: useToast().toasts, sprints: useSprints().sprints };
}

const settle = async () => {
  for (let i = 0; i < 4; i++) await nextTick();
};

describe('the sprint dialog', () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset());
    document.body.innerHTML = '';
  });

  it('refuses a blank name without sending anything', async () => {
    const { dialog } = await load();
    dialog.open();
    await dialog.submit();
    expect(dialog.error.value).toBe('A sprint needs a name');
    expect(api.createSprint).not.toHaveBeenCalled();
    expect(dialog.isOpen.value).toBe(true);
  });

  it('plans a sprint from the filled fields only, closes, and focuses the new group', async () => {
    document.body.innerHTML = '<article data-group="SPRINT-0004"><button data-chevron></button></article>';
    api.createSprint.mockResolvedValue({ code: 'SPRINT-0004' });
    const { dialog } = await load();
    dialog.open();
    dialog.form.value.name = ' Next ';
    dialog.form.value.end = '2026-12-14';
    await dialog.submit();
    await settle();
    expect(api.createSprint).toHaveBeenCalledWith({ name: 'Next', end: '2026-12-14' });
    expect(dialog.isOpen.value).toBe(false);
    expect(document.activeElement).toBe(document.querySelector('[data-chevron]'));
  });

  it('edits only the fields that changed, with the hash it opened with', async () => {
    api.editSprint.mockResolvedValue({ ...cart, end: '2026-11-29' });
    const { dialog } = await load();
    dialog.open(cart);
    expect(dialog.title.value).toBe('Edit SPRINT-0003');
    expect(dialog.form.value).toEqual({ name: 'Cart', start: '2026-11-15', end: '2026-11-28', goal: 'Fewer bugs.' });
    dialog.form.value.end = '2026-11-29';
    await dialog.submit();
    expect(api.editSprint).toHaveBeenCalledWith('SPRINT-0003', { end: '2026-11-29' }, 'h1');
  });

  it('closes without a request when nothing changed', async () => {
    const { dialog } = await load();
    dialog.open(cart);
    await dialog.submit();
    expect(api.editSprint).not.toHaveBeenCalled();
    expect(dialog.isOpen.value).toBe(false);
  });

  it('locks the dates its state locks, and requires the end of an active sprint', async () => {
    const { dialog } = await load();
    dialog.open(cart);
    expect([dialog.startLocked.value, dialog.endLocked.value, dialog.endRequired.value]).toEqual([false, false, false]);
    dialog.open({ ...cart, state: 'active' });
    expect([dialog.startLocked.value, dialog.endLocked.value, dialog.endRequired.value]).toEqual([true, false, true]);
    dialog.open({ ...cart, state: 'closed' });
    expect([dialog.startLocked.value, dialog.endLocked.value, dialog.endRequired.value]).toEqual([true, true, false]);
  });

  it('keeps the dialog and its values when the server refuses a change', async () => {
    api.editSprint.mockRejectedValue(Object.assign(new Error('end is before start'), { status: 422 }));
    const { dialog, toasts } = await load();
    dialog.open(cart);
    dialog.form.value.end = '2026-11-01';
    await dialog.submit();
    expect(dialog.isOpen.value).toBe(true);
    expect(dialog.form.value.end).toBe('2026-11-01');
    expect(toasts.value.at(-1)).toMatchObject({ message: 'end is before start', kind: 'warning' });
  });

  it('shows the conflict notice on a 409 and keeps the typed values', async () => {
    api.editSprint.mockRejectedValueOnce(Object.assign(new Error('changed'), { status: 409, hash: 'h2' }));
    const { dialog } = await load();
    dialog.open(cart);
    dialog.form.value.goal = 'Mine.';
    await dialog.submit();
    expect(dialog.conflict.value).toEqual({ hash: 'h2' });
    expect(dialog.form.value.goal).toBe('Mine.');
  });

  it('keeps the typed values with the hash from the conflict', async () => {
    api.editSprint.mockRejectedValueOnce(Object.assign(new Error('changed'), { status: 409, hash: 'h2' }));
    api.editSprint.mockResolvedValueOnce({ ...cart, goal: 'Mine.' });
    const { dialog } = await load();
    dialog.open(cart);
    dialog.form.value.goal = 'Mine.';
    await dialog.submit();
    await dialog.keepMine();
    expect(api.editSprint).toHaveBeenLastCalledWith('SPRINT-0003', { goal: 'Mine.' }, 'h2');
    expect(dialog.conflict.value).toBeNull();
    expect(dialog.isOpen.value).toBe(false);
  });

  it('refills the form from the sprint on disk when taking theirs', async () => {
    api.editSprint.mockRejectedValueOnce(Object.assign(new Error('changed'), { status: 409, hash: 'h2' }));
    const { dialog, sprints } = await load();
    dialog.open(cart);
    dialog.form.value.goal = 'Mine.';
    await dialog.submit();
    api.listSprints.mockResolvedValue([{ ...cart, name: 'Cart v2', hash: 'h2' }]);
    await dialog.takeTheirs();
    expect(sprints.value[0].name).toBe('Cart v2');
    expect(dialog.form.value.name).toBe('Cart v2');
    expect(dialog.conflict.value).toBeNull();
    api.editSprint.mockResolvedValueOnce(cart);
    dialog.form.value.goal = 'Mine again.';
    await dialog.submit();
    expect(api.editSprint).toHaveBeenLastCalledWith('SPRINT-0003', { goal: 'Mine again.' }, 'h2');
  });
});
```

- [x] **Step 2: Run it, watch it fail.** `npx vitest run tests/useSprintDialog.test.js` → FAIL (module not found).
- [x] **Step 3: Implement.** Create `web/src/composables/usePlanningFocus.js`:

```js
import { nextTick } from 'vue';

/**
 * Where focus goes after a change on the Planning page.
 * @returns {{ focusGroup: (code: string) => Promise<void> }} A call that focuses the chevron of a group, once the page
 *   has drawn the change. A group is a sprint's code, or `backlog`.
 */
export function usePlanningFocus() {
  async function focusGroup(code) {
    await nextTick();
    document.querySelector(`[data-group="${code}"] [data-chevron]`)?.focus();
  }
  return { focusGroup };
}
```

Create `web/src/composables/useSprintDialog.js`:

```js
import { computed, ref } from 'vue';
import { useCopy } from '@/composables/useCopy.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { usePlanningFocus } from '@/composables/usePlanningFocus.js';
import { useSprints } from '@/composables/useSprints.js';
import { useSprintWrites } from '@/composables/useSprintWrites.js';

const FIELDS = ['name', 'start', 'end', 'goal'];
const blank = () => ({ name: '', start: '', end: '', goal: '' });
const fromSprint = (s) => ({ name: s.name ?? '', start: s.start ?? '', end: s.end ?? '', goal: s.goal ?? '' });

// The dialog's state is shared by the heading button, the empty state, the menus, the N key and the palette. The sprint
// is the one being edited as the page read it (null when planning), and hash is the hash of its file at that time.
const sprint = ref(null);
const form = ref(blank());
const error = ref('');
const conflict = ref(null);
const busy = ref(false);
let hash = '';

/**
 * The dialog that plans a sprint or edits one: open() plans, open(sprint) edits. Save sends only what changed, with
 * the hash the sprint had when the dialog opened, so a change made elsewhere meanwhile comes back as a conflict that
 * keeps the typed values. A refusal from the server is toasted and leaves the dialog as it is.
 * @returns {{
 *   isOpen: import('vue').ComputedRef<boolean>,
 *   title: import('vue').ComputedRef<string>,
 *   code: import('vue').ComputedRef<string>,
 *   form: import('vue').Ref<{ name: string, start: string, end: string, goal: string }>,
 *   error: import('vue').Ref<string>,
 *   conflict: import('vue').Ref<{ hash: string } | null>,
 *   busy: import('vue').Ref<boolean>,
 *   startLocked: import('vue').ComputedRef<boolean>,
 *   endLocked: import('vue').ComputedRef<boolean>,
 *   endRequired: import('vue').ComputedRef<boolean>,
 *   open: (target?: object | null) => void,
 *   close: () => void,
 *   submit: () => Promise<void>,
 *   takeTheirs: () => Promise<void>,
 *   keepMine: () => Promise<void>,
 *   copyMine: () => Promise<boolean>,
 * }} The dialog's state and actions.
 */
export function useSprintDialog() {
  const overlay = useOverlay();
  const { sprints, reloadSprints } = useSprints();
  const { copy } = useCopy();
  const writes = useSprintWrites();
  const { focusGroup } = usePlanningFocus();

  const isOpen = computed(() => overlay.active.value === 'sprint');
  const title = computed(() => (sprint.value ? `Edit ${sprint.value.code}` : 'Plan a sprint'));
  const code = computed(() => sprint.value?.code ?? '');
  // The server refuses a changed date where the state locks it, so the dialog does not offer the field.
  const startLocked = computed(() => !!sprint.value && sprint.value.state !== 'planned');
  const endLocked = computed(() => sprint.value?.state === 'closed');
  const endRequired = computed(() => sprint.value?.state === 'active');

  function open(target = null) {
    sprint.value = target;
    hash = target?.hash ?? '';
    form.value = target ? fromSprint(target) : blank();
    error.value = '';
    conflict.value = null;
    overlay.open('sprint');
  }

  const close = () => overlay.close();

  const trimmed = (f) => ({ ...f, name: f.name.trim(), goal: f.goal.trim() });

  // The fields that differ from the sprint as it was read.
  function changes() {
    const was = trimmed(fromSprint(sprint.value));
    const now = trimmed(form.value);
    return Object.fromEntries(FIELDS.filter((key) => now[key] !== was[key]).map((key) => [key, now[key]]));
  }

  // A new sprint sends the fields that have a value.
  function created() {
    const now = trimmed(form.value);
    return Object.fromEntries(FIELDS.filter((key) => now[key] !== '').map((key) => [key, now[key]]));
  }

  async function submit() {
    if (busy.value) return;
    if (!form.value.name.trim()) {
      error.value = 'A sprint needs a name';
      return;
    }
    error.value = '';
    const edits = sprint.value ? changes() : null;
    if (edits && Object.keys(edits).length === 0) {
      close();
      return;
    }
    busy.value = true;
    try {
      const saved = sprint.value ? await writes.edit(sprint.value.code, edits, hash) : await writes.plan(created());
      if (!saved) return;
      close();
      focusGroup(saved.code);
    } catch (e) {
      conflict.value = { hash: e.hash };
    } finally {
      busy.value = false;
    }
  }

  // Replaces the typed values with the sprint on disk.
  async function takeTheirs() {
    await reloadSprints();
    const fresh = sprints.value.find((s) => s.code === sprint.value.code);
    if (!fresh) {
      close();
      return;
    }
    sprint.value = fresh;
    hash = fresh.hash;
    form.value = fromSprint(fresh);
    conflict.value = null;
  }

  // Saves the typed values over the sprint on disk, with the hash the conflict reported.
  function keepMine() {
    hash = conflict.value.hash;
    conflict.value = null;
    return submit();
  }

  function copyMine() {
    const f = form.value;
    const text = [f.name, [f.start, f.end].filter(Boolean).join(' to '), f.goal].filter(Boolean).join('\n');
    return copy(text, 'Copied your changes');
  }

  return {
    isOpen,
    title,
    code,
    form,
    error,
    conflict,
    busy,
    startLocked,
    endLocked,
    endRequired,
    open,
    close,
    submit,
    takeTheirs,
    keepMine,
    copyMine,
  };
}
```

- [x] **Step 4: Run it, watch it pass.** `npx vitest run tests/useSprintDialog.test.js` → 9 passed.
- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/composables/usePlanningFocus.js web/src/composables/useSprintDialog.js web/tests/useSprintDialog.test.js && git commit -m "feat(web): add the state of the plan and edit sprint dialog"`

### Task 11: Form modals share one control height and mark required fields

**Files:**
- Modify: `web/src/styles/app.css` (append), `web/src/components/board/NewTicketModal.vue:19-21`, `web/src/components/controls/ConfirmDialog.vue`
- Test: none (CSS and markup); the Manual measures the heights and `npm run lint` checks the files.

**Interfaces:**
- Produces: every `.dialog` that contains a `<form>` has text inputs and footer buttons 41 px tall, and a `.field` whose input is `:required` shows a red asterisk after its label.

- [x] **Step 1: The two rules.** Append to `web/src/styles/app.css`:

```css

/* Global: a form dialog's text fields and footer buttons share one height, and the label of a required field ends in a
   red asterisk drawn from the input's :required state. These style the Gesso classes every form modal renders. */
.dialog:has(form) .input,
.dialog:has(form) .dialog-foot .btn {
  box-sizing: border-box;
  height: 41px;
}
.field:has(:required) > .field-label {
  justify-content: flex-start;
  gap: 2px;
}
.field:has(:required) > .field-label::after {
  content: '*';
  content: '*' / '';
  color: var(--error);
}
```

- [x] **Step 2: The New ticket modal.** In `web/src/components/board/NewTicketModal.vue` replace

```vue
        <div class="dialog-body dk-form">
          <TextField v-model="form.title" label="Title" :error="error" autocomplete="off" autofocus @commit="submit" />
```

with

```vue
        <form class="dialog-body dk-form" @submit.prevent="submit">
          <TextField
            v-model="form.title"
            label="Title"
            required
            :error="error"
            autocomplete="off"
            autofocus
            @commit="submit"
          />
```

and change the `</div>` that closes `dk-form`, directly above `<template #foot>`, to `</form>`.

- [x] **Step 3: The typed confirmation.** In `web/src/components/controls/ConfirmDialog.vue` replace the `<TextField v-if="request.typed" ... />` element with the same field inside a form, marked required:

```vue
        <form v-if="request.typed" @submit.prevent="confirm">
          <TextField
            v-model="typedText"
            autofocus
            required
            :label="`Type ${request.typed} to confirm`"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            @commit="confirm"
          />
        </form>
```

- [x] **Step 4: Check it.** `cd /storage/development/lioneil/diskette/web && npx eslint src && npx prettier --check src && npx stylelint "src/**/*.{vue,css}" && npx vitest run 2>&1 | tail -6` → no lint output, every test file passed.
- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/styles/app.css web/src/components && git commit -m "feat(web): size form dialog controls alike and mark required fields"`

### Task 12: The sprint dialog and the Plan a sprint buttons

**Files:**
- Create: `web/src/components/planning/SprintDialog.vue`
- Modify: `web/src/components/planning/PlanningView.vue`
- Test: none of its own (markup); the dialog's logic is tested with its state, and the Manual runs the dialog.

**Interfaces:**
- Consumes: `useSprintDialog() -> { isOpen, title, code, form, error, conflict, busy, startLocked, endLocked, endRequired, close, submit, takeTheirs, keepMine, copyMine }`, `ConflictNotice` props `{ code, state: 'conflict' }` and events `copy`, `take`, `keep`

- [x] **Step 1: The dialog.** Create `web/src/components/planning/SprintDialog.vue`:

```vue
<script setup>
import FadeTransition from '@/components/animations/FadeTransition.vue';
import Button from '@/components/controls/Button.vue';
import Modal from '@/components/controls/Modal.vue';
import TextArea from '@/components/controls/TextArea.vue';
import TextField from '@/components/controls/TextField.vue';
import ConflictNotice from '@/components/ticket/ConflictNotice.vue';
import { useSprintDialog } from '@/composables/useSprintDialog.js';

/**
 * The dialog that plans a sprint or edits one: name (required), start and end dates, and goal. Enter in a one-line
 * field saves. A change made elsewhere since the dialog opened shows the conflict notice and keeps the typed values.
 */

const {
  isOpen,
  title,
  code,
  form,
  error,
  conflict,
  busy,
  startLocked,
  endLocked,
  endRequired,
  close,
  submit,
  takeTheirs,
  keepMine,
  copyMine,
} = useSprintDialog();
</script>

<template>
  <Teleport to="body">
    <FadeTransition>
      <Modal v-if="isOpen" :title="title" narrow @close="close">
        <ConflictNotice
          v-if="conflict"
          :code="code"
          state="conflict"
          @copy="copyMine"
          @take="takeTheirs"
          @keep="keepMine"
        />
        <form class="dialog-body dk-sprint-form" @submit.prevent="submit">
          <TextField
            v-model="form.name"
            label="Name"
            required
            autofocus
            autocomplete="off"
            :error="error"
            @commit="submit"
          />
          <div class="dk-sprint-form-dates">
            <TextField v-model="form.start" label="Start" type="date" :disabled="startLocked" @commit="submit" />
            <TextField
              v-model="form.end"
              label="End"
              type="date"
              :required="endRequired"
              :disabled="endLocked"
              @commit="submit"
            />
          </div>
          <TextArea v-model="form.goal" label="Goal" rows="3" />
        </form>
        <template #foot>
          <Button @click="close">Cancel</Button>
          <Button variant="primary" :disabled="busy" @click="submit">Save</Button>
        </template>
      </Modal>
    </FadeTransition>
  </Teleport>
</template>

<style scoped>
.dk-sprint-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow-y: auto;
  padding: 2px;
  margin: -2px;
}
.dk-sprint-form-dates {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
@media (max-width: 760px) {
  .dk-sprint-form :deep(.input),
  .dk-sprint-form :deep(.textarea) {
    font-size: 16px;
  }
}
</style>
```

- [x] **Step 2: Wire the buttons.** In `web/src/components/planning/PlanningView.vue`: add imports `import Kbd from '@/components/controls/Kbd.vue';`, `import IconPlus from '@/components/icons/IconPlus.vue';`, `import SprintDialog from '@/components/planning/SprintDialog.vue';` and `import { useSprintDialog } from '@/composables/useSprintDialog.js';` (each in the alphabetical place among the existing imports), and after `const { canWrite } = useMeta();` add `const { open: planSprint } = useSprintDialog();`. Replace `<div class="actions"></div>` with:

```vue
          <div class="actions">
            <Button v-if="canWrite" class="dk-planning-plan" variant="primary" size="" @click="planSprint()">
              <IconPlus class="s16" /> Plan a sprint <Kbd>N</Kbd>
            </Button>
          </div>
```

Replace the empty state's `<p v-if="canWrite">No sprints yet.</p>` line with:

```vue
        <template v-if="canWrite">
          <p>No sprints yet.</p>
          <div class="actions">
            <Button variant="primary" size="" @click="planSprint()"><IconPlus class="s16" /> Plan a sprint</Button>
          </div>
        </template>
```

Add `<SprintDialog />` as the last element of the template, after the `</Teleport>`. Add to the `<style scoped>` block:

```css
.dk-planning-plan .kbd {
  margin-left: 2px;
  border-color: transparent;
  background: rgba(255, 255, 255, 0.18);
  color: inherit;
}
@media (max-width: 760px) {
  .dk-planning-plan .kbd {
    display: none;
  }
}
```

- [x] **Step 3: Check it.** `cd /storage/development/lioneil/diskette/web && npx eslint src && npx prettier --check src && npx stylelint "src/**/*.{vue,css}" && npx vitest run 2>&1 | tail -6` → no lint output, every test file passed.
- [x] **Step 4: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/components/planning && git commit -m "feat(web): add the plan and edit sprint dialog to the Planning page"`

### Task 13: Start and Complete

**Files:**
- Create: `web/src/composables/useSprintActions.js`
- Test: `web/tests/useSprintActions.test.js`

**Interfaces:**
- Consumes: `usePlanningGroups() -> { active, completion(code), backlog }`, `useSprintWrites() -> { start, complete }`, `useConfirm() -> { ask }`, `usePlanningFocus() -> { focusGroup }`, `useFormat() -> { count }`
- Produces: `useSprintActions(sprint: MaybeRefOrGetter<Sprint>) -> { startReason: ComputedRef<string>, start(): Promise<void>, complete(): Promise<void> }`. `startReason` is `"Complete SPRINT-0002 first"` while another sprint is active, else an empty string; `start` does nothing while it is not empty.

- [x] **Step 1: Write the failing test.** Create `web/tests/useSprintActions.test.js`:

```js
// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  listSprints: vi.fn(),
  createSprint: vi.fn(),
  editSprint: vi.fn(),
  startSprint: vi.fn(),
  completeSprint: vi.fn(),
}));
vi.mock('@/api/sprints.js', () => api);
vi.mock('@/api/tickets.js', () => ({ listTickets: () => Promise.resolve([]) }));
vi.mock('@/api/meta.js', () => ({
  getMeta: () => Promise.resolve({ name: 'Demo', dir: '/w', columns: [], team: [], can_write: true }),
}));

const columns = [{ name: 'backlog' }, { name: 'done', resolved: true }];
const ticket = (code, extra = {}) => ({
  code,
  title: `Title ${code}`,
  column: 'backlog',
  type: 'task',
  priority: 'Medium',
  ...extra,
});
const now = { code: 'SPRINT-0002', name: 'Now', state: 'active' };
const next = { code: 'SPRINT-0003', name: 'Cart fixes', state: 'planned' };
const tickets = [
  ticket('DEV-0009', { sprint: 'SPRINT-0002', column: 'done', points: 2 }),
  ticket('DEV-0010', { sprint: 'SPRINT-0002', points: 5 }),
  ticket('DEV-0011', { sprint: 'SPRINT-0002', points: 3 }),
];

async function load(sprints, board = tickets) {
  vi.resetModules();
  api.listSprints.mockResolvedValue(sprints);
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/w', columns, team: [], can_write: true };
  useSprints().sprints.value = sprints;
  useBoard().tickets.value = board;
  const { useConfirm } = await import('@/composables/useConfirm.js');
  const { useSprintActions } = await import('@/composables/useSprintActions.js');
  return { confirm: useConfirm(), actions: (sprint) => useSprintActions(() => sprint) };
}

describe('starting a sprint', () => {
  beforeEach(() => Object.values(api).forEach((fn) => fn.mockReset()));

  it('is blocked by the active sprint, and a press does nothing', async () => {
    const { actions } = await load([now, next]);
    const { startReason, start } = actions(next);
    expect(startReason.value).toBe('Complete SPRINT-0002 first');
    await start();
    expect(api.startSprint).not.toHaveBeenCalled();
  });

  it('starts a planned sprint when none is active, and focuses its chevron', async () => {
    document.body.innerHTML = '<article data-group="SPRINT-0003"><button data-chevron></button></article>';
    api.startSprint.mockResolvedValue({ code: 'SPRINT-0003', scope_points: 1 });
    const { actions } = await load([next], []);
    const { startReason, start } = actions(next);
    expect(startReason.value).toBe('');
    await start();
    await Promise.resolve();
    expect(api.startSprint).toHaveBeenCalledWith('SPRINT-0003');
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.activeElement).toBe(document.querySelector('[data-chevron]'));
  });
});

describe('completing a sprint', () => {
  beforeEach(() => Object.values(api).forEach((fn) => fn.mockReset()));

  it('asks with the open tickets and where they go, and completes on confirm', async () => {
    document.body.innerHTML = '<article data-group="SPRINT-0003"><button data-chevron></button></article>';
    api.completeSprint.mockResolvedValue({
      code: 'SPRINT-0002',
      done_points: 2,
      moved: [{ code: 'DEV-0010', to: 'SPRINT-0003' }],
    });
    const { confirm, actions } = await load([now, next]);
    const finished = actions(now).complete();
    expect(confirm.request.value.title).toBe('Complete SPRINT-0002?');
    expect(confirm.request.value.message).toBe('Move 2 open tickets (8 points) to SPRINT-0003 Cart fixes');
    expect(confirm.request.value.items).toEqual([
      { code: 'DEV-0010', title: 'Title DEV-0010', points: 5 },
      { code: 'DEV-0011', title: 'Title DEV-0011', points: 3 },
    ]);
    confirm.confirm();
    await finished;
    expect(api.completeSprint).toHaveBeenCalledWith('SPRINT-0002');
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.activeElement).toBe(document.querySelector('[data-chevron]'));
  });

  it('changes nothing on Cancel', async () => {
    const { confirm, actions } = await load([now, next]);
    const finished = actions(now).complete();
    confirm.cancel();
    await finished;
    expect(api.completeSprint).not.toHaveBeenCalled();
  });

  it('names the backlog when no sprint is planned, and says one ticket in the singular', async () => {
    const { confirm, actions } = await load([now], [ticket('DEV-0010', { sprint: 'SPRINT-0002', points: 5 })]);
    const finished = actions(now).complete();
    expect(confirm.request.value.message).toBe('Move 1 open ticket (5 points) to the backlog');
    confirm.cancel();
    await finished;
  });

  it('says every ticket is done when none is open', async () => {
    const { confirm, actions } = await load([now, next], [tickets[0]]);
    const finished = actions(now).complete();
    expect(confirm.request.value.message).toBe('Every ticket is done.');
    expect(confirm.request.value.items).toEqual([]);
    confirm.cancel();
    await finished;
  });

  it('focuses the backlog when the open tickets went there', async () => {
    document.body.innerHTML = '<article data-group="backlog"><button data-chevron></button></article>';
    api.completeSprint.mockResolvedValue({ code: 'SPRINT-0002', done_points: 2, moved: [{ code: 'DEV-0010' }] });
    const { confirm, actions } = await load([now], [ticket('DEV-0010', { sprint: 'SPRINT-0002' })]);
    const finished = actions(now).complete();
    confirm.confirm();
    await finished;
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.activeElement).toBe(document.querySelector('[data-chevron]'));
  });
});
```

- [x] **Step 2: Run it, watch it fail.** `npx vitest run tests/useSprintActions.test.js` → FAIL (module not found).
- [x] **Step 3: Implement.** Create `web/src/composables/useSprintActions.js`:

```js
import { computed, toValue } from 'vue';
import { useConfirm } from '@/composables/useConfirm.js';
import { useFormat } from '@/composables/useFormat.js';
import { usePlanningFocus } from '@/composables/usePlanningFocus.js';
import { usePlanningGroups } from '@/composables/usePlanningGroups.js';
import { useSprintWrites } from '@/composables/useSprintWrites.js';

/**
 * The Start and Complete buttons of a sprint's card. Start is blocked while another sprint is active, with its
 * reason. Complete asks first, listing the open tickets and where they go, and does nothing on Cancel. After either
 * change focus goes to the chevron of the sprint that started, or of the group that received the open tickets.
 * @param {import('vue').MaybeRefOrGetter<{ code: string }>} sprint - The sprint.
 * @returns {{
 *   startReason: import('vue').ComputedRef<string>,
 *   start: () => Promise<void>,
 *   complete: () => Promise<void>,
 * }} Why the sprint cannot start (empty when it can), and the two actions.
 */
export function useSprintActions(sprint) {
  const { active, completion, backlog } = usePlanningGroups();
  const writes = useSprintWrites();
  const { ask } = useConfirm();
  const { focusGroup } = usePlanningFocus();
  const { count } = useFormat();

  const startReason = computed(() => {
    const other = active.value;
    return other && other.code !== toValue(sprint).code ? `Complete ${other.code} first` : '';
  });

  async function start() {
    if (startReason.value) return;
    const saved = await writes.start(toValue(sprint).code);
    if (saved) focusGroup(saved.code);
  }

  async function complete() {
    const { code } = toValue(sprint);
    const { open, points, target } = completion(code);
    const where = target ? `${target.code} ${target.name}` : 'the backlog';
    const ok = await ask({
      title: `Complete ${code}?`,
      message: open.length
        ? `Move ${count(open.length, 'open ticket')} (${count(points, 'point')}) to ${where}`
        : 'Every ticket is done.',
      items: open.map((t) => ({ code: t.code, title: t.title, points: t.points ?? null })),
      action: 'Complete',
    });
    if (!ok) return;
    const saved = await writes.complete(code);
    if (saved) focusGroup(saved.moved?.[0]?.to || backlog.code);
  }

  return { startReason, start, complete };
}
```

- [x] **Step 4: Run it, watch it pass.** `npx vitest run tests/useSprintActions.test.js` → 7 passed.
- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web/src/composables/useSprintActions.js web/tests/useSprintActions.test.js && git commit -m "feat(web): start a sprint and complete the active one after a confirmation"`

### Task 14: The sprint menu, and the card's buttons

**Files:**
- Modify: `web/src/composables/useDropMenu.js:118-122`, `web/src/components/controls/DropMenu.vue`, `web/src/components/planning/SprintGroup.vue`
- Create: `web/src/composables/useSprintMenu.js`
- Test: `web/tests/useSprintMenu.test.js`, `web/tests/useDropMenu.test.js` (append)

**Interfaces:**
- Produces: a `DropMenu` item with `disabled: true` is not picked, shows `aria-disabled="true"` and its `hint` as the `title`
- Produces: `useSprintMenu(sprint) -> { items: ComputedRef<Array<{key, label, icon, disabled?, hint?}>>, pick(key): void }`. A writer's items are `edit`, `start` (planned sprints only), `filter` and `copy`; a reader's are `filter` and `copy`.

- [x] **Step 1: Write the failing tests.** Append to `web/tests/useDropMenu.test.js`:

```js
describe('pick', () => {
  it('ignores a disabled item and picks an enabled one', () => {
    const picked = vi.fn();
    const props = reactive({
      items: [
        { key: 'a', label: 'A', disabled: true },
        { key: 'b', label: 'B' },
      ],
      role: 'menuitem',
      keepOpen: false,
      name: '',
    });
    let menu;
    const app = createApp({
      setup() {
        menu = useDropMenu(props, picked, ref(null));
        return () => h('div');
      },
    });
    app.mount(document.createElement('div'));
    menu.pick(0);
    expect(picked).not.toHaveBeenCalled();
    menu.pick(1);
    expect(picked).toHaveBeenCalledWith('b');
    app.unmount();
  });
});
```

Create `web/tests/useSprintMenu.test.js`:

```js
// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('vue-router', () => ({
  useRoute: () => ({ path: '/planning', params: {}, query: {} }),
  useRouter: () => ({ push }),
}));
const api = vi.hoisted(() => ({
  listSprints: vi.fn(),
  createSprint: vi.fn(),
  editSprint: vi.fn(),
  startSprint: vi.fn(),
  completeSprint: vi.fn(),
}));
vi.mock('@/api/sprints.js', () => api);
vi.mock('@/api/tickets.js', () => ({ listTickets: () => Promise.resolve([]) }));
vi.mock('@/api/meta.js', () => ({
  getMeta: () => Promise.resolve({ name: 'D', dir: '/w', columns: [], team: [], can_write: true }),
}));

const now = { code: 'SPRINT-0002', name: 'Now', state: 'active', hash: 'h' };
const next = { code: 'SPRINT-0003', name: 'Next', state: 'planned', hash: 'h' };
const old = { code: 'SPRINT-0001', name: 'Old', state: 'closed', hash: 'h' };

async function load({ canWrite = true, sprints = [now, next, old] } = {}) {
  vi.resetModules();
  push.mockReset();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  useMeta().meta.value = { dir: '/w', columns: [], team: [], can_write: canWrite };
  useSprints().sprints.value = sprints;
  const { useSprintMenu } = await import('@/composables/useSprintMenu.js');
  return { menu: (sprint) => useSprintMenu(() => sprint) };
}

const keys = (menu) => menu.items.value.map((i) => i.key);

describe('the sprint menu', () => {
  beforeEach(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue() },
      configurable: true,
    }),
  );

  it('offers a writer Edit, Start on a planned sprint, Show its tickets and Copy code', async () => {
    const { menu } = await load({ sprints: [next] });
    expect(keys(menu(next))).toEqual(['edit', 'start', 'filter', 'copy']);
    expect(menu(next).items.value.map((i) => i.label)).toEqual([
      'Edit',
      'Start',
      'Show its tickets on the board',
      'Copy code',
    ]);
  });

  it('leaves Start off an active and a closed sprint, and Complete off every sprint', async () => {
    const { menu } = await load();
    expect(keys(menu(now))).toEqual(['edit', 'filter', 'copy']);
    expect(keys(menu(old))).toEqual(['edit', 'filter', 'copy']);
  });

  it('disables Start, with its reason, while another sprint is active', async () => {
    const { menu } = await load();
    const start = menu(next).items.value.find((i) => i.key === 'start');
    expect(start).toMatchObject({ disabled: true, hint: 'Complete SPRINT-0002 first' });
  });

  it('offers a reader only Show its tickets and Copy code', async () => {
    const { menu } = await load({ canWrite: false });
    expect(keys(menu(next))).toEqual(['filter', 'copy']);
  });

  it('copies the code', async () => {
    const { menu } = await load();
    menu(next).pick('copy');
    await nextTick();
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('SPRINT-0003');
  });

  it('filters the board to the sprint and goes there', async () => {
    const { menu } = await load();
    menu(next).pick('filter');
    const { useBoardView } = await import('@/composables/useBoardView.js');
    expect(useBoardView().filters.sprint).toEqual(['SPRINT-0003']);
    expect(push).toHaveBeenCalledWith('/board');
  });

  it('opens the edit dialog after the menu has closed', async () => {
    const { menu } = await load();
    menu(next).pick('edit');
    await nextTick();
    const { useSprintDialog } = await import('@/composables/useSprintDialog.js');
    expect(useSprintDialog().isOpen.value).toBe(true);
    expect(useSprintDialog().title.value).toBe('Edit SPRINT-0003');
  });
});
```

- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/useDropMenu.test.js tests/useSprintMenu.test.js` → FAIL (a disabled item is still picked; `useSprintMenu.js` not found).
- [x] **Step 3: Disabled menu items.** In `web/src/composables/useDropMenu.js` change `pick`:

```js
  function pick(i) {
    if (props.items[i].disabled) return;
    onPick(props.items[i].key);
```

In `web/src/components/controls/DropMenu.vue` add `disabled` to the item notes in the top comment ("disabled rows are shown dimmed with their hint as a tooltip and are not picked"), and in the row `<button>` change the `:class` and add two attributes:

```vue
          :class="['mi', { 'dk-avatar-row': it.handle || it.nobody, 'dk-danger': it.danger, 'dk-disabled': it.disabled }]"
          type="button"
          :role="it.role || role"
          :aria-checked="(it.role || role) === 'menuitem' ? undefined : it.checked"
          :aria-disabled="it.disabled ? 'true' : undefined"
          :title="it.hint || undefined"
```

and add to its `<style scoped>`:

```css
.dk-menu .mi.dk-disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
```

- [x] **Step 4: The menu composable.** Create `web/src/composables/useSprintMenu.js`:

```js
import { computed, nextTick, toValue } from 'vue';
import { useRouter } from 'vue-router';
import IconColumns3 from '@/components/icons/IconColumns3.vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import IconPencil from '@/components/icons/IconPencil.vue';
import IconZap from '@/components/icons/IconZap.vue';
import { useCopy } from '@/composables/useCopy.js';
import { useMeta } from '@/composables/useMeta.js';
import { useSprintActions } from '@/composables/useSprintActions.js';
import { useSprintDialog } from '@/composables/useSprintDialog.js';
import { useSprintFilter } from '@/composables/useSprintFilter.js';

/**
 * The menu of a sprint's card, the same from its ⋯ button and from the context menu gestures: Edit, Start (a planned
 * sprint, disabled with its reason while another is active), Show its tickets on the board and Copy code. A viewer
 * without write access gets the last two. There is no Complete item, because the active card's Complete button is
 * always beside the menu.
 * @param {import('vue').MaybeRefOrGetter<{ code: string, state: string }>} sprint - The sprint.
 * @returns {{
 *   items: import('vue').ComputedRef<object[]>,
 *   pick: (key: string) => void,
 * }} The `DropMenu` items and the handler for the key of the picked one.
 */
export function useSprintMenu(sprint) {
  const router = useRouter();
  const { canWrite } = useMeta();
  const { copy } = useCopy();
  const { open: openDialog } = useSprintDialog();
  const { filtering, toggleFilter } = useSprintFilter(sprint);
  const { startReason, start } = useSprintActions(sprint);

  const items = computed(() => {
    const list = [];
    if (canWrite.value) {
      list.push({ key: 'edit', label: 'Edit', icon: IconPencil });
      if (toValue(sprint).state === 'planned') {
        list.push({
          key: 'start',
          label: 'Start',
          icon: IconZap,
          disabled: !!startReason.value,
          hint: startReason.value,
        });
      }
    }
    list.push(
      { key: 'filter', label: 'Show its tickets on the board', icon: IconColumns3 },
      { key: 'copy', label: 'Copy code', icon: IconCopy },
    );
    return list;
  });

  function pick(key) {
    const current = toValue(sprint);
    // The menu closes and returns focus to its button right after this call, so the dialog opens a tick later to
    // remember that button as the control to return to.
    if (key === 'edit') nextTick(() => openDialog(current));
    else if (key === 'start') start();
    else if (key === 'filter') {
      if (!filtering.value) toggleFilter();
      router.push('/board');
    } else if (key === 'copy') copy(current.code, `Copied ${current.code}`);
  }

  return { items, pick };
}
```

- [x] **Step 5: The card's buttons.** In `web/src/components/planning/SprintGroup.vue` add imports (alphabetical among the existing ones): `import DropMenu from '@/components/controls/DropMenu.vue';`, `import IconCheck from '@/components/icons/IconCheck.vue';`, `import IconEllipsis from '@/components/icons/IconEllipsis.vue';`, `import IconZap from '@/components/icons/IconZap.vue';`, `import { useSprintActions } from '@/composables/useSprintActions.js';`, `import { useSprintMenu } from '@/composables/useSprintMenu.js';`. After the `useSprintGroup` line add:

```js
const { startReason, start, complete } = useSprintActions(() => props.sprint);
const { items, pick } = useSprintMenu(() => props.sprint);
```

In the template, add after the `dk-sprint-group-titles` `</div>` and before the head's closing `</div>`:

```vue
      <div class="dk-sprint-group-actions">
        <template v-if="canWrite && sprint.state === 'planned'">
          <Button
            variant="outline"
            :aria-disabled="startReason ? 'true' : undefined"
            :aria-describedby="startReason ? `${id}-why` : undefined"
            :title="startReason || undefined"
            @click="start"
          >
            <IconZap class="s14" /> Start
          </Button>
          <span v-if="startReason" :id="`${id}-why`" class="sr-only">{{ startReason }}</span>
        </template>
        <Button v-if="canWrite && sprint.state === 'active'" variant="primary" @click="complete">
          <IconCheck class="s14" /> Complete
        </Button>
        <DropMenu :items="items" role="menuitem" :keep-open="false" @pick="pick">
          <template #trigger="{ open, toggle: openMenu }">
            <Button
              icon-only
              aria-haspopup="menu"
              :aria-expanded="open"
              :aria-label="`Actions for ${sprint.code}`"
              @click="openMenu"
            >
              <IconEllipsis />
            </Button>
          </template>
        </DropMenu>
      </div>
```

and to its `<style scoped>`:

```css
.dk-sprint-group-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.dk-sprint-group-actions .btn[aria-disabled='true'] {
  opacity: 0.5;
  cursor: not-allowed;
}
.dk-sprint-group-actions .btn[aria-disabled='true']::before {
  display: none;
}
```

- [x] **Step 6: Run everything, then commit.** `cd /storage/development/lioneil/diskette/web && npx vitest run 2>&1 | tail -8` → every file passed, then `npx eslint . && npx prettier --check . && npx stylelint "src/**/*.{vue,css}"` → no output. `cd /storage/development/lioneil/diskette && git add web/src web/tests && git commit -m "feat(web): add the sprint menu and the Start and Complete buttons to each card"`

### Testing

- [x] **Unit** · `web/tests/sprintsApi.test.js` (the four calls), `useSprintWrites.test.js` (messages, reloads, refusals, the 409 throw), `useConfirm.test.js` (the items list), `useSprintDialog.test.js` (blank name, changed fields only, hash, locks, refusal, conflict, take theirs, keep mine, focus), `useSprintActions.test.js` (blocked Start, Complete message variants, Cancel, focus), `useSprintMenu.test.js` (items for writer and reader, disabled Start, copy, filter, edit), `useDropMenu.test.js` (a disabled item is not picked).
- [x] **Feature** · N/A: no component test library; the dialog, buttons and menu are driven in the Manual below.
- [x] **Verification** · Spec VP-5, VP-6, VP-7 and the form-modal half of VP-11. Tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-5, VP-6, VP-7, VP-11)*
1. Build the board and the binary: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`. Expect no error output.
2. Make the scratch project. In a terminal run:

```bash
d=/tmp/diskette; rm -rf /tmp/planning-demo && mkdir /tmp/planning-demo && cd /tmp/planning-demo && git init -q
$d init --key PLN --name "Planning demo" && $d team add lioneil --name "Demo User" && $d whoami lioneil
$d sprint new "Warm up" --goal "Set up the shop." --start 2026-10-19 --end 2026-11-01
$d new "Create the catalog" --points 3 --type task --column done --sprint SPRINT-0001
$d sprint start SPRINT-0001 && $d sprint complete SPRINT-0001
$d sprint new "Checkout polish" --goal "Ship the checkout flow." --start $(date +%F) --end $(date -d '+13 days' +%F)
$d sprint new "Cart fixes"
$d new "Pay with a saved card" --points 5 --type feature --assignee lioneil --sprint SPRINT-0002
$d new "Fix the total rounding" --points 3 --type bug --priority High --column in-progress --sprint SPRINT-0002
$d new "Address form hints" --points 2 --type task --column done --sprint SPRINT-0002
$d new "Empty cart message" --points 1 --type task --sprint SPRINT-0003
$d new "Wishlist page" --type feature
$d new "Gift wrap option" --points 3 --type feature
$d sprint start SPRINT-0002
```

3. In the same terminal, still in `/tmp/planning-demo`, run `/tmp/diskette serve --port 7759` in the foreground. Open a second terminal for the CLI commands below, always from `/tmp/planning-demo`. Open http://127.0.0.1:7759/planning. Expect a "Plan a sprint N" button in the heading and, on each sprint card, a ⋯ button; Cart fixes shows a dimmed Start button and Checkout polish shows Complete.
4. Click Plan a sprint. Expect the dialog "Plan a sprint" with focus in Name; the Name label ends in a red asterisk and no other label does; Start and End are date inputs; Goal is a text area; the footer holds Cancel and Save. In DevTools run `[...document.querySelectorAll('.dialog .input, .dialog-foot .btn')].map(e => Math.round(e.getBoundingClientRect().height))` and expect every value to be `41`.
5. Click Save with Name empty. Expect "A sprint needs a name" under the field and the dialog open.
6. Type `Release prep` in Name, set Start to December 1 2026 and End to December 14 2026 (in a US-locale browser type `12012026` then Tab, `12142026`), type `Tag and ship 1.0.` in Goal, then press Enter while Name has focus. Expect the dialog closes, a toast "Planned SPRINT-0004", a new group "Release prep" after Cart fixes with the dates `Dec 1 to Dec 14` and the goal, and the focus ring on its chevron. In DevTools run `document.querySelector('[aria-live=polite]').textContent` and expect `Planned SPRINT-0004`. In the second terminal run `/tmp/diskette sprint list` and expect a `SPRINT-0004 planned 2026-12-01 2026-12-14` line.
7. Click the ⋯ button of Release prep. Expect a menu of Edit, Start (dimmed), Show its tickets on the board and Copy code; hover Start and expect the tooltip "Complete SPRINT-0002 first". Click Start and expect the menu to stay open with nothing started. Click Edit. Expect the dialog "Edit SPRINT-0004" filled with the values above. Change Goal to `Tag, ship and announce 1.0.` and click Save. Expect a toast "Saved SPRINT-0004" and the new goal on the card, and `/tmp/diskette sprint show SPRINT-0004` to print the new goal.
8. Open Edit on Cart fixes. In the second terminal run `/tmp/diskette sprint edit SPRINT-0003 --name "Cart fixes v2"`. In the dialog type `Fewer cart bugs.` in Goal and click Save. Expect a red notice "SPRINT-0003 changed since you started editing" with Copy mine, Take theirs and Keep mine, and Goal still `Fewer cart bugs.`. Click Take theirs and expect Name `Cart fixes v2` and an empty Goal. Run `/tmp/diskette sprint edit SPRINT-0003 --name "Cart fixes v3"`, type `Fewer cart bugs.` in Goal, click Save, then click Keep mine. Expect the dialog to close, the card headed `Cart fixes v3` with the goal `Fewer cart bugs.`.
9. Open Edit on Checkout polish (the active sprint). Expect Start disabled and End enabled with a red asterisk on its label. Press Escape and expect the dialog closed and focus back on that card's ⋯ button.
10. Click Complete on Checkout polish. Expect the dialog "Complete SPRINT-0002?" listing `PLN-0002 Pay with a saved card 5 pts` and `PLN-0003 Fix the total rounding 3 pts` and the text "Move 2 open tickets (8 points) to SPRINT-0003 Cart fixes v3". Click Cancel and run `/tmp/diskette sprint list`; expect SPRINT-0002 still `active`. Click Complete again, then Complete in the dialog. Expect a toast "Completed SPRINT-0002: 2 points done, 2 tickets moved to SPRINT-0003", the group gone from the top and "CLOSED SPRINTS 2" at the bottom, "Cart fixes v3" showing 3 tickets, and focus on its chevron.
11. Click Start on Cart fixes v3. Expect a toast "Started SPRINT-0003, 9 points committed", the group at the top with an Active badge and a Complete button, and focus on its chevron.
12. In the second terminal run `/tmp/diskette move PLN-0002 done && /tmp/diskette move PLN-0003 done && /tmp/diskette move PLN-0005 done`. Expect the three rows' status to change to Done within a second with no reload. Click Complete. Expect the dialog with no list and the text "Every ticket is done.". Click Complete. Expect a toast "Completed SPRINT-0003: 9 points done, no tickets moved" and focus on the Backlog's chevron.
13. Click Start on Release prep. Expect a toast "Started SPRINT-0004, 0 points committed". In the second terminal run `/tmp/diskette new "Late bug" --type bug --sprint SPRINT-0004`. Click Complete on Release prep. Expect the list `PLN-0008 Late bug` and the text "Move 1 open ticket (0 points) to the backlog". Click Complete. Expect a toast "Completed SPRINT-0004: 0 points done, 1 ticket moved to the backlog", the row `PLN-0008` in the Backlog group, and focus on the Backlog's chevron.
14. Open the board at http://127.0.0.1:7759/board, press `c` to open New ticket, and run the DevTools line from step 4 again. Expect every height `41` and a red asterisk after the Title label. Press Escape.
15. Stop the server with Ctrl+C. Leave `/tmp/planning-demo` in place; the next Manual recreates it.

---

## Phase 3: Keys, context menu and live updates

`G` then `P`, `G` then `B` and `N` work, the palette lists them, a right click, the Menu key or Shift+F10 on a sprint's head opens its menu, and the whole page is checked end to end including live updates. Testable alone: Phases 1 and 2 are in place and this phase adds input paths and the final checks.

### Task 15: Two-key sequences and `N`

**Files:**
- Create: `web/src/composables/useKeySequence.js`
- Modify: `web/src/composables/useShortcutTable.js`, `web/src/composables/useShortcuts.js`, `web/src/components/shortcuts/ShortcutsModal.vue:31-37`
- Test: `web/tests/useKeySequence.test.js`, `web/tests/useShortcutTable.test.js` (edit and append), `web/tests/useShortcutsGo.test.js`

**Interfaces:**
- Produces: `useKeySequence(wait = 1500) -> { start(): void, take(): boolean }`. `start` opens the window; `take` closes it and returns whether it was open.
- Produces: `useShortcutTable()` gains `startsSequence(e): boolean` (a plain `g`) and `findSequence(e): row | undefined` (the row of the `go` group whose second key `e` is). The table gains the `go` group (rows have `sequence: ['g', 'p']` and `action: 'planning'`, and `['g', 'b']` with `'board'`) and the `planning` group (`N`, `action: 'planSprint'`, `write: true`). `visibleGroups` leaves out a group that has no rows for the viewer.
- Consumes: `useSprintDialog().open()`, `useCurrentView().view`, `useRouter().push(path)`

- [x] **Step 1: Write the failing tests.** Create `web/tests/useKeySequence.test.js`:

```js
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useKeySequence } from '@/composables/useKeySequence.js';

describe('a key sequence', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('takes the second key within the window, once', () => {
    const sequence = useKeySequence();
    sequence.start();
    expect(sequence.take()).toBe(true);
    expect(sequence.take()).toBe(false);
  });

  it('is closed with no first key', () => {
    expect(useKeySequence().take()).toBe(false);
  });

  it('closes after 1500 ms, and a second first key opens it again', () => {
    const sequence = useKeySequence();
    sequence.start();
    vi.advanceTimersByTime(1400);
    sequence.start();
    vi.advanceTimersByTime(1400);
    expect(sequence.take()).toBe(true);
    sequence.start();
    vi.advanceTimersByTime(1600);
    expect(sequence.take()).toBe(false);
  });
});
```

In `web/tests/useShortcutTable.test.js` change the destructuring line to `const { visibleGroups, findRow, findSequence, startsSequence, isTyping } = useShortcutTable();`, then replace the test `'lists the drawer group, and leaves its write rows out for a viewer without write access'` with:

```js
  it('lists the groups in the order the modal shows them', () => {
    expect(visibleGroups(true).map((g) => g.title)).toEqual([
      'On the board',
      'Go to',
      'On the Planning page',
      'In the ticket drawer',
    ]);
  });

  it('lists the drawer group, and leaves its write rows out for a viewer without write access', () => {
    expect(visibleGroups(true)[3].rows).toHaveLength(13);
    const labels = visibleGroups(false)[2].rows.map((r) => r.label);
    expect(labels).not.toContain('Edit the description');
    expect(labels).not.toContain('Move to another column');
    expect(labels).toContain('Read the spec');
    expect(labels).toHaveLength(8);
  });
```

and append:

```js
describe('the Go to and Planning page groups', () => {
  it('starts a sequence only with a plain g', () => {
    expect(startsSequence(key('g'))).toBe(true);
    expect(startsSequence(key('G', { shiftKey: true }))).toBe(false);
    expect(startsSequence(key('g', { ctrlKey: true }))).toBe(false);
    expect(startsSequence(key('p'))).toBe(false);
  });

  it('finds the row a second key completes, and none for the old S and L', () => {
    expect(findSequence(key('p'))?.action).toBe('planning');
    expect(findSequence(key('b'))?.action).toBe('board');
    expect(findSequence(key('s'))).toBeUndefined();
    expect(findSequence(key('l'))).toBeUndefined();
  });

  it('lists the sequences with their keys, and N for a viewer who can write', () => {
    expect(visibleGroups(true)[1].rows.map((r) => r.keys)).toEqual([
      ['G', 'then', 'P'],
      ['G', 'then', 'B'],
    ]);
    expect(findRow('planning', key('n'))?.action).toBe('planSprint');
    expect(visibleGroups(true)[2].rows.map((r) => r.keys)).toEqual([['N']]);
  });

  it('leaves the Planning page group out for a viewer without write access', () => {
    expect(visibleGroups(false).map((g) => g.title)).toEqual(['On the board', 'Go to', 'In the ticket drawer']);
  });
});
```

Also in the same file, in the test `'leaves the write rows out for a viewer without write access'` nothing changes (it reads `visibleGroups(false)[0]`).

Create `web/tests/useShortcutsGo.test.js`:

```js
// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { route, push } = vi.hoisted(() => ({ route: { path: '/board', params: {}, query: {} }, push: vi.fn() }));
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));
vi.mock('@/api/sprints.js', () => ({ listSprints: () => Promise.resolve([]) }));
vi.mock('@/api/tickets.js', () => ({ listTickets: () => Promise.resolve([]) }));
vi.mock('@/api/meta.js', () => ({ getMeta: () => Promise.resolve({}) }));

let app;

// Mounts the app-wide key handler, and returns the overlay state so a test can open a dialog.
async function mount({ canWrite = true, path = '/board' } = {}) {
  vi.resetModules();
  route.path = path;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = { dir: '/w', columns: [{ name: 'backlog' }], team: [], can_write: canWrite };
  const { useShortcuts } = await import('@/composables/useShortcuts.js');
  app = createApp({
    setup() {
      useShortcuts();
      return () => h('div');
    },
  });
  app.mount(document.createElement('div'));
  return (await import('@/composables/useOverlay.js')).useOverlay();
}

const press = (name, mods = {}, target = document.body) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...mods }));

describe('the go sequences', () => {
  beforeEach(() => {
    push.mockReset();
    vi.useFakeTimers();
    document.body.innerHTML = '';
  });
  afterEach(() => {
    app?.unmount();
    vi.useRealTimers();
  });

  it('opens Planning with G then P and the board with G then B', async () => {
    await mount();
    press('g');
    press('p');
    expect(push).toHaveBeenLastCalledWith('/planning');
    press('g');
    press('b');
    expect(push).toHaveBeenLastCalledWith('/board');
  });

  it('does nothing for G S, G L, a lone P, or a second key after 1500 ms', async () => {
    await mount();
    press('g');
    press('s');
    press('g');
    press('l');
    press('p');
    press('g');
    vi.advanceTimersByTime(1600);
    press('p');
    expect(push).not.toHaveBeenCalled();
  });

  it('does nothing while typing, with a modifier held, with a menu open or with a dialog open', async () => {
    const overlay = await mount();
    const field = document.body.appendChild(document.createElement('input'));
    press('g', {}, field);
    press('p', {}, field);
    press('g', { ctrlKey: true });
    press('p', { ctrlKey: true });
    document.body.appendChild(Object.assign(document.createElement('div'), { className: 'dk-menu' }));
    press('g');
    press('p');
    document.body.innerHTML = '';
    overlay.open('settings');
    press('g');
    press('p');
    expect(push).not.toHaveBeenCalled();
  });
});

describe('N on the Planning page', () => {
  afterEach(() => app?.unmount());

  it('opens the plan dialog for a writer', async () => {
    const overlay = await mount({ path: '/planning' });
    press('n');
    expect(overlay.active.value).toBe('sprint');
  });

  it('does nothing on the board, or for a viewer without write access', async () => {
    const board = await mount({ path: '/board' });
    press('n');
    expect(board.active.value).toBeNull();
    app.unmount();
    const reader = await mount({ path: '/planning', canWrite: false });
    press('n');
    expect(reader.active.value).toBeNull();
  });
});
```

- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useKeySequence.test.js tests/useShortcutTable.test.js tests/useShortcutsGo.test.js` → FAIL (`useKeySequence.js` not found; `startsSequence` undefined).
- [x] **Step 3: Implement the sequence window.** Create `web/src/composables/useKeySequence.js`:

```js
/**
 * The window after the first key of a two-key sequence such as G then P, in which a second key completes it.
 * @param {number} [wait=1500] - How long the window stays open, in milliseconds.
 * @returns {{ start: () => void, take: () => boolean }} `start` opens the window (again, when it is open), and `take`
 *   closes it and says whether it was open.
 */
export function useKeySequence(wait = 1500) {
  let timer = null;

  const clear = () => {
    clearTimeout(timer);
    timer = null;
  };

  function start() {
    clear();
    timer = setTimeout(clear, wait);
  }

  function take() {
    const open = timer !== null;
    clear();
    return open;
  }

  return { start, take };
}
```

- [x] **Step 4: Implement the table.** In `web/src/composables/useShortcutTable.js`: update the top comment's last sentence to add "A row with a sequence (two keys, such as `['g', 'p']`) is run by `useShortcuts` when the second key follows the first within a short window." Insert these two groups between the `board` group and the `drawer` group in `GROUPS`:

```js
  {
    scope: 'go',
    title: 'Go to',
    rows: [
      { keys: ['G', 'then', 'P'], label: 'Open Planning', sequence: ['g', 'p'], action: 'planning' },
      { keys: ['G', 'then', 'B'], label: 'Open the board', sequence: ['g', 'b'], action: 'board' },
    ],
  },
  {
    scope: 'planning',
    title: 'On the Planning page',
    rows: [{ keys: ['N'], label: 'Plan a sprint', key: 'n', action: 'planSprint', write: true }],
  },
```

Replace the body of `useShortcutTable` and its JSDoc with:

```js
/**
 * The shortcut table and the lookups on it.
 *
 * @returns {{
 *   visibleGroups: (canWrite: boolean) => Array<{ scope: string, title: string, rows: object[] }>,
 *   findRow: (scope: string, e: KeyboardEvent) => object | undefined,
 *   startsSequence: (e: KeyboardEvent) => boolean,
 *   findSequence: (e: KeyboardEvent) => object | undefined,
 *   isTyping: (el: Element | null) => boolean,
 * }} The groups a viewer sees (a group with no rows for them is left out), the row a key event runs, whether a key
 *   event is the first key of a sequence, the sequence row a second key completes, and whether an element takes typed
 *   text.
 */
export function useShortcutTable() {
  const visibleGroups = (canWrite) =>
    GROUPS.map((g) => ({ ...g, rows: g.rows.filter((r) => canWrite || !r.write) })).filter((g) => g.rows.length);
  const findRow = (scope, e) => GROUPS.find((g) => g.scope === scope)?.rows.find((r) => matches(r, e));
  const sequences = GROUPS.find((g) => g.scope === 'go').rows;
  const startsSequence = (e) => sequences.some((r) => matches({ key: r.sequence[0] }, e));
  const findSequence = (e) => sequences.find((r) => matches({ key: r.sequence[1] }, e));
  const isTyping = (el) => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
  return { visibleGroups, findRow, startsSequence, findSequence, isTyping };
}
```

In `web/src/components/shortcuts/ShortcutsModal.vue` replace `<span v-else-if="k === 'to'" class="dk-keys-to">to</span>` with `<span v-else-if="k === 'to' || k === 'then'" class="dk-keys-to">{{ k }}</span>`.

- [x] **Step 5: Wire the keys.** Replace `web/src/composables/useShortcuts.js`:

```js
import { onBeforeUnmount, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useBoard } from '@/composables/useBoard.js';
import { useCommandPalette } from '@/composables/useCommandPalette.js';
import { useCurrentView } from '@/composables/useCurrentView.js';
import { useKeySequence } from '@/composables/useKeySequence.js';
import { useMeta } from '@/composables/useMeta.js';
import { useNewTicket } from '@/composables/useNewTicket.js';
import { useOverlay } from '@/composables/useOverlay.js';
import { useSettingsModal } from '@/composables/useSettingsModal.js';
import { useShortcutTable } from '@/composables/useShortcutTable.js';
import { useShortcutsModal } from '@/composables/useShortcutsModal.js';
import { useSidebar } from '@/composables/useSidebar.js';
import { useSprintDialog } from '@/composables/useSprintDialog.js';

// The app-wide keys, looked up in the shared shortcut table. Each opens or toggles a dialog or the sidebar through its
// composable, or goes to a page. The chords work everywhere; the plain keys stay quiet while a dialog or the palette
// is open or a field takes the typing. G then P and G then B go to the Planning page and the board from anywhere, and
// N plans a sprint on the Planning page; those three also stay quiet while a menu is open.
export function useShortcuts() {
  const router = useRouter();
  const { toggle: palette } = useCommandPalette();
  const { toggle: settings } = useSettingsModal();
  const { open: shortcuts } = useShortcutsModal();
  const { toggle: side, closeOnEscape: escape } = useSidebar();
  const { isAnyOpen } = useOverlay();
  const overlay = () => isAnyOpen.value;
  const { columns, tickets } = useBoard();
  const { canWrite } = useMeta();
  const { view } = useCurrentView();
  const { open: newTicket } = useNewTicket();
  const { open: planSprint } = useSprintDialog();
  const { findRow, findSequence, startsSequence, isTyping } = useShortcutTable();
  const sequence = useKeySequence();

  // The lane of the card holding focus, else the first shown lane; nothing when no lane is shown.
  function newTicketLane() {
    const code = document.activeElement?.closest('[data-code]')?.dataset.code;
    const card = tickets.value.find((t) => t.code === code);
    return card?.column ?? columns.value.find((c) => !c.hidden)?.name;
  }

  // What each action of the table does. newTicket and planSprint return false when they cannot run, so the key is left
  // alone.
  const actions = {
    search: () => palette(''),
    command: () => palette('>'),
    settings: () => settings(),
    shortcuts: () => shortcuts(),
    sidebar: () => side(),
    newTicket: () => {
      const lane = newTicketLane();
      if (!lane) return false;
      newTicket(lane);
    },
    planning: () => router.push('/planning'),
    board: () => router.push('/board'),
    planSprint: () => {
      if (view.value !== 'planning') return false;
      planSprint();
    },
  };

  // A key that runs with no modifier held, nothing being typed, and no dialog, menu or the palette open.
  const free = (e) =>
    !(
      overlay() ||
      isTyping(e.target) ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.repeat ||
      document.querySelector('.dk-menu, .dk-pop, .dk-linkpop')
    );

  function onKey(e) {
    if (e.key === 'Escape') {
      if (!overlay() && escape()) e.preventDefault();
      return;
    }
    if (sequence.take() && free(e)) {
      const go = findSequence(e);
      if (go && actions[go.action]() !== false) {
        e.preventDefault();
        return;
      }
    }
    if (startsSequence(e) && free(e)) {
      sequence.start();
      return;
    }
    const plan = findRow('planning', e);
    if (plan && !(plan.write && !canWrite.value) && free(e)) {
      if (actions[plan.action]() !== false) e.preventDefault();
      return;
    }
    const row = findRow('board', e);
    if (!row?.action || (row.write && !canWrite.value)) return;
    if (!row.mod && (overlay() || isTyping(e.target) || e.altKey)) return;
    if (actions[row.action]() === false) return;
    e.preventDefault();
  }

  onMounted(() => document.addEventListener('keydown', onKey));
  onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
}
```

- [x] **Step 6: Run them, watch them pass.** `npx vitest run tests/useKeySequence.test.js tests/useShortcutTable.test.js tests/useShortcutsGo.test.js` → all passed, then `npx vitest run 2>&1 | tail -6` → every file passed and `npx eslint src tests && npx prettier --check src tests` → no output.
- [x] **Step 7: Commit.** `cd /storage/development/lioneil/diskette && git add web/src web/tests && git commit -m "feat(web): go to Planning and the board with two-key sequences and plan a sprint with N"`

### Task 16: Palette commands

**Files:**
- Modify: `web/src/composables/useCommands.js:21-54`, `web/src/components/command/CommandPaletteDialog.vue:78-80`
- Test: `web/tests/useCommands.test.js`

**Interfaces:**
- Produces: `useCommands().commands` gains `Go to Planning` (kbd `['G', 'then', 'P']`) always, `kbd: ['G', 'then', 'B']` on `Go to the board`, and `Plan a sprint` (kbd `['N']`) while the Planning page is open for a viewer who can write. The palette draws the word `then` between key caps.

- [x] **Step 1: Write the failing test.** Create `web/tests/useCommands.test.js`:

```js
// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

const { route, push } = vi.hoisted(() => ({ route: { path: '/board', params: {}, query: {} }, push: vi.fn() }));
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }));

async function commands({ path = '/board', canWrite = true } = {}) {
  vi.resetModules();
  push.mockReset();
  route.path = path;
  const { useMeta } = await import('@/composables/useMeta.js');
  useMeta().meta.value = { dir: '/w', columns: [], team: [], can_write: canWrite };
  const { useCommands } = await import('@/composables/useCommands.js');
  return useCommands().commands.value;
}

const find = (list, label) => list.find((c) => c.label === label);

describe('the palette commands for Planning', () => {
  it('lists Go to Planning and Go to the board with their sequences on every page', async () => {
    const list = await commands();
    expect(find(list, 'Go to Planning').kbd).toEqual(['G', 'then', 'P']);
    expect(find(list, 'Go to the board').kbd).toEqual(['G', 'then', 'B']);
  });

  it('goes to Planning', async () => {
    const list = await commands();
    find(list, 'Go to Planning').run();
    expect(push).toHaveBeenCalledWith('/planning');
  });

  it('offers Plan a sprint on the Planning page to a writer only', async () => {
    expect(find(await commands({ path: '/planning' }), 'Plan a sprint').kbd).toEqual(['N']);
    expect(find(await commands({ path: '/planning', canWrite: false }), 'Plan a sprint')).toBeUndefined();
    expect(find(await commands({ path: '/board' }), 'Plan a sprint')).toBeUndefined();
  });

  it('opens the plan dialog', async () => {
    const list = await commands({ path: '/planning' });
    find(list, 'Plan a sprint').run();
    const { useOverlay } = await import('@/composables/useOverlay.js');
    expect(useOverlay().active.value).toBe('sprint');
  });
});
```

- [x] **Step 2: Run it, watch it fail.** `npx vitest run tests/useCommands.test.js` → FAIL (`find(list, 'Go to Planning')` is undefined).
- [x] **Step 3: Implement.** In `web/src/composables/useCommands.js` add imports `import IconListTodo from '@/components/icons/IconListTodo.vue';` and `import IconPlus from '@/components/icons/IconPlus.vue';` (alphabetical among the icon imports), and `import { useCurrentView } from '@/composables/useCurrentView.js';`, `import { useMeta } from '@/composables/useMeta.js';`, `import { useSprintDialog } from '@/composables/useSprintDialog.js';` among the composable imports. After `const { toggle: toggleSide } = useSidebar();` add:

```js
  const { canWrite } = useMeta();
  const { view } = useCurrentView();
  const { open: planSprint } = useSprintDialog();
```

Replace the `Go to the board` entry with these two entries:

```js
      {
        label: 'Go to the board',
        icon: IconColumns3,
        kbd: ['G', 'then', 'B'],
        run: () => {
          close({ restore: false });
          router.push('/board');
        },
      },
      {
        label: 'Go to Planning',
        icon: IconListTodo,
        kbd: ['G', 'then', 'P'],
        run: () => {
          close({ restore: false });
          router.push('/planning');
        },
      },
```

and add before `return list;`:

```js
    if (view.value === 'planning' && canWrite.value) {
      list.push({ label: 'Plan a sprint', icon: IconPlus, kbd: ['N'], run: () => planSprint() });
    }
```

In `web/src/components/command/CommandPaletteDialog.vue` replace the `<Kbd v-for="k in c.kbd || []" ...>` element (inside `<span class="meta">`) with:

```vue
            ><template v-for="k in c.kbd || []" :key="k"
              ><span v-if="k === 'then'" class="dk-then">then</span
              ><Kbd v-else :mod="k === 'mod'">{{ k }}</Kbd></template
            ></span
```

and add to its `<style scoped>`:

```css
.dk-palette .palette-row .meta .dk-then {
  font-size: var(--fs-xs);
  color: var(--text-dim);
}
```

Run `npx prettier --write src/components/command/CommandPaletteDialog.vue src/composables/useCommands.js` to settle the template's line breaks.

- [x] **Step 4: Run it, watch it pass.** `npx vitest run tests/useCommands.test.js` → 4 passed; `npx vitest run 2>&1 | tail -6` → every file passed; `npx eslint src && npx prettier --check src && npx stylelint "src/**/*.{vue,css}"` → no output.
- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web/src web/tests/useCommands.test.js && git commit -m "feat(web): add Go to Planning and Plan a sprint to the command palette"`

### Task 17: The context menu on a sprint's head

**Files:**
- Create: `web/src/composables/useContextMenu.js`
- Modify: `web/src/composables/useDropMenu.js:44-52`, `web/src/components/planning/SprintGroup.vue`
- Test: `web/tests/useContextMenu.test.js`, `web/tests/useDropMenu.test.js` (append)

**Interfaces:**
- Produces: `DropMenu.show(el, from, at?)` where `at` is `{ x, y }` in window coordinates; the menu opens at that point instead of under `el`.
- Produces: `useContextMenu(menu, anchor) -> { onContextmenu(e: MouseEvent), onKeydown(e: KeyboardEvent) }`. `menu` is a ref to a `DropMenu` (its `show(el, from, at?)`), `anchor` a ref to the button the menu opens under. A right click opens the menu at the pointer and returns focus to `anchor`; the Menu key and Shift+F10 open it under `anchor` and return focus to the control that had it. Another key does nothing.

- [x] **Step 1: Write the failing tests.** Append to `web/tests/useDropMenu.test.js`, inside the existing `describe('show', ...)` block's sibling level (a new `describe`):

```js
describe('show at a point', () => {
  it('opens at the pointer and leaves the trigger alone', async () => {
    Object.defineProperty(window, 'innerHeight', { value: 844, configurable: true });
    const { menu, app } = setup(plain);
    const trigger = {
      getBoundingClientRect: () => {
        throw new Error('the trigger is not measured when a point is given');
      },
      focus() {},
    };
    await menu.show(trigger, trigger, { x: 120, y: 300 });
    expect(menu.pos.value.top).toBe(304);
    expect(menu.pos.value.left).toBe(120);
    menu.hide();
    app.unmount();
  });
});
```

Create `web/tests/useContextMenu.test.js`:

```js
// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { useContextMenu } from '@/composables/useContextMenu.js';

const setup = () => {
  const show = vi.fn();
  const anchor = { focus: vi.fn() };
  return { show, anchor, handlers: useContextMenu({ show }, anchor) };
};
const event = (extra = {}) => ({ preventDefault: vi.fn(), ...extra });

describe('the context menu gestures', () => {
  it('opens at the pointer on a right click and returns focus to the anchor', () => {
    const { show, anchor, handlers } = setup();
    const e = event({ clientX: 40, clientY: 90 });
    handlers.onContextmenu(e);
    expect(e.preventDefault).toHaveBeenCalled();
    expect(show).toHaveBeenCalledWith(anchor, anchor, { x: 40, y: 90 });
  });

  it('opens under the anchor on the Menu key and on Shift+F10, returning focus to the focused control', () => {
    const { show, anchor, handlers } = setup();
    const focused = document.createElement('button');
    document.body.appendChild(focused);
    focused.focus();
    const menuKey = event({ key: 'ContextMenu' });
    handlers.onKeydown(menuKey);
    expect(menuKey.preventDefault).toHaveBeenCalled();
    expect(show).toHaveBeenLastCalledWith(anchor, focused);
    handlers.onKeydown(event({ key: 'F10', shiftKey: true }));
    expect(show).toHaveBeenCalledTimes(2);
  });

  it('ignores any other key, and F10 without Shift', () => {
    const { show, handlers } = setup();
    handlers.onKeydown(event({ key: 'Enter' }));
    handlers.onKeydown(event({ key: 'F10', shiftKey: false }));
    expect(show).not.toHaveBeenCalled();
  });
});
```

- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/useDropMenu.test.js tests/useContextMenu.test.js` → FAIL (the trigger is measured; `useContextMenu.js` not found).
- [x] **Step 3: Implement.** In `web/src/composables/useDropMenu.js` change the start of `show`:

```js
  // at is a point { x, y } to open the menu at, as a context menu opens at the pointer.
  async function show(el, from = el, at = null) {
    anchor = el;
    opener = from;
    const r = at ? { top: at.y, bottom: at.y, left: at.x, right: at.x } : el.getBoundingClientRect();
```

(the line after it, `pos.value = { top: r.bottom + 4, ... }`, stays) and update the comment above `useDropMenu`: add "show(el, opener, at) opens it at the point `at` when given."

Create `web/src/composables/useContextMenu.js`:

```js
import { toValue } from 'vue';

/**
 * The gestures that open a context menu on a region: a right click, the Menu key and Shift+F10. A right click opens the
 * menu at the pointer and returns focus to the anchor when it closes. The keys open it under the anchor and return
 * focus to the control that had it. The menu is a `DropMenu`, the anchor the button the menu opens under.
 * @param {import('vue').MaybeRefOrGetter<{ show: Function } | null>} menu - The `DropMenu`, whose `show(el, opener, at)`
 *   opens it.
 * @param {import('vue').MaybeRefOrGetter<HTMLElement | { $el: HTMLElement } | null>} anchor - The menu's button, or its
 *   component.
 * @returns {{ onContextmenu: (e: MouseEvent) => void, onKeydown: (e: KeyboardEvent) => void }} The handlers for the
 *   region's `contextmenu` and `keydown` events.
 */
export function useContextMenu(menu, anchor) {
  const button = () => {
    const a = toValue(anchor);
    return a?.$el ?? a;
  };

  function onContextmenu(e) {
    e.preventDefault();
    toValue(menu)?.show(button(), button(), { x: e.clientX, y: e.clientY });
  }

  function onKeydown(e) {
    if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) return;
    e.preventDefault();
    toValue(menu)?.show(button(), document.activeElement ?? button());
  }

  return { onContextmenu, onKeydown };
}
```

In `web/src/components/planning/SprintGroup.vue` change the vue import to `import { computed, useId, useTemplateRef } from 'vue';`, add `import { useContextMenu } from '@/composables/useContextMenu.js';`, and after the `useSprintMenu` line add:

```js
const menu = useTemplateRef('menu');
const more = useTemplateRef('more');
const { onContextmenu, onKeydown } = useContextMenu(menu, more);
```

In the template change `<div class="dk-sprint-group-head">` to `<div class="dk-sprint-group-head" @contextmenu="onContextmenu" @keydown="onKeydown">`, change `<DropMenu :items="items" ...>` to `<DropMenu ref="menu" :items="items" role="menuitem" :keep-open="false" @pick="pick">`, and give the ⋯ button `ref="more"`:

```vue
            <Button
              ref="more"
              icon-only
              aria-haspopup="menu"
              :aria-expanded="open"
              :aria-label="`Actions for ${sprint.code}`"
              @click="openMenu"
            >
```

- [x] **Step 4: Run them, watch them pass.** `npx vitest run tests/useDropMenu.test.js tests/useContextMenu.test.js` → all passed; `npx vitest run 2>&1 | tail -6`, `npx eslint src tests && npx prettier --check src tests && npx stylelint "src/**/*.{vue,css}"` → no output.
- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add web/src web/tests && git commit -m "feat(web): open the sprint menu from a right click, the Menu key and Shift+F10"`

### Task 18: Whole-project checks

**Files:**
- Modify: none, unless a check below fails and the fix is a formatting or spelling change.
- Test: the project's own checks.

- [x] **Step 1: The web checks.** `cd /storage/development/lioneil/diskette/web && npm run lint 2>&1 | tail -20 && npm run lint:rules 2>&1 | tail -6 && npm test 2>&1 | tail -8` → every lint prints nothing, the rule tests pass, every test file passed. `npm run lint` includes `lint:spelling`: if cspell flags a word this work added (for example `kbd`, `contextmenu`), add the word to the `words` list in `web/cspell.json`.
- [x] **Step 2: The build and the Go side.** `npm run build 2>&1 | tail -6` → `built in`; `cd /storage/development/lioneil/diskette && go build ./... && gofmt -l cmd internal && go vet ./... && go test ./... 2>&1 | tail -15` → every package `ok`, `gofmt` prints nothing. The Go code did not change; this proves the embedded build still compiles and its tests still pass.
- [x] **Step 3: Fix and commit.** If Step 1 or 2 needed a change, `cd /storage/development/lioneil/diskette && git add web && git commit -m "chore(web): fix lint findings in the Planning page"`. With no change, no commit.

### Testing

- [x] **Unit** · `web/tests/useKeySequence.test.js` (the window), `useShortcutTable.test.js` (groups, `startsSequence`, `findSequence`, `N`, read-only), `useShortcutsGo.test.js` (G then P and B, no S and L, timeout, typing, modifier, menu, dialog, `N`), `useCommands.test.js` (palette rows and keys), `useContextMenu.test.js` and `useDropMenu.test.js` (the gestures and the point).
- [x] **Feature** · N/A: no component test library; the keys, the context menu and the layout are driven in the Manual below.
- [x] **Verification** · Spec VP-8, VP-9, VP-10 and VP-11. Tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-8, VP-9, VP-10, VP-11)*
1. Build the board and the binary: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`. Expect no error output.
2. Make the scratch project. In a terminal run:

```bash
d=/tmp/diskette; rm -rf /tmp/planning-demo && mkdir /tmp/planning-demo && cd /tmp/planning-demo && git init -q
$d init --key PLN --name "Planning demo" && $d team add lioneil --name "Demo User" && $d whoami lioneil
$d sprint new "Warm up" --goal "Set up the shop." --start 2026-10-19 --end 2026-11-01
$d new "Create the catalog" --points 3 --type task --column done --sprint SPRINT-0001
$d sprint start SPRINT-0001 && $d sprint complete SPRINT-0001
$d sprint new "Checkout polish" --goal "Ship the checkout flow." --start $(date +%F) --end $(date -d '+13 days' +%F)
$d sprint new "Cart fixes"
$d new "Pay with a saved card" --points 5 --type feature --assignee lioneil --sprint SPRINT-0002
$d new "Fix the total rounding" --points 3 --type bug --priority High --column in-progress --sprint SPRINT-0002
$d new "Address form hints" --points 2 --type task --column done --sprint SPRINT-0002
$d new "Empty cart message" --points 1 --type task --sprint SPRINT-0003
$d new "Wishlist page" --type feature
$d new "Gift wrap option" --points 3 --type feature
$d sprint start SPRINT-0002
```

3. In the same terminal, still in `/tmp/planning-demo`, run `/tmp/diskette serve --port 7759` in the foreground. Open a second terminal for CLI commands, always from `/tmp/planning-demo`. Open http://127.0.0.1:7759/board in a browser.
4. Press `g` then `p`. Expect the address `/planning`. Press `g` then `b`. Expect `/board`. Press `g` then `p` again and click the row `PLN-0003`; with the drawer open at `/planning/PLN-0003` press `g` then `p`. Expect the drawer to close and the address `/planning`, with no priority menu opened. Open the drawer again and press `g` then `b`; expect the board.
5. On `/planning` press `g` then `s`, then `g` then `l`, then wait two seconds after a `g` and press `p`. Expect nothing to happen each time.
6. Press `n` on `/planning`. Expect the "Plan a sprint" dialog. Type `gp` in Name. Expect the text `gp` and the address unchanged. Press Escape. Go to `/board` and press `n`. Expect nothing.
7. Press `?`. Expect the Keyboard shortcuts modal with the sections On the board, Go to (`G then P` Open Planning, `G then B` Open the board), On the Planning page (`N` Plan a sprint) and In the ticket drawer. Press Escape.
8. On `/planning` press Ctrl+Shift+P and type `plan`. Expect "Go to Planning" with `G then P` and "Plan a sprint" with `N`. Press Enter on Plan a sprint and expect the dialog; press Escape. On `/board` repeat and expect only "Go to Planning".
9. On `/planning` right-click the head of Cart fixes (its title area). Expect a menu at the pointer with Edit, Start (dimmed), Show its tickets on the board and Copy code. Press Escape and expect focus on that card's ⋯ button. Press Tab until the chevron of Cart fixes has focus, press Shift+F10, and expect the same menu under the ⋯ button; press Escape and expect focus back on the chevron. Press the Menu key and expect the menu again. Open the Checkout polish menu and expect Edit, Show its tickets on the board and Copy code, with no Complete.
10. Pick Show its tickets on the board from the Checkout polish menu. Expect the board at `/board` showing only that sprint's tickets (PLN-0002, PLN-0003 and PLN-0004) with the sprint chip highlighted. Press the browser Back button, and expect `/planning`.
11. Click the page heading, then press Tab repeatedly, noting each focus ring. Expect, in order: Plan a sprint, the chevron of Checkout polish, Complete, its ⋯ button, one row of the Checkout polish group, the chevron of Cart fixes, Start, its ⋯ button, the chevron of Backlog, the Closed sprints toggle. Focus a row and press Down, Up, End and Home. Expect focus to move across the groups, and press Enter on a row to open its drawer. Focus a chevron and press Space, and expect its rows to hide and `aria-expanded` to read false. In DevTools check `document.querySelectorAll('h1').length` is `1`.
12. Resize the browser to 390 px wide (DevTools device toolbar, 390 by 844). Expect no sideways scroll (`document.querySelector('.dk-planning').scrollWidth === document.querySelector('.dk-planning').clientWidth` is `true`), each row on three short lines with no drag handle, the Complete and ⋯ buttons on the first line of the Checkout polish head, and the Plan a sprint dialog and the ⋯ menu rising as bottom sheets. Press Ctrl+Shift+P, type `dark` and pick "Theme: dark". Expect readable text, visible focus rings and the red asterisk in the dialog in the dark theme. Restore the window and pick "Theme: follow the system".
13. Live updates. With `/planning` open, run in the second terminal, one at a time: `/tmp/diskette sprint new "From the CLI"` (expect a new group `SPRINT-0004` within a second), `/tmp/diskette sprint edit SPRINT-0004 --name "From the CLI v2"` (expect the new name), `/tmp/diskette new "Live ticket" --points 2 --sprint SPRINT-0004` (expect a row `PLN-0008` in that group and its tally "1 ticket, 2 points"), `/tmp/diskette move PLN-0007 done` (expect `Gift wrap option` to leave the Backlog and its tally to read "1 ticket, 0 points"). Expect each with no reload.
14. Needs a second device. Stop the server with Ctrl+C and run `/tmp/diskette serve --port 7759 --http`. From a phone or another computer on the same network open the `http://<this machine's address>:7759/planning` address the server prints. Expect every sprint, its tickets and the backlog, with no Plan a sprint button, no Start, Complete or Edit, no drag handles, the ⋯ menu holding only Show its tickets on the board and Copy code, and `n` doing nothing. Press `?` and expect the list without `N`. Stop the server with Ctrl+C.
15. Cleanup: `rm -rf /tmp/planning-demo`.

---

## Phase 4: Start and Complete ask first, with an illustration

Added after the mockup review: starting a sprint is a bigger step than one press, so Start asks first, and Complete gains the same layout. The approved mockup is the Start and Complete overlays of `progress/mockup/index.html`.

### Task 4.1: The confirm dialog gains an illustration, an action icon and a subject panel

**Files:** `web/src/composables/useConfirm.js`, `web/src/components/controls/ConfirmDialog.vue`, `web/src/components/illustrations/IllustrationComplete.vue` (new, from Task-List-Clipboard-Check), `web/tests/useConfirm.test.js`.

- [x] `ask` takes three optional fields: `art` (an illustration component shown centered above the title, with the message under the title), `icon` (a component before the action label) and `subject` (`{ name, badges, text, facts, empty }`, a panel holding the name, badges, text, a three-column list of facts with an optional note under each value, and the items, or the `empty` line when there are none). Without them the dialog is unchanged.

### Task 4.2: Start and Complete ask through it

**Files:** `web/src/composables/useSprintActions.js`, `web/tests/useSprintActions.test.js`.

- [x] Start asks with `IllustrationSprints`, `IconZap`, "Start SPRINT-0003?", the commitment line and the sprint panel (dates filled as the server fills them, length counting both ends, scope as the page's tally, the tickets in code order), and sends the start only on confirm. Complete asks with `IllustrationComplete`, `IconCheckCheck` and "Complete sprint". A second press while the request waits still sends nothing.

### Testing

- [x] **Unit** · `web/tests/useConfirm.test.js`, `web/tests/useSprintActions.test.js`: the new fields reach the request; Start confirms before it writes, Cancel writes nothing, an undated sprint shows the filled dates, a future start shows "Begins in N days".
- [x] **Feature** · N/A: no server change.
- [x] **Verification** · Spec VP-6 and VP-7, driven in a headless browser against a scratch project on port 7759.

##### Manual *(covers VP-6, VP-7)*

1. In a scratch copy of this repo's tickets, run `diskette serve --port 7759` and open http://localhost:7759/planning.
2. Complete the active sprint: the dialog shows the clipboard drawing, "Complete SPRINT-0002?", the open tickets and Complete sprint. Cancel, then Complete sprint.
3. Press Start on a planned sprint: the dialog shows the runner, "Start SPRINT-0003?", the commitment line, the sprint panel and its tickets, with focus on Cancel. Cancel changes nothing; Start sprint starts it.
4. Stop the server with Ctrl+C.

## User Testing Guide

*Not yet rehearsed: a subagent drives this guide end to end before it is handed over.*
*Needs you: step 23 (a second device on the same network), or nothing if you skip the reader check.*

### Setup
1. Build the board and the binary (already run by the agent; run it again after any change): `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`. Expect no error output.
2. Make the scratch project. Never serve a real project for this check. In a terminal run:

```bash
d=/tmp/diskette; rm -rf /tmp/planning-demo && mkdir /tmp/planning-demo && cd /tmp/planning-demo && git init -q
$d init --key PLN --name "Planning demo" && $d team add lioneil --name "Demo User" && $d whoami lioneil
$d sprint new "Warm up" --goal "Set up the shop." --start 2026-10-19 --end 2026-11-01
$d new "Create the catalog" --points 3 --type task --column done --sprint SPRINT-0001
$d sprint start SPRINT-0001 && $d sprint complete SPRINT-0001
$d sprint new "Checkout polish" --goal "Ship the checkout flow." --start $(date +%F) --end $(date -d '+13 days' +%F)
$d sprint new "Cart fixes"
$d new "Pay with a saved card" --points 5 --type feature --assignee lioneil --sprint SPRINT-0002
$d new "Fix the total rounding" --points 3 --type bug --priority High --column in-progress --sprint SPRINT-0002
$d new "Address form hints" --points 2 --type task --column done --sprint SPRINT-0002
$d new "Empty cart message" --points 1 --type task --sprint SPRINT-0003
$d new "Wishlist page" --type feature
$d new "Gift wrap option" --points 3 --type feature
$d sprint start SPRINT-0002
```

3. In the same terminal, still in `/tmp/planning-demo`, run `/tmp/diskette serve --port 7759` and leave it running in the foreground. Open a second terminal for the CLI commands below and always run them from `/tmp/planning-demo`. Open http://127.0.0.1:7759/board in a browser.
4. Only you can do this: step 23 needs a second device on the same network.

### Walkthrough *(covers VP-1 to VP-11)*
1. In the sidebar's Views, click Planning. Expect the address `/planning`, Planning as the current entry, Board no longer current, and no Sprints entry under Later.
2. Read the page. Expect, in order, the groups Checkout polish (`SPRINT-0002`, Active, a range from today to 13 days later, "3 tickets, 10 points", the goal "Ship the checkout flow.", "2 of 10 points done", "13 days left"), Cart fixes (`SPRINT-0003`, Planned, "No dates", "1 ticket, 1 point"), Backlog ("2 tickets, 3 points", no bar) and a collapsed "CLOSED SPRINTS 1".
3. Open the Closed sprints toggle and the Warm up chevron. Expect `SPRINT-0001`, Closed, "1 ticket, 3 points", "3 of 3 points done" and the row `PLN-0001`. Collapse Cart fixes with its chevron and reload the page. Expect Cart fixes collapsed and Closed sprints open.
4. Click the row `PLN-0003`. Expect the drawer over the page at `/planning/PLN-0003`. Press Escape. Expect `/planning` and the ring on that row.
5. Press `n`. Expect the Plan a sprint dialog with focus in Name and a red asterisk after the Name label. Click Save. Expect "A sprint needs a name". Fill Name `Release prep`, Start December 1 2026, End December 14 2026, Goal `Tag and ship 1.0.`, press Enter in Name. Expect a toast "Planned SPRINT-0004", the new group after Cart fixes and focus on its chevron.
6. Open Edit from the ⋯ menu of Cart fixes. In the second terminal run `/tmp/diskette sprint edit SPRINT-0003 --name "Cart fixes v2"`. Type `Fewer cart bugs.` in Goal and Save. Expect the notice "SPRINT-0003 changed since you started editing". Click Take theirs, type the goal again and Save. Expect a toast "Saved SPRINT-0003" and the card named `Cart fixes v2`.
7. Look at Start on Release prep. Expect it dimmed with the tooltip "Complete SPRINT-0002 first", and a press changes nothing.
8. Click Complete on Checkout polish. Expect a dialog listing `PLN-0002 Pay with a saved card 5 pts` and `PLN-0003 Fix the total rounding 3 pts` and "Move 2 open tickets (8 points) to SPRINT-0003 Cart fixes v2". Click Cancel and check `/tmp/diskette sprint list` still shows SPRINT-0002 active. Click Complete and Complete again. Expect "Completed SPRINT-0002: 2 points done, 2 tickets moved to SPRINT-0003", "CLOSED SPRINTS 2" and focus on the Cart fixes v2 chevron.
9. Click Start on Cart fixes v2. Expect "Started SPRINT-0003, 9 points committed" and the group at the top.
10. In the second terminal run `/tmp/diskette move PLN-0002 done && /tmp/diskette move PLN-0003 done && /tmp/diskette move PLN-0005 done`. Expect the rows to change to Done within a second. Click Complete. Expect "Every ticket is done." Click Complete. Expect "Completed SPRINT-0003: 9 points done, no tickets moved".
11. Click Start on Release prep and expect "Started SPRINT-0004, 0 points committed". In the second terminal run `/tmp/diskette new "Late bug" --type bug --sprint SPRINT-0004`. Click Complete on Release prep. Expect "Move 1 open ticket (0 points) to the backlog". Click Complete. Expect the row `PLN-0008` in the Backlog and focus on the Backlog chevron.
12. Press `g` then `b`. Expect the board. Press `g` then `p`. Expect Planning. Press `g` then `s`. Expect nothing.
13. Press `?`. Expect the groups Go to and On the Planning page. Press Escape. Press Ctrl+Shift+P, type `plan` and expect "Go to Planning" and "Plan a sprint". Press Escape.
14. Right-click the head of any sprint. Expect the menu at the pointer. Press Escape. Focus its chevron, press Shift+F10, expect the menu, press Escape. Pick Show its tickets on the board from a sprint's ⋯ menu. Expect `/board` filtered to that sprint, and the browser's Back button returning to `/planning`.
15. In the second terminal run `/tmp/diskette sprint new "From the CLI"`. Expect a new group within a second with no reload. Run `/tmp/diskette new "Live ticket" --points 2 --sprint SPRINT-0005`. Expect its row and the group's tally "1 ticket, 2 points".
16. Press Tab through the page from the heading. Expect Plan a sprint, then each head's chevron, buttons and ⋯ in page order, the rows as one stop, then the Closed sprints toggle. Use Down, Up, Home and End in the rows and Enter to open a ticket.
17. Resize the window to 390 px wide. Expect no sideways scroll, rows on three short lines, no drag handle, the buttons on the head's first line, and the dialog and menus as bottom sheets. Switch to the dark theme from the command palette and expect readable text and focus rings. Restore the window.
18. Press `c` on the board and expect the New ticket dialog with a red asterisk after Title. In DevTools run `[...document.querySelectorAll('.dialog .input, .dialog-foot .btn')].map(e => Math.round(e.getBoundingClientRect().height))` and expect every value `41`. Press Escape.
19. Stop the server with Ctrl+C. Make an empty project: `d=/tmp/diskette; rm -rf /tmp/planning-empty && mkdir /tmp/planning-empty && cd /tmp/planning-empty && git init -q && $d init --key EMP --name "Empty" && $d team add lioneil --name "Demo User" && $d whoami lioneil`, run `/tmp/diskette serve --port 7759` and open http://127.0.0.1:7759/planning. Expect a drawing, "No sprints yet.", a Plan a sprint button and no Backlog group. Stop the server.
20. Make a closed-only project: `d=/tmp/diskette; rm -rf /tmp/planning-closed && mkdir /tmp/planning-closed && cd /tmp/planning-closed && git init -q && $d init --key CLS --name "Closed only" && $d team add lioneil --name "Demo User" && $d whoami lioneil && $d sprint new "Only one" --start 2026-10-19 --end 2026-11-01 && $d new "Shipped" --column done --sprint SPRINT-0001 && $d sprint start SPRINT-0001 && $d sprint complete SPRINT-0001 && $d new "Waiting"`, run `/tmp/diskette serve --port 7759` and open the Planning page. Expect the Backlog heading with "Plan a sprint to move tickets into it." and the Closed sprints toggle with 1. Stop the server.
21. In `/tmp/planning-demo` run `/tmp/diskette serve --port 7759` again and open the Planning page. In DevTools Network, block the request URL containing `sprints`, reload, and expect the error state: a drawing, "Cannot load the sprints." and Retry. Unblock it and click Retry. Expect the groups. Throttle the network to Slow 4G, reload, and expect skeleton cards first.
22. Stop the server with Ctrl+C.
23. Needs you: from a phone or another computer on the same network, check the reader view. On the serving machine run `cd /tmp/planning-demo && /tmp/diskette serve --port 7759 --http`, note the network address it prints, and open `http://<that address>:7759/planning` on the other device. Expect every sprint, its tickets and the backlog, with no Plan a sprint, Start, Complete or Edit, no drag handles, a ⋯ menu holding only Show its tickets on the board and Copy code, and `n` doing nothing. Press `?` and expect the list without `N`. Press Ctrl+C on the serving machine.

### Cleanup
1. Stop any running server with Ctrl+C.
2. Remove the scratch projects: `rm -rf /tmp/planning-demo /tmp/planning-empty /tmp/planning-closed`.
3. Remove the binary: `rm -f /tmp/diskette`.
