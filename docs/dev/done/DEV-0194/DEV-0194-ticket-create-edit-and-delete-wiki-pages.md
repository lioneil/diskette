---
title: Create, edit and delete wiki pages
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, wiki]
points: 13
parent: DEV-0005
created: 2026-11-26T19:24:14+08:00
updated: 2026-12-30T13:31:52+08:00
links: {blocks: [DEV-0195]}
rank: 178176
sprint: SPRINT-0013
resolved: 2026-12-30T13:31:52+08:00
---

### Goal

**As a teammate who can write to the board**, _I want to create, edit and delete wiki pages in the browser, the CLI and through MCP_, **so that** _the wiki stays current without opening a text editor, and an agent can write notes as it works_.

### Need / Pain / Gain

Pages can be read (DEV-0192 and DEV-0193) but only an editor changes them. The board already has the pieces for editing Markdown: `BodyEditor.vue` with `useBodyEditor` (a TipTap editor with a formatting toolbar, Ctrl+Enter to save, Escape to discard), `useEditSession` (one save in flight, hash-checked), `ConflictNotice.vue` and `ConfirmDialog.vue`. They serve a ticket's description today. On the server, `WriteDoc` in `internal/domain/docs.go` is the model for a hash-checked write that creates a file when no hash is sent and refuses a stale one. Documents added from the board have no write route at all: `addDocument` in `web/src/api/tickets.js` only creates an empty one.

### Business Value

The wiki is editable by everyone and everything that edits tickets, with the same safety: a stale write is refused with a conflict, never overwritten. That is the second half of AC 5's "wiki supports editing", and the base DEV-0196 and DEV-0195 build on.

### Acceptance Criteria

1. [x] **Given** a writer on a wiki page, **when** they press E or choose Edit, **then** the page's Markdown opens in the same editor the ticket description uses, Ctrl+Enter or Save writes the file, and Escape or Cancel discards the edit.
2. [x] **Given** a writer, **when** they choose New page and enter a name such as `work/onboarding`, **then** the file `docs/wiki/work/onboarding.md` is created (folders are made as needed) with `# Onboarding` as its content, and the editor opens on it.
3. [x] A page name is required, may hold letters, digits, spaces, hyphens, underscores and `/` between folders, may not start a segment with a dot or contain `\ : * ? " < > |`, and may not duplicate an existing page ignoring case. Each refusal shows its own message in the field.
4. [x] **Given** a page deleted in the browser, **when** the writer confirms, **then** the file is removed, the page list updates, and the toast says "Deleted work/onboarding". `home`, `sidebar` and `footer` can be edited and created but not deleted.
5. [x] **Given** a page changed on disk while it is open for editing, **when** the writer saves, **then** the server refuses with a conflict carrying the current hash and content, and `ConflictNotice` offers Keep mine, Take theirs and Copy my edit.
6. [x] `diskette wiki write PAGE` (content from `--file` or standard input, `--expected-hash` to replace) and `diskette wiki delete PAGE` (asks to confirm, or `--yes`) change the same files, and `wiki_write` over MCP writes a page.
7. [x] Writing the same content again changes no file and sends no event. Every write ends the file with one newline and is atomic (`store.Write`).
8. [x] MCP cannot delete a page, as it cannot hard-delete a ticket.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

On a wiki page, E edits and N creates a page: a new group "On a wiki page" in `web/src/composables/useShortcutTable.js` with `write: true` on both rows, so a read-only board leaves them out of the Keyboard shortcuts modal. Neither plain key is browser-reserved. The drawer's E (scope `drawer`) is a different scope, so the keys do not clash. Ctrl+Enter and Escape in the editor are the editor's existing keys.

#### Context menu entry

The wiki tree rows' menu (created by DEV-0193 with Copy link and Copy file path) gains Edit (pencil icon) above Copy link, and Delete (trash icon, danger style) as the last item after a divider. Menu or Shift+F10 opens it on the focused row. The page header's More actions menu holds the same entries.

#### Keyboard navigation

Edit moves focus into the editor, as the ticket description's E does. Save and Cancel return focus to the page's heading, and a failed save keeps it in the editor. New page opens a Modal with the name field focused; Enter creates, Escape closes and returns focus to the button that opened it. Delete opens `ConfirmDialog` with Cancel focused; after a confirm, focus goes to the wiki home's heading.

#### Accessibility

The editor keeps `BodyEditor.vue`'s names ("Description editor" becomes "Page editor" through a prop), its toolbar role and its live save announcements through `useAnnounce`. The name field has a visible label, an `aria-describedby` hint and `aria-invalid` with the message. Delete's dialog names the page. Contrast in both themes uses existing tokens, and no new motion is added.

#### Components and styling

Reuses `BodyEditor`, `ConflictNotice`, `ConfirmDialog`, `Modal` with `ModalHeader`, `ModalBody` and `ModalFooter`, `TextField`, `Button`, `Banner`, `Toaster` and `DropMenu`. New: `WikiNewPageModal.vue`, and `useWikiEdit`, which runs `useEditSession` for a page. `BodyEditor` stays one component and takes the label and a toolbar profile through props, so no second editor is built. Buttons in the modal follow the dialog rule: right-aligned, main action right-most. The user approves a static mockup before the UI is built: the page in edit mode, the New page modal with an error, the delete confirm, the conflict notice, 1440 px and 390 px, both themes.

