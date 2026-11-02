# Archive or delete a ticket from its row menu on the Planning page

**Code:** DEV-0087 · **Date:** 2026-11-02 · **Ticket:** [DEV-0087-ticket-archive-or-delete-a-ticket-from-its-row-menu-on-the-planning.md](DEV-0087-ticket-archive-or-delete-a-ticket-from-its-row-menu-on-the-planning.md) · **Spec:** [DEV-0087-spec-archive-or-delete-a-ticket-from-its-row-menu-on-the-planning.md](DEV-0087-spec-archive-or-delete-a-ticket-from-its-row-menu-on-the-planning.md)

**Estimate:** 2 points: 1 phase and 3 tasks.

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes for tracking. This plan describes the work. A builder writes the code and the tests from the behavior stated here, test first. Attribution is off: nothing written for this plan carries an attribution marker of any kind, and every subagent dispatched for it is told so.

**Goal:** A writer archives or deletes a ticket from its Planning row menu, with the drawer's dialogs, and focus goes to a neighbouring row.

**Design:** The spec has the decisions and the Verification Plan. No mockup: the items and dialogs look as they do in the drawer.

**Architecture:** Web only. The drawer's confirmations move into `useTicketRemoval`; the row menu adds two items that call it through a new `useBacklogMoves.removeRow`, which moves focus after a row leaves.

**Tech stack:** Vue 3.5 `<script setup>`, Vitest with happy-dom, ESLint with the repo's rules in `web/eslint/rules/` (the `composable-shape` rule wants one named export per composable file), Prettier, Stylelint, cspell.

## Global Constraints

- Commits are Conventional Commits, subject line only, with no trailer and no attribution of any kind. No ticket code, phase, task, Acceptance Criterion, spec or `docs/` path in code, comments, test names or commit subjects. Use `feat(web): ...`, `refactor(web): ...` and `test(web): ...`.
- Comments and JSDoc are plain sentences in the style of the surrounding file, JSDoc 3 tags (`@param`, `@returns`), with no em dash, no en dash and no negative parallelism.
- The dialog wording is exactly the drawer's: "Archive DEV-0042?" / "It moves to the archived column, hidden from the board." / action "Archive"; "Delete DEV-0042 permanently?" / "This removes the ticket's folder with its documents and comments." / action "Delete" / typed: the code. The toasts stay `useTicketWrites`'s "Archived DEV-0042" and "Deleted DEV-0042".
- The server, the CLI, MCP and the API are unchanged.

## Code grounding

- Create: `web/src/composables/useTicketRemoval.js`: the two confirmations, shared by the drawer and the row menu.
- Modify: `web/src/composables/useTicketActions.js:38-56`: its `archive` and `remove` use `useTicketRemoval` and close the drawer on true.
- Modify: `web/src/composables/useBacklogMoves.js:76-83` (`selectorAfterLeaving`) and its return value: add `removeRow(code, write)`.
- Modify: `web/src/composables/usePlanningRowMenu.js:53-91` (`items`) and `:95-105` (`pick`): the two items and their picks.
- Test: `web/tests/useTicketRemoval.test.js` (new), `web/tests/usePlanningRowMenu.test.js`, `web/tests/useBacklogMoves.test.js`; `web/tests/useTicketActions.test.js` passes unchanged.

## Confidence

- High. `useConfirm.ask` (`web/src/composables/useConfirm.js:19`) already takes `typed`; `DropMenu` already draws `danger` and `icon`; `selectorAfterLeaving` is the focus rule a done ticket sent to the Backlog uses. Rejected: copying the dialog strings into the row menu, which would keep two copies.
- Untested at plan time: whether the confirm dialog returns focus to the element focused when it opened on cancel; `removeRow` focuses the row on false either way.

## Phase 1: Archive and delete from the row menu (2 points)

### Task 1.1: `useTicketRemoval`, used by the drawer

**Files:** Create `web/src/composables/useTicketRemoval.js`; modify `web/src/composables/useTicketActions.js`; test `web/tests/useTicketRemoval.test.js`.

**Interfaces:**
- Consumes: `useConfirm().ask({ title, message, action, typed? }) -> Promise<boolean>`; `writes.archive(code) -> Promise<boolean>`, `writes.remove(code) -> Promise<boolean>` from `useTicketWrites`.
- Produces: `useTicketRemoval(writes) -> { confirmArchive(code: string): Promise<boolean>, confirmDelete(code: string): Promise<boolean> }`.

- [ ] **Step 1: Write the failing tests** in `web/tests/useTicketRemoval.test.js`: `confirmArchive` calls `ask` with the archive title, message and action, then `writes.archive(code)`, and resolves its result; `confirmDelete` calls `ask` with the delete title, message, action and `typed: code`, then `writes.remove(code)`; a cancel resolves false and calls neither write; a refused write resolves false.
- [ ] **Step 2: Run them, watch them fail**: `cd web && npx vitest run tests/useTicketRemoval.test.js`.
- [ ] **Step 3: Implement** the composable, then make `useTicketActions`'s `archive` and `remove` call it and `close()` on true.
- [ ] **Step 4: Run** `npx vitest run tests/useTicketRemoval.test.js tests/useTicketActions.test.js`: all pass.
- [ ] **Step 5: Commit**: `refactor(web): share the archive and delete confirmations`.

### Task 1.2: The row menu items and `removeRow`

**Files:** Modify `web/src/composables/useBacklogMoves.js`, `web/src/composables/usePlanningRowMenu.js`; test `web/tests/useBacklogMoves.test.js`, `web/tests/usePlanningRowMenu.test.js`.

