# Select several rows on the Planning page and move them together

**Goal:** A writer on the Planning page selects several ticket rows (checkbox, Ctrl or Command click, Shift click, X, Shift with Up or Down, Mod+A, a long press) and moves them in one action from a floating selection bar or the row menu, with one summary toast and the selection kept.

**Architecture:** Four generic units (`useMultiSelect`, `useToolbarNavigation`, `SelectionBarAction`, `SelectionBar`) hold no Planning knowledge. Planning composes them: `usePlanningSelection` is the one selection, `usePlanningRowSelect` and `usePlanningSelectionKeys` turn clicks and keys into selection changes, `usePlanningBatchMoves` writes a batch as one `saveEdit` per ticket in page order, and `PlanningSelectionBar` and the row menu start the batch. The server, API, CLI and MCP do not change.

**Tech stack:** Vue 3 `<script setup>`, Vitest with happy-dom (`npm --prefix web test`), ESLint with the local rules, Stylelint, Prettier, cspell and vue-tsc (`npm --prefix web run lint`), the Gesso tokens in `web/src/styles/imago-tokens.css`.

**Spec:** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0088/DEV-0088-spec-select-several-rows-on-the-planning-page-and-move-them.md`. **Mockup (approved 2026-12-09, selected tint (a), the `--accent-soft` fill):** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0088/mockup/index.html`, with its styles in `mockup/styles/mockup.css` and its logic in `mockup/mockup.js`.

**Branch:** `feature/DEV-0088-select-and-move-planning-rows`, from an up-to-date `origin/main`. The DEV-0088 documents are untracked or modified in the working tree, so they stay in the working tree on the switch. Run once, from `/storage/development/lioneil/diskette`:

```
git fetch origin
```

```
git switch main
```

```
git pull --ff-only origin main
```

```
git switch -c feature/DEV-0088-select-and-move-planning-rows
```

## Resolved questions

Each item names the file and function that differs from the spec, and the option the plan takes. All eight were settled on 2026-12-09 and recorded in the spec's Amendments: items 2 and 3 take the recommended addition, which Task 10 and Task 12 build; the rest stand as written.

