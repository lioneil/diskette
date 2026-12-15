---
title: Docker sandbox for a bare Claude and diskette
type: task
priority: Medium
reporter: lioneil
created: 2026-12-10T08:51:06+08:00
updated: 2026-12-10T08:51:06+08:00
rank: 206848
---

### Summary

A Docker image with Claude Code and a diskette build installed, and none of the maintainer's own setup: no global skills, no agent-kit, no memories and no global `CLAUDE.md`. In it, Claude works a scratch project through `diskette mcp` and the CLI, the way a new user would, so the team can see how diskette's tools, templates and ticket generation hold up without the maintainer's instructions behind them.

### Impact

Every diskette session so far has run with the maintainer's agent-kit, skills, memories and global `CLAUDE.md`. Those may be doing work that diskette's own MCP tool descriptions, `--help` text and `.diskette/templates/` should do. Until diskette is tried bare, nobody knows whether a new user's agent fills in tickets correctly, follows the templates or leaves scaffold hints behind.

### Approach

Open. A likely shape: a `Dockerfile` with Node and Claude Code, diskette built from the repository, a fresh `CLAUDE_CONFIG_DIR` (or `HOME`) with no skills, plugins, memories or global `CLAUDE.md`, and `diskette mcp` added with `claude mcp add`. The container gets a fresh git repository with `diskette init`. The API key comes in at run time through an environment variable and is never baked into the image. A short script of prompts (file a feature, file a bug, write a spec and a plan, move a ticket) drives the check, and the findings go in a report.

### Done when

- [ ] One documented command builds the image, and one starts the container.
- [ ] Inside it, Claude Code lists no user skills, plugins, memories or global `CLAUDE.md`, and `claude mcp list` shows diskette connected.
- [ ] Claude files a feature, a bug and a task through the MCP tools, and each ticket's sections are filled from the prompt, with no template hint (`<…>` or `<!-- … -->`) left in it.
- [ ] Claude writes a spec and a plan with `diskette doc`, and both follow `.diskette/templates/`.
- [ ] A findings report lists each place where diskette's tools, help text or templates fell short, with a ticket filed for each.
