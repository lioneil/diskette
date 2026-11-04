# Add the type check and clear its errors

Ticket: DEV-0099. Spec: `DEV-0099-spec-add-the-type-check-and-clear-its-errors.md` beside this file. Branch: `feature/DEV-0099-type-check`, cut from `main` at `0291532`, worktree `/storage/development/lioneil/diskette-DEV-0099`.

## Code grounding

- Modify: `web/jsconfig.json` (one option) and `web/package.json` (the `lint` script).
- Modify, props (Tasks 2 to 4), each `type:` line gets a `PropType` cast, current line in brackets: `web/src/components/controls/{DropMenu [25], RadioGroup [22], SkeletonLines [4]}.vue`, `web/src/components/document/{DocSection [14], DocumentDrawer [25], OutlineRail [10]}.vue`, `web/src/components/planning/{PlanningMatch [10], PlanningRows [14, 18], SprintGroup [27]}.vue`, `web/src/components/shells/{SprintDetails [15], SprintProgress [10]}.vue`, `web/src/components/board/{FilterPopover [10], KanbanColumn [16]}.vue`, `web/src/components/ticket/{BodyEditor [34], TicketComments [8], TicketLinks [19, 21], TicketMenu [18], TicketMeta [25], TicketTitle [11]}.vue`.
- Modify, single fixes: `web/src/components/controls/Banner.vue:7` (validator parameter), `web/src/components/settings/SettingsModal.vue:21` (`themes`, used at `:54`).
- Modify, DOM casts (Task 5): `useBoardScroll.js:19`, `useCardMoveKeys.js:65`, `useContextMenu.js:18`, `useDocumentDrawer.js:46` (two errors), `usePlanningFocus.js:12`, `usePlanningMotion.js:19, 55, 56`, `usePlanningNavigation.js:22`, `usePlanningRowMoves.js:166`, `useShortcuts.js:40`, `useSidebar.js:49, 54`, `useSprintChip.js:79, 129 (two), 202 (two)`, all in `web/src/composables/`.
- Modify, sprint types (Task 6): `useSprintDays.js:61` (the `@param` of `sprintDays`), `useSprintGroup.js:24, 31`, `useSprintMenu.js:30`, `useSprintActions.js:100, 102, 103`, `useSprints.js` (its refs and `@returns`).
- Modify, palette (Task 7): `useTicketSearch.js`, `web/src/components/command/CommandPaletteDialog.vue:62-115`, `useLinkPicker.js:48, 58, 103`, `web/tests/useLinkPicker.test.js:5`; create `web/tests/useTicketSearch.test.js`.
- Modify, the rest (Task 8): `useDoneWindow.js:24`, `useMarkdown.js:213`, `usePlanningRanks.js:42, 46`, `usePlanningRowMenu.js:65, 91, 97`, `usePlatform.js:1`, `useTicketRoute.js:33`, `useTicketWrites.js:78, 79, 245, 259, 273`, `useFieldMenus.js`.
- Modify, refs (Task 9): `useBoard.js:21`, `useMeta.js:5`, `useTicket.js:17`, `useTicketSearch.js:28-30`.
- Modify: `web/eslint-suppressions.json`, pruned in Task 10.
- Read only: `web/src/api/{tickets,sprints,meta,client}.js` for the typedefs `Ticket`, `Detail`, `Link`, `Comment`, `DocFile`, `Sprint`, `ApiError`; `web/src/composables/useDropMenu.js:14` for `MenuItem`; `docs/wiki/coding/javascript/{jsdoc,linting}.md` and `docs/wiki/coding/vue/jsdoc.md`; `.githooks/pre-push` and `.github/workflows/ci.yml:30`, which already run `npm run lint`.
- Mirror: `web/src/composables/useTicketFields.js:62` for a store type (`ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>`), `web/src/composables/useNewTicketModal.js:46` for `import('@/composables/useDropMenu.js').MenuItem`, and `web/src/composables/useSprintDetails.js:19` for a typed ref with `/** @type {...} */` above it.

## Global Constraints

- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/jsdoc.md` and `docs/wiki/coding/vue/jsdoc.md` before editing. `docs/wiki/coding/` is an installed copy: never edit it.
- Run everything from `/storage/development/lioneil/diskette-DEV-0099/web`.
- A precise prop type is `type: /** @type {import('vue').PropType<T>} */ (Object)` on the runtime declaration. The comment above the key stays. The runtime constructor (`Object`, `Array`, `String`) and the `required` and `default` members do not change. Never a `@typedef Props`.
- API shapes are named as `import('@/api/tickets.js').Ticket`, `import('@/api/sprints.js').Sprint`, `import('@/api/client.js').ApiError` and so on. A shape only one file takes stays inline.
- Types stay true to what the code does. A fix never loosens a typedef or a `@returns` from the API or the composables, and never adds `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck` or an `any`. A type that is plainly wrong is corrected.
- Only types, casts and the named code changes (the palette split in Task 7, the `without` signature in Task 8, the two config lines in Tasks 1 and 10) touch runtime. A failing test is a bug in the change.
- Never run `npm run format` or `eslint --fix` on the tree: `eslint --fix` rewrites suppressed reports in other rules. Format touched files with `npx prettier --write <files>`.
- A `lint:types` count that ends a task higher than the task says means a new error. Fix it at its cause in the same task, or when it comes from an `@type` annotation of Task 9, leave the annotation off and write why in the progress note.
- `eslint.config.js` does not change.
- Source comments describe the code and never name a ticket, a phase, a task, a plan or a spec.
- Commit messages: Conventional Commits subject only, no trailer of any kind (no `Co-Authored-By`, no `Generated with`, no session URL). Commits describe the code and never name a ticket code, a phase or a task. No em or en dashes anywhere, comments included.

## Phase 1: Clear the component errors

### Task 1: Baseline and stop the type check reading node_modules

**Files:** `web/jsconfig.json`.

- [x] **Step 1:** Record the baseline before any edit: `npx vitest run 2>&1 | grep -E 'Test Files|Tests '` (expect 69 files, 652 tests) and `npm run lint:types 2>&1 | grep -c 'error TS'` (expect 266: 90 in `src/` and 176 in `node_modules/sortablejs`). Write both numbers in the progress note.
- [x] **Step 2:** In `compilerOptions`, add `"maxNodeModuleJsDepth": 0` after `"skipLibCheck": true`. `@types/sortablejs` is rejected: it adds an exact-pinned dev dependency for the two `new Sortable` call sites in `useLaneSortable.js:2` and `usePlanningSortable.js:2`, and its event types could surface errors there. Note for `codrasil/coding`, to raise there and never edit here: the guide's `jsconfig.json` in `docs/wiki/coding/javascript/linting.md` ("Type check") has no `maxNodeModuleJsDepth`, and a `jsconfig.json` checks installed JavaScript two levels deep, so a project that imports an untyped package such as `sortablejs` gets its minified source checked. Put that note in the progress note.
- [x] **Step 3:** `npm run lint:types 2>&1 | grep -c 'error TS'` prints 90, and `npm run lint:types 2>&1 | grep 'error TS' | grep -vc '^src/'` prints 0.
- [x] **Step 4:** Commit: `build(web): keep the type check out of installed packages`.

### Task 2: Controls and settings

**Files:** `web/src/components/controls/{Banner,DropMenu,RadioGroup,SkeletonLines}.vue`, `web/src/components/settings/SettingsModal.vue`.

- [x] **Step 1:** `RadioGroup.vue:22`: `options` becomes `type: /** @type {import('vue').PropType<Option[]>} */ (Array)`, using the `Option` typedef already in the file. This clears `:33`, `:36`, `:37` and `:39`.
- [x] **Step 2:** `DropMenu.vue:25`: `items` becomes `type: /** @type {import('vue').PropType<import('@/composables/useDropMenu.js').MenuItem[]>} */ (Array)`. This clears `:124`, `:128` and `:134`. DropMenu's consumers now check their `:items` against `MenuItem[]`: a new template error in a consumer is fixed at the item it names (usually a missing `key`), never by loosening `MenuItem`.
- [x] **Step 3:** `SkeletonLines.vue:4`: `widths` becomes `type: /** @type {import('vue').PropType<string[]>} */ (Array)`, keeping `default: () => ['', '92%', '70%']`. This clears `:12`.
- [x] **Step 4:** `Banner.vue:7`: the validator's parameter is typed, `validator: (/** @type {string} */ v) => [...].includes(v)`. This clears the `unknown` argument.
- [x] **Step 5:** `SettingsModal.vue:21`: `themes` gets `/** @type {{ key: 'system' | 'light' | 'dark', label: string, icon: import('vue').Component }[]} */` above it, the type of `setTheme` in `useTheme.js:52`. This clears `:54`.
- [x] **Step 6:** `npx prettier --write` the five files. `npm run lint:types 2>&1 | grep -c 'error TS'` prints 80 (90 less 10). `npx eslint src/components/controls src/components/settings` exits 0.
- [x] **Step 7:** Commit: `fix(web): type the menu, radio, skeleton and theme declarations`.

### Task 3: Document, planning and shell props

**Files:** `web/src/components/document/{DocSection,DocumentDrawer,OutlineRail}.vue`, `web/src/components/planning/{PlanningMatch,PlanningRows,SprintGroup}.vue`, `web/src/components/shells/{SprintDetails,SprintProgress}.vue`.

- [x] **Step 1:** Cast each prop on its runtime declaration, keeping its comment:
  - `DocSection.vue:14` and `DocumentDrawer.vue:25`: `doc` is `PropType<import('@/api/tickets.js').DocFile>` over `Object`.
  - `OutlineRail.vue:10`: `scroller` is `PropType<HTMLElement>` over `Object`, with the `default: null` kept. The one-line `defineProps({ scroller: ... })` has no comment today; add `/** The element whose headings the rail outlines. */` above the key if prettier breaks the declaration onto lines, as the guide asks for a comment on each key.
  - `PlanningMatch.vue:10`: `group` is `PropType<{ code: string }>` over `Object`.
  - `PlanningRows.vue:14`: `rows` is `PropType<import('@/api/tickets.js').Ticket[]>` over `Array`; `:18`: `list` is `PropType<'main' | 'closed'>` over `String`, with `default: 'main'` kept.
  - `SprintGroup.vue:27`, `SprintDetails.vue:15` and `SprintProgress.vue:10`: `sprint` is `PropType<import('@/api/sprints.js').Sprint>` over `Object`.
- [x] **Step 2:** `npx prettier --write` the nine files. `npm run lint:types 2>&1 | grep -c 'error TS'` prints 59 (80 less 21). The `SprintGroup.vue` errors at `:35`, `:36`, `:37` and `:63` clear here; if the `useSprintGroup`, `useSprintMenu` and `useSprintActions` signatures raise errors at those lines instead, they clear in Task 6, and the count is checked there.
- [x] **Step 3:** `npx eslint src/components/document src/components/planning src/components/shells` exits 0 and `npx vitest run` exits 0.
- [x] **Step 4:** Commit: `fix(web): type the document, planning and shell props`.

### Task 4: Board and ticket props

**Files:** `web/src/components/board/{FilterPopover,KanbanColumn}.vue`, `web/src/components/ticket/{BodyEditor,TicketComments,TicketLinks,TicketMenu,TicketMeta,TicketTitle}.vue`.

- [x] **Step 1:** Cast each prop, keeping its comment:
  - `FilterPopover.vue:10`: `options` is `PropType<{ value: string, label: string, prio?: string, handle?: string, nobody?: boolean }[]>` over `Array`, the shape `useFilterMenu` takes. The `//` comment at line 3 already names it.
  - `KanbanColumn.vue:16`: `column` is `PropType<{ name: string, total: number, hidden: number, tickets: import('@/api/tickets.js').Ticket[] }>` over `Object`, the shape `useDoneLane` takes plus the `name` the template reads.
  - `BodyEditor.vue:34`, `TicketTitle.vue:11` and `TicketMeta.vue:25`: `ticket` is `PropType<import('@/api/tickets.js').Detail>` over `Object`.
  - `TicketMenu.vue:18`: `ticket` is `PropType<import('@/api/tickets.js').Ticket>` over `Object`.
  - `TicketComments.vue:8`: `comments` is `PropType<import('@/api/tickets.js').Comment[]>` over `Array`.
  - `TicketLinks.vue:19`: `links` is `PropType<import('@/api/tickets.js').Link[]>` over `Array`; `:21`: `writes` is `PropType<ReturnType<typeof import('@/composables/useTicketWrites.js').useTicketWrites>>` over `Object`, with `default: null` kept. The other `writes` props (`BodyEditor.vue:35`, `TicketTitle.vue:12`, `TicketMeta.vue:26`, `TicketMenu.vue:20`) report nothing today and stay as they are.
