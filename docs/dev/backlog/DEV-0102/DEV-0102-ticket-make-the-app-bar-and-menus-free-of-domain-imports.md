---
title: Make the app bar and menus free of domain imports
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-03T21:49:29+08:00
links: {blocks: [DEV-0105]}
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- `AppBar` takes an `actions` slot that `layouts/default.vue` fills.
- `DropMenu` takes `PriorityMark`, `TypeGlyph` and `Scrim` through slots.
- Clear `local/import-direction`.
- Remove the files this ticket fixes from the lint baseline, so the rules guard them from then on.

**Done when:** The reports this ticket names are at zero, their files are out of the lint baseline, `npm run lint` and the web tests pass, and the board looks and behaves as before.
