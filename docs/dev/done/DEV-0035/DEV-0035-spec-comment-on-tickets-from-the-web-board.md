# Comment on tickets from the web board

The Comments section of the ticket drawer gets an editor to write a comment, and Edit and Delete on the reader's own comments. The same edits are possible from the CLI, MCP and the API, which share one set of rules. The ticket's Feature checklist holds the details, and this spec states the bar.

## Decisions

- **The composer is above the comments.** The newest comment is first by default, so a new one appears right under the editor. The option rejected is the end of the list, which is far from the new comment in that order. The user picked it on 2026-12-27.
- **Edit and Delete are words under the comment.** They are clear without an icon to learn and easy to press on a phone. The option rejected is icons beside the author's name. The cost is one more line under each of the reader's own comments. The user picked it on 2026-12-27.
- **The description's editor is shared.** Its frame, toolbar, tabs and link box become one component that the description, the composer and an open edit all use, so the three have the same keys and the same Markdown. The option rejected is a plain text area for comments.
- **Only the author may edit or delete a comment.** The domain checks it, so every way in refuses it the same way. The author is the handle `diskette whoami` prints.
- **An edit needs the hash of the comment's file, and a delete does not.** An edit can overwrite text its writer has not seen. A delete is of the reader's own comment, after a confirm, and its result does not depend on the text. The CLI's edit takes the text as the whole new comment and reads the file inside the same lock, so it takes no hash either.
- **A deleted comment leaves no trace on the ticket.** Git holds the file's history.
- **Comments are flat everywhere.** Diskette has no replies: `--reply-to` and `reply_to` are removed from the CLI, MCP and the API, and naming a person as `@handle` is how a comment answers someone. The user decided it on 2026-12-27. A comment file that an earlier version wrote with a `reply_to` line stays valid, and the line is ignored.

## User Stories

**US-1. As someone reading a ticket on the board**, _I want to write a comment where I read the others_, **so that** _I can discuss the work without the terminal_. Where: this ticket.

**US-2. As a comment's author**, _I want to correct what I wrote_, **so that** _a mistake does not stay on the ticket_. Where: this ticket.

**US-3. As a comment's author**, _I want to delete a comment_, **so that** _one posted on the wrong ticket goes away_. Where: this ticket.

**US-4. As someone writing a comment**, _I want my text kept when something goes wrong_, **so that** _I never type it twice_. Where: this ticket.

**US-5. As a member of the team**, _I want only the author to change a comment_, **so that** _nobody rewrites my words through Diskette_. Where: this ticket.

**US-6. As an agent or a script**, _I want to edit and delete my comments through MCP, the CLI and the API_, **so that** _I can fix mistakes the same way_. Where: this ticket.

**US-7. As a reader of a board I may not change**, _I want to read the comments with no control that fails_, **so that** _I know what I can do_. Where: this ticket.

**US-8. As someone writing a comment**, _I want to pick a teammate from a list when I type `@`_, **so that** _I name them correctly_. Where: sibling: Mention a teammate from a dropdown (DEV-0289).

**US-9. As someone writing a comment**, _I want to paste a picture_, **so that** _I can show what I mean_. Where: sibling: images in tickets (DEV-0280).

## Acceptance Criteria

### Writing

- AC-1: While the board can be written, the Comments section shall show Add a comment above the comments, or alone when there are none. (US-1)
- AC-2: When the user presses Add a comment, the board shall open the editor in its place with the cursor in the text. (US-1)
- AC-3: When the user presses Post, or Ctrl+Enter or ⌘+Enter in the editor, the board shall save the text as a comment by `meta.me`. (US-1)
- AC-4: When a comment is posted, the comment shall take its place in the chosen order without a reload. (US-1)
- AC-5: When a comment is posted, the editor shall close and the focus shall return to Add a comment. (US-1)
- AC-6: While the text is empty or only spaces, Post shall be disabled. (US-1)
- AC-7: When the user presses Escape or Cancel in an editor with changed text, the board shall ask before it drops the text. (US-4)
- AC-8: If a post or a save fails, then the editor shall stay open with the text and show the server's reason above its buttons. (US-4)