- [x] **Step 2:** `npx prettier --write` the eight files. `npm run lint:types 2>&1 | grep -c 'error TS'` prints 49 (59 less 10).
- [x] **Step 3:** `npx eslint src/components/board src/components/ticket` exits 0 and `npx vitest run` exits 0.
- [x] **Step 4:** Commit: `fix(web): type the board and ticket props`.

### Testing

- [x] **Unit** · `npx vitest run` in `web/`: 69 files and 652 tests pass.
- [x] **Feature** · `npm run lint:types` reports 49 errors, none in a file of Tasks 2 to 4, and `npm run lint:js` exits 0.
- [x] **Verification** · Spec VP-2 for the props: each cast and comment is on its runtime declaration with the original constructor inside it.

##### Manual *(covers VP-2)*

1. In `/storage/development/lioneil/diskette-DEV-0099/web`: `npm run lint:types 2>&1 | grep '^src/components' | grep -v CommandPaletteDialog`. Expect no output.
2. `grep -rn '@typedef {object} Props' src`. Expect no output.
3. `git diff 0291532 -- src/components | grep -E '^[-+][^-+]' | grep -vE 'type: |^\+\s*(/\*\*|\*|//)|validator|const themes'`. Expect only the `@type` comment line of `themes` and prettier's wrapped continuation lines of a cast.

