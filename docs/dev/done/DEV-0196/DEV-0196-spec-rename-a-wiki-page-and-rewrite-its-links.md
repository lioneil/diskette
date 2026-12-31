# Rename a wiki page and rewrite its links

A writer renames or moves a wiki page from the board, the command line or MCP. The relative Markdown links that point at the page follow it, and `[[...]]` links follow a change of name. Anything that could not be updated, and every link that now opens another page, is listed.

## Decisions

The user approved no mockup and asked for the look to follow the wiki mockups already approved. The first five decisions were made that way.

- **The dialog is the New page dialog's twin.** Title "Rename page", one field "Name" with the full path selected, the hint "Use / for folders, such as work/onboarding", and the buttons Cancel and Rename. It shares the New page name rules. A second field for the folder was rejected, as it was for New page.
- **The menus keep their order and gain one entry.** A tree row offers Edit, Rename, Copy link, Copy file path, a divider and Delete. The page's three dots offer Copy link, Copy file path, a divider, Edit sidebar, Edit footer, a divider, Rename page and Delete page. Rename is left out for `home`, `sidebar` and `footer`. F2 renames the open page.
- **A reader on the old address sees "This page was moved to team/onboarding"** with a link, when the running board made the move: from the browser, or through the board's own MCP endpoint. After a reload, and after a rename from the command line or `diskette mcp`, the address is an ordinary missing or deleted page. Keeping a record of old names on disk was rejected.
- **A page being edited in the same browser is asked about first,** as Delete does. Another browser's editor shows the existing deleted notice, and only a choice made there writes to the old path again.
- **A change of letter case alone works,** on disks that ignore case too.
- **A `[[...]]` link is rewritten only when the page's name changes,** as the ticket asks. A link that resolves to another page after the rename is listed and left as the rules resolve it. Rewriting it as a Markdown link was rejected, because it changes the form the writer chose.
- **A symlinked page is not renamed,** and neither is a page that another page is a symlink to. Moving a link would change what it points at.
- **The result stays in the dialog only when something needs attention.** A clean rename closes the dialog and shows a toast.
- **The toast is the announcement.** The toaster is already a live region, so a second announcement of the same words was rejected.
- **The page's heading follows the name when it is the old name in words.** The board shows the heading in the page and in the tree, so a rename that kept `# Onboarding` looked as if nothing had happened. A heading with other words was written on purpose, so it stays and the dialog says so. The user approved this on 2026-12-31.

## User Stories

**US-1. As a wiki author**, _I want to rename or move a page_, **so that** _I can fix a bad name or reorganize the wiki_. Where: this ticket.

**US-2. As a wiki author**, _I want every link to the page to follow_, **so that** _no page or ticket breaks_. Where: this ticket.

**US-3. As a wiki author**, _I want to be told what did not follow_, **so that** _I can fix it by hand_. Where: this ticket.

**US-4. As a reader on the old address**, _I want to be sent to the new one_, **so that** _I keep reading_. Where: this ticket.

**US-5. As a developer or an AI agent**, _I want to rename a page without the browser_, **so that** _scripts keep the wiki in order_. Where: this ticket.

**US-6. As a viewer without write access**, _I want the wiki to read as before_, **so that** _nothing offers me a change the server refuses_. Where: this ticket.

**US-7. As a wiki author**, _I want to move a whole folder_, **so that** _I reorganize many pages at once_. Where: N/A: out of scope in the ticket.

## Acceptance Criteria

### Moving the file

- AC-1: When a writer renames `work/onboarding` to `team/onboarding`, the server shall move the file to `docs/wiki/team/onboarding.md`, making any missing folder. (US-1)
- AC-2: When a rename empties a folder, the server shall remove it, and each folder above it that is then empty, up to `docs/wiki`. (US-1)
- AC-3: When the new name differs from the old only in letter case, the server shall give the file, and a folder that holds only that page, the new spelling. (US-1)
- AC-4: When a folder of the new name exists with other letter case and holds other files, the server shall use the folder that exists, as New page does, and the answer shall name the page's real path. (US-1)

### Refusals

