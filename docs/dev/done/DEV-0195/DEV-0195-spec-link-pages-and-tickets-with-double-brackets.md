# Link pages and tickets with double brackets

A wiki author links to a page or a ticket with `[[Name]]`, in wiki pages and in a ticket's description, comments and documents. A page is found by its file name, so the link still works after the page moves between folders. A link to a page or a ticket that does not exist is marked, and a writer creates a missing page by pressing it. The command line, the API and MCP resolve the same names by the same rules.

## Decisions

The user approved no mockup for this work and asked for the look to follow the wiki mockups already approved. The first seven decisions were made that way.

- **A found link looks like every other link in the text.** A missing link uses the theme's error color with a dashed underline, and has the title "Page not found, click to create it" for a writer and "Page not found" for a reader. A ticket link reads "ABC-0001" and the ticket's title in the same link style. A chip or an icon was rejected.
- **A missing page link opens the New page dialog** with the linking page's folder and the name filled in. From a ticket there is no folder. A missing ticket code offers nothing to create, and its title is "Ticket not found".
- **Only the name-first order is accepted,** and `[[folder/name]]` stays plain text.
- **The Visual tab shows `[[...]]` as plain text** and saves it exactly as written.
- **The published copy of the wiki holds plain links.** A link to a page that is not published becomes its label or its name.
- **`diskette check` stays as it is.**
- **The documentation page is a guide page,** `docs/wiki/guide/linking.md`, beside the other user guides. A page at the wiki's root was rejected.
- **A name is compared ignoring case, with a space and a hyphen as the same character.** Underscores and `.md` are part of the name.
- **A page is found by its file name alone.** A folder's name does not find its `README`.
- **A ticket that exists wins over a page of the same name.** A page named like a code that no ticket has still opens.
- **In a table the pipe is written `\|`,** as GitHub requires. `\|` means `|` inside any link.
- **A link from a ticket leaves the view as a relative link does today.** A ticket link opens the drawer over the board, or over the wiki page it was pressed on. A page link from a ticket opens the wiki.

## User Stories

**US-1. As a wiki author**, _I want to link to a page by its name_, **so that** _the link is short and still works after the page moves_. Where: this ticket.

**US-2. As a wiki author**, _I want to link to a heading and choose the words of a link_, **so that** _a sentence reads well and lands the reader at the right part_. Where: this ticket.

**US-3. As a team member**, _I want to link to a ticket by its code_, **so that** _the reader sees its title and opens it_. Where: this ticket.

**US-4. As a writer**, _I want to see which pages are not written yet and create one from its link_, **so that** _the wiki fills in as I go_. Where: this ticket.

**US-5. As a writer who edits on the Visual tab**, _I want my links kept as I wrote them_, **so that** _a correction does not break them_. Where: this ticket.

**US-6. As a developer or an AI agent**, _I want to resolve a name and list a page's links_, **so that** _I find missing pages without parsing Markdown_. Where: this ticket.

**US-7. As a reader of the published GitHub wiki**, _I want the links to work there_, **so that** _I can follow them_. Where: this ticket.

**US-8. As a writer who renames a page**, _I want the links to it rewritten_, **so that** _none breaks_. Where: sibling: DEV-0196.

**US-9. As a reader**, _I want to see which pages link to this one_, **so that** _I find related notes_. Where: sibling: DEV-0199.

## Acceptance Criteria

### Pages

- AC-1: When a wiki page holds `[[Components]]`, the board shall show a link that reads "Components" and opens the page whose file name is `components`, ignoring case and with a space and a hyphen as the same character. (US-1)
- AC-2: When several pages have that file name, the link shall open the one in the linking page's folder, else the one with the fewest folders, else the first in path order. (US-1)
- AC-3: When a link holds `|` and a label, the board shall show the label as its text. (US-2)
- AC-4: When a link holds `#` and a heading, the board shall open the page scrolled to the heading whose slug is that heading's slug, with the focus on that heading. (US-2)
- AC-5: When a text holds `[[#Props]]`, the board shall show a link that reads "Props" and moves to that heading in the same text. (US-2)

### Tickets

