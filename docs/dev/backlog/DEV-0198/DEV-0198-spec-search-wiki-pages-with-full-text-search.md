# Search wiki pages with full-text search

Anyone using the board, the command line or an AI agent searches the text of every wiki page and finds the page that mentions a word without knowing its name. The board has a search field in the Wiki header and lists matching pages in the command palette. `diskette wiki search`, the API and MCP give the same results.

## Decisions

The user approved no mockup for this work and asked for the look to follow the wiki mockups already approved. The first seven decisions were made that way.

- **The search field is in the Wiki header**, the same search header as on the board, Planning and Tickets pages, collapsed to a magnifier button until it is pressed or "/" is pressed. A permanent field above the tree was rejected: no other page has one.
- **Results take the column of the page's text** while a query is typed, at every width, and the outline and the backlinks are hidden with the page. The page tree stays as it is and stays usable. Clearing the field brings the page back at its scroll position. A dropdown under the field was rejected, and so was replacing the tree with the results.
- **A result is a link** with the page's title, its path in grey and a snippet of up to two lines, with the matched words in the board's highlight style (bold, in the primary color). A highlight with a background, which the ticket asks for, was rejected: the board has no such style.
- **An open edit is kept while results show.** The editor is hidden and keeps its text. Choosing another page asks about unsaved changes as any move does.
- **The command palette lists pages under the tickets**, with the wiki icon, the title and the path. Palette text that says it searches tickets says "tickets and pages".
- **No match, failure and loading** read "No pages match" with a Clear button, "Search is unavailable" with Retry, and a skeleton after 200 ms. The count is announced.
- **The query is kept as the other pages keep their filter text**: in memory only, never in the address or in storage. Opening a named page clears it.
- **The sidebar and the footer are not searched.** The tree does not list them either (`UNLISTED` in `web/src/composables/useWikiTree.js`), and a match in them names no article. The home page is searched.
- **The server never sends markup.** A snippet and a title are lists of text parts, each marked or not, which the board prints as text.
- **A page whose title holds every word comes first.** The rest follow by relevance, where a title word weighs ten times a body word.
- **At most 50 pages are listed** unless the caller asks for another number. A search without a limit was rejected: drawing 2,200 snippets took 1.5 s in a test.
- **The first 256 KB of a page's text is searched.** Drawing a snippet grows with the square of the matches in a page: a word on every line took 0.4 s at 256 KB, 1.6 s at 512 KB and 5.9 s at 1 MB. The repository's largest page is 153 KB of Markdown.

## User Stories

**US-1. As a wiki reader**, _I want to type a word on the Wiki page and see the pages that hold it_, **so that** _I find a note without browsing the tree_. Where: this ticket.

**US-2. As a keyboard user**, _I want to search, move through the results and open one without a mouse_, **so that** _I never leave the keyboard_. Where: this ticket.

**US-3. As anyone on the board**, _I want the command palette to find pages too_, **so that** _I reach a page from any view_. Where: this ticket.

**US-4. As a team member**, _I want a page I or someone else changed to be found at once_, **so that** _I never run a reindex_. Where: this ticket.

**US-5. As a developer or an AI agent**, _I want the same search from the command line, the API and MCP_, **so that** _a script reads the pages that matter_. Where: this ticket.

**US-6. As a writer**, _I want my unsaved edit to survive a search_, **so that** _I can look something up while writing_. Where: this ticket.

## Acceptance Criteria

### Matching

- AC-1: When a search runs, diskette shall list the pages whose title or text holds every word of the query, each word matched as a prefix, ignoring case and accents. (US-1, US-5)
- AC-2: Diskette shall list the pages whose title holds every word before the others, and order each group by relevance, then by path. (US-1)
- AC-3: Each result shall give the page's path, its title, a snippet of the text around a match, and which parts of the title and the snippet matched. (US-1, US-5)
- AC-4: When a match is in the title alone, the snippet shall be the start of the page's text. (US-1)
- AC-5: Diskette shall search the text of code blocks and code spans. (US-1)
- AC-6: Diskette shall leave the front matter, HTML comments, HTML tags, link addresses, code fence lines and Markdown syntax characters out of the searched text and the snippet. (US-1)
- AC-7: Diskette shall leave `sidebar` and `footer` out of the results. (US-1)
- AC-8: If a query has no match, is empty or holds only punctuation, then diskette shall return an empty list and no error. (US-5)
- AC-9: Diskette shall return at most 50 results when no limit is given, and at most the limit when one is. (US-5)
- AC-10: Diskette shall search the first 256 KB of a page's text. (US-1)

