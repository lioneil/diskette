---
title: Add the type check and clear its errors
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-03T22:29:20+08:00
links: {blocks: [DEV-0113]}
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- Run `lint:types` as part of `npm run lint`.
- Fix the 56 `vue-tsc` errors in `src/`: typed `Promise<T>` returns in `api/`, and `@type` on `ref(null)` and `ref([])`.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** `npm run lint:types` passes and is part of `npm run lint`.
