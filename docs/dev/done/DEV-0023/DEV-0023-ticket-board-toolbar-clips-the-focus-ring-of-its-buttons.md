---
title: Board toolbar clips the focus ring of its buttons
type: bug
priority: Medium
reporter: lioneil
labels: [Quality of Life]
created: 2026-10-29T09:38:56+08:00
updated: 2026-10-31T02:22:17+08:00
points: 1
sprint: SPRINT-0001
resolved: 2026-10-31T02:22:17+08:00
rank: 112640
---

A keyboard-focused filter button in the board toolbar shows only the left and right arcs of its focus ring. The top and bottom are cut off.

### Steps to Reproduce

1. Run `diskette serve` and open [http://127.0.0.1:7700/board](http://127.0.0.1:7700/board).
2. Click the search field in the board toolbar.
3. Press Tab to move focus to the Type filter button.

### Expected Result

The full rounded focus ring is drawn around the Type button, as it is on every other focusable control.

### Actual Result

Only the left and right sides of the ring show. The top and bottom edges are clipped, so the button looks bracketed. The same happens on Priority, Assignee, Label, Sprint and the sort control.

### Environment

Web board as built from `main` at `c923e95`, desktop browser, light theme. Seen in the user's screenshot of 2026-10-29.

### Severity / Impact

Every keyboard user filtering the board is affected. The focused control can still be identified, but the clipped ring looks broken and fails the visible-focus expectation the rest of the board meets. No workaround.

### Additional Information

- Error: none, visual only.
- Where: `web/src/styles/app.css:88`, the `.dk-filters` rule.
- Logs / screenshots: the user's screenshot of the toolbar with the clipped ring on Type.
- Suspected cause: `.dk-filters` sets `overflow-x: auto`, which also clips vertically. It reserves only `padding: 2px; margin: -2px 0`, less than the ring's `--focus-width` plus `--focus-offset`, so the outline is cut where it extends past that padding. Reserving padding equal to width plus offset, or drawing the ring inset inside this scroller, should fix it.
