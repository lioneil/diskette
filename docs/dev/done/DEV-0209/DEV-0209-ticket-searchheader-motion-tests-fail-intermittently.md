---
title: SearchHeader motion tests fail intermittently
type: bug
priority: Medium
reporter: lioneil
labels: [web]
points: 1
created: 2026-12-05T22:35:37+09:00
updated: 2026-12-09T01:30:18+08:00
sprint: SPRINT-0008
resolved: 2026-12-09T01:30:18+08:00
rank: 191488
---

### Steps to Reproduce

1. Check out `origin/main` and run the whole web suite twice:

   ```
   cd web
   npx vitest run
   npx vitest run
   ```

2. Compare the failures of the two runs.

### Expected Result

`web/tests/SearchHeader.test.js` passes on every run, alone and in the whole suite.

### Actual Result

The "with motion" tests ("starts the closing flight at the button spot, never at the origin", "cancels the flight and keeps the field focused when opened during it", "flies back to the button for 240 ms and stays open until the flight ends", "cancels the flight when unmounted") fails on some runs and passes on others with no code change. A different test of the group failed on each of several runs, and the file also fails when run alone.

### Environment

- `origin/main` at 43fd6d6 and branch `feature/DEV-0174-dropdown-menu-search`, macOS (Darwin 25.6), Node with the repo's pinned vitest, run from `web/`.

### Severity / Impact

Low for users, high for the team: a red suite on unchanged code hides real failures, and every agent and reviewer has to check by hand whether a failure is this one.

### Additional Information

- Found on 2026-12-05 while verifying DEV-0174; the same failures came up on `origin/main` with no branch change, so the branch did not cause them.
- Likely a timing dependency (real timers, animation frames or focus moving after a transition) that the suite's load changes; the fix makes the test wait on the condition it asserts or uses fake timers.
