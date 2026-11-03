# Fix the small JavaScript rule reports

Ticket: DEV-0096. Spec: `DEV-0096-spec-fix-the-small-javascript-rule-reports.md` beside this file. Branch: `feature/DEV-0096-small-js-rule-reports`, worktree `/storage/development/lioneil/diskette-DEV-0096`.

## Code grounding

- Modify: `web/src/api/client.js:4-27`: `fail` and `request` build their errors with `Object.assign`.
- Modify: `web/src/api/files.js:5`, `web/src/composables/useDocumentLabel.js:31`: template literals.
- Modify: `web/src/api/sprints.js:12`, `web/src/api/tickets.js:21`, `web/src/composables/useAddDocument.js:49`: camelCase copies of `expected_hash` and `doc_kinds`.
- Modify: `web/src/composables/{useBoardScroll.js:46,useBoardView.js:62,useBodyEditor.js:311,useDrawerStack.js:191,usePlanningFilterAnnouncement.js:26,useTicketFields.js:48}`: nested ternaries.
- Modify: `web/src/composables/{useBodyEditor.js:283,usePlanningNavigation.js:34,useTicketWrites.js:217}`: `curly`.
- Modify: `web/src/composables/{useSprints.js:37,55,useMeta.js:16,useBodyEditor.js:319,useBacklogMoves.js:172,useTicketWrites.js:63}`: `.then` to `await`.
- Modify: the 19 composables of the rename table in Task 3, plus every `.vue` component and `web/tests/*.test.js` file that reads a renamed key.
- Modify: `web/eslint-suppressions.json`: pruned.

## Global Constraints

- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/README.md` and the pages for the rule at hand (`expressions.md`, `async.md`, `naming.md`, `errors.md`) before editing.
- Behaviour does not change. A test that fails after a rename is updated to the new name only; a test that fails for any other reason is a bug in the change.
- Touch only the lines the change needs. No `func-style` conversion, no JSDoc, no class renames: later tickets own those, and the suppressions file still allows them.
- Never run `npm run format` or `eslint --fix .` on the whole tree: `eslint --fix` rewrites suppressed reports. Format edited files with `npx prettier --write <files>`.
- Run everything from `/storage/development/lioneil/diskette-DEV-0096/web`.
- Commit messages: Conventional Commits subject only, no trailer of any kind (no `Co-Authored-By`, no `Generated with`, no session URL). Commits describe the code and never name a ticket code, a phase or a task. No em or en dashes anywhere.

## Phase 1: Clear the reports

### Task 1: The lint reports

**Files:** `web/src/api/files.js`, `web/src/api/sprints.js`, `web/src/api/tickets.js`, and in `web/src/composables/`: `useAddDocument.js`, `useBoardScroll.js`, `useBoardView.js`, `useBodyEditor.js`, `useDocumentLabel.js`, `useDrawerStack.js`, `usePlanningFilterAnnouncement.js`, `usePlanningNavigation.js`, `useTicketFields.js`, `useTicketWrites.js`, and `web/eslint-suppressions.json`.

- [x] **Step 1:** List the reports with suppressions ignored: `E=$(mktemp) && echo '{}' > $E && npx eslint . --suppressions-location $E --format json -o $E.out.json`, then count the messages of `no-nested-ternary`, `curly`, `prefer-template` and `camelcase` in `$E.out.json`. Expect 6, 3, 2 and 3 at the lines in Code grounding.
- [x] **Step 2:** Fix each site. Nested ternary: a lookup object, early returns, or a small helper, whichever is plainest. `curly`: join the line or add braces. `prefer-template`: a template literal. `camelcase`: rename the destructured or local binding to camelCase (`expectedHash`, `docKinds`) and keep the snake_case key on the wire as a computed string key (`{ ['expected_hash']: expectedHash }`), since `camelcase` reports a bare snake_case key and Prettier unquotes a quoted one.
- [x] **Step 3:** Step 1's command counts 0 for the four rules.
- [x] **Step 4:** `npx eslint --prune-suppressions`, then `grep -cE '"(no-nested-ternary|curly|prefer-template|camelcase)"' eslint-suppressions.json` prints 0, and `git diff eslint-suppressions.json` shows only removals.
- [x] **Step 5:** `npm run lint` and `npm test` exit 0.
- [x] **Step 6:** Commit: `refactor(web): clear nested ternaries, braceless ifs, string concatenation and snake_case names`.

### Task 2: Promise chains and the client's errors

**Files:** `web/src/api/client.js`, `web/src/composables/useSprints.js`, `useMeta.js`, `useBodyEditor.js`, `useBacklogMoves.js`, `useTicketWrites.js`.

- [x] **Step 1:** In `api/client.js`, `fail` returns ``Object.assign(new Error(info.message || `HTTP ${res.status}`), { hint, code, status, hash, content })`` with the same values as today, and `request`'s catch throws `Object.assign(new Error('Cannot reach the server.'), { hint: 'Run diskette serve in the project folder.', offline: true })`, keeping the comment on `offline`.
- [x] **Step 2:** Convert `useSprints.js:37`, `useSprints.js:55`, `useMeta.js:16` and `useBodyEditor.js:319` to `await` inside an `async` function. Keep each chain's error handling: a `.catch` becomes `try`/`catch` with the same body, and a chain whose promise was not awaited by its caller stays fire and forget (call the new async function without `await`).
- [x] **Step 3:** Convert the two queues, `useBacklogMoves.js:172` and `useTicketWrites.js:63`. The order rule is the thing to keep: today `before ? before.catch(() => {}).then(work) : work()` starts `work` only after `before` settles and ignores `before`'s rejection. The `await` form:

  ```js
  const run = async () => {
    await before?.catch(() => {});
    return work();
  };
  const mine = run();
  ```

  When `before` is absent, today's `work()` starts in the same tick. Check the callers and the tests (`web/tests/useBacklogMoves.test.js` and `web/tests/useTicketWrites.test.js` when present); if anything reads `work`'s synchronous effects, keep `before ? run() : work()`.
- [x] **Step 4:** `grep -rnE '\.then\(' src` prints nothing; `npm run lint:types 2>&1 | grep 'src/api/client.js'` prints nothing; `npm test` exits 0.
- [x] **Step 5:** Commit: `refactor(web): await promises and build API errors with Object.assign`.

### Task 3: Boolean ref names

**Files:** the composables in the table, and the components and tests that read their returned keys.

The renames (file, old, new):

| File | Old | New |
|---|---|---|
| `useAddLink.js:14`, `useDropMenu.js:26`, `useSprintChip.js:51` | `open` | `isOpen` |
| `useBodyEditor.js:80`, `useTitleEdit.js:10` | `editing` | `isEditing` |
| `useBodyEditor.js:82` | `needsMarkdown` | `isMarkdownNeeded` |
| `useBodyEditor.js:87` | `linkOpen` | `isLinkOpen` |
| `useBodyEditor.js:90` | `hadLink` | `hasLink` |
| `useCopyFeedback.js:6` | `done` | `isCopied` |
| `useDocumentDrawer.js:34` | `byReader` | `isOpenedByReader` |
| `useDocumentFile.js:24` | `loading` | `isLoading` |
| `useDoneWindow.js:33` | `showAll` | `isShowingAll` |
| `useDrawerStack.js:110` | `dragging` | `isDragging` |
| `useDrawerStack.js:184` | `animate` | `isAnimating` |
| `useLivePulse.js:7` | `ringing` | `isRinging` |
| `useLiveUpdates.js:16` | `connected` | `isConnected` |
| `useNewTicket.js:18`, `useSprintDialog.js:31` | `busy` | `isBusy` |
| `useRetryButton.js:8` | `working` | `isWorking` |
| `useSprints.js:11` | `loaded` | `isLoaded` |
| `useTicket.js:8` | `notFound` | `isNotFound` |
| `useToggle.js:5` | `on` | `isOn` |

- [x] **Step 1:** For each row, rename the ref, its uses in the file and the returned key. Comments in the file that name the ref by its old name take the new one.
- [x] **Step 2:** Find every consumer: grep `web/src` and `web/tests` for the composable's name, open each hit, and rename the destructured key and its template uses. A consumer may alias the key (`const { open: menuOpen } = useDropMenu()`): rename only the key on the left of the colon. A prop, emit, CSS class or `data-*` attribute that shares the old word keeps its name. In `useBodyEditor.js`, `fit.needsMarkdown` comes from a helper; rename that property to `isMarkdownNeeded` too when the helper is used only by this composable, else leave it.
- [x] **Step 3:** `grep -rnE '(const|let) \w+ = (ref|shallowRef)\((true|false)\)' src | grep -vE '(const|let) (is|has|can)[A-Z]'` prints nothing.
- [x] **Step 4:** `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build` exit 0, and `npm run lint:types` reports no more errors than before the task (record both counts).
- [x] **Step 5:** Commit: `refactor(web): prefix boolean refs with is, has or can`.

### Testing

- [x] **Unit** · `npm test` in `web/`: every existing spec passes with the renamed keys.
- [x] **Feature** · `npm run lint`, `npm run lint:rules` and `npm run build` in `web/` exit 0.
- [x] **Verification** · Spec VP-1, VP-2, VP-3. VP-1 and VP-2 by command on 2026-11-04 (four rules 0, suppressions 0, lint, lint:rules, 652 tests and build exit 0, greps empty, no client.js type error); VP-3 driven headless with Playwright on 2026-11-04, steps 7 to 15 pass, no page error.

##### Manual *(covers VP-1, VP-2, VP-3)*

1. In `/storage/development/lioneil/diskette-DEV-0096/web`: `E=$(mktemp) && echo '{}' > $E && npx eslint . --suppressions-location $E --format json | node -e "const r=JSON.parse(require('fs').readFileSync(0));const c={};for(const f of r)for(const m of f.messages)c[m.ruleId]=(c[m.ruleId]||0)+1;console.log(['no-nested-ternary','curly','prefer-template','camelcase'].map(k=>k+' '+(c[k]||0)).join('\n'))"`. Expect four zeros.
2. `grep -cE '"(no-nested-ternary|curly|prefer-template|camelcase)"' eslint-suppressions.json`. Expect `0`.
3. `npm run lint && npm run lint:rules && npm test && npm run build`. Expect exit 0.
4. `grep -rnE '\.then\(' src`, then `grep -rnE '(const|let) \w+ = (ref|shallowRef)\((true|false)\)' src | grep -vE '(const|let) (is|has|can)[A-Z]'`, then `grep -nE 'err\.\w+ =' src/api/client.js`. Expect no output from any.
5. `npm run lint:types 2>&1 | grep -c 'src/api/client.js'`. Expect `0`.
6. From `/storage/development/lioneil/diskette-DEV-0096`: `go build -o diskette ./cmd/diskette && ./diskette serve` in the foreground, and open the printed URL.
7. Click the sprint chip in the app bar. Expect the sprint popover; click its filter and expect the board to show only the sprint's tickets; click again to clear.
8. Open any ticket. Click the body to edit, switch to Markdown and back to Visual, select a word, open the link popover, enter `https://example.com`, apply, then cancel the edit. Expect each step to work as on main.
9. Click the ticket's title, change it, press Enter, then change it back. Expect both saves.
10. Click a copy button (the ticket code or a document path). Expect its copied state for a moment.
11. Open a document from the ticket's documents. Expect the document drawer; drag the drawer edge and expect it to resize.
12. In the Done lane, click the show all toggle. Expect older tickets to show, and to hide on a second click.
13. Open the new ticket dialog, create `Scratch ticket for review`, and expect it on the board.
14. Stop the server with Ctrl+C. Expect the offline banner and the live dot to turn off; start it again with `./diskette serve` and expect both to recover after a reload at most.
15. Expect no new error in the browser console across steps 7 to 14.
16. Cleanup: `./diskette delete <code of the scratch ticket> --hard`, stop the server with Ctrl+C, and `git status --short` in the worktree shows no stray file.

## User Testing Guide

N/A: the board's behaviour does not change. Manual steps 6 to 15 are the browser check the verification run drives and quotes.

## Confidence notes

- The lint fixes are local rewrites checked by the lint itself. The renames are the risk: a missed template reference reads `undefined` with no lint error, so Task 3 Step 2 greps consumers by composable name and Manual steps 7 to 14 exercise each renamed composable.
- The write queues are the one behaviour-sensitive change; Task 2 Step 3 keeps the synchronous start when nothing is queued if anything depends on it.
- Untested while planning: whether `fit.needsMarkdown` comes from a helper used elsewhere, and whether the two queues' tests depend on the synchronous start.
