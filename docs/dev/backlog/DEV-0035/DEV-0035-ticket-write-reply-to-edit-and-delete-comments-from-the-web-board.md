---
title: Write, reply to, edit and delete comments from the web board
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
created: 2026-10-29T23:43:10+08:00
updated: 2026-11-26T19:25:10+08:00
rank: 24572
labels: [v1]
points: 8
sprint: SPRINT-0007
---

Let the web board post comments and replies, and let a comment's author edit or delete it, with the same operations added to the domain, the CLI and MCP.

### Need / Pain / Gain

Comments on the web board are read-only. DEV-0016 makes the rest of a ticket editable in the browser and left comments out to keep that ticket's size. Today a comment can only be added from the CLI or MCP, and nothing anywhere can edit or delete one: a typo or a comment posted on the wrong ticket stays until someone edits the file in `comments/` by hand.

### Business Value

Discussion on a ticket can happen where people read it, and mistakes in a comment can be fixed without touching the files.

### User Story

As someone reading a ticket on the board, I want to comment, reply, and fix or remove my own comments, so that I can discuss the work without switching to the terminal.

### Acceptance Criteria

1. [ ] **Given** a ticket is open in the drawer, **when** the user writes a comment and posts it, **then** a comment file by `meta.me` is written and appears in the thread, and a reply posted from a comment's Reply button carries its `reply_to`.
2. [ ] **Given** a comment by me, **when** I edit it, **then** its file's text changes with an `edited` time, and a stale edit returns 409 with the current text.
3. [ ] **Given** a comment by me, **when** I delete it after a confirm, **then** its file is removed, and a comment with replies is replaced by a "deleted" marker so the replies keep their place.
4. [ ] Editing or deleting someone else's comment is refused in the domain, so the CLI, MCP and HTTP all refuse it.
5. [ ] The CLI gains the matching commands and MCP the matching tools, with the same JSON shapes as HTTP.
6. [ ] The composer, Reply, edit and delete controls are mocked up and agreed before they are built.

### Out of Scope

- Reactions, comment notifications (DEV-0018) and attachments.

### Additional Information

- Related: DEV-0016, DEV-0018, DEV-0034, DEV-0009
- Open questions: whether a deleted comment with no replies leaves a marker; whether edits keep their earlier text.
