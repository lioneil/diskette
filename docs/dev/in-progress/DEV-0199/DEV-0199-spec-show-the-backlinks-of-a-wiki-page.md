# Show the backlinks of a wiki page

A wiki page lists the pages and tickets that link to it, and the question before deleting a page says how many there are. The command line, the API and MCP give the same list.

## Decisions

The user approved no mockup and asked for the look to follow the wiki mockups already approved. The first four decisions were made that way.

- **Backlinks is one collapsible section after the page's text and before the footer page,** with the same component and markup at every width. The ticket and the first decision put it in a right rail under the outline, and no such rail exists: the outline is `OutlineRail.vue`, a strip of marks at the top right of `WikiPage.vue`, and `WikiRail.vue` is the left sidebar with the page tree. A new column at the right was rejected because it would narrow the text.
- **Its heading is a quiet section heading with a chevron and the count,** under the theme's divider, with no card.
- **Open above 760 px and closed at it and below,** the phone breakpoint the wiki already uses, until the reader presses the heading. The choice is then kept in the browser for the project folder, as the tree's collapsed folders are, and applies at any width.
- **The list loads after the page is shown:** at once when the section is open, otherwise when the section comes near the screen.
- **A row is an icon and a title.** A page has the document icon, and its path in grey below when two page titles are equal. A ticket has its type glyph, code and title.
- **The delete question gains the count and at most five referrers, then "and N more".** Delete stays enabled while the list loads, and a failed load leaves the question as it is today.
- **No panel on the sidebar, the footer, a missing page or a page being edited.** `home` has one.
- **The sidebar and the footer are referrers like any page,** shown as "Sidebar" and "Footer". Their links break on a delete too.
- **The files are read on each request,** with no index and no cache. Reading and parsing all 1671 Markdown files of this repository under the link roots (15.5 MB) took 92 to 107 ms.

## User Stories

**US-1. As a wiki reader**, _I want to see which pages and tickets link to the page_, **so that** _I can follow a topic to where it is used_. Where: this ticket.

**US-2. As a writer about to delete a page**, _I want to know what still links to it_, **so that** _I do not break links unaware_. Where: this ticket.

**US-3. As a developer or an AI agent**, _I want the list without the browser_, **so that** _I can check what a change affects_. Where: this ticket.

**US-4. As a ticket reader**, _I want to see which pages link to a ticket_, **so that** _I find its notes_. Where: N/A: out of scope in the ticket.

## Acceptance Criteria

### What counts

- AC-1: When a page or a ticket holds a relative Markdown link or a `[[...]]` link that resolves to a page, the list of that page shall include it. (US-1)
- AC-2: The list shall include each referrer once. (US-1)
- AC-3: The list shall leave out the page's links to itself. (US-1)
- AC-4: When a ticket's description, a comment or one of its documents links to the page, the list shall include the ticket, whatever its column. (US-1)
- AC-5: The list shall leave out a link inside a fenced code block, a code span or an HTML comment. (US-1)
- AC-6: The list shall give pages first in path order and then tickets in code order. (US-1)
- AC-7: The list shall give for each referrer its kind, its title, and its page path or its ticket code and type. (US-1, US-3)

### The panel

- AC-8: When a page other than the sidebar or footer is shown, the board shall show a section named "Backlinks" with the heading "Backlinks, N", where N is the number of referrers. (US-1)
- AC-9: When a page has no referrers, the panel shall show "No pages or tickets link here". (US-1)
- AC-10: Until the list has loaded, the panel shall show the heading "Backlinks", over skeleton lines when it is open. (US-1)
- AC-11: If the list cannot be loaded, then the panel shall show "Backlinks are unavailable" with a Retry button, and the page shall stay readable. (US-1)
- AC-12: At every width, the panel shall be after the page's text and before the footer page, under a divider. (US-1)
- ~~AC-13: While the area is narrower, the panel shall be after the text.~~ (removed before approval, part of AC-12)
- AC-14: While the reader has made no choice, the panel shall be open in a window wider than 760 px and closed at 760 px and narrower. (US-1)
- AC-15: When the viewer presses the heading with a click, Enter or Space, the panel shall open or close without animation, set `aria-expanded` and remember the choice. (US-1)
- AC-16: Each row shall be a link whose accessible name is "Page TITLE" or "Ticket CODE, TITLE", with ", PATH" after a page title that two referrers share. (US-1)
- AC-17: When two page referrers have one title, each of their rows shall show its path in grey below. (US-1)
- AC-18: When a page row is opened, the board shall show that page with the focus on its heading. (US-1)
- AC-19: When a ticket row is opened, the board shall open the ticket in the drawer over the page, and on close return the focus to that row. (US-1)
- AC-20: When a page or a ticket changes, the panel shall update within 2 seconds without a reload. (US-1)
- AC-21: When the number of referrers of the open page changes, the board shall announce "Backlinks, N". (US-1)
- AC-22: A viewer without write access shall see the panel as a writer does. (US-1)
- AC-23: At 390 px the panel shall wrap long titles and paths, and the page shall not scroll sideways. (US-1)
- AC-24: The panel's text and focus ring shall use the board's tokens in every theme. (US-1)
- AC-33: When a page is opened, the board shall show its text before it requests the list, and request it once the panel is open or near the screen. (US-1)
- AC-34: When the list arrives or changes, the page's text shall not move. (US-1)

