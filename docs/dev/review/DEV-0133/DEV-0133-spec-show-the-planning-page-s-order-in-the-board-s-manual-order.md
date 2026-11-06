# Make the board and the Planning page share one order, and retire the lane order

**Code:** DEV-0133 · **Date:** 2026-11-06 · **Ticket:** [DEV-0133-ticket-show-the-planning-page-s-order-in-the-board-s-manual-order.md](DEV-0133-ticket-show-the-planning-page-s-order-in-the-board-s-manual-order.md)

## Summary

A ticket stores two orders today: the lane order `order:`, which the board's Manual order follows, and the planning rank `rank:`, which the Planning page follows inside one group. A reorder on one page never reaches the other. This change keeps one order, the `rank:` integer, over every ticket in the project. A board lane and a Planning group are two filtered views of that one list, so they cannot disagree. The `order:` field is retired, and a one-time `diskette doctor --fix` migrates a repository to it.

## Decisions

Agreed with the user on 2026-11-06:

- **One order.** `rank:` is global. The order of tickets is: tickets with a rank, by rank ascending and then by code; then tickets with no rank, by code. A lane is the tickets of one column in that order. A sprint's group is the tickets of that sprint in that order. The Backlog group is the tickets with no sprint whose column is not resolved, in that order.
- **Placement.** Every reorder names a 0-based position in a view, and Diskette gives the moved ticket a rank between its two new neighbours in that view, using the sparse step of 1024, so the common case writes one file. When there is no gap, only the fewest ranked rows around the spot are renumbered (the local respace below), so a move writes a handful of files.
- **Rank survives moves.** A column change keeps the rank. A sprint change (`diskette edit --sprint`, `diskette sprint add`, `diskette sprint remove`, completing a sprint, Move to sprint) keeps the rank. A move with no position keeps the rank as it is.
- **`order:` is retired.** Nothing writes it, nothing sorts by it, `api.Ticket` has no `Order`, and `diskette doctor --fix` deletes it from every file.
- **Migration.** `diskette doctor --fix` gives every ticket a global rank in this sequence: the active sprint, then the planned sprints by code, then the Backlog, then the closed sprints newest first, each in its current planning order; then every other ticket (resolved tickets in no sprint, tickets whose sprint names no sprint file) by workflow column, then old `order:`, then code. It deletes `order:` from every file. It does not stamp `updated`, since the repair is no one's edit. The repair rewrites most ticket files once, so it is committed on its own.
- **Doctor check.** `diskette doctor` and `diskette check` report a repository where any ticket file still holds `order:`, or where two ticket files hold the same `rank:` value.
- **Names unchanged.** The inputs stay `diskette move --index`, `diskette edit --position`, `ticket_move` and `ticket_update` `position`, and `position` in `POST /api/v1/tickets/{code}/move` and `PATCH /api/v1/tickets/{code}`. The front matter and JSON field stays `rank`.
- **Behaviour change for the PR.** A reorder on one page also moves the ticket on the other page relative to its new neighbours, since there is one order. A ticket moved to another column with no position keeps its place by rank in the new lane, where it used to go to the bottom.
- **Estimate.** 5 points, as the ticket has it.

## Design

### The order and its views

The index lists every query in the order above (`less` in `internal/index/index.go` loses its column and `order` rules, and `planningLess` goes). A view is a list of codes taken from that order:

| Entry point | The view that `position` indexes |
|---|---|
| Board lane drag, Alt+Up and Alt+Down on a card, `diskette move CODE COLUMN --index N`, `ticket_move`, `POST /api/v1/tickets/{code}/move` | The target column's lane: every ticket in that column, hidden columns included, without the moved ticket. This is what the position means today. |
| Planning page drag, Alt+Up and Alt+Down on a row, Move to the top or bottom, `diskette edit CODE --position N`, `ticket_update`, `PATCH /api/v1/tickets/{code}` | The ticket's group after the edit: the sprint the ticket will be in, or the Backlog when it has none, without the moved ticket. This is what the position means today. |

### Placement between the neighbours

Placement works on the whole order, so it can respect every view at once.

1. List every ticket, hidden columns included, in the order above. Call it `all`.
2. Take the view's codes without the moved ticket, and clamp the position to the view's length. Call the clamped position `p`.
3. When the moved ticket already has place `p` in its view, nothing is written.
4. Find the place in `all` (without the moved ticket) where the ticket goes: right before the view's member now at `p` when there is one; otherwise right after the view's last member; otherwise at the end of `all`.
5. Rank the ticket at that place with the rules of `planRanks`: every unranked ticket above the place gets a rank first (so a place deep among unranked tickets ranks the tickets above it once), then the ticket takes the midpoint of its two global neighbours when they leave a gap of 2 or more, or the rank above plus 1024 when no ranked ticket is below. With no gap, the local respace applies: a window of rows is widened outward from the place, one row on each side per step, until the rank span between the window's outer neighbours holds the window's rows at a spacing of at least 64, and the window's rows are spread evenly inside that span. A side with no ranked neighbour (the very bottom, or just before unranked tickets) is open and always fits, at 1024 per row. The span's lower end is 0 when nothing is above, so a respace at the very top works from rank 0.
6. Only the tickets whose rank changed are written, and every file is rendered with the hash it was read at before the first is written, so a file that cannot be rewritten stops the change before it starts.