- AC-5: If the new name belongs to another page, ignoring case, then the server shall refuse with "Page already exists" and write nothing. (US-1)
- AC-6: If `home`, `sidebar` or `footer` is renamed, then the server shall refuse with "Home, sidebar and footer cannot be renamed". (US-1)
- AC-7: If the new name is `home`, `sidebar` or `footer` in any letter case, then the server shall refuse with "The names home, sidebar and footer are reserved". (US-1)
- AC-8: If the new name breaks a rule for new page names, then the server shall refuse with the message New page shows for it. (US-1)
- AC-9: If the new name, with the spelling of AC-4, is the old name, then the server shall refuse with "The new name is the same as the old one". (US-1)
- AC-10: If the page is gone, then the server shall refuse with "Page not found: work/onboarding". (US-1)
- AC-11: If the page is a symlink, then the server shall refuse with "A symlinked page cannot be renamed". (US-1)
- AC-12: If another page is a symlink to the page, then the server shall refuse with "Page alias is a symlink to work/onboarding, so it cannot be renamed", with the two paths. (US-1)
- AC-43: If the page's file cannot be moved for lack of permission, then the server shall refuse with "The page cannot be moved: permission denied" and write nothing. (US-1)

### Heading

- AC-44: When the page's name changes and its heading is the old file name in words, ignoring case and with hyphens, underscores and spaces treated alike, the server shall replace the heading with the new file name in words and a capital first letter, as New page writes it. (US-1)
- AC-45: When the heading has other words, the page has no heading written with `#`, the old and new names give the same heading, the new name is `README`, or another heading of the page has the anchor of the old or the new heading, the server shall leave the heading as written. (US-1)
- AC-46: While the page's title is not its file name in words, the dialog's hint shall end with `The title "Getting started" will not change.`, with the page's title. The other cases of AC-45 are not announced. (US-1)

### Links

- AC-13: When a page is renamed, the server shall rewrite every relative Markdown link to it in the pages and in the files under the tickets folder, keeping each anchor and title, with images and reference definitions such as `[intro]: onboarding.md` included. (US-2)
- AC-14: When a page moves to another folder, the server shall rewrite the page's own relative links for that folder. (US-2)
- AC-15: When a rewritten target holds a space, the server shall write it so that it stays a link: between `<` and `>`, or with `%20` where the old target was percent-encoded. (US-2)
- AC-16: When the page's name changes, the server shall replace the name in every `[[...]]` that resolved to the page, keeping the label, the heading and any `\|`. (US-2)
- AC-17: When only the folder or the letter case changes, the server shall leave every `[[...]]` as written. (US-2)
- AC-18: The server shall leave links inside a fenced code block, a code span and an HTML comment as written. (US-2)
- AC-19: When a `[[...]]` that found a page before the rename would find another page or a ticket after it, the server shall list the file, the link and what it now opens. (US-3)
- AC-20: If a file cannot be read, cannot be written or changed while the rename ran, or a folder cannot be read, then the server shall leave it as it was and list it with the reason in plain words, such as "permission denied", and rename the page. A symlink under the tickets folder that pointed at the page is listed too. As with every write in diskette, the folder's permissions decide whether a file can be written: a file marked read-only in a writable folder is rewritten and keeps its mode. (US-3)
- AC-21: The result shall name each file whose links were rewritten and the number of links rewritten. (US-3)
- AC-22: After a rename and a commit of it, `git log --follow` on the new path shall reach the page's earlier commits. (US-1)
- AC-23: After a rename, each rewritten file that Git tracks shall show as modified in `git status`. (US-2)

### Board