### Staying current

- AC-11: When a page is created, edited, renamed or deleted by any means, the next search shall reflect it with no reindex command. (US-4)
- AC-12: Diskette shall search only the files the wiki lists as pages: no dotted file or folder, no symlinked folder, no symlink that leaves the wiki and no file it cannot read. (US-4)
- AC-13: When `diskette reindex` runs, diskette shall rebuild the page index with the ticket index. (US-4)
- AC-14: When the state database was written by another index version, diskette shall rebuild it on its own. (US-4)

### The Wiki page

- AC-15: While the wiki has pages, its header shall have a search button labelled "Search the wiki" that opens a field with that placeholder, and the open field shall be a `search` landmark of that name. (US-1)
- AC-16: When "/" is pressed on the Wiki page outside a text field, the board shall open the field and focus it. It shall do nothing while the Pages sheet, a dialog, the command palette or a ticket is open. (US-2)
- AC-17: While the field holds text, the board shall show the results in place of the page's text, outline and backlinks, at every width, and keep the page tree. (US-1)
- AC-18: When the field is cleared, the board shall show the page again at the scroll position it had. (US-1)
- AC-19: Each result shall be one link that shows the title, the path in grey and at most two lines of snippet, with the matched words in bold in the primary color, at a contrast of at least 4.5:1 in every theme. (US-1)
- AC-20: When 200 ms pass without an answer for the typed text, the board shall show skeleton lines labelled "Searching the wiki". (US-1)
- AC-21: If no page matches, then the board shall show "No pages match" and a Clear button, which empties the field and focuses it. (US-1)
- AC-22: If the search fails, then the board shall show "Search is unavailable" and a Retry button, and keep the tree usable. (US-1)
- AC-23: When more than 50 pages match, the board shall list 50 and say "Showing the first 50 pages". (US-1)
- AC-24: When an answer arrives, the board shall announce "1 page matches", "N pages match", "No pages match", "Showing the first 50 pages" or "Search is unavailable". (US-2)
- AC-25: While results show, when a page changes on disk, the board shall fetch the results again without showing the skeleton. (US-4)
- AC-26: At 390 px, the results and their snippets shall wrap with no sideways page scroll. (US-1)

### Keyboard

- AC-27: When Down is pressed in the field, the board shall focus the first result. (US-2)
- AC-28: The results shall be one Tab stop, in which Up and Down move between results and Enter opens the focused one. (US-2)
- AC-29: When Escape is pressed on a result, the board shall focus the field. (US-2)
- AC-30: When Escape is pressed in the field, the board shall empty and close it and focus the search button. (US-2)
- AC-31: When a result opens a page, the board shall empty the field and focus the page's heading. (US-2)
- AC-32: The Keyboard shortcuts list shall name the wiki search in its "/" and Esc filter rows, and pages in its Ctrl or Cmd+P row. (US-2)

### While editing

- AC-33: While an editor is open, a search shall hide it and keep its text, and clearing the field shall show it again. (US-6)
- AC-34: When a result for another page is chosen with unsaved changes, the board shall ask before it leaves, and keep the edit and the results when the user keeps editing. (US-6)
- AC-35: While results show, E shall not open the editor. (US-6)

### The command palette

- AC-36: When the palette's text is not empty and is not a command, the palette shall list up to 10 matching pages under the matching tickets, under the label "Pages", each with the wiki icon, its title and its path. (US-3)
- AC-37: Up, Down and Enter shall treat ticket rows and page rows as one list, and Enter on a page shall open it and focus its heading, from any view. (US-3)
- AC-38: Page rows shall be added only after the ticket answer for the same text has arrived, so the highlighted row does not move. (US-3)
- AC-39: If the page search is slow or fails, then the palette shall list the tickets as it does today. (US-3)
- AC-40: When neither a ticket nor a page matches, the palette shall say "No ticket or page matches “TERM”. Try a code like CODE." (US-3)
- AC-41: The palette's field shall have the placeholder "Search tickets and pages" and the accessible name "Search tickets and pages, or type > for commands". (US-3)

### Command line, API, MCP and documentation

- AC-42: When `diskette wiki search QUERY [--limit N] [--json]` runs, diskette shall print each result's path, title and snippet, or "No pages match". (US-5)
- AC-43: When a client requests `GET /api/v1/wiki/search?q=QUERY&limit=N`, the server shall answer with the results as JSON, to a viewer without write access too. (US-5)
- AC-44: When an agent calls `wiki_search`, the MCP server shall answer as the API does, and its instructions shall name the tool. (US-5)
- AC-45: If a limit is not a positive whole number, then diskette shall refuse it with "limit must be a positive whole number". (US-5)
- AC-46: The project's wiki shall have a guide page that describes searching with "/" and with the palette, and the README shall no longer list wiki search as planned. (US-1, US-3)

