# Create, edit and delete wiki pages

A person who can write to the board creates, edits and deletes wiki pages in the browser, with the same Markdown editor that a ticket's description uses. The command line does the same, and an agent writes pages through MCP. A page that changed since it was read is never overwritten without the writer's choice.

## Decisions

The user chose the first five in the mockup.

- **The pencil and the three dots are at the top right of the page's text.** A ticket's description has its pencil in the same place. Putting them in the Wiki header was rejected.
- **Save and Cancel stay at the bottom of the window while the page is edited.** Wiki pages can be long, so buttons after the end of the text would often be out of view.
- **New page has one name field, filled with the open page's folder.** The name is the same path that the command line uses. A Folder dropdown beside a Name field was rejected.
- **Edit sidebar and Edit footer are in the three-dots menu.** The tree does not list these two pages, so they need another way in. A pencil on each was rejected.
- **"Page not found" offers Create this page.** Only going back to the wiki home was rejected.
- **New page writes the file as soon as Create is pressed,** as the ticket asks, so Cancel in the editor that follows keeps the new page with its heading. The mockup wrote it on Save.
- **A sidebar or footer that does not exist yet is written on Save.** An empty one would appear beside every page if the writer changed their mind.
- **A deleted page that is still being edited can be kept.** The ticket named no answer for this case. The editor stays open and offers Copy mine, Discard mine and Keep mine.
- **The naming rules apply to new pages only.** A page that an editor created under another name can still be edited and deleted.
- **A failed save shows a toast and keeps the editor open,** as a ticket's description does. The ticket asked for a banner with Retry; pressing Save again does the same.
- **MCP has no tool that deletes a page,** as it has none that deletes a ticket's file.
- **The Visual tab is fixed in this ticket.** 51 of the 55 pages in `docs/wiki/` could only open on the Markdown tab, and some would have lost content if they were saved from the Visual tab. The user chose this over a ticket of its own.
- **The Visual tab saves a block it did not change exactly as it was written.** Matching every way to write a table, a list or an escape was rejected, because each new style would need a rule of its own.

## User Stories

**US-1. As a writer reading a wiki page**, _I want to edit it where I read it_, **so that** _a correction takes a moment_. Where: this ticket.

**US-2. As a writer with something new to document**, _I want to create a page in the folder I am in_, **so that** _I can start writing without a text editor or a terminal_. Where: this ticket.

**US-3. As a writer who follows a link to a page that does not exist**, _I want to create it from there_, **so that** _the link works without typing the name again_. Where: this ticket.

**US-4. As a writer**, _I want to edit the wiki's home page, sidebar and footer_, **so that** _I can guide readers to the right pages_. Where: this ticket.

**US-5. As a writer**, _I want to delete a page that is out of date_, **so that** _nobody follows it_. Where: this ticket.

**US-6. As a writer whose page changes on disk while I edit it**, _I want to see that and choose which version stays_, **so that** _neither my work nor a teammate's is lost_. Where: this ticket.

**US-7. As a developer in a terminal**, _I want commands that write and delete a page_, **so that** _scripts can keep the wiki current_. Where: this ticket.

**US-8. As an AI agent**, _I want a tool that writes a page_, **so that** _I can record what I learn as I work_. Where: this ticket.

**US-9. As a viewer without write access**, _I want the wiki to read as before_, **so that** _nothing offers me a change the server refuses_. Where: this ticket.

**US-10. As a writer who organizes the wiki**, _I want to rename and move pages_, **so that** _the folders stay in order_. Where: sibling: DEV-0196.

**US-11. As a writer who made a mistake**, _I want to see and restore earlier versions_, **so that** _a bad edit is not final_. Where: sibling: DEV-0197, which shows them. Restoring one is done with Git.

**US-12. As a writer who edits on the Visual tab**, _I want only what I changed to change in the file_, **so that** _nothing is lost and the diff shows my edit alone_. Where: this ticket.

## Acceptance Criteria

### Editing

