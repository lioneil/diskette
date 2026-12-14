---
title: Better README content
type: task
priority: Medium
reporter: lioneil
labels: [docs, v1]
parent: DEV-0173
created: 2026-11-02T21:40:08+08:00
updated: 2026-12-15T06:48:16+08:00
points: 3
rank: 24261
sprint: SPRINT-0009
resolved: 2026-12-15T06:48:16+08:00
---

Rewrite the README so a visitor to the repository learns what Diskette is, how to install it and how to start using it, as part of the branding epic. Requested by the user on 2026-11-02. Today the README is 18 lines: a two-sentence description, two build commands and a note on why Diskette is written in Go. It has no install steps, no quick start, no sight of the board, no word on the CLI or how to connect an AI agent over MCP, and its description names a wiki and an AI chat that the board does not have yet.

The README should cover:

- What Diskette is and who it is for, in a short opening.
- A screenshot of the board, and the logo once the branding epic provides one.
- Install: building from source, including the web build that the binary embeds (`make build`), and the release binaries once releases are published (the repository has none yet).
- A quick start: `diskette init`, `diskette new`, `diskette list`, `diskette serve`.
- How tickets are stored: one folder per ticket under `docs/dev/<column>/`, with markdown and front matter, so they travel with the code in git.
- A tour of the main commands, pointing to `diskette --help` for the rest.
- Connecting an AI agent with `diskette mcp`, with a client configuration example.
- Contributing: the tests, the linters and `make hooks`.
- Only the features that ship today, with planned ones named as planned.
- Keep the Why Go section and its link to the spike results.

**Done when:** a reader who has never seen Diskette can follow the README from a fresh clone to a running board with their first ticket on it, and every command it shows runs as written.
