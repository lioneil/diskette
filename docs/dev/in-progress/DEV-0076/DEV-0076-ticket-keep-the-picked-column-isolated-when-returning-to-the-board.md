---
title: Keep the picked column isolated when returning to the board from the Planning page
type: bug
priority: Low
reporter: lioneil
labels: [web]
points: 2
created: 2026-11-02T13:19:33+08:00
updated: 2026-11-20T18:29:11+08:00
links: {relates: [DEV-0052]}
sprint: SPRINT-0005
rank: 22478
---

Picking an already isolated column in the sidebar while on the Planning page opens the board with every column shown, because the pick toggles the isolation off. Found by the review of the Planning page on 2026-11-02.

### Steps to Reproduce

1. In a scratch copy of a project, run `diskette serve --port 7759` and open http://localhost:7759/board.
2. Isolate the Review column from the sidebar.
3. Open http://localhost:7759/planning from the sidebar.
4. Pick Review in the sidebar to get back to it.

### Expected Result

The board opens with Review still isolated. On the Planning page, the Review row's tooltip reads "Show only Review". When the Discard confirm of an unsaved edit in the drawer keeps the Planning page open, the lanes stay as they were.

### Actual Result

The board opens with every column shown.

### Environment

Diskette web board on main at `96d4e83`, Chrome.

### Severity / Impact

Minor: the user presses the column again to isolate it. No data is affected.

### Additional Information

- Where: `web/src/composables/useColumnNavigation.js:23-24`, `web/src/composables/useBoardView.js:186-190` (`isolateColumn` toggles).
- Suspected cause: `goTo` pushes `/board` and calls `isolateColumn`, which sees the column already isolated and clears it.
- Expected fix: when the view was `planning` and the column is already isolated, skip the toggle, or name that row's tooltip for the Planning page.
- Related: DEV-0052.
