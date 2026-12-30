# Search wiki pages with full-text search

> **For agentic workers:** use the delegating skill (recommended) or the executing skill to build this task by task.

**Goal:** the text of every wiki page is searched from the Wiki page, the command palette, the command line, the API and MCP.

**Architecture:** a new pure package `internal/wikitext` turns a page into plain text. The index holds it in an FTS5 table that the existing `refresh` keeps current, and `Service.SearchWiki` answers the API, the command line and MCP. On the board, a search header in the Wiki header covers the page column with results, and the palette lists pages under tickets.

**Tech stack:** Go standard library and modernc.org/sqlite 1.64.0 as pinned; Vue 3 with the board's own components. No new dependency.

## Global constraints

- This work builds on the plans that edit, link, rename and show backlinks of wiki pages being built. Before starting, read again: `internal/index/index.go`, `internal/api/api.go`, `internal/cli/wiki.go`, `internal/mcpserver/server.go`, `tools.go` and `server_test.go`, `internal/mdlink/mdlink.go` (`CodeRanges`), `internal/wikilink/wikilink.go` (`Find`), `web/src/components/wiki/WikiMainWindow.vue`, `WikiPage.vue` and `WikiRail.vue`, `web/src/composables/useWikiEditing.js`, `useWikiShortcuts.js`, `useWikiPageFocus.js` and `useShortcutTable.js`, `web/tests/useShortcutTable.test.js`, `README.md`, `docs/wiki/home.md` and `sidebar.md`. Read where the backlinks panel is mounted: results must cover it, so if it is outside `WikiPage`, move it into the covered box of Task 4.
- Exact strings are the ones in this plan. No em or en dashes in any of them.
- The server sends text parts, never markup, and the board never uses `v-html` for a result.
- The query is kept in memory only.
- The board's first load stays within 155 KB (`web/scripts/compress.mjs`), and was 146 KB after the double-bracket links. `WikiSearch`, `WikiSearchResult` and `useWikiSearch` are in the wiki page's chunk. The palette changes are in the first load: it imports `@/api/wiki.js` and `useWikiPages.js` with `import()` only. If the build is over the budget, stop and report.
- Tests: only those named here. Existing tests stay green.
- Test data and documentation use the key `ABC`.

## Code grounding

### Go

- Create: `internal/wikitext/wikitext.go`: a page's Markdown as plain text.
  - **Reuse:** `mdlink.CodeRanges` and `mdlink.Find` in `internal/mdlink/mdlink.go`, `wikilink.Find` in `internal/wikilink/wikilink.go`, `store.Parse` in `internal/store/doc.go:42` for front matter, as `mdlink.Title` does. No existing unit strips Markdown; `mdlink` cannot hold it, because `wikilink` imports `mdlink`.
  - **Events and docs:** a doc comment on every exported name.
  - **Tests:** `internal/wikitext/wikitext_test.go`: it decides what is found.
- Modify: `internal/index/index.go`: the two tables, `schemaVersion`, `refresh`, `Reset` and `Refresh`.
  - **Reuse:** `upsert` and `remove` (a shared row number), `refresh`'s map of what is known, `ftsQuery`.
  - **Shared defaults:** `Open` has three callers: `domain.Open`, `domain.OpenBriefly` and `importer.go:115`. The importer sets no page source, so its `Reset` empties the pages and the next refresh reads them again.
- Create: `internal/index/pages.go`: `SetPages`, the page part of a refresh and `SearchPages`.
  - **Tests:** `internal/index/pages_test.go`.
- Modify: `internal/domain/wiki.go`: `PageStamp` becomes an alias of `index.PageStamp`.
  - **Shared defaults:** `WikiStamps` and `announcePages` in `internal/httpserver/events.go` keep their code.
- Create: `internal/domain/wikisearch.go`: `SearchWiki` and the two functions the index reads pages with.
  - **Reuse:** `WikiStamps`, `readPage` and `reserved` in `wiki.go`.
- Modify: `internal/domain/service.go`: `newService` (line 76) calls `SetPages`.
- Modify: `internal/api/api.go`: `TextPart` and `WikiResult`, beside `WikiContent`.
- Modify: `internal/httpserver/server.go` (the routes near line 100) and `api.go`: `searchWiki`.
  - **Reuse:** `s.read`, as `wikiPages` (`api.go:81`), which refreshes first.
