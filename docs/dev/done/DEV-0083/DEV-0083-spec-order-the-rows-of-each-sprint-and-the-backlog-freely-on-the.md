# Order the rows of each sprint and the Backlog freely on the Planning page

**Code:** DEV-0083 · **Date:** 2026-11-02 · **Ticket:** [DEV-0083-ticket-order-the-rows-of-each-sprint-and-the-backlog-freely-on-the.md](DEV-0083-ticket-order-the-rows-of-each-sprint-and-the-backlog-freely-on-the.md)

## Summary

Each sprint and the Backlog keep their own order of rows, the planning order, which a writer sets by dragging a row to any place in a group, with Alt+Up and Alt+Down, or with Move to the top or bottom of its group, whatever the columns of the rows around it. The order is stored as a `rank:` integer in each ticket's front matter, numbered with gaps so a typical drop writes one file. Diskette assigns every number: the page, the CLI, MCP and the API name a 0-based position only. The lane order (`order:`) and the board are unchanged.

## Decisions

Settled at the design review on 2026-11-02:

- **Storage.** A `rank:` integer in the ticket's front matter. It means something only within the ticket's group: its sprint, or the Backlog when it has no sprint. Ranks are numbered in steps of 1024. Chosen over a dense 1 to n numbering, which rewrites every ticket between a row's old place and its new one (one lane move renumbered 36 files on this repository), and over an ordered list of codes in the sprint file, which stores sprint membership twice, makes every reorder in a sprint collide with every other writer of that file and in git merges, and needs a new committed file for the Backlog.
- **Diskette assigns the numbers.** No caller sends a rank. The input is `position`, the 0-based place in the group after the move. A hand-typed `rank:` breaks nothing: equal ranks are ordered by code and the next drop renumbers when it needs room.
- **Names.** The front matter field and the JSON field are `rank`. The input is `position` on the CLI (`diskette edit --position N`), in MCP (`ticket_update`) and in `PATCH /api/v1/tickets/{code}`. `diskette move --index` keeps its lane meaning.
- **A sprint change without a position clears the rank.** Move to sprint in the row menu, `diskette edit --sprint`, `diskette sprint add`, `diskette sprint remove` and completing a sprint all clear `rank` in the same write, so the ticket follows the ranked rows of its new group, by column then lane. In a group where every row is ranked, that is the end. A ticket never keeps a rank from a group it left.
- **A sprint change with a position** sets the sprint and the rank in one write.
- **Motion (added in review).** A row moved by Move to the top or bottom of its group, Alt+Up, Alt+Down or Move to sprint slides from its old place to its new one, the page scrolls it into view, and an accent tint on it fades over a second. Every row that changed place slides with it. A drag gets none of it, since the pointer already shows where the row went. Under reduced motion there is no slide, the scroll is instant and the tint still fades.
- **Estimate.** 3 points.

## Design

### Group membership and order

A group's members are the same on the server and the page:

- A sprint's members are the tickets whose `sprint` is its code, in any workflow column.
- The Backlog's members are the tickets with no sprint whose column is not resolved. Archived tickets are in no group.

A group's planning order is: members with a rank, by rank ascending and then by code; then members with no rank, by workflow column order, then lane order, then code. A group with no ranks shows the order DEV-0053 shows, so existing repositories and new tickets look the same until the first drop.

### Placement

A new function in `internal/domain` (a sibling of `planOrder` in `internal/domain/move.go`) places ticket `t` at position `p` in group `G`. It runs inside the write lock after `s.ix.Refresh()`, and renders every file it changes with the hash it read, so nothing is written until every file is rendered.

1. List `G`'s members in planning order without `t`, and insert `t` at `p`, clamped to the list. Call `t`'s index `i`.
2. Every row above `t` must be ranked, since ranked rows come before unranked ones. Each unranked row above `t` gets the previous row's rank plus 1024, in order. This happens once per stretch of a group: the first drop deep into an untouched Backlog ranks the rows above it, and later drops write one file.
3. Let `a` be the rank of the row above `t`, or 0 when `t` is first. Let `b` be the rank of the row below `t` when that row is ranked.
   - No ranked row below: `t` gets `a + 1024`.
   - `b - a >= 2`: `t` gets `a + (b - a) / 2` (integer division).
   - Otherwise there is no room: every row from the top down to the last ranked row, `t` included, is renumbered 1024, 2048, 3072 and so on.
4. Only the tickets whose rank changed are written. A drop on the place a ticket already has writes nothing.

