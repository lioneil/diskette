# Archive, delete or retag selected Planning rows

**Goal:** A writer with rows selected on the Planning page sets their priority, sets or clears their assignee, archives them or deletes them permanently, from the selection bar or from the row menu of a selected row, each action as one write per ticket in page order with one toast.

**Architecture:** The batch frame of `usePlanningBatchMoves` (one batch at a time, the live reloads held, the retrying `write`, the refusal reasons, the focus restore) is lifted into `usePlanningBatch`, and a new `usePlanningBatchEdits` adds `setField`, `archive` and `remove` on it. `useTicketWrites.archive` and `remove` gain a silent mode so a batch makes one toast, and `useTicketRemoval` gains the two batch confirmations. `PlanningSelectionBar` gains Priority, Assignee and More actions, folds at phone width, and `SelectionBar` hides every label while the labelled bar would overflow. The row menu of a selected row gains the same items. The server, the API, the CLI and MCP do not change.

**Tech stack:** Vue 3 `<script setup>`, Vitest with happy-dom (`npm --prefix web test`), ESLint with the local rules, Stylelint, Prettier, cspell and vue-tsc (`npm --prefix web run lint`), the Gesso tokens in `web/src/styles/imago-tokens.css` and `web/src/styles/retro-tokens.css`.

**Spec:** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0090/DEV-0090-spec-archive-delete-or-retag-several-selected-rows-on-the.md`. **Mockup:** `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0090/mockup/index.html`, built in Phase 1 and approved by the user on 2026-12-10.

**Branch:** `feature/DEV-0090-archive-delete-or-retag-planning-rows`, made from `origin/main` at `a51492ee` on 2026-12-10. Every command runs from `/storage/development/lioneil/diskette` unless a step names another folder.

## Global constraints

- Commits are Conventional Commits subjects only, with no trailer and no attribution of any kind, and name no ticket code, phase, task, criterion or docs path in source, tests or commit messages. A commit whose diff is only files under `docs/dev/` may name the code.
- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` before writing code; `docs/wiki/coding/` is an installed copy and is never edited. Every review brief includes `docs/wiki/work/review-checklist.md` verbatim.
- Every implementation brief includes the "Lessons for agent briefs" list from `CLAUDE.md` and the lessons under Briefs and premises, Tests and Testing guides in `docs/wiki/work/retro-lessons.md`.
- Never add a class, a lint suppression or a rule exception only to make lint pass; use the primitive's prop or fix the markup. This work adds no class: `SelectionBarAction.vue` keeps `selection-bar-action`, `selection-bar-action-icon-only`, `selection-bar-action-text` and `selection-bar-action-trailing`.
- A prop a factory in `web/src/props/` declares comes from that factory, with no exception. This work adds no prop; it adds a provide and inject pair, `useSelectionBarCompact`.
- Every composable and helper keeps `@param` and `@returns`, updated for each changed signature. A composable reads a ref or getter input with `toValue()`. Every new composable is one file with one named export.
- When a shared signature changes, every caller is updated and checked: `useTicketWrites().archive` and `remove` are called only from `useTicketRemoval.js` (`confirmArchive`, `confirmDelete`), which the drawer (`useTicketActions.js`), the board card menu (`useTicketContextMenu.js`), the Epics menu (`useEpicsMenu.js`) and the Planning row menu (`usePlanningRowMenu.js`) call, so a second optional argument leaves every one of them as it is. `usePlanningBatchMoves` keeps its returned shape, so `usePlanningSelectionKeys.js`, `usePlanningSortable.js`, `usePlanningRowSelect.js` and `PlanningRow.vue`, which read its `isBusy`, stay as they are.
- Testing effort: no test by default. This plan adds one test file, `web/tests/usePlanningBatchEdits.test.js`, for the business logic of the batches, and updates the existing cases whose expectations change. No component test is added; the menus, the dialogs, the fold and the label hiding are checked in a real browser.
- No em dash or en dash in code, comments, strings or commit messages. US spelling.
- Visible changes approved (mockup approved 2026-12-10): the bar buttons in the order of the spec's first criterion; "Assignee" as the button text; the confirm dialog's list of code, title and points; icon-only buttons below the width the labels need; the phone bar that keeps Move to sprint, Priority, More actions and Clear selection, with a divider only before Clear selection, and More actions holding the rest. Any other visible difference is a regression to fix.
- User-visible strings, exactly:
  - Count line while a batch runs: "Updating 2 of 3", "Archiving 2 of 3", "Deleting 2 of 3", and the existing "Moving 2 of 3".
  - Submenu and menu names: "Priority of 3 tickets", "Assignee of 3 tickets"; the row menu heading "3 tickets"; the bar buttons "Priority", "Assignee", "More actions"; the items "Archive" and "Delete permanently".
  - Priority toasts: "Set priority High on 3 tickets", "Set priority High on 2 of 3 tickets. DEV-0044 changed elsewhere.", "Those tickets already have priority High", and for one selected ticket "PLN-0004 already has priority High".
  - Assignee toasts: "Assigned 3 tickets to lioneil", "Unassigned 3 tickets", "Those tickets are already assigned to lioneil", "Those tickets are already unassigned", and for one selected ticket "PLN-0004 is already assigned to lioneil" and "PLN-0004 is already unassigned".
  - Removal toasts: "Archived 3 tickets", "Deleted 3 tickets", "Archived 2 of 3 tickets. No ticket DEV-0042.".
  - Refusal of every ticket: "Could not update the tickets.", "Could not archive the tickets.", "Could not delete the tickets." each followed by the server's reason.
  - Archive dialog: title "Archive 3 tickets?", message "They move to the archived column, hidden from the board.", buttons Cancel and Archive. With one ticket selected: the row menu's one-ticket question, "Archive PLN-0004?" with "It moves to the archived column, hidden from the board." and no list.
  - Delete dialog: title "Delete 3 tickets permanently?", message "This removes their folders with their documents and comments.", the field "Type 3 to confirm", buttons Cancel and Delete. With one ticket selected: the row menu's one-ticket question, "Delete PLN-0004 permanently?" with "This removes the ticket's folder with its documents and comments.", no list and the field "Type PLN-0004 to confirm".
- Before hand-off, check each UI task in a real browser: hover, focus, an open menu, the dark theme, a Retro theme and 390 px. happy-dom lays nothing out.
- Any server runs in the foreground and is stopped before the agent finishes.
- The plan's code is untested until its task's test runs. A wrong snippet is fixed by the task's implementer against the real file.

## Code grounding

- Create: `docs/dev/in-progress/DEV-0090/mockup/index.html`, `mockup.js`, `styles/mockup.css`, `styles/imago-tokens.css`, `styles/retro-tokens.css`: the static mockup, built and approved.
  - Layers: none; a document.
- Create: `web/src/composables/usePlanningBatch.js`: the frame of a Planning batch, with the module-level `progress` and `isBusy`, `run`, `advance`, `write`, `reasons` and `restoreFocus`.
  - Reuse: the code of `run`, `write`, `reasons`, `restoreFocus`, `isUnchanged`, `same`, `NEIGHBOR_FIELDS`, `progress` and `isBusy` in `web/src/composables/usePlanningBatchMoves.js`, lifted as it is with the changes the Task 2 interfaces give. A new file, since `usePlanningBatchMoves.js` is 373 lines and the edits would mix removals into it.
  - Events and docs: `@param` and `@returns` on the composable and its returned functions.
  - Composable state: module-level `progress` and `isBusy`, as `usePlanningBatchMoves.js` has them today; no watcher, timer or listener.
  - Tests: the existing `web/tests/usePlanningBatchMoves.test.js` runs against it; core.
  - Layers: web only; the server's `PATCH /api/v1/tickets/{code}` and `DELETE /api/v1/tickets/{code}` already do the job.
- Modify: `web/src/composables/usePlanningBatchMoves.js`: imports the frame; `moveTo`, `moveToPlace` and `toEdge` call `advance` for each step, and its summary reads `reasons` from the frame.
  - Reuse: `usePlanningBatch`; `summary`, `undo` and `reportDrop` stay here, since only moves use them.
  - Shared defaults: `progress` gains `verb`; the readers are `usePlanningSelectionBar.js` (`countText`) and the mock in `web/tests/PlanningSelectionBar.test.js`.
  - Tests: `web/tests/usePlanningBatchMoves.test.js`, two expectations change (a reason ends with a full stop); core.
- Modify: `web/src/composables/useTicketWrites.js`: `archive(code, options)` and `remove(code, options)` take `{ silent }`.
  - Reuse: `saveEdit`'s empty `said`, which makes no toast and hands the error back (`useTicketWrites.js`, `saveEdit`).
  - Events and docs: the JSDoc `@returns` entries of `archive` and `remove` are rewritten.
  - Shared defaults: the callers listed in Global constraints pass one argument and keep their toast and their boolean.
  - Tests: covered by `web/tests/usePlanningBatchEdits.test.js`; core.
  - Layers: web only.
