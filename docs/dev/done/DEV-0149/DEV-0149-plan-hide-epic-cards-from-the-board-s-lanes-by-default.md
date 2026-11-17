# Hide epic cards from the board's lanes by default

> **For agentic workers:** REQUIRED: use the delegating skill to build this plan task by task. Steps use `- [ ]` checkboxes for tracking.

**Goal:** leave epic cards out of the board's lanes, counts, filter menus and drawer steps by default, and bring them back with a new "Show epics on the board" Switch in its own "Epics" card in the Settings modal's Board section, remembered in this browser, with the modal's copy rewritten as one set, as the spec `DEV-0149-spec-hide-epic-cards-from-the-board-s-lanes-by-default.md` in this folder states.

**Architecture:** the web board only. A new `useBoardEpics.js` holds the choice in a module-level ref saved under `diskette.board.epics` and offers `isOnBoard(ticket)`. `useBoardView`, `useBoardFilters`, `useColumnNavigation` and `useDrawerShortcuts` apply that predicate where they list or count lane tickets; `useBoard().tickets` stays whole, so search, the palette, the drawer's route and the Planning page keep every epic. A new `Switch` molecule in `controls/`, built from `ControlSelection` like `RadioOption`, is the control in Settings.

**Tech stack:** Vue 3 (`<script setup>`, composables with module-level state), Vitest with happy-dom, ESLint with the project's `local/*` rules, Stylelint, Prettier, cspell, vue-tsc.

## Global constraints

- Conventional Commits subject only, no trailers and no attribution of any kind (every subagent dispatched for this plan inherits this rule), no ticket code, phase, task or criterion number in a source file, a test name or a source commit message. A commit whose diff is only files under `docs/dev/` may name `DEV-0149`.
- No em dash or en dash anywhere, code comments included. Comments and docstrings follow `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` (an installed copy: never edit it): a JSDoc comment on each `defineProps` key, a call-signature `@type` on `defineEmits`, `@param` and `@returns` on composables.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`: `makeLayoutProps` defaults `gap` to `default` (12 px).
- When a shared default changes, update every caller that spelled out the old value, and check every caller that relied on it.
- Never add a class, a lint suppression or a rule exception only to make lint pass. Use the primitive's prop, or fix the markup.
- Before adding a component, search for its kebab-case name as an existing class: `local/no-shared-class` gives a same-named class to the new component and fails every other user of it. `grep -rnE "['\" .]switch(-[a-z]+)?['\" {]" web/src` found only comments on 2026-11-17.
- A claim that the code "already does X", in a spec, shape or brief, cites the file and the function that does it.
- A brief lists every visible change the user approved; any other visible difference is a regression to fix. The approved visible changes are: no epic card in the lanes while the setting is off, the counts without epics, the Type menu without Epic while off, the "Show epics on the board" Switch in a card titled "Epics" after the Done column card, as drawn in the mockup the user approved on 2026-11-17 at `docs/dev/in-progress/DEV-0149/progress/mockup/index.html` (values in `progress/mockup/approved.md`), the pill focus ring of `ControlSelection`, and the modal's copy: Appearance "Choose the board's colors. System follows your computer's light or dark setting.", Board "Choose which tickets the lanes show.", the switch's hint "The Planning page's Epics card lists every epic.", This board "The board reads these when `diskette serve` starts.", and the unset "You are" value "Nobody yet, set with `diskette whoami`"
- A UI brief lists the states to check in a real browser before hand-off: hover, focus, an open menu, the dark theme and 390 px. happy-dom lays nothing out, so CSS with no effect passes the unit suite.
- A claim about a library's behaviour, in a spec, plan or brief, is proven by running it with the version the repo pins.
- Servers run in the foreground and are stopped before the agent finishes; none is left running.
- Classes are named after their component in whole words (`.switch-track` in `Switch.vue`), never a `dk-` prefix; layout goes through `components/containers/`. A control's parts are its props: the hint and the errors are props of the Switch, drawn inside it. Uppercase text uses the sans face. Match Vuetify's prop names.
- Branch `feature/DEV-0149-hide-epic-cards` in `/storage/development/lioneil/diskette`, cut from an up-to-date `origin/main` after the commit that starts this ticket is pushed; no worktree. An issue found while working this ticket is fixed in this ticket and noted in `progress/`; points rise on the ticket, and only rework past 8 points splits.
- The user approved the mockup on 2026-11-17; Tasks 5 and 6 build it.
- No per-task reviewer. One whole-ticket review (Opus) runs after the last phase.
- Commands run from `/storage/development/lioneil/diskette/web`: tests `npx vitest run <files>`, the whole suite `npx vitest run`, lint `npm run lint` (ESLint, Prettier, Stylelint, cspell, vue-tsc), the lint rules' own tests `npm run lint:rules`.

## Code grounding

Layers, for every line below: the web board only. The server (`internal/`), `/api/v1`, the CLI and the MCP tools do not change: `diskette list` and `/api/v1/tickets` keep listing epics. Search (`useTicketSearch.js` in `CommandPaletteDialog.vue`, `useBoard().tickets`), the drawer's route (`useTicketRoute.js`) and the Planning page (`usePlanning*.js`, `useBoard()`) read the whole ticket list and do not change.

- Modify: `web/src/preferences.js` (`PREFERENCES`, after `done` on line 13): add `boardEpics: 'diskette.board.epics'` with the comment `// whether the board's lanes show epic cards: true or false`.
  - Storage: the value is the string `true` or `false`; restore is in `useBoardEpics.js` below.
  - Tests: covered by `web/tests/useBoardEpics.test.js`.
- Create: `web/src/composables/useBoardEpics.js`: whether the board's lanes show epics, and the predicate that applies it.
  - Reuse: `web/src/composables/useDoneWindow.js` is the shape: `restore()` in try/catch at module load, a module-level `ref`, `wire()` creating one `watch` inside a detached `effectScope(true)` on the first call, the setter swallowing a storage that throws. A new unit is needed because no composable holds a board display choice other than the Done window, whose values and meaning differ.
  - Events and docs: `@returns` on `useBoardEpics` naming `isShowingEpics` and `isOnBoard`; `@param` and `@returns` on `isOnBoard` and `restore`.
  - Composable state: `isShowingEpics` at module level; the watcher created once in a detached `effectScope(true)`, as `useDoneWindow` does; no timer or listener.
  - Storage: `PREFERENCES.boardEpics`; `localStorage.getItem` returning exactly `'true'` reads on, any other value, `null` or a throw reads off (the default).
  - Tests: `web/tests/useBoardEpics.test.js` (new); `core`.