### Editing

- AC-9: Each comment by `meta.me` shall show Edit and Delete under its text, and no other comment shall. (US-2, US-3, US-5)
- AC-10: When the user presses Edit, the board shall open the editor in the comment's place with its Markdown. (US-2)
- AC-11: When an edit is saved, the comment's file shall hold the new text and an `edited` time, with every other line of its front matter unchanged. (US-2, US-6)
- AC-12: While a comment has an `edited` time, the board shall show "edited" after its time, with the exact time as its title. (US-2)
- AC-13: When an edit is saved, the focus shall return to that comment's Edit. (US-2)
- AC-14: When a saved edit has the same text as the file, the domain shall write nothing. (US-2, US-6)
- AC-15: If the comment's file changed since the edit began, then the API shall answer 409 with the file's current hash and text. (US-4, US-6)
- AC-16: If a save is refused for that reason, then the board shall say that the comment changed and offer Copy mine, Take theirs and Keep mine. (US-4)
- AC-17: If the comment is deleted elsewhere during an edit, then the editor shall stay open with the text. (US-4)

### Deleting

- AC-18: When the user presses Delete, the board shall ask "Delete this comment?" with the text "Its file is removed from the ticket." (US-3)
- AC-19: When the user confirms, the comment's file shall be removed. (US-3, US-6)
- AC-20: When the last comment of a ticket is deleted, its empty `comments` folder shall be removed. (US-3)
- AC-21: When a comment is deleted, the focus shall go to the Edit of the next comment by `meta.me`, or to Add a comment when there is none. (US-3)
- AC-22: The board and `diskette show` shall list every comment at one level, a comment whose file has a `reply_to` line included. (US-1, US-6)

### Rules shared by the board, the CLI, MCP and the API

- AC-23: If the acting handle is not the comment's author, then an edit or a delete shall be refused with a validation error that names the author. (US-5, US-6)
- AC-24: If an edit has no text, or names a handle that is not on the team, then it shall be refused as a new comment is. (US-6)
- AC-25: If the ticket has no comment with the given ID, then an edit or a delete shall be refused as not found. (US-6)
- AC-26: The JSON of a comment shall have its `hash`, and its `edited` time when it has one, in `show`, `ticket_get` and the API. (US-6)
- AC-27: The CLI shall provide `comment edit` and `comment delete`, with the output and exit codes of the other commands. (US-6)
- AC-28: `diskette comment CODE "text"` shall work as it does today. (US-6)
- AC-29: `comment delete` shall ask before it removes the file unless `--yes` is given. (US-3, US-6)
- AC-30: MCP shall provide `comment_edit`, which needs `expected_hash`, and `comment_delete`. (US-6)
- AC-31: The API shall provide routes to add, edit and delete a comment. (US-1, US-2, US-3, US-6)

### The rest of the board

- AC-32: While the board is read-only, the Comments section shall show no composer, Edit or Delete. (US-7)
- AC-33: If a viewer without write access sends one of the three writes, then the server shall answer 403. (US-7)
- AC-34: When a comment is added, edited or deleted elsewhere, the open drawer shall show it without a reload and without changing the text being typed. (US-4)
- AC-35: When a comment is posted, saved or deleted, the board shall announce it. (US-1, US-2, US-3)
- AC-36: The Keyboard shortcuts modal shall list the keys that post or save, and the key that cancels, while writing. (US-1)
- AC-37: At 390 px the editor's toolbar and buttons shall stay in the drawer with no sideways page scroll. (US-1)
- AC-39: If a delete fails, then the comment shall stay and a toast shall show the server's reason. (US-3)
- AC-40: While the board has lost its server, an open comment or description edit shall keep its text, and the drawer shall show it again once the server is back. (US-4)
- AC-41: While the board has lost its server during a comment or description edit, a letter typed on the page shall do nothing. (US-4)
- AC-42: While a post or a save is being sent, the editor shall take no typing. (US-4)
- AC-43: When a post or a save is refused, the cursor shall return to the text. (US-4)
- AC-38: The description's editor shall look and behave as it does today. (US-1)

