---
title: Make the app bar and menus free of domain imports
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 3
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-06T13:58:17+08:00
links: {blocks: [DEV-0105]}
sprint: SPRINT-0002
resolved: 2026-11-04T22:30:33+08:00
rank: 105472
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- `AppBar` takes an `actions` slot that `layouts/default.vue` fills.
- `DropMenu` takes `PriorityMark` and `TypeGlyph` through slots; `Scrim` moves to `containers/`.
- Clear `local/import-direction`.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** The reports this ticket names are at zero, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks and behaves as before.
