---
title: Comment Edit and Delete as icons
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 1
sprint: SPRINT-0013
created: 2026-12-28T22:00:58+08:00
updated: 2026-12-29T01:29:57+08:00
rank: 177792
resolved: 2026-12-29T01:29:57+08:00
---

### Summary

Edit and Delete under a comment become icon buttons: a pencil and a trash can. They are words today.

### Impact

The two words repeat under every comment of the viewer. Icons take less room and match the other icon buttons of the ticket drawer.

### Approach

- `web/src/components/ticket/CommentActions.vue`: use the icon form of `Button` with `IconPencil` and `IconTrash2`, which both exist.
- Keep the `aria-label` of each button, which names the comment's author and time, and add the tooltips "Edit" and "Delete".
- Keep the place under the comment, the order, and the question before a delete.
- The negative margin of `.comment-actions` lines the words up with the text. Set it again for the icons.

### Done when

- [x] A viewer's own comments show a pencil and a trash can in place of the words, each with a tooltip and its accessible name.
- [x] Both work with the mouse, the keyboard and touch, and the focus returns as it does today.
- [x] The icons are visible in the light and dark themes and line up with the comment's text, at 1440 px and 390 px.

### Out of Scope

- The buttons of the comment editor, Save and Cancel.

### Additional information

- Source: the user's request on 2026-12-28.
- Design: shown in DEV-0295's mockup, `progress/mockup/` in its folder.
- Related: DEV-0035, which built the comment actions.