- AC-6: When a text holds `[[ABC-0001]]` and the ticket exists, in any column, the board shall show a link that reads "ABC-0001" and the ticket's title, or the label when there is one. (US-3)
- AC-7: When a ticket link is pressed, the board shall open the ticket in the drawer. (US-3)
- AC-8: If a name is a project key, a hyphen and digits, and neither a ticket nor a page has it, then the board shall mark the link as missing with the title "Ticket not found" and do nothing when it is pressed. (US-3)

### Missing pages

- AC-9: If a name matches no page, then the board shall show the link in the error color with a dashed underline, at a contrast of at least 4.5:1 on the page in both themes. (US-4)
- AC-10: While the viewer has write access, a missing page link shall have the title "Page not found, click to create it" and the accessible description "Page not found, activate to create it". (US-4)
- AC-11: While the viewer has write access, when a missing page link is pressed, the board shall open the New page dialog with the linking page's folder and the name in its field. From a ticket the field holds the name alone. (US-4)
- AC-12: While the viewer has no write access, a missing page link shall have the title "Page not found" and do nothing on a plain press or Enter. (US-4)
- AC-13: When the New page dialog opened by a link is closed without creating, the board shall return the focus to that link. (US-4)
- AC-14: When a page or a ticket is created, deleted or retitled, the board shall update every open link without a reload. (US-1, US-3, US-4)
- AC-15: While the list of pages or tickets is loading, the board shall show the link's source as plain text. (US-1, US-3)

### Where links work

