# Web board editing

**Code:** DEV-0016
**Date:** 2026-10-29

## Problem

The web board from [DEV-0004](../../done/DEV-0004/DEV-0004-ticket-web-board-kanban-backlog-sprint-planning-burndown-and-browse.md) is read-only. Every change to a ticket is made with the CLI, through MCP or in an editor, although the domain already has every write the board needs: `Create`, `Update` with an expected hash, `Move` with a position, `Link`, `Unlink`, `Doc`, `Archive` and `Remove`. The HTTP server answers only `GET` requests, and the [parent spec](../../in-progress/DEV-0001/DEV-0001-spec-diskette.md) promises that every ticket operation is available in the browser and that a stale save from the browser returns a 409.

## Goal

A ticket can be created, edited, moved, linked, unlinked, given a document, archived and deleted from the web board, each through a versioned JSON API that mirrors the domain. A save that started from an old version of the ticket is refused with the current content, and the board stays read-only for other devices on the network unless the person serving it allows writes.

## Design

### API

Every JSON route moves under `/api/v1/`, the existing reads included, and the SPA's client in `web/src/api/` follows. No unversioned alias is kept, because the SPA is the only caller. `/mcp` and `/files/` are outside the JSON API and keep their paths. Any other path under `/api/` keeps the JSON 404 from `noRoute`.

| Method and path | Domain | Request | Response |
|---|---|---|---|
| `GET /api/v1/meta` | as today | | `Meta` with `can_write` |
| `GET /api/v1/tickets`, `GET /api/v1/tickets/{code}`, `GET /api/v1/sprints`, `GET /api/v1/events` | as today | | as today |
| `POST /api/v1/tickets` | `Create` | `{title, type?, priority?, assignee?, points?, sprint?, column?, body?}` | 201, `Ticket` |
| `PATCH /api/v1/tickets/{code}` | `Update` | the changed fields of `{title, type, priority, assignee, due, parent, sprint, points, labels, body}` and `expected_hash` | 200, `Ticket` |
| `POST /api/v1/tickets/{code}/move` | `Move` | `{column, position?}` | 200, `Ticket` |
| `POST /api/v1/tickets/{code}/links` | `Link` | `{kind, target}` | 200, `Ticket` |
| `DELETE /api/v1/tickets/{code}/links` | `Unlink` | `{kind, target}` | 200, `Ticket` |
| `POST /api/v1/tickets/{code}/docs` | `Doc` | `{kind}` | 201 with the new `DocFile`, or 200 with the existing one |
| `DELETE /api/v1/tickets/{code}` | `Archive`, or `Remove` with `?hard=1` | | 200 with the archived `Ticket`, or 204 |

Request bodies are JSON and are decoded strictly: an unknown field or a body over 1 MiB is a 400 with the validation envelope. A field left out of a `PATCH` is left as it is, and an empty string clears `assignee`, `due`, `parent` and `sprint`, as `Edit` already treats them. A `PATCH` without `expected_hash` returns 428 with the hint `send the hash the edit started from`, so the browser never overwrites a ticket it has not read.

Errors use the CLI's envelope and the status of their `fail` kind. A hash conflict returns 409 with the ticket's current `hash` and `content` added to the envelope, as the parent spec's Errors table describes. Each write refreshes the index first, runs under the server's mutex and the repo lock, and the change reaches every open board through the existing `/api/v1/events` stream.

### Creating in a column

`NewTicket` gains `Column`. Empty means the first column, as today; any other value must be a column of the workflow and puts the new ticket at the bottom of that column's lane. `diskette new` gains `--column` so the CLI keeps the same operation, and the MCP `ticket_create` tool gains `column`.

### The write guard

The board has no login, and every write from the browser is made as the serving clone's identity. A write (any method other than `GET` and `HEAD` under `/api/v1/`) is allowed when the request comes from the machine serving the board: from a loopback address, or from the address the server accepted the connection on, which no other device can send from. A request from another address is allowed only when `serve` runs with `--http`, or with `--host` and the new `--allow-writes` flag; otherwise it returns 403 with the hint `restart diskette serve with --allow-writes`. `--allow-writes` without `--host` or `--http` is accepted and changes nothing, since loopback can always write. When other devices can write, the startup warning gains the line `devices on your network can edit tickets as <handle>`.

`Meta` gains `can_write`, computed for the requesting address, and the SPA renders no editing control when it is false. The existing Host and Origin checks run before the guard, unchanged.

### Identity

The browser acts as `meta.me`: it is the reporter of the tickets it creates. With no identity set, a ticket is created without a reporter, as on the CLI. [DEV-0024](../../backlog/DEV-0024/DEV-0024-ticket-default-the-acting-identity-to-the-git-user-then-the-machine.md) makes an identity always resolve.

