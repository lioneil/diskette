---
title: 'Web board editing: drag-and-drop moves, ticket and comment CRUD'
type: feature
priority: Medium
reporter: lioneil
created: 2026-10-28T09:56:49Z
updated: 2026-10-28T09:56:56Z
---

Child of [DEV-0001](../../in-progress/DEV-0001/DEV-0001-ticket-diskette-standalone-file-based-issue-tracker-with-sprints-mc.md), the second of three web board tickets, built on [DEV-0004](../../in-progress/DEV-0004/DEV-0004-ticket-web-board-kanban-backlog-sprint-planning-burndown-and-browse.md). Add the write side of the `/api` mirror and the board's editing: drag-and-drop moves within and across columns, creating and editing a ticket (every field and the body) with the hash it started from so a concurrent change returns a 409 and a changed-on-disk notice, comments and replies, links and unlinks, adding a document, and archive or hard delete behind a confirm dialog.

**Done when:** every CLI ticket operation from the parent spec's VP-2 can be done in the browser and shows the matching file change in `git status`, and a stale save returns 409 with the current content.
