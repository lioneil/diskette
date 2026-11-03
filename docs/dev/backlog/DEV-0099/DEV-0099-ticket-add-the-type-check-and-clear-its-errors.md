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
updated: 2026-11-03T22:38:31+08:00
links: {blocks: [DEV-0113]}
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document.

### Scope

- Run `lint:types` as part of `npm run lint`.
- Fix the 53 `vue-tsc` errors in `src/`: typed `Promise<T>` returns in `api/`, and `@type` on `ref(null)` and `ref([])`.
- Stop the type check reading `node_modules/sortablejs/Sortable.min.js`, which gives 176 more errors: `jsconfig.json` checks installed JavaScript two levels deep by default. Set `maxNodeModuleJsDepth` to 0 or install `@types/sortablejs`, and raise the choice in `codrasil/coding` if the guide's `jsconfig.json` needs it too.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** `npm run lint:types` passes and is part of `npm run lint`.