- Modify: `internal/cli/wiki.go`: `wikiSearchCmd` and the usage line of `wikiCmd`.
  - **Reuse:** `wikiListCmd` for the form, `a.fresh()` as `wikiDeleteCmd` does, `paintFor` in `color.go`.
- Modify: `internal/cli/reindex.go`: the short text.
- Modify: `internal/mcpserver/server.go` and `tools.go`: `wiki_search` and the instructions.
  - **Reuse:** `wikiList` and `h.call`, which refreshes first.
  - **Tests:** `server_test.go`: the tool names and one parity case beside `wiki_get`.

### Board

- Create: `web/src/composables/useWikiSearch.js`: the query, the request and the state of the results.
  - **Reuse:** `useTicketSearch.js` for the turn counter and the debounce, `useWikiPages.js` for module state, `useLiveUpdates` (`lastPage`, `reloaded`), `useAnnounce`. `useTicketSearch` searches tickets and belongs to the palette, so it does not fit.
  - **Composable state:** a module-level `query`; watchers and timers in the caller's scope, cleared with `onScopeDispose`.
  - **Storage:** none.
  - **Tests:** `web/tests/useWikiSearch.test.js`: the states and the stale answer.
- Create: `web/src/components/wiki/WikiSearch.vue`: the results column and its states.
  - **Props:** `search`, the object `useWikiSearch` returns; no factory holds it.
  - **Reuse:** `SkeletonLines`, `EmptyMessage`, `Button`, `List`, `ListItem`.
  - **Tier and composition:** container; `Block` > `List` > `ListItem` > `WikiSearchResult`. No native element; a `Flex` around a message and its button passes `gap="small"`.
  - **Classes:** `wiki-search` as a prefix; a search of `web/src` finds nothing.
  - **Events and docs:** `pick(path)`, `clear`, `retry`, `leave` with a call-signature `@type`.
- Create: `web/src/components/wiki/WikiSearchResult.vue`: one result.
  - **Props:** `result`.
  - **Reuse:** `HighlightedText` with `color="primary"`, `RouterLink`, `useWikiPages().routeFor`.
  - **Tier and composition:** molecule.
  - **Classes:** `wiki-search-result`.
- Modify: `web/src/components/wiki/WikiMainWindow.vue`: the header and the covered page.
  - **Reuse:** `SearchHeader` as `web/src/components/tickets/TicketsHeader.vue` uses it, with `PageHeader wrap` and `PageHeaderTitle`.
  - **Classes:** `wiki-main-window-content` and `wiki-main-window-covered`.
- Modify: `web/src/components/shells/SearchHeader.vue` and `web/src/components/controls/SearchHeaderField.vue`: a search landmark on request.
  - **Props:** `landmark` (Boolean) on `SearchHeader` and `landmarkAriaLabel` (String) on `SearchHeaderField`; no factory holds either.
  - **Shared defaults:** `BoardToolbar.vue`, `TicketsHeader.vue`, `PlanningHeader.vue` and `EpicsHeader.vue` pass neither and are unchanged.
- Modify: `web/src/composables/useWikiShortcuts.js` and `useWikiEditing.js`.
- Modify: `web/src/composables/useWikiRevisit.js` and `useWikiPageFocus.js`: a request for heading focus that a page not yet mounted still receives.
  - **Shared defaults:** `revisits` and `revisit` are unchanged for `useMarkdown`, `useWikiPagesSheet` and `useWikiScroll`.
- Modify: `web/src/composables/useTicketSearch.js`, `useCommandPaletteQuery.js`, `useCommandPalette.js` and `web/src/components/command/CommandPaletteDialog.vue`.
  - **Reuse:** the row markup and `SectionLabel` of the dialog; `IconBookOpenText`, the icon of "Go to the wiki" in `useCommands.js`.
  - **Classes:** `command-palette-dialog-row-path`; a search of `web/src` finds nothing.
  - **Tests:** `web/tests/useTicketSearch.test.js`.
- Modify: `web/src/composables/useShortcutTable.js`: three labels.
  - **Tests:** `web/tests/useShortcutTable.test.js` quotes them at lines 47 to 70.
- Modify: `web/src/api/wiki.js`: `searchPages`.
- Layers: server, API, CLI, MCP and board change.

### Documents

