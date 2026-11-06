---
title: Make the board and the Planning page share one order, and retire the lane order
type: bug
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 5
sprint: SPRINT-0003
created: 2026-11-06T08:18:05+08:00
updated: 2026-11-06T22:31:30+08:00
links: {relates: [DEV-0083]}
rank: 10240
resolved: 2026-11-06T22:31:30+08:00
---

Reordering rows on the Planning page does not change the board: with the board's sort on Manual order, each lane keeps its own order, so the order set while planning a sprint is lost on the board. Reported by the user on 2026-11-06. The fix retires the lane order (`order:`) and makes the planning rank (`rank:`) one order across every ticket, which both pages, the CLI, MCP and the API follow.

### Steps to Reproduce

1. Run `diskette serve` in a project with an active sprint that has two or more tickets in the same column.
2. On the Planning page, drag one of them above the other in the sprint (or use Move to the top).
3. Open the board with its sort on Manual order and look at that column's lane.

A real case, in the Tekton repository: DEV-0009 (`order: 10`, `rank: 512`) and DEV-0114 (`order: 50`, `rank: 128`) are both in SPRINT-0002 and the same column. The Planning page lists DEV-0114 first; the board lists DEV-0009 first.

### Expected Result

The lane lists those tickets in the order set on the Planning page, and a reorder on the board shows on the Planning page the same way.

### Actual Result

The lane keeps its previous order; the Planning page's order shows nowhere on the board, and a reorder on the board does not reach the Planning page.

### Environment

Diskette web board and CLI on main at `37aff4f`, Chrome.

### Severity / Impact

Medium: the board is where the team works the sprint, and the order chosen while planning is not what it shows, so tickets are picked up out of the planned order.

### Additional Information

- Cause: a ticket stores two orders.
  - The lane order, `order:`, renumbered 1 to n for the whole lane on every reorder by `planOrder` in `internal/domain/move.go`, dropped when the ticket changes column (`prepareRelocate`), and sorted on by `less` in `internal/index/index.go`. The board's Manual order is this order: `sortTickets` in `web/src/composables/useBoardView.js` keeps the server's array for `manual`.
  - The planning rank, `rank:`, sparse (`rankStep = 1024`, `planRanks` and `planRank` in `internal/domain/move.go`), sorted on by `planningLess` in `internal/index/index.go`, and only meaningful inside one group: `setSprint` in `internal/domain/sprints.go` deletes it when the ticket changes sprint. DEV-0083 added it and kept it off the board on purpose ("The planning order changes neither the ticket's column nor its lane order").
- Fix design (agreed with the user on 2026-11-06):
  - `rank` becomes one order over all tickets. A Planning group lists its members by rank, and a board lane lists its tickets by rank, so both are views of the same order and cannot disagree.
  - Every reorder, on either page, through `diskette move --position`, the MCP move tool or the API position, gives the moved ticket a rank between its two new neighbours in that view, using the existing sparse step, so one file is written in the common case; when there is no gap, only the fewest ranked rows around the spot are renumbered, widening a window outward until its rank span covers its rows at a usable spacing, so a move writes a handful of files.
  - A ticket keeps its rank when it changes column or sprint (`prepareRelocate` and `setSprint` stop dropping it); a move with no position keeps the rank as it is.
  - `order:` is retired: `planOrder` goes, `less` sorts by rank then code, and `api.Ticket` drops `Order`.
  - A one-time `diskette doctor --fix` repair gives every ticket a global rank: the active sprint, then planned sprints in order, then the Backlog, each in its current planning order, then tickets in no group by column and their old `order`; it then deletes `order:` from every file. `diskette doctor` without `--fix` reports a repository that still holds `order:` or overlapping ranks. The repair rewrites most ticket files once, in one commit.
  - Tests: the rank placement between neighbours across views, the doctor migration, and the index sort.
- Behaviour change to note in the PR: a reorder on one page also moves the ticket on the other page relative to its new neighbours, since there is one order.
- Related: DEV-0083 (the planning rank), DEV-0053 (moving tickets on the Planning page).