## Phase 2: Clear the composable errors

### Task 5: DOM lookups and element reads

**Files:** `useBoardScroll.js`, `useCardMoveKeys.js`, `useContextMenu.js`, `useDocumentDrawer.js`, `usePlanningFocus.js`, `usePlanningMotion.js`, `usePlanningNavigation.js`, `usePlanningRowMoves.js`, `useShortcuts.js`, `useSidebar.js`, `useSprintChip.js`, all in `web/src/composables/`.

- [x] **Step 1:** A `querySelector` read that calls `focus()` is cast to the element it finds, written `/** @type {HTMLElement | null} */ (document.querySelector(SELECTOR))?.focus(...)`. Apply it at `useBoardScroll.js:19`, `useCardMoveKeys.js:65`, `usePlanningFocus.js:12`, `usePlanningNavigation.js:22`, `useSidebar.js:49` and `:54`. At `usePlanningRowMoves.js:166` type `target`, declared at `:165`,: `/** @type {HTMLElement | null} */ const target = ...`, the two lookups it joins with `??`.
- [x] **Step 2:** A read of `dataset` is cast the same way: `usePlanningMotion.js:19` casts the `querySelectorAll(ROWS)` result to `NodeListOf<HTMLElement>` in its `for ... of`; `:55` and `:56` read `li.dataset`, so they clear with the same cast if `li` comes from that list, and otherwise cast `li` where it is bound. `useDocumentDrawer.js:46` casts the spread to `HTMLElement[]` (`/** @type {HTMLElement[]} */ ([...document.querySelectorAll('[data-doc-path]')])`), which clears `dataset` and `focus`. `useShortcuts.js:40` casts the `closest('[data-code]')` result to `HTMLElement | null`.
- [x] **Step 3:** `useContextMenu.js:18` and `useSprintChip.js:79` read `$el` on `HTMLElement | { $el: HTMLElement }`. Cast the value where it is read, `const a = /** @type {HTMLElement & { $el?: HTMLElement }} */ (toValue(anchor))` and `const value = /** @type {HTMLElement & { $el?: HTMLElement }} */ (toValue(chip))`, so `a?.$el ?? a` keeps its runtime meaning. The `@param` types of both composables do not change.
- [x] **Step 4:** `useSprintChip.js:129` and `:202` pass an `EventTarget` to `contains`. Cast at the source: `:129` uses `/** @type {Node} */ (e.target)` in both calls, and `:202` types `to` as `/** @type {Node | null} */ (e.relatedTarget)` where it is declared.
- [x] **Step 5:** `npx prettier --write` the eleven files. `npm run lint:types 2>&1 | grep -c 'error TS'` prints 30 (49 less 19). `npx eslint src/composables` exits 0 and `npx vitest run` exits 0.
- [x] **Step 6:** Commit: `fix(web): type the DOM lookups and element reads of the composables`.

