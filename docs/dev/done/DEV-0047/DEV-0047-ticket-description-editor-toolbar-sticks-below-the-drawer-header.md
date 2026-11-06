---
title: Description editor toolbar sticks below the drawer header and shows text above it
type: bug
priority: Medium
reporter: lioneil
labels: [Quality of Life]
points: 1
sprint: SPRINT-0001
created: 2026-11-01T01:44:52+08:00
updated: 2026-11-01T01:49:11+08:00
resolved: 2026-11-01T01:49:11+08:00
rank: 123904
---

While the description editor is open in the ticket drawer, scrolling the drawer pins the formatting toolbar 16px below the drawer header. The description text scrolls through that gap, above the toolbar.

### Steps to Reproduce

1. Run `diskette serve` and open a ticket with a long description, such as [http://127.0.0.1:7700/board/DEV-0025](http://127.0.0.1:7700/board/DEV-0025).
2. Click the description to open the editor.
3. Scroll the drawer down until the toolbar pins to the top.

### Expected Result

The toolbar pins flush against the bottom edge of the drawer header, and no text shows above it.

### Actual Result

The toolbar stops 16px short of the header. Headings and lines of the description scroll into that strip, between the header and the toolbar, so they read on top of the toolbar's edge.

### Environment

Web board as built from `main` at `9f0f97a`, desktop browser, light theme. Seen in the user's screenshot of 2026-11-01 on DEV-0025.

### Severity / Impact

Everyone who edits a long description is affected, every time they scroll. Editing still works, but the stray text looks broken and hides where the toolbar ends. No workaround.

### Additional Information

- Error: none, visual only.
- Where: `web/src/components/ticket/BodyEditor.vue`, the `.dk-barwrap` rule (`position: sticky; top: 0`).
- Logs / screenshots: the user's screenshot of the drawer with "Need / Pain / Gain" above the toolbar.
- Suspected cause: the drawer body is the scroll container and has `padding-top: 16px` (14px on a phone). A sticky element's `top` is measured inside its scroll container's padding, so `top: 0` stops the toolbar that far below the header. Offsetting `top` by the body's top padding pins it flush.