- AC-1: When a writer presses E on a wiki page or chooses Edit, the board shall open the page's Markdown in the Markdown editor in place of its text. (US-1)
- AC-2: When the writer presses Save or Ctrl+Enter, the board shall write the page's file. (US-1)
- AC-3: When a save succeeds, the board shall show the saved page with the focus on its heading and the toast "Saved work/onboarding", with the page's path. (US-1)
- AC-4: When the writer presses Cancel or Escape and the text is unchanged, the board shall close the editor and write nothing. (US-1)
- AC-5: When the writer presses Cancel or Escape, or opens another page, and the text has changed, the board shall ask before it drops the edit. (US-1)
- AC-6: While the editor is open, its toolbar shall stay at the top of the window and Save and Cancel at the bottom. (US-1)
- AC-7: If a save fails for a reason other than a conflict, then the board shall show the server's message in a toast and keep the edit open. (US-1)

### Creating

- AC-8: When a writer presses N on the wiki or chooses New page, the board shall open a dialog whose name field holds the open page's folder, such as `work/`. (US-2)
- AC-9: When the writer creates `work/onboarding`, the server shall write `docs/wiki/work/onboarding.md` with the text `# Onboarding`, and any folder that is missing. (US-2)
- AC-10: When a page is created, the board shall open the editor on it and show the toast "Created work/onboarding". (US-2)
- AC-11: If the name is empty or ends with `/`, then the field shall show "Page name is required". (US-2)
- AC-12: If the name holds a character other than a letter, a digit, a space, a hyphen, an underscore, a dot or `/`, or a part of it starts with a dot, then the field shall show "Page name has a character that is not allowed: ?", with the first such character. (US-2)
- AC-13: If a page has the name already, ignoring case, then the field shall show "Page already exists". (US-2)
- AC-14: When a writer chooses Create this page on "Page not found", the board shall create the page that the address names. (US-3)
- AC-15: While the wiki has no home page, the board shall offer Create home page to a writer. (US-4)
- AC-16: When a writer chooses Edit sidebar or Edit footer, the board shall open the editor on that page, empty when it does not exist. (US-4)
- AC-17: When the editor of a sidebar or footer closes, the board shall show the page that was open before. (US-4)

### Deleting

- AC-18: When a writer chooses Delete, the board shall ask "Delete work/onboarding?" before it removes anything. (US-5)
- AC-19: When the writer confirms, the server shall remove the page's file. (US-5)
- AC-20: When the open page is deleted this way, the board shall show the wiki home and the toast "Deleted work/onboarding". (US-5)
- AC-21: If a request names `home`, `sidebar` or `footer` for deletion, then the server shall refuse with "Home, sidebar and footer cannot be deleted". (US-5)

### Changes on disk

- AC-22: While a page is edited, when its file changes on disk, the editor shall show "This page changed on disk" with Show changes and Reload. (US-6)
- AC-23: If the page's file changed since the edit began, then the server shall refuse the save with the file's current hash and content. (US-6, US-7, US-8)
- AC-24: When a save is refused for that reason, the editor shall show "This page changed since you started editing" with Copy mine, Take theirs and Keep mine. (US-6)
- AC-25: While a page is edited, when its file is removed, the editor shall stay open and show "This page was deleted on disk" with Copy mine, Discard mine and Keep mine. (US-6)
- AC-26: When the writer chooses Keep mine for a deleted page, the server shall write the page again. (US-6)
- AC-27: When a page is created or deleted anywhere, every open board shall add it to or remove it from the tree within 2 seconds. (US-2, US-5)

### Files

- AC-28: The server shall end every page it writes with exactly one line ending, which is the Windows one when the page's own lines end that way. (US-1, US-7, US-8)
- AC-29: If a write holds the text that the file already has, then the server shall leave the file untouched. (US-1, US-7, US-8)
- AC-30: If a page's file is not valid UTF-8, then the server shall refuse to replace it. (US-1, US-7, US-8)
- AC-31: If a page's path leads outside the wiki folder, through a symlink or otherwise, then the server shall refuse to write or delete it. (US-1, US-7, US-8)

### Command line and MCP

- AC-32: When `diskette wiki write PAGE` runs, diskette shall write the page from the file `--file` names, or from standard input without it. (US-7)
- AC-33: If the page exists and no `--expected-hash` is given, then `diskette wiki write` shall refuse and name the option. (US-7)
- AC-34: When `diskette wiki delete PAGE` runs without `--yes`, diskette shall ask before it removes the file. (US-7)
- AC-35: When an agent calls `wiki_write`, the MCP server shall create the page, or replace it when `expected_hash` holds the hash `wiki_get` returned. (US-8)
- AC-36: The MCP server shall offer no tool that deletes a page. (US-8)

### Read-only board

