# Move an epic through the columns as its tickets move

**Goal:** an epic's column follows its tickets through every write (CLI, MCP, API, board), a manual move of an epic with tickets is refused with its reason, `workflow.started` names the columns that mean work is under way, and the board shows the rule in its status menu, card drag and Alt+arrows and moves the epic card with the ticket that moves it.

**Architecture:** `Service.mutate` snapshots each ticket's column, parent and type before a write and diffs the index after it; the epics named by a changed ticket, before or after, are moved to the column `epicColumn` gives, through the same locked `move` body `Move` runs. `Move` refuses an epic with tickets before anything is written. The web board reads a `started` flag on the meta columns and applies the same rule in `useEpicProgress.columnOf`, which the status menu, the lane drag, the card keys and the optimistic move write share.

**Tech stack:** Go (domain, config, `go test`), Vue 3 with `<script setup>`, SortableJS 1.15.7, Vitest with happy-dom, ESLint with the repo's local rules, Stylelint, Prettier, cspell and `vue-tsc`.

## Global constraints

- The spec is `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0148/DEV-0148-spec-move-an-epic-through-the-columns-as-its-tickets-move.md`; its AC-N and VP-N items are the acceptance bar.
- Work on the branch `feature/DEV-0148-epic-follows-tickets` in `/storage/development/lioneil/diskette`; no worktree.
- Coding standards: read `docs/wiki/coding/README.md`, then `docs/wiki/coding/javascript/` and `docs/wiki/coding/vue/` before writing web code.
- No process vocabulary in source, tests or commit messages: no ticket codes, "AC", "Phase", "Task", "spec" or `docs/dev/` paths. Commit subjects are Conventional Commits, subject only, with no trailer and no attribution of any kind (no `Co-Authored-By`, no `Generated with`, no session URL).
- No em dash or en dash anywhere, comments and commit messages included.
- Exact strings: the refusal message is `<code> follows its tickets` and its hint `move its tickets instead`; the board's hint, toast and announcement read `Follows its tickets`, `<code> follows its tickets` and `<epic code> moved to <column title>`; the config errors read `config.yml workflow.started: <name> is not a column` and `config.yml workflow.started: <name> is resolved`.
- No `diskette check` or `diskette doctor` rule is added for an epic out of line.
- Never add a class, a lint suppression or a rule exception only to make lint pass; use the primitive's prop or fix the markup. No new class or component is needed.
- When a shared default or signature changes, update every caller that spelled out the old value and check every caller that relied on it.
- A claim about a library's behaviour is proven by running it with the version the repo pins.
- Servers run in the foreground and are stopped before an agent finishes; none is left running.
- UI states to check in a real browser before hand-off: hover, focus, an open menu, the dark theme and 390 px. happy-dom lays nothing out.
- The approved visible changes are the disabled lanes with "Follows its tickets" in the drawer's status menu, the toast and the kept lane on a refused drag, the announcement on Alt+arrows, and the epic card moving with its ticket; any other visible difference is a regression.
- Commands, from `/storage/development/lioneil/diskette`: `go test ./...`, `go vet ./...`; from `web/`: `npx vitest run <file>`, `npm test`, `npm run lint`.

## Code grounding

- Modify: `internal/config/config.go`: `Workflow` (about line 34) gains `Started`; new `StartedColumns` and `IsStarted` beside `IsResolved` (about line 71); `Validate` (about line 191) checks `started`; `Init` (about line 229) writes it.
  - Reuse: `IsResolved` and `IsHidden` (`slices.Contains` over the workflow lists) for `IsStarted`; the `resolved` and `hidden` loop in `Validate` with `bad(field, message)` for the check.
  - Shared defaults: no default changes for an existing config, which is never written back: `Init` is the only writer (`encode(c)` in `Init`). `config.Init` is also what `setup(t)` in `internal/domain/domain_test.go` calls, so every domain test gets `started: [in-progress, review]`.
  - Tests: `internal/config/config_test.go`; core.
  - Layers: config only. The CLI, MCP and API read it through the domain.
- Create: `internal/domain/epics.go`: the rule (`epicColumn`, `childColumns`), the snapshot and the follow pass.
  - Reuse: the listing `s.ix.List(index.Query{All: true})` that `Remove` in `internal/domain/move.go` uses; `store.CodeLess` for a stable order, as `reconcile` in `internal/domain/sprints.go` sorts codes; `s.Warn` for a relocation that fails, as `rewriteLinks` in `internal/domain/service.go` reports a link it could not rewrite.
  - Tests: `internal/domain/domain_test.go`; core.
- Modify: `internal/domain/service.go`: `mutate` (about line 61) takes a snapshot after its first refresh and runs the follow pass after `fn` and the second refresh, before `reconcile`.
  - Shared defaults: every write goes through `mutate`; no signature changes.
