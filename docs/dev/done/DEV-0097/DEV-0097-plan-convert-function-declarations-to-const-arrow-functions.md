# Convert function declarations to const arrow functions

Ticket: DEV-0097. Spec: `DEV-0097-spec-convert-function-declarations-to-const-arrow-functions.md` beside this file. Branch: `feature/DEV-0097-const-arrow-functions`, cut from `feature/DEV-0096-small-js-rule-reports` at `1fec928`, worktree `/storage/development/lioneil/diskette-DEV-0097`.

## Code grounding

- Modify: `web/src/composables/{useBoardView,useDropMenu,useEditSession,useLaneSortable,useLiveUpdates,useOutline,useSprintChip,useTicketFields}.js`: move each function declaration above its first reference.
- Modify: every `.js` file under `web/src/api/` and `web/src/composables/` that holds a function declaration (114 files): declarations become `const` arrow functions.
- Create (scratchpad only, never committed): the codemod script, for example `/tmp/claude-1000/-storage-development-lioneil-diskette/0a81a8a5-b433-43d5-bf7b-15279874e165/scratchpad/to-arrows.mjs`.
- Modify: `web/eslint-suppressions.json`: pruned.

## Global Constraints

- Read `docs/wiki/coding/README.md`, `docs/wiki/coding/javascript/README.md` and `docs/wiki/coding/javascript/functions.md` before editing.
- Behaviour does not change. No test changes are expected; a failing test is a bug in the change.
- Touch only what the conversion and the reordering need: no renames, no JSDoc, no object literal methods, no class renames.
- Never run `npm run format` or `eslint --fix .` on the whole tree: `eslint --fix` rewrites suppressed reports. Format touched files with `npx prettier --write <files>`.
- `eslint.config.js` does not change. The `no-use-before-define` check is run ad hoc with `--rule`.
- Run everything from `/storage/development/lioneil/diskette-DEV-0097/web`.
- Commit messages: Conventional Commits subject only, no trailer of any kind (no `Co-Authored-By`, no `Generated with`, no session URL). Commits describe the code and never name a ticket code, a phase or a task. No em or en dashes anywhere.

## Phase 1: Order, then convert

### Task 1: Define helpers above their first use

**Files:** `web/src/composables/useBoardView.js`, `useDropMenu.js`, `useEditSession.js`, `useLaneSortable.js`, `useLiveUpdates.js`, `useOutline.js`, `useSprintChip.js`, `useTicketFields.js`.

- [x] **Step 1:** Run the order check and record its reports:

  ```sh
  E=$(mktemp) && echo '{}' > $E && npx eslint src --suppressions-location $E \
    --rule '{"no-use-before-define":["error",{"functions":true,"classes":false,"variables":true}]}' \
    --format json | node -e "const r=JSON.parse(require('fs').readFileSync(0));for(const f of r)for(const m of f.messages)if(m.ruleId==='no-use-before-define')console.log(f.filePath.split('web/')[1]+':'+m.line,m.message)"
  ```

  Expect 30 reports in the eight files above (on main they name `saveLanes`, `outside`, `escape`, `dismiss`, `place`, `placeSub`, `unlisten`, `send`, `drop`, `back`, `track`, `sendDue`, `closePop`, `saveDue`). A report in another file, or one naming a non-function binding, came from DEV-0096's changes: handle it the same way.
- [x] **Step 2:** Move each reported declaration, with its comment, above the first line that refers to it, keeping the declarations in an order that reads top to bottom. When functions refer to each other in a cycle, leave the one reference that cannot move, and confirm by reading the code that it sits inside a function body that runs only after both lines have executed (an event handler, a timer, a later call); a reference reached during module load or a composable's synchronous setup, including an `immediate` watcher or a `watchEffect` body, must be fixed by moving code.
- [x] **Step 3:** Step 1's command lists only the cycle references from Step 2. Write each into the report with its file, line and the reason it is safe.
- [x] **Step 4:** `npm run lint` and `npm test` exit 0.
- [x] **Step 5:** Commit: `refactor(web): define helpers above their first use`.

### Task 2: Convert the declarations

**Files:** every `.js` file under `web/src/api/` and `web/src/composables/` with a function declaration, and `web/eslint-suppressions.json`.

- [x] **Step 1:** Write the codemod in the scratchpad. It takes file paths, parses each with `espree` from `web/node_modules` (`ecmaVersion: 'latest'`, `sourceType: 'module'`, `range: true`), collects every `FunctionDeclaration` (top level, exported, and nested inside function bodies), and rewrites from the last range to the first so earlier offsets stay valid:
  - the text from the declaration's start to its first parameter (or its `()` when it has none) is replaced: `function name(` becomes `const name = (`, and `async function name(` becomes `const name = async (`; an `export` before it stays;
  - the text between the closing `)` of the parameters and the body's `{` becomes `) => `;
  - a `;` is inserted after the body's closing `}`.
  The parameter list text is kept as written. The script refuses (prints the file and exits non-zero) on a generator, a declaration without a name, or a body that uses `this` or `arguments`.