### The drawer

**Title.** Clicking the title turns it into a text field. Enter or leaving the field saves, Escape restores the old title. An empty title is refused in the field and no request is sent.

**Description.** The body is edited with TipTap, with StarterKit, Table, TaskList, Link and `@tiptap/markdown`, built as a separate chunk that the board preloads once it is idle, so it stays out of the initial JavaScript budget. The rendered body is clickable and reachable with Tab, like the title: a click (anywhere but a link) or Enter turns it into the editor in place, without moving the text, and the body's text stays readable to screen readers while it is focusable. The editor has a toolbar of Lucide icon buttons (bold, italic, strikethrough, inline code, heading 2 and 3, bulleted, numbered and task lists, quote, code block, link with a small address popover, table, divider, undo and redo), each pressed while its format is active at the cursor and named in a plain-language tooltip, and at its right end an icon-only switch between the **Visual** and **Markdown** tabs.

The editor keeps each `<!-- -->` comment, such as a template's guidance under a heading, as a greyed italic placeholder line that can be selected and deleted, and saves it back unchanged; it keeps a template's `<placeholders>` and the `[ ]` of its numbered criteria the same way, so a template body opens in the visual editor. The rendered body in the drawer shows each comment and placeholder with the same look, so a new ticket shows its section guidance before anyone edits it. When the editor opens, it parses the body and serialises it again. When the result differs from the body after trimming trailing whitespace, the editor shows the bar "Some formatting here can't be edited visually" and opens on a **Markdown** tab, a plain textarea of the source; the visual tab stays available with the bar shown. A body the user did not change is never sent. **Save** and **Cancel** are at the bottom right of the editor, Save right-most. Save or Ctrl+Enter saves; Cancel or Escape discards, after a confirm when the text changed. Leaving the editor does not save.

**Fields.** Under the title, the fields are one wrapping row of compact chips, then one quiet meta line, then the description, about three lines for a ticket with only its core fields. Type, Priority, Column and Assignee are always shown as chips (glyph and value, `Unassigned` dim when empty). Points, Sprint, Due, Parent and Labels show as chips only when set; Due is in the danger color when the date is past and the ticket is not resolved. A `+ Add` chip, shown while any optional field is empty, lists the empty ones and opens the chosen field's editor. Every chip is a button whose accessible name and tooltip name the field and value (`Priority: High`); a core chip opens the dropdown of DEV-0004's mockup (the value's glyph in a fixed slot, and in the Assignee menu the chosen person's avatar replaced by the tick); an optional chip opens a small popover with its editor (Points a whole number, Due a date with a clear button, Sprint and Parent menus with `No sprint` and `No parent`, Labels the label editor), and the Parent menu starts with `Open <code>`, which opens the parent ticket. Escape closes a menu or popover, restores an unsaved value and returns focus to the chip. A single-value dropdown (a field chip, a field in the New ticket modal, the sort control) works like a native select while it is closed and focused: Up and Down change its value to the previous or next item without opening, Home and End to the first and last, and Enter, Space or Alt+Down opens its menu. A chip shows each new value at once and saves once the arrows have been still for 600 ms, so a run of presses makes one save and one toast. The meta line reads `<avatar> <reporter> opened this <time> · Updated <time>`, each time relative (`Just now`, `3 hours ago`) with the full date and time as its tooltip. On a read-only board the chips are plain text and the Parent chip stays a link. Each choice sends one request and confirms with a toast in the words of the change, such as `Moved DEV-0016 to review`.

**Optimistic updates.** The drawer and the card show a new value as soon as it is chosen. When the request fails, the old value returns and the toast carries the error message.

**Notices in the description editor.** Inside the description editor, the bar "Some formatting here can't be edited visually" is a white banner flush under the toolbar, across the editor's full width. The changed-on-disk and 409 notices for the description are banners inside the editor, just above the Save and Cancel buttons; while the 409 notice shows, Save and Cancel are disabled and its own choices (Copy mine, Take theirs, Keep mine) are the way forward. The title's notices stay above the title.

**Conflicts.** An edit of the title or the body records the ticket's hash when it starts. When the event stream reports a change to the ticket while the edit is open, a notice above the field reads `DEV-0016 changed on disk` with **Show changes** and **Reload**, and the edit stays open. When a save returns 409, the notice offers **Keep mine** (save again with the current hash), **Take theirs** (discard the edit and show the current content) and **Copy mine** (copy the edit to the clipboard, then reload). A field change from a dropdown or inline control sends the hash the drawer holds at that moment and refetches and retries once on a 409, so changing a priority while an agent edits the body does not stop the user.

### The board

