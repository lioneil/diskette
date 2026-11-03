---
title: Migrate the document and command components to the class and layout rules
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web]
points: 8
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-03T22:29:20+08:00
links: {blocks: [DEV-0113]}
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- `components/document/` (243 reports), including the `:deep()` rules for `Markdown.vue`.
- `components/command/` (82 reports).
- Document props and emits with JSDoc.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** The reports this ticket names are at zero, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks and behaves as before.
