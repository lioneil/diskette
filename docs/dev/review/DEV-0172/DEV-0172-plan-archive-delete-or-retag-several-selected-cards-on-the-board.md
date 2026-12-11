# Archive, delete or retag selected cards

**Goal:** A writer with cards selected on the board sets their priority, sets or clears their assignee, archives them or deletes them permanently, from the selection bar or from the card menu of a selected card, each action as one write per ticket in board order with one toast.

**Architecture:** The logic the Planning page's batches hold and the board now needs too moves into shared composables: the write with its one retry (`useBatchWrite`), the sentences of an edit batch and a removal batch (`useBatch`), and the Priority and Assign to items of a selection (`useBatchItems`). The board's batch frame is lifted out of `useBoardBatchMoves` into `useBoardBatch`, and a new `useBoardBatchEdits` adds `setField`, `archive` and `remove` on it. `BoardSelectionBar` gains Priority, Assign to and More actions and folds at phone width, and the card menu of a selection gains the same items. The server, the API, the CLI and MCP do not change.

**Tech stack:** Vue 3 `<script setup>`, Vitest with happy-dom (`npm --prefix web test`), ESLint with the local rules, Stylelint, Prettier, cspell and vue-tsc (`npm --prefix web run lint`), the Gesso tokens in `web/src/styles/imago-tokens.css` and `web/src/styles/retro-tokens.css`.

**Spec:** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0172/DEV-0172-spec-archive-delete-or-retag-several-selected-cards-on-the-board.md`. **Mockup:** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0172/mockup/index.html`, approved by the user on 2026-12-11 with pick (a) for the narrow bar.

**Branch:** `feature/DEV-0172-bulk-card-actions`, made from `origin/main` at `81b29757` on 2026-12-11. Every command runs from `/storage/development/lioneil/diskette` unless a step names another folder.

## Global constraints

