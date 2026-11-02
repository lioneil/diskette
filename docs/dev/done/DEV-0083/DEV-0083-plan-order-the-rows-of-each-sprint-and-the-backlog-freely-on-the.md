# Order the rows of each sprint and the Backlog freely on the Planning page

**Code:** DEV-0083 · **Date:** 2026-11-02 · **Ticket:** [DEV-0083-ticket-order-the-rows-of-each-sprint-and-the-backlog-freely-on-the.md](DEV-0083-ticket-order-the-rows-of-each-sprint-and-the-backlog-freely-on-the.md) · **Spec:** [DEV-0083-spec-order-the-rows-of-each-sprint-and-the-backlog-freely-on-the.md](DEV-0083-spec-order-the-rows-of-each-sprint-and-the-backlog-freely-on-the.md)

**Estimate:** 3 points: 2 phases and 11 tasks.

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes for tracking. This plan describes the work. A builder writes the code and the tests from the behavior stated here, test first. Attribution is off: nothing written for this plan carries an attribution marker of any kind, and every subagent dispatched for it is told so.

**Goal:** A writer drags a row to any place in its sprint or the Backlog, or moves it there with Alt+Up, Alt+Down or the row menu, whatever the columns of the rows around it, and the place survives a reload. The CLI, MCP and `/api/v1` name the same place as a 0-based position.

**Design:** The spec has the decisions, the placement rules and the Verification Plan. The look is unchanged, so there is no mockup.

**Architecture:** Each ticket gets a `rank:` integer in its front matter, meaningful inside its group (its sprint, or the Backlog). Diskette assigns every number, in steps of 1024, so a typical drop writes one file. Phase 1 is Go: the field, the index column and sort, the placement function, `Edit.Position`, the rank clearing on a sprint change, and the CLI, MCP and API inputs. Phase 2 is web only: the group order, a JS twin of the placement function so the page shows the server's numbers at once, and the drag, key and menu moves that send a position in one edit.

**Tech stack:** Go with the standard `testing` package and SQLite through the existing index. Vue 3.5 `<script setup>`, Vitest 5 with happy-dom (behavior is tested in composables), SortableJS (already a dependency), ESLint with the repo's rules in `web/eslint/rules/`, Prettier, Stylelint, cspell.

## Global Constraints

- Commits are Conventional Commits, subject line only, with no trailer and no attribution of any kind. No ticket code, phase, task, Acceptance Criterion, spec or `docs/` path in code, comments, test names or commit subjects. Use `feat: ...` for Go, `feat(web): ...` and `test(web): ...` for web.
- Comments and JSDoc are plain sentences in the style of the surrounding file, with no em dash, no en dash and no negative parallelism.
- Placement is the server's: no caller sends a rank. The only input is `position`, the 0-based place in the group after the move. The front matter field and the JSON field are `rank`; the input is `position` on `diskette edit --position N`, in MCP `ticket_update` and in `PATCH /api/v1/tickets/{code}`. `diskette move --index` keeps its lane meaning.
- Group membership is the same on the server and the page. A sprint's members are the tickets whose `sprint` is its code in every column except a hidden one (archived). The Backlog's members are the tickets with no sprint whose column is not resolved. On the server, `Config.IsResolved(column)` (`internal/config/config.go:71`) decides "open" and `Config.IsHidden(column)` (line 72) decides archived; `Index.List` without `All` already leaves hidden columns out (`internal/index/index.go:397-402`). On the page, `columns[].resolved` decides it (`isOpen` in `usePlanningGroups.js:41-42`), and the board never loads archived tickets.
- A group's planning order: members with a rank, by rank ascending and then by code; then members with no rank, by workflow column order, then lane order (`order`), then code.
- A sprint change with no position clears `rank` in the same write. A sprint change with a position sets sprint and rank in one write. A column move (`Move`) leaves `rank` alone.
- The lane order (`order:`) and the board are unchanged by every change here.
- A web composable file is `src/composables/useX.js` and exports one named function `useX` (the `composable-shape` rule), with JSDoc `@param` and `@returns`. `src/` allows only the folders in `web/eslint/rules/folder-structure.js:2-8`. A component's `<script setup>` holds imports, macros, composable calls and reactive declarations only (the `no-littering` rule). Tests that need the DOM start with `// @vitest-environment happy-dom`.
- At the end of every Go task: `cd /storage/development/lioneil/diskette && gofmt -l ./internal ./cmd` prints nothing and `go test ./... 2>&1 | tail -15` passes. At the end of every web task: `cd /storage/development/lioneil/diskette/web && npx prettier --write <the files the task changed>`, then `npx vitest run <the test files the task changed>` passes.
- Never use port 7700. The scratch server runs on 7759, in the foreground, stopped with Ctrl+C.

## Code grounding

Read before building. Each name below was read in the repo on 2026-11-02.

- Create: none. All changes go in existing files, except the new composable `web/src/composables/usePlanningRanks.js` and its test `web/tests/usePlanningRanks.test.js`.
- Modify: `internal/api/api.go:18` (`Ticket.Order *int` is the model for `Rank *int`) and `internal/store/ticket.go:52` (`Order: d.GetInt("order")`, the model for `Rank: d.GetInt("rank")`).
- Modify: `internal/index/index.go`: `schemaVersion = "5"` at line 23, the `tickets` table at 25-47 (`ord INTEGER` at 43), `ticketColumns` at 56, `upsert` at 295-324 (the 20-placeholder insert at 300-301), `List` at 370-415, `less` at 417-430, and the row scan in `query` from 443 (`order sql.NullInt64`, `t.Order = &n` at 463).
- Modify: `internal/domain/move.go`: `Move` 18-80, `pendingWrite` 83-87, `prepareRelocate` 92-107, `planOrder` 112-152 (the pattern: list the lane through the index, build the new order, load each changed neighbor with `s.load`, render it, return `pendingWrite{path, data, hash}`, nothing written). The new placement goes beside it.
- Modify: `internal/domain/update.go`: `Edit` 11-18, `Update` 21-104. The sprint checks are at 56-67 (`joinable` for a changed non-empty sprint, `leavable` for the sprint left), the field sets at 69-91, the stamp and write at 92-98.
- Modify: `internal/domain/sprints.go`: `members` 120-128 (by code, used by the sprint view and reconcile; unchanged), `joinable` 399-409 (refuses a closed sprint: "SPRINT-0001 is closed"), `leavable` 412-427, `loadAll` 430-445, `setSprint` 449-469 (sets `sprint` at 455, stamps `updated`, renders every file, then writes; the call that must also delete `rank`), `AddToSprint` 472, `RemoveFromSprint` 499 and `CompleteSprint` 597-655 (calls `setSprint(tickets, next)` at 641 for the unresolved members only; resolved tickets stay in the closed sprint with their rank).
- Modify: `internal/cli/edit.go`: the field loop 25-37, `points` at 38, flags 87-99. `internal/mcpserver/tools.go`: `updateInput` 71-84, `ticketUpdate` 147-155 (builds `domain.Edit`). `internal/mcpserver/server.go:40` (the `ticket_update` description). `internal/httpserver/writes.go`: `editRequest` 33-45 (decoded with `DisallowUnknownFields`, so `position` must be added there), `edit` 152-167. `internal/httpserver/server.go:195-198` maps `fail.Validation` to 422.
- Modify: `internal/cli/list.go:14` (the `Long` help of `diskette list`).
- Test: `internal/domain/domain_test.go` (helpers `setup`, `read`, `snapshot`, `changed`, `laneWithAPartlyReadMiddle`; models `TestMoveStampsResolvedAndReordersTheLane` at 286, `TestMoveIntoALaneWithAPartlyReadNeighbourChangesNothing` at 411, `TestAddAndRemoveSetTheSprintField` at 674, `TestCompleteMovesUnresolvedTicketsOn` at 783), `internal/index/index_test.go` (helpers `setup`, `write`; models `TestListFiltersBySprint` at 384, `TestListFiltersByNoSprint` at 401, `TestSchemaMismatchRebuilds` at 124), `internal/cli/errors_test.go` (helper `run`), `internal/mcpserver/server_test.go` (helpers `connect`, `call`; model `TestWritesActAsTheAgentAndNeedAFreshHash` at 186), `internal/httpserver/writes_test.go` (`twins`, and the table in `TestWritesChangeTheFilesAsTheCLIDoes` at 200-240 that checks a PATCH and the matching command leave the same files).
- Modify (web): `web/src/composables/usePlanningGroups.js` (`byCode` 7, `isOpen` 42, `inColumnOrder` 44-49, `bySprint` 51-59, `backlogRows` 60, `rowsFor` 71), `usePlanningSortable.js` (`columnOf`/`placeOf` 35-36, `onMove` and `placeFor` 61-79, `drop` 81-99), `useBacklogMoves.js` (`send` 111-141, `moveToGroup` 143-150, `reorder` 152-171, `toEdge` 173-186, `onMoveKey` 190-215), `useTicketWrites.js` (`CARD_KEYS` 21-40, `patchCard` 73-79, `saveEdit` 154-169), `usePlanningRowMenu.js` (`items` 56-89, the top and bottom disabled rule at 61 and 74-82), `web/src/api/tickets.js:18-20` (`editTicket` spreads `fields` into the PATCH body, so `position` already passes through; only its comment changes), `useShortcutTable.js:41`.
- Test (web): `web/tests/usePlanningGroups.test.js`, `usePlanningSortable.test.js` (the `where the drop line may go` block at 127-200 and the `end of a drag` block at 285-380), `useBacklogMoves.test.js` (`reordering inside a group` 285, `the toast of a move to the top or bottom` 321, `Alt with Up or Down on a row` 343), `useTicketWrites.test.js`, `usePlanningRowMenu.test.js`, `useShortcutTable.test.js:128-134`, and the new `usePlanningRanks.test.js`.
- Reuse check: `useDropPosition.js` (`dropPosition`, `placeCard`) is the lane-order helper for column moves and keeps serving the board; the planning order does not use it. `store.CodeLess` (`internal/store/ticket.go:158`) is the Go code comparison (numeric part first); the JS twin is `byCode` in `usePlanningGroups.js:7`.

