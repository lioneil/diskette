---
title: Search wiki pages with full-text search
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, wiki]
points: 5
parent: DEV-0005
created: 2026-11-26T19:24:14+08:00
updated: 2026-12-28T22:08:23+08:00
rank: 180992
sprint: SPRINT-0013
---

### Goal

**As anyone using the board or an agent**, _I want to search the text of every wiki page_, **so that** _I can find the page that mentions a word without knowing its name or folder_.

### Need / Pain / Gain

The index has full-text search for tickets only: `tickets_fts` is an FTS5 table (`code UNINDEXED, title, body`) in `internal/index/index.go`, filled by `upsert` and queried through `ftsQuery`, which turns text into prefix matches. Pages are not indexed. The command palette finds tickets by code or title (`useCommandPaletteQuery`, whose `choose` opens a ticket), and no search reaches page text. The spec lists `wiki_search` among the MCP tools and the epic asks for FTS5 search.

### Business Value

The wiki is only useful when its answers can be found. With 55 pages today and more as the team writes, search replaces browsing the tree. It is VP-5's "search finds page text".

### Acceptance Criteria

1. [ ] **Given** pages under `docs/wiki/`, **when** the user types a word into the wiki's search field, **then** the matching pages are listed by relevance (title matches first), each with its title, path and a snippet of the text around the match with the matched words highlighted.
2. [ ] Each word matches as a prefix, as ticket search does, and a query of several words needs all of them.
3. [ ] A page created, edited, renamed or deleted by any means (the board, the CLI, an editor, a git pull) is found, or no longer found, on the next search, with no reindex command.
4. [ ] Code blocks are searchable, and the front matter and the Markdown syntax characters are not part of the indexed text.
5. [ ] The command palette (Ctrl or Cmd+P) lists matching pages under the matching tickets, marked with the wiki icon, and Enter opens the page.
6. [ ] `diskette reindex` rebuilds the page index with the ticket index, and a state database from an older schema is rebuilt on its own.
7. [ ] `diskette wiki search QUERY [--limit N]`, `GET /api/v1/wiki/search?q=...` and the MCP tool `wiki_search` return the same results as JSON.
8. [ ] A search with no match, or with only punctuation, returns an empty list and no error.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

"/" focuses the wiki's search field when the wiki is open, the same key the board, the Planning page and the Tickets page use for their filters (a row in `useShortcutTable.js` that is already labelled "Filter the board, the Planning page or the Tickets page", whose label gains "or search the wiki"). Escape clears the field. Ctrl or Cmd+P (the existing "Search tickets" row) also searches pages. "/" is not a browser-reserved key in a page and is skipped while typing in a field (`isTyping`).

#### Context menu entry

N/A: a result is a link, and its menu is the browser's.

#### Keyboard navigation

Tab reaches the search field, then the results as one stop. Down from the field enters the results, Up and Down move between them, Enter opens the page, and Escape returns to the field. After opening a result, focus goes to the page's heading. In the palette, the existing navigation applies.

#### Accessibility

The field is a `search` landmark with the label "Search the wiki". Results are a `listbox` with `aria-activedescendant` in the palette and a plain `list` of links on the wiki page. Highlighted words use `mark` with a background that keeps 4.5:1 contrast in both themes. The result count is announced through `useAnnounce` ("3 pages match"). No motion.

#### Components and styling

Reuses `SearchHeaderField` and `SearchInput` (`components/controls`), `HighlightedText`, `List`, `ListItem`, `EmptyMessage`, `SkeletonLines`, `useDebounce`, `useSearchInput` and `CommandPaletteDialog`. New: `WikiSearch.vue` and `WikiSearchResult.vue` in `components/wiki/`, and `useWikiSearch`. In Go: a `wiki_fts` FTS5 table (`path UNINDEXED, title, body`) and a `wiki_pages` table (path, mtime, size, hash) in `internal/index/index.go`, filled by the same `refresh` that scans tickets. The schema change makes older databases rebuild (`errSchema`, `Open`). Snippets come from FTS5's `snippet()`. The user approves a static mockup before the UI is built: the search field, results with highlights and no match, and the palette with page rows, 1440 px and 390 px, both themes.

#### Responsive layout

At 390 px the search field is in the wiki header above the page, results replace the page while a query is typed, and snippets wrap. No sideways page scroll.

#### Read-only board

Unchanged: search only reads, so every viewer can search and the server refuses nothing.

#### Empty, loading and error states

Loading shows `SkeletonLines` after 200 ms. No match: "No pages match" and a Clear button. An empty query shows the page tree again. A failed search shows "Search is unavailable" with Retry, and the tree stays usable. No toasts.

#### Live updates

The result list refetches when a page event arrives while a query is shown. The index itself refreshes on every search by an mtime scan of `docs/wiki/`, so a page edited in an editor is found without a watcher, as a ticket edited in an editor is.

#### CLI, MCP and API parity

All three ship here.

- CLI: `diskette wiki search QUERY [--limit N] [--json]`.
- API: `GET /api/v1/wiki/search?q=...&limit=...`.
- MCP: `wiki_search`, read-only, returning path, title, snippet and rank.
- `diskette reindex` (`internal/cli/reindex.go`) covers pages through `Index.Reset`.

#### Bulk operations

N/A: search returns a list that is read, not changed.

#### Documentation

`--help` for `wiki search`, and the wiki page that describes search (the "/" key and the palette). The MCP instruction text names `wiki_search`.

### Out of Scope

- Searching ticket comments, documents or sprint files (the index covers ticket titles and bodies only today).
- Fuzzy matching, stemming and synonyms beyond FTS5's tokenizer defaults.
- Saved searches and search history.
- Highlighting the match inside the opened page.

### Additional information

- Source: DEV-0005; DEV-0001 spec "Wiki" ("full-text search"), "On-disk model" (SQLite, FTS5) and "Interfaces" (`wiki_search`).
- Where: `internal/index/index.go` (the `tickets_fts` schema, `upsert`, `refresh`, `ftsQuery`, `Reset`), `internal/domain/reindex.go`, `web/src/composables/useCommandPaletteQuery.js`, `web/src/composables/useCommandPalette.js`.
- Design: mockup needed.
- Related: DEV-0124 (search the keyboard shortcuts), DEV-0085 (Planning search).
- Open questions: none.
- Checked against the code on 2026-12-28:
  - A new table changes the index format, so an older version running on the same project rebuilds the index each time, as in v0.4.0. The release notes ask users to restart their boards.
  - The first load of the board has about 260 bytes left of its 150 KB budget, so new code is loaded with the wiki page or when it is used.