- AC-37: While the viewer has no write access, the wiki shall show no Edit, New page, More actions, Delete or Create button or menu item. (US-9)
- AC-38: While the viewer has no write access, the E and N keys shall do nothing on the wiki. (US-9)
- AC-39: If a client without write access sends a page write or a page deletion, then the server shall answer 403 with "only the machine serving this board can change its tickets and wiki pages". (US-9)

### The Visual tab

A block is a top-level part of the text, such as a heading, a paragraph, a table or a whole list.

- AC-40: When a text is saved from the Visual tab, the editor shall write every block that was not edited, and the blank lines between two such neighbors, exactly as they were. (US-12)
- AC-41: The Visual tab shall show front matter and HTML tags as grey text that cannot be typed in, and save them exactly as they were written. (US-12)
- AC-42: When a block that holds a linked image, an alert such as `[!WARNING]`, a code span or a list item with code is edited, the editor shall keep them. (US-12)
- AC-43: If editing a block on the Visual tab would lose or change content that the writer did not edit, then the editor shall open the text on the Markdown tab. (US-12)
- AC-44: The editor shall open every page of this project's `docs/wiki/` on the Visual tab. (US-12)
- AC-45: When the writer presses Backspace or Delete beside front matter or an HTML tag on the Visual tab, the editor shall keep it, and it shall take no text above front matter. (US-12)
- AC-46: While a save is running, the editor shall take no typing. (US-1, US-12)
- AC-47: When a new page's name has a folder that exists with other letter case, the server shall use the folder that exists. (US-2, US-7, US-8)

## Design

### Writing and deleting a page in the domain

`WritePage(page, content, expectedHash)` and `DeletePage(page)` in `internal/domain/wiki.go` take the project lock through `s.mutate`, as `WriteDoc` does.

Without a hash, `WritePage` creates. It trims the spaces around each part of the name, checks the naming rules, compares the name with every page while ignoring case, makes the missing folders and writes the file. It refuses a name with a symlinked folder in it, wherever the link leads, because the list of pages enters no symlinked folder and the new page would never appear. Every refusal comes before the first folder is made. A name that ends in `.md` is refused with "Leave out .md", a name with an empty part such as `work//plan` with "Page name has an empty folder name", and a name the disk cannot hold with "Page name is too long".

With a hash, `WritePage` replaces. The page must be one that `WikiPages` lists. A page that is gone, and a file whose hash differs, are conflicts. When the new bytes equal the old ones it returns the page without writing.

| Case | Kind | HTTP | Exit code |
|---|---|---|---|
| Created | | 201 | 0 |
| Replaced, or unchanged | | 200 | 0 |
| Name or path refused, not UTF-8, reserved page deleted | validation | 422 | as today |
| Created but exists | conflict, with the file's hash and content | 409 | as today |
| Replaced but changed | conflict, with the file's hash and content | 409 | as today |
| Replaced but gone | conflict, with no hash | 409 | as today |
| Deleted but not found | not found | 404 | as today |

### The API

`PUT /api/v1/wiki/pages/{path...}` takes `{content, expected_hash}` and answers with the page and its new hash. `DELETE` on the same address answers 204. Both go through `writeOver`, which announces the change to every open board. An unclean path, such as one that holds `..`, reaches the handler for these methods too, so it gets the domain's refusal and no redirect. The 403 message names wiki pages.

### The command line and MCP

`diskette wiki write` prints the page's path and file, or the page with `--json`. `diskette wiki delete` follows `diskette comment delete`: it asks with `[y/N]`, and `--json` needs `--yes`. `wiki_write` takes `page`, `content` and `expected_hash`, as `doc_write` does. The server's instructions name it and say that a page cannot be deleted here.

### The edit on the board

`useWikiEdit` runs `useEditSession` for one page at a time: the open page, the sidebar or the footer. It follows that page's file with `useWikiFile`, whose hash and state say when the file changed or went away, and it ignores the change that its own save causes. The guard that asks before an edit is dropped is `useEditGuard`, which covers moves between wiki pages already. Opening New page, or deleting the page being edited, asks the same question first. Opening a ticket over the page keeps the edit.

The editor is `MarkdownEditor`, named "Page", "Sidebar" or "Footer", without images. It gains an option that keeps its notice and its Cancel and Save buttons at the bottom of the scrolling area. The tree stays while a page is edited, and the outline and the page's own actions go. `ConflictNotice` gains the `deleted` state.

