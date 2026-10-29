# MCP server with identity and hash-checked writes

**Code:** DEV-0003
**Date:** 2026-10-29

## Problem

The [DEV-0001 spec](../../in-progress/DEV-0001/DEV-0001-spec-diskette.md) promises that AI agents use Diskette through an MCP server, and Diskette has none: an agent can only shell out to the CLI, which writes as whoever `whoami` names, usually the human at the keyboard, and which lets an agent overwrite a ticket the human edited a moment earlier unless it remembers to pass `--expected-hash`. The domain layer already has everything the tools need (ticket CRUD, comments, links, documents, sprints, the team, content hashes and the conflict error), so this ticket adds the protocol surface, an identity per agent, and the hash rule.

## Goal

`diskette mcp --as <handle>` runs an MCP server over stdin and stdout that an agent such as Claude Code starts as a child process. Its 13 tools and two resources call the same domain services as the CLI, return the same JSON as the CLI's `--json`, and act as `<handle>`: it is the reporter of every ticket the agent creates, the author of every comment it writes, and `me` in its searches. A write that replaces content the agent read earlier must name the hash it read, and is refused with a conflict when the file changed since. While `diskette serve` runs, the same tools answer at `/mcp` over streamable HTTP to a caller holding a bearer token, and the token decides the handle.

## Design

### Identity

`(*domain.Service).As(handle string) (*Service, error)` returns a copy of the service that acts as `handle`, after checking the handle is on the team (an unknown handle is the usual validation error with the nearest handle as the hint). The copy shares the index and config, so it is never closed itself. `Me()` on the copy returns that member with `source: "as"` before looking at `local.yml` or git, so every place that already asks `Me()` (the reporter in `Create`, the author in `Comment`) acts as the agent with no other change. The original service keeps acting as the clone's own handle, which is what lets `serve` hold one service for the board and a copy per agent.

`assignee=me` in the list query language now means the acting handle: `Tickets` replaces `me` with `Me().Handle`, and fails with the `Me()` error when there is none. The CLI and `/api/tickets` get this too.

### Tools

Thirteen tools, each a thin call to one domain method. Inputs are JSON objects whose fields are the CLI's flags in snake case; a field left out keeps the domain's default.

| Tool | Input | Calls | Returns, same as |
|---|---|---|---|
| `ticket_search` | `query` (the list query language), `all` | `ParseQuery`, `Tickets` | `diskette list QUERY --json` |
| `ticket_get` | `code` | `Show` | `diskette show CODE --json`, which carries the hash |
| `ticket_create` | `title`, `type`, `priority`, `assignee`, `points`, `due`, `parent`, `sprint`, `labels`, `body` | `Create` | `diskette new --json` |
| `ticket_update` | `code`, `expected_hash` (required), and any of `title`, `type`, `priority`, `assignee`, `due`, `parent`, `sprint`, `body`, `points`, `labels` | `Update` | `diskette edit --json` |
| `ticket_move` | `code`, `column`, `position` | `Move` | `diskette move --json` |
| `ticket_comment` | `code`, `text`, `reply_to` | `Comment` | `diskette comment --json` |
| `ticket_link` | `code`, `kind`, `target`, `remove` | `Link`, or `Unlink` when `remove`, then `Show` | the first ticket's links, as `diskette link --json` and `unlink --json` print them |
| `doc_get` | `code`, `kind` | `ReadDoc` | `{kind, path, hash, content}` (new) |
| `doc_write` | `code`, `kind`, `content`, `expected_hash` | `WriteDoc` | `{kind, path, hash, content}` (new) |
| `sprint_current` | none | `Sprint("current")` | `diskette sprint show current --json` |
| `sprint_add` | `sprint` (a code or `current`), `codes` | `AddToSprint` | `diskette sprint add --json` |
| `sprint_remove` | `codes` | `RemoveFromSprint` | `diskette sprint remove --json` |
| `team_list` | none | `Team` | `diskette team list --json` |

`ticket_create` takes a `body`, which replaces the type's template when it is not blank; `NewTicket` gains a `Body` field for it. The wiki tools (`wiki_search`, `wiki_get`, `wiki_write`) belong with the wiki in DEV-0005.

**No deletes.** No tool removes a file. Archiving is `ticket_move` to `archived`, as `diskette delete` without `--hard` does; `--hard` stays a human's command.

**Results and errors.** A result is the domain value, sent as the tool's structured content with its JSON as the text content, so a client that reads either sees the CLI's shape. A domain error is a tool result with `isError` set, whose structured content and text are the CLI's `{"error":{"code","message","hint"}}`, so the model reads the message and the hint and can correct itself. Malformed arguments are reported by the SDK's own schema validation, also as a tool error.

**Locking.** The domain service is not safe for concurrent use, so the server takes a `sync.Locker` and holds it around every call, after refreshing the index so a change made in an editor or by the CLI is seen. Over stdio the lock is the server's own; under `serve` it is the board's mutex, so the board, its live updates and every agent take turns on one service.

The server's instructions tell the agent which handle it acts as, to read before it updates and send the hash back, and that archiving is the only removal.

### Hash-checked writes