- Create: `docs/wiki/guide/searching.md`.
- Modify: `docs/wiki/home.md`, `docs/wiki/sidebar.md`, `docs/wiki/guide/ai-agents-and-mcp.md` (both tool tables), `README.md` (the wiki feature line, the `wiki` command row, and the line under Planned), and `docs/wiki/guide/commands.md`, which `go run ./scripts/commandpage` writes.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-10, AC-15, AC-17 to AC-23, AC-26, AC-46 | VP-1, VP-3, VP-5 | Task 1, Task 3, Task 4, `wikitext_test.go`, `pages_test.go` |
| US-2 | AC-16, AC-24, AC-27 to AC-32 | VP-3 | Task 4 |
| US-3 | AC-36 to AC-41, AC-46 | VP-4, VP-5 | Task 5, `useTicketSearch.test.js` |
| US-4 | AC-11 to AC-14, AC-25 | VP-2, VP-3 | Task 2, Task 4, `pages_test.go` |
| US-5 | AC-1, AC-3, AC-8, AC-9, AC-42 to AC-45 | VP-1, VP-5 | Task 2, Task 3, the MCP parity case |
| US-6 | AC-33, AC-34, AC-35 | VP-3 | Task 4 |

## Phase 1: search outside the board

A script or an agent can search the pages.

### Task 1: The plain text of a page

**Kind:** core: it decides what is found.

**Breaking cases:** `[the guide](guide/setup.md)` must not be found by `setup` (targets an address left in the text); a fenced block holding `**bold** [x](y)` keeps every character (targets syntax stripped from code).

**Files:**

- Create: `internal/wikitext/wikitext.go`
- Test: `internal/wikitext/wikitext_test.go`

**Interfaces:**

```go
// Body is the searchable text of a page: one line, without front matter, the title heading or Markdown syntax.
func Body(content string) string
// Inline is one line of Markdown, such as a title, as plain text.
func Inline(text string) string
```

- [ ] **Step 1: The frame of `Body`.** In order:

  1. Remove the byte order mark, turn `\r\n` into `\n`, and take `store.Parse`'s body when it parses.
  2. Replace each `wikilink.Find` match with its label, else its name, else its heading.
  3. Swap each `mdlink.CodeRanges` range for a placeholder. A comment is stored as a space. A code span is stored without its backtick runs. A fenced block is stored without its first line and its closing fence line.
  4. Drop the first line matching `^ {0,3}#[ \t]+\S`, the heading `mdlink.Title` reads.
  5. Run the line and inline rules of Step 2.
  6. Put the placeholders back, turn control characters into spaces and join `strings.Fields` with one space.

- [ ] **Step 2: The rules.**

  - Links: each `mdlink.Find` link with `Open >= 0` becomes its `Text`, from the last to the first, and the pass runs twice for an image inside a link. `<scheme:...>` becomes the address. `][ref]` becomes `]`.
  - Lines dropped: a reference definition (`^ {0,3}\[[^\]]+\]:`), a table delimiter row (only `|`, `-`, `:` and spaces, with a `-`), and a rule or setext underline (a line of three or more `-`, `*`, `_` or `=`).
  - Line starts removed: `>` markers, `#` to `######` with a space (and a closing run of `#`), a list marker `-`, `*`, `+`, `1.` or `1)`, and a task box `[ ]` or `[x]`.
  - A line starting with `|` has each unescaped `|` turned into a space.
  - A backslash before punctuation is removed and the character is kept from the rules below.
  - HTML tags are removed only for the tag names listed in `web/src/composables/useHints.js:8`, so a placeholder such as `<username>` stays. Entities are decoded with `html.UnescapeString`.
  - Brackets `[` `]` left by a reference link are removed.
  - A run of `*` or `_` is removed unless it has white space on both sides. A run of `_` between two letters or digits stays. A run of two `~` is removed.

- [ ] **Step 3: The test,** one table: front matter; the title heading; `[text](url)`, `![alt](url)`, `[[Name|label]]`; a comment; `<details>` and `<username>`; a fence with its info string; a code span holding `*.go`; `snake_case_name`, `2 * 3`, `__bold__`; a table with `\|`; a task list; a control character.
- [ ] **Step 4:** break the fence rule once, watch the table fail, restore it.

  ```
  go test ./internal/wikitext/
  ```

- [ ] **Step 5: Commit:** `feat: read the plain text of a wiki page`

### Task 2: The page index and the search

**Kind:** core.

