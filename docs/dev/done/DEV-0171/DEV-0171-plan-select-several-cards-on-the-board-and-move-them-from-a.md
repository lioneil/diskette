# Select several cards on the board and move them from a floating toolbar

**Goal:** A writer on the board selects several cards (Ctrl, Command and Shift click, the keyboard, the card menu and, at phone widths, a tap) and moves them to a lane in one action from a floating selection bar or the card menu, with one summary toast, a reason for each refusal and the selection kept.

**Architecture:** The generic parts that DEV-0088 made for the Planning page (`useMultiSelect`, `SelectionBar`, `SelectionBarMenu`, `SelectionBarAction`, `useToolbarNavigation`) are reused as they are. The two parts of `usePlanningBatch.js` that hold nothing of the Planning page (the busy state and the refusal sentence) move into a shared `useBatch.js`. The board composes them: `useBoardSelection` is the one selection over the shown cards, `useCardSelect` and `useBoardSelectionKeys` turn clicks and keys into selection changes, `useBoardBatchMoves` writes a batch as one move per card in board order, and `BoardSelectionBar` and the card menu start the batch. The server, the API, the CLI and MCP do not change.

**Tech stack:** Vue 3 `<script setup>`, Vitest with happy-dom (`npm --prefix web test`), ESLint with the local rules, Stylelint, Prettier, cspell and vue-tsc (`npm --prefix web run lint`), the Gesso tokens in `web/src/styles/imago-tokens.css`.

**Spec:** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0171/DEV-0171-spec-select-several-cards-on-the-board-and-move-them-from-a.md`. **Mockup (approved 2026-12-10, `--accent-soft` tint, Select in the card menu at every width):** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0171/mockup/index.html`, with its styles in `mockup/styles/mockup.css` and its logic in `mockup/mockup.js`. The mockup is the visual bar for every visible change below.

**Branch:** `feature/DEV-0171-select-cards-on-the-board` already exists and holds the spec commit. Implementers commit on it.

## Resolved questions

Each item names a code fact that differs from the spec, or a detail the spec leaves open, and the choice the plan takes.

1. **`IconSquareCheck.vue` exists.** The spec says `web/src/components/icons/` has no `IconSquareCheck.vue` and asks for one. `web/src/components/icons/IconSquareCheck.vue` is the Lucide `square-check` in the repo's format (its first line is the source comment) and `TypeGlyph.vue` imports it for the task type. Plan: the card menu imports it, and no icon file is created.
2. **Three small helpers the spec does not list.** `useBoardFocus.js` takes `focusCard` and `focusToggle` out of `useTicketContextMenu.js` (lines 157 to 175) so the batch and the single-card move share one copy. `useBoardTargets.js` builds the Move to lane items once for the bar and the card menu, as `usePlanningTargets.js` does for Planning. `useBoardSelectionBar.js` holds the bar's count line and pick handler, as `usePlanningSelectionBar.js` does, so `BoardSelectionBar.vue` only wires. All three are the "generic part, board composition" split the spec already approved.
3. **The batch frame is the board's own.** The spec's `useBatch` exports `progress`, `isBusy`, `advance` and `reasons`. The frame that takes the selection, holds the live reloads, reports and restores focus is `run` inside `usePlanningBatch.js` and reads Planning state (`usePlanningSelection`, `groupOf`), so it stays there. `useBoardBatchMoves` writes its own small frame over the shared state.
4. **The menu of a selection is named for it.** A "3 tickets" heading is a menu item (`{ heading: true, label }`, drawn by `DropMenu.vue` at the `row.raw.heading` branch), so `items(code)` in `useTicketContextMenu.js` returns it. The menu's `aria-label` read "Actions for DEV-0042" for the card it opened on; the spec's AC-11 was amended at planning so the menu of a selection is named "Actions for 3 tickets", which `useTicketContextMenu` gives as `menuLabel(code)` and `TicketContextMenu.vue` binds.
5. **Existing assertions that the shared Selection group flips.** `web/tests/useShortcutTable.test.js` (the cases at "leaves out the sprint rows while sprints are off", "keeps every row with sprints on or no second argument", "lists the Selection group for a writer with sprints, and for no one else" and the `findRow('planning-selection', ...)` calls) and `web/tests/ShortcutsModal.test.js` ("lists the Selection group for a writer while sprints are on and not while they are off") assert the old behavior. Task 8 updates them. `web/tests/useTicketContextMenu.test.js` asserts exact key lists for a writer's menu; Task 7 adds `select` after `open` in them.
6. **The long press binding.** `KanbanCard.vue` binds the long press that opens the card menu (lines 47, 66 to 73). `useCardSelect` takes the press callback as its second argument, builds the same `useLongPress` and returns its handlers as `pressAttrs`, so the card's click capture is one handler that first lets the long press swallow its own click and then applies the selection rules.

## Global constraints

- Commits are Conventional Commits subjects only, with no trailer and no attribution of any kind, and name no ticket code, phase, task, criterion or docs path in source, tests, comments or commit messages.
- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` (including `icons.md`) before writing code; `docs/wiki/coding/` is an installed copy and is never edited. Every implementation and review brief includes `docs/wiki/work/review-checklist.md` verbatim, and the lessons of `docs/wiki/work/retro-lessons.md` under Briefs and premises, Tests and Testing guides.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"`; `makeLayoutProps` defaults `gap` to `default` (12 px). This plan adds none.
- Never add a class, a lint suppression or a rule exception only to make lint pass; use the primitive's prop or fix the markup.
- Before adding a component or a class, search its kebab-case name in `web/src`. Searched on 2026-12-10 with no hit: `kanban-card-open`, `board-selection-bar`, `data-board-search`.
- A prop a factory in `web/src/props/` declares comes from that factory, with no exception. This plan adds no prop: `BoardSelectionBar` takes none and `KanbanCard` keeps its `ticket` prop.
- Every `defineProps` key has a JSDoc comment, every `defineEmits` a call-signature `@type`, every composable and helper `@param` and `@returns`. A composable reads a ref or getter input with `toValue()`. A listener or timer is released in `onScopeDispose`.
- When a shared default or signature changes, every caller that spelled out the old value or relied on it is updated and checked. This plan changes: the `move` signature in `useTicketWrites.js` (callers `useTicketContextMenu.js`, `useFieldSave.js` twice, `useLaneSortable.js`, `useCardMoveKeys.js`; none passes a sixth argument, so none changes), the Selection group's `scope` (one caller, `usePlanningSelectionKeys.js`), the `kanban-card-selected` class (only `KanbanCard.vue` uses it) and the `usePlanningBatch` internals (its return keeps every name).
- No em dash or en dash in code, comments, strings or commit messages. US spelling. No negative parallelism in comments or strings.
- Visible changes approved (the mockup): the `--accent-soft` fill on a selected card and a stronger tint while hovered or while its menu is open; the open card keeps its accent border and ring when it is also selected; the floating bar with the count line, Move to, a vertical separator and an icon-only Clear selection, icon-only while the labeled bar would not fit the window; a Select or Deselect item after Open in the card menu at every width; a card menu titled "3 tickets" with only Move to; the Selection group of the Keyboard shortcuts modal listed with sprints on or off. Any other visible difference is a regression to fix. An unselected card's accessible name does not change.
- User-visible strings, exactly: "Selected tickets", "3 selected · 8 points", "1 selected · 1 point", "Moving 2 of 3", "Move to", "Clear selection", "Select", "Deselect", "3 tickets", "Move 3 tickets to", "Moved 3 tickets to Done", "Moved 1 ticket to Done", "DEV-0042 is already in Done", "Those tickets are already in Done", "Moved 2 of 3 tickets. INK-0007 follows its tickets.", "Moved 2 of 3 tickets. DEV-0042 changed elsewhere.", "Could not move the tickets.", "DEV-0042 selected, 3 selected", "DEV-0042 deselected, 2 selected", "5 selected", "Selection cleared", "Toggle the focused ticket", "Extend the selection", "Select the lane's or the group's tickets", "Select the lane's tickets", "Clear the selection".
- The selection is never stored: no `PREFERENCES` key, no `localStorage` write. A reload starts empty.
- Before hand-off, check each UI task in a real browser at 1440 and 390 px in both themes: hover, focus, an open menu and the dark theme. A change that adds a shortcut, an overlay or a focus move also checks the key pressed while the ticket drawer, a modal or a menu is open, where focus goes when the overlay closes, and Tab out of the bar. happy-dom lays nothing out, so a CSS rule with no effect passes the unit suite.
- Any server runs in the foreground and is stopped before the agent finishes. No server is left running.
- The plan's code is untested until its task's test runs. A wrong snippet is fixed by the task's implementer against the real file.
- Phase boundary suites, run from `/storage/development/lioneil/diskette/web`: `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build`, each with no warning and no failure. No Go file changes, so `go test ./...` does not run.

## Code grounding

- Create: `web/src/composables/useBatch.js`: the busy state, the progress count and the refusal sentence that a Planning batch and a board batch share.
  - Reuse: the module-level `progress` and `isBusy` (lines 15 to 20), `sentence` (lines 41 to 44), `reasons` (lines 135 to 141) and `advance` (lines 107 to 109) of `web/src/composables/usePlanningBatch.js`, moved as they are; no new rule.
  - Composable state: module-level `progress` and `isBusy`, as `usePlanningBatch.js` holds them today, so one batch runs at a time across both pages.
  - Events and docs: `@param` and `@returns` on the export.
  - Shared defaults: `usePlanningBatch` still returns `progress`, `isBusy`, `advance` and `reasons`, so `usePlanningBatchMoves.js`, `usePlanningBatchEdits.js`, `usePlanningRowMenuItems.js` and `usePlanningSelectionBar.js` change nothing.
  - Tests: none added; the Planning suites that read the shared state (`usePlanningBatchMoves.test.js`, `usePlanningBatchEdits.test.js`, `usePlanningRowMenu.test.js`, `PlanningSelectionBar.test.js`) pass unchanged. Peripheral (a move of code).
  - Layers: web only.
- Modify: `web/src/composables/usePlanningBatch.js` (`LIST`, `progress`, `isBusy`, `sentence`, `advance`, `reasons`): import them from `useBatch`; drop the now unused `computed` and `ref` imports.
- Create: `web/src/composables/useBoardSelection.js`: the board's one selection over the cards the board shows.
  - Reuse: `useMultiSelect` (the generic rules, DEV-0088) over `useBoardView().viewColumns` and `collapsed`; `usePlanningSelection.js` (`wire`, `usePlanningSelection`) is the shape mirrored, including `clearOnLeave`; `useAnnounce`, `useFormat().count`, `useMeta().canWrite`. No existing composable orders cards across lanes, so a new one is needed.
  - Composable state: one module-level instance made once in a detached `effectScope(true)`, as `usePlanningSelection.js` and `useBoardView.js` make theirs; cleared with no announcement when the board page unmounts (`onScopeDispose` of the caller, through `clearOnLeave`).
  - Storage: none.
  - Events and docs: `@param` and `@returns`.
  - Tests: none, as the spec says; `useBoardBatchMoves.test.js` selects through it. Core.
  - Layers: web only.
- Create: `web/src/composables/useCardSelect.js`: a card's click, mousedown and long press handlers.
  - Reuse: `usePlanningRowSelect.js` (`onClick`, `onMousedown`, `pressAttrs`) for the rules; `useLongPress` bound as `KanbanCard.vue` binds it today (lines 47 and 66 to 73); `useBoardSelection`; `useBoardBatchMoves().isBusy`.
  - Composable state: per card, no module state; `useLongPress` releases its timers in its own `onScopeDispose`.
  - Events and docs: `@param` and `@returns`.
  - Tests: none (spec); covered by the User Testing Guide. Core.
  - Layers: web only.
