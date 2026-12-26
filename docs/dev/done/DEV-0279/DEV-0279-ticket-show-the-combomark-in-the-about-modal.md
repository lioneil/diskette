---
title: Show the combomark in the About modal
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
points: 1
sprint: SPRINT-0011
created: 2026-12-26T10:46:44+08:00
updated: 2026-12-26T11:34:09+08:00
resolved: 2026-12-26T11:34:09+08:00
---

### Summary

The About modal shows the combomark, the disk beside the word "diskette", in place of the disk alone, and drops the "Diskette" text below it, since the combomark has the name.

### Impact

- The modal shows the brand as the README does, in its light or dark version by theme.
- The disk's Vue component, `IllustrationDiskette.vue`, has no other user and goes.

### Approach

- `AboutModal.vue` draws the combomark as an image named "Diskette" for a screen reader. A token in the theme stylesheets picks `diskette-wordmark-light.svg` or `diskette-wordmark-dark.svg`, so the browser loads one file, and only when the modal opens. The initial JavaScript is close to its budget, so the drawing stays out of it.
- `docs/wiki/brand.md` lists where the files are.

### Done when

- [x] The About modal shows the combomark in all four themes and at 390 px, with no "Diskette" text below it.
- [x] A screen reader reads the image as "Diskette".
- [x] The initial JavaScript is within its budget.

### Out of Scope

- The board's header, which shows the project's own name.
