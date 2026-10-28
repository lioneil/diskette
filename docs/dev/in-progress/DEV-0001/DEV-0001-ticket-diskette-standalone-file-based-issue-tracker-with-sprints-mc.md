---
title: 'Diskette: standalone file-based issue tracker with sprints, MCP and BYOK chat'
type: feature
priority: High
size: L
created: 2026-10-27T15:00:36+08:00
updated: 2026-10-29T01:02:24+08:00
---

Separate the `tracker` CLI from agent-kit (`/home/lioneil/Code/lioneil/agent-kit`, `tools/tracker/tracker.py`) into Diskette, a standalone Go program shipped as one binary, with Jira-like sprints, kanban and ticket CRUD, an MCP server, a GitHub-style wiki and BYOK AI chat. Spec: [DEV-0001 spec](DEV-0001-spec-diskette.md).

### Need / Pain / Gain

The tracker is a 1,700-line Python script bundled inside a Claude Code config kit. It has no sprints, no ticket fields beyond priority and size, no comments or links, and agents can only use it through shell commands. Every new feature grows one file that agent-kit has to ship and test. A standalone tool can grow at its own pace, gets its own releases, and can be used in repos that never install agent-kit.

### Business Value

One local-first tracker that humans use through a board and agents use through MCP, with the tickets kept as markdown files in git. That gives Jira's planning workflow (sprints, backlog, burndown, velocity) without a hosted service, and lets AI agents file and update tickets directly with attribution.

### User Story

As a developer working with AI agents in a git repo, I want a file-based tracker with sprints, a kanban board, ticket CRUD and an MCP server, so that both I and my agents can plan and track work in the repo without a hosted service.

### Acceptance Criteria

1. [x] **Given** a repo with a `tracker` layout, **when** `diskette import` runs, **then** every ticket appears in the same column under the new layout with its code unchanged, and `diskette check` exits 0.
2. [x] **Given** an initialised repo, **when** a ticket is created, edited, commented on, linked, moved and archived through the CLI, **then** each change is visible as a markdown file change under `docs/dev/` and in `diskette list`.
3. [ ] **Given** a sprint with committed tickets, **when** it is started, worked and completed, **then** the board shows its scope and burndown, unresolved tickets move to the next sprint, and velocity is recorded.
4. [ ] **Given** `diskette mcp --as claude` is registered with an agent, **when** the agent creates, updates, comments on and moves a ticket, **then** the files show `claude` as reporter or author, and a stale `expected_hash` is refused with a conflict.
5. [ ] **Given** `diskette serve`, **when** the user opens the board, **then** they can do every ticket and sprint operation in the browser, and browse and edit the wiki with `[[links]]`, history and search.
6. [ ] **Given** a saved BYOK key, **when** the user asks the chat to file a bug, **then** the ticket is created through the same tools MCP exposes.
7. [ ] The release is a single binary per platform (Linux, macOS, Windows) that runs with no runtime or library installed.
8. [x] Two processes minting tickets at the same moment never produce the same code.
9. [ ] agent-kit no longer ships `tracker.py`, and its `track` skill uses Diskette's commands.

### Out of Scope

- Custom fields, dashboards, automations, schedules and email notifications (v2).
- Code reviews as a doc kind and review views (v2).
- Time tracking and subtasks.
- Hosted multi-user server, accounts and permissions.
- `tracker cursor`, which stays in agent-kit because it exports agent-kit's skills.

### Additional Information

- Related: agent-kit backlog items absorbed here: sprint system, in-GUI ticket CRUD, desktop packaging, settings modal, notification settings, Obsidian-style wiki links, wiki related-files panel, splitting `tracker.py`.
- Open questions: none. The spike settled the stack: Go, measured against Laravel on FrankenPHP ([Go spike](../../../wiki/go-static-binary-spike.md)).