- [x] **Step 2:** Run it over `src/api/*.js` and `src/composables/*.js`, then `npx prettier --write` on the changed files (`git diff --name-only`).
- [x] **Step 3:** `grep -rnE '^\s*(export\s+)?(async\s+)?function\b' src` prints nothing. With suppressions ignored (`E=$(mktemp) && echo '{}' > $E && npx eslint . --suppressions-location $E --format json`), `func-style` and `prefer-arrow-callback` count 0.
- [x] **Step 4:** Task 1 Step 1's order check lists only the cycle references Task 1 recorded. A new report means the conversion exposed an order Task 1 missed: move the code, then run it again.
- [x] **Step 5:** `npx eslint --prune-suppressions`, then `grep -c '"func-style"' eslint-suppressions.json` prints 0 and `git diff eslint-suppressions.json` shows only removals.
- [x] **Step 6:** `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build` exit 0. `npm run lint:types 2>&1 | grep -c 'error TS'` is no higher than before Step 2 (record both counts).
- [x] **Step 7:** Read `git diff --stat` and a sample of ten files' diffs: each change is a declaration header, an arrow, a trailing `;`, or a Prettier reflow of those lines.
- [x] **Step 8:** Commit: `refactor(web): write functions as const arrow functions`.

### Testing

- [x] **Unit** · `npm test` in `web/`: every existing spec passes.
- [x] **Feature** · `npm run lint`, `npm run lint:rules` and `npm run build` in `web/` exit 0.
- [x] **Verification** · Spec VP-1, VP-2. VP-1 by command on 2026-11-04 (func-style 0, prefer-arrow-callback 0, suppressions 0, declaration grep empty, lint, lint:rules, 652 tests and build exit 0, lint:types 222 as on DEV-0096's branch); VP-2 driven headless with Playwright on 2026-11-04, steps 7 to 14 pass, no ReferenceError or page error, and the three remaining order-check references read as event-time calls.

##### Manual *(covers VP-1, VP-2)*

1. In `/storage/development/lioneil/diskette-DEV-0097/web`: `E=$(mktemp) && echo '{}' > $E && npx eslint . --suppressions-location $E --format json | node -e "const r=JSON.parse(require('fs').readFileSync(0));const c={};for(const f of r)for(const m of f.messages)c[m.ruleId]=(c[m.ruleId]||0)+1;console.log('func-style',c['func-style']||0,'prefer-arrow-callback',c['prefer-arrow-callback']||0)"`. Expect `func-style 0 prefer-arrow-callback 0`.
2. `grep -c '"func-style"' eslint-suppressions.json` and `grep -rnE '^\s*(export\s+)?(async\s+)?function\b' src`. Expect `0` and no output.
3. `npm run lint && npm run lint:rules && npm test && npm run build`. Expect exit 0.
4. `npm run lint:types 2>&1 | grep -c 'error TS'`. Expect no more than on `feature/DEV-0096-small-js-rule-reports`.
5. Run the order check from Task 1 Step 1. Expect only the cycle references listed in the implementer's report, each inside a function body that runs later.
6. From `/storage/development/lioneil/diskette-DEV-0097`: `go build -o diskette ./cmd/diskette && ./diskette serve` in the foreground, open the printed URL, and open the browser console.
7. Expect the board to load with its lanes and cards, and the live dot on.
8. Collapse a lane and expand it again. Drag a card to another lane and back.
9. Open the Planning page and right-click a ticket row (board cards have no context menu). Expect its context menu; open a submenu, press Escape and expect the submenu to close, press Escape again and expect the menu to close. Click outside a reopened menu and expect it to close.
10. Click the sprint chip. Expect its popover; press Escape to close it, reopen it and click outside to close it.
11. Open a ticket. Open its due date popover, pick a date, then clear it again. Expect both saves.
12. In the same ticket, scroll its body and expect the outline to follow the heading in view.
13. Edit the body, type a word, and cancel. Expect the edit to close without saving.
14. Expect no `ReferenceError` and no new error in the console across steps 7 to 13.
15. Cleanup: stop the server with Ctrl+C; `git status --short` in the worktree shows no stray file.

## User Testing Guide

N/A: the board's behaviour does not change. Manual steps 6 to 14 are the browser check the verification run drives and quotes.

## Confidence notes

- The codemod's rewrite is uniform; the risk is definition order, which a `const` makes fatal at runtime where a declaration was hoisted. Task 1 orders the code while it still runs on hoisting, and the ad hoc `no-use-before-define` run checks the order before and after the conversion.
- Untested while planning: the codemod itself (Task 2 Step 3 and the full lint and test run check it), and whether the cycles in `useDropMenu.js` and `useSprintChip.js` leave one reference each or more.
