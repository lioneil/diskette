# Show the epics and their tickets in an Epics card beside the Planning page's sprints

> **For agentic workers:** REQUIRED: use the delegating skill to build this plan task by task. Steps use `- [ ]` checkboxes for tracking.

**Goal:** give the Planning page an Epics card beside its sprints and the Backlog, with each epic's progress, a Filter epics field, the epic's tickets grouped by sprint, an Epic filter in the page header, and the card in a side or bottom sheet below 1024 px of main area, as the spec `DEV-0146-spec-show-the-epics-and-their-tickets-in-an-epics-card-beside-the.md` in this folder states; and make two small fixes in the same branch (default select buttons 34 px high, the board's sort named "Planning order").

**Rework (2026-11-17):** Phase 5 turns the card into a list whose epics open in the ticket drawer, adds a "New epic" button and Shift+N, adds a + to the active and planned sprint cards and the Backlog card, and gives the New ticket modal fixed fields (`progress/rework.md`). The Goal and Architecture below describe the card Phases 1 to 4 built; where they name the Filter epics field, the expanded tickets or the epic funnel, Phase 5 removes them.

**Architecture:** the web board only. Every epic, count and group is derived from the tickets and sprints the page already loads (`useBoard().ordered`, `useSprints`). A new `useEpicProgress.js` counts an epic's tickets for the card, the drawer (DEV-0114) and the Epics page (DEV-0054). A new `usePlanningEpics.js` holds the card's state (epics in order, the Filter epics text, the expanded epics, the Done heading, the groups of an epic's tickets) in module-level refs kept per project folder. The narrowing is a new `epic` key of the Planning filters, so the sort, the counts, the phone menu, Clear and the saved view follow with no change of their own. The card shows below and beside the main column by an `@container main` rule at 1024 px; a sheet takes its place below that.

**Tech stack:** Vue 3 (`<script setup>`, composables with module-level state), Vitest with happy-dom, ESLint with the project's `local/*` rules, Stylelint, Prettier, cspell, vue-tsc.

## Global constraints

- Conventional Commits subject only, no trailers and no attribution of any kind (every subagent dispatched for this plan inherits this rule), no ticket code, phase, task or criterion number in a source file, a test name or a source commit message. A commit whose diff is only files under `docs/dev/` may name `DEV-0146`.
- No em dash or en dash anywhere, code comments included. Comments and docstrings follow `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` (an installed copy: never edit it): a JSDoc comment on each `defineProps` key, a call-signature `@type` on `defineEmits`, `@param` and `@returns` on composables.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`: `makeLayoutProps` defaults `gap` to `default` (12 px).
- When a shared default changes, update every caller that spelled out the old value, and check every caller that relied on it.
- Never add a class, a lint suppression or a rule exception only to make lint pass. Use the primitive's prop, or fix the markup.
- Before adding a component, search for its kebab-case name as an existing class: `local/no-shared-class` gives a same-named class to the new component and fails every other user of it.
- A claim that the code "already does X", in a spec, shape or brief, cites the file and the function that does it.
- A brief lists every visible change the user approved; any other visible difference is a regression to fix. The approved visible changes are the Epics card, its sheets and the Epic filter as drawn in `docs/dev/in-progress/DEV-0146/progress/mockup/index.html`, the Filter epics field in the card's header row after the title and count (growing to fill the row, 24 px from the count), the page's two sections 24 px apart, the Epics button in the page header below 1024 px, default select buttons 34 px high, and "Planning order" in the board's sort menu, toast and announcement.
- A UI brief lists the states to check in a real browser before hand-off: hover, focus, an open menu, the dark theme and 390 px. happy-dom lays nothing out, so CSS with no effect passes the unit suite.
- A claim about a library's behaviour, in a spec, plan or brief, is proven by running it with the version the repo pins.
- Servers run in the foreground and are stopped before the agent finishes; none is left running.
- Classes are named after their component in whole words (`.planning-epic-title` in `PlanningEpic.vue`), never a `dk-` prefix; layout goes through `components/containers/`. Page containers are `*MainWindow.vue`. New UI is split into components, never inlined into a big template. Controls own their parts: a hint or sub-part is a prop of the control. Uppercase text uses the sans face. Match Vuetify's prop names.
- Branch `feature/DEV-0146-epics-card` in `/storage/development/lioneil/diskette`, no worktree. An issue found while working this ticket is fixed in this ticket and noted in `progress/`; points rise on the ticket, and only rework past 8 points splits.
- Phase 5 visible changes: the Epics card as a list with a + button, the + on the sprint and Backlog cards, and the New epic and New ticket modals with fixed fields, as drawn in `docs/dev/in-progress/DEV-0146/progress/mockup-list/index.html` and listed in `progress/rework.md`; any other visible difference is a regression to fix. The tree mockup `progress/mockup/index.html` is superseded for the card.
- Component tasks (Tasks 10 to 15) start only after the user approves `progress/shapes.md`. Tasks 1 to 9 may run before that.
- No per-task reviewer. One whole-ticket review runs after the last phase.
- Commands run from `/storage/development/lioneil/diskette/web`: tests `npx vitest run <files>`, lint `npx eslint <files>`, `npx stylelint "<files>"`, `npx prettier --check <files>`, types `npm run lint:types`, spelling `npx cspell --no-progress <files>`.

## Code grounding

Layers, for every line below: the web board only. The server (`internal/`), `/api/v1`, the CLI and the MCP tools do not change: `listTickets()` in `web/src/api/tickets.js` returns every ticket with its `parent`, and `tickets` in `internal/httpserver/api.go` leaves the hidden columns out unless `all=1`.

- Modify: `web/src/components/controls/SelectButton.vue` (`.select-button-default .select-button-button`): the working-tree fix, `height: 32px; padding: 0 28px 0 11px;`, which is 34 px with its borders.
  - Shared defaults: callers of a default `SelectButton`: the New ticket modal's fields (`useNewTicketModal.js`), the drawer's fields and any `SelectButton` without `size="small"`, found with `grep -rn "SelectButton" web/src --include=*.vue`; each was 41 px (44 px on a phone) and becomes 34 px. The small rule is unchanged.
  - Tests: `peripheral`, covered by the browser check (happy-dom lays nothing out).
- Modify: `web/src/composables/useBoardSort.js` (the `manual` entry of `SORTS`: label `Planning order`), `web/src/composables/useLaneSortable.js` (the toast), `web/src/composables/useCardMoveKeys.js` (the announcement): the working-tree wording fix; the sort key stays `manual`.
  - Shared defaults: saved board views keep `manual`; `web/tests/useBoardViewManual.test.js` names a describe block "the Manual order" and is renamed to "the Planning order"; `web/tests/useDropMenu.test.js:22` and `web/eslint/rules/no-littering.test.js:42` use "Manual order" as unrelated fixture data and stay.
  - Tests: `web/tests/useBoardSort*.test.js` if present, else a new case in `web/tests/useBoardViewManual.test.js`; `core`.
- Create: `web/src/composables/useEpicProgress.js`: the one function that counts an epic's tickets.
  - Reuse: `useBoard()` (`tickets`, `ordered`, `columns` in `web/src/composables/useBoard.js`); `usePlanningGroups.js` `tally` counts rows the same way for a sprint. A new unit is needed because no function counts by `parent`.
  - Composable state: none of its own, it reads the board's refs.
  - Tests: `web/tests/useEpicProgress.test.js` (new); `core`.
- Create: `web/src/composables/usePlanningEpics.js`: the card's state.
  - Reuse: `usePlanningCollapse.js` (module-level refs, restore once `meta.dir` is known, detached `effectScope`, saved per folder); `usePlanningFilterAnnouncement.js` (`ANNOUNCE_DELAY` 500 ms and the timer cleared with `onScopeDispose`); `usePlanningGroups.js` (`active`, `planned`, `closed`).
  - Composable state: `text`, `expanded` and `doneChoice` at module level; the watchers created once in a detached `effectScope(true)`; the timer released with `onScopeDispose`.
  - Storage: new `PREFERENCES.planningEpics = 'diskette.planning.epics'` in `web/src/preferences.js` with a comment; value `{ [dir]: { expanded: string[], done: boolean } }`; restore keeps `expanded: []` and `done: false` for any part it cannot read and drops codes of epics the project no longer has.
  - Tests: `web/tests/usePlanningEpics.test.js` (new); `core`.
- Modify: `web/src/composables/useTicketView.js` (`matchesFilters`): one line for the `epic` key.
  - Shared defaults: `useBoardView.js` passes filters with no `epic` key and `f.epic?.length` is false for it, so the board is unchanged; `web/tests/useBoardView*.test.js` stay unchanged and prove it.
  - Tests: `web/tests/usePlanningFilter.test.js` (extend); `core`.
- Modify: `web/src/composables/usePlanningView.js` (`DEFAULT_FILTERS`, `menus`, the returned object): `epic: []`, the Epic menu after Column, `toggleEpic(code)`.
  - Reuse: the `column` entry of `menus` (the chosen values that are gone stay listed); `usePlanningEpics` for the options.
  - Shared defaults: a saved `diskette.planning.view` with no `epic` key restores to `[]` through `restore`'s per-key loop; `usePlanningFilterMenu.js` and `PlanningToolbar.vue` build from `menus` and need no change.
  - Tests: `web/tests/usePlanningView.test.js` (extend, and its storage assertion at line 161 gains `epic: []`), `web/tests/usePlanningFilterMenu.test.js` (the row list at line 26 gains `'menu:epic'`), `web/tests/PlanningMainWindow.test.js` (line 112 gains `'Epic'`); `core`.
- Create: `web/src/composables/usePlanningEpicsLayout.js`: whether the main area is 1024 px or wider, the phone query and the sheet's open state.
  - Reuse: `useSlideGroup.js` (a `ResizeObserver` created when the element exists and disconnected with `onScopeDispose`, guarded by `typeof ResizeObserver`); `useMediaQuery.js`; `ItemDetail.vue` (`useMediaQuery('(max-width: 760px)')`).
  - Composable state: refs per call (the page is the one caller); the observer released with `onScopeDispose`.
  - Tests: `web/tests/usePlanningEpicsLayout.test.js` (new); `core`.
- Create: `web/src/composables/usePlanningEpicsNavigation.js`: the roving Tab stop and the keys of the tree.
  - Reuse: `usePlanningRows.js` (`isTabbable`, `remember`, `stepFrom`) and `usePlanningNavigation.js` (`onKeydown`, `onFocusin`); `usePlanningFocus.js` (focus after `nextTick`).
  - Composable state: module-level `current` code; no watcher.
  - Tests: `web/tests/usePlanningEpicsNavigation.test.js` (new); `core`.
- Modify: `web/src/composables/usePlanningNavigation.js` (the `watch(code, ...)` that returns focus when the drawer closes) and `usePlanningEpicsNavigation.js` (`rememberOpener`, `takeOpener`): only if the browser check in Task 15 shows focus does not return to the ticket line.
  - Tests: `web/tests/usePlanningNavigation.test.js` (extend); `core`.
- Create: `web/src/components/planning/PlanningEpicTicket.vue`, `PlanningEpicTicketGroup.vue`, `PlanningEpicTickets.vue`, `PlanningEpic.vue`, `PlanningEpics.vue`, `PlanningEpicsButton.vue`, `PlanningEpicsSheet.vue`: the card and its parts, as `progress/shapes.md` shapes them.
  - Props: none of the `web/src/props/` factories apply (`makeItemsProps`, `makeColorProps`, `makeVariantProps`, `makeLayoutProps`, `makeControlProps` declare props no one of these six components takes); each takes its own domain props. `PlanningEpicsSheet` passes `border`, `handles` and `label` to `DrawerPanel`; `PlanningEpics` passes `label`, `placeholder`, `clearable` and `shortcut` to `SearchInput`, as `PlanningMainWindow.vue` passes them today.
  - Reuse: `SprintGroup.vue` and `PlanningGroupHeader.vue` (card, header, chevron), `PlanningDoneDivider.vue` (group heading look), `PlanningMainWindow.vue` (skeleton, error state, closed-sprints button), `ItemDetail.vue` (`DrawerPanel` with `SheetGrabber` and `isPhone`), `CommandPaletteDialog.vue` (`HighlightedText`). `TicketLine.vue` is one ellipsed line and cannot stack the code over a two-line title, so `PlanningEpicTicket` is new.
  - Tier and composition: molecules in `components/planning/`, made of `Sheet`, `Flex`, `Block`, `List`, `ListItem`, `Button`, `CloseButton`, `SearchInput`, `HighlightedText`, `ProgressBar`, `Badge`, `StatusDot`, `TypeGlyph`, `VisuallyHidden`, `Divider`, `EmptyMessage`, `EmptyState`, `SkeletonLines`, `DrawerPanel`, `SheetGrabber`, `Scrim`, `FadeTransition`; no native layout, list or control element.
  - Classes: `.planning-epic`, `.planning-epic-*`, `.planning-epics`, `.planning-epics-*`, `.planning-epic-ticket`, `.planning-epic-ticket-*`, `.planning-epic-tickets`, `.planning-epic-tickets-*`, `.planning-epics-button`, `.planning-epics-sheet`; `grep -rn "planning-epic" web/src` found none.
  - Events and docs: `defineEmits` with call-signature `@type` and a JSDoc comment on every `defineProps` key.
  - Icons: existing `IconFunnel`, `IconZap`, `IconChevronDown`, `IconX`, `IconSearch` in `web/src/components/icons/`.
  - Tests: `web/tests/PlanningEpics.test.js` (new); `peripheral`.
- Modify: `web/src/components/planning/PlanningMainWindow.vue` (the template's `.planning-main-window-page`, the header's buttons, the `<style>`): two sections, the Epics button, the sheet.
  - Reuse: its own `@container main (width < 1260px)` rules; `useMediaQuery('(max-width: 760px)')` already in the file.
  - Shared defaults: `scroll-padding-top: 55px`, `95px` and `101px` become `var(--planning-main-window-header)` set to those three values.
  - Tests: `web/tests/PlanningMainWindow.test.js` (extend); `peripheral`.
- Test: the full web suite and `npm run lint` at the end of each phase.


Phase 5 (the rework of 2026-11-17), every line below. Layers: the web board only again; the server (`internal/`), `/api/v1`, the CLI and the MCP tools do not change, because `create` in `web/src/composables/useTicketWrites.js` already sends `type`, `sprint` and `column` to `POST /api/v1/tickets` (`Create` in `internal/domain/create.go` files the ticket at the bottom of its column's lane).

- Modify: `web/src/composables/useNewTicketModal.js` (`open`, `title`, `isDisabled`, `menus`): `open(name, preset = {})`, the fixed fields, the title "New epic", the disabled Epic item.
  - Reuse: its own `isDisabled` (the sprint while the type is epic) and `useFieldMenus().typeItems`; the disabled item uses `disabled` from the `MenuItem` typedef in `web/src/composables/useDropMenu.js`, which `DropMenu` already honours (`it.disabled` in its pick handlers).
  - Composable state: a module-level `fixed` ref beside `form`, `column` and `error`; no watcher, so the detached `effectScope` of `wire` is unchanged.
  - Shared defaults: the existing callers `open(name)` in `KanbanColumn.vue` and the C action in `useShortcuts.js` pass no preset, so `fixed` is `[]` and `title` is "New ticket" for them; `NewTicketModal.vue` needs no change (its `SelectButton` takes `:disabled="isDisabled(s.field)"`).
  - Tests: `web/tests/useNewTicketModal.test.js` (extend); `core`.
- Create: `web/src/composables/usePlanningNewTicket.js`: `newEpic()` and `newTicketIn(sprint)`.
  - Reuse: `usePlanningEpicsOpen.js` (a small composable that calls another composable and returns handlers); a new unit is needed because the card and both group components share the two calls.
  - Composable state: none.
  - Tests: `web/tests/usePlanningNewTicket.test.js` (new); `core`.
- Modify: `web/src/composables/useShortcutTable.js` (the `planning` group) and `web/src/composables/useShortcuts.js` (`actions.newEpic`): the Shift+N row and its action.
  - Reuse: the `Shift`+`E` row of the `drawer` group (`key: 'E'`, `write: true`) for the uppercase-letter match in `matches`; `actions.planSprint` for the `view.value !== 'planning'` guard.
  - Shared defaults: the `N` row is a lowercase letter row and needs Shift up, so Shift+N matches only the new row; the Keyboard shortcuts modal lists the rows from `visibleGroups`, so the modal's row needs no component change.
  - Tests: `web/tests/useShortcutTable.test.js` (extend), `web/tests/useShortcutsGo.test.js` (extend); `core`.
- Delete: `web/src/components/planning/PlanningEpicTickets.vue`, `PlanningEpicTicketGroup.vue`, `PlanningEpicTicket.vue`: the card has no ticket lines. `grep -rn "PlanningEpicTicket" web/src web/tests` must print nothing afterwards.
- Modify: `web/src/components/planning/PlanningEpic.vue`: one epic as a button.
  - Props: `epic` and `tabbable`, its own domain props; none of the `web/src/props/` factories (`makeItemsProps`, `makeColorProps`, `makeVariantProps`, `makeLayoutProps`, `makeControlProps`) declares a prop it takes.
  - Reuse: the unstyled `Button` usage of the row button in `PlanningRow.vue`; `ProgressBar`, `TypeGlyph` as the file uses them today.
  - Tier and composition: a molecule in `components/planning/` made of `ListItem`, `Button`, `Flex`, `TypeGlyph` and `ProgressBar`; no native element; a new `Flex` that replaces markup with no gap passes `gap="none"`.
  - Classes: `.planning-epic-button` and the existing `.planning-epic-*`; `grep -rn "planning-epic-button" web/src` found none outside this file; the chevron, funnel, tickets and highlight classes are deleted with their markup.
  - Events and docs: `defineEmits` with the call-signature `@type` for `open`, and a JSDoc comment on each `defineProps` key.
  - Shared defaults: the DOM contract `[data-epic]` stays (now the button), so `usePlanningEpicsNavigation.js`, `usePlanningNavigation.js` and the tests that select it keep their selector.
  - Tests: `web/tests/PlanningEpics.test.js` (update); `peripheral`.
- Modify: `web/src/components/planning/PlanningEpics.vue`: the list, the + button, no search.
  - Props: `state` and `sheet` unchanged; the + `Button` takes `aria-label` and `title` as `PlanningEpicsSheet.vue`'s `CloseButton` takes `label`.
  - Reuse: `PlanningEpicsSheet.vue` (the close button, the `actions` slot after the +); `PlanningGroupHeader.vue` (the icon `Button` with a Lucide icon in a card header); `usePlanningNewTicket().newEpic`.
  - Tier and composition: the same molecule; `SearchInput`, `EmptyMessage` for "No epics match." and the count text are removed.
  - Classes: `.planning-epics-*` as today; the + button takes no new class.
  - Events and docs: `retry`, `open` and `new`; the + button has `aria-keyshortcuts="Shift+N"`, and the actions `Flex` has `gap="small"` (8 px) between the + and the sheet's close button.
  - Icons: the existing `IconPlus` in `web/src/components/icons/` (`IconChevronDown` stays for the Done heading).
  - Tests: `web/tests/PlanningEpics.test.js`, `web/tests/PlanningMainWindow.test.js` (update); `peripheral`.
- Modify: `web/src/composables/usePlanningEpics.js`: the list and the Done choice only.
  - Reuse: `usePlanningCollapse.js` for the saved shape `{ [dir]: { done } }` it already follows.
  - Composable state: module-level `doneChoice`; the detached `effectScope` keeps the restore and save watchers; the announcement timer and `onScopeDispose` are removed with it.
  - Storage: `PREFERENCES.planningEpics` in `web/src/preferences.js` is unchanged; the value becomes `{ [dir]: { done: boolean } }`, an old `expanded` value is ignored, and restoring keeps `done: false` for any part it cannot read.
  - Shared defaults: `usePlanningView.js` reads `epics` only; `useTicketMatch.js` and `useTicketSearch.js` are unchanged from `main`, since the card marks no matches.
  - Tests: `web/tests/usePlanningEpics.test.js` (update); `core`.
- Modify: `web/src/composables/usePlanningEpicsNavigation.js` (`isTabbable`, `onFocusin`, `onKeydown`) and `web/src/composables/usePlanningNavigation.js` (`focusLine` becomes `focusEpic`, which the drawer-close chain also tries after the ticket's row): the list's keys, one Tab stop per list and the focus return to the epic's button.
  - Reuse: `usePlanningRows.js` (`stepFrom`) and the existing `rememberOpener` and `takeOpener`.
  - Composable state: module-level `current`, holding the last focused epic of each list, and `opener` as before.
  - Tests: `web/tests/usePlanningEpicsNavigation.test.js`, `web/tests/usePlanningNavigation.test.js` (update); `core`.
- Modify: `web/src/components/planning/SprintGroup.vue` (`#actions`) and `web/src/components/planning/BacklogGroup.vue` (a new `#actions`): the + buttons.
  - Props: none new; the buttons use `hasAction` and `canWrite`, which the files already compute.
  - Reuse: `PlanningGroupHeader.vue` (an icon `Button` with a Lucide icon and an `aria-label`), `OverflowButton` usage in `SprintGroup.vue` for the order of the header's actions; `usePlanningNewTicket().newTicketIn`.
  - Tier and composition: no new component; the `Button` is the control; no new class, and no new `Flex`.
  - Icons: `IconPlus`.
  - Shared defaults: `PlanningGroupHeader.vue` draws its actions `Flex` when the `actions` slot exists, so the Backlog's new slot adds the area; the sprint card's phone layout still moves `SprintGroupAction` to the body through `!isPhone`.
  - Tests: `web/tests/PlanningMainWindow.test.js` (extend); `peripheral`.
- Modify: `web/src/components/planning/PlanningEpicsSheet.vue`, `web/src/components/planning/PlanningMainWindow.vue`, `web/src/composables/usePlanningEpicsSheet.js`, `web/src/composables/usePlanningEpicsLayout.js` and `web/src/composables/usePlanningEpicsOpen.js`: the sheet's + button.
  - Reuse: `closeSheet({ restoreFocus: true })` in `usePlanningEpicsLayout.js`, which closes the sheet, waits a tick and focuses the Epics button; `usePlanningNewTicket().newEpic`.
  - Behavior: the sheet emits `new` from its card, the page binds it to `onSheetNew` of `usePlanningEpicsLayout.js`, which awaits `closeSheet({ restoreFocus: true })` and then calls `newEpic()`. `usePlanningEpicsSheet.js` holds no copy of the Epics button query.
  - Tests: `web/tests/PlanningMainWindow.test.js` (the sheet's + closes the sheet, focuses the Epics button, then runs `newEpic` once); `peripheral`.
- Create: `web/src/composables/usePlanningEpicsSheetState.js`, and modify `web/src/composables/useShortcuts.js` (`onKey`): the shared open state of the sheet, which `usePlanningEpicsLayout.js` writes and `onKey` reads to stay quiet while the sheet is open.
  - Reuse: `useOverlay.js` is single-active and would close the sheet when a modal opens, so the sheet stays outside it; the state is one module-level ref, as the page has one sheet.
  - Composable state: one module-level `sheetOpen` ref, reset by `usePlanningEpicsLayout.js` in `onScopeDispose`.
  - Tests: `web/tests/useShortcutsGo.test.js` (N, Shift+N, C and a chord do nothing while the sheet is open and work after it closes); `core`.
- Unchanged and checked: `web/src/components/planning/PlanningEpicsButton.vue`, `NewTicketModal.vue`.
- Unchanged from `main`: `web/src/composables/useTicketMatch.js` and `web/src/composables/useTicketSearch.js`.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-4, AC-5 | VP-1 | Tasks 12, 14, 18; `PlanningMainWindow.test.js`; User Testing Guide steps 3, 4 |
| US-2 | AC-7, AC-8, AC-9 | VP-1 | Tasks 4, 5, 11, 12, 18; `useEpicProgress.test.js`, `usePlanningEpics.test.js`, `PlanningEpics.test.js`; User Testing Guide step 3 |
| US-3 | AC-10, AC-11, AC-12 | VP-1 | Task 4; `useEpicProgress.test.js` |
| US-4 | Removed 2026-11-17 (AC-6, AC-13 to AC-20, AC-53) | none | Task 18 deletes the Filter epics field and its tests |
| US-5 | Removed 2026-11-17 (AC-21 to AC-24) | none | Task 18 deletes the expanded tickets and their components |
| US-6 | AC-25, AC-26, AC-41, AC-49 | VP-14 | Tasks 15, 18; `PlanningEpics.test.js`, `usePlanningNavigation.test.js`; User Testing Guide step 5 |
| US-7 | AC-27, AC-31 to AC-34, AC-52 | VP-4 | Tasks 6, 11; `usePlanningView.test.js`, `usePlanningFilter.test.js`, `usePlanningFilterMenu.test.js`; User Testing Guide step 6 |
| US-8 | AC-35 to AC-41 | VP-5 | Tasks 7, 13, 14, 18; `usePlanningEpicsLayout.test.js`, `PlanningMainWindow.test.js`; User Testing Guide step 8 |
| US-9 | AC-42, AC-43 | VP-6 | Tasks 5, 18; `usePlanningEpics.test.js`; User Testing Guide step 7 |
| US-10 | AC-26, AC-39, AC-44, AC-45, AC-49, AC-69, AC-74, AC-85, AC-86 | VP-7 | Tasks 8, 15, 17, 18, review fixes; `usePlanningEpicsNavigation.test.js`, `usePlanningNavigation.test.js`, `useShortcutsGo.test.js`; User Testing Guide step 14 |
| US-11 | AC-50, AC-51, AC-52, AC-54, AC-70, AC-76, AC-78 | VP-8 | Tasks 10, 11, 12, 18, 19; `PlanningEpics.test.js`, `PlanningMainWindow.test.js`; User Testing Guide step 15 |
| US-12 | AC-55 to AC-58, AC-71 | VP-9 | Tasks 12, 18; `PlanningEpics.test.js`; User Testing Guide step 16 |
| US-14 | AC-60, AC-81 | VP-9 | Tasks 12, 14, 18, 19; `PlanningMainWindow.test.js`, `PlanningEpics.test.js`; User Testing Guide step 17 |
| US-15 | AC-61 | VP-11 | Task 20; User Testing Guide step 18 |
| US-16 | AC-62 | VP-12 | Task 1; User Testing Guide step 2 |
| US-17 | AC-63, AC-64 | VP-13 | Task 2; `useBoardViewManual.test.js`; User Testing Guide step 1 |
| US-18 | AC-70, AC-72, AC-73, AC-74, AC-75, AC-81, AC-84 | VP-15 | Tasks 17, 18; `useNewTicketModal.test.js`, `usePlanningNewTicket.test.js`, `useShortcutTable.test.js`, `useShortcutsGo.test.js`, `PlanningEpics.test.js`; User Testing Guide steps 9, 10 |
| US-19 | AC-76 to AC-81 | VP-16 | Tasks 17, 19; `useNewTicketModal.test.js`, `PlanningMainWindow.test.js`; User Testing Guide steps 11, 12 |
| US-20 | AC-72, AC-79, AC-82, AC-83 | VP-15, VP-16 | Task 17; `useNewTicketModal.test.js`; User Testing Guide steps 9, 11, 13 |

US-13 is an `exists` story and gets no row; the Walkthrough runs it (step 19). AC-59 (live updates) is covered by VP-10 in Task 20 and step 19.

## Confidence notes

- Epics from `useBoard().ordered`: `usePlanningGroups.js:36` (`withoutEpics`) filters epics out of `ordered`, so the same list holds them in planning order. High confidence.
- The epic's tickets are `ordered.filter(t => t.parent === code && !hidden.has(t.column))`. The hidden filter is explicit because AC-10 says so; the loaded tickets never include a hidden column (`listTickets()` sends no `all` flag). High confidence.
- Two instances of `PlanningEpics` (the card and the sheet) are possible at once, the card hidden by CSS. The navigation reads the DOM only through the event's own `currentTarget` and `closest`, never `document.querySelector`, so the hidden copy is never reached. The sheet exists only while open. High confidence.
- The Escape key in the sheet: `useSearchInput.js` `onKeydown` calls `preventDefault` when it clears text, so the sheet's bubbling `keydown` closes only when `!e.defaultPrevented`. `useEscapeClose.js` (capture phase) would close the sheet before the field clears, so it is not used. High confidence.
- `container-type: size` on `.planning-main-window` for the card's `max-height` in `cqh`: the element is a flex item with `flex: 1; min-height: 0`, so its height is definite. Medium confidence. Task 14's browser check decides; the fallback is `100dvh` minus the measured app bar and header heights.
- Focus return to a ticket line (AC-26): `usePlanningNavigation.js` returns focus to the main column's row for the ticket (`focusRow(was)`) when the drawer closes, so a ticket that has a row takes focus there, not on the card's line. Task 15 confirms in a browser and adds code for it. Medium confidence on the current behaviour, which the task reads before it changes anything.
- A drawer opened from a sheet's line closes the sheet first, so the line is gone when the drawer closes: focus then returns to the "Epics" button (AC-69, the user's choice on 2026-11-16).
- Untested while planning: no code in this plan was run; each task's tests are the check.

## Phase 1: The two fixes in the working tree

Two changes made before planning, uncommitted. Each is committed on its own after the tests and fixtures that spell the old words are decided. This phase changes no component and can start before the shapes are approved.

### Task 1: Default select buttons are 34 px high

**Kind:** peripheral (one CSS rule; happy-dom lays nothing out)
**Breaking cases:** the New ticket modal at 390 px, where `.select-button-default` sets `font-size: 16px`, must still measure 34 px (targets the phone rule); a focused and an open select button must keep 34 px (targets a focus or open style that changes padding).

**Files:**

- Modify: `web/src/components/controls/SelectButton.vue` (already edited in the working tree)

**Interfaces:**

- Consumes: the working-tree rule `.select-button-default .select-button-button { height: 32px; padding: 0 28px 0 11px; }` with the comment `/* As tall as a default text field's input, so a form's fields line up */`.
- Produces: the same file, committed.

- [x] **Step 1: Read the diff.** `git diff web/src/components/controls/SelectButton.vue` shows only that rule and its comment. The rule is a default `TextField`'s input height (`height: 32px` at `TextField.vue:146`) inside the field's 1 px borders.
- [x] **Step 2: Check the callers.** `grep -rn "SelectButton" web/src --include=*.vue` and list each caller without `size="small"`. For each, name in `progress/` whether it relied on the old height (41 px, 44 px on a phone) for alignment; fix a caller that did.
- [x] **Step 3: Run the suites.** `cd /storage/development/lioneil/diskette/web && npx vitest run && npx stylelint "src/components/controls/SelectButton.vue" && npx prettier --check src/components/controls/SelectButton.vue` → pass.
- [x] **Step 4: Check the height in a browser.** Serve the scratch project of the User Testing Guide Setup in the foreground, open the New ticket modal (key `c`), and read `getComputedStyle` heights of the Title field, a select button and the Create button: each 34. Repeat at 390 px. Stop the server.
- [x] **Step 5: Commit** `git add web/src/components/controls/SelectButton.vue && git commit -m "fix: make default select fields as tall as text fields"`.

### Task 2: "Planning order" in the board's sort

**Kind:** core (the wording is user-visible and a test pins it; the sort key `manual` is stored in saved views)
**Breaking cases:** a saved board view `{"sort":{"field":"manual"}}` must load as the Planning order, not reset to the default (targets a renamed key); the toast and the announcement must read the new words from both the drag path and the keyboard path (targets fixing one of two copies).

**Files:**

- Modify: `web/src/composables/useBoardSort.js`, `web/src/composables/useLaneSortable.js`, `web/src/composables/useCardMoveKeys.js` (already edited in the working tree)
- Test: `web/tests/useBoardViewManual.test.js`, `web/tests/useLaneSortable.test.js`, `web/tests/useCardMoveKeys.test.js` (each if it exists)

**Interfaces:**

- Consumes: `SORTS` entry `{ key: 'manual', label: 'Planning order' }`; `toast('Switch to Planning order to reorder', 'info')`; `announce('Switch to Planning order to reorder')`.
- Produces: the same, committed, with tests.

- [x] **Step 1: Decide the fixtures.** `grep -rn "Manual order" web --exclude-dir=node_modules` finds: `web/tests/useDropMenu.test.js:22` and `web/eslint/rules/no-littering.test.js:42` use the words as fixture data for a generic menu and a lint rule, unrelated to the board's menu: they stay. `web/tests/useBoardViewManual.test.js:18` names a describe block "the Manual order" for the board's `manual` sort: rename it to `the Planning order`. `docs/wiki/coding/vue/composables.md` and `linting.md` spell it in an installed copy of the coding guide: never edit. `grep -rn "Manual order" web/src` must find nothing.
- [x] **Step 2: Write the tests.** In `web/tests/useBoardViewManual.test.js` add `names the manual sort Planning order`: `useBoardSort().SORTS.find(s => s.key === 'manual').label` is `Planning order`, and a restored `{"sort":{"field":"manual"}}` leaves `sort.field` `manual`. If `useLaneSortable.test.js` and `useCardMoveKeys.test.js` exist, add `says Switch to Planning order to reorder` to each (the toast text and the announced text); if one does not exist, add the assertion to the nearest test of that composable and name it in `progress/`.
- [x] **Step 3: Run them.** `npx vitest run tests/useBoardViewManual.test.js tests/useLaneSortable.test.js tests/useCardMoveKeys.test.js` → pass. Show a test can fail: restore `Manual order` in `useBoardSort.js`, run, see the label assertion fail, put `Planning order` back.
- [x] **Step 4: Run the suites.** `npx vitest run && npx eslint src tests --max-warnings 0` → pass; `grep -rn "Manual order" src` → no output.
- [x] **Step 5: Commit** `git add web/src/composables/useBoardSort.js web/src/composables/useLaneSortable.js web/src/composables/useCardMoveKeys.js web/tests && git commit -m "fix: call the board's manual sort Planning order"`.

### Testing

- [x] **Unit** · `web/tests/useBoardViewManual.test.js` (label and saved `manual` view), the lane and key tests (new words).
- [x] **Feature** · N/A: no screen of its own.
- [x] **Verification** · Spec VP-12 and VP-13: tick after Manual steps 1 to 3 hold. 2026-11-16, scratch project: AC-62: pass (VP-12), every field and button in the New ticket modal 34 px at 1910 px and at 388 px (select font 16 px there). AC-63: pass (VP-13), the sort menu lists Planning order, Priority, Code, Recently updated and the page has no "Manual order"; `grep -rn "Manual order" web/src` finds nothing. AC-64: pass (VP-13) by the unit tests of the toast and the announcement; the drag itself was not driven in the browser.

##### Manual *(covers VP-12, VP-13)*

1. Serve the scratch project (User Testing Guide Setup) in the foreground: `cd /tmp/epics-guide && /storage/development/lioneil/diskette/diskette serve --port 7799`, and open http://127.0.0.1:7799/board.
2. Open the sort menu: expect "Planning order" and no "Manual order". Pick Priority, drag a card inside its lane: expect the toast `Switch to Planning order to reorder`.
3. Press `c`, read the heights of the Title field, a select button and the Create button: each 34 px. Repeat at 390 px.
4. Stop the server with Ctrl+C.

## Phase 2: The composables

The logic under the card, with unit tests and no component. After this phase the Planning page shows no change except an "Epic" menu in its header whose options are the project's epics, and the narrowing works from it. This phase starts before the shapes are approved.

### Task 3: `parts` moves into `useTicketMatch.js`

**Kind:** core (the match marks are the text a user reads; a wrong split hides or doubles a character)
**Breaking cases:** `parts('banana', 'an')` must give `b`, `an`, `an`, `a` (repeated matches, targets overlap or a skipped second match); `parts('DEV-0017', 'dev')` must keep the original case in the marked part (targets marking the lowercased text).

**Files:**

- Modify: `web/src/composables/useTicketMatch.js`, `web/src/composables/useTicketSearch.js:85-100`
- Test: `web/tests/useTicketMatch.test.js`

**Interfaces:**

- Consumes: nothing.
- Produces: `useTicketMatch() -> { matchesText(ticket, query: string) => boolean, parts(text: string, query: string) => { text: string, mark?: boolean }[] }`; `useTicketSearch` still returns `parts`, now the imported function.

- [x] **Step 1: Write the tests** in `web/tests/useTicketMatch.test.js`: `splits text around each match and marks it` (`parts('Plan sprints', 'sprint')` → `[{ text: 'Plan ' }, { text: 'sprint', mark: true }, { text: 's' }]`), `keeps the original case of a marked part` (`parts('DEV-0017', 'dev')` → `[{ text: 'DEV', mark: true }, { text: '-0017' }]`), `marks every match` (`parts('banana', 'an')` → `b`, `an` marked, `an` marked, `a`), `returns the whole text unmarked for an empty query` (`parts('Plan', '')` → `[{ text: 'Plan' }]`).
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/useTicketMatch.test.js` → FAIL: `parts` is not a function on the returned object (write the stub `parts: () => []` first so the failure is the assertion).
- [x] **Step 3: Implement.** Move the body of `parts` from `useTicketSearch.js:85-98` verbatim into `useTicketMatch.js` and add it to the returned object and its `@returns` JSDoc; `useTicketSearch.js` imports `useTicketMatch` and returns its `parts`; update its `@returns` text only as far as the source of the function.
- [x] **Step 4: Run them.** `npx vitest run tests/useTicketMatch.test.js tests/useTicketSearch.test.js` → pass; `npx vitest run` → pass.
- [x] **Step 5: Commit** `git add web/src/composables/useTicketMatch.js web/src/composables/useTicketSearch.js web/tests/useTicketMatch.test.js && git commit -m "refactor: share the search match marks"`.

### Task 4: `useEpicProgress.js`

**Kind:** core (the numbers the card, the drawer and the Epics page must agree on)
**Breaking cases:** an epic `DEV-001` and an epic `DEV-0017` with tickets of each must not share counts (targets a prefix match on `parent`); 1 done of 3 tickets must read 33 percent and 2 of 3 must read 67 (targets truncating instead of rounding); a ticket in a hidden column that is in `tickets` must stay out of every count (targets relying only on the server's filter).

**Files:**

- Create: `web/src/composables/useEpicProgress.js`
- Test: `web/tests/useEpicProgress.test.js`

**Interfaces:**

- Consumes: `useBoard() -> { ordered: ComputedRef<Ticket[]>, columns: ComputedRef<{ name: string, resolved?: boolean, hidden?: boolean }[]> }` (`web/src/composables/useBoard.js`).
- Produces:

```js
useEpicProgress() -> {
  progressOf: (code: string) => {
    tickets: Ticket[],       // the epic's tickets in planning order, hidden columns left out
    done: number,            // tickets whose column is in workflow.resolved
    total: number,
    donePoints: number,      // a ticket with no points counts 0
    totalPoints: number,
    percent: number,         // Math.round(100 * done / total), 0 when total is 0
  },
}
```

- [x] **Step 1: Write the tests** in `web/tests/useEpicProgress.test.js`, loading fresh modules per test (`vi.resetModules()`) and setting `useMeta().meta.value = { dir: '/work/a', columns: [{ name: 'todo' }, { name: 'done', resolved: true }, { name: 'archived', resolved: true, hidden: true }] }` and `useBoard().tickets.value`, as `usePlanningGroups.test.js` does: `counts the tickets whose parent is the epic and no others` (E-1 has 2 tickets, E-2 has 1, a ticket with no parent → `progressOf('E-1').total` 2); `does not match a parent by prefix` (parents `E-1` and `E-10`); `counts a ticket done when its column is resolved, with its points` (done 5 points, open 3 points, no-points ticket → `{ done: 1, total: 3, donePoints: 5, totalPoints: 8 }`); `leaves a ticket in a hidden column out` (`archived` ticket with 13 points is in no count); `reads zero for an epic with no ticket` (`{ done: 0, total: 0, donePoints: 0, totalPoints: 0, percent: 0 }`); `rounds the percent` (1 of 3 → 33, 2 of 3 → 67, 1 of 1 → 100); `follows the tickets` (read `progressOf` inside a `computed`, replace `tickets.value`, the computed changes).
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/useEpicProgress.test.js` → FAIL on each assertion against a stub `progressOf` that returns zeros and an empty list (write the stub first).
- [x] **Step 3: Implement.** `useEpicProgress.js` follows `usePlanningGroups.js`: `const { ordered, columns } = useBoard()`, a `computed` set of resolved names and one of hidden names, and `progressOf(code)` filters `ordered.value` by `t.parent === code && !hidden.has(t.column)`, then sums. JSDoc with `@returns` for the full object shape.
- [x] **Step 4: Run them.** Same command → PASS.
- [x] **Step 5: Commit** `git add web/src/composables/useEpicProgress.js web/tests/useEpicProgress.test.js && git commit -m "feat: count an epic's tickets and points in one place"`.

### Task 5: `usePlanningEpics.js` and its storage key

**Kind:** core (what the card lists, matches and keeps)
**Breaking cases:** the text `SPRINT` typed with the only match a done epic must open the Done heading and count "1 of 5", and clearing the text must close it again when the viewer never opened it (targets a Done heading that stays open); stored `{"/work/a":{"expanded":"E-1","done":"yes"}}` must leave nothing expanded and Done closed, and a stored code of an archived epic must be dropped from the key on the next save (targets trusting storage); two edits of the text within 500 ms must announce once, for the last text (targets an announcement per keystroke).

**Files:**

- Create: `web/src/composables/usePlanningEpics.js`
- Modify: `web/src/preferences.js` (add `planningEpics: 'diskette.planning.epics'` with the comment `// the epics the Epics card on the Planning page has expanded and whether its Done heading is open, by project folder`)
- Test: `web/tests/usePlanningEpics.test.js`

**Interfaces:**

- Consumes: `useBoard() -> { ordered, columns }`; `useMeta() -> { meta }` (`meta.value.dir`); `useSprints() -> { sprints, isLoaded }` (`Sprint` has `code`, `name`, `state`); `usePlanningGroups() -> { active, planned, closed }`; `useTicketMatch() -> { matchesText, parts }`; `useAnnounce() -> { announce }`; `useFormat() -> { count }`.
- Produces:

```js
usePlanningEpics() -> {
  open: ComputedRef<Ticket[]>,            // epics outside hidden columns and not in workflow.resolved, in planning order
  done: ComputedRef<Ticket[]>,            // epics in a resolved column, in planning order
  epics: ComputedRef<Ticket[]>,           // open then done: the Epic menu's options
  text: Ref<string>,                      // the Filter epics text, never saved
  shownOpen: ComputedRef<Ticket[]>,       // open epics whose code or title contains the trimmed, lowercased text
  shownDone: ComputedRef<Ticket[]>,
  visibleCodes: ComputedRef<string[]>,    // shownOpen then shownDone while doneShown
  none: ComputedRef<boolean>,             // the project has no epic
  noMatch: ComputedRef<boolean>,          // text is set and no epic matches
  countText: ComputedRef<string>,         // '5', or '1 of 5' while the text is set
  doneShown: ComputedRef<boolean>,        // the viewer's choice, or true while the text matches a done epic
  toggleDone: () => void,
  isExpanded: (code: string) => boolean,
  toggle: (code: string) => void,
  expand: (code: string) => void,
  collapse: (code: string) => void,
  marked: (text: string) => { text: string, mark?: boolean }[],   // parts(text, the trimmed, lowercased text)
  groupsFor: (code: string) => { key: string, title: string, state?: 'Active', tickets: Ticket[] }[],
  closedFor: (code: string) => { count: number, groups: { key: string, title: string, tickets: Ticket[] }[] },
}
```

The grouping rule, verbatim, because the order and the omissions are the decision:

```js
// The epic's tickets by group: the active sprint, each planned sprint by code, then the Backlog (every ticket of the
// epic in no sprint, done ones included). A group with no ticket of the epic is left out. Tickets keep planning order.
const groupsFor = (code) => {
  const mine = progressOf(code).tickets;
  const bySprint = (s) => mine.filter((t) => t.sprint === s.code);
  const groups = [
    ...(active.value ? [{ key: active.value.code, title: active.value.name, state: 'Active', tickets: bySprint(active.value) }] : []),
    ...planned.value.map((s) => ({ key: s.code, title: s.name, tickets: bySprint(s) })),
    { key: 'backlog', title: 'Backlog', tickets: mine.filter((t) => !t.sprint) },
  ];
  return groups.filter((g) => g.tickets.length > 0);
};
// closed.value is newest first already (usePlanningGroups sorts it so).
const closedFor = (code) => {
  const groups = closed.value
    .map((s) => ({ key: s.code, title: s.name, tickets: progressOf(code).tickets.filter((t) => t.sprint === s.code) }))
    .filter((g) => g.tickets.length > 0);
  return { count: groups.reduce((n, g) => n + g.tickets.length, 0), groups };
};
```

- [x] **Step 1: Write the tests** in `web/tests/usePlanningEpics.test.js`, loading fresh modules per test and clearing `localStorage`, as `usePlanningCollapse.test.js` does in its `load()` (meta with `dir: '/work/a'` and columns `backlog`, `todo`, `done (resolved)`, `archived (resolved, hidden)`; sprints `SPRINT-0003` closed, `SPRINT-0004` closed, `SPRINT-0005` active, `SPRINT-0006` planned, `isLoaded` true; tickets set on `useBoard().tickets`):
  - `lists open epics in planning order and done epics apart`: epics `E-3` (rank 3072), `E-1` (rank 1024, column done), `E-2` (rank 2048), `E-4` (no rank) → `open` `E-2, E-3, E-4`, `done` `E-1`, `epics` `E-2, E-3, E-4, E-1`.
  - `leaves an epic in a hidden column out`: an epic in `archived` is in neither list.
  - `filters by code or title, ignoring case and spaces, done epics included`: text `e-2` matches the epic coded `E-2`; text `' SPRINT '` matches an open epic titled `Plan sprints` and a done epic titled `Sprint archive`.
  - `opens the Done heading while a done epic matches`: text matches only the done epic → `doneShown` true and `countText` `1 of 5`; clear the text → `doneShown` false; after `toggleDone()` (viewer opened it) clearing the text leaves it true.
  - `says none and noMatch`: no epics → `none` true; text matching nothing → `noMatch` true, `countText` `0 of 5`.
  - `groups an epic's tickets`: epic `E-2` with tickets `t1` (SPRINT-0005, rank 2048), `t2` (SPRINT-0005, rank 1024), `t3` (SPRINT-0006), `t4` (no sprint, done), `t5` (SPRINT-0003) → `groupsFor('E-2')` titles in order `[active name, planned name, 'Backlog']`, the active group's tickets `t2, t1` (planning order) with `state` `'Active'`, the Backlog group holds the done `t4`; `closedFor('E-2')` is `{ count: 1, groups: [{ key: 'SPRINT-0003', ... }] }`.
  - `leaves out a group with no ticket of the epic`: an epic with only a backlog ticket has one group; an epic with no ticket has `[]` and `closedFor` count 0.
  - `lists the closed sprints newest first`: tickets in `SPRINT-0003` and `SPRINT-0004` → groups `SPRINT-0004`, `SPRINT-0003`.
  - `keeps the expanded epics and the Done heading for the folder`: `toggle('E-2')`, `toggleDone()`, `await nextTick()` → `JSON.parse(localStorage.getItem('diskette.planning.epics'))` equals `{ '/work/a': { expanded: ['E-2'], done: true } }`; the Filter epics text is in no key (`localStorage.length` is 1 after typing).
  - `restores for the same folder and not for another`: stored entries for `/work/a` and `/work/b`; loading `/work/a` expands only its codes.
  - `keeps the defaults for what it cannot read`: stored `{"/work/a":{"expanded":"E-2","done":"yes"}}` → `isExpanded('E-2')` false, `doneShown` false; stored `not json` → the defaults; a `localStorage.getItem` that throws → the defaults.
  - `drops an epic the project no longer has`: stored expanded `['E-2', 'E-9']`, `E-9` is no epic → after the restore the key holds `['E-2']`.
  - `announces the matching epics after a pause`: with `vi.useFakeTimers()`, text `e-2` then advancing 500 ms → `useAnnounce().message.value` is `1 epic matches`; text matching three → `3 epics match`; matching none → `No epics match`; clearing the text announces nothing new; typing `e`, advancing 300 ms, typing `e-`, advancing 500 ms announces once.
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/usePlanningEpics.test.js` → FAIL on each assertion against a stub returning empty lists and `false` (write the stub first; a missing-module error does not count).
- [x] **Step 3: Implement.** Mirror `usePlanningCollapse.js` for the module-level refs (`text`, `expanded` as `ref([])`, `doneChoice`), `readAll`, `restored`, `save`, and the `wire()` in a detached `effectScope(true)` with a `watch` on `[() => meta.value?.dir, () => ordered.value.length > 0]` that restores once and drops unknown codes (`known(code)` is an epic in `epics`), a deep `watch` on `[expanded, doneChoice]` that saves, and a `watch(text)` that announces after `ANNOUNCE_DELAY = 500` as `usePlanningFilterAnnouncement.js` does (only while the trimmed text is not empty; `count(n, 'epic')`, `1 epic matches`, `No epics match`), with the timer cleared by `onScopeDispose`. `open`, `done` split `ordered.value.filter(t => t.type === 'epic' && !hidden.has(t.column))` by `resolved`. `doneShown` is `doneChoice.value || (query.value !== '' && shownDone.value.length > 0)`; `toggleDone` flips `doneChoice`. The `groupsFor` and `closedFor` rule above is used verbatim. JSDoc `@returns` for the full shape. Add the `PREFERENCES.planningEpics` entry.
- [x] **Step 4: Run them.** Same command → PASS; `npx vitest run` → pass.
- [x] **Step 5: Commit** `git add web/src/composables/usePlanningEpics.js web/src/preferences.js web/tests/usePlanningEpics.test.js && git commit -m "feat: list the planning epics, filter them and keep the expanded ones"`.

### Task 6: The Epic filter

**Kind:** core (which rows the page shows)
**Breaking cases:** with epics `E-1` and `E-2` both picked, a ticket of `E-2` and a ticket with no parent must give 1 row (targets an empty-parent ticket matching an `includes(undefined)`); a saved view `{"filters":{"epic":"E-1"}}` (a string, not a list) must restore to `[]` (targets trusting storage); picking an epic that is then archived must keep its code in the Epic menu so Clear can remove it (targets a stuck filter with no menu entry).

**Files:**

- Modify: `web/src/composables/useTicketView.js`, `web/src/composables/usePlanningView.js`
- Test: `web/tests/usePlanningView.test.js`, `web/tests/usePlanningFilter.test.js`, `web/tests/usePlanningFilterMenu.test.js`, `web/tests/PlanningMainWindow.test.js`

**Interfaces:**

- Consumes: `usePlanningEpics() -> { epics: ComputedRef<Ticket[]> }`; the existing `usePlanningView()` return.
- Produces: `usePlanningView() -> { filters: { type, priority, assignee, label, column, epic: string[] }, toggleEpic: (code: string) => void, ... }` with `menus` gaining `{ key: 'epic', label: 'Epic', options: { value: string, label: string }[] }` after `column`; `matchesFilters(t, f)` gains `if (f.epic?.length && !f.epic.includes(t.parent)) return false;`.

- [x] **Step 1: Write and update the tests.** Existing assertions that spell the filters change: `web/tests/usePlanningView.test.js:161` expects `epic: []` in the saved filters; `web/tests/usePlanningFilterMenu.test.js:26` expects `'menu:epic'` after `'menu:column'`; `web/tests/PlanningMainWindow.test.js:112` adds `'Epic'` to the button names. New tests: in `usePlanningView.test.js`: `offers the epics of the card as the Epic menu after Column` (epics `E-2` open, `E-1` done → options `E-2`, `E-1` in that order, labels `E-2 Title two`, `E-1 Title one`); `keeps a chosen epic that is gone in the menu` (`filters.epic = ['E-9']` → an option `{ value: 'E-9', label: 'E-9' }` after the listed ones); `toggleEpic adds and removes a code` (twice); `clear empties the Epic filter with the others`; `restores a saved Epic filter and keeps [] for what it cannot read` (a list restores, the string `"E-1"` gives `[]`); `anyMenuFilter is true with only an epic chosen`. In `usePlanningFilter.test.js`: `narrows every group to the tickets of the chosen epics` (E-1 and E-2 picked, a ticket with no parent, rows `t1 (E-1)`, `t2 (E-2)`, `t3 (E-3)`, `t4 (no parent)` → shown `t1, t2`); `counts the matches by epic` (`matchText` `2 of 4 match`); `announces the match count when the Epic filter changes` (after `filters.epic = ['E-1']` and 500 ms, the message reads `1 ticket matches`, as the test of `announces the count once...` does for the other menus).
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/usePlanningView.test.js tests/usePlanningFilter.test.js tests/usePlanningFilterMenu.test.js` → FAIL: the narrowing returns every row and `menus` has no `epic` entry, since `matchesFilters` ignores the key and `DEFAULT_FILTERS` has no `epic` (the stored-filters test fails on the missing key).
- [x] **Step 3: Implement.** `useTicketView.js`: the one line above in `matchesFilters` after the `column` line. `usePlanningView.js`: `DEFAULT_FILTERS` gains `epic: []`; `menus` gains the Epic entry after `column`, `options` from `usePlanningEpics().epics.value` (`{ value: t.code, label: `${t.code} ${t.title}` }`), then each `filters.epic` code not among them as `{ value: code, label: code }`, mirroring the `gone` list of the Column entry; `toggleEpic(code)` replaces `filters.epic` with the list with the code added or removed; add it, `epic` and the Epic `menus` shape to the JSDoc `@returns`.
- [x] **Step 4: Run them.** The Step 2 command plus `tests/PlanningMainWindow.test.js tests/useBoardViewManual.test.js tests/useFilterMenu.test.js` → PASS (the board's tests prove the board is unchanged); `npx vitest run` → pass.
- [x] **Step 5: Commit** `git add web/src web/tests && git commit -m "feat: narrow the planning groups by epic"`.

### Task 7: `usePlanningEpicsLayout.js`

**Kind:** core (the breakpoint and the sheet's open state)
**Breaking cases:** a main area of exactly 1024 px is wide and 1023.5 px is not (targets `>` against `>=`, and a rounded width); the sheet open while the area grows from 900 to 1100 must close without moving focus (targets a stale open sheet over the card); closing with Escape must put focus on the Epics button and closing for a picked ticket must not (targets focus fought with the drawer).

**Files:**

- Create: `web/src/composables/usePlanningEpicsLayout.js`
- Test: `web/tests/usePlanningEpicsLayout.test.js`

**Interfaces:**

- Consumes: `useMediaQuery(query: string) -> Ref<boolean>`; the element `#main` (`web/src/layouts/default.vue`, `container: main / inline-size`).
- Produces:

```js
usePlanningEpicsLayout() -> {
  wide: Ref<boolean>,        // the main area is 1024 px wide or wider; true until measured
  isPhone: Ref<boolean>,     // useMediaQuery('(max-width: 760px)')
  sheetOpen: Ref<boolean>,
  openSheet: () => void,
  closeSheet: (options?: { restoreFocus?: boolean }) => void,   // restoreFocus focuses [data-epics-button] after the next tick
}
```

- [x] **Step 1: Write the tests** in `web/tests/usePlanningEpicsLayout.test.js`: a stub `ResizeObserver` class that records its callback and its `observe` and `disconnect` calls, a `#main` element in `document.body`, `window.matchMedia` stubbed as in `PlanningMainWindow.test.js`, and a small component (`createApp` with `h`) that calls the composable in `setup`. Cases: `is wide from 1024 px of main area` (callback with `contentBoxSize: [{ inlineSize: 1024 }]` → true; `1023.5` → false); `closes the sheet when the area grows wide` (open at 900, callback 1100 → `sheetOpen` false, focus unchanged); `restores focus to the Epics button for Escape and the close button` (a `button[data-epics-button]` in the body; `closeSheet({ restoreFocus: true })`, `await nextTick()` → `document.activeElement` is the button; `closeSheet()` leaves focus where it was); `stays wide with no observer or no #main` (delete `globalThis.ResizeObserver`, no throw, `wide` true); `releases the observer when the page unmounts` (`disconnect` called).
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/usePlanningEpicsLayout.test.js` → FAIL on each assertion against a stub returning `wide: ref(true)` and no-op functions.
- [x] **Step 3: Implement.** Mirror `useSlideGroup.js`: in `onMounted`, `document.getElementById('main')`, a `ResizeObserver` whose callback reads `entry.contentBoxSize?.[0]?.inlineSize ?? entry.contentRect.width` and sets `wide.value = width >= 1024`, `observer.observe(main)`; `onScopeDispose` disconnects. A `watch(wide, (w) => { if (w) sheetOpen.value = false })`. `closeSheet({ restoreFocus = false } = {})` sets `sheetOpen.value = false` and, when asked, `await nextTick()` then focuses `document.querySelector('[data-epics-button]')`. The constant `WIDE_FROM = 1024` is named at the top. JSDoc `@returns` for the shape.
- [x] **Step 4: Run them.** Same command → PASS.
- [x] **Step 5: Commit** `git add web/src/composables/usePlanningEpicsLayout.js web/tests/usePlanningEpicsLayout.test.js && git commit -m "feat: track when the planning page is wide enough for the epics card"`.

### Task 8: `usePlanningEpicsNavigation.js`

**Kind:** core (the keyboard contract of the tree)
**Breaking cases:** Down on the last ticket line of an epic must stay on it and never move into the next epic's tickets (targets a flat query of all lines); Enter on a collapsed epic with no ticket must expand it and keep focus on the epic (targets focusing a line that does not exist); Down pressed on the funnel button, or with Ctrl held, must do nothing (targets the handler claiming keys from the funnel).

**Files:**

- Create: `web/src/composables/usePlanningEpicsNavigation.js`
- Test: `web/tests/usePlanningEpicsNavigation.test.js`

**Interfaces:**

- Consumes: `usePlanningEpics() -> { visibleCodes: ComputedRef<string[]>, isExpanded(code), expand(code), collapse(code) }`; the DOM contract of the shapes: an epic head is `[data-epic="CODE"]` inside `[data-epic-item="CODE"]` inside `[role="tree"]`; a ticket line is `[data-epic-ticket="CODE"]` inside the epic's item; the funnel is `[data-epic-pick]`.
- Produces:

```js
usePlanningEpicsNavigation() -> {
  isTabbable: (code: string) => boolean,         // the epic last focused while visible, else the first visible epic
  onFocusin: (e: FocusEvent) => void,            // remembers a focused epic head
  onKeydown: (e: KeyboardEvent) => void,         // bound on the card's list area
}
```

The key table, verbatim, because the rules are the decision (an epic head `E`, a ticket line `L`, keys with no Ctrl, Meta, Alt or Shift only, target must be `E` or `L` itself):

```text
E  ArrowDown / ArrowUp / Home / End   focus the next, previous, first, last [data-epic] of the same [role="tree"]; stop at the ends
E  Enter or ArrowRight, collapsed     expand(code), then after the next tick focus the epic's first [data-epic-ticket], or keep focus when it has none
E  Enter or ArrowRight, expanded      focus the epic's first [data-epic-ticket], or keep focus when it has none
E  ArrowLeft, expanded                collapse(code)
E  ArrowLeft, collapsed               nothing
L  ArrowDown / ArrowUp / Home / End   among the [data-epic-ticket] of the same [data-epic-item] only
L  ArrowLeft                          focus that item's [data-epic]
L  Enter                              line.click()
all handled keys call preventDefault
```

- [x] **Step 1: Write the tests** in `web/tests/usePlanningEpicsNavigation.test.js` on a fixture built in the test: two `[role="tree"]` lists (open epics `E-1`, `E-2`; done epic `E-9`), each epic a `[data-epic-item]` with a `[data-epic]` head (`tabindex` set by `isTabbable`) and a funnel `[data-epic-pick]`; `E-1` has two lines `t1`, `t2` and `E-2` one line `t3`; keydown events dispatched on the elements with `onKeydown` as the listener on a root element, and `usePlanningEpics`'s `expand`/`collapse` real (fresh modules, tickets so `E-1` and `E-2` are epics). Cases: `moves among the epics of one list and stops at the ends`; `Home and End go to the first and last epic`; `never crosses into the other list` (Down on `E-2` stays on `E-2`, not `E-9`); `Down and Up on a line move among the lines of its own epic` (Down on `t2` stays on `t2`; Down on `t1` goes to `t2`; Home and End); `Enter expands a collapsed epic and focuses its first line` (`await nextTick()`); `Right on an expanded epic focuses its first line`; `keeps focus on an epic with no line` (`E-3` with no lines); `Left on a line focuses its epic`; `Left collapses an expanded epic and does nothing on a collapsed one`; `Enter on a line clicks it` (a click listener fires); `leaves keys from the funnel and keys with a modifier alone` (`defaultPrevented` false); `takes Tab on one epic: the last one focused while visible, else the first` (`isTabbable('E-1')` true; after focusin on `E-2`, `isTabbable('E-2')` true and `isTabbable('E-1')` false; when `E-2` leaves `visibleCodes`, `E-1` again).
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/usePlanningEpicsNavigation.test.js` → FAIL on each assertion against a stub whose handlers do nothing and `isTabbable` is `() => false`.
- [x] **Step 3: Implement.** Mirror `usePlanningNavigation.js` (`onKeydown`, `onFocusin`, `rowOf`) and `usePlanningRows.js` (`current`, `isTabbable`, `remember`, `stepFrom`): module-level `const current = ref('')`; scope every query with `el.closest('[role="tree"]')` or `el.closest('[data-epic-item]')`, never `document`; focus after expanding with `await nextTick()` as `usePlanningFocus.js` does. JSDoc `@returns` for the shape.
- [x] **Step 4: Run them.** Same command → PASS.
- [x] **Step 5: Commit** `git add web/src/composables/usePlanningEpicsNavigation.js web/tests/usePlanningEpicsNavigation.test.js && git commit -m "feat: move through the epics tree with the keyboard"`.

### Testing

- [x] **Unit** · `useTicketMatch.test.js` (marks), `useEpicProgress.test.js` (counts, prefix, rounding, hidden), `usePlanningEpics.test.js` (order, search, Done heading, groups, storage, announcement), `usePlanningView.test.js` and `usePlanningFilter.test.js` (Epic filter), `usePlanningEpicsLayout.test.js` (breakpoint, close), `usePlanningEpicsNavigation.test.js` (keys, Tab stop).
- [x] **Feature** · `usePlanningFilterMenu.test.js` and `PlanningMainWindow.test.js`: the Epic row and button exist.
- [x] **Verification** · Spec VP-6 at the unit level (the key, the restore, the unreadable storage); the browser proof of VP-1 to VP-13 is Phase 4. Run `npx vitest run && npm run lint` → pass; tick when both pass. 2026-11-16: `npm run lint` exit 0 after a Prettier fix to `PlanningMainWindow.test.js`; `npm run lint:rules` exit 0; `npx vitest run` 1279 of 1279 in three runs, one earlier run had 1 failure that did not repeat (name not captured). Manual steps 1 to 3 held in the scratch project: Epic after Column, options ABC-0001 Checkout, ABC-0002 Search, ABC-0003 Onboarding, ABC-0004 Legacy import; Search picked gave Beta 1 of 3, Gamma 0 of 1, Backlog 1 of 2 match; Clear restored every row.

##### Manual *(covers VP-4)*

1. Serve the scratch project (User Testing Guide Setup) in the foreground on port 7799 and open http://127.0.0.1:7799/planning.
2. Expect an "Epic" button after Column in the header. Open it: expect `ABC-0001 Checkout`, `ABC-0002 Search`, `ABC-0003 Onboarding`, then `ABC-0004 Legacy import`.
3. Pick `ABC-0002 Search`: expect the Epic button's badge 1, the Beta group `1 of 3 match` with only `Index query`, the Gamma group `0 of 1 match`, and the Backlog `1 of 2 match` with only `Facet filters`. Press Clear: expect every row back and no badge.
4. Stop the server with Ctrl+C.

## Phase 3: The components (starts after the user approves `progress/shapes.md`)

The card, its parts, the sheet and the page's two sections, built from the approved shapes. No component is written or briefed before the approval.

### Task 9: Approval of the shapes

**Kind:** peripheral (a decision, no code)
**Breaking cases:** N/A: no code.

**Files:**

- Read: `docs/dev/in-progress/DEV-0146/progress/shapes.md`

- [x] **Step 1: Hand the shapes to the user** by the absolute path `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0146/progress/shapes.md` and wait. Record changes the user asks for in the shapes file, and in the spec's Amendments when they change a criterion.
- [x] **Step 2: Record the approval** with its date at the top of the shapes file. Tasks 10 to 15 start after it.

### Task 10: `PlanningEpicTicket.vue`, `PlanningEpicTicketGroup.vue` and `PlanningEpicTickets.vue`

**Kind:** peripheral (markup and styles that follow `PlanningRow.vue` and `PlanningDoneDivider.vue`)
**Breaking cases:** a title of 200 characters with no spaces must stay inside the 320 px card with no sideways scroll (targets `overflow-wrap`); an epic whose only ticket is done must show the Backlog heading when it has no sprint and no other heading (targets the done ticket leaving the Backlog out, as the page's Backlog does).

**Files:**

- Create: `web/src/components/planning/PlanningEpicTicket.vue`, `web/src/components/planning/PlanningEpicTicketGroup.vue`, `web/src/components/planning/PlanningEpicTickets.vue`
- Test: covered by `web/tests/PlanningEpics.test.js` 

**Interfaces:**

- Consumes: `usePlanningEpics() -> { groupsFor(code), closedFor(code) }`; `useEpicProgress() -> { progressOf(code) }`; `useBoard() -> { columnDot(name), columnTitle(name), columns }`.
- Produces: `PlanningEpicTicket` props `ticket: object`, emits `pick(code: string)`; `PlanningEpicTickets` props `epic: string`, emits `pick(code: string)`; the DOM contract `[data-epic-ticket="CODE"]` with `role="treeitem"` and `tabindex="-1"`.

- [x] **Step 1: Build `PlanningEpicTicket.vue`** from the shape: `Flex role="treeitem"` with `TypeGlyph`, the code over the title (title clamped to two lines with `display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere`), `StatusDot :bg-color="columnDot(ticket.column)"`, `VisuallyHidden` with `columnTitle(ticket.column)`, and `Badge variant="soft"` for points when set. Styles from the mockup's `.line`: `padding: 6px 8px; border-radius: var(--radius-sm); font-size: var(--fs-sm); cursor: pointer`, hover `background: var(--hover)`, code `font-size: var(--fs-xs); color: var(--text-dim); font-variant-numeric: tabular-nums`, a done line's title in `--text-dim`, `.planning-epic-ticket:focus-visible { outline: var(--focus-width) solid var(--accent); outline-offset: var(--focus-offset) }`.
- [x] **Step 2: Build `PlanningEpicTickets.vue`** from the shape and the grouping that `usePlanningEpics().groupsFor(code)` and `closedFor(code)` return (the active sprint, each planned sprint, the Backlog, and the closed sprints newest first, a group with no ticket left out): `Block tag="p"` "No tickets yet." when `progressOf(epic).total === 0`; per group a `PlanningEpicTicketGroup` (props `group: { key, title, state?, tickets }`, emits `pick(code)`): an `h3` heading with the Active word and a `Divider` rule, then a `List role="group"` of `PlanningEpicTicket`, the one component the open groups and the closed sprints both draw; the Closed sprints `Button` as in the shape with a local `closedOpen` ref that is not kept. Group headings mirror `PlanningDoneDivider.vue` (`font-size: var(--fs-xs); font-weight: 600; letter-spacing: 0.03em; text-transform: uppercase; color: var(--text-dim)`, margin `10px 0 2px 8px`).
- [x] **Step 3: Lint** `npx eslint src/components/planning/PlanningEpicTicket.vue src/components/planning/PlanningEpicTicketGroup.vue src/components/planning/PlanningEpicTickets.vue --max-warnings 0 && npx stylelint "src/components/planning/PlanningEpicTicket*.vue" && npx prettier --check src/components/planning/PlanningEpicTicket*.vue` → pass.
- [x] **Step 4: Commit** `git add web/src/components/planning/PlanningEpicTicket.vue web/src/components/planning/PlanningEpicTicketGroup.vue web/src/components/planning/PlanningEpicTickets.vue && git commit -m "feat: show an epic's tickets grouped by sprint"`.

Covered by: `web/tests/PlanningEpics.test.js` and User Testing Guide steps 9 and 18.

### Task 11: `PlanningEpic.vue`

**Kind:** peripheral (markup and styles; its logic is in the composables of Tasks 4 to 8)
**Breaking cases:** an epic with 1 ticket must read `1 of 1 ticket done` (targets a plural for one); the funnel pressed on a collapsed epic must pick it and not expand it (targets the head's click reaching the funnel); a title whose match is in the middle (`Plan sprints`, text `spri`) must mark only `spri` and underline it.

**Files:**

- Create: `web/src/components/planning/PlanningEpic.vue`
- Test: covered by `web/tests/PlanningEpics.test.js`

**Interfaces:**

- Consumes: `useEpicProgress() -> { progressOf(code) }`; `usePlanningEpics() -> { marked(text) }`; `PlanningEpicTickets` (props `epic`, emits `pick`).
- Produces: props `epic: object`, `tabbable: boolean`, `picked: boolean`, `expanded: boolean`; emits `toggle()`, `pick()`, `open(code: string)`; the DOM contract `[data-epic-item]`, `[data-epic="CODE"]` (`role="treeitem"`, `aria-expanded`), `[data-epic-pick]` (`aria-pressed`).

- [x] **Step 1: Build the component** from the shape: head `Flex` with the click toggling, the decorative chevron, the treeitem summary (`TypeGlyph`, `HighlightedText` for code and title from `marked`, `ProgressBar :model-value="percent" color="success" aria-hidden="true"`, the counts line `2 of 5 tickets done, 8 of 19 points` with each number in a `Block tag="span"` of the class `.planning-epic-counts-number`, `font-weight: 600; color: var(--text)`), and the funnel `Button icon size="x-small" :active="picked"` with `@click.stop`. Funnel name and title as in the shape. Styles from the mockup: `.epic-head` grid of 28 px, 1fr, 28 px columns, `padding: 6px 4px 8px 2px; border: 1px solid transparent; border-radius: var(--radius-sm)`, hover and `:focus-within` `background: var(--hover)`, picked `background: var(--accent-soft); border-color: color-mix(in srgb, var(--accent) 50%, var(--border))`, the funnel `opacity: 0` and `1` on hover, `:focus-within` and picked, `transition: opacity var(--dur-fast) var(--ease)` and none under `prefers-reduced-motion: reduce`; the chevron rotates `-90deg` while collapsed with `transition: transform var(--dur) var(--ease)` and none under reduced motion; the body `padding: 0 0 6px 30px`. The title is `font-weight: 600; line-height: 1.3; overflow-wrap: anywhere`, and `.planning-epic-title :deep(.highlighted-text-mark)` adds `font-weight: 800; text-decoration: underline; text-decoration-color: var(--accent); text-decoration-thickness: 2px; text-underline-offset: 2px`.
- [x] **Step 2: Lint** `npx eslint src/components/planning/PlanningEpic.vue --max-warnings 0 && npx stylelint "src/components/planning/PlanningEpic.vue" && npx prettier --check src/components/planning/PlanningEpic.vue` → pass.
- [x] **Step 3: Commit** `git add web/src/components/planning/PlanningEpic.vue && git commit -m "feat: show an epic with its progress and a button to narrow the page to it"`.

Covered by: `web/tests/PlanningEpics.test.js` and User Testing Guide steps 5, 6, 11 and 18.

### Task 12: `PlanningEpics.vue`

**Kind:** core (the card's states and the roles a screen reader reads are user-visible rules; its tests are written first)
**Breaking cases:** typing `sprint` where the only match is a done epic must show the Done heading open with that epic and the badge `1 of 5` (targets the heading staying closed); the field must not take the page's `/` (targets `shortcut` left true); the card in `loading` must show the header and three placeholders and no field.

**Files:**

- Create: `web/src/components/planning/PlanningEpics.vue`
- Test: `web/tests/PlanningEpics.test.js` (new)

**Interfaces:**

- Consumes: `usePlanningEpics()`, `usePlanningEpicsNavigation()`, `usePlanningView() -> { filters, toggleEpic }`, `useTicketRoute() -> { open }`, `useEpicProgress()`; `PlanningEpic`, `SearchInput`, `EmptyMessage`, `EmptyState`.
- Produces: props `state: 'loading' | 'error' | 'empty' | 'ready'`, `sheet: boolean = false`; emits `retry()`, `open(code: string)`; slot `actions`.

- [x] **Step 1: Write the tests** in `web/tests/PlanningEpics.test.js`, mounting the component with `createApp` and `h` like `PlanningMainWindow.test.js` (mocking `useTicketRoute` to `{ open: vi.fn() }`; fresh modules; meta columns `todo`, `done (resolved)`, a sprint list, tickets): `is a complementary landmark named Epics with a tree of epics` (`aside[aria-label="Epics"]`, `[role="tree"]`, each `[role="treeitem"][aria-expanded="false"]`); `lists open epics in planning order, then a collapsed Done heading with its count` (`Done` button `aria-expanded="false"` and the badge `1`); `shows each epic's code, title and counts` (`2 of 5 tickets done, 8 of 19 points`, and `1 of 1 ticket done` for a one-ticket epic); `hides the progress bar from assistive technology` (`[role="progressbar"][aria-hidden="true"]`); `names the funnel by state` (`aria-label="Show only its tickets: E-1"` and `aria-pressed="false"`; after a click `aria-label="Show all tickets: E-1"`, `aria-pressed="true"`, and `usePlanningView().filters.epic` equals `['E-1']`; the head did not expand); `filters by the field and marks the match` (type `sprint` → only matching epics, one `mark` element per match, the badge `1 of 5`; the Done heading is open when a done epic matches); `reads No epics match. under the field when nothing matches` (badge `0 of 5`); `reads No epics yet. with no field` (no epics: no input, the text); `shows the header and three placeholders while loading` (`aria-busy="true"`, three placeholders, no input, no tree); `shows the error state with Retry` (`role="alert"`, the Retry button emits `retry`); `expands an epic into grouped ticket lines` (click the head → headings `Beta` with `Active`, `Backlog`; a line has the code, the title, the hidden column name and the points; a group with no ticket has no heading); `reads No tickets yet. and 0 of 0 tickets done, 0 of 0 points for an epic with none`; `opens the ticket when a line is picked` (`open` called with the code and the component emits `open`); `takes no key for the slash` (the input's `aria-keyshortcuts` is absent and dispatching `/` on the document does not focus it).
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/PlanningEpics.test.js` → FAIL on each assertion against a stub `PlanningEpics.vue` that renders an empty `Sheet` (write the stub first).
- [x] **Step 3: Implement.** `PlanningEpics.vue` from the shape: `Sheet` root (`aside` or `div`), the header row (`h2` title in the group title face, `Badge` count, `SearchInput` with `clearable :shortcut="false"` and `margin-left: 24px`, the `actions` slot), the scroll area, the states, the two `List role="tree"` and the Done `Button`, the card's `@keydown="onKeydown" @focusin="onFocusin"` on the area holding the lists. The funnel wiring: `:picked="filters.epic.includes(e.code)"`, `@pick="toggleEpic(e.code)"`. The skeleton and error state mirror `PlanningMainWindow.vue`'s (`SkeletonLines`, `EmptyState text="Cannot load the sprints." role="alert"` with the Retry `Button`). Styles from the mockup: header `padding: 12px 12px 12px 16px`, title `font-family: var(--font-serif); font-size: var(--fs-title-sm); font-weight: 600; line-height: 1.2; color: var(--heading)`, field `flex: 1 1 auto; min-width: 0; margin-left: 24px; height: 34px`, scroll area `flex: 1; min-height: 0; overflow-y: auto; border-top: 1px solid var(--border); padding: 8px`, root `display: flex; flex-direction: column; min-height: 0`. At 760 px and under the field's font size is 16px (the SearchInput's own phone rule decides; check in the browser).
- [x] **Step 4: Run them.** Same command → PASS; `npx eslint src/components/planning/PlanningEpics.vue tests/PlanningEpics.test.js --max-warnings 0 && npx stylelint "src/components/planning/PlanningEpics.vue" && npx prettier --check src/components/planning/PlanningEpics.vue tests/PlanningEpics.test.js` → pass.
- [x] **Step 5: Commit** `git add web/src/components/planning/PlanningEpics.vue web/tests/PlanningEpics.test.js && git commit -m "feat: add the Epics card"`.

### Task 13: `PlanningEpicsButton.vue` and `PlanningEpicsSheet.vue`

**Kind:** peripheral (markup and styles that mirror `ItemDetail.vue`; its logic is Task 7)
**Breaking cases:** Escape pressed in the Filter epics field while it holds text must clear the text and leave the sheet open, and Escape pressed again must close it (targets a capture-phase close that wins over the field); Tab from the last control must wrap to the first inside the sheet (targets focus leaving a modal sheet).

**Files:**

- Create: `web/src/components/planning/PlanningEpicsButton.vue`, `web/src/components/planning/PlanningEpicsSheet.vue`
- Test: covered by `web/tests/PlanningMainWindow.test.js`

**Interfaces:**

- Consumes: `DrawerPanel` (`tag`, `panel`, `label`, `handles`, `border`), `SheetGrabber`, `Scrim` (`clear`, emits `close`), `CloseButton`, `FadeTransition`, `useFocusTrap(container, active)`, `PlanningEpics`.
- Produces: `PlanningEpicsButton` props `open: boolean`; `PlanningEpicsSheet` props `open: boolean`, `state: string`, `phone: boolean`, emits `close(restoreFocus: boolean)` and `retry()`; the DOM contract `[data-epics-button]` and `[data-epics-close]`.

- [x] **Step 1: Build the button** from the shape: `Button size="small" variant="outline" data-epics-button aria-haspopup="dialog" :aria-expanded="open"` with `IconZap` and "Epics"; `display: none` and `@container main (width < 1024px) { display: inline-flex }` in its own style, so the page needs no script for the first paint. If the button's own `display` wins in the built CSS (the browser check in Task 14 reads it), raise the selector to `.planning-main-window .planning-epics-button`.
- [x] **Step 2: Build the sheet** from the shape, as `ItemDetail.vue` renders `DrawerPanel` (`tag="aside"`, `role="dialog"`, `aria-modal="true"`, `:handles="false"`, `:border="phone ? 't' : 's'"`, `:panel` a frozen empty object because `handles` is false) inside `<Teleport to="#overlays" defer>`, with `Scrim :clear="!phone"`. Side sheet: `position: absolute; top: 0; right: 0; bottom: 0; width: min(360px, 100%); z-index: 3; box-shadow: var(--shadow-panel)`; phone: `position: fixed; top: auto; left: 0; right: 0; bottom: 0; width: auto; height: 80dvh; z-index: var(--z-sheet); border-radius: var(--radius-dialog) var(--radius-dialog) 0 0; box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.18)`, with the global `sheet-in` and `sheet-out` keyframes (`web/src/styles/app.css:86-91`) and the `item-detail-in` translate motion for the side sheet. `@keydown` on the panel (bubble phase): `if (e.key === 'Escape' && !e.defaultPrevented) emit('close', true)`. `useFocusTrap(useComponentElement(panelRef), () => props.open)` and, in a `watch` on `open` with `nextTick`, focus `[data-epics-close]`, as `useSprintChip.js` focuses its panel's first button. `PlanningEpics` gets `sheet` and the `actions` slot holds `CloseButton data-epics-close @click="emit('close', true)"`; its `@open` emits `close(false)`.
- [x] **Step 3: Lint** `npx eslint src/components/planning/PlanningEpicsButton.vue src/components/planning/PlanningEpicsSheet.vue --max-warnings 0 && npx stylelint "src/components/planning/PlanningEpics{Button,Sheet}.vue" && npx prettier --check src/components/planning/PlanningEpicsButton.vue src/components/planning/PlanningEpicsSheet.vue` → pass.
- [x] **Step 4: Commit** `git add web/src/components/planning/PlanningEpicsButton.vue web/src/components/planning/PlanningEpicsSheet.vue && git commit -m "feat: open the Epics card as a side or bottom sheet"`.

Covered by: `web/tests/PlanningMainWindow.test.js` and User Testing Guide step 14.

### Task 14: The page's two sections

**Kind:** peripheral (layout; the logic is in the composables and components above)
**Breaking cases:** the page at a main area of 1100 px must show the card at exactly 320 px and the column at 756 px with no sideways scroll (targets the card shrinking or the column keeping 880 px); at 1023 px the card must be gone and the Epics button shown (targets a viewport query that would measure the window); the page in its "empty" state (no sprints) must still show the card with the epics.

**Files:**

- Modify: `web/src/components/planning/PlanningMainWindow.vue`
- Test: `web/tests/PlanningMainWindow.test.js`

**Interfaces:**

- Consumes: `usePlanningEpicsLayout() -> { sheetOpen, openSheet, closeSheet, isPhone }`; `PlanningEpics` (`state`, emits `retry`, `open`); `PlanningEpicsButton` (`open`); `PlanningEpicsSheet` (`open`, `state`, `phone`, emits `close`, `retry`).
- Produces: the page as the shape states: `.planning-main-window-page` as a flex row, `.planning-main-window-column`, `.planning-main-window-side`, the Epics button before Plan a sprint, the sheet after the page.

- [x] **Step 1: Write the tests** in `web/tests/PlanningMainWindow.test.js` (add a stub `ResizeObserver` and a `#main` element to its `mount` helper): `shows the Epics card beside the groups` (`aside[aria-label="Epics"]` inside `.planning-main-window-side`, the groups inside `.planning-main-window-column`); `shows the card in the empty state too` (`planning.state = 'empty'`, the card lists the epics); `shows the card's loading state while the page loads`; `opens the sheet from the Epics button and closes it with Escape, the scrim and the close button` (`[role="dialog"][aria-label="Epics"]` appears, closes each way, `document.activeElement` is the button after each, set by `closeSheet({ restoreFocus: true })`); `closes the sheet and opens the drawer when a ticket line is picked` (the sheet is gone after the click and `useTicketRoute().open` was called); `closes the sheet when the area grows wide` (stub callback with 1100 px); `lets a read-only viewer expand, filter and pick epics` (`canWrite: false`; the funnel and the head work, no write control exists); `clears the Epic filter with the other filters` (pick an epic, click Clear → `filters.epic` is `[]`).
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/PlanningMainWindow.test.js` → FAIL: no `aside[aria-label="Epics"]` in the page (the assertion fails against the current page, which holds no card).
- [x] **Step 3: Implement.** `PlanningMainWindow.vue` per the shape: the new wrappers, the header button, the sheet, `usePlanningEpicsLayout()`, `retry` passed to the card and sheet, `@open` on the card calling nothing (the card's route change already opens the drawer). Styles: `.planning-main-window-page { display: flex; align-items: flex-start; gap: 24px; max-width: 1268px; margin: 0 auto; padding: 16px 22px 40px; box-sizing: border-box }` (the phone rule keeps `padding: 16px 16px 32px`), `.planning-main-window-column { flex: 1 1 0; min-width: 0; max-width: 880px }`, `.planning-main-window-side { flex: 0 0 320px; width: 320px; position: sticky; top: calc(var(--planning-main-window-header) + 16px); max-height: calc(100cqh - var(--planning-main-window-header) - 32px); display: flex }` with `@container main (width < 1024px) { .planning-main-window-side { display: none } }`; `.planning-main-window { container: planning / size; --planning-main-window-header: 55px; scroll-padding-top: var(--planning-main-window-header) }` with the `@container main (width < 1260px)` rule setting `--planning-main-window-header: 95px` and the phone rule `101px`, replacing the three literal `scroll-padding-top` values. The Epics button `order: 2` at under 1260 px and `margin-left: auto` at 760 px and under, as Plan a sprint.
- [x] **Step 4: Run them.** `npx vitest run tests/PlanningMainWindow.test.js` → PASS; `npx vitest run` → pass; `npx eslint src/components/planning/PlanningMainWindow.vue tests/PlanningMainWindow.test.js --max-warnings 0 && npx stylelint "src/components/planning/PlanningMainWindow.vue" && npx prettier --check src/components/planning/PlanningMainWindow.vue tests/PlanningMainWindow.test.js` → pass.
- [x] **Step 5: Check the layout in a browser.** Serve the scratch project in the foreground (User Testing Guide Setup), open http://127.0.0.1:7799/planning, and read with `getBoundingClientRect()` at a main area of 1440 px (nav sidebar closed) and 1208 px (open): the side is 320 px wide, the column at most 880 px, the gap 24 px, the block at most 1268 px and centered; scroll the page and see the card stay under the header; make the project's epic list tall and see the list scroll inside the card. If `container-type: size` breaks the page's height, remove it and set the side's `max-height` to `calc(100dvh - <the app bar's measured height> - var(--planning-main-window-header) - 32px)`. Read the Epics button's computed `display` at 1023 px (inline-flex) and at 1024 px (none). Stop the server.
- [x] **Step 6: Commit** `git add web/src/components/planning/PlanningMainWindow.vue web/tests/PlanningMainWindow.test.js && git commit -m "feat: lay the Planning page out as the groups beside the Epics card"`.

### Task 15: Focus returns to the ticket line or the Epics button when the drawer closes

**Kind:** core (a keyboard rule; the spec says no code does this today and the plan confirms it first)
**Breaking cases:** a ticket that has a row in the main column and a line in the card, opened from the card, must return focus to the card's line and not the row (targets `focusRow(was)` winning); a drawer opened from a row must still return focus to that row after this change (targets breaking the existing rule); a drawer opened from a sheet's line, whose line is gone, must return focus to the "Epics" button (targets focus lost to the body or sent to a row).

**Files:**

- Modify: `web/src/composables/usePlanningNavigation.js` (the `watch(code, ...)`), `web/src/composables/usePlanningEpicsNavigation.js` (`rememberOpener`, `takeOpener`), `web/src/components/planning/PlanningEpics.vue` (the line's pick). The sheet's case (AC-69) always needs this code; the card's case needs it only in outcome B.
- Test: `web/tests/usePlanningNavigation.test.js`

**Interfaces:**

- Consumes: `usePlanningNavigation.js`'s watcher: on `was && !now` it focuses, after `nextTick`, `focusRow(was) || focusRow(opened) || the row with tabindex 0`.
- Produces: `usePlanningEpicsNavigation() -> { ..., rememberOpener: (code: string, from: 'card' | 'sheet') => void, takeOpener: (code: string) => '' | 'card' | 'sheet' }`; `takeOpener(code)` returns where `code` was last opened from when it is the code remembered, else `''`, and always clears it.

- [x] **Step 1: Confirm in a browser.** Serve the scratch project in the foreground, open http://127.0.0.1:7799/planning at a main area of 1440 px, expand `ABC-0001 Checkout`, focus its ticket line `ABC-0007` (arrow keys), press Enter to open the drawer, press Escape to close it, and read `document.activeElement` (`javascript_tool`: its `dataset.epicTicket` or `dataset.row`, and its tag). Repeat with a click on the line instead of Enter. Record both results in `progress/focus-check.md`. Skipped by the controller: the opener code covers both cases; checked in the browser 2026-11-16, focus returned to the card's line and, from a sheet, to the Epics button.
- [x] **Step 2: Decide.** Outcome A, `activeElement` is the card's line `[data-epic-ticket="ABC-0007"]` in both runs: the card's case needs no code; Steps 3 to 5 still run for the sheet's case, with the card's test kept as a regression test. Outcome B, it is the main column's row `[data-row="ABC-0007"]`, the body, or anything else: Steps 3 to 5 cover both cases. Not needed: both cases built.
- [x] **Step 3 (outcome B): Write the tests** in `web/tests/usePlanningNavigation.test.js`: `returns focus to the card's ticket line when the drawer opened from it closes` (a card line and a row for the same code in the DOM; `rememberOpener('t1')`; the route code goes `'t1'` then `''`; after `nextTick()` the line has focus), `returns focus to the row when the drawer opened from a row closes` (no opener remembered; the row has focus), `falls back to the row when the opener's line is gone` (opener remembered, no line in the DOM), `forgets the opener after one close` (a second open and close from a row focuses the row), `returns focus to the Epics button when the drawer opened from a sheet's line closes` (`rememberOpener('t1', 'sheet')`, a `button[data-epics-button]` in the DOM and no line; after the close the button has focus).
- [x] **Step 4 (outcome B): Run them, watch them fail.** `npx vitest run tests/usePlanningNavigation.test.js` → FAIL on the first test: the row has focus where the line should (the assertion fails against the current watcher).
- [x] **Step 5 (outcome B): Implement.** `usePlanningEpicsNavigation.js` gains a module-level `opener` string and `rememberOpener`/`takeOpener`. `PlanningEpics.vue` calls `rememberOpener(code, sheet ? 'sheet' : 'card')` just before `open(code)`. In `usePlanningNavigation.js`'s watcher the close branch becomes: `const from = takeOpener(was); nextTick(() => (from === 'sheet' && focusEpicsButton()) || (from === 'card' && focusLine(was)) || focusRow(was) || focusRow(opened) || <the tabindex 0 row>)`, where `focusEpicsButton` focuses `document.querySelector('[data-epics-button]')` and returns whether it did, where `focusLine` focuses `document.querySelector('[data-epic-ticket="CODE"]')` found inside a visible card (the first match whose `offsetParent` is not null, so the card hidden below 1024 px is skipped). Run the Step 4 command → PASS.
- [x] **Step 6: Run the suites and commit.** `npx vitest run && npx eslint src tests --max-warnings 0` → pass. `git add web/src web/tests && git commit -m "feat: return focus to the epics card's line or the Epics button when the drawer closes"`.

### Testing

- [x] **Unit** · `PlanningEpics.test.js` (landmark, tree, counts, funnel, filter, states, lines), `PlanningMainWindow.test.js` (card beside groups, sheet, read-only, Clear), `usePlanningNavigation.test.js` (focus return, outcome B).
- [x] **Feature** · `PlanningMainWindow.test.js`: the page's two sections and the sheet's open and close through the Epics button.
- [x] **Verification** · Spec VP-1 to VP-10 and VP-12, VP-13 are proven in the browser in Phase 4; tick this box when `npx vitest run && npm run lint` passes after Task 15. 2026-11-16: 1323 of 1323 in three runs, `npm run lint` exit 0.

##### Manual *(covers VP-5, VP-7)*

1. Serve the scratch project (User Testing Guide Setup) in the foreground on port 7799 and open http://127.0.0.1:7799/planning in Chrome at a window 1440 px wide with the nav sidebar closed.
2. Expect the groups at the left and the Epics card at the right, 320 px wide.
3. Press Tab from the page's search to the card: expect focus on the first epic, Tab again on its funnel button, Tab again on the Done heading.
4. Narrow the window to 900 px: expect no card and an "Epics" button in the header; press it and expect the side sheet; press Escape and expect focus on the button.
5. Stop the server with Ctrl+C.

## Phase 4: Browser verification

The built feature against the spec's Verification Plan and the approved mockup, in a real browser, then the whole-ticket suites.

### Task 16: Verify in a browser

**Kind:** peripheral (verification, no code unless a check fails)
**Breaking cases:** the card with an epic of 26 tickets and a title of 120 characters at 1208 px must stay 320 px wide with the counts on one line or wrapped inside the card (targets overflow); the page at 390 px with the sheet open and the keyboard shortcuts bar must show no sideways scroll (targets a bottom sheet wider than the viewport).

**Files:**

- Modify: only a file a failing check points at; each fix is committed on its own with a Conventional Commits subject describing the code.
- Create: `docs/dev/in-progress/DEV-0146/progress/verification.md` (a note of each VP and what was measured; the folder is gitignored)

**Interfaces:**

- Consumes: the built board (`cd /storage/development/lioneil/diskette && make build`), the scratch project of the User Testing Guide Setup, the mockup at `docs/dev/in-progress/DEV-0146/progress/mockup/index.html`.
- Produces: the VP results in `progress/verification.md` and the Verification boxes ticked.

- [x] **Step 1: Build and serve** per the User Testing Guide Setup, in the foreground; stop the server before the task ends.
- [x] **Step 2: VP-1 and VP-9** at 1440 px and 1208 px: measure `getBoundingClientRect()` of the card (320), the column (at most 880) and the gap (24); compare each epic's counts with `$D list --json | jq '[.[]|select(.parent=="ABC-0001")]|{total:length,done:(map(select(.column=="done"))|length),points:(map(.points//0)|add)}'`; read the empty epic `0 of 0 tickets done, 0 of 0 points`; a scratch project with no epics reads `No epics yet.` and has no field; stop the server, reload and read the page's error state in the card; the loading skeleton with the network throttled.
- [x] **Step 3: VP-2, VP-3, VP-4** by the Walkthrough steps 7 to 13 (typing with non-round text such as `ar`, the Done heading, the groups, the funnel, the Epic menu, Clear, a reload).
- [x] **Step 4: VP-5, VP-6, VP-7, VP-8** by the Walkthrough steps 14 to 18: read the accessibility tree of the card (`read_page`: complementary named Epics, a tree, `aria-expanded`, the funnel's name and `aria-pressed`, the progress bar absent), the live region text after each filter, and `prefers-reduced-motion: reduce` emulation.
- [x] **Step 5: VP-10** by Walkthrough step 22 in a second terminal.
- [x] **Step 6: VP-12 and VP-13.** On `/board`, open the sort menu and read "Planning order", drag a card under Priority and read the toast; press `c` and read the computed heights of the Title field, a select button and Create at 1440 px and 390 px: each 34; `grep -rn "Manual order" web/src` finds nothing.
- [x] **Step 7: VP-11 is the user's.** Hand the user the list of states in the Walkthrough step 21 and the two absolute paths (the mockup and the running board URL); no scripted capture is made. Tick VP-11 only after the user says there is no difference.
- [x] **Step 8: Whole-ticket suites.** `cd /storage/development/lioneil/diskette/web && npx vitest run && npm run lint && npm run lint:rules` → all pass; `git diff --stat main -- internal cmd` prints nothing, since no Go file changes.
- [x] **Step 9: Commit** each fix on its own with a Conventional Commits subject that describes the code changed, such as `fix: keep the epics card inside 320 px`; a pass with no fix commits nothing.

### Testing

- [x] **Unit** · the whole web suite and `npm run lint` pass.
- [x] **Feature** · `PlanningMainWindow.test.js` and `PlanningEpics.test.js` pass.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4, VP-5, VP-6, VP-7, VP-8, VP-9, VP-10, VP-12 and VP-13 hold in the browser (tick each after its check); VP-11 is ticked by the user (use the `verification` skill). 2026-11-16: VP-1 to VP-10, VP-12 and VP-13 hold, with the gaps recorded in `progress/verification.md` (the drag toast, reduced motion and the read-only viewer rest on unit tests); VP-11 waits for the user.

##### Manual *(covers VP-1 to VP-13)*

The User Testing Guide below is the manual for this phase; the agent drives every step except those it names under "Needs you".

## Phase 5: The rework

Approved by the user on 2026-11-17 (`progress/rework.md`, mockup `progress/mockup-list/index.html`), after the user found the expanded tree too much for a 320 px card. Phases 1 to 4 stay as the record of what was built; Phase 5 changes the card into a list whose epics open in the ticket drawer, adds the card's "New epic" button and Shift+N, adds a + to the active and planned sprint cards and the Backlog card, and gives the New ticket modal fixed fields. Phases 1 to 4 and their Testing blocks name the earlier guide's steps (the tree version); the User Testing Guide below is the reworked one. The spec's criteria AC-6, AC-13 to AC-24, AC-28 to AC-30, AC-46 to AC-48, AC-53, AC-65 to AC-68 are removed and AC-70 to AC-83 are new. Points stay 8. The epic's ticket list in the drawer is DEV-0114 and the filtering extras are DEV-0163. Tasks 17 to 20 run in order: Task 18 and Task 19 use the composable Task 17 makes.

### Task 17: Presets and fixed fields in the New ticket modal, `usePlanningNewTicket.js` and Shift+N

**Kind:** core (what a new ticket or epic is filed with, and a shortcut)
**Breaking cases:** a modal opened with `{ sprint: '' }` (the Backlog) must fix the sprint, so the Sprint field is disabled at "No sprint" (targets a truthiness check on the preset that treats `''` as no preset); opening the modal for a preset and then for a lane's button with no preset must leave no field fixed and the title "New ticket" (targets a fixed list that outlives its open); Shift+N must open New epic and leave `N` to Plan a sprint, and `N` must not open New epic (targets the two letter rows matching each other); Shift+N pressed while a menu, a modal or a typing field is active must do nothing (targets a handler that skips the `free` check).

**Files:**

- Modify: `web/src/composables/useNewTicketModal.js` (`open`, `title`, `isDisabled`, `menus`)
- Create: `web/src/composables/usePlanningNewTicket.js`
- Modify: `web/src/composables/useShortcutTable.js` (the `planning` group), `web/src/composables/useShortcuts.js` (`actions`)
- Test: `web/tests/useNewTicketModal.test.js`, `web/tests/usePlanningNewTicket.test.js` (new), `web/tests/useShortcutTable.test.js`, `web/tests/useShortcutsGo.test.js`

**Interfaces:**

- Consumes: `useNewTicketModal() -> { open, ... }`; `useFieldMenus().typeItems(current)` and the `MenuItem` typedef of `web/src/composables/useDropMenu.js` (`disabled`); `useCurrentView() -> { view }`; `useMeta() -> { canWrite }`.
- Produces:

```js
useNewTicketModal() -> {
  open: (name: string, preset?: { type?: string, priority?: string, assignee?: string, points?: string, sprint?: string }) => void,
  // title: 'New epic' while the type is fixed to epic, else 'New ticket'
  // isDisabled(field): the sprint while the type is epic, or any field named by the preset
  // menus.type: the Epic item has disabled: true while the sprint is fixed
  ...
}
usePlanningNewTicket() -> {
  newEpic: () => void,                  // useNewTicketModal().open('', { type: 'epic' })
  newTicketIn: (sprint: string) => void, // useNewTicketModal().open('', { sprint }); '' is the Backlog
}
```

The shortcut row, verbatim: in the `planning` group of `GROUPS`, after the `N` row, `{ keys: ['Shift', 'N'], label: 'New epic', key: 'N', action: 'newEpic', write: true }`. The `useShortcuts.js` action: `newEpic` returns `false` unless `view.value === 'planning'`, else calls `newEpic()` from `usePlanningNewTicket`, as `planSprint` does.

- [x] **Step 1: Write the tests.**
  - `web/tests/useNewTicketModal.test.js`: `starts from the blank form when opened with no preset`; `starts from the preset over the blank form` (`open('', { type: 'epic' })` → `form.type` is `epic`, `form.priority` is `Medium`); `fixes the fields the preset names until the next open` (`open('', { type: 'epic' })` → `isDisabled('type')` true and `isDisabled('priority')` false; `open('')` → `isDisabled('type')` false); `fixes the sprint to No sprint for an empty preset sprint` (`open('', { sprint: '' })` → `isDisabled('sprint')` true, `chosen('sprint')` is `No sprint`); `reads New epic while the type is fixed to epic, else New ticket` (title for `{ type: 'epic' }`, for `{ sprint: 'S-1' }`, for no preset, and for a free form whose type is picked as epic: `New ticket`); `disables the Epic item of the Type menu while the sprint is fixed` (`menus.value.type.find(i => i.key === 'epic').disabled` true after `open('', { sprint: 'S-1' })`, and falsy after `open('')`); `files a ticket in the fixed sprint` (`open('', { sprint: 'S-1' })`, a title, `submit()` → `create` called with `sprint: 'S-1'`); keep `files an epic with no sprint`.
  - `web/tests/usePlanningNewTicket.test.js`: `newEpic opens the modal with the type fixed to epic` (spy on `useNewTicketModal().open`: called with `''` and `{ type: 'epic' }`); `newTicketIn opens it with the sprint fixed` (`newTicketIn('SPRINT-0002')` → `{ sprint: 'SPRINT-0002' }`); `newTicketIn fixes no sprint name for the Backlog` (`newTicketIn('')` → `{ sprint: '' }`).
  - `web/tests/useShortcutTable.test.js`: `finds Shift+N as New epic and N as Plan a sprint` (`findRow('planning', key('N', { shiftKey: true }))?.action` is `newEpic`; `key('n')` is `planSprint`); extend `lists the sequences with their keys, and N for a viewer who can write` or add `lists New epic after Plan a sprint, for a writer only` (`visibleGroups(true)` planning rows start `Plan a sprint`, `New epic`; `visibleGroups(false)` has no planning group).
  - `web/tests/useShortcutsGo.test.js`: `opens New epic with Shift+N on the Planning page`; `leaves Shift+N alone while a menu, a dialog or a field takes keys`; `leaves Shift+N alone off the Planning page and for a viewer`; `still plans a sprint with N`.
- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette/web && npx vitest run tests/useNewTicketModal.test.js tests/usePlanningNewTicket.test.js tests/useShortcutTable.test.js tests/useShortcutsGo.test.js` → FAIL on each new assertion (write `usePlanningNewTicket.js` as stubs that do nothing first, so the failure is the assertion).
- [x] **Step 3: Implement `useNewTicketModal.js`.** A module-level `fixed` ref of the preset's keys beside `form`, `column` and `error` (watchers are not needed). `open(name, preset = {})` sets `form.value = { ...blank(), ...preset }` and `fixed.value = Object.keys(preset)`; the rest of `open` is unchanged. `title` is `'New epic'` when `fixed` includes `type` and `form.type` is `epic`, else `'New ticket'`. `isDisabled(field)` is the existing sprint-while-epic rule or `fixed.value.includes(field)`. `menus.type` marks the `epic` item `disabled: true` while `fixed` includes `sprint`, by mapping `typeItems(...)`'s result. Add the two arguments, `fixed` behaviour and the `disabled` item to the JSDoc `@param` and `@returns`. `NewTicketModal.vue` needs no change: its `SelectButton` already takes `:disabled="isDisabled(s.field)"` and its title is `title`.
- [x] **Step 4: Implement `usePlanningNewTicket.js`.** Mirror `usePlanningEpicsOpen.js` (a small composable that calls another and returns two handlers); no state of its own. JSDoc with `@returns`. Add the table row and the `useShortcuts.js` action as written above; the key handler already runs `findRow('planning', e)` through `free(e)`, so no other change.
- [x] **Step 5: Run them.** Same command → PASS; `npx vitest run` → pass; `npx eslint src/composables/useNewTicketModal.js src/composables/usePlanningNewTicket.js src/composables/useShortcutTable.js src/composables/useShortcuts.js tests --max-warnings 0 && npx prettier --check src/composables tests` → pass.
- [x] **Step 6: Commit** `git add web/src/composables/useNewTicketModal.js web/src/composables/usePlanningNewTicket.js web/src/composables/useShortcutTable.js web/src/composables/useShortcuts.js web/tests && git commit -m "feat: open the New ticket modal with fixed fields, and New epic with Shift+N"`.

### Task 18: The Epics card as a list

**Kind:** core for the composables (what the card lists, saves and focuses; their tests are written first), peripheral for the components (markup and styles that follow the mockup)
**Breaking cases:** a stored `{"/work/a":{"expanded":["E-1"],"done":false}}` must load with the Done heading closed and no error, and the next save must write only `{ done }` for the folder (targets reading the removed `expanded` key); Enter and Space on an epic's button must open the drawer once and the keydown handler must not `preventDefault` or handle them (targets a second open from the list handler); Up on the first epic and Down on the last of a list must stay put and never cross into the other list (targets a flat query of every `[data-epic]`); the card in `loading` and in `error` must show no + button and no count, and a viewer must see no + button in any state (targets the button drawn from `canWrite` alone); the drawer opened from the card must return focus to that epic's button even when the same ticket has a row in the main column (targets `focusRow(was)` winning, now that the card's epic button is the only element for that code).

**Files:**

- Delete: `web/src/components/planning/PlanningEpicTickets.vue`, `web/src/components/planning/PlanningEpicTicketGroup.vue`, `web/src/components/planning/PlanningEpicTicket.vue`
- Modify: `web/src/components/planning/PlanningEpic.vue`, `web/src/components/planning/PlanningEpics.vue`
- Modify: `web/src/composables/usePlanningEpics.js`, `web/src/composables/usePlanningEpicsNavigation.js`, `web/src/composables/usePlanningNavigation.js` (`focusLine` becomes `focusEpic`)
- Modify: `web/src/composables/usePlanningEpicsOpen.js` (`onNew`), `web/src/composables/usePlanningEpicsSheet.js` (`onNew`), `web/src/components/planning/PlanningEpicsSheet.vue` (`@new`)
- Test: `web/tests/PlanningEpics.test.js`, `web/tests/usePlanningEpics.test.js`, `web/tests/usePlanningEpicsNavigation.test.js`, `web/tests/usePlanningNavigation.test.js`, `web/tests/PlanningMainWindow.test.js`

**Interfaces:**

- Consumes: `usePlanningNewTicket() -> { newEpic }` (Task 17); `useMeta() -> { canWrite }`; `usePlanningEpicsOpen(props, emit) -> { onOpen }` (it remembers the opener, card or sheet, then emits `open(code)`); `closeSheet({ restoreFocus })` in `usePlanningEpicsLayout.js` (sets `sheetOpen` false, and with `restoreFocus` focuses `[data-epics-button]` after `nextTick`).
- Produces, as `progress/rework.md` shapes it:

```js
usePlanningEpics() -> { open, done, epics, visibleCodes, none, doneShown, toggleDone }
// visibleCodes: open then, while doneShown, done. doneShown: the saved Done choice.
// Dropped: text, shownOpen, shownDone, noMatch, countText, marked, expanded, isExpanded, toggle, expand, collapse, groupsFor, closedFor, the announcement.
// The count badge reads the number of epics: String(epics.value.length). The saved value is { [dir]: { done: boolean } }.
usePlanningEpicsNavigation() -> { isTabbable, onFocusin, onKeydown, rememberOpener, takeOpener }
// onKeydown: Up, Down, Home, End among the [data-epic] of the same list; every other key is left to the button.
usePlanningNavigation.js: focusEpic(code) focuses the visible [data-epic="CODE"] (the first whose offsetParent is not null).
usePlanningEpicsOpen(props, emit) -> { onOpen, onNew }
// onNew: on the side card calls newEpic(); in a sheet (props.sheet) emits new() and leaves the modal to the sheet.
usePlanningEpicsSheet(props, emit) -> { noHandles, onKeydown, onOpen, onNew }
// onNew: emit('close', false); await nextTick(); focus [data-epics-button]; newEpic(). The modal's opener is then the Epics button,
// so Cancel or Escape returns focus there, and the sheet's focus trap is gone before the modal's starts.
PlanningEpic.vue: props epic ({ code, title }), tabbable: boolean; emits open(code: string); DOM contract [data-epic-item="CODE"], [data-epic="CODE"] (the button).
PlanningEpics.vue: props state, sheet (unchanged); emits retry(), open(code: string), new(); slot actions (unchanged).
PlanningEpicsSheet.vue: <PlanningEpics sheet ... @new="onNew">.
```

- [x] **Step 1: Write and update the composable tests first.**
  - `web/tests/usePlanningEpics.test.js`: delete `filters by code or title, ignoring case and spaces, done epics included`, `opens the Done heading while a done epic matches`, `groups an epic's tickets`, `leaves out a group with no ticket of the epic`, `lists the closed sprints newest first`, `drops an epic the project no longer has`, `announces the matching epics after a pause`; change `says none and noMatch` to `says none for a project with no epic`; change `keeps the expanded epics and the Done heading for the folder` to `keeps the Done heading for the folder` (the key holds `{ '/work/a': { done: true } }`); keep `lists open epics in planning order and done epics apart`, `leaves an epic in a hidden column out`, `restores for the same folder and not for another`, `keeps the defaults for what it cannot read`; add `ignores a saved expanded value` (stored `{"/work/a":{"expanded":["E-1"],"done":true}}` → `doneShown` true, and after `toggleDone()` and a tick the key is `{ '/work/a': { done: false } }`) and `shows the Done heading only by the viewer's choice` (a done epic present, `doneShown` false until `toggleDone()`).
  - `web/tests/usePlanningEpicsNavigation.test.js`: delete `Down and Up on a line move among the lines of its own epic`, `Enter expands a collapsed epic and focuses its first line`, `Right on an expanded epic focuses its first line`, `keeps focus on an epic with no line`, `Left on a line focuses its epic`, `Left collapses an expanded epic and does nothing on a collapsed one`, `Enter on a line clicks it`; change `leaves keys from the funnel and keys with a modifier alone` to `leaves keys with a modifier alone`; add `leaves Enter, Space and the other keys to the button` (keydown Enter, Space, ArrowRight and ArrowLeft on a `[data-epic]` are not default-prevented and move no focus); keep `moves among the epics of one list and stops at the ends`, `Home and End go to the first and last epic`, `never crosses into the other list`, `takes Tab on one epic: the last one focused while visible, else the first`. The fixture drops the lines and the funnel.
  - `web/tests/usePlanningNavigation.test.js`, in `Planning navigation focus after a ticket opened from the Epics card`: the card's element is `[data-epic="t1"]` in place of `[data-epic-ticket="t1"]`; rename `returns focus to the card's ticket line when the drawer opened from it closes` to `returns focus to the epic's button when the drawer opened from the card closes`, `falls back to the row when the opener's line is gone` to `falls back to the row when the opener's button is gone`, `skips a ticket line that is not laid out` to `skips an epic button that is not laid out`; the sheet, forget, row, other-ticket and Epics-button cases keep their assertions.
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/usePlanningEpics.test.js tests/usePlanningEpicsNavigation.test.js tests/usePlanningNavigation.test.js` → FAIL: the saved `expanded` value is still read, Enter on an epic is still handled by the list, and `focusLine` looks for `[data-epic-ticket]` (the failures are assertions).
- [x] **Step 3: Implement the composables.** `usePlanningEpics.js`: remove the listed state and functions and the imports they leave unused (`usePlanningGroups`, `useEpicProgress` if nothing else uses it there, `useTicketMatch`, `useAnnounce`, `useFormat`, `ANNOUNCE_DELAY`); `readAll` and `save` keep the per-folder shape and read and write only `done`, so an old `expanded` value is ignored and not rewritten; `wire` keeps the restore-once watcher and the save watcher on `doneChoice` only; `useTicketMatch.js` keeps `parts` because `useTicketSearch.js` uses it. `usePlanningEpicsNavigation.js`: `onKeydown` keeps `stepIn` for Up, Down, Home and End on a `[data-epic]`, scoping every query with `el.closest('[data-epic-list]')`, the attribute each list carries, removes `enter`, `onEpicKey`'s open and collapse branches and the line branch, and returns without `preventDefault` for every other key. `usePlanningNavigation.js`: `focusLine(ticket)` becomes `focusEpic(code)` with the selector `[data-epic="CODE"]`; the watcher's `from === 'card'` branch calls it; the JSDoc says "the card's button of the epic". Update the JSDoc of each.
- [x] **Step 4: Run them.** Same command → PASS.
- [x] **Step 5: Write and update the component tests.**
  - `web/tests/PlanningEpics.test.js`: delete `names the funnel by state`, `filters by the field and marks the match`, `opens the Done heading when a done epic matches`, `reads No epics match. under the field when nothing matches`, `expands an epic into grouped ticket lines`, `takes no key for the slash`; change `is a complementary landmark named Epics with a tree of epics` to `is a complementary landmark named Epics with a list of epics` (`aside[aria-label="Epics"]`, a `[role="list"]` named `Epics`, each epic a `button[data-epic]`); change `reads No epics yet. with no field` to `reads No epics yet. and shows New epic for a writer`; change `reads No tickets yet. and 0 of 0 tickets done, 0 of 0 points for an epic with none` to `reads 0 of 0 tickets done, 0 of 0 points for an epic with none`; change `opens the ticket when a line is picked` to `opens the epic when its button is pressed` (the route's `open` called with the code; also Enter and Space presses on the button call it once each); change `has one Tab stop for the epics, with the focused epic's funnel and Closed sprints fold after it` to `puts the New epic button, then one Tab stop for the epics, then the Done heading in Tab order`; change `shows the header and three placeholders while loading`, `shows the error state with Retry`, `draws no count while loading` and `draws no count when the load failed` to assert also that no `button[aria-label="New epic"]` exists; keep `lists open epics in planning order, then a collapsed Done heading with its count`, `shows each epic's code, title and counts`, `hides the progress bar from assistive technology`, `names each epic from its code and title only`, `names the card Epics outside a sheet only`, `keeps role alert off the error state of the card, and disables Retry while it works`, `reads points with their unit`. New: `shows the New epic button for a writer` (`aria-label` `New epic`, `title` `New epic`, after the count badge); `shows no New epic button for a viewer`; `opens New epic when the + is pressed` (`usePlanningNewTicket().newEpic` called once, and no `new` emitted); `asks the sheet to open New epic when its + is pressed` (with `sheet: true`: `new` emitted once and `newEpic` not called); `reads the count of every epic, open and done` (badge `5` with four open and one done).
  - `web/tests/PlanningMainWindow.test.js`: change `lets a read-only viewer expand, filter and pick epics` to `lets a read-only viewer open epics and shows no + button anywhere`; change `closes the sheet and opens the drawer when a ticket line is picked` to `closes the sheet and opens the drawer when an epic's button is pressed`; change `clears the sheet field on Escape and closes the sheet on the next one` to `closes the sheet on Escape`; add `shows the New epic button in the sheet before its close button` and `closes the sheet and opens New epic with focus on the Epics button when the sheet's + is pressed` (after the press and a flush: the sheet is closed, `document.activeElement` is the `[data-epics-button]`, then `newEpic` was called once).
- [x] **Step 6: Run them, watch them fail.** `npx vitest run tests/PlanningEpics.test.js tests/PlanningMainWindow.test.js` → FAIL: the card still renders the funnel, the field and the ticket lines, and has no + button (the failures are assertions).
- [x] **Step 7: Build the components** from the shapes in `progress/rework.md`. `PlanningEpic.vue`: `ListItem` with `:data-epic-item`, one unstyled `Button` (`class="planning-epic-button"`, `:tabindex="tabbable ? 0 : -1"`, `:data-epic="epic.code"`, `@click="emit('open', epic.code)"`) holding a `Flex` of `TypeGlyph ticket-type="epic"` (the prop is `ticketType`) and the code, the title at weight 600, `ProgressBar` (`color="success"`, `aria-hidden="true"`) and the counts line with "ticket" and "point" in the singular for 1; remove the chevron, the funnel, `picked`, `expanded`, `toggle`, `pick` and `HighlightedText`; keep the styles for the head, title, bar and counts and delete the rest. Mirror the unstyled `Button` usage of the row button in `PlanningRow.vue`. `PlanningEpics.vue`: the header is `h2` "Epics", the `Badge` with `String(epics.length)` (not drawn while loading or error), an icon `Button` with `IconPlus`, `aria-label="New epic"`, `title="New epic"` shown for `canWrite` while the state is neither `loading` nor `error` and calling `onNew` from `usePlanningEpicsOpen`, then the `actions` slot (the sheet's close button follows the +); the body is the skeleton, the error state, "No epics yet." (with the + in the header), then a `List` named "Epics" with `data-epic-list`, the Done heading and a `List` named "Done epics" with `data-epic-list`; remove `SearchInput`, `text`, `none`'s field condition, "No epics match." and the count text; `@keydown="onKeydown" @focusin="onFocusin"` stay on the list area. Mirror the icon `Button` with `IconX` of `PlanningEpicsSheet.vue`'s `CloseButton` for the size and the `aria-label` and `title` pair. Delete the three `PlanningEpicTicket*` components and run `grep -rn "PlanningEpicTicket" web/src web/tests` → no output. `PlanningEpicsSheet.vue` listens to `@new="onNew"` from `usePlanningEpicsSheet`, which emits `close` with `false`, waits a tick so the page is no longer `inert`, focuses `[data-epics-button]` and calls `newEpic()`. `PlanningEpicsButton.vue` and `PlanningMainWindow.vue` need no change: the sheet shows `PlanningEpics`, whose + comes before the `actions` slot.
- [x] **Step 8: Run them.** `npx vitest run tests/PlanningEpics.test.js tests/PlanningMainWindow.test.js` → PASS; `npx vitest run` → pass; `npx eslint src tests --max-warnings 0 && npx stylelint "src/components/planning/PlanningEpic*.vue" && npx prettier --check src tests` → pass; `npm run lint:types` → pass.
- [x] **Step 9: Commit** `git add web/src web/tests && git commit -m "feat: show the Epics card as a list whose epics open in the drawer"`.

### Task 19: A + on the sprint and Backlog cards

**Kind:** peripheral (markup in two components; the logic is Task 17's `newTicketIn`)
**Breaking cases:** the Backlog's + must call `newTicketIn('')`, which fixes the sprint at "No sprint", and a sprint's + must call it with the sprint's code (targets the Backlog passing `undefined` and leaving the sprint open); a closed sprint must show no + and a viewer none on any card (targets `hasAction` or `canWrite` missing from the condition); at 390 px the + must stay in the header while Start or Complete is in the body (targets the + following the `!isPhone` condition of `SprintGroupAction`).

**Files:**

- Modify: `web/src/components/planning/SprintGroup.vue` (`#actions` of `PlanningGroupHeader`), `web/src/components/planning/BacklogGroup.vue`
- Test: `web/tests/PlanningMainWindow.test.js` (the groups render inside the page; no `SprintGroup` or `BacklogGroup` test file exists)

**Interfaces:**

- Consumes: `usePlanningNewTicket() -> { newTicketIn }` (Task 17); `hasAction` and `canWrite` in `SprintGroup.vue`; `canWrite` in `BacklogGroup.vue`.
- Produces: in `SprintGroup.vue`'s `#actions`, after `SprintGroupAction` and before the `DropMenu`, an icon `Button` with `IconPlus`, `v-if="hasAction"`, `:aria-label="`New ticket in ${sprint.name}`"`, `title="New ticket"`, `@click="newTicketIn(sprint.code)"`; in `BacklogGroup.vue`, a new `#actions` slot (`<template v-if="canWrite" #actions>`) with the same button, `aria-label="New ticket in the Backlog"`, `@click="newTicketIn('')"`.

- [x] **Step 1: Write the tests** in `web/tests/PlanningMainWindow.test.js`, spying on `usePlanningNewTicket().newTicketIn`: `shows a + on the active and the planned sprint and the Backlog` (`button[aria-label="New ticket in Beta"]`, `New ticket in Gamma`, `New ticket in the Backlog`, each `title` `New ticket`); `puts the sprint's + after Start or Complete and before the more button` (DOM order inside the header's actions); `shows no + on a closed sprint`; `shows no + for a viewer`; `passes the sprint's code to newTicketIn` (`SPRINT-0002`); `passes an empty code for the Backlog` (`''`); `keeps the + in the header at a phone width while Start moves to the body` (`matchMedia` stubbed to match `(max-width: 760px)`: the + is inside `.planning-group-header-actions`, the Start button is not).
- [x] **Step 2: Run them, watch them fail.** `npx vitest run tests/PlanningMainWindow.test.js` → FAIL: no `New ticket in` button exists.
- [x] **Step 3: Implement.** Add the two buttons as in Interfaces, importing `Button` and `IconPlus` as `PlanningGroupHeader.vue` imports its chevron `Button` and `IconChevronDown`, and `usePlanningNewTicket`. No new class: the `Button`'s own props set its size, and the header's actions `Flex` spaces it (`gap="small"`).
- [x] **Step 4: Run them.** Same command → PASS; `npx vitest run` → pass; `npx eslint src/components/planning tests/PlanningMainWindow.test.js --max-warnings 0 && npx prettier --check src/components/planning tests/PlanningMainWindow.test.js` → pass.
- [x] **Step 5: Commit** `git add web/src/components/planning/SprintGroup.vue web/src/components/planning/BacklogGroup.vue web/tests/PlanningMainWindow.test.js && git commit -m "feat: add a New ticket button to the sprint and Backlog cards"`.

### Task 20: Verify the rework in a browser

**Kind:** peripheral (verification, no code unless a check fails)
**Breaking cases:** the sheet's + at 900 px must close the sheet with focus on the "Epics" button before the modal opens, and Escape in the modal must return focus to the "Epics" button (targets a modal opened under the sheet's focus trap, AC-84); the + buttons at 390 px must not push the sprint card's header past the viewport (targets sideways scroll from three header buttons); the Epic item of the Type menu must read as disabled in the dark theme with its label still legible.

**Files:**

- Modify: only a file a failing check points at; each fix is committed on its own with a Conventional Commits subject describing the code.
- Modify: `docs/dev/in-progress/DEV-0146/progress/verification.md` (a note of each VP and what was measured; the folder is gitignored)

**Interfaces:**

- Consumes: the built board (`cd /storage/development/lioneil/diskette && make build`), the scratch project of the User Testing Guide Setup, the mockup `docs/dev/in-progress/DEV-0146/progress/mockup-list/index.html`.
- Produces: the VP results in `progress/verification.md` and the Verification boxes ticked.

- [x] **Step 1: Build and serve** per the User Testing Guide Setup, in the foreground; stop the server before the task ends.
- [x] **Step 2: States.** At 1440 px, 1208 px and 390 px, in the light and the dark theme, check hover, focus, an open menu (the Type menu with the Epic item disabled, the Epic filter menu) and the New epic and New ticket modals from the card's +, the sheet's + and each group's +; read the heights of the modal's controls (34 px) and that the fixed controls keep full-contrast text and are skipped by Tab.
- [x] **Step 3: VP-1, VP-4 to VP-10 and VP-14 to VP-16** by the Walkthrough steps 3 to 17 and 19: measure the card (320 px), the column (at most 880 px) and the gap (24 px); compare each epic's counts with `$D list --json | jq '[.[]|select(.parent=="ABC-0001")]|{total:length,done:(map(select(.column=="done"))|length),points:(map(.points//0)|add)}'`; read the accessibility tree (`read_page`: the landmark, the two lists, the + buttons' names); read `document.activeElement` after each drawer close and each modal close; confirm the created epic and tickets with `$D list --json`.
- [ ] **Step 4: VP-11 is the user's.** Hand the user the list of states in Walkthrough step 18 and the two absolute paths (the mockup and the running board URL); no scripted capture is made. Tick VP-11 only after the user says there is no difference.
- [x] **Step 5: Whole-ticket suites.** `cd /storage/development/lioneil/diskette/web && npx vitest run && npm run lint && npm run lint:rules` → all pass; `git diff --stat main -- internal cmd` prints nothing.
- [x] **Step 6: Commit** each fix on its own with a Conventional Commits subject that describes the code changed; a pass with no fix commits nothing.

### Testing

- [x] **Unit** · `useNewTicketModal.test.js` (presets, fixed fields, title, disabled Epic item), `usePlanningNewTicket.test.js`, `useShortcutTable.test.js` and `useShortcutsGo.test.js` (Shift+N), `usePlanningEpics.test.js` (Done only), `usePlanningEpicsNavigation.test.js` (the list keys), `usePlanningNavigation.test.js` (focus on the epic's button).
- [x] **Feature** · `PlanningEpics.test.js` (the list, the + button, the states), `PlanningMainWindow.test.js` (the sheet, read-only, the + on the sprint and Backlog cards).
- [x] **Verification** · Spec VP-1, VP-4 to VP-10, VP-12 to VP-16 hold in the browser (tick each after its check); VP-11 is ticked by the user (use the `verification` skill). Run `npx vitest run && npm run lint && npm run lint:rules` → pass. 2026-11-17, scratch project in headless Chrome over the DevTools protocol (the extension was not connected), notes in `progress/verification.md` and `progress/rehearsal-2.md`: AC-70, AC-72 to AC-75, AC-82 to AC-84: pass (VP-15); AC-76 to AC-80, AC-83: pass (VP-16); AC-25, AC-26, AC-41, AC-49: pass (VP-14); AC-44, AC-45, AC-74, AC-85, AC-86: pass (VP-7, re-driven after the review fixes); AC-35 to AC-41: pass (VP-5); AC-50 to AC-54, AC-76, AC-78: pass (VP-8); AC-71, AC-81 and the error, loading and empty states: pass (VP-9), with a gap: the read-only viewer needs a second device (guide step 17); VP-1, VP-4, VP-6, VP-10, VP-12, VP-13: pass; VP-11 (AC-61) is the user's (guide step 18). Suites: `npx vitest run` 1332 of 1332, `npm run lint` exit 0, `npm run lint:rules` 247 pass, no Go file changed.

##### Manual *(covers VP-1, VP-4 to VP-10, VP-14, VP-15, VP-16)*

The User Testing Guide below is the manual for this phase; the agent runs every step except those it names under "Needs you".

## User Testing Guide

*Rehearsed 2026-11-17: driven once, 0 steps corrected; steps 8, 9 and 14 re-driven after the review fixes, all pass. Driven in headless Chrome over the DevTools protocol, so step 1's drag and step 16's request blocking ran too.*
*Needs you: step 17 (a second device on your network for the read-only viewer) and step 18 (the side-by-side check against `progress/mockup-list/index.html`).*

### Setup

1. Build the branch with the web: `cd /storage/development/lioneil/diskette && make build`.
2. Make and seed a scratch project (never the source repo):

        rm -rf /tmp/epics-guide && mkdir /tmp/epics-guide && cd /tmp/epics-guide && git init -q
        D=/storage/development/lioneil/diskette/diskette
        $D init --key ABC --name Epics
        $D sprint new "Alpha" --start 2026-11-02 --end 2026-11-06
        $D sprint new "Beta" --start 2026-11-09 --end 2026-11-13
        $D sprint new "Gamma" --start 2026-11-16 --end 2026-11-20
        $D new "Checkout" --type epic
        $D new "Search" --type epic
        $D new "Onboarding" --type epic
        $D new "Legacy import" --type epic
        $D move ABC-0004 done
        $D new "Cart totals" --parent ABC-0001 --points 3 --sprint SPRINT-0001
        $D new "Coupon codes" --parent ABC-0001 --points 5 --sprint SPRINT-0001
        $D move ABC-0005 done && $D move ABC-0006 done
        $D sprint start SPRINT-0001 && $D sprint complete SPRINT-0001 && $D sprint start SPRINT-0002
        $D new "Payment form with saved cards, 3-D Secure and a title long enough to wrap onto a second line" --parent ABC-0001 --points 8 --sprint SPRINT-0002 --column in-progress
        $D new "Tax rules" --parent ABC-0001 --points 2 --sprint SPRINT-0003
        $D new "Gift wrap" --parent ABC-0001 --points 1
        $D new "Index query" --parent ABC-0002 --points 3 --sprint SPRINT-0002
        $D new "Facet filters" --parent ABC-0002 --points 5
        $D new "Unrelated chore" --points 2 --sprint SPRINT-0002

3. Run `$D serve --port 7799` in the foreground (Ctrl+C stops it) and open http://127.0.0.1:7799/planning in Chrome at a window 1440 px wide.
4. Needs you (only for step 20): a second device or browser profile that reaches this machine's LAN address, with the board served as `$D serve --host 0.0.0.0 --port 7799`.

### Walkthrough *(covers VP-1, VP-4 to VP-16)*

1. US-17: open http://127.0.0.1:7799/board, open the sort menu. Expect "Planning order" and no "Manual order". Pick Priority, drag a card inside its lane. Expect the toast `Switch to Planning order to reorder`.
2. US-16: press `c`. Expect the bordered box of the Title field and of each select, and the Create button, each 34 px high (measure the box with the border, the inner input is 32); at 390 px the same. Every field is open: the Type menu lists Epic as a choice and Sprint can be changed. Press Escape.
3. US-1, US-2, US-3: back on `/planning`. Expect the groups in a column with the Epics card at its right, with the title "Epics", the badge `4` and a + button at the right edge of the header named "New epic". Expect `ABC-0001 Checkout` first with `2 of 5 tickets done, 8 of 19 points` and a progress bar at 40 percent, then `ABC-0002 Search` with `0 of 2 tickets done, 0 of 8 points`, then `ABC-0003 Onboarding` with `0 of 0 tickets done, 0 of 0 points`. Each epic is one button with no chevron and no funnel, and the card has no filter field. Expect a collapsed "Done" heading with the badge `1`.
4. US-1: measure with the console: the card is 320 px wide, the column at most 880 px, the gap 24 px. Scroll the page: the card stays under the header. Narrow the window to 1208 px of main area (a 1440 px window with the nav sidebar open): the card keeps 320 px, the column gives up the width.
5. US-6: click `ABC-0001 Checkout`. Expect the drawer for `ABC-0001` over the page; press Escape and expect focus on that epic's button in the card. Press Down to `ABC-0002 Search`, press Enter: the drawer opens for it; Escape. Press Space on `Search`: the drawer opens again; Escape.
6. US-7: open the Epic menu in the header. Expect the options `ABC-0001 Checkout`, `ABC-0002 Search`, `ABC-0003 Onboarding`, then `ABC-0004 Legacy import`. Pick `Search`: expect the Epic button's badge `1`, the Beta group `1 of 3 match` with only `Index query`, the Gamma group `0 of 1 match` and the Backlog `1 of 2 match` with only `Facet filters`, and the live region reading `2 tickets match`. The card marks nothing as picked. Press Clear: every row is back and the badge is gone. Pick `Search` again and reload: it is still picked; on a 390 px window the "Filter and sort" menu has an "Epic" row listing the epics. Clear the filter.
7. US-9: open the Done heading and reload: it stays open, and in the console `localStorage.getItem('diskette.planning.epics')` is an object keyed by the project's folder holding `done: true`. Set `localStorage.setItem('diskette.planning.epics', '{"/tmp/epics-guide":{"expanded":["ABC-0001"],"done":false}}')` and reload: the card loads with Done closed and nothing else changed. Set `localStorage.setItem('diskette.planning.epics', 'x')` and reload: the card loads with Done closed and no error.
8. US-8: narrow the main area to 900 px. Expect no card and an "Epics" button after the filter menus. Press it: a 360 px side sheet over a scrim with the title, the badge, the + button and a close button in one row, the last two 8 px apart. With the sheet open press `n`, then Shift+N, then `?`: nothing opens and focus stays in the sheet. Press Escape, then the scrim, then the close button: each closes it with focus on the button. Open it and widen to 1100 px: the sheet closes and the card shows. At 390 px the button opens a bottom sheet with a grabber, 80 percent high. Press an epic there: the sheet closes and the drawer opens; press Escape: the drawer closes and focus is on the "Epics" button.
9. US-18, US-20: on the card (1440 px), press the + named "New epic". Expect the New ticket modal titled "New epic", Type showing "Epic" and disabled with its text at full contrast, Sprint showing "No sprint" and disabled, and Tab skipping both. Type the title `Reporting` and press Create: expect the drawer for the new epic (`ABC-0013`) and `Reporting` in the card with the badge `5`. Press Escape: the drawer closes and focus is on `Reporting`'s button in the card. Open the 900 px sheet and press its +: expect the sheet to close and the same modal to open; press Escape and expect focus on the "Epics" button.
10. US-18: click an empty part of the page and press Shift+N: the "New epic" modal opens; press Escape. Click the page's search field and type `N` with Shift: the letter is typed and no modal opens. Open the Epic menu and press Shift+N: nothing opens. Press `n` alone: the Plan a sprint dialog opens; press Escape. Press `?`: the Keyboard shortcuts modal lists "New epic" with Shift N in "On the Planning page".
11. US-19, US-20: at 1440 px, find the Beta (active) card's header. Expect a + after the Complete sprint button and before the more button, named "New ticket in Beta" (hover shows "New ticket"). Press it: the modal titled "New ticket" with Sprint showing "Beta" and disabled; open the Type menu: the Epic item is disabled. Type `Guide ticket` and press Create: the drawer opens for it; press Escape; `Guide ticket` is in Beta's rows. Gamma (planned) has the same + named "New ticket in Gamma". Open "Closed sprints": Alpha has no +. At 390 px Beta's Complete sprint button is in the card's body and the + is still in the header.
12. US-19: the Backlog card's header has a + named "New ticket in the Backlog". Press it: the modal titled "New ticket" with Sprint "No sprint" disabled and the Epic item of Type disabled. Type `Guide backlog ticket`, press Create: the drawer opens; press Escape; the ticket is in the Backlog's rows.
13. US-20: on `/board` press `c` and use a lane's + : the modal is titled "New ticket" and every field is open, including the Epic choice in Type and the Sprint field.
14. US-10: using only the keyboard from the page's search (press `/`): Tab through the toolbar, the sprint groups, their + buttons and their rows until focus reaches the card's "New epic" button, then Tab once more to land on the first epic (the open list is one Tab stop), then Down, Up, End, Home (they stop at the ends and never enter the Done list); Enter opens the drawer; Escape returns focus to that epic; Tab goes on to the Done heading; if it is closed press Enter to open it; Tab once more lands on the first done epic (the done list is its own Tab stop), where Up and Down stay in the done list; Tab again leaves the card.
15. US-11: read the accessibility tree: the card is a landmark named "Epics", its epics are a list named "Epics" (the done ones a list named "Done epics"), the progress bars are absent, and the + buttons are named "New epic", "New ticket in Beta" and "New ticket in the Backlog". Contrast and focus rings hold in the dark theme.
16. US-12: stopping the server makes the browser show its own error page, so block the API instead: in DevTools (F12) open Network, right-click any request, choose Block request URL and add `*/api/*`, then reload. Expect the card to show "Cannot load the sprints." with Retry, with no count and no + button (the page shows its own error and an offline banner too). Remove the block (Network, the Request blocking panel) and press the card's Retry: the card loads its epics. Set the throttle to Slow 3G (or a custom profile with 5 s of latency) and reload: the card shows its header with no count and no + and the placeholders until the data arrives. In a scratch project with no epic the card reads "No epics yet." and shows the + button.
17. US-14: on the second device open the board as a viewer (Setup step 4): the card lists the epics and an epic opens the drawer, and no + button shows on the card, on any sprint card or on the Backlog card; Shift+N does nothing. *Needs you.*
18. US-15: compare the card, the sheets, the New epic and New ticket modals and the group + buttons with the mockup `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0146/progress/mockup-list/index.html` at 1440, 1208, 900 and 390 px in light and dark, in the states default, done epics open, sheet, modal, sprint modal, read-only, empty and loading, with hover, focus and an open menu. *Needs you.*
19. US-13: in a second terminal run `$D edit ABC-0008 --parent ABC-0002`, `$D move ABC-0009 done`, `$D edit ABC-0011 --points 13`, `$D new "Billing" --type epic`. Expect, without a reload, `Checkout` to read `3 of 4 tickets done, 9 of 17 points`, `Search` to read `0 of 3 tickets done, 0 of 18 points`, the badge to read `6` and `Billing` to join the list.

### Cleanup

1. Stop the server with Ctrl+C and run `rm -rf /tmp/epics-guide`.
