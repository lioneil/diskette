---
title: Say in serve help that agent tokens can write
type: task
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [cli]
points: 1
created: 2026-12-25T13:51:33+08:00
updated: 2026-12-25T13:53:19+08:00
---

### Summary

`diskette serve --help` says that only this machine can change tickets unless `--http` is given, or `--host` with `--allow-writes`. That rule covers the board and its API, and leaves out agents. An agent on another machine that sends a token from `diskette mcp token` can change tickets on a board started with `--host` alone.

### Impact

- Someone who opens a board to the network for reading learns from the help text that a token they gave out still allows changes.

### Approach

- Keep the behavior. A token is given on purpose to one named agent, and the user chose on 2026-12-25 to correct the text.
- The guard is `writing` in `internal/httpserver/server.go`, which covers the paths under `/api/v1/`. `/mcp` checks the token in `internal/httpserver/mcp.go`. This was read in the code and not tried across two machines, so try it first.
- Change the `Long` text of `serveCmd` in `internal/cli/serve.go`, and the `--allow-writes` flag text if it needs it. Check the warnings `serve` prints with `--host` for the same claim.
- Run `go run ./scripts/commandpage`, because the wiki's commands page is made from the help text and CI compares them.
- `docs/wiki/guide/ai-agents-and-mcp.md` already says it correctly.

### Done when

- [ ] A write over `/mcp` with a token, sent to a board started with `--host` alone from another address, is confirmed to be accepted.
- [ ] `diskette serve --help` says that an agent with a token can change tickets from another machine.
- [ ] `docs/wiki/guide/commands.md` matches the new text.

### Out of Scope

- Refusing agents from other machines without `--allow-writes`.