### Task 6: Sprint types

**Files:** `web/src/composables/{useSprintDays,useSprintGroup,useSprintMenu,useSprintActions,useSprints}.js`.

- [x] **Step 1:** `useSprintDays.js:61`: the `@param` of `sprintDays` becomes `{ start?: string, end?: string }`, since its first line returns for a missing date. This clears `useSprintGroup.js:31`.
- [x] **Step 2:** `useSprintGroup.js:12`, `useSprintMenu.js:19` and `useSprintActions.js:25`: the `@param` is `import('vue').MaybeRefOrGetter<import('@/api/sprints.js').Sprint>`, with the description unchanged. This clears `useSprintGroup.js:24`, `useSprintMenu.js:30` and `useSprintActions.js:100`, `:102` and `:103`. `useSprintActions.js:67`'s inner `@param {{ start?: string, end?: string }} planned` becomes `Sprint` for the same reason (`planned.name` and `planned.goal` are read).
- [x] **Step 3:** `useSprints.js:7-13`: `sprints` is `import('vue').Ref<import('@/api/sprints.js').Sprint[]>`, `error` is `import('vue').Ref<import('@/api/client.js').ApiError | null>`, `active` is `import('vue').ComputedRef<import('@/api/sprints.js').Sprint | null>`, `accept`'s `@param {object[]} list` is `Sprint[]`, and the `@returns` at the foot of the file says the same three types in place of `object[]`, `object | null` and `Error | null`.
- [x] **Step 4:** `npx prettier --write` the five files. `npm run lint:types 2>&1 | grep -c 'error TS'` prints 24 (30 less 6). A new error in a consumer of `useSprints` is fixed at the consumer's own type.
- [x] **Step 5:** `npx eslint src/composables` exits 0 and `npx vitest run` exits 0.
- [x] **Step 6:** Commit: `fix(web): type the sprint composables with Sprint and ApiError`.

### Task 7: Split the command palette's lists

**Files:** `web/src/composables/useTicketSearch.js`, `web/src/composables/useLinkPicker.js`, `web/src/components/command/CommandPaletteDialog.vue`, `web/tests/useLinkPicker.test.js`, `web/tests/useTicketSearch.test.js`.

- [x] **Step 1:** Write `web/tests/useTicketSearch.test.js` against the code as it is. Mirror the mocking style of `web/tests/useLinkPicker.test.js`: mock `@/api/tickets.js` (`listTickets`), `@/composables/useBoard.js` (`tickets` ref), `@/composables/useCommands.js` (`commands` ref of `{ label, icon, run }`), `@/composables/useRecent.js` (`recent` ref of codes) and `@/composables/useDebounce.js` (the function itself). Three cases: with `term` empty and `commandMode` false, `items` lists the recent codes' tickets that the board holds; with `term` `'abc'`, `items` lists the board's tickets whose code contains it; with `commandMode` true and `term` `'dup'`, `items` lists the commands whose label contains it, case-insensitively. Run `npx vitest run tests/useTicketSearch.test.js`: 3 pass.
- [x] **Step 2:** In `useTicketSearch.js`, split the `items` computed at `:36-48` into two computeds and a pick, the one change of this task that touches runtime:

  ```js
  const commandItems = computed(() => {
    const t = term.value.toLowerCase();
    return commands.value.filter((c) => c.label.toLowerCase().includes(t));
  });

  const ticketItems = computed(() => {
    if (term.value) {
      // the existing term branch, unchanged
    }
    return recent.value.map(/* the existing recent branch, unchanged */);
  });

  const items = computed(() => (commandMode.value ? commandItems.value : ticketItems.value));
  ```

  The two branches keep their bodies and their comments; only the `commandMode` check moves out of them. `@returns` adds `ticketItems: import('vue').ComputedRef<import('@/api/tickets.js').Ticket[]>` and `commandItems: import('vue').ComputedRef<{ label: string, icon: import('vue').Component, kbd?: string[], run: () => void }[]>` with a description each, and returns `{ items, ticketItems, commandItems, group, searched, parts }`. `items` stays the `Ticket | Command` list `useListNavigation` takes.
