---
title: Comment on tickets from the web board
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
created: 2026-10-29T23:43:10+08:00
updated: 2026-12-27T03:54:11+08:00
rank: 21591
labels: [v1, web]
points: 8
links: {blocks: [DEV-0280, DEV-0289]}
sprint: SPRINT-0012
resolved: 2026-12-27T03:54:11+08:00
---

### Goal

**As someone reading a ticket on the board**, _I want to comment, and fix or remove my own comments_, **so that** _I can discuss the work without switching to the terminal_.

### Need / Pain / Gain

Comments on the web board are read-only. DEV-0016 made the rest of a ticket editable in the browser and left comments out to keep that ticket's size. Today a comment can only be added from the CLI or MCP, and nothing anywhere can edit or delete one: a typo or a comment posted on the wrong ticket stays until someone edits the file in `comments/` by hand.

### Business Value

Discussion on a ticket can happen where people read it, and mistakes in a comment can be fixed without touching the files.

### Acceptance Criteria

1. [x] **Given** a ticket is open in the drawer, **when** the user writes a comment and posts it, **then** a comment file by `meta.me` is written and the comment appears in the list.
2. [x] **Given** a comment by me, **when** I edit it, **then** its file's text changes with an `edited` time, and a stale edit returns 409 with the current text.
3. [x] **Given** a comment by me, **when** I delete it after a confirm, **then** its file is removed and no marker is left.
4. [x] Editing or deleting someone else's comment is refused in the domain, so the CLI, MCP and HTTP all refuse it.
5. [x] The CLI gains the matching commands and MCP the matching tools, with the same JSON shapes as HTTP.
6. [x] The composer, edit and delete controls are mocked up and agreed before they are built.

### Feature checklist

#### Settings entry

N/A: there is nothing to configure.

#### Keyboard shortcut

Ctrl+Enter or ⌘+Enter posts or saves while the comment editor has the focus. The Keyboard shortcuts modal gets its row. The key is checked against the description editor's own keys at design time.

#### Context menu entry

Unchanged.

#### Keyboard navigation

Tab reaches the composer, its toolbar and its Post button, then Edit and Delete on each comment by me. Escape leaves an edit, and asks first when the text has changed. After a post the focus returns to Add a comment, after a save to that comment's Edit button, and after a delete to the Edit button of the next comment by the reader, or to Add a comment.

#### Accessibility

The composer's name is Add a comment, and each Edit and Delete button names its comment's author and time. Posting, saving, deleting and a failure are announced. Focus is visible and contrast holds in every theme.

#### Components and styling

Reuses `TicketComments.vue`, `CommentItem.vue`, `CommentSorter.vue`, `BodyEditor.vue`, `ConflictNotice.vue` and the shared confirm dialog. New: a comment composer. A mockup is approved before the UI is built.

#### Responsive layout

At 1440 px and 390 px the composer takes the width of the comments, and its toolbar wraps with no sideways page scroll.

#### Read-only board

No composer, Edit or Delete. The server refuses the writes with the same 403 as other writes.

#### Empty, loading and error states

A ticket with no comments shows the composer in place of the CLI hint, and a read-only board keeps the hint. A failed post or save keeps the typed text and shows the server's reason. A comment with no text cannot be posted.

#### Live updates

A comment added, edited or deleted from the CLI, an agent or another browser appears without a reload, and never replaces text being typed. A conflicting save shows the current text beside mine, as the description does.

#### CLI, MCP and API parity

All three get edit and delete, and the API also gets add, which the CLI (`diskette comment`) and MCP (`ticket_comment`) already have. The commands are `diskette comment edit` and `diskette comment delete`, and the tools are `comment_edit` and `comment_delete`.

#### Bulk operations

N/A: a comment belongs to one ticket.

#### Documentation

The `--help` text of the new commands, and the Commands, AI agents and Ticket files pages of the wiki guide.

### Out of Scope

- Replies: comments are flat, and this ticket removes `diskette comment --reply-to` and the `reply_to` field of `ticket_comment` and the API. A `reply_to` line in an older comment file is ignored.
- An edit's earlier text.
- Reactions, comment notifications, attachments (images are DEV-0280), and a list of teammates to pick from after `@` (DEV-0289).

### Additional information

- Source: split from DEV-0016. Flat comments: the user's decision on 2026-12-26.
- Design: the mockup was approved on 2026-12-27, with the composer above the comments and Edit and Delete as words under each one.
- Related: DEV-0016, DEV-0034, DEV-0009, DEV-0280, DEV-0289
- Open questions: none.