The function returns whether `t`'s rank changed and the other tickets' pending writes, the shape `planOrder` returns.

### Edit

`domain.Edit` gains `Position *int`. `Service.Update`:

- With `Sprint` changing and no `Position`: deletes `rank` from the doc, then writes as today.
- With `Position`: works out the group the ticket will be in after the edit (the new sprint when `Sprint` is given, else the current one), places it there, and writes the ticket and the other changed tickets. `ExpectedHash` still guards the ticket itself; the others are guarded by the hashes read under the lock.
- A position in a closed sprint is refused with a validation error ("SPRINT-0001 is closed and its order cannot change"). Joining and leaving a closed sprint is already refused.
- A position for a ticket that will not be a member of the target group (a resolved ticket sent to the Backlog) is ignored and `rank` is cleared.
- A negative position is refused with a validation error.

`setSprint` in `internal/domain/sprints.go`, which `AddToSprint`, `RemoveFromSprint` and `CompleteSprint` use, deletes `rank` when it changes a ticket's sprint. `Move` (a column change) leaves `rank` alone, since the group does not change.

### Index and listing

- `api.Ticket` gains `Rank *int` (`json:"rank,omitempty"`), read from the front matter like `Order`.
- The index's `tickets` table gains a nullable `rank` column, and `schemaVersion` goes from 5 to 6, so an old index is rebuilt on first open.
- `index.List` sorts by planning order when the query names exactly one sprint value (a sprint code, or `none`). Every other query keeps workflow column, lane, then code.
- `diskette list sprint=SPRINT-0003`, `ticket_search` with that query and `GET /api/v1/tickets?q=sprint=SPRINT-0003` therefore list a sprint in planning order.

### CLI, MCP and API

- `diskette edit CODE --position N` (help: "0-based place in the ticket's sprint, or in the backlog when it has no sprint"), combinable with `--sprint`.
- `ticket_update` gains `position` (`*int`, "the 0-based place in the ticket's sprint, or in the backlog when it has none; with sprint, the place in the new sprint").
- `PATCH /api/v1/tickets/{code}` accepts `position`. It still needs `expected_hash`.

### Web

| Name | Change |
|---|---|
| `usePlanningGroups.js` | each group's rows in planning order: ranked by `rank` then code, then the unranked rows in the current column then lane order |
| `planningRanks` (a new pure function in `web/src`) | the same placement as the Go function: given a group's rows in planning order, a code and a position, it returns the new rank of every ticket whose rank changes |
| `usePlanningSortable.js` | `placeFor` and its column rule go, so the line follows the pointer to every place in a group; the drop sends the position in the target list, the faded copy not counted |
| `useBacklogMoves.js` | `reorder(code, position, said)`, `toEdge` and `onMoveKey` place by position in the group across columns; a drag into another group is one edit with `sprint` and `position`; Move to sprint sends `sprint` alone |
| `useTicketWrites.js` | `rank` joins the card fields; an edit can carry `position`, and its preview applies the ranks `planningRanks` returns to every changed card, and puts them all back on a refusal or a conflict |
| `api/tickets.js` | `editTicket` passes `position` through |
| `useShortcutTable.js` | the Alt+Up and Alt+Down row reads "Move the focused ticket within its group" |
| `usePlanningMotion.js` (new) | `capture()` measures the rows before a move and returns a function that, after the page redraws, slides each moved row from its old place over `--dur-slow`, scrolls the moved row into view and adds `dk-planning-arrived` to it; `reorder` and `moveToGroup` in `useBacklogMoves.js` take `{ animate }`, which the menu and the keys set and a drag leaves off |

The page shows the new order the moment a row is dropped. `planningRanks` gives the same numbers the server writes, so the server's answer and the live reload after it change nothing on screen. A refused or conflicting write puts every previewed rank back and shows the reason, as DEV-0053's moves do.

Alt+Up and Alt+Down move a row one place in its group. On the first row of a group Alt+Up moves it to the end of the previous shown group, and on the last row Alt+Down moves it to the start of the next one, as in DEV-0053. The announcement at a column edge goes, since columns no longer bound a move.

Words:

- A reorder announces "DEV-0035 moved to position 2 of 5 in SPRINT-0003" ("in the backlog" for the Backlog) and toasts "Moved DEV-0035 to position 2 in SPRINT-0003".
- Move to the top or bottom of its group keeps its toasts ("Moved DEV-0035 to the top of SPRINT-0003").
- A move between groups keeps DEV-0053's toasts and announcements.