**Interfaces:**
- Consumes: `useTicketRemoval(useTicketWrites()) -> { confirmArchive, confirmDelete }`; `selectorAfterLeaving(code, group) -> string` inside `useBacklogMoves`.
- Produces: `useBacklogMoves().removeRow(code: string, write: () => Promise<boolean>) -> Promise<void>`.

- [ ] **Step 1: Write the failing tests.** In `useBacklogMoves.test.js`: `removeRow` with a write that removes the ticket from `tickets` and resolves true focuses the row below; the last row focuses the row above; the only row focuses `[data-group="…"] [data-chevron]`; a write resolving false focuses the row itself. In `usePlanningRowMenu.test.js`: a writer's items end with `copy-link`, a separator, `archive` (icon `IconArchive`) and `delete` (icon `IconTrash2`, `danger: true`); the existing reader and closed-sprint tests now also assert neither key is present; picking `archive` asks the archive question and, confirmed, calls the archive API; picking `delete` asks with the code to type.
- [ ] **Step 2: Run them, watch them fail**: `npx vitest run tests/useBacklogMoves.test.js tests/usePlanningRowMenu.test.js`.
- [ ] **Step 3: Implement** `removeRow` (read the target with `selectorAfterLeaving` before awaiting the write; on true `focusAt(target)`, else `focusRow(code)`), return it from `useBacklogMoves`, then add the two items after the existing `copy-link` item behind the same `canWrite` and not-closed condition the moves use, and the two pick branches.
- [ ] **Step 4: Run** the two test files: all pass.
- [ ] **Step 5: Commit**: `feat(web): archive or delete a ticket from its Planning row menu`.

### Task 1.3: The whole check set and the browser

- [ ] **Step 1:** In `web/`: `npx vitest run`, `npx eslint src tests`, `npm run lint:rules`, `npx stylelint "src/**/*.{css,vue}"`, `npx prettier --check src tests`, `npm run lint`, `npm run build` (initial JS within the 150 KB budget). All clean.
- [ ] **Step 2:** Rebuild the binary: `cd web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`.
- [ ] **Step 3:** Drive the Manual below in a headless browser.

### Testing

- [ ] **Unit** · `web/tests/useTicketRemoval.test.js`, `web/tests/useBacklogMoves.test.js`, `web/tests/usePlanningRowMenu.test.js`, `web/tests/useTicketActions.test.js`.
- [ ] **Feature** · N/A: no server change; the browser run below covers the assembled page.
- [ ] **Verification** · Spec VP-1, VP-2, VP-3: tick only after each Verified when holds.

##### Manual *(covers VP-1, VP-2, VP-3)*

1. Make a scratch project: `cp -a /tmp/planning-moves <scratchpad>/row-remove-check` (never `/tmp/planning-moves-rank`), `cd` into it and `git init -q && git add -A && git commit -qm init` if it is not a repository.
2. Run `/tmp/diskette serve --port 7759` there in the background; stop it at the end by the PID `ss -ltnp | grep ':7759 '` shows. Never port 7700, never `pkill -f`.
3. Open http://127.0.0.1:7759/planning at 1440x900 with playwright-core from `/storage/development/codrasil/itinerarium/node_modules/playwright-core`.
4. Open the ⋯ menu of a Backlog row in the middle of its group. Expect the last items: a separator, Archive, Delete permanently with the danger class.
5. Open the menu of a row in a closed sprint, if the project has one (else close a sprint with `/tmp/diskette sprint complete` on a copy). Expect no Archive or Delete item.
6. Archive the middle row: expect the dialog "Archive DEV-…?", confirm, expect the row gone, the toast "Archived DEV-…", the group's ticket and point tallies lower by the ticket and its points, and focus on the row that was below.
7. Archive the last row of a group: focus goes to the row above. Archive the only row of a group: focus goes to its chevron.
8. Delete permanently a row: Delete is disabled until the code is typed; after it, the toast "Deleted DEV-…" and the ticket folder is gone in `git status`.
9. Cancel each dialog once (button and Escape): nothing changes and focus is on the row.
10. Archive a ticket through the CLI in the scratch project without waiting for the page to update (or stop the live update by stopping and restarting the server around the pick), then pick Archive on its row: expect a warning toast with the server's reason, and the row focused.
11. At 390x844 open a row menu: Archive and Delete permanently are bottom-sheet rows.
12. Open http://<LAN address>:7759/planning (read-only): the row menu has Open and Copy link only.
13. Cleanup: stop the server by its PID and remove the scratch copy.

## User Testing Guide

### Setup

1. Rebuild: `cd web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette` (done by the agent before the hand-off).
2. Serve your test project with `/tmp/diskette serve` in the foreground and open its Planning page.

### Walkthrough *(covers VP-1, VP-2, VP-3)*

1. Open a Backlog row's ⋯ menu: it ends with Archive and Delete permanently, the latter in red.
2. Pick Archive and confirm: the row leaves, "Archived DEV-…" shows, the Backlog's totals drop, and focus is on the next row.
3. Pick Delete permanently on another row: type its code to enable Delete, confirm, and see "Deleted DEV-…".
4. Open a row menu and pick Archive, then Cancel: nothing changes and focus is back on the row.
5. Open the row menu of a ticket in a closed sprint: no Archive or Delete.

### Cleanup

1. Restore the archived ticket with `git checkout` in your test project if you want it back, and stop the server with Ctrl+C.