- [x] **Step 3:** In `CommandPaletteDialog.vue:21` destructure `ticketItems` and `commandItems` from `useTicketSearch`. The command branch (`<template v-if="commandMode">`, line 58) loops `v-for="(c, i) in commandItems"` and tests `!commandItems.length` at its empty message; the ticket branch (`<template v-else>`, line 87) loops `v-for="(t, i) in ticketItems"` and tests `searched && !ticketItems.length`. Lines 40 and 57 (`items.length` for `aria-activedescendant` and the group heading) keep `items`, which is the active list. `useListNavigation` keeps `items`. This clears all ten errors from `:62` to `:115`.
- [x] **Step 4:** In `useLinkPicker.js:48` destructure `ticketItems: found` in place of `items: found`. This clears `:58` (two errors) and `:103`. In `web/tests/useLinkPicker.test.js:5` the mock returns `{ ticketItems: ref([]) }`.
- [x] **Step 5:** `npx prettier --write` the five changed and created files. `npx vitest run` exits 0 with 70 files, `npm run lint:types 2>&1 | grep -c 'error TS'` prints 11 (24 less 13), and `npx eslint src tests` exits 0.
- [x] **Step 6:** Commit: `refactor(web): list the palette's tickets and commands apart`.

### Task 8: The remaining single errors and the loose menu types

**Files:** `web/src/composables/{useDoneWindow,useMarkdown,usePlanningRanks,usePlanningRowMenu,usePlatform,useTicketRoute,useTicketWrites,useFieldMenus}.js`.

- [x] **Step 1:** `useDoneWindow.js:24`: return the saved value typed, `return SETTINGS.includes(saved) ? /** @type {'sprint' | 'days'} */ (saved) : 'sprint';`.
- [x] **Step 2:** `useMarkdown.js:213`: `const dirty = /** @type {string} */ (markdown.parse(stripFrontmatter(props.source)));`. The `Marked` instance is built with `async: false` at `useMarkdown.js:8`, so it answers a string.
- [x] **Step 3:** `usePlanningRanks.js:42`: `/** @type {Record<string, number>} */ const changed = {};`.
- [x] **Step 4:** `usePlanningRowMenu.js:65`: type the list `/** @type {import('@/composables/useDropMenu.js').MenuItem[]} */ const list = [...]`, so `{ separator: true }` at `:91` and `:97` is a `MenuItem`.
- [x] **Step 5:** `usePlatform.js:1`: read `userAgentData` through a cast, `/** @type {Navigator & { userAgentData?: { platform?: string } }} */ (navigator).userAgentData?.platform`, with the rest of the line unchanged.
- [x] **Step 6:** `useTicketRoute.js:33`: `const code = computed(() => /** @type {string} */ (route.params.code) || '');`, with a one-line comment above: the routes `/board/:code?` and `/planning/:code?` never repeat the parameter.
- [x] **Step 7:** `useTicketWrites.js:78-79`: add blocks and `@template` types. `without` is the decision:

  ```js
  /**
   * Copies an object without the named keys.
   *
   * @template {object} T
   * @template {keyof T} K
   * @param {T} fields - The object to copy.
   * @param {...K} keys - The keys to leave out.
   * @returns {Omit<T, K>} The copy.
   */
  const without = (fields, ...keys) =>
    /** @type {Omit<T, K>} */ (
      Object.fromEntries(Object.entries(fields).filter(([k]) => !keys.includes(/** @type {K} */ (k))))
    );
  ```

  `Omit<Ticket, 'resolved'>` is assignable to `Ticket` because `resolved` is optional, which clears `:245` and `:259`. The calls at `:214` and `:215` pass `fields` untyped and keep working. At `:273`, `pick(saved, CARD_KEYS)` is cast `/** @type {import('@/api/tickets.js').Ticket} */ (...)` with a comment above: `CARD_KEYS` lists every required field of a ticket. The `pick` helper itself stays untyped, since `patchCard` calls it with `Object.keys(fields)`. If vue-tsc does not accept `Omit<T, K>` for a call, type `without`'s `@returns` as `T` and say in its description that the keys it drops are optional.