Two tools replace content an agent read earlier, and both require the hash of what it read:

- `ticket_update` refuses an empty `expected_hash` with a validation error whose hint says to call `ticket_get` and send its hash. A hash that no longer matches the ticket file is the domain's existing conflict, `<code> changed since it was read`, with the hint `its current hash is <hash>`.
- `doc_write` writes a new document when the ticket has none of that kind and no hash is sent. When the ticket has one, an empty `expected_hash` is a validation error, and a stale one is the store's conflict, `<file> changed since it was read`, with the current hash in the hint. A hash sent for a document that no longer exists is a conflict too.

The other writes add or relocate content without overwriting it, so they take no hash: a comment is a new file, a link edits only the links key under the lock, and a move or a sprint change keeps the body.

`(*Service).ReadDoc(code, kind) (api.DocContent, error)` returns a document's kind, path, the sha256 hash of its bytes and its content; a ticket without a document of that kind is `not_found`. `(*Service).WriteDoc(code, kind, content, expectedHash) (api.DocContent, error)` writes under the lock, ending the content with one newline, and returns the same shape with the new hash. It shares the kind check, the local-kind folder and `.gitignore` handling and the file name with `Doc` through one helper.

### Resources

- `diskette://board`: every ticket in the visible columns without bodies, the text `diskette list --json` prints.
- `diskette://ticket/{code}` (a resource template): one ticket with its links, documents and comments, the text `diskette show CODE --json` prints. A missing code is the protocol's resource-not-found error.

Both are `application/json` and are written without HTML escaping, as the CLI writes them.

### `diskette mcp`

`diskette mcp --as HANDLE` opens the project holding the working directory, checks the handle with `As`, and runs the server on the process's stdin and stdout until the agent closes stdin, then exits 0. Without `--as` it exits 2 with `error: mcp needs --as HANDLE`; with a handle not on the team it exits 2 with the nearest handle as the hint. Nothing else is written to stdout, which is the protocol stream; warnings go to stderr. A typical registration:

```
claude mcp add diskette -- diskette mcp --as claude
```

### Tokens and the per-user database

`diskette mcp token HANDLE [--rotate]` prints the bearer token that acts as `HANDLE` in this project, minting one the first time and printing the same one after. `--rotate` replaces it and the old one stops working at once. `--json` prints `{"handle","token"}`. A handle not on the team exits 2 with the usual hint. A token is `dsk_` followed by 26 base32 characters from `crypto/rand.Text`, 128 bits.

Tokens are kept in the per-user database the DEV-0001 spec names, `diskette.sqlite` in the `diskette` folder of `os.UserConfigDir()` (`~/.config/diskette/` on Linux), created with mode 600 in a folder with mode 700. A new `internal/userdb` package owns it, with one table, `mcp_tokens (project, handle, token, created)`, keyed on the project folder's absolute path and the handle, so the same handle in two projects has two tokens. The BYOK keys of DEV-0007 will join it later. The database is opened only when a token is minted or checked, so a board that no agent calls never creates it.

### The HTTP endpoint

`httpserver` gains `(*Server).EnableMCP(tokens func(token string) (handle string, ok bool, err error))`, which `serve` calls with a lookup that opens the per-user database, checks the token for this project, and closes it again, so a rotated token takes effect without a restart. `/mcp` then serves the MCP streamable HTTP transport, in the SDK's stateless mode with JSON responses: each POST is a self-contained request, so the token is checked on every one and nothing outlives a request.

A request first passes the board's existing `Host` and `Origin` guards. Then:

- a missing `Authorization: Bearer <token>` header or an unknown token gets 401, `WWW-Authenticate: Bearer`, and the error shape with code `unauthorized` and the hint `run diskette mcp token HANDLE and send it as Authorization: Bearer TOKEN`;
- a token whose handle has left the team gets the 422 from `As`;
- a known token runs the request on an MCP server built for its handle on first use and kept for the life of `serve`, holding the board's mutex.

Without `EnableMCP`, `/mcp` is a 404 in the error shape. A write through `/mcp` changes the ticket folder like any other write, so the board's folder fingerprints announce it to open browsers within the usual second.

### Packages

- `internal/domain`: `As`, the `as` field and the `Me()` check; `NewTicket.Body`; `me` in `Tickets`; `ReadDoc`, `WriteDoc` and the `docSlot` helper shared with `Doc`.
- `internal/api`: `DocContent` and `Token`; `Me.Source` documents `as`.
- `internal/mcpserver` (new): `New(svc, mu) *mcp.Server`, the tools, the resources and the error mapping.
- `internal/userdb` (new): `Path`, `Open`, `Token`, `Handle`.
- `internal/cli`: `mcp.go` with `mcp --as` and `mcp token`; `serve` calls `EnableMCP`; `list` documents `assignee=me`.
- `internal/httpserver`: `EnableMCP`, `/mcp`, the bearer check and the per-handle servers.
- `go.mod`: `github.com/modelcontextprotocol/go-sdk v1.8.0`, the SDK the DEV-0001 spec names.

## Testing