- Commits are Conventional Commits subjects only, with no trailer and no attribution of any kind, and name no ticket code, phase, task, criterion or docs path in source, tests or commit messages. A commit whose diff is only files under `docs/dev/` may name the code.
- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` before writing code; `docs/wiki/coding/` is an installed copy and is never edited. Every review brief includes `docs/wiki/work/review-checklist.md` verbatim.
- Every implementation brief includes the "Lessons for agent briefs" list from `CLAUDE.md` and the lessons under Briefs and premises, Tests and Testing guides in `docs/wiki/work/retro-lessons.md`.
- Never add a class, a lint suppression or a rule exception only to make lint pass. This work adds no class and no prop: the bar is made of `SelectionBarMenu`, `SelectionBarAction` and `Divider` as `PlanningSelectionBar.vue` is.
- Logic two composables use is a composable, and a pure helper one composable uses is a private function above it in the same file (review checklist, Pure logic). Nothing the Planning page does is copied into a board file; it moves into the shared composables of Task 1 and both pages call them.
- Every composable keeps `@param` and `@returns`, updated for each changed signature. Every new composable is one file with one named export.
- When a shared signature changes, every caller is updated and checked. `usePlanningBatch` keeps its returned `write(code, fields, outcome)`, so `usePlanningBatchEdits.js` and `usePlanningBatchMoves.js` call it as they do. `usePlanningBatchItems` keeps `{ priorityItems, assigneeItems }`, so `usePlanningSelectionBar.js` and `usePlanningRowMenuItems.js` stay as they are. `useBoardBatchMoves` keeps `{ moveTo, progress, isBusy }`, so `useBoardSelectionBar.js`, `useBoardSelectionMenu.js` and `useTicketContextMenu.js` keep reading it.
- Testing effort: no test by default. This plan adds one test file, `web/tests/useBoardBatchEdits.test.js`, for the batch logic across lanes, its refusals and the focus after a removal. No component test is added. The existing `web/tests/useBoardBatchMoves.test.js`, `web/tests/usePlanningBatchEdits.test.js`, `web/tests/usePlanningBatchMoves.test.js`, `web/tests/usePlanningRowMenu.test.js`, `web/tests/PlanningSelectionBar.test.js` and `web/tests/useTicketContextMenu.test.js` run unchanged.
- No em dash or en dash in code, comments, strings or commit messages. US spelling.
- Visible changes approved (mockup approved 2026-12-11): the bar buttons in the order count, Move to, a divider, Priority, Assign to, More actions (icon only), a divider, Clear selection; More actions holding Archive and Delete permanently, only the latter in the danger color; the phone bar at 760 px and narrower that keeps Move to, Priority, More actions and Clear selection, with More actions holding Assign to (a submenu), a separator, Archive and Delete permanently; the card menu of a selection with the heading "3 tickets", Move to, a separator, Priority, Assign to, a separator, Archive and Delete permanently; the confirm dialogs the Planning page already shows. Any other visible difference is a regression to fix.
- User-visible strings, exactly:
  - Bar buttons and items: "Priority", "Assign to", "More actions", "Archive", "Delete permanently". Menu names: "Priority of 3 tickets", "Assign 3 tickets to". Card menu heading: "3 tickets".
  - Count line while a batch runs: "Updating 2 of 3", "Archiving 2 of 3", "Deleting 2 of 3", and the existing "Moving 2 of 3".
  - Priority toasts: "Set priority High on 3 tickets", "Set priority High on 2 of 3 tickets. BRD-0006 changed elsewhere.", "Those tickets already have priority High", and for one selected ticket "Set priority High on BRD-0010" and "BRD-0010 already has priority High".
  - Assign to toasts: "Assigned 3 tickets to maria", "Unassigned 3 tickets", "Those tickets are already assigned to maria", "Those tickets are already unassigned", and for one selected ticket "Assigned BRD-0010 to maria", "Unassigned BRD-0010", "BRD-0010 is already assigned to maria" and "BRD-0010 is already unassigned".
  - Removal toasts: "Archived 3 tickets", "Deleted 2 tickets", "Archived 2 of 3 tickets. No ticket BRD-0007.", and for one selected ticket "Archived BRD-0010" and "Deleted BRD-0010".
  - Refusal of every ticket: "Could not update the tickets.", "Could not archive the tickets.", "Could not delete the tickets." each followed by the server's reason; with one ticket selected, "Could not update BRD-0010." and the like.
  - Archive dialog: "Archive 3 tickets?", "They move to the archived column, hidden from the board.", Cancel and Archive; with one ticket selected, "Archive BRD-0010?" with "It moves to the archived column, hidden from the board." and no list.
  - Delete dialog: "Delete 2 tickets permanently?", "This removes their folders with their documents and comments.", the field "Type 2 to confirm", Cancel and Delete; with one ticket selected, "Delete BRD-0010 permanently?" with "This removes the ticket's folder with its documents and comments." and "Type BRD-0010 to confirm".
- Before hand-off, check each UI task in a real browser: hover, focus, an open menu, the dark theme, a Retro theme and 390 px. happy-dom lays nothing out.
- Any server runs in the foreground and is stopped before the agent finishes.
- The plan's code is untested until its task's test runs. A wrong snippet is fixed by the task's implementer against the real file.

## Code grounding

- Create: `web/src/composables/useBatchWrite.js`: the write of one ticket in a batch, with its one retry on a neighbor's change.
  - Reuse: `write`, `isUnchanged`, `same` and `NEIGHBOR_FIELDS` in `web/src/composables/usePlanningBatch.js`, moved as they are, with the card lookup and the conflict handling passed in. A new file, since `useBatch.js` holds the busy state every reader of `isBusy` imports (`KanbanBoard.vue`, `useCardSelect.js`, `useBoardSelectionKeys.js`) and would otherwise pull in `useTicketWrites` and the tickets API for them.
  - Events and docs: `@param` and `@returns` on `useBatchWrite` and on `write`; a one-sentence description on each private helper.
  - Composable state: none; `write` reads `useTicketWrites().saveEdit` and `toCard`.
  - Tests: `web/tests/usePlanningBatchEdits.test.js` (its conflict case) and `web/tests/useBoardBatchEdits.test.js`; core.
  - Layers: web only; `PATCH /api/v1/tickets/{code}` and `GET /api/v1/tickets/{code}` already do the job.
- Create: `web/src/composables/useBatchItems.js`: the Priority and Assign to items of a selection.
  - Reuse: `shared` and `prefixed` in `web/src/composables/usePlanningBatchItems.js`, moved, with the selection and the card lookup passed in; the rows come from `useFieldMenus` (`radio`, `priorityItems`, `assigneeItems`).
  - Events and docs: `@param` (the selected codes as a ref or getter, read with `toValue()`, and the card lookup) and `@returns`.
  - Composable state: none.
  - Icons: none; the rows carry `prio` for `PriorityMark`, as today.
  - Tests: covered by `web/tests/usePlanningRowMenu.test.js` and `web/tests/PlanningSelectionBar.test.js` on the Planning side, and by User Testing Guide steps 3 and 4 on the board; peripheral.
- Modify: `web/src/composables/useBatch.js`: gains `editSentence` and `removalSentence`.
  - Reuse: the `sentence` function and the text of `removeAll`'s `report` in `web/src/composables/usePlanningBatchEdits.js`, moved; `reasons` is already here; `count` from `useFormat`.
  - Events and docs: the `@returns` block names both.
  - Shared defaults: `usePlanningBatchEdits.js` calls them; `useBoardBatchMoves.js` keeps its own move `summary`, which only moves use.
  - Tests: `web/tests/usePlanningBatchEdits.test.js` runs unchanged; core.
- Modify: `web/src/composables/usePlanningBatch.js`: `write` delegates to `useBatchWrite().write`, passing its `cardOf` and `settleConflict(code, { warn: false })`; `isUnchanged`, `same` and `NEIGHBOR_FIELDS` leave the file.
  - Shared defaults: the returned `write(code, fields, outcome)` keeps its signature.
  - Tests: `web/tests/usePlanningBatchEdits.test.js` and `web/tests/usePlanningBatchMoves.test.js` unchanged; core.
- Modify: `web/src/composables/usePlanningBatchEdits.js`: `sentence` and the removal text come from `useBatch`.
  - Tests: `web/tests/usePlanningBatchEdits.test.js` unchanged; core.
- Modify: `web/src/composables/usePlanningBatchItems.js`: returns `useBatchItems(selected, cardOf)` with the Planning selection and `usePlanningBatch().cardOf`.
  - Shared defaults: `{ priorityItems, assigneeItems }` unchanged for its two callers.
- Create: `web/src/composables/useBoardBatch.js`: the board's batch frame.
  - Reuse: `run` and `cardOf` in `web/src/composables/useBoardBatchMoves.js`, lifted, with `verb`, `report` and `restore` passed in as `usePlanningBatch().run` takes them.
  - Events and docs: `@returns` lists `run`, `cardOf`, `advance`, `progress` and `isBusy`.
  - Composable state: the busy state is `useBatch`'s module-level `progress`; no watcher, timer or listener.
  - Tests: `web/tests/useBoardBatchMoves.test.js` runs unchanged against it; core.
  - Layers: web only.
- Modify: `web/src/composables/useBoardBatchMoves.js`: `moveTo` runs on `useBoardBatch().run`; its `summary` and `restoreFocus` stay.
  - Shared defaults: returns `{ moveTo, progress, isBusy }` as today.
  - Tests: `web/tests/useBoardBatchMoves.test.js` unchanged; core.
- Create: `web/src/composables/useBoardBatchEdits.js`: `setField`, `archive` and `remove` for the board's selection.
  - Reuse: `usePlanningBatchEdits.js` is the model; its sentences and write are the shared ones; the confirmations are `confirmArchiveAll` and `confirmDeleteAll` in `web/src/composables/useTicketRemoval.js`; the removals are `useTicketWrites().archive` and `remove` with `{ isSilent: true }`; the focus is `focusCard` and `focusToggle` in `web/src/composables/useBoardFocus.js`; the lanes as drawn are `useBoardView().openColumns`.
  - Events and docs: `@returns` on the composable; one-sentence descriptions on its private helpers.
  - Composable state: none of its own.
  - Tests: `web/tests/useBoardBatchEdits.test.js`; core.
  - Layers: web only; the server's routes already do the job.
- Modify: `web/src/components/board/BoardSelectionBar.vue`: adds the Priority, Assign to and More actions menus and the phone fold.
  - Props: none new; `SelectionBarMenu` takes `text`, `aria-label`, `items`, `disabled` and `icon-only` as `PlanningSelectionBar.vue` passes them.
  - Reuse: `web/src/components/planning/PlanningSelectionBar.vue`, its Priority, Assignee and More actions menus and its `#priority` slot with `PriorityMark`.
  - Tier and composition: container usage only; `SelectionBar`, `SelectionBarMenu`, `SelectionBarAction`, `Divider`.
  - Classes: none.
  - Icons: `IconSignal`, `IconUser`, `IconEllipsis`, `IconColumns3`, `IconX` exist in `web/src/components/icons/`.
  - Tests: none; User Testing Guide steps 1 to 4 and 7; peripheral.
- Modify: `web/src/composables/useBoardSelectionBar.js`: adds `isPhone`, the items and names of the three menus and their pick handlers.
  - Reuse: `usePlanningSelectionBar.js` (`onPickField`, `moreItems`, `onPickMore`, `priorityLabel`, `assigneeLabel`), with the board's names.
  - Events and docs: the `@returns` block lists every added key.
  - Icons: `IconArchive`, `IconTrash2`, `IconUser` for the More actions rows.
  - Tests: none; peripheral.
- Modify: `web/src/composables/useBoardSelectionMenu.js`: `items()` adds Priority, Assign to, Archive and Delete permanently; `pick` routes their keys to the batch.
  - Reuse: `batchItems` in `web/src/composables/usePlanningRowMenuItems.js`.
  - Events and docs: the docblock names the new items.
  - Icons: `IconSignal`, `IconUser`, `IconArchive`, `IconTrash2`.
  - Tests: `web/tests/useTicketContextMenu.test.js` runs unchanged; peripheral.
- Modify: `web/src/composables/useTicketContextMenu.js`: the docblock sentence about the selection menu names the new items; no code changes, since `pick` already hands every key to `selectionMenu.pick` first.
- Create: `web/src/composables/useBatchEdits.js`: the edit and removal batches both pages run, given the page's parts (added at the whole-ticket review).
  - Reuse: `setField`, `say`, `removeAll`, `archive`, `remove` and the focus search of `usePlanningBatchEdits.js` and `useBoardBatchEdits.js`, which were the same code; each page keeps its own frame, selection, write, place snapshot and focus.
  - Events and docs: `@param` for each part it takes and `@returns`; the focus search is a private pure helper above the composable.
  - Composable state: none.
  - Tests: `web/tests/usePlanningBatchEdits.test.js` and `web/tests/useBoardBatchEdits.test.js`; core.