**Breaking cases:** a page deleted and a page of the same name added again must be found once (targets an orphan row in `wiki_fts`); a corrupt database rebuilt inside `Refresh` must still index pages (targets the page source lost by `*ix = *fresh`).

**Files:**

- Create: `internal/index/pages.go`, `internal/domain/wikisearch.go`
- Modify: `internal/index/index.go`, `internal/domain/service.go`, `internal/domain/wiki.go`, `internal/api/api.go`
- Test: `internal/index/pages_test.go`

**Interfaces:**

```go
// package index
type PageStamp struct{ Modified, Size int64 }
func (ix *Index) SetPages(stamps func() (map[string]PageStamp, error), read func(page string) (title, body string, err error))
func (ix *Index) SearchPages(query string, limit int) ([]api.WikiResult, error)

// package api
type TextPart struct {
	Text string `json:"text"`
	Mark bool   `json:"mark,omitempty"`
}
type WikiResult struct {
	Path       string     `json:"path"`
	Title      string     `json:"title"`
	TitleParts []TextPart `json:"title_parts"`
	Snippet    []TextPart `json:"snippet"`
	Rank       int        `json:"rank"`
}

// package domain
func (s *Service) SearchWiki(query string, limit int) ([]api.WikiResult, error) // limit 0 is 50
```

- [ ] **Step 1: The schema.** `schemaVersion` goes up by one. Add:

  ```sql
  CREATE TABLE wiki_pages (path TEXT PRIMARY KEY, mtime INTEGER NOT NULL, size INTEGER NOT NULL);
  CREATE VIRTUAL TABLE wiki_fts USING fts5 (path UNINDEXED, title, body);
  ```

  `Reset` empties both.
- [ ] **Step 2: The refresh.** Inside `refresh`'s transaction, after the tickets, when a source is set: clear `ix.pageErr`; call `stamps`, and on an error keep it in `ix.pageErr` and leave the rows. Otherwise, for each page whose stamp differs from its row, delete its rows and, when `read` succeeds, insert both with one row number. A page whose read fails gets no row. Delete the rows of pages `stamps` no longer lists. The body is cut to `256 << 10` bytes at a rune boundary. `Changes` does not report pages. In `Refresh`, copy the source to `fresh` before `*ix = *fresh`.
- [ ] **Step 3: The search.** Return `ix.pageErr` when set. `match := ftsQuery(strings.ReplaceAll(query, "\x00", " "))`; an empty match returns an empty, non-nil slice. First the row numbers:

  ```sql
  SELECT rowid FROM wiki_fts WHERE wiki_fts MATCH ?1
  ORDER BY rowid IN (SELECT rowid FROM wiki_fts WHERE wiki_fts MATCH ?2) DESC, bm25(wiki_fts, 0, 10.0, 1.0), path
  LIMIT ?3
  ```

  `?2` is `title : (` + match + `)`. Then, for each, one row:

  ```sql
  SELECT path, highlight(wiki_fts, 1, char(2), char(3)), snippet(wiki_fts, 2, char(2), char(3), '…', 20)
  FROM wiki_fts WHERE wiki_fts MATCH ?1 AND rowid = ?2
  ```

  Skip a row that is gone. Split both strings at characters 2 and 3 into parts; an empty string gives an empty, non-nil slice. `Title` is the title parts joined, and `Rank` the position from 1. Selecting the snippets in the ranking statement was rejected: it draws one for every match.
- [ ] **Step 4: The domain.** `SetPages` gets `WikiStamps` without `sidebar` and `footer`, and a function returning `wikitext.Inline(p.Title)` and `wikitext.Body(p.Content)` of `readPage`. `SearchWiki` refuses a negative limit with `fail.Validation` "limit must be a positive whole number", takes 0 as 50 and returns `ix.SearchPages`.
- [ ] **Step 5: The test** in `pages_test.go`, with an in-memory source: a title match before a body match that names the word many times; every word required; `!!!` gives an empty list; a changed stamp is read again and an unchanged one is not; a removed page is gone; a new `schemaVersion` mismatch rebuilds; a failing `stamps` keeps ticket refresh working and fails the search.
- [ ] **Step 6:** remove the `rowid IN` term of the order once, watch the order case fail, restore it.

  ```
  go test ./internal/index/ ./internal/domain/
  ```

- [ ] **Step 7: Commit:** `feat: index and search the text of wiki pages`

### Task 3: API, command line, MCP and documents

**Kind:** peripheral: each calls Task 2.