## Confidence

High for the Go phase: every step mirrors `planOrder`, `Move`, `setSprint` and `edit` as they are today. Medium for the placement edge cases (equal ranks, a drop deep into an unranked group), which is why both phases test the same list of cases. Medium for the drag: the position is read from the dropped row's index among the list's rows, and the SortableJS behavior is checked only in the browser walkthrough. Nothing in this plan has been built or run; every snippet and name is checked against the files it cites by reading only. Two spec points differ from the code and are settled here: a validation error answers 422 in this server (`internal/httpserver/server.go:197`), so the API refusals below answer 422, and a column move into a resolved column leaves a stale `rank` in a Backlog ticket's file that applies again if it returns to an open column.

## Batching

Phase 1 tasks run in order 1.1, 1.2, 1.3, 1.4. Phase 2 starts after Phase 1 is merged into the branch. In Phase 2, tasks 2.1 and 2.2 are independent and can be built in parallel; 2.3 needs 2.1 and 2.2; 2.4 needs 2.3; 2.5 and 2.6 need 2.4; 2.7 comes last.

## Phase 1: The server stores and applies a planning order (2 points)

Go only. The slice ships on its own: after it, `diskette edit CODE --position N`, MCP and the API place a ticket, and `diskette list sprint=X` lists in planning order, while the page still shows its old order.

### Task 1.1: Store and read `rank`, and list a group in planning order

**Files:**
- Modify: `internal/api/api.go`, `internal/store/ticket.go`, `internal/index/index.go`
- Test: `internal/index/index_test.go`

**Interfaces:**
- Produces: `api.Ticket.Rank *int` with tag `json:"rank,omitempty"`, placed after `Order`.
- Produces: `store.Ticket.API` sets `Rank: d.GetInt("rank")`.
- Produces: index column `plan_rank INTEGER` (nullable) in the `tickets` table after `ord`; `schemaVersion = "6"`; `ticketColumns` gains `plan_rank` after `ord`.
- Produces: `Index.List(q Query)` sorts by planning order when `len(q.Sprints) == 1` (a sprint code or the empty string for `sprint=none`), else by `less` as today.

- [x] **Step 1: Write the failing tests** in `internal/index/index_test.go` using `write(t, cfg, column, code, front, body)`:
  - `TestListReadsTheRank`: a ticket written with front matter `rank: 2048` lists with `Rank` pointing at 2048, and one without it lists with `Rank == nil`.
  - `TestAGroupListsInPlanningOrder`: in `SPRINT-0001`, `ABC-0001` (todo, no rank), `ABC-0002` (in-progress, `rank: 2048`), `ABC-0003` (todo, `rank: 1024`), `ABC-0004` (todo, `rank: 2048`), `ABC-0005` (todo, no rank, `order: 1`). `List(Query{Sprints: ["SPRINT-0001"]})` returns `ABC-0003, ABC-0002, ABC-0004, ABC-0005, ABC-0001`: ranked rows by rank then code, then unranked by column, lane order, code. The same tickets with `Sprints: [""]` (no sprint) sort the same way.
  - `TestOtherQueriesKeepColumnOrder`: the five tickets of the previous test with `Sprints: ["SPRINT-0001", "SPRINT-0002"]`, with no sprint filter, and with `Columns: ["todo"]` and one sprint all keep the old order for the first two (column, lane, code); a one-sprint query is the only one that uses ranks.
  - `TestAnEarlierSchemaIsRebuiltWithRanks`: set `meta.schema_version` to `'5'` as `TestSchemaMismatchRebuilds` does at 124-147, close, reopen, `Refresh`, and a ticket with `rank: 1024` lists with `Rank` 1024.
- [x] **Step 2: Run them, watch them fail**: `go test ./internal/index/ -run 'Rank|PlanningOrder|OtherQueries|EarlierSchema' -v` → FAIL (`Rank` is not a field).
- [x] **Step 3: Minimal implementation.** Add the field and the `API` line. In `index.go` bump `schemaVersion`, add `plan_rank INTEGER` to the schema and to `ticketColumns`, add a 21st placeholder and `t.Rank` to the insert in `upsert`, and scan a `plan_rank` `sql.NullInt64` into `t.Rank` in `query`, mirroring `order`. Add `planningLess(a, b api.Ticket) bool` beside `less` with these rules, in this order: a ranked ticket comes before an unranked one; two ranked tickets compare by rank ascending, then `store.CodeLess` on equal ranks; two unranked tickets use `less` as it is. In `List`, sort with `planningLess` when `len(q.Sprints) == 1`. Update the `List` doc comment: "in workflow column order, then lane order, then code, or in planning order when the query names one sprint (or none)".
- [x] **Step 4: Run them, watch them pass**: `go test ./internal/index/ -run 'Rank|PlanningOrder|OtherQueries|EarlierSchema' -v` → PASS.
- [x] **Step 5: Commit**: `git add -A && git commit -m "feat: store a planning rank and list a sprint in planning order"`.

### Task 1.2: The placement function