- Modify: `web/src/composables/useTicketRemoval.js`: gains `confirmArchiveAll(cards)` and `confirmDeleteAll(cards)`.
  - Reuse: `confirmArchive` and `confirmDelete` in the same file, and `useConfirmDialog().ask` with `items` and `typed` (`web/src/composables/useConfirmDialog.js`, `ask`).
  - Events and docs: the `@returns` list names both.
  - Tests: covered by `web/tests/usePlanningBatchEdits.test.js`; the existing `web/tests/useTicketRemoval.test.js` passes unchanged.
  - Layers: web only.
- Create: `web/src/composables/usePlanningBatchEdits.js`: `setField`, `archive` and `remove` on the frame.
  - Reuse: `usePlanningBatch`, `useTicketWrites`, `useTicketRemoval`, `useFieldMenus` (`priorityItems`, `assigneeItems`), `usePlanningFilter.shownRowsFor`, `usePlanningGroups.groupOf`; the structure of `moveTo` in `usePlanningBatchMoves.js` (the unchanged tickets counted first, then the rest written with `advance`) and the selector logic of `selectorAfterLeaving` and `removeRow` in `web/src/composables/usePlanningRowMoves.js`. `radio` is copied as a one-line helper, since it is private to `useTicketContextMenu.js` and exporting it would change that file.
  - Events and docs: `@param` and `@returns` on each function.
  - Composable state: none of its own; the frame's module-level state is shared.
  - Shared defaults: none.
  - Tests: `web/tests/usePlanningBatchEdits.test.js`, core.
  - Layers: web only.
- Create: `web/src/composables/usePlanningBatchItems.js`: the Priority and Assignee submenu items of the selection, read by `usePlanningSelectionBar.js` and `usePlanningRowMenuItems.js`.
  - Reuse: `useFieldMenus` (`priorityItems`, `assigneeItems`, `radio`) and the frame's `cardOf`.
  - Events and docs: `@returns` on the composable.
  - Tests: covered through `web/tests/usePlanningRowMenu.test.js`; peripheral.
  - Layers: web only.
- Create: `web/src/composables/usePlanningRowMenuItems.js`: the items and the pick handler of the row menu, split from `usePlanningRowMenu.js` so a row builds only what it opens the menu with.
  - Reuse: the code of `items`, `pick` and `batchItems` from `usePlanningRowMenu.js`, moved as it is.
  - Events and docs: `@param` and `@returns`.
  - Tests: `web/tests/usePlanningRowMenu.test.js`, which loads both composables; peripheral.
  - Layers: web only.
- Create: `web/src/components/containers/SelectionBarMenu.vue`: a selection bar button with the menu it opens, which the Move to sprint, Priority, Assignee and More actions pairs of `PlanningSelectionBar.vue` use.
  - Props: `disabled` from `makeDisabledProps`, `items`, `itemTitle` and `itemValue` from `makeItemsProps`, passed through to `DropMenu`; `text` and `iconOnly` as `SelectionBarAction.vue` declares them.
  - Reuse: `DropMenu`, `SelectionBarAction`, `IconChevronDown`.
  - Classes: none; it draws no markup of its own.
  - Events and docs: a `defineEmits` call signature for `pick`, a JSDoc comment on every prop.
  - Tests: none; checked in a real browser.
  - Layers: web only.
- Create: `web/tests/usePlanningBatchEdits.test.js`: the write order and fields of a priority batch, a conflict, an archive with a refusal, a cancelled delete, the silent mode.
  - Reuse: the setup of `web/tests/usePlanningBatchMoves.test.js` (`seed`, `select`, the mocks of `@/api/tickets.js` and `useLiveUpdates`).
- Create: `web/src/composables/useSelectionBarCompact.js`: provides, from `SelectionBar`, whether the bar shows icons alone, and injects it into `SelectionBarAction`.
  - Reuse: the provide and inject form of `web/src/composables/useModal.js` (`useModal`: given a state it provides it, given none it injects), the `ResizeObserver` handling of `web/src/composables/useChipFit.js` (a guard for `typeof ResizeObserver`, released with `onScopeDispose`).
  - Events and docs: `@param` and `@returns`.
  - Composable state: a `Symbol` key at module level, a `ref` made per bar, the observer released with `onScopeDispose`.
  - Tests: none under Testing effort; the User Testing Guide measures it.
  - Layers: web only.
- Modify: `web/src/components/containers/SelectionBar.vue`: calls `useSelectionBarCompact` with its strip and tray elements and its `text` and `active`.
  - Reuse: `useComponentElement` as the tray ref already uses it; the strip gains a ref the same way.
  - Tier and composition: a container, as it is; no markup change.
  - Classes: none new.
  - Events and docs: the doc comment names the label hiding.
  - Tests: `web/tests/SelectionBar.test.js` passes unchanged; the test file has no `ResizeObserver` and the composable guards for that.
- Modify: `web/src/components/controls/SelectionBarAction.vue`: hides its text and trailing slot while the bar is compact and pads every button 7px 9px through the `selection-bar-action-compact` class, as the mockup's compact bar does; the 640 px media rule goes.
  - Props: unchanged; `makeColorProps` and `makeDisabledProps` as today, and its own `text` and `iconOnly`.
  - Classes: `selection-bar-action-icon-only` is reused for the compact padding; the `@media (max-width: 640px)` block is removed.
  - Events and docs: the doc comment drops "hidden below 640 px".
  - Tests: `web/tests/SelectionBarAction.test.js` passes unchanged (a bar-less action is never compact).
- Modify: `web/src/composables/usePlanningSelectionBar.js`: reads the batch edits, the phone flag and the verb.
  - Reuse: `usePlanningBatchEdits`, `usePlanningBatch` (`progress`, `isBusy`), `useMediaQuery('(max-width: 760px)')` as `web/src/components/board/SortControl.vue` line 43 (`const isPhone = useMediaQuery('(max-width: 760px)')`) does, since `useDropMenu.js` returns `isPhone` only from a menu instance.
  - Events and docs: `@returns` lists every new member.
  - Tests: `web/tests/PlanningSelectionBar.test.js` is updated for the new buttons and the verb; peripheral.
- Modify: `web/src/components/planning/PlanningSelectionBar.vue`: the Priority, Assignee and More actions buttons, and the fold.
  - Reuse: the Move to sprint `DropMenu` markup in the same file (`role="menuitem"`, `:keep-open="false"`, the `#trigger` slot with `SelectionBarAction`).
  - Tier and composition: a container made of `SelectionBar`, `SelectionBarAction`, `DropMenu` and `Divider`; no native element.
  - Classes: none.
  - Icons: `IconSignal`, `IconUser`, `IconEllipsis`, `IconChevronDown`, all existing in `web/src/components/icons/` (checked: `IconEllipsis.vue` is Lucide `ellipsis`); `IconArchive` and `IconTrash2` for the menu items.
  - Events and docs: the doc comment lists the new buttons.
  - Tests: `web/tests/PlanningSelectionBar.test.js`.
- Modify: `web/src/composables/usePlanningRowMenu.js`: `batchItems` and `pick` gain the new items and keys.
  - Reuse: `usePlanningBatchEdits` items and functions; the existing `isBatch` and the `top`, `bottom` and `to:` routing in `pick`.
  - Icons: `IconSignal`, `IconUser` are new imports to this file; `IconArchive` and `IconTrash2` are already imported.
  - Events and docs: the doc comment lists the selection menu's items.
  - Tests: `web/tests/usePlanningRowMenu.test.js`, updated; peripheral.