- Create: `web/src/composables/useBoardFocus.js`: `focusCard(code)` and `focusToggle(column)`.
  - Reuse: `focusCard` and `focusToggle` in `useTicketContextMenu.js` (lines 157 to 175) and `cardSelector` (line 34), moved verbatim.
  - Shared defaults: `useTicketContextMenu.js` is the only caller today and imports them from here.
  - Tests: none; the existing `useTicketContextMenu.test.js` move cases run unchanged. Peripheral (a move of code).
  - Layers: web only.
- Create: `web/src/composables/useBoardTargets.js`: the Move to lane items and the lookup of a picked key.
  - Reuse: `usePlanningTargets.js` (`targets`, `groupFor`) for the shape; `useFieldMenus().laneItems` and `radio` for the rows the card menu already builds (`useTicketContextMenu.js` lines 107 to 116); `useBoardView().viewColumns` and `collapsed` for the lanes shown.
  - Tests: none; covered by `useBoardBatchMoves.test.js` (the keys it receives) and the User Testing Guide. Peripheral.
  - Layers: web only.
- Create: `web/src/composables/useBoardBatchMoves.js`: Move to for the selection, with progress, one summary toast and the focus rule.
  - Reuse: `usePlanningBatchMoves.js` (`moveTo`, `summary`, the stay-in-place rule) and `usePlanningBatch.js` (`run`) for the frame; `useTicketWrites().move`; `useLiveUpdates().hold` and `release`; `useBatch`; `useBoardFocus`; `useBoard().columnTitle`. The Planning frame cannot be reused because it reads Planning state.
  - Composable state: none of its own; `progress` and `isBusy` come from `useBatch`.
  - Events and docs: `@param` and `@returns`.
  - Tests: new `web/tests/useBoardBatchMoves.test.js`, seeded as `usePlanningBatchMoves.test.js` seeds. Core.
  - Layers: web only. The server already does the job per ticket: `move` in `internal/httpserver/writes.go` takes one code, and `diskette move CODE COLUMN` (`internal/cli/move.go`) moves one ticket.
- Modify: `web/src/composables/useTicketWrites.js` (`move`, line 302): a sixth argument `{ isSilent }`, written as `archive` and `remove` take theirs.
  - Shared defaults: the callers are `useTicketContextMenu.js`, `useFieldSave.js` (twice), `useLaneSortable.js` and `useCardMoveKeys.js`; none passes a sixth argument, so none changes.
  - Tests: covered by `useBoardBatchMoves.test.js`; the existing `useTicketWrites.test.js` lane-move cases run unchanged. Core.
- Create: `web/src/components/board/BoardSelectionBar.vue`: the board's floating bar.
  - Props: none; it reads the selection and the batch from `useBoardSelectionBar`.
  - Reuse: `PlanningSelectionBar.vue`, `SelectionBar.vue`, `SelectionBarMenu.vue`, `SelectionBarAction.vue`, `Divider.vue` (`vertical`).
  - Tier and composition: container in `components/board/`; one `SelectionBar` with one `SelectionBarMenu`, one `Divider` and one `SelectionBarAction`; no native element.
  - Classes: none.
  - Icons: `IconColumns3` and `IconX`, both in `web/src/components/icons/`.
  - Tests: none (spec); covered by the User Testing Guide. Peripheral.
  - Layers: web only.
- Create: `web/src/composables/useBoardSelectionBar.js`: the bar's count line, Move to items and pick handler.
  - Reuse: `usePlanningSelectionBar.js` (`countText`, `onPickTarget`).
  - Tests: none; peripheral.
- Modify: `web/src/components/board/KanbanBoard.vue` (script, and the columns `Flex`): places `BoardSelectionBar`, binds `useBoardSelectionKeys` and calls `useBoardSelection({ clearOnLeave: true })`.
  - Tier and composition: no native element added.
  - Tests: none; peripheral.
- Modify: `web/src/components/board/KanbanCard.vue` (script, the `Sheet` bindings, the scoped styles): binds `useCardSelect`, renames the open-card class, adds the selected tint and the hidden "selected".
  - Classes: `kanban-card-open` (the old `kanban-card-selected` rule, renamed) and `kanban-card-selected` (the new selection fill), searched with no hit for the first and one existing use for the second, which the rename frees.
  - Reuse: `VisuallyHidden` as the card already uses it (lines 111 to 112); `planning-row-selected` in `PlanningRow.vue` for the fill.
  - Tests: extends `web/tests/KanbanCard.test.js` only if the new composable import breaks its mounting; peripheral.
- Create: `web/src/composables/useBoardSelectionKeys.js`: X, Shift with Up or Down and Mod+A on a focused card, and the capture-phase Escape.
  - Reuse: `usePlanningSelectionKeys.js` (`onKeydown`, `isFieldKey`, `onEscape`) for the shape and guards; `useShortcutTable().findRow` and `isTyping`; `useOverlay().isAnyOpen`; `useBoardScroll.js` (`onKeydown`, line 83) for the card and lane lookups.
  - Composable state: the window listener is added in `onMounted` and removed in `onScopeDispose`.
  - Tests: none (spec); covered by the User Testing Guide. Core.
  - Layers: web only.
- Modify: `web/src/composables/useShortcutTable.js` (`GROUPS`, the Selection group at lines 61 to 77): scope `selection`, no group-level `sprint`, the new Mod+A label with `offLabel`, the Esc row's comment.
  - Shared defaults: the one caller of the old scope string is `usePlanningSelectionKeys.js` line 38.
  - Tests: extends `web/tests/useShortcutTable.test.js` and `web/tests/ShortcutsModal.test.js`. Core.
- Modify: `web/src/composables/usePlanningSelectionKeys.js` (`onKeydown`, line 38): `findRow('selection', e)`.
- Modify: `web/src/components/board/BoardToolbar.vue` (the `SearchHeader`, line 26): a `data-board-search` attribute, as `PlanningHeader.vue` line 48 sets `data-planning-search`.
- Modify: `web/src/composables/useTicketContextMenu.js` (`items`, `pick`, the imports, the JSDoc): Select and Deselect, and the menu of a selection.
  - Reuse: `usePlanningRowMenuItems.js` (`isBatch`, `batchItems`, `pick`) for the shape; the existing `IconSquareCheck.vue` (`web/src/components/icons/IconSquareCheck.vue`, the Lucide `square-check`, already imported by `TypeGlyph.vue`); `useBoardTargets`; `useBoardBatchMoves().moveTo`.
  - Shared defaults: `KanbanCard.vue` calls `menuFor` and `isOpenFor`, which are unchanged.
- Modify: `web/src/components/ticket/TicketContextMenu.vue` (the `DropMenu` `aria-label`): binds `menuLabel(current)` from `useTicketContextMenu`, so the menu of a selection is named "Actions for 3 tickets".
  - Tests: `web/tests/TicketContextMenu.test.js` passes; covered by the User Testing Guide, "The card menu" step 4. Peripheral.
  - Tests: updates the key lists in `web/tests/useTicketContextMenu.test.js`. Core.
- Test: `web/tests/useBoardBatchMoves.test.js`: write order, the skip, a refusal, every refusal, the held reloads, the collapsed-lane drop and the fold-button focus.
- Layers: web only. The server, the API, the CLI and the MCP tools do not change: every move is one `POST /api/v1/tickets/{code}/move` that `move` in `internal/httpserver/writes.go` already serves, and `diskette move` and the MCP move tool keep moving one ticket at a time.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3 | VP-1 | Task 2, Task 3, User Testing Guide "Selecting with the mouse" |
| US-2 | AC-4, AC-5, AC-6, AC-10, AC-28 | VP-1, VP-3 | Task 3, Task 6, User Testing Guide "Selecting with the mouse" steps 3 to 14 |
| US-3 | AC-6, AC-7, AC-8, AC-9, AC-10, AC-21 | VP-3 | Task 4, Task 5, Task 6, `web/tests/useBoardBatchMoves.test.js` |
| US-4 | AC-11, AC-12 | VP-4 | Task 7, User Testing Guide "The card menu" |
| US-5 | AC-6, AC-13, AC-14, AC-15, AC-16, AC-27 | VP-2, VP-3 | Task 6, Task 9, User Testing Guide "Selecting with the keyboard" |
| US-6 | AC-17, AC-18 | VP-1, VP-4 | Task 3, Task 7, User Testing Guide "On a phone width" |
| US-7 | AC-19, AC-20 | VP-5 | Task 5, `web/tests/useBoardBatchMoves.test.js`, User Testing Guide "A refused move" |
| US-8 | AC-16, AC-21, AC-22, AC-23, AC-27 | VP-2, VP-3, VP-5 | Task 2, Task 5, Task 9, User Testing Guide "Live changes and clearing" |
| US-9 | AC-4, AC-24 | VP-1, VP-6 | Task 2, Task 3, Task 5, User Testing Guide "Announcements" |
| US-10 | AC-25 | VP-6 | Task 2, Task 3, Task 6, Task 7, Task 9, User Testing Guide "A reader" |
| US-11 | AC-26 | VP-2 | Task 8, `web/tests/useShortcutTable.test.js`, `web/tests/ShortcutsModal.test.js` |

US-12 is a sibling story (DEV-0172) and gets no row.

---

## Phase 1: Shared batch state, the selection and the pointer

`useBatch` is shared, the board gets its one selection, and a card takes Ctrl, Command and Shift click, a tap at phone widths and the tint. It ships alone: a writer can select cards with the pointer and read the announcements, and no bar or move exists yet. It is testable on its own because the Planning suites cover the move into `useBatch` and the selection shows on the cards.

### Task 1: useBatch

**Kind:** peripheral (a move of code that exists; no new rule)
**Breaking cases:** N/A: a move of existing code. The Planning batch suites, which read `progress`, `isBusy` and `reasons`, are the proof, and they pass unchanged.

**Files:**

- Create: `web/src/composables/useBatch.js`
- Modify: `web/src/composables/usePlanningBatch.js`

**Interfaces:**

- Consumes: nothing.
- Produces: `useBatch() => { progress: Ref<{ done: number, total: number, verb: string } | null>, isBusy: ComputedRef<boolean>, advance(done: number, total: number): void, reasons(outcome: { refused: { code: string, conflict?: boolean, message?: string }[] }): string }`. `usePlanningBatch()` still returns `progress`, `isBusy`, `run`, `advance`, `write`, `reasons`, `restoreFocus`, `cardOf`, `rowSelector` and `chevronSelector`, the first, fourth and sixth of them now read from `useBatch`.

- [x] **Step 1: Implement.** In `useBatch.js`, move from `usePlanningBatch.js` the `LIST` formatter, the module-level `progress` ref and `isBusy` computed with their comment, the `sentence` helper, the `advance` body and the `reasons` body, unchanged. `useBatch` returns the four names with a JSDoc `@returns` that describes each. In `usePlanningBatch.js` replace those definitions with `const { progress, isBusy, advance, reasons } = useBatch();` inside `usePlanningBatch` and drop the `computed` and `ref` imports that nothing else uses (`nextTick` stays). Its return object keeps every name.
- [x] **Step 2: Run the Planning suites**, which must pass with no edit to a test:

  ```
  npm --prefix web test -- tests/usePlanningBatchMoves.test.js tests/usePlanningBatchEdits.test.js tests/usePlanningRowMenu.test.js tests/PlanningSelectionBar.test.js
  ```

- [x] **Step 3: Commit:** `refactor(web): share the batch state and refusal sentence`.

### Task 2: useBoardSelection

