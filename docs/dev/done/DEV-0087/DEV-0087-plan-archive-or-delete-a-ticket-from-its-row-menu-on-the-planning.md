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

- [x] **Step 1: Write the failing tests** in `web/tests/useTicketRemoval.test.js`: `confirmArchive` calls `ask` with the archive title, message and action, then `writes.archive(code)`, and resolves its result; `confirmDelete` calls `ask` with the delete title, message, action and `typed: code`, then `writes.remove(code)`; a cancel resolves false and calls neither write; a refused write resolves false.
- [x] **Step 2: Run them, watch them fail**: `cd web && npx vitest run tests/useTicketRemoval.test.js`.
- [x] **Step 3: Implement** the composable, then make `useTicketActions`'s `archive` and `remove` call it and `close()` on true.
- [x] **Step 4: Run** `npx vitest run tests/useTicketRemoval.test.js tests/useTicketActions.test.js`: all pass.
- [x] **Step 5: Commit**: `refactor(web): share the archive and delete confirmations`.

### Task 1.2: The row menu items and `removeRow`

**Files:** Modify `web/src/composables/useBacklogMoves.js`, `web/src/composables/usePlanningRowMenu.js`; test `web/tests/useBacklogMoves.test.js`, `web/tests/usePlanningRowMenu.test.js`.

**Interfaces:**
- Consumes: `useTicketRemoval(useTicketWrites()) -> { confirmArchive, confirmDelete }`; `selectorAfterLeaving(code, group) -> string` inside `useBacklogMoves`.
- Produces: `useBacklogMoves().removeRow(code: string, write: () => Promise<boolean>) -> Promise<void>`.

- [x] **Step 1: Write the failing tests.** In `useBacklogMoves.test.js`: `removeRow` with a write that removes the ticket from `tickets` and resolves true focuses the row below; the last row focuses the row above; the only row focuses `[data-group="…"] [data-chevron]`; a write resolving false focuses the row itself. In `usePlanningRowMenu.test.js`: a writer's items end with `copy-link`, a separator, `archive` (icon `IconArchive`) and `delete` (icon `IconTrash2`, `danger: true`); the existing reader and closed-sprint tests now also assert neither key is present; picking `archive` asks the archive question and, confirmed, calls the archive API; picking `delete` asks with the code to type.
- [x] **Step 2: Run them, watch them fail**: `npx vitest run tests/useBacklogMoves.test.js tests/usePlanningRowMenu.test.js`.
- [x] **Step 3: Implement** `removeRow` (read the target with `selectorAfterLeaving` before awaiting the write; on true `focusAt(target)`, else `focusRow(code)`), return it from `useBacklogMoves`, then add the two items after the existing `copy-link` item behind the same `canWrite` and not-closed condition the moves use, and the two pick branches.
- [x] **Step 4: Run** the two test files: all pass.
- [x] **Step 5: Commit**: `feat(web): archive or delete a ticket from its Planning row menu`.

### Task 1.3: The whole check set and the browser

- [x] **Step 1:** In `web/`: `npx vitest run`, `npx eslint src tests`, `npm run lint:rules`, `npx stylelint "src/**/*.{css,vue}"`, `npx prettier --check src tests`, `npm run lint`, `npm run build` (initial JS within the 150 KB budget). All clean.
- [x] **Step 2:** Rebuild the binary: `cd web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`.
- [x] **Step 3:** Drive the Manual below in a headless browser.

### Testing

- [x] **Unit** · `web/tests/useTicketRemoval.test.js`, `web/tests/useBacklogMoves.test.js`, `web/tests/usePlanningRowMenu.test.js`, `web/tests/useTicketActions.test.js`.
- [x] **Feature** · N/A: no server change; the browser run below covers the assembled page.
- [x] **Verification** · Spec VP-1, VP-2, VP-3: tick only after each Verified when holds. Driven 2026-11-02 at 1440 and 390 px; the reader case through a `can_write: false` meta answer.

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
12. Read-only: the server counts this machine's own LAN address as a writer, so in the headless browser answer `/api/v1/meta` with `can_write: false` (route the request, fetch it and change the field). Open a row's ⋯ menu: Open and Copy link only.
13. Cleanup: stop the server by its PID and remove the scratch copy.

## User Testing Guide

*Rehearsed 2026-11-02: driven end to end, 2 steps corrected.*
*Needs you: nothing.*

### Setup

1. Rebuilt already: `/tmp/diskette` holds this branch (`cd web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette` to redo it).
2. Make a throwaway copy of the test project: `rm -rf /tmp/row-remove-try && cp -a /tmp/planning-moves /tmp/row-remove-try && cd /tmp/row-remove-try`.
3. Run `/tmp/diskette serve --port 7760` there in the foreground and open http://127.0.0.1:7760/planning.

### Walkthrough *(covers VP-1, VP-2, VP-3)*

1. Point at a Backlog row and open its ⋯ menu: it ends with a line, Archive, and Delete permanently in red.
2. On PLN-0009 (it has points), pick Archive and confirm: the row leaves, "Archived PLN-0009" shows, the Backlog's ticket and point totals drop by one ticket and its points, and focus is on the row that was below it.
3. Open the ⋯ menu of another row, pick Delete permanently: Delete stays disabled until you type the ticket's code. Type it and confirm: "Deleted" with its code shows and the row leaves.
4. Open a row's menu, pick Archive, then press Cancel: nothing changes and focus is back on the row. Do it again with Escape.
5. Open the collapsed CLOSED SPRINTS group, expand SPRINT-0001 (Warm up) with its chevron, and open one of its rows' menu: it has Open and Copy link only.
6. Narrow the window to a phone's width and open a row's menu: Archive and Delete permanently are rows of the bottom sheet.

### Cleanup

1. Stop the server with Ctrl+C and remove the copy: `rm -rf /tmp/row-remove-try`.
