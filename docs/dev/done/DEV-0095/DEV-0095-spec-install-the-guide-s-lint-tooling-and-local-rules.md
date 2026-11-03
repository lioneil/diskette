# Install the guide's lint tooling and local rules

Ticket: DEV-0095, part of the epic DEV-0094. Design approved 2026-11-03, with ESLint's bulk suppressions as the baseline.

## Summary

`web/` takes the lint tooling of the installed Coding Style Guide (`docs/wiki/coding/vue/linting.md` on top of `docs/wiki/coding/javascript/linting.md`): its ten local rules and their specs, its ESLint config, `eslint-plugin-jsdoc`, and the type check. Every rule is at error for every file from the first merge. The reports `web/` has today are recorded in ESLint's suppressions file, so new files and new reports in old files fail lint while the migration tickets work the old reports off.

## Decisions

- The `dk-` prefix is retired, the vendored Imago classes are reported in new code, and props are documented with a comment on each `defineProps` key. These were settled in DEV-0094 on 2026-11-03, so `local/class-name-prefix`, `local/no-unstyled-class` and `local/no-shared-class` run with no `allow` options.
- The baseline is `web/eslint-suppressions.json`, written by `eslint --suppress-all`. It records the count of reports per file per rule. A file with no entry fails on its first report, a file whose count for a rule grows fails, and a recorded report that no longer occurs fails lint until `eslint --prune-suppressions` removes it, so the file can only shrink. A per-rule file list in the config was rejected: a listed file could gain reports of that rule unseen, and the config would stop matching the guide's.
- The guide's files are copied verbatim from the `<details>` blocks of `docs/wiki/coding/vue/linting.md`. Where a rule in `web/eslint/` has drifted from the guide (`composable-shape`, `folder-structure`, `no-littering`, `no-shared-class`, `no-global-component-class`, `classes.js`), the guide's copy replaces it.
- `eslint.config.js` is the guide's config with three departures:
  - the node-globals block also covers `scripts/**` and `stubs/**`, which `web/` has and the guide's scratch project does not;
  - the JSDoc preset is `jsdoc.configs['flat/recommended-error']` in place of `flat/recommended`, because the latter sets its rules to warn, ESLint suppresses only errors, and `lint:js` runs with `--max-warnings 0`;
  - the `dk-fi` allow entry on `local/no-shared-class` is dropped, because new code writes no `dk-` class and the illustrations that write it are in the suppressions file.
- `lint:js` keeps `--max-warnings 0`.
- `format` runs `prettier --write .` only, while the suppressions file exists. `eslint --fix` also rewrites suppressed reports: on a copy of `web/` it changed 155 files and left 289 new errors. DEV-0113 restores the guide's `prettier --write . && eslint --fix .`.
- `eslint-suppressions.json` is in `.prettierignore`, because ESLint rewrites it in its own format on every prune.
- `lint:types` (`vue-tsc --noEmit -p jsconfig.json`) is added and stays out of `npm run lint`, because `src/` has 56 type errors today. DEV-0099 fixes them and adds it to `lint`.
- Only the three new packages are installed: `eslint-plugin-jsdoc@65.4.2`, `typescript@6.0.3` and `vue-tsc@3.3.14`, exact. The versions `web/` already has stay as they are, and DEV-0113 matches them to the guide.
- `src/main.js` opens with `/// <reference types="vite/client" />`, so the type check knows `import.meta.env` and CSS imports.
- The tickets that say they remove files from the lint baseline (DEV-0095 to DEV-0113) are reworded to prune their entries from `web/eslint-suppressions.json`, and DEV-0113 deletes the file.

## Acceptance Criteria

1. `web/eslint/rules/` holds the guide's ten rules and ten specs, `web/eslint/classes.js` and `web/eslint/plugin.js` are the guide's, and `npm run lint:rules` passes.
2. `web/eslint.config.js` is the guide's config with only the three departures listed in Decisions.
3. `web/package.json` lists the three new packages at exact versions and the `lint:types` script, `web/jsconfig.json` is the guide's, and `npm run lint:types` runs (it reports the existing type errors).
4. `web/eslint-suppressions.json` exists, and `npm run lint` passes with `--max-warnings 0`.
5. A new component that writes a `dk-` class, a raw `<div>` or an undocumented prop fails `npm run lint:js`, and adding one more such report to a file in the suppressions file fails it too.
6. `npm test` and `npm run build` pass, and the board renders as before.

## Verification Plan

### VP-1: The rules and their specs (covers AC 1, 2, 3)

- **Preconditions:** the branch with `npm ci` run in `web/`.
- **Expectations:** the rule files, specs, `classes.js`, `plugin.js` and `jsconfig.json` are byte-identical to the guide's blocks after Prettier; the config differs from the guide's only by the three departures; `lint:rules` passes; `lint:types` runs to completion.
- **Verified when:** a diff of each file against its extracted guide block is empty, a diff of the config against the guide's shows only the three departures, `npm run lint:rules` exits 0, and `npm run lint:types` exits with the type errors listed (no config or resolution error).

### VP-2: Lint passes on today's code (covers AC 4, 6)

- **Preconditions:** VP-1 holds.
- **Expectations:** the suppressions file covers every report today, and nothing else broke.
- **Verified when:** `npm run lint`, `npm test` and `npm run build` each exit 0, and the board served by a binary built from the branch loads and shows its lanes.

### VP-3: New debt fails lint (covers AC 5)

- **Preconditions:** VP-2 holds.
- **Expectations:** a throwaway `src/components/board/ScratchCard.vue` with a `dk-` class, a raw `<div>` and an undocumented prop is reported for each; one more `dk-` class in `src/components/board/KanbanCard.vue` is reported; removing a recorded report and running lint reports unpruned suppressions.
- **Verified when:** `npm run lint:js` exits non-zero in each of the three cases with the expected rule names in its output, and exits 0 again once the scratch edits are reverted.