**Files:**
- Modify: `internal/domain/move.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `Service.load(code string) (*store.Ticket, error)`, `pendingWrite{path string; data []byte; hash string}`, `Index.List(Query)` (planning order from Task 1.1), `Config.IsResolved(column string) bool`.
- Produces: `const rankStep = 1024`.
- Produces: `type rankRow struct { code string; rank *int }`.
- Produces: `func planRanks(rows []rankRow, code string, pos int) map[string]int`: pure. `rows` are the group's members in planning order and may include `code`. It returns the new rank of every ticket whose rank changes, `code` included. It is empty when the ticket's place does not change.
- Produces: `func (s *Service) groupRows(sprint string) ([]rankRow, error)`: the group's members in planning order. `sprint` is a sprint code, or the empty string for the Backlog. A sprint group is `s.ix.List(index.Query{Sprints: []string{sprint}})` (no `All`, so archived tickets are out). The Backlog is `s.ix.List(index.Query{Sprints: []string{""}})` with every ticket whose column `s.cfg.IsResolved` dropped.
- Produces: `func (s *Service) planRank(t *store.Ticket, sprint string, pos int) (bool, []pendingWrite, error)`: the sibling of `planOrder`. It sets `rank` on `t.Doc` when `t`'s number changes and returns whether it did, plus the other tickets' pending writes, rendered. Nothing is written.

The rules of `planRanks`, written out because they are easy to get wrong:

1. `cur` is the index of `code` in `rows`, or -1 when it is absent (the ticket comes from another group). `others` is `rows` without `code`. `i` is `pos` clamped to 0 through `len(others)`. When `cur == i` return an empty map: a drop on the place a ticket already has changes nothing, even for an unranked ticket.
2. `ordered` is `others` with `code` inserted at `i`. Every row above `code` must be ranked, because ranked rows come before unranked ones. Walk the rows above `i` from the top; each one with no rank gets the previous row's rank plus `rankStep` (the first gets `rankStep`), and counts as changed. This ranks a stretch of an untouched group once; later drops write one file.
3. `a` is the rank of the row above `code` after step 2, or 0 when `i == 0`. `b` is the rank of `others[i]`, the row below, when that row is ranked.
   - No ranked row below: `code` gets `a + rankStep`.
   - `b - a >= 2`: `code` gets `a + (b - a) / 2` (integer division).
   - Otherwise there is no room: every row of `ordered` from the top down to the last ranked row, `code` included, is renumbered `rankStep`, `2*rankStep`, `3*rankStep` and so on. Unranked rows below the last ranked row are left alone.
4. Only the tickets whose rank differs from the one they had are in the result. When `cur == -1`, `code` is always in the result, since it has no rank in this group.

`planRank` calls `groupRows`, then `planRanks`. For `t.Code` in the result it does `t.Doc.SetInt("rank", n)` and reports true. For every other code, in planning order, it loads the file with `s.load`, `SetInt("rank", n)`, renders `Doc.Bytes()` and appends a `pendingWrite` with the file's `Doc.Hash`. It does not stamp `updated` on the others, as `planOrder` does not. A neighbor that cannot be read fails the whole plan, as in `planOrder`.

- [x] **Step 1: Write the failing tests** in `internal/domain/domain_test.go`.
  - `TestPlanRanks`, a table over `planRanks` (white-box, same package). Rows are written `code:rank` in planning order, `-` for no rank. Each case lists the move and the exact returned map:
    - Midpoint: `[A:1024, B:2048, C:3072]`, move C to 1 → `{C:1536}`.
    - Top: `[A:1024, B:2048]`, move B to 0 → `{B:512}`.
    - After the last ranked row: `[A:1024, B:2048, C:3072]`, move A to 2 → `{A:4096}`.
    - Drop among unranked rows ranks the rows above: `[A:-, B:-, C:-, D:-]`, move D to 2 → `{A:1024, B:2048, D:3072}`.
    - Mixed, between two ranked rows: `[A:1024, B:2048, C:-, D:-]`, move D to 1 → `{D:1536}`.
    - Mixed, past the unranked rows above it: `[A:1024, B:2048, C:-, D:-, E:-]`, move E to 3 → `{C:3072, E:4096}` (D stays unranked below E).
    - No room: `[A:1, B:2, C:3]`, move C to 1 → `{A:1024, C:2048, B:3072}`.
    - No room with an unranked mover: `[A:1, B:2, C:-]`, move C to 1 → `{A:1024, C:2048, B:3072}`.
    - No room, unranked tail untouched: `[A:5, B:6, C:7, D:-, E:-]`, move E to 1 → `{A:1024, E:2048, B:3072, C:4096}`.
    - Same place changes nothing: `[A:1024, B:2048, C:3072]`, move B to 1 → `{}`; and `[A:-, B:-]`, move B to 1 → `{}`.
    - A position past the end clamps: `[A:1024, B:2048]`, move A to 99 → `{A:3072}`.
    - Equal ranks order by code and renumber when there is no room: `[A:1024, B:1024, C:2048]`, move C to 1 → `{B:3072}` (A and C keep 1024 and 2048 and are left out).
    - From another group into a ranked group: `[A:1024, B:2048]`, place X (not in rows) at 1 → `{X:1536}`.
    - Into an empty group: `[]`, place X at 0 → `{X:1024}`.
    - Into an unranked group: `[A:-, B:-]`, place X at 1 → `{A:1024, X:2048}`.
  - `TestPlanRankWritesOnlyTheTicketsWhoseRankChanges`: a service from `setup(t)` with a sprint holding three tickets ranked 1024, 2048, 3072 (set by writing `rank:` into the files with `os.WriteFile`, then `s.ix.Refresh()`), snapshot, call `planRank` on the third at position 1, and assert it reports true with no other pending write and `t.Doc.GetInt("rank")` is 1536; `snapshot` shows no file changed because `planRank` writes nothing.
  - `TestPlanRankOfAPartlyReadNeighbourFailsBeforeAnyWrite`: model `laneWithAPartlyReadMiddle` at 387: three unranked sprint tickets with the middle file's front matter broken; `planRank` of the last at position 0 returns a `fail.Validation` error and `snapshot` is equal before and after.
- [x] **Step 2: Run them, watch them fail**: `go test ./internal/domain/ -run 'PlanRank' -v` → FAIL (`planRanks` is not defined).
- [x] **Step 3: Minimal implementation** in `internal/domain/move.go` per this task's rules, with doc comments in the style of `planOrder`'s.
- [x] **Step 4: Run them, watch them pass**: `go test ./internal/domain/ -run 'PlanRank' -v` → PASS.
- [x] **Step 5: Commit**: `git add -A && git commit -m "feat: place a ticket at a position in its group by rank"`.

### Task 1.3: Edit places a ticket, and a sprint change clears its rank

**Files:**
- Modify: `internal/domain/update.go`, `internal/domain/sprints.go`, `internal/domain/validate.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `planRank(t *store.Ticket, sprint string, pos int) (bool, []pendingWrite, error)`, `Service.sprint(ref string) (*store.Sprint, error)`, `Config.IsHidden(column string) bool`, `Config.IsResolved(column string) bool`.
- Produces: `Edit.Position *int`, documented: "Position, when set, places the ticket at that 0-based place in its sprint after the edit, or in the Backlog when it has no sprint."
- Produces: `func checkPosition(pos *int) error` in `validate.go`, beside `checkPoints` (87-92): a negative position fails with `fail.Validation` "position must be zero or more".
- Produces: the new behavior of `Service.Update`, `setSprint`, `AddToSprint`, `RemoveFromSprint` and `CompleteSprint`.

`Update` rules, in order, after the existing checks (`checkPosition` joins the `checks` list at 49-52):

1. `target` is the sprint code the ticket has after the edit: `*e.Sprint` once `joinable` has resolved it (lines 56-62), else `d.Get("sprint")`. `sprintChanges` is `e.Sprint != nil && *e.Sprint != d.Get("sprint")`.
2. When `e.Position != nil` and `target != ""`: load the target with `s.sprint(target)`. A `closed` state fails with `fail.Validation` "`<code> is closed and its order cannot change`" (hint empty). A `fail.NotFound` from `s.sprint` means a sprint field naming no sprint file and is allowed, as `leavable` allows it (`sprints.go:412-427`). Joining a closed sprint is already refused by `joinable` with its own message, which stays.
3. `member` is true when `target != ""` and the ticket's column is not hidden, or when `target == ""` and its column is not resolved. When `sprintChanges` and no position, or when a position is given and `member` is false, delete `rank` from the doc. A position for a non-member is ignored.
4. When a position is given and `member` is true, call `planRank(t, target, *e.Position)`. When `sprintChanges`, delete `rank` from the doc first, so a same-group edit keeps the old rank and a group change starts clean (the result always includes the ticket then).
5. Every file is rendered before any is written. The ticket is written first with `d.Hash` (the `ExpectedHash` guard is the check at lines 28-30, unchanged), then each other pending write with its own hash, as `Move` does at 61-70.
6. An edit that is only a position and changes nothing (no other field set, `e.Sprint` nil, `planRank` reports false and returns no other write) writes no file and does not stamp `updated`. Any other edit stamps `updated` as today.

`setSprint` deletes `rank` (`t.Doc.Delete("rank")`) on a ticket whose sprint it changes, beside the `Set("sprint", ...)` at line 455. A ticket it skips because it is already in that sprint keeps its rank. `CompleteSprint` needs no change of its own: it reaches `setSprint` for the unresolved tickets only, and the tickets that stay in the closed sprint keep their rank.