- Layers: the server (`internal/`), the API, the CLI and the MCP tools are unchanged: the batches send the `PATCH` and `DELETE` requests those routes already take (`editTicket`, `archiveTicket` and `deleteTicket` in `web/src/api/tickets.js`), and `remove` in `internal/httpserver/writes.go` already answers an archive and a `?hard=1` delete. A viewer sees nothing new: `PlanningSelectionBar.vue` renders only for `canWrite`, and `isBatch` in `usePlanningRowMenu.js` needs it.
- The selection after a removal needs no code: a removed card leaves `tickets`, so its code leaves `shownCodes('main')`, and the `selected` computed and the `watch(codes, ...)` in `web/src/composables/useMultiSelect.js` drop it, which `usePlanningSelection.js` reaches through `useMultiSelect(() => (canWrite.value ? shownCodes('main') : []))` in `wire`. A refused card stays in `tickets`, so it stays selected.
- Confidence: the frame is lifted from code that has run in production since the move batches; the removal batch mirrors `moveTo` and `removeRow`; the compact measure mirrors `useChipFit`. Rejected: a fixed breakpoint in `SelectionBarAction` for the label hiding, since the width the bar needs changes with its buttons and its count text, and the board's selection bar will reuse `SelectionBar`.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2 | VP-1 | Task 5, Task 6 |
| US-2 | AC-7, AC-8, AC-9, AC-11 | VP-2 | Task 4, Task 6, `web/tests/usePlanningBatchEdits.test.js` |
| US-3 | AC-7, AC-8, AC-10, AC-11 | VP-2 | Task 4, Task 6, `web/tests/usePlanningBatchEdits.test.js` |
| US-4 | AC-2, AC-12, AC-14, AC-15 | VP-3 | Task 3, Task 4, `web/tests/usePlanningBatchEdits.test.js` |
| US-5 | AC-2, AC-13, AC-14, AC-15 | VP-3 | Task 3, Task 4, `web/tests/usePlanningBatchEdits.test.js` |
| US-6 | AC-6 | VP-3, VP-5 | Task 7 |
| US-7 | AC-16, AC-22, AC-23 | VP-2, VP-3, VP-5 | Task 2, Task 4, Task 6 |
| US-8 | AC-15, AC-17, AC-18 | VP-2, VP-3 | Task 2, Task 4, `web/tests/usePlanningBatchMoves.test.js` |
| US-9 | AC-19, AC-20, AC-21 | VP-4 | Task 2, Task 4, `web/tests/usePlanningBatchEdits.test.js` |
| US-10 | AC-3, AC-4, AC-5, AC-26 | VP-1 | Task 5, Task 6 |
| US-11 | AC-8, AC-24 | VP-2, VP-5 | Task 4, Task 6 |

US-12 exists and gets no row: `PlanningSelectionBar.vue` (`v-if="canWrite"`) and `isBatch` in `usePlanningRowMenu.js` already hide the bar and the batch items from a viewer, and AC-25 is checked by VP-6 in Phase 3's Testing block. US-13 is browser only.

## Phase 1: Mockup

A static mockup of the new bar, menus and dialogs, which the user approved before any UI was built. It ships no code.

### Task 1: The mockup

**Kind:** peripheral (a document)
**Breaking cases:** N/A: a document, approved by the user.

**Files:**

- Create: `docs/dev/in-progress/DEV-0090/mockup/index.html`, `mockup.js`, `styles/mockup.css`, `styles/imago-tokens.css`, `styles/retro-tokens.css`

- [x] **Step 1: Build the mockup** from the spec's stories, with the review choices for the phone fold, the Assignee button text, the dialog's list and the bar at 800 px.
- [x] **Step 2: The user approves it.** Approved on 2026-12-10 with the picks recorded in the spec's Decisions.
- [x] **Step 3: Commit:** `docs: start DEV-0090 with its mockup` (`fb31e58b`).

### Testing

- [x] **Unit** · N/A: a document.
- [x] **Feature** · N/A: a document.
- [x] **Verification** · The user approved the mockup on 2026-12-10, and the picks are in the spec's Decisions.

##### Manual *(covers no VP: the mockup is a design gate)*

1. Open `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0090/mockup/index.html` in a browser and click through its scenarios.

## Phase 2: The batch logic

The shared frame, the silent removals, the confirmations and the batch edits, with unit tests. It ships no visible change: nothing in the UI calls the edits yet, and the move batches behave as before apart from a full stop at the end of a server's reason.

### Task 2: The batch frame

**Kind:** core (every batch writes through it)
**Breaking cases:** a 409 where only `hash`, `rank` and `updated` differ is retried once with the fresh hash, and a 409 where the title differs is refused and left selected (targets a lift that lost the retry or the refusal); a server message `Sprint SPRINT-0003 is full` reads "Sprint SPRINT-0003 is full." and a message already ending in a full stop gets no second one (targets a capitalizer that doubles the stop); a second batch started while one runs makes no request (targets a busy state held per composable call).

**Files:**

- Create: `web/src/composables/usePlanningBatch.js`
- Modify: `web/src/composables/usePlanningBatchMoves.js`
- Test: `web/tests/usePlanningBatchMoves.test.js`

**Interfaces:**

- Consumes: `useTicketWrites().saveEdit(code, fields, hash, said): Promise<{ saved?, conflict?, error? }>` and `toCard(ticket)`; `usePlanningRowMoves().settleConflict(code, { warn }): Promise<void>`; `usePlanningSelection().selected`; `useLiveUpdates().hold()` and `release()`; `useMeta().canWrite`; `getTicket(code)` from `@/api/tickets.js`.
- Produces, from `usePlanningBatch()`:

  ```
  progress: Ref<{ done: number, total: number, verb: string } | null>
  isBusy: ComputedRef<boolean>
  run(work, { verb, report, restore? }): Promise<void>
  advance(done: number, total: number): void
  write(code, fields, outcome): Promise<Ticket | null>
  reasons(outcome): string
  restoreFocus(before: HTMLElement | null, codes: string[], lead?: string): Promise<void>
  ```

  `verb` is one of `Moving`, `Updating`, `Archiving`, `Deleting`. `work(codes, outcome)` is the batch's writes; `outcome` is `{ moved: string[], stayed: string[], refused: { code, conflict?, message? }[], home: object[] }`, which `run` makes. `report(codes, outcome)` runs after the live reloads are released and says the result. `restore(before, codes)` replaces the default `restoreFocus(before, codes)`.

- [x] **Step 1: Create the frame.** In `usePlanningBatch.js` move from `usePlanningBatchMoves.js` the constants `NEIGHBOR_FIELDS` and `LIST`, the functions `same` and `isUnchanged`, the module-level `progress` and `isBusy`, `cardOf`, `write`, `reasons` and `restoreFocus`, unchanged except as the next steps say. `run` is the frame of the old `run`:

  ```js
  const run = async (work, { verb, report, restore }) => {
    if (!canWrite.value || isBusy.value || selected.value.length === 0) return;
    const codes = selected.value.slice();
    const before = /** @type {HTMLElement | null} */ (document.activeElement);
    const outcome = { moved: [], stayed: [], refused: [], home: [] };
    progress.value = { done: 0, total: codes.length, verb };
    hold();
    try {
      await work(codes, outcome);
    } finally {
      progress.value = null;
      release();
    }
    report(codes, outcome);
    await (restore ? restore(before, codes) : restoreFocus(before, codes));
  };

  // Moves the count of the running batch on, keeping its verb.
  const advance = (done, total) => {
    progress.value = { ...progress.value, done, total };
  };
  ```

  `reasons` capitalizes a server message and ends it with a full stop. The conflict sentence is unchanged:

  ```js
  // A server message as a sentence: its first letter capitalized and a full stop added when it has none.
  const sentence = (text) => {
    const trimmed = text.trim();
    return `${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1)}${/[.!?]$/.test(trimmed) ? '' : '.'}`;
  };

  const reasons = ({ refused }) => {
    const conflicts = refused.filter((r) => r.conflict).map((r) => r.code);
    const message = refused.find((r) => r.message)?.message;
    return [conflicts.length ? `${LIST.format(conflicts)} changed elsewhere.` : '', message ? sentence(message) : '']
      .filter(Boolean)
      .join(' ');
  };
  ```

  `restoreFocus` keeps its three arguments and its body. The `usePlanningBatch` composable reads `useBoard`, `useMeta`, `useTicketWrites`, `usePlanningRowMoves`, `usePlanningSelection`, `usePlanningGroups` and `useLiveUpdates` as `usePlanningBatchMoves` reads them today. Write the JSDoc `@returns` for every returned member, with the verbs listed.
- [x] **Step 2: Move the moves onto it.** In `usePlanningBatchMoves.js` delete what Step 1 moved, import `usePlanningBatch`, and:
  - Each `progress.value = { done: ..., total: ... }` in `moveTo`, `moveToPlace` and `toEdge` becomes `advance(done, total)` with the same two numbers.
  - The local `run(work, context)` becomes a wrapper that keeps the old signature for its three callers, so their bodies do not change:

    ```js
    const run = (work, context) =>
      frame.run(work, {
        verb: 'Moving',
        report: (codes, outcome) => {
          // the old tail of run, from "const groups = ..." to the final announce, reading context and outcome
        },
        restore: (before, codes) => restoreFocus(before, codes, context.lead ?? context.focus),
      });
    ```

    The report body is the code that followed the `finally` block of the old `run`: the `groups` count, the `context.lead` branch calling `reportDrop`, else the `summary` toast with Undo, and the announcement.
  - `summary` and `reportDrop` read `reasons` from the frame; `undo` reads `isBusy` from the frame.
  - The returned object is `{ moveTo, moveToPlace, toEdge, progress, isBusy }` with `progress` and `isBusy` re-exported from the frame, so every caller is unchanged. Update the `@returns` of `progress` to `{ done, total, verb } | null`.
