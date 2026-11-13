---
title: Keep focus on the page when the drawer closes on a ticket with no row
type: bug
priority: Medium
reporter: lioneil
labels: [web, accessibility]
points: 2
created: 2026-11-02T13:19:33+08:00
updated: 2026-11-13T14:56:37+08:00
links: {relates: [DEV-0052]}
sprint: SPRINT-0004
rank: 18091
resolved: 2026-11-13T14:56:37+08:00
---

When the drawer closes on a ticket that has no row on the Planning page, keyboard focus falls to `body` and the user loses their place. Found by the review of the Planning page on 2026-11-02.

### Steps to Reproduce

1. In a scratch copy of a project that has SPRINT-0003 planned, run `diskette serve --port 7759` and open http://localhost:7759/planning.
2. Collapse a sprint group, or find a resolved ticket that is in no sprint.
3. Open a ticket from a row, then press J or K, or open the search palette, until the drawer shows a ticket that has no row.
4. Close the drawer with Escape.

### Expected Result

Focus returns to a row on the page: the row that opened the drawer, or the main list's tabbable row when that row is gone too.

### Actual Result

Focus drops to `body`, so the next Tab starts from the top of the page.

### Environment

Diskette web board on main at `96d4e83`, Chrome.

### Severity / Impact

Keyboard and screen reader users lose their position after closing the drawer. Workaround: press Tab from the top of the page to get back to the list.

### Additional Information

- Where: `web/src/composables/usePlanningNavigation.js:34-36`, where `focusRow(was)` finds no row for the last code.
- Suspected cause: the close handler restores focus only to the row of the ticket the drawer last showed.
- Expected fix: remember the row that opened the drawer and fall back to it, or to the main list's tabbable row, when the last code has no row.
- Related: DEV-0052.