A ticket between the same two view neighbours may have other views' tickets between its rank and theirs. That is the point of one order: the ticket is right between the two the user saw, and the others keep their places relative to it.

### Migration and the doctor check

`internal/health` reads files directly, so the check and the repair do too. The repair reads each ticket's `rank:` and `order:`, builds the sequence in Decisions, numbers the tickets 1024, 2048, 3072 and so on, and writes `rank:` and removes `order:` in a file only when either changes. A code held by more than one ticket file, and a file that does not parse, are skipped and still reported by their own checks. The repair is idempotent: a second run writes nothing.

"Overlapping ranks" means two or more parsed ticket files whose `rank:` holds the same integer. When a file still holds `order:`, the migration removes every overlap, since it numbers every ticket afresh. When no file holds `order:` (a migrated repository where a merge gave two tickets one rank), the repair keeps the current order (rank, then code) and separates only the tied tickets: each run of k tickets sharing rank r, followed by the next distinct rank R, gives its j-th ticket (j from 0) the rank r + j*(R-r)/k, or r + j*1024 when no rank follows; only when R-r is less than k does it renumber the whole order at 1024 per ticket in its current order.

### Index

The `tickets` table drops its `ord` column and keeps `plan_rank`. `schemaVersion` goes from 6 to 7, so an existing `state.sqlite` is rebuilt on first open (an index is a cache of the files; `errSchema` in `internal/index/index.go` triggers the rebuild).

### Web

- `usePlanningRanks.js` gains `byRank` (the comparison of the order above) and `viewRanks(all, view, code, position)`, the twin of the Go placement. `planningRanks` stays as the pure core.
- `useBoard.js` exposes `ordered`, the board's tickets in that order, and every consumer that needs lane or group order reads it: `sortTickets` for Manual order in `useBoardView.js`, `usePlanningGroups.js`, `useLaneSortable.js`, `useCardMoveKeys.js`.
- `useTicketWrites.js`: a column move previews the new column and the ranks `viewRanks` returns, and puts every changed card back on a refusal; `placeCard` in `useDropPosition.js` goes. A Planning edit with a position previews through `viewRanks` too. A sprint change keeps the previewed rank.
- `order` leaves the ticket typedef in `api/tickets.js` and `CARD_KEYS`.

The preview and the server agree on the order of the visible tickets. Their numbers can differ when an archived ticket's rank lies between two visible ones, since the board does not load archived tickets; the live reload after the write replaces the previewed numbers.

### CLI, MCP, API and help

Behaviour and signatures are unchanged except for the help text: `diskette list` lists every query in rank order, `diskette move --index` and `ticket_move` describe the lane position as the place among the tickets of the column, and `diskette doctor` describes the new check and repair.

### Error handling

A stale `expected_hash` answers 409 as today. A neighbour that cannot be rewritten fails the move or edit with a validation error before any file changes. A closed sprint or a negative position answers 422 as today.

## Acceptance Criteria

1. Reordering tickets in a sprint on the Planning page changes the order of those tickets in the board's Manual-order lane, and reordering a lane on the board changes the order of the same tickets on the Planning page.
2. Every reorder, from the board, the Planning page, `diskette move --index`, `diskette edit --position`, MCP and the API, gives the moved ticket a rank between its two new neighbours in the view the position indexes. A reorder between two ranks with a gap writes one ticket file; a reorder with no gap renumbers the local window AC 10 describes.
3. A ticket keeps its rank when it changes column or sprint, and a move with no position leaves the rank as it is.
4. No code writes `order:`, nothing sorts by it, and the ticket JSON has no `order`. `diskette list` and `GET /api/v1/tickets` list in rank order, then code, with unranked tickets last.
5. `diskette doctor --fix` gives every ticket a unique global rank in the migration sequence, deletes `order:` from every file, stamps no `updated`, and a second run changes nothing. In a repository with no `order:` left, it separates tied ranks in the current order and writes only the tied files after the first of each run.
6. `diskette doctor` and `diskette check` report a repository that holds `order:` or overlapping ranks, and report nothing for a migrated repository.
7. The board and the Planning page preview a reorder at once on both pages, and put the previous order back with the reason when the server refuses it.
8. A place deep among unranked tickets ranks the unranked tickets above it once, so a repository with no ranks keeps its visible order after its first reorder.
9. The `--help` text, the MCP tool descriptions and the doctor description say what is now true.
10. A move into a spot with no gap renumbers only a window of rows around the spot, so the number of files it writes depends on the window and the size of the repository does not matter; a run of moves into the same spot writes a handful of files each time and keeps the global order, at the very top (rank 1 with nothing above), at the very bottom, and beside unranked tickets.

## Testing

