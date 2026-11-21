# Remove the Columns section from the sidebar

**Goal:** The sidebar stops showing the Columns label and its column rows; the section's markup moves into `SidebarColumns.vue`, which nothing mounts until DEV-0092 decides its future.

**Architecture:** A cut and paste of one template block and its reads into a new component in the same feature folder (`web/src/components/sidebar/`), with its class renamed after the new component. `Sidebar.vue` keeps `total` for the Board row's count and drops every import and read the move orphans. The two tooltip tests move with the markup; `Sidebar.test.js` gains tests that the section is gone and that the Board row still counts tickets.

**Tech stack:** Vue 3.5 `<script setup>`, Vitest with happy-dom, ESLint with the repo's rules in `web/eslint/rules/`, Stylelint, vue-tsc.

## Global constraints

- Branch: `chore/DEV-0184-remove-sidebar-columns`, already made from `origin/main` at `da34606`.
- Commits: Conventional Commits subject only, no body unless the diff cannot show the reason, no trailer and no attribution of any kind. Commit subjects and source never name a ticket code, a task or a plan.
- No new class, lint suppression or rule exception to make lint pass. If keeping `SidebarColumns.vue` unmounted fails a lint rule, delete the section outright instead (the ticket allows either) and say so in the report.
- Visible change approved by the user: the Columns label and its rows leave the sidebar, at 1440 px and in the 390 px sheet. Any other visible difference in the sidebar is a regression.
- `web/src/composables/useColumnNavigation.js` and `web/tests/useColumnNavigation.test.js` are not changed.
- No em dash or en dash anywhere, comments included.

## Code grounding

- Create: `web/src/components/sidebar/SidebarColumns.vue`: the sidebar's Columns section, the "Columns" label over one row per shown column, each row isolating its column or showing every column again. Mounted nowhere.
  - Props: none. It takes nothing from a parent; every value comes from composables, as the section does in `Sidebar.vue` today.
  - Reuse: the template block in `web/src/components/sidebar/Sidebar.vue` from `<SectionLabel class="sidebar-section-label">Columns</SectionLabel>` to the closing `</Flex>` of `<Flex tag="nav" ... aria-label="Columns">`, moved as is. Reads `columns`, `countOf`, `isolated`, `isOpeningAll`, `goTo` from `useColumnNavigation()` (`web/src/composables/useColumnNavigation.js`) and `columnDot`, `columnTitle` from `useBoard()` (`web/src/composables/useBoard.js`), the same reads `Sidebar.vue` makes today.
  - Tier and composition: a feature component in `components/sidebar/`, built from `Flex` (`components/containers/`), `SectionLabel` (`components/display/`), `StatusDot` (`components/feedback/`) and `NavRow` (`components/sidebar/`). Its one root is `<Flex direction="column" gap="x-small">` holding the label and the nav, so the label sits x-small above the rows as it does inside the sidebar's column `Flex` today. The root takes no class.
  - Classes: `sidebar-columns-section-label` (padding `16px 10px 4px`, the values of `.sidebar-section-label`) and `sidebar-columns-status-dot` (margin `0 4px`, the values of `.sidebar-status-dot`), both in its scoped style. A search for `sidebar-columns` in `web/src` and `web/tests` found nothing, so `local/no-shared-class` gives these names to the new component.
  - Events and docs: no emits and no props. A JSDoc block over the composable calls says what the component draws and that nothing mounts it, as the block over `defineProps` in `NavRow.vue` describes that component.
  - Tests: new `web/tests/SidebarColumns.test.js`, peripheral (UI wiring).
  - Layers: web board only. The server, API, CLI and MCP have no sidebar.
- Modify: `web/src/components/sidebar/Sidebar.vue`: remove the Columns `SectionLabel` and its `Flex tag="nav" aria-label="Columns"` block; change the destructure of `useColumnNavigation()` to `const { total } = useColumnNavigation();`; remove the `useBoard` import and its `const { columnDot, columnTitle } = useBoard();` line; remove the `StatusDot` import; remove the `.sidebar-status-dot` rule. `SectionLabel`, `NavRow`, `Flex` and `.sidebar-section-label` stay, used by the Coming Soon™ section.
  - Reuse: `total` from `useColumnNavigation()` keeps the Board row's `:count="total"`, unchanged.
  - Classes: one removed (`sidebar-status-dot`), none added.
  - Shared defaults: none changes.
  - Tests: `web/tests/Sidebar.test.js`, rewritten.
  - Layers: web board only.