**Breaking cases:** `?limit=abc` and `--limit 0` must be refused (targets a bad number read as the default); a search right after `git mv` of a page must give the new path (targets a command that does not refresh).

**Files:**

- Modify: `internal/httpserver/server.go`, `internal/httpserver/api.go`, `internal/cli/wiki.go`, `internal/cli/reindex.go`, `internal/mcpserver/server.go`, `internal/mcpserver/tools.go`
- Modify: `README.md`, `docs/wiki/home.md`, `docs/wiki/sidebar.md`, `docs/wiki/guide/ai-agents-and-mcp.md`, `docs/wiki/guide/commands.md`
- Create: `docs/wiki/guide/searching.md`
- Test: `internal/mcpserver/server_test.go`

- [ ] **Step 1: The route.** `GET /api/v1/wiki/search` reads `q` and `limit`. A `limit` that is present and is not a whole number of at least 1 answers the validation error above.
- [ ] **Step 2: The command.** `diskette wiki search QUERY [--limit N]`, one argument. Short: "Search the text of the wiki pages". Long: "Lists the pages whose title or text holds every word of QUERY, each word matched as a prefix. Pages whose title holds every word come first. The sidebar and footer are not searched." Examples: `diskette wiki search "sprint capacity"` and `diskette wiki search deploy --limit 5 --json`. Flag: `--limit`, default 50, "the most pages to list"; a value below 1 is refused with the error above. Output per result: the path in bold, a tab and the title; then the snippet indented by two spaces, marked parts in bold, left out when empty. No result prints "No pages match". The usage line of `wiki` gains `search`.
- [ ] **Step 3: The tool.** `wiki_search`, read-only, description "Search the text of the wiki pages. Every word must match, as a prefix." Inputs: `query` "the words to find" and `limit` (omitempty) "the most pages to return, 50 when left out". The instructions gain "wiki_search finds pages by their text." after the sentence that names `wiki_list`.
- [ ] **Step 4: Reindex.** The short text becomes "Rebuild the index from the ticket files and wiki pages".
- [ ] **Step 5: The documents.** `searching.md` has front matter `publish: true` and this text:

  ```
  # Searching the wiki

  The board searches the text of every page under `docs/wiki/`. On the Wiki page, press `/` or the magnifier in the header and type. The results replace the page while the field holds text. Down moves into the results, Enter opens one and Escape returns to the field.

  The command palette (Ctrl or Cmd+P) lists matching pages under the matching tickets.

  From a terminal, run `diskette wiki search "QUERY"`. Agents use the `wiki_search` tool.

  Each word matches the start of a word on the page, and a page needs all of them. Pages whose title holds every word come first. The sidebar and the footer are not searched. Only the first 256 KB of a very long page is searched.
  ```

  Add `[Searching the wiki](guide/searching.md)` to the sidebar after Ticket files (after Linking pages when it is there), and to the home page with "find a page by its text.". Add `wiki_search` to both tables of the MCP guide. In the README, the wiki feature line gains "Search finds any word on any page.", the `wiki` command row gains "search" in its list of verbs, and the line under Planned becomes "A history of wiki pages." (keep what an earlier change already made of it). Then:

  ```
  go run ./scripts/commandpage
  ```

- [ ] **Step 6:**

  ```
  go test ./...
  ```

- [ ] **Step 7: Commit:** `feat: search wiki pages from the command line, the API and MCP`

### Testing

- [ ] **Unit** · `internal/wikitext/wikitext_test.go` and `internal/index/pages_test.go`.
- [ ] **Feature** · the MCP tool list and parity case.
- [ ] **Verification** · Spec VP-1, VP-2 and VP-5.

##### Manual *(covers VP-1, VP-2, VP-5)*

In a scratch project with the key `ABC`, its own `XDG` folders and the board on port 7798.

1. Create `work/deploy.md` titled "Deploy", `work/notes.md` with "deploy" in a fenced block and in a link address of another word, `work/menu.md` with "Café", and `sidebar.md` with "deploy".
2. Run `wiki search deploy`. Expect `work/deploy` first, `work/notes` second and no sidebar.
3. Run it for `cafe`, `dep`, `deploy nothing` and `!!!`. Expect the menu page, both pages, and "No pages match" twice.
4. Add a word with an editor, rename the page with `mv`, then delete it, and search after each. Expect the word, the new path and no result.
5. Add a symlink in the wiki to a file outside it. Expect its words not to be found.
6. Send `deploy` to `/api/v1/wiki/search?q=deploy` with curl and to `wiki_search` through `diskette mcp`. Expect the same paths in the same order. Expect `limit=0` refused.
7. Set the schema version in `.diskette/state.sqlite` to `8` with `sqlite3`, or run the released binary once, then search. Expect the same results.
8. Stop the server and run `diskette forget` on the project.

