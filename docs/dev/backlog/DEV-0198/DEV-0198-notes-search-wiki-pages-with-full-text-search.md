# Notes on the search draft

## Choices a user could see, beyond the given decisions

- Sidebar and footer are left out of results, as the tree leaves them out. A word only in the footer is not findable.
- At most 50 results by default (CLI `--limit`, API `limit`, MCP `limit`). Above that the board says "Showing the first 50 pages". The palette lists 10.
- Only the first 256 KB of a page's plain text is searched (measured reason in the spec).
- Pages whose title holds every word come first, then bm25 with title weight 10.
- Highlight is `HighlightedText` with `color="primary"`: bold, no background.
- Title and title parts in results are plain text, so a title holding backticks reads without them, unlike the tree.
- `rank` is the position from 1.
- The query survives leaving the wiki and returning through G W or the sidebar (address `/wiki`), and is cleared by opening any named page.
- Choosing the result of the page being edited just returns to the editor, with no question.
- E does nothing while results show. N (new page) still works.
- The palette shows nothing about a failed page search.
- New strings: "Searching the wiki", "Search results", "Showing the first 50 pages", "Pages", "No ticket or page matches ...", placeholder "Search tickets and pages" (today "Search tickets by code or title"), the three shortcut labels, `reindex` short text, the guide page.

## Contradictions between the ticket, the decisions and the code

- Ticket: "A failed search ... the tree stays usable" and "at 390 px results replace the page", with no statement for 1440 px. Settled by decision 2.
- Ticket asks for `mark` with a background; the board's highlight has none. Decision 3 followed; the ticket's wording needs a change.
- Ticket: "Tab reaches the search field, then the results as one stop." In DOM order the tree comes between them at 1440 px. The draft keeps screen order and lets Down go straight to the results.
- Ticket names a `hash` column in `wiki_pages`; nothing would read it, so it is left out.
- Ticket says the field is a `search` landmark; no board search has one today, so `SearchHeader` gains an opt-in prop.
- Ticket says Escape "returns to the field" from results and "clears the field" in it; both kept.
- `choose` in `useCommandPaletteQuery.js` opens only tickets; `useWikiPageFocus` does not focus on mount, so opening a page from another view needs the `headingWanted` flag.
- The ticket's `refresh` wording means every ticket command also walks the wiki (1 to 2 ms for 55 pages), and the board's one-second watch walks it twice (`Service.Refresh` and `WikiStamps`). Not worth a change now.
- DEV-0199's ticket says the backlinks panel "goes in `WikiRail.vue`, which holds the outline". `WikiRail` is the left tree; the outline is in `WikiPage`. If DEV-0199 puts the panel in the rail, decision 2 ("backlinks are hidden") needs a `v-show` there.

## Doubts

- On a phone the Pages button is hidden while the field is open (the search header covers the row), so the tree is reachable only after clearing.
- `visibility: hidden` plus `inert` for the covered page is not yet tried in a browser. A Mermaid SVG or a child setting `visibility: visible` would show through.
- The initial bundle size could not be measured: the repository is read only for this draft. The palette change should be under 1 KB.
- A search on a large wiki: 2,200 pages gave 27 ms to rank and 210 ms with 50 snippets. A common word in a 256 KB page costs about 0.4 s.
- The DEV-0196 and DEV-0199 plans did not exist when this was drafted.
- Older and newer binaries on one project rebuild the index in turns, so the release notes should ask users to restart their boards. That note is not a task here.
- Existing bug found: a NUL byte in a ticket search query errors with "unterminated string". Page search guards it; ticket search is left as it is.

## Points

The ticket says 5. The work is a text extractor, an index table, three interfaces, a results view and the palette: 8 looks right.

## Probe

`probe/main.go` (build, refresh, search, punctuation, accents, 2,200 pages) and `probe/cost/main.go` (snippet cost by page size), on modernc.org/sqlite 1.64.0. The probe walks the wiki itself and strips less than the planned extractor.
