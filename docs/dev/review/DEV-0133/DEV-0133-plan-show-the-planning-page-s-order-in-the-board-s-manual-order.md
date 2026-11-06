# Make the board and the Planning page share one order, and retire the lane order

**Code:** DEV-0133 · **Date:** 2026-11-06 · **Ticket:** [DEV-0133-ticket-show-the-planning-page-s-order-in-the-board-s-manual-order.md](DEV-0133-ticket-show-the-planning-page-s-order-in-the-board-s-manual-order.md) · **Spec:** [DEV-0133-spec-show-the-planning-page-s-order-in-the-board-s-manual-order.md](DEV-0133-spec-show-the-planning-page-s-order-in-the-board-s-manual-order.md)

**Estimate:** 5 points: 3 phases and 11 tasks.

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes for tracking. This plan describes the work. A builder writes the code and the tests from the behavior stated here, test first. Attribution is off: nothing written for this plan carries an attribution marker of any kind, and every subagent dispatched from it is told so.

**Goal:** One `rank:` order over every ticket. A board lane and a Planning group list their tickets in it, every reorder places the moved ticket between its two new neighbours in the view the reorder was made in, and `diskette doctor --fix` migrates a repository from `order:` plus per-group ranks to it.

**Design:** The spec has the decisions, the placement rules, the migration sequence and the Verification Plan. The look of both pages is unchanged, so there is no mockup.

**Architecture:** Phase 1 is Go: the index sorts by rank then code, one placement function works on the whole order and takes a view (a lane or a group), and `Move`, `Update`, `prepareRelocate` and `setSprint` use it and keep the rank, and a no-gap respace renumbers a local window. Phase 2 is the doctor check and the migration in `internal/health`, then the migration of this repository. Phase 3 is the web client: the board and the Planning page read the same order and preview a reorder through a twin of the Go placement.

**Tech stack:** Go with the standard `testing` package and SQLite through the existing index. Vue 3.5 `<script setup>`, Vitest with happy-dom (behavior is tested in composables), SortableJS (already a dependency), ESLint with the repo's rules in `web/eslint/rules/`, Prettier, Stylelint, cspell.

## Global Constraints

- Commits are Conventional Commits, subject line only, with no trailer and no attribution of any kind. No ticket code, phase, task, Acceptance Criterion, spec or `docs/` path in code, comments, test names or commit subjects. Use `fix: ...` for Go and `fix(web): ...` for web; the data migration of this repository is `docs: ...` since its diff is only ticket files.
- Comments and JSDoc are plain sentences in the style of the surrounding file, with no em dash, no en dash and no negative parallelism, and none of the verbs "sits", "lives", "lands", "surfaces", "owns", "drives", "touches" for a thing that cannot do that.
- The order is: tickets with a rank, by rank ascending and then by code (`store.CodeLess` in Go, `byCode` in `usePlanningGroups.js` in JS, both compare the numeric part as a number); then tickets with no rank, by code. Hidden columns are part of it. Nothing else decides the order of two tickets.
- A view is a list of codes taken from that order. A lane is the tickets of one column (`index.Query{Columns: []string{column}, All: true}`). A group is a sprint's tickets without hidden columns, or the Backlog: tickets with no sprint whose column is not resolved (`Service.groupRows` in `internal/domain/move.go`). `position` always means the 0-based place in the view after the move, without the moved ticket.
- A reorder places by neighbours: it never assigns a rank from a position number. A reorder between two ranks with a gap of 2 or more writes one file.
- No code writes, reads or sorts by `order:` once Phase 1 is built, except the doctor repair, which reads it from the file to migrate and deletes it.
- A respace renumbers only the window it needs: it widens outward from the spot and spreads the window's rows evenly (Task 1.5).
- Placement renders every file it will change with the hash it read, and writes none until all are rendered (the `pendingWrite` pattern in `internal/domain/move.go`).
- A web composable file is `src/composables/useX.js` and exports one named function `useX` (the `composable-shape` rule), with JSDoc `@param` and `@returns`. A component's `<script setup>` holds imports, macros, composable calls and reactive declarations only (the `no-littering` rule).
- At the end of every Go task: `gofmt -l ./internal ./cmd` prints nothing and `go test ./... 2>&1 | tail -15` passes. At the end of every web task: `cd web && npx prettier --write <the files the task changed>`, then `npx vitest run <the test files the task changed>` passes.
- Never use port 7700. The scratch server runs on 7759, in the foreground, stopped with Ctrl+C. Work in the worktree `/storage/development/lioneil/diskette/.claude/worktrees/DEV-0133`, never in `/storage/development/lioneil/diskette`.

## Symptom and repro

With the board's sort on Manual order, a lane keeps its own order while the Planning page lists the same tickets in the order set while planning, and neither page's reorder reaches the other.

1. In a project with an active sprint holding two tickets in the same column, `ABC-0001` and `ABC-0002`, run `diskette serve --port 7759`.
2. On the Planning page, drag `ABC-0002` above `ABC-0001`.
3. Open the board with the sort on Manual order: the lane still lists `ABC-0001` first.

A real case in the Tekton repository: DEV-0009 (`order: 10`, `rank: 512`) and DEV-0114 (`order: 50`, `rank: 128`) are in SPRINT-0002 and the same column. The Planning page lists DEV-0114 first and the board lists DEV-0009 first.

## Code grounding

Each name below was read in the repo on 2026-11-06.