- [x] **Step 1: Write the failing tests** in `internal/domain/domain_test.go`. Each builds on `setup(t)`, creates tickets with `Create`, sprints with `NewSprint`, and adds tickets with `AddToSprint`. A helper `rankOf(t, s, code)` reads `s.Get(code).Rank` (nil is "no rank").
  - `TestPositionBetweenTwoRankedRowsWritesOneFile`: a sprint of three tickets ranked by three `Update(code, Edit{Position: &p})` calls (0, 1, 2 gives 1024, 2048, 3072); snapshot; `Update(third, Edit{Position: 1})` leaves rank 1536 and `changed(before, after)` is just the third ticket's file name.
  - `TestPositionAtTheTop`: moving the last of the three to position 0 gives it 512 and changes one file.
  - `TestPositionAfterTheLastRankedRow`: moving the first to position 2 gives 4096 and changes one file.
  - `TestPositionAmongUnrankedRowsRanksTheRowsAbove`: four unranked tickets in a sprint, move the fourth to 2: the ranks are 1024, 2048 for the first two and 3072 for the moved one, the third stays with no rank, and `changed` lists exactly those three files.
  - `TestPositionWithNoRoomRenumbersTheGroup`: three tickets with `rank: 1`, `2`, `3` written by hand, move the third to 1: ranks become 1024, 2048, 3072 in the order first, third, second.
  - `TestPositionOnTheCurrentPlaceWritesNothing`: `Update(second, Edit{Position: &1})` leaves `snapshot` identical and returns the ticket.
  - `TestSprintChangeWithNoPositionClearsTheRank`: a ranked ticket given `Edit{Sprint: &other}` has no `rank:` in its file (`strings.Contains(read(...), "rank:")` is false) and `Rank == nil`; `Edit{Sprint: &same}` keeps the rank.
  - `TestSprintChangeWithAPositionRanksInTheNewSprint`: `Edit{Sprint: &other, Position: &1}` into a sprint of two ranked tickets gives the midpoint of theirs, and the old sprint's remaining tickets are unchanged on disk.
  - `TestAddRemoveAndCompleteClearTheRank`: `AddToSprint` of a ranked ticket into another sprint clears its rank; `RemoveFromSprint` clears it; `CompleteSprint` clears the rank of a moved ticket and keeps the rank of the done ticket that stays in the closed sprint.
  - `TestAPositionInAClosedSprintIsRefused`: after `StartSprint` and `CompleteSprint`, `Update(doneTicketInIt, Edit{Position: &0})` fails with `fail.Validation` and the message "SPRINT-0001 is closed and its order cannot change"; no file changed.
  - `TestANegativePositionIsRefused`: `Edit{Position: &-1}` fails with `fail.Validation` "position must be zero or more".
  - `TestAResolvedTicketSentToTheBacklogWithAPositionHasNoRank`: a done ticket in a sprint, `Edit{Sprint: &"", Position: &0}` leaves it with no `rank:` and the Backlog's tickets unchanged on disk.
  - `TestAColumnMoveKeepsTheRank`: `Move(code, "todo", nil)` on a ranked sprint ticket leaves `Rank` as it was.
  - `TestPositionOfAPartlyReadNeighbourChangesNothing`: with `laneWithAPartlyReadMiddle`-style data in a sprint, an `Update` with a position that must rank the broken neighbor fails with `fail.Validation` and `snapshot` is equal.
  - `TestAStaleHashStillRefusesAPlacement`: `Update(code, Edit{Position: &0, ExpectedHash: "stale"})` fails with `fail.Conflict`.
- [x] **Step 2: Run them, watch them fail**: `go test ./internal/domain/ -run 'Position|SprintChange|ClearTheRank|ColumnMoveKeeps|StaleHashStill' -v` → FAIL (`Edit.Position` is not a field).
- [x] **Step 3: Minimal implementation** in `update.go`, `sprints.go` and `validate.go` per this task's rules. The `Update` flow keeps its current shape (checks, sets, stamp, write); the new code is the rules 1 to 6 between the sprint checks and the write, and the ticket's bytes and the others' pending writes are rendered before the first `store.Write`.
- [x] **Step 4: Run them, watch them pass**: `go test ./internal/domain/ -run 'Position|SprintChange|ClearTheRank|ColumnMoveKeeps|StaleHashStill' -v` → PASS, then `go test ./internal/domain/` passes whole (the existing sprint and move tests must still pass).
- [x] **Step 5: Commit**: `git add -A && git commit -m "feat: place a ticket in its sprint or the backlog with an edit"`.

### Task 1.4: `--position`, `position` in MCP and the API, and the help text

**Files:**
- Modify: `internal/cli/edit.go`, `internal/cli/list.go`, `internal/mcpserver/tools.go`, `internal/mcpserver/server.go`, `internal/httpserver/writes.go`
- Test: `internal/cli/errors_test.go` (or a new `internal/cli/edit_test.go` with its own use of `run`), `internal/mcpserver/server_test.go`, `internal/httpserver/writes_test.go`

**Interfaces:**
- Consumes: `domain.Edit{Position *int}`.
- Produces: `diskette edit CODE --position N` with help text exactly "0-based place in the ticket's sprint, or in the backlog when it has no sprint"; it combines with `--sprint`.
- Produces: `updateInput.Position *int` with tag `json:"position,omitempty" jsonschema:"the 0-based place in the ticket's sprint, or in the backlog when it has none; with sprint, the place in the new sprint"`.
- Produces: `editRequest.Position *int` with tag `json:"position"`.

There is no Planning page wiki page yet, so the documentation is the `--help` text, the MCP description and one sentence in the `diskette list` help.

- [x] **Step 1: Write the failing tests.**
  - CLI (`internal/cli`, using `run(t, args...)` after `init` and `new` in a `t.TempDir()` with `t.Chdir`): `TestEditPositionPlacesATicket` creates three tickets, runs `edit ABC-0003 --position 0`, then `list` prints `ABC-0003` first among the tickets of the Backlog column when asked with `list sprint=none`; `edit ABC-0003 --position=-1 --json` exits 2 with the error code `validation` and message "position must be zero or more"; `edit --help` output contains "0-based place in the ticket's sprint, or in the backlog when it has no sprint".
  - MCP (`internal/mcpserver/server_test.go`, with `connect` and `call`): `TestTicketUpdatePlacesATicket` creates three tickets with `ticket_create`, calls `ticket_update` on the third with its fresh `expected_hash` and `"position": 0`, then `ticket_search` with `"query": "sprint=none"` returns the third first. A `ticket_update` with `"position": -1` returns a `validation` error.
  - API (`internal/httpserver/writes_test.go`): in `TestWritesChangeTheFilesAsTheCLIDoes`, add a row `PATCH /api/v1/tickets/ABC-0001` with body `{"position":0,"expected_hash":"HASH"}`, status 200, args `edit ABC-0001 --position 0 --json`, `same` true; the existing loop then proves the files match the command's. Add `TestAPositionAnswers422WhenInvalid`: a PATCH with `{"position":-1,"expected_hash":"HASH"}` answers 422 with `{"error":{"code":"validation","message":"position must be zero or more"}}` (the exact body the file's other validation tests compare against, `hint` omitted when empty).
- [x] **Step 2: Run them, watch them fail**: `go test ./internal/cli/ ./internal/mcpserver/ ./internal/httpserver/ -run 'Position' -v` → FAIL (unknown flag `--position`, unknown field `position`).
- [x] **Step 3: Minimal implementation.** `edit.go`: `var position int`, `f.IntVar(&position, "position", 0, "0-based place in the ticket's sprint, or in the backlog when it has no sprint")`, and in `RunE` `if f.Changed("position") { e.Position = &position }` beside `points` at line 38. `tools.go`: add the field and pass `Position: in.Position` in `ticketUpdate`. `server.go:40`: the `ticket_update` description becomes "Change a ticket's fields or body; a field left out is kept. Send the hash ticket_get returned as expected_hash. Send position to place the ticket at a 0-based place in its sprint, or in the backlog when it has none." `writes.go`: add the field to `editRequest` and `Position: in.Position` to the `domain.Edit` in `edit`. `list.go:14`: append the sentence "A query naming one sprint (or sprint=none) lists in planning order, the order the Planning page shows." to the `Long` text.
- [x] **Step 4: Run them, watch them pass**: `go test ./internal/cli/ ./internal/mcpserver/ ./internal/httpserver/ -run 'Position' -v` → PASS, then `go test ./... && go vet ./...` both pass.
- [x] **Step 5: Commit**: `git add -A && git commit -m "feat: place a ticket at a position from the CLI, MCP and API"`.

### Testing

- [x] **Unit** · `internal/domain/domain_test.go` (`TestPlanRanks` with the cases listed in Task 1.2, and the placement, clearing, closed-sprint, negative, partly-read and stale-hash cases of Task 1.3), `internal/index/index_test.go` (rank read, planning order for one sprint and `sprint=none`, other queries unchanged, schema rebuild).
- [x] **Feature** · `internal/cli`, `internal/mcpserver/server_test.go` and `internal/httpserver/writes_test.go`: `--position`, `position` in `ticket_update` and in the PATCH body reach `Update` and leave the same files as the CLI; `go test ./... && go vet ./...` pass.
- [x] **Verification** · Spec VP-5 (the Go placement tests and one-file drops) and VP-6, tick only after their Verified when holds (use the `verification` skill). *Verified 2026-11-02: Manual steps 3 to 12 driven on /tmp/planning-moves-rank; each later drop modified one file, no `order:` line changed, PATCH with position 0 answered rank 256, the MCP position test passes.*

