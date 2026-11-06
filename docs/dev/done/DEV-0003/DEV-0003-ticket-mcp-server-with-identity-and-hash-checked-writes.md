---
title: MCP server with identity and hash-checked writes
type: feature
priority: High
size: M
created: 2026-10-27T15:08:53+08:00
updated: 2026-11-01T15:06:06+08:00
resolved: 2026-10-29T22:11:50+08:00
parent: DEV-0001
rank: 132096
---

Child of DEV-0001 ([DEV-0001 spec](../DEV-0001/DEV-0001-spec-diskette.md)). Expose the domain services to AI agents as 13 MCP tools and two resources through the official MCP Go SDK, over stdio with `diskette mcp --as <handle>` and over HTTP at `/mcp` while `diskette serve` runs, acting as the agent's own team handle and refusing writes made from a stale read. Spec: [DEV-0003 spec](DEV-0003-spec-mcp-server-with-identity-and-hash-checked-writes.md). Plan: [DEV-0003 plan](DEV-0003-plan-mcp-server-with-identity-and-hash-checked-writes.md).

### Need / Pain / Gain

Agents can only use Diskette by shelling out to the CLI, which writes as whoever `whoami` names, usually the human, so an agent's tickets and comments carry the wrong reporter and author. Nothing stops an agent from overwriting a ticket or spec the human edited a moment earlier unless it remembers `--expected-hash`. The domain layer already has every operation, the content hashes and the conflict error; what is missing is the protocol surface, an identity per agent and a hash rule the agent cannot skip.

### Business Value

Humans plan on the board and agents file, update and comment on tickets through MCP, with attribution in the files and no silent overwrites. This is the agent half of the DEV-0001 promise, and the BYOK chat (DEV-0007) will run the same tools in-process.

### User Story

As a developer working with an AI agent, I want the agent to read and change tickets through MCP as its own team member, so that its work is attributed to it and can never overwrite a change I made since it last read the ticket.

### Acceptance Criteria

1. [ ] **Given** `claude` is on the team, **when** `diskette mcp --as claude` runs, **then** it serves the 13 tools and the `diskette://board` and `diskette://ticket/{code}` resources over stdio and exits 0 when the agent disconnects; without `--as`, or with a handle not on the team, it exits 2 with a hint before serving.
2. [ ] **Given** an agent connected as `claude`, **when** it creates a ticket and comments on it, **then** the ticket file shows `reporter: claude`, the comment file shows `author: claude`, and `assignee=me` in `ticket_search` matches `claude`.
3. [ ] **Given** a ticket or document the agent read, **when** it calls `ticket_update`, or `doc_write` on an existing document, without `expected_hash` or with a stale one, **then** the write is refused with a validation error or a conflict whose hint carries the current hash; a matching hash writes.
4. [ ] Every tool returns the same JSON as the CLI's `--json` for the same operation, every domain error is a tool error carrying the CLI's `{"error":{"code","message","hint"}}` (malformed arguments are the SDK's schema error, also a tool error), and the resources return the CLI's text.
5. [ ] No tool removes a file; archiving is `ticket_move` to `archived`.
6. [ ] `diskette mcp token <handle>` prints a token for the handle in this project, the same one each time, kept in the per-user `diskette.sqlite` with mode 600; `--rotate` replaces it and the old one stops working.
7. [ ] **Given** `diskette serve` is running, **when** a request reaches `/mcp`, **then** a valid bearer token gets the same tools acting as the token's handle, a missing or unknown token gets 401 with the error shape, and the board's `Host` and `Origin` guards apply.
8. [ ] A write made through MCP, over stdio or HTTP, appears on an open board within two seconds without a reload.
9. [ ] `gofmt -l cmd internal web/embed.go` prints nothing, and `go vet ./...` and `go test -count=1 ./...` pass.

### Out of Scope

- The wiki tools, which belong with the wiki (DEV-0005).
- MCP prompts, sampling, elicitation and the OAuth flow.
- HTTPS for `diskette serve` (DEV-0020).
- Defaulting the acting identity to the git or machine user (DEV-0024).
- Hard deletes through MCP.

### Additional Information

- Design: the approved choices are one bearer token per team handle and project, `expected_hash` required on `ticket_update` and on `doc_write` over an existing document, `--as` required, stdio first and the HTTP endpoint second.
- Related: DEV-0001 (parent spec, its VP-4), DEV-0020 (HTTPS), DEV-0007 (BYOK chat on the same tools), DEV-0005 (wiki tools).
- Open questions: none.
