# Read wiki pages through CLI, API and MCP

**Goal:** List and read the pages under `docs/wiki/` through the CLI, the API and MCP, on one service.

**Architecture:** `internal/domain/wiki.go` lists and reads pages from the files on every call. The CLI, the HTTP server and the MCP server each add two thin calls to it.

**Tech stack:** Go, cobra, `net/http`, the MCP Go SDK. No new dependency.

## Global constraints

- Reads only: no lock, no write, no cache.
- No ticket code, process word, em dash or en dash in source, tests or commit messages; US spelling.
- `docs/wiki/coding/` is an installed copy and is not edited.

## Code grounding

- Create: `internal/domain/wiki.go`: the page rules, `WikiPages` and `WikiPage`.
  - Reuse: `mdlink.Files` (`internal/mdlink/mdlink.go`) lists the files; `store.HashBytes` hashes; `fail.New` and `fail.Suggest` make the errors; the symlink check mirrors `file` and `within` in `internal/httpserver/files.go`, which are in another package and answer not found where this answers validation; the time format mirrors `modified` in `internal/domain/sprints.go`.
  - Tests: refused paths are a negative path that matters, so `internal/domain/wiki_test.go` is added with that case and the symlinked wiki folder.
  - Layers: the server, API, CLI and MCP change; the web board does not, since its page is a separate piece of work.
- Create: `internal/cli/wiki.go`: `wikiCmd`, `wikiListCmd`, `wikiShowCmd`.
  - Reuse: `sprintCmd`, `with` and `sprintListCmd` (`internal/cli/sprint.go`), `writeRows` (`internal/cli/table.go`), `a.info` as `boardsCmd` uses it for an empty list.
- Modify: `internal/cli/root.go`: register `wikiCmd`. `internal/cli/complete.go`: `completePage`, through `fromService`, as `completeDocKind`.
- Modify: `internal/config/config.go`: `WikiDir`, used by `LinkRoots`.
- Modify: `internal/mdlink/mdlink.go`: `Title(text string) string`, the first level-one heading outside `codeRanges`, or an empty string.
- Modify: `internal/api/api.go`: `WikiPage` and `WikiContent` after `DocContent`.
- Modify: `internal/httpserver/server.go`: two routes, and the unclean path case in `ServeHTTP`. `internal/httpserver/api.go`: `wikiPages` and `wikiPage`, as `sprints` and `sprint`.
- Modify: `internal/mcpserver/server.go` and `tools.go`: `wiki_list` and `wiki_get`, with the `read` annotation, as `sprint_list` and `doc_get`; the instructions name both.
- Test: `internal/httpserver/api_test.go` (`TestTheAPIReturnsWhatTheCLIPrints`) and `internal/mcpserver/server_test.go` (`TestReadToolsReturnWhatTheCLIPrints` and the tool list): wiki rows in the existing tables, a missing page and a refused path included.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-6, AC-9, AC-10 | VP-1 | Task 1, `wiki_test.go` |
| US-2, US-3 | AC-5 to AC-7, AC-10 | VP-1 | Task 1, the shape tests |
| US-4 | AC-8 | VP-1 | Task 1, driven by hand |

## Phase 1: Read the pages

### Task 1: The service and its three interfaces

**Kind:** core: later wiki work and every interface depend on the page rules.
**Breaking cases:** a symlink that leaves the wiki returns a private file; a `..` path over HTTP is redirected and answered as another route.

- [x] **Step 1: Service.** `config.WikiDir`, `mdlink.Title`, the two shapes, `internal/domain/wiki.go` and its test.
- [x] **Step 2: Interfaces.** The commands with completion, the two routes with the unclean path case, the two tools, and the rows in the shape tests.
- [x] **Step 3: Commit.** `feat: read wiki pages through the CLI, API and MCP`

### Testing

- [x] **Unit** · `go test ./...`, `go vet ./...` and the linter pass
- [x] **Verification** · VP-1 driven with the built binary

## User Testing Guide

*Rehearsed 2026-12-24: driven once, 1 step corrected and re-driven.*

*Needs you: nothing.*

### Setup

1. Build the binary from the branch:

   ```
   cd /storage/development/lioneil/diskette
   go build -o /tmp/diskette ./cmd/diskette
   ```

### Walkthrough *(covers VP-1)*

1. List this project's pages, and expect a PATH, UPDATED and TITLE row for each, such as `coding/vue/components` with the title Components:

   ```
   /tmp/diskette wiki list
   ```

2. Print a page, and expect its Markdown:

   ```
   /tmp/diskette wiki show work/story-points
   ```

3. Print the page as JSON, and expect `path`, `title`, `updated`, `reserved`, `hash` and `content`:

   ```
   /tmp/diskette wiki show work/story-points --json
   ```

4. Misspell a page:

   ```
   /tmp/diskette wiki show coding/vue/componnts
   ```

   Expect the error with its hint:

   ```
   error: Page not found: coding/vue/componnts
   hint: did you mean coding/vue/components?
   ```

5. Ask for a file outside the wiki, and expect `Page path is not allowed`:

   ```
   /tmp/diskette wiki show ../dev/README
   ```

### Cleanup

1. Remove the binary:

   ```
   rm /tmp/diskette
   ```