##### Manual *(covers VP-5, VP-6)*
1. Build the binary: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`. Expect no error.
2. Make the scratch copy: `rm -rf /tmp/planning-moves-rank && cp -a /tmp/planning-moves /tmp/planning-moves-rank && cd /tmp/planning-moves-rank && git add -A && git -c user.name=scratch -c user.email=scratch@localhost commit -qm seed`.
3. `/tmp/diskette list sprint=SPRINT-0003`. Expect PLN-0002, PLN-0007, PLN-0005, PLN-0006 (Todo) then PLN-0003 (In Progress), the order before any rank exists.
4. `/tmp/diskette edit PLN-0003 --position 2`, then `/tmp/diskette list sprint=SPRINT-0003`. Expect PLN-0002, PLN-0007, PLN-0003, PLN-0005, PLN-0006. Then `git status --short`. Expect PLN-0002, PLN-0007 and PLN-0003 modified (the first drop ranks the rows above it) and `git diff | grep '^[-+]order'` prints nothing. Then `git add -A && git -c user.name=scratch -c user.email=scratch@localhost commit -qm first`.
5. `/tmp/diskette edit PLN-0003 --position 1`. Expect `list sprint=SPRINT-0003` to print PLN-0002, PLN-0003, PLN-0007, PLN-0005, PLN-0006, and `git status --short` to list exactly one file, PLN-0003's. Commit it with `git add -A && git -c user.name=scratch -c user.email=scratch@localhost commit -qm second`.
6. `/tmp/diskette edit PLN-0006 --position 0`. Expect PLN-0006 first and one modified file.
7. `/tmp/diskette edit PLN-0008 --sprint SPRINT-0003 --position 1`. Expect `list sprint=SPRINT-0003` to show PLN-0006, PLN-0008, PLN-0002, PLN-0003, PLN-0007, PLN-0005, and PLN-0008's file to hold `sprint: SPRINT-0003` and a `rank:` line.
8. `/tmp/diskette edit PLN-0010 --sprint SPRINT-0003`. Expect `grep -c '^rank:' docs/dev/todo/PLN-0010/PLN-0010-ticket-order-history.md` to print 0 and PLN-0010 to list after the five ranked rows.
9. `/tmp/diskette edit PLN-0004 --position 0`. Expect exit 2 and "SPRINT-0002 is closed and its order cannot change". `/tmp/diskette edit PLN-0003 --position=-1`. Expect exit 2 and "position must be zero or more".
10. `/tmp/diskette edit --help | grep position`. Expect the line "0-based place in the ticket's sprint, or in the backlog when it has no sprint".
11. In one terminal run `/tmp/diskette serve --port 7759` in the foreground. In a second terminal: `H=$(curl -s http://127.0.0.1:7759/api/v1/tickets/PLN-0005 | jq -r .hash)`, then `curl -s -X PATCH http://127.0.0.1:7759/api/v1/tickets/PLN-0005 -H 'content-type: application/json' -d "{\"position\":0,\"expected_hash\":\"$H\"}" | jq -r .rank`. Expect a positive integer. Stop the server with Ctrl+C.
12. For the MCP tool, `cd /storage/development/lioneil/diskette && go test ./internal/mcpserver/ -run Position 2>&1 | tail -5`. Expect `ok`.

## Phase 2: The Planning page orders, drags and moves by position (1 point)

Web only, no Go change and no new route. The slice ships and tests on its own once Phase 1 is in the binary.

### Task 2.1: `usePlanningRanks`, the JS twin of the placement

**Files:**
- Create: `web/src/composables/usePlanningRanks.js`
- Test: `web/tests/usePlanningRanks.test.js`

**Interfaces:**
- Produces: `usePlanningRanks()` returning `{ planningRanks }`, with `planningRanks(rows: { code: string, rank?: number | null }[], code: string, position: number) => Record<string, number>`. It is pure. The shape mirrors `useDropPosition.js` (a composable that returns pure functions). JSDoc `@param` and `@returns` restate the Go `planRanks` doc.

The rules are the Go function's, repeated here. `cur` is the index of `code` in `rows`, or -1. `others` is `rows` without `code`. `i` is `position` clamped to 0 through `others.length`. When `cur === i` return `{}`. Walk the rows above `i`; each one with no rank (`rank == null`) gets the previous row's rank plus 1024 (the first gets 1024) and is recorded as changed. `a` is the rank of the row above after that, or 0 when `i === 0`. `b` is the rank of `others[i]` when it has one. With no `b`, `code` gets `a + 1024`. With `b - a >= 2`, `code` gets `a + Math.floor((b - a) / 2)`. Otherwise every row of the new order from the top down to the last ranked row (`code` included) is renumbered 1024, 2048, 3072 and so on, and unranked rows below the last ranked row are left alone. Only tickets whose rank differs from the one they had are returned; when `cur === -1`, `code` is always returned.

- [x] **Step 1: Write the failing test** `web/tests/usePlanningRanks.test.js`, one `it` per case. Rows are `code:rank` in planning order, `-` for no rank:
  - Midpoint: `[A:1024, B:2048, C:3072]`, move C to 1 → `{ C: 1536 }`.
  - Top: `[A:1024, B:2048]`, move B to 0 → `{ B: 512 }`.
  - After the last ranked row: `[A:1024, B:2048, C:3072]`, move A to 2 → `{ A: 4096 }`.
  - Drop among unranked rows ranks the rows above: `[A:-, B:-, C:-, D:-]`, move D to 2 → `{ A: 1024, B: 2048, D: 3072 }`.
  - Mixed, between two ranked rows: `[A:1024, B:2048, C:-, D:-]`, move D to 1 → `{ D: 1536 }`.
  - Mixed, past the unranked rows above it: `[A:1024, B:2048, C:-, D:-, E:-]`, move E to 3 → `{ C: 3072, E: 4096 }` (D stays unranked below E).
  - No room: `[A:1, B:2, C:3]`, move C to 1 → `{ A: 1024, C: 2048, B: 3072 }`.
  - No room with an unranked mover: `[A:1, B:2, C:-]`, move C to 1 → `{ A: 1024, C: 2048, B: 3072 }`.
  - No room, unranked tail untouched: `[A:5, B:6, C:7, D:-, E:-]`, move E to 1 → `{ A: 1024, E: 2048, B: 3072, C: 4096 }`.
  - Same place changes nothing: `[A:1024, B:2048, C:3072]`, move B to 1 → `{}`; `[A:-, B:-]`, move B to 1 → `{}`.
  - A position past the end clamps: `[A:1024, B:2048]`, move A to 99 → `{ A: 3072 }`.
  - Equal ranks order by code and renumber when there is no room: `[A:1024, B:1024, C:2048]`, move C to 1 → `{ B: 3072 }` (A and C keep their ranks and are left out).
  - From another group into a ranked group: `[A:1024, B:2048]`, place X at 1 → `{ X: 1536 }`.
  - Into an empty group: `[]`, place X at 0 → `{ X: 1024 }`.
  - Into an unranked group: `[A:-, B:-]`, place X at 1 → `{ A: 1024, X: 2048 }`.
- [x] **Step 2: Run it, watch it fail**: `cd /storage/development/lioneil/diskette/web && npx vitest run tests/usePlanningRanks.test.js` → FAIL (module not found).
- [x] **Step 3: Minimal implementation** in `usePlanningRanks.js` per this task's rules.
- [x] **Step 4: Run it, watch it pass**: `cd /storage/development/lioneil/diskette/web && npx vitest run tests/usePlanningRanks.test.js` → PASS.
- [x] **Step 5: Commit**: `npx prettier --write src/composables/usePlanningRanks.js tests/usePlanningRanks.test.js`, then `git add -A && git commit -m "feat(web): work out the ranks a drop writes"`.

### Task 2.2: A group lists its rows in planning order

**Files:**
- Modify: `web/src/composables/usePlanningGroups.js`, `web/src/composables/useTicketWrites.js` (only `CARD_KEYS`)
- Test: `web/tests/usePlanningGroups.test.js`, `web/tests/useTicketWrites.test.js`

**Interfaces:**
- Consumes: `useBoard().tickets` (each ticket may have `rank: number`), `columns` (each `{ name, resolved }`).
- Produces: `rowsFor(group)` returns the group's rows in planning order: rows with a `rank` first, by rank ascending then by `byCode` on equal ranks; then rows with no rank in the column's place in `columns`, then the board array's order (the lane), as `inColumnOrder` does today. `CARD_KEYS` gains `'rank'` after `'order'`, so a saved ticket's `rank` replaces the card's, and a saved ticket with no `rank` clears it (`pick` copies `undefined`, `useTicketWrites.js:69`).

- [x] **Step 1: Write the failing tests.** In `usePlanningGroups.test.js`: `lists ranked rows first by rank and then code, then the unranked by column and lane` (a sprint with `rank` values 2048, 1024, 2048 and two unranked in different columns; assert the codes in order); `keeps the old order for a group with no ranks`; `follows a rank changed in the store` (set a card's `rank`, assert the rows reorder); `ranks apply inside each group alone` (a rank in the Backlog does not change a sprint's order); the existing `ignores the code order inside a column` still passes. In `useTicketWrites.test.js`: `a saved ticket's rank replaces the card's rank and an absent rank clears it`.
- [x] **Step 2: Run them, watch them fail**: `npx vitest run tests/usePlanningGroups.test.js tests/useTicketWrites.test.js` → FAIL.
- [x] **Step 3: Minimal implementation.** Replace `inColumnOrder` (`usePlanningGroups.js:44-49`) with a stable sort whose comparator puts a ranked ticket before an unranked one, compares two ranked tickets by `rank` then `byCode`, and compares two unranked tickets by the column's place as today (the sort is stable, so equal columns keep the board array's lane order). `bySprint` and `backlogRows` keep reading it. Update the file's JSDoc sentence about the order ("A group's rows follow their stored planning order, then the board's column order and the order of its lane."). Add `'rank'` to `CARD_KEYS`.
- [x] **Step 4: Run them, watch them pass**: `npx vitest run tests/usePlanningGroups.test.js tests/useTicketWrites.test.js` → PASS.
- [x] **Step 5: Commit**: prettier on the changed files, then `git add -A && git commit -m "feat(web): list a group's rows in planning order"`.