- Modify: `internal/api/api.go`: `Ticket.Order *int` (line 18) goes; `Rank *int` stays. `internal/store/ticket.go`: `Order: d.GetInt("order")` in the `Ticket.API` constructor (line 52) goes.
- Modify: `internal/index/index.go`: `schemaVersion = "6"` (line 23), the `tickets` table in `schema` (`ord INTEGER` line 43, `plan_rank INTEGER` line 44), `ticketColumns` (line 58), `upsert` (the 21-placeholder insert at line 300, `t.Order, t.Rank` at 302), `List` (372, the `len(q.Sprints) == 1` branch picks `planningLess`), `less` (423, sorts by column index, then `Order`, then code), `planningLess` (440, goes), `query` (466, scans `order` and sets `t.Order` at 486).
- Modify: `internal/domain/move.go`: `Move` (18), `prepareRelocate` (92, `d.Delete("order")` at 104), `planOrder` (112, goes), `rankStep` (156), `rankRow` (159), `planRanks` (167, stays as the pure core), `groupRows` (233), `planRank` (251, replaced by `planPlace`). `internal/domain/update.go`: `Update`, the rank handling between the sprint checks and the write (the `hadRank`, `member` and `planRank` block). `internal/domain/sprints.go`: `setSprint` (449, `t.Doc.Delete("rank")` at 456).
- Modify: `internal/health/health.go` (`Kinds`, `scanner`, `scan`, the check goes beside `priorities`) and `internal/health/fix.go` (`Fix`, its kind loop, the repair beside `renamePriority`). `internal/domain/doctor.go`: `Service.Doctor` (already calls `health.Fix` then `s.ix.Refresh()`; unchanged).
- Modify (help text): `internal/cli/move.go` (`--index` flag and `Short`), `internal/cli/list.go` (the `Long` of `listCmd`, the last sentence names planning order), `internal/cli/doctor.go` (`Short` of `doctorCmd`, `Short` of `checkCmd`), `internal/mcpserver/server.go` (the `ticket_move` description), `internal/mcpserver/tools.go` (`moveInput.Position` tag), `internal/httpserver/writes.go` (the comment on `move`).
- Test (Go): `internal/domain/domain_test.go` (helpers `setup`, `read`, `snapshot`, `changed`, `rankOf`, `wantRank`, `writeRank`, `sprintWith`, `rankedSprintOfThree`; the tests that change are `TestMoveStampsResolvedAndReordersTheLane` at line 287, `TestMoveIntoALaneWithAPartlyReadNeighbourChangesNothing` at 412 whose broken file holds `order: 2` at 405, `TestPlanRankWritesOnlyTheTicketsWhoseRankChanges` at 1785, `TestPlanRankOfAPartlyReadNeighbourFailsBeforeAnyWrite` at 1808, the `TestPosition*` tests from 1889 to 2190, `TestSprintChangeWithNoPositionClearsTheRank` at 2040, `TestAddRemoveAndCompleteClearTheRank` at 2080, `TestAResolvedTicketSentToTheBacklogWithAPositionHasNoRank` at 2159, `TestAColumnMoveKeepsTheRank` at 2181), `internal/index/index_test.go` (`TestListReadsTheRank` at 457, `TestAGroupListsInPlanningOrder` at 473, `TestOtherQueriesKeepColumnOrder` at 491, `TestAnEarlierSchemaIsRebuiltWithRanks` at 519, `TestSchemaMismatchRebuilds` at 124, the `extra` helper line 454 that writes `order: 1`), `internal/health/health_test.go` (helpers `setup`, `write`, `kinds`; model `TestFixRewritesARenamedPriorityAndKeepsTheRestOfTheFile` at 205), `internal/cli/edit_test.go`, `internal/mcpserver/server_test.go` (`TestTicketUpdatePositionPlacesATicket` at 227), `internal/httpserver/writes_test.go` (`TestAPositionAnswers422WhenInvalid` at 247, `TestAMoveNeedsATicketAndAColumn` at 259). `internal/importer/importer_test.go` writes `order:` in imported fixtures (lines 56, 98, 148, 165); the importer copies unknown keys as they are, so those tests keep passing and stay unchanged.
- Modify (web): `web/src/composables/usePlanningRanks.js` (`planningRanks`, `STEP`), `useBoard.js` (the return at line 56), `useBoardView.js` (`sortTickets` at 66 keeps the server's array for `manual`; `viewColumns` at 130 calls it on `tickets.value`), `usePlanningGroups.js` (`inColumnOrder` at 44-52 sorts by rank then column), `useLaneSortable.js` (`lane` at line 29 filters `tickets.value`), `useCardMoveKeys.js` (its `lane`), `useDropPosition.js` (`placeCard` at 8 goes, `dropPosition` stays), `useTicketWrites.js` (`CARD_KEYS` lists `'order'` at line 36, `plannedRanks` at 96, `saveEdit` at 222, `move` at 248 uses `placeCard`), `web/src/api/tickets.js` (the `order` typedef at line 20 and the `position` doc of `moveTicket` at 122).
- Test (web): `web/tests/usePlanningRanks.test.js`, `usePlanningGroups.test.js`, `useDropPosition.test.js` (the `placeCard` block at 35 goes), `useTicketWrites.test.js`, `useBoardView` tests that sort by Manual order, `usePlanningSortable.test.js`, `usePlanningRowMoves.test.js`, `useDropMenu.test.js`, `usePlanningRowMenu.test.js`. The last four mention `rank` or `placeCard` in fixtures and may need the new order in their expected lists.
- Reuse check: `planRanks` already ranks unranked rows and takes midpoints, so it stays the core and the new function only chooses the place in the whole order; Task 1.5 replaces only its no-gap branch. `dropPosition` in `useDropPosition.js` already turns a visible neighbour into a lane position and stays.
- Docs: `README.md` and `docs/wiki/` do not describe the lane order or the rank (searched for order, rank, planning order, `--index`). The documentation is the `--help` text and the MCP descriptions in the help list above, and the repair message of `diskette doctor`.

Settled from the code:

- `diskette move --index N` indexes the target column's lane today (`planOrder` lists `Query{Columns: []string{column}, All: true}`), and stays that way. The flag is `--index`; the ticket's "`--position`" means it. `diskette edit --position N` indexes the ticket's group and stays that way.
- Migration of tickets in no group: resolved tickets with no sprint and tickets whose sprint names no sprint file go last, by workflow column, then old `order`, then code. Closed sprints go after the Backlog, newest first, each in its planning order, which is the order the Planning page lists them in.
- The web client never sends `order`. It sorts the board's Manual order by keeping the server's array (`sortTickets`), and sorts the Planning groups by rank then column (`inColumnOrder`). Both change. `order` appears in the ticket typedef and in `CARD_KEYS` of `useTicketWrites.js` and goes.
- The index has an `ord` column and `schemaVersion = "6"`. The column goes and the version becomes `"7"`; a version mismatch rebuilds the index on open (`errSchema`, tested by `TestSchemaMismatchRebuilds`), so no migration code is needed.

## Confidence

- Placement: one function, `planPlace`, mirrors `planRank` (`internal/domain/move.go`) in shape (load changed neighbours with `s.load`, render, return `pendingWrite`s) and reuses `planRanks`. The rejected alternative is calling `planRanks` on the view's rows only: when there is no gap, it renumbers the view's tickets and moves them past tickets of other views whose ranks lay between, so the other pages' orders change. Working on the whole order keeps every view stable. The no-gap respace is local (Task 1.5). The rejected alternative is the existing renumbering from the top down to the last ranked row, which rewrites every ranked ticket above the spot and, on the whole order, does so after about ten moves to the very top. Confidence is high for the algorithm and medium for the window's spacing constant (64), which the run-of-moves test pins.
- Index: `less` keeps its place and shrinks; the rejected alternative is an SQL `ORDER BY`, since every other sort already happens in Go after the query.
- Doctor: the check and the repair mirror `priorities` and `renamePriority` (a repo-level read of the parsed docs, a repair that writes with the hash it read and stamps nothing). A repository with overlapping ranks and no `order:` gets `separateTies`, which keeps the current order and writes only the tied files; the rejected alternative is running the migration sequence there, which reorders lanes across groups and rewrites every ticket file.
- Web: the twin of the Go placement mirrors `planningRanks` in `usePlanningRanks.js`. The preview numbers can differ from the server's when an archived ticket's rank lies between two visible ones; the order never differs.
- Untested at plan time: every snippet below. Each task's test shows it fails and then passes.

## Batching

Phase 1 runs 1.1, 1.2, 1.3, 1.4, 1.5 in order. Phase 2 starts after Phase 1 and runs 2.1, 2.2, 2.3 in order. Phase 3 needs only Phase 1 and can be built in parallel with Phase 2: 3.1 first, then 3.2 and 3.3 in either order.

## Phase 1: The server keeps one order and places by neighbours (3 points)

Go only. The slice ships on its own: after it, `diskette list`, the API, `diskette move --index` and `diskette edit --position` follow one rank order, and the web pages show the new order after their next reload, while repositories that still hold `order:` list by rank alone until Phase 2.

### Task 1.1: Drop `order` and list every query in rank order

**Files:**
- Modify: `internal/api/api.go`, `internal/store/ticket.go`, `internal/index/index.go`
- Test: `internal/index/index_test.go`

**Interfaces:**
- Produces: `api.Ticket` without `Order`. `Rank *int` with tag `json:"rank,omitempty"` stays.
- Produces: `schemaVersion = "7"` and a `tickets` table without `ord`; `ticketColumns` and the `upsert` insert lose `ord`.
- Produces: `func (ix *Index) less(a, b api.Ticket) bool`, the one comparison. `planningLess` and the `len(q.Sprints) == 1` branch of `List` go.

The rule of `less`, as code because the order of the cases is the decision:

```go
func (ix *Index) less(a, b api.Ticket) bool {
	switch {
	case a.Rank != nil && b.Rank != nil && *a.Rank != *b.Rank:
		return *a.Rank < *b.Rank
	case a.Rank != nil && b.Rank == nil:
		return true
	case a.Rank == nil && b.Rank != nil:
		return false
	}
	return store.CodeLess(a.Code, b.Code)
}
```

`less` no longer reads `ix.cfg`; leave it a method only if a caller needs that, otherwise make it a plain function.

**Breaking cases:** ranks that tie (`1024` twice) must order by numeric code, `ABC-0002` before `ABC-0010`, since a string compare would reverse them; an unranked ticket with a low code must still come after a ranked ticket with a high code.

- [x] **Step 1: Write the failing tests** in `internal/index/index_test.go`, replacing the three planning-order tests, using `write(t, cfg, column, code, front, body)`:
  - `TestEveryQueryListsInRankOrder`: tickets `ABC-0001` (todo, no rank), `ABC-0002` (in-progress, `rank: 2048`), `ABC-0003` (todo, `rank: 1024`), `ABC-0004` (todo, `rank: 2048`), `ABC-0005` (backlog, no rank), `ABC-0010` (done, `rank: 1024`). `List(Query{All: true})` returns `ABC-0003, ABC-0010, ABC-0002, ABC-0004, ABC-0001, ABC-0005`. The same codes under `Query{Sprints: []string{"SPRINT-0001"}}` (tickets given that sprint) and `Query{Columns: []string{"todo"}}` keep their relative order.
  - `TestListReadsNoOrderField`: a file written with `order: 3` and `rank: 1024` lists with `Rank` 1024, and the JSON of the ticket has no `"order"` key.
  - `TestAnEarlierSchemaIsRebuilt`: set `meta.schema_version` to `'6'` as `TestSchemaMismatchRebuilds` does at line 124, close, reopen, `Refresh`, and a ticket with `rank: 1024` lists with `Rank` 1024.
  - Delete `TestAGroupListsInPlanningOrder`, `TestOtherQueriesKeepColumnOrder` and `TestAnEarlierSchemaIsRebuiltWithRanks`, and the `order: 1` line at 454.
- [x] **Step 2: Run them, watch them fail**: `go test ./internal/index/ -run 'EveryQuery|NoOrder|EarlierSchemaIs' -v` → FAIL on the order assertion, since the lane still sorts by column first (the failure is an assertion and the package compiles). Record `Failure seen: TestEveryQueryListsInRankOrder: <the assertion line>`.
- [x] **Step 3: Minimal implementation.** Remove `Order` from `api.Ticket` and from `store.Ticket.API`. In `index.go` bump `schemaVersion`, drop `ord` from `schema`, `ticketColumns`, the `upsert` insert (20 placeholders) and the `query` scan (`order sql.NullInt64` and `t.Order`), replace `less` with the code above and delete `planningLess` and the `len(q.Sprints) == 1` branch so `List` always uses `less`.
- [x] **Step 4: Run them, watch them pass**: same command → PASS. `go build ./...` fails in `internal/domain` because `planOrder` reads `l.Order`; Task 1.2 deletes `planOrder`, so run only the index package here: `go test ./internal/index/` → PASS.
- [x] **Step 5: Commit** with the Task 1.2 changes, since `go build ./...` must pass at every commit: stage this task's files and keep going to Task 1.2.

### Task 1.2: Place a ticket between its neighbours in a view

**Files:**
- Modify: `internal/domain/move.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `planRanks(rows []rankRow, code string, pos int) map[string]int` (pure, unchanged), `Service.load(code string) (*store.Ticket, error)`, `pendingWrite{path string; data []byte; hash string}`, `Index.List(q index.Query) ([]api.Ticket, error)`, `Service.groupRows(sprint string) ([]rankRow, error)`.
- Produces: `func insertAt(rows []rankRow, view []string, code string, pos int) (at int, same bool)`: pure. `rows` is every ticket in the order, and may include `code`. `view` is the view's codes in order and may include `code`. It returns the 0-based place in the order without `code` where `code` goes, and `same` true when `code` already has place `pos` in `view`.
- Produces: `func (s *Service) planPlace(t *store.Ticket, view []string, pos int) (bool, []pendingWrite, error)`: lists every ticket (`index.Query{All: true}`), calls `insertAt` and `planRanks`, sets `rank` on `t.Doc` when `t`'s number changes and returns whether it did, plus the other tickets' pending writes, rendered. Nothing is written. It replaces `planRank`.
- Produces: `func (s *Service) laneCodes(column string) ([]string, error)` (`index.Query{Columns: []string{column}, All: true}`) and `func (s *Service) groupCodes(sprint string) ([]string, error)` (the codes of `groupRows(sprint)`).
- Removes: `planOrder` and `planRank`.

The algorithm of `insertAt`, as code because the choice of place is the decision:

```go
func insertAt(rows []rankRow, view []string, code string, pos int) (int, bool) {
	others := make([]string, 0, len(rows))
	for _, r := range rows {
		if r.code != code {
			others = append(others, r.code)
		}
	}
	inView := slices.DeleteFunc(slices.Clone(view), func(c string) bool { return c == code })
	p := min(max(pos, 0), len(inView))
	if slices.Index(view, code) == p {
		return 0, true
	}
	switch {
	case p < len(inView): // right before the view member now at p
		return max(slices.Index(others, inView[p]), 0), false
	case len(inView) > 0: // right after the view's last member
		return slices.Index(others, inView[len(inView)-1]) + 1, false
	}
	return len(others), false
}
```

`planPlace` returns `false, nil, nil` when `same`; otherwise it calls `planRanks(rows, t.Code, at)`, which ranks every unranked ticket above `at`, takes the midpoint of the two global neighbours, or respaces from the top when there is no gap, and returns the changed ranks. The rest mirrors the body of `planRank`: `t.Doc.SetInt("rank", n)` for `t.Code`, and for every other changed code, in order, `s.load`, `SetInt("rank", n)`, `Doc.Bytes()`, `pendingWrite{path, data, Doc.Hash}`, without stamping `updated` on the others.

**Breaking cases:** a place deep among unranked tickets ranks only the unranked tickets above it; a view whose neighbours have other views' tickets between their ranks (lane `[A:1024, C:3072]` with `B:2048` in another column) puts the moved ticket between the neighbours without moving `B`'s place relative to them; no gap between the global neighbours (`1024`, `1025`) renumbers from the top and still keeps every view's relative order.

- [x] **Step 1: Write the failing tests** in `internal/domain/domain_test.go`.
  - `TestInsertAt`, a table over `insertAt` (white-box). Rows are `code:rank` in order, `-` for no rank. Cases, each with the expected `(at, same)`:
    - Before the view member at `p`: rows `[A:1024, B:2048, C:3072, D:4096]`, view `[A, C]`, code `D`, pos 1 → before `C`: at 2 (the order without `D` is `A, B, C`), same false.
    - After the view's last member: same rows, view `[A, B]`, code `D`, pos 2 → at 2 (right after `B`), same false.
    - An empty view goes to the end: view `[]`, code `X` not in rows → at 4, same false.
    - A position past the end clamps: view `[A, C]`, code `D`, pos 99 → right after `C`: at 3.
    - The current place: view `[A, C, D]`, code `D`, pos 2 → same true.
    - The code is in the rows but in another view: rows `[A, B, C]`, view `[A, C]`, code `B`, pos 2 → right after `C`: at 2, same false.
  - `TestPlaceBetweenNeighboursWritesOneFile`: tickets `ABC-0001` (todo, rank 1024), `ABC-0002` (done, rank 2048), `ABC-0003` (todo, rank 3072), written with `writeRank` and `s.ix.Refresh()`. Snapshot, then `Move("ABC-0003", "todo", &zero)`. The todo lane is now `ABC-0003, ABC-0001`, `ABC-0003`'s rank is 512 (before `ABC-0001`, above 0), `ABC-0002` keeps 2048, and `changed(before, after)` is only `ABC-0003`'s file. A second case from the same start: `Move("ABC-0001", "todo", &one)` puts it after `ABC-0003`, rank 4096, one file changed.
  - `TestPlaceAmongUnrankedRanksOnlyTheTicketsAbove`: five unranked tickets in `todo`; `Move(ABC-0005, "todo", &two)`: ranks 1024, 2048 go to `ABC-0001`, `ABC-0002` and 3072 to `ABC-0005`; `ABC-0003`, `ABC-0004` stay unranked; `s.List` returns `1, 2, 5, 3, 4`; the changed files are exactly those three.
  - `TestPlaceWithNoGapRespacesTheWholeOrderAndKeepsEveryView`: `ABC-0001` (todo, rank 1), `ABC-0002` (todo, rank 2), `ABC-0003` (done, rank 2), `ABC-0004` (todo, rank 3). The order is `0001, 0002, 0003, 0004` (the tie at 2 goes by code). `Move("ABC-0004", "todo", &one)` has the place right before `ABC-0002`, between ranks 1 and 2 with no gap, so the whole order is renumbered: `0001:1024, 0004:2048, 0002:3072, 0003:4096`. Assert those four ranks, that the todo lane reads `0001, 0004, 0002`, and that `ABC-0003` still follows `ABC-0002` in the whole order.
  - `TestPlaceOnTheCurrentPlaceWritesNothing`: `Move(code, column, &currentPosition)` leaves `snapshot` identical.
  - `TestPlaceOfAPartlyReadNeighbourFailsBeforeAnyWrite`: model `TestMoveIntoALaneWithAPartlyReadNeighbourChangesNothing` (line 412; remove its `order: 2` line from the broken fixture): a move that must rank the broken file returns `fail.Validation` and `snapshot` is equal before and after.
  - Delete `TestPlanRankWritesOnlyTheTicketsWhoseRankChanges` and `TestPlanRankOfAPartlyReadNeighbourFailsBeforeAnyWrite`; `TestPlanRanks` stays as it is (the pure core is unchanged).
- [x] **Step 2: Run them, watch them fail**: `go test ./internal/domain/ -run 'InsertAt|PlaceBetween|PlaceAmong|PlaceWithNoGap|PlaceOnTheCurrent|PlaceOfAPartly' -v` → FAIL: the package does not build while `planOrder` reads `l.Order`, so first remove that function and the `Order` reads (a compile error is a missing name and does not count as the failure). With `planOrder` gone and a stub `planPlace` that writes nothing, the run fails on assertions, for example `TestPlaceAmongUnrankedRanksOnlyTheTicketsAbove` listing the lane in its old order. Record `Failure seen: <test>: <assertion line>`.
- [x] **Step 3: Minimal implementation** in `internal/domain/move.go`: `insertAt`, `planPlace`, `laneCodes`, `groupCodes` as above; delete `planOrder` and `planRank`. In `Move` (line 18), the `pos != nil` branch becomes `lane, err := s.laneCodes(column)` then `orderChanged, others, err = s.planPlace(t, lane, *pos)` after `s.ix.Refresh()`. In `Update`, the `Position` branch calls `s.groupCodes(target)` then `s.planPlace(t, view, *e.Position)`; Task 1.3 finishes `Update`.
- [x] **Step 4: Run them, watch them pass**: same command → PASS. `go test ./internal/domain/ -run 'PlanRanks'` still PASSES.
- [x] **Step 5: Commit**: `git add -A && git commit -m "fix: keep one rank order over every ticket and place reorders between their neighbours"` (this includes Task 1.1's files).

### Task 1.3: Keep the rank across moves and sprint changes

**Files:**
- Modify: `internal/domain/move.go`, `internal/domain/update.go`, `internal/domain/sprints.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `planPlace(t *store.Ticket, view []string, pos int) (bool, []pendingWrite, error)`, `groupCodes(sprint string) ([]string, error)`, `laneCodes(column string) ([]string, error)`.
- Produces: `prepareRelocate` no longer calls `d.Delete("order")` and keeps `rank`. `setSprint` no longer calls `t.Doc.Delete("rank")`. `Update` never deletes `rank`.

`Update` rules after the change: a sprint change with no position keeps the rank. A position places the ticket in the group after the edit (the new sprint when `Sprint` is given, else the current one; the Backlog when it has none) with `planPlace`; a position for a ticket that will not be a member of that group (a resolved ticket sent to the Backlog, an archived ticket in a sprint) is ignored and the rank is kept. The closed-sprint and negative-position refusals stay.

**Breaking cases:** `CompleteSprint` moving unresolved tickets to the next sprint must keep their ranks; a ticket moved to a resolved column and back keeps its rank; an edit that changes the sprint and gives a position writes the ticket's `sprint` and rank in one file write.

- [x] **Step 1: Write the failing tests** in `internal/domain/domain_test.go`:
  - Replace the end of `TestMoveStampsResolvedAndReordersTheLane` (the `lane[0].Order` assertions from line 321) with `TestMoveKeepsTheRankAcrossColumns`: a ticket ranked 2048 moved to another column with no position keeps `Rank` 2048 and its file still holds `rank: 2048`.
  - `TestMoveWithNoPositionLeavesTheOrderAlone`: three unranked tickets in `backlog`, `Move(ABC-0001, "todo", nil)` changes one file and `s.List` returns the same order as before.
  - Replace `TestSprintChangeWithNoPositionClearsTheRank` with `TestSprintChangeKeepsTheRank`: `Edit{Sprint: &other}` leaves `rank:` as it was.
  - Replace `TestAddRemoveAndCompleteClearTheRank` with `TestAddRemoveAndCompleteKeepTheRank`: `AddToSprint`, `RemoveFromSprint` and `CompleteSprint` leave every ticket's rank as it was, the done ticket that stays in the closed sprint included.
  - Replace `TestAResolvedTicketSentToTheBacklogWithAPositionHasNoRank` with `TestAResolvedTicketSentToTheBacklogWithAPositionKeepsItsRank`: the position is ignored and the Backlog's files are unchanged.
  - `TestSprintChangeWithAPositionRanksInTheNewSprint` stays and gains an assertion that the old sprint's remaining tickets are unchanged on disk. The `TestPosition*` tests (lines 1889 to 2190) keep their intent: update their expected numbers where the whole order, not the group, decides them (a sprint of three tickets that are the only tickets in the project gives the same numbers).
  - Remove the assertion in `TestMoveIntoALaneWithAPartlyReadNeighbourChangesNothing` that depends on `order`.
- [x] **Step 2: Run them, watch them fail**: `go test ./internal/domain/ -run 'KeepsTheRank|KeepTheRank|LeavesTheOrderAlone|KeepsItsRank' -v` → FAIL with `rank:` missing from the file after the sprint change (the old code deletes it). Record `Failure seen: <test>: <assertion line>`.
- [x] **Step 3: Minimal implementation.** Delete `d.Delete("order")` in `prepareRelocate` and fix its doc comment (it no longer mentions the lane position). Delete `t.Doc.Delete("rank")` in `setSprint`. In `Update` remove `hadRank`, both `d.Delete("rank")` calls and the `edited` terms that depended on them; keep `member` as the guard for calling `planPlace`.
- [x] **Step 4: Run them, watch them pass**: same command → PASS, then `go test ./internal/domain/` passes whole.
- [x] **Step 5: Commit**: `git add -A && git commit -m "fix: keep a ticket's rank when it changes column or sprint"`.

### Task 1.4: Help text, descriptions and the surface tests

**Files:**
- Modify: `internal/cli/move.go`, `internal/cli/list.go`, `internal/mcpserver/server.go`, `internal/mcpserver/tools.go`, `internal/httpserver/writes.go`
- Test: `internal/cli/edit_test.go`, `internal/cli/list_test.go`, `internal/mcpserver/server_test.go`, `internal/httpserver/writes_test.go`

**Interfaces:**
- Produces: `diskette move` `Short` "Move a ticket to a column, optionally to a place among its tickets", `--index` help "0-based place among the column's tickets, in the one order every list follows". `diskette list` `Long` drops its last sentence about planning order and says "Tickets list in one order: by rank, then by code, with unranked tickets last." `ticket_move` description "Move a ticket to a column, optionally to a 0-based place among the column's tickets. Moving it to archived is how a ticket is deleted." `moveInput.Position` tag `the 0-based place among the column's tickets`. The comment on `move` in `writes.go` says the same.

**Breaking cases:** N/A: text only. The behavior of the three entry points is covered by the tests below.

- [x] **Step 1: Write the failing tests.**
  - CLI: `TestMoveIndexPlacesATicketInItsColumn` in `internal/cli/edit_test.go` style (`run(t, ...)` after `init` and three `new` calls with `--column todo`): `move ABC-0003 todo --index 0` then `list column=todo` prints `ABC-0003` first; `move --help` contains "0-based place among the column's tickets". Update `TestEditPositionPlacesATicket` only if its expectations name the old text.
  - CLI: `TestListFollowsRankForEveryQuery`: after the move above, `list` with no query prints `ABC-0003` before `ABC-0001`.
  - MCP: `TestTicketMovePlacesATicketAmongTheColumn` with `connect` and `call`: three `ticket_create` calls, `ticket_move` of the third with `"position": 0`, then `ticket_search` lists it first.
  - API: `TestTheMoveRoutePlacesATicket` in `writes_test.go`: `POST /api/v1/tickets/ABC-0003/move` with `{"column":"todo","position":0}` answers 200 and the files match `move ABC-0003 todo --index 0` run by the CLI, as the existing table in `TestWritesChangeTheFilesAsTheCLIDoes` does.
- [x] **Step 2: Run them, watch them fail**: `go test ./internal/cli/ ./internal/mcpserver/ ./internal/httpserver/ -run 'MoveIndexPlaces|ListFollowsRank|TicketMovePlaces|MoveRoutePlaces' -v` → FAIL on the help text assertion and, before Task 1.2, on order. Record `Failure seen: <test>: <assertion line>`.
- [x] **Step 3: Minimal implementation:** the text above, in the files listed.
- [x] **Step 4: Run them, watch them pass**: same command → PASS, then `go test ./... && go vet ./...` pass.
- [x] **Step 5: Commit**: `git add -A && git commit -m "fix: describe the one order in the move and list help"`.

### Task 1.5: Respace a local window when there is no gap

**Files:**
- Modify: `internal/domain/move.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `planRanks(rows []rankRow, code string, pos int) map[string]int`, `rankStep = 1024`.
- Produces: `const respaceSpacing = 64`, the smallest spacing a respaced window may have.
- Changes: the no-gap branch of `planRanks`. Its other branches, its result type and its "same place" and "rows above need a rank" rules stay.

The algorithm, as code because it is the decision. It replaces the `default:` case of the `switch` in `planRanks`, where `ordered`, `ranks`, `ranked` and `i` are the variables the function already has (`ordered[i]` is the moved ticket, every row above `i` is ranked, `ranks[i-1]` or 0 is the rank above it, and `ranks[i+1]` is ranked with `ranks[i+1]` minus the rank above below 2):

```go
// A window [lo, hi] of ordered rows is renumbered. lo and hi start at i and widen one row per side until the span between
// the window's outer neighbours holds the window at respaceSpacing or more per row. A side with no ranked neighbour is open.
lo, hi := i, i
for {
	left := 0 // the rank just below the window; 0 when nothing is above it
	if lo > 0 {
		left = ranks[lo-1]
	}
	n := hi - lo + 1
	if hi+1 >= len(ordered) || !ranked[hi+1] { // open side: always fits, at rankStep per row
		for k := lo; k <= hi; k++ {
			ranks[k] = left + (k-lo+1)*rankStep
		}
		break
	}
	right := ranks[hi+1]
	if right-left >= (n+1)*respaceSpacing {
		for k := lo; k <= hi; k++ {
			ranks[k] = left + (k-lo+1)*(right-left)/(n+1)
		}
		break
	}
	if lo > 0 {
		lo--
	}
	hi++ // hi+1 is a ranked row here
}
for k := lo; k <= hi; k++ {
	ranked[k] = true
}
```

The existing marking of the moved ticket as ranked and the final "changed" loop of `planRanks` stay, so a row whose number is unchanged is left out of the result. The new numbers are strictly increasing across the window and stay below `right`, so the global order never changes.

**Breaking cases:** a run of moves into the same spot writes a window each time (at most 8 files in a 40-ticket order) and keeps the global order; a respace at the very top (the first ticket holds rank 1, nothing above it); a respace at the very bottom (no ranked ticket below, the open side); unranked tickets just below the spot (an open side) and just above it (ranked first, then inside the window).

- [x] **Step 1: Write the failing tests** in `internal/domain/domain_test.go`:
  - Add these cases to `TestPlanRanks` (rows are `code:rank` in order, `-` for none), each with the exact map:
    - A window that widens and finds a bounded right side: `[A:1000, B:1001, C:3000, D:9000]`, move C to 1 → ordered `A, C, B, D`; the window `[C]` has span 1 and fails, `[A, C, B]` has left 0, right 9000 and fits at 4 slots: `{A:2250, C:4500, B:6750}` (D keeps 9000).
    - The very top with rank 1 and nothing above: `[A:1, B:2]`, move B to 0 → the window widens to `[B, A]` with an open right side: `{B:1024, A:2048}`.
    - The very bottom: `[A:1024, B:1025]`, move A to 1 → no ranked row below, so `{A:2049}`, one row.
    - Unranked below the spot: `[A:5, B:6, C:-]`, move C to 1 → `{A:1024, C:2048, B:3072}`.
    - The earlier full-renumber case `[A:5, B:6, C:7, D:-, E:-]`, move E to 1 → `{A:1024, E:2048, B:3072, C:4096}` (D stays unranked).
  - `TestAFourteenMoveRunIntoOneSpotWritesAWindowAndKeepsTheOrder`: 40 tickets `ABC-0001` to `ABC-0040` in `todo` ranked 1024, 2048 and so on (`writeRank`, then `s.ix.Refresh()`). Fourteen times, move the lane's last ticket to position 20, so each goes into the same gap, which ten halvings use up. After each move assert `changed(before, after)` lists at most 8 files and that `s.List(index.Query{Columns: []string{"todo"}})` equals a slice model of the moves (remove the code from the end, insert at index 20).
  - `TestARespaceAtTheVeryTopKeepsTheRestInPlace`: `ABC-0001` holds rank 1, `ABC-0002` 2048, `ABC-0003` 3072; `Move("ABC-0003", "todo", &zero)` writes only the files of `ABC-0003` (rank 682) and `ABC-0001` (rank 1365) and lists `0003, 0001, 0002`.
- [x] **Step 2: Run them, watch them fail**: `go test ./internal/domain/ -run 'PlanRanks|FourteenMove|VeryTop' -v` → FAIL: the old branch renumbers from the top down to the last ranked row, so the run test finds more than 8 files and the top test also writes `ABC-0002`. Record `Failure seen: <test>: <assertion line>`.
- [x] **Step 3: Minimal implementation:** replace the `default:` branch of `planRanks` in `internal/domain/move.go` with the code above, add `respaceSpacing`, and update the doc comment of `planRanks` to say a respace renumbers a local window.
- [x] **Step 4: Run them, watch them pass**: same command → PASS, then `go test ./internal/domain/` passes whole (`TestPlaceWithNoGapRespacesTheWholeOrderAndKeepsEveryView` still gives `0001:1024, 0004:2048, 0002:3072, 0003:4096`, since its window widens to the whole order).
- [x] **Step 5: Commit**: `git add -A && git commit -m "fix: respace only a local window of ranks when there is no gap"`.

### Testing

- [x] **Unit** · `internal/index/index_test.go` (`TestEveryQueryListsInRankOrder`, `TestListReadsNoOrderField`, `TestAnEarlierSchemaIsRebuilt`); `internal/domain/domain_test.go` (`TestInsertAt`, `TestPlanRanks`, `TestPlaceBetweenNeighboursWritesOneFile`, `TestPlaceAmongUnrankedRanksOnlyTheTicketsAbove`, `TestPlaceWithNoGapRespacesTheWholeOrderAndKeepsEveryView`, `TestPlaceOnTheCurrentPlaceWritesNothing`, `TestPlaceOfAPartlyReadNeighbourFailsBeforeAnyWrite`, and the respace cases added to `TestPlanRanks`).
- [x] **Feature** · `internal/domain/domain_test.go` (`TestAFourteenMoveRunIntoOneSpotWritesAWindowAndKeepsTheOrder`, `TestARespaceAtTheVeryTopKeepsTheRestInPlace`, `TestMoveKeepsTheRankAcrossColumns`, `TestMoveWithNoPositionLeavesTheOrderAlone`, `TestSprintChangeKeepsTheRank`, `TestAddRemoveAndCompleteKeepTheRank`, `TestAResolvedTicketSentToTheBacklogWithAPositionKeepsItsRank`, the `TestPosition*` tests), `internal/cli`, `internal/mcpserver`, `internal/httpserver` (the move and edit entry points).
- [x] **Verification** · Spec VP-2, VP-3, VP-4 (the list and API part), VP-7 and VP-8: tick only after Verified when holds (use the `verification` skill).

##### Manual *(covers VP-2, VP-3)*
1. Build the binary: `cd /storage/development/lioneil/diskette/.claude/worktrees/DEV-0133 && go build -o /tmp/diskette-0133 ./cmd/diskette`.
2. Make a scratch project: `rm -rf /tmp/dk-0133 && mkdir /tmp/dk-0133 && cd /tmp/dk-0133 && git init -q && /tmp/diskette-0133 init --key ABC`.
3. Create five tickets: `for t in One Two Three Four Five; do /tmp/diskette-0133 new "$t" --column todo; done`.
4. Run `/tmp/diskette-0133 move ABC-0005 todo --index 2` and then `/tmp/diskette-0133 list column=todo`. Expect the codes `ABC-0001, ABC-0002, ABC-0005, ABC-0003, ABC-0004`.
5. Run `grep -l '^rank:' docs/dev/todo/*/*.md`. Expect three files: `ABC-0001`, `ABC-0002`, `ABC-0005`.
6. Run `git add -A && git commit -qm init`, then `/tmp/diskette-0133 move ABC-0004 todo --index 3` and `git status --short`. Expect one changed ticket file.
7. Run `/tmp/diskette-0133 move ABC-0001 done` and `grep '^rank:' docs/dev/done/ABC-0001/*.md`. Expect the same `rank:` value `ABC-0001` held before.
8. Cleanup: `rm -rf /tmp/dk-0133`.

## Phase 2: Doctor finds and migrates the old order (1 point)

Go only. The slice ships on its own: after it, `diskette doctor` reports a repository that holds `order:` or overlapping ranks and `diskette doctor --fix` migrates it.

### Task 2.1: The check

**Files:**
- Modify: `internal/health/health.go`, `internal/cli/doctor.go`
- Test: `internal/health/health_test.go`

**Interfaces:**
- Produces: `Kinds` gains `"order"` at the end, after `"priority"`.
- Produces: `func (s *scanner) orders()`, called in `scan` after `s.priorities()`. It adds at most two findings of kind `order`, each repo-level (Code empty, Paths the first offending file): "N tickets hold order:, which is retired; run diskette doctor --fix" and "N tickets share a rank with another ticket; run diskette doctor --fix", where N counts files.
- Consumes: `store.Doc.GetInt(key string) *int` and `Doc.Get`, the parsed docs in `scanner.tickets`.

"Overlapping ranks" means two or more parsed ticket files whose `rank:` holds the same integer. Files that did not parse are left out (their `parse` problem is reported already), and so is a code held by more than one file (reported as `duplicate` or `split`).

**Breaking cases:** three files with `rank: 1024` count N as 3 and give one finding; a ticket with a rank and no other holder is clean; a ticket whose rank is `0` is a rank, not a missing one (`GetInt` returns a pointer).

- [x] **Step 1: Write the failing tests** in `internal/health/health_test.go` with `setup` and `write` (the ticket path is `docs/dev/<column>/<code>/<code>-ticket-<slug>.md`):
  - `TestScanFindsATicketThatStillHoldsOrder`: one file with `order: 2` gives one `order` problem whose message names the count.
  - `TestScanFindsTicketsThatShareARank`: two files with `rank: 1024` give one `order` problem; a third with `rank: 2048` is not counted.
  - `TestScanFindsNothingInAMigratedRepository`: three files with ranks 1024, 2048, 3072 and no `order:` give no `order` problem.
- [x] **Step 2: Run them, watch them fail**: `go test ./internal/health/ -run 'StillHoldsOrder|ShareARank|MigratedRepository' -v` → FAIL (`kinds` lacks `order`). Record `Failure seen: <test>: <assertion line>`.
- [x] **Step 3: Minimal implementation** mirroring `priorities` (`internal/health/health.go`): iterate `s.ticketPaths()`, skip codes with more than one file, count `order` keys and group `rank` values. Update `Short` of `doctorCmd` to "Find problems in the ticket files, and repair the ones with one right answer with --fix" (unchanged text is fine) and add one sentence to the `Long` that `doctor --fix` also migrates a repository to the one rank order.
- [x] **Step 4: Run them, watch them pass**: same command → PASS, then `go test ./internal/health/ ./internal/cli/` passes.
- [x] **Step 5: Commit**: `git add -A && git commit -m "fix: report tickets that hold order or share a rank"`.

### Task 2.2: The repair

**Files:**
- Modify: `internal/health/health.go`, `internal/health/fix.go`
- Test: `internal/health/health_test.go`

**Interfaces:**
- Produces: `Fix`'s kind loop gains `"order"` last; `case "order": message, err = rerank(cfg)`.
- Produces: `func rerank(cfg *config.Config) (string, error)`: reads the files (not the index), builds the sequence below, writes `rank:` and deletes `order:` in each file whose rank differs or that holds `order:`, with the hash it read, stamps no `updated`, and returns "re-ranked N tickets and removed order from M files", or "" when nothing changed.
- Produces: `func migrationOrder(tickets []migrating, sprints []migratingSprint, cfg *config.Config) []string` (pure, codes in the new order) where `migrating{code, column, sprint string; rank, order *int}` and `migratingSprint{code, state string}`.

The sequence is the migration's decision. Groups come in this order: the active sprint (more than one, a state `doctor` reports on its own, by code), the planned sprints by code (any state other than `active` and `closed`), the Backlog, the closed sprints newest first. Inside a group the order is the group's current planning order: tickets with a `rank:` by rank then code, then tickets with none by workflow column (`cfg.ColumnIndex` of the ticket's column), then old `order:` (none last), then code. Backlog members are the tickets with an empty `sprint` whose column is not in `cfg.Workflow.Resolved`. The last group is every ticket in none of those: resolved tickets with no sprint (done, archived) and tickets whose `sprint` names no sprint file, by workflow column, then old `order:`, then code. Sprint members are every ticket whose `sprint` is the code, in any column. Codes are unique in the result and every parsed ticket appears once. Numbers are `1024 * (index + 1)`.

A code held by more than one file, and a file that did not parse, are skipped. The repair takes no lock (the caller holds it, as `Fix` documents).

When no parsed file holds `order:`, `rerank` skips `migrationOrder` and only separates ties, keeping the current order (rank, then code, unranked last): `func separateTies(rows []migrating) map[string]int` (pure) walks the ranked rows, and for each run of k tickets sharing rank r followed by the next distinct rank R gives the j-th ticket of the run (j from 0) `r + j*(R-r)/k`, or `r + j*1024` when no ranked ticket follows. The first ticket of each run keeps r, so a tie of two writes one file. Only when `R-r < k` for some run does it number the whole ranked order afresh at `1024 * (index + 1)` in its current order. Unranked tickets stay unranked.

**Breaking cases:** per-group ranks that overlap across groups (`512` in the sprint and `512` in the Backlog) must come out unique and in group sequence; a ticket with `order:` and no rank in the active sprint sorts after the sprint's ranked tickets and by old `order` among unranked ones; the repair run twice must write nothing the second time; a done ticket in no sprint with an old `order` goes in the last group by column then `order`.

- [x] **Step 1: Write the failing tests** in `internal/health/health_test.go`:
  - `TestMigrationOrderFollowsTheSequence` (white-box on `migrationOrder`): active `SPRINT-0003` holds `ABC-0007` (rank 512) and `ABC-0001` (rank 128); planned `SPRINT-0004` holds `ABC-0009`; Backlog holds `ABC-0004`; closed `SPRINT-0001` holds `ABC-0002`; closed `SPRINT-0002` holds `ABC-0003`; `ABC-0005` is done with no sprint; `ABC-0006` names a sprint with no file. Expect `ABC-0001, ABC-0007, ABC-0009, ABC-0004, ABC-0003, ABC-0002, ABC-0005, ABC-0006`, where `ABC-0005` and `ABC-0006` order by column index (workflow order) then code.
  - `TestMigrationOrdersUnrankedByColumnThenOrderThenCode`: three unranked tickets in the active sprint, `ABC-0003` (todo, order 1), `ABC-0002` (todo, order 5), `ABC-0001` (in-progress, no order) give `ABC-0003, ABC-0002, ABC-0001`.
  - `TestFixMigratesAnOldRepository`: a project written in the old format (sprint files with `state: active`, `planned`, `closed`, tickets in `todo`, `done` with `order:` and overlapping `rank:` values). `Fix` returns one fixed `order` problem; afterwards every ticket file holds a unique multiple of 1024, no file holds `order:`, `updated:` lines are unchanged, and `Scan` returns no `order` problem. Failure seen: record the first failing assertion.
  - `TestSeparateTiesKeepsTheOrderAndWritesOnlyTheTies` (white-box on `separateTies`): `ABC-0001:1024` (sprint), `ABC-0002:1024` (Backlog), `ABC-0003:1024` (done, no sprint), `ABC-0004:4096` give `{ABC-0002:2048, ABC-0003:3072}`; `ABC-0001:5`, `ABC-0002:5`, `ABC-0003:6` (gap 1 for a run of 2) renumber the whole order to `{ABC-0001:1024, ABC-0002:2048, ABC-0003:3072}`; a tie in the last ranks, `ABC-0001:7`, `ABC-0002:7`, gives `{ABC-0002:1031}`.
  - `TestFixSeparatesATieInAMigratedRepository`: three ticket files with no `order:` and ranks 1024, 1024, 2048; `Fix` changes only the second tied file (rank 1536), and `Scan` then reports no `order` problem.
  - `TestFixOrderIsIdempotent`: run `Fix` twice; the second returns no fixed problem and `os.ReadFile` of every ticket gives the same bytes as after the first.
  - `TestFixOrderSkipsAFileThatDoesNotParse`: a broken file stays byte for byte and a `parse` problem remains.
- [x] **Step 2: Run them, watch them fail**: `go test ./internal/health/ -run 'Migration|FixMigrates|FixOrder' -v` → FAIL (`migrationOrder` is not defined counts as a build failure; make the failure an assertion by first adding the empty function that returns nil, then run). Record `Failure seen: <test>: <assertion line>`.
- [x] **Step 3: Minimal implementation** in `fix.go` beside `renamePriority`: read each parsed ticket doc (`store.Read`), read the sprint files (`store.SprintCode` and `store.Read` of each, as `scanner.sprints` does), call `migrationOrder`, then for each ticket `SetInt("rank", n)`, `Delete("order")`, `Bytes()`, `store.Write(path, data, d.Hash)` only when it changed, collecting counts for the message.
- [x] **Step 4: Run them, watch them pass**: same command → PASS, then `go test ./internal/health/ ./internal/domain/` passes (`TestDoctorFix*` in `domain_test.go` still pass).
- [x] **Step 5: Commit**: `git add -A && git commit -m "fix: migrate tickets to one global rank with doctor --fix"`.

### Task 2.3: Migrate this repository

**Files:**
- Modify: ticket files under `docs/dev/` that hold `order:` (6 files at plan time: `grep -rl '^order:' docs/dev`), and every ticket file `diskette doctor --fix` ranks.

**Breaking cases:** N/A: a one-time data change. Covered by: Spec VP-5 and VP-6, run on this repository's own `diskette check`.

- [x] **Step 1:** Build the binary from the worktree: `go build -o /tmp/diskette-0133 ./cmd/diskette`. Run `/tmp/diskette-0133 doctor`. Expect an `order` problem naming the count.
- [x] **Step 2:** Run `/tmp/diskette-0133 doctor --fix`. Expect `fixed order ... re-ranked N tickets and removed order from 6 files`.
- [x] **Step 3:** Run `/tmp/diskette-0133 check`. Expect `no problems` and exit 0. Run `grep -rl '^order:' docs/dev` and expect no output. Run `/tmp/diskette-0133 doctor --fix` again and `git status --short` to confirm the second run changes nothing more.
- [x] **Step 4: Commit** only the ticket files the repair changed, on their own: `git add docs/dev && git commit -m "docs: give every ticket one global rank and retire order"`.

### Task 2.4: Import a tracker repository straight into the one order

Found while building Task 2.2: a tracker repository holds `order:` on its tickets, and `diskette import` copies unknown keys as they are, so every import would end with an `order` problem and the user would have to run `diskette doctor --fix` by hand.

**Files:**
- Modify: `internal/importer/importer.go` (`Import`, between `p.apply` and the `ix.Reset`/`ix.Refresh` calls), `internal/health/fix.go` (export the order repair only if the importer needs it)
- Test: `internal/importer/importer_test.go`

**Interfaces:**
- Consumes: `rerank(cfg *config.Config) (string, error)` in `internal/health/fix.go`. The importer already holds the lock when it calls it, as `Fix` requires.

**Breaking cases:** a tracker lane with `order: 20` above `order: 10` comes out ranked by `order`, so the board shows the tracker's lane order; an import with no `order:` anywhere writes no `rank:` beyond what the repair would give.

- [x] **Step 1: Write the failing test**: `TestImportMovesTicketsDocsAndLinks` expects `Problems` empty again, the imported ticket holds `rank:` and no `order:`; a new test with two tickets in one tracker column, `order: 20` on the lower code and `order: 10` on the higher, lists the higher code first after import.
- [x] **Step 2: Run it, watch it fail** on the `order` problem. Record `Failure seen: <test>: <assertion line>`.
- [x] **Step 3: Minimal implementation:** `Import` runs the order repair after `p.apply`.
- [x] **Step 4: Run it, watch it pass**, then `go test ./...`.
- [x] **Step 5: Commit**: `git add -A && git commit -m "fix: rank imported tickets by their tracker order"`.

### Testing

- [x] **Unit** · `internal/health/health_test.go` (`TestScanFindsATicketThatStillHoldsOrder`, `TestScanFindsTicketsThatShareARank`, `TestScanFindsNothingInAMigratedRepository`, `TestMigrationOrderFollowsTheSequence`, `TestMigrationOrdersUnrankedByColumnThenOrderThenCode`, `TestSeparateTiesKeepsTheOrderAndWritesOnlyTheTies`).
- [x] **Feature** · `internal/health/health_test.go` (`TestFixMigratesAnOldRepository`, `TestFixSeparatesATieInAMigratedRepository`, `TestFixOrderIsIdempotent`, `TestFixOrderSkipsAFileThatDoesNotParse`) and `internal/cli` (`doctor` prints the problem and the repair line).
- [x] **Verification** · Spec VP-5 and VP-6: tick only after Verified when holds (use the `verification` skill).

##### Manual *(covers VP-5, VP-6)*
1. Build: `cd /storage/development/lioneil/diskette/.claude/worktrees/DEV-0133 && go build -o /tmp/diskette-0133 ./cmd/diskette`.
2. Make a project: `rm -rf /tmp/dk-0133-old && mkdir /tmp/dk-0133-old && cd /tmp/dk-0133-old && git init -q && /tmp/diskette-0133 init --key ABC && /tmp/diskette-0133 new One --column todo && /tmp/diskette-0133 new Two --column todo`. Edit `docs/dev/todo/ABC-0001/ABC-0001-ticket-one.md` and add the lines `order: 20` and `rank: 512` to its front matter, and the lines `order: 10` and `rank: 512` to the file of `ABC-0002` in the same way.
3. Run `/tmp/diskette-0133 doctor` and `/tmp/diskette-0133 check; echo $?`. Expect an `order` problem and exit code 1.
4. Run `/tmp/diskette-0133 doctor --fix`, then `/tmp/diskette-0133 list`. Expect `ABC-0001` then `ABC-0002`: both are in the Backlog (no sprint, not resolved) with the same rank 512, which orders by code. Expect the ranks 1024 and 2048 and no `order:` in either file.
5. Run `/tmp/diskette-0133 check; echo $?`. Expect `no problems` and exit code 0.
6. Cleanup: `rm -rf /tmp/dk-0133-old`.

## Phase 3: The board and the Planning page share the order (1 point)

Web only. The slice needs Phase 1. After it, both pages list from the same order and preview a reorder at once.

### Task 3.1: The order and the placement twin

**Files:**
- Modify: `web/src/composables/usePlanningRanks.js`, `web/src/composables/useBoard.js`
- Test: `web/tests/usePlanningRanks.test.js`, `web/tests/useBoard.test.js` (create it if there is none; mirror the nearest composable test that mocks `listTickets`)

**Interfaces:**
- Produces: `byRank(a, b)`: ranked tickets first by `rank` then code (numeric, as `byCode` in `usePlanningGroups.js`), then unranked tickets by code. Exported by `usePlanningRanks`.
- Produces: `viewRanks(all, view, code, position)`: `all` is `{ code, rank? }[]` in the order, `view` is the view's codes in order (may include `code`), `position` is the 0-based place in the view without `code`. It returns `Record<string, number>`, the new rank of every ticket whose rank changes. Same algorithm as the Go `insertAt` plus `planningRanks`: compute the place in `all` (right before the view member at the clamped position, else right after the last view member, else the end), return `{}` when `code` already has that place in `view`, else `planningRanks(all, code, place)`.
- Produces: `useBoard().ordered`: `ComputedRef<Ticket[]>`, `tickets` sorted with `byRank`.
- Changes: `planningRanks(rows, code, position)` gets the same local respace as the Go `planRanks` (`RESPACE_SPACING = 64`, the window loop of Task 1.5 translated to JS); its other branches stay.

**Breaking cases:** a view whose neighbours have another view's ticket between their ranks (rows A:1024, B:2048, C:3072, view `[A, C]`: moving `C` to position 1 changes nothing and `B` keeps its place between them); a position past the end clamps; ranks that tie order by numeric code.

- [x] **Step 1: Write the failing tests** in `web/tests/usePlanningRanks.test.js` with these `viewRanks` cases, all on the rows `[A:1024, B:2048, C:3072, D:4096]`: view `[A, C]`, code `D`, position 1 places `D` right before `C` and gives `{D:2560}`; view `[A, B]`, code `D`, position 2 places `D` right after `B` and gives `{D:2560}`; view `[A, B]`, code `D`, position 99 clamps to the same place and gives `{D:2560}`; view `[A, C]`, code `D`, position 2 is the place `D` already has in the whole order and gives `{}`; view `[A, C, D]`, code `D`, position 2 is its place in the view and gives `{}`; view `[A, C]`, code `B` (a ticket of another view), position 2 places `B` right after `C` and gives `{B:3584}`; an empty view with code `X` (not in the rows) gives `{X:5120}`; on the rows `[A:-, B:-, C:-]`, view `[A, B, C]`, code `C`, position 1 ranks the row above and gives `{A:1024, C:2048}`. The respace cases of Task 1.5 run against `planningRanks` too: `[A:1000, B:1001, C:3000, D:9000]` move C to 1 gives `{A:2250, C:4500, B:6750}`; `[A:1, B:2]` move B to 0 gives `{B:1024, A:2048}`; `[A:1024, B:1025]` move A to 1 gives `{A:2049}`; `[A:5, B:6, C:-]` move C to 1 gives `{A:1024, C:2048, B:3072}`. Plus `byRank` cases: `[A:1024, B:1024, C:-]` by code, `ABC-0002` before `ABC-0010`, unranked last. In `useBoard` test: `ordered` follows rank after `tickets.value` is replaced.
- [x] **Step 2: Run them, watch them fail**: `cd web && npx vitest run tests/usePlanningRanks.test.js` → FAIL (`viewRanks` is not a function). Record `Failure seen: <test>: <assertion line>`.
- [x] **Step 3: Minimal implementation:** the two functions in `usePlanningRanks.js` (mirror the Go code; document with JSDoc `@param` and `@returns`), and `ordered` in `useBoard.js` as `computed(() => [...tickets.value].sort(byRank))`, added to its `@returns` doc.
- [x] **Step 4: Run them, watch them pass:** same command → PASS.
- [x] **Step 5: Commit**: `git add -A && git commit -m "fix(web): add the one order and its placement to the board data"`.

### Task 3.2: Both pages read the one order

**Files:**
- Modify: `web/src/composables/useBoardView.js`, `usePlanningGroups.js`, `useLaneSortable.js`, `useCardMoveKeys.js`
- Test: `web/tests/usePlanningGroups.test.js`, the Manual-order tests of `useBoardView`, `usePlanningSortable.test.js`

**Interfaces:**
- Consumes: `useBoard().ordered`, `byRank`.
- Produces: `usePlanningGroups` builds `bySprint` and `backlogRows` from `ordered` (its `inColumnOrder` and `columnIndex` go, and its doc comment says rows follow the one order). `useBoardView`'s `viewColumns` reads `ordered.value`, so Manual order is rank order (`sortTickets` keeps `manual` as a copy of the array it is given, which is now already in rank order; update its comment). `useLaneSortable`'s `lane` and `useCardMoveKeys`'s `lane` read `ordered.value`.

**Breaking cases:** two tickets in different columns of one sprint list in rank order on the Planning page, not column order; a ticket created after a reorder (no rank) lists last in its lane and group; a live reload that replaces `tickets.value` re-sorts without a second call.

- [x] **Step 1: Write the failing tests:**
  - `usePlanningGroups.test.js`: replace the "unranked rows by column then lane" expectations with "unranked rows by code, after ranked rows"; add `a sprint's rows follow rank across columns`: `A (todo, 2048)`, `B (done, 1024)` lists `B, A`.
  - `useBoardView` test: with the sort on Manual order and tickets `A (todo, rank 2048)`, `B (todo, rank 1024)` given in server order `A, B`, the todo lane lists `B, A`.
  - `usePlanningSortable.test.js` and `useLaneSortable` test: a drop's computed position is read from the rank-ordered lane.
- [x] **Step 2: Run them, watch them fail**: `cd web && npx vitest run tests/usePlanningGroups.test.js tests/useBoardView.test.js` → FAIL on the new order. Record `Failure seen: <test>: <assertion line>`.
- [x] **Step 3: Minimal implementation** at the sites above. Follow the file's existing style for module-level `useBoard()` calls.
- [x] **Step 4: Run them, watch them pass:** same command → PASS.
- [x] **Step 5: Commit**: `git add -A && git commit -m "fix(web): list the board lanes and the Planning groups in one order"`.

### Task 3.3: Preview a reorder on both pages

**Files:**
- Modify: `web/src/composables/useTicketWrites.js`, `web/src/composables/useDropPosition.js`, `web/src/api/tickets.js`
- Test: `web/tests/useTicketWrites.test.js`, `web/tests/useDropPosition.test.js`

**Interfaces:**
- Consumes: `viewRanks(all, view, code, position)`, `useBoard().ordered`.
- Produces: `move(code, column, position, keepalive, said)` previews the new column and, when `position` is a number, the ranks `viewRanks(ordered.value, laneOf(column), code, position)` returns, for the moved card and every changed neighbour; on a refusal it puts every patched card back with the values `patchCard` returned. A `null` position previews the column only and leaves every rank.
- Produces: `plannedRanks(code, fields)` returns `{}` for a sprint change with no position (the rank is kept) and `viewRanks(ordered.value, groupCodes, code, fields.position)` for a position, where `groupCodes` are the codes of `rowsFor({ code: target || 'backlog' })`; a ticket that is not a member of that group (resolved, going to the Backlog) returns `{}`.
- Removes: `placeCard` from `useDropPosition.js` and its JSDoc, `'order'` from `CARD_KEYS`, and the `order` typedef line in `api/tickets.js`; the `moveTicket` doc says "the 0-based place among the column's tickets, or null to keep the ticket's rank".

**Breaking cases:** a refused move must restore the neighbours' ranks as well as the moved card's; a drag from the board must change the Planning page's order of the same tickets at once; a column change with no position must not move the card within the new lane.

- [x] **Step 1: Write the failing tests** in `web/tests/useTicketWrites.test.js` (mock `moveTicket` and `editTicket` as the file does) and `useDropPosition.test.js`:
  - `a lane move previews the ranks and the new column`: tickets `A:1024, B:2048` in `todo`, `move('B', 'todo', 0)` shows `B` before `A` in `ordered.value` at once, with `B`'s rank between 0 and 1024 and `A` unchanged.
  - `a lane move shows on the Planning group`: the sprint group's `rowsFor` lists the same new order.
  - `a refused move puts the order back`: `moveTicket` rejects; every card has its old rank and column.
  - `a column change with no position keeps the rank`: `move('A', 'done', null)` leaves `A`'s rank and changes its column.
  - `a Planning edit with a position previews through the one order`, and `a sprint change with no position keeps the rank` replace the tests that expected the rank to clear.
  - Remove the `placeCard` block from `useDropPosition.test.js`.
- [x] **Step 2: Run them, watch them fail**: `cd web && npx vitest run tests/useTicketWrites.test.js tests/useDropPosition.test.js` → FAIL on `ordered.value`. Record `Failure seen: <test>: <assertion line>`.
- [x] **Step 3: Minimal implementation** as the interfaces state, mirroring how `saveEdit` already previews `ranks` and keeps `others` for the rollback (`useTicketWrites.js`, `saveEdit`).
- [x] **Step 4: Run them, watch them pass:** same command → PASS, then `cd web && npm run lint && npx vitest run` pass whole.
- [x] **Step 5: Commit**: `git add -A && git commit -m "fix(web): preview a reorder on the board and the Planning page through the one order"`.

### Testing

- [x] **Unit** · `web/tests/usePlanningRanks.test.js` (`byRank`, `viewRanks`), `web/tests/usePlanningGroups.test.js`, `web/tests/useBoardView` (Manual order), `web/tests/useDropPosition.test.js`.
- [x] **Feature** · `web/tests/useTicketWrites.test.js` (the lane move and the Planning edit previews, the refusal rollback), `web/tests/usePlanningSortable.test.js`, `web/tests/usePlanningRowMoves.test.js`.
- [x] **Verification** · Spec VP-1: tick only after Verified when holds (use the `verification` skill). Planning drag shown on the board and one file per board drag observed in Chrome on the first guide drive; the board drag shown on the Planning page is left to the user's Review, by the user's choice on 2026-11-06.

##### Manual *(covers VP-1)*
1. Build the web app and binary: `cd /storage/development/lioneil/diskette/.claude/worktrees/DEV-0133 && make build`.
2. Make a scratch project: `rm -rf /tmp/dk-0133 && mkdir /tmp/dk-0133 && cd /tmp/dk-0133 && git init -q && DK=/storage/development/lioneil/diskette/.claude/worktrees/DEV-0133/diskette && $DK init --key ABC && $DK sprint new "Sprint one" && $DK sprint start SPRINT-0001 && $DK new One --column todo --sprint current && $DK new Two --column todo --sprint current`.
3. Serve it in the foreground: `cd /tmp/dk-0133 && /storage/development/lioneil/diskette/.claude/worktrees/DEV-0133/diskette serve --port 7759`.
4. Open http://127.0.0.1:7759/planning, drag `ABC-0002` above `ABC-0001`. Expect the order at once.
5. Open http://127.0.0.1:7759/ with the sort on Manual order. Expect `ABC-0002` first in the `todo` lane.
6. Cleanup: stop the server with Ctrl+C, `rm -rf /tmp/dk-0133`.

## User Testing Guide

*Rehearsed 2026-11-06: driven once, 6 steps corrected and re-driven (Setup 4, Walkthrough 4, 6, 7, 8 and 13); the re-drive passed every step it could run.*
*Needs you: Walkthrough steps 6 to 8, the browser drags. The first drive completed both drags in Chrome; the re-drive could not drag, so a board drag reordering the Planning page has not been observed in a browser since the corrections.*

### Setup
1. Build the binary and the web app from the worktree, and define `dk` as a shell function for the binary, in every terminal you use:

   ```bash
   cd /storage/development/lioneil/diskette/.claude/worktrees/DEV-0133 && make build
   dk() { /storage/development/lioneil/diskette/.claude/worktrees/DEV-0133/diskette "$@"; }
   ```

2. Make a scratch project:

   ```bash
   rm -rf /tmp/dk-0133 && mkdir /tmp/dk-0133 && cd /tmp/dk-0133
   git init -q
   dk init --key ABC
   ```

3. Create a sprint and seven tickets, six in the sprint and one in the Backlog:

   ```bash
   dk sprint new "Sprint one"
   dk sprint start SPRINT-0001
   for t in One Two Three Four Five; do dk new "$t" --column todo --sprint current; done
   dk new "Six" --column in-progress --sprint current
   dk new "Seven" --column todo
   git add -A && git commit -qm init
   ```

4. Make the old-format project for the migration steps:

   ```bash
   rm -rf /tmp/dk-0133-old && cp -r /tmp/dk-0133 /tmp/dk-0133-old && cd /tmp/dk-0133-old
   ```

   Then edit three ticket files under `docs/dev/todo/`, adding each line just above the `---` that closes the front matter: `order: 20` and `rank: 512` in `ABC-0001`, `order: 10` and `rank: 512` in `ABC-0007`, and `order: 5` in `ABC-0003`. Commit them with `git add -A && git commit -qm old`.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-6, VP-7)*
1. Move a ticket into the middle of the lane:

   ```bash
   cd /tmp/dk-0133
   dk move ABC-0005 todo --index 2
   dk list column=todo
   grep -l '^rank:' docs/dev/todo/*/*.md
   ```

   Expect the order `ABC-0001, ABC-0002, ABC-0005, ABC-0003, ABC-0004, ABC-0007`, and the `grep` naming the files of `ABC-0001`, `ABC-0002` and `ABC-0005`.
2. Move a ticket between two ranked ones:

   ```bash
   git add -A && git commit -qm moved
   dk move ABC-0004 todo --index 3
   git status --short
   ```

   Expect one changed ticket file (VP-2).
3. Move a ticket out of its column and back:

   ```bash
   grep '^rank:' docs/dev/todo/ABC-0001/*.md
   dk move ABC-0001 done
   dk move ABC-0001 todo
   grep '^rank:' docs/dev/todo/ABC-0001/*.md
   ```

   Expect the same rank both times (VP-3).
4. Take a ticket out of the sprint and put it back:

   ```bash
   grep '^rank:' docs/dev/todo/ABC-0002/*.md
   dk edit ABC-0002 --sprint ""
   grep '^rank:' docs/dev/todo/ABC-0002/*.md
   dk edit ABC-0002 --sprint SPRINT-0001
   grep '^rank:' docs/dev/todo/ABC-0002/*.md
   ```

   Expect the same rank all three times (VP-3).
5. Look for the retired field:

   ```bash
   dk list --json | grep -c '"order"'
   grep -rl '^order:' docs/dev
   ```

   Expect `0` and no output (VP-4).
6. Commit, then serve in the foreground:

   ```bash
   git add -A && git commit -qm before-drags
   dk serve --port 7759
   ```

   Open http://127.0.0.1:7759/planning and drag `ABC-0004` above `ABC-0001` in the sprint. Expect the new order at once and after a reload. In a second terminal (define `dk` there as in Setup step 1), run:

   ```bash
   cd /tmp/dk-0133
   git status --short
   git add -A && git commit -qm planning-drag
   ```

   Expect `git status` to list one changed ticket file (VP-1).
7. Open http://127.0.0.1:7759/ with the sort on Manual order. Expect `ABC-0004` first in the `todo` lane. Drag `ABC-0002` to the top of that lane, then open http://127.0.0.1:7759/planning. Expect `ABC-0002` first in the sprint.
8. In the second terminal, run `git status --short`. Expect one changed ticket file (VP-1).
9. With the server still running, in the second terminal:

   ```bash
   curl -s -X POST http://127.0.0.1:7759/api/v1/tickets/ABC-0003/move -d '{"column":"todo","position":0}'
   dk list column=todo
   ```

   Expect the response to name `ABC-0003` and `ABC-0003` to list first (VP-7). Stop the server with Ctrl+C in the first terminal.
10. Check the old-format project:

    ```bash
    cd /tmp/dk-0133-old
    dk doctor
    dk check; echo $?
    ```

    Expect `order` problems and exit code 1 (VP-6).
11. Migrate it:

    ```bash
    dk doctor --fix
    dk list
    grep -h '^rank:' docs/dev/*/*/*-ticket-*.md
    grep -rl '^order:' docs/dev
    git diff | grep '^[-+]updated'
    ```

    Expect the order `ABC-0001, ABC-0003, ABC-0002, ABC-0004, ABC-0005, ABC-0006, ABC-0007`: the active sprint first (the ranked ticket, then the unranked todo tickets by old `order`, then by code, then the in-progress one), then the Backlog ticket. Expect the ranks to be distinct multiples of 1024, and the last two commands to print nothing (VP-5).
12. Check it again and run the repair a second time:

    ```bash
    dk check; echo $?
    dk doctor --fix
    git status --short
    ```

    Expect `no problems`, exit code 0, and `git status` listing only the files the first repair changed (VP-5, VP-6).
13. Read the help:

    ```bash
    dk move --help
    dk list --help
    dk doctor --help
    ```

    Expect `move` to read "Move a ticket to a column, optionally to a place among its tickets" with `--index` described as "0-based place among the column's tickets, in the one order every list follows", `list` to contain "Tickets list in one order: by rank, then by code, with unranked tickets last.", and `doctor` to say `--fix` also migrates a repository to the one rank order (VP-7).

### Cleanup
1. Stop any server with Ctrl+C.
2. Remove the scratch projects: `rm -rf /tmp/dk-0133 /tmp/dk-0133-old`.