- Modify: `web/tests/Sidebar.test.js`: the two Columns tooltip tests leave; two tests take their place: the sidebar draws no Columns section, and the Board row counts the board's tickets.
- Create: `web/tests/SidebarColumns.test.js`: the two tooltip tests, mounting `SidebarColumns.vue`.

Confidence notes:

- The lint outcome of an unmounted component is unchecked. A read of every rule in `web/eslint/rules/` found none that looks for a component no file imports (`folder-structure.js` checks the path, `class-name-prefix.js` and `no-shared-class.js` check the class names, `no-littering.js` checks the script). `npm run lint` in Task 1 settles it; on a failure, the Global constraints say what to do.
- Two done specs describe the removed rows: DEV-0149's AC-5 (the sidebar's column counts leave epics out) and DEV-0052's "Columns in the sidebar" decision. They record done work; this ticket supersedes them and they stay as written.
- DEV-0092's ticket still lists the sidebar removal as its AC-1. Its scope is its own; this plan does not edit it.

## Phase 1: The sidebar without its Columns section

One slice: the section moves to its own component, the sidebar drops it, and the suite, the lint and the build prove both.

### Task 1: Move the section into SidebarColumns.vue

**Kind:** peripheral (markup moved between components, no logic changes)
**Breaking cases:** on the Planning page the Todo row's title must still read "Show only Todo" while Todo is the isolated column (targets a lost `isOpeningAll` read, which would offer "Show every column" off the board). Nothing mounts the component, so its styles have no page to be checked on; the lint run in Step 5 checks its class names.

**Files:**

- Create: `web/src/components/sidebar/SidebarColumns.vue`
- Create: `web/tests/SidebarColumns.test.js`

**Interfaces:**

- Consumes: `useColumnNavigation(): { columns: ComputedRef<Column[]>, total: ComputedRef<number>, countOf: (name: string) => number, isolated: (name: string) => boolean, isOpeningAll: (name: string) => boolean, goTo: (name: string) => Promise<void> }` from `web/src/composables/useColumnNavigation.js`; `useBoard(): { columnDot: (name: string) => string, columnTitle: (name: string) => string, ... }` from `web/src/composables/useBoard.js`.
- Produces: the default export of `web/src/components/sidebar/SidebarColumns.vue`, a component with no props and no emits.

- [x] **Step 1: Write the test.** Create `web/tests/SidebarColumns.test.js` from `web/tests/Sidebar.test.js` as it is on the branch: the same `// @vitest-environment happy-dom` line, the same `vue-router` mock (`useRoute` returns the hoisted reactive `route`, `useRouter` returns `{ push: () => {} }`, `RouterLink` renders `null`), the same `mount(path)` that clears `localStorage`, sets `useMeta().meta.value = { dir: '/w', columns: [{ name: 'todo' }, { name: 'done' }] }` and calls `useBoardView().isolateColumn('todo')`, except that it imports `@/components/sidebar/SidebarColumns.vue` and renders that. Keep the `todoTitle` helper that reads `nav[aria-label="Columns"] a` and its `title`. The `describe` is `'SidebarColumns tooltip'` with the two cases:

  ```
  it('offers to show every column on the board')            mount('/board')    -> todoTitle() is 'Show every column'
  it('offers to show only the column on the Planning page') mount('/planning') -> todoTitle() is 'Show only Todo'
  ```

  The comment over `mount` reads `// Mounts the Columns section with the Todo lane isolated, on the given path.`

- [x] **Step 2: Run it, watch it fail.**

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/SidebarColumns.test.js
  ```

  Expect a failure to resolve `@/components/sidebar/SidebarColumns.vue`. That is a missing-file error, so the test's power to fail is shown in Step 4.

- [x] **Step 3: Implement.** Create `web/src/components/sidebar/SidebarColumns.vue`. Script: import `Flex`, `SectionLabel`, `StatusDot`, `NavRow`, `useBoard` and `useColumnNavigation` from the same paths `Sidebar.vue` uses; `const { columnDot, columnTitle } = useBoard();` and `const { columns, countOf, isolated, isOpeningAll, goTo } = useColumnNavigation();`, with a JSDoc block above them: `The sidebar's Columns section: a label over one row per column the board shows, with its ticket count. A row collapses every other lane so its column stands alone. On the board, a row whose column already stands alone opens every lane again.` Template: one root `<Flex direction="column" gap="x-small">` holding the `SectionLabel` (class `sidebar-columns-section-label`) and the `Flex tag="nav" direction="column" gap="x-small" aria-label="Columns"` block moved verbatim from `Sidebar.vue`, with the `StatusDot` class renamed to `sidebar-columns-status-dot`. Scoped style:

  ```
  .sidebar-columns-section-label { padding: 16px 10px 4px; }
  .sidebar-columns-status-dot { margin: 0 4px; }
  ```

