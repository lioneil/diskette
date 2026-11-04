# Make the app bar and menus free of domain imports

Ticket: DEV-0102. Spec: `DEV-0102-spec-make-the-app-bar-and-menus-free-of-domain-imports.md` beside this file. Branch: `feature/DEV-0102-domain-free-app-bar-and-menus`, cut from `23eac34`, worked in the main checkout `/storage/development/lioneil/diskette` (no worktree). Type: task. Progress note: `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0102/progress/DEV-0102-progress-make-the-app-bar-and-menus-free-of-domain-imports.md`.

## Open points the guide leaves

1. **`Scrim` moves to `containers/` and is brought up to the folder's conventions.** Answer: a rename plus three import paths (spec decision 3, the user's choice), and the three reports that were suppressed in `shells/` (`jsdoc/require-jsdoc`, `local/class-name-prefix` x4, `no-restricted-html-elements`) are fixed in scope instead of carried over: the `defineEmits` gets the call-signature JSDoc, the classes become `scrim` and `drop-menu-scrim`, and the root `div` stays, because `containers/` restricts only form controls (`ListItem.vue` renders a native `li`), so the third report ended with the move. No suppression follows the file.
2. **No component test for the three consumers, the layout and the `Scrim` move.** The consumers' change is a template block each and the move is a rename, so greps, `git diff -M` and VP-5 carry them. Alternative: a mounted test per consumer, about 40 lines each.

## Code grounding

