---
title: Description editor loses the cursor and undo
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
created: 2026-12-27T03:54:11+08:00
updated: 2026-12-29T01:10:24+08:00
sprint: SPRINT-0013
rank: 177408
resolved: 2026-12-29T01:10:24+08:00
---

### Description

Two faults in the description editor of the ticket drawer, both found on 2026-12-27 while testing DEV-0035:

- A save refused because the ticket changed on disk leaves the focus on the page when Save was pressed with the mouse. The next letter typed runs a board shortcut. The comment editor had the same fault, and `send` in `web/src/composables/useCommentEditor.js` now returns the cursor to the text.
- Undo stops at a switch to the Markdown tab and back. `useMarkdownEditor.js` replaces the Visual tab's text outside the undo history, so the text typed before the switch cannot be undone. The comment editor uses the same file and has this fault too.

### Steps to reproduce

The cursor:

1. Open a ticket in the drawer, press Edit on the description, and type a word.
2. Change the description's file in another editor, and save it.
3. Press Save in the drawer with the mouse, then press `m`.

Undo:

1. Edit a description, and type a word on the Visual tab.
2. Switch to the Markdown tab, change the text, and switch back.
3. Press Ctrl+Z until nothing changes.

### Current result

- The Move menu opens.
- The word typed in step 1 stays.

### Expected result

- The cursor returns to the text after a refused save, and the letter is typed there.
- Undo goes back past the switch to the text the edit started with, in the description and in a comment.

### Additional information

- Feature: the description editor, and the shared Markdown editor of DEV-0035.
- Severity: Medium. A stray letter can start a change to the ticket.
- Reproduced: both faults, on 2026-12-27, on the build before DEV-0035 and on its branch.
