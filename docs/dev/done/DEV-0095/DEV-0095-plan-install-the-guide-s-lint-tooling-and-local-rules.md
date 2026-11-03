# Install the guide's lint tooling and local rules

Ticket: DEV-0095. Spec: `DEV-0095-spec-install-the-guide-s-lint-tooling-and-local-rules.md` beside this file. Branch: `feature/DEV-0095-guide-lint-tooling`.

## Code grounding

- Source of every copied file: `docs/wiki/coding/vue/linting.md`. Each file is the fenced block inside `<details><summary>NAME</summary>`: the ten rules and ten specs from line 348 to 2257, `classes.js` at line 2261, `eslint.config.js` and `eslint/plugin.js` in the `## ESLint` section, `jsconfig.json` in `## Type check`.
- Replace: `web/eslint/classes.js`, `web/eslint/plugin.js`, `web/eslint/rules/{composable-shape,folder-structure,icon-shape,no-littering,no-global-component-class,no-shared-class}.js` and their `.test.js` specs, with the guide's.
- Create: `web/eslint/rules/{class-name-prefix,import-direction,no-unstyled-class,props-shape}.js` and their `.test.js` specs.
- Replace: `web/eslint.config.js` with the guide's config and the spec's three departures.
- Create: `web/jsconfig.json`, `web/eslint-suppressions.json`.
- Modify: `web/package.json` (three devDependencies, `lint:types`), `web/package-lock.json`, `web/src/main.js:1` (the `vite/client` reference).
- Modify: the bodies of DEV-0095 to DEV-0113 that mention the lint baseline.

## Global Constraints

- Every copied file matches its guide block after `npx prettier --write` with `web/.prettierrc` (semi, single quotes, 120 columns, trailing commas). Do not edit a copied rule or spec to fit `web/`; a rule that reports `web/` code is what the suppressions file is for.
- Packages, exact: `eslint-plugin-jsdoc@65.4.2`, `typescript@6.0.3`, `vue-tsc@3.3.14`, via `npm install --save-dev --save-exact`. No other version changes.
- Scripts: `"lint:types": "vue-tsc --noEmit -p jsconfig.json"`. `lint` and `lint:js` (`eslint . --max-warnings 0`) are unchanged.
- The three config departures, and no others:
  - the node-globals block is `files: ['*.config.js', 'scripts/**', 'eslint/**', 'stubs/**']`;
  - the JSDoc preset block spreads `jsdoc.configs['flat/recommended-error']`;
  - `local/no-shared-class` is `'error'` with no options.
- Commit messages: Conventional Commits subject only, no trailer of any kind (no `Co-Authored-By`, no `Generated with`, no session URL). Commits describe the code and never name a ticket code, a phase or a task.
- No em or en dashes in any file or commit message.

## Phase 1: Tooling, rules, config and baseline

### Task 1: Packages and the type check

**Files:** `web/package.json`, `web/package-lock.json`, `web/jsconfig.json`, `web/src/main.js`.

- [x] **Step 1:** In `web/`, `npm install --save-dev --save-exact eslint-plugin-jsdoc@65.4.2 typescript@6.0.3 vue-tsc@3.3.14`.
- [x] **Step 2:** `npm pkg set scripts.lint:types="vue-tsc --noEmit -p jsconfig.json"`, placed after `lint:spelling`.
- [x] **Step 3:** Write `web/jsconfig.json` from the guide's `## Type check` block (`checkJs: true`, `strict: false`, `paths: { "@/*": ["./src/*"] }`, `include: ["src/**/*.js", "src/**/*.vue"]`).
- [x] **Step 4:** Add `/// <reference types="vite/client" />` as line 1 of `web/src/main.js`, then a blank line.
- [x] **Step 5:** `npm run lint:types` ends with type errors in `src/` and no TS5xxx config error and no unresolved `@/` import. Record the error count.
- [x] **Step 6:** Commit: `build(web): add the JSDoc lint plugin and the vue-tsc type check`.

### Task 2: The ten local rules

**Files:** `web/eslint/classes.js`, `web/eslint/plugin.js`, `web/eslint/rules/*.js`.

- [x] **Step 1:** Extract the 21 blocks (ten rules, ten specs, `classes.js`) from `docs/wiki/coding/vue/linting.md` with a small script in the scratchpad that reads each `<details><summary>NAME</summary>` and the fenced block after it, and write them to `web/eslint/` and `web/eslint/rules/`. Write `web/eslint/plugin.js` from the guide's block in `## ESLint`.
- [x] **Step 2:** `npx prettier --write eslint` and confirm `git diff` on a re-extraction shows no change past formatting.
- [x] **Step 3:** `npm run lint:rules` passes all ten specs.
- [x] **Step 4:** Commit: `build(web): take the style guide's ten local lint rules`.