#### Responsive layout

At 1440 px the editor fills the page's column. At 390 px the toolbar scrolls inside its own row, the modal becomes a bottom sheet as other modals do, and Save and Cancel stay in a bar that does not cover the text. No sideways page scroll.

#### Read-only board

A viewer without write access (`can_write` false) sees no Edit, New page or Delete, and the E and N keys do nothing. The server refuses `PUT` and `DELETE` on `/api/v1/wiki/pages/...` with 403, as it does for every ticket write (`server.go`, the check that returns "only the machine serving this board can change its tickets"). That message is widened to "its tickets and wiki pages".

#### Empty, loading and error states

A new page opens with its heading only. Saving shows "Saved" for a moment in the editor's status. Toasts: "Created work/onboarding", "Deleted work/onboarding", "Page already exists" as an error toast when two writers race. Errors: "Page name is required", "Page name has a character that is not allowed: ?", "Page already exists", "Home, sidebar and footer cannot be deleted", and the conflict notice's "This page changed on disk". A failed save keeps the edit and shows the board's error banner with Retry.

#### Live updates

A page edited in another browser, the CLI or an agent while it is open for reading updates in place. While it is open for editing, the changed-on-disk notice appears (`ConflictNotice` in its `changed` state) and the save sends the hash the edit began from, so a concurrent change returns 409 and never overwrites. A page created or deleted elsewhere appears in or leaves the tree.

#### CLI, MCP and API parity

All three ship here.

- CLI: `diskette wiki write PAGE [--file F] [--expected-hash H]` and `diskette wiki delete PAGE [--yes]`.
- API: `PUT /api/v1/wiki/pages/{path...}` with `{content, expected_hash}` (no hash creates and returns 409 when the page exists; a hash replaces) and `DELETE /api/v1/wiki/pages/{path...}`.
- MCP: `wiki_write` (create or replace, with `expected_hash` as `doc_write` takes it). No delete tool.
- Domain: `WritePage` and `DeletePage` in `internal/domain/wiki.go`, taking the project lock through `s.mutate` as `WriteDoc` does, and returning the page's new hash.

#### Bulk operations

N/A: pages are created and edited one at a time, and a selection makes no sense for an editor. Deleting several pages is out of scope below.

#### Documentation

`--help` for `wiki write` and `wiki delete`, the two shortcut rows, and a README line (DEV-0084). The MCP instruction text names `wiki_write` and says it cannot delete.

### Out of Scope

- Renaming or moving a page (DEV-0196).
- Deleting a folder or several pages at once.
- Uploading images into the wiki.
- Page templates.
- Resolving `[[links]]` while typing.
- Marking a folder read-only, such as an installed copy of a guide in `docs/wiki/coding/`.

### Additional information

- Source: DEV-0005; DEV-0001 spec "Wiki" ("create, edit, rename ... and delete in the browser"), "Concurrency" (content-hash checks on writes) and "Interfaces" (`wiki_write`).
- Where: `internal/domain/wiki.go`, `internal/httpserver/writes.go` (the pattern is `doc` and `edit`), `internal/mcpserver/tools.go` (`docWrite`), `web/src/components/ticket/BodyEditor.vue`, `web/src/composables/useEditSession.js`, `web/src/composables/useBodyEditor.js`, `web/src/api/wiki.js`.
- Design: mockup needed, as above.
- A page that is not valid UTF-8 reads with its invalid bytes replaced, while its hash is of the original bytes, so a write that sends the hash back would lose them. `WritePage` refuses to replace such a page.
- Related: DEV-0035 (writing comments from the board, which also adds an editor use), DEV-0016 (board edits tickets).
- Open questions: none. The editor's Markdown fidelity is a risk: `useBodyEditor` is built for ticket bodies, and a page with tables, task lists or HTML must survive a round trip without rewriting. The ticket's first task proves it on every page in `docs/wiki/` before the UI is built.
- Checked against the code on 2026-12-28:
  - DEV-0035 moved the editor out of `BodyEditor.vue` into `MarkdownEditor.vue`, which takes its name as `ariaLabel`. A page uses `MarkdownEditor` directly, and `BodyEditor` stays the ticket's own. No toolbar profile is needed.
  - The editor has a Markdown tab, and `isMarkdownNeeded` in `useMarkdownEditor.js` already tells when a text has to open there. The round trip test covers both tabs.
  - Images are off for a page, because `MarkdownEditor` loads a source as written when it gets no `images`.
  - DEV-0295 changes how the description editor opens (an Edit button and `E`). A page opens its editor the same way.
  - The guide in `docs/wiki/guide/` documents commands and keys now, in place of the README.
  - The first load of the board has about 4 KB left of its 155 KB budget, so new code is loaded with the wiki page or when it is used.
