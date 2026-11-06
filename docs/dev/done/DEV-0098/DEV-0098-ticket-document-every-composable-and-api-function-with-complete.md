---
title: Document every composable and API function with complete JSDoc
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, composables]
points: 8
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-06T13:58:18+08:00
links: {blocks: [DEV-0099, DEV-0113]}
sprint: SPRINT-0002
resolved: 2026-11-04T12:27:55+08:00
rank: 101376
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- A description, `@param`, `@returns` and typedefs in the 78 `.js` files with `jsdoc/require-jsdoc` reports; 73 of 111 composables have no `@returns`.
- Fix the `tag-lines` (65), hyphen (5), `check-types` (29, `Object` becomes `object`), `Function` and default reports.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** The reports this ticket names are at zero, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks and behaves as before.