- AC-24: When a writer chooses Rename on a tree row, Rename page on a page, or presses F2 on a wiki page, the board shall open the dialog with the full path selected. (US-1)
- AC-25: While the name is checked and refused, the field shall show the message and keep the focus. If the dialog was closed before the refusal arrived, then a warning toast shall show the message. (US-1)
- AC-26: While the rename runs, the Rename button shall show a busy state and send nothing twice. (US-1)
- AC-27: When a rename leaves nothing to report, the board shall close the dialog and show the toast "Renamed work/onboarding to team/onboarding, 4 links updated", with "1 link updated" for one and no count for none. (US-1)
- AC-28: When a file could not be updated or a link now opens another page, the board shall show a warning toast and keep the dialog open with the title "Page renamed", the lists, each file with its reason, and a Close button. (US-3)
- AC-29: When the renamed page was the open one, the board shall show it at its new address with the focus on its heading, without adding a history entry. (US-1)
- AC-30: When another page is renamed from the tree, the board shall stay on the open page and focus the renamed page's row. (US-1)
- AC-31: While the page being renamed has a changed edit in this browser, the board shall ask before it opens the dialog. (US-1)
- AC-32: When the dialog is closed by Escape or Cancel, the board shall return the focus to what opened it. (US-1)
- AC-33: When the board renames a page that is open in another browser, that browser shall show "This page was moved to team/onboarding" with a button "Open team/onboarding" and "Back to the wiki home". (US-4)
- AC-34: While another browser edits the page, when it is renamed, the editor shall show "This page was deleted on disk" and keep the text. (US-4)
- AC-35: When a page is renamed, every open board shall update its tree, its open page and its links within 2 seconds. (US-1, US-2)
- AC-36: The Keyboard shortcuts dialog shall list "F2, Rename page" under "On a wiki page". (US-1)
- AC-37: While the viewer has no write access, the wiki shall show no Rename item and F2 shall do nothing. (US-6)
- AC-38: If a client without write access sends a rename, then the server shall answer 403. (US-6)
- AC-39: At 390 px the dialog shall be a bottom sheet and the page shall not scroll sideways. (US-1)

### Command line and MCP

- AC-40: When `diskette wiki rename FROM TO` runs, diskette shall rename the page, print each rewritten file and warn on stderr for each entry of AC-19 and AC-20. (US-5)
- AC-41: When a client sends `POST /api/v1/wiki/rename` with `{from, to}`, the server shall answer 200 with the new page and the lists. (US-5)
- AC-42: When an agent calls `wiki_rename`, the MCP server shall answer as the API does. (US-5)

## Design

### The domain

`RenamePage(from, to)` takes the project lock through `s.mutate`. Every check, AC-5 to AC-12, comes before anything changes. It then computes the new text of every file in memory, moves the page, writes the changed files and removes the emptied folders.

The files are the Markdown files under the tickets folder and the pages of the wiki, the sidebar and footer included. A Markdown file outside these two roots, such as the project's `README.md`, is not rewritten. Neither is a link whose path goes through a symlinked folder of the wiki.

Each file is written once, with both kinds of link rewritten, and only if it still holds the bytes that were read. Ticket files keep their `updated` time, and their history records the change as it does for a ticket move.

### When a step fails

| Step that fails | What is left |
|---|---|
| A check | Nothing changed |
| Making the folder or moving the file | The page at its old path, and no new folder |
| Writing one file | The page moved, that file unchanged and listed, the others written |
| The process stops between the move and the last write | The page moved and some links old. Renaming it back repairs the links that were not yet rewritten |

### `[[...]]` links

A link is judged twice with the same resolver: before, from the file's old folder and the old list of pages, and after, from its new folder and the new list. A name is changed when the key of the file name changes, so `release notes` to `release-notes` changes none.

A rename can therefore change what an unchanged link opens, in two ways. A moved page is nearer to or farther from the pages that link by name. A page renamed to a name another page has can win or lose the tie. Both are listed under AC-19, the moved page's own links included. A missing link that finds the page afterwards is not listed.

### The heading

The heading is the title the board shows: the first `#` heading outside front matter, code and comments. It is written with the page's own links, in one write, and does not count as a rewritten link. A link to the old heading's anchor opens the top of the page, where the heading is, so it is left as written. A section named like the old or the new heading would trade anchors with it, and links to the section would open the wrong place, so such a page keeps its heading.

### API, command line and MCP

The answer is `{from, page, links, updated, failed, retargeted}`. `failed` holds `{path, error}` and `retargeted` holds `{path, link, opens}`, where `link` is the source as written and `opens` is a page path or a ticket code. All three lists are present when empty.

`POST /api/v1/wiki/rename` is a write, so the existing guard answers 403 without write access. A refusal is 422, a page that is not found 404 and a taken name 409.

`wiki_rename` takes `from` and `to`. An agent may rename, since the old text stays in Git.

### The board

`useWikiRename` holds the dialog's state and `WikiRenameModal` draws it, both loaded with the wiki page. The name is checked with the New page rules against every other page, and the server checks again. A 404 shows "Page not found" in the field, and any other refusal shows the server's message there.

A removed event for a moved page names the new path, and the reader's view turns to the moved message.