- Modify: `web/src/composables/useBoardView.js` (`viewColumns`, lines 108 to 113): filter `ordered.value` with `isOnBoard` before `filterTickets`.
  - Reuse: `isOnBoard` from `useBoardEpics`; the existing `filterTickets`, `sortTickets` and `groupByColumn` are unchanged, so the Done window's `total` and `hidden` follow.
  - Shared defaults: `viewColumns` is read by `KanbanBoard.vue`, `useBoardFilters.js` (`shown`, `total`), `useDrawerShortcuts.js` (`step`) and `useCardMoveKeys.js` (lane names only); each now sees no hidden epic, which is the spec's intent. `useLaneSortable.js` and `useCardMoveKeys.js` compute a drop rank from `ordered` and the visible neighbours (`dropPosition` in `useDropPosition.js`), so a hidden epic between two cards keeps a valid rank.
  - Tests: `web/tests/useBoardViewEpics.test.js` (new, beside `useBoardViewDone.test.js`); `core`.
- Modify: `web/src/composables/useBoardFilters.js` (`values` on line 26, `total` on lines 75 to 78): both read `tickets.value.filter(isOnBoard)`.
  - Reuse: `menuValues` in `useTicketView.js` already keeps a chosen value that no ticket has, so a chosen `epic` stays listed while hidden.
  - Tests: `web/tests/useBoardViewEpics.test.js`; `core`.
- Modify: `web/src/composables/useColumnNavigation.js` (`countOf` on line 30): count only `tickets.value` that `isOnBoard` keeps; `total` follows.
  - Tests: `web/tests/useColumnNavigation.test.js` (extend); `core`.
- Modify: `web/src/composables/useDrawerShortcuts.js` (`step`, line 58): the fallback lane becomes `tickets.value.filter((x) => x.column === t.column && (x.code === t.code || isOnBoard(x)))`.
  - Reuse: the shown lane from `viewColumns` needs no change.
  - Tests: `web/tests/useDrawerShortcuts.test.js` (extend; it mocks `useBoard` and `useBoardView` and keeps the real `useBoardEpics`); `core`.
- Modify: `web/src/components/controls/ControlSelection.vue` (`.control-selection-input:focus-visible + .control-selection-visual`): `border-radius: 50%` becomes `border-radius: var(--radius-pill)`, so the focus ring follows a pill track, as the approved mockup draws it.
  - Shared defaults: the only other user is `RadioOption.vue` (`grep -rn "ControlSelection" web/src`), whose visual is a 16 px square, where `999px` and `50%` draw the same circle.
  - Tests: covered by the browser check of Task 5.