**Kind:** core (the order every selection rule reads, and the count line). The spec adds no unit test for it; `useBoardBatchMoves.test.js` selects through it across lanes and a collapsed lane.
**Breaking cases:** a card in a collapsed lane, a hidden lane or a Done card older than the recent window is not selectable and leaves the selection when it stops being shown (targets an order built from every ticket); a viewer's `toggle` selects nothing (targets a missing write check); the points of a selected card with no `points` count as 0 (targets `NaN` in the count line).

**Files:**

- Create: `web/src/composables/useBoardSelection.js`

**Interfaces:**

- Consumes: `useBoardView() => { viewColumns: ComputedRef<{ name: string, tickets: Ticket[] }[]>, collapsed: Set<string> }`; `useMultiSelect(order: MaybeRefOrGetter<string[]>) => { selected, isSelected(code), toggle(code), extendTo(code), selectMany(codes), clear(), count }`; `useMeta().canWrite`; `useBoard().tickets`; `useFormat().count(n, noun)`; `useAnnounce().announce(text)`.
- Produces: `useBoardSelection({ clearOnLeave?: boolean }) => { selected: ComputedRef<string[]>, count: ComputedRef<number>, text: ComputedRef<string>, canSelect: ComputedRef<boolean>, isSelected(code): boolean, toggle(code): void, extendTo(code): void, selectLane(column: string): void, clear(): void, points: ComputedRef<number> }`.

- [x] **Step 1: Implement** in `web/src/composables/useBoardSelection.js`, shaped as `usePlanningSelection.js` (module-level `scope` and `state`, `wire` run once in `effectScope(true)`). The order is the one decision a description gets wrong, so it is written out:

  ```js
  const wire = () => {
    const { viewColumns, collapsed } = useBoardView();
    const { canWrite } = useMeta();
    state = useMultiSelect(() =>
      canWrite.value
        ? viewColumns.value.filter((c) => !collapsed.has(c.name)).flatMap((c) => c.tickets.map((t) => t.code))
        : [],
    );
    // points: sum of `points ?? 0` over the `useBoard().tickets` whose code is selected
    // text: `${state.count.value} selected · ${phrase(points.value, 'point')}`, with phrase = useFormat().count
  };
  ```

  The wrappers announce through `useAnnounce`: `toggle(code)` says `${code} selected, ${count} selected` or `${code} deselected, ${count} selected` when the state changed and nothing when it did not (a code outside the order); `extendTo(code)` and `selectLane(column)` say `${count} selected`; `clear()` says "Selection cleared" only when something was selected. `selectLane` calls `selectMany` with the codes of `viewColumns.value.find((c) => c.name === column)?.tickets`, or none. With `clearOnLeave`, `onScopeDispose(state.clear)` clears with no announcement. JSDoc `@param` and `@returns` as `usePlanningSelection.js` writes them.
- [x] **Step 2: Run the JavaScript lint** so a type or format slip shows now:

  ```
  npm --prefix web run lint:js
  ```

- [x] **Step 3: Commit:** `feat(web): add the board selection`.

### Task 3: useCardSelect and the card

**Kind:** core (the click rules and the viewer guard). The spec adds no unit test; the User Testing Guide covers each rule.
**Breaking cases:** a Ctrl or Command click on a card toggles it and opens neither the ticket nor a new tab (targets a handler that runs after the router link navigates); a Shift click extends from the last toggled card across lanes and starts no text range (targets an empty-anchor range and a Shift mousedown); at 760 px and below a plain tap toggles only while a card is selected, and a tap with nothing selected opens the ticket (targets a tap rule that fires with an empty selection); a viewer's Ctrl click does what the browser does with a link (targets handlers bound for everyone); a click while a batch runs changes nothing (targets a selection edited mid-write).

**Files:**

- Create: `web/src/composables/useCardSelect.js`
- Modify: `web/src/components/board/KanbanCard.vue`

**Interfaces:**

- Consumes: `useBoardSelection() => { isSelected(code), count, canSelect, toggle(code), extendTo(code) }` (Task 2); `useLongPress(onPress: (point: { x: number, y: number }) => void)` handlers `onPointerdown`, `onPointermove`, `onPointerup`, `onPointercancel`, `onTouchend`, `onClickCapture`, `onContextmenuCapture`; `useBatch().isBusy` (Task 1).
- Produces: `useCardSelect(code: MaybeRefOrGetter<string>, onPress: (point: { x: number, y: number }) => void) => { isSelected: ComputedRef<boolean>, isSelecting: ComputedRef<boolean>, isBusy: ComputedRef<boolean>, onMousedown(e: MouseEvent): void, pressAttrs: Record<string, (e: Event) => void> }`. `pressAttrs` holds the seven long press handlers, with `onClickCapture` replaced by the combined handler below.

- [x] **Step 1: Implement `useCardSelect`.** `onPress` is what a long press does, which the card passes as "open this card's menu at the point". `pressAttrs` is `useLongPress(onPress)` with its `onClickCapture` replaced. The click rule is the part to get right. It runs in the capture phase because `RouterLink` navigates in its own bubble handler and checks `defaultPrevented` first, so a handler that runs after it cannot stop the navigation:

  ```js
  const PHONE = '(max-width: 760px)';

  // Runs first so a click that ends a long press is swallowed before the selection sees it.
  const onClickCapture = (e) => {
    longPress.onClickCapture(e);
    if (e.defaultPrevented || !canSelect.value) return;
    const isModified = e.ctrlKey || e.metaKey || e.shiftKey;
    const isTap = !isModified && count.value > 0 && window.matchMedia(PHONE).matches;
    if (!isModified && !isTap) return;
    e.preventDefault();
    if (isBusy.value) return;
    if (e.shiftKey) extendTo(toValue(code));
    else toggle(toValue(code));
  };
  ```

  A plain click on a desktop with nothing selected, and every click of a viewer, return before `preventDefault`, so the router link opens the ticket and a modified click on a viewer's link does what the browser does. `onMousedown(e)` calls `e.preventDefault()` when `e.shiftKey && canSelect.value`, so no text range starts. `isSelected` is `computed(() => isSelected(toValue(code)))` and `isSelecting` is `computed(() => count.value > 0)`. The long press stays in force for a viewer, whose menu offers Open and the two copies. JSDoc `@param` and `@returns`.
- [x] **Step 2: Wire `KanbanCard.vue`.** Replace the `useLongPress` call (line 47) with `useCardSelect(() => props.ticket.code, (point) => menuFor(props.ticket.code).show(element.value, element.value, point))` and `v-bind="select.pressAttrs"` in place of the seven handler bindings (lines 66 to 73); keep `@contextmenu="onContextmenu"` and `@keydown="onKeydown"`, and add `@mousedown="select.onMousedown"`. Rename the `selected` computed (line 49) to `isOpen` and its class `kanban-card-selected` to `kanban-card-open` in the class list and in the rule at line 157, so "selected" means the selection. Add `kanban-card-selected: select.isSelected.value` to the class list. Add `<VisuallyHidden v-if="select.isSelected.value">selected</VisuallyHidden>` as the last child of the card's column `Flex`, so the card's name ends in "selected". The card has no `aria-selected` (it is not allowed on a link inside a list item) and stays one Tab stop.
- [x] **Step 3: Style** in the scoped block, after the `.kanban-card.kanban-card-open` rule. Values are the mockup's `.kanban-card.is-selected` rules; the doubled class outranks `Sheet`'s own background:

  ```css
  .kanban-card.kanban-card-selected {
    background: var(--accent-soft);
  }
  .kanban-card.kanban-card-selected:hover,
  .kanban-card.kanban-card-selected.kanban-card-menu-open {
    background: color-mix(in srgb, var(--accent) 14%, var(--accent-soft));
  }
  ```

  A card that is both open and selected shows this fill with the open card's accent border and ring, which the `kanban-card-open` rule keeps.
- [x] **Step 4: Run the card and board tests** and the JavaScript lint (`npm --prefix web run lint:js`); fix the mount in `web/tests/KanbanCard.test.js` only if the added composable import breaks it (its `mount` loads modules fresh and sets `useMeta().meta`, so `useBoardSelection` and `useBoardView` load there):

  ```
  npm --prefix web test -- tests/KanbanCard.test.js tests/KanbanColumn.test.js tests/useBoardScroll.test.js
  ```