- Test: `web/tests/useBoardBatchEdits.test.js`: the edit batch across lanes with a skip and a conflict, and the archive batch with a refusal and the focus after it.

Layers for the whole ticket: the server (`internal/`), the API, the CLI and the MCP tools do not change; the batches send `PATCH /api/v1/tickets/{code}` and `DELETE /api/v1/tickets/{code}` (with `?hard=1`), one per ticket, which `editTicket`, `archiveTicket` and `deleteTicket` in `web/src/api/tickets.js` already send.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2 | VP-1 | Task 4 |
| US-2 | AC-7, AC-8, AC-9, AC-11 | VP-2 | Task 1, Task 3, Task 4, Task 5, `web/tests/useBoardBatchEdits.test.js` |
| US-3 | AC-7, AC-8, AC-10, AC-11 | VP-2 | Task 1, Task 3, Task 4, Task 5 |
| US-4 | AC-2, AC-12, AC-14, AC-15 | VP-3 | Task 3, Task 4, `web/tests/useBoardBatchEdits.test.js` |
| US-5 | AC-2, AC-13, AC-14, AC-15 | VP-3 | Task 3, Task 4 |
| US-6 | AC-6 | VP-5 | Task 5 |
| US-7 | AC-16, AC-22, AC-23, AC-25 | VP-3, VP-5 | Task 3, `web/tests/useBoardBatchEdits.test.js` |
| US-8 | AC-15, AC-17, AC-18 | VP-2, VP-3 | Task 2, Task 3, Task 4 |
| US-9 | AC-3, AC-4, AC-5, AC-28 | VP-1 | Task 4 |
| US-10 | AC-19, AC-20, AC-21 | VP-4 | Task 1, Task 3, `web/tests/useBoardBatchEdits.test.js` |
| US-11 | AC-8, AC-24 | VP-2, VP-3, VP-5 | Task 3 |

US-12, US-13 and US-14 are `exists` or `N/A` stories; AC-26 and AC-27 are checked in VP-2, VP-3 and VP-6 against the code that already does them.

## Phase 1: The shared batch logic and the board's batches

The board gains `setField`, `archive` and `remove` on its selection, with the Planning page's logic shared and its tests still passing. Nothing on screen changes yet, so the unit tests prove this slice.

### Task 1: Share the write, the sentences and the items

**Kind:** core (the write and its retry decide what reaches the server)
**Breaking cases:** a 409 on a ticket whose only differences are `hash`, `rank` and `updated` is retried once and written, while one whose title changed is refused and handed to the caller's conflict handling (targets the retry rule losing its neighbor fields in the move); a selection whose cards share no priority checks no row, and one where every card has no assignee checks Unassigned (targets the shared value read with the wrong lookup)

**Files:**

- Create: `web/src/composables/useBatchWrite.js`
- Create: `web/src/composables/useBatchItems.js`
- Modify: `web/src/composables/useBatch.js`
- Modify: `web/src/composables/usePlanningBatch.js`
- Modify: `web/src/composables/usePlanningBatchEdits.js`
- Modify: `web/src/composables/usePlanningBatchItems.js`

**Interfaces:**

- Consumes: `useTicketWrites().saveEdit(code, fields, hash, said) => Promise<{ saved } | { conflict } | { error }>` (the empty `said` makes no toast); `useTicketWrites().toCard(ticket) => object`; `getTicket(code) => Promise<Ticket>` from `@/api/tickets.js`; `useFieldMenus().radio(items)`, `priorityItems(current)`, `assigneeItems(team, current)`; `useBatch().reasons(outcome) => string`; `useFormat().count(n, noun) => string`.
- Produces:

  ```
  useBatchWrite() => {
    write: (code, fields, outcome, { cardOf, onConflict }) => Promise<object | null>
  }
    cardOf: (code: string) => object | undefined
    onConflict: (code: string, fresh: object | null) => Promise<void> | void
    outcome: { moved: string[], refused: { code, conflict?, message? }[] }

  useBatch() => { progress, isBusy, advance, reasons, editSentence, removalSentence }
    editSentence: ({ field, value, one, outcome }) => string
    removalSentence: ({ done, fail, one, outcome }) => string

  useBatchItems(selected, cardOf) => {
    priorityItems: () => MenuItem[],
    assigneeItems: () => MenuItem[],
  }
    selected: MaybeRefOrGetter<string[]>
  ```

- [x] **Step 1: Move the write.** Create `useBatchWrite.js` with `NEIGHBOR_FIELDS`, `same` and `isUnchanged` above `useBatchWrite`, moved from `usePlanningBatch.js` as they are. `write` keeps the body of `usePlanningBatch().write`, in this order: `saveEdit` with `cardOf(code).hash` and `''`; on `result.conflict`, `getTicket(code)` caught to `null`, and one more `saveEdit` with `fresh.hash` when `fresh`, `cardOf(code)` and `isUnchanged(card, toCard(fresh))` all hold; if still `result.conflict`, `await onConflict(code, fresh)`, push `{ code, conflict: true }` and return `null`; on `result.error`, push `{ code, message: result.error.message }` and return `null`; else push `code` to `outcome.moved` and return `result.saved`. In `usePlanningBatch.js`, `write(code, fields, outcome)` calls it with `{ cardOf, onConflict: (c) => settleConflict(c, { warn: false }) }`, and the three helpers and the `getTicket` import leave the file.
- [x] **Step 2: Move the sentences.** In `useBatch.js`, add `editSentence({ field, value, one, outcome })` with the body of `sentence` in `usePlanningBatchEdits.js` (it reads `moved` and `refused` from `outcome`), and `removalSentence({ done, fail, one, outcome })` with the text `removeAll`'s `report` builds today:

  ```
  let text = `${done} ${one ?? count(moved.length, 'ticket')}`;
  if (moved.length === 0) text = `Could not ${fail} ${one ?? 'the tickets'}. ${reasons(outcome)}`;
  else if (refused.length > 0) text = `${done} ${moved.length} of ${moved.length + refused.length} tickets. ${reasons(outcome)}`;
  ```

  `usePlanningBatchEdits.js` calls both and drops its `sentence`; its `say`, its guards and its `report` conditions stay.
- [x] **Step 3: Move the items.** Create `useBatchItems(selected, cardOf)` with `prefixed` above it and `shared(field)` reading `toValue(selected)`, from `usePlanningBatchItems.js`; the team comes from `useMeta().meta.value?.team ?? []`. `usePlanningBatchItems` returns `useBatchItems(usePlanningSelection().selected, usePlanningBatch().cardOf)`.
- [x] **Step 4: Run the Planning tests.** Run in `/storage/development/lioneil/diskette/web`:

  ```
  npx vitest run tests/usePlanningBatchEdits.test.js tests/usePlanningBatchMoves.test.js tests/usePlanningRowMenu.test.js tests/PlanningSelectionBar.test.js
  ```

  Expect every case to pass unchanged.
- [x] **Step 5: Commit.** `refactor(web): share the batch write, sentences and selection items`

### Task 2: The board's batch frame

**Kind:** core (the frame decides that one batch runs at a time and that live reloads wait)
**Breaking cases:** a move started while an edit batch runs sends nothing (targets two frames with two busy states); a move from a card whose element is redrawn in its new lane still puts focus on that card (targets the focused code read after the move)