- [x] **Step 4: Run it, watch it pass, then show it can fail.** Run the Step 2 command and expect 2 passed. Then in `SidebarColumns.vue` swap the two strings of the row's `:title` ternary, run again and expect both tests to fail on their `toBe`, and restore the line. Run once more and expect 2 passed. Record the failing run in the report.
- [x] **Step 5: Lint the new component.**

  ```
  cd /storage/development/lioneil/diskette/web
  npx eslint src/components/sidebar/SidebarColumns.vue tests/SidebarColumns.test.js --max-warnings 0
  npx stylelint src/components/sidebar/SidebarColumns.vue
  ```

  Expect no output from either. If a rule reports the component because nothing mounts it, stop the task, delete `SidebarColumns.vue` and `SidebarColumns.test.js`, and carry on with Task 2 alone; the report names the rule and its message.
- [x] **Step 6: Commit.** `refactor(web): move the sidebar's Columns section into its own component`

### Task 2: Take the section out of Sidebar.vue

**Kind:** peripheral (template and imports)
**Breaking cases:** the Board row must still show the board's count of 3 for three tickets spread over two columns (targets `total` dropped from the destructure along with the other reads); the sidebar must draw no `nav[aria-label="Columns"]` on the Planning page as well as the board (targets a section left behind a `view` condition).

**Files:**

- Modify: `web/src/components/sidebar/Sidebar.vue`
- Modify: `web/tests/Sidebar.test.js`

**Interfaces:**

- Consumes: `useColumnNavigation(): { total: ComputedRef<number>, ... }` from `web/src/composables/useColumnNavigation.js`; `useBoard(): { tickets: Ref<Ticket[]>, ... }` from `web/src/composables/useBoard.js`, used only by the test to seed tickets.
- Produces: nothing new.

- [x] **Step 1: Rewrite the test.** In `web/tests/Sidebar.test.js`:
  - The `vue-router` mock's `RouterLink` renders an anchor with its default slot, so the Board row and its count are in the DOM. The factory becomes async to get `h`:

    ```
    vi.mock('vue-router', async () => {
      const { h } = await import('vue');
      return {
        useRoute: () => route,
        useRouter: () => ({ push: () => {} }),
        RouterLink: {
          props: ['to'],
          render() {
            return h('a', { href: this.to }, this.$slots.default?.());
          },
        },
      };
    });
    ```

  - `mount(path)` keeps its reset, `localStorage.clear()`, `route.path = path` and `useMeta().meta.value = { dir: '/w', columns: [{ name: 'todo' }, { name: 'done' }] }`, drops the `useBoardView().isolateColumn('todo')` call, and seeds three tickets before mounting:

    ```
    const { useBoard } = await import('@/composables/useBoard.js');
    useBoard().tickets.value = [
      { code: 'ABC-0001', column: 'todo', type: 'task' },
      { code: 'ABC-0002', column: 'todo', type: 'bug' },
      { code: 'ABC-0003', column: 'done', type: 'feature' },
      { code: 'ABC-0004', column: 'done', type: 'epic' },
    ];
    ```

    Its comment reads `// Mounts the sidebar with three tickets and an epic in two columns, on the given path.` The epic is there because the board hides epics by default, so a Board row bound to the raw ticket count would read 4.
  - The `todoTitle` helper and the two tooltip tests leave. The `describe` is `'Sidebar'` with three cases:

    ```
    it('draws no Columns section on the board')         mount('/board')    -> root.querySelector('nav[aria-label="Columns"]') is null, and root.textContent does not contain 'Columns'
    it('draws no Columns section on the Planning page') mount('/planning') -> the same two assertions
    it('counts the board tickets on the Board row')     mount('/board')    -> root.querySelector('a[href="/board"] .nav-row-count')?.textContent is '3'
    ```

