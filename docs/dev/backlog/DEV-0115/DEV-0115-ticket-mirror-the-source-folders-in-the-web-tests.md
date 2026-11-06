---
title: Mirror the source folders in the web tests
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
created: 2026-11-04T01:11:10+08:00
updated: 2026-11-04T01:11:33+08:00
rank: 69632
---

`web/tests/` is one flat folder of 69 spec files beside `fixtures/`, while the code they test is spread over `src/api/`, `src/components/<group>/`, `src/composables/` and `src/styles/`. Finding a module's spec means searching by name, and a few specs are named after something other than their module (`sprintsApi.test.js`, `priorityContrast.test.js`). Requested by the user on 2026-11-04.

### Scope

- Every spec moves to the path of the module it tests under `tests/`, with `.test.js` in place of the source extension: `src/composables/useDropMenu.js` is tested by `tests/composables/useDropMenu.test.js`, `src/components/board/KanbanColumn.vue` by `tests/components/board/KanbanColumn.test.js`, `src/api/sprints.js` by `tests/api/sprints.test.js` (today `sprintsApi.test.js`).
- A module with several specs gets a folder named after it holding them, and each spec drops the module prefix from its name: `useBoardViewDone.test.js`, `useBoardViewLanes.test.js`, `useBoardViewPriority.test.js` and `useBoardViewRestore.test.js` become `tests/composables/useBoardView/done.test.js`, `lanes.test.js`, `priority.test.js` and `restore.test.js`. The same goes for `useTicketFieldsOpen` and `useTicketFieldsStep` under `useTicketFields/`. `useShortcutsGo.test.js` is the only spec of `src/composables/useShortcuts.js`, so it becomes `tests/composables/useShortcuts.test.js`.
- A spec that tests a stylesheet follows it: `priorityContrast.test.js` reads `src/styles/imago-tokens.css`, so it becomes `tests/styles/imago-tokens.test.js`.
- `tests/fixtures/` stays at the top of `tests/`. The two specs that read it (`useEditorKit.test.js`, `useHints.test.js`) and `priorityContrast.test.js`, which reads a file by a path relative to itself, get their paths corrected. Specs import the code through `@/`, so their imports do not change.
- The moves are `git mv`, so each file keeps its history, and no spec's content changes past those paths.
- `vite.config.js` already includes `tests/**/*.test.js`, so it does not change. Check `eslint.config.js`, `cspell.json` and `.prettierignore` for paths that name `tests/` files.

### Out of scope

- Writing a rule for the test layout into the coding guide. `docs/wiki/coding/` is an installed copy of `codrasil/coding`; a guide rule goes there and comes back through `install.sh`.
- New specs for modules that have none.

**Done when:** every spec in `web/tests/` is at the path of the module it tests, `tests/` holds no spec at its top level, the same 69 files and 652 tests run, and `npm run lint` and `npm test` pass.
