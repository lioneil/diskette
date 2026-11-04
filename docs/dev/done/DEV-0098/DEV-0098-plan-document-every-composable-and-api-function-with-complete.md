# Document every composable and API function with complete JSDoc

Ticket: DEV-0098. Spec: `DEV-0098-spec-document-every-composable-and-api-function-with-complete.md` beside this file. Branch: `feature/DEV-0098-composable-api-jsdoc`, cut from `feature/DEV-0112-page-and-composable-names` at `b2feaa0` (in review as PR #22), worktree `/storage/development/lioneil/diskette-DEV-0098`.

## Code grounding

- Modify: `web/src/api/client.js`, `events.js`, `files.js`, `meta.js`, `sprints.js`, `tickets.js`: a complete block on every export, and the `@typedef`s of the server's JSON shapes.
- Read only: `internal/api/api.go`: the Go structs the typedefs mirror. `internal/httpserver/`: what each route answers, for each `api/` function's `@returns`.
- Modify: `web/src/directives/autofocus.js`: a complete block on its two exports.
- Modify: the 34 composables with form reports (listed in Task 2).
- Modify: the 71 composables with no block on their export (listed in Tasks 3 and 4).
- Modify: the 17 `@typedef Props` components and `web/src/components/shells/SprintChip.vue` (listed in Task 5).
- Modify: `web/eslint-suppressions.json`: pruned after each task.
- Mirror: `web/src/composables/usePlanningFilter.js:10-23` for a composable's `@returns` (inline object type, one member per key, a description naming each), and `docs/wiki/coding/vue/jsdoc.md` "Document each prop on its key" for the components.

## Global Constraints

- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/jsdoc.md` and `docs/wiki/coding/vue/jsdoc.md` before editing.
- Only comments change. No code, test, import or runtime declaration changes; a failing test is a bug in the change.
- Block form: a description sentence that starts with a verb and ends with a period, one blank ` *` line, then the tags with no blank line between them. `@param {type} name - Description.` always has the hyphen. An optional parameter is `[name]`, never `[name=value]`; its default stays in the signature and the description says it ("0 when omitted"). No `@async`, no `@default`. Types are lowercase `object`, `string[]`, call signatures such as `(code: string) => void`, never `Object` or `Function`.
- A `//` comment above an export becomes that export's block: its sentences move into the description, reworded only to start with a verb, and the `//` lines are deleted.
- Existing JSDoc descriptions keep their wording. Private (not exported) helpers get no new block. `ref(null)` and `ref([])` declarations get no `@type`.
- API shapes are named through `import('@/api/tickets.js').Ticket`, `import('@/api/sprints.js').Sprint`, `import('@/api/meta.js').Meta` and so on. A shape only one composable builds stays inline in its block.
- Types stay true to what the code does. A precise type that makes `npm run lint:types` report a new error at an untyped call site stays, and the error is recorded with its file, line and the type that exposed it, for DEV-0099 (the user's choice on 2026-11-04, after Task 3 took the count from 222 to 228). A type that is plainly wrong is corrected. The code does not change.
- Never run `npm run format` or `eslint --fix` on the tree: `eslint --fix` rewrites suppressed reports in other rules. Format touched files with `npx prettier --write <files>`.
- `eslint.config.js` does not change.
- Run everything from `/storage/development/lioneil/diskette-DEV-0098/web`.
- Commit messages: Conventional Commits subject only, no trailer of any kind (no `Co-Authored-By`, no `Generated with`, no session URL). Commits describe the code and never name a ticket code, a phase or a task. No em or en dashes anywhere, comments included.

## Phase 1: Complete JSDoc

### Task 1: Baseline, the API typedefs and the API blocks

**Files:** `web/src/api/{client,events,files,meta,sprints,tickets}.js`, `web/src/directives/autofocus.js`, `web/eslint-suppressions.json`.

**Interfaces:** the exports today, from `web/src/api/`:
- `request(url, init)`, `json(url)`, `send(method, url, body, keepalive = false)` in `client.js`
- `openEvents(onEvent, onOpen, onError)` in `events.js`, returning the `EventSource`
- `getFile(path)` in `files.js`, resolving to the file's text
- `getMeta()` in `meta.js`
- `listSprints()`, `createSprint(fields)`, `editSprint(code, fields, expectedHash)`, `startSprint(code)`, `completeSprint(code)` in `sprints.js`
- `listTickets(q, all)`, `getTicket(code)`, `createTicket(fields)`, `editTicket(code, fields, expectedHash, keepalive)`, `moveTicket(code, column, position, keepalive)`, `linkTicket(code, kind, target)`, `unlinkTicket(code, kind, target)`, `addDocument(code, kind)`, `archiveTicket(code)`, `deleteTicket(code)` in `tickets.js`

- [x] **Step 1:** Record the baseline before any edit: `npx vitest run 2>&1 | grep -E 'Test Files|Tests '` (expect 69 files, 652 tests), and `npm run lint:types 2>&1 | grep -c 'error TS'`. Write both numbers into the progress note; every later step compares against them.
- [x] **Step 2:** Add the typedefs, each with a description from the Go doc comment in `internal/api/api.go` and one `@property` per JSON field, `[name]` for an `omitempty` or pointer field:
  - `src/api/tickets.js`: `Ticket` (`code`, `column`, `title`, `type`, `priority`, `[assignee]`, `[reporter]`, `labels: string[]`, `[points]: number`, `[due]`, `[parent]`, `[sprint]`, `[order]: number`, `[rank]: number`, `[created]`, `[updated]`, `[resolved]`, `path`, `hash`, `[body]`, `[comment_count]: number`, `[doc_count]: number`), `Link` (`kind`, `code`, `[title]`), `Comment` (`id`, `author`, `created`, `[reply_to]`, `path`, `body`), `DocFile` (`kind`, `path`), and `Detail` as `Ticket & { links: Link[], docs: DocFile[], comments: Comment[] }`.
  - `src/api/sprints.js`: `SprintEntry` (`code`, `[points]: number`, `[at]`, `[to]`) and `Sprint` (`code`, `name`, `state`, `[start]`, `[end]`, `[closed]`, `[goal]`, `committed`, `added`, `removed`, `completed`, `moved` as `SprintEntry[]`, `done_points: number`, `scope_points: number`, `path`, `hash`, `[body]`, `[tickets]: Ticket[]` through `import('@/api/tickets.js').Ticket`).
  - `src/api/meta.js`: `Member` (`handle`, `name`, `[email]`, `[kind]`), `Me` as `Member & { source: string }`, `Column` (`name`, `resolved: boolean`, `hidden: boolean`), and `Meta` (`name`, `key`, `dir`, `columns: Column[]`, `team: Member[]`, `me: Me | null`, `doc_kinds: string[]`, `can_write: boolean`).
  - `src/api/events.js`: `Event` (`kind`, `code`, `hash`).
  - `src/api/client.js`: `ApiError` as `Error & { hint: string, code: string, status?: number, hash?: string, content?: string, offline?: boolean }`, matching what `fail` and `request` build at `client.js:4-29`.
  Before writing each, read the struct again: the field list above is from `api.go` at `b2feaa0`, and the file wins if they differ.
- [x] **Step 3:** Give every export in `src/api/` and `src/directives/autofocus.js` a complete block. For each `api/` function, read its route's handler in `internal/httpserver/` (grep the route path, such as `"/api/v1/tickets/{code}/move"`) to learn what it answers, and write `@returns {Promise<...>}` with that shape: `Ticket`, `Detail`, `Sprint`, `Sprint[]`, `Meta`, `Ticket[]`, or `null` for a 204. Each block that can reject says `@throws {ApiError}` with the reason. The `fields` parameters are inline object types listing the keys the existing `//` comments name. Turn each `//` comment above an export into its block.
- [x] **Step 4:** `npx prettier --write` the changed files. Count the JSDoc reports with suppressions ignored:

  ```sh
  E=$(mktemp) && echo '{}' > $E && npx eslint src --suppressions-location $E --format json | node -e "const r=JSON.parse(require('fs').readFileSync(0));const c={};for(const f of r)for(const m of f.messages)if(m.ruleId&&m.ruleId.startsWith('jsdoc/')&&/src\/(api|directives)\//.test(f.filePath)){c[m.ruleId]=(c[m.ruleId]||0)+1}console.log(c)"
  ```

  Expect `{}`.
- [x] **Step 5:** `npm run lint:types 2>&1 | grep -c 'error TS'` is at most the Step 1 baseline. `npx eslint --prune-suppressions`, then `git diff eslint-suppressions.json` shows only removals. `npm run lint` and `npx vitest run` exit 0.
- [x] **Step 6:** Commit: `docs(web): type the API responses and document the API functions`.

### Task 2: Fix the form of the existing blocks

**Files:** `web/src/composables/` `useContextMenu`, `useCurrentView`, `useDoneLane`, `useDoneWindow`, `useDrawerShortcuts`, `useDropMenu`, `useKeySequence`, `usePlanning`, `usePlanningCollapse`, `usePlanningDrag`, `usePlanningFilter`, `usePlanningFocus`, `usePlanningGroups`, `usePlanningMotion`, `usePlanningNavigation`, `usePlanningRanks`, `usePlanningRowMenu`, `usePlanningRowMoves`, `usePlanningRows`, `usePlanningSortable`, `useSearchInput`, `useSprintActions`, `useSprintChip`, `useSprintDays`, `useSprintDetails`, `useSprintDialog`, `useSprintFilter`, `useSprintGroup`, `useSprintMenu`, `useSprintWrites`, `useSprints`, `useTicketMatch`, `useTicketRemoval`, `useToast` (each `.js`), and `web/eslint-suppressions.json`.

- [x] **Step 1:** List the reports to fix, by file and line:

  ```sh
  E=$(mktemp) && echo '{}' > $E && npx eslint src/composables --suppressions-location $E --format json | node -e "const r=JSON.parse(require('fs').readFileSync(0));const rules=['jsdoc/tag-lines','jsdoc/require-hyphen-before-param-description','jsdoc/reject-function-type','jsdoc/no-defaults'];for(const f of r)for(const m of f.messages)if(rules.includes(m.ruleId))console.log(f.filePath.split('web/')[1]+':'+m.line,m.ruleId)"
  ```

  Expect 79 lines: 64 `tag-lines`, 5 hyphen, 6 `reject-function-type`, 4 `no-defaults`.
- [x] **Step 2:** Fix each by hand, changing only the reported tag lines:
  - `tag-lines`: one blank ` *` line between the description and the first tag, and none between tags. A `@returns` description that wraps onto ` *   ` continuation lines is one tag, not a blank line.
  - hyphen: `@param {T} name Description.` becomes `@param {T} name - Description.`
  - `reject-function-type`: `Function` becomes the call signature the code uses. Read each call site: `useContextMenu.js`, `useDrawerShortcuts.js` (`drawer.documents`'s `toggle` and `close`) and `usePlanningRowMenu.js`.
  - `no-defaults`: `[name=value]` becomes `[name]`, with "value when omitted" appended to its description.
- [x] **Step 3:** `npx prettier --write` the changed files. Step 1's command prints nothing. `npm run lint:types 2>&1 | grep -c 'error TS'` is at most the Task 1 baseline.
- [x] **Step 4:** `npx eslint --prune-suppressions`; `git diff eslint-suppressions.json` shows only removals, and `grep -cE '"jsdoc/(tag-lines|no-defaults|reject-function-type|require-hyphen-before-param-description)"' eslint-suppressions.json` prints 1 (the `RadioGroup.vue` `tag-lines` entry, which Task 5 clears). `npm run lint` and `npx vitest run` exit 0.
- [x] **Step 5:** Commit: `docs(web): space and type the composable JSDoc tags as the guide asks`.

### Task 3: Document the composables from useAddDocumentModal to useFormat

**Files:** `web/src/composables/` `useAddDocumentModal`, `useAnnounce`, `useAvatar`, `useBoard`, `useBoardFilters`, `useBoardLoad`, `useBoardScroll`, `useBoardSort`, `useBoardView`, `useBodyEditor`, `useBootstrap`, `useCardMoveKeys`, `useCaretTo`, `useClipboard`, `useColumnNavigation`, `useCommandPalette`, `useCommandPaletteQuery`, `useCommands`, `useCommentThreads`, `useConfirmDialog`, `useCopyFeedback`, `useCoverFocus`, `useDebounce`, `useDocumentTitle`, `useDropMenu`, `useDropPosition`, `useEditGuard`, `useEditorKit`, `useEditSession`, `useEscapeClose`, `useFieldMenus`, `useFilterMenu`, `useFilterQuery`, `useFilterUrl`, `useFocusTrap`, `useFormat` (36 files, each `.js`), and `web/eslint-suppressions.json`.

- [x] **Step 1:** For each file, write the exported composable's block above its `export const`:
  - The description: what the composable provides, starting with a verb ("Tracks", "Loads", "Provides"). The `//` comment above the export today is its source; delete the `//` lines.
  - One `@param` per parameter, with destructured options documented as `@param {object} options - ...` followed by `@param {T} options.key - ...` for each key, the form `useDrawerShortcuts.js:9-26` uses.
  - `@returns` as an inline object type with one member per returned key and a description that names each, the form `usePlanningFilter.js:10-23` uses: refs as `import('vue').Ref<T>`, computeds as `import('vue').ComputedRef<T>`, functions as call signatures. Tickets, sprints and the meta are `import('@/api/tickets.js').Ticket`, `import('@/api/sprints.js').Sprint` and `import('@/api/meta.js').Meta`. A composable that returns nothing has no `@returns`; one that returns a single value says what it is.
  Read the whole body before writing: the types come from what the code stores and returns, never from the name.
- [x] **Step 2:** `npx prettier --write` the changed files. Count with suppressions ignored:

  ```sh
  E=$(mktemp) && echo '{}' > $E && npx eslint src/composables --suppressions-location $E --format json | node -e "const r=JSON.parse(require('fs').readFileSync(0));const files='useAddDocumentModal useAnnounce useAvatar useBoard useBoardFilters useBoardLoad useBoardScroll useBoardSort useBoardView useBodyEditor useBootstrap useCardMoveKeys useCaretTo useClipboard useColumnNavigation useCommandPalette useCommandPaletteQuery useCommands useCommentThreads useConfirmDialog useCopyFeedback useCoverFocus useDebounce useDocumentTitle useDropMenu useDropPosition useEditGuard useEditorKit useEditSession useEscapeClose useFieldMenus useFilterMenu useFilterQuery useFilterUrl useFocusTrap useFormat'.split(' ');for(const f of r){const n=f.filePath.split('/').pop().replace('.js','');if(!files.includes(n))continue;for(const m of f.messages)if(m.ruleId&&m.ruleId.startsWith('jsdoc/'))console.log(n+':'+m.line,m.ruleId)}"
  ```

  Expect no output.
- [x] **Step 3:** `npm run lint:types 2>&1 | grep -c 'error TS'` is at most the Task 1 baseline; a new error is fixed in the block's type. `npx eslint --prune-suppressions`; `git diff eslint-suppressions.json` shows only removals. `npm run lint` and `npx vitest run` exit 0.
- [x] **Step 4:** Commit: `docs(web): document the composables from useAddDocumentModal to useFormat`.

### Task 4: Document the composables from useHints to useToggle

**Files:** `web/src/composables/` `useHints`, `useLabels`, `useLaneSortable`, `useLinkPicker`, `useListNavigation`, `useLivePulse`, `useLiveUpdates`, `useMarkdown`, `useMediaQuery`, `useMeta`, `useNewTicketModal`, `useOutline`, `useOverlay`, `usePlatform`, `useRecent`, `useRecentRecorder`, `useRetryButton`, `useSearchShortcut`, `useSettingsModal`, `useShortcuts`, `useShortcutsModal`, `useSidebar`, `useStepSelect`, `useTheme`, `useTicket`, `useTicketFields`, `useTicketLinks`, `useTicketMatch`, `useTicketMeta`, `useTicketPanel`, `useTicketRoute`, `useTicketSearch`, `useTicketWrites`, `useTitleEdit`, `useToggle` (35 files, each `.js`), and `web/eslint-suppressions.json`.

- [x] **Step 1:** For each file, write the exported composable's block above its `export const`:
  - The description: what the composable provides, starting with a verb ("Tracks", "Loads", "Provides"). The `//` comment above the export today is its source; delete the `//` lines. `useToggle.js` today reads `// A flag that starts off and flips with toggle.`, so its block opens "Provides a flag that starts off and flips with toggle."
  - One `@param` per parameter, with destructured options documented as `@param {object} options - ...` followed by `@param {T} options.key - ...` for each key, the form `useDrawerShortcuts.js:9-26` uses.
  - `@returns` as an inline object type with one member per returned key and a description that names each, the form `usePlanningFilter.js:10-23` uses: refs as `import('vue').Ref<T>`, computeds as `import('vue').ComputedRef<T>`, functions as call signatures. Tickets, sprints and the meta are `import('@/api/tickets.js').Ticket`, `import('@/api/sprints.js').Sprint` and `import('@/api/meta.js').Meta`. A composable that returns nothing has no `@returns`; one that returns a single value says what it is.
  Read the whole body before writing: the types come from what the code stores and returns, never from the name.
- [x] **Step 2:** `npx prettier --write` the changed files. Count with suppressions ignored:

  ```sh
  E=$(mktemp) && echo '{}' > $E && npx eslint src --suppressions-location $E --format json | node -e "const r=JSON.parse(require('fs').readFileSync(0));const c={};for(const f of r)for(const m of f.messages)if(m.ruleId&&m.ruleId.startsWith('jsdoc/')&&f.filePath.endsWith('.js')){c[m.ruleId]=(c[m.ruleId]||0)+1}console.log(c)"
  ```

  Expect `{}`: with this task every `.js` file under `src/` is clean.
- [x] **Step 3:** `npm run lint:types 2>&1 | grep -c 'error TS'` is at most the Task 1 baseline; a new error is fixed in the block's type. `npx eslint --prune-suppressions`; `git diff eslint-suppressions.json` shows only removals, and `node -e "const s=require('./eslint-suppressions.json');console.log(Object.entries(s).filter(([f,r])=>f.endsWith('.js')&&Object.keys(r).some(k=>k.startsWith('jsdoc/'))).length)"` prints 0. `npm run lint` and `npx vitest run` exit 0.
- [x] **Step 4:** Commit: `docs(web): document the composables from useHints to useToggle`.

### Task 5: Move the props typedefs onto the props keys

**Files:** `web/src/components/controls/{Button,RadioGroup,RadioOption,SectionLabel}.vue`, `web/src/components/document/{DocSection,DocumentDrawer}.vue`, `web/src/components/planning/{PlanningMatch,PlanningRow,PlanningRows,SprintGroup}.vue`, `web/src/components/shells/{DrawerPanel,Flex,PageHeader,SprintDetails,SprintProgress,SprintChip}.vue`, `web/src/components/ticket/{PriorityMark,TicketMenu}.vue`, and `web/eslint-suppressions.json`.

- [x] **Step 1:** In each of the 17 components with `@typedef {Object} Props` (all of the files above except `SprintChip.vue`): keep the component's description as a `/** ... */` block of its own above `defineProps`; move each `@property` sentence onto its key as `/** Sentence. */`, dropping the type and the `[name='value']` default (both stay in the runtime declaration); delete the `@typedef` lines and the `/** @type {Props} */` line. The runtime declaration does not change. `controls/Button.vue` becomes:

  ```vue
  /**
   * A Gesso button. It renders a router link when `to` is set, an anchor when `href` is set, and a button otherwise.
   */
  const props = defineProps({
    /**
     * `ghost`, `primary`, `outline`, `depressed`, `link` or `overlay`, or a contextual variant: `danger`, `secondary`,
     * `success`, `warning` or `info`, quiet until hovered, or with `-solid` for a filled button. `bare` drops the button
     * classes, for rows and menu items that style themselves.
     */
    variant: { type: String, default: 'ghost' },
    /** `xs`, `sm`, `lg` or `xl`. */
    size: { type: String, default: 'sm' },
    /** Squares the padding for a button that holds only an icon. Give it an `aria-label`. */
    iconOnly: { type: Boolean, default: false },
    /** A route location. The button renders as a `router-link`. */
    to: { type: [String, Object], default: null },
    /** A URL. The button renders as an anchor, unless `to` is set. */
    href: { type: String, default: null },
  });
  ```

  A component whose description block would hold nothing but the typedef loses the block.
- [x] **Step 2:** In `RadioGroup.vue`, keep the `Option` typedef, with `{object}` for `{Object}` and one blank ` *` line before its first tag. In `SprintChip.vue:15`, write `/** @type {import('vue').ShallowRef<HTMLElement | { $el: HTMLElement } | null>} */`: the ref is bound to the chip element or component.
- [x] **Step 3:** `npx prettier --write` the changed files. `grep -rn '@typedef {Object} Props' src` prints nothing. Count with suppressions ignored:

  ```sh
  E=$(mktemp) && echo '{}' > $E && npx eslint src --suppressions-location $E --format json | node -e "const r=JSON.parse(require('fs').readFileSync(0));const c={};for(const f of r)for(const m of f.messages)if(m.ruleId&&m.ruleId.startsWith('jsdoc/')){const k=m.ruleId+(f.filePath.endsWith('.vue')?' vue':' js');c[k]=(c[k]||0)+1}console.log(c)"
  ```

  Expect `{ 'jsdoc/require-jsdoc vue': 82 }` and nothing else.
- [x] **Step 4:** `npm run lint:types 2>&1 | grep -c 'error TS'` is recorded, with any new error listed by file, line and cause (it was 245 after Task 4). `npx eslint --prune-suppressions`; `git diff eslint-suppressions.json` shows only removals, and the only `jsdoc/` entries left are `jsdoc/require-jsdoc` in 27 `.vue` files: `node -e "const s=require('./eslint-suppressions.json');const k=new Set();let n=0;for(const [f,r] of Object.entries(s))for(const x of Object.keys(r))if(x.startsWith('jsdoc/')){k.add(x);n++}console.log([...k],n)"` prints `[ 'jsdoc/require-jsdoc' ] 27`. `npm run lint` and `npx vitest run` exit 0.
- [x] **Step 5:** Commit: `docs(web): document each prop on its key in place of a props typedef`.

### Testing

- [x] **Unit** · `npx vitest run` in `web/`: 69 files and 652 tests pass, as at `b2feaa0`.
- [x] **Feature** · `npm run lint`, `npm run lint:rules` and `npm run build` in `web/` exit 0, and every `lint:types` error beyond the 222 at `b2feaa0` is listed on DEV-0099.
- [x] **Verification** · Spec VP-1, VP-2, VP-3. Driven cold by a subagent on 2026-11-04 from Manual steps 1 to 13 with 0 corrections: JSDoc reports `{ 'jsdoc/require-jsdoc vue': 82 }`, suppressions `[ 'jsdoc/require-jsdoc' ] 27`, no `@typedef {Object} Props`, lint, lint:rules, 652 tests and build exit 0, source type errors 46 at `b2feaa0` and 90 on the branch (53 new, each on DEV-0099 by file and line, 9 cleared), no non-comment line in the diff, the typedefs and 15 composables read against the code, and the board, a drawer, the Planning page and the sprint popover headless with no console or page error.

##### Manual *(covers VP-1, VP-2, VP-3)*

1. In `/storage/development/lioneil/diskette-DEV-0098/web`: `E=$(mktemp) && echo '{}' > $E && npx eslint src --suppressions-location $E --format json | node -e "const r=JSON.parse(require('fs').readFileSync(0));const c={};for(const f of r)for(const m of f.messages)if(m.ruleId&&m.ruleId.startsWith('jsdoc/')){const k=m.ruleId+(f.filePath.endsWith('.vue')?' vue':' js');c[k]=(c[k]||0)+1}console.log(c)"`. Expect `{ 'jsdoc/require-jsdoc vue': 82 }`.
2. `node -e "const s=require('./eslint-suppressions.json');const k=new Set();let n=0;for(const [f,r] of Object.entries(s))for(const x of Object.keys(r))if(x.startsWith('jsdoc/')){k.add(x);n++}console.log([...k],n)"`. Expect `[ 'jsdoc/require-jsdoc' ] 27`.
3. `grep -rn '@typedef {Object} Props' src`. Expect no output.
4. `npm run lint && npm run lint:rules && npx vitest run && npm run build`. Expect exit 0 and 652 tests passing.
5. Compare the type errors with `b2feaa0`: `git worktree add --detach /storage/development/lioneil/diskette-DEV-0098-base b2feaa0 && ln -s /storage/development/lioneil/diskette-DEV-0098/web/node_modules /storage/development/lioneil/diskette-DEV-0098-base/web/node_modules`, then in each of the two `web/` folders run `npx vue-tsc --noEmit -p jsconfig.json 2>&1 | grep '^src/.*error TS'`. Expect 46 source errors at `b2feaa0` and 90 on the branch. Strip the `(line,col)` from both lists and take the multiset difference: expect 53 errors only on the branch and 9 only at `b2feaa0`, and each of the 53 to appear by file and line under "Errors the JSDoc types exposed" in `/storage/development/lioneil/diskette-DEV-0098/docs/dev/backlog/DEV-0099/DEV-0099-ticket-add-the-type-check-and-clear-its-errors.md`. Cleanup: `git worktree remove --force /storage/development/lioneil/diskette-DEV-0098-base`.
6. `git diff -U0 b2feaa0 -- src | grep -E '^[-+][^-+]' | grep -vE '^[-+]\s*(\*|/\*\*|\*/|//)'`. Expect no output: every changed line is a comment line.
7. Read each typedef in `src/api/` against its struct in `/storage/development/lioneil/diskette-DEV-0098/internal/api/api.go`. Expect the same fields, the same JSON names, optional exactly where the Go field has `omitempty` or a pointer.
8. Read the blocks of `useBoard.js`, `useTicket.js`, `useSprints.js`, `useDropMenu.js`, `useLiveUpdates.js`, `useAnnounce.js`, `useCommandPalette.js`, `useEditSession.js`, `useFilterUrl.js`, `useLinkPicker.js`, `useMeta.js`, `useOutline.js`, `useRecentRecorder.js`, `useTicketWrites.js` and `useToggle.js` against their return statements. Expect each returned key named in `@returns` with a matching type.
9. Open `src/components/controls/Button.vue` and `src/components/planning/PlanningRows.vue`. Expect a comment on every `defineProps` key and no `@typedef`.
10. From `/storage/development/lioneil/diskette-DEV-0098`: `go build -o diskette ./cmd/diskette && ./diskette serve` in the foreground, open the printed URL, and open the browser console.
11. Expect the board to load with its lanes and cards. Open a ticket drawer and close it. Open the Planning page. Click the sprint chip and expect its popover.
12. Expect no new error in the console across step 11.
13. Cleanup: stop the server with Ctrl+C; `rm diskette` in the worktree root; `git status --short` shows no stray file.

## User Testing Guide

N/A: only comments change and the board behaves as before. Manual steps 10 to 12 are the browser check the verification run drives and quotes.

## Confidence notes

- The approach mirrors the existing blocks: `usePlanningFilter.js:10-23` for a composable's `@returns` and `useDrawerShortcuts.js:9-26` for destructured options. A shared `src/api/types.js` for the typedefs was rejected: the guide's API examples declare a shape in the `api/` file that returns it.
- The risk is `lint:types`: precise types (`Ticket` where the code now sees `any`) can surface errors at call sites that pass partial objects. Each task checks the count against the baseline, and the rule is to correct the type to what the code does.
- Untested while planning: the 82 and 27 counts after Task 5 assume the 17 components' 53 `require-jsdoc` reports are all props keys, as the suppressions file suggests; the Task 1 field lists are from `api.go` at `b2feaa0`, and Step 2 rereads the file.
