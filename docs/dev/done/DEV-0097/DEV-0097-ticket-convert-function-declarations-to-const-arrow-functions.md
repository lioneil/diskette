---
title: Convert function declarations to const arrow functions
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, lint]
points: 5
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-06T13:58:17+08:00
links: {blocks: [DEV-0098, DEV-0100]}
sprint: SPRINT-0002
resolved: 2026-11-04T01:09:23+08:00
rank: 100352
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- 481 `func-style` reports in 114 files: `export function useX()` and `async function` declarations become `const` arrow functions.
- Move helpers above their first use, since a `const` is not hoisted.
- Clear `func-style` and `prefer-arrow-callback`.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** The reports this ticket names are at zero, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks and behaves as before.
