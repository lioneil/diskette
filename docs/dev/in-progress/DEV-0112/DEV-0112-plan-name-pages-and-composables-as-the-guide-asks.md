# Name pages and composables as the guide asks

Ticket: DEV-0112. Spec: `DEV-0112-spec-name-pages-and-composables-as-the-guide-asks.md` beside this file. Branch: `feature/DEV-0112-page-and-composable-names`, cut from `main` at `5d3f4a8`, worktree `/storage/development/lioneil/diskette-DEV-0112`.

## Code grounding

- Modify: `web/src/router.js`.
- Rename with `git mv`, then update the export inside: `web/src/composables/{useNewTicket,useAddDocument,useConfirm,useAddLink,useCopy,useOpenTicket,useCardMoves,useBacklogMoves}.js`.
- Rename with `git mv`: `web/tests/{useAddLink,useConfirm,useBacklogMoves}.test.js`.
- Modify (imports and calls): `web/src/components/board/{KanbanBoard,KanbanColumn,NewTicketModal}.vue`, `web/src/components/controls/{ConfirmDialog,CopyButton}.vue`, `web/src/components/planning/PlanningMainWindow.vue`, `web/src/components/ticket/{AddDocumentModal,ItemDetail,TicketLinks}.vue`, `web/src/pages/{board,planning}/[code].vue`, `web/src/composables/{useCommands,useCopyFeedback,useDocumentLabel,useEditSession,usePlanningRowMenu,usePlanningSortable,useShortcuts,useSprintActions,useSprintDialog,useSprintMenu,useTicketActions,useTicketPanel,useTicketRemoval}.js`, `web/tests/{useDocumentLabel,usePlanningRowMenu,usePlanningSortable,useSprintActions,useSprintMenu,useTicketActions,useTicketRemoval}.test.js`.
- Modify: `web/eslint-suppressions.json`, the eight path keys only.

## Global Constraints

- Read `docs/wiki/coding/README.md` and `docs/wiki/coding/vue/README.md` before editing.
- Only names change; behavior, comments and assertions stay. A failing test is a bug in the rename.
- Never run `npm run format` or `eslint --fix .` on the whole tree. Format touched files with `npx prettier --write <files>` if an import line's length changes its wrapping.
- Run everything from `/storage/development/lioneil/diskette-DEV-0112/web`.
- Commit messages: Conventional Commits subject only, no trailer of any kind (no `Co-Authored-By`, no `Generated with`, no session URL). Commits describe the code and never name a ticket code, a phase or a task. No em or en dashes anywhere.

## Phase 1: Rename

### Task 1: Pages and composables

- [ ] **Step 1:** Record the baseline on `main`'s tree before editing: `npm test` pass count, and `npm run lint:types 2>&1 | grep -c 'error TS'`.
- [ ] **Step 2:** In `router.js`, declare `BoardPage` and `PlanningPage` as lazy imports and use them in the routes. Commit `refactor(web): name the routed pages BoardPage and PlanningPage`.
- [ ] **Step 3:** For each row of the spec's rename table: `git mv` the composable (and its test file where one exists), replace the old name word-bounded across `web/src` and `web/tests`, and rename the path key in `web/eslint-suppressions.json`. One commit for all eight: `refactor(web): name composables after the state they manage`.
- [ ] **Step 4:** Run `npx eslint . --prune-suppressions` and confirm `git diff --stat web/eslint-suppressions.json` is empty after it.

## Verification

- [ ] VP-1: Names and checks.
- [ ] VP-2: The board works.
