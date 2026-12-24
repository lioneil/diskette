---
title: Read wiki pages through CLI, API and MCP
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, wiki]
points: 5
parent: DEV-0005
created: 2026-11-26T19:24:13+08:00
updated: 2026-12-24T15:19:08+08:00
links: {blocks: [DEV-0193]}
rank: 18998
sprint: SPRINT-0011
resolved: 2026-12-24T15:19:08+08:00
---

### Goal

**As an agent or a developer using the CLI**, _I want to list and read the wiki's pages through `diskette wiki`, the API and MCP_, **so that** _I can use the project's notes without opening the files by hand, with the same JSON everywhere_.

### Need / Pain / Gain

`docs/wiki/` already holds 33 pages (the coding guide in `docs/wiki/coding/`, the team's notes in `docs/wiki/work/`, two spike reports), but Diskette has no idea they are pages. The only code that knows the folder is `serveRoots` in `internal/httpserver/files.go`, which serves the files as raw bytes, and `LinkRoots` in `internal/config/config.go`, which lists it as a link root. An agent reads a page by guessing its path, and the web board cannot list pages at all. Every later wiki slice needs a page service that lists pages, names them and reads them with a content hash.

### Business Value

One domain service that every interface calls, as the spec's architecture requires (`internal/domain/` holds the wiki service). The browser, the search index, the link resolver and the MCP tools all build on it, so the page rules (what a page name is, which names are reserved, how the title is found) are written once. An agent can read the wiki today through `wiki_get`.

### Acceptance Criteria

1. [x] **Given** a project with pages under `docs/wiki/`, **when** `diskette wiki list` runs, **then** it prints one row per page with its path (the file path under `docs/wiki/` without `.md`, such as `coding/vue/components`), its title and its last-modified time, in path order, and `--json` returns the same rows.
2. [x] A page's title is the text of its first level-one heading outside a code fence, and its file name without the folder when it has none.
3. [x] `diskette wiki show PAGE` prints the page's Markdown, and `--json` returns the path, title, content and a content hash (`store.HashBytes`) that a write sends back.
4. [x] `home`, `sidebar` and `footer` at the top of `docs/wiki/` are reserved page names. They are listed and read like any page, flagged `reserved: true` in the JSON, and a nested `coding/home` is an ordinary page.
5. [x] A page that does not exist fails with the not-found error (exit 2, HTTP 404) and a hint that names the closest existing page path.
6. [x] A path with `..`, a leading dot in any segment, a backslash, or a symlink that leaves `docs/wiki/` is refused with a validation error (exit 2, HTTP 422).
7. [x] `GET /api/v1/wiki/pages` and `GET /api/v1/wiki/pages/{path...}` return the list and a page, and the MCP tools `wiki_list` and `wiki_get` return the same JSON, checked by the contract test that already compares CLI, MCP and HTTP shapes.
8. [x] A page added, edited or deleted with an editor shows in the next `wiki list` or `wiki show`, with no reindex.

### Feature checklist

#### Settings entry

N/A: the wiki folder is fixed at `docs/wiki/`, as the spec's on-disk model says.

#### Keyboard shortcut

N/A: command line, API and MCP only.

#### Context menu entry

N/A: no browser UI.

#### Keyboard navigation

N/A: no browser UI.

#### Accessibility

N/A for the browser. The CLI table follows `internal/cli/table.go`: borderless, no colour when stdout is not a terminal or `NO_COLOR` is set.

#### Components and styling

N/A: no browser UI.

#### Responsive layout

N/A: no browser UI.

#### Read-only board

Reads are open to every viewer, as ticket reads are. The routes added here only read, so the server refuses nothing.

#### Empty, loading and error states

`wiki list` on a project with no `docs/wiki/` folder prints "No wiki pages" and exits 0. Errors use the standard envelope: "Page not found: coding/vue/componnts" with the hint "did you mean coding/vue/components?", and "Page path is not allowed" for a refused path. No toasts, since nothing changes.

#### Live updates

N/A: reads answer from the files on every call, with no cache to go stale. The browser's live refresh comes with the board's wiki page.

#### CLI, MCP and API parity

All three ship here.

- CLI: `diskette wiki list [--json]` and `diskette wiki show PAGE [--json]`, written in the style of `internal/cli/doc.go`.
- API: `GET /api/v1/wiki/pages` and `GET /api/v1/wiki/pages/{path...}` in `internal/httpserver`. Go's mux allows `{path...}` only as the last segment, so every page route is addressed this way and every other page action takes the page as a `page` query value.
- MCP: `wiki_list` and `wiki_get` in `internal/mcpserver/tools.go`, read-only like `doc_get` (registered with the `read` annotation at the top of `New` in `internal/mcpserver/server.go`). `wiki_get` returns the hash `wiki_write` will need.
- Shapes: new structs `WikiPage` and `WikiContent` in `internal/api/api.go`, beside `DocFile` and `DocContent`.

#### Bulk operations

N/A: a list command already returns every page, and reading is one page at a time.

#### Documentation

`diskette wiki --help`, `diskette wiki list --help` and `diskette wiki show --help`. The README's tour of the commands (DEV-0084) gains a Wiki line when that ticket ships. The MCP server's instruction text, set in `internal/mcpserver/server.go` (the `Instructions` option), names the two tools.

### Out of Scope

- Writing, renaming or deleting pages (the create, edit and delete ticket and DEV-0196).
- Resolving `[[links]]` (DEV-0195).
- The board's wiki page, history, search and backlinks.
- A folder-level page API: folders are only the path prefix of their pages.

### Additional information

- Source: DEV-0005; DEV-0001 spec sections "On-disk model" (`docs/wiki/`, reserved names), "Architecture" (the domain layer's wiki service) and "Wiki".
- Where: new `internal/domain/wiki.go`; reuses `mdlink.Files` (`internal/mdlink/mdlink.go`, lists every Markdown file under given roots in path order), `store.HashBytes` (`internal/store/doc.go`), `fail.New` with the Validation and NotFound kinds (`internal/fail/fail.go`) and the `doc_get` handler (`docGet` in `internal/mcpserver/tools.go`) as the pattern.
- Design: N/A, no browser UI.
- Related: every other ticket in this epic builds on this one. DEV-0034 (a ticket's history) and this epic's history ticket both use git but share no code beyond `internal/store/git.go`.
- Decisions: a page path is the folder path plus the file name, so `coding/vue/README` and `coding/README` are two pages named README, and a folder's `README.md` is also that folder's page.
- Open questions: none.
