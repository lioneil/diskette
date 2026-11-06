---
title: Clean up composables with onScopeDispose and detached watcher scopes
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, composables]
points: 3
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-06T13:58:18+08:00
links: {blocks: [DEV-0113]}
sprint: SPRINT-0002
resolved: 2026-11-04T18:27:13+08:00
rank: 103424
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- Replace `onBeforeUnmount` with `onScopeDispose` in 17 composables.
- Add `onScopeDispose` to the 12 composables that add listeners without removing them.
- Wrap the shared watchers of 5 modules in a detached `effectScope`.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** The reports this ticket names are at zero, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks and behaves as before.
