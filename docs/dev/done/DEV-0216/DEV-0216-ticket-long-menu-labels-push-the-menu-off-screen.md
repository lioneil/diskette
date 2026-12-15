---
title: Long menu labels push the menu off screen
type: bug
priority: Medium
reporter: lioneil
created: 2026-12-05T23:41:28+09:00
updated: 2026-12-09T03:56:04+08:00
points: 2
labels: [web]
links: {relates: [DEV-0206]}
sprint: SPRINT-0008
resolved: 2026-12-09T03:56:04+08:00
rank: 198656
---

### Steps to Reproduce

1. Serve this repository's own board at a 1440 px wide window.
2. Open the Epic filter menu on the Board, the Tickets page or the Planning page.

### Expected Result

The whole menu stays inside the window, 8 px from its right edge, and a label too long for the room is cut with its full text in the row's title.

### Actual Result

The menu runs past the window's right edge, so the end of each epic title is cut off. Measured on 2026-12-05: on the Board the Epic button and the panel start at x 1164 and the panel ends at 1772; on Tickets the panel ends at 1805; on Planning the button is at x 960 while the panel starts at 1141 and ends at 1749. `place` in `web/src/composables/useDropMenu.js` keeps the panel's left edge at `window.innerWidth - width - 8`, but `show` calls it one `nextTick` after opening, and the Planning case shows it measured a narrower panel than the one drawn. `DropMenu` also has no width cap unless a caller passes `maxWidth`, and `FilterPopover` passes none, so the panel grows to the longest label.

### Environment

- Branch `feature/DEV-0206-epic-filter` at c0a8932, headless Chromium, 1440 by 900.

### Severity / Impact

Medium: on a board with long epic titles the menu's right part, and on Planning most of it, is off screen at a common desktop width. Any `DropMenu` with long labels and no `maxWidth` can do the same.

### Additional Information

- Found while checking the menu search field's margins on 2026-12-05. The User Testing Guide's project uses short epic titles, so its drive did not show it.