- Modify: `internal/domain/move.go`: `Move` (about line 19) splits into `Move` (the lock, `checkColumn`, the refusal, then `move`) and `move(code, column string, pos *int) error` (today's body inside `mutate`, unchanged).
  - Reuse: `Archive` (`Move(code, "archived", nil)`) keeps calling `Move`, and `archived` is hidden, so the refusal passes it.
  - Tests: `internal/domain/domain_test.go`, `internal/mcpserver/server_test.go`, `internal/httpserver/writes_test.go`; core.
  - Layers: the domain changes. `moveCmd` in `internal/cli/move.go`, `ticketMove` in `internal/mcpserver/tools.go` and the move route `POST /api/v1/tickets/{code}/move` (`Server.move` in `internal/httpserver/writes.go`) call `Service.Move` and need no code change; the error envelope and the CLI's `error:` and `hint:` lines already print the message and the hint.
- Modify: `internal/cli/move.go`: `moveCmd` gains a `Long` text.
- Modify: `internal/api/api.go`: `Column` (about line 138) gains `Started bool` with `json:"started"`.
- Modify: `internal/httpserver/api.go`: `meta` (about line 19) sets `Started: cfg.IsStarted(name)`.
  - Tests: `TestMetaDescribesTheProject` in `internal/httpserver/server_test.go`; peripheral.
- Modify: `web/src/api/meta.js`: the `Column` typedef gains `@property {boolean} started - Whether a ticket in the column counts as work under way.`
- Modify: `web/src/composables/useBoard.js`: a `startedColumns` computed and `isStarted(name)`, beside `resolvedColumns` and `isResolved`; returned, with the JSDoc `@returns` naming it.
  - Composable state: module level, as `resolvedColumns` is.
  - Tests: `web/tests/useBoard.test.js`; core.
- Modify: `web/src/composables/useEpicProgress.js`: gains `columnOf(code)`, the rule.
  - Reuse: `progressOf(code).tickets` already gives an epic's tickets with the hidden columns left out; `columns`, `isResolved` and the new `isStarted` from `useBoard`.
  - Events and docs: the JSDoc `@returns` names `columnOf`.
  - Tests: `web/tests/useEpicProgress.test.js`; core.
- Modify: `web/src/composables/useFieldMenus.js`: `laneItems(columns, current, follows = null)` disables every lane except `follows` with the hint `Follows its tickets`.
  - Reuse: the `disabled` and `hint` item fields `DropMenu.vue` renders as the row's tooltip and accessible description, as `useTicketActions.js` sets them with `EPIC_DELETE_HINT`; `useStepSelect.js` already skips a disabled row when the arrows step the value.
  - Shared defaults: the callers are `TicketStatus.vue` (gains the third argument) and `useNewTicketModal.js` line 119 (`laneItems(columns.value, column.value)`, unchanged, no third argument).
  - Tests: `web/tests/useFieldMenus.test.js`; peripheral.
- Modify: `web/src/components/ticket/TicketStatus.vue`: passes `columnOf(ticket.code)` from `useEpicProgress` as `laneItems`' third argument.
  - Tier and composition: unchanged, a molecule over `FieldChip`.
  - Classes: none added.
  - Tests: `web/tests/TicketStatus.test.js`; peripheral.
- Modify: `web/src/composables/useLaneSortable.js`: an `onMove` option keeps an epic card in the lanes `columnOf` allows and toasts once per drag; `onStart` resets the once flag and holds the live reloads.
  - Reuse: `useToast().toast(message, 'info')`, as `drop` toasts "Switch to Planning order to reorder".
  - Tests: `web/tests/useLaneSortable.test.js`; peripheral.
- Modify: `web/src/composables/useCardMoveKeys.js`: `moveAcross` refuses a lane `columnOf` does not allow and announces the reason.
  - Reuse: `announce` from `useAnnounce`, as `moveWithin` announces "Switch to Planning order to reorder".
  - Tests: `web/tests/useCardMoveKeys.test.js`; peripheral.
- Modify: `web/src/composables/useTicketWrites.js`: `move` (about line 246) patches the moved ticket's epic to the column `columnOf` gives, announces it once the server accepts, and puts it back when the server refuses.
  - Reuse: `patchCard` (about line 104), which returns the fields it replaced; the `resolved` patch and its restore in the same function; `announce` from `useAnnounce`; `columnTitle` and `isHidden` from `useBoard`.
  - Tests: `web/tests/useTicketWrites.test.js`; core (the board's optimistic state and its rollback).
  - Layers: web only; the server makes the same move in the same write.
- Icons, Storage, Props: no icon, no browser storage key and no prop factory is involved.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-21 | VP-2, VP-5 | Task 2 and Task 8, `internal/domain/domain_test.go`, `web/tests/useTicketWrites.test.js` |
| US-2 | AC-1, AC-2, AC-3, AC-4, AC-16 | VP-1, VP-4 | Task 1 and Task 4, `internal/config/config_test.go`, `internal/httpserver/server_test.go` |
| US-3 | AC-11, AC-12, AC-13, AC-14, AC-15, AC-24, AC-26 | VP-3 | Task 3, `internal/domain/domain_test.go`, `internal/mcpserver/server_test.go`, `internal/httpserver/writes_test.go` |
| US-4 | AC-16, AC-17, AC-18, AC-19, AC-20, AC-21, AC-22, AC-23, AC-27 | VP-4, VP-5 | Task 5, Task 6, Task 7 and Task 8, `web/tests/useEpicProgress.test.js`, `web/tests/TicketStatus.test.js`, `web/tests/useLaneSortable.test.js`, `web/tests/useCardMoveKeys.test.js`, `web/tests/useTicketWrites.test.js` |

## Phase 1: The rule on the server

The config key, the follow pass, the refusal and the meta flag. It ships on its own: the CLI, MCP and the API follow the rule, and the board already toasts a refused move with the server's message.

### Task 1: `workflow.started`

**Kind:** core (a config rule every command reads)
**Breaking cases:** a board whose columns are `todo, doing, done, archived` must give no started column by default (targets an off-by-one that counts the second column); `started: [done]` must fail as resolved (targets a check that only looks for unknown names)

**Files:**

- Modify: `internal/config/config.go`
- Test: `internal/config/config_test.go`

**Interfaces:**

- Consumes: `func (c *Config) HasColumn(name string) bool`, `func (c *Config) IsResolved(name string) bool`, `bad(field, message string) error` inside `Validate`.
- Produces: `Workflow.Started []string` with the tag `yaml:"started,omitempty"`, placed after `Columns`; `func (c *Config) StartedColumns() []string`; `func (c *Config) IsStarted(name string) bool`.

- [ ] **Step 1: Write the tests.** In `internal/config/config_test.go`:
  - `TestStartedDefaultsToTheColumnsBetweenTheSecondAndTheFirstResolved`: a `Config` with columns `backlog, todo, in-progress, review, done, archived`, resolved `done, archived` and no `Started` gives `StartedColumns()` equal to `[]string{"in-progress", "review"}`, `IsStarted("review")` true and `IsStarted("todo")` false; columns `todo, doing, done, archived` with resolved `done, archived` give an empty `StartedColumns()`; a set `Started: []string{"review"}` gives `[]string{"review"}` and `IsStarted("in-progress")` false.
  - `TestValidateRejectsABadStartedColumn`: built as `TestValidateRejectsUnsafeColumnsAndRoots` builds its config, with columns `backlog, in-progress, done, archived` and resolved `done, archived`; `Started: []string{"shipped"}` fails with `fail.Validation` and the message `config.yml workflow.started: shipped is not a column`; `Started: []string{"done"}` fails with `config.yml workflow.started: done is resolved`; `Started: []string{"in-progress"}` passes.
  - `TestInitWritesTheStartedColumns`: `Init(t.TempDir(), "ABC", "")`, then `Load` of that folder gives `Workflow.Started` equal to `[]string{"in-progress", "review"}`.
- [ ] **Step 2: Run them, watch them fail.** `go test ./internal/config -run 'Started' -v`: the build fails on the missing `StartedColumns` first; add a stub `StartedColumns` returning nil and an `IsStarted` returning false, run again, and see the default assertion fail.
- [ ] **Step 3: Implement.** `StartedColumns` returns `Workflow.Started` when it is not nil; otherwise it walks `Workflow.Columns` in order, stops at the first resolved column, and keeps the columns from index 2 on:

    ```go
    func (c *Config) StartedColumns() []string {
        if c.Workflow.Started != nil {
            return c.Workflow.Started
        }
        var started []string
        for i, name := range c.Workflow.Columns {
            if c.IsResolved(name) {
                break
            }
            if i >= 2 {
                started = append(started, name)
            }
        }
        return started
    }
    ```

  `IsStarted` is `slices.Contains(c.StartedColumns(), name)`. In `Validate`, after the `resolved` and `hidden` loop, each entry of `Workflow.Started` fails with `bad("workflow.started", name+" is not a column")` when `HasColumn` refuses it, then with `bad("workflow.started", name+" is resolved")` when `IsResolved` accepts it. `Init` sets `Started: []string{"in-progress", "review"}`.
- [ ] **Step 4: Run them, watch them pass.** `go test ./internal/config/... -v` passes, and `go test ./...` passes.
- [ ] **Step 5: Commit.** `feat(config): add workflow.started, the columns that mean work is under way`

### Task 2: The rule and the follow pass

**Kind:** core (the domain rule every write goes through)
**Breaking cases:** an epic with one ticket in `done` and one in `backlog` must go to `in-progress` (targets a rule that looks only at started columns); moving a ticket from epic E to epic F with `Update` must move both epics (targets a diff that reads only the parent after the write)

**Files:**

- Create: `internal/domain/epics.go`
- Modify: `internal/domain/service.go` (`mutate`, about line 61)
- Modify: `internal/domain/move.go` (`Move`, about line 19)
- Test: `internal/domain/domain_test.go`

**Interfaces:**

- Consumes: `func (c *Config) StartedColumns() []string`, `func (c *Config) IsStarted(name string) bool`, `func (c *Config) IsResolved(name string) bool`, `func (c *Config) IsHidden(name string) bool`; `func (ix *Index) List(q index.Query) ([]api.Ticket, error)` reached as `s.ix.List`; `func (ix *Index) Refresh() (index.Changes, error)`; `store.CodeLess(a, b string) bool`; `s.Warn func(message string)`; `api.Ticket` fields `Code`, `Column`, `Parent`, `Type`.
- Produces:
  - `func epicColumn(cfg *config.Config, columns []string) (string, bool)`: the column an epic's tickets give, false when `columns` is empty.
  - `func childColumns(cfg *config.Config, list []api.Ticket, epic string) []string`: the columns of the tickets in `list` whose `Parent` is `epic`, leaving out the hidden columns.
  - `type ticketState struct{ column, parent, typ string }`, `func (s *Service) snapshot() (map[string]ticketState, error)` and `func (s *Service) follow(before map[string]ticketState) error`.
  - `func (s *Service) move(code, column string, pos *int) error`: today's body of `Move` inside `mutate`, moved as it is.

- [ ] **Step 1: Write the tests.** In `internal/domain/domain_test.go`, with `setup(t)` (project key `ABC`, the columns `config.Init` writes):
  - `TestEpicColumnFollowsTheRule`, a table over `epicColumn(s.Config(), columns)`: `[]` gives `"", false`; `backlog, todo` gives `backlog`; `todo, in-progress` gives `in-progress`; `backlog, done` gives `in-progress`; `review` gives `in-progress`; `done, done` gives `done`. With a config whose columns are `todo, doing, done, archived` and resolved `done, archived` (no started column): `todo, done` gives `todo`, and `done` gives `done`.
  - `TestAnEpicFollowsItsTicketsThroughEveryWrite`: create epic E (`NewTicket{Title: "Checkout", Type: "epic"}`), then check `s.Get(E).Column` after each write: child A (`Parent: E`) gives `backlog`; child B (`Parent: E, Column: "todo"`) gives `backlog`; `Move(A, "in-progress", nil)` gives `in-progress`; `Move(A, "done", nil)` and `Move(B, "done", nil)` give `done`, with E's `Resolved` set and its `Path` under `docs/dev/done/`; child C (`Parent: E`) gives `in-progress`; create epic F, then `Update(C, Edit{Parent: &F})` moves E back to `done` and leaves F in `backlog`; child D (`Parent: E`) gives `in-progress`, and `Archive(D)` gives `done`; `Update(B, Edit{Parent: &empty})` and `Update(A, Edit{Parent: &empty})` leave E in `done` with no tickets; child G (`Parent: F, Column: "review"`) moves F to `in-progress`, and `Remove(G)` moves F back to `backlog`.
  - `TestAnArchivedEpicKeepsItsColumn`: epic E with child A; `Archive(E)`; `Move(A, "done", nil)` leaves E in `archived`.
  - `TestAnEpicThatCannotMoveIsReportedAndTheTicketStillMoves`: epic E with child A in `backlog`; create the folder `docs/dev/in-progress/<E>` by hand with `os.MkdirAll`; collect `s.Warn` messages; `Move(A, "in-progress", nil)` returns no error, A is in `in-progress`, E is still in `backlog`, and one warning contains E's code and `in-progress`.
- [ ] **Step 2: Run them, watch them fail.** `go test ./internal/domain -run 'EpicColumn|AnEpic|ArchivedEpic' -v`: with a stub `epicColumn` returning `"", false` and no follow pass, `TestEpicColumnFollowsTheRule` fails on its second row and `TestAnEpicFollowsItsTicketsThroughEveryWrite` fails at the first `in-progress` check.
- [ ] **Step 3: Implement.**
  - `epicColumn` in `internal/domain/epics.go`, with "first" meaning first in `Workflow.Columns` order:

    ```go
    func epicColumn(cfg *config.Config, columns []string) (string, bool) {
        if len(columns) == 0 {
            return "", false
        }
        resolved, underWay := true, false
        for _, c := range columns {
            resolved = resolved && cfg.IsResolved(c)
            underWay = underWay || cfg.IsResolved(c) || cfg.IsStarted(c)
        }
        first := func(match func(string) bool) string {
            for _, c := range cfg.Workflow.Columns {
                if match(c) {
                    return c
                }
            }
            return ""
        }
        switch started := first(cfg.IsStarted); {
        case resolved:
            return first(cfg.IsResolved), true
        case underWay && started != "":
            return started, true
        }
        return cfg.Workflow.Columns[0], true
    }
    ```

  - `snapshot` lists `index.Query{All: true}` into a map of code to `ticketState{t.Column, t.Parent, t.Type}`.
  - `follow(before)` lists again into `after`, then collects the epics to follow: for each code in `before` whose state differs from `after`, or is missing from `after`, the `parent` of both states (when not empty); for each code only in `after`, its `parent`; and a code whose `after` state has `typ == "epic"` and a `column` different from `before`. For each collected code in `store.CodeLess` order whose `after` state exists, has `typ == "epic"` and a visible column, it calls `epicColumn(s.cfg, childColumns(s.cfg, list, code))`; when that gives a column other than the epic's, it calls `s.move(code, target, nil)`. An error from `move` goes to `s.Warn(fmt.Sprintf("%s was not moved to %s: %v", code, target, err))` and the pass goes on. When any epic moved, it refreshes the index once more.
  - `mutate`: after `checkActiveWritable`, `before, err := s.snapshot()`; after `fn` and the refresh, `s.follow(before)`, then `s.reconcile()`.
  - `Move` becomes `s.mutate(func() error { return s.move(code, column, pos) })`, with today's body in `move`; the refusal joins it in the next task.
- [ ] **Step 4: Run them, watch them pass.** `go test ./internal/domain/... -v` passes, then `go test ./...` and `go vet ./...`.
- [ ] **Step 5: Commit.** `feat: move an epic to the column its tickets give whenever one of them changes`

### Task 3: The refusal

**Kind:** core (a write rule every client goes through)
**Breaking cases:** `Move(E, "nowhere", nil)` on an epic with tickets must give the unknown column error, not the refusal (targets a refusal checked before `checkColumn`); an epic restored from `archived` to `todo` must end in the column its tickets give, `done` when they are all done (targets a follow pass that skips the epic itself)

**Files:**

- Modify: `internal/domain/move.go` (`Move`)
- Modify: `internal/cli/move.go` (`moveCmd`)
- Test: `internal/domain/domain_test.go`, `internal/mcpserver/server_test.go`, `internal/httpserver/writes_test.go`

**Interfaces:**

- Consumes: `func epicColumn(cfg *config.Config, columns []string) (string, bool)`; `func childColumns(cfg *config.Config, list []api.Ticket, epic string) []string`; `func (s *Service) checkColumn(value string) error`; `func (s *Service) move(code, column string, pos *int) error`; `fail.New(kind fail.Kind, message, hint string) *fail.Error`.
- Produces: `func (s *Service) follows(code, column string) error`, nil unless the move is refused.

- [ ] **Step 1: Write the tests.**
  - `TestMovingAnEpicWithTicketsIsRefused` in `internal/domain/domain_test.go`: epic E (`ABC-0001`) with child A in `backlog`. `Move(E, "todo", nil)` returns `fail.Validation` with `Message == "ABC-0001 follows its tickets"` and `Hint == "move its tickets instead"`, and E's hash is unchanged. `Move(E, "nowhere", nil)` returns the unknown column error from `checkColumn`. `Move(E, "backlog", &zero)` returns no error. Move A to `done`: E follows to `done`. Rename E's folder by hand from `docs/dev/done/ABC-0001` to `docs/dev/todo/ABC-0001` and `s.Refresh()`: `Move(E, "review", nil)` is refused, and `Move(E, "done", nil)` succeeds. `Archive(E)` succeeds; `Move(E, "todo", nil)` succeeds and leaves E in `done`. An epic G with no tickets moves to `review`.
  - `TestTicketMoveRefusesAnEpicWithTickets` in `internal/mcpserver/server_test.go`, set up as `TestTicketMovePlacesATicketAmongTheColumn`: `ticket_create` an epic (`"type": "epic"`) and a child (`"parent": "ABC-0001"`), then `ticket_move` `ABC-0001` to `todo` gives `isError` true, with the result naming `ABC-0001 follows its tickets`.
  - `TestTheMoveRouteRefusesAnEpicWithTickets` in `internal/httpserver/writes_test.go`, set up as `TestAPositionAnswers422WhenInvalid`: `svc.Create` an epic and a child, then `POST /api/v1/tickets/ABC-0001/move` with `{"column":"todo"}` answers 422 with the body `{"error":{"code":"validation","message":"ABC-0001 follows its tickets","hint":"move its tickets instead"}}` and a newline.
- [ ] **Step 2: Run them, watch them fail.** `go test ./internal/domain ./internal/mcpserver ./internal/httpserver -run 'Refuse' -v`: each fails because the move succeeds.
- [ ] **Step 3: Implement.** `follows` reads the indexed ticket with `s.Get(code)` and returns nil when its `Type` is not `epic`, its `Column` equals `column`, or either column is hidden; otherwise it lists `index.Query{All: true}`, and when `epicColumn(s.cfg, childColumns(s.cfg, list, code))` gives a column other than `column`, it returns `fail.New(fail.Validation, code+" follows its tickets", "move its tickets instead")`. `Move` runs, inside `mutate`, `s.checkColumn(column)`, then `s.follows(code, column)`, then `s.move(code, column, pos)`. The restore from `archived` needs nothing more: the follow pass collects an epic whose own column changed. `moveCmd` gains this `Long`:

    ```
    Moves a ticket to a column, optionally to a place among its tickets.

    An epic with tickets follows them through the columns: it stays in the first column until one is under way, moves to the first started column while work goes on, and to the first resolved column once every ticket is resolved. Moving it to another column is refused; reordering it in its column, moving it to the column its tickets give, and archiving it with diskette delete still work.
    ```

- [ ] **Step 4: Run them, watch them pass.** The same command passes, then `go test ./...` and `go vet ./...`; `go run ./cmd/diskette move --help` prints the `Long` text.
- [ ] **Step 5: Commit.** `feat: refuse to move an epic that follows its tickets`

### Task 4: The started flag in the meta

**Kind:** peripheral (one field on an existing response)
**Breaking cases:** `todo` must read `started: false` (targets a flag set for every column before the resolved one)

**Files:**

- Modify: `internal/api/api.go` (`Column`), `internal/httpserver/api.go` (`meta`), `web/src/api/meta.js` (the `Column` typedef)
- Test: `internal/httpserver/server_test.go` (`TestMetaDescribesTheProject`)

**Interfaces:**

- Consumes: `func (c *Config) IsStarted(name string) bool`.
- Produces: `api.Column{Name, Resolved, Hidden, Started}` with `Started bool` tagged `json:"started"`; the typedef line `@property {boolean} started - Whether a ticket in the column counts as work under way.`

- [ ] **Step 1: Extend the test.** `TestMetaDescribesTheProject` asserts that `in-progress` and `review` have `started` true and `backlog`, `todo` and `done` have it false.
- [ ] **Step 2: Run it, watch it fail.** `go test ./internal/httpserver -run TestMetaDescribesTheProject -v`.
- [ ] **Step 3: Implement.** Add the field and set it beside `Resolved` and `Hidden` in `meta`; add the typedef line.
- [ ] **Step 4: Run it, watch it pass.** The same command, then `go test ./...`.
- [ ] **Step 5: Commit.** `feat(api): mark the started columns in the meta`

### Testing

- [ ] **Unit** · `internal/config/config_test.go`: the default, the set key, both validation messages, the key `Init` writes. `internal/domain/domain_test.go`: the rule table, every trigger, an archived epic, a relocation that fails, the refusal and each exception.
- [ ] **Feature** · `internal/mcpserver/server_test.go` and `internal/httpserver/writes_test.go`: the same refusal through MCP and the API; `internal/httpserver/server_test.go`: the meta flag.
- [ ] **Verification** · Spec VP-1, VP-2 and VP-3, with the `verification` skill: tick only once each Verified when holds.

##### Manual *(covers VP-1, VP-2, VP-3)*

1. Build the branch's binary: `cd /storage/development/lioneil/diskette && go build -o /tmp/dk148/diskette ./cmd/diskette`.
2. Make a scratch project: `rm -rf /tmp/dk148/p && mkdir -p /tmp/dk148/p && cd /tmp/dk148/p && git init -q && /tmp/dk148/diskette init --key EPC`.
3. `grep -A2 started .diskette/config.yml` shows `in-progress` and `review` under `started:`.
4. `/tmp/dk148/diskette new "Checkout" --type epic`, `/tmp/dk148/diskette new "Card form" --parent EPC-0001`, `/tmp/dk148/diskette new "Receipt email" --parent EPC-0001 --column todo`.
5. `/tmp/dk148/diskette find EPC-0001` prints `backlog`.
6. `/tmp/dk148/diskette move EPC-0002 in-progress`, then `find EPC-0001` prints `in-progress`.
7. `/tmp/dk148/diskette move EPC-0001 todo; echo $?` prints `error: EPC-0001 follows its tickets`, `hint: move its tickets instead` and `2`.
8. `/tmp/dk148/diskette move EPC-0002 done && /tmp/dk148/diskette move EPC-0003 done`, then `find EPC-0001` prints `done`.
9. `/tmp/dk148/diskette delete EPC-0001` archives it; `/tmp/dk148/diskette move EPC-0001 todo` succeeds and `find EPC-0001` prints `done`.
10. In `.diskette/config.yml`, change the `started:` list to `- done`; `/tmp/dk148/diskette check; echo $?` prints `error: config.yml workflow.started: done is resolved` and `2`.
11. Cleanup: `rm -rf /tmp/dk148`.

## Phase 2: The board

The board shows the rule where a move starts and moves the epic card with the ticket that moves it. It needs Phase 1's meta flag and refusal.

### Task 5: `isStarted` and `columnOf`

**Kind:** core (the rule, applied on the board)
**Breaking cases:** an epic with one ticket in `backlog` and one in `done` must give `in-progress` (targets a rule that looks only at started columns); a meta with no started column must give the first column for that epic (targets an empty started lookup returning undefined)

**Files:**

- Modify: `web/src/composables/useBoard.js`, `web/src/composables/useEpicProgress.js`
- Test: `web/tests/useBoard.test.js`, `web/tests/useEpicProgress.test.js`

**Interfaces:**

- Consumes: `useBoard()` returning `{ columns, ordered, isResolved, isHidden }`; `useEpicProgress().progressOf(code)` returning `{ tickets, done, total, ... }` with hidden columns left out.
- Produces: `useBoard().isStarted(name: string) => boolean`; `useEpicProgress().columnOf(code: string) => string | null`.

- [ ] **Step 1: Write the tests.** With the meta columns `backlog`, `todo`, `in-progress` (`started: true`), `review` (`started: true`), `done` (`resolved: true`) and `archived` (`resolved: true, hidden: true`), as `useEpicProgress.test.js` sets its meta: `isStarted('review')` is true and `isStarted('todo')` false; `columnOf('E')` is null with no ticket naming E; `backlog, todo` give `'backlog'`; `todo, review` give `'in-progress'`; `backlog, done` give `'in-progress'`; `done, done` give `'done'`; `done` plus a ticket in `archived` give `'done'`; with no column marked started, `backlog, done` give `'backlog'`.
- [ ] **Step 2: Run them, watch them fail.** `npx vitest run tests/useBoard.test.js tests/useEpicProgress.test.js` from `web/`: `isStarted` and `columnOf` are not functions; with stubs returning false and null, the `'in-progress'` rows fail.
- [ ] **Step 3: Implement.** `useBoard` adds `startedColumns`, a computed `Set` of the names of columns with `started`, and `isStarted`, as it does `resolvedColumns` and `isResolved`, and documents it in the `@returns` block. `columnOf` in `useEpicProgress`:

    ```js
    const columnOf = (code) => {
      const { tickets } = progressOf(code);
      if (!tickets.length) return null;
      const names = columns.value.map((c) => c.name);
      if (tickets.every((t) => isResolved(t.column))) return names.find(isResolved);
      const started = names.find(isStarted);
      const underWay = tickets.some((t) => isStarted(t.column) || isResolved(t.column));
      return started && underWay ? started : names[0];
    };
    ```

  Its JSDoc says it is the column the epic's tickets give, null when it has none, by the rule the server follows.
- [ ] **Step 4: Run them, watch them pass.** The same command.
- [ ] **Step 5: Commit.** `feat(web): work out the column an epic's tickets give`

### Task 6: The status menu

**Kind:** peripheral (menu items)
**Breaking cases:** the drawer of a feature ticket must keep every lane enabled (targets a rule applied to any ticket); with the epic's own lane chosen, ArrowDown on the chip must not call `move` (targets stepping into a disabled row)

**Files:**

- Modify: `web/src/composables/useFieldMenus.js` (`laneItems`), `web/src/components/ticket/TicketStatus.vue`
- Test: `web/tests/useFieldMenus.test.js`, `web/tests/TicketStatus.test.js`

**Interfaces:**

- Consumes: `useEpicProgress().columnOf(code: string) => string | null`.
- Produces: `laneItems(columns, current, follows = null)`; with `follows` set, each shown lane other than `follows` gets `disabled: true` and `hint: 'Follows its tickets'`.

- [ ] **Step 1: Write the tests.** `useFieldMenus.test.js`: `laneItems(columns, 'in-progress', 'in-progress')` marks `in-progress` chosen and every other shown lane disabled with the hint `Follows its tickets`; without a third argument no lane is disabled. `TicketStatus.test.js`: an epic `E` in `in-progress` with a child in `review` opens a menu whose `Backlog`, `Todo`, `Review` and `Done` rows have `aria-disabled="true"` and whose `In progress` row does not; ArrowDown on the closed chip calls no move; a feature ticket's rows are all enabled.
- [ ] **Step 2: Run them, watch them fail.** `npx vitest run tests/useFieldMenus.test.js tests/TicketStatus.test.js`.
- [ ] **Step 3: Implement.** `laneItems` spreads `{ disabled: true, hint: FOLLOWS_HINT }` into each lane other than `follows` when `follows` is set, with `const FOLLOWS_HINT = 'Follows its tickets'` at the top of `useFieldMenus.js`, and its JSDoc names the third argument. `TicketStatus.vue` takes `columnOf` from `useEpicProgress()` and passes `columnOf(ticket.code)` as the third argument in its `:items` binding; `useNewTicketModal.js` keeps calling `laneItems` with two arguments.
- [ ] **Step 4: Run them, watch them pass.** The same command.
- [ ] **Step 5: Commit.** `feat(web): disable the status menu's other lanes for an epic that follows its tickets`

### Task 7: The card drag and Alt+arrows

**Kind:** peripheral (drag and key wiring)
**Breaking cases:** a second refused lane in the same drag must not toast again, and a new drag must toast again (targets a once flag never reset); Alt+ArrowUp on the same epic must still reorder it (targets a refusal applied to moves within the lane)

**Files:**

- Modify: `web/src/composables/useLaneSortable.js`, `web/src/composables/useCardMoveKeys.js`
- Test: `web/tests/useLaneSortable.test.js`, `web/tests/useCardMoveKeys.test.js`

**Interfaces:**

- Consumes: `useEpicProgress().columnOf(code: string) => string | null`; SortableJS 1.15.7's `onMove(evt)`, where `evt.dragged` is the dragged element, `evt.from` and `evt.to` the lists, and a `false` return cancels the move into `evt.to`; `useToast().toast(message, 'info')`; `useAnnounce().announce(text)`.
- Produces: no new export.

- [ ] **Step 1: Write the tests.** `useLaneSortable.test.js`, with the `sortablejs` mock already there: `created[0].options.onMove({ from: todoList, to: doneList, dragged: cardE })` for an epic E whose tickets give `todo` returns false and toasts `E follows its tickets` once; a second call in the same drag returns false with no second toast; after `created[0].options.onStart()` a refused move toasts again; a move to the lane `columnOf` gives, a move within the lane, and a feature card all return true. `useCardMoveKeys.test.js`, set up as "says Switch to Planning order to reorder": Alt+ArrowRight on epic E announces `E follows its tickets` and calls no move; Alt+ArrowDown on E in manual order calls `move` within its lane.
- [ ] **Step 2: Run them, watch them fail.** `npx vitest run tests/useLaneSortable.test.js tests/useCardMoveKeys.test.js`.
- [ ] **Step 3: Implement.** In `useLaneSortable`, a `let refused = false` per sortable; `onStart` sets `refused = false` and calls `hold()`; `onMove` returns true when `e.from === e.to`, when `columnOf(e.dragged.dataset.code)` is null, or when `e.to.dataset.column` equals it; otherwise it toasts `` `${code} follows its tickets` `` with `'info'` the first time in the drag and returns false. In `useCardMoveKeys.moveAcross`, after `target` is found, a set `columnOf(code)` other than `target` announces `` `${code} follows its tickets` `` and returns false.
- [ ] **Step 4: Run them, watch them pass.** The same command, then serve a scratch copy, turn on "Show epics on the board" in Settings, and drag an epic card that has tickets toward another lane in Chrome: with SortableJS 1.15.7 the card stays in its lane and the toast shows once.
- [ ] **Step 5: Commit.** `feat(web): keep an epic that follows its tickets in its lane when dragged or moved with the keys`

### Task 8: The epic card follows a ticket move

**Kind:** core (the board's optimistic state and its rollback)
**Breaking cases:** a refused move must put the epic back in its column and announce nothing (targets a rollback that restores only the ticket); a ticket whose epic is archived must leave the epic alone (targets a patch applied to a hidden epic)

**Files:**

- Modify: `web/src/composables/useTicketWrites.js` (`move`, about line 246)
- Test: `web/tests/useTicketWrites.test.js`

**Interfaces:**

- Consumes: `patchCard(code, fields)` in `useTicketWrites.js`, which returns the fields it replaced or null; `useEpicProgress().columnOf(code: string) => string | null`; `useBoard()` with `isHidden`, `columnTitle`; `useAnnounce().announce(text)`.
- Produces: no new export; `move` keeps its signature `move(code, column, position, keepalive = false, said = undefined)`.

- [ ] **Step 1: Write the tests.** In `useTicketWrites.test.js`, with the meta columns `backlog`, `todo`, `in-progress` (`started: true`), `review` (`started: true`), `done` (`resolved: true`) and `archived` (`resolved: true, hidden: true`), epic E in `in-progress`, child A in `review` and child B in `done`: `move('A', 'done', null)` shows E in `done` before the server answers; once it resolves, the announcement reads `E moved to Done`. With the server refusing, E is back in `in-progress` and the announcement is not `E moved to Done`. With E in `archived`, E is untouched. A ticket with no parent patches no other card.
- [ ] **Step 2: Run them, watch them fail.** `npx vitest run tests/useTicketWrites.test.js`: E stays in `in-progress` after the move.
- [ ] **Step 3: Implement.** In `move`, find the card's epic in `tickets.value` by `card.parent`. After the moved card and its `resolved` stamp are patched, when the epic exists and its column is not hidden, take `follows = columnOf(epic.code)`; when it is set and differs from the epic's column, patch the epic's `column` and its `resolved` stamp the way the moved card's are, keeping what each patch replaced. After `settle(saved)`, when the epic was patched, `announce(`${epic.code} moved to ${columnTitle(follows)}`)`. In the catch block, put the epic's column and `resolved` back beside the moved card's.
- [ ] **Step 4: Run them, watch them pass.** The same command, then `npm test` and `npm run lint` from `web/`.
- [ ] **Step 5: Commit.** `feat(web): move an epic's card with the ticket that moves it`

### Testing

- [ ] **Unit** · `web/tests/useBoard.test.js` and `web/tests/useEpicProgress.test.js`: `isStarted` and every row of `columnOf`. `web/tests/useFieldMenus.test.js`: the disabled lanes.
- [ ] **Feature** · `web/tests/TicketStatus.test.js`, `web/tests/useLaneSortable.test.js`, `web/tests/useCardMoveKeys.test.js`, `web/tests/useTicketWrites.test.js`: the status menu, the drag, the keys, the epic's move, its announcement and its rollback.
- [ ] **Verification** · Spec VP-4 and VP-5, with the `verification` skill: tick only once each Verified when holds.

##### Manual *(covers VP-4, VP-5)*

1. Build and make a scratch copy: `rm -rf /tmp/dk-guide && cp -r /storage/development/lioneil/diskette /tmp/dk-guide && cd /tmp/dk-guide && git checkout -q feature/DEV-0148-epic-follows-tickets && make build`.
2. In `/tmp/dk-guide`: `./diskette new "Guide epic" --type epic` (note its code as E1), `./diskette new "Guide one" --parent E1 --column review` (T1), `./diskette new "Guide two" --parent E1 --column done` (T2), `./diskette new "Guide empty" --type epic` (E2). `./diskette find E1` prints `in-progress`.
3. Run `./diskette serve` in the foreground and open the URL it prints in Chrome at 1440 px. Open Settings and turn on "Show epics on the board".
4. Open E1 in the drawer and press `M`: the status menu shows In progress chosen and Backlog, Todo, Review and Done greyed out; hovering Done shows "Follows its tickets". Press Escape, then ArrowDown on the chip: the column stays In progress.
5. Drag E1's card toward the Done lane: the card stays in In progress and a toast reads "E1 follows its tickets". Drag E2's card to Todo: it moves.
6. Focus E1's card and press Alt+ArrowRight: the card stays, and the live region (Chrome's Accessibility pane or a screen reader) reads "E1 follows its tickets".
7. Drag T1 to Done: E1's card moves to Done at once, and the live region reads "E1 moved to Done".
8. In a second terminal in `/tmp/dk-guide`, run `./diskette move T1 review`: E1 returns to In progress on the board, in its drawer and in the Planning page's Epics card, with no reload.
9. Repeat steps 4 and 5 in the dark theme and at 390 px: the greyed rows and the toast read clearly, with no sideways scroll.
10. Stop the server with Ctrl+C. Cleanup: `rm -rf /tmp/dk-guide`.

## User Testing Guide

*Rehearsed 2026-11-18: driven once, 5 steps corrected and re-driven. Setup 2 and Walkthrough 8 and 9 passed on the re-drive; Setup 3's new filter word was checked against every ticket title (no other title contains Kestrel). Walkthrough 4's refused drag could not be confirmed: the agent's synthetic drags gave no toast over a Todo card, and over Todo's New ticket button the epic moved up one place in its own lane with "Moved ... within in-progress".*
*Needs you: the drags in Walkthrough steps 2, 4, 6 and 12 with a real pointer, since synthetic drags did not register over an empty part of a lane, for ordinary cards too; step 4 is the one to watch.*

### Setup

1. Make a scratch copy of the repository on the branch: `rm -rf /tmp/dk-guide && cp -r /storage/development/lioneil/diskette /tmp/dk-guide && cd /tmp/dk-guide && git checkout -q feature/DEV-0148-epic-follows-tickets && make build`.
2. In `/tmp/dk-guide`, create the test tickets. Each command prints the new ticket's code first; this guide calls them E1, T1, T2, E2 (and T3 later), so wherever a command or step names one, type the code that was printed for it. Run `./diskette new "Kestrel epic" --type epic` (E1), `./diskette new "Kestrel one" --parent <E1>` (T1), `./diskette new "Kestrel two" --parent <E1> --column todo` (T2), `./diskette new "Kestrel empty" --type epic` (E2).
3. Run `./diskette serve` in the foreground and open the URL it prints in Chrome at 1440 px wide; open Settings and turn on "Show epics on the board" (leave it on if it already is), then type `Kestrel` in the "Filter by code or title" field, so the board shows only the guide's cards among the copy's other tickets.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

1. `grep -A2 started .diskette/config.yml` in `/tmp/dk-guide` shows nothing, since this repository's config has no `started:` key, and E1's card is in Backlog: its tickets are in Backlog and Todo, and the default counts In progress and Review as started.
2. Drag T1 to In progress: E1's card moves to In progress at once, and the toast reads "Moved T1 to in-progress".
3. Open E1 in the drawer and press `M`: In progress is chosen, every other lane is greyed out, and hovering one shows "Follows its tickets". Press Escape.
4. Drag E1's card onto the Todo lane and release it over that lane: the card stays in In progress at the place it had, a toast reads "E1 follows its tickets", and no "Moved E1 within in-progress" toast follows.
5. Focus E1's card and press Alt+ArrowLeft: the card stays, and the live region reads "E1 follows its tickets". Press Alt+ArrowDown: E1 moves down within In progress.
6. Drag E2's card to Review: it moves, since it has no tickets.
7. In a second terminal in `/tmp/dk-guide`, run `./diskette move E1 todo; echo $?`: it prints `error: E1 follows its tickets`, `hint: move its tickets instead` and `2`.
8. Run `./diskette move T1 done && ./diskette move T2 done`: on the board E1's card moves to Done with no reload, and on the Planning page the Epics card lists E1 under its Done heading (open Done to see it).
9. Back on the board, without reloading, run `./diskette new "Kestrel three" --parent <E1>` (T3): E1's card moves back to In progress within a second or two.
10. Archive E1 from its drawer's More actions menu, then run `./diskette move T3 done` for the new ticket (its code was printed in step 9): E1 stays archived (`./diskette find E1` prints `archived`).
11. Run `./diskette move E1 todo`: it succeeds, and `./diskette find E1` prints `done`, the column its tickets give.
12. Run `./diskette move T3 backlog` (E1 returns to In progress), switch to the dark theme and narrow the window to 390 px. Open E1 in the drawer and press `M`: In progress is chosen and the other lanes are greyed out and readable. Press Escape, then drag E1's card toward Todo: the toast "E1 follows its tickets" reads clearly, and the page has no sideways scroll.

### Cleanup

1. Stop the server with Ctrl+C, then `rm -rf /tmp/dk-guide`.

## Confidence notes

- `move` keeps today's `Move` body as it is, so moves of every other ticket are unchanged; `TestMoveKeepsTheRankAcrossColumns` and the other `TestMove*` tests guard it.
- The follow pass lists every ticket twice per write; the index is SQLite in the same process, as `Remove` and `groupRows` already list it on each call.
- SortableJS 1.15.7's `onMove` returning false to keep a card out of another list is the documented behaviour and is unverified here; Task 7's browser step proves it with the pinned version.
- The plan's code blocks were not run; each task's tests are the check.