### Git

Diskette moves the file and stages nothing. Until the move is staged, Git shows the old path as deleted and the new one as untracked. `git log --follow` reaches the old commits once the move is committed. A short page may be too changed, by its heading and its own links, for Git to pair the two files.

On a disk that ignores case, Git does not see a change of letter case made outside `git mv`.

### Documentation

`--help` for `wiki rename`, the F2 row, the MCP guide, the commands page, the README's `wiki` row and `docs/wiki/guide/linking.md`, which gains a paragraph on renaming.

### Tests

Go tests cover what writes and moves files: the rewrite of both link forms with what is left alone, the refusals that must change nothing, a change of letter case, and a target with a space. The list of MCP tools gains `wiki_rename`. The board gets no new test.

## Verification Plan

### VP-1: Files and links (covers AC-1, AC-2, AC-13 to AC-18, AC-21, AC-22, AC-23)

- **Preconditions:** a scratch project under Git with pages in several folders, tickets that link to them, names with spaces and every link form, also inside code.
- **Expectations:** only the links that pointed at the page change, and only in their target or name.
- **Verified when:** the diff shows nothing else, `diskette check` reports no broken link, the emptied folder is gone and `git log --follow` reaches the first commit after a commit.

### VP-2: Refusals and partial results (covers AC-4 to AC-12, AC-19, AC-20, AC-43)

- **Preconditions:** the same project with a symlinked page, a page linked to by a symlink, a read-only folder and two pages of one name.
- **Expectations:** a refusal changes nothing and a partial result names what is left.
- **Verified when:** each refusal leaves `git status` empty, the read-only folder's file is listed and unchanged, and each retargeted link is listed with what it opens.

### VP-3: Letter case (covers AC-3, AC-17)

- **Preconditions:** the Go tests on Linux and on a disk that ignores case.
- **Expectations:** the file and folder have the new spelling.
- **Verified when:** the test passes on both.

### VP-4: Command line, API and MCP (covers AC-38, AC-40, AC-41, AC-42)

- **Preconditions:** the scratch project and a built diskette.
- **Expectations:** the three rename under the same rules.
- **Verified when:** each renames a page with the same lists, and the API answers 403 without write access.

### VP-5: The board (covers AC-24 to AC-32, AC-36, AC-37, AC-39)

- **Preconditions:** the board in Chrome at 1440 px and 390 px, light and dark, once without write access.
- **Expectations:** the dialog matches New page.
- **Verified when:** each criterion holds by mouse and by keyboard.

### VP-6: Other browsers (covers AC-33, AC-34, AC-35)

- **Preconditions:** two browsers on one board, one reading and then one editing the page.
- **Expectations:** neither loses text or is left on a silent old page.
- **Verified when:** the reader sees the moved message and follows it, the editor keeps its text, and nothing is written to the old path until Keep mine is pressed.

### VP-7: The heading (covers AC-44, AC-45, AC-46)

- **Preconditions:** a scratch project with a page whose heading is its name, one with another heading, one with none, and one with front matter and Windows line endings.
- **Expectations:** only a heading that is the old name changes, and nothing else in the file does.
- **Verified when:** each file holds the expected bytes after a rename, and in Chrome the page and the tree show the new title and the hint names a title that stays.

## Amendments

- 2026-12-29, review: AC-13 names images and reference definitions. AC-20 adds folders that cannot be read, symlinks under the tickets folder, and reasons in plain words. AC-25 adds the toast for a refusal that arrives after the dialog was closed. AC-28 shows the reason of each file. The Design names links through a symlinked folder as a limit.
- 2026-12-29, review: ticket moves, `diskette check` and `diskette doctor` share the code that finds links, so they read reference definitions, titles in parentheses and files with CRLF line endings the same way.
- 2026-12-29, verification: AC-43 added, since a page in a read-only folder showed the system's own error with the full path. AC-20 says when a read-only file is still rewritten.
- 2026-12-31, review: AC-44, AC-45 and AC-46 added, with VP-7. A rename showed no visible change on the board, because the page and the tree show the heading, which stayed the same.
- 2026-12-31, AI review: AC-45 adds a page with a section named like the old or the new heading, since the new heading took the section's anchor and links to the section opened the title. It also names underlined headings as a limit, and AC-46 says which cases the dialog does not announce.
