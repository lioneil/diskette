---
title: Plan and track sprints on the web board
type: epic
priority: Medium
reporter: lioneil
created: 2026-10-28T09:56:51Z
updated: 2026-12-26T02:09:43+08:00
rank: 86016
---

Plan and track sprints from the web board: change sprints through the API and MCP, plan and run them and move tickets between sprints on a Planning page, see each epic's progress, keep the Done column to current work, and chart burndown and velocity. Follows [DEV-0001](../../done/DEV-0001/DEV-0001-ticket-diskette-standalone-file-based-issue-tracker-with-sprints-mc.md), which delivered sprints in the CLI and the board with editing. Each child ships complete with its settings entry, keyboard shortcut, context menu entry and CLI, MCP and API parity.

### Children

Open, 24 points:

- DEV-0054: See each epic's progress and filter the board to one epic (8).
- DEV-0055: Show a burndown chart for the active sprint (8).
- DEV-0056: Compare committed and completed points on a Reports page (3), blocked by DEV-0055.
- DEV-0221: Sort and filter the Epics card (5).

Done:

- DEV-0051: Plan, edit, start and complete sprints through the API and MCP (5).
- DEV-0052: Plan, start and complete sprints from a Planning page (8).
- DEV-0053: Move tickets between sprints and the backlog on the Planning page (8).
- DEV-0057: Show only recent work in the board's Done column (3).
- DEV-0087: Archive or delete a ticket from its row menu on the Planning page (2).
- DEV-0088: Select several rows on the Planning page and move them together (8).
- DEV-0089: Drag a selection of rows on the Planning page (5).
- DEV-0090: Archive, delete or retag several selected rows on the Planning page (8).
- DEV-0145: Keep epics out of sprints and out of the Planning page's rows (5).
- DEV-0146: Show the epics and their tickets in an Epics card beside the Planning page's sprints (8).
- DEV-0147: Create, archive and delete epics from the Planning page's Epics card (8).
- DEV-0175: Search the Planning page's Epics card from a search field in its header (6).

Related, outside the epic: DEV-0162 (the Board shows only the active sprint), DEV-0206 (the Epic filter) and DEV-0275 (the active sprint in the Board header).

### Done when

Every child is done: a sprint can be planned, filled, started and completed in the browser with each change showing as a file change in `git status`, the Planning and Epics pages and the burndown and velocity charts match the sprint files and the tickets' points, and the same operations work through the CLI and MCP.