The feature has no setting, no context menu entry and no bulk operation, and saves nothing in storage.

## Design

### The searched text

A new package `internal/wikitext` turns a page's Markdown into one line of plain text. It drops the front matter, the level-one heading that gives the title, HTML comments, HTML tags, reference definitions, fence lines and table delimiter rows. A link and an image become their text, and a `[[...]]` link its label or name. Heading, quote, list, task, table and emphasis marks go. Code keeps its characters as written, and `snake_case` keeps its underscores. Control characters go, because the server marks matches with two of them. The title is made plain the same way.

### The index

`internal/index/index.go` gains `wiki_pages` (path, modification time, size) and `wiki_fts` (`path UNINDEXED, title, body`), which share a row number. The schema version goes up by one, so an older database is deleted and rebuilt by `openLocked`. The same `refresh` that reads changed tickets reads each page whose modification time or size changed and drops the rows of pages that are gone. The list of pages comes from `Service.WikiStamps`, which already applies the rules of which files are pages. The `hash` column the ticket names is left out, since nothing would read it.

A page that cannot be read is left out and tried again at the next refresh. A wiki folder that cannot be listed leaves the rows as they are, and the search returns that error, so ticket commands keep working.

Measured on the repository's 55 pages: a first build in 45 ms, a refresh with no change in 1 to 2 ms, and a ranked search with its snippets in 1 to 50 ms.

### Queries

The query goes through `ftsQuery`, which quotes each word and matches it as a prefix, so no FTS5 operator is read from the user's text. A word of punctuation alone restricts nothing, and a query of punctuation alone finds nothing. NUL bytes become spaces, because SQLite refuses them.

### API, command line and MCP

A result is:

```json
{
  "path": "work/onboarding",
  "title": "Onboarding",
  "title_parts": [{"text": "Onboarding", "mark": true}],
  "snippet": [{"text": "…clone the "}, {"text": "shop", "mark": true}, {"text": " and run it…"}],
  "rank": 1
}
```

`title` and `title_parts` are plain text. `rank` is the position in the list, from 1. The answer is a JSON array, empty when nothing matches.

### The board

The Wiki header is a `SearchHeader` around the page title and the header's buttons. `WikiSearch` covers the page column while the field holds text. The page stays mounted underneath, hidden and inert, which keeps its scroll position and an open editor. The board asks for 51 results and shows 50, which tells it that there are more.

The palette asks for 10 pages beside its ticket search. It loads the page request on first use, so the board's first load grows by little.

### Tests

Go tests cover the plain text, the refresh and the order of results. One board test covers the order of the two palette requests, and one covers the search states. The MCP parity test gains `wiki_search`.

## Verification Plan

### VP-1: What matches and in what order (covers AC-1 to AC-10)

- **Preconditions:** a scratch project with pages that hold front matter, links, code, a table, accents, a title-only match and a sidebar.
- **Expectations:** matching, order and snippets follow the criteria.
- **Verified when:** the Go tests pass and a search of the scratch project shows each rule.

### VP-2: Staying current (covers AC-11 to AC-14)

- **Preconditions:** the same project.
- **Expectations:** every change is found by the next search.
- **Verified when:** a page created, edited, renamed and deleted outside diskette changes the next search, a symlink that leaves the wiki is not found, and a database of the previous version is rebuilt.

### VP-3: Search on the Wiki page (covers AC-15 to AC-35)

- **Preconditions:** the board on the scratch project in Chrome at 1440 px and 390 px, in the light, dark and retro themes.
- **Expectations:** the field, the results, the states, the keys and the editor behave as stated.
- **Verified when:** each criterion holds by mouse and by keyboard, with the Pages sheet, a dialog and a ticket open in turn, and nothing scrolls sideways.

### VP-4: The palette (covers AC-36 to AC-41)

- **Preconditions:** the same board.
- **Expectations:** tickets and pages share one list.
- **Verified when:** a page opens with Enter from the board and from the wiki with its heading focused, and a blocked page request leaves the tickets as they are.

### VP-5: Command line, API, MCP and documentation (covers AC-42 to AC-46)

- **Preconditions:** the same project and the repository.
- **Expectations:** the three give one list.
- **Verified when:** the same query gives the same paths in the same order from the command, the route and the tool, a bad limit is refused, and the guide page reads as stated.

## Amendments

None yet.