- Modify: `web/src/components/shells/AppBar.vue` (imports at `:4`, `:8`, `:9`, uses at `:35`, `:40`, `:41`), `web/src/layouts/default.vue` (`<AppBar />` at `:20`, `Scrim` import at `:4`), `web/src/components/controls/DropMenu.vue` (imports at `:6`, `:7`, `:9`, template at `:108`, `:109`), `web/src/components/shells/SprintChip.vue:5` (the `Scrim` import).
- Move: `web/src/components/shells/Scrim.vue` to `web/src/components/containers/Scrim.vue` with `git mv`, then edited in Task 2 Step 3. Nothing else in `web/src` or `web/tests` imports it.
- Modify (consumers, 3): `web/src/components/ticket/FieldChip.vue:35`, `web/src/components/board/NewTicketModal.vue:60`, `web/src/components/board/FilterPopover.vue:23`. The other six components that render `DropMenu` change nothing.
- Create (tests): `web/tests/AppBar.test.js`, `web/tests/DropMenu.test.js`.
- Modify (generated): `web/eslint-suppressions.json`, only through `npx eslint --prune-suppressions`.
- Mirror: `web/src/components/controls/DropMenu.vue:112` and `web/src/components/ticket/TicketMenu.vue:32` (a named slot that receives `:item="it"` and a consumer that fills it with `<template #lead="{ item }">`), `docs/wiki/coding/vue/structure.md:251` to `:300` (the guide's own shell and slot examples).
- Mirror for tests: `web/tests/KanbanColumn.test.js:1` to `:40` (`createApp` with `h`, `vi.mock` of child components, `vi.resetModules()` and a dynamic import), `web/tests/useDropMenu.test.js:6` to `:20` (mount in `createApp` and keep the result).
- Read only: `docs/wiki/coding/vue/structure.md`, `components.md` and `jsdoc.md`; `web/eslint/rules/import-direction.js`. `docs/wiki/coding/` is never edited.
- Facts verified while planning: `npx eslint src --suppressions-location <file holding {}>` is the flag ESLint 9 offers to ignore the suppressions (`npx eslint --help` lists `--suppressions-location`), and it reports exactly the 6 imports of the spec's Facts. `--prune-suppressions` is in the same help block. `window.matchMedia` is read by `useMediaQuery` at setup, so the `DropMenu` test defines it before mounting. The `containers/` files (`Block.vue`, `Flex.vue`, `ListItem.vue`) comment each `defineProps` key and prefix classes with the file's name; `Scrim.vue` has no props, so it needs no prop comment, and its emit needs the call-signature comment.
- Baselines (recorded in Task 1 Step 1): `npx vitest run` file and test counts, `npm run lint` exit code, and the 6 reports.

## Global Constraints

- Run everything from `/storage/development/lioneil/diskette/web` unless a step says otherwise. `docs/wiki/coding/` is an installed copy of `codrasil/coding`: read it, never edit it.
- Test first: write the test, run it and watch it fail for the stated reason, then change the component and watch it pass.
- Tests mount with `createApp` and `h` under `// @vitest-environment happy-dom`, unmount in `afterEach` and remove their root element. `@vue/test-utils` is not installed and is not added. Test names read as behavior.
- Change a component only as its task says. `defineEmits` keeps its call-signature `@type`, and a slot is documented in the component's leading comment with the props it passes, as `DropMenu.vue:11` does for `lead`.
- Slot templates add components only: no native element, no class and no style. Do not make a molecule's native element count or class list worse, and do not migrate any.
- Source comments, test names and commit messages describe the code and never name a ticket code, a phase, a task, a plan or a spec. No `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck` or `any`. No em or en dash anywhere.
- After each task: `npx eslint --pass-on-unpruned-suppressions <the task's files>` exits 0 (a suppression that a change brings below its count is pruned in Task 4), `npx prettier --check <the task's files>` exits 0, `npm run lint:css` and `npm run lint:types` still report 0 errors. Never run `npm run format` or `eslint --fix` on the tree: format touched files with `npx prettier --write <files>`.
- `web/cspell.json` and `web/eslint-suppressions.json` are not edited by hand. `web/eslint.config.js` has one deliberate edit: the `modifiers` option of `local/class-name-prefix` gains `dk-entering` and `dk-leaving`, the state classes `FadeTransition` sets.
- Commits are Conventional Commits subject lines only, no body unless it carries a reason the diff cannot show, and no trailer of any kind (no `Co-Authored-By`, no `Generated with`, no session URL). Attribution is off and binds every subagent that runs a step.
- No worktrees: the work stays in the main checkout on the current branch. No new files outside the ones the tasks list.

## Phase 1: The app bar

### Task 1: Baselines and the app bar slots

**Files:** modify `web/src/components/shells/AppBar.vue`, `web/src/layouts/default.vue`; create `web/tests/AppBar.test.js`.

- [x] **Step 1:** Record the baselines in the progress note: `npx vitest run 2>&1 | grep -E 'Test Files|Tests '`, `npm run lint; echo $?`, and `echo '{}' > /tmp/no-suppressions.json && npx eslint src --suppressions-location /tmp/no-suppressions.json 2>&1 | grep -c 'local/import-direction'` (expect 6).
- [x] **Step 2:** Write `tests/AppBar.test.js`. It mocks `@/components/shells/ReadOnlyBadge.vue`, `SprintChip.vue` and `LiveStatus.vue` with one-element components (as `KanbanColumn.test.js:6` mocks `KanbanCard`), mounts `AppBar` with `h(AppBar, null, { search, actions })` where each slot returns `h('i', { class: 'probe-search' })` or `h('i', { class: 'probe-actions' })`, and expects every test to fail first:
  - `draws the search slot between the start and end clusters`: in `header.dk-bar`, the `.probe-search` element is a direct child and sits after `.dk-bar-start` and before `.dk-bar-end` (compare child indexes).
  - `draws the actions slot last in the end cluster`: `.probe-actions` is the last child of `.dk-bar-end` and the stubbed live status comes before it.
  - `draws no domain trigger when the slots are empty`: mounted with no slots, the end cluster's last child is the live status stub and the header holds no `button` with `aria-label` "Settings" or "Keyboard shortcuts".
  - They fail on the old code because the slots are ignored (no probe in the DOM) and the real triggers render.
- [x] **Step 3:** In `AppBar.vue` remove the imports at `:4`, `:8` and `:9`, replace `<CommandPaletteTrigger />` with `<slot name="search" />` and the last two children of `.dk-bar-end` with `<slot name="actions" />`. Add a sentence to the file's leading comment naming both slots and what the layout puts in them. The bar's styles and its other children stay.
- [x] **Step 4:** In `layouts/default.vue` import `CommandPaletteTrigger`, `ShortcutsTrigger` and `SettingsTrigger` from their domain folders and render `<AppBar>` with `<template #search><CommandPaletteTrigger /></template>` and `<template #actions><ShortcutsTrigger /><SettingsTrigger /></template>`, so the order of the bar is unchanged.
- [x] **Step 5:** `npx vitest run tests/AppBar.test.js` passes, and the grep of VP-1 prints nothing. Commit: `refactor(web): fill the app bar triggers through slots`.

### Testing

- [x] **Unit** · `npx vitest run tests/AppBar.test.js`: 3 passing.
- [x] **Feature** · `grep -n "components/\(command\|shortcuts\|settings\)/" src/components/shells/AppBar.vue` prints nothing, and `npx eslint --pass-on-unpruned-suppressions src/components/shells/AppBar.vue src/layouts/default.vue`, `npm run lint:css` and `npm run lint:types` exit 0.
- [x] **Verification** · Spec VP-1.

##### Manual *(covers VP-1)*

1. `npx vitest run tests/AppBar.test.js`. Expect 1 file passing.
2. `grep -n "CommandPaletteTrigger\|ShortcutsTrigger\|SettingsTrigger" src/layouts/default.vue`. Expect three imports and three uses.

## Phase 2: The drop menu and the scrim

### Task 2: Move the scrim to containers

**Files:** move `web/src/components/shells/Scrim.vue` to `web/src/components/containers/Scrim.vue`; modify `web/src/components/shells/SprintChip.vue`, `web/src/components/controls/DropMenu.vue`, `web/src/layouts/default.vue`; modify `web/src/styles/app.css` and `web/eslint-suppressions.json` (through the CLI); create `web/tests/Scrim.test.js`.

- [x] **Step 1:** Confirm the starting state: `grep -rn "shells/Scrim" src tests` prints the three importers and nothing in `tests`.
- [x] **Step 2:** `git mv src/components/shells/Scrim.vue src/components/containers/Scrim.vue`. Change the import in `SprintChip.vue:5`, `DropMenu.vue:9` and `layouts/default.vue:4` to `@/components/containers/Scrim.vue`. This step changes no other line.
- [x] **Step 3:** Bring `Scrim.vue` up to the folder's conventions, so it needs no suppression: a call-signature JSDoc on `defineEmits`, the root class `dk-scrim` renamed to `scrim` and `DropMenu`'s `dk-menu-scrim` renamed to `drop-menu-scrim`. The style rules follow: `:where(.scrim)` as `Flex.vue` writes its rules, so the parent's `.drop-menu-scrim` layer rule outranks it (`DropMenu.vue` names only `.drop-menu-scrim`, because `local/no-shared-class` reports a selector that names `scrim`), and `.scrim` in the reduced-motion list of `styles/app.css`. The leaving state that `FadeTransition` adds is styled as `:where(.scrim).dk-leaving`, valid because `dk-leaving` is registered as a modifier of `local/class-name-prefix`. The root stays a native `div`: the `containers/` override restricts only form controls, as `ListItem.vue`'s `li` shows, so that report ended with the move. Add `tests/Scrim.test.js` in the style of `Block.test.js` (3 tests). Then `npx eslint --prune-suppressions` drops the orphaned `shells/Scrim.vue` entry and one `import-direction` count of `DropMenu.vue`; no `containers/Scrim.vue` entry exists.
- [x] **Step 4:** `npx vitest run` passes, `npx eslint --pass-on-unpruned-suppressions src/components/containers/Scrim.vue src/components/shells/SprintChip.vue src/components/controls/DropMenu.vue src/layouts/default.vue` exits 0, and `git diff -M --stat -- src/components` shows `Scrim.vue` as a rename.
- [x] **Step 5:** Commit: `refactor(web): move the scrim to containers`.

### Task 3: The drop menu glyph slots

**Files:** modify `web/src/components/controls/DropMenu.vue`, `web/src/components/ticket/FieldChip.vue`, `web/src/components/board/NewTicketModal.vue`, `web/src/components/board/FilterPopover.vue`; create `web/tests/DropMenu.test.js`.

- [x] **Step 1:** Write `tests/DropMenu.test.js`. A helper defines `window.matchMedia` (a function returning `{ matches, addEventListener() {}, removeEventListener() {} }`, `matches` set per test), mounts `h(DropMenu, { ref, items, role: 'menuitemradio' }, slots)` with a `trigger` slot that renders a `button`, opens it through the exposed `show(anchor)`, awaits `nextTick` and reads `document.body` (the panel is teleported). Probes are `h('i', { class: 'probe-type' }, item.key)` and `probe-priority`. The first two fail first, the last two guard behavior that must not change:
  - `draws the type slot for a row with a type`: items `[{ key: 'bug', label: 'Bug', type: 'bug' }]`, one `.probe-type` in the panel with text `bug`. Fails on the old code, which ignores the slot and draws the real glyph.
  - `draws the priority slot for a row with a priority`: items `[{ key: 'high', label: 'High', prio: 'high' }]`, one `.probe-priority` with text `high`. Fails the same way.
  - `keeps drawing its own glyph for a row with a dot`: items `[{ key: 'a', label: 'A', dot: '#f00' }]`, one `.status-dot` and no probe.
  - `draws its own scrim on a phone while open`: `matches` true, one `.scrim` in `document.body` while open, none on desktop width.
- [x] **Step 2:** In `DropMenu.vue` remove the imports at `:6` and `:7`. Replace the `TypeGlyph` and `PriorityMark` lines at `:108` and `:109` with `<slot v-else-if="it.type" name="type" :item="it" />` and `<slot v-else-if="it.prio" name="priority" :item="it" />` in the same chain position. Add the two slots (name, props, when drawn) to the file's leading comment, next to `lead`. The `Scrim` import path is already the Task 2 one.
- [x] **Step 3:** In `ticket/FieldChip.vue` and `board/NewTicketModal.vue` add `<template #type="{ item }"><TypeGlyph :type="item.type" /></template>` and `<template #priority="{ item }"><PriorityMark :level="item.prio" /></template>` inside the `<DropMenu>`, importing both from `@/components/ticket/`. In `board/FilterPopover.vue` add the `priority` template only (`useBoardFilters.js:46` gives its rows a `prio`). The props are the ones `DropMenu.vue` passed before (`:type`, `:level`).
- [x] **Step 4:** `npx vitest run tests/DropMenu.test.js tests/useDropMenu.test.js` passes, then `npx vitest run` in full. No script line of `DropMenu.vue` changes.
- [x] **Step 5:** Commit: `refactor(web): fill the drop menu glyphs through slots`.

### Task 4: Prune the suppressions

**Files:** modify `web/eslint-suppressions.json` (generated).

- [x] **Step 1:** `echo '{}' > /tmp/no-suppressions.json && npx eslint src --suppressions-location /tmp/no-suppressions.json 2>&1 | grep -c 'local/import-direction'` prints `0`, then `rm /tmp/no-suppressions.json`.
- [x] **Step 2:** `npx eslint --prune-suppressions`, then `git diff --stat -- eslint-suppressions.json`. Expect the two `local/import-direction` entries gone (`DropMenu.vue` and `AppBar.vue`), and at most a lower count for another rule of those two files whose element left with the change. Read the diff: no other file changes.
- [x] **Step 3:** `npm run lint` and `npm run lint:rules` exit 0. Commit: `chore(web): prune the import-direction suppressions`.

### Testing

- [x] **Unit** · `npx vitest run tests/AppBar.test.js tests/DropMenu.test.js tests/useDropMenu.test.js`: all pass, then `npx vitest run` in full.
- [x] **Feature** · the VP-4 commands print `0`, `0` and `0`, `grep -n "ticket/\|shells/" src/components/controls/DropMenu.vue` prints nothing, `grep -rn "shells/Scrim" src tests` prints nothing, and `npm run lint`, `npm run lint:rules` and `npm run build` exit 0.
- [x] **Verification** · Spec VP-2, VP-3, VP-4 and VP-5.

##### Manual *(covers VP-2, VP-3, VP-4, VP-5, VP-6)*

1. `npx vitest run tests/DropMenu.test.js`. Expect 1 file passing.
2. The VP-4 commands. Expect `0`, `0` and `0`.
3. `git diff -M40% --stat 23eac34 -- src/components | grep Scrim`. Expect a rename (`{shells => containers}/Scrim.vue`). The default 50% threshold shows an add and a delete, because the file gained a prop-free emit comment and two class names.
4. `git diff 23eac34 --stat -- ../docs/wiki/coding`. Expect no output.
5. Follow the User Testing Guide.

## User Testing Guide

*Rehearsed 2026-11-04: driven end to end in a headless browser at 1440 px and 390 px, 3 steps corrected.*

*Needs you: nothing.*

Setup: from `/storage/development/lioneil/diskette`, `(cd web && npm run build)`, `go build -o /tmp/diskette ./cmd/diskette`, then `/tmp/diskette serve` in the foreground (it listens on `127.0.0.1:7700`; `--port` changes it) and open `http://127.0.0.1:7700`. For the development server, run `go run ./cmd/diskette serve` in one terminal and `cd web && npm run dev` in another, then open `http://localhost:5173`. Use a browser window at 1440 px wide for steps 1 to 6 and 390 px for steps 7 and 8.

1. Look at the app bar. Expect the sidebar toggle and the brand at the start, the search trigger in the middle, and the sprint chip, the live status, the shortcuts button and the settings button at the end, in that order. Click the shortcuts button, expect the Keyboard shortcuts dialog, press Escape. Click the settings button, expect Settings, press Escape.
2. Click the search trigger, expect the command palette, press Escape. Press `/`, expect the search field to take focus.
3. Open a ticket. Open its Priority menu and its Type menu. Expect a priority mark or a type glyph on each row, arrows moving through the rows, and Escape closing each.
4. Press `C`. In the New ticket modal open Type and Priority. Expect the same glyphs on the rows. Press Escape twice.
5. On the board open the Priority filter. Expect a priority mark on each row. Open Sort, then a ticket's More actions menu (the ellipsis in the drawer). Expect each to open, move with the arrows and close on Escape.
6. Press `G` then `P`. Open a sprint's menu and a row's menu. Expect each to open and close on Escape. Open a ticket, press Add link in its Links section, then open the Kind of link menu, expect the same.
7. At 390 px open the Priority filter. Expect the menu to rise from the bottom as a sheet with a dimmed layer behind it, the sheet in front of the dimmed layer. Tap the dimmed layer above the sheet. Expect the menu to close.
8. At 390 px open the sidebar from the toggle. Expect the sidebar sheet over its own dimmed layer, and a tap on the dimmed layer above the sheet closes it.
9. Open the browser console. Expect no error and no Vue warning.
10. Stop the server with Ctrl+C.

## Confidence notes

- Import-direction reports found: 6 in 2 files (`AppBar.vue` 3, `DropMenu.vue` 3), matching the two suppression entries. No other file reports.
- High: the `AppBar` slots (the guide's own example, an unchanged DOM), the `type` and `priority` slots (they copy `DropMenu.vue:112` and `TicketMenu.vue:32`) and the `Scrim` rename (an atom with no imports, in a folder `controls/` may import).
- Medium: the `Scrim` class rename (open point 1). The built CSS keeps `.drop-menu-scrim` setting the popover layer over a zero-specificity `:where(.scrim)`, so the computed values are the old ones.
- Not verified: whether `AppBar.test.js` mounts without stubbing `useSidebar` and `useMeta` (both read `matchMedia` or `localStorage` at setup, which happy-dom supplies). If a mount warns, the step's fallback is `vi.mock` of the two composables with a `shown` ref and a `toggle` function.
- Not verified: the exact counts of `--prune-suppressions` beyond the entries named (Task 4 Step 2 reads the diff).