- [x] **Step 3: Update the two expectations.** In `web/tests/usePlanningBatchMoves.test.js` the case at line 222 expects `'Moved 2 of 3 tickets. Sprint SPRINT-0003 is full.'` and the case at line 229 expects `'Could not move the tickets. The server is down.'`. Every other expectation stays.
- [x] **Step 4: Run it:**

  ```
  npm --prefix web test -- tests/usePlanningBatchMoves.test.js tests/usePlanningRowMoves.test.js tests/usePlanningSortable.test.js
  ```

  Expect every case to pass.
- [x] **Step 5: Commit:** `refactor(web): share one batch frame between Planning moves and edits`.

### Task 3: Silent archive and delete, and the batch confirmations

**Kind:** core (the two writes that remove tickets)
**Breaking cases:** a silent archive of a ticket the server no longer has resolves the error and leaves the card on the page (targets a silent mode that drops the card before the answer); a call with no second argument toasts "Archived DEV-0001" and resolves `true` as today (targets a changed default); a delete confirmation for 3 tickets asks for `3` typed and not a code (targets a `typed` left as the first code).

**Files:**

- Modify: `web/src/composables/useTicketWrites.js`, `web/src/composables/useTicketRemoval.js`
- Test: `web/tests/useTicketRemoval.test.js` passes unchanged; the new behavior is tested in Task 4's file.

**Interfaces:**

- Consumes: `archiveTicket(code)` and `deleteTicket(code)` from `@/api/tickets.js`; `useConfirmDialog().ask({ title, message, action, typed, items }): Promise<boolean>`.
- Produces:

  ```
  archive(code: string, options?: { silent?: boolean }): Promise<boolean | { error?: ApiError }>
  remove(code: string, options?: { silent?: boolean }): Promise<boolean | { error?: ApiError }>
  confirmArchiveAll(cards: { code: string, title: string, points?: number }[]): Promise<boolean>
  confirmDeleteAll(cards: { code: string, title: string, points?: number }[]): Promise<boolean>
  ```

  The signature is a second optional argument, an options object, the smallest that keeps every caller: `useTicketRemoval.js` passes one argument and reads a boolean. With `{ silent: true }` the function makes no toast and resolves `{}` on success and `{ error }` on failure, the shape `saveEdit` resolves (`{ saved }`, `{ error }`), so the batch can name the reason. Without it the function toasts and resolves a boolean as it does now.

- [x] **Step 1: The silent mode.** In `useTicketWrites.js`, `archive` and `remove` take `{ silent = false } = {}`. On success each still removes the card from `tickets` and makes its toast only when `!silent`; on failure each calls `fail(e)` only when `!silent`. Return `true` or `false` when not silent, `{}` or `{ error: e }` when silent. Update the JSDoc `@returns` entry of both.
- [x] **Step 2: The confirmations.** In `useTicketRemoval.js` add, beside `confirmArchive` and `confirmDelete`, and list them in `@returns`:

  ```js
  const PLAIN_ARCHIVE_ALL_MESSAGE = 'They move to the archived column, hidden from the board.';

  const confirmArchiveAll = (cards) =>
    ask({
      title: `Archive ${count(cards.length, 'ticket')}?`,
      message: PLAIN_ARCHIVE_ALL_MESSAGE,
      action: 'Archive',
      items: cards,
    });

  const confirmDeleteAll = (cards) =>
    ask({
      title: `Delete ${count(cards.length, 'ticket')} permanently?`,
      message: 'This removes their folders with their documents and comments.',
      action: 'Delete',
      typed: String(cards.length),
      items: cards,
    });
  ```

  With one card, each asks the one-ticket question instead: lift the `ask` call of `confirmArchive` into `askArchive(code)` and that of `confirmDelete` into `askDelete(code)`, have `confirmArchive` and `confirmDelete` call them as before, and have `confirmArchiveAll` and `confirmDeleteAll` return `askArchive(cards[0].code)` or `askDelete(cards[0].code)` when `cards.length === 1`, so one selected ticket reads "Archive PLN-0004?" or "Delete PLN-0004 permanently?" with the code typed. `count` is `useFormat().count`, which `usePlanningBatchMoves.js` already uses for "3 tickets". Each resolves whether the user confirmed; the write is the batch's. The `items` are `{ code, title, points }` as `ConfirmDialogItems` draws them.
- [x] **Step 3: Run the existing tests:**

  ```
  npm --prefix web test -- tests/useTicketRemoval.test.js tests/useTicketWrites.test.js
  ```

  Expect every case to pass.
- [x] **Step 4: Commit:** `feat(web): add a silent mode to archive and delete and the batch confirmations`.

### Task 4: The batch edits

**Kind:** core (the writes of every selected ticket)
**Breaking cases:** three selected tickets with priorities Medium, High and Low, picking High, write the first and the third and skip the second with no pause in the count (targets a batch that writes every ticket); two selected tickets with no assignee, picking Unassigned, write nothing (targets an absent assignee read as different from the empty string); a conflict on the middle ticket of three writes the third and keeps all three selected (targets a batch that stops at the first refusal); an archive of three where the last is refused removes the first two from the page and keeps the last selected (targets a batch that clears the selection).

**Files:**

- Create: `web/src/composables/usePlanningBatchEdits.js`, `web/tests/usePlanningBatchEdits.test.js`

**Interfaces:**

- Consumes: `usePlanningBatch()` as Task 2 produces it; `useTicketWrites().archive(code, { silent: true })` and `remove(code, { silent: true })` as Task 3 produces them; `useTicketRemoval(writes).confirmArchiveAll(cards)` and `confirmDeleteAll(cards)`; `useFieldMenus().priorityItems(current)` and `assigneeItems(team, current)`, which mark the item whose `key` is `current` as checked with `===`; `usePlanningFilter().shownRowsFor(group): object[]`; `usePlanningGroups().groupOf(code): { code }`; `useMeta().meta.value.team`.
- Produces, from `usePlanningBatchEdits()`:

  ```
  setField(field: 'priority' | 'assignee', value: string): Promise<void>
  archive(): Promise<void>
  remove(): Promise<void>
  priorityItems(): MenuItem[]
  assigneeItems(): MenuItem[]
  progress, isBusy
  ```

  `priorityItems()` and `assigneeItems()` list the items of the two submenus for the current selection, each as a radio row with its key prefixed `priority:` or `assignee:` (an empty assignee is `assignee:`), checked only for the value every selected ticket shares.

- [x] **Step 1: `setField`.** Mirror `moveTo` in `usePlanningBatchMoves.js`. Through `frame.run` with the verb `Updating`: the codes whose card already has the value (`(card[field] ?? '') === value`, so an absent assignee equals `''`) go to `outcome.stayed` with no write and are left out of the count, and each remaining code is written in page order with `advance(i + 1, rest.length)` and `write(code, { [field]: value }, outcome)`, which sends the card's hash, retries a 409 once and records a refusal. A code whose card has gone from `tickets` is skipped. The report toasts and announces one sentence, with kind `warning` when any ticket is refused, else `success`, and nothing when `moved`, `stayed` and `refused` are all empty:

  ```js
  // n is the tickets written, total those written or refused, value the picked value ('' clears the assignee).
  const sentence = ({ field, value, moved, stayed, refused, outcome }) => {
    if (moved.length === 0 && refused.length === 0) {
      // One ticket is named, as the move batches name it.
      const [one] = stayed.length === 1 ? stayed : [];
      if (field === 'priority') return one ? `${one} already has priority ${value}` : `Those tickets already have priority ${value}`;
      if (one) return value ? `${one} is already assigned to ${value}` : `${one} is already unassigned`;
      return value ? `Those tickets are already assigned to ${value}` : 'Those tickets are already unassigned';
    }
    if (moved.length === 0) return `Could not update the tickets. ${reasons(outcome)}`.trim();
    const total = moved.length + refused.length;
    const of = refused.length > 0 ? `${moved.length} of ${total} tickets` : count(moved.length, 'ticket');
    let text;
    if (field === 'priority') text = `Set priority ${value} on ${of}`;
    else text = value ? `Assigned ${of} to ${value}` : `Unassigned ${of}`;
    return refused.length > 0 ? `${text}. ${reasons(outcome)}` : text;
  };
  ```

  `count` is `useFormat().count`. The restore is the frame's default `restoreFocus(before, codes)`, which returns focus to the button or row that opened the menu, and the selection is untouched, so the same tickets stay selected.
