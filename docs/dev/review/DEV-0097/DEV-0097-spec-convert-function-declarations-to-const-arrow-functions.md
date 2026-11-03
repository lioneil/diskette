# Convert function declarations to const arrow functions

Ticket: DEV-0097, part of the epic DEV-0094. The guide page is `docs/wiki/coding/javascript/functions.md`: "Functions are `const` arrow functions" and "A function is defined above the first line that calls it while the module loads". The work starts from DEV-0096's branch, which touches some of the same composables.

## Summary

Every `function` declaration in `web/src` becomes a `const` arrow function: 481 `func-style` reports in 114 files, 475 of them in `src/composables/` and 6 in `src/api/`. A `const` does not exist until its line has run, so each helper is first moved above the first line that refers to it. The files' `func-style` entries are pruned from `web/eslint-suppressions.json`. The board looks and behaves as before.

## Decisions

- The conversion is mechanical and done by a codemod: a Node script in the scratchpad parses each file with `espree` (already in `web/node_modules`) and rewrites each `FunctionDeclaration` by its source range. `export function f(a, b) {` becomes `export const f = (a, b) => {`, `async function f(a) {` becomes `const f = async (a) => {`, and the declaration gains a `;` after its closing brace. Parameters, defaults, destructuring, the body and the JSDoc or line comment above stay byte for byte. Prettier then formats the touched files. A hand conversion of 481 sites was rejected: the codemod is uniform and its diff is reviewable as one pattern.
- No file in `src/` uses `this`, `arguments` or a generator (checked with grep on DEV-0096's branch at `1fec928`), so every declaration can be an arrow. `.vue` files hold no function declarations.
- Order first, then convert, so every commit runs. With `no-use-before-define` (`functions: true, variables: true`) run ad hoc, today's code has 30 references to a function above its declaration, in 8 files: `useBoardView.js` (`saveLanes`), `useDropMenu.js` (`outside`, `escape`, `dismiss`, `place`, `placeSub`, `unlisten`), `useEditSession.js` (`send`), `useLaneSortable.js` (`drop`), `useLiveUpdates.js` (`back`), `useOutline.js` (`track`), `useSprintChip.js` (`outside`, `escape`, `dismiss`, `unlisten`), `useTicketFields.js` (`sendDue`, `closePop`, `saveDue`). Each declaration moves above its first reference. Where functions refer to each other in a cycle (a listener that dismisses, a dismiss that removes the listener), one reference must stay above its target; it is allowed only when it is inside a function body that runs after both lines have executed (an event handler or a later call), never during module load or a composable's synchronous setup (including an `immediate` watcher or a `watchEffect`).
- The ad hoc `no-use-before-define` check is a tool for this ticket and is not added to `eslint.config.js`, which stays the guide's config.
- `prefer-arrow-callback` reports 0 today and stays at 0. Object literal methods (`{ open() {} }`), which `func-style` does not report, are outside this ticket.
- Only the `func-style` entries are pruned, with `npx eslint --prune-suppressions`.

## Acceptance Criteria

1. `npx eslint . --suppressions-location <empty file> --format json` reports 0 `func-style` and 0 `prefer-arrow-callback` messages, and `web/eslint-suppressions.json` holds no `func-style` entry.
2. `grep -rnE '^\s*(export\s+)?(async\s+)?function\b' web/src` finds nothing.
3. The ad hoc `no-use-before-define` (`functions: true, classes: false, variables: true`) run reports only references inside a function body that runs after both definitions exist, each listed with its reason in the implementer's report.
4. `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build` in `web/` each exit 0, and `npm run lint:types` reports no more errors than on DEV-0096's branch.
5. The board behaves as before, with no `ReferenceError` (`Cannot access ... before initialization`) in the console.

## Verification Plan

### VP-1: The reports are gone (covers AC 1, 2, 4)

- **Preconditions:** the branch, with `npm ci` run in `web/`.
- **Expectations:** no function declaration is left, the two rules report nothing with suppressions ignored, and lint, tests, build and the type check are no worse.
- **Verified when:** the JSON report counted by rule shows 0 `func-style` and 0 `prefer-arrow-callback`, `grep -c '"func-style"' web/eslint-suppressions.json` prints 0, the declaration grep prints nothing, the four commands exit 0, and the `lint:types` error count is at most the count on DEV-0096's branch.

### VP-2: Definition order is safe (covers AC 3, 5)

- **Preconditions:** VP-1 holds.
- **Expectations:** no converted function is reached before its line has run.
- **Verified when:** each remaining `no-use-before-define` report is a reference inside a function body that runs later (read at its line), and in the browser the board, a ticket drawer, the sprint chip popover, a card's context menu, the due date popover, a lane drag, the outline and the live updates all work with no `ReferenceError` in the console.
