---
title: Search announces No matches over a matching pinned row
type: bug
priority: Medium
reporter: lioneil
labels: [web]
points: 2
created: 2026-12-05T22:35:37+09:00
updated: 2026-12-08T14:23:05+08:00
links: {relates: [DEV-0174]}
sprint: SPRINT-0008
resolved: 2026-12-08T14:23:05+08:00
rank: 195584
---

### Steps to Reproduce

1. Open the board and open the Assignee filter menu.
2. Type `una` in its search field and wait one second, with a screen reader on or the live region shown in DevTools.

### Expected Result

The announcement agrees with the list: Unassigned is listed and matches `una`, so no "No matches" is said, or the count says what is shown.

### Actual Result

The list shows Unassigned and no "No matches" row, while the live region says "No matches". The announcement counts the items that match the query with the pinned rows left out (`useDropMenuSearch.js`, the match count shared with the Select all note), while the "No matches" row counts a pinned row whose label holds the query as a match (`noMatches` in the same file).

### Environment

- Branch `feature/DEV-0174-dropdown-menu-search` at 065886d, any browser.

### Severity / Impact

Low: a screen reader user hears "No matches" while the row they typed for is listed and reachable with Down.

### Additional Information

- Found by the whole-ticket review of DEV-0174 on 2026-12-05 and left out of its fixes.
- The fix uses one rule for both: either say "No matches" only when the "No matches" row shows, or count a matching pinned row in the announcement.