## Design

### Comments in the domain

`internal/domain/comments.go` gains `EditComment(code, id, CommentEdit{Text, ExpectedHash})` and `DeleteComment(code, id)`. Both resolve who is acting before the lock, as `Comment` does, then find the file by its ID, check the author and write under `mutate`. An ID is matched against `commentIDPattern` before it becomes part of a path. A non-empty `ExpectedHash` is compared inside the lock, and an empty one skips the check. The text goes through the same checks as a new comment.

`api.Comment` gains `edited` and `hash`. Nothing in the ticket file changes, so a comment never conflicts with an edit of the ticket.

### API

```
POST   /api/v1/tickets/{code}/comments        {text}                    201 comment
PATCH  /api/v1/tickets/{code}/comments/{id}   {text, expected_hash}     200 comment
DELETE /api/v1/tickets/{code}/comments/{id}                             204
```

A `PATCH` with no `expected_hash` answers 428, as the other edits do. The 409 of a comment holds the comment file's hash and text, where the shared `write` helper sends the ticket's today. A refusal for another author answers 422, the status of every validation error.

### CLI and MCP

```
diskette comment edit CODE ID "text"
diskette comment delete CODE ID [--yes]
```

Text of `-` reads stdin, as in `diskette comment`. `delete` without `--yes` asks on the terminal, and with `--json` it needs `--yes`, as `delete --hard` does. `diskette show` prints "edited" beside the time of an edited comment.

`comment_edit` takes `code`, `id`, `text` and `expected_hash`, and `comment_delete` takes `code` and `id`. The server's instructions to agents say that nothing removes a file, which changes to name this exception.

### Board

- A shared Markdown editor: the frame, the toolbar, the Visual and Markdown tabs, the link box, the banner area and the footer, taken out of `BodyEditor.vue` and `useBodyEditor.js`. `BodyEditor` keeps the description's own parts: the click that opens it, its scroll position and its edit session.
- A comment composer: the reader's avatar with Add a comment, or the shared editor with Cancel and Post.
- `CommentItem` gets the "edited" mark, the two actions and the open edit.
- A composable for the three writes, which put the answer in the open ticket and leave a refusal to the editor.
- An edit session for a comment, which gives the notice the same choices the description has. `useEditGuard` covers every open editor, so leaving the ticket with typed text asks first.
- `TicketComments` keeps a comment on screen while its edit is open, even after its file is gone.

A comment's text never leaves the page before Post: a draft is not kept over a reload, and the browser's own prompt warns about one.

### Copy

| Where | Text |
|---|---|
| Composer, closed | Add a comment |
| Composer, open | Cancel, Post |
| Edit, open | Cancel, Save |
| Under a comment | Edit, Delete |
| After the time | edited |
| Leaving a new comment, title | Discard your changes? |
| Leaving a new comment, text | Your comment is not posted. |
| Leaving an edit, text | Your edit of the comment is not saved. |
| Confirm title | Delete this comment? |
| Confirm text | Its file is removed from the ticket. |
| Confirm buttons | Cancel, Delete |
| Newer version on disk | This comment changed since you started editing |
| Failed post, title | The comment was not posted |
| Failed save, title | The comment was not saved |
| Failed post or save, server not reached | The board cannot reach Diskette. Your text is kept: try again once it is running. |
| Announcements | Comment posted, Comment saved, Comment deleted |

Under a failed title, any other refusal shows the server's message.

### Tests