**Files:**

- Create: `web/src/composables/useBoardBatch.js`
- Modify: `web/src/composables/useBoardBatchMoves.js`

**Interfaces:**

- Consumes: `useBatch() => { progress, isBusy, advance, reasons }`; `useBoardSelection() => { selected }` (codes in board order); `useLiveUpdates() => { hold, release }`; `useMeta() => { canWrite }`; `useBoard() => { tickets }`.
- Produces:

  ```
  useBoardBatch() => {
    progress, isBusy, advance, reasons,
    cardOf: (code) => object | undefined,
    run: (work, { verb, report, restore }) => Promise<void>,
  }
    work: (codes: string[], outcome: { moved, stayed, refused }) => Promise<void>
    verb: 'Moving' | 'Updating' | 'Archiving' | 'Deleting'
    report: (codes, outcome) => void
    restore?: (before: HTMLElement | null, codes: string[]) => Promise<void>
  ```

- [x] **Step 1: Lift the frame.** `run` keeps the body of `useBoardBatchMoves`'s `run`: the guard (`canWrite`, `!isBusy`, a selection), `codes = selected.value.slice()`, `before = document.activeElement`, `progress.value = { done: 0, total: codes.length, verb }`, `hold()`, `await work(codes, outcome)` in a `try` with `progress.value = null` and `release()` in its `finally`, then `report(codes, outcome)`, then `await restore(before, codes)` when given, else a tick and `before.focus({ preventScroll: true })` when `before` is still connected.
- [x] **Step 2: Put the moves on it.** In `useBoardBatchMoves.js`, `moveTo(column)` reads `focusedCode` from `document.activeElement?.closest?.('[data-card]')` before calling `run`, then calls `run(work, { verb: 'Moving', report, restore: (before) => restoreFocus(before, focusedCode, column) })`. Its `report` toasts and announces `summary(outcome, columnTitle(column))` when the outcome holds any code, as today. Its `cardOf` and `run` leave the file.
- [x] **Step 3: Run the board tests.** Run in `/storage/development/lioneil/diskette/web`:

  ```
  npx vitest run tests/useBoardBatchMoves.test.js tests/useTicketContextMenu.test.js
  ```

  Expect every case to pass unchanged.
- [x] **Step 4: Commit.** `refactor(web): lift the board batch frame out of the moves`

### Task 3: Edit, archive and delete the board's selection

**Kind:** core (the batch writes and the focus after a removal)
**Breaking cases:** a priority batch over cards in two lanes with one already holding the value writes the others in board order and counts only them (targets page order lost across lanes and a skipped card counted); an archive of cards in two lanes whose last card has no card below it focuses the card above the first removed card, in the first lane (targets the fallback order of the focus rule)

**Files:**

- Create: `web/src/composables/useBoardBatchEdits.js`
- Test: `web/tests/useBoardBatchEdits.test.js`

**Interfaces:**

- Consumes: `useBoardBatch() => { run, cardOf, advance, isBusy, reasons }` with `run(work, { verb, report, restore })`; `useBatch().editSentence({ field, value, one, outcome })` and `removalSentence({ done, fail, one, outcome })`; `useBatchWrite().write(code, fields, outcome, { cardOf, onConflict })`; `useTicketWrites() => { archive(code, { isSilent }), remove(code, { isSilent }), preview(code, fields), toCard(ticket) }`, where a silent archive or remove resolves `{}` or `{ error }`; `useTicketRemoval(writes) => { confirmArchiveAll(cards), confirmDeleteAll(cards) }` taking `{ code, title, points }[]` and resolving whether the user confirmed; `useBoardSelection() => { selected, isSelected }`; `useBoardView() => { openColumns }`, each `{ name, tickets }` in board order; `useBoardFocus() => { focusCard(code), focusToggle(column) }`; `useToast().toast(text, kind)`; `useAnnounce().announce(text)`; `useMeta() => { canWrite }`.
- Produces: `useBoardBatchEdits() => { setField: (field: 'priority' | 'assignee', value: string) => Promise<void>, archive: () => Promise<void>, remove: () => Promise<void> }`.

- [x] **Step 1: Write the tests.** Model the file on `web/tests/useBoardBatchMoves.test.js` (its `seed`, `ticket`, `select`, `toasts` helpers and the `useLiveUpdates` mock) and mock `useConfirmDialog` as `web/tests/usePlanningBatchEdits.test.js` does, with `editTicket`, `getTicket`, `archiveTicket` and `deleteTicket` mocked from `@/api/tickets.js`. The seed has `DEV-0001` in backlog, `DEV-0002` and `DEV-0003` in todo (in that order), `DEV-0004` in in-progress with priority High, and `DEV-0005` and `DEV-0006` in done. Cases:
  - `writes a priority in board order across lanes and skips a card that has it`: select `DEV-0004`, `DEV-0002`, `DEV-0001`; `setField('priority', 'High')`; expect `editTicket` called for `DEV-0001` then `DEV-0002` with `{ priority: 'High' }` and the cards' hashes, never for `DEV-0004`, and the toast `['Set priority High on 2 tickets', 'success']`.
  - `keeps a card changed elsewhere selected, shows its new values and names it`: `editTicket` rejects `DEV-0002` with status 409, `getTicket` answers `DEV-0002` with the title `Changed elsewhere`; select `DEV-0001`, `DEV-0002`, `DEV-0003`; `setField('priority', 'Low')`; expect the toast `['Set priority Low on 2 of 3 tickets. DEV-0002 changed elsewhere.', 'warning']`, `DEV-0002` still selected, and its card's title `Changed elsewhere`.
  - `archives in board order, keeps a refused card selected and focuses the card below the last archived one`: draw the lanes as the move test's focus block does, with `DEV-0002` and `DEV-0003` drawn in todo; `archiveTicket` rejects `DEV-0005` with the message `no ticket DEV-0005`; select `DEV-0001`, `DEV-0002`, `DEV-0005`; `archive()`; expect `archiveTicket` called for `DEV-0001`, `DEV-0002`, `DEV-0005` in that order, the toast `['Archived 2 of 3 tickets. No ticket DEV-0005.', 'warning']`, `DEV-0005` still selected, `DEV-0001` and `DEV-0002` off the board, and focus on `[data-card="DEV-0003"]`. The last archived card in board order is `DEV-0002`, and `DEV-0003` is below it in todo.
  - `sends nothing and keeps the selection when the user cancels`: the confirm resolves false; select `DEV-0002`, `DEV-0003`; `remove()`; expect no `deleteTicket` call, both still selected, and the confirm asked with `typed: '2'`.