Go tests against a real temp project and real SQLite. `domain`: `As` and `Me()`, the reporter, author and `assignee=me` for the copy while the original keeps its own handle, `Create` with a body, and `ReadDoc`/`WriteDoc` with no hash, a stale hash and a fresh one. `mcpserver`, through an in-memory client session: a contract test that `ticket_search`, `ticket_get`, `sprint_current` and `team_list` return the same JSON as `list`, `show`, `sprint show current` and `team list` with `--json`, errors included; the write tools acting as the agent and refusing a missing or stale hash; both resources byte for byte against the CLI. `cli`: `mcp --as` serving a client over pipes and exiting 0 when it closes. A `testscript` script for the `mcp` and `mcp token` errors and the token's shape, reuse and rotation. `userdb`: a token per project and handle, rotation, and the file and folder modes. `httpserver`, through `httptest`: `/mcp` acting as the token's handle, 401 without a token or with an unknown one, and 404 without `EnableMCP`.

## Out of scope

The wiki tools (DEV-0005); prompts, sampling and elicitation; MCP's OAuth flow, since a bearer token from the CLI is enough on one machine; HTTPS for `serve` (DEV-0020); a token list or revoke command beyond `--rotate`; defaulting the acting identity to the git or machine user (DEV-0024); the BYOK chat, which will run these tools in-process (DEV-0007).

## Acceptance Criteria

1. `diskette mcp --as <handle>` serves the 13 tools and the two resources over stdio and exits 0 when the agent disconnects; without `--as`, or with a handle not on the team, it exits 2 with a hint before serving.
2. A ticket created through MCP has the handle as its reporter, a comment has it as its author, and `assignee=me` in `ticket_search` matches the handle.
3. `ticket_update`, and `doc_write` on an existing document, refuse a missing `expected_hash` with a validation error and a stale one with a conflict whose hint carries the current hash; a matching hash writes.
4. Every tool returns the same JSON as the CLI's `--json` for the same operation, and every domain error is a tool error carrying the CLI's `{"error":{"code","message","hint"}}` (malformed arguments are the SDK's schema error, also a tool error); the resources return the CLI's text.
5. No tool removes a file; archiving is `ticket_move` to `archived`.
6. `diskette mcp token <handle>` prints a token for the handle in this project, the same one each time, kept in the per-user `diskette.sqlite` with mode 600; `--rotate` replaces it and the old one stops working.
7. While `diskette serve` runs, `/mcp` serves the same tools as the token's handle to a request with a valid bearer token, answers 401 with the error shape without one, and applies the board's `Host` and `Origin` guards.
8. A write made through MCP, over stdio or HTTP, appears on an open board within two seconds without a reload.
9. `gofmt -l cmd internal web/embed.go` prints nothing, and `go vet ./...` and `go test -count=1 ./...` pass.

## Verification Plan

**VP-1: An agent over stdio (AC 1, AC 2, AC 3, AC 5)**
- Preconditions: the binary built from this branch, a scratch project with `claude` on the team as an agent, `diskette mcp --as claude` registered with a Claude Code session in that project.
- Expectations: the agent creates, updates, comments on and moves a ticket through the tools; an update with an old hash is refused; there is no tool that deletes. This is also the DEV-0001 spec's VP-4.
- Verified when: the ticket file shows `reporter: claude`, the comment file shows `author: claude`, a `ticket_update` with a stale hash returns a `conflict` error whose hint names the hash `diskette show` prints, the tool list has no delete, and `diskette mcp` without `--as` or with `--as claud` exits 2.

**VP-2: Contract and errors (AC 4)**
- Preconditions: the branch checked out.
- Expectations: the tools and resources agree with the CLI.
- Verified when: the `mcpserver` contract and resource tests pass, and in the VP-1 session `ticket_get` on a code that does not exist returns `{"error":{"code":"not_found",...}}` with `isError` set.

**VP-3: Tokens (AC 6)**
- Preconditions: the scratch project, with `XDG_CONFIG_HOME` pointed at a scratch folder.
- Expectations: tokens are minted once per handle and project, kept privately, and rotated on request.
- Verified when: two runs of `diskette mcp token claude` print the same `dsk_` token, `diskette.sqlite` is `-rw-------` in a `drwx------` folder, `--rotate` prints a different token, and `diskette mcp token claud` exits 2 with `did you mean claude?`.

**VP-4: The HTTP endpoint and live updates (AC 7, AC 8)**
- Preconditions: `diskette serve` running in the scratch project with the same `XDG_CONFIG_HOME`, the board open in a browser.
- Expectations: the endpoint answers only a valid token, acts as its handle, and its writes reach the board.
- Verified when: a `tools/call` POST without a token is 401 with `"code":"unauthorized"`, with `Host: evil.test` is 403, and with the token creates a ticket whose file shows `reporter: claude`, whose card appears on the open board within two seconds; after `--rotate` the old token is 401; a Claude Code session registered with `--transport http` and the token creates a ticket as `claude`.

**VP-5: Suite (AC 9)**
- Preconditions: the branch checked out.
- Expectations: every local check passes.
- Verified when: `gofmt -l cmd internal web/embed.go` prints nothing, and `go vet ./...` and `go test -count=1 ./...` exit 0.