- [x] **Step 2: Run it, watch it fail.**

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/Sidebar.test.js
  ```

  Expect the two "draws no Columns section" tests to fail on the `toBeNull` assertion, and the count test to pass. Record the failure lines as `Failure seen:` in the report.
- [x] **Step 3: Implement.** In `web/src/components/sidebar/Sidebar.vue`: delete the `<SectionLabel class="sidebar-section-label">Columns</SectionLabel>` line and the `<Flex tag="nav" direction="column" gap="x-small" aria-label="Columns">` block under it; change `const { columns, total, countOf, isolated, isOpeningAll, goTo } = useColumnNavigation();` to `const { total } = useColumnNavigation();`; delete `const { columnDot, columnTitle } = useBoard();`, `import { useBoard } from '@/composables/useBoard.js';` and `import StatusDot from '@/components/feedback/StatusDot.vue';`; delete the `.sidebar-status-dot { margin: 0 4px; }` rule. Leave everything else as it is.
- [x] **Step 4: Run it, watch it pass, then show the count test can fail.** Run the Step 2 command and expect 3 passed. Then remove `:count="total"` from the Board `NavRow`, run again and expect the count test to fail, and restore the attribute. Run once more and expect 3 passed. Record the failing run in the report.
- [x] **Step 5: Run the full checks.**

  ```
  cd /storage/development/lioneil/diskette/web
  npm test
  npm run lint
  npm run lint:rules
  npm run build
  ```

  Expect each to exit 0, with no failed test and no lint output.
- [x] **Step 6: Commit.** `feat(web): remove the Columns section from the sidebar`

### Testing

- [x] **Unit** · `web/tests/SidebarColumns.test.js`: Todo isolated on the board offers "Show every column"; on the Planning page it offers "Show only Todo". `web/tests/Sidebar.test.js`: no `nav[aria-label="Columns"]` and no "Columns" text on `/board` and `/planning`; the Board row's count reads 3 for three tickets and an epic in two columns.
- [x] **Feature** · N/A: the web board has no feature or end-to-end suite; the User Testing Guide drives the sidebar in a real browser.
- [x] **Verification** · The ticket's Done when: the sidebar shows no Columns label or rows at 1440 px and in the 390 px sheet and the Board row shows its count (User Testing Guide steps 1 to 6); `SidebarColumns.vue` holds the section, nothing mounts it, and its test passes (`grep -rln "SidebarColumns" web/src` prints nothing, and `npx vitest run tests/SidebarColumns.test.js` passes); `npm test`, `npm run lint`, `npm run lint:rules` and `npm run build` pass in `web/` (Task 2 Step 5).
  - Sidebar at 1440 px and in the 390 px sheet: pass (guide steps 1 to 6 driven in headless Chrome 157 on 2026-11-21; no Columns label or rows, Board reads 3, no sideways scroll at 390 px).
  - `SidebarColumns.vue` unmounted and tested: pass (`grep -rln SidebarColumns web/src` printed nothing; its 2 tests pass).
  - Checks: pass (`npm test` 177 files and 1807 tests; `npm run lint`, `npm run lint:rules` 247 pass and `npm run build` exit 0).

##### Manual

N/A: the User Testing Guide below is this phase's browser check, and the Done when has no other slice.

## User Testing Guide

*Rehearsed 2026-11-21: driven once in headless Chrome 157, 1 step's wording corrected from what the drive showed; no step broke.*
*Needs you: nothing.*

### Setup

1. Build the branch with the web:

   ```
   cd /storage/development/lioneil/diskette
   make build
   ```

2. Make a scratch project (never the source repo):

   ```
   rm -rf /tmp/sidebar-columns-guide
   mkdir /tmp/sidebar-columns-guide
   cd /tmp/sidebar-columns-guide
   git init -q
   D=/storage/development/lioneil/diskette/diskette
   $D init --key ABC --name Sidebar
   $D new "Cart totals" --type feature
   $D new "Coupon rounding off by one cent" --type bug
   $D new "Bump the Go toolchain" --type task
   ```

3. Run the board in the foreground (Ctrl+C stops it):

   ```
   $D serve --port 7799
   ```

### Walkthrough

1. Open http://127.0.0.1:7799/board in Chrome at a window 1440 px wide.
2. Expect the sidebar to show, from the top: Board with the count 3, Planning, the Coming Soon™ label over Reports, Wiki and Chat, and the identity button at the foot. No Columns label and no column rows.
3. Click Planning. Expect the same sidebar, with Planning marked as the current page and still no Columns section.
4. Click the identity button at the foot of the sidebar (in this scratch project it reads "No identity set") to open Settings, choose Dark under Theme, and close Settings. Expect the same rows, with nothing out of place.
5. Narrow the window to 390 px wide (DevTools device toolbar) and open the sidebar sheet with the "Toggle sidebar" button at the left of the page header. Expect the sheet to show Board with its count, Planning and the Coming Soon™ rows, no Columns section, and no sideways page scroll.
6. Tap Board in the sheet. Expect the sheet to close and the board to show its lanes.

### Cleanup

1. Stop the server with Ctrl+C.
2. Remove the scratch project:

   ```
   rm -rf /tmp/sidebar-columns-guide
   ```