- Create: `web/src/components/controls/Switch.vue`: a labelled on and off switch with a hint and errors.
  - Props: `...makeControlProps()` (`label`, `hint`, `errorMessages`, `hideDetails`, `disabled`), spread as `TextField.vue` does; `defineModel({ type: Boolean, default: false })`. No option of the factory changes, so it takes no argument. Names match Vuetify's `VSwitch`.
  - Reuse: `RadioOption.vue` (a `ControlSelection` with a drawn visual and a `ControlHint`) and `TextField.vue` (the details line: `useControlHint`, `useErrorMessages`, `useControlDetails`, `useDescribedBy`, `SlideYTransition`, `ControlErrorMessages`, `ControlHint`). `ControlSelection.vue` with `type="checkbox"` already sets a single Boolean model through `useSelection.js` (`trueValue` true, `falseValue` false). New because no switch exists: no file in `web/src` has `role="switch"`.
  - Tier and composition: a molecule in `controls/`, made of `Flex` (the root: `direction="column"`, `align="start"`, `gap="none"`, so the label is a block-level box and the hint is 4 px under it; an inline label adds a line-box gap, measured 7.9 px in the mockup), `ControlSelection`, two `Sheet`s (track and thumb), `Block`, `SlideYTransition`, `ControlHint` and `ControlErrorMessages`; no native element of its own (the `input` is `ControlSelection`'s).
  - Classes: `.switch`, `.switch-track`, `.switch-thumb`, `.switch-thumb-checked`, `.switch-details`, `.switch-disabled`; none is used in `web/src` (`grep -rnE "['\" .]switch(-[a-z]+)?['\" {]" web/src` found only comments on 2026-11-17).
  - Events and docs: no `defineEmits` (the model's `update:modelValue` comes from `defineModel`); prop JSDoc from the factory; a component doc comment.
  - Tests: `web/tests/Switch.test.js` (new); `peripheral`.
- Create: `web/src/components/settings/SettingsCard.vue`: one card of a Settings section, with an optional title.
  - Props: `title` (String, default `''`), its own; no factory in `web/src/props/` declares a card title.
  - Reuse: the `Sheet` and padded `Flex` that `SettingsSection.vue` draws today (`<Sheet border rounded="default"><Flex direction="column" gap="default" class="settings-section-row">`, padding 16px 18px, 14px at `max-width: 760px`); the title's style is `.settings-modal-theme-title` in `SettingsModal.vue` (`font-size: var(--fs-ui); font-weight: 600`), which moves here; the id comes from Vue's `useId`, as `RadioGroup.vue` names its group. New because a section now holds two cards.
  - Tier and composition: a molecule in `components/settings/`, made of `Sheet` and `Flex`, with a `strong` title (an allowed text element).
  - Classes: `.settings-card-body` and `.settings-card-title` (`grep -rn "settings-card" web/src` found none on 2026-11-17); the card itself is marked `data-component="SettingsCard"`, as `SettingsSection` is, because `local/no-unstyled-class` rejects a class with no rules.
  - Events and docs: no events; a JSDoc comment on `title`; the default slot receives `{ titleId }` (the title's id, or `undefined` with no title), documented in the component comment.
  - Tests: `web/tests/SettingsModal.test.js`; `peripheral`.
- Modify: `web/src/components/settings/SettingsSection.vue` (its template's `Sheet` and `.settings-section-row`): render the slot directly in the section's `Flex` column (`gap="small"`), drop the `Sheet`, the inner `Flex` and `.settings-section-row` with its media rule, and update the component comment (a label, a line of explanation and the cards).
  - Shared defaults: its only caller is `SettingsModal.vue` (`grep -rn "SettingsSection" web/src`), whose three sections each wrap their controls in `SettingsCard` in the same task.
  - Tests: `web/tests/SettingsModal.test.js`; `peripheral`.
- Modify: `web/src/components/settings/SettingsModal.vue` (the three `SettingsSection`s, lines 50 to 105, the script's imports and line 27, and the `.settings-modal-theme-title` rule): the Appearance text, the Theme card through `SettingsCard title="Theme"` with `ButtonGroup`'s `aria-labelledby` bound to the slot's `titleId` (replacing `id="theme-lbl"`), the Board text, the Done column card, the Epics card with the `Switch` bound to `isShowingEpics` from `useBoardEpics`, the This board text and card, and the unset "You are" value.
  - Reuse: `RadioGroup`, `DescriptionList` unchanged; `useBoardEpics`.
  - Tier and composition: `SettingsModal` stays a molecule of containers, controls and `SettingsCard`; no `Divider`.
  - Tests: `web/tests/SettingsModal.test.js` (extend, and update the assertion of the old Board text); `peripheral`.
- Create: `docs/dev/in-progress/DEV-0149/progress/mockup/index.html` and `progress/mockup/styles/imago-tokens.css` (a copy of `web/src/styles/imago-tokens.css`): the static mockup, gitignored with the rest of `progress/`.
  - Reuse: the structure of `docs/dev/done/DEV-0146/progress/mockup-list/index.html` (a sticky `.mock-controls` bar of radio pills for the states, the board's tokens through the copied stylesheet, `data-theme` on `html`).

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-6 | VP-1 | Tasks 2 and 3, `web/tests/useBoardEpics.test.js`, `web/tests/useBoardViewEpics.test.js` |
| US-2 | AC-3, AC-4, AC-5 | VP-1 | Tasks 3 and 4, `web/tests/useBoardViewEpics.test.js`, `web/tests/useColumnNavigation.test.js` |
| US-3 | AC-2, AC-7, AC-8, AC-9, AC-10, AC-11 | VP-2 | Tasks 2, 3 and 6, `web/tests/useBoardEpics.test.js`, `web/tests/SettingsModal.test.js` |
| US-4 | AC-12, AC-13, AC-14 | VP-3 | Task 5, `web/tests/Switch.test.js`, Phase 3 Manual step 6 |
| US-6 | AC-18, AC-19 | VP-5 | Task 4, `web/tests/useDrawerShortcuts.test.js` |
| US-7 | AC-20, AC-21 | VP-6 | Task 3, `web/tests/useBoardViewEpics.test.js` |
| US-8 | AC-22 | VP-7 | Task 6, `web/tests/SettingsModal.test.js`, User Testing Guide step 13 |
| US-9 | AC-23, AC-24 | VP-7 | Task 3, `web/tests/useBoardViewEpics.test.js`, Phase 3 Manual step 9 |
| US-10 | AC-25, AC-29 | VP-2 | Tasks 1 and 5, `web/tests/Switch.test.js`, Phase 3 Manual step 7, User Testing Guide step 14 |
| US-11 | AC-8, AC-26, AC-27, AC-28 | VP-2 | Task 6, `web/tests/SettingsModal.test.js`, User Testing Guide step 3 |

US-5 (`exists`, AC-15 to AC-17, VP-4) has no task: Phase 3's Manual step 8 and the User Testing Guide's step 9 check that search, the palette, the link and the Planning page still find hidden epics.

## Phase 1: The mockup

A static page of the Settings modal with the new Switch, for the user to approve before the Switch is built. It is reviewed on its own and gates Phase 3.

### Task 1: Settings mockup with the Switch

**Kind:** peripheral (a static design file, outside the app)
**Breaking cases:** the hint wrapping at 390 px must start under the label text, never under the track (targets the indent); the focus ring must follow the pill track in both themes (targets the `50%` radius in `ControlSelection.vue`).

**Files:**

- Create: `docs/dev/in-progress/DEV-0149/progress/mockup/index.html`
- Create: `docs/dev/in-progress/DEV-0149/progress/mockup/styles/imago-tokens.css` (`cp web/src/styles/imago-tokens.css` into it)

**Interfaces:**

- Consumes: the tokens `--accent`, `--on-accent`, `--surface`, `--border-strong`, `--text-dim`, `--radius-pill`, `--focus-width`, `--focus-offset`, `--dur-instant`, `--ease-out` from `imago-tokens.css`.
- Produces: the approved look of `Switch.vue` (track and thumb size, colors in each state, focus ring, hint indent) and whether a `Divider` separates the Done column options from the switch.

- [x] **Step 1: Build the page.** Mirror `docs/dev/done/DEV-0146/progress/mockup-list/index.html` for the chrome: a sticky `.mock-controls` bar with radio pills for Theme (Light, Dark, setting `data-theme` on `html`), Width (Desktop: the 640 px modal on a gray page; Phone: a 390 px frame with the modal's phone layout), Switch (Off, On), Focus (None, Switch focused) and Divider (None, Divider). Draw the Settings modal as today: the title "Settings", the Appearance section with the three theme buttons, the Board section with the text "What the board's lanes show. Remembered in this browser. The button at the foot of the Done column shows the rest of its tickets.", its card holding the "Done column" radio group ("Active sprint" checked with the hint "Falls back to the last 14 days when no sprint is active.", "Last 14 days") and then the switch, and the This board section. Proposed switch: a 30 by 18 px pill track with a 1.5 px `--border-strong` border on `--surface` and a 12 px `--text-dim` thumb 2 px from the start; checked, the track is `--accent` with an `--accent` border and the thumb `--on-accent` at the end; the thumb slides in `--dur-instant` with `--ease-out`; the label "Show epics on the board" 8 px after the track at `--fs-md`; the hint "Epics are listed on the Planning page's Epics card." under the label at 12 px `--text-dim`, indented 38 px (the track plus its gap), as `RadioOption`'s hint is indented 24 px; the focus ring a `--focus-width` `--accent` outline at `--focus-offset` with a pill radius round the track.
- [x] **Step 2: Check it in a browser.** Open the file in Chrome, step through every pill of the bar, and look at 390 px for sideways scroll; fix what breaks.
- [x] **Step 3: Hand it to the user.** Give the absolute path `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0149/progress/mockup/index.html` and wait for approval. Record the approved values (track, thumb, colors, ring, divider) in `docs/dev/in-progress/DEV-0149/progress/mockup/approved.md`, which Task 5 and Task 6 read. No commit: `progress/` is gitignored.

### Testing

- [x] **Unit** · N/A: a static design file.
- [x] **Feature** · N/A: a static design file.
- [x] **Verification** · The user approved the mockup on 2026-11-17 (after two rounds: its own Epics card, the hint gap, the modal copy) (the gate for Phase 3; AC-25 is verified against it in Phase 3).

##### Manual

N/A: the user's review of the mockup is the check.

## Phase 2: The setting and the board

The choice and every board composable that lists or counts lane tickets. It can be tested on its own by setting `localStorage['diskette.board.epics']` before the Switch exists.

### Task 2: The setting

**Kind:** core (a persisted setting every board count reads)
**Breaking cases:** a saved `TRUE`, `1` or `yes` must read off, only the exact string `true` reads on (targets a loose truthiness check); a `setItem` that throws must leave the choice changed in memory and throw nothing (targets a save that rolls back or crashes).

**Files:**

- Modify: `web/src/preferences.js`
- Create: `web/src/composables/useBoardEpics.js`
- Test: `web/tests/useBoardEpics.test.js`

**Interfaces:**

- Consumes: `PREFERENCES.boardEpics` (`'diskette.board.epics'`) from `web/src/preferences.js`.
- Produces: `useBoardEpics(): { isShowingEpics: import('vue').Ref<boolean>, isOnBoard: (ticket: { type?: string }) => boolean }`, where `isOnBoard` returns `isShowingEpics.value || ticket.type !== 'epic'`.

- [x] **Step 1: Write the tests** in `web/tests/useBoardEpics.test.js`, loading a fresh module per case with `vi.resetModules()` and `await import('@/composables/useBoardEpics.js')`, as `web/tests/useDoneWindow.test.js` does in its `load` helper, with `localStorage.clear()` and `vi.restoreAllMocks()` in `beforeEach`:
  - `is off with empty storage`: `isShowingEpics.value` is `false`.
  - `restores true`: with `localStorage.setItem('diskette.board.epics', 'true')`, it is `true`.
  - `stays off for any other saved value`: for each of `TRUE`, `1`, `yes`, `false`, it is `false`.
  - `stays off when storage throws`: with `vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); })`, it is `false`.
  - `saves each change`: set `true`, `await nextTick()`, storage reads `'true'`; set `false`, `await nextTick()`, storage reads `'false'`.
  - `keeps the change when storage refuses to save`: with `setItem` throwing, set `true`, `await nextTick()`; `isShowingEpics.value` is `true` and nothing threw.
  - `leaves only epics off the board while off, and nothing while on`: `isOnBoard({ type: 'epic' })` is `false` and `isOnBoard({ type: 'feature' })` is `true`; after setting `true`, both are `true`.
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/useBoardEpics.test.js` fails on the missing module first; add a stub `useBoardEpics` returning `{ isShowingEpics: ref(true), isOnBoard: () => true }` and run again: `is off with empty storage` fails on `expected true to be false`.
- [x] **Step 3: Implement.** Add the `boardEpics` key to `PREFERENCES` after `done`, with its comment. Write `useBoardEpics.js` as `useDoneWindow.js` is written: a header comment, `restore()` returning `localStorage.getItem(PREFERENCES.boardEpics) === 'true'` inside try/catch (false on a throw), `const isShowingEpics = ref(restore())`, `wire()` with one `watch(isShowingEpics, (value) => localStorage.setItem(PREFERENCES.boardEpics, String(value)))` inside try/catch, the detached `effectScope(true)` created on the first call, and JSDoc on each function.
- [x] **Step 4: Run them, watch them pass.** `npx vitest run tests/useBoardEpics.test.js` → all pass; `npx eslint src/composables/useBoardEpics.js src/preferences.js tests/useBoardEpics.test.js` → clean.
- [x] **Step 5: Commit.** `feat(web): keep whether the board shows epics in this browser`

### Task 3: The lanes, the toolbar count and the filter menus

**Kind:** core (what the board lists and counts)
**Breaking cases:** an epic resolved inside the Done window must count in neither the Done lane's total nor its hidden count while off (targets filtering after the window); turning the setting on, then off, then on again must give the same lanes each time with the Priority sort chosen (targets a cached or sort-dependent list).

**Files:**

- Modify: `web/src/composables/useBoardView.js`
- Modify: `web/src/composables/useBoardFilters.js`
- Test: `web/tests/useBoardViewEpics.test.js`

**Interfaces:**

- Consumes: `useBoardEpics(): { isShowingEpics: Ref<boolean>, isOnBoard: (ticket: { type?: string }) => boolean }`; `useBoard(): { tickets, ordered, columns }`; `menuValues(tickets: object[], chosen: string[], pick: (ticket: object) => (string | undefined)[]): string[]` from `useTicketView.js`.
- Produces: `useBoardView().viewColumns` and `useBoardFilters().menus` and `count` with hidden epics left out; their signatures are unchanged.

- [x] **Step 1: Write the tests** in `web/tests/useBoardViewEpics.test.js`, with a `load()` helper shaped as the one in `web/tests/useBoardViewDone.test.js` (`vi.resetModules()`, set `useMeta().meta.value = { dir: '/work/a', columns }` with the columns `backlog`, `todo`, `in-progress`, `review` and `done` (`resolved: true`), set `useBoard().tickets.value`, `await nextTick()`, return `useBoardView()`, `useBoardFilters()` and `useBoardEpics()`). Tickets: `ABC-0001` feature in `in-progress` (Low), `ABC-0002` epic in `in-progress` with label `payments`, `ABC-0003` feature in `in-progress` (High), `ABC-0004` epic in `backlog`, `ABC-0005` feature in `backlog`, `ABC-0007` epic alone in `review`, `ABC-0009` feature in `done` resolved today, `ABC-0010` epic in `done` resolved today. Cases:
  - `leaves epics out of every lane while off`: the `in-progress` lane's codes are `['ABC-0001', 'ABC-0003']`, the `backlog` lane's `['ABC-0005']`.
  - `counts a lane without its epics`: the `in-progress` lane's `total` is 2.
  - `shows a lane of only epics as empty`: the `review` lane has no tickets and `total` 0.
  - `leaves a resolved epic out of the Done window`: the `done` lane's codes are `['ABC-0009']`, `total` 1, `hidden` 0.
  - `puts epics back when the setting turns on, and out again when it turns off`: with `sort.field = 'priority'`, set `isShowingEpics.value = true`: the `in-progress` lane holds 3 tickets and `review` holds `ABC-0007`; set `false`: 2 and none; set `true`: 3 again.
  - `offers no epic type while off`: the `type` menu's option values lack `'epic'`, and the `label` menu's lack `'payments'`.
  - `offers epic while on`: after `isShowingEpics.value = true`, the `type` menu's values include `'epic'`.
  - `keeps a chosen epic type listed while off`: with `filters.type = ['epic']` set on `useBoardView().filters`, the `type` menu still lists `'epic'` and every lane is empty.
  - `counts the toolbar without epics`: `count.value` is `'4 tickets'` (`ABC-0001`, `ABC-0003`, `ABC-0005` and `ABC-0009`); with `text.value = 'ABC-0001'` it is `'1 of 4 tickets'`.
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/useBoardViewEpics.test.js` → `leaves epics out of every lane while off` fails with the epic `ABC-0002` in the lane.
- [x] **Step 3: Implement.** In `useBoardView.js`, take `isOnBoard` from `useBoardEpics()` at module level beside `useDoneWindow()`, and in `viewColumns` pass `ordered.value.filter(isOnBoard)` to `filterTickets`. In `useBoardFilters.js`, take `isOnBoard` from `useBoardEpics()` and add `const onBoard = computed(() => tickets.value.filter(isOnBoard))`; `values` reads `onBoard.value` and `total` filters `onBoard.value` by the shown column names. Update the `useBoardView` and `useBoardFilters` JSDoc returns to say hidden epics are left out.
- [x] **Step 4: Run them, watch them pass.** `npx vitest run tests/useBoardViewEpics.test.js tests/useBoardViewDone.test.js tests/useBoardViewLanes.test.js tests/useBoardViewManual.test.js tests/useBoardViewPriority.test.js tests/useBoardViewRestore.test.js` → all pass (the older files hold no epic, so they are unchanged).
- [x] **Step 5: Commit.** `feat(web): leave epics out of the board's lanes, counts and filter menus by default`

### Task 4: The sidebar counts and the drawer's J and K

**Kind:** core (counts and navigation over the lanes)
**Breaking cases:** with two hidden epics in one column (`F1, E1, F2, E2, F3`) and `E1` open by link, J must open `F2` and K `F1`, and with `E2` open, J must open `F3` (targets a fallback that keeps the other epics, or drops the open one); a feature hidden by a text filter must step over a hidden epic (targets the filter fallback).

**Files:**

- Modify: `web/src/composables/useColumnNavigation.js`
- Modify: `web/src/composables/useDrawerShortcuts.js`
- Test: `web/tests/useColumnNavigation.test.js`, `web/tests/useDrawerShortcuts.test.js`

**Interfaces:**

- Consumes: `useBoardEpics(): { isShowingEpics: Ref<boolean>, isOnBoard: (ticket: { type?: string }) => boolean }`; `useBoard(): { tickets, columns }`; `useBoardView(): { viewColumns }`.
- Produces: `useColumnNavigation(): { columns, total, countOf, isolated, goTo }` with hidden epics left out of `total` and `countOf`; `useDrawerShortcuts` J and K (`next`, `previous`) stepping over hidden epics. Signatures unchanged.

- [x] **Step 1: Write the tests.**
  - In `web/tests/useColumnNavigation.test.js`, a new `describe('counting a column')` that sets `useMeta().meta.value` with the columns `backlog` and `in-progress`, and `useBoard().tickets.value` with two features and one epic in `in-progress` and one epic in `backlog`: `counts a column without its epics while off` (`countOf('in-progress')` is 2, `countOf('backlog')` 0, `total.value` 2); `counts epics while on` (after `useBoardEpics().isShowingEpics.value = true`, 3, 1 and 4). Reset with `vi.resetModules()` and dynamic imports per case, or set the ref back to `false` in `beforeEach`.
  - In `web/tests/useDrawerShortcuts.test.js`, using its `board` fixture (mocked `useBoard` and `useBoardView`) and the real `useBoardEpics`, a new `describe('J and K with hidden epics')` with `board.tickets.value = [F1, E1, F2, E2, F3]` all in `in-progress` (`E1`, `E2` of type `epic`) and `board.viewColumns.value = [{ name: 'in-progress', tickets: [F1, F2, F3] }]`: `steps from an open hidden epic to the tickets around it that are not epics` (open `E1`: `j` opens `F2`, `k` opens `F1`; open `E2`: `j` opens `F3`); `steps over a hidden epic when a filter hides the open ticket` (`viewColumns` lane `[]`, open `F1`: `j` opens `F2`); `steps through epics while they show` (`isShowingEpics.value = true`, `viewColumns` lane `[]`, open `F1`: `j` opens `E1`). Assert on `board.opened`, as the file's existing J and K cases do.
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/useColumnNavigation.test.js tests/useDrawerShortcuts.test.js` → `counts a column without its epics while off` fails with 3 for 2, and `steps from an open hidden epic` fails with `E2` opened for `F2`.
- [x] **Step 3: Implement.** In `useColumnNavigation.js`, `countOf` counts `tickets.value.filter((t) => t.column === name && isOnBoard(t))`. In `useDrawerShortcuts.js`, take `isOnBoard` from `useBoardEpics()` and make the fallback lane in `step` `tickets.value.filter((x) => x.column === t.column && (x.code === t.code || isOnBoard(x)))`; extend the comment above `step` to say hidden epics are skipped. Update both JSDoc blocks.
- [x] **Step 4: Run them, watch them pass.** Same command → all pass.
- [x] **Step 5: Commit.** `feat(web): leave hidden epics out of the sidebar counts and the drawer's J and K`

### Testing

- [x] **Unit** · `web/tests/useBoardEpics.test.js` (restore, save, throwing storage, `isOnBoard`), `web/tests/useBoardViewEpics.test.js` (lanes, totals, Done window, the switch in sequence, the Type and Label menus, the toolbar count), `web/tests/useColumnNavigation.test.js` (counts), `web/tests/useDrawerShortcuts.test.js` (J and K over hidden epics).
- [x] **Feature** · N/A: the board composables have no route or server part; Phase 3's Manual checks them in the browser.
- [x] **Verification** · Spec VP-1 (AC-1 to AC-6), VP-5 (AC-18, AC-19), VP-6 (AC-20, AC-21) hold in the browser through Phase 3's Manual, run once the Switch exists; tick after it (use the `verification` skill). 2026-11-17, scratch project in Chrome, notes in `progress/verification.md`: AC-1: pass (VP-1); AC-2: pass (VP-1); AC-3: pass (VP-1, the Done window's "N of M" by `useBoardViewEpics.test.js`); AC-4: pass (VP-1); AC-5: pass (VP-1); AC-6: pass (VP-1); AC-18: pass (VP-5); AC-19: pass (VP-5); AC-20: pass (VP-6); AC-21: pass (VP-6).

##### Manual

N/A: Phase 3's Manual checks this phase's behaviour together with the Switch, from the same scratch project.

## Phase 3: The Switch and Settings

The control, its card in Settings and the modal's copy, built from the mockup the user approved on 2026-11-17.

### Task 5: The Switch control

**Kind:** peripheral (a generic control, styled from the mockup)
**Breaking cases:** a second click must turn the model back to `false` (targets a one-way toggle); with `errorMessages` set, the input must be described by the error list and the hint must not render (targets the details wiring).

**Files:**

- Create: `web/src/components/controls/Switch.vue`
- Modify: `web/src/components/controls/ControlSelection.vue` (the focus ring's radius)
- Test: `web/tests/Switch.test.js`

**Interfaces:**

- Consumes: `ControlSelection` props `type: 'checkbox' | 'radio'`, `value`, `trueValue` (default `true`), `falseValue` (default `false`), its model, its `visual` slot `{ checked: boolean }` and default slot, attributes other than `class` and `style` going to its `input`; `Sheet` props `tag`, `border`, `borderColor: 'default' | 'strong'`, `rounded` (`'pill'`), `bgColor`; `makeControlProps(): { label, hint, errorMessages, hideDetails, disabled }`; `useControlHint(props): { hintId, hasHint }`; `useErrorMessages(props): { errorId, messages, isInvalid }`; `useControlDetails(props): { hasDetails, reservesDetails }`; `useDescribedBy({ hintId, hasHint, errorId, isInvalid, hasDetails }): { describedBy, showsHint }`.
- Produces: `<Switch v-model="on" label="…" hint="…" />`, with `modelValue: boolean` and the five control props.

- [x] **Step 1: Write the tests** in `web/tests/Switch.test.js`, mounting with `createApp` into a `div` on `document.body` as `web/tests/RadioGroup.test.js` does, with a `ref(false)` bound through `modelValue` and `onUpdate:modelValue`:
  - `is a checkbox with the switch role, named by its label`: the `input` has `type="checkbox"`, `role="switch"` and is inside a `label` whose text is the `label` prop.
  - `follows its model`: with the ref `true`, `input.checked` is `true`.
  - `turns on with a click and off with a second click`: two `input.click()` calls with a `nextTick` after each give `true`, then `false`.
  - `is described by its hint`: `aria-describedby` names the id of the element whose text is the hint.
  - `shows its errors in place of its hint`: with `errorMessages: 'Required'`, the hint is absent and `aria-describedby` names the error list's id.
  - `renders no details line with hideDetails true`: no hint element and no `aria-describedby`.
  - `does not toggle while disabled`: with `disabled: true`, the input is disabled and a click leaves the ref `false`.
- [x] **Step 2: Implement.** Write `Switch.vue` from `RadioOption.vue` and `TextField.vue`: a `Flex` root (`direction="column"`, `align="start"`, `gap="none"`) with `.switch` (and `.switch-disabled` while disabled), so the label is a block-level box: an inline label adds a line-box gap under it (7.9 px measured in the mockup, where the radio's hint is 4 px), a `ControlSelection` with `type="checkbox"`, `role="switch"`, `:disabled`, `:aria-describedby="describedBy"` and `v-model`, its `visual` slot a `Sheet tag="span" border border-color="strong" rounded="pill" class="switch-track"` holding a `Sheet tag="span" rounded="pill"` thumb with `.switch-thumb` and `.switch-thumb-checked` while checked, its default slot the label; under it a `Block` `.switch-details` with the `SlideYTransition`, `ControlErrorMessages` and `ControlHint` exactly as `TextField.vue` renders its details line. The sizes, colors, slide and hint indent are the values in `docs/dev/in-progress/DEV-0149/progress/mockup/approved.md`, drawn with tokens; the checked track color is set in `.switch-track` by `:has(.switch-thumb-checked)`, as `RadioOption.vue` colors its ring; a `@media (prefers-reduced-motion: reduce)` rule removes the slide, as `Banner.vue` has one. Change `border-radius: 50%` to `var(--radius-pill)` in `ControlSelection.vue`, as the approved mockup draws the ring round the track. In a real browser, measure the gap between the switch's label and its hint: 4 px, as `RadioOption`'s; the hint starts under the label text.
- [x] **Step 3: Show the tests can fail.** Remove `role="switch"` from the template, run `npx vitest run tests/Switch.test.js`: `is a checkbox with the switch role` fails; restore it.
- [x] **Step 4: Run them, watch them pass.** `npx vitest run tests/Switch.test.js tests/RadioGroup.test.js tests/useSelection.test.js tests/ControlAtoms.test.js tests/useControlParts.test.js` → all pass.
- [x] **Step 5: Commit.** `feat(web): add a Switch control`

### Task 6: The Epics card and the modal's copy

**Kind:** peripheral (wiring a control and copy into the Settings modal)
**Breaking cases:** toggling the switch twice must leave storage at `false` and the lanes without epics (targets a stale save); a read-only board (`can_write` false) must still show the switch (targets a write check copied from other controls); the Theme buttons must stay named by the "Theme" title once the title moves into `SettingsCard` (targets a lost `aria-labelledby`).

**Files:**

- Create: `web/src/components/settings/SettingsCard.vue`
- Modify: `web/src/components/settings/SettingsSection.vue`
- Modify: `web/src/components/settings/SettingsModal.vue`
- Test: `web/tests/SettingsModal.test.js`

**Interfaces:**

- Consumes: `useBoardEpics(): { isShowingEpics: Ref<boolean>, isOnBoard }`; `<Switch v-model label hint />` with `modelValue: boolean`; `Sheet` props `border`, `rounded`; `Flex` props `direction`, `gap`; Vue's `useId()`.
- Produces: `<SettingsCard title="…" v-slot="{ titleId }">…</SettingsCard>`, `title` optional, `titleId` the title's id or `undefined`; `SettingsSection` rendering its slot (the cards) under its text; the modal with the copy below.

The modal's copy, every string, as the user approved it on 2026-11-17:

- Appearance text: "Choose the board's colors. System follows your computer's light or dark setting."
- Theme card title: "Theme"; buttons System, Light, Dark (unchanged).
- Board text: "Choose which tickets the lanes show."
- Done column card: legend "Done column"; "Active sprint" with the hint "Falls back to the last 14 days when no sprint is active."; "Last 14 days" (unchanged).
- Epics card title: "Epics"; switch label "Show epics on the board"; hint "The Planning page's Epics card lists every epic."
- This board text: "The board reads these when `diskette serve` starts." (the `code` element stays).
- This board terms: Project, Folder, Served at, You are (unchanged); "You are" with a handle: "<handle>, set with `diskette whoami`" (unchanged); with none: "Nobody yet, set with `diskette whoami`".

- [x] **Step 1: Write the tests** in `web/tests/SettingsModal.test.js`, extending its `mount()` helper to also return `(await import('@/composables/useBoardEpics.js')).useBoardEpics()` and to accept a `meta` value it sets on `(await import('@/composables/useMeta.js')).useMeta().meta.value` before mounting:
  - `shows the Epics card after the Done column card`: the Board section has two `[data-component="SettingsCard"]` elements; the first holds the radio group, the second's `.settings-card-title` reads "Epics" and it holds an `input[role="switch"]` whose label reads "Show epics on the board".
  - `describes the switch with its hint`: its `aria-describedby` element reads "The Planning page's Epics card lists every epic."
  - `reads one set of section texts`: the Appearance, Board and This board `.settings-section-text` read, with whitespace collapsed, "Choose the board's colors. System follows your computer's light or dark setting.", "Choose which tickets the lanes show." and "The board reads these when diskette serve starts."; no section text contains "browser". Replace the existing assertion of the old Board text.
  - `says who you are not yet`: with `meta` `{ dir: '/work/a', name: 'A', key: 'A' }` and no `me`, the "You are" value reads "Nobody yet, set with diskette whoami".
  - `names the theme buttons by the Theme title`: the `ButtonGroup`'s `aria-labelledby` is the id of the `.settings-card-title` that reads "Theme".
  - `turns epics on and off from the switch`: a click sets `isShowingEpics.value` to `true` and, after `nextTick`, storage reads `'true'`; a second click gives `false` and `'false'`.
  - `shows the switch on a read-only board`: with `meta` `{ can_write: false }`, the switch is present and enabled.
- [x] **Step 2: Implement.** Create `SettingsCard.vue`: a `Sheet` (`border`, `rounded="default"`, `data-component="SettingsCard"`) holding a `Flex` (`direction="column"`, `gap="default"`, class `.settings-card-body`, padding 16px 18px, 14px under `@media (max-width: 760px)`, the values `.settings-section-row` has today), with `<strong v-if="props.title" :id="titleId" class="settings-card-title">` (`font-size: var(--fs-ui); font-weight: 600`) before `<slot :title-id="props.title ? titleId : undefined" />`, `titleId` from `useId()`; a component comment and a JSDoc comment on `title`. In `SettingsSection.vue`, render `<slot />` directly after the text in the section's `Flex`, remove the `Sheet`, the inner `Flex`, `.settings-section-row` and its media rule, and update the component comment. In `SettingsModal.vue`: import `SettingsCard`, `Switch` and `useBoardEpics`, take `isShowingEpics`; Appearance: the new text, `<SettingsCard v-slot="{ titleId }" title="Theme">` around the `ButtonGroup` with `:aria-labelledby="titleId"`, and remove the `strong`, `theme-lbl` and the `.settings-modal-theme-title` rule; Board: the new text, `<SettingsCard>` around the `RadioGroup`, then `<SettingsCard title="Epics"><Switch v-model="isShowingEpics" label="Show epics on the board" hint="The Planning page's Epics card lists every epic." /></SettingsCard>`; This board: the new text in the `#text` slot (keeping the `code` element) and `<SettingsCard>` around the `DescriptionList`; the unset "You are" value "Nobody yet, set with" plus the `code` element. Update the file's header comment to name the epics setting. Check the five states in a real browser before reporting: hover on the switch, keyboard focus on it, the dark theme, 390 px, and the Theme buttons, against `docs/dev/in-progress/DEV-0149/progress/mockup/index.html`.
- [x] **Step 3: Show the tests can fail.** Remove the `v-model` from the `Switch`, run `npx vitest run tests/SettingsModal.test.js`: `turns epics on and off from the switch` fails; restore it.
- [x] **Step 4: Run them, watch them pass.** `npx vitest run tests/SettingsModal.test.js` → all pass. Then the whole suite and the linters: `npx vitest run`, `npm run lint`, `npm run lint:rules` → all pass, exit 0.
- [x] **Step 5: Commit.** `feat(web): add the Show epics on the board switch to Settings in its own card, and tighten the modal's copy`

### Testing

- [x] **Unit** · `web/tests/Switch.test.js` (role, name, model both ways, hint, errors, `hideDetails`, disabled), `web/tests/SettingsModal.test.js` (order, hint, text, toggling and storage, read-only).
- [x] **Feature** · N/A: no route or server part; the Manual checks the board in a browser.
- [x] **Verification** · Spec VP-1, VP-2 (AC-25 by the user), VP-3, VP-4, VP-5, VP-6 and VP-7 hold in the browser, VP-7's read-only half by unit test unless a second device is at hand; tick after each check (use the `verification` skill). 2026-11-17, scratch project in Chrome at a 1910 px window (it would not resize to 1440) and a 390 px iframe, notes in `progress/verification.md`; suites after the review fixes: `npx vitest run` 1468 of 1468, `npm run lint` exit 0, `npm run lint:rules` 247 pass. AC-7 to AC-14: pass (VP-2, VP-3); AC-15 (as amended): pass (VP-4); AC-16, AC-17: pass (VP-4); AC-22: pass by unit test (`SettingsModal.test.js` "shows the switch on a read-only board"; the second-device viewer is guide step 13, the user's); AC-23, AC-24: pass (VP-7); AC-25: the user's (guide step 14; the measured track, thumb, colors, ring and indent match `progress/mockup/approved.md`); AC-26 to AC-29: pass (VP-2). The ticket's recorded case, before and after (step 3): the installed build shows the epics as cards in In progress and Backlog with "9 tickets"; the branch shows none, with "6 tickets".

##### Manual *(covers VP-1 to VP-7)*

1. Build the branch with the web: `cd /storage/development/lioneil/diskette && make build`.
2. Make the scratch project (never the source repo):

        rm -rf /tmp/epics-board && mkdir /tmp/epics-board && cd /tmp/epics-board && git init -q
        D=/storage/development/lioneil/diskette/diskette
        $D init --key ABC --name Epics
        $D new "Cart totals" --column in-progress --points 3
        $D new "Checkout" --type epic --column in-progress --label payments
        $D new "Coupon codes" --column in-progress --parent ABC-0002 --points 5
        $D new "Search" --type epic
        $D new "Facet filters" --parent ABC-0004 --points 2
        $D new "Index query" --parent ABC-0004 --points 1
        $D new "Onboarding" --type epic --column review
        $D new "Release notes" --type task --column todo
        $D new "Old migration" --column done

3. Before: run the installed build without this change, `/home/lioneil/.diskette/diskette serve --port 7799`, in the foreground and open http://127.0.0.1:7799/board in Chrome at 1440 px. Expect the ticket's recorded case, recreated: the epic `ABC-0002 Checkout` is a card in In progress beside its own ticket `ABC-0003`, as DEV-0017 is, and `ABC-0004 Search` a card in Backlog, as DEV-0094 is; the toolbar reads "9 tickets". Ctrl+C it. After: run `$D serve --port 7799` in the foreground (Ctrl+C stops it), reload, run `localStorage.clear()` in the console and reload. Record both in `docs/dev/in-progress/DEV-0149/progress/verification.md`, side by side.
4. Expect no `ABC-0002`, `ABC-0004` or `ABC-0007` card; lane counts Backlog 2, Todo 1, In progress 2, Review 0 with "Nothing here.", Done 1; the toolbar reads "6 tickets"; the sidebar's Board count reads 6. Run `localStorage.setItem('diskette.board.epics', 'junk')` and reload: the same board (VP-1).
5. Press Mod+,. Expect the Appearance text "Choose the board's colors. System follows your computer's light or dark setting.", the Board text "Choose which tickets the lanes show.", the Done column card, then a card titled "Epics" with the switch "Show epics on the board", off, and "The Planning page's Epics card lists every epic." under it, and the This board text "The board reads these when diskette serve starts."; "You are" reads "Nobody yet, set with diskette whoami" (the scratch project has no handle). Turn it on: behind the modal, `ABC-0002` appears between `ABC-0001` and `ABC-0003`, `ABC-0004` in Backlog, `ABC-0007` in Review, the toolbar reads "9 tickets". `localStorage.getItem('diskette.board.epics')` is `'true'`; reload: still on. Turn it off: `'false'` and the epics are gone (VP-2).
6. Open Settings with the keyboard, Tab to the switch: the focus ring follows the track; press Space twice: the board follows each press. In DevTools' Accessibility pane the switch reads role `switch`, name "Show epics on the board", description the hint, and its checked state (VP-3).
7. Check the switch against `docs/dev/in-progress/DEV-0149/progress/mockup/index.html` in light, dark and at 390 px: track, thumb, colors, ring and hint indent match; in the console, the switch hint's top minus its label's bottom is 4 px, the same as the "Active sprint" hint's; the modal has no sideways scroll at 390 px. The user's own side-by-side is User Testing Guide step 14 (VP-2, AC-25).
8. With the switch off: press Mod+P, type `Checkout`: `ABC-0002` is listed (typing `>` first switches the dialog to commands, which list no ticket). Open http://127.0.0.1:7799/board/ABC-0004: the drawer shows "Search". Open http://127.0.0.1:7799/planning: the Epics card lists Checkout, Search and Onboarding, as with the switch on (VP-4).
9. With the switch off, in a second terminal in `/tmp/epics-board`: `$D new "Scratch epic" --type epic --column todo` and `$D move ABC-0007 todo`. Expect Todo to stay at 1 and no card for either. Turn the switch on: Todo holds `ABC-0007`, `ABC-0008` and `ABC-0010`, in that order (a moved ticket keeps its rank), count 3, without a reload (VP-7, AC-23 and AC-24).
10. With the switch off, open http://127.0.0.1:7799/board/ABC-0001, press `j`: the drawer shows `ABC-0003`; press `k`: `ABC-0001`. Open http://127.0.0.1:7799/board/ABC-0002 (the hidden epic) and press `j`: `ABC-0003`; open it again and press `k`: `ABC-0001` (VP-5).
11. With the switch off, open the Type filter: no Epic. Turn the switch on: Epic is offered; choose it, turn the switch off: Epic stays listed and every lane reads "No tickets match the filters."; clear it: the lanes come back (VP-6).
12. Check hover, focus and the open Type menu in the dark theme and at 390 px.
13. Cleanup: Ctrl+C the server, `rm -rf /tmp/epics-board`.

## User Testing Guide

*Rehearsed 2026-11-17: driven once, no step broke (12 of 12 driven steps passed); step 10 was clarified (close the Type menu by clicking outside it) and needed no re-drive. Driven in Chrome at a 1910 px window, which would not resize to 1440 px.*
*Needs you: step 13 (a second device or browser profile that reaches this machine's LAN address, for the read-only viewer) and step 14 (the side-by-side check against the mockup you approved).*

### Setup

1. Build the branch with the web: `cd /storage/development/lioneil/diskette && make build`.
2. Make the scratch project (never the source repo):

        rm -rf /tmp/epics-board && mkdir /tmp/epics-board && cd /tmp/epics-board && git init -q
        D=/storage/development/lioneil/diskette/diskette
        $D init --key ABC --name Epics
        $D new "Cart totals" --column in-progress --points 3
        $D new "Checkout" --type epic --column in-progress --label payments
        $D new "Coupon codes" --column in-progress --parent ABC-0002 --points 5
        $D new "Search" --type epic
        $D new "Facet filters" --parent ABC-0004 --points 2
        $D new "Index query" --parent ABC-0004 --points 1
        $D new "Onboarding" --type epic --column review
        $D new "Release notes" --type task --column todo
        $D new "Old migration" --column done

3. Run `$D serve --port 7799` in the foreground (Ctrl+C stops it) and open http://127.0.0.1:7799/board in Chrome at a window 1440 px wide. In the console run `localStorage.removeItem('diskette.board.epics')` and reload.
4. Needs you (only for step 13): a second device or browser profile that reaches this machine's LAN address, with the board served as `$D serve --host 0.0.0.0 --port 7799`.

### Walkthrough *(covers VP-1 to VP-7)*

1. US-1: expect no card for `ABC-0002 Checkout` (In progress), `ABC-0004 Search` (Backlog) or `ABC-0007 Onboarding` (Review). Review reads "Nothing here.".
2. US-2: expect the lane counts Backlog 2, Todo 1, In progress 2, Review 0, Done 1, the toolbar "6 tickets" and the sidebar's Board count 6.
3. US-3, US-11: press Mod+,. Expect the Appearance text "Choose the board's colors. System follows your computer's light or dark setting." and the Board text "Choose which tickets the lanes show.", with no mention of this browser anywhere in the modal. In the Board section, the Done column card, then a card titled "Epics" holding the switch "Show epics on the board", off, with "The Planning page's Epics card lists every epic." under it, as close to its label as "Falls back to the last 14 days when no sprint is active." is to "Active sprint". The This board section reads "The board reads these when diskette serve starts." and "You are" reads "Nobody yet, set with diskette whoami".
4. US-3: turn the switch on. Behind the modal, `ABC-0002` appears between `ABC-0001` and `ABC-0003`, `ABC-0004` in Backlog and `ABC-0007` in Review; the counts read Backlog 3, In progress 3, Review 1 and the toolbar "9 tickets".
5. US-3: close Settings and reload: the epics still show and the switch is still on. Open Settings, turn it off: the epics leave the lanes and the toolbar reads "6 tickets" again.
6. US-4: close Settings, press Mod+, again and press Tab until the switch has focus: expect the focus ring round it. Press Space: the epics come back; press Space again: they go. With a screen reader on, each press reads the switch as on or off.
7. US-6: open http://127.0.0.1:7799/board/ABC-0001 and press `j`: the drawer shows `ABC-0003 Coupon codes`, skipping the hidden epic; press `k`: `ABC-0001`.
8. US-6: open http://127.0.0.1:7799/board/ABC-0002, the hidden epic, by its link. Press `j`: `ABC-0003`. Open `ABC-0002` again and press `k`: `ABC-0001`. Close the drawer.
9. US-5: press Mod+P and type `Search`: `ABC-0004 Search` is listed; pick it: the drawer opens it. Open http://127.0.0.1:7799/planning: the Epics card lists Checkout, Search and Onboarding. Go back to http://127.0.0.1:7799/board.
10. US-7: open the Type filter: Feature and Task, no Epic; the Label filter has no "payments". Turn the switch on in Settings: Type offers Epic and Label offers "payments". Choose Epic and close the menu by clicking outside it (Escape on the board clears the filters), then turn the switch off: Epic stays listed and every lane reads "No tickets match the filters.". Clear the filter: the lanes come back.
11. US-9: with the switch off, in a second terminal: `cd /tmp/epics-board && /storage/development/lioneil/diskette/diskette new "Scratch epic" --type epic --column todo`. Todo stays at 1 with no new card.
12. US-9: turn the switch on: `ABC-0010 Scratch epic` shows in Todo without a reload; turn it off again.
13. US-8 (needs you): on the second device, open `http://<this machine's LAN address>:7799/board`: the board is read-only (no New ticket button) and shows no epic. Open Settings: the switch is there; turn it on: the epics show on that device. The writer's board on this machine is unchanged.
14. US-10 (needs you): open `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0149/progress/mockup/index.html` beside Settings and compare the switch off, on and focused, in the light and dark themes and at a 390 px window: track, thumb, colors, focus ring, hint and spacing match.

### Cleanup

1. Ctrl+C the server, then `rm -rf /tmp/epics-board`.