- [x] **Step 2: `archive` and `remove`.** One shared function `removeAll(verb, confirm, write, words)` where `words` holds `done` ("Archived", "Deleted") and `fail` ("archive", "delete"). It returns early with no ask when `!canWrite.value`, `isBusy.value` or nothing is selected. Then:
  1. Read the selected codes and their cards, in page order, as `{ code, title, points }`.
  2. Choose the focus target before any write, mirroring `selectorAfterLeaving` and `removeRow` in `usePlanningRowMoves.js` for several rows: for the last selected row, the next shown row of its group (from `shownRowsFor(groupOf(code))`) that is not selected; else, for the first selected row, the nearest earlier shown row of its group that is not selected; else the chevron of the first selected row's group. A row is `[data-row="CODE"]` (escape the code with `CSS.escape`) and a chevron is `[data-group="CODE"] [data-chevron]`.
  3. `if (!(await confirm(cards))) return;` A cancel sends nothing and keeps the selection; `useOverlay` gives focus back to the element that opened the dialog (`useOverlay.js`, the `close` that focuses the opener), so a cancel needs no focus code.
  4. `frame.run` with the verb `Archiving` or `Deleting`. The work walks the codes in page order: `advance(i + 1, codes.length)`; skip a code with no card; `const result = await write(code, { silent: true })`; `result.error` goes to `outcome.refused` as `{ code, message: result.error.message }` and any other result to `outcome.moved`.
  5. The report: all refused gives `Could not ${fail} the tickets. ${reasons(outcome)}`, some refused gives `${Done} ${moved.length} of ${moved.length + refused.length} tickets. ${reasons(outcome)}`, none refused gives `${Done} ${count(moved.length, 'ticket')}`; `warning` when any ticket is refused, else `success`; the same text is announced; nothing when `moved` and `refused` are both empty.
  6. The restore, passed to `run`: `await nextTick()`, then focus `document.querySelector(target) ?? document.querySelector(chevron)` with `{ preventScroll: true }`, so a neighbor that left meanwhile falls back to the chevron.

  `archive` calls `removeAll` with `confirmArchiveAll` and `(code, options) => writes.archive(code, options)`, `remove` with `confirmDeleteAll` and `writes.remove`. A removal that succeeds takes the card out of `tickets`, which takes its code out of the selection (see Code grounding); a refused ticket stays on the page and selected.
- [x] **Step 3: The items.** Add `priorityItems()` and `assigneeItems()`:

  ```js
  // Marks each item of a submenu as a radio row.
  const radio = (items) => items.map((it) => ({ ...it, role: 'menuitemradio' }));
  const prefixed = (kind) => (it) => ({ ...it, key: `${kind}:${it.key}` });

  // The value every selected ticket shares for field, or null when they differ, so no item is checked.
  const shared = (field) => {
    const values = new Set(selected.value.map((code) => cardOf(code)?.[field] ?? ''));
    return values.size === 1 ? [...values][0] : null;
  };

  const priorityItems = () => radio(fieldMenus.priorityItems(shared('priority'))).map(prefixed('priority'));
  const assigneeItems = () =>
    radio(fieldMenus.assigneeItems(meta.value?.team ?? [], shared('assignee'))).map(prefixed('assignee'));
  ```

  Mirror `useTicketContextMenu.js` (`radio` at line 34, the `priority:` and `assignee:` keys at lines 129 and 136). `cardOf` finds the card in `useBoard().tickets`.
- [x] **Step 4: The tests.** In `web/tests/usePlanningBatchEdits.test.js`, set up as `web/tests/usePlanningBatchMoves.test.js` does (`seed()` with Backlog `DEV-0006` Medium, `DEV-0007` High, `DEV-0014` Low with assignee `lioneil`, `DEV-0015`; the same `select`, `selected`, `toasts` and `refuse` helpers; the mock of `@/api/tickets.js` with `editTicket`, `getTicket`, `moveTicket`, `archiveTicket` and `deleteTicket`; the hoisted `useLiveUpdates` mock), plus a hoisted mock of `@/composables/useConfirmDialog.js` whose `ask` is a `vi.fn()` resolving `true` by default. Cases:
  - "writes a priority to each ticket that has another one, in page order": select `DEV-0014`, `DEV-0007`, `DEV-0006`; `setField('priority', 'High')`; `editTicket` called twice, with `('DEV-0006', { priority: 'High' }, 'DEV-0006-h')` then `('DEV-0014', { priority: 'High' }, 'DEV-0014-h')`; one toast `Set priority High on 2 tickets`; while the first write is pending `progress.value` equals `{ done: 1, total: 2, verb: 'Updating' }`.
  - "skips tickets that already have the value without a request": select two tickets with no assignee; `setField('assignee', '')`; `editTicket` not called; the toast `Those tickets are already unassigned`.
  - "keeps a ticket changed elsewhere selected and names it": the write of `DEV-0007` answers 409 and `getTicket` returns a different title; the other two are written; the toast `Set priority Low on 2 of 3 tickets. DEV-0007 changed elsewhere.` with kind `warning`; `selected()` still holds all three.
  - "archives each ticket in page order with one toast, and keeps a refused ticket selected": `archiveTicket('DEV-0014')` rejects with `refuse(404, 'no ticket DEV-0014')`; `archiveTicket` called for `DEV-0006`, `DEV-0007`, `DEV-0014` in that order; `toasts()` equals `[['Archived 2 of 3 tickets. No ticket DEV-0014.', 'warning']]`; `selected()` equals `['DEV-0014']`; the two archived cards are gone from the board.
  - "sends nothing when the user cancels a delete": `ask` resolves `false`; `remove()`; `deleteTicket` not called; no toast; `selected()` unchanged; `ask` was called with the title `Delete 3 tickets permanently?`, `typed: '3'` and three `items` of `{ code, title, points }`.
  - "deletes with one toast and no toast per ticket": `ask` resolves `true`; `remove()`; `deleteTicket` called for each code in page order; `toasts()` equals `[['Deleted 3 tickets', 'success']]`.
- [x] **Step 5: Run it:**

  ```
  npm --prefix web test -- tests/usePlanningBatchEdits.test.js tests/usePlanningBatchMoves.test.js tests/useTicketRemoval.test.js tests/useTicketWrites.test.js
  ```

  Expect every case to pass.
- [x] **Step 6: Commit:** `feat(web): set priority, assign, archive or delete the selected Planning rows`.

### Testing

- [x] **Unit** · `web/tests/usePlanningBatchEdits.test.js` (the write order and fields, the skipped ticket, the conflict, the archive with a refusal, the cancelled delete, the silent mode) and `web/tests/usePlanningBatchMoves.test.js` (the lifted frame, with the two reasons that end in a full stop).
- [x] **Feature** · N/A: Testing effort adds no component test; Phase 3's guide drives the page.
- [x] **Verification** · The unit tests of Tasks 2 to 4 pass (2026-12-10: `npm --prefix web test`, 238 files, 2735 passed); the spec's VP-2, VP-3 and VP-4 are proven in Phase 3 once the UI calls the edits, so this phase ticks no VP.

##### Manual *(covers no VP: the UI calls the edits in Phase 3)*

1. Run `npm --prefix web test -- tests/usePlanningBatchEdits.test.js tests/usePlanningBatchMoves.test.js`. Expect every case to pass.

## Phase 3: The bar, the menus and the fold

The bar's Priority, Assignee and More actions, the phone fold, the label hiding in `SelectionBar`, and the row menu's items. It ships the whole feature.

### Task 5: Hide the labels while the bar would overflow

**Kind:** peripheral (layout; the measure is checked in a browser)
**Breaking cases:** a window just under the width the labelled bar needs shows every button as an icon and one pixel over shows every label, with no sideways scroll at either (targets a measure that reads the compact width); a count text that grows from "3 selected · 16 points" to "Updating 2 of 3" keeps the same state at a width where both fit (targets a measure that flips on a text change); the bar closed and opened again at a narrow width opens compact (targets a measure run only on mount).

**Files:**

- Create: `web/src/composables/useSelectionBarCompact.js`
- Modify: `web/src/components/containers/SelectionBar.vue`, `web/src/components/controls/SelectionBarAction.vue`

**Interfaces:**

- Consumes: the strip element (the root `Flex` of `SelectionBar`) and the tray element (the `Sheet`), through `useComponentElement`.
- Produces:

  ```
  useSelectionBarCompact(fit?: { strip: Ref<HTMLElement | undefined>, tray: Ref<HTMLElement | undefined>, watched: () => unknown[] }): Ref<boolean>
  ```

  Given `fit`, it measures and provides the ref; called with none, it injects the ref the enclosing `SelectionBar` provided, or a ref that stays `false` when there is none, as `useModal` returns the enclosing modal's state.