**Page title and address.** Opening `/board/<code>` sets the browser tab's title to the ticket's code (`DEV-0016`), and closing the drawer restores the board's title. The board's filters live in the address as query parameters, one indexed key per chosen value (`/board?type[0]=feature&type[1]=bug&priority[0]=High`), so a filtered board can be reloaded, bookmarked and shared; opening a ticket keeps the query, and changing a filter replaces the history entry.

**Drag and drop.** Cards are dragged with SortableJS, which handles mouse, touch, lane auto-scrolling and the drop animation. Dropping a card in another lane moves it there at the dropped position. Inside a lane, a drop reorders the card only while the board sorts by Manual; under another sort the card can still change lanes, a drop inside its own lane puts it back, and a hint reads `Switch to Manual order to reorder`. The position sent is the card's index in the full, unfiltered lane, worked out from the visible card it was dropped after, so filtered-out cards keep their places.

From the keyboard, with a card focused, Alt+Up and Alt+Down reorder it within its lane under the Manual sort, and Alt+Left and Alt+Right move it to the bottom of the neighbouring lane. Each keyboard move is announced through a live region.

**New ticket.** Each lane has a **New ticket** button fixed at its bottom, outside the scrolling list of cards. It opens a modal at once with the focus on Title, followed by Type, Priority, Assignee, Points and Sprint, all reachable with Tab. Enter creates the ticket and Escape closes the modal. The ticket is created in that lane, at its bottom, with its type's template body, and opens in the drawer.

### Links, documents and deletion

**Links.** The drawer's Links section gains **Add link**: a kind (blocks, relates to, duplicates), then a ticket found by code or title through the same search as the command palette. Each link has a remove button that unlinks it.

**Documents.** **Add document** opens a modal that lists the document kinds other tickets in the project use and this ticket lacks, with spec and plan always offered, and a field for a new kind (one lowercase word). Arrow keys and Enter pick a kind. The new document is created with its heading, the way `diskette doc` creates it, and appears as a section of the drawer.

Every dialog and confirm right-aligns its buttons with the main action right-most and the safe choice to its left.

**Archive and delete.** A menu in the drawer's header holds **Archive**, which asks for a confirm, and **Delete permanently**, whose confirm requires typing the ticket's code because it removes the ticket's folder.

### Mockups first

Every element above is first built as a clickable static mockup in this ticket's `progress/mockup/` folder, starting from DEV-0004's mockup so it matches the board, with TipTap loaded from a CDN so the editor can be tried. The mockup covers the field dropdowns, the inline title, the description editor with its fidelity bar and Markdown tab, drag and drop, the lane's New ticket button and modal, Add link, the Add document modal, the header menu and both confirms, the changed-on-disk and 409 notices, and the read-only board. The Vue implementation of a UI element starts once the user has reviewed and approved its mockup. The server work does not wait on it.

### Packages

- `domain`: `Column` on `NewTicket`.
- `api`: `can_write` on `Meta`, and `hash` and `content` on the conflict error.
- `httpserver`: the `/api/v1` routes, strict request decoding, the write guard with the requesting address, and the 409 and 428 bodies.
- `cli`: `--column` on `new`, `--allow-writes` on `serve`, and the network warning's extra line.
- `mcpserver`: `column` on `ticket_create`.
- `web`: the versioned client, the optimistic ticket store, the field controls, the TipTap editor chunk with its preload and fidelity check, SortableJS on the lanes, the New ticket and Add document modals, Add link, the header menu and confirms, and the conflict notices.

## Testing

Go tests run against real temp directories and real SQLite, with no mocks. `httpserver` tests cover each write route's success and its error statuses (400, 403, 404, 409 with the current content, 428), the guard (a loopback write allowed, a remote write refused, a remote write allowed with the flag) and `can_write` in `Meta`. The contract test that compares the CLI's `--json`, MCP and HTTP gains the HTTP writes. A testscript covers `diskette new --column`.

Vitest is added to `web/` for two pure modules: the position a drop sends under filters, and the editor's fidelity check against bodies from this repo. The rest of the UI is proven in the browser.

## Out of scope

- Writing, replying to, editing and deleting comments: [DEV-0035](../../backlog/DEV-0035/DEV-0035-ticket-write-reply-to-edit-and-delete-comments-from-the-web-board.md). Comments stay read-only on the board.
- Editing a document's content in the browser.
- A ticket's change history: [DEV-0034](../../backlog/DEV-0034/DEV-0034-ticket-record-each-ticket-s-history-and-show-it-in-a-history-tab.md).
- Sprint planning, starting or completing a sprint from the browser: [DEV-0017](../../backlog/DEV-0017/DEV-0017-ticket-web-board-planning-backlog-sprint-planning-burndown-velocity.md).
- A login or per-person identity in the browser.