### The Visual tab keeps what it was given

The change is in `web/src/composables/useEditorKit.js`, so ticket descriptions and comments get it too. When a text is read, the editor remembers the source of each block and of the blank lines after it. When it is written, a block that is still the one that was read gives its source back, and any other block goes through the Markdown writer.

An edited block may change in style: a table gets padded cells, a heading a blank line after it, and a list, which is one block, may lose the blank lines between its items. Its content may not change. Front matter and HTML tags are therefore atoms, drawn as the grey hints of a ticket's template are, and the Markdown between two tags stays editable. Text on the same line as a block's HTML tag, such as a `<summary>`, belongs to the atom and is edited on the Markdown tab. A linked image keeps its link, an alert's marker is not escaped, and code in a numbered list keeps its indent.

`fidelity` decides which tab opens. It compares what each block means before and after the Markdown writer, and ignores differences in style. A text with Windows line endings or footnotes still opens on the Markdown tab.

### New page, Create and Delete

`WikiNewPageModal` has the title "New page", a field "Name" with the hint "Use / for folders, such as work/onboarding", and the buttons Cancel and Create. The field checks the name as it is typed, and the server checks it again. A refusal by the server shows in the field.

A new page's heading is the last part of its name, with hyphens and underscores as spaces and a capital first letter. `home` gets "Home". Create this page and Create home page create at once with the same heading, and show a refusal as a toast.

The delete dialog has the title "Delete work/onboarding?", the text "The file docs/wiki/work/onboarding.md is removed. Links to it stop working.", and the buttons Cancel, which has the focus, and Delete. When the deleted page is not the open one, the board stays on the open page.

### Menus, keys and phones

| Where | Items, in order |
|---|---|
| Three dots on the page | Copy link, Copy file path, divider, Edit sidebar, Edit footer, divider, Delete page |
| A row of the tree | Edit, Copy link, Copy file path, divider, Delete |

Delete is left out for `home`, `sidebar` and `footer`. A folder's row has the items when the folder has a README. A viewer without write access keeps Copy link and Copy file path in a row's menu.

The Keyboard shortcuts dialog gets the group "On a wiki page" with E, "Edit the page", and N, "New page". Both keys are quiet while something is typed, while a dialog, a menu or the Pages sheet is open, and while a ticket is open over the page.

At 760 px and narrower, New page is a plus icon beside the Pages button, the dialog is a bottom sheet as other dialogs are, and the toolbar scrolls in its own row. The page never scrolls sideways.

New code loads with the wiki page or on first use, so the board's first load stays within its budget.

### Documentation

`docs/wiki/guide/commands.md`, `ai-agents-and-mcp.md` and `ticket-files.md`, and the README's feature line, its command table and its list of planned features.

### Tests

Go tests cover what could lose or misplace a file: a stale hash, a page that is gone, a name that leaves the wiki by a symlink or `..`, a file that is not UTF-8, and a write of the same text. The existing test that lists every MCP tool gains `wiki_write`. `web/tests/useEditorKit.test.js` gains cases for each kind of content the Visual tab used to lose. The board's other parts get no new tests, as the project's testing rule says, and the Verification Plan covers them.

## Verification Plan

### VP-1: Files are safe (covers AC-9, AC-19, AC-21, AC-23, AC-26, AC-28, AC-29, AC-30, AC-31, AC-47)

- **Preconditions:** a scratch project with a wiki, a symlinked folder that leaves the wiki and a page that is not UTF-8.
- **Expectations:** the server writes only what was asked, only inside the wiki, and never over a change it was not told about.
- **Verified when:** the domain tests pass, and requests to the API give each status in the Design's table with the file on disk as stated.

### VP-2: Command line and MCP (covers AC-32, AC-33, AC-34, AC-35, AC-36)

- **Preconditions:** the scratch project and a built diskette.
- **Expectations:** the commands and the tool change the same files under the same rules.
- **Verified when:** a page is created from a file and from standard input, replaced with its hash, refused without it, kept after "n" and deleted after "y" and with `--yes`; and an MCP client creates and replaces a page and lists no tool that deletes one.

### VP-3: Edit a page (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7)

