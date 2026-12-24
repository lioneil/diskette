# Read wiki pages through CLI, API and MCP

The Markdown files under `docs/wiki/` become pages: `diskette wiki list` and `diskette wiki show PAGE`, `GET /api/v1/wiki/pages` and `GET /api/v1/wiki/pages/{path...}`, and the MCP tools `wiki_list` and `wiki_get` list and read them with the same JSON. One service in `internal/domain/wiki.go` holds the page rules, and every later wiki ticket calls it.

## Decisions

- **A missing page exits 2.** `ExitCode` in `internal/fail/fail.go` gives 2 for every not-found error, so the ticket's "exit 1" is corrected to 2.
- **The list and the page share their fields.** `WikiContent` embeds `WikiPage` and adds `hash` and `content`, so a page read alone also has its title, its modified time and its `reserved` flag, which the board's page header needs.
- **The modified time is the file's, in the field `updated`.** It is written as `modified` in `internal/domain/sprints.go` writes it. Git history was rejected: it is slow for a whole list and knows nothing of an unsaved edit.
- **Pages are sorted by page path.** `mdlink.Files` sorts by file path, where `a-b.md` comes before `a.md`; the service sorts again on the path without `.md`.
- **The list holds only pages that can be read.** A Markdown file whose name or folder starts with a dot or holds a backslash, a broken symlink and a symlink that leaves the wiki are left out, since `wiki show` would refuse or miss them. A page or a folder the user may not read is left out too, so one bad file never hides the rest; `wiki show` of that page gives the system's permission error (exit 1).
- **The title keeps its inline Markdown.** The heading's text is returned as written, without the `#` marks around it. The heading is an ATX one (`# Title`), and a `#` line in YAML frontmatter is not a heading.
- **Each page has one path.** Only the path the walk finds names a page, so a page behind a symlinked folder, or `HOME` for `home.md` on a disk that ignores case, is not found.
- **`docs/wiki` may be a symlink, with limits.** A link to the project folder, to a folder that holds it, or to a dotted folder inside it counts as no wiki, since it would show files `/files/` refuses.
- **The hint has a fallback.** `fail.Suggest` names a page within three edits; when there is none, the hint is `run diskette wiki list`.

## User Stories

**US-1. As a developer using the CLI**, _I want to list the wiki's pages and print one_, **so that** _I can read the project's notes from a terminal_. Where: this ticket.

**US-2. As an AI agent**, _I want to list and read pages through MCP_, **so that** _I use the project's notes without guessing file paths_. Where: this ticket.

**US-3. As the web board**, _I want the pages and their text from the API_, **so that** _the board's wiki page can show them_. Where: this ticket.

**US-4. As someone who edits pages in an editor**, _I want each read to answer from the files_, **so that** _my change shows at once_. Where: this ticket.

## Acceptance Criteria

- AC-1: When `diskette wiki list` runs, it shall print one row per page with its path, its modified time and its title, in path order, and with `--json` an array of `{path, title, updated, reserved}`. (US-1)
- AC-2: The service shall title a page with the text of its first level-one heading outside frontmatter, a code fence or an HTML comment, and with its file name without `.md` or its folder when it has none. (US-1, US-2, US-3)
- AC-3: When `diskette wiki show PAGE` runs, it shall print the file's text as it is, and with `--json` the object `{path, title, updated, reserved, hash, content}`, where `hash` is `store.HashBytes` of the file. (US-1)
- AC-4: The service shall set `reserved` to true for `home`, `sidebar` and `footer` at the top of `docs/wiki/`, and to false for every other page. (US-1, US-2, US-3)
- AC-5: If a page does not exist, the read shall fail with the not-found error `Page not found: <page>` (exit 2, HTTP 404), whose hint is `did you mean <page>?` or, with no page within three edits, `run diskette wiki list`. (US-1, US-2, US-3)
- AC-6: If a page path is empty or holds an empty, `.` or `..` segment, a segment that starts with a dot, or a backslash, or its file is a symlink that leaves `docs/wiki/`, the read shall fail with the validation error `Page path is not allowed` (exit 2, HTTP 422) and return none of the file's text. (US-1, US-2, US-3)
- AC-7: The API routes and the MCP tools shall return the JSON the matching command prints with `--json`, errors included. (US-2, US-3)
- AC-8: When a page is added, edited or deleted with an editor, the next read shall show it with no reindex. (US-4)
- AC-9: While the project has no page, `diskette wiki list` shall print `No wiki pages` and exit 0, and with `--json` print `[]`. (US-1)
- AC-10: The shell completion of `diskette wiki show` shall offer the pages with their titles, and the MCP server's instructions shall name `wiki_list` and `wiki_get`. (US-1, US-2)

## Design

### Page service (`internal/domain/wiki.go`)

`WikiPages() ([]api.WikiPage, error)` lists the pages and `WikiPage(page string) (api.WikiContent, error)` reads one. Both take each page through one private function that checks the path, resolves symlinks on the file and on `docs/wiki/`, and returns the file to read, so a listed page is always a readable one. A second one walks the folder for the page paths, and enters no dotted or symlinked folder. `config.WikiDir()` names the folder, and `LinkRoots` uses it.

### HTTP (`internal/httpserver`)

Two `GET` handlers in `api.go` call the service through `s.read`. Go's mux answers a path that holds `.`, `..` or an empty segment with a redirect, so `ServeHTTP` hands such a path under `/api/v1/wiki/pages/` to the page handler itself, beside its check for `/files/`.

### CLI (`internal/cli/wiki.go`) and MCP (`internal/mcpserver`)

`wikiCmd` groups `list` and `show`, as `sprintCmd` does. `wiki_list` takes no input and `wiki_get` takes `page`.

## Verification Plan

### VP-1: Read the wiki three ways (covers AC-1 to AC-10)

- **Preconditions:** a scratch project with `docs/wiki/` holding `home.md`, `coding/home.md`, `coding/vue/components.md`, a page with no heading, a page with a `#` line in a code fence before its heading, a dotted file and a symlink to a file outside the wiki.
- **Expectations:** the CLI, the API and MCP list and read the same pages with the same JSON, and refuse the same paths.
- **Verified when:** each criterion's output is seen from the built binary, and the shape tests in `internal/httpserver/api_test.go` and `internal/mcpserver/server_test.go` pass with the wiki rows added.

## Amendments

- 2026-12-24, whole-ticket review: AC-2 changed to pass over frontmatter. Decisions added for unreadable files, one path per page and a symlinked `docs/wiki`, after the review showed one unreadable file failing the whole list and a linked wiki folder showing files the board keeps private.
