---
title: Unpin minimatch at 11.0.10
type: task
priority: Low
reporter: lioneil
labels: [dependencies]
points: 1
created: 2026-12-06T04:35:18+09:00
updated: 2026-12-06T05:37:52+09:00
resolved: 2026-12-06T05:37:52+09:00
rank: 200704
---

### Summary

Remove the `minimatch` override from `web/package.json` and move the lock file's `minimatch` from 11.0.8 to 11.0.10. Versions 11.0.6 to 11.0.9 have a low-severity flaw in the shared matcher cache, which Dependabot alert 3 reports. `minimatch` is a development-only dependency of ESLint.

### Impact

The override pins `minimatch` at 11.0.8, so Dependabot's security update fails with "the available update path still resolves it to 11.0.8" and the alert stays open. Every package that needs `minimatch` (`eslint`, `@eslint/config-array`, `@typescript-eslint/typescript-estree`) accepts `^11`, so the override no longer does anything except block updates.

### Approach

Delete `overrides` from `web/package.json` and change only the `node_modules/minimatch` entry of `web/package-lock.json` to 11.0.10, which has the same dependencies as 11.0.8.

### Done when

- [ ] `npm ls minimatch` in `web/` shows 11.0.10 everywhere and `npm audit` finds 0 vulnerabilities.
- [ ] `npm --prefix web run lint` exits 0.
- [ ] Dependabot alert 3 closes after the merge.
