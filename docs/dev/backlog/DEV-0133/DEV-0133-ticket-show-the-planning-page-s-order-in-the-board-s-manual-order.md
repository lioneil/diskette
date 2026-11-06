---
title: Show the Planning page's order in the board's Manual order
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 3
sprint: SPRINT-0003
created: 2026-11-06T08:18:05+08:00
updated: 2026-11-06T08:18:05+08:00
links: {relates: [DEV-0083]}
---

Reordering rows on the Planning page does not change the board: with the board's sort on Manual order, each lane keeps its own order, so the order set while planning a sprint is lost on the board. Reported by the user on 2026-11-06.

### Steps to Reproduce

1. Run `diskette serve` in a project with an active sprint that has two or more Todo tickets.
2. On the Planning page, drag a Todo ticket of the active sprint above another Todo ticket of the same sprint (or use Move to the top).
3. Open the board with its sort on Manual order and look at the Todo lane.

### Expected Result

The Todo lane lists those tickets in the order set on the Planning page.

### Actual Result

The Todo lane keeps its previous order; the Planning page's order shows nowhere on the board.

### Environment

Diskette web board on main at `a44920e`, Chrome.

### Severity / Impact

Medium: the board is where the team works the sprint, and the order chosen while planning is not what it shows, so tickets are picked up out of the planned order.

### Additional Information

- Cause: there are two stored orders. The board's Manual order is the lane order (`order:` in the ticket file, renumbered by `planOrder` in `internal/domain/move.go`; `sortTickets` in `web/src/composables/useBoardView.js` returns the server's array as it is for `manual`, and `less` in `internal/index/index.go` sorts by `Order`). The Planning page's order is the planning rank (`rank:`, `planningLess` in `internal/index/index.go`, `usePlanningGroups.js`), which DEV-0083 added and deliberately kept off the board ("The planning order changes neither the ticket's column nor its lane order", and "Showing the planning order on the kanban board" under its Out of Scope).
- To decide before building:
  - Rank is per group (a sprint or the Backlog), and a lane holds tickets from several groups. A likely rule: Manual order lists a lane's tickets by group (the active sprint first, then planned sprints in order, then the Backlog), by rank inside each group, then the unranked ones by lane order.
  - What a drag inside a board lane changes once Manual order follows rank: the rank (so the Planning page follows the board), the lane order only, or both.
  - Whether the CLI (`diskette list`) and the MCP list tool follow the same order.
- Related: DEV-0083 (the planning order), DEV-0053 (moving tickets on the Planning page).