- [x] **Step 2: Implement.** `useBoardBatchEdits.js` mirrors `usePlanningBatchEdits.js`:
  - `say(text, refused)` toasts as a warning when any ticket was refused, else as a success, and announces the same text.
  - `setField(field, value)` runs the frame with the verb `Updating`. Inside, a card whose `(card[field] ?? '') === value` goes to `outcome.stayed` with no write and no step of `progress`; for the rest, `advance(i + 1, rest.length)`, skip a code that `cardOf` no longer finds or that `isSelected` no longer holds (a filter or a collapse hid it during the batch, as `moveTo` skips it), and `write(code, { [field]: value }, outcome, { cardOf, onConflict })`. `onConflict(code, fresh)` calls `preview(code, toCard(fresh))` when `fresh` is not null. `report` says `editSentence(...)` when the outcome holds any code, with `one` set to the code when one ticket is selected.
  - `archive()` and `remove()` share one `removeAll(verb, confirm, erase, words)`, which returns at once when the viewer cannot write, a batch runs or nothing is selected. It snapshots the selected cards as `{ code, title, points }`, and for each code its lane name and the codes drawn in that lane (`openColumns` by `card.column`), and the opener (`document.activeElement`), then awaits `confirm(cards)` and returns when it is false. The work calls `erase(code, { isSilent: true })` per code in board order with `advance`, skipping a code `cardOf` no longer finds, and records `{ code, message: result.error.message }` for an error and the code in `moved` otherwise. `report` says `removalSentence({ ...words, one, outcome })` when any code was moved or refused. `restore` waits a tick and focuses, from the snapshots, the first code after the last removed code in its lane that was not removed (`focusCard`), else the nearest code before the first removed code in its lane that was not removed (`focusCard`), else `focusToggle` of that first lane; with nothing removed, the opener when still connected, else `before`.
  - `archive` passes `'Archiving'`, `confirmArchiveAll`, `writes.archive` and `{ done: 'Archived', fail: 'archive' }`; `remove` passes `'Deleting'`, `confirmDeleteAll`, `writes.remove` and `{ done: 'Deleted', fail: 'delete' }`.
- [x] **Step 3: Run the tests.** Run in `/storage/development/lioneil/diskette/web`:

  ```
  npx vitest run tests/useBoardBatchEdits.test.js tests/useBoardBatchMoves.test.js
  ```

  Expect every case to pass. Then break the focus fallback (make `restore` skip the card below) and run the archive case again to see it fail, and restore the line.
- [x] **Step 4: Commit.** `feat(web): edit, archive and delete the board's selected cards`

### Testing

- [x] **Unit** · `web/tests/useBoardBatchEdits.test.js`: the priority batch across lanes with a skip, the conflict kept selected and refreshed, the archive with a refusal and the focus below, the cancelled delete. The Planning and board tests named in Global constraints pass unchanged.
- [x] **Feature** · N/A: the web board has no feature-level suite; the Phase 2 Manual drives the batches in a real browser.
- [x] **Verification** · Run the full web suite, lint and build from `/storage/development/lioneil/diskette/web`, with no failure and no warning:

  ```
  npm test
  npm run lint
  npm run lint:rules
  npm run build
  ```

  The spec's VP items are proved in Phase 2, where the UI reaches these batches. 2026-12-11: 240 files and 2750 tests passed, lint, lint:rules (260 passed) and build exit 0 (142 KB gzipped).

##### Manual *(covers no VP: the UI calls the batches in Phase 2)*

N/A: nothing on screen changes in this phase.

## Phase 2: The bar and the card menu

The bar gains Priority, Assign to and More actions with the phone fold, and the card menu of a selection gains the same items, so a writer reaches every batch of Phase 1.

### Task 4: The bar's menus and fold

