---
title: Rename a wiki page and rewrite its links
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, wiki]
points: 8
parent: DEV-0005
created: 2026-11-26T19:24:14+08:00
updated: 2026-12-31T13:24:57+08:00
rank: 180224
sprint: SPRINT-0013
resolved: 2026-12-31T13:24:57+08:00
---

### Goal

**As a wiki author**, _I want to rename or move a page and have every link to it follow_, **so that** _I can fix a bad name or reorganise the wiki without breaking the pages and tickets that link to it_.

### Need / Pain / Gain

Today a page can only be removed and made again, which loses its git history and every link to it. The code to rewrite links after files move exists: `Service.rewriteLinks` in `internal/domain/service.go` takes an `mdlink.Moves` map and calls `mdlink.RewriteFiles` (`internal/mdlink/mdlink.go`), which rewrites relative Markdown links in the files that link into the moved path and in the moved files. It does not know `[[...]]`. The spec asks for "rename (rewriting links to the page)".

### Business Value

Names and folders can change as the wiki grows, with no broken links and a continuous history (`git log --follow` follows a rename).

### Acceptance Criteria

1. [x] **Given** a writer, **when** they choose Rename on `work/onboarding` and enter `team/onboarding`, **then** the file moves to `docs/wiki/team/onboarding.md`, with folders made as needed and an emptied folder removed.
2. [x] Every relative Markdown link to the page, in pages and tickets under the link roots, is rewritten to the new path, and the moved page's own relative links are rewritten for its new folder.
3. [x] A `[[...]]` link to the page by name is rewritten only when the name changes: renaming `onboarding` to `welcome` turns `[[onboarding]]` into `[[welcome]]`, `[[onboarding|the intro]]` into `[[welcome|the intro]]` and `[[onboarding#Setup]]` into `[[welcome#Setup]]`. Moving a page to another folder with the same name leaves `[[onboarding]]` unchanged, because the name still resolves.
4. [x] A link inside a fenced code block or a code span is left as written.
5. [x] Renaming onto an existing page, onto a reserved name, or renaming `home`, `sidebar` or `footer` is refused with a message that names the reason.
6. [x] The result lists the files whose links were rewritten, and any file that could not be rewritten is reported and left unchanged, as `rewriteLinks` already warns.
7. [x] After a rename the rewritten files show as modified in `git status`, and `git log --follow` on the new path reaches the old commits.
8. [x] The CLI `diskette wiki rename FROM TO` and the API `POST /api/v1/wiki/rename` do the same, and MCP offers `wiki_rename`.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

F2 renames the open page: a new row in the "On a wiki page" group of `useShortcutTable.js` with `write: true`, and its row in the Keyboard shortcuts modal. F2 is the key file managers use for rename, no browser reserves it for a page, and the board uses no function key. Rename is also in the page's More actions menu and the tree's context menu.

#### Context menu entry

The wiki tree rows' menu gains Rename (pencil-line icon) below Edit, and the page header's More actions menu gains the same entry. Menu or Shift+F10 opens the row's menu.

#### Keyboard navigation

Rename opens a Modal with the current path selected in the name field. Enter renames, Escape closes. After a rename, focus goes to the renamed page's heading, and the tree keeps its focus on the moved row. A refusal keeps focus in the field.

#### Accessibility

The field and its error follow the New page modal. After a rename an `useAnnounce` message says "Renamed to team/onboarding, 4 links updated". The tree row's accessible name follows the new title. Contrast and motion are unchanged.

#### Components and styling

Reuses `Modal`, `TextField`, `Button`, `DropMenu`, `Banner` and the New page modal's name rules (a shared `useWikiPageName` composable pulled out of DEV-0194's code, so the two modals validate the same way). New: `WikiRenameModal.vue`. In Go: a rename in `internal/domain/wiki.go` that moves the file, builds an `mdlink.Moves`, and calls the rewrite for both link forms, which adds a wikilink rewrite to `internal/wikilink`. The user approves a static mockup of the modal with an error and with the count line before the UI is built, at 1440 px and 390 px, both themes.

#### Responsive layout

The modal is a bottom sheet at 390 px, as the other modals are. No sideways scroll.

#### Read-only board

A viewer without write access sees no Rename and F2 does nothing. The server refuses `POST /api/v1/wiki/rename` with 403.

#### Empty, loading and error states

The modal's button shows a busy state while the rename and rewrite run. Toast: "Renamed work/onboarding to team/onboarding, 4 links updated". Errors: "Page name is required", "Page already exists", "Home, sidebar and footer cannot be renamed", "Page not found" if it was deleted meanwhile. A partial failure shows a warning toast "Renamed, but 1 file could not be updated: docs/dev/..." and lists the file in the modal's result.

#### Live updates

The open page, the tree and any red or normal links update through the page events. A reader on the old URL sees "This page was moved to team/onboarding" with a link, instead of "deleted" (the event includes the new path). A page open for editing when it is renamed shows the changed-on-disk notice, and the save is refused as a conflict, so the edit is never written to a path that no longer exists.

#### CLI, MCP and API parity

All three ship here.

- CLI: `diskette wiki rename FROM TO` prints each rewritten file.
- API: `POST /api/v1/wiki/rename` with `{from, to}`, returning the new page and the rewritten files.
- MCP: `wiki_rename`. An agent can rename (it only moves a file and rewrites links, and git holds the original), unlike delete.

#### Bulk operations

N/A: renaming applies to one page. Moving a whole folder is out of scope below.

#### Documentation

`--help` for `wiki rename`, the F2 row in the Keyboard shortcuts modal, and the linking page in the wiki (which says a rename rewrites links).

### Out of Scope

- Renaming or moving a folder.
- Rewriting `[[...]]` and Markdown links after a rename done outside Diskette.
- Path-form `[[folder/name]]` links, which are left alone.
- Undo.

### Additional information

- Source: DEV-0005; DEV-0001 spec "Wiki" ("rename (rewriting links to the page)").
- Where: `internal/domain/service.go` (`rewriteLinks`), `internal/mdlink/mdlink.go` (`Moves`, `RewriteFiles`, `Sources`), `internal/domain/move.go` (`s.rewriteLinks(mdlink.Moves{...})` at the ticket move, the pattern for a move that rewrites links), `internal/wikilink`.
- Design: mockup needed.
- Related: DEV-0195.
- Open questions: none.
- Checked against the code on 2026-12-28:
  - `Service.rewriteLinks` and `mdlink.RewriteFiles` are as described.
  - The page menu is `WikiPageMenu.vue`, with its items in `useWikiPageMenu.js`.
  - The first load of the board has about 4 KB left of its 155 KB budget, so new code is loaded with the wiki page or when it is used.