## Acceptance Criteria

1. Every JSON route is served under `/api/v1/`, the SPA uses only those, and an unversioned `/api/...` path returns the JSON 404.
2. A ticket can be created in any lane, edited (every field and the body), moved within and across lanes, linked, unlinked, given a document, archived and deleted from the board, and each produces the same file change as the matching CLI command.
3. A save that sends an old hash returns 409 with the current hash and content, the drawer offers Keep mine, Take theirs and Copy mine, and a `PATCH` without a hash returns 428.
4. A body the visual editor cannot reproduce is flagged and opened as markdown, and no save changes text the user did not edit.
5. Writes from another device are refused with 403 and the board shows no editing control there, unless `serve` runs with `--http` or `--allow-writes`; loopback can always write.
6. Drag and drop and the keyboard moves put the card at the position shown, filtered-out cards keep their places, and every editing control can be reached and operated from the keyboard.
7. The editing UI matches mockups the user approved before it was built.
8. `gofmt`, `go vet`, `go test`, the web lint, the Vitest suite and the build with its initial JavaScript budget pass, and the editor chunk is outside the initial JavaScript.

## Verification Plan

**VP-1: Versioned API (AC 1)**
- Preconditions: a built binary serving this repo on loopback.
- Expectations: the reads answer under `/api/v1/` and the SPA's requests all use it.
- Verified when: `curl` of `/api/v1/meta`, `/api/v1/tickets` and `/api/v1/sprints` returns 200 JSON, `curl /api/tickets` returns the JSON 404, and the browser's network log shows no request to an unversioned `/api/` path.

**VP-2: Ticket operations from the board (AC 2)**
- Preconditions: a scratch copy of a repo with a two-person team, served on loopback, everything committed.
- Expectations: each operation done in the browser changes the files the same way the CLI does.
- Verified when: after creating a ticket in the second lane, editing each field and the body, moving a card across lanes and within one, linking and unlinking, adding a document, archiving and hard deleting, `git status` and `git diff` show the expected file change after each step and `diskette list` agrees with the board.

**VP-3: Conflicts (AC 3)**
- Preconditions: the same repo with a ticket open in the drawer and its body in edit.
- Expectations: a change on disk is announced, and a stale save is refused with the current content.
- Verified when: `diskette edit CODE --priority High` from a terminal shows the changed-on-disk notice; saving the body then returns 409 and offers the three choices; Keep mine writes the edit over the new hash with the new priority kept; and `curl -X PATCH` without `expected_hash` returns 428.

**VP-4: Editor fidelity (AC 4)**
- Preconditions: tickets whose bodies hold a type's template with its `<!-- -->` hints, a task list, an unpadded table, and one plain body.
- Expectations: the template body, the task list and the plain body open visually, the template's hints shown as greyed placeholder lines; only the table body opens on the Markdown tab with the bar.
- Verified when: opening and leaving each body without typing leaves `git status` clean, an edit of one word in the plain body shows a one-line diff, and a new ticket's drawer shows its template hints as hint lines before it is edited.

**VP-5: Write guard (AC 5)**
- Preconditions: the binary served once with `--host <LAN address>`, once with `--host <LAN address> --allow-writes` and once with `--http`.
- Expectations: a remote write is refused only in the first case.
- Verified when: a `POST` from another address returns 403 with the hint in the first case and 201 in the others, `/api/v1/meta` reports `can_write` false and true accordingly, and the board opened from the other device shows no New ticket button in the first case.

**VP-6: Moves and keyboard (AC 6)**
- Preconditions: a lane of five tickets under the Manual sort, with a type filter hiding two of them.
- Expectations: drops and keyboard moves put the card where it is shown, and hidden cards keep their places.
- Verified when: after dropping a card between two visible cards and clearing the filter, the lane's order in the browser equals the `order` values in the ticket files; Alt+arrows reorder and change lanes with an announcement; and Tab reaches every control from the New ticket button through the drawer's header menu.

**VP-7: Mockups (AC 7)**
- Preconditions: the mockup in `progress/mockup/` and the built board.
- Expectations: the built controls follow the approved mockup.
- Verified when: the user's approval of the mockup is recorded in the plan before the UI phase starts, and the built drawer, lane button and modals are compared with the mockup at 1440 and 390 pixels wide.

**VP-8: Checks (AC 8)**
- Preconditions: the branch checked out.
- Expectations: the local checks the `ci` workflow runs, and the web checks.
- Verified when: `gofmt -l .` prints nothing; `go vet ./...`, `go test -count=1 ./...`, `npm --prefix web run lint`, the Vitest run and `npm --prefix web run build` exit 0; and the build reports the initial JavaScript under its budget with the editor in its own chunk.