## Phase 2: search on the board

### Task 4: Search on the Wiki page

**Kind:** peripheral: the request logic has its own test.

**Breaking cases:** typing while an editor is open, then Clear, must show the same unsaved text (targets an editor that is remounted); an answer for `dep` arriving after the one for `deploy` must be dropped (targets a stale list).

**Files:**

- Create: `web/src/composables/useWikiSearch.js`, `web/src/components/wiki/WikiSearch.vue`, `web/src/components/wiki/WikiSearchResult.vue`
- Modify: `web/src/api/wiki.js`, `web/src/components/wiki/WikiMainWindow.vue`, `web/src/components/shells/SearchHeader.vue`, `web/src/components/controls/SearchHeaderField.vue`, `web/src/composables/useWikiShortcuts.js`, `web/src/composables/useWikiEditing.js`, `web/src/composables/useShortcutTable.js`
- Test: `web/tests/useWikiSearch.test.js`, `web/tests/useShortcutTable.test.js`

**Interfaces:**

- `searchPages(query: string, limit: number): Promise<WikiResult[]>`: `GET /api/v1/wiki/search` with `URLSearchParams`.
- `useWikiSearch(): { query, term, state, results, hasMore, retry }`, where `term` is the trimmed query and `state` is `idle`, `waiting`, `loading`, `ready`, `empty` or `error`.

- [ ] **Step 1: The composable.** `query` is module state. On setup, clear it unless `route.path` is `/wiki`, so a named page is shown. Clear it on a change of `route.path` or `route.hash` to a wiki address, and on `revisits`. A term change starts a 150 ms debounce and a 200 ms timer; the list stays as it was until the answer or the timer, then `loading` shows. With no answer yet the state is `waiting`, which draws nothing. Ask for 51, keep 50, set `hasMore`. Only the latest request writes. On `lastPage` (debounced 150 ms) and `reloaded`, fetch again without the timer, and keep the list if that fails.
- [ ] **Step 2: The announcements,** 500 ms after an answer and only when the sentence changes or the term did: "1 page matches", "N pages match", "No pages match", "Showing the first 50 pages" (when `hasMore`) and "Search is unavailable".
- [ ] **Step 3: The results.** `WikiSearch` is a scroller with a column of the width and padding of `.wiki-page-column`, scrolled to the top on a new term. By state: `SkeletonLines` with `aria-busy="true"` and `aria-label="Searching the wiki"`; "Search is unavailable" with a Retry button; "No pages match" with a Clear button; the list with `aria-label="Search results"`, and under it "Showing the first 50 pages" when `hasMore`.
- [ ] **Step 4: One result.** A `RouterLink` to `routeFor(path)` as a block: the title from `title_parts`, the path under it in `var(--text-dim)`, then the snippet clamped to two lines with `-webkit-line-clamp: 2`. `aria-labelledby` names the title; `aria-describedby` names the path and the snippet. `overflow-wrap: anywhere`.
- [ ] **Step 5: The list's keys.** One result has `tabindex="0"`, the rest `-1`. Down and Up move and stop at the ends. Escape calls `preventDefault` and emits `leave`. Enter is the link's own. `WikiSearch` exposes `focusFirst()`. When a live update removes the focused result, focus the one at its place, else emit `leave`.
- [ ] **Step 6: The header.** In `WikiMainWindow`: `PageHeader wrap` > `SearchHeader v-model="query" aria-label="Search the wiki" shortcut="/" wrap landmark :hide-button="!hasPages"`, with `PageHeaderTitle` "Wiki" in the default slot and the header's buttons in `append`. `@keydown` on it: Down from its `input` with results calls `focusFirst()` and `preventDefault`. `leave` calls the header's `open()`. `clear` calls `open()` and then empties the query, in that order, so focus is in the field when the button goes. `retry` calls `open()` and `retry()`.
- [ ] **Step 7: The landmark.** `SearchHeader` passes `landmarkAriaLabel` to its field when `landmark` is set. `SearchHeaderField`'s root then has `role="search"` and that `aria-label`.
- [ ] **Step 8: The covered page.** A relative box holds `WikiPage` and, while `term` is not empty, `WikiSearch` over it. `WikiPage` gets the class `wiki-main-window-covered` (`visibility: hidden`) and `inert`. It stays mounted and laid out, which keeps its scroll position and the editor. `v-show` was rejected for that reason.
- [ ] **Step 9: A pick.** A plain click or Enter on a result whose `routeFor` is the current `route.path` empties the query, awaits `nextTick` and calls the page's `focusHeading`, which puts the cursor back in an open editor. Any other page is the router's move: the existing guard asks about unsaved changes, the route change empties the query and `useWikiPageFocus` focuses the heading.
- [ ] **Step 10: Keys that reach the covered page.** `useWikiShortcuts` does not run `edit` while the term is not empty. `edit` in `useWikiEditing` empties the query first, so Edit in a tree row's menu shows the editor.
- [ ] **Step 11: The shortcut labels.**

  | Row | Label | With sprints off |
  |---|---|---|
  | Ctrl or Cmd+P | Search tickets and pages | the same |
  | / | Filter the board, the Planning page or the Tickets page, or search the wiki | Filter the board or the Tickets page, or search the wiki |
  | Esc | Clear the filter on the board, the Planning page or the Tickets page, or the wiki search | Clear the filter on the board or the Tickets page, or the wiki search |

  Update the quoted labels in the test.
