---
title: Fix the small JavaScript rule reports
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, lint]
points: 3
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-06T13:58:17+08:00
links: {blocks: [DEV-0113]}
sprint: SPRINT-0002
resolved: 2026-11-04T01:09:23+08:00
rank: 99328
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- Nested ternaries (6), `curly` (3), `prefer-template` (2), camelCase copies at the API boundary (3), `.then` chains (5) and boolean ref names (23).
- `Object.assign` for the error fields in `api/client.js`.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** The reports this ticket names are at zero, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks and behaves as before.