1. **`SlideYTransition` cannot slide from the bottom.** `web/src/components/animations/SlideYTransition.vue` enters with a 4 px drop from the top, has no leave animation and no direction prop, and is used by `Checkbox.vue`, `Switch.vue` and `ControlDetails.vue`. The spec says the bar goes "inside `SlideYTransition` from the bottom". Plan: a new `SlideYReverseTransition.vue` beside it (Vuetify's name for the opposite direction), 24 px with an opacity fade on enter and leave, as the mockup's `.bar` rule draws it. `SlideYTransition` stays as it is.
2. **A position write can change a neighbor's hash.** `planRanks` in `internal/domain/move.go` gives unranked rows above the target a rank and respaces a window of neighbors when no whole rank fits, so a selected neighbor written later in the same Move to the top or bottom batch can answer 409 on a hash this batch made stale. Move to sprint is not affected: its writes rank only the target group, and the selected tickets are in other groups. Settled: on a 409, the batch fetches the ticket with `getTicket` and, when it differs from the card only in `hash`, `rank` and `updated`, retries once with the fresh hash; any other difference is a conflict, a refused ticket.
3. **`saveEdit` toasts every failure.** `fail(e)` in `useTicketWrites.js` `saveEdit` (line 247) shows a warning toast per refused write, so a batch of 12 refused writes shows 12 toasts and then the summary. The spec makes `''` silent for the success toast only, "as `move` already does". Settled: `saveEdit` also skips `fail(e)` when `said === ''`, which no existing caller passes, so the summary toast gives the reason alone.
4. **The selection order already exists.** `usePlanningRows.js` `codes.main` is the shown rows of the open, planned and backlog groups that are not collapsed, which is the order the spec gives `usePlanningSelection`. Plan: `usePlanningRows` returns a new `shownCodes(list)` and `usePlanningSelection` reads it, so one composable derives the order.
5. **Two token mismatches with the mockup.** `Checkbox.vue` draws a 14 px box and the mockup's `.row-check` is 16 px; `Flex` has no 6 px gap and the mockup's `.bar` uses one (the tokens are 4 px and 8 px). Plan: the box stays the `Checkbox` default and the bar uses `gap="x-small"`; Task 8 and Task 5 compare both in the browser.
6. **The page has no pagination.** AC-18 lists pagination as a way a row stops being shown. `usePlanningFilter.js` has none, so the rule covers a filter, a collapsed group and a live update, which the shown-codes order already handles.
7. **Moving into a collapsed group.** A moved ticket whose new group is collapsed is no longer a shown row, so the shown-rows rule drops it from the selection even though AC-18 says the selection holds the same tickets after a batch. Plan: the shown-rows rule wins.
8. **Copy the spec does not give.** Taken from the mockup, which is later than the spec: Move to the top or bottom says "its group" when the selected tickets are in one group and "their groups" otherwise; the toast for tickets already in the target reads "DEV-0042 is already in SPRINT-0003" or "Those tickets are already in SPRINT-0003" (the mockup omits the verb); the toast for tickets already at the edge reads "DEV-0042 is already at the top of its group" or "Those tickets are already at the top of their groups"; Undo toasts "Move undone". The mockup's toast lifted above the bar is a mockup device: the real `Toaster.vue` is fixed at the top center and is not changed.

## Global constraints

- Commits are Conventional Commits subjects only, with no trailer and no attribution of any kind, and name no ticket code, phase, task, criterion or docs path in source, tests or commit messages.
- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` before writing code; `docs/wiki/coding/` is an installed copy and is never edited. Every implementation and review brief includes `docs/wiki/work/review-checklist.md` verbatim.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`; `makeLayoutProps` defaults `gap` to `default` (12 px).
- Never add a class, a lint suppression or a rule exception only to make lint pass; use the primitive's prop or fix the markup.
- Before adding a component or a class, search its kebab-case name in `web/src`. Searched on 2026-12-09 with no hit: `selection-bar`, `selection-bar-action`, `planning-row-select`, `planning-row-selected`, `planning-row-selecting`, `slide-y-reverse-transition`.
- A prop a factory in `web/src/props/` declares comes from that factory, with no exception. Names follow Vuetify.
- Every `defineProps` key has a JSDoc comment, every `defineEmits` a call-signature `@type`, every composable and helper `@param` and `@returns`. A composable reads a ref or getter input with `toValue()`. A listener or timer is released in `onScopeDispose`.
- When a shared default or signature changes, every caller that spelled out the old value or relied on it is updated and checked.
- No em dash or en dash in code, comments, strings or commit messages. US spelling.
- Visible changes approved (the mockup): a checkbox before the drag handle on hover, focus, with any row selected and always below 760 px; the `--accent-soft` fill on a selected row; the floating bar with its count, Select all, two separators, Move to sprint with a chevron, Move to the top, Move to the bottom and an icon-only Clear selection; icon-only buttons below 640 px; the Move to sprint menu above the bar; the row menu titled "3 tickets". Any other visible difference is a regression to fix.
- User-visible strings, exactly: "Selected tickets", "3 selected · 8 points", "1 selected · 1 point", "Moving 2 of 3", "Select all", "Move to sprint", "Move to the top", "Move to the bottom", "Clear selection", "Select DEV-0042", "3 tickets", "Moved 3 tickets to SPRINT-0003, now 21 points", "Moved 3 tickets to the backlog", "1 done ticket is not listed there.", "Moved 3 tickets to the top of their groups", "Moved 2 of 3 tickets. DEV-0042 changed elsewhere.", "Could not move the tickets.", "Sorted by <sort>. Sort by planning order to reorder.", "Selection cleared", "DEV-0042 selected, 3 selected", "DEV-0042 deselected, 2 selected", "5 selected".
- Before hand-off, check each UI task in a real browser: hover, focus, an open menu, the dark theme and 390 px. happy-dom lays nothing out. A change that adds a shortcut, an overlay or a focus move also checks the key pressed while the Epics sheet, a modal or the drawer is open, where focus goes when the overlay closes, and Tab out of the bar.
- Any server runs in the foreground and is stopped before the agent finishes.
- The plan's code is untested until its task's test runs. A wrong snippet is fixed by the task's implementer against the real file.

## Code grounding

- Create: `web/src/composables/useMultiSelect.js`: the generic selection of codes (`selected`, `isSelected`, `toggle`, `extendTo`, `selectMany`, `clear`, `count`) over an ordered getter.
  - Reuse: none fits; `web/src/composables/useSelection.js` reads and writes one checkbox's model and is a different concern, so the new name is `useMultiSelect`. It holds no domain knowledge.
  - Events and docs: `@param` and `@returns` on the export.
  - Composable state: per call, since the Planning page holds one instance at module level in `usePlanningSelection` and a board lane or table could hold its own. The watcher is made in the caller's scope. Inputs read with `toValue()`.
  - Tests: new `web/tests/useMultiSelect.test.js`; core.
  - Layers: web only.
- Create: `web/src/composables/useToolbarNavigation.js`: the roving Tab stop and the Left, Right, Home and End keys of a toolbar.
  - Reuse: `useComponentElement` for the tray element; the roving pattern of `web/src/composables/useListNavigation.js` for focus calls.
  - Events and docs: `@param` and `@returns`; returns `onKeydown` and `onFocusin`.
  - Composable state: a `MutationObserver` made when the toolbar element appears and disconnected in `onScopeDispose`.
  - Tests: new `web/tests/useToolbarNavigation.test.js`; core.
  - Layers: web only.
- Create: `web/src/components/animations/SlideYReverseTransition.vue`: enter and leave from 24 px below with a fade.
  - Props: none; it forwards the slot to a `Transition`, as `FadeTransition.vue` does.
  - Reuse: `SlideYTransition.vue` and `FadeTransition.vue` (see Open questions item 1).
  - Tier and composition: atom in `animations/`; native `Transition` only.
  - Classes: `slide-y-reverse-transition-entering` and `slide-y-reverse-transition-leaving`, global through `:global()` as `SlideYTransition.vue` does for its class, with the comment saying why.
  - Shared defaults: none; `SlideYTransition` is untouched.
  - Tests: new `web/tests/SlideYReverseTransition.test.js`; peripheral.
  - Layers: web only.
- Create: `web/src/components/icons/IconListChecks.vue`, `IconArrowUpToLine.vue`, `IconArrowDownToLine.vue`.
  - Icons: copied verbatim from Lucide `list-checks`, `arrow-up-to-line` and `arrow-down-to-line` (`https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/<name>.svg`), the format and source-URL comment of `docs/wiki/coding/vue/icons.md`. `IconTimer`, `IconX` and `IconChevronDown` already exist in `web/src/components/icons/`.
  - Tests: peripheral; covered by the `SelectionBarAction` and `PlanningSelectionBar` tests.
  - Layers: web only.
- Create: `web/src/components/controls/SelectionBarAction.vue`: a ghost, small button with an icon, a text hidden below 640 px, and an `aria-disabled` disabled state.
  - Props: spreads `makeColorProps()` (`color`, for a later danger Delete) and `makeDisabledProps()` (`disabled`); declares `text` (visible text the component draws) and `iconOnly`. Other attributes (`aria-haspopup`, `aria-expanded`, `title`) fall through to the `Button`.
  - Reuse: `Button.vue` (`variant="ghost"`, `size="small"`); its `.button[aria-disabled='true']` rule (opacity 0.45, no `pointer-events: none`, which `:disabled` adds) keeps the title tooltip visible, so the sorted hint shows. `OverflowButton.vue` is the model for a molecule built on `Button` that passes attributes through.
  - Tier and composition: molecule in `controls/`, made of `Button`, `Block` for the text.
  - Classes: `selection-bar-action`, `selection-bar-action-text`, `selection-bar-action-trailing`, `selection-bar-action-icon-only`.
  - Events and docs: `defineEmits` with `@type {(e: 'click', event: MouseEvent) => void}`, emitted only while enabled; JSDoc on every prop; slots `icon` and `trailing` named in the component comment.
  - Tests: new `web/tests/SelectionBarAction.test.js`; peripheral with wiring tests for the click, the name and the disabled state.
  - Layers: web only.
- Create: `web/src/components/containers/SelectionBar.vue`: the floating, teleported tray with the count in a live region.
  - Props: `active` (whether the tray shows) and `text` (the count it draws); no factory prop applies. `aria-label` is a plain attribute split with `useSplitAttrs`.
  - Reuse: imago's `SelectionBar.vue` (`/storage/development/lioneil/imago/frontend/src/components/controls/SelectionBar.vue`: strip, tray, `Teleport to="body"`, z-index below dialogs); `Sheet.vue`, `Flex.vue`, `Divider.vue` (`vertical`) from `components/display/`; `DropMenu.vue`'s `Teleport to="body"` for the target.
  - Tier and composition: container in `containers/`, made of `Flex`, `Sheet`, `SlideYReverseTransition` and `Block`; no native element but the live region's `Block tag="span"`.
  - Classes: `selection-bar`, `selection-bar-tray`, `selection-bar-actions`, `selection-bar-count`.
  - Events and docs: no event; JSDoc on both props and the slot.
  - Composable state: `useToolbarNavigation` on the tray.
  - Tests: new `web/tests/SelectionBar.test.js`; core for the keys and the live region, peripheral for the markup.
  - Layers: web only.
- Create: `web/src/composables/usePlanningSelection.js`: the Planning page's one selection over the shown rows, with points and announcements.
  - Reuse: `useMultiSelect`; `usePlanningRows.shownCodes('main')` for the order; `usePlanningFilter.shownRowsFor` for a group's rows; `useAnnounce`, `useMeta.canWrite`.
  - Events and docs: `@param` and `@returns` on the export.
  - Composable state: one module-level instance made in a detached `effectScope(true)`, once, as `usePlanningCollapse.js` makes its watchers; cleared when the Planning page unmounts and never stored, so no `PREFERENCES` key.
  - Storage: none; a reload starts empty.
  - Tests: new `web/tests/usePlanningSelection.test.js`; core.
  - Layers: web only.
- Create: `web/src/composables/usePlanningRowSelect.js`: a row's click, mouse and long-press handlers.
  - Reuse: `useLongPress` (`web/src/composables/useLongPress.js`) bound as `KanbanCard.vue` binds it; `useTicketRoute.open`.
  - Events and docs: `@param` and `@returns`.
  - Tests: new `web/tests/usePlanningRowSelect.test.js`; core.
  - Layers: web only.
- Create: `web/src/composables/usePlanningSelectionKeys.js`: X, Shift with Up or Down and Mod+A on a focused row, and the capture-phase Escape.
  - Reuse: `useShortcutTable.findRow`; `usePlanningRows.stepFrom`; `useOverlay.isAnyOpen`; `useEpicsSheetState.sheetOpen`; `useEscapeClose.js` for the capture listener shape.
  - Composable state: the window listener is added in `onMounted` and removed in `onScopeDispose`.
  - Tests: new `web/tests/usePlanningSelectionKeys.test.js`; core.
  - Layers: web only.
- Create: `web/src/composables/usePlanningTargets.js`: the Move to sprint items, taken out of the row menu.
  - Reuse: the `targets(from)` function of `usePlanningRowMenu.js` (lines 54 to 65), moved as it is.
  - Shared defaults: callers are `usePlanningRowMenu.js` and `PlanningSelectionBar.vue`; the row menu tests pass unchanged.
  - Tests: extends `web/tests/usePlanningRowMenu.test.js` (unchanged cases) and the new `web/tests/usePlanningTargets.test.js`; peripheral (a move).
  - Layers: web only.
- Create: `web/src/composables/usePlanningBatchMoves.js`: Move to sprint, Move to the top and Move to the bottom for the selection, with progress and one summary.
  - Reuse: `useTicketWrites.saveEdit` as `usePlanningRowMoves.send` calls it (lines 132 to 157); `usePlanningRowMoves.toEdge` (lines 225 to 238) for the part and `placeAmong` arithmetic; `useLiveUpdates.hold` and `release` as `usePlanningSortable.js` calls them; `useToast`, `useAnnounce`, `useFormat.count`.
  - Composable state: `progress` and `isBusy` at module level, since the bar and the row menu read one batch.
  - Events and docs: `@param` and `@returns`.
  - Tests: new `web/tests/usePlanningBatchMoves.test.js`, seeded as `web/tests/usePlanningRowMoves.test.js` seeds; core.
  - Layers: web only. The server already does the job per ticket: the PATCH route `edit` in `internal/httpserver/writes.go` (line 175) takes `sprint` and `position`, and the CLI's `diskette sprint add SPRINT CODE...` and `diskette sprint remove CODE...` (`internal/cli/sprint.go`, lines 153 and 175) move several tickets.
- Create: `web/src/components/planning/PlanningSelectionBar.vue`: the bar's Planning actions.
  - Props: none; it reads the selection and the batch from composables.
  - Reuse: `SelectionBar`, `SelectionBarAction`, `DropMenu` with the `#trigger` slot as `SprintGroup.vue` (lines 107 to 111) uses it, `usePlanningTargets`.
  - Tier and composition: organism in `planning/`; one instance in `PlanningMainWindow.vue`.
  - Classes: none.
  - Icons: `IconListChecks`, `IconTimer`, `IconChevronDown`, `IconArrowUpToLine`, `IconArrowDownToLine`, `IconX`.
  - Tests: new `web/tests/PlanningSelectionBar.test.js`; peripheral with wiring tests.
  - Layers: web only.
- Modify: `web/src/composables/usePlanningRows.js` (`usePlanningRows`): returns `shownCodes(list)`, the shown codes of `main` or `closed`.
  - Shared defaults: callers `usePlanningNavigation.js` and `PlanningRows.vue` use `isTabbable`, `stepFrom` and `remember` only, so nothing changes for them. Tests: extends `web/tests/usePlanningRows.test.js`; peripheral.
- Modify: `web/src/components/planning/PlanningRow.vue` and `PlanningRows.vue`: the checkbox, the selected tint, the hidden "selected", the `selectable` prop.
  - Props: `PlanningRow` gains `selectable` (Boolean); `PlanningRows` passes it from `usePlanningSelection().canSelect` and `list === 'main'`. The `Checkbox` takes `hideDetails` from `makeControlProps`; no prop is written by hand.
  - Reuse: `Checkbox.vue` (`hide-details`, attributes pass to the `<input>` through its `useSplitAttrs`), `VisuallyHidden` as the row already uses it.
  - Tier and composition: no native element added; the `Checkbox` is drawn before the `Button`, as a child of the row's `Flex`.
  - Classes: `planning-row-select`, `planning-row-selected`, `planning-row-selecting`, searched with no hit.
  - Tests: extends `web/tests/PlanningRow.test.js` and `web/tests/PlanningRows.test.js`; peripheral.
- Modify: `web/src/composables/usePlanningSortable.js` (`create`): `filter` becomes `'[data-actions], [data-select]'`, so a press on the checkbox never starts a drag. Covered by User Testing Guide step 5.
- Modify: `web/src/components/planning/PlanningMainWindow.vue`: binds `usePlanningSelectionKeys`, clears the selection on unmount, places `PlanningSelectionBar`. Tests: extends `web/tests/PlanningMainWindow.test.js`; peripheral.
- Modify: `web/src/composables/useShortcutTable.js` (`GROUPS`, `matches`): a `planning-selection` group titled "Selection", and a `shift` rule for a plain-key row. Tests: extends `web/tests/useShortcutTable.test.js` and `web/tests/ShortcutsModal.test.js`; core.
- Modify: `web/src/composables/useTicketWrites.js` (`saveEdit`, line 231): no toast when `said` is `''`. Shared defaults: every caller passes text (`usePlanningRowMoves.js` lines 125, 148 and 214, the drawer's field saves), so none changes. Tests: extends `web/tests/useTicketWrites.test.js`; core.
- Modify: `web/src/composables/usePlanningRowMoves.js` (`settleConflict`, line 110): exported, with `{ warn = true }`. Shared defaults: the three internal callers pass only a code and keep the warning; the `usePlanningRowMenu` tests mock the module, so they pass unchanged. Tests: extends `web/tests/usePlanningRowMoves.test.js`; core.
- Modify: `web/src/composables/usePlanningRowMenu.js` (`targets`, `items`, `pick`): `targets` goes to `usePlanningTargets`; `items` and `pick` handle a selection. Tests: extends `web/tests/usePlanningRowMenu.test.js`; core.
- Layers: web only. The server, the API, the CLI and the MCP tools do not change: every move is one `PATCH /api/v1/tickets/{code}` that `internal/httpserver/writes.go` `edit` already serves, and the CLI and MCP already move tickets one at a time and in groups (`diskette sprint add`, `diskette sprint remove`).

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2 | VP-1 | Task 6, Task 8, `web/tests/PlanningRow.test.js`, `web/tests/usePlanningSelection.test.js` |
| US-2 | AC-2, AC-3, AC-7 | VP-1 | Task 7, Task 8, `web/tests/usePlanningRowSelect.test.js` |
| US-3 | AC-4, AC-5, AC-10 | VP-2 | Task 2, Task 9, `web/tests/usePlanningSelectionKeys.test.js`, `web/tests/useToolbarNavigation.test.js` |
| US-4 | AC-1, AC-6, AC-11 | VP-1, VP-3 | Task 4, Task 5, Task 7, Task 8 |
| US-5 | AC-8, AC-9, AC-11, AC-15 | VP-3 | Task 3, Task 4, Task 5, Task 13, `web/tests/PlanningSelectionBar.test.js` |
| US-6 | AC-12, AC-13, AC-15 | VP-4 | Task 10, Task 12, Task 13, `web/tests/usePlanningBatchMoves.test.js` |
| US-7 | AC-14 | VP-4 | Task 12, Task 13 |
| US-8 | AC-16 | VP-4 | Task 11, Task 14, `web/tests/usePlanningRowMenu.test.js` |
| US-9 | AC-15, AC-17 | VP-5 | Task 10, Task 12 |
| US-10 | AC-5, AC-18 | VP-2, VP-4, VP-5 | Task 6, Task 9, Task 12 |
| US-11 | AC-19 | VP-6 | Task 6, Task 12, `web/tests/usePlanningSelection.test.js` |
| US-12 | AC-20 | VP-6 | Task 6, Task 7, Task 9, Task 13 |
| US-13 | AC-21 | VP-2 | Task 9, `web/tests/useShortcutTable.test.js`, `web/tests/ShortcutsModal.test.js` |
| US-14 | sibling, DEV-0089 | none | not built here |
| US-15 | sibling, DEV-0090 | none | not built here |
| US-16 | exists | none | the User Testing Guide names `diskette sprint add` and `diskette sprint remove` |

## Phase 1: Generic selection primitives

`useMultiSelect`, `useToolbarNavigation`, the transition, three icons, `SelectionBarAction` and `SelectionBar`. They ship alone: nothing on the Planning page uses them yet, and each has its own unit or component test.

### Task 1: useMultiSelect

**Kind:** core (every selection rule runs through it)
**Breaking cases:** a range from a later anchor to an earlier row adds the rows in between in `order`'s order (targets a range that only runs downward); `extendTo` with no anchor toggles that one row and sets the anchor (targets an empty-anchor crash); a code that leaves `order` and returns is not selected again (targets a watcher that only hides it); `toggle` of a code not in `order` does nothing (targets a closed row being selected).

**Files:**

- Create: `web/src/composables/useMultiSelect.js`
- Test: `web/tests/useMultiSelect.test.js`

**Interfaces:**

- Consumes: `order: MaybeRefOrGetter<string[]>`, the codes that can be selected, in range order.
- Produces: `useMultiSelect(order) => { selected: ComputedRef<string[]> (readonly, in order's order), isSelected(code): boolean, toggle(code): void (sets the anchor), extendTo(code): void (adds every code from the anchor to code, keeps the anchor), selectMany(codes: string[]): void, clear(): void, count: ComputedRef<number> }`.

- [x] **Step 1: Write the failing tests** in `web/tests/useMultiSelect.test.js` with `order` a `ref(['a','b','c','d','e'])`: `toggle` adds then removes; `selected` is in `order`'s order whatever the click order; `extendTo('d')` after `toggle('b')` selects `b,c,d`; `extendTo('a')` after `toggle('d')` selects `a,b,c,d` and the anchor stays `d`, so a later `extendTo('e')` selects `d,e` as well; `extendTo('c')` with no anchor selects only `c`; `toggle('z')` for a code outside `order` leaves `count` at 0; removing `c` from `order` drops it, and putting it back does not select it again; `selectMany(['b','x'])` keeps only `b`.
- [x] **Step 2: Run it, watch it fail** (assertions fail against a stub that returns an empty object):

  ```
  npm --prefix web test -- tests/useMultiSelect.test.js
  ```

- [x] **Step 3: Implement.** Hold a `shallowRef(new Set())` replaced on every change and a plain `anchor` variable. `selected` is `computed(() => codes().filter((c) => chosen.value.has(c)))`. A `watch(codes, ...)` rebuilds the set with only the codes still in `order` and clears `anchor` when it left, so a returning code stays unselected. The range is the easy part to get wrong:

  ```js
  const extendTo = (code) => {
    const list = codes();
    const to = list.indexOf(code);
    if (to < 0) return;
    const from = list.indexOf(anchor);
    if (from < 0) return toggle(code);
    const [low, high] = from < to ? [from, to] : [to, from];
    chosen.value = new Set([...chosen.value, ...list.slice(low, high + 1)]);
  };
  ```

  `toggle` returns when `code` is not in `codes()`, adds or removes the code and sets `anchor = code`. JSDoc `@param` and `@returns`; read `order` with `toValue()`.
- [x] **Step 4: Run it, watch it pass:**

  ```
  npm --prefix web test -- tests/useMultiSelect.test.js
  ```

  Then break the `from < 0` line, run it to see the no-anchor test fail, and restore it.
- [x] **Step 5: Commit:** `feat(web): add a generic multi-select composable`.

### Task 2: useToolbarNavigation

**Kind:** core (focus and keys of every bar)
**Breaking cases:** the only enabled button after the focused one is disabled, so Right goes around to the first enabled button (targets a wrap-around that stops on a disabled button); the focused button becomes disabled while it holds the Tab stop, so the next enabled button takes `tabindex="0"` (targets a stop left on a disabled button, which makes the bar unreachable by Tab).

**Files:**

- Create: `web/src/composables/useToolbarNavigation.js`
- Test: `web/tests/useToolbarNavigation.test.js`

**Interfaces:**

- Consumes: `toolbar: MaybeRefOrGetter<HTMLElement | undefined>`, the toolbar element.
- Produces: `useToolbarNavigation(toolbar) => { onKeydown(e: KeyboardEvent): void, onFocusin(e: FocusEvent): void }`. A button is disabled when `button.disabled` is true or its `aria-disabled` is `"true"`.

- [x] **Step 1: Write the failing tests** with a real `<div><button>A</button><button>B</button><button disabled>C</button><button>D</button></div>` in happy-dom and the composable run in an `effectScope`: after `nextTick` only the first button has `tabindex="0"` and the rest `-1`; Right from A focuses B, Right from D wraps to A, Left from A wraps to D, Right from B skips the disabled C and focuses D; Home focuses A and End focuses D; a key with Shift, Ctrl, Alt or Meta does nothing; a focus on D moves the stop to D (`onFocusin`); setting `aria-disabled="true"` on the stop button moves the stop to the next enabled one (await the `MutationObserver`, `await new Promise((r) => setTimeout(r))`); removing `disabled` from every button after all were disabled gives the first enabled button the stop again.
- [x] **Step 2: Run it, watch it fail:**

  ```
  npm --prefix web test -- tests/useToolbarNavigation.test.js
  ```

- [x] **Step 3: Implement** in `web/src/composables/useToolbarNavigation.js`. `buttons()` lists `toolbar.querySelectorAll('button')`. `sync()` keeps a private `stop` element: when it is missing or disabled it becomes the next enabled button after its old index, wrapping, else the first enabled one; then it sets `tabindex` to `'0'` on the stop and `'-1'` on every other button. A `watch(() => toValue(toolbar), ..., { flush: 'post', immediate: true })` disconnects the old observer and, for a new element, calls `sync()` and observes it with `{ subtree: true, childList: true, attributes: true, attributeFilter: ['disabled', 'aria-disabled'] }` (`tabindex` is not filtered, so `sync` cannot loop); `onScopeDispose` disconnects. The key handler is:

  ```js
  const onKeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const steps = { ArrowLeft: -1, ArrowRight: 1 };
    if (!(e.key in steps) && e.key !== 'Home' && e.key !== 'End') return;
    const enabled = buttons().filter((b) => !isDisabled(b));
    const at = enabled.indexOf(e.target.closest('button'));
    if (at < 0) return;
    e.preventDefault();
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? enabled.length - 1 : (at + steps[e.key] + enabled.length) % enabled.length;
    enabled[to].focus();
  };
  ```

  `onFocusin` sets `stop` to the focused enabled button and calls `sync()`.
- [x] **Step 4: Run it, watch it pass** (the same command), then break the skip-disabled filter, watch the Right-skips test fail, and restore it.
- [x] **Step 5: Commit:** `feat(web): add roving keys for a toolbar`.

### Task 3: Transition and icons

**Kind:** peripheral (a transition and three copied icons)
**Breaking cases:** N/A: mechanical copies and a CSS-only transition; the slide is checked in the browser states below.

**Files:**

- Create: `web/src/components/animations/SlideYReverseTransition.vue`
- Create: `web/src/components/icons/IconListChecks.vue`, `web/src/components/icons/IconArrowUpToLine.vue`, `web/src/components/icons/IconArrowDownToLine.vue`
- Test: `web/tests/SlideYReverseTransition.test.js`

**Interfaces:**

- Consumes: the default slot.
- Produces: `<SlideYReverseTransition>`, which enters and leaves with `translateY(24px)` and `opacity: 0` over `var(--dur-slow)` with `var(--ease-out)`, the mockup's `.bar` rule; each icon is a template-only `<svg>` as `IconTimer.vue` is.

- [x] **Step 1: Write the test.** Covered by: a mount of a `v-if` child inside the transition adds `slide-y-reverse-transition-entering` while entering and `slide-y-reverse-transition-leaving` while leaving (`Transition` hooks in happy-dom do not run animations, so assert the class names on the element after toggling, with `nextTick`).
- [x] **Step 2: Implement.** `SlideYReverseTransition.vue` mirrors `FadeTransition.vue`: a `Transition` with `enter-active-class` and `leave-active-class` and two keyframes whose `from` and `to` states are the 24 px offset and `opacity: 0`; the classes are defined through `:global()` with a comment that the class is applied by `Transition` to a slot root, as `SlideYTransition.vue` does. Under `prefers-reduced-motion: reduce` it adds no rule, so the page's global reduced-motion rule cuts the animation and the bar appears and leaves with no slide. Fetch each icon from its Lucide URL and keep the children unchanged, with a comment above the template that names the icon and its Lucide URL, and the attributes of `IconSearch.vue`.
- [x] **Step 3: Run it:**

  ```
  npm --prefix web test -- tests/SlideYReverseTransition.test.js
  ```

  Then run `npm --prefix web run lint:js` and fix what it reports without a suppression.
- [x] **Step 4: Commit:** `feat(web): add a bottom slide transition and three icons`.

### Task 4: SelectionBarAction

**Kind:** peripheral (a molecule built on `Button`), with wiring tests for the click and the name
**Breaking cases:** a click while `disabled` emits nothing and the button keeps focus (targets a disabled state that still fires); the accessible name is `text` while the visible text is hidden (targets an icon-only button with no name).

**Files:**

- Create: `web/src/components/controls/SelectionBarAction.vue`
- Test: `web/tests/SelectionBarAction.test.js`

**Interfaces:**

- Consumes: `Button` props `variant` (`'ghost'`), `size` (`'small'`), `color`; the `makeColorProps()` and `makeDisabledProps()` factories.
- Produces: `<SelectionBarAction text color disabled iconOnly>` with slots `icon` and `trailing`, event `click(event: MouseEvent)`; the root `Button` has `aria-label` and `title` equal to `text` and `aria-disabled="true"` while disabled.

- [x] **Step 1: Write the tests.** The root is a `button` with `aria-label="Move to sprint"` and `title="Move to sprint"`; a click emits `click` once; with `disabled: true` the button has `aria-disabled="true"` and no `disabled` attribute, a click emits nothing, and a `title` attribute from the caller replaces the default title (the sorted hint); `iconOnly` adds `selection-bar-action-icon-only`; the text span is present with `iconOnly` false and absent with it true; `aria-haspopup` and `aria-expanded` reach the button.
- [x] **Step 2: Implement.** Spread `...makeColorProps()` and `...makeDisabledProps()`, declare `text` (String, JSDoc "visible text the component draws") and `iconOnly` (Boolean), `defineEmits` with a call-signature `@type` for `click`. Template: a `Button` with `variant="ghost" size="small" :color="props.color" :aria-label="props.text" :title="props.text" :aria-disabled="props.disabled || undefined" class="selection-bar-action"` and `@click="onClick"`, where `onClick` emits only when not disabled; slot `icon` first, then `<Block v-if="!props.iconOnly" tag="span" class="selection-bar-action-text">{{ props.text }}</Block>`, then slot `trailing` in a `Block tag="span" class="selection-bar-action-trailing"`. Scoped styles: below 640 px `.selection-bar-action-text` and `.selection-bar-action-trailing` are `display: none` and the button padding is `7px 9px`; `.selection-bar-action-icon-only` padding is `7px` at every width; both padding rules chain the `Button`'s own class so they beat its single-class `.button-small` padding, and no lint suppression is added. `Button`'s `:slotted(svg)` rule already sizes icons to 18 px.
- [x] **Step 3: Run it:**

  ```
  npm --prefix web test -- tests/SelectionBarAction.test.js
  ```

- [x] **Step 4: Commit:** `feat(web): add the selection bar action button`.

### Task 5: SelectionBar

**Kind:** core for the live region and the keys, peripheral for the markup
**Breaking cases:** the tray is absent while `active` is false and leaves the DOM after the leave transition (targets a tray kept mounted and still tabbable); the live region's text changes when `text` changes (targets a region read once); Right moves between the enabled buttons of the slot (targets keys bound to the wrong element).

**Files:**

- Create: `web/src/components/containers/SelectionBar.vue`
- Test: `web/tests/SelectionBar.test.js`

**Interfaces:**

- Consumes: `useToolbarNavigation(toolbar) => { onKeydown, onFocusin }` (Task 2), `SlideYReverseTransition` (Task 3), `useSplitAttrs() => { rootAttrs, elementAttrs }`.
- Produces: `<SelectionBar active text aria-label>` with a default slot for the actions.

- [x] **Step 1: Write the failing tests** in `web/tests/SelectionBar.test.js`, querying `document.body` because the bar is teleported: with `active: false` there is no `[role="toolbar"]`; with `active: true` and `aria-label: 'Selected tickets'` the toolbar has that name; a `[aria-live="polite"]` element reads `text` and updates when `text` changes; two slotted buttons become one Tab stop (first `tabindex="0"`, second `-1`); `keydown` Right on the first focuses the second; a `Divider` with `vertical` in the slot renders an `hr[aria-orientation="vertical"]`.
- [x] **Step 2: Run it, watch it fail:**

  ```
  npm --prefix web test -- tests/SelectionBar.test.js
  ```

- [x] **Step 3: Implement.** `defineOptions({ inheritAttrs: false })`; `rootAttrs` go to the strip and `elementAttrs` to the tray. Template, from the mockup's `.bar-wrap` and `.bar` rules and imago's `SelectionBar.vue`:

  ```
  Teleport(to="body")
    Flex.selection-bar(justify="center", gap="none", v-bind=rootAttrs)
      SlideYReverseTransition
        Sheet.selection-bar-tray(v-if=active, ref=tray, role="toolbar", border, border-color="strong", rounded="default", elevation="float", v-bind=elementAttrs, @keydown, @focusin)
          Flex.selection-bar-actions(align="center", gap="x-small")
            Block.selection-bar-count(tag="span", aria-live="polite") {{ text }}
            slot
  ```

  Scoped CSS from the mockup: `.selection-bar` is `position: fixed; left: 0; right: 0; bottom: calc(20px + env(safe-area-inset-bottom)); z-index: var(--z-sheet); pointer-events: none`, so a menu (`--z-popover`) and a dialog (`--z-modal`) cover it; `.selection-bar-tray` is `pointer-events: auto; max-width: calc(100% - 24px); padding: 8px 10px; overflow-x: auto; scrollbar-width: thin`; `.selection-bar-actions` is `min-width: max-content` and its slotted children `flex-shrink: 0`, so the tray scrolls inside itself and the page never scrolls sideways; `.selection-bar-count` is `padding: 0 8px; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap`. The tray element for `useToolbarNavigation` is `useComponentElement(trayRef)`. JSDoc both props and the slot.
- [x] **Step 4: Run it, watch it pass** (the same command), then remove the `v-if="active"` binding, watch the absence test fail, and restore it.
- [x] **Step 5: Commit:** `feat(web): add a floating selection bar`.

### Testing

- [x] **Unit** · `web/tests/useMultiSelect.test.js` (toggle, range both ways, no anchor, drop, order, outside codes), `web/tests/useToolbarNavigation.test.js` (each key, wrap, skip, hand-over); run `npm --prefix web test`.
- [x] **Feature** · `web/tests/SelectionBar.test.js`, `web/tests/SelectionBarAction.test.js` and `web/tests/SlideYReverseTransition.test.js`: the tray, the live region, the toolbar name, the keys, the disabled state; run `npm --prefix web run lint` with no warning.
- [x] **Verification** · N/A: nothing user-facing ships in this phase. Spec VP-2 (bar keys) and VP-3 (the bar) are proven in Phase 3, where the bar mounts.

##### Manual *(covers no VP: the units have no page yet)*

1. N/A: the primitives are not mounted on a page until Phase 3.

## Phase 2: Planning selection state and rows

The one Planning selection, the checkbox and tint on each row, and the keys. It ships alone: a writer can select rows with every gesture and read the count in the announcements, and no bar exists yet.

### Task 6: usePlanningSelection

**Kind:** core (the page's selection rules)
**Breaking cases:** a ticket in a closed sprint, a collapsed group or a filtered-out row is not selectable (targets an order built from every group); the 5 points of a selected ticket with `points` undefined count as 0 (targets `NaN`); a viewer's `toggle` selects nothing (targets a missing write check).

**Files:**

- Modify: `web/src/composables/usePlanningRows.js`
- Create: `web/src/composables/usePlanningSelection.js`
- Test: `web/tests/usePlanningRows.test.js`, `web/tests/usePlanningSelection.test.js`

**Interfaces:**

- Consumes: `usePlanningRows()` now also returning `shownCodes(list: 'main' | 'closed'): string[]`; `useMultiSelect(order)` (Task 1); `usePlanningFilter().shownRowsFor(group)`; `usePlanningGroups().groupOf(code)`; `useMeta().canWrite`; `useAnnounce().announce(text)`; `useFormat().count(n, noun)`.
- Produces: `usePlanningSelection() => { selected, count, points: ComputedRef<number>, text: ComputedRef<string>, canSelect: ComputedRef<boolean>, isSelected(code), toggle(code), extendTo(code), selectGroup(group), selectAll(), clear() }`. `text` is `"3 selected · 8 points"` built from `count(n, 'point')`.

- [x] **Step 1: Write the failing tests.** In `usePlanningRows.test.js`: `shownCodes('main')` lists the active, planned and backlog codes in page order, skips a collapsed group and a filtered-out row, and `shownCodes('closed')` is empty while Closed sprints is shut. In `usePlanningSelection.test.js` (modules reloaded with `vi.resetModules()`, seeded as `usePlanningRowMenu.test.js` `load` seeds, sprints `SPRINT-0001` closed, `SPRINT-0002` active, `SPRINT-0003` planned): `selectAll` selects no closed-sprint ticket and `count` matches the shown rows; `toggle` of a closed row selects nothing; `extendTo` across the active sprint and the backlog selects the rows between in page order; a filter change drops the rows it hides; collapsing a group drops its rows; `points` of tickets with 3, 5 and no points is 8; `text` reads "3 selected · 8 points" and, for one 1-point ticket, "1 selected · 1 point"; a viewer (`can_write: false`) selects nothing; the announcer reads "DEV-0042 selected, 3 selected", "DEV-0042 deselected, 2 selected", "5 selected" after `extendTo`, `selectAll` and `selectGroup`, and "Selection cleared" after `clear` (and nothing when the selection was empty).
- [x] **Step 2: Run them, watch them fail:**

  ```
  npm --prefix web test -- tests/usePlanningRows.test.js tests/usePlanningSelection.test.js
  ```

- [x] **Step 3: Implement.** In `usePlanningRows.js` add `shownCodes: (list) => codes[list].value` to the return and the JSDoc `@returns`. In `usePlanningSelection.js` make the instance once at module level, in a detached scope, as `usePlanningCollapse.js` does:

  ```js
  /** @type {import('vue').EffectScope | undefined} */
  let scope;
  let state;
  const wire = () => {
    const { shownCodes } = usePlanningRows();
    const { canWrite } = useMeta();
    state = useMultiSelect(() => (canWrite.value ? shownCodes('main') : []));
  };
  ```

  Each function of the returned object announces after it acts: `toggle(code)` says `${code} ${now ? 'selected' : 'deselected'}, ${count} selected`; `extendTo`, `selectAll` and `selectGroup(group)` say `${count} selected`; `clear` says "Selection cleared" when `count > 0`. `selectGroup` calls `selectMany(shownRowsFor(group).map((t) => t.code))`; `selectAll` calls `selectMany(shownCodes('main'))`. `points` sums `points ?? 0` over `tickets` found by `selected`. JSDoc `@returns`.
- [x] **Step 4: Run them, watch them pass** (the same command), then change `canWrite.value ? ... : []` to the list alone, watch the viewer test fail, and restore it.
- [x] **Step 5: Commit:** `feat(web): add the Planning page selection`.

### Task 7: usePlanningRowSelect

**Kind:** core (the click rules)
**Breaking cases:** Ctrl click on a closed-sprint row opens the ticket as a plain click does (targets a modifier that selects anyway); Shift click with no anchor selects that one row (targets an empty range); a long press on a viewer's row swallows no click (targets handlers bound for everyone).

**Files:**

- Create: `web/src/composables/usePlanningRowSelect.js`
- Test: `web/tests/usePlanningRowSelect.test.js`

**Interfaces:**

- Consumes: `usePlanningSelection()` (Task 6), `useLongPress(onPress)`, `useTicketRoute().open(code)`. The busy guard (no modifier click or long press while a batch runs) joins in Task 12, where `isBusy` exists.
- Produces: `usePlanningRowSelect(code: MaybeRefOrGetter<string>, isSelectable: MaybeRefOrGetter<boolean>) => { isSelected: ComputedRef<boolean>, isSelecting: ComputedRef<boolean>, onClick(e: MouseEvent): void, onMousedown(e: MouseEvent): void, onChange(): void, pressAttrs: ComputedRef<Record<string, Function>> }`.

- [x] **Step 1: Write the failing tests** with a fake event `{ ctrlKey, metaKey, shiftKey, preventDefault }` and the selectable getter: a plain click calls `open(code)` and selects nothing; Ctrl click toggles and does not open; Meta click toggles; Shift click extends from the last toggled row; Shift click on an unselectable row opens; `onMousedown` with Shift calls `preventDefault` only when selectable, so no text range is selected; `onChange` toggles; `pressAttrs` is `{}` for an unselectable row and holds `onPointerdown`, `onPointermove`, `onPointerup`, `onPointercancel`, `onTouchend`, `onClickCapture` and `onContextmenuCapture` for a selectable one; firing the long press (fake timers, 500 ms, a touch `pointerdown`) toggles the row.
- [x] **Step 2: Run it, watch it fail:**

  ```
  npm --prefix web test -- tests/usePlanningRowSelect.test.js
  ```

- [x] **Step 3: Implement.** `onClick(e)`: `if (!selectable) return open(code)`; Shift: `extendTo(code)`; Ctrl or Meta: `toggle(code)`; otherwise `open(code)`. Mirror the long-press binding of `web/src/components/board/KanbanCard.vue` (lines 47 and 67 to 73) with `useLongPress(() => toggle(code))`, returning the handlers under `onPointerdown` and the others in `pressAttrs` when selectable. `isSelecting` is `count > 0`. JSDoc `@param` and `@returns`.
- [x] **Step 4: Run it, watch it pass** (the same command), then drop the `selectable` guard on the Ctrl branch, watch the closed-row test fail, and restore it.
- [x] **Step 5: Commit:** `feat(web): add click and long press selection for a row`.

### Task 8: Row checkbox, tint and name

**Kind:** peripheral (markup and styles), with wiring tests
**Breaking cases:** a viewer's and a closed-sprint row have no checkbox element at all (targets `v-if` replaced by hiding); the selected row's button name ends in "selected" and an unselected row's name is unchanged (targets the existing name assertions); a press on the checkbox never starts a drag (covered by User Testing Guide step 5).

**Files:**

- Modify: `web/src/components/planning/PlanningRow.vue`, `web/src/components/planning/PlanningRows.vue`, `web/src/composables/usePlanningSortable.js`
- Test: `web/tests/PlanningRow.test.js`, `web/tests/PlanningRows.test.js`

**Interfaces:**

- Consumes: `usePlanningRowSelect(code, isSelectable)` (Task 7); `usePlanningSelection().canSelect` (Task 6); `Checkbox` with `modelValue`, `hideDetails`, attributes `aria-label` and `tabindex` to the input.
- Produces: `PlanningRow` prop `selectable` (Boolean, default `false`); the row root gets `planning-row-selected` when selected and `planning-row-selecting` while any row is selected; the Checkbox has `data-select`.

- [x] **Step 1: Write the tests.** `PlanningRow.test.js` (the file's `mount` helper takes extra props; pass `selectable`): with `selectable: true` there is one `input[type="checkbox"]` with `aria-label="Select T-1"` and `tabindex="-1"`, placed before the row button and outside it; with `selectable: false` there is none; after `toggle('T-1')` the checkbox is checked, the root has `planning-row-selected` and `accessibleName()` ends with "selected"; a click on the input toggles; a Ctrl click on the row button toggles and does not call `open`. `PlanningRows.test.js`: rows of `list="closed"` render no checkbox, rows of `list="main"` render one for a writer and none for a viewer. Existing name assertions must still pass unchanged.
- [x] **Step 2: Run them, watch the new cases fail:**

  ```
  npm --prefix web test -- tests/PlanningRow.test.js tests/PlanningRows.test.js
  ```

- [x] **Step 3: Implement.** In `PlanningRow.vue`: add the `selectable` prop with its JSDoc; call `usePlanningRowSelect(() => props.ticket.code, () => props.selectable)`; draw `<Checkbox v-if="selectable" class="planning-row-select" data-select hide-details tabindex="-1" :aria-label="`Select ${ticket.code}`" :model-value="select.isSelected.value" @update:model-value="select.onChange" />` as the first child of the row `Flex`; replace the button's `@click="open(ticket.code)"` with `@click="select.onClick"`, add `@mousedown="select.onMousedown"`, and bind `v-bind="select.pressAttrs.value"` on the row `Flex`; add `<VisuallyHidden v-if="select.isSelected.value">selected</VisuallyHidden>` as the last child of the `Grid`; add the two classes to the row's class list. Scoped styles, values from the mockup's `.row-check` and `.is-selected` rules:

  ```css
  .planning-row-select { flex: none; margin-left: 8px; opacity: 0; transition: opacity var(--dur-fast) var(--ease); }
  .planning-row:hover .planning-row-select,
  .planning-row:focus-within .planning-row-select,
  .planning-row-selected .planning-row-select,
  .planning-row-selecting .planning-row-select { opacity: 1; }
  .planning-row-selected { background: var(--accent-soft); }
  .planning-row-selected:hover,
  .planning-row-selected.planning-row-open { background: color-mix(in srgb, var(--accent) 14%, var(--accent-soft)); }
  .planning-row-selected .planning-row-button,
  .planning-row-selected .planning-row-button:focus-visible { background: transparent; }
  ```

  and inside the existing `@media (max-width: 760px)` block `.planning-row-select { opacity: 1; }`. In `PlanningRows.vue` pass `:selectable="canSelect && list === 'main'"` with `canSelect` from `usePlanningSelection()`. In `usePlanningSortable.js` `create`, set `filter: '[data-actions], [data-select]'`.
- [x] **Step 4: Run them, watch them pass** (the same command), then run the full suite:

  ```
  npm --prefix web test
  ```

  and break the `v-if="selectable"` binding to see the closed-row test fail, then restore it.
- [x] **Step 5: Check in a real browser** (build with `make build`, serve a scratch project in the foreground, stop it after): at 1440 and 390 px in both themes, the checkbox fades in on hover and on focus, shows on every selectable row once one is selected and always at 390 px, the selected fill stays under hover and while the actions menu is open, and the row keeps one line. Compare the 14 px box with the mockup's 16 px (Open questions item 5).
- [x] **Step 6: Commit:** `feat(web): show a checkbox and a tint on selectable Planning rows`.

### Task 9: Selection keys and the shortcut group

**Kind:** core (key rules and the Escape order)
**Breaking cases:** Escape pressed while a menu is open closes only the menu and keeps the selection (targets a capture handler that clears first); Mod+A pressed in the filter field leaves the field's own select-all alone (targets a handler on the window); X on a closed-sprint row selects nothing; Shift+Down on the last row adds nothing and does not move focus.

**Files:**

- Modify: `web/src/composables/useShortcutTable.js`, `web/src/components/planning/PlanningMainWindow.vue`
- Create: `web/src/composables/usePlanningSelectionKeys.js`
- Test: `web/tests/useShortcutTable.test.js`, `web/tests/ShortcutsModal.test.js`, `web/tests/usePlanningSelectionKeys.test.js`, `web/tests/PlanningMainWindow.test.js`

**Interfaces:**

- Consumes: `useShortcutTable().findRow(scope, e)`; `usePlanningSelection()` (Task 6) and `usePlanningRows().stepFrom(list, code, key)`; `useOverlay().isAnyOpen`; `useEpicsSheetState().sheetOpen`. The busy guard (keys and Escape left alone while a batch runs) joins in Task 12, where `isBusy` exists.
- Produces: `usePlanningSelectionKeys() => { onKeydown(e: KeyboardEvent): void }`, which also adds the window Escape listener; a `planning-selection` group in `useShortcutTable`.

- [x] **Step 1: Write the failing tests.** `useShortcutTable.test.js`: `findRow('planning-selection', key('x'))?.action` is `'toggle'`, `key('X', { shiftKey: true })` is undefined, `key('ArrowDown', { shiftKey: true })?.action` is `'extend'`, plain `key('ArrowDown')` is undefined (the `shift` rule), `key('ArrowDown', { shiftKey: true, altKey: true })` is undefined, `key('a', { ctrlKey: true })?.action` is `'group'`; `visibleGroups(true)` lists a "Selection" group with rows labeled "Toggle the focused ticket", "Extend the selection", "Select the group's tickets" and "Clear the selection", whose keys read `['X']`, `['Shift', '↑', '↓']`, `['Mod', 'A']` and `['Esc']`, and `visibleGroups(false)` and `visibleGroups(true, false)` list none; update the existing group-order expectations. `ShortcutsModal.test.js`: the modal lists the group for a writer with sprints on. `usePlanningSelectionKeys.test.js` (a mounted row list as `usePlanningNavigation.test.js` mounts one): X toggles the focused row; Shift+ArrowDown on an unselected row selects it and the next row and moves focus there; Shift+ArrowUp on the first row changes nothing; Mod+A selects every shown row of the focused row's group and calls `preventDefault`; Mod+A with focus in an `<input>` outside a row does nothing; a keydown with Alt does nothing; a viewer's keys do nothing; Escape with a selection clears it, calls `stopPropagation`, and a `document` keydown listener never sees it; Escape with `[data-popover]` in the page, with `useOverlay().open('shortcuts')`, with the Epics sheet open or with an empty selection leaves the selection and the event alone. `PlanningMainWindow.test.js`: unmounting the page clears the selection.
- [x] **Step 2: Run them, watch them fail:**

  ```
  npm --prefix web test -- tests/useShortcutTable.test.js tests/ShortcutsModal.test.js tests/usePlanningSelectionKeys.test.js tests/PlanningMainWindow.test.js
  ```

- [x] **Step 3: Implement.** In `useShortcutTable.js` add, after the `planning` group, the group `{ scope: 'planning-selection', title: 'Selection', sprint: true, rows }` with the four rows (`write: true` on each, so a board without write access leaves them out):

  ```js
  { keys: ['X'], label: 'Toggle the focused ticket', key: 'x', action: 'toggle', write: true },
  { keys: ['Shift', '↑', '↓'], label: 'Extend the selection', key: /^Arrow(Up|Down)$/, shift: true, action: 'extend', write: true },
  { keys: ['Mod', 'A'], label: "Select the group's tickets", key: 'a', mod: true, action: 'group', write: true },
  { keys: ['Esc'], label: 'Clear the selection', write: true },
  ```

  The Esc row has no `key`, so `matches` never runs it; the capture listener does, as the drawer's Esc row is listed for the modal only. In `matches`, after the `row.mod` line add a rule for a plain-key row with `shift: true`: it needs `e.shiftKey`, no Alt, and the row's key to match as the last line already does for a string or a `RegExp`; no existing plain-key row sets `shift`, so none changes. Update the file's comment that explains the row fields. In `usePlanningSelectionKeys.js`, `onKeydown(e)` finds the row with `e.target.closest('[data-planning-row]')?.querySelector('[data-row]')`, returns for no row, `e.altKey` or no write access, takes `findRow('planning-selection', e)` and acts on `hit.action` (`toggle`: `toggle(code)`; `extend`: step with `stepFrom(list, code, e.key)`, `toggle(code)` first when the row is not selected, then `extendTo(next)` and focus `[data-row="next"]` when it differs from `code`; `group`: `selectGroup(groupOf(code))`), each with `e.preventDefault()`. A row of the closed list is ignored through the selection's own guard. The Escape listener is the part to get right:

  ```js
  const onEscape = (e) => {
    if (e.key !== 'Escape' || e.isComposing || count.value === 0) return;
    if (isAnyOpen.value || sheetOpen.value || document.querySelector('[data-popover]')) return;
    e.preventDefault();
    e.stopPropagation();
    clear();
  };
  onMounted(() => window.addEventListener('keydown', onEscape, true));
  onScopeDispose(() => window.removeEventListener('keydown', onEscape, true));
  ```

  A capture listener on `window` runs before the capture listeners on `document` (`useEscapeClose.js`), the bubble listener of `useShortcuts.js` and the search field's own handler, so the selection clears first. In `PlanningMainWindow.vue` add `usePlanningSelectionKeys()` and bind `@keydown="onSelectKey"` on the root beside `@keydown="onKeydown"` (Vue merges the two), and `onScopeDispose(clear)` with `clear` from `usePlanningSelection()`. `usePlanningNavigation.onKeydown` already returns on `shiftKey`, so the arrows do not move focus twice.
- [x] **Step 4: Run them, watch them pass** (the same command), then reorder the guard so Escape clears before the `[data-popover]` check, watch the menu test fail, and restore it.
- [x] **Step 5: Check in a real browser:** X, Shift with Up or Down and Mod+A on a focused row at 1440 px in both themes; Escape with the filter field focused and a selection (clears the selection first, then the field's text on a second press); Escape with the ticket drawer open; Escape with an open row menu (closes the menu only); the Keyboard shortcuts modal's Selection group at 390 px.
- [x] **Step 6: Commit:** `feat(web): select Planning rows from the keyboard`.

### Testing

- [x] **Unit** · `web/tests/usePlanningRows.test.js`, `web/tests/usePlanningSelection.test.js`, `web/tests/usePlanningRowSelect.test.js`, `web/tests/usePlanningSelectionKeys.test.js`, `web/tests/useShortcutTable.test.js`: the order, the guards, the points, the announcements, the click and key rules.
- [x] **Feature** · `web/tests/PlanningRow.test.js`, `web/tests/PlanningRows.test.js`, `web/tests/PlanningMainWindow.test.js`, `web/tests/ShortcutsModal.test.js`: the checkbox, the tint, the name, the modal's group; run `npm --prefix web test` and `npm --prefix web run lint` with no warning.
- [x] **Verification** · Spec VP-1, and VP-2 for the keys and the modal's group (the bar's Tab stop is Phase 3), tick only after Verified when holds (use the `verification` skill). VP-6 is checked for the selection announcements and the read-only page here and for the batch toasts in Phase 3.

##### Manual *(covers VP-1, VP-2 without the bar, and VP-6 without the batch toasts)*

1. Run `make build`, make `/tmp/select-demo` with `diskette init --key SEL --name Select`, and file this data with the CLI: closed `SPRINT-0001` holding `SEL-0001` (done, 2 points); active `SPRINT-0002` holding `SEL-0002` (3 points), `SEL-0003` (5) and `SEL-0004` (1, done); planned `SPRINT-0003` holding `SEL-0005` (2); Backlog `SEL-0006` to `SEL-0011` (3, 5, 1, 8, 2 and 4 points). Run `diskette serve` in the foreground there and open its Planning page at 1440 px.
2. Point at the row `SEL-0006`: expect a checkbox at its start, before the drag handle. Tick it: expect the row filled with the soft accent and every selectable row showing a checkbox.
3. Ctrl click (Command on a Mac) `SEL-0008`: expect it selected and the drawer closed. Shift click `SEL-0003` in the active sprint: expect every shown row between them selected, across the two groups.
4. Click the title of `SEL-0007`: expect the drawer to open. Close it.
5. Focus `SEL-0009` with Tab and arrows, press X, then Shift+Down: expect `SEL-0009` and the row below selected and focus on the lower row.
6. Press Mod+A on a focused row: expect that group's rows selected. Press Escape: expect the selection cleared and the live region to read "Selection cleared"; press Escape again with the drawer open: expect the drawer to close.
7. Open the Closed sprints toggle: expect no checkbox on `SEL-0001`, and Ctrl click on it opens the ticket.
8. Open `http://<LAN address>:<port>/planning` from another device as a reader: expect no checkbox and no change on X, Ctrl click or a long press.
9. Resize to 390 px: expect the checkboxes always shown; in touch emulation, hold a row for half a second: expect it toggled and the drawer closed.
10. Cleanup: press Escape to clear the selection and stop the server with Ctrl+C.

## Phase 3: Batch moves and the bar

The silent `saveEdit`, the exported `settleConflict`, the shared targets, the batch composable, the bar on the page and the row menu on a selection. It ships the whole feature.

### Task 10: Silent saveEdit and exported settleConflict

**Kind:** core (every move runs through both)
**Breaking cases:** `saveEdit` with `''` makes no toast and still resolves `{ saved }` and applies the preview (targets a guard that skips the write); `saveEdit` with `''` on a 500 makes no warning toast, rolls the card back and resolves `{ error }` (targets a guard on the success path only); `saveEdit` with text still toasts with its action (targets a guard that is always true); `settleConflict(code, { warn: false })` still refreshes the card and makes no warning toast or announcement.

**Files:**

- Modify: `web/src/composables/useTicketWrites.js`, `web/src/composables/usePlanningRowMoves.js`
- Test: `web/tests/useTicketWrites.test.js`, `web/tests/usePlanningRowMoves.test.js`

**Interfaces:**

- Consumes: `saveEdit(code, fields, hash, said, action?) => Promise<{ saved? } | { conflict? } | { error? }>` and `settleConflict(code)` (private).
- Produces: `saveEdit` that makes no success toast and no failure toast when `said === ''`; `usePlanningRowMoves()` returning `settleConflict(code: string, options?: { warn?: boolean }): Promise<void>`.

- [x] **Step 1: Write the failing tests.** `useTicketWrites.test.js`: `saveEdit(code, { title: 'x' }, hash, '')` leaves `useToast().toasts` empty and resolves `{ saved }`; with `'Saved'` it toasts once; with `''` and `editTicket` rejecting a 500 `ApiError`, the toasts stay empty, the card shows its old title and the call resolves `{ error }`; with `'Saved'` and the same 500, one warning toast with the error's message. `usePlanningRowMoves.test.js`: `settleConflict` appears in the returned object; `settleConflict('DEV-0001', { warn: false })` calls `getTicket`, previews the fresh fields on the card, and leaves toasts and the announcer empty; `settleConflict('DEV-0001')` toasts "DEV-0001 changed elsewhere. Its row is up to date; move it again." as it does today.
- [x] **Step 2: Run them, watch them fail:**

  ```
  npm --prefix web test -- tests/useTicketWrites.test.js tests/usePlanningRowMoves.test.js
  ```

- [x] **Step 3: Implement.** In `saveEdit` (line 240) change the success line to `if (said !== '') toast(said, 'success', { action });` and the failure line (line 247) to `if (said !== '') fail(e);`, and extend the comment above `saveEdit` with "the empty string makes no toast, on success or failure, so the caller reports". In `usePlanningRowMoves.js` change `settleConflict` to `async (code, { warn = true } = {})`, guard the final `say(...)` with `if (warn)`, and add it to the returned object and the JSDoc `@returns`. The three internal callers (`moveBack`, `send`, `place`) keep passing only a code.
- [x] **Step 4: Run them, watch them pass** (the same command), then remove the `!== ''` test from the guard, watch the silent case fail, and restore it.
- [x] **Step 5: Commit:** `refactor(web): let a ticket edit save without a toast`.

### Task 11: usePlanningTargets

**Kind:** peripheral (a move with no behavior change)
**Breaking cases:** N/A: mechanical extraction; the existing row menu tests are the guard, and the new `from === null` case is pinned by one test.

**Files:**

- Create: `web/src/composables/usePlanningTargets.js`
- Modify: `web/src/composables/usePlanningRowMenu.js`
- Test: `web/tests/usePlanningTargets.test.js`, `web/tests/usePlanningRowMenu.test.js`

**Interfaces:**

- Consumes: `usePlanningGroups().groupsInOrder()`.
- Produces: `usePlanningTargets() => { targets(from?: { code: string } | null): MenuItem[] }`. For a group, each item is `{ key: 'to:<code>', label ('Backlog' for the backlog), role: 'menuitemradio', checked: g.code === from.code, badge: 'Active' for the active sprint }` with a separator before the Backlog; for `from` null (a selection) every `checked` is `false`.

- [x] **Step 1: Write the test** in `web/tests/usePlanningTargets.test.js`: for `targets({ code: 'SPRINT-0002' })` the active sprint is checked and carries the badge "Active", the planned sprints follow by code, then a separator, then Backlog; for `targets()` no item is checked; a closed sprint is never listed.
- [x] **Step 2: Implement.** Move `targets` from `usePlanningRowMenu.js` (lines 54 to 65) into the new composable unchanged except `checked: from ? g.code === from.code : false`; `usePlanningRowMenu.js` imports it and calls `targets(from)`.
- [x] **Step 3: Run the tests:**

  ```
  npm --prefix web test -- tests/usePlanningTargets.test.js tests/usePlanningRowMenu.test.js
  ```

  The row menu's existing cases pass unchanged.
- [x] **Step 4: Commit:** `refactor(web): share the Move to sprint list`.

### Task 12: usePlanningBatchMoves

**Kind:** core (the batch's writes and its reporting)
**Breaking cases:** selected `DEV-0007` (open) and `DEV-0003` (done) moved to the Backlog sends `{ sprint: '', position }` for the first and `{ sprint: '' }` alone for the second, and the toast adds "1 done ticket is not listed there." (targets a position sent for a done ticket); three selected tickets where the middle write answers 409 move the first and third, keep the middle selected and toast "Moved 2 of 3 tickets. DEV-0002 changed elsewhere." (targets a loop that stops at the first failure); Move to the top for two selected tickets in the same part of one group places them together, in page order, at the part's first two places (targets positions computed once before the writes); a done and an open selected ticket in one group with Done last on go to the top of their own parts (targets a part-blind index); every write refused toasts "Could not move the tickets." and keeps all rows selected.

**Files:**

- Create: `web/src/composables/usePlanningBatchMoves.js`
- Modify: `web/src/composables/usePlanningRowSelect.js`, `web/src/composables/usePlanningSelectionKeys.js` (the busy guard)
- Test: `web/tests/usePlanningBatchMoves.test.js`, `web/tests/usePlanningRowSelect.test.js`, `web/tests/usePlanningSelectionKeys.test.js`

**Interfaces:**

- Consumes: `useTicketWrites().saveEdit(code, fields, hash, said, action?)` (silent for `''`, Task 10); `usePlanningRowMoves().settleConflict(code, { warn })` (Task 10); `usePlanningSelection().selected` (Task 6); `usePlanningGroups()` `groupOf`, `rowsFor`, `backlog`; `usePlanningFilter()` `viewRowsFor`, `partOf`, `placeAmong`; `usePlanningView().canReorder`; `useLiveUpdates()` `hold`, `release`; `useToast().toast(message, kind, { action })`; `useAnnounce().announce`; `useFormat().count`.
- Produces: `usePlanningBatchMoves() => { moveTo(group): Promise<void>, toEdge(edge: 'top' | 'bottom'): Promise<void>, progress: Ref<{ done: number, total: number } | null>, isBusy: ComputedRef<boolean> }`. `progress` and `isBusy` are module state.

- [x] **Step 1: Write the failing tests**, seeded as `web/tests/usePlanningRowMoves.test.js` seeds (mock `@/api/tickets.js` `editTicket`, `getTicket`, `moveTicket`; `useMeta().meta.value = { columns, can_write: true }`), with `useLiveUpdates` real and its `hold` and `release` spied. Each case selects through `usePlanningSelection().toggle`:
  - `moveTo` into `SPRINT-0003` with `DEV-0007` and `DEV-0006` selected: `editTicket` is called in page order, each with `{ sprint: 'SPRINT-0003', position: n }` where `n` is the group's size after the earlier writes (the first gets 2, the second 3), and each is sent after the previous answered; one toast, "Moved 2 tickets to SPRINT-0003, now 7 points", and the announcer reads the same text; `hold` ran once before the first write and `release` once after the last.
  - A selected ticket already in the target is skipped with no request and is not counted; a selection that is all in the target toasts "Those tickets are already in SPRINT-0003" ("DEV-0004 is already in SPRINT-0003" for one) and writes nothing.
  - `moveTo(backlog)` with an open and a done ticket: fields as in Breaking cases, the toast "Moved 2 tickets to the backlog. 1 done ticket is not listed there." with an `Undo` action; running Undo writes `{ sprint: <origin> }` with the hash the move returned and toasts "Move undone"; a done ticket leaves the selection while the open one stays.
  - A stale hash from the batch itself: `toEdge('top')` with two adjacent selected tickets where the first write answers with a respaced rank for the second, so the second's first `editTicket` rejects 409 and `getTicket` returns it with only `hash`, `rank` and `updated` changed: the second is retried once with the fresh hash, both move, and the toast reads "Moved 2 tickets to the top of their group". When `getTicket` returns a different `sprint`, there is no retry and it is a conflict.
  - A 409 and an error mid-batch as in Breaking cases: the refused card shows the server's version (`getTicket` called, `settleConflict` with `warn: false`), the toast kind is `warning`; a non-conflict refusal reads "Moved 2 of 3 tickets. <the error's message>"; every write refused reads "Could not move the tickets. <reason>".
  - `progress` reads `{ done: 1, total: 3 }` while the first write is pending and `{ done: 2, total: 3 }` for the second, `isBusy` is true meanwhile and `progress` is null afterward; a second `moveTo` while busy sends nothing.
  - `toEdge('top')` and `toEdge('bottom')` per Breaking cases, asserting each `position` against `placeAmong`'s values for the seeded ranks, a ticket already in its target place sending nothing, and the toast "Moved 3 tickets to the top of their groups", "Moved 2 tickets to the bottom of their group" or "DEV-0007 is already at the top of its group"; while `canReorder` is false it writes nothing.
  - Focus: with a selected row focused before the batch, `document.activeElement` is that row's element, or its re-rendered replacement found by `[data-row]`, after it.
  - Busy guard, in `usePlanningRowSelect.test.js` and `usePlanningSelectionKeys.test.js`: while `isBusy` is true a Ctrl click, a Shift click, a long press, X, Shift+ArrowDown and Mod+A change nothing, and Escape is left alone (not stopped, selection kept); once the batch ends they work again.
- [x] **Step 2: Run it, watch it fail:**

  ```
  npm --prefix web test -- tests/usePlanningBatchMoves.test.js tests/usePlanningRowSelect.test.js tests/usePlanningSelectionKeys.test.js
  ```

- [x] **Step 3: Implement** `web/src/composables/usePlanningBatchMoves.js`. `run(work)` is the shared frame: it returns when `!canWrite.value`, `isBusy.value` or no ticket is selected; takes `codes = selected.value.slice()` (page order); remembers `document.activeElement`; sets `progress.value = { done: 0, total: codes.length }`; calls `hold()`; awaits `work(codes, outcome)` where `outcome = { moved: [], stayed: [], refused: [], home: [] }`; in `finally` clears `progress` and calls `release()`; then toasts and announces `summary(outcome)`, and restores focus (`nextTick`, then the remembered element when it is still connected, else `[data-row="<code>"]` of the first code that has one). A private `write(code, fields, outcome)` calls `saveEdit(code, fields, cardOf(code).hash, '')`, pushes to `outcome.moved` on `saved`, on `error` pushes `{ code, message: error.message }`, and on `conflict` first fetches `getTicket(code)`: when the fresh ticket equals the card on every card key except `hash`, `rank` and `updated` (an earlier write in this batch respaced its rank), it retries once with `saveEdit(code, fields, fresh.hash, '')`, pushing to `outcome.moved` on `saved` and `{ code, message: error.message }` on `error`; otherwise, or when the retry answers 409 too, it awaits `settleConflict(code, { warn: false })` and pushes `{ code, conflict: true }`. Before each ticket `progress.value = { done: i + 1, total }`. `moveTo` follows `usePlanningRowMoves.send` (lines 132 to 157):

  ```js
  const moveTo = (group) =>
    run(async (codes, outcome) => {
      if (group.state === 'closed') return;
      const toBacklog = group.code === backlog.code;
      for (const [i, code] of codes.entries()) {
        progress.value = { done: i + 1, total: codes.length };
        const card = cardOf(code);
        const from = card && groupOf(code);
        if (!card) continue;
        if (from.code === group.code) {
          outcome.stayed.push(code);
          continue;
        }
        const isDone = toBacklog && isResolved(card.column);
        const fields = { sprint: toBacklog ? '' : group.code };
        if (!isDone && rowsFor(group).length > 0) fields.position = rowsFor(group).length;
        const saved = await write(code, fields, outcome);
        if (saved && isDone) outcome.home.push({ code, from, hash: saved.hash });
      }
    });
  ```

  `rowsFor(group).length` is read fresh for each ticket, so a ticket goes after the ones moved before it. `toEdge` groups the selected codes by `groupOf(code).code` and the done flag of `partOf` (a `Map` keyed `${group}:${done}`, in page order of first sight), then for each bucket and each `code` at index `i`, recomputes the views after every write:

  ```js
  const group = groupOf(code);
  const view = viewRowsFor(group);
  const { rows, offset } = partOf(code, group, view);
  const at = rows.findIndex((t) => t.code === code);
  const to = edge === 'top' ? i : rows.length - 1;
  if (at === to) continue;
  const position = placeAmong(code, group, view, offset + to);
  if (position === null) continue;
  await write(code, { position }, outcome);
  ```

  and returns at once when `!canReorder.value`. A ticket skipped for being in place counts in `progress` and in the toast's number. `summary(outcome)` builds the text in the spec's wording: moved count is `outcome.moved.length`; the sprint total is `count(sum of points of rowsFor(group), 'point')`, appended as ", now N points" for a sprint and left out for the Backlog; a done tickets sentence is "1 done ticket is not listed there." or "2 done tickets are not listed there." when `home` is not empty; a partial result reads `Moved ${moved} of ${moved + refused} tickets. ` followed by "<codes> changed elsewhere." (codes joined with a private `new Intl.ListFormat('en')`, since `useFormat` does not export its list helper) and the first distinct server reason of the non-conflict refusals; a total refusal reads "Could not move the tickets." and the same reasons. The toast kind is `'warning'` when anything was refused, else `'success'`, with `{ action: { label: 'Undo', run: undo } }` when `home` is not empty. `undo` runs inside `hold()` and `release()`, writes `{ sprint: from.code }` with each stored hash through `saveEdit(code, fields, hash, '')`, settles a 409 with `settleConflict(code)`, and toasts "Move undone". JSDoc on every export and private helper. Then add the busy guard: `usePlanningRowSelect.onClick` returns for a Shift, Ctrl or Meta click and the long-press callback returns while `isBusy.value`; `usePlanningSelectionKeys.onKeydown` returns while `isBusy.value`, and `onEscape` adds `|| isBusy.value` to its first guard.
- [x] **Step 4: Run it, watch it pass:**

  ```
  npm --prefix web test -- tests/usePlanningBatchMoves.test.js tests/usePlanningRowSelect.test.js tests/usePlanningSelectionKeys.test.js
  ```

  Then break each of three lines in turn (the 409 branch, the `at === to` skip and the `isDone` position guard), watch its test fail, and restore it; record the three runs in the report.
- [x] **Step 5: Commit:** `feat(web): move several selected Planning tickets in one batch`.

### Task 13: PlanningSelectionBar

**Kind:** peripheral (wiring over tested composables), with wiring tests
**Breaking cases:** the bar is absent for a viewer and while nothing is selected (targets a bar mounted for everyone); Move to the top and Move to the bottom are `aria-disabled` with the title "Sorted by Priority. Sort by planning order to reorder." while sorted (targets enabled buttons that do nothing); every button is `aria-disabled` and the count reads "Moving 2 of 3" during a batch (targets a count that does not follow `progress`).

**Files:**

- Create: `web/src/components/planning/PlanningSelectionBar.vue`
- Modify: `web/src/components/planning/PlanningMainWindow.vue`
- Test: `web/tests/PlanningSelectionBar.test.js`, `web/tests/PlanningMainWindow.test.js`

**Interfaces:**

- Consumes: `SelectionBar` (`active`, `text`, `aria-label`), `SelectionBarAction` (`text`, `disabled`, `iconOnly`, slots `icon` and `trailing`, event `click`), `usePlanningSelection()` (`count`, `text`, `selectAll`, `clear`), `usePlanningBatchMoves()` (`moveTo`, `toEdge`, `progress`, `isBusy`), `usePlanningTargets().targets()`, `usePlanningView()` (`canReorder`, `sortName`), `useMeta().canWrite`.
- Produces: `<PlanningSelectionBar />`, placed once in `PlanningMainWindow.vue` beside `<PlanningRowMenu />`.

- [x] **Step 1: Write the failing tests** (mounting as `web/tests/PlanningMainWindow.test.js` mounts, querying `document.body`): no `[role="toolbar"]` while nothing is selected or for a viewer; after `toggle` of two rows the toolbar named "Selected tickets" reads "2 selected · 8 points"; its buttons in order are Select all, Move to sprint, Move to the top, Move to the bottom, Clear selection, with a vertical `hr` after Select all and after Move to the bottom; Select all selects every selectable row and then is `aria-disabled`; Clear selection clears; Move to sprint opens a menu listing the targets with nothing checked and a pick calls `moveTo` for that group (mock `usePlanningBatchMoves`); Move to the top calls `toEdge('top')`; with the sort set to Priority both edge buttons are `aria-disabled` with that title; while `progress` is `{ done: 2, total: 3 }` the count reads "Moving 2 of 3" and every button is `aria-disabled`.
- [x] **Step 2: Run them, watch them fail:**

  ```
  npm --prefix web test -- tests/PlanningSelectionBar.test.js tests/PlanningMainWindow.test.js
  ```

- [x] **Step 3: Implement.** `<SelectionBar v-if="canWrite" aria-label="Selected tickets" :active="count > 0 || isBusy" :text="isBusy ? `Moving ${progress.done} of ${progress.total}` : text">` with, in order: `SelectionBarAction text="Select all"` (`IconListChecks`, `:disabled="isBusy || allSelected"`, where `allSelected` is `count === shownCodes('main').length`), `<Divider vertical />`, the `DropMenu` as `SprintGroup.vue` (lines 107 to 111) draws its menu (`:items="targets()" role="menuitem" :keep-open="false" aria-label="Move to sprint" @pick="onPickTarget"`, trigger slot holding `SelectionBarAction text="Move to sprint" aria-haspopup="menu" :aria-expanded="open" :disabled="isBusy"` with `IconTimer` in `#icon` and `IconChevronDown` in `#trailing`, `@click="openMenu"`), `onPickTarget(key)` finding the group in `groupsInOrder()` and calling `moveTo(group)` in `nextTick` as `usePlanningRowMenu.pick` does so the menu has returned focus first, then Move to the top (`IconArrowUpToLine`) and Move to the bottom (`IconArrowDownToLine`) with `:disabled="isBusy || !canReorder"` and `:title="canReorder ? undefined : `Sorted by ${sortName}. Sort by planning order to reorder.`"`, `<Divider vertical />`, and `SelectionBarAction text="Clear selection" icon-only` with `IconX`. The DropMenu opens above the bar when it does not fit below (`useDropMenu.js` lines 205 to 209). Add `<PlanningSelectionBar />` to `PlanningMainWindow.vue` after `<PlanningRowMenu />`. No class is written.
- [x] **Step 4: Run them, watch them pass** (the same command), then run the whole suite and the linter:

  ```
  npm --prefix web test
  ```

  ```
  npm --prefix web run lint
  ```

- [x] **Step 5: Check in a real browser:** the bar at 1440 px in both themes against the mockup (14 px radius, the float shadow, the 20 px offset, count weight 600, `gap="x-small"` against the mockup's 6 px); the slide up and away, and none under reduced motion; hover and focus on each button; the Move to sprint menu open above the bar and, at 390 px, as the bottom sheet; at 390 px icon-only buttons that keep their names, the tray at most the window's width less 24 px, sideways scroll inside the tray and none on the page; the page's width equals the window's; Tab reaches the bar once, after the page's content, which includes the Epics card, and the arrows, Home and End move among its enabled buttons.
- [x] **Step 6: Commit:** `feat(web): add the Planning selection bar`.

### Task 14: Row menu on a selection

**Kind:** core (the menu's mode and the pick routing)
**Breaking cases:** a menu opened on an unselected row while three others are selected is the single-row menu and leaves the selection as it is (targets a mode chosen by `count` alone); a selection of one row keeps the single-row menu (targets `count >= 1`); a pick of `to:SPRINT-0003` on a selected row calls `moveTo` and not `moveToGroup` (targets a pick routed by key alone).

**Files:**

- Modify: `web/src/composables/usePlanningRowMenu.js`
- Test: `web/tests/usePlanningRowMenu.test.js`

**Interfaces:**

- Consumes: `usePlanningSelection()` (`count`, `isSelected`), `usePlanningBatchMoves()` (`moveTo`, `toEdge`), `usePlanningTargets().targets(from?)`, `usePlanningView()` (`canReorder`, `sortName`), `usePlanningRowMoves()` (`moveToGroup`, `toEdge`, `removeRow`).
- Produces: `items(code)` returning, when `canWrite`, `isSelected(code)` and `count >= 2`, `[{ heading: true, label: '3 tickets' }, { key: 'move-to', label: 'Move to sprint', icon: IconTimer, submenu: targets(), submenuLabel: 'Move 3 tickets to' }, { key: 'top', label: 'Move to the top', icon: IconArrowUpToLine, disabled: sorted, hint }, { key: 'bottom', label: 'Move to the bottom', icon: IconArrowDownToLine, disabled: sorted, hint }]` with `hint` the sorted sentence while sorted; `pick(key)` routes `top`, `bottom` and `to:<code>` to the batch while that same selection test holds.

- [x] **Step 1: Write the failing tests** (the file's `load` helper, the `moves` mock extended with a mocked `usePlanningBatchMoves` module `{ moveTo, toEdge }`): with `DEV-0001`, `DEV-0002` and `DEV-0005` selected, `items('DEV-0001')` has the heading "3 tickets", then keys `move-to`, `top`, `bottom`, and no Open, Copy link, Archive or Delete; `items('DEV-0003')` (unselected) is today's list; with one selected row `items` is today's list; sorted by priority the two edge items are disabled with "Sorted by Priority. Sort by planning order to reorder."; `pick('to:SPRINT-0004')` calls `moveTo` with the `SPRINT-0004` group and not `moveToGroup`, `pick('top')` calls the batch `toEdge('top')`, and an unselected row's picks still call the single-row functions; a viewer's `items` has no batch items.
- [x] **Step 2: Run it, watch it fail:**

  ```
  npm --prefix web test -- tests/usePlanningRowMenu.test.js
  ```

- [x] **Step 3: Implement.** Add a private `isBatch(code)` (`canWrite.value && isSelected(code) && count.value >= 2`), use it first in `items` (the selection list above) and in the `nextTick` body of `pick` to send `top`, `bottom` and `to:` keys to `usePlanningBatchMoves`. Import the two new icons. The title row is a `heading` item, which the arrows and a pick skip (`DropMenu.vue` comment and `useDropMenu.js` `MenuItem.heading`). Update the `@returns` and the opening JSDoc sentence.
- [x] **Step 4: Run it, watch it pass** (the same command), then break `count.value >= 2` to `>= 1`, watch the one-row test fail, and restore it.
- [x] **Step 5: Check in a real browser:** a right click, the Menu key and Shift+F10 on a selected row show the menu titled "3 tickets" with its three items, the Move to sprint submenu opens beside it, and a pick moves the selection; a right click on an unselected row shows the usual menu and leaves the selection; dark theme and 390 px (the menu is the bottom sheet, the title heading above the items).
- [x] **Step 6: Commit:** `feat(web): act on the whole selection from a row menu`.

### Testing

- [x] **Unit** · `web/tests/usePlanningBatchMoves.test.js` (write order and fields, the skip, part edges, progress, conflict and error mid-batch, a total refusal, Undo, hold and release), `web/tests/useTicketWrites.test.js` (silent case), `web/tests/usePlanningRowMoves.test.js` (`settleConflict`), `web/tests/usePlanningTargets.test.js`, `web/tests/usePlanningRowMenu.test.js` (selection mode and routing).
- [x] **Feature** · `web/tests/PlanningSelectionBar.test.js` and `web/tests/PlanningMainWindow.test.js`: the bar's presence, order, disabled states and count; run `npm --prefix web test`, `npm --prefix web run lint`, and `npm --prefix web run build` (a failed build means a broken import) with no warning.
- [x] **Verification** · Spec VP-2 (the bar's Tab stop and keys, AC-10), VP-3, VP-4, VP-5 and VP-6, tick only after Verified when holds (use the `verification` skill). Verified 2026-12-09 in headless Chrome at eb277fc: VP-2 to VP-6 PASS; suite 2484 passed, lint and build clean.

##### Manual *(covers VP-2 for the bar, VP-3, VP-4, VP-5 and VP-6 for the batch toasts)*

1. Use the scratch project of Phase 2's Manual (`/tmp/select-demo`: closed `SPRINT-0001` with `SEL-0001`; active `SPRINT-0002` with `SEL-0002` 3 points, `SEL-0003` 5 points, `SEL-0004` 1 point done; planned `SPRINT-0003` with `SEL-0005` 2 points; Backlog `SEL-0006` to `SEL-0011` of 3, 5, 1, 8, 2 and 4 points), run `diskette serve` in the foreground there, and open its Planning page at 1440 px.
2. Tick `SEL-0006`, `SEL-0007` and `SEL-0008`: expect the bar to slide up reading "3 selected · 9 points" with Select all, Move to sprint, Move to the top, Move to the bottom and Clear selection.
3. Press Tab from the last row until focus leaves the page's content, which includes the Epics card: expect focus on the bar's first button once, after the content; press Right, End, Home: expect focus to move among the buttons, and Tab again to leave the bar.
4. Pick Move to sprint, then `SPRINT-0003`: expect "Moved 3 tickets to SPRINT-0003, now 11 points", the three rows at the end of that sprint in page order, the bar still showing the same three, and focus unchanged.
5. Pick Move to sprint, then Backlog, with `SEL-0004` (done) and `SEL-0002` selected: expect "Moved 2 tickets to the backlog. 1 done ticket is not listed there.", `SEL-0004` gone from the page and the selection, and Undo putting it back in `SPRINT-0002`.
6. Select `SEL-0009` and `SEL-0005` and pick Move to the top: expect each at the top of its own group and "Moved 2 tickets to the top of their groups". Pick Move to the bottom: expect the matching toast.
7. Sort by Priority in the page's sort menu: expect Move to the top and Move to the bottom disabled, with the hint as their tooltip.
8. Right click a selected row: expect the menu titled "3 tickets" with Move to sprint, Move to the top and Move to the bottom; right click an unselected row: expect the usual menu and the selection unchanged.
9. Stop the server, pick Move to sprint with two rows selected: expect "Could not move the tickets." with a reason, both rows still selected.
10. Select nine or more backlog rows and pick Move to sprint: expect the count to read "Moving 1 of 9" and on, with every button dimmed, then the summary.
11. Cleanup: press Escape to clear the selection, stop the server with Ctrl+C.

## User Testing Guide

*Rehearsed 2026-12-09: driven once, 2 steps corrected and re-driven.*
*Needs you: nothing.*

The guide covers selecting rows on the Planning page with the mouse and the keyboard, the selection bar, moving a selection to a sprint, to the top or bottom and from the row menu, a phone width and the shortcuts list, on a demo project that is already set up.

### Setup (done for you)

- The binary is rebuilt from the branch head and includes every change.
- The demo project is at `/tmp/claude-1000/s/615912402091/scratchpad/select-demo`, key `SEL`, with these tickets:

  | Code | Title | Points | Where |
  | --- | --- | --- | --- |
  | `SEL-0001` | Old finished | 2 | `SPRINT-0001` (closed, done) |
  | `SEL-0002` | Active open | 3 | `SPRINT-0002` (Now, active) |
  | `SEL-0003` | Active in progress | 5 | `SPRINT-0002` |
  | `SEL-0004` | Active done | 1 | `SPRINT-0002`, below the Done line |
  | `SEL-0005` | Next one | 2 | `SPRINT-0003` (Next, planned) |
  | `SEL-0006` | Backlog 3 points | 3 | Backlog |
  | `SEL-0007` | Backlog 5 points | 5 | Backlog |
  | `SEL-0008` | Backlog 1 points | 1 | Backlog |
  | `SEL-0009` | Backlog 8 points | 8 | Backlog |
  | `SEL-0010` | Backlog 2 points | 2 | Backlog |
  | `SEL-0011` | Backlog 4 points | 4 | Backlog |

- The board is served at `http://127.0.0.1:8790/planning`. Open it in a window wider than 760 px, such as a maximized one, and keep it there until the phone width steps.

Run the Walkthrough in order on one project: each step starts from what the step before it left. Tickets are rows, so "click a row" means its title text, and "tick" means the checkbox at the start of the row. Toasts show at the top center of the window, and the selection bar floats at the bottom center.

To start over, first stop the demo server. Run in any folder:

```
kill 2885311
```

Then reseed the project. Run in any folder:

```
/tmp/claude-1000/s/615912402091/scratchpad/select-demo-seed.sh
```

Serve it again. Run in `/tmp/claude-1000/s/615912402091/scratchpad/select-demo`:

```
/storage/development/lioneil/diskette/diskette serve --port 8790
```

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5 and VP-6)*

#### Selecting with the mouse

1. Point at the row of `SEL-0006` in the Backlog, without clicking. Expect: a checkbox at the start of the row, left of the drag handle. Every other row shows none.
2. Scroll to the bottom of the page and click Closed sprints. Expect: `SPRINT-0001` listed.
3. Click the chevron at the start of the `SPRINT-0001` header. Expect: `SEL-0001` listed under it.
4. Point at `SEL-0001`. Expect: no checkbox, since a closed sprint's rows cannot be selected.
5. Ctrl+click `SEL-0001` (Command+click on a Mac). Expect: the ticket's drawer opens and no selection bar appears.
6. Press Escape. Expect: the drawer closes.
7. Click Closed sprints again. Expect: `SPRINT-0001` and `SEL-0001` are hidden.
8. Tick the checkbox of `SEL-0006`. Expect: the row gets a soft accent fill, a bar slides up at the bottom center reading "1 selected · 3 points", and every row now shows its checkbox.
9. Ctrl+click the row of `SEL-0008` (Command+click on a Mac). Expect: the bar reads "2 selected · 4 points", `SEL-0007` between them stays unselected, and the drawer stays closed.
10. Shift+click the row of `SEL-0003` in Now. Expect: `SEL-0003`, `SEL-0004`, `SEL-0005`, `SEL-0006`, `SEL-0007` and `SEL-0008` are selected, across Now, Next and the Backlog, the bar reads "6 selected · 17 points", and the drawer stays closed.
11. Click the title of `SEL-0007`. Expect: the drawer opens and the six rows stay selected.
12. Press Escape. Expect: the drawer closes and the six rows stay selected.
13. Click Clear selection, the X at the right end of the bar. Expect: no row is selected and the bar slides away.
14. Tick the checkbox of `SEL-0003`. Expect: the bar reads "1 selected · 5 points".
15. Shift+click the checkbox of `SEL-0008`, further down in the Backlog. Expect: the checkboxes of `SEL-0003` to `SEL-0008` are ticked, the bar reads "6 selected · 17 points", and the drawer stays closed.
16. Shift+click the checkbox of `SEL-0008` again. Expect: all six stay ticked and the bar still reads "6 selected · 17 points".
17. Click Clear selection. Expect: no row is selected.
18. Tick the checkbox of `SEL-0006`. Expect: the bar reads "1 selected · 3 points".
19. Reload the page. Expect: no row is selected and no bar shows.

#### Selecting with the keyboard

1. Click the title of `SEL-0006`. Expect: the drawer opens.
2. Press Escape. Expect: the drawer closes, the focus ring is on the row of `SEL-0006`, and its checkbox shows.
3. Press X. Expect: `SEL-0006` is selected and the bar reads "1 selected · 3 points".
4. Press Shift+Down. Expect: `SEL-0007` is added, focus moves to it, and the bar reads "2 selected · 8 points".
5. Press Shift+Down again. Expect: `SEL-0008` is added, focus moves to it, and the bar reads "3 selected · 9 points".
6. Press Shift+Up. Expect: `SEL-0008` is deselected, focus moves to `SEL-0007`, and the bar reads "2 selected · 8 points".
7. Press Ctrl+A (Command+A on a Mac). Expect: all six Backlog rows are selected, no row in Now or Next is, and the bar reads "6 selected · 23 points".
8. Press Escape. Expect: the selection is cleared, the bar slides away, and the drawer stays closed.
9. Press X on the focused row, `SEL-0007`. Expect: the bar reads "1 selected · 5 points".
10. Press Enter. Expect: the drawer of `SEL-0007` opens.
11. Press Escape. Expect: the drawer closes and `SEL-0007` stays selected.
12. Press Escape again. Expect: the selection is cleared.
13. Tick the checkbox of `SEL-0003`. Expect: the bar reads "1 selected · 5 points".
14. Tick the checkbox of `SEL-0010`. Expect: the bar reads "2 selected · 7 points".
15. Click the Filter by code or title button, left of Type, and type `Backlog`. Expect: the list narrows to the six Backlog rows, `SEL-0003` leaves the selection, and the bar reads "1 selected · 2 points".
16. Press Ctrl+A (Command+A on a Mac) in the filter field. Expect: the field's text is highlighted and the bar still reads "1 selected · 2 points".
17. Press Backspace. Expect: the field is empty, all ten rows return, and `SEL-0010` is still selected.
18. Click the title of `SEL-0010`. Expect: the drawer opens.
19. Click the ticket title at the top of the drawer. Expect: it becomes an editable field.
20. Press Escape. Expect: the edit is cancelled with the title still "Backlog 2 points", the drawer stays open, and `SEL-0010` stays selected.
21. Click the X at the top of the drawer. Expect: the drawer closes and the bar still reads "1 selected · 2 points".

#### The selection bar

1. Press Select all in the bar. Expect: every row in Now, Next and the Backlog is selected, the bar reads "10 selected · 34 points", and Select all is dimmed.
2. Click Clear selection. Expect: the bar slides away.
3. Tick the checkbox of `SEL-0006`. Expect: the bar reads "1 selected · 3 points".
4. Shift+click the row of `SEL-0008`. Expect: the bar reads "3 selected · 9 points".
5. Click the title of `SEL-0011`. Expect: the drawer opens.
6. Press Escape. Expect: the drawer closes, the focus ring is on the row of `SEL-0011`, and the three rows stay selected.
7. Press Tab four times. Expect: focus visits the actions button of `SEL-0011`, the Closed sprints button and New epic, then lands on Select all in the bar.
8. Press Right. Expect: focus moves to Move to sprint.
9. Press End. Expect: focus moves to Clear selection.
10. Press Home. Expect: focus moves back to Select all.
11. Press Tab. Expect: focus leaves the bar, which is a single Tab stop.
12. Click Clear selection. Expect: no row is selected.

#### Moving to a sprint

1. Tick the checkbox of `SEL-0006`. Expect: the bar reads "1 selected · 3 points".
2. Shift+click the row of `SEL-0008`. Expect: the bar reads "3 selected · 9 points".
3. Click Move to sprint in the bar. Expect: a menu above the bar lists `SPRINT-0002` (Active), `SPRINT-0003` and Backlog.
4. Pick `SPRINT-0003`. Expect: the toast "Moved 3 tickets to SPRINT-0003, now 11 points", Next lists `SEL-0005`, `SEL-0006`, `SEL-0007` and `SEL-0008` in that order, the three moved rows stay selected, and focus is on Move to sprint.
5. Click Clear selection. Expect: no row is selected.
6. Tick the checkbox of `SEL-0002`. Expect: the bar reads "1 selected · 3 points".
7. Tick the checkbox of `SEL-0004`, below the Done line in Now. Expect: the bar reads "2 selected · 4 points".
8. Click Move to sprint, then pick Backlog. Expect: the toast "Moved 2 tickets to the backlog. 1 done ticket is not listed there." with an Undo button, `SEL-0004` gone from the page and from the selection, `SEL-0002` last in the Backlog, and the bar reading "1 selected · 3 points".
9. Click Undo in the toast while it shows. Expect: the toast "Move undone", `SEL-0004` back below the Done line in Now, and `SEL-0002` still in the Backlog.
10. Click Clear selection. Expect: no row is selected.
11. Tick the checkbox of `SEL-0003`. Expect: the bar reads "1 selected · 5 points".
12. Tick the checkbox of `SEL-0009`. Expect: the bar reads "2 selected · 13 points".
13. Click Move to sprint, then pick `SPRINT-0002`. Expect: the toast "Moved 1 ticket to SPRINT-0002, now 14 points", `SEL-0003` stays where it was, `SEL-0009` is below it and above the Done line, and both rows stay selected.

#### Moving to the top or bottom

1. Click Clear selection. Expect: no row is selected.
2. Tick the checkbox of `SEL-0009`. Expect: the bar reads "1 selected · 8 points".
3. Ctrl+click the row of `SEL-0007` in Next (Command+click on a Mac). Expect: the bar reads "2 selected · 13 points".
4. Click Move to the top. Expect: the toast "Moved 2 tickets to the top of their groups", `SEL-0009` first in Now above `SEL-0003`, `SEL-0007` first in Next above `SEL-0005`, and both rows still selected.
5. Click Move to the bottom. Expect: the toast "Moved 2 tickets to the bottom of their groups", `SEL-0009` below `SEL-0003` and above the Done line, and `SEL-0007` last in Next.
6. Open the sort menu in the toolbar above the list, the button reading Planning order, and pick Priority. Expect: Move to the top and Move to the bottom are dimmed, and pointing at one shows "Sorted by Priority. Sort by planning order to reorder."
7. Open the sort menu and pick Planning order. Expect: both buttons work again.

#### The row menu

1. Click Clear selection. Expect: no row is selected.
2. Tick the checkbox of `SEL-0003`. Expect: the bar reads "1 selected · 5 points".
3. Ctrl+click the row of `SEL-0009` (Command+click on a Mac). Expect: the bar reads "2 selected · 13 points".
4. Ctrl+click the row of `SEL-0007`. Expect: the bar reads "3 selected · 18 points".
5. Right-click the row of `SEL-0009`. Expect: a menu titled "3 tickets" with Move to sprint, Move to the top and Move to the bottom.
6. Pick Move to sprint, then Backlog. Expect: the toast "Moved 3 tickets to the backlog", the last three Backlog rows are `SEL-0003`, `SEL-0009` and `SEL-0007` in that order, and all three stay selected.
7. Right-click the row of `SEL-0010`, which is not selected. Expect: the usual menu (Open, Move to sprint, Move to the top of its group, and so on) and the three rows still selected.
8. Press Escape. Expect: the menu closes and the three rows stay selected.
9. Press Escape again. Expect: the selection is cleared.

#### On a phone width

1. Zoom the browser to 300% with Ctrl and + (Command and + on a Mac). That is a 480 px page on a 1440 px wide screen; use 400% on a 1920 px wide screen. Expect: a checkbox at the start of every row without pointing at it, and no sideways scroll of the page.
2. Tick the checkbox of `SEL-0010`. Expect: the bar shows the count and five icon-only buttons, fits inside the window with a gap on both sides, and the page does not scroll sideways.
3. Point at the first icon of the bar. Expect: the tooltip "Select all".
4. Click the X icon of the bar. Expect: no row is selected.
5. Press Ctrl+0 (Command+0 on a Mac) to reset the zoom. Expect: the page returns to its full width.

#### Keyboard shortcuts list

1. Press `?` on the page. Expect: the Keyboard shortcuts modal has a Selection group with four rows: Toggle the focused ticket (X), Extend the selection (Shift with Up or Down), Select the group's tickets (Ctrl+A, Command+A on a Mac) and Clear the selection (Esc).
2. Press Escape. Expect: the modal closes.

#### From the terminal

1. Add two Backlog tickets to Next. Run in `/tmp/claude-1000/s/615912402091/scratchpad/select-demo`:

   ```
   /storage/development/lioneil/diskette/diskette sprint add SPRINT-0003 SEL-0010 SEL-0011
   ```

   Expect: with no reload, `SEL-0010` and `SEL-0011` move to the end of Next on the page.
2. Take them out again. Run in the same folder:

   ```
   /storage/development/lioneil/diskette/diskette sprint remove SEL-0010 SEL-0011
   ```

   Expect: with no reload, both rows are back in the Backlog.

### Checked for you

Run in headless Chrome with real mouse, key and touch events against the same build, on a copy of the demo project.

- A conflict from a terminal edit during a batch: with `*/api/v1/events*` blocked so the page could not hear the change, `SEL-0010`, `SEL-0011` and `SEL-0002` were selected, `diskette edit SEL-0010 --title "Changed from the terminal"` ran, and Move to sprint to `SPRINT-0003` toasted "Moved 2 of 3 tickets. SEL-0010 changed elsewhere."; `SEL-0010` showed the new title and all three stayed selected.
- The server stopped before a batch: with the server killed, Move to sprint on `SEL-0003` and `SEL-0009` toasted and announced "Could not move the tickets. Cannot reach the server." and both rows stayed selected.
- The progress count: Select all on ten rows, then Move to sprint and Backlog, counted only the four tickets not already in the Backlog, "Moving 1 of 4", "Moving 2 of 4", "Moving 3 of 4" and "Moving 4 of 4" (every count seen, with each write slowed to 250 ms), with all five bar buttons disabled, then "Moved 4 tickets to the backlog. 1 done ticket is not listed there."
- A reader without write access: with `/api/v1/meta` rewritten to `can_write: false`, the page had no checkbox and no bar, Ctrl+click and Shift+click only opened the ticket, X, Shift+Down and Ctrl+A did nothing, a touch long press at 390 px selected nothing (on release it opened the ticket, as a tap does), and the shortcuts list had no Selection group.
- A touch long press at 390 px as a writer: holding the row of `SEL-0011` for 650 ms selected it and opened no drawer; the checkboxes were always shown, and the bar was icon-only inside the window with the page 390 px wide, as at 480 px.
- The announcements, one per change, the bar's count being plain text with no live region: the page's live region announced "SEL-0006 selected, 1 selected", "SEL-0010 deselected, 1 selected", "6 selected" after a range and after Ctrl+A, "10 selected" after Select all, "Selection cleared", "6 tickets match" for the filter, and the text of each batch toast listed above.
- Leaving the page: with `SEL-0010` selected, going to the Board and back to Planning showed an empty selection.
- Reduced motion: with `prefers-reduced-motion` set to no preference the bar's slide ran 0.22 s in and 0.22 s out; set to reduce it ran 0.001 s.
- The dark theme: with `prefers-color-scheme` dark, the selected fill was `rgb(27, 43, 71)` with row text at a contrast of 11.45:1, and the bar's text on its background was 13.63:1 (light theme: 10.89:1 and 12.63:1).

### Sibling work

- Dragging a selection (DEV-0089) is not in this ticket.
- Archive, delete or retag a selection (DEV-0090) is not in this ticket, so the bar has no such button.

### Cleanup

1. Stop the demo server, which runs in the background as process 2885311. Run in any folder:

   ```
   kill 2885311
   ```

2. Remove the demo folder:

   ```
   rm -r /tmp/claude-1000/s/615912402091/scratchpad/select-demo
   ```
