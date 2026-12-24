---
title: Trim the web test suite to essentials
type: task
priority: Medium
reporter: lioneil
labels: [web, tests]
created: 2026-12-25T02:32:11+08:00
updated: 2026-12-25T02:32:11+08:00
---

### Summary

Cut the web test suite in `web/tests/` down to the essential tests. It had 2,758 tests in 240 files on 2026-12-25, counted with the wiki page's branch. Requested by the user on 2026-12-25, with the details to be settled when the work starts.

### Impact

`CLAUDE.md` (Testing effort) says that work adds no test by default, and that a frontend test case is opened only when the UI is tricky. The suite is far larger than that rule describes. Every extra test is code to read and to update when a component changes.

### Approach

Open. Agree on what counts as essential before deleting anything. The count at filing gives a place to start: 20 of the 240 files have 1,019 of the tests, and the three largest are `priorityContrast.test.js` (223), `useDropMenu.test.js` (115) and `usePlanningRowMoves.test.js` (79). `priorityContrast.test.js` makes one test for each priority, surface and theme, so its count overstates its code.

DEV-0115 moves every file in `web/tests/` to a new folder. Trimming first leaves it fewer files to move.

### Done when

- [ ] The user has approved the rule for which tests stay, and a target size.
- [ ] Every test left in `web/tests/` meets that rule.
- [ ] `npm --prefix web test` and `npm --prefix web run lint` pass.