### Task 2.3: An edit can send a position, and shows the ranks at once

**Files:**
- Modify: `web/src/composables/useTicketWrites.js`, `web/src/api/tickets.js` (the `editTicket` comment only)
- Test: `web/tests/useTicketWrites.test.js`

**Interfaces:**
- Consumes: `usePlanningRanks().planningRanks`, `usePlanningGroups().rowsFor(group)` (takes `{ code }`; the Backlog's code is `'backlog'`), `editTicket(code, fields, expectedHash, keepalive)`.
- Produces: `saveEdit(code, fields, hash, said, action)` accepts `fields.position` (a number). `position` goes in the request body (`editTicket` already spreads `fields`) and is never put on a card or the open ticket.

`saveEdit` rules (`useTicketWrites.js:154-169`):

1. The card patch and the open-ticket patch drop `position` as well as `body` (`withoutBody` at line 70 becomes a helper that drops both, for the card patch; the open patch drops `position` only).
2. When `fields.position` is a number, the target group is `fields.sprint` when `fields` has a `sprint` key (the empty string is the Backlog), else the card's own sprint. The ticket is a member of the target when the target is a sprint, or when the target is the Backlog and the card's column is not resolved (`columns` from `useBoard`). For a member, the previewed ranks are `planningRanks(rowsFor({ code: target || 'backlog' }), code, fields.position)`; each entry patches that card's `rank`. For a non-member the ticket's `rank` is previewed as `undefined`.
3. When `fields` changes the sprint and has no `position`, the ticket's `rank` is previewed as `undefined`, since the server clears it.
4. Every card patched this way (the ticket and the neighbors) keeps what `patchCard` returned, and a refusal or a conflict (`catch` at 162-168) puts each one back, as the ticket's own fields are put back today.
5. On success `settle(saved)` replaces the ticket's own fields; the neighbors keep their previewed ranks, which equal the numbers the server wrote.

- [x] **Step 1: Write the failing tests** in `useTicketWrites.test.js` (seed the board and meta columns as `useBacklogMoves.test.js` does at lines 7-45; mock `@/api/tickets.js`):
  - `sends the position in the body and keeps it off the card`: `saveEdit('DEV-0004', { position: 1 }, 'h')` calls `editTicket('DEV-0004', { position: 1 }, 'h')` and the card has no `position` key.
  - `shows the ranks the server will write at once`: a sprint of three ranked cards, `saveEdit(third, { position: 1 }, h)` pending (do not resolve the mock yet): the third card's `rank` is 1536 and no other card changed.
  - `ranks the unranked rows above a drop into an unranked group`: assert the previewed ranks 1024, 2048 and 3072 on the right cards.
  - `puts every previewed rank back on a refusal`: the mock rejects with a 422; every card's `rank` equals its value before.
  - `puts every previewed rank back on a conflict and returns it`: the mock rejects with status 409; the result is `{ conflict }` and ranks are restored.
  - `clears the rank on a sprint change with no position`: `saveEdit(code, { sprint: 'SPRINT-0003' }, h)` previews `rank` as `undefined`.
  - `previews the ticket and the new sprint's ranks for a sprint change with a position`.
  - `clears the rank of a done ticket sent to the Backlog with a position`.
- [x] **Step 2: Run them, watch them fail**: `npx vitest run tests/useTicketWrites.test.js` → FAIL.
- [x] **Step 3: Minimal implementation** per this task's rules. The editTicket comment in `api/tickets.js:18` adds `position` to the fields it may hold.
- [x] **Step 4: Run them, watch them pass**: `npx vitest run tests/useTicketWrites.test.js` → PASS. Then run `npx vitest run tests/usePlanningGroups.test.js`: it passes. Tests in `useBacklogMoves.test.js` and `usePlanningSortable.test.js` that fail here are the ones Task 2.4 and Task 2.5 rewrite.
- [x] **Step 5: Commit**: prettier on the changed files, then `git add -A && git commit -m "feat(web): show the ranks of an edit with a position before it is saved"`.

### Task 2.4: Moves by position in `useBacklogMoves` and the row menu

**Files:**
- Modify: `web/src/composables/useBacklogMoves.js`, `web/src/composables/usePlanningRowMenu.js`
- Test: `web/tests/useBacklogMoves.test.js`, `web/tests/usePlanningRowMenu.test.js`

**Interfaces:**
- Consumes: `saveEdit(code, fields, hash, said, action) => Promise<{ saved } | { conflict } | { error }>`, `rowsFor(group)`, `groupOf(code)`, `groupsInOrder()`.
- Produces: `moveToGroup(code: string, group: object, position?: number | null) => Promise<void>`: one `saveEdit(code, { sprint, position }, hash, said, undo)` when `position` is a number and the move is not a done ticket to the Backlog; otherwise `{ sprint }` alone, as today. The second `move(...)` call and its `dropPosition` argument go.
- Produces: `reorder(code: string, position: number, said?: string) => Promise<void>`: `position` is the 0-based place in the group after the move, clamped to its rows.
- Produces: `toEdge(code, 'top' | 'bottom') => Promise<void>`: position 0, or the last place of the group.
- Produces: `onMoveKey(e: KeyboardEvent) => Promise<void>`.

Rules:

- The per-ticket queue (`queued`, `useBacklogMoves.js:19` and 143-150) wraps `reorder` as well as `moveToGroup`, in one helper `inOrder(code, work)`, and `work` reads the card's hash after the earlier move of that ticket is answered, so two quick Alt+Up presses send the second edit with the first one's hash.
- `reorder`: `rows = rowsFor(groupOf(code))`; the current place is the row's index; when the clamped `position` equals it, send nothing and focus the row. Otherwise `saveEdit(code, { position }, card.hash, said ?? "Moved <code> to position <position + 1> in <name>")` where `<name>` is `nameOf(group)` (`SPRINT-0003` or `the backlog`). On `{ saved }` announce `"<code> moved to position <position + 1> of <rows.length> in <name>"` (for example "DEV-0035 moved to position 2 of 5 in SPRINT-0003", and "... in the backlog"). On `{ conflict }` call `settleConflict(code)`. On `{ error }` announce its message. Focus goes to the row (`focusRow`) after each result, as today.
- `toEdge` keeps its toast: `Moved <code> to the top of <name>` or `... to the bottom of <name>`, passed as `said`. It does nothing when the ticket is already first or last in the group (the whole group, across columns).
- `onMoveKey` (Alt with Up or Down on a row of a writer; ignored for a closed sprint's row as today): `rows = rowsFor(from)`, `at` is the row's index. When the row at `at - 1` (Up) or `at + 1` (Down) exists, `reorder(code, at - 1 or at + 1)` whatever its column. At the first row with Up, move to the end of the previous shown group: `moveToGroup(code, target, rowsFor(target).length)`. At the last row with Down, move to the start of the next shown group: `moveToGroup(code, target, 0)`. A collapsed group is skipped as today. With no such group announce `"<code> is the first ticket"` or `"<code> is the last ticket"` as today. The announcement of a column edge ("... first among ... tickets in ...") is removed.
- `moveToGroup` sends no position for a target group with no rows, and none for a done ticket sent to the Backlog (the server would ignore it). The toasts and announcements of a move between groups are unchanged.
- `usePlanningRowMenu.items`: the disabled and hint rule for Move to the top and Move to the bottom of its group reads the whole group (`rowsFor(from)`) instead of the ticket's column (`usePlanningRowMenu.js:61`, 74-82): "Already first" when the ticket is the group's first row, "Already last" when its last. The labels stay.
- Remove the imports and helpers the change orphans (`useDropPosition`, `lane`, `inColumn`, `columnTitle` where unused).

- [x] **Step 1: Write the failing tests** (replace or rewrite the tests of the removed behavior). In `useBacklogMoves.test.js`:
  - `moveToGroup sends the sprint and the position in one edit`: `moveToGroup('DEV-0007', group('SPRINT-0003'), 1)` calls `editTicket('DEV-0007', { sprint: 'SPRINT-0003', position: 1 }, 'DEV-0007-h')` once and `moveTicket` is never called.
  - `moveToGroup with no position or an empty target sends the sprint alone`.
  - `a done ticket sent to the Backlog sends no position and keeps the Undo toast`.
  - `reorder sends the position in one edit with the card hash and toasts "Moved DEV-0004 to position 2 in SPRINT-0003"`; `announces "DEV-0004 moved to position 2 of 2 in SPRINT-0003"`; for the Backlog `... in the backlog`.
  - `reorder across columns`: an In Progress ticket reordered above a Todo ticket sends the position of that Todo ticket.
  - `reorder to the place it already has sends nothing`.
  - `two quick reorders of one ticket send the second with the hash of the first answer`.
  - `a conflict puts the rank previews back, fetches the ticket and toasts "DEV-0004 changed elsewhere. Its row is up to date; move it again."`.
  - `toEdge top and bottom`: position 0 and `rows.length - 1`, toasts "Moved DEV-0004 to the top of SPRINT-0003" and "Moved DEV-0004 to the bottom of SPRINT-0003", nothing at the edge, across columns.
  - Alt+Up and Alt+Down: `moves one place across a column boundary` (an In Progress row at the bottom of a sprint of Todo rows goes up one place), `moves the first row of a group to the end of the previous shown group` (`position` equals that group's row count), `moves the last row of a group to the start of the next` (`position` 0), `skips a collapsed group`, `announces the first and the last ticket of the page`, `does nothing for a closed sprint's row and for a reader`. The test `announces the edge of a column that is not the edge of the group` is removed.
  - `sends nothing from any path for a reader` keeps passing.
  In `usePlanningRowMenu.test.js`: `disables the top item for the first row of the group whatever its column and the bottom item for the last`, with hints "Already first" and "Already last".
- [x] **Step 2: Run them, watch them fail**: `npx vitest run tests/useBacklogMoves.test.js tests/usePlanningRowMenu.test.js` → FAIL.
- [x] **Step 3: Minimal implementation** per this task's rules, mirroring the existing `send` (conflict, error and focus handling) and `onMoveKey` structure.
- [x] **Step 4: Run them, watch them pass**: `npx vitest run tests/useBacklogMoves.test.js tests/usePlanningRowMenu.test.js` → PASS.
- [x] **Step 5: Commit**: prettier on the changed files, then `git add -A && git commit -m "feat(web): move a row to a place in its group, across columns"`.

### Task 2.5: The drop line goes to every place in a group

**Files:**
- Modify: `web/src/composables/usePlanningSortable.js`
- Test: `web/tests/usePlanningSortable.test.js`

**Interfaces:**
- Consumes: `moveToGroup(code, group, position?)`, `reorder(code, position, said?)`, `rowsFor(group)`, `groupsInOrder()`.
- Produces: `onMove(e)` that reports the target group with `over(e.to.dataset.group)` and returns `true` for every place. `placeFor`, `columnOf`, `placeOf` and the `useBoard` import go.

`drop(e)` (`usePlanningSortable.js:81-99`):

1. Before the row is put back, `position` is the index of `e.item` among `rowsOf(e.to)` (the existing helper at line 11, which leaves out the faded copy and the lifted clone). The faded copy is therefore never counted.
2. The row is put back where Vue rendered it and `end()` runs, as today.
3. In the source list (`e.from === e.to`): compare `position` with the row's current index in `rowsFor(groupOf(code))` and return when they are equal; otherwise `await reorder(code, position)`.
4. Into another list: `group = groupsInOrder().find((g) => g.code === e.to.dataset.group)`; `await moveToGroup(code, group, rowsOf(e.to).length > 1 ? position: null)` (the dragged row is in the list, so more than one row means the target has rows).
5. The JSDoc sentence "The line stays inside the run of rows of the dragged ticket's column" is replaced by "The line goes to any place in a group, whatever the columns of its rows."

- [x] **Step 1: Write the failing tests** (rewrite the `where the drop line may go` block at 127-200 and the drop tests at 285-380):
  - `lets the line go to any row of the target list and reports the target group` (a row of another column, and a row of the same column, both return `true`).
  - `reports the target group for every move`.
  - `leaves the lifted clone out of the rows` (kept, if it still applies).
  - `accepts an empty list`.
  - `a drop in the source list sends the position among the list's rows, leaving the faded copy out of the count` (a list of four rows, the third dragged to the first place: `reorder('DEV-...', 0)`).
  - `a drop across columns in the source list sends the position`.
  - `a drop in the same place sends nothing and still releases the live updates`.
  - `a drop into another group sends the group and the position`.
  - `a drop into an empty group sends no position`.
  - `releases the live updates after the save is answered` and `... when the move fails` keep passing.
  Tests for `onMove` that asserted `false`, `-1` or `1` are deleted.
- [x] **Step 2: Run them, watch them fail**: `npx vitest run tests/usePlanningSortable.test.js` → FAIL.
- [x] **Step 3: Minimal implementation** per this task's rules.
- [x] **Step 4: Run them, watch them pass**: `npx vitest run tests/usePlanningSortable.test.js` → PASS.
- [x] **Step 5: Commit**: prettier on the changed files, then `git add -A && git commit -m "feat(web): let a dragged row go to any place in its group"`.

### Task 2.6: The shortcut row says what the keys do now

**Files:**
- Modify: `web/src/composables/useShortcutTable.js`
- Test: `web/tests/useShortcutTable.test.js`

- [x] **Step 1: Write the failing test.** In `useShortcutTable.test.js:128-134` the label assertion becomes `expect(row.label).toBe('Move the focused ticket within its group')`.
- [x] **Step 2: Run it, watch it fail**: `npx vitest run tests/useShortcutTable.test.js` → FAIL (label mismatch).
- [x] **Step 3: Minimal implementation:** at `useShortcutTable.js:41` the row's `label` becomes `Move the focused ticket within its group`; the keys, `write: true` and the absence of an action stay.
- [x] **Step 4: Run it, watch it pass**: `npx vitest run tests/useShortcutTable.test.js` → PASS.
- [x] **Step 5: Commit**: `git add -A && git commit -m "feat(web): describe the planning move keys as moving within a group"`.

### Task 2.7: The whole check set and the budget

**Files:** none changed unless a check fails.

- [x] **Step 1: Run every web check** in `/storage/development/lioneil/diskette/web`: `npx vitest run`, `npx eslint src tests`, `npm run lint:rules`, `npx stylelint "src/**/*.{css,vue}"`, `npx prettier --check src tests`, `npm run lint`, `npm run build`. Expect every command to exit 0 and the build output to report the initial JavaScript within the 150 KB budget.
- [x] **Step 2: Fix anything that fails** in the file the failure names, then run the failed command and `npx vitest run` again.
- [x] **Step 3: Run the Go checks** in `/storage/development/lioneil/diskette`: `go test ./...` and `go vet ./...`, both exit 0.
- [x] **Step 4: Commit** only when a fix was needed, with a Conventional Commits subject that names the fix, such as `git add -A && git commit -m "fix(web): satisfy the lint rules"`.

### Task 2.8: Show where a moved row goes (added in review)

Requested during Review: a row sent to the top or bottom of its group could leave the screen with no sign of where it went.

**Files:**
- Create: `web/src/composables/usePlanningMotion.js`, `web/tests/usePlanningMotion.test.js`
- Modify: `web/src/composables/useBacklogMoves.js`, `web/src/composables/usePlanningRowMenu.js`, `web/src/components/planning/PlanningRow.vue`, `web/tests/useBacklogMoves.test.js`

- [x] **Step 1: Write the failing tests.** The motion composable animates a row whose box moved and leaves one that did not, scrolls the moved row into view with smooth behaviour and adds `dk-planning-arrived`; under reduced motion it animates nothing, scrolls with `auto` and still adds the class. `useBacklogMoves`: Move to the top, Alt+Up and Move to sprint run the motion; a drag's reorder, a drag into another group and a refused move's rollback do not.
- [x] **Step 2: Run them, watch them fail**: `npx vitest run tests/usePlanningMotion.test.js tests/useBacklogMoves.test.js` → FAIL.
- [x] **Step 3: Implement** the FLIP slide over `--dur-slow`, the scroll and the tint; `reorder` and `moveToGroup` take `{ animate }`, set by `toEdge`, `onMoveKey` and the row menu's Move to sprint.
- [x] **Step 4: Run them, watch them pass**, then the whole check set: `npx vitest run` → 60 files, 561 tests pass; eslint, stylelint, prettier, `lint:rules` and the build are clean.
- [x] **Step 5: Commit**: `feat(web): show where a moved row goes on the Planning page`. The user tried it on the scratch board and approved it.

### Testing

- [x] **Unit** · `web/tests/usePlanningRanks.test.js` (the cases of Task 2.1), `usePlanningGroups.test.js` (mixed ranked and unranked order), `useTicketWrites.test.js` (position off the card, previews, restores, rank cleared), `useBacklogMoves.test.js` (position moves, Alt keys across columns and groups, toasts and announcements), `usePlanningSortable.test.js` (the line goes anywhere, the dropped position), `usePlanningRowMenu.test.js`, `useShortcutTable.test.js`.
- [x] **Feature** · N/A: no component test library; the drag, the keys and the menu are exercised in this phase's Manual.
- [x] **Verification** · Spec VP-1, VP-2, VP-3 and VP-4, and VP-5 for the browser drop and conflict, tick only after their Verified when holds (use the `verification` skill). *Verified 2026-11-02: Manual steps 1 to 12 driven in headless Chromium on /tmp/planning-moves-rank at 1440x900, one drag repeated at 390x844; the PLN-0003 drag stayed below PLN-0007 after a reload with no `order:` line changed.*

##### Manual *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*
1. Build and prepare: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`, then `rm -rf /tmp/planning-moves-rank && cp -a /tmp/planning-moves /tmp/planning-moves-rank && cd /tmp/planning-moves-rank && git add -A && git -c user.name=scratch -c user.email=scratch@localhost commit -qm seed`, then `/tmp/diskette serve --port 7759` in the foreground in that folder.
2. Open http://127.0.0.1:7759/board and note each lane's tickets in order.
3. Open http://127.0.0.1:7759/planning. Expect SPRINT-0003 to list PLN-0002, PLN-0007, PLN-0005, PLN-0006 (Todo) and PLN-0003 (In Progress) last, and the Backlog to list PLN-0008, PLN-0010, PLN-0009, PLN-0011. This is a group with no ranks, by column then lane (VP-3).
4. Drag PLN-0003 up until the drop line is directly below PLN-0007 and release. Expect the line to follow the pointer through every place, a toast "Moved PLN-0003 to position 3 in SPRINT-0003" and the live region to read "PLN-0003 moved to position 3 of 5 in SPRINT-0003".
5. Reload. Expect PLN-0002, PLN-0007, PLN-0003, PLN-0005, PLN-0006. In a terminal in the scratch copy: `git status --short`. Expect PLN-0002, PLN-0007 and PLN-0003 modified, and `git diff | grep '^[-+]order'` prints nothing. Reopen http://127.0.0.1:7759/board. Expect every lane as noted in step 2. Commit with `git add -A && git -c user.name=scratch -c user.email=scratch@localhost commit -qm drop`.
6. Drag PLN-0003 up between PLN-0002 and PLN-0007. Expect `git status --short` to list exactly one file after the drop and a reload (VP-5), PLN-0002 and PLN-0007 not among them. Commit again.
7. Focus the PLN-0003 row (Tab to the list, arrows to the row) and press Alt+ArrowUp. Expect it above PLN-0002, announced "PLN-0003 moved to position 1 of 5 in SPRINT-0003" (VP-4). 
8. Open the ⋯ menu of PLN-0006 and choose "Move to the top of its group". Expect a toast "Moved PLN-0006 to the top of SPRINT-0003" and focus on its row.
9. Drag PLN-0010 from the Backlog to between the first and second rows of SPRINT-0003. Reload. Expect it at position 2 of SPRINT-0003 (VP-2).
10. Open the ⋯ menu of PLN-0009, choose Move to sprint, then SPRINT-0003. Expect it after the ranked rows, and `grep -c '^rank:' docs/dev/todo/PLN-0009/PLN-0009-ticket-gift-wrap-option.md` to print 0.
11. Start dragging PLN-0005 and hold the mouse button. In a second terminal run `/tmp/diskette edit PLN-0005 --title "Coupon field v2"`, then drop the row anywhere else in SPRINT-0003. Expect the rows to return to where they were and the toast "PLN-0005 changed elsewhere. Its row is up to date; move it again." (VP-5).
12. Cleanup: stop the server with Ctrl+C, then `rm -rf /tmp/planning-moves-rank`.

## User Testing Guide

*Rehearsed 2026-11-02: driven end to end, 1 step corrected.*
*Needs you: Setup step 3 (the server in the foreground and a second terminal) and a browser window to drag and press keys in.*

### Setup
1. Build the binary: `cd /storage/development/lioneil/diskette/web && npm run build && cd .. && go build -o /tmp/diskette ./cmd/diskette`. Re-run it after any code change.
2. Make a scratch copy of the test folder and commit it, so `git status` shows each change: `rm -rf /tmp/planning-moves-rank && cp -a /tmp/planning-moves /tmp/planning-moves-rank && cd /tmp/planning-moves-rank && git add -A && git -c user.name=scratch -c user.email=scratch@localhost commit -qm seed`.
3. In a terminal in `/tmp/planning-moves-rank`, run `/tmp/diskette serve --port 7759` in the foreground. Leave it running; stop it with Ctrl+C at the end. Open a second terminal in the same folder for the commands below.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-6)*
1. In the second terminal run `/tmp/diskette list sprint=SPRINT-0003`. Expect PLN-0002, PLN-0007, PLN-0005, PLN-0006 (Todo) then PLN-0003 (In Progress).
2. Open http://127.0.0.1:7759/board and note the order of each lane. Then open http://127.0.0.1:7759/planning. Expect SPRINT-0003 in the order of step 1 and the Backlog as PLN-0008, PLN-0010, PLN-0009, PLN-0011 (VP-3).
3. Drag the In Progress row PLN-0003 from the bottom of SPRINT-0003 up to just below the Todo row PLN-0007. Expect the drop line to follow the pointer to that place, and the row to stay there after you release (VP-1).
4. Reload the page. Expect PLN-0002, PLN-0007, PLN-0003, PLN-0005, PLN-0006. Run `/tmp/diskette list sprint=SPRINT-0003`. Expect the same order. Run `git status --short`. Expect three modified ticket files (PLN-0002, PLN-0007, PLN-0003), and `git diff | grep '^[-+]order'` to print nothing. Open the board again. Expect every lane as in step 2. Run `git add -A && git -c user.name=scratch -c user.email=scratch@localhost commit -qm drop`.
5. Drag PLN-0003 up to between PLN-0002 and PLN-0007, reload, and run `git status --short`. Expect exactly one modified file, PLN-0003's, with only `rank:` and `updated:` lines changed in `git diff` (VP-1, VP-5). Commit it.
6. Press Tab until the first row of SPRINT-0003, PLN-0002, has focus, then ArrowDown once to reach PLN-0003 (clicking a row opens the ticket drawer and moves focus into it, so use the keyboard here). Press Alt+Up. Expect it above PLN-0002, a toast "Moved PLN-0003 to position 1 in SPRINT-0003" and the announcement "PLN-0003 moved to position 1 of 5 in SPRINT-0003" (VP-4).
7. Open the ⋯ menu of PLN-0006 and choose "Move to the top of its group". Expect PLN-0006 first and the toast "Moved PLN-0006 to the top of SPRINT-0003". Open the menu of PLN-0003 and choose "Move to the bottom of its group". Expect PLN-0003 last (VP-4).
8. Drag PLN-0010 from the Backlog to between the first and second rows of SPRINT-0003. Reload. Expect it at that place (VP-2).
9. Open the ⋯ menu of PLN-0009, choose Move to sprint, then SPRINT-0003. Expect it after the ranked rows. Run `grep -c '^rank:' docs/dev/todo/PLN-0009/PLN-0009-ticket-gift-wrap-option.md`. Expect 0 (VP-2).
10. Press and hold the mouse on PLN-0005 to start a drag. In the second terminal run `/tmp/diskette edit PLN-0005 --title "Coupon field v2"`. Drop the row somewhere else in SPRINT-0003. Expect the rows to go back and the toast "PLN-0005 changed elsewhere. Its row is up to date; move it again." (VP-5).
11. In the second terminal run `/tmp/diskette edit PLN-0007 --position 0`, then `/tmp/diskette list sprint=SPRINT-0003`. Expect PLN-0007 first, and the page to show the same order without a reload (VP-6).
12. Run `/tmp/diskette edit PLN-0011 --sprint SPRINT-0003 --position 2`. Expect PLN-0011 third in `list sprint=SPRINT-0003` and on the page (VP-6).
13. Run `H=$(curl -s http://127.0.0.1:7759/api/v1/tickets/PLN-0005 | jq -r .hash)` and then `curl -s -X PATCH http://127.0.0.1:7759/api/v1/tickets/PLN-0005 -H 'content-type: application/json' -d "{\"position\":0,\"expected_hash\":\"$H\"}" | jq -r .code`. Expect `PLN-0005`, and PLN-0005 first in `/tmp/diskette list sprint=SPRINT-0003` (VP-6). The MCP `ticket_update` tool is covered by `go test ./internal/mcpserver/`.

### Cleanup
1. Stop the server with Ctrl+C.
2. `rm -rf /tmp/planning-moves-rank`