- AC-16: The board shall resolve these links in wiki pages, the sidebar, the footer, and a ticket's description, comments and documents, and in the notice that shows how one of them changed on disk. (US-1, US-3)
- AC-17: The board shall show `[[...]]` inside a fenced code block, a code span, an HTML comment, an image's description or the text of a Markdown link, working or broken, as plain text. (US-1)
- AC-18: The board shall show as plain text `[[...]]` that has an empty name, a `/` in its name, a `!` or `\!` before it, a `\` before it or a `(` after it. (US-1)
- AC-19: The board shall wrap a long link's text at 390 px with no sideways page scroll. (US-1)

### The Visual tab

- AC-20: When a block that holds `[[...]]` is edited on the Visual tab, the editor shall save every `[[...]]` exactly as it was written, with its `|`, `\|` and `#` and with no backslash added, and shall keep the backslashes of brackets the writer escaped, such as `\[\[Name\]\]`. (US-5)
- AC-21: When a writer types `[[...]]` on the Visual tab, the editor shall save it as typed, with `\|` for a pipe inside a table. (US-5)
- AC-22: If a table row holds a link with a pipe that has no backslash, then the editor shall open the text on the Markdown tab. (US-5)

### Command line, API and MCP

- AC-23: When `diskette wiki resolve NAME [--from PAGE]` runs, diskette shall print the page's path, with `#` and the heading's slug when the name has a heading, or the ticket's code, or "No page or ticket is named NAME". (US-6)
- AC-24: When a client requests `GET /api/v1/wiki/resolve?name=NAME&from=PAGE`, the server shall answer with what the name resolves to. (US-6)
- AC-25: When an agent calls `wiki_resolve`, the MCP server shall answer as the API does. (US-6)
- AC-26: When a page is read with `wiki show --json`, `wiki_get` or the API, diskette shall include a `links` list with each link's target and whether it was found. (US-6)
- AC-27: The Go resolver and the JavaScript resolver shall give the same answer for every case in one shared fixture file that both test suites read. (US-1, US-6)

### Publishing and documentation

- AC-28: When the wiki is published, `scripts/wikipublish` shall turn a link to a published page into a Markdown link to its published address. (US-7)
- AC-29: If a link's target is not published, then `scripts/wikipublish` shall write the label, or the name without one, as plain text. (US-7)
- AC-30: The project's wiki shall have a guide page that shows each form of the link. (US-1, US-2, US-3)

## Design

### The syntax

A link is `[[`, then text with no `[`, `]` or line break, then `]]`. `\|` in that text is read as `|`. The text is split at the first `|` into the target and the label, and the target at its first `#` into the name and the heading. The name, the heading and the label are trimmed. An empty label counts as none, and so does an empty heading.

It is not a link when the name and the heading are both empty, the name holds `/`, a `!` or an odd run of `\` is before it, `(` follows it, or it is inside code, an HTML comment or the text of a Markdown link. Go also leaves out front matter, and a link with a pipe without a backslash on a line that starts with `|`, which is a table row. In marked the same cases follow from how it splits a table and reads code.

GitHub Flavored Markdown splits a table row at every `|` before it reads the cells. Run with marked 18.4.2, a cell `[[Name|label]]` becomes the two cells `[[Name` and `label]]`, and `[[Name\|label]]` stays one cell that reads `[[Name|label]]`. The guide page says to write `\|` in a table.

The default text of a link is the name as written, or the heading for `[[#Props]]`. A ticket's default text is its code, a space and its title.

### Resolving a name

A name's key is its lower case with each space replaced by a hyphen. Given the name, the linking page (empty from a ticket), the page paths, the ticket codes and the project's keys, the first rule that fits answers:

| Order | Case | Answer |
|---|---|---|
| 1 | The name is empty and there is a heading | that heading in the same text |
| 2 | The name, in upper case, is a ticket's code | that ticket |
| 3 | A page's file name has the name's key | that page |
| 4 | The name is a project key, `-` and digits | missing ticket |
| 5 | Anything else | missing page |

Of several pages at rule 3, the one in the linking page's folder wins, else the one with the fewest folders, else the first in path order. A link from a ticket has no folder. The sidebar and the footer are in the wiki's root folder. `home`, `sidebar`, `footer` and `README` are found by name as any page is.

The project keys are `Config.Keys()` (`internal/config/config.go`), which the board already has as `keys` in its meta. A ticket under a key the project no longer lists is still found by rule 2.

A heading's slug is the one `slug` in `useMarkdown.js` makes today, and repeated headings are `props`, `props-1` and so on. `[[Page#props-1]]` reaches the second. A heading the page lacks opens the page at its top. A heading on a ticket link is ignored. A heading that holds a link is slugged from the link's label or name, so its anchor does not change when the link resolves.

### Go: `internal/wikilink`

`Find`, `Parse`, `Resolve` and `Slug`, with no file access. `mdlink` gives the code ranges and the Markdown links. The domain calls them for the `links` list of a page and for resolving one name.

A `[[...]]` inside an HTML block or an indented code block is plain text on the board. Go does not tell those blocks apart, so it lists such a link. The two also differ on a link written directly after a web address, on a table row that has no leading `|` and holds a link with a bare `|`, and on names with the letters `İ` and final `Σ`, which JavaScript and Go lower differently. The fixture holds no such case.

### API, command line and MCP

A resolved link is `{target, label, page, ticket, anchor, found}`. `target` is the name with its `#heading`, as written. `page` or `ticket` is set when something was found, and `found` is true then. A heading alone sets `page` to the linking page, and is found when there is one. A heading is not checked against the page's text.

`GET /api/v1/wiki/resolve` takes `name`, the text between the brackets, and `from`, a page path. A name that finds nothing answers 200 with `found` false. The command exits 0 then too.

### The board

A marked extension, part of the first load and about twenty lines, turns each link into a span that holds its source. Everything else loads on first use, when a text on screen holds such a span: the resolver, the list of pages, and the list of every ticket with the hidden columns, which the board's own list leaves out. The spans become links after the lists arrive, and are painted again when a page or a ticket's title changes.

A found page link and a ticket link are ordinary links that the Markdown component follows as it follows a relative one. A missing page link is a link to the address the page would have, so it takes the focus and Enter, and a press opens the New page dialog in place of the address. The dialog of the wiki pages becomes available on every view, since a ticket can be open over any of them.

A link to a heading moves the focus to the heading, in the same text and on another page. Relative Markdown links with a heading gain the same focus.

### The Visual tab

The editor reads each link as ordinary text, with its backslashes, and the writer is told to leave it unescaped. In a table the writer adds the `\` before a pipe, as it does today. A table row with a pipe that has no backslash is already two cells, and an edit would add backslashes and drop the last cell, so such a text opens on the Markdown tab.

Run with TipTap 3.35.3 and marked 18.4.2 on the current code: an untouched block is saved as written, and an edited paragraph, list, heading, quote or table cell is saved as `\[\[Name\]\]` with `\_` for an underscore and with `\|` shortened to `|` outside a table.

### The published copy

`scripts/wikipublish` resolves names against every page of the wiki, with no tickets. `[[#Props]]` becomes `[Props](#props)`. A ticket link becomes its label or its code.

### Documentation

`docs/wiki/guide/linking.md`, published, with the title "Linking pages". It is listed in the wiki's home and sidebar. It shows each form, says to write `\|` in a table, and says that Markdown links are the portable form because GitHub and VS Code show `[[...]]` as text. The commands page, the MCP guide's tool tables and the README's command table follow.

### Tests

One fixture file, `internal/wikilink/testdata/cases.json`, read by a Go test and a JavaScript test. `web/tests/useEditorKit.test.js` gains cases for the Visual tab, which could lose content.

## Verification Plan

### VP-1: Names resolve the same everywhere (covers AC-2, AC-27)

- **Preconditions:** the repository with the shared fixture.
- **Expectations:** both resolvers follow the syntax and the order of the rules.
- **Verified when:** the Go test and the JavaScript test pass on the same file.

### VP-2: Command line, API and MCP (covers AC-23, AC-24, AC-25, AC-26)

- **Preconditions:** a scratch project with pages in several folders and two tickets, one of them archived.
- **Expectations:** the three give one answer.
- **Verified when:** a found page, a heading, a ticket, an archived ticket and a missing name each answer as stated, and a page's `links` list names each link.

### VP-3: Links on the board (covers AC-1, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-14, AC-15, AC-16, AC-17, AC-18, AC-19)

- **Preconditions:** the board on the scratch project in Chrome, at 1440 px and 390 px, in the light, dark and retro themes.
- **Expectations:** every form reads and opens as stated, in a page, the sidebar, the footer, a description, a comment and a document.
- **Verified when:** each criterion holds by mouse and by keyboard, a change from a terminal updates an open page and an open drawer, and the page does not scroll sideways.

### VP-4: Missing links (covers AC-9, AC-10, AC-11, AC-12, AC-13)

- **Preconditions:** the same board, once with write access and once without.
- **Expectations:** a writer creates the page from the link and a reader cannot.
- **Verified when:** the title, description and color hold in each theme, the dialog holds the stated name from a page and from a ticket, the created page turns the link normal, Escape returns the focus to the link, and a reader's press does nothing.

### VP-5: The Visual tab (covers AC-20, AC-21, AC-22)

- **Preconditions:** a page with every form in a paragraph, a list, a table and a heading.
- **Expectations:** an edit changes only what was typed.
- **Verified when:** one word added to each block leaves every link byte for byte, and a table with an unescaped pipe opens on the Markdown tab.

### VP-6: Publishing and documentation (covers AC-28, AC-29, AC-30)

- **Preconditions:** the repository.
- **Expectations:** the published copy holds no double brackets outside code.
- **Verified when:** `go run ./scripts/wikipublish` writes links for published targets and text for the others, and the guide page shows each form.

## Amendments

- 2026-12-29, implementation: the published copy of the wiki writes a heading's address as GitHub makes it, with one hyphen for each space, so `[[Page#Tips & tricks]]` becomes `#tips--tricks` there and stays `tips-tricks` on the board.
- 2026-12-29, implementation: the build puts everything the first load needs in one file. The links alone took the first load to 156 KB, over its budget of 155 KB, and one file compresses it to 146 KB.
- 2026-12-29, implementation: when the New page dialog cannot be loaded, the board shows the toast "The New page dialog did not load. Reload the page and try again."
- 2026-12-29, review: AC-12 names a plain press and Enter, since Ctrl-click opens the link's real address in a new tab. AC-16 adds the notice about a change on disk. AC-18 adds `\!`. AC-20 keeps brackets the writer escaped. The Design lists the texts on which the board and Go differ.
- 2026-12-29, verification: AC-17 names an image's description and a broken Markdown link, where the board drew links.
