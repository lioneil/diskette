---
title: Order the rows of each sprint and the Backlog freely on the Planning page
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 3
sprint: SPRINT-0002
created: 2026-11-02T18:46:00+08:00
updated: 2026-11-02T21:39:59+08:00
resolved: 2026-11-02T21:39:59+08:00
rank: 95232
---

Each sprint and the Backlog on the Planning page keep their own order of rows, which a writer sets by dragging a row anywhere in a group, whatever its column. Requested by the user on 2026-11-02 while reviewing DEV-0053: in SPRINT-0003, dragging the In Progress PLN-0003 from the bottom to just below the Todo PLN-0007 left the drop line at the bottom, and the expected result was that the row drags there and can be dropped.

### Need / Pain / Gain

DEV-0053 lists a group's rows by column in workflow order, then by lane order, and the only order stored on a ticket is its lane order (`order:`, renumbered 1 to n by `planOrder` in `internal/domain/move.go`). A dragged row can therefore only be placed among rows of its own column: a lone In Progress row in a sprint of Todo rows cannot move at all, and no Todo row can go below it. The drop line refuses those places and stays where it was, which reads as a stuck drag. Planning is about priority within a sprint, and that order crosses columns.

### Business Value

The Planning page shows each sprint in the order the team means to work it, set by dragging, and the Backlog becomes a ranked list to pull the next sprint from.

### User Story

As a writer planning a sprint, I want to drag any row to any place in its sprint or the Backlog so the list reads in the order we will work it.

### Acceptance Criteria

1. [ ] **Given** write access, **when** the user drags a row within its group, **then** the drop line follows the pointer to every place in the group, whatever the columns of the rows around it, and the drop keeps the row at that place after the save and a reload.
2. [ ] Dragging a row into another group places it where the line shows. Moving it with the ⋯ menu's Move to sprint, `diskette edit --sprint` or a sprint's completion gives it no place in the new group, so it follows the ordered rows there, by column then lane.
3. [ ] A group lists its rows by their stored planning order. Tickets without one follow the ordered ones, by column in workflow order, then by lane order, so existing repositories and newly created tickets show as they do in DEV-0053.
4. [ ] Alt+Up and Alt+Down move a row one place up or down in the group, and Move to the top or bottom of its group puts it first or last, across columns.
5. [ ] The planning order changes neither the ticket's column nor its lane order: the board's lanes look the same before and after.
6. [ ] A drop writes only the tickets whose planning order changed, each with the hash the page read; a conflict puts the rows back and shows the reason, as DEV-0053's moves do.
7. [ ] The CLI, MCP and `/api/v1` can place a ticket at a 0-based position in its sprint or the Backlog, and Diskette works out the stored number itself.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

None new. Alt+Up and Alt+Down keep their keys and rows in the Keyboard shortcuts modal; their description changes from "within its column" to "within its group".

#### Context menu entry

Unchanged: the row menu's Move to the top of its group and Move to the bottom of its group now cross columns.

#### Keyboard navigation

Unchanged keys. After a move focus stays on the moved row, as in DEV-0053.

#### Accessibility

The announcement after a move names the new place: "DEV-0035 moved to position 2 of 5 in SPRINT-0003". Focus rings and contrast are unchanged. Under reduced motion a row moved by the menu or the keys does not slide and the page scrolls to it at once; its highlight still fades.

#### Components and styling

No new component. The drop line, the faded row left in its place and the lifted row stay as DEV-0053 built them. Added in review: a row moved by Move to the top or bottom of its group, Alt+Up, Alt+Down or Move to sprint slides to its new place over `--dur-slow`, the page scrolls to it, and its background shows an accent tint (`dk-planning-arrived`) that fades over a second, so the user sees where it went. A drag gets none of it. The user approved the motion on the scratch board in place of a mockup.

#### Responsive layout

Unchanged at 1440 px and 390 px.

#### Read-only board

A viewer sees the rows in the stored planning order and cannot drag; the server refuses the write with 403 as today.

#### Empty, loading and error states

Unchanged copy. The reorder toast reads "Moved DEV-0035 to position 2 in SPRINT-0003".

#### Live updates

A planning order changed from the CLI, an agent or another browser reorders the rows without a reload. A drop that meets a newer hash is refused and the rows go back.

#### CLI, MCP and API parity

`diskette edit CODE --position N` places the ticket at the 0-based position N in its sprint, or in the Backlog when it has no sprint; `diskette edit CODE --sprint SPRINT-0003 --position N` moves and places it in one write. The MCP ticket update tool and `PATCH /api/v1/tickets/{code}` take the same `position` field. `diskette list sprint=SPRINT-0003` and `diskette list sprint=none` list the tickets in planning order.

#### Documentation

The `diskette edit --help` text for `--position`, the MCP tool description, and the Planning page section of the wiki if one exists by then.

### Out of Scope

- A ranked order across all tickets of the repository: each sprint and the Backlog has its own.
- Showing the planning order on the kanban board.
- Changing a ticket's column by dragging on the Planning page.

### Additional Information

- Storage, settled at the design review on 2026-11-02: a `rank:` integer in each ticket's front matter, meaningful within its sprint or the Backlog, numbered in steps of 1024 so a drop takes the midpoint of its neighbors and writes one file. Diskette assigns every number; callers name a position only. A group is renumbered only when two neighbors leave no room. A sprint change clears the rank in the same write, unless it comes with a position. Chosen over a dense 1 to n numbering, which rewrites every ticket between the old and new place, and over an ordered list in the sprint file, which stores membership twice, makes every reorder in a sprint collide with every other, and needs a new file for the Backlog.
- Where: `internal/domain/move.go` (`planOrder`, the pattern to follow), `internal/cli` (`edit`), `internal/mcpserver/tools.go`, the API ticket routes, `web/src/composables/usePlanningGroups.js` (the group order), `usePlanningSortable.js` (the column rule in `placeFor`, which goes), `useBacklogMoves.js` (`reorder`, `toEdge`, `stepAcross`).
- Related: DEV-0053 (moves between sprints and the Backlog, which this builds on), DEV-0082 (changing fields from a row).