- [x] **Step 1: The composable.** In `useSelectionBarCompact.js` follow `useModal.js` for the `Symbol` key and the provide and inject form, and `useChipFit.js` for the observer (`typeof ResizeObserver !== 'undefined'` guard, `observe` on the strip, released with `onScopeDispose`). The fit, run on mount, on a strip resize and when `watched()` changes (the tray appearing counts, so watch the tray ref too):

  ```js
  // Labels show while measuring, so the width read is the labelled one. The tray's scrollWidth is its content width
  // plus padding, whatever its max-width clips, and the border is added back. The room is the strip's width less the
  // 24 px the tray's max-width leaves (calc(100% - var(--space-6))).
  const fit = async () => {
    run += 1;
    const mine = run;
    const bar = strip.value;
    const box = tray.value;
    if (!bar || !box) return;
    if (compact.value) {
      compact.value = false;
      await nextTick();
      if (mine !== run) return;
    }
    const labelled = box.scrollWidth + (box.offsetWidth - box.clientWidth);
    compact.value = labelled > bar.clientWidth - 24;
  };
  ```

  The reset and the second pass happen in microtasks before the browser paints, so no frame shows the labels while the bar is compact. A resize of the tray itself never starts a fit; only the strip's width does, so turning labels on and off cannot loop. The phone fold changes the buttons only at 760 px, a window resize, which resizes the strip.
- [x] **Step 2: `SelectionBar.vue`.** Give the root `Flex` a `ref="strip"`, read it with `useComponentElement(strip)` as the tray is read, and call `useSelectionBarCompact({ strip: stripElement, tray: trayElement, watched: () => [props.text, props.active] })`. Store `defineProps` in `props`. Add to the doc comment that every action shows its icon alone while the labelled bar would overflow.
- [x] **Step 3: `SelectionBarAction.vue`.** Call `useSelectionBarCompact()` with no argument. A computed `isIconOnly` is `props.iconOnly || compact.value`. The `selection-bar-action-icon-only` class and the `v-if` on the text use `isIconOnly`, and the trailing slot's `v-if` is `$slots.trailing && !compact`. Delete the `@media (max-width: 640px)` block. The `title` and `aria-label` stay `props.text`, so a hidden label is still the button's tooltip and its accessible name. Update the doc comment: the `trailing` slot is "hidden while the bar's labels are hidden".
- [x] **Step 4: Run the existing tests:**

  ```
  npm --prefix web test -- tests/SelectionBar.test.js tests/SelectionBarAction.test.js
  ```

  Expect every case to pass.
- [x] **Step 5: Check in a real browser** on the demo project from the User Testing Guide (`make build`, then `diskette serve` in the foreground, stopped with Ctrl+C): with three rows selected, drag the window from 1440 px down to 390 px and read the bar's width where the labels switch, in the light and dark themes; confirm no sideways page scroll and no scrollbar inside the tray at any width, and that the switch width moves when the count text grows ("Updating 2 of 3" is shorter than "3 selected · 16 points", so check the longer one).
- [x] **Step 6: Commit:** `feat(web): hide selection bar labels while the bar would overflow`.

### Task 6: The bar's buttons, menus and fold