- [x] **Step 8:** `useFieldMenus.js`: `mark` is `(items: MenuItem[], current: string) => MenuItem[]` and the five item functions return `MenuItem[]`, written `import('@/composables/useDropMenu.js').MenuItem`, in the `@returns` at `:14-20` and in a `@param` on `mark` if the lint asks for one. The code does not change.
- [x] **Step 9:** `npx prettier --write` the eight files. `npm run lint:types 2>&1 | grep -c 'error TS'` prints 0. `npx eslint src` exits 0 and `npx vitest run` exits 0 (the move tests at `tests/useTicketWrites.test.js:202-240` cover `without` of a moved card's `resolved`).
- [x] **Step 10:** Commit: `fix(web): type the saved setting, the markdown parse, the ranks, the row menu and the write store`.

### Task 9: Annotate the refs whose type is hidden

**Files:** `web/src/composables/{useBoard,useMeta,useTicket,useTicketSearch}.js`.

- [x] **Step 1:** Add `/** @type {import('vue').Ref<T>} */` above each ref, with `T` from the file's own `@returns`: `useBoard.js:21` `tickets` is `Ticket[]` and `:22` `error` is `ApiError | null`; `useMeta.js:5` `meta` is `Meta | null`; `useTicket.js:17` `ticket` is `Detail | null` and `:19` `error` is `ApiError | null`; `useTicketSearch.js:28-30` `found` is `Ticket[]` and `foundFor` and `settled` are `string | null`. Read each `@returns` first and use the type it says.
- [x] **Step 2:** `npm run lint:types 2>&1 | grep -c 'error TS'` prints 0. A new error is fixed at its cause when that is one line; when it is not, leave that annotation off and write the file, line and error in the progress note.
- [x] **Step 3:** `npx prettier --write` the four files. `npx eslint src` and `npx vitest run` exit 0.
- [x] **Step 4:** Commit: `docs(web): type the shared refs whose stored type is hidden`.

### Testing

- [x] **Unit** · `npx vitest run` in `web/`: 70 files pass, the 652 existing tests and the 3 new ones.
- [x] **Feature** · `npm run lint:types` exits 0 with 0 errors, and `npx eslint src tests` exits 0.
- [x] **Verification** · Spec VP-2 and VP-3: the new `useTicketSearch` test passed before and after Step 2 of Task 7, and each fix names the shape the code reads. Verified 2026-11-04: test 3 of 3 before and after the split, `vue-tsc` exit 0.

##### Manual *(covers VP-2, VP-3)*

1. In `/storage/development/lioneil/diskette-DEV-0099/web`: `npm run lint:types; echo $?`. Expect no `error TS` line and `0`.
2. `grep -rnE '@ts-(ignore|expect-error|nocheck)' src`. Expect no output.
3. `git diff 0291532 -- src/composables | grep -E '^[-+][^-+]' | grep -vE '^[-+]\s*(\*|/\*\*|\*/|//)'`. Expect only lines that carry a cast, the `without` and `useTicketSearch` changes of Tasks 7 and 8, and typed declarations of Task 9.
4. Read `src/composables/useTicketSearch.js` and `src/components/command/CommandPaletteDialog.vue`. Expect `commandItems` in the command branch, `ticketItems` in the ticket branch, and `items` only in `useListNavigation`, the active descendant and the group heading.

## Phase 3: Enforce the check

### Task 10: Run the type check with lint and prune the suppressions

**Files:** `web/package.json`, `web/eslint-suppressions.json`.

- [x] **Step 1:** In `web/package.json`, the `lint` script becomes `"npm run lint:js && npm run lint:format && npm run lint:css && npm run lint:spelling && npm run lint:types"`. Nothing else in the file changes.
- [x] **Step 2:** `npx eslint --prune-suppressions` in `web/`, then `git diff -- eslint-suppressions.json` shows only removed lines. Files this work did not touch lose an entry only when an earlier change already cleared it. `npm run lint:js` exits 0.
- [x] **Step 3:** `npm run lint` exits 0, then `npm run lint:rules`, `npx vitest run` and `npm run build` exit 0 (70 test files). `.githooks/pre-push` and `.github/workflows/ci.yml:30` already call `npm run lint`, so the type check runs in both without another edit.
- [x] **Step 4:** Commit: `build(web): run the type check with lint`.

### Testing

- [x] **Unit** · `npx vitest run` in `web/`: 70 files pass.
- [x] **Feature** · `npm run lint`, `npm run lint:rules` and `npm run build` in `web/` exit 0, and `npm run lint:types` reports 0 errors.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4. Verified 2026-11-04: `npm run lint` exit 0 with `lint:types` last, 70 files and 656 tests pass, suppressions only lost lines, and a headless pass over the board, drawer and link picker, Planning page, command palette in all three modes, Settings themes and the sprint chip showed 0 console and 0 page errors.

##### Manual *(covers VP-1, VP-3, VP-4)*

1. In `/storage/development/lioneil/diskette-DEV-0099/web`: `grep '"lint"' package.json`. Expect the script ending in `npm run lint:types`.
2. `npm run lint; echo $?`. Expect `0`, with the `vue-tsc` run last and no error in it.
3. `npm run lint:rules && npx vitest run && npm run build`. Expect exit 0 and 70 test files passing.
4. `git diff 0291532 -- eslint-suppressions.json | grep -E '^[-+][^-+]' | grep -c '^+'`. Expect `0`: the file only lost lines.
5. `git diff 0291532 --stat -- ../docs/wiki/coding`. Expect no output: the installed guide is untouched.
6. From `/storage/development/lioneil/diskette-DEV-0099`: `go build -o /tmp/diskette ./cmd/diskette`, then in `web/` `npm run build`, then `/tmp/diskette serve` in the foreground. It listens on `127.0.0.1:7700` by default; pass `--port 0` for a free port, and open the URL it prints.
7. Open the browser console. Load the board and expect its lanes and cards, with no console or page error. Open a ticket drawer, then its links section, and expect the links and the link picker (the Add button in the Links heading) to list tickets when you type a code. Open the Planning page and expect the sprint groups, then click a sprint's row menu.
8. Open the command palette with its key from the Keyboard shortcuts modal. Expect recent tickets when the field is empty, matching tickets after typing a code, and commands after typing `>`. Press Esc.
9. Open Settings and switch the theme between System, Light and Dark. Expect each to apply at once.
10. Expect no console or page error across steps 7 to 9.
11. Cleanup: stop the server with Ctrl+C, `rm /tmp/diskette`, and `git status --short` in the worktree shows only the intended changes.

## User Testing Guide

N/A: the change is types and one list split, and the board behaves as before. Manual steps 6 to 10 of Phase 3 are the browser pass the verification run drives and quotes.

## Confidence notes

- The approach mirrors what the codebase already does: `useTicketFields.js:62` for the store type, `useNewTicketModal.js:46` for the `MenuItem` import, and the `Option` typedef in `RadioGroup.vue` for a shape a component takes. The sortablejs choice, `maxNodeModuleJsDepth: 0`, was checked read-only: `npx vue-tsc --noEmit -p jsconfig.json --maxNodeModuleJsDepth 0` reports the same 90 `src/` errors and none from `node_modules`. `@types/sortablejs` is the rejected alternative.
- The palette uses the split at `CommandPaletteDialog.vue:58` and `:87`, which are the two template branches that already exist, over a narrowing, which the template cannot do without a type guard on each property read. `useTicketSearch.js:36-48` is the one function that mixes the two kinds, and `useLinkPicker.js:48` is the one caller that never asks for commands.
- The risk is Task 2 Step 2 (`MenuItem[]` on `DropMenu`'s `items` makes every consumer's template check its items against `MenuItem`) and Task 9 (an annotation can expose an error downstream). Each task states the count it ends at and what to do when it is higher.
- Untested while planning: the type of `without` as `Omit<T, K>` (Step 7 of Task 8 names the fallback), whether `li` in `usePlanningMotion.js:55-56` comes from the list cast in Step 2 of Task 5, and the exact lint of the one-line `defineProps` in `OutlineRail.vue`. The error counts after each task assume each listed error clears and no new one appears.
- One ticket line differs from the code: the ticket lists `useTicketWrites.js:273` under `without`, and the error there is on `pick(saved, CARD_KEYS)`; every other line of the ticket's list matches `main`.