The drop line, the faded copy and the lifted row stay as DEV-0053 built them. The motion added in review is the one new look; the user approved it on the scratch board in place of a mockup.

### Error handling

- A stale `expected_hash` on the moved ticket answers 409, as today.
- A neighbor that changed between the index refresh and its write fails the write with a conflict, and nothing is written, since every file is rendered before the first write.
- A closed sprint or a negative position answers 422 with the validation message, the status every validation error has.

## Testing

- **Go domain** (`internal/domain`): a drop between two ranked rows takes the midpoint and writes one file; a drop at the top; a drop after the last ranked row; a drop among unranked rows ranks the rows above it; two neighbors with no room renumber the group; a drop on the current place writes nothing; a sprint change with no position clears `rank`; a sprint change with a position ranks in the new group; `AddToSprint`, `RemoveFromSprint` and `CompleteSprint` clear `rank`; a closed sprint and a negative position are refused; a resolved ticket sent to the Backlog with a position has no rank; a column move keeps `rank`.
- **Index**: `rank` is stored and read; a single-sprint query and `sprint=none` sort in planning order; other queries keep their order.
- **CLI, MCP, API**: `--position`, `position` in `ticket_update` and in the PATCH body reach `Update`.
- **Web** (Vitest): `planningRanks` with the same cases as the Go tests; group order with mixed ranked and unranked rows; a drag across columns sends the edit with the position; Alt+Up and Alt+Down cross columns and groups; a refusal puts the ranks back; the shortcut label; the motion slides moved rows, scrolls to and tints the moved row, keeps only the tint under reduced motion, and runs for the menu and the keys and never for a drag or a rollback.
- **Browser** (headless, scratch copy, port 7759): the PLN-0003 case from the ticket.

## Verification Plan

### VP-1: A drag places a row anywhere in its group (covers AC 1, 5)

- **Preconditions:** a scratch project served on port 7759 with a sprint holding Todo rows and one In Progress row last, as SPRINT-0003 of the test folder does.
- **Expectations:** dragging the In Progress row up below a Todo row moves the line with the pointer to that place, and the drop keeps it there.
- **Verified when:** after the drop and a reload the row is at the dropped place, `git diff` in the scratch project shows one ticket file changed with only `rank:` and `updated:` lines, and the board's lanes list the same order as before.

### VP-2: A drag into another group, and Move to sprint (covers AC 2)

- **Preconditions:** the same scratch project with a planned sprint and the Backlog shown, some rows in the target ranked.
- **Expectations:** a drag into another group places the row at the line; Move to sprint gives the ticket no rank.
- **Verified when:** after a reload the dragged row is at its dropped place in the target group, and the ticket moved with the menu has no `rank:` in its file and is listed after the target's ranked rows.

### VP-3: Group order with and without ranks (covers AC 3)

- **Preconditions:** a group with no ranked tickets, and a group with some ranked and some unranked tickets.
- **Expectations:** the unranked group lists by column then lane, as DEV-0053 does; the mixed group lists ranked rows first.
- **Verified when:** the Vitest group order cases pass and the page shows both orders in the browser.

### VP-4: Keys and the top and bottom items cross columns (covers AC 4)

- **Preconditions:** a writer with focus on a row whose neighbor above is in another column.
- **Expectations:** Alt+Up moves it above that neighbor; Move to the top of its group puts it first whatever its column; focus stays on the row and the move is announced with its position.
- **Verified when:** after each move and a reload the row is where the key or the item put it, and the announcement reads "<code> moved to position <n> of <m> in <group>".

### VP-5: Writes and conflicts (covers AC 6)

- **Preconditions:** a group whose rows are ranked, and a second writer (the CLI) changing a ticket the page shows.
- **Expectations:** a typical drop writes one file; a drop with no room renumbers only the tickets whose rank changes; a drop against a stale hash is refused.
- **Verified when:** the Go placement tests pass, `git status` after a browser drop between two ranked rows lists one file, and a drop after `diskette edit` changed the dragged ticket puts the rows back with the conflict toast.

### VP-6: CLI, MCP and API (covers AC 7)

- **Preconditions:** the scratch project and the built binary.
- **Expectations:** `diskette edit CODE --position 0` puts the ticket first in its group; `--sprint X --position N` moves and places it in one write; `ticket_update` and `PATCH /api/v1/tickets/{code}` take `position`; `diskette list sprint=X` lists the planning order.
- **Verified when:** the CLI, MCP and API tests pass, and `diskette list sprint=SPRINT-0003` after the commands prints the codes in the order the page shows.