**Kind:** peripheral (markup and wiring over Task 4's logic)
**Breaking cases:** a selection of tickets that all have priority High opens the Priority menu with High checked and a mixed selection with nothing checked (targets items marked from the first ticket); a pick made in the Priority menu starts the batch only after the menu has closed and returned focus to its button, so focus returns there (targets a batch that reads the focus mid-close); at 760 px the bar and More actions hold each button once (targets a button shown in both).

**Files:**

- Modify: `web/src/composables/usePlanningSelectionBar.js`, `web/src/components/planning/PlanningSelectionBar.vue`
- Test: `web/tests/PlanningSelectionBar.test.js`

**Interfaces:**

- Consumes: `usePlanningBatchEdits()` (`setField`, `archive`, `remove`, `priorityItems`, `assigneeItems`); `usePlanningBatch()` (`progress`, `isBusy`); `useMediaQuery('(max-width: 760px)')`; the existing `selectAll`, `toEdge`, `canReorder`, `allSelected`, `topTitle`, `bottomTitle`.
- Produces, added to what `usePlanningSelectionBar()` returns:

  ```
  isPhone: Ref<boolean>
  priorityItems: () => MenuItem[]
  assigneeItems: () => MenuItem[]
  moreItems: () => MenuItem[]
  priorityLabel: ComputedRef<string>     // "Priority of 3 tickets"
  assigneeLabel: ComputedRef<string>     // "Assignee of 3 tickets"
  onPickField: (key: string) => void
  onPickMore: (key: string) => void
  ```

- [x] **Step 1: The composable.** In `usePlanningSelectionBar.js`:
  - `countText` reads `` `${progress.value.verb} ${progress.value.done} of ${progress.value.total}` `` while `isBusy`, and `progress` and `isBusy` come from `usePlanningBatch()`.
  - `isPhone = useMediaQuery('(max-width: 760px)')`, as `web/src/components/board/SortControl.vue` line 43 does.
  - `priorityLabel` and `assigneeLabel` are `` `Priority of ${count.value} tickets` `` and `` `Assignee of ${count.value} tickets` ``.
  - `onPickField(key)` starts the batch a tick after the menu closes, as `onPickTarget` does: `const [field, ...rest] = key.split(':'); nextTick(() => setField(field, rest.join(':')))`.
  - `moreItems()` lists, while `isPhone` holds, Select all (key `select-all`, icon `IconListChecks`, disabled when `allSelected`), Move to the top (`top`, `IconArrowUpToLine`, disabled when `!canReorder`, `hint: topTitle`), Move to the bottom (`bottom`, `IconArrowDownToLine`, same), Assignee (`assignee`, `IconUser`, `submenu: assigneeItems()`, `submenuLabel: assigneeLabel`), then `{ separator: true }`; and always Archive (`archive`, `IconArchive`) and Delete permanently (`delete`, `IconTrash2`, `danger: true`). Mirror the item shape of `batchItems` in `usePlanningRowMenu.js`.
  - `onPickMore(key)` runs a tick after the menu closes: `select-all` calls `selectAll()`, `top` and `bottom` call `toEdge(key)`, `archive` calls `archive()`, `delete` calls `remove()`, and a key starting `assignee:` calls `setField('assignee', value)`. The menu closing returns focus to More actions first, so a dialog's opener is that button.
  - Update the JSDoc `@returns`.
- [x] **Step 2: The markup.** In `PlanningSelectionBar.vue`, after the Move to the bottom button, in this order: a vertical `Divider`; a Priority `DropMenu` (`:items="priorityItems()"`, `role="menuitem"`, `:keep-open="false"`, `:aria-label="priorityLabel"`, `@pick="onPickField"`) whose `#trigger` slot is a `SelectionBarAction` with `text="Priority"`, `aria-haspopup="menu"`, `:aria-expanded="open"`, `:disabled="isBusy"`, `IconSignal` in `#icon` and `IconChevronDown` in `#trailing`, as the Move to sprint trigger is written; an Assignee `DropMenu` the same with `IconUser`, `text="Assignee"`, `:items="assigneeItems()"`, `:aria-label="assigneeLabel"`; a More actions `DropMenu` (`:items="moreItems()"`, `aria-label="More actions"`, `@pick="onPickMore"`) whose trigger is a `SelectionBarAction` with `text="More actions"`, `icon-only`, `IconEllipsis` and the same aria props; a vertical `Divider`; then Clear selection as today. While `isPhone` holds, leave out the Select all button with its divider, Move to the top, Move to the bottom, the Assignee menu, and the divider before Priority, with `v-if="!isPhone"` on each, so the phone bar reads Move to sprint, Priority, More actions, a divider and Clear selection, as the approved mockup draws it. Update the component's doc comment to list the new buttons and the fold.
- [x] **Step 3: Update `web/tests/PlanningSelectionBar.test.js`.** The existing cases keep their meaning:
  - Replace the `progress` and `isBusy` of the `usePlanningBatchMoves.js` mock with nothing (the mock keeps `moveTo` and `toEdge`); in `mount()` read the real frame (`modules.batch = (await import('@/composables/usePlanningBatch.js')).usePlanningBatch()`), and in the running-batch case and `afterEach` set `modules.batch.progress.value` to `{ done: 2, total: 3, verb: 'Moving' }` and `null`.
  - The button order case expects `Select all`, `|`, `Move to sprint`, `Move to the top`, `Move to the bottom`, `|`, `Priority`, `Assignee`, `More actions`, `|`, `Clear selection`, and three vertical dividers.
  - The running-batch case still expects "Moving 2 of 3" and every button `aria-disabled`.
- [x] **Step 4: Run it:**

  ```
  npm --prefix web test -- tests/PlanningSelectionBar.test.js tests/SelectionBar.test.js tests/SelectionBarAction.test.js
  ```

  Expect every case to pass.
- [x] **Step 5: Check in a real browser** on the demo project: the buttons in order at 1440 px with labels; the Priority and Assignee menus with the check only for a shared value; More actions listing Archive and Delete permanently in the danger color; the same at 800 px (icons only, text as tooltips), at 390 px (the folded bar and the bottom sheet with Assignee as a submenu), in both themes and a Retro theme; hover, focus, Left and Right across the bar, Escape from a menu returning focus to its button. Stop the server with Ctrl+C.
- [x] **Step 6: Commit:** `feat(web): add Priority, Assignee and More actions to the Planning selection bar`.

### Task 7: The row menu of a selected row

**Kind:** peripheral (a menu over Task 4's logic)
**Breaking cases:** a right click on an unselected row while others are selected keeps its one-row menu and its own confirmations (targets a batch item shown for a row outside the selection); picking Archive from the batch menu asks once for the selection and not for the row (targets `pick` still routing `archive` to `removeRow`).

**Files:**

- Modify: `web/src/composables/usePlanningRowMenu.js`
- Test: `web/tests/usePlanningRowMenu.test.js`

**Interfaces:**

- Consumes: `usePlanningBatchEdits()` (`setField`, `archive`, `remove`, `priorityItems`, `assigneeItems`); `usePlanningBatch().isBusy`.
- Produces: no new export; `items(code)` and `pick(key)` change for a batch.

- [x] **Step 1: `batchItems`.** After the three moves add `{ separator: true }`, a Priority item (`key: 'priority'`, `label: 'Priority'`, `icon: IconSignal`, `submenu: priorityItems()`, `submenuLabel: \`Priority of ${count.value} tickets\``, `disabled: isBusy.value`), an Assignee item the same with `IconUser` and `assigneeItems()`, `{ separator: true }`, Archive (`key: 'archive'`, `icon: IconArchive`, `disabled: isBusy.value`) and Delete permanently (`key: 'delete'`, `icon: IconTrash2`, `danger: true`, `disabled: isBusy.value`). `isBusy` comes from `usePlanningBatch()`; the file's `usePlanningBatchMoves` import keeps `moveTo` and `toEdge`.
- [x] **Step 2: `pick`.** Inside the `nextTick` callback, before the existing branches, route for a batch: `key === 'archive'` calls the batch `archive()`, `key === 'delete'` calls `remove()`, and a key starting `priority:` or `assignee:` calls `setField(field, value)` with `value` being everything after the first colon. Each is guarded by `isBatch(code)`, as `top`, `bottom` and `to:` are, so an unselected row keeps `removeRow(code, () => confirmArchive(code))`. Update the doc comment to list the selection menu's items.
- [x] **Step 3: Update `web/tests/usePlanningRowMenu.test.js`.** The batch menu case (line 193) expects the keys `3 tickets`, `move-to`, `top`, `bottom`, then the separator, `priority`, `assignee`, the separator, `archive`, `delete`, and the labels in the same order. The busy case (line 244) sets the frame's progress (`usePlanningBatch().progress.value = { done: 1, total: 3, verb: 'Moving' }`, then `null`) in place of `batch.isBusy.value`, and expects the new items disabled too. The viewer case still expects no batch items.
- [x] **Step 4: Run it:**

  ```
  npm --prefix web test -- tests/usePlanningRowMenu.test.js tests/usePlanningBatchEdits.test.js
  ```

  Expect every case to pass.
- [x] **Step 5: Check in a real browser** on the demo project: the right click, the Menu key and Shift+F10 on a selected row open the menu titled with the count, with the items in order, the submenu names "Priority of 3 tickets" and "Assignee of 3 tickets", Archive and Delete permanently in the danger color; the same menu on an unselected row is the one-row menu. Stop the server with Ctrl+C.
- [x] **Step 6: Commit:** `feat(web): offer the batch edits and removals in the selected row menu`.

### Testing

- [x] **Unit** · `web/tests/usePlanningBatchEdits.test.js`, `web/tests/usePlanningBatchMoves.test.js`, and the updated `web/tests/PlanningSelectionBar.test.js` and `web/tests/usePlanningRowMenu.test.js`.
- [x] **Feature** · N/A: Testing effort adds no component test; the User Testing Guide drives the page.
- [x] **Verification** · Spec VP-1 to VP-6; tick only after each Verified when holds (use the `verification` skill): Driven on 2026-12-10 by the User Testing Guide rehearsal, after the review fixes; suite 238 files, 2735 passed, lint 0.
  - AC-1: pass (VP-1)
  - AC-2: pass (VP-1)
  - AC-3: pass (VP-1)
  - AC-4: pass (VP-1)
  - AC-5: pass (VP-1)
  - AC-6: pass (VP-5)
  - AC-7: pass (VP-2)
  - AC-8: pass (VP-2)
  - AC-9: pass (VP-2)
  - AC-10: pass (VP-2)
  - AC-11: pass (VP-2)
  - AC-12: pass (VP-3)
  - AC-13: pass (VP-3)
  - AC-14: pass (VP-3)
  - AC-15: pass (VP-3)
  - AC-16: pass (VP-3)
  - AC-17: pass (VP-2)
  - AC-18: pass (VP-2)
  - AC-19: pass (VP-4)
  - AC-20: pass (VP-4)
  - AC-21: pass (VP-4)
  - AC-22: pass (VP-2)
  - AC-23: pass (VP-3)
  - AC-24: pass (VP-2); the sentence is in the live region, and the user checks it is heard once
  - AC-25: pass (VP-6), by the viewer cases in `web/tests/PlanningSelectionBar.test.js` and `web/tests/usePlanningRowMenu.test.js` and `TestOnlyThisMachineWritesUntilWritesAreAllowed`, whose refusal `writing` in `internal/httpserver/server.go` applies to every PATCH and DELETE; a second device shows it to the user
  - AC-26: pass (VP-1)
  - VP-1: AC-1, AC-2, AC-3, AC-4, AC-5, AC-26
  - VP-2: AC-7, AC-8, AC-9, AC-10, AC-11, AC-17, AC-18, AC-22, AC-24
  - VP-3: AC-12, AC-13, AC-14, AC-15, AC-16, AC-17, AC-23, AC-24
  - VP-4: AC-19, AC-20, AC-21
  - VP-5: AC-6, AC-8, AC-16, AC-22, AC-23, AC-24
  - VP-6: AC-25

##### Manual *(covers VP-1 to VP-6)*

1. Run `make build` in `/storage/development/lioneil/diskette`, run `sh /tmp/claude-1000/s/800057509092/scratchpad/edit-demo-seed.sh`, and serve the demo in the foreground with `/storage/development/lioneil/diskette/diskette serve --port 8793` in `/tmp/claude-1000/s/800057509092/scratchpad/edit-demo`. Open `http://127.0.0.1:8793/planning` at 1440 px.
2. Drive the User Testing Guide's Walkthrough from step 1. Expect each step's result.
3. Cleanup: stop the server with Ctrl+C.

## User Testing Guide

*Rehearsed 2026-12-10: driven once, 3 steps corrected and re-driven.*
*Needs you: starting the server (Setup step 3), hearing the toasts announced once with a real screen reader (steps 3, 5, 11, 12, 14 and 15), and the viewer check in Checked for you, which needs a second device.*

The guide covers setting the priority or assignee of several Planning rows, archiving and deleting them, the refusals, the keyboard path, the phone bar and the label hiding, on a demo project. It runs with a real mouse; steps that change the window width use the browser's responsive mode.

### Setup

1. Already run for you. Build the app. Run in `/storage/development/lioneil/diskette`:

   ```
   make build
   ```

2. Already run for you. Make the demo project. The script is saved at `/tmp/claude-1000/s/800057509092/scratchpad/edit-demo-seed.sh`; run it with `sh` to make the demo at `/tmp/claude-1000/s/800057509092/scratchpad/edit-demo` from scratch each time. It writes this:

   ```
   #!/bin/sh
   set -e
   bin=/storage/development/lioneil/diskette/diskette
   demo=/tmp/claude-1000/s/800057509092/scratchpad/edit-demo
   rm -rf "$demo"
   mkdir -p "$demo"
   cd "$demo"
   $bin init --key PLN --name Plan
   $bin team add lioneil --name "Lioneil"
   $bin team add maria --name "Maria"
   $bin sprint new "Now"
   $bin sprint new "Next"
   $bin new "Active open" --points 3 --priority High --assignee lioneil --sprint SPRINT-0001 --column todo
   $bin new "Active in progress" --points 5 --sprint SPRINT-0001 --column in-progress
   $bin new "Active done" --points 2 --sprint SPRINT-0001 --column done
   $bin new "Next first" --points 2 --priority Low --sprint SPRINT-0002
   $bin new "Next last" --points 1 --sprint SPRINT-0002
   $bin new "Backlog three" --points 3
   $bin new "Backlog five" --points 5 --priority High --assignee maria
   $bin new "Backlog one" --points 1
   $bin new "Backlog eight" --points 8 --priority Low --assignee lioneil
   $bin new "Backlog two" --points 2
   $bin new "Backlog four" --points 4
   $bin new "Backlog six" --points 6
   $bin sprint start SPRINT-0001
   ```

   Expect `PLN-0001` to `PLN-0012`: `PLN-0001` to `PLN-0003` in the active sprint `SPRINT-0001` Now, `PLN-0004` and `PLN-0005` in the planned sprint `SPRINT-0002` Next, and `PLN-0006` to `PLN-0012` in the Backlog.
3. Serve it in the foreground. Run in `/tmp/claude-1000/s/800057509092/scratchpad/edit-demo`:

   ```
   /storage/development/lioneil/diskette/diskette serve --port 8793
   ```

   Open `http://127.0.0.1:8793/planning` in a window 1440 px wide, with the browser's developer tools open on the Network tab.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5 and VP-6)*

1. Tick the checkboxes of `PLN-0006`, `PLN-0007` and `PLN-0009` in the Backlog. Expect the bar "3 selected · 16 points" with, in order, Select all, a divider, Move to sprint, Move to the top, Move to the bottom, a divider, Priority, Assignee, More actions (icon only), a divider and Clear selection, each with its label except More actions and Clear selection.
2. Make the window 1200 px wide. Expect every label still shown. Make it 800 px wide. Expect every button as its icon alone, no sideways page scroll and no scrollbar in the bar, and a tooltip with its name on hover, for example "Priority". Make it 1440 px wide again.
3. Open Priority. Expect Critical, High, Medium, Low and Trivial, each with its priority mark and no item checked, since the three tickets have Medium, High and Low, and the menu named "Priority of 3 tickets" (read it from the accessibility tree). Pick High. Expect two PATCH requests in the Network tab, for `PLN-0006` then `PLN-0009`, and none for `PLN-0007`, which has High; the bar's count reading "Updating 1 of 2" while they run; the toast "Set priority High on 2 tickets"; the three tickets still selected; and focus back on the Priority button.
4. Open Priority again. Expect High checked, with focus on Critical: the menu opens on its first row even when another value is checked. Pick High. Expect no request and the toast "Those tickets already have priority High".
5. Open Assignee. Expect lioneil, maria and Unassigned with none checked, and the menu named "Assignee of 3 tickets". Pick lioneil. Expect two requests, for `PLN-0006` and `PLN-0007`, and the toast "Assigned 2 tickets to lioneil". Open Assignee again and expect lioneil checked. Pick Unassigned. Expect three requests and the toast "Unassigned 3 tickets". Open Assignee, expect Unassigned checked, and pick it. Expect no request and the toast "Those tickets are already unassigned".
6. Open More actions. Expect Archive and Delete permanently, the latter in the danger color. Press Escape. Expect the menu closed and focus on More actions.
7. Right click `PLN-0007`. Expect the menu titled "3 tickets" with Move to sprint, Move to the top and Move to the bottom, a separator, Priority and Assignee, a separator, Archive and Delete permanently in the danger color. Open Priority and pick Low. Expect three requests and the toast "Set priority Low on 3 tickets". Right click again, open Priority, and expect Low checked.
8. A refusal. In the Network tab block `*/api/v1/events*`, run this in `/tmp/claude-1000/s/800057509092/scratchpad/edit-demo`:

   ```
   /storage/development/lioneil/diskette/diskette edit PLN-0007 --title "Changed from the terminal"
   ```

   then open Priority in the bar and pick Critical. Expect the toast, as a warning, "Set priority Critical on 2 of 3 tickets. PLN-0007 changed elsewhere.", `PLN-0007` showing its new title, and all three tickets still selected. Unblock the events.
9. Make the window 390 px wide with touch emulation. Expect the bar to read, as icons, Move to sprint, Priority, More actions, a divider and Clear selection, with no sideways page scroll. Open More actions. Expect a bottom sheet listing Select all, Move to the top, Move to the bottom, Assignee, a separator, Archive and Delete permanently. Open Assignee in the sheet, expect the sheet to show the choices under a back row, and pick maria. Expect the toast "Assigned 3 tickets to maria". Make the window 1440 px wide and turn touch emulation off.
10. Open Settings (the gear in the header), set Theme to Dark and close it, then do the same with Retro Dark. The selection stays. In each, open More actions and choose Archive. Expect the dialog "Archive 3 tickets?" with the message "They move to the archived column, hidden from the board.", the three tickets listed with code, title and points (`PLN-0006` "Backlog three" 3, `PLN-0007` "Changed from the terminal" 5, `PLN-0009` "Backlog eight" 8), and Cancel focused. Press Escape. Expect no request, focus on More actions and the selection kept. Switch back to Light.
11. Press Clear selection. Tick `PLN-0005`, `PLN-0008` and `PLN-0010`. Open More actions, choose Archive, and press Cancel. Expect no request and the selection kept. Choose Archive again and press Archive. Expect three DELETE requests in the order `PLN-0005`, `PLN-0008`, `PLN-0010`, the count "Archiving 2 of 3" while they run, the three rows gone and out of the selection, the bar gone, the toast "Archived 3 tickets", the Next heading reading "1 ticket, 2 points" and the Backlog heading "5 tickets, 26 points", and focus on the row `PLN-0011`, the row below the last archived one.
12. A refusal of a removal. Block `*/api/v1/events*`, run this in the demo folder:

    ```
    /storage/development/lioneil/diskette/diskette delete PLN-0009 --hard --yes
    ```

    then tick `PLN-0006`, `PLN-0007` and `PLN-0009`, and archive them from More actions. Expect `PLN-0006` and `PLN-0007` gone, `PLN-0009` still listed and selected, focus on `PLN-0009`, the row below the last archived one (`PLN-0008` went in the step before), and the toast, as a warning, "Archived 2 of 3 tickets. No ticket PLN-0009.". Unblock the events and reload the page if `PLN-0009` is still listed.
13. Tick `PLN-0011` and `PLN-0012`, the only two rows left in the Backlog. Open More actions and choose Delete permanently. Expect "Delete 2 tickets permanently?" with the message "This removes their folders with their documents and comments.", the two tickets listed, the field "Type 2 to confirm" focused, and the Delete button disabled. Press Escape and expect no request and focus on More actions. Choose Delete permanently again, type 1 and expect Delete still disabled, type 2 instead and expect Delete enabled, then press it. Expect two DELETE requests ending `?hard=1`, the toast "Deleted 2 tickets", and focus on the Backlog's chevron, since no row is left in the group.
14. The keyboard. Tick `PLN-0002` and `PLN-0004`. Press Tab until focus reaches the bar, then Right until Priority has focus. Press Enter, then Down to High, then Enter. Expect the toast "Set priority High on 2 tickets" and focus on Priority. Press Left until Move to sprint has focus, then Right to More actions and Enter; press Escape. Expect focus back on More actions.
15. From the keyboard, move focus to the row `PLN-0004` and press Shift+F10. Expect the menu titled "2 tickets". Choose Archive and confirm. Expect two DELETE requests, the toast "Archived 2 tickets", and focus on the row `PLN-0001`. `PLN-0004`, the last archived row, has no row below it in Next, so focus goes to the nearest unselected row above the first archived row: `PLN-0002` is in Now, and the row above it is `PLN-0001`. Read the live region, or a screen reader, at steps 3, 5, 11, 12 and 14. Expect each toast's sentence announced once.
16. Press Escape to clear the selection.

### Checked for you

- A viewer: the server lets every request from its own machine write (`canWrite` in `internal/httpserver/server.go`), so a viewer needs a second device. `PlanningSelectionBar.vue` renders only `v-if="canWrite"`, `isBatch` in `usePlanningRowMenu.js` needs it, and the existing case "is absent for a viewer" in `web/tests/PlanningSelectionBar.test.js` covers the bar. The check that needs you: serve the demo with `--host 0.0.0.0 --port 8794`, open the machine's LAN address on port 8794 from another device, and expect no checkbox, no bar and no menu item; a `DELETE` sent to the server from it is answered 403.

### Cleanup

1. Stop the server with Ctrl+C.
2. Remove the demo project. Run in any folder:

   ```
   rm -rf /tmp/claude-1000/s/800057509092/scratchpad/edit-demo
   ```
