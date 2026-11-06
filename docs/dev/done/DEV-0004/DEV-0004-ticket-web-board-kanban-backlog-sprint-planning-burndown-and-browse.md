---
title: 'Web board: serve, the JSON API, live updates and the read-only board'
type: feature
priority: Medium
size: L
created: 2026-10-27T15:08:53+08:00
updated: 2026-11-01T15:06:06+08:00
resolved: 2026-10-29T00:53:32+08:00
parent: DEV-0001
rank: 133120
---

Child of [DEV-0001](../DEV-0001/DEV-0001-ticket-diskette-standalone-file-based-issue-tracker-with-sprints-mc.md), the first of three web board tickets. Add `diskette serve`: the localhost-only HTTP server with its Host and Origin checks, the read side of the `/api` JSON mirror, project files under `/files/`, and live updates over Server-Sent Events. Port agent-kit's Vue 3 viewer onto that API, restyled with the Gesso design system and embedded in the binary, as a read-only kanban board with a ticket view showing fields, body, links, documents and comments. Editing in the browser is [DEV-0016](../DEV-0016/DEV-0016-ticket-web-board-editing-drag-and-drop-moves-ticket-and-comment.md); sprints, charts and settings are [DEV-0017](../../in-progress/DEV-0017/DEV-0017-ticket-web-board-planning-backlog-sprint-planning-burndown-velocity.md).

**Done when:** `diskette serve` shows the board and every ticket of an imported repo, a change made in an editor or through the CLI appears in the open browser without a reload, and the spec's Verification Plan passes.