### Task 3: The config and the suppressions file

**Files:** `web/eslint.config.js`, `web/eslint-suppressions.json`.

- [x] **Step 1:** Write `web/eslint.config.js` from the guide's block in `## ESLint`, with the three departures in Global Constraints.
- [x] **Step 2:** `npx eslint . --max-warnings 0` and record the report count by rule (`--format json` piped to a count). Expect thousands of errors and zero warnings. A warning is a rule the preset sets to warn: report it before going on.
- [x] **Step 3:** `npx eslint . --suppress-all`, then `npm run lint` exits 0.
- [x] **Step 4:** `npx prettier --check eslint-suppressions.json`; if Prettier reformats it, decide between formatting it and adding it to `.prettierignore` by whether a later `eslint --prune-suppressions` rewrites it unformatted. Write the choice in the report.
- [x] **Step 5:** Commit: `build(web): lint with the style guide's config and suppress today's reports`.

### Task 4: Ticket wording

**Files:** the ticket bodies of DEV-0095 to DEV-0113, through `./diskette edit CODE --body-file FILE --expected-hash HASH`.

- [x] **Step 1:** Grep `docs/dev/` for `baseline`, and reword each hit to the suppressions file: a child ticket "prunes its files' entries from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`"; DEV-0113 "deletes `web/eslint-suppressions.json`"; DEV-0095's Scope and Done when describe the suppressions file.
- [x] **Step 2:** `./diskette check` reports no problems.
- [x] **Step 3:** Commit: `docs: describe the lint baseline as ESLint's suppressions file`.

### Testing

- [x] **Unit** · `npm run lint:rules`: the ten guide specs pass.
- [x] **Feature** · `npm run lint`, `npm test` and `npm run build` in `web/` each exit 0.
- [x] **Verification** · Spec VP-1, VP-2, VP-3. Tick after Verified when holds for each.

##### Manual *(covers VP-1, VP-2, VP-3)*

1. In `web/`, `npm ci`.
2. For each copied file, extract its guide block again, run it through `npx prettier --stdin-filepath <file>`, and diff it with the file in `web/eslint/`. Expect no difference.
3. `diff` the guide's `eslint.config.js` block (formatted) with `web/eslint.config.js`. Expect only the node-globals `files`, the `flat/recommended-error` preset and the bare `'local/no-shared-class': 'error'`.
4. `npm run lint:rules`, `npm run lint`, `npm test`, `npm run build`. Expect each to exit 0.
5. `npm run lint:types`. Expect it to list type errors in `src/` and no config error.
6. From the repo root, `go build -o /tmp/diskette ./cmd/diskette && /tmp/diskette serve` in the foreground, open the printed URL, and expect the board's lanes and cards to render. Stop it with Ctrl+C.
7. Write `web/src/components/board/ScratchCard.vue`:

   ```vue
   <script setup>
   defineProps({ label: { type: String, required: true } });
   </script>

   <template>
     <div class="dk-scratch">{{ label }}</div>
   </template>
   ```

   Run `npx eslint src/components/board/ScratchCard.vue --max-warnings 0`. Expect reports from `local/class-name-prefix`, `vue/no-restricted-html-elements` and `jsdoc/require-jsdoc`. Delete the file.
8. In `web/src/components/board/KanbanCard.vue`, add `class="dk-scratch-extra"` to one element in its template that already has no class. Run `npx eslint src/components/board/KanbanCard.vue --max-warnings 0`. Expect a `local/class-name-prefix` report. Revert with `git checkout src/components/board/KanbanCard.vue`.
9. Fix one suppressed report in a scratch edit (for example, rename one `dk-` class in a small baselined file and its selector), run `npx eslint . --max-warnings 0`, and expect the message "There are suppressions left that do not occur anymore". Revert the edit.
10. `npm run lint` exits 0 again and `git status` is clean.

## User Testing Guide

N/A: the board's behaviour does not change. The proof is `npm run lint` and the three scratch checks in Manual steps 7 to 9, which the final report quotes.

## Confidence notes

- The rules are the guide's, tested by the guide's own specs; the risk is in extraction, which Manual step 2 checks.
- Untested while planning: whether `eslint-plugin-jsdoc@65.4.2` exports `flat/recommended-error` under that name (Task 3 Step 1 confirms it from `node_modules/eslint-plugin-jsdoc`), and whether ESLint rewrites the suppressions file in Prettier's format (Task 3 Step 4 decides).
