---
title: Plan and track sprints on the web board
type: epic
priority: Medium
reporter: lioneil
created: 2026-10-28T09:56:51Z
updated: 2026-11-02T04:47:46+08:00
rank: 86016
---

Plan and track sprints from the web board: change sprints through the API and MCP, plan and run them and move tickets between sprints on a Planning page, see each epic's progress, keep the Done column to current work, and chart burndown and velocity. Follows [DEV-0001](../../done/DEV-0001/DEV-0001-ticket-diskette-standalone-file-based-issue-tracker-with-sprints-mc.md), which delivered sprints in the CLI and the board with editing. Each child ships complete with its settings entry, keyboard shortcut, context menu entry and CLI, MCP and API parity.

### Children

- DEV-0051: Plan, edit, start and complete sprints through the API and MCP (5, SPRINT-0002).
- DEV-0052: Plan, start and complete sprints from a Planning page (8, SPRINT-0002).
- DEV-0053: Move tickets between sprints and the backlog on the Planning page (8, SPRINT-0002).
- DEV-0054: See each epic's progress and filter the board to one epic (5, SPRINT-0002).
- DEV-0057: Show only recent work in the board's Done column (3, SPRINT-0002).
- DEV-0055: Show a burndown chart for the active sprint (5, backlog).
- DEV-0056: Compare committed and completed points on a Reports page (3, backlog).

### Done when

Every child is done: a sprint can be planned, filled, started and completed in the browser with each change showing as a file change in `git status`, the Planning and Epics pages and the burndown and velocity charts match the sprint files and the tickets' points, and the same operations work through the CLI and MCP.
