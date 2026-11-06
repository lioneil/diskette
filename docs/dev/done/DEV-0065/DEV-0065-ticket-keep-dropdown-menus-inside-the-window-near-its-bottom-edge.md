---
title: Keep dropdown menus inside the window near its bottom edge
type: bug
priority: High
reporter: lioneil
points: 2
sprint: SPRINT-0002
created: 2026-11-02T01:02:53+08:00
updated: 2026-11-02T02:18:29+08:00
links: {relates: [DEV-0059]}
resolved: 2026-11-02T02:18:29+08:00
rank: 93184
---

A dropdown menu opened near the bottom of the window runs past the window's bottom edge, because `useDropMenu.js` always opens a menu below its trigger and never flips it above. Found by the headless browser check of the menu tick change on 2026-11-02.

### Steps to Reproduce

1. Serve any project with a planned or active sprint: `diskette serve --port 7759`, and open http://localhost:7759/board in Chrome at 390 × 844 (DevTools device mode).
2. Click New ticket.
3. Open the modal's Sprint menu.

### Expected Result

The menu panel stays inside the window: it opens above its trigger, or shrinks to the space below and scrolls, when the space below is too short.

At phone width (760 px and under) every dropdown menu opens as a bottom sheet over a scrim, with rows 44 px tall, the way the sprint chip's details do. A menu opened from a dialog covers the dialog. Tapping the scrim or pressing Escape closes it; resizing or scrolling the window does not.

### Actual Result

The panel's bounding box is `{left: 23, right: 243, top: 776, bottom: 848.2}` in a window 844 px tall: it runs 4 px past the bottom edge, in the light and the dark theme. A trigger lower in the window, or a longer menu, overruns by more.

### Environment

Diskette web board on branch `feature/DEV-0059-menu-tick-on-the-right` (the bug predates it), Chrome headless via playwright-core, 390 × 844, both themes.

### Severity / Impact

Every `DropMenu` on the board is affected when its trigger is near the bottom of the window, most often on a phone. The bottom rows can be cut off with no way to scroll to them. Workaround: scroll the page so the trigger is higher before opening the menu.

### Additional Information

- Where: `web/src/composables/useDropMenu.js:36`, in `show()`: `pos.value = { top: r.bottom + 4, left: r.left, maxHeight: Math.max(160, window.innerHeight - r.bottom - 16) }`.
- Suspected cause: the panel always opens at `r.bottom + 4`, and the 160 px floor on `maxHeight` lets it grow past the window when less than 160 px is left below the trigger. The left edge is already clamped into the window after render (line 44); the top edge has no such step.
- Expected fix: after render, when the panel's height does not fit below the trigger, open it above (`top = r.top - height - 4`) if there is more room there, else clamp `maxHeight` to the larger of the two spaces.
- Logs: `/storage/development/lioneil/diskette/docs/sdd/DEV-0059-phase-1-verification.md`, row V-12 (local, gitignored).
- Scope added on 2026-11-02 at the user's request: the bottom sheet at phone width. The field popovers in the drawer (Points, Due date, Labels in `useTicketFields.js`) are not dropdown menus and stay as they are.
- Related: DEV-0059.
