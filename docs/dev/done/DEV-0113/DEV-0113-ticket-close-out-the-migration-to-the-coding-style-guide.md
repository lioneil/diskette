---
title: Close out the migration to the Coding Style Guide
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, lint]
points: 3
parent: DEV-0094
created: 2026-11-03T21:49:30+08:00
updated: 2026-11-08T22:01:02+08:00
sprint: SPRINT-0003
rank: 6144
resolved: 2026-11-08T22:01:02+08:00
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- Delete `web/eslint-suppressions.json` and its entry in `web/.prettierignore`, so every rule applies to every file.
- Restore the guide's `format` script, `prettier --write . && eslint --fix .`. It runs Prettier only while the suppressions file exists, because `eslint --fix` also rewrites the reports the file suppresses.
- Shrink `src/styles/imago-components.css` to what no control took over.
- Match the `package.json` versions to the guide, and update the wiki pages that describe the web lint.

**Done when:** `web/eslint-suppressions.json` is deleted, `npm run lint` passes with every guide rule global at error, the web tests pass, and the board looks and behaves as it did before the migration.
