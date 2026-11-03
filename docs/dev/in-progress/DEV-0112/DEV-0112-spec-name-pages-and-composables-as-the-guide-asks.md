# Name pages and composables as the guide asks

Ticket: DEV-0112, part of the epic DEV-0094. The guide pages are `docs/wiki/coding/vue/routing.md` ("A routed view is a page"), `docs/wiki/coding/vue/principles.md` ("A component owns its state") and `docs/wiki/coding/vue/composables.md` ("Name it after what it manages").

## Summary

The router names its two pages `BoardPage` and `PlanningPage`, and eight composables take the names the guide asks for: three after the component whose state they hold, five after what they manage in place of an action. Each rename moves the file, its export, every import and call, the matching test file, and the file's key in `web/eslint-suppressions.json`. The board looks and behaves as before.

## Decisions

Approved by the user on 2026-11-04:

- `web/src/router.js` declares `const BoardPage = () => import('@/pages/board/[code].vue')` and `const PlanningPage = () => import('@/pages/planning/[code].vue')`, and the routes use them. The pages stay lazy, so the build keeps its page chunks; the guide's rule asks for a PascalCase identifier ending in `Page`, and the static import in its example is one way to have one.
- The renames:

  | Old | New | Why |
  |---|---|---|
  | `useNewTicket` | `useNewTicketModal` | the state of `NewTicketModal.vue` |
  | `useAddDocument` | `useAddDocumentModal` | the state of `AddDocumentModal.vue` |
  | `useConfirm` | `useConfirmDialog` | the state of `ConfirmDialog.vue` |
  | `useAddLink` | `useLinkPicker` | the add-link picker's kind, term, results and open state; `useTicketLinks` is taken |
  | `useCopy` | `useClipboard` | the clipboard write and its toast |
  | `useOpenTicket` | `useRecentRecorder` | records the routed ticket in the recent list |
  | `useCardMoves` | `useCardMoveKeys` | the Alt and arrow keys that move a board card |
  | `useBacklogMoves` | `usePlanningRowMoves` | the moves of a Planning row, between sprints as well as the backlog |

- A later inline new-ticket form on a card splits the draft and `submit` back out of `useNewTicketModal` into `useNewTicket`, which then names the data both forms share. The user chose not to file a stacked `useOverlay` now.
- No lint rule reports these names (all three guide rules are enforced by review), so the ticket prunes nothing from `web/eslint-suppressions.json`. The suppressions are keyed by file path, so each renamed file's key is renamed with it, or the file's suppressed JSDoc and class reports would fail `lint:js`.
- `useCopyFeedback` keeps its name: it manages the copied state of a button.
- Only names change. No comment, JSDoc, behavior or test assertion changes, apart from the names inside them (a `describe` title, a `vi.mock` path, a comment that names the composable).

## Acceptance Criteria

1. `web/src/router.js` imports the pages under `BoardPage` and `PlanningPage` and the routes refer to them.
2. Outside `docs/dev/` and the installed guide in `docs/wiki/coding/`, a word-bounded grep for the eight old names finds nothing in the repository, and each new name is the file name, the export and the import of its composable.
3. `web/tests/useLinkPicker.test.js`, `web/tests/useConfirmDialog.test.js` and `web/tests/usePlanningRowMoves.test.js` replace the old three test files.
4. `web/eslint-suppressions.json` holds the same counts as on `main`, under the new paths, and `npx eslint . --prune-suppressions` leaves it unchanged.
5. `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build` in `web/` each exit 0, the test count equals `main`'s, and `npm run lint:types` reports no more errors than on `main`.
6. The board behaves as before: the board and Planning pages load, an opened ticket appears in the recent list, the New ticket modal creates a ticket, Add document adds a document, the link picker adds a link, a confirm dialog asks and answers, a copy shows its toast, Alt and an arrow move a card, and a Planning row moves to another sprint; the console shows no import error.

## Verification Plan

### VP-1: Names and checks (covers AC 1 to 5)

- **Preconditions:** the branch, with `npm ci` run in `web/`.
- **Expectations:** the old names are gone, the suppressions follow the files, and lint, tests, build and the type check are no worse than `main`.
- **Verified when:** `grep -rnwE 'useNewTicket|useAddDocument|useConfirm|useAddLink|useCopy|useOpenTicket|useCardMoves|useBacklogMoves' --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=dev --exclude-dir=coding .` prints nothing (the installed guide copy in `docs/wiki/coding/` uses `useOpenTicket` in an example and is never edited here); `router.js` reads as AC 1; the three test files exist and the old ones do not; the suppressions file's counts per rule equal `main`'s and a prune run leaves it unchanged; the four commands exit 0 with the test count equal to `main`'s; the `lint:types` error count is at most `main`'s.

### VP-2: The board works (covers AC 6)

- **Preconditions:** VP-1 holds; `npm run build` in `web/`, `go build -o <scratchpad>/diskette ./cmd/diskette`, and `diskette serve` run from a scratch copy of the board, stopped when the check ends.
- **Expectations:** every renamed composable still runs where it is used.
- **Verified when:** in the browser each action of AC 6 works and the console shows no error naming a module or an undefined function.
