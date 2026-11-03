---
title: Install the guide's lint tooling and local rules
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web]
points: 5
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-03T21:49:39+08:00
links: {blocks: [DEV-0096, DEV-0097, DEV-0101, DEV-0111, DEV-0112]}
sprint: SPRINT-0002
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- Add `eslint-plugin-jsdoc`, `typescript`, `vue-tsc`, `jsconfig.json` and the `lint:types` script, as `docs/wiki/coding/vue/linting.md` and `docs/wiki/coding/javascript/linting.md` give them.
- Add the guide's ten local rules and their specs to `web/eslint/rules/`, including the four `web/` lacks: `class-name-prefix`, `import-direction`, `no-unstyled-class` and `props-shape`.
- Add the guide's JavaScript rule block, the extension-import pattern and the class and `this` ban to `web/eslint.config.js`.
- Turn every guide rule on at error for every file. A file with reports today goes in a per-rule baseline list in the config (`ignores` for that rule's block), so new files and clean files follow the rules from the first merge.
- Add `/// <reference types="vite/client" />` to `src/main.js`.

**Done when:** Every guide rule and local rule is on at error, the baseline lists only files with reports today, `npm run lint` and `npm run lint:rules` pass with `--max-warnings 0`, and a new file that breaks any rule fails lint.
