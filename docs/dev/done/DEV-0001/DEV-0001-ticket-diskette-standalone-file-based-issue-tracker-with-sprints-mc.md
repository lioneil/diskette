---
title: 'Diskette foundation: file-based tracker, CLI, MCP and the web board'
type: epic
priority: High
size: L
created: 2026-10-27T15:00:36+08:00
updated: 2026-11-01T15:06:06+08:00
resolved: 2026-11-01T15:06:06+08:00
rank: 130048
---

Separate the `tracker` CLI from agent-kit (`/home/lioneil/Code/lioneil/agent-kit`, `tools/tracker/tracker.py`) into Diskette, a standalone Go program shipped as one binary: the file store and index, ticket CRUD, comments, links, documents and the team, sprints in the CLI, the importer, an MCP server for agents, and the web board with editing. This epic is the foundation, delivered through its children. The rest of the original vision (planning on the board, the wiki, BYOK chat, distribution) carries on in its own tickets, listed under Additional Information. Spec: [DEV-0001 spec](DEV-0001-spec-diskette.md).

### Need / Pain / Gain

The tracker is a 1,700-line Python script bundled inside a Claude Code config kit. It has no sprints, no ticket fields beyond priority and size, no comments or links, and agents can only use it through shell commands. Every new feature grows one file that agent-kit has to ship and test. A standalone tool can grow at its own pace, gets its own releases, and can be used in repos that never install agent-kit.

### Business Value

One local-first tracker that humans use through a board and agents use through MCP, with the tickets kept as markdown files in git. That gives Jira's planning workflow (sprints, backlog, burndown, velocity) without a hosted service, and lets AI agents file and update tickets directly with attribution.

### User Story

As a developer working with AI agents in a git repo, I want a file-based tracker with sprints, a kanban board, ticket CRUD and an MCP server, so that both I and my agents can plan and track work in the repo without a hosted service.

### Acceptance Criteria

1. [x] **Given** a repo with a `tracker` layout, **when** `diskette import` runs, **then** every ticket appears in the same column under the new layout with its code unchanged, and `diskette check` exits 0.
2. [x] **Given** an initialised repo, **when** a ticket is created, edited, commented on, linked, moved and archived through the CLI, **then** each change is visible as a markdown file change under `docs/dev/` and in `diskette list`.
3. [x] **Given** pointed tickets, **when** a sprint is planned, started, changed in scope and completed through the CLI, **then** the sprint file records the committed snapshot, the scope changes and the completed points, and unresolved tickets move to the next planned sprint.
4. [x] **Given** `diskette mcp --as claude` is registered with an agent, **when** the agent creates, updates, comments on and moves a ticket, **then** the files show `claude` as reporter or author, and a stale `expected_hash` is refused with a conflict.
5. [x] **Given** `diskette serve`, **when** the user opens the board, **then** they see every ticket with its fields, body, links, documents and comments, follow live updates, move cards by drag and drop, and edit tickets in the browser.
6. [x] Two processes minting tickets at the same moment never produce the same code.

### Out of Scope

- Custom fields, dashboards, automations, schedules and email notifications (v2).
- Code reviews as a doc kind and review views (v2).
- Time tracking and subtasks.
- Hosted multi-user server, accounts and permissions.
- `tracker cursor`, which stays in agent-kit because it exports agent-kit's skills.

### Additional Information

- Children: DEV-0002 (core), DEV-0003 (MCP), DEV-0004 (web board, read only), DEV-0008 (core foundation), DEV-0009 (comments, links, docs and handles), DEV-0010 (sprints), DEV-0011 (health and import), DEV-0012 (team file), DEV-0016 (web board editing).
- Rescoped on 2026-11-01 to the foundation. The original criteria that were still open moved to their own tickets: sprints, burndown and velocity on the board, and every sprint operation in the browser, to DEV-0017; the wiki to DEV-0005; BYOK chat to DEV-0007; single binaries per platform and the agent-kit cutover to DEV-0006.
- Related: agent-kit backlog items absorbed here: sprint system, in-GUI ticket CRUD, desktop packaging, settings modal, notification settings, Obsidian-style wiki links, wiki related-files panel, splitting `tracker.py`.
- Open questions: none. The spike settled the stack: Go, measured against Laravel on FrankenPHP ([Go spike](../../../wiki/go-static-binary-spike.md)).
