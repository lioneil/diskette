---
title: Install the guide's lint tooling and local rules
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, lint]
points: 5
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-06T13:58:17+08:00
links: {blocks: [DEV-0096, DEV-0097, DEV-0101, DEV-0111, DEV-0112]}
sprint: SPRINT-0002
resolved: 2026-11-03T23:20:29+08:00
rank: 98304
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- Add `eslint-plugin-jsdoc`, `typescript`, `vue-tsc`, `jsconfig.json` and the `lint:types` script, as `docs/wiki/coding/vue/linting.md` and `docs/wiki/coding/javascript/linting.md` give them.
- Add the guide's ten local rules and their specs to `web/eslint/rules/`, including the four `web/` lacks: `class-name-prefix`, `import-direction`, `no-unstyled-class` and `props-shape`.
- Add the guide's JavaScript rule block, the extension-import pattern and the class and `this` ban to `web/eslint.config.js`.
- Turn every guide rule on at error for every file. The reports `web/` has today are recorded in ESLint's suppressions file, `web/eslint-suppressions.json`, written by `eslint --suppress-all`, so new files and new reports in old files fail lint from the first merge.
- Add `/// <reference types="vite/client" />` to `src/main.js`.

**Done when:** Every guide rule and local rule is on at error, `web/eslint-suppressions.json` records only the reports `web/` has today, `npm run lint` and `npm run lint:rules` pass with `--max-warnings 0`, and a new file that breaks any rule fails lint.