- [ ] **Step 12: The test** in `useWikiSearch.test.js` with fake timers: no skeleton at 199 ms and one at 201 ms; a late answer for an earlier term is dropped; 51 results give 50 and `hasMore`; a failure gives `error` and `retry` recovers. Break the stale check once, watch it fail, restore it.
- [ ] **Step 13: Check in Chrome** at 1440 px and 390 px, in Light, Dark, Retro Light and Retro Dark: hover and focus of a result; the highlight's contrast on the page and on the hover color; a Mermaid diagram on the covered page stays hidden; "/" with the Pages sheet, the New page dialog, the palette, the drawer and the phone sidebar open; Tab from the field and out of the last result; Escape on a result, then in the field; the scroll position after Clear, on a page and in an editor; a result chosen with unsaved changes, both answers; no sideways scroll.
- [ ] **Step 14: Commit:** `feat(web): search the wiki from its header`

### Task 5: Pages in the command palette

**Kind:** peripheral: the merge of two requests has a test.

**Breaking cases:** pages answering before tickets must not move the highlight when the tickets arrive (targets rows inserted above the highlighted one); a page search that fails must leave the ticket rows (targets one `catch` for both).

**Files:**

- Modify: `web/src/composables/useTicketSearch.js`, `useCommandPaletteQuery.js`, `useCommandPalette.js`, `useWikiRevisit.js`, `useWikiPageFocus.js`, `web/src/components/command/CommandPaletteDialog.vue`
- Test: `web/tests/useTicketSearch.test.js`

**Interfaces:**

- `useTicketSearch` also returns `pageItems` (`{ label, path, title_parts }`, where `label` is `page:` and the path, which `useListNavigation` tells rows apart by) and `pagesMissing` (the page answer for the term failed). `items` is the ticket rows, then `pageItems`.
- `useCommandPalette().openPage(path): Promise<void>`
- `useWikiRevisit()` also returns `headingWanted` and `wantHeading()`.

