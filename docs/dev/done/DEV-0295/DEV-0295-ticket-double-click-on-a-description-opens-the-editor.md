---
title: Double-click on a description opens the editor
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
sprint: SPRINT-0013
created: 2026-12-28T22:00:52+08:00
updated: 2026-12-29T00:20:47+08:00
rank: 176640
resolved: 2026-12-29T00:20:47+08:00
---

### Description

A click on a ticket's description opens its editor. A double-click, which selects a word everywhere else, opens the editor on its first click, so a word cannot be selected or copied that way. Text can be selected only by dragging over it.

`click` in `web/src/composables/useBodyEditor.js` opens the editor unless the click follows a link or some text is already selected. On the first click of a double-click nothing is selected yet.

### Steps to reproduce

1. Open a ticket that has a description, on a board that can write.
2. Double-click a word in the description.

### Current result

The description editor opens.

### Expected result

- The word is selected, and a triple-click selects its paragraph. The description stays in reading view.
- An Edit button with a pencil icon opens the editor. It has a name, a tooltip with the `E` key, and can be reached with Tab.
- A click on the text of a description no longer opens the editor. An empty description still opens with a click on its "No description yet" line.
- The `E` key opens the editor, as today.
- A viewer without write access sees no Edit button.

### Additional information

- Feature: the description in the ticket drawer (`BodyEditor.vue`).
- Severity: Medium. Copying a word from a ticket is a common action, and it opens an editor.
- Found: read in the code on 2026-12-28, after the user's report. Not yet reproduced in a browser.
- Source: the user's request on 2026-12-28, which also asks whether it can be a patch release. It can: it corrects a behavior and breaks no command, file or API.
- Design: approved on 2026-12-28, in `progress/mockup/`. The Edit button is at the top right of the description, always visible.
- Related: DEV-0291, two other faults of the same editor.