**Kind:** peripheral (UI wiring onto the Phase 1 batches)
**Breaking cases:** at exactly 760 px the bar folds and at 761 px it does not (targets the media query's edge); a pick from Assign to inside More actions at phone width sets the assignee and not the priority (targets the `assignee:` key routed through the More actions handler)

**Files:**

- Modify: `web/src/components/board/BoardSelectionBar.vue`
- Modify: `web/src/composables/useBoardSelectionBar.js`

**Interfaces:**

- Consumes: `useBoardBatchEdits() => { setField, archive, remove }`; `useBatchItems(selected, cardOf) => { priorityItems, assigneeItems }` with `useBoardSelection().selected` and `useBoardBatch().cardOf`; `useMediaQuery(query) => Ref<boolean>`.
- Produces: `useBoardSelectionBar()` adds `isPhone`, `priorityItems`, `assigneeItems`, `moreItems`, `priorityLabel`, `assigneeLabel`, `onPickField(key)`, `onPickMore(key)` to what it returns today.

- [x] **Step 1: The composable.** Mirror `usePlanningSelectionBar.js`: `isPhone = useMediaQuery('(max-width: 760px)')`; `priorityLabel` is `Priority of ${count} tickets` and `assigneeLabel` is `Assign ${count} tickets to`; `onPickField(key)` splits `field:value` on the first colon and calls `setField` a tick later; `moreItems()` is, while `isPhone`, `{ key: 'assignee', label: 'Assign to', icon: IconUser, submenu: assigneeItems(), submenuLabel: assigneeLabel }` and `{ separator: true }`, then always `{ key: 'archive', label: 'Archive', icon: IconArchive }` and `{ key: 'delete', label: 'Delete permanently', icon: IconTrash2, danger: true }`; `onPickMore(key)` a tick later calls `archive()`, `remove()`, or `setField('assignee', …)` for an `assignee:` key. Update the docblock and `@returns`.
- [x] **Step 2: The component.** In `BoardSelectionBar.vue`, after Move to and its `Divider`, add `SelectionBarMenu` Priority (`text="Priority"`, `:aria-label="priorityLabel"`, `#icon` `IconSignal`, `#priority` slot with `PriorityMark :level="item.prio"`), `SelectionBarMenu` Assign to with `v-if="!isPhone"` (`text="Assign to"`, `:aria-label="assigneeLabel"`, `#icon` `IconUser`), and `SelectionBarMenu` More actions (`text="More actions"`, `icon-only`, `aria-label="More actions"`, `#icon` `IconEllipsis`), each `:disabled="isBusy"`, as `PlanningSelectionBar.vue` draws them; then the existing `Divider` and Clear selection. Update the docblock.
- [x] **Step 3: Check it in a real browser.** Serve a demo board in the foreground, select three cards, and check at 1440 px, 700 px, 500 px and 390 px in the light, dark and Retro Dark themes: the order of the buttons, the labels hiding when the bar does not fit, the fold at 390 px, More actions as a bottom sheet at 390 px, hover and focus on each button, no sideways page scroll. Stop the server.
- [x] **Step 4: Commit.** `feat(web): set priority, assign, archive and delete from the board's selection bar`

Covered by: User Testing Guide steps 1 to 4 and 7.

### Task 5: The card menu of a selection

**Kind:** peripheral (menu items and their routing)
**Breaking cases:** Archive picked from the menu of a selected card archives the whole selection and never asks the one-card question for that card alone (targets the key falling through to the one-card handler); Priority picked from the menu of a card that is not selected changes that card alone (targets the batch taking a menu it does not own)

**Files:**

- Modify: `web/src/composables/useBoardSelectionMenu.js`
- Modify: `web/src/composables/useTicketContextMenu.js` (docblock only)

**Interfaces:**

- Consumes: `useBoardBatchEdits() => { setField, archive, remove }`; `useBatchItems(selected, cardOf) => { priorityItems, assigneeItems }`; `useBoardBatchMoves() => { moveTo, isBusy }`.
- Produces: `useBoardSelectionMenu()` keeps `{ isBatch, items, pick, menuLabel }`.

- [x] **Step 1: The items.** `items()` keeps the heading and Move to, then adds `{ separator: true }`, `{ key: 'priority', label: 'Priority', icon: IconSignal, submenu: priorityItems(), submenuLabel: \`Priority of ${count} tickets\`, disabled: isBusy }`, `{ key: 'assignee', label: 'Assign to', icon: IconUser, submenu: assigneeItems(), submenuLabel: \`Assign ${count} tickets to\`, disabled: isBusy }`, `{ separator: true }`, `{ key: 'archive', label: 'Archive', icon: IconArchive, disabled: isBusy }` and `{ key: 'delete', label: 'Delete permanently', icon: IconTrash2, danger: true, disabled: isBusy }`, as `batchItems` in `usePlanningRowMenuItems.js` lists them.
- [x] **Step 2: The picks.** `pick(code, key)` returns false when `!isBatch(code)`; otherwise it routes `lane:` to `moveTo` as today, `priority:` and `assignee:` keys to `setField(field, value)` (split on the first colon, so `assignee:` clears), `archive` to `archive()` and `delete` to `remove()`, and returns true. `useTicketContextMenu.js` already runs `pick` a tick after the menu closes and calls `selectionMenu.pick` before its one-card handling, so only its docblock changes: the selection menu now sets the priority or the assignee, archives and deletes as well as moving, and all of it is disabled while a batch runs.
- [x] **Step 3: Run the menu tests.** Run in `/storage/development/lioneil/diskette/web`:

  ```
  npx vitest run tests/useTicketContextMenu.test.js
  ```

  Expect every case to pass unchanged. Then check in a real browser that the menu of a selected card lists the items in order, opens with Shift+F10, and that each item acts on the whole selection.
- [x] **Step 4: Commit.** `feat(web): bulk priority, assign, archive and delete in the card menu of a selection`

Covered by: User Testing Guide steps 5 and 14.

### Task 6: Review fixes

**Kind:** core (the shared batches and the focus after an edit the filters hide)
**Breaking cases:** with the board filtered to unassigned cards, assigning the selection to maria hides every edited card and the bar leaves, and focus goes to the fold button of the first card's lane (targets focus falling to the page body); archiving `DEV-0003` and `DEV-0004` focuses `DEV-0002`, and archiving `DEV-0001` and `DEV-0004` focuses the Backlog fold button (targets the two fallbacks of the removal focus)

**Files:**

- Create: `web/src/composables/useBatchEdits.js`
- Modify: `web/src/composables/usePlanningBatchEdits.js`, `web/src/composables/useBoardBatchEdits.js`, `web/src/composables/useBoardBatch.js`, `web/src/composables/useBatchItems.js`, `web/src/composables/usePlanningSelectionBar.js`, `web/src/composables/usePlanningRowMenuItems.js`, `web/src/composables/useBoardSelectionBar.js`, `web/src/composables/useBoardSelectionMenu.js`, `web/src/components/board/BoardSelectionBar.vue`, `web/src/composables/useTicketContextMenu.js`, `web/src/composables/useBatch.js`, `web/src/composables/useTicketRemoval.js`
- Test: `web/tests/useBoardBatchEdits.test.js`

**Interfaces:**

- Produces:

  ```
  useBatchEdits({ frame, selected, write, skip, placeOf, focusCode, focusPlace }) => { setField, archive, remove }
    frame: { run, cardOf, advance, isBusy }   the page's batch frame
    selected: Ref<string[]>                   the page's selection, in its order
    write: (code, fields, outcome) => Promise<object | null>
    skip?: (code) => boolean                  a ticket the page stopped showing during an edit batch
    placeOf: (code) => { place, codes: string[] }   where a ticket is drawn, and the codes drawn there
    focusCode: (code) => void | Promise<void>
    focusPlace: (place) => void | Promise<void>
  useBatchItems(selected, cardOf) adds:
    removalItems: ({ disabled }?) => MenuItem[]   Archive, then Delete permanently in the danger color
    pickOf: (key) => { field, value } | null      a `priority:` or `assignee:` key split on its first colon
  ```

- [x] **Step 1: Share the edit and removal batches.** Create `useBatchEdits.js` from the body both edit composables hold today: `say`, `setField` (the skip of a ticket that has the value, the loop with `advance`, `skip(code)` when given, the report through `editSentence`), `removeAll` (the guard, the cards for the confirmation, the place snapshot through `placeOf`, the opener, the loop through `erase(code, { isSilent: true })`, the report through `removalSentence`, the restore), `archive` and `remove`. The focus search is a pure helper above the composable that returns the kept code after the last removed code in its place, else the kept code before the first removed code in its place, else null; the restore calls `focusCode` with it, or `focusPlace` with the first removed code's place when it is null, or the opener when nothing was removed. `usePlanningBatchEdits` passes its frame, `usePlanningSelection().selected`, `frame.write`, a place of the group and its shown rows, and focus through `rowSelector` and `chevronSelector`. `useBoardBatchEdits` passes its frame, the board selection, the shared write with its `cardOf` and `onConflict`, `skip` as a code `isSelected` no longer holds, a place of the lane and its drawn codes from `openColumns`, `focusCard` and `focusToggle`.
- [x] **Step 2: Keep focus when the filters hide an edit.** The board frame's default restore in `useBoardBatch.js` follows `restoreFocus` in `usePlanningBatch.js`: after a tick, focus the element that had it when it is still connected and the bar is not leaving (the bar is leaving when the selection is empty and that element is inside `[role="toolbar"]`); else focus the first code of the batch whose card is drawn (`focusCard`); else `focusToggle` of the lane of the batch's first card.
- [x] **Step 3: Share the menu rows and the pick split.** `useBatchItems` gains `removalItems` and `pickOf`. `usePlanningSelectionBar.js`, `usePlanningRowMenuItems.js`, `useBoardSelectionBar.js` and `useBoardSelectionMenu.js` build their Archive and Delete permanently rows with `removalItems` and split their `priority:` and `assignee:` keys with `pickOf`. The labels of each page stay as they are.
- [x] **Step 4: The bar's small fixes.** In `BoardSelectionBar.vue` the divider after Move to takes `v-if="!isPhone"`, as the approved mockup hides it at 760 px and narrower. In `useBoardSelectionBar.js` the two menu names count with `useFormat().count`: "Priority of 1 ticket" and "Assign 1 ticket to" for one card, "Priority of 3 tickets" and "Assign 3 tickets to" for three. Rewrap the comment lines past 120 columns in `useTicketContextMenu.js` (the selection menu sentences) and `useBatch.js`. The docblock of `useTicketRemoval` names every caller: the drawer, the board card menu, the Epics menu, the Planning row menu and both pages' batches.
- [x] **Step 5: The tests.** In `web/tests/useBoardBatchEdits.test.js`, the `archiveTicket` mocks stop removing cards from `useBoard().tickets`, which `useTicketWrites().archive` does itself, so the check that archived cards are off the board can fail. Add `archiving DEV-0003 and DEV-0004 focuses DEV-0002, the card above the first` and `archiving DEV-0001 and DEV-0004 focuses the Backlog fold button`, and `an edit the filters hide puts focus on the fold button of the first card's lane`, with the board filtered to unassigned cards, `DEV-0002` and `DEV-0003` selected and the Assign to pick `maria` started from a bar button.
- [x] **Step 6: Run and commit.** Run in `/storage/development/lioneil/diskette/web`: `npm test`, `npm run lint`, `npm run lint:rules`. Commit as `refactor(web): share the edit and removal batches of both pages` for Steps 1 and 3 and `fix(web): keep focus and the phone bar right after a board batch` for Steps 2, 4 and 5.

### Testing

- [x] **Unit** · N/A: Phase 1's `web/tests/useBoardBatchEdits.test.js` covers the logic; these tasks wire it to the bar and the menu.
- [x] **Feature** · N/A: the web board has no feature-level suite.
- [x] **Verification** · Spec VP-1 to VP-6. Run the full web suite, lint, the lint rules and the build from `/storage/development/lioneil/diskette/web` with no failure and no warning, then drive the Manual below in headless Chrome at 1440 px and 390 px, light and dark; tick only after Verified when holds for every VP (use the `verification` skill).
  - 2026-12-11: suite on af0ec71e, 240 files and 2753 tests passed (controller run); lint, lint:rules and the build exit 0 in the fix run on af0ec71e, to run again after sign-off. The guide was driven in headless Chrome at 1440, 700, 500 and 390 px, light, dark and Retro Dark, 19 steps, 3 corrected and re-driven, no defect. VP-6 was driven from a second LAN address.
  - AC-1: pass (VP-1)
  - AC-2: pass (VP-1)
  - AC-3: pass (VP-1)
  - AC-4: pass (VP-1)
  - AC-5: pass (VP-1)
  - AC-6: pass (VP-5)
  - AC-7: pass (VP-2)
  - AC-8: pass (VP-2, VP-5)
  - AC-9: pass (VP-2)
  - AC-10: pass (VP-2)
  - AC-11: pass (VP-2)
  - AC-12: pass (VP-3)
  - AC-13: pass (VP-3)
  - AC-14: pass (VP-3)
  - AC-15: pass (VP-3)
  - AC-16: pass (VP-3, VP-5)
  - AC-17: pass (VP-2, VP-3)
  - AC-18: pass (VP-2)
  - AC-19: pass (VP-4)
  - AC-20: pass (VP-4)
  - AC-21: pass (VP-4)
  - AC-22: pass (VP-2, VP-5)
  - AC-23: pass (VP-3, VP-5)
  - AC-24: pass (VP-2, VP-3, VP-5)
  - AC-25: pass (VP-5)
  - AC-26: pass (VP-2, VP-3)
  - AC-27: pass (VP-6)
  - AC-28: pass (VP-1)

##### Manual *(covers VP-1, VP-2, VP-3, VP-4, VP-5 and VP-6)*

1. Build and seed: run `make build` in `/storage/development/lioneil/diskette`, then `sh /tmp/claude-1000/s/263099521534/scratchpad/board-demo-seed.sh`, which makes the project BRD at `/tmp/claude-1000/s/263099521534/scratchpad/board-demo` with the team lioneil and maria and the tickets `BRD-0001` to `BRD-0012` across the five lanes.
2. Serve it in the foreground from `/tmp/claude-1000/s/263099521534/scratchpad/board-demo`: `/storage/development/lioneil/diskette/diskette serve --port 8795`, and open `http://127.0.0.1:8795/board`.
3. Select `BRD-0001`, `BRD-0005` and `BRD-0006` with Ctrl+click. Expect the bar "3 selected · 14 points" and its buttons in the approved order (VP-1). Resize to 700 px and expect the fold (Assign to gone from the bar, the labels still shown), then to 500 px and 390 px and expect every button as its icon alone, with no sideways scroll at any width.
4. Pick Low from Priority: expect one PATCH, for `BRD-0005`, and the toast "Set priority Low on 1 ticket"; pick Low again: no request and "Those tickets already have priority Low"; pick maria from Assign to: three PATCHes in board order and "Assigned 3 tickets to maria"; pick Unassigned, filter Assignee to Unassigned in the page header and pick maria again: expect the three cards and the bar gone and focus on the Backlog fold button, then clear the filter and select the three again; read each toast from the live region (VP-2).
5. With live updates blocked, run `diskette edit BRD-0006 --title "Changed from the terminal"` in the demo folder and pick Critical: expect "Set priority Critical on 2 of 3 tickets. BRD-0006 changed elsewhere." as a warning and all three still selected (VP-4).
6. Select `BRD-0001`, `BRD-0002` and `BRD-0005`, Archive from More actions, Cancel, then Archive and confirm: expect three DELETEs in that order, "Archived 3 tickets", the lane counts updated and focus on `BRD-0006` (VP-3). Delete permanently `BRD-0011` and `BRD-0012`: expect "Type 2 to confirm", two `?hard=1` requests, "Deleted 2 tickets" and focus on the Done lane's fold button (VP-3).
7. Open the menu of a selected card with Shift+F10 and expect the heading, Move to, Priority, Assign to, Archive and Delete permanently; drive a Priority pick and an Archive from it with the keyboard only (VP-5).
8. A viewer: the server lets every request from this machine write, so confirm `v-if="canWrite"` on `BoardSelectionBar.vue` and `canWrite` in `isBatch`, and that a request from another host is answered 403 by `canWrite` in `internal/httpserver/server.go` (VP-6).
9. Stop the server with Ctrl+C and remove the demo folder.

## User Testing Guide

*Rehearsed 2026-12-11: driven once, 3 steps corrected and re-driven.*
*Needs you: starting the server (Setup step 3).*

The guide covers setting the priority and assignee of several cards, archiving and deleting them, the refusals, the card menu, the keyboard path, the phone bar and the live updates, on a demo project. It runs with a real mouse; steps that change the window width use the browser's responsive mode.

### Setup

1. Already run for you. Build the app. Run in `/storage/development/lioneil/diskette`:

   ```
   make build
   ```

2. Already run for you. Make the demo project. The script is saved at `/tmp/claude-1000/s/263099521534/scratchpad/board-demo-seed.sh`; run it with `sh` to make the demo at `/tmp/claude-1000/s/263099521534/scratchpad/board-demo` from scratch each time. It writes this:

   ```
   #!/bin/sh
   set -e
   bin=/storage/development/lioneil/diskette/diskette
   demo=/tmp/claude-1000/s/263099521534/scratchpad/board-demo
   rm -rf "$demo"
   mkdir -p "$demo"
   cd "$demo"
   $bin init --key BRD --name Board
   $bin team add lioneil --name "Lioneil"
   $bin team add maria --name "Maria"
   $bin new "Backlog stale one" --points 3 --priority Low --column backlog
   $bin new "Backlog stale two" --points 5 --assignee lioneil --column backlog
   $bin new "Backlog keep" --points 2 --column backlog
   $bin new "Todo first" --points 1 --priority High --assignee maria --column todo
   $bin new "Todo second" --points 8 --column todo
   $bin new "Todo third" --points 3 --priority Low --assignee lioneil --column todo
   $bin new "Todo fourth" --points 2 --column todo
   $bin new "Doing first" --points 5 --priority High --column in-progress
   $bin new "Doing second" --points 3 --column in-progress
   $bin new "Review only" --points 2 --column review
   $bin new "Done old" --points 1 --column done
   $bin new "Done older" --points 2 --column done
   ```

   Expect `BRD-0001` to `BRD-0012`: three in Backlog, four in Todo, two in In Progress, one in Review and two in Done, each lane in the order created. Tickets made without `--priority` are Medium.

3. Serve it in the foreground. Run in `/tmp/claude-1000/s/263099521534/scratchpad/board-demo`:

   ```
   /storage/development/lioneil/diskette/diskette serve --port 8795
   ```

   Open `http://127.0.0.1:8795/board` in a window 1440 px wide, with the browser's developer tools open on the Network tab.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5 and VP-6)*

1. Ctrl+click (Cmd+click on a Mac) `BRD-0001` in Backlog, then `BRD-0005` and `BRD-0006` in Todo. Expect the bar "3 selected · 14 points" with, in order, Move to, a divider, Priority, Assign to, More actions (icon only), a divider and Clear selection.
2. Make the window 700 px wide. Expect the bar to fold: Move to, Priority, More actions and Clear selection, with Assign to gone from the bar and the labels still shown. Make it 500 px wide. Expect every button as its icon alone, no sideways page scroll, and a tooltip with its name on hover, for example "Priority". Make it 1440 px wide again.
3. Open Priority. Expect Critical, High, Medium, Low and Trivial with their priority marks and none checked, since the three cards have Low, Medium and Low. Pick Low. Expect one PATCH request in the Network tab, for `BRD-0005`, the toast "Set priority Low on 1 ticket", the three cards still selected, and focus back on Priority. Open Priority again, expect Low checked, and pick it. Expect no request and the toast "Those tickets already have priority Low".
4. Open Assign to. Expect lioneil, maria and Unassigned with none checked. Pick maria. Expect three PATCH requests in the order `BRD-0001`, `BRD-0005`, `BRD-0006`, the count reading "Updating 2 of 3" while they run, and the toast "Assigned 3 tickets to maria". Open Assign to and pick Unassigned. Expect "Unassigned 3 tickets". Pick Unassigned again. Expect no request and "Those tickets are already unassigned".
5. An edit the filter hides. Open Assignee in the page header and pick Unassigned. Expect `BRD-0001`, `BRD-0005` and `BRD-0006` still shown and selected. Open Assign to on the bar and pick maria. Expect "Assigned 3 tickets to maria", the three cards gone from view, the bar gone, and focus on the Backlog lane's fold button. Press Clear in the page header. Expect the three cards back and unselected. Ctrl+click `BRD-0001`, `BRD-0005` and `BRD-0006` again.
6. Right click `BRD-0005`. Expect the menu titled "3 tickets" with Move to, a separator, Priority and Assign to, a separator, Archive and Delete permanently, the last in the danger color. Open Priority and pick High. Expect three requests, the toast "Set priority High on 3 tickets", and focus on `BRD-0005`.
7. A refusal. In the Network tab block requests matching `*/api/v1/events*`, reload the page so the open live connection drops, and Ctrl+click `BRD-0001`, `BRD-0005` and `BRD-0006` again. Then run in `/tmp/claude-1000/s/263099521534/scratchpad/board-demo`:

   ```
   /storage/development/lioneil/diskette/diskette edit BRD-0006 --title "Changed from the terminal"
   ```

   Open Priority on the bar and pick Critical. Expect the toast, as a warning, "Set priority Critical on 2 of 3 tickets. BRD-0006 changed elsewhere.", `BRD-0006` showing its new title, and all three cards still selected. Unblock the events.
8. Make the window 390 px wide with touch emulation. Expect the bar to show, as icons, Move to, Priority, More actions, a divider and Clear selection, with no sideways page scroll. Open More actions. Expect a bottom sheet with Assign to, a separator, Archive and Delete permanently. Open Assign to in the sheet and pick lioneil. Expect "Assigned 3 tickets to lioneil". Make the window 1440 px wide and turn touch emulation off.
9. Open Settings, set Theme to Dark, then to Retro Dark. In each, open More actions and choose Archive. Expect the dialog "Archive 3 tickets?" with "They move to the archived column, hidden from the board.", the three cards listed with code, title and points, and Cancel focused. Press Escape. Expect no request, focus on More actions and the selection kept. Set Theme back to Light.
10. Press Clear selection. Select `BRD-0001` and `BRD-0002` in Backlog and `BRD-0005` in Todo. Open More actions, choose Archive and press Archive. Expect three DELETE requests in the order `BRD-0001`, `BRD-0002`, `BRD-0005`, "Archiving 2 of 3" while they run, the three cards gone, the bar gone, the toast "Archived 3 tickets", Backlog counting 1 and Todo 3, and focus on `BRD-0006`, the card below `BRD-0005`.
11. A refused removal. Block `*/api/v1/events*` again, reload the page so the open live connection drops, then run in the demo folder:

    ```
    /storage/development/lioneil/diskette/diskette delete BRD-0007 --hard --yes
    ```

    Select `BRD-0006` and `BRD-0007` in Todo and `BRD-0009` in In Progress, and archive them from More actions. Expect `BRD-0006` and `BRD-0009` gone, `BRD-0007` still shown and selected, the toast, as a warning, "Archived 2 of 3 tickets. No ticket BRD-0007.", and focus on `BRD-0004`: `BRD-0009` has no card below it, so focus goes to the card above `BRD-0006`. Unblock the events and reload the page; `BRD-0007` is gone.
12. Select `BRD-0011` and `BRD-0012` in Done. Open More actions and choose Delete permanently. Expect "Delete 2 tickets permanently?" with "This removes their folders with their documents and comments.", the two cards listed, "Type 2 to confirm" focused and Delete disabled. Type 1 and expect Delete still disabled; type 2 instead and expect it enabled, then press it. Expect two DELETE requests ending `?hard=1`, the toast "Deleted 2 tickets", and focus on the Done lane's fold button, since the lane is empty.
13. One card. Select only `BRD-0010` in Review. Open Priority and pick Trivial. Expect "Set priority Trivial on BRD-0010". Open More actions and choose Archive. Expect "Archive BRD-0010?" with "It moves to the archived column, hidden from the board." and no list. Press Archive. Expect "Archived BRD-0010" and focus on the Review lane's fold button.
14. The keyboard. Focus `BRD-0003` and press X, then focus `BRD-0004` and press X. Press Tab until focus reaches the bar, then Right until Priority has focus. Press Enter, then Enter on Critical. Expect "Set priority Critical on 2 tickets" and focus on Priority. Press Left to Move to, then Right until More actions has focus, then Enter, and Escape. Expect focus back on More actions.
15. Focus `BRD-0004` and press Shift+F10. Expect the menu titled "2 tickets". Choose Archive and confirm with the keyboard. Expect "Archived 2 tickets" and focus on the Backlog lane's fold button: `BRD-0004` has no card below it in Todo and `BRD-0003` has none above it in Backlog. Read the live region, or a screen reader, at steps 3, 4, 10 and 15, and expect each toast's sentence announced once.
16. Live updates. Select `BRD-0008` in In Progress, then run in the demo folder:

    ```
    /storage/development/lioneil/diskette/diskette edit BRD-0008 --priority Low
    ```

    Expect `BRD-0008` to show Low and stay selected. Then run:

    ```
    /storage/development/lioneil/diskette/diskette delete BRD-0008 --yes
    ```

    Expect `BRD-0008` gone and the bar gone with it.

### Checked for you

- A viewer, checked 2026-12-11: the server lets a request write only from the address it was reached on (`canWrite` in `internal/httpserver/server.go`), so the board was reached from this machine's second LAN address, 192.168.1.42, at 192.168.1.63:8796. The meta reported `can_write` false, a PATCH and a DELETE of `BRD-0005` were answered 403, Ctrl+click on two cards drew no bar, and the card menu held only Open, Copy link and Copy file path. To repeat it, serve the demo with `--host 0.0.0.0 --port 8796` and open the machine's LAN address on port 8796 from another device.

### Cleanup

1. Stop the server with Ctrl+C.
2. Remove the demo project. Run in any folder:

   ```
   rm -rf /tmp/claude-1000/s/263099521534/scratchpad/board-demo
   ```