- [ ] **Step 1: The request.** Beside the ticket search, `(await import('@/api/wiki.js')).searchPages(text, 10)`, with its own turn check and its own `catch`. The ticket search does not wait for it. `pageItems` is empty unless `searched` is true and the page answer is for the same term.
- [ ] **Step 2: The dialog.** The `group` label shows while there are ticket rows, and a second `SectionLabel` "Pages" with `role="presentation"` before the page rows. A page row has the id `pal-o-` and `ticketItems.length + i`, `IconBookOpenText` with the class `command-palette-dialog-row-icon`, the title with `HighlightedText`, and the path in `command-palette-dialog-row-path` (dim, 12px, ellipsis, right aligned, shown on a phone too). The empty message: none while a page row shows or the page answer is pending; "No ticket or page matches “TERM”. Try a code like CODE." when both answered with nothing; today's "No ticket matches" sentence when the page search failed.
- [ ] **Step 3: The strings.** Placeholder "Search tickets and pages"; `aria-label` "Search tickets and pages, or type > for commands".
- [ ] **Step 4: Choosing.** `choose` calls `openPage(item.path)` for an item with a `path`. `openPage` closes the overlay with `restore: false`, imports `useWikiPages`, and pushes `routeFor(path)`. When the push succeeds or is a duplicate, call `wantHeading()`, and `revisit()` for a duplicate. A push the edit guard cancels does neither. `useRouter()` is called in `useCommandPalette`'s own body.
- [ ] **Step 5: The focus.** `useWikiPageFocus` watches `headingWanted` with `immediate: true`; when set, it clears it, marks the page as opening and calls `focusHeading`.
- [ ] **Step 6: The test.** Mock `@/api/wiki.js`. Cases: pages appear only after the ticket answer; a rejected page search keeps the ticket rows; no page request in command mode. Then:

  ```
  npm --prefix web run lint
  ```

  ```
  npm --prefix web test
  ```

  ```
  npm --prefix web run build
  ```

  The build must print an initial size within 155 KB.
- [ ] **Step 7: Check in Chrome:** Enter on a page from the board, from Tickets, from another wiki page, from the same page, and over an edited page; a long title and path at 390 px; Ctrl+P with the drawer open on the wiki.
- [ ] **Step 8: Commit:** `feat(web): list wiki pages in the command palette`

### Testing

- [ ] **Unit** · `web/tests/useWikiSearch.test.js`, `useTicketSearch.test.js`, `useShortcutTable.test.js`.
- [ ] **Feature** · N/A: no browser test suite; the Manual covers the board.
- [ ] **Verification** · Spec VP-3 and VP-4.

##### Manual *(covers VP-3, VP-4)*

The scratch project of Phase 1, on port 7798, in Chrome.

1. Walk the criteria AC-15 to AC-41 with the steps of Task 4 Step 13 and Task 5 Step 7.
2. With results shown, edit a page from a terminal. Expect the list to follow with no skeleton.
3. Block `/api/v1/wiki/search` in the browser. Expect "Search is unavailable" with the tree usable, and the palette's tickets as before. Unblock and press Retry.
4. Open the board over the network address without `--allow-writes`. Expect search to work.
5. Stop the server and the browser, and run `diskette forget` on the project.

## User Testing Guide

*Needs you: nothing.*

### Setup

1. The agent leaves a demo board at http://127.0.0.1:7798 on the Git project `/tmp/diskette-demo`, with the build of this work installed as `diskette`. The demo is shared by all the wiki tickets of this sprint and has the key `ABC`. For this guide it holds a ticket "Ship the deploy script" and these pages: `home.md`, a sidebar, `work/deploy.md` titled "Deploy", `work/onboarding.md` (long, with "deploy the shop" near its end and `npm run shop` in a code block), and `work/menu.md` with "Café".

### Walkthrough *(covers VP-3, VP-4, VP-5)*

1. Open http://127.0.0.1:7798/wiki/work/onboarding and scroll to the middle.
2. Press `/` and type `deplo`. Expect "Deploy" first and "Onboarding" second, each with its path and a snippet with the word in bold.
3. Press Down, then Down, then Up. Expect the focus on "Deploy".
4. Press Escape. Expect the focus back in the field.
5. Press Escape again. Expect the page at the middle, where you left it.
6. Press `E`, type a word in the text, then press the magnifier and type `cafe`. Expect the menu page listed and the editor gone.
7. Press Clear search in the field. Expect the editor with your word.
8. Type `deploy` in the search again and choose "Deploy". Expect the question about unsaved changes. Keep editing, then clear the field.
9. Press Escape in the editor and discard. Then search `zzz`. Expect "No pages match". Press Clear.
10. Open the board with `G` then `B`, press Ctrl and P, and type `deploy`. Expect the ticket, then "Pages" with both pages.
11. Press Down to "Deploy" under Pages and press Enter. Expect the page with its heading focused.
12. In a terminal, in `/tmp/diskette-demo`, run:

    ```
    diskette wiki search "run shop"
    ```

    Expect `work/onboarding`.
13. In the same folder, run:

    ```
    mv docs/wiki/work/menu.md docs/wiki/work/lunch.md
    ```

14. Search `cafe` on the board. Expect the path `work/lunch`.

### Cleanup

1. The demo stays until all the wiki tickets are reviewed. The agent then stops its board and runs `diskette forget` on it.