### Deleting

- AC-25: When the delete question for a page with referrers has loaded the list, it shall begin with "3 pages and tickets still link to this page.", or "1 page or ticket still links to this page." for one. (US-2)
- AC-26: The question shall list at most five referrers, each with its path or code and its title, then "and N more". (US-2)
- AC-27: While the list loads, and if it fails, the question shall be the one shown today and Delete shall work. (US-2)
- AC-28: When the writer confirms, the page shall be deleted whatever links to it. (US-2)

### Command line, API and MCP

- AC-29: When `diskette wiki backlinks PAGE` runs, diskette shall print the kind, the path or code and the title of each referrer, or "No pages or tickets link here". (US-3)
- AC-30: When a client requests `GET /api/v1/wiki/backlinks?page=PAGE`, the server shall answer with the list, empty when there is none. (US-3)
- AC-31: When an agent calls `wiki_backlinks`, the MCP server shall answer as the API does. (US-3)
- AC-32: If the page does not exist, then each of the three shall answer "Page not found: PAGE". (US-3)

## Design

### Finding referrers

`Backlinks(page)` in the domain reads the files the rename reads: the Markdown files under the tickets folder and every page of the wiki. A relative link counts when its path, percent escapes decoded and resolved against the file's folder, is the page's file. A `[[...]]` link counts when the resolver gives the page, from the linking page's folder, or from no folder for a ticket file.

A ticket file is one inside an indexed ticket's folder. A sprint file, and any other file under the tickets folder, is no referrer. A ticket whose file does not parse is not indexed and is left out.

A link in an indented code block counts, since the finder does not tell that block from text.

### API, command line and MCP

One referrer is `{kind, page, code, ticket_type, title}`, where `kind` is `page` or `ticket` and the fields of the other kind are left out. `diskette wiki backlinks PAGE [--json]` prints the columns TYPE, REF and TITLE. `wiki_backlinks` takes `page` and is read only.

### The board

`useWikiBacklinks` loads the list once the page is on screen and the section is open or near the screen, and loads it again, after a short delay, when a page or a ticket event arrives or the live stream reconnects. A reload that fails keeps the list on screen. `WikiBacklinks` draws it between the article and the footer page, loaded with the wiki page. It only adds height below the text, so what is being read stays where it is.

The delete question opens at once. The list is added to the open dialog when it arrives.

### Documentation

`--help` for `wiki backlinks`, the MCP guide's tool tables, the commands page, the README's `wiki` row and one sentence in `docs/wiki/guide/linking.md`.

### Tests

One Go test covers which files and links count. The list of MCP tools gains `wiki_backlinks`. The board gets no new test.

## Verification Plan

### VP-1: Real referrers (covers AC-1 to AC-7)

- **Preconditions:** a scratch project with a page linked from pages, the sidebar, itself, a description, a comment, a ticket document, a sprint file, code and a comment tag.
- **Expectations:** only real referrers are listed, once, in order.
- **Verified when:** the Go test passes and the command prints the expected rows.

### VP-2: Command line, API and MCP (covers AC-29 to AC-32)

- **Preconditions:** the same project and a built diskette.
- **Expectations:** the three give one list.
- **Verified when:** each gives the same referrers, the empty case and the not-found case.

### VP-3: The panel (covers AC-8 to AC-12, AC-14 to AC-24, AC-33, AC-34)

- **Preconditions:** the board in Chrome at 1440, 761, 760 and 390 px, light, dark and retro, once without write access.
- **Expectations:** the panel is below the text, leaves the text's width and place alone, and follows changes.
- **Verified when:** each criterion holds by mouse and keyboard, a change from a terminal updates the panel, and nothing scrolls sideways.

### VP-4: Deleting (covers AC-25 to AC-28)

- **Preconditions:** pages with no referrer, one, and eight.
- **Expectations:** the question informs and never blocks.
- **Verified when:** each text and list is as stated, Delete works before the list arrives and after a failed load.

## Amendments

None yet.