- **Go domain** (`internal/domain`): the local respace (a window at the top, at the bottom, beside unranked tickets, and a run of moves into one spot); the neighbour-based placement for a lane view and a group view, a lane drop between ranks held by tickets of different sprints, a no-gap respacing across the whole order, a place among unranked tickets, a drop on the current place writing nothing; a column move and every sprint operation keeping the rank; `Move` with no position keeping the rank.
- **Index**: the order of every query is rank then code with unranked last; a schema 6 index is rebuilt.
- **Health**: the check finds `order:` and overlapping ranks and nothing in a clean repository; the repair follows the migration sequence, writes the minimal files, stamps nothing and is idempotent.
- **CLI, MCP, API**: `move --index`, `ticket_move`, the move route and `edit --position` reach the placement; `doctor` and `check` print the new problem and the repair.
- **Web** (Vitest): `byRank` and `viewRanks` with the same cases as the Go tests; the board's Manual order and the Planning groups follow rank; a lane drag and a Planning drag preview ranks on both pages and put them back on a refusal.
- **Browser** (headless, scratch project, port 7759): the Tekton case from the ticket.

## Verification Plan

### VP-1: The Planning order shows on the board (covers AC 1, 7)

- **Preconditions:** a scratch project served on port 7759 with an active sprint holding two tickets in the same column, `ABC-0001` first and `ABC-0002` second.
- **Expectations:** after the Planning page puts `ABC-0002` above `ABC-0001`, the board's Manual-order lane lists `ABC-0002` first; after the board puts `ABC-0001` back above it, the Planning page lists `ABC-0001` first.
- **Verified when:** each page shows the new order at once and again after a reload, and `git diff` in the scratch project shows one ticket file changed per reorder, with only `rank:` and `updated:` lines.

### VP-2: A reorder is placed between its neighbours (covers AC 2, 8)

- **Preconditions:** a scratch project with five unranked tickets in one column, and the built binary.
- **Expectations:** `diskette move ABC-0005 todo --index 2` leaves the five in the order 1, 2, 5, 3, 4, ranks the three tickets above and including the moved one, and a second move between two ranked tickets writes one file.
- **Verified when:** `diskette list` prints the codes in that order, `git status` after the second move lists one file, and the Go placement tests pass.

### VP-3: Rank survives column and sprint changes (covers AC 3)

- **Preconditions:** a ranked ticket in an active sprint.
- **Expectations:** moving it to another column with no position, then to a planned sprint with `diskette edit --sprint`, leaves its `rank:` as it was.
- **Verified when:** the ticket file holds the same `rank:` value after each change, and the domain tests pass.

### VP-4: `order:` is gone from the data and the API (covers AC 4)

- **Preconditions:** a migrated scratch project.
- **Expectations:** no ticket file holds `order:`, `diskette list --json` and `GET /api/v1/tickets` show no `order` key, and lists follow rank.
- **Verified when:** a search of the scratch project for `^order:` finds nothing and both outputs list the same codes in rank order.

### VP-5: The migration (covers AC 5)

- **Preconditions:** a scratch project written in the old format: an active sprint, a planned sprint, a Backlog, a closed sprint, a done ticket in no sprint, tickets with `order:` and per-group `rank:` values that overlap across groups.
- **Expectations:** `diskette doctor --fix` numbers the tickets 1024, 2048 and so on in the migration sequence and removes every `order:`; a second run reports nothing and writes nothing.
- **Verified when:** `diskette list` prints the active sprint's tickets first in their old planning order, then the planned sprint, the Backlog, the closed sprint and the rest, `updated:` lines are unchanged, and `git status` after the second run shows no new change.

### VP-6: The doctor check (covers AC 6)

- **Preconditions:** the old-format scratch project of VP-5 before the repair, and a project with two tickets holding `rank: 1024`.
- **Expectations:** `diskette doctor` prints an `order` problem for each, `diskette check` exits 1; after the repair both exit clean.
- **Verified when:** the printed lines name the problem and `diskette check` exits 1 before and 0 after.

### VP-7: CLI, MCP, API and help (covers AC 2, 9)

- **Preconditions:** the scratch project and the built binary.
- **Expectations:** `diskette move`, `ticket_move` and the move route place by lane position with the same result; `diskette edit --position`, `ticket_update` and the PATCH route place by group position; `--help` and the tool descriptions match.
- **Verified when:** the CLI, MCP and API tests pass, and `diskette move --help`, `diskette list --help` and `diskette doctor --help` read as the Design describes.

### VP-8: A move with no gap renumbers a window (covers AC 2, 10)

- **Preconditions:** a scratch project with 40 tickets ranked 1024, 2048 and so on in one column, and the built binary.
- **Expectations:** fourteen `diskette move` calls into the same lane position (ten halvings use up the gap, the rest find none) each write at most 8 ticket files, and the order of every ticket stays what the lane and `diskette list` show; a move to position 0 of a lane whose first ticket has rank 1, and a move to the end, renumber a window without touching the rest.
- **Verified when:** `git status --short` after each call lists at most 8 files, `diskette list` prints the expected order after the fourteenth, and the Go and web respace tests pass.