- **Preconditions:** a board on the scratch project, open in Chrome at 1440 px and at 390 px, in the light and the dark theme, with a page longer than the window.
- **Expectations:** the board matches the mockup's first choices.
- **Verified when:** each criterion holds by mouse and by keyboard at both widths, the toolbar and the buttons stay in view from the first line to the last, the saved file differs from the old one only where it was edited, and the page does not scroll sideways.

### VP-4: Create pages (covers AC-8, AC-9, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-16, AC-17)

- **Preconditions:** the same board, once with a home page, a sidebar and a footer, and once without them.
- **Expectations:** a page can be created from every place that offers it.
- **Verified when:** New page, Create this page, Create home page, Edit sidebar and Edit footer each write the file they name, each refusal shows its message in the field, and Cancel on a new sidebar leaves no file.

### VP-5: Delete a page (covers AC-18, AC-19, AC-20)

- **Preconditions:** the same board.
- **Expectations:** nothing is removed without a confirm.
- **Verified when:** Cancel keeps the file, Delete removes it from the page and from the tree's menu, the focus is on the wiki home's heading after the open page is deleted, and neither menu offers Delete for `home`.

### VP-6: Changes on disk (covers AC-22, AC-24, AC-25, AC-26, AC-27)

- **Preconditions:** the board with a changed edit open, and a second browser on the same board.
- **Expectations:** every change made elsewhere is shown, and the writer chooses.
- **Verified when:** a change, a refused save and a removal of the file each show their notice, every button of each notice does what it says, the editor's own save shows no notice, and the second browser's tree follows within 2 seconds.

### VP-7: Read-only board (covers AC-37, AC-38, AC-39)

- **Preconditions:** the board opened from an address without write access.
- **Expectations:** the wiki reads as it did before this feature.
- **Verified when:** no control or key offers a change, the Keyboard shortcuts dialog lists neither key, and `PUT` and `DELETE` answer 403 with the new message.

### VP-8: The Visual tab (covers AC-40, AC-41, AC-42, AC-43, AC-44, AC-45, AC-46)

- **Preconditions:** the pages of `docs/wiki/` and the ticket files of this project, read only.
- **Expectations:** a save from the Visual tab changes the edited block and nothing else.
- **Verified when:** every wiki page opens on the Visual tab; one word added to one block of each page gives a file in which only that block differs, and its content is otherwise the same; and no ticket description that opened on the Visual tab before now opens on the Markdown tab.

## Amendments

- 2026-12-29, planning: the Documentation section no longer names the guide's list of keys, because the guide has none.
- 2026-12-29, implementation: the Design of `WritePage` changed from refusing a symlinked folder that leaves the wiki or is dotted to refusing every symlinked folder in a new page's name. The list of pages enters no symlinked folder, so a page created in one would never appear.
- 2026-12-29, the user: US-12, AC-40 to AC-44 and VP-8 added. The fixes to the Visual tab join this ticket.
- 2026-12-29, implementation: the Design of the Visual tab says that an edited list may lose the blank lines between its items, that text on the line of an HTML tag is edited on the Markdown tab, and that a text with footnotes opens there.
- 2026-12-29, review: AC-28 changed from "exactly one newline" to one line ending in the page's own style. AC-45, AC-46 and AC-47 added, because one Backspace could remove front matter without a sign, text typed during a save was lost, and a second folder that differs only in case cannot exist on macOS or Windows. Delete is left out for the sidebar and the footer too.
- 2026-12-29, review: the Name field of New page has the red asterisk that every required field on the board has. The mockup showed none.
- 2026-12-30, review: the `PUT` that writes a page takes `restore`, which Keep mine sends for a page that was removed. With no `expected_hash` it writes the page back at its own path without the naming rules of a new page. Every path check stays, and a page that exists again is a conflict.
- 2026-12-30, review: a file such as `Home.md` at the top of the wiki is the home page when there is no `home.md`, and the sidebar and footer follow the same rule. A new page named `Home`, `Sidebar` or `Footer` takes the lower-case name.
- 2026-12-30, review: an address written alone, bare or in angle brackets, is saved alone after an edit, and its target follows its text. Keep mine writes the edit even when it was typed back to the text it started from.
- 2026-12-30, review: Remove link and Apply in the link box show only their icons, `link-off` and `check`, and keep their names as labels.
- 2026-12-30, review: the link box keeps a path such as `work/onboarding.md` as it was typed. Only an address that starts with a domain gets `https://`, and an address that was not changed is kept.