The domain rules are critical, because they guard other people's words and remove files: one Go test covers the author check, the stale hash and the delete. No frontend test is added.

## Verification Plan

### VP-1: Write a comment (covers AC-1 to AC-8, AC-35, AC-40 to AC-43)

- **Preconditions:** a scratch board that can be written, with a ticket of several comments and one with none.
- **Expectations:** the composer opens, posts, cancels and keeps the text after a failure, as each criterion says.
- **Verified when:** the comment file's front matter and text, the place in the list, the focused element and the announcement match in a real browser, with the server stopped for the failure and started again after it.

### VP-2: Edit a comment (covers AC-9 to AC-17, AC-35)

- **Preconditions:** comments by the reader and by another member, and a way to change or delete a comment file during an edit.
- **Expectations:** only the reader's comments have the actions, a save changes the text and `edited` alone, and a newer version or a deleted file never costs the typed text.
- **Verified when:** the file before and after, the 409 and each of the three choices match.

### VP-3: Delete a comment (covers AC-18 to AC-22, AC-29, AC-39)

- **Preconditions:** a ticket with one comment, and one with several, one of them with a `reply_to` line in its file.
- **Expectations:** the board and the CLI ask first, the file goes away, and the other comments stay, all at one level.
- **Verified when:** the files on disk, the list and the focused element match.

### VP-4: One set of rules (covers AC-11, AC-14, AC-15, AC-23 to AC-31)

- **Preconditions:** a scratch project with two members and comments by both.
- **Expectations:** the CLI, MCP and the API accept and refuse the same edits and deletes, with the same JSON.
- **Verified when:** the exit codes, the statuses, the messages and the JSON of the three match for an accepted edit, another author, an unknown ID, an unknown handle, an empty text and a stale hash.

### VP-5: Read-only and live updates (covers AC-32 to AC-34)

- **Preconditions:** a board opened from an address without write access, and a drawer open while the CLI changes the same ticket.
- **Expectations:** the reader sees no control and the server refuses the writes, and changes appear under an open editor without touching its text.
- **Verified when:** the page, the three 403 answers and the typed text match.

### VP-6: Look and layout (covers AC-9, AC-12, AC-36 to AC-38)

- **Preconditions:** the approved mockup, the board before the change and the board after it.
- **Expectations:** the comments match the mockup, and the description's editor matches the board before the change.
- **Verified when:** hover, focus, the four themes, 1440 px and 390 px match, the modal lists the keys, and nothing scrolls sideways.

## Amendments

- 2026-12-27, planning: AC-39 added. No criterion said what a failed delete shows.
- 2026-12-27, planning: AC-40 added. `ItemDetail.vue` removes the drawer's body from the page while the event stream is down, which drops the text of an open editor.
- 2026-12-27, implementation: AC-16 changed from "show the newer text and offer Copy mine, Take theirs and Keep mine" to "say that the comment changed and offer" the three. The approved mockup and the description's own notice show no newer text.
- 2026-12-27, review: AC-41 added. Keeping the drawer's body mounted for AC-40 let typed letters run the drawer's shortcuts after a lost connection, and one moved a ticket.
- 2026-12-27, review: AC-42 added. Text typed while a post was being sent was lost when the editor closed.
- 2026-12-27, review: the Copy table gains the question for leaving a new comment and an edit.
- 2026-12-27, verification: AC-41 changed from "a key pressed in the drawer shall change nothing on the ticket" to "a letter typed on the page shall do nothing". Letters typed after a lost connection could still open New ticket and fill in its title.
- 2026-12-27, verification: AC-43 added. After a refused save by mouse the focus was on the page, where the next letter ran a shortcut.
- 2026-12-27, review: AC-22 changed from "When a comment with replies is deleted, each reply shall show as a comment of its own" to one level for every comment, and AC-11 no longer names `reply_to`. The user removed replies from Diskette, because flat comments with `@handle` are enough.