- [x] **Step 5: Check in a real browser** (run this phase's Manual below in the browser: it builds the binary, seeds `/tmp/select-cards-demo` and serves it on port 8791 in the foreground, and the server is stopped after): at 1440 and 390 px in both themes, the fill shows under hover and while the card's menu is open, an open and selected card keeps its accent border and ring, the Shift press starts no text range, and the cards keep their one Tab stop each.
- [x] **Step 6: Commit:** `feat(web): select cards with a modified click or a tap`.

### Testing

- [x] **Unit** · N/A: the spec adds no unit test for the selection or the click rules; the Planning suites that read the shared batch state (`usePlanningBatchMoves.test.js`, `usePlanningBatchEdits.test.js`, `usePlanningRowMenu.test.js`, `PlanningSelectionBar.test.js`) pass unchanged.
- [x] **Feature** · `web/tests/KanbanCard.test.js` and `web/tests/KanbanColumn.test.js` pass; at the phase boundary run, from `/storage/development/lioneil/diskette/web`, `npm run lint && npm run lint:rules && npm test && npm run build` with no warning and no failure.
- [x] **Verification** · Spec VP-1, tick only after Verified when holds (use the `verification` skill). 2026-12-10: suites green (238 files, 2735 tests; lint, rules and build exit 0); Manual driven in headless Chrome at 1440 and 390 px, light and dark. AC-1: pass (VP-1). AC-2: pass (VP-1). AC-3: pass (VP-1). AC-4: pass (VP-1). AC-18: pass for the tap (VP-1); the long press is unchanged code that headless Chrome cannot raise, so it stays a User Testing Guide step for the user.

##### Manual *(covers VP-1)*

1. Rebuild the binary and seed the demo project. Run in `/storage/development/lioneil/diskette`:

   ```
   make build
   ```

   Then run in any folder (the cards: Backlog `SEL-0002` 3 points and `SEL-0003` 5; Todo `SEL-0004` 2, `SEL-0005` 8, `SEL-0006` 3, `SEL-0007` 1 and `SEL-0012` 4; In Progress `SEL-0008` 5 and `SEL-0009` 2; Review `SEL-0010` 3; Done `SEL-0011` 4; the hidden epic `SEL-0001` has `SEL-0004` and `SEL-0005` as its tickets):

   ```
   D=/storage/development/lioneil/diskette/diskette
   mkdir /tmp/select-cards-demo
   cd /tmp/select-cards-demo
   git init -q
   $D init --key SEL --name Select
   $D new "Selection epic" --type epic --column todo
   $D new "Backlog three points" --points 3
   $D new "Backlog five points" --points 5
   $D new "Todo two points" --points 2 --column todo --parent SEL-0001
   $D new "Todo eight points" --points 8 --column todo --parent SEL-0001
   $D new "Todo three points" --points 3 --column todo
   $D new "Todo one point" --points 1 --column todo
   $D new "Progress five points" --points 5 --column in-progress
   $D new "Progress two points" --points 2 --column in-progress
   $D new "Review three points" --points 3 --column review
   $D new "Done four points" --points 4 --column done
   $D new "Todo four points" --points 4 --column todo
   ```

2. Serve it in the foreground in a second terminal (stop it with Ctrl+C at the end). Run in `/tmp/select-cards-demo`:

   ```
   /storage/development/lioneil/diskette/diskette serve --port 8791
   ```

3. Open http://127.0.0.1:8791/board in a window wider than 760 px. Ctrl+click `SEL-0006`. Expect the card filled with a soft accent tint, the drawer closed and no new tab.
4. Ctrl+click `SEL-0009`, then Shift+click `SEL-0004`. Expect `SEL-0004`, `SEL-0005`, `SEL-0006`, `SEL-0007`, `SEL-0012`, `SEL-0008` and `SEL-0009` filled, across Todo and In Progress, and no text highlighted on the page.
5. Click `SEL-0003` with no modifier. Expect the drawer to open on `SEL-0003` with the seven cards still filled.
6. Point at a filled card. Expect a stronger tint. Close the drawer with Escape.
7. Ctrl+click `SEL-0003`, then click `SEL-0003` with no modifier. Expect the drawer open with the card showing the soft fill and the accent border.
8. Switch the theme in Settings (Ctrl+,) and repeat step 6. Expect the fill and its contrast to hold in the dark theme.
9. Narrow the window to 390 px. With cards selected, tap a card. Expect it to toggle and no drawer. Cleanup: Ctrl+C in the server terminal, then `rm -r /tmp/select-cards-demo`.

---

## Phase 2: The silent move, the batch, the bar and the card menu

The silent `move`, `useBoardBatchMoves` with its test, the bar and the card menu. It ships on top of Phase 1: a writer selects cards and moves them from the bar or the menu, with toasts, refusals and focus. It is testable on its own because the batch has a unit test and the bar and the menu are exercised in the browser.

### Task 4: A silent mode for move

**Kind:** core (the write path of every card move and its refusal rule)
**Breaking cases:** a refused silent move rolls the card, its neighbors, its resolved stamp and a followed epic back and resolves `{ error }` with no toast (targets a rollback that is skipped on the silent path); a successful silent move with `said` set to the empty string shows no toast and resolves the saved ticket (targets a toast that the new option suppresses for every caller); a call with five arguments behaves as before (targets a default that changed).

**Files:**

- Modify: `web/src/composables/useTicketWrites.js` (`move`, line 302; the `@returns` entry for `move`)
- Test: `web/tests/useBoardBatchMoves.test.js` (the batch test written in the next task) covers it; the existing `web/tests/useTicketWrites.test.js` lane-move cases run unchanged.

**Interfaces:**

- Consumes: `moveTicket(code, column, position, keepalive)`, `fail(e)`.
- Produces: `move(code: string, column: string, position: number | null, keepalive?: boolean, said?: string, options?: { isSilent?: boolean }) => Promise<Ticket | null | { error: ApiError }>`. Without `isSilent` it resolves the saved ticket, or null after a toast. With `isSilent: true` it resolves the saved ticket, or `{ error }` after the same rollback and no toast.

- [x] **Step 1: Implement.** Add `{ isSilent = false } = {}` as the sixth parameter. In the `catch` of `move`, after the existing rollback of the card, its neighbors, the resolved stamp, the open ticket and the followed epic, replace `fail(e); return null;` with `if (isSilent) return { error: e }; fail(e); return null;`. Update the JSDoc `@returns` text for `move` to say what `isSilent` does, as the entry for `archive` says it.
- [x] **Step 2: Run the existing write tests** so the five-argument behavior is proven unchanged:

  ```
  npm --prefix web test -- tests/useTicketWrites.test.js
  ```

- [x] **Step 3: Commit:** `feat(web): let a card move report a refusal without a toast`.

### Task 5: useBoardBatchMoves, its targets and its focus

**Kind:** core (the batch's writes, its reporting and its focus rule)
**Breaking cases:** `DEV-0004` (In Progress) selected first and `DEV-0002` (Todo) second move in board order, `DEV-0002` then `DEV-0004`, each sent after the one before it is answered (targets a loop in click order or in parallel); a card already in the lane is skipped with no request and left out of the count, so one stayed card and one moved card toast "Moved 1 ticket to Done" (targets a count that includes the stayed card); the middle move of three answers 409 and the first and third move, the refused card is drawn where it was, stays selected and the toast reads "Moved 2 of 3 tickets. DEV-0003 changed elsewhere." (targets a loop that stops at the first refusal); every move refused toasts "Could not move the tickets." with the reason and keeps all cards selected, and shows exactly one toast (targets a `move` that still toasts per card); focus on a card that moves into a collapsed lane goes to that lane's fold button (targets a focus lost with the replaced card).

**Files:**

- Create: `web/src/composables/useBoardFocus.js`, `web/src/composables/useBoardTargets.js`, `web/src/composables/useBoardBatchMoves.js`
- Modify: `web/src/composables/useTicketContextMenu.js` (`focusCard`, `focusToggle`, `cardSelector`: import them from `useBoardFocus`)
- Test: `web/tests/useBoardBatchMoves.test.js`

**Interfaces:**

- Consumes: `useTicketWrites().move(code, column, null, false, '', { isSilent: true })` (Task 4); `useBoardSelection() => { selected, isSelected(code), count }` (Task 2); `useBatch() => { progress, isBusy, advance, reasons }` (Task 1); `useBoardView() => { viewColumns, collapsed }`; `useBoard() => { tickets, columns, columnTitle }`; `useFieldMenus() => { laneItems(columns, current, follows?), radio(items) }`; `useLiveUpdates() => { hold, release }`; `useToast().toast(message, kind)`; `useAnnounce().announce(text)`; `useFormat().count(n, noun)`; `useMeta().canWrite`.
- Produces: `useBoardFocus() => { focusCard(code: string): Promise<void>, focusToggle(column: string): Promise<void> }`; `useBoardTargets() => { targets(): MenuItem[], columnFor(key: string): string | undefined }` (items keyed `lane:<column>`, radio rows, none checked, only lanes the board shows and does not collapse); `useBoardBatchMoves() => { moveTo(column: string): Promise<void>, progress, isBusy }`.

- [x] **Step 1: Write the tests** in `web/tests/useBoardBatchMoves.test.js`, seeded as `web/tests/usePlanningBatchMoves.test.js` seeds: mock `@/api/tickets.js` (`moveTicket`, `getTicket`, `editTicket`) and `useLiveUpdates` (`hold`, `release` as `vi.fn()`); `useMeta().meta.value = { columns: [backlog, todo, in-progress, done (resolved)], can_write: true }`; tickets `DEV-0001` backlog, `DEV-0002` and `DEV-0003` todo, `DEV-0004` in-progress, `DEV-0005` done with `resolved` set to the current time (so the Done window shows it), each with a rank and a hash; `useBoardSelection().clear()` and `useBoardView().collapsed.clear()` in `beforeEach` and `afterEach`; `moveTicket` resolves `{ ...card, column, hash: 'saved' }`. Cases:
  - writes each card in board order after the one before it is answered: select `DEV-0004` then `DEV-0002`; `selected` is `['DEV-0002', 'DEV-0004']`; with deferred answers `moveTicket` is called once with `('DEV-0002', 'done', null, false)`, and only after answering it with `('DEV-0004', 'done', null, false)`; `hold` ran once before the first call and `release` once after the last; one toast `['Moved 2 tickets to Done', 'success']` and the announcer reads the same text.
  - leaves out a card already in the lane: select `DEV-0005` and `DEV-0002`; one `moveTicket` call; toast "Moved 1 ticket to Done"; while the call is pending `progress.value` is `{ done: 1, total: 1, verb: 'Moving' }`, and `isBusy` is true then false.
  - writes nothing when every selected card is in the lane: select `DEV-0005`; toast "DEV-0005 is already in Done"; select `DEV-0005` and a second done card; toast "Those tickets are already in Done"; the announcer reads the same; `moveTicket` is never called.
  - a refusal moves the rest and keeps the card selected: select `DEV-0001`, `DEV-0002`, `DEV-0003`; the second call rejects with `Object.assign(new Error('changed'), { status: 409 })`; toast `['Moved 2 of 3 tickets. DEV-0002 changed elsewhere.', 'warning']`; the card of `DEV-0002` is back in `todo`; `selected` still holds all three. A second run where the rejection is `Object.assign(new Error('DEV-0002 follows its tickets'), { status: 422 })` toasts "Moved 2 of 3 tickets. DEV-0002 follows its tickets.".
  - every move refused: both calls reject; the toasts are exactly `[['Could not move the tickets. DEV-0002 follows its tickets.', 'warning']]` (one toast, so `move` stayed silent), both cards are back in place and both are still selected.
  - a lane collapsed while the batch runs drops its moved cards: answer the first call, `useBoardView().collapsed.add('done')`, answer the second; `selected` no longer holds the moved cards.
  - a viewer (`can_write: false`), a batch already running and an empty selection send nothing.
  - focus: a DOM of `<section data-kanban-column><ul data-column="todo"><li data-code="DEV-0002"><a data-card="DEV-0002" tabindex="0"></a></li></ul><button data-column-toggle></button></section>` for each lane, focus on the card of `DEV-0002`, lane `done` collapsed, `moveTo('done')`: `document.activeElement` is the Done lane's `[data-column-toggle]`; with `done` expanded it is the `[data-card="DEV-0002"]` element.
- [x] **Step 2: Implement `useBoardFocus.js`** by moving `cardSelector`, `focusCard` and `focusToggle` from `useTicketContextMenu.js` (lines 34 and 157 to 175) verbatim, and import them there; `moveTo` in that file keeps its body.
- [x] **Step 3: Implement `useBoardTargets.js`.** The lanes shown are `viewColumns` names that are not in `collapsed`. `targets()` returns `radio(laneItems(columns.value.filter((c) => shown.has(c.name)), '', null)).map((it) => ({ ...it, key: `lane:${it.key}` }))`, with `''` as the current value so none is checked (the card menu builds its own rows the same way, `useTicketContextMenu.js` lines 107 to 116). `columnFor(key)` returns the column name when `key` starts with `lane:`, else undefined.
- [x] **Step 4: Implement `useBoardBatchMoves.js`.** The frame returns at once when `!canWrite.value || isBusy.value || selected.value.length === 0`. It takes `codes = selected.value.slice()` (board order), remembers `before = document.activeElement` and `focusedCode`, the code of the card that holds focus (`before?.closest?.('[data-card]')?.getAttribute('data-card')` or null), sets `progress.value = { done: 0, total: codes.length, verb: 'Moving' }`, calls `hold()`, awaits the work, and in `finally` clears `progress` and calls `release()`; then it toasts and announces the summary once and restores focus. The work is the part to get right:

  ```js
  const moveTo = (column) =>
    run(async (codes, outcome) => {
      const isStaying = (code) => cardOf(code)?.column === column;
      outcome.stayed.push(...codes.filter(isStaying));
      const rest = codes.filter((code) => !isStaying(code));
      for (const [i, code] of rest.entries()) {
        advance(i + 1, rest.length);
        // A card a filter or a collapse hid while the batch ran has left the selection and is not moved.
        if (!cardOf(code) || !isSelected(code)) continue;
        const result = await move(code, column, null, false, '', { isSilent: true });
        if (!result) continue;
        if (result.error) {
          outcome.refused.push(
            result.error.status === 409 ? { code, conflict: true } : { code, message: result.error.message },
          );
        } else {
          outcome.moved.push(code);
        }
      }
    }, column);
  ```

  `outcome` is `{ moved: [], stayed: [], refused: [] }`. The summary uses `useBoard().columnTitle(column)` as `title`, `reasons(outcome)` from `useBatch`, and `useFormat().count`:

  ```js
  const summary = ({ moved, stayed, refused }, title) => {
    if (moved.length === 0 && refused.length === 0) {
      return stayed.length === 1 ? `${stayed[0]} is already in ${title}` : `Those tickets are already in ${title}`;
    }
    if (refused.length === 0) return `Moved ${count(moved.length, 'ticket')} to ${title}`;
    const opening =
      moved.length === 0 ? 'Could not move the tickets.' : `Moved ${moved.length} of ${moved.length + refused.length} tickets.`;
    return `${opening} ${reasons({ refused })}`.trim();
  };
  ```

  The toast kind is `'warning'` when `refused.length > 0` and `'success'` otherwise, and the announcement is the same text. A frame that ends with no moved, stayed or refused card (every card was gone) says nothing. Focus restores after `await nextTick()`: when `focusedCode` is set and `cardOf(focusedCode)` exists, `collapsed.has(card.column) ? focusToggle(card.column) : focusCard(focusedCode)` (the card follows its move, or a refused card is found where it was); when focus was on a bar button and the selection is now empty (the bar is leaving), `focusToggle(column)`; otherwise `before.focus({ preventScroll: true })` when it is still connected. JSDoc `@returns` names `moveTo`, `progress` and `isBusy`.
- [x] **Step 5: Run the tests:**

  ```
  npm --prefix web test -- tests/useBoardBatchMoves.test.js tests/useTicketContextMenu.test.js tests/useTicketWrites.test.js
  ```

- [x] **Step 6: Commit:** `feat(web): move several selected cards in one batch`.

### Task 6: The selection bar

**Kind:** peripheral (wiring over tested composables), with the User Testing Guide as its cover
**Breaking cases:** the bar is absent for a viewer and while nothing is selected (Covered by: User Testing Guide, "A reader" step 3, and "Selecting with the mouse" step 7); every button is disabled and the count reads "Moving 2 of 3" during a batch (Covered by: User Testing Guide, "Moving to a lane" step 4, which slows the writes); Move to lists only the lanes the board shows, so a collapsed lane is missing from it (Covered by: User Testing Guide, "Moving to a lane" step 3); at 390 px the bar shows icons only, fits the window and gives the page no sideways scroll (Covered by: User Testing Guide, "On a phone width" step 3).

**Files:**

- Create: `web/src/components/board/BoardSelectionBar.vue`, `web/src/composables/useBoardSelectionBar.js`
- Modify: `web/src/components/board/KanbanBoard.vue`

**Interfaces:**

- Consumes: `SelectionBar` (props `active`, `text`; attribute `aria-label`), `SelectionBarMenu` (props `text`, `items`, `disabled`, `iconOnly`; event `pick(key)`; slot `icon`), `SelectionBarAction` (props `text`, `disabled`, `iconOnly`; event `click`; slot `icon`), `Divider` (`vertical`); `useBoardSelection() => { count, text, clear }`; `useBoardBatchMoves() => { moveTo, progress, isBusy }`; `useBoardTargets() => { targets, columnFor }`; `useMeta().canWrite`.
- Produces: `useBoardSelectionBar() => { canWrite, count, isBusy, countText: ComputedRef<string>, targets(): MenuItem[], onPickTarget(key: string): void, clear(): void }`, where `countText` is `` `${progress.verb} ${progress.done} of ${progress.total}` `` while `isBusy` and the selection text otherwise; `<BoardSelectionBar />`.

- [x] **Step 1: Implement `useBoardSelectionBar.js`**, mirroring `usePlanningSelectionBar.js` (`countText`, `onPickTarget`): `onPickTarget(key)` runs `nextTick(() => { const column = columnFor(key); if (column) moveTo(column); })`, since the menu closes and returns focus to its trigger right after a pick.
- [x] **Step 2: Implement `BoardSelectionBar.vue`**, mirroring `PlanningSelectionBar.vue`: `<SelectionBar v-if="canWrite" aria-label="Selected tickets" :active="count > 0 || isBusy" :text="countText">` holding a `SelectionBarMenu` (`text="Move to"`, `aria-label="Move to"`, `:items="targets()"`, `:disabled="isBusy"`, `@pick="onPickTarget"`, `IconColumns3` in `#icon`), a `<Divider vertical />` and a `SelectionBarAction` (`text="Clear selection"`, `icon-only`, `:disabled="isBusy"`, `@click="clear"`, `IconX` in `#icon`). There is no Select all. A JSDoc block names what the bar shows and does, as `PlanningSelectionBar.vue` does.
- [x] **Step 3: Place it** in `KanbanBoard.vue`: import `BoardSelectionBar` and render `<BoardSelectionBar />` after `<TicketContextMenu />`. Call `useBoardSelection({ clearOnLeave: true })` in the script so the selection clears, with no announcement, when the board unmounts.
- [x] **Step 4: Run the JavaScript lint and the board tests:**

  ```
  npm --prefix web run lint:js
  npm --prefix web test -- tests/KanbanCard.test.js tests/KanbanColumn.test.js
  ```

- [x] **Step 5: Check in a real browser** (run this phase's Manual below, which seeds `/tmp/select-cards-demo` and serves it on port 8791 in the foreground; stop the server after): at 1440 and 390 px in both themes, the bar slides up 20 px above the bottom edge, centered, reads the count and the points (for example "3 selected · 8 points"), fits the window with the page exactly as wide as the window, is one Tab stop after the board's content with Left, Right, Home and End moving between its two buttons, and Move to opens a menu above the bar. Compare with the mockup in both themes.
- [x] **Step 6: Commit:** `feat(web): add the board selection bar`.

### Task 7: The card menu on a selection

**Kind:** core (routing a pick to the batch or to the single card). The spec adds no new test file; the existing `useTicketContextMenu.test.js` key lists are updated and the User Testing Guide covers the routing.
**Breaking cases:** the menu opened on an unselected card while three others are selected acts on that card alone and leaves the selection at three (targets `isBatch` read from the count alone, without the opened card); the menu opened on the only selected card offers Deselect and no "1 tickets" heading (targets a `count >= 1` batch test); Move to on a "3 tickets" menu is disabled while a batch runs (targets a pick that starts a second batch); a viewer's menu has no Select item (targets a missing write check); a pick of the lane a single card is already in sends no request, as before (targets a changed single-card branch).

**Files:**

- Modify: `web/src/composables/useTicketContextMenu.js` (`items`, `pick`, a new `menuLabel`, imports, the JSDoc at lines 36 to 56)
- Modify: `web/src/components/ticket/TicketContextMenu.vue` (the `DropMenu` `aria-label`)
- Test: `web/tests/useTicketContextMenu.test.js`

**Interfaces:**

- Consumes: `useBoardSelection() => { isSelected(code), count, toggle(code) }`; `useBoardBatchMoves() => { moveTo(column), isBusy }`; `useBoardTargets() => { targets(), columnFor(key) }`; `IconSquareCheck`, `IconColumns3`; `useMeta().canWrite`.
- Produces: `items(code)` and `pick(key)` with the behavior below, and `menuLabel(code: string): string`, which is `` `Actions for ${count.value} tickets` `` when `isBatch(code)` and `` `Actions for ${code}` `` otherwise.

- [x] **Step 1: Implement `items`.** Add `const isBatch = (code) => canWrite.value && isSelected(code) && count.value >= 2;`. When `isBatch(code)`, `items(code)` returns only:

  ```js
  [
    { heading: true, label: `${count.value} tickets` },
    {
      key: 'move-to',
      label: 'Move to',
      icon: IconColumns3,
      submenu: targets(),
      submenuLabel: `Move ${count.value} tickets to`,
      disabled: isBusy.value,
    },
  ];
  ```

  For any other writer's menu, push `{ key: 'select', label: isSelected(code) ? 'Deselect' : 'Select', icon: IconSquareCheck }` right after Open and before the writer's Move to, at every width. A viewer's menu is as today. Return `menuLabel` beside `items`, `pick`, `current`, `menuFor` and `isOpenFor`, and in `TicketContextMenu.vue` change the `DropMenu` binding to `:aria-label="current ? menuLabel(current) : undefined"`. Update the file's JSDoc to describe all three.
- [x] **Step 2: Implement `pick`.** Inside the existing `nextTick` and after the card is found, add before the single-card branches: `if (isBatch(code) && key.startsWith('lane:')) { const column = columnFor(key); if (column) moveTo(column); return; }`, and `else if (key === 'select') toggle(code)` among the single-card branches. The single-card `lane:` branch (`kind === 'lane' && value !== card.column`) is unchanged. The menu returns focus to its opener (the card) before the pick runs, so the batch frame's remembered focus is that card and it follows the card to its new place (Task 5).
- [x] **Step 3: Update the tests.** In `web/tests/useTicketContextMenu.test.js`, add `select` after `open` in each exact key list for a writer's menu (the `keys(items)` assertions); a viewer's lists stay. Run:

  ```
  npm --prefix web test -- tests/useTicketContextMenu.test.js tests/TicketContextMenu.test.js
  ```

- [x] **Step 4: Check in a real browser:** at 1440 and 390 px in both themes, the menu of an unselected card shows Select after Open; the menu of one selected card among several is headed "3 tickets" with only Move to, whose submenu is named "Move 3 tickets to" with none checked; a pick moves all the selected cards and leaves focus on the opened card in its new lane, or on the fold button of a collapsed lane; Escape closes only the menu and keeps the selection.
- [x] **Step 5: Commit:** `feat(web): select a card and move a selection from the card menu`.

### Testing

- [x] **Unit** · `web/tests/useBoardBatchMoves.test.js` (write order across lanes, the skip, the count line, the already-there toasts, a 409 and another refusal, every move refused, the held reloads, a lane collapsed mid-batch, the viewer and busy guards, the fold-button focus); `web/tests/useTicketWrites.test.js` lane-move cases unchanged; `web/tests/useTicketContextMenu.test.js` key lists updated.
- [x] **Feature** · `web/tests/TicketContextMenu.test.js`, `web/tests/KanbanCard.test.js` and `web/tests/KanbanColumn.test.js` pass; at the phase boundary run, from `/storage/development/lioneil/diskette/web`, `npm run lint && npm run lint:rules && npm test && npm run build` with no warning and no failure (a failed build means a broken import).
- [x] **Verification** · Spec VP-3 and VP-4, tick only after Verified when holds (use the `verification` skill). 2026-12-10: suites green (239 files, 2747 tests; lint after the type fix, rules and build exit 0); Manual driven in headless Chrome at 1440 and 390 px, light and dark, no console error. AC-5: pass (VP-3). AC-6: pass after its implementation amendment (VP-3). AC-7: pass (VP-3). AC-8: pass (VP-3). AC-9: pass (VP-3). AC-10: pass (VP-3). AC-21: pass for focus on the bar and on the card (VP-3, VP-4); the fold-button case is reached only by a lane collapsed during a batch, covered by `useBoardBatchMoves.test.js`. AC-11: pass (VP-4). AC-12: pass (VP-4). AC-17: pass (VP-4). 2026-12-11, after the review fixes: AC-27: pass (VP-3; in Chrome focus was back on the card after Clear selection and after Escape, and the rehearsal passed "Selecting with the keyboard" step 3). AC-28: pass (VP-3; with a full lane the lane foot ended at 815 px against the bar top at 830 px at 1440x900, and at 715 px against 730 px at 390x800, and the rehearsal passed "On a phone width" step 4).

##### Manual *(covers VP-3 and VP-4)*

1. Rebuild with `make build` in `/storage/development/lioneil/diskette`. Stop any server and remove an older demo project with `rm -r /tmp/select-cards-demo`. Seed the demo project (Backlog `SEL-0002` 3 points and `SEL-0003` 5; Todo `SEL-0004` 2, `SEL-0005` 8, `SEL-0006` 3, `SEL-0007` 1 and `SEL-0012` 4; In Progress `SEL-0008` 5 and `SEL-0009` 2; Review `SEL-0010` 3; Done `SEL-0011` 4). Run in any folder:

   ```
   D=/storage/development/lioneil/diskette/diskette
   mkdir /tmp/select-cards-demo
   cd /tmp/select-cards-demo
   git init -q
   $D init --key SEL --name Select
   $D new "Selection epic" --type epic --column todo
   $D new "Backlog three points" --points 3
   $D new "Backlog five points" --points 5
   $D new "Todo two points" --points 2 --column todo --parent SEL-0001
   $D new "Todo eight points" --points 8 --column todo --parent SEL-0001
   $D new "Todo three points" --points 3 --column todo
   $D new "Todo one point" --points 1 --column todo
   $D new "Progress five points" --points 5 --column in-progress
   $D new "Progress two points" --points 2 --column in-progress
   $D new "Review three points" --points 3 --column review
   $D new "Done four points" --points 4 --column done
   $D new "Todo four points" --points 4 --column todo
   ```

   Serve it in the foreground in a second terminal, from `/tmp/select-cards-demo`, with `/storage/development/lioneil/diskette/diskette serve --port 8791`, and open http://127.0.0.1:8791/board at 1440 px.
2. Ctrl+click `SEL-0004`, then Shift+click `SEL-0012`. Expect the five Todo cards filled and the bar reading "5 selected · 18 points" with Move to and Clear selection.
3. Open Move to. Expect Backlog, Todo, In Progress, Review and Done, none checked. Pick Review. Expect the toast "Moved 5 tickets to Review", the Review lane reading `SEL-0004`, `SEL-0005`, `SEL-0006`, `SEL-0007`, `SEL-0010` and `SEL-0012` (each card keeps its rank, so `SEL-0010` stays between them), the five still filled, the bar unchanged and focus on Move to. The epic `SEL-0001` follows its two tickets, and the live region says "SEL-0001 moved to In progress".
4. Run `/storage/development/lioneil/diskette/diskette list` in `/tmp/select-cards-demo`. Expect the five tickets `SEL-0004`, `SEL-0005`, `SEL-0006`, `SEL-0007` and `SEL-0012` in the review column. Then open Move to and pick Review again. Expect the toast "Those tickets are already in Review" and no card moved.
5. Collapse the Done lane with its fold button, open Move to. Expect Done missing from the list. Expand the lane.
6. Right-click `SEL-0010`, which is not selected. Expect the usual menu with Select after Open. Press Escape, then right-click `SEL-0007`, which is selected. Expect a menu headed "5 tickets" with only Move to, and the five cards still selected.
7. Press Escape, right-click `SEL-0002` in Backlog and pick Select. Expect "6 selected · 21 points". Narrow the window to 390 px and open the menu of any card. Expect Select or Deselect after Open, and the bar inside the window with the page no wider than it.
8. Cleanup: Ctrl+C in the server terminal, then `rm -r /tmp/select-cards-demo`.

---

## Phase 3: Keys and the shortcut table

The Selection group becomes one group for both pages, and the board gains X, Shift with Up or Down, Mod+A and Escape. It ships on top of Phase 2: a writer can select and clear with the keyboard and find the keys in the Keyboard shortcuts modal. It is testable on its own because the table has unit tests and the keys act on the cards Phase 1 and 2 already select and move.

### Task 8: The shared Selection group

**Kind:** core (the table every key handler and the modal read)
**Breaking cases:** with sprints off the modal lists the Selection group and the Mod+A row reads "Select the lane's tickets" (targets a group still marked `sprint: true`); with sprints on the Mod+A row reads "Select the lane's or the group's tickets" (targets an `offLabel` that applies always); a viewer without write access sees no Selection group, sprints on or off (targets a row that lost `write: true`); `findRow('selection', ...)` resolves the same four rows as `findRow('planning-selection', ...)` did and the old scope resolves nothing (targets a missed caller).

**Files:**

- Modify: `web/src/composables/useShortcutTable.js` (`GROUPS`, the Selection group at lines 61 to 77), `web/src/composables/usePlanningSelectionKeys.js` (line 38)
- Test: `web/tests/useShortcutTable.test.js`, `web/tests/ShortcutsModal.test.js`

**Interfaces:**

- Consumes: `visibleGroups(canWrite: boolean, isUsingSprints?: boolean)`, `findRow(scope: string, e: KeyboardEvent)`.
- Produces: the group `{ scope: 'selection', title: 'Selection', rows }` with no group-level `sprint`; rows `X` ("Toggle the focused ticket", action `toggle`), `Shift ↑ ↓` ("Extend the selection", action `extend`), `Mod A` (label "Select the lane's or the group's tickets", `offLabel` "Select the lane's tickets", action `group`) and `Esc` ("Clear the selection"); every row `write: true`.

- [x] **Step 1: Edit the table.** Change `scope: 'planning-selection'` to `scope: 'selection'`; delete the group's `sprint: true` line; change the Mod+A row's `label` to `Select the lane's or the group's tickets` and add `offLabel: "Select the lane's tickets"`; change the Esc row's comment to "Escape runs with a capture listener on the board and on the Planning page, so it has no action here." In `usePlanningSelectionKeys.js` change `findRow('planning-selection', e)` to `findRow('selection', e)`.
- [x] **Step 2: Update and extend the tests.**
  - `useShortcutTable.test.js`: replace every `findRow('planning-selection', ...)` with `findRow('selection', ...)` (the "finds the selection row a key runs" case); in "leaves out the sprint rows while sprints are off" the titles become `['On the board', 'Go to', 'Selection', 'In the ticket drawer']`, with the drawer group at index 3; in "lists the Selection group for a writer with sprints, and for no one else" the third label is "Select the lane's or the group's tickets", and the last assertion becomes: `visibleGroups(true, false)` lists `Selection`, its Mod+A row labelled "Select the lane's tickets", while `visibleGroups(false, false)` and `visibleGroups(false)` do not list it. Keep the other index-based group assertions that sprints-on keeps unchanged.
  - `ShortcutsModal.test.js`: the case "lists the Selection group for a writer while sprints are on and not while they are off" becomes two assertions: with sprints on the text holds "Select the lane's or the group's tickets"; with sprints off it holds "Select the lane's tickets" and "Toggle the focused ticket".
- [x] **Step 3: Run:**

  ```
  npm --prefix web test -- tests/useShortcutTable.test.js tests/ShortcutsModal.test.js tests/usePlanningSelectionKeys.test.js
  ```

- [x] **Step 4: Commit:** `feat(web): list the Selection shortcuts for the board and Planning`.

### Task 9: Selection keys and Escape

**Kind:** core (key rules and the Escape order). The spec adds no unit test; the User Testing Guide covers each key and each guard.
**Breaking cases:** Escape pressed while a menu is open closes only the menu and keeps the selection (targets a capture handler that clears first); Escape in the ticket drawer's fields and in a text field other than the board's filter field acts on the field (targets a handler that clears on every Escape); Escape in the filter field clears the selection first and the filter on the next press (targets a guard that treats the filter as an ordinary field); Mod+A with focus in the filter field selects the field's text and selects no card (targets a handler on the window); Shift+Down on the last card of a lane adds nothing and does not move focus or wrap (targets an index past the lane's end); X, Shift+Arrow and Mod+A do nothing while a batch runs and for a viewer (targets keys bound for everyone).

**Files:**

- Create: `web/src/composables/useBoardSelectionKeys.js`
- Modify: `web/src/components/board/KanbanBoard.vue`, `web/src/components/board/BoardToolbar.vue`

**Interfaces:**

- Consumes: `useBoardSelection() => { canSelect, count, isSelected(code), toggle(code), extendTo(code), selectLane(column), clear() }`; `useBatch().isBusy`; `useShortcutTable() => { findRow(scope, e), isTyping(el) }` (the `selection` rows of Task 8); `useOverlay().isAnyOpen`.
- Produces: `useBoardSelectionKeys() => { onKeydown(e: KeyboardEvent): void }`; a `data-board-search` attribute on the board's filter `SearchHeader`.

- [x] **Step 1: Implement `onKeydown`**, shaped as `usePlanningSelectionKeys.js` `onKeydown`. The existing `useBoardScroll` handler runs under `@keydown.exact` and returns when Shift, Ctrl or Meta is held (`useBoardScroll.js` line 83), so Shift+Arrow and Mod+A reach this handler with no conflict, and X has no handler elsewhere:

  ```js
  const onKeydown = (e) => {
    if (isBusy.value || !canSelect.value || e.altKey) return;
    const card = /** @type {HTMLElement | null} */ (e.target.closest?.('[data-card]'));
    if (!card) return;
    const hit = findRow('selection', e);
    if (!hit) return;
    const code = card.dataset.card;
    const lane = card.closest('[data-column]');
    e.preventDefault();
    if (hit.action === 'toggle') return toggle(code);
    if (hit.action === 'group') return selectLane(lane.dataset.column);
    const cards = [...lane.querySelectorAll('[data-card]')];
    const next = cards[cards.indexOf(card) + (e.key === 'ArrowUp' ? -1 : 1)];
    if (!next) return;
    if (!isSelected(code)) toggle(code);
    extendTo(next.dataset.card);
    /** @type {HTMLElement} */ (next).focus();
  };
  ```

  Because the handler takes a key only while focus is on a card, a text field keeps Mod+A.
- [x] **Step 2: Implement `onEscape`**, a capture-phase listener on the window, added in `onMounted` and removed in `onScopeDispose`, so it runs before the board's filter and the drawer. It leaves the key alone while a dialog, a menu or a popover is open, while a batch runs, in the drawer, and in a text field other than the filter field:

  ```js
  const isFieldKey = (target) => {
    if (target?.closest?.('[data-drawer]')) return true;
    return isTyping(target) && !target.closest('[data-board-search]');
  };

  const onEscape = (e) => {
    if (e.key !== 'Escape' || e.isComposing || count.value === 0 || isBusy.value) return;
    if (isAnyOpen.value || document.querySelector('[data-popover]') || isFieldKey(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    clear();
  };
  ```

  JSDoc `@returns` names `onKeydown`.
- [x] **Step 3: Wire it.** In `BoardToolbar.vue` add `data-board-search` to the `SearchHeader` (line 26), as `PlanningHeader.vue` line 48 sets `data-planning-search`. In `KanbanBoard.vue` call `const { onKeydown: onSelectKey } = useBoardSelectionKeys();` and add `@keydown="onSelectKey"` to the columns `Flex` beside `@keydown.exact="onKeydown"` and `@keydown.alt="onMoveKey"`, as `PlanningMainWindow.vue` binds `onSelectKey` (line 76).
- [x] **Step 4: Run the JavaScript lint and the board tests:**

  ```
  npm --prefix web run lint:js
  npm --prefix web test -- tests/BoardToolbar.test.js tests/useBoardScroll.test.js tests/KanbanCard.test.js
  ```

- [x] **Step 5: Check in a real browser** (run this phase's Manual below, which seeds `/tmp/select-cards-demo` and serves it on port 8791 in the foreground; stop the server after): at 1440 px in both themes, X toggles the focused card, Shift+Down and Shift+Up extend and shrink the run and move focus, the last card of a lane adds nothing, Mod+A selects the lane's cards only, and Escape clears the selection while no menu is open. Also check Escape and X pressed while the ticket drawer, a card menu and the Keyboard shortcuts modal are open, where focus goes when each closes, and Tab out of the bar.
- [x] **Step 6: Commit:** `feat(web): select cards with the keyboard`.

### Testing

- [x] **Unit** · `web/tests/useShortcutTable.test.js` (the shared group with sprints on and off, the Mod+A label, the viewer's list, `findRow('selection', ...)`); `web/tests/usePlanningSelectionKeys.test.js` passes unchanged.
- [x] **Feature** · `web/tests/ShortcutsModal.test.js` (the group listed with sprints off), `web/tests/BoardToolbar.test.js` and `web/tests/useBoardScroll.test.js` pass; at the phase boundary run, from `/storage/development/lioneil/diskette/web`, `npm run lint && npm run lint:rules && npm test && npm run build` with no warning and no failure.
- [x] **Verification** · Spec VP-2, VP-5 and VP-6, tick only after Verified when holds (use the `verification` skill). VP-1, VP-3 and VP-4 are ticked in their own phases. 2026-12-10: suites green at 085ece7 (239 files, 2747 tests; lint, rules and build exit 0); Manual driven in headless Chrome at 1440 px, no console error beyond the expected 422 and offline lines; four Manual steps corrected. AC-13: pass (VP-2). AC-14: pass (VP-2). AC-15: pass (VP-2). AC-16: pass (VP-2). AC-26: pass (VP-2). AC-19: pass (VP-5). AC-20: pass (VP-5). AC-22: pass (VP-5). AC-23: pass (VP-5). AC-24: pass (VP-6). AC-25: pass (VP-6), the reader driven through a proxy from another source address.

##### Manual *(covers VP-2, VP-5 and VP-6)*

1. Rebuild with `make build` in `/storage/development/lioneil/diskette`. Stop any server and remove an older demo project with `rm -r /tmp/select-cards-demo`. Seed the demo project (Backlog `SEL-0002` and `SEL-0003`; Todo `SEL-0004` 2 points, `SEL-0005` 8, `SEL-0006` 3, `SEL-0007` 1 and `SEL-0012` 4; In Progress `SEL-0008` 5 and `SEL-0009` 2; Review `SEL-0010` 3; Done `SEL-0011` 4). Run in any folder:

   ```
   D=/storage/development/lioneil/diskette/diskette
   mkdir /tmp/select-cards-demo
   cd /tmp/select-cards-demo
   git init -q
   $D init --key SEL --name Select
   $D new "Selection epic" --type epic --column todo
   $D new "Backlog three points" --points 3
   $D new "Backlog five points" --points 5
   $D new "Todo two points" --points 2 --column todo --parent SEL-0001
   $D new "Todo eight points" --points 8 --column todo --parent SEL-0001
   $D new "Todo three points" --points 3 --column todo
   $D new "Todo one point" --points 1 --column todo
   $D new "Progress five points" --points 5 --column in-progress
   $D new "Progress two points" --points 2 --column in-progress
   $D new "Review three points" --points 3 --column review
   $D new "Done four points" --points 4 --column done
   $D new "Todo four points" --points 4 --column todo
   git add -A
   git commit -q -m seed
   ```

   Serve it in the foreground in a second terminal, from `/tmp/select-cards-demo`, with `/storage/development/lioneil/diskette/diskette serve --host 0.0.0.0 --port 8791`, and open http://127.0.0.1:8791/board at 1440 px.
2. Click `SEL-0004`, press Escape, then X. Expect the drawer to open then close, focus on `SEL-0004`, and "1 selected · 2 points".
3. Press Shift+Down four times. Expect `SEL-0005`, `SEL-0006`, `SEL-0007` and `SEL-0012` added with focus following, "5 selected · 18 points". Press Shift+Down again. Expect no change. Press Shift+Up. Expect `SEL-0012` removed, focus on `SEL-0007` and "4 selected · 14 points".
4. Press Ctrl+A with focus on `SEL-0007`. Expect the five Todo cards selected and none in another lane, "5 selected · 18 points".
5. Press Escape. Expect the selection cleared. Select `SEL-0004` with X, press `/` and type `SEL-0007`. Expect only `SEL-0007` shown, `SEL-0004` gone from the selection and the bar slid away. Select `SEL-0007` with X, press Ctrl+A in the filter field. Expect the field's text highlighted and the selection unchanged. Press Escape twice. Expect the selection cleared first and the filter cleared second.
6. Open the card menu of a selected card and press Escape. Expect only the menu closed. Open the drawer on a card with a selection, click the ticket title to edit it, press Escape. Expect the edit cancelled, the drawer open and the selection kept.
7. Press `?`. Expect the Selection group with its four rows. In Settings (Ctrl+,) turn Use sprints off and press `?` again. Expect the Selection group with "Select the lane's tickets". Turn Use sprints back on.
8. Open Settings and switch on Show epics on the board. Ctrl+click `SEL-0001` and `SEL-0009`, open Move to and pick Done. Expect the toast "Moved 1 of 2 tickets. SEL-0001 follows its tickets.", `SEL-0009` in Done, `SEL-0001` back where it was and both still selected. Check that the epic's file did not change:

   ```
   git -C /tmp/select-cards-demo status --short
   ```

   Expect `SEL-0009`'s old file listed as deleted (`D`) and its folder under `docs/dev/done/` as new (`??`), and no line for the epic `SEL-0001`.
9. Ctrl+click `SEL-0009` to deselect it, then pick Move to, Done with only `SEL-0001` selected. Expect "Could not move the tickets. SEL-0001 follows its tickets.". Stop the server with Ctrl+C, select `SEL-0002` and `SEL-0003`, pick Move to, Todo. Expect "Could not move the tickets. Cannot reach the server." and both still selected. Start the server again.
10. Select `SEL-0002` and `SEL-0003`. In a terminal run `/storage/development/lioneil/diskette/diskette edit SEL-0003 --title "Changed from the terminal"` in `/tmp/select-cards-demo`. Expect the new title on the card, still selected. Run `/storage/development/lioneil/diskette/diskette move SEL-0002 archived`. Expect `SEL-0002` gone from the board and the count to read "1 selected · 5 points". Collapse the Backlog lane. Expect the bar to slide away. Reload the page. Expect no selection.
11. In the browser console run `document.querySelector('p[aria-live="polite"]').textContent` after each action: Ctrl+click `SEL-0006` reads "SEL-0006 selected, 1 selected"; Ctrl+click it again reads "SEL-0006 deselected, 0 selected"; Ctrl+click `SEL-0004` then Shift+click `SEL-0006` reads "3 selected"; Escape reads "Selection cleared".
12. From a second computer on the same network, open `http://` followed by this machine's LAN address (the first address `hostname -I` prints) and `:8791/board`. The serving machine always writes, from its LAN address too, so only another device is a reader. As that reader: Ctrl+click a card, press X, Shift+Down and Ctrl+A on a focused card. Expect no tint, no bar, no Select item in the card menu and Ctrl+click opening the ticket's link in a new tab.
13. Cleanup: Ctrl+C in the server terminal, then `rm -r /tmp/select-cards-demo`.

---

## User Testing Guide

*Rehearsed 2026-12-11: driven once, 10 steps corrected and re-driven.*
*Needs you: Setup step 3 (start `diskette serve` in the foreground) and "A reader" step 1 (a second computer on your network).*

The guide covers selecting cards with the pointer and the keyboard, the bar, Move to, the card menu, a phone width, refused moves, live changes, the announcements, a reader and the shortcuts list, on a demo project the agent sets up before you start.

### Setup

1. The binary is rebuilt from the branch head. Run in `/storage/development/lioneil/diskette`:

   ```
   make build
   ```

2. The demo project is seeded at `/tmp/select-cards-demo` with key `SEL`. Run in any folder:

   ```
   D=/storage/development/lioneil/diskette/diskette
   mkdir /tmp/select-cards-demo
   cd /tmp/select-cards-demo
   git init -q
   $D init --key SEL --name Select
   $D new "Selection epic" --type epic --column todo
   $D new "Backlog three points" --points 3
   $D new "Backlog five points" --points 5
   $D new "Todo two points" --points 2 --column todo --parent SEL-0001
   $D new "Todo eight points" --points 8 --column todo --parent SEL-0001
   $D new "Todo three points" --points 3 --column todo
   $D new "Todo one point" --points 1 --column todo
   $D new "Progress five points" --points 5 --column in-progress
   $D new "Progress two points" --points 2 --column in-progress
   $D new "Review three points" --points 3 --column review
   $D new "Done four points" --points 4 --column done
   $D new "Todo four points" --points 4 --column todo
   ```

   The cards, with their points:

   | Code | Title | Points | Lane |
   | --- | --- | --- | --- |
   | `SEL-0001` | Selection epic | none | the lane its tickets give, hidden until step 1 of "A refused move" |
   | `SEL-0002` | Backlog three points | 3 | Backlog |
   | `SEL-0003` | Backlog five points | 5 | Backlog |
   | `SEL-0004` | Todo two points | 2 | Todo, a ticket of the epic |
   | `SEL-0005` | Todo eight points | 8 | Todo, a ticket of the epic |
   | `SEL-0006` | Todo three points | 3 | Todo |
   | `SEL-0007` | Todo one point | 1 | Todo |
   | `SEL-0012` | Todo four points | 4 | Todo |
   | `SEL-0008` | Progress five points | 5 | In progress |
   | `SEL-0009` | Progress two points | 2 | In progress |
   | `SEL-0010` | Review three points | 3 | Review |
   | `SEL-0011` | Done four points | 4 | Done |

3. Start the server in the foreground in a terminal of its own. It listens on every interface, so a second computer on your network can open it as a reader, while only this machine can change tickets. Run in `/tmp/select-cards-demo`:

   ```
   /storage/development/lioneil/diskette/diskette serve --host 0.0.0.0 --port 8791
   ```

4. Open http://127.0.0.1:8791/board in a window wider than 760 px, such as a maximized one, and keep it there until the phone width steps. The Walkthrough runs in order on one project: each section starts from what the one before it left. "Click a card" means its title text. Toasts show at the top center and the selection bar floats at the bottom center.

To start over, stop the server with Ctrl+C, run `rm -r /tmp/select-cards-demo` and repeat steps 2 and 3.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5 and VP-6)*

#### Selecting with the mouse

1. Click the card `SEL-0004`. Expect: the drawer opens on `SEL-0004` and no selection bar shows.
2. Press Escape. Expect: the drawer closes and focus is on the `SEL-0004` card.
3. Ctrl+click the card `SEL-0006` (Command+click on a Mac). Expect: the card has a soft accent fill, the bar slides up reading "1 selected · 3 points", the drawer stays closed and no browser tab opens.
4. Ctrl+click `SEL-0009` in In progress. Expect: "2 selected · 5 points".
5. Shift+click `SEL-0004`. Expect: `SEL-0004`, `SEL-0005`, `SEL-0006`, `SEL-0007`, `SEL-0012`, `SEL-0008` and `SEL-0009` are filled, across Todo and In progress, "7 selected · 25 points", the drawer stays closed and no text on the page is highlighted.
6. Shift+click `SEL-0007`. Expect: `SEL-0006`, `SEL-0007`, `SEL-0012`, `SEL-0008` and `SEL-0009` stay filled, `SEL-0004` and `SEL-0005` lose their fill, and the bar reads "5 selected · 15 points".
7. Click Clear selection, the X at the right end of the bar. Expect: no card is filled and the bar slides away.
8. Ctrl+click `SEL-0007`. Expect: the bar reads "1 selected · 1 point".
9. Ctrl+click `SEL-0005`. Expect: the bar reads "2 selected · 9 points".
10. Click the card `SEL-0005` with no modifier. Expect: the drawer opens on `SEL-0005`, the card shows the soft fill and the accent border, and the bar still reads "2 selected · 9 points".
11. Press Escape. Expect: the drawer closes and both cards stay filled.
12. Point at `SEL-0007`. Expect: the fill turns one step stronger.
13. Open Settings with Ctrl+, and switch the theme to dark, then close Settings with Escape. Expect: the fills stay readable and the bar matches the dark theme.
14. Press Escape with focus on a card. Expect: the selection clears and the bar slides away.

#### Moving to a lane

1. Ctrl+click `SEL-0004`, then Shift+click `SEL-0012`. Expect: the five Todo cards are filled and the bar reads "5 selected · 18 points".
2. Click Move to in the bar. Expect: a menu above the bar lists Backlog, Todo, In progress, Review and Done, none checked.
3. Press Escape, collapse the Done lane with its fold button, and open Move to again. Expect: Done is missing from the list. Close the menu and expand the lane.
4. Open Move to and pick Review. Expect: the toast "Moved 5 tickets to Review", the five cards in Review in code order with `SEL-0010`, the five still filled and the bar still reading "5 selected · 18 points". The count line briefly reads "Moving N of 5" with every bar button dimmed; the writes may be too quick to read, and a throttled network in the browser's developer tools slows them.
5. Check where focus is. Expect: on Move to in the bar.
6. Open Move to and pick Review again. Expect: the toast "Those tickets are already in Review".
7. Ctrl+click `SEL-0004`, `SEL-0005`, `SEL-0006` and `SEL-0012` to deselect them. Expect: the bar reads "1 selected · 1 point".
8. Open Move to and pick Review. Expect: the toast "SEL-0007 is already in Review".
9. Ctrl+click `SEL-0008` in In progress, then open Move to and pick Review. Expect: the toast "Moved 1 ticket to Review", `SEL-0008` in Review and `SEL-0007` unmoved.
10. Click Clear selection, then Ctrl+click `SEL-0004`. Press Tab repeatedly until focus reaches the bar. Expect: focus reaches Move to once, after the last lane's New ticket button.
11. Press Right, End, then Home. Expect: focus moves to Clear selection, stays on it, then returns to Move to. Press Tab. Expect: focus leaves the bar.
12. Click Clear selection. Expect: the bar slides away.

#### The card menu

1. Right-click `SEL-0010` in Review. Expect: a menu with Open, Select, Move to and the other items, Select right after Open.
2. Pick Select. Expect: `SEL-0010` is filled and the bar reads "1 selected · 3 points".
3. Ctrl+click `SEL-0012` and `SEL-0008`. Expect: the bar reads "3 selected · 12 points".
4. Right-click `SEL-0012`. Expect: a menu headed "3 tickets" with Move to as its only item. In the browser's accessibility panel the menu's name reads "Actions for 3 tickets".
5. Open Move to in that menu. Expect: a submenu named "Move 3 tickets to" with none checked.
6. Pick Todo. Expect: the toast "Moved 3 tickets to Todo", the three cards in Todo in code order, the three still filled and focus on `SEL-0012` in Todo, drawn as a focus ring when you picked Todo with the keyboard (Shift+F10, then the arrows and Enter) and not drawn after a mouse pick.
7. Right-click `SEL-0002` in Backlog, which is not selected. Expect: the usual menu with Select after Open, and the bar still reading "3 selected · 12 points".
8. Press Escape. Expect: the menu closes and the three cards stay filled.
9. Click Clear selection, Ctrl+click `SEL-0010`, then right-click `SEL-0010`. Expect: the menu offers Deselect after Open and has no "1 tickets" heading.
10. Pick Deselect. Expect: the bar slides away.

#### Selecting with the keyboard

1. Click the card `SEL-0004` in Review, then press Escape. Expect: the drawer opens and closes, with a focus ring on `SEL-0004`.
2. Press X. Expect: `SEL-0004` is filled and the bar reads "1 selected · 2 points".
3. Click Clear selection in the bar, then press X. Expect: the bar slides away with focus back on `SEL-0004`, and X fills it again, with the bar reading "1 selected · 2 points".
4. Press Shift+Down. Expect: `SEL-0005` is added, focus moves to it and the bar reads "2 selected · 10 points".
5. Press Shift+Down twice more. Expect: `SEL-0006` then `SEL-0007` are added and the bar reads "4 selected · 14 points".
6. Press Shift+Down again. Expect: nothing changes and focus stays on `SEL-0007`, the last card of Review.
7. Press Shift+Up. Expect: `SEL-0007` is removed, focus moves to `SEL-0006` and the bar reads "3 selected · 13 points".
8. Press Escape. Expect: the selection clears and the bar slides away.
9. Press Ctrl+A (Command+A on a Mac) with focus on `SEL-0006`. Expect: the four Review cards are filled, no card in another lane is, and the bar reads "4 selected · 14 points".
10. Press X on `SEL-0006`. Expect: `SEL-0006` loses its fill and the bar reads "3 selected · 11 points".
11. Press `/` and type `SEL-0004`. Expect: only `SEL-0004` shows, `SEL-0005` and `SEL-0007` leave the selection and the bar reads "1 selected · 2 points".
12. Press Ctrl+A (Command+A) in the filter field. Expect: the field's text is highlighted and the bar still reads "1 selected · 2 points".
13. Press Escape. Expect: the selection clears and the field keeps `SEL-0004`.
14. Press Escape again. Expect: the filter clears and every card returns.
15. Click `SEL-0004`, then press Escape and X. Expect: the drawer opens and closes, and the bar reads "1 selected · 2 points".
16. Click `SEL-0004` again. Expect: the drawer opens with `SEL-0004` filled.
17. Click the ticket title in the drawer. Expect: it becomes an editable field.
18. Press Escape. Expect: the edit is cancelled, the drawer stays open and the bar still reads "1 selected · 2 points".
19. Press Escape. Expect: the selection clears and the drawer stays open. Cancelling the edit leaves focus on the page, outside the drawer, so the board takes this Escape first.
20. Press Escape. Expect: the drawer closes.

#### On a phone width

1. Narrow the window to 390 px, with the browser's device toolbar or by zooming the page to 300% on a 1440 px screen, and scroll the board sideways to the Review lane. Expect: each lane is about 300 px wide with the next lane showing at the edge, and the page has no sideways scroll.
2. With touch emulation on, press and hold `SEL-0006` for 600 ms. Expect: the card menu opens with Select after Open and no drawer opens.
3. Pick Select. Expect: `SEL-0006` is filled and the bar shows its count, Move to and an icon-only Clear selection, inside the window with a gap on both sides, with the page still 390 px wide.
4. Look at the end of the Review lane, scrolling it if it needs scrolling. Expect: its New ticket button shows whole above the bar.
5. Tap `SEL-0007`. Expect: `SEL-0007` toggles into the selection with no drawer, and the bar reads "2 selected · 4 points".
6. Tap `SEL-0007` again. Expect: it toggles out and the bar reads "1 selected · 3 points".
7. Point at Move to in the bar. Expect: the tooltip "Move to".
8. Tap the X icon. Expect: the bar slides away. Tap `SEL-0006`. Expect: the drawer opens, since nothing is selected. Close it and restore the window width.

#### A refused move

1. Open Settings with Ctrl+, and switch on Show epics on the board, then close Settings with Escape. Expect: the epic `SEL-0001` shows as a card.
2. Ctrl+click `SEL-0001`, then Ctrl+click `SEL-0009`. Expect: the bar reads "2 selected · 2 points".
3. Open Move to and pick Done. Expect: the toast "Moved 1 of 2 tickets. SEL-0001 follows its tickets.", `SEL-0009` in Done and `SEL-0001` back in the lane it was in.
4. Check the bar. Expect: it still reads "2 selected · 2 points" and `SEL-0001` is still filled.
5. Ctrl+click `SEL-0009` in Done to deselect it. Expect: the bar reads "1 selected · 0 points".
6. Open Move to and pick Done. Expect: the toast "Could not move the tickets. SEL-0001 follows its tickets." and `SEL-0001` still selected.
7. Click Clear selection, then Ctrl+click `SEL-0002` and `SEL-0003`. Expect: the bar reads "2 selected · 8 points".
8. Stop the server with Ctrl+C in its terminal, then open Move to and pick Todo. Expect: the toast "Could not move the tickets. Cannot reach the server." and both cards still in Backlog and still selected.
9. Start the server again as Setup step 3 shows and reload the page. Expect: the board loads and no card is selected.

#### Live changes and clearing

1. Ctrl+click `SEL-0002` and `SEL-0003`. Expect: the bar reads "2 selected · 8 points".
2. In another terminal, edit a selected card. Run in `/tmp/select-cards-demo`:

   ```
   /storage/development/lioneil/diskette/diskette edit SEL-0003 --title "Changed from the terminal"
   ```

   Expect: with no reload the card shows the new title, stays filled and the bar still reads "2 selected · 8 points".
3. Archive a selected card. Run in the same folder:

   ```
   /storage/development/lioneil/diskette/diskette move SEL-0002 archived
   ```

   Expect: `SEL-0002` leaves the board and the selection, and the bar reads "1 selected · 5 points".
4. Click the fold button of the Backlog lane. Expect: `SEL-0003` is hidden and the bar slides away.
5. Click it again to expand the lane. Expect: `SEL-0003` is back and not selected.
6. Ctrl+click `SEL-0003` and reload the page with F5. Expect: no card is selected and no bar shows.
7. Ctrl+click `SEL-0003`, press `g` then `p` to open Planning, then `g` then `b` to return. Expect: the board shows no selection.
8. Ctrl+click `SEL-0003` and click Clear selection. Expect: the selection clears.

#### Announcements

1. Open the browser's developer console. Ctrl+click `SEL-0006`, then run `document.querySelector('p[aria-live="polite"]').textContent`. Expect: "SEL-0006 selected, 1 selected".
2. Ctrl+click `SEL-0007` and run the same line. Expect: "SEL-0007 selected, 2 selected".
3. Ctrl+click `SEL-0007` again and run it. Expect: "SEL-0007 deselected, 1 selected".
4. Shift+click `SEL-0004` and run it. Expect: "4 selected".
5. Click Clear selection and run it. Expect: "Selection cleared".
6. Ctrl+click `SEL-0006`, open Move to, pick Todo and run it. Expect: "Moved 1 ticket to Todo", the same text as the toast.

#### A reader

1. Find this machine's LAN address: the first address `hostname -I` prints. On a second computer on the same network, open `http://` followed by that address and `:8791/board` in a browser. This is a reader: the server lets only the machine serving the board write, from its LAN address too.
2. Ctrl+click a card. Expect: the ticket opens in a new browser tab, as a link does, and the card is not filled.
3. Check the page. Expect: no selection bar.
4. Click a card to focus it and press X, Shift+Down and Ctrl+A. Expect: nothing is selected.
5. Right-click a card. Expect: a menu with Open, Copy link and Copy file path, and no Select. Press Escape.
6. Press `?`. Expect: the Keyboard shortcuts modal has no Selection group. Press Escape.

#### Keyboard shortcuts list

1. In the writer window press `?`. Expect: the Keyboard shortcuts modal has a Selection group with four rows: Toggle the focused ticket (X), Extend the selection (Shift with Up or Down), Select the lane's or the group's tickets (Ctrl+A, Command+A on a Mac) and Clear the selection (Esc).
2. Press Escape, open Settings with Ctrl+,, open the Project section and switch Use sprints off, then close Settings and press `?`. Expect: the Selection group is still listed and its third row reads "Select the lane's tickets".
3. Press Escape, switch Use sprints back on in Settings and close it.

#### Sibling work

1. Look at the bar with a card selected. Expect: it holds only Move to and Clear selection. Setting priority, assigning, archiving or deleting a selection of cards is DEV-0172 (US-12), which this ticket does not build, so there is nothing to run for it yet.

### Cleanup

1. Stop the server with Ctrl+C in its terminal.
2. Remove the demo project. Run in any folder:

   ```
   rm -r /tmp/select-cards-demo
   ```
