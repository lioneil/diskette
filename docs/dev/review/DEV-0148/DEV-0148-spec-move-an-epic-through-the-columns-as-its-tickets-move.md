# Move an epic through the columns as its tickets move

An epic's column follows its tickets. It stays in the first column until one of its tickets is under way, moves to the first started column while work goes on, and moves to the first resolved column once every ticket is done. Every write that changes a ticket's column, parent, type or existence moves the epics it affects in the same locked write, from the CLI, MCP, the API and the board alike. A manual move of an epic with tickets is refused with the reason, archiving it stays allowed, and an epic with no tickets moves by hand as any ticket does. The board shows the rule where a move starts: the drawer's status menu, the card drag and Alt+arrows say "Follows its tickets", and a ticket move that changes its epic's column moves the epic card at once and announces it.

## Decisions

- **One follow pass inside `mutate`.** `mutate` (`internal/domain/service.go`) already runs every write under the repo lock between two index refreshes. After the first refresh it snapshots each ticket's column, parent and type; after the write and the second refresh it diffs the index, collects the old and the new parent of every ticket that changed, and moves those epics. This covers move, create, edit, delete, archive, renumber and the sprint writes with one hook. Per-operation hooks were rejected: every later write path would have to remember to call them. A sweep of every epic after every write was rejected: it would rewrite an epic a hand edit put out of line during an unrelated write.
- **No `check` or `doctor` rule for an epic out of line.** The ticket's criterion 6 asked for one; the user's later rule (2026-11-16) keeps check and doctor away from states only a hand edit can make, and the user approved dropping it (2026-11-18). The two epics out of line in this repo, DEV-0094 and DEV-0157 (in `backlog` with done tickets), were moved to `in-progress` with `diskette move` in the commit that started this work, before the refusal existed. DEV-0017 already matches the rule.
- **A move to the column the tickets give is accepted.** The refusal covers every other visible column, so `diskette move DEV-0094 in-progress` puts back an epic a hand edit moved, with no repair command.
- **An epic's tickets are the ones outside the hidden columns,** the count `useEpicProgress.progressOf` already gives the board. An epic whose tickets are all archived moves by hand.
- **An epic in a hidden column keeps its column.** Archiving an epic with tickets is allowed. Moving an archived epic to a visible column is allowed, and the follow pass then puts it in the column its tickets give, whatever column the move named.
- **Reordering an epic within its own lane stays allowed,** since its column does not change.
- **`workflow.started` is checked where `resolved` and `hidden` are,** in `Config.Validate` (`internal/config/config.go`), so a bad value fails every command, `diskette check` included. Its default is computed when the key is absent and never written back; `diskette init` writes the key out. When no column is started, an epic with work under way stays in the first column until every ticket is resolved.
- **The board applies the same rule to show the epic's move at once.** The move write in `useTicketWrites.js` is optimistic for the moved card and its neighbours; it moves the epic card the same way, from a `started` flag on the meta columns, and puts it back when the server refuses. The live update that follows confirms the server's result.
- **The drawer's status menu disables the other lanes with the hint "Follows its tickets",** the pattern `EPIC_DELETE_HINT` uses in `useTicketActions.js`. `M` still opens the menu, and `useStepSelect` already skips disabled rows, so the arrow keys on the chip leave the column as it is.
- **Corrections to the ticket's checklist.** The move route is `POST /api/v1/tickets/{code}/move`. Board cards have no context menu and the drawer's More actions menu has no Move items, so the status menu is the drawer's only move control. No batch column move exists, and the follow pass moves each epic once per write. No wiki page on epics exists.

## User Stories

**US-1. As someone tracking epics**, _I want an epic's column to follow its tickets_, **so that** _the board, the Epics card and `diskette list type=epic` show where the work stands_. Where: this ticket.

**US-2. As a maintainer of a board**, _I want to set which columns count as started in `.diskette/config.yml`_, **so that** _the rule fits my workflow_. Where: this ticket.

**US-3. As anyone moving tickets from the CLI, MCP, the API or the board**, _I want a manual move of an epic with tickets refused with the reason_, **so that** _its column cannot drift again_. Where: this ticket.

**US-4. As a board user**, _I want the status menu, the card drag and Alt+arrows to say that an epic follows its tickets, and to hear "DEV-0094 moved to Done" when my move of a ticket moves its epic_, **so that** _the board explains what happened_. Where: this ticket.

**US-5. As someone with the board open**, _I want an epic moved by a change from the CLI, an agent or another browser to move on the board, in the drawer and in the Epics card_, **so that** _I never reload to see it_. Where: exists: `useLiveUpdates.js` reloads `useBoard`, which the board, the drawer and the Epics card read.

## Acceptance Criteria

- AC-1: Where `.diskette/config.yml` has no `workflow.started`, the config shall count as started every column after the second and before the first resolved one, `in-progress` and `review` with the columns `diskette init` writes. (US-2)
- AC-2: If `workflow.started` names a column missing from `workflow.columns`, then every command, `diskette check` included, shall fail with "config.yml workflow.started: <name> is not a column". (US-2)
- AC-3: If `workflow.started` names a resolved column, then every command, `diskette check` included, shall fail with "config.yml workflow.started: <name> is resolved". (US-2)
- AC-4: When `diskette init` makes a project, it shall write `workflow.started` into the new config. (US-2)
- AC-5: While every ticket of an epic is in a resolved column, the domain shall give the epic the first resolved column. (US-1)
- AC-6: While a column is started and an epic has a ticket in a started or a resolved column and a ticket outside the resolved columns, the domain shall give the epic the first started column. (US-1)
- AC-7: While an epic has a ticket outside the resolved columns and either no ticket in a started or a resolved column or no started column, the domain shall give the epic the first column. (US-1)
- AC-8: When a write moves, creates, deletes or archives a ticket, sets or clears its parent, or changes its type, the domain shall move each epic the ticket named before or after the write to the column its tickets give, under the same lock as the write. (US-1, US-5)
- AC-9: While an epic is in a hidden column, the domain shall leave it in that column whatever its tickets do. (US-1)
- AC-10: When a write leaves an epic with no tickets, the domain shall leave the epic in the column it has. (US-1)
- AC-11: If a move asks for a visible column other than the one an epic's tickets give, while the epic has tickets and is in a visible column, then the domain shall refuse it with "<code> follows its tickets" and the hint "move its tickets instead", for `diskette move`, the `ticket_move` MCP tool and `POST /api/v1/tickets/{code}/move`. (US-3)
- AC-12: When an epic with tickets is archived, the domain shall move it to the archived column. (US-3)
- AC-13: When an archived epic with tickets is moved to a visible column, the domain shall put it in the column its tickets give. (US-3)
- AC-14: When an epic with tickets is moved to a new place within its own column, the domain shall reorder it. (US-3)
- AC-15: While an epic has no tickets, the domain shall move it to any column a move asks for. (US-3)
- AC-16: The meta that `GET /api/v1/meta` returns shall mark each started column with `started: true`. (US-2, US-4)
- AC-17: While the drawer shows an epic with tickets in a visible column, its status menu shall show every lane except the one its tickets give as disabled, with "Follows its tickets" as each one's tooltip and accessible description. (US-4)
- AC-18: While a card of an epic with tickets is dragged, the board shall keep it out of every lane except the one its tickets give. (US-4)
- AC-19: When a drag of such a card first reaches another lane, the board shall toast "<code> follows its tickets". (US-4)
- AC-20: When Alt+Left or Alt+Right is pressed on a focused card of an epic with tickets, the board shall leave the card in its lane and announce "<code> follows its tickets". (US-4)
- AC-21: When the board moves a ticket whose epic is in a visible column, and the epic's tickets then give a column other than the epic's, the board shall show the epic in that column at once. (US-1, US-4)
- AC-22: When the server accepts a ticket move that showed its epic in a new column, the board's live region shall announce "<epic code> moved to <column title>". (US-4)
- AC-23: If the server refuses that ticket's move, then the board shall show the epic in the column it had. (US-4)
- AC-24: If the server refuses a move of an epic, then the board shall toast the server's message. (US-3)
- AC-25: When an epic moves because of a change from the CLI, an agent or another browser, the board, the drawer and the Epics card shall show its new column without a reload. (US-5)
- AC-26: The help of `diskette move` shall say that an epic with tickets follows them, that a move to another column is refused, and that archiving it is allowed. (US-3)
- AC-27: When a drag of a card of an epic with tickets that reached another lane ends, the board shall leave the card in the place it had. (US-4)

## Design

### Config (`internal/config/config.go`)

`Workflow` gains `Started []string` (`yaml:"started,omitempty"`), nil when the file has no key. `Config.StartedColumns()` returns it when set, else the columns after `Columns[1]` and before the first resolved column. `Config.IsStarted(name)` reads `StartedColumns()`. `Validate` checks each entry of the set key after the `resolved` and `hidden` loop: a name `HasColumn` refuses fails with "workflow.started: <name> is not a column", and a resolved one with "workflow.started: <name> is resolved". `Init` sets `Started: ["in-progress", "review"]`, so a new config shows the key; an existing config is never rewritten with the default. Tests in `internal/config/config_test.go`: the default for the repo's columns, for a board where the range is empty, and for a set key; both validation messages; the key in an `Init` config.

### The rule (`internal/domain/epics.go`, new)

`epicColumn(cfg, columns []string) (string, bool)` takes the columns of an epic's tickets outside the hidden columns and returns the column they give, false when there are none: every one resolved gives the first resolved column; any in a started or resolved column gives the first started column, or the first column when no column is started; otherwise the first column. A table test in `internal/domain/domain_test.go` covers each branch.

### The follow pass (`internal/domain/service.go` and `epics.go`)

`mutate` lists every ticket (`index.Query{All: true}`) after its first refresh into a map of code to column, parent and type. After `fn` and the second refresh it lists again and diffs: a code added, removed, or with a different column, parent or type adds its parent before and after to the set of epics to follow, and adds itself when it is an epic whose column changed. For each code in the set, in code order, that is an epic, is in a visible column and has tickets, `epicColumn` gives the target; an epic in another column is relocated there. A relocation refreshes the index again before `reconcile` runs. Epics are in no sprint, so the sprint log is unchanged.

The relocation reuses `Move` (`internal/domain/move.go`): the body `Move` runs under the lock becomes `move(code, column string, pos *int) error`, which `Move` calls after its refusal check and the follow pass calls with a nil position, so an epic moved by its tickets gets the same `updated` and `resolved` stamps, rename and link rewrite as any move; the rank stays. A relocation that fails is reported through `Warn` and leaves the ticket's write in place, as a link left unrewritten is.

### The refusal (`internal/domain/move.go`)

`Move`, for a cross-column move of an epic in a visible column to a visible column, lists the epic's tickets and calls `epicColumn`; when it has tickets and the target differs from the column they give, it returns `fail.New(fail.Validation, code+" follows its tickets", "move its tickets instead")` before anything is written. Archive is `Move` to `archived`, a hidden column, so it passes. The CLI, the MCP `ticket_move` tool and the HTTP move route call `Move`, so all three give the same refusal; tests in `domain_test.go`, `internal/mcpserver/server_test.go` and `internal/httpserver/writes_test.go`.

### Meta (`internal/api/api.go`, `internal/httpserver/api.go`)

`api.Column` gains `Started bool` (`json:"started"`), set from `cfg.IsStarted(name)` where the meta columns are built.

### Board

- `useBoard` gains `isStarted(name)` from the meta columns, beside `isResolved` and `isHidden`.
- `useEpicProgress` gains `columnOf(code)`: the column the epic's tickets give by the rule in `epics.go`, or null when it has none. One function serves the status menu, the drag, the card keys and the move write.
- `TicketStatus.vue`: for an epic whose `columnOf` is set, every lane item except that column gets `disabled: true` and `hint: 'Follows its tickets'`.
- `useLaneSortable.js`: an `onMove` callback refuses a lane other than the one `columnOf` gives for a dragged epic card, and toasts "<code> follows its tickets" once per drag.
- `useCardMoveKeys.js`: `moveAcross` on such a card announces "<code> follows its tickets" and returns false.
- `useTicketWrites.js` `move`: after patching the moved card it compares the parent epic's `columnOf` before and after; when they differ it patches the epic card's column and `resolved` stamp as it does the moved card's, and announces "<epic> moved to <title>" through `useAnnounce`. The catch block puts the epic card back with the others.
- Tests: the existing spec files of each composable and `TicketStatus.vue`, plus `useEpicProgress` for `columnOf`.

### Help (`internal/cli/move.go`)

The command gains a `Long` text: an epic with tickets follows them through the columns, a move to another column is refused, and `diskette delete` archives it.

## Verification Plan

### VP-1: Config default and validation (covers AC-1, AC-2, AC-3, AC-4)

- **Preconditions:** a scratch project from `diskette init`, and copies of its config edited by hand.
- **Expectations:** a config without `workflow.started` counts `in-progress` and `review` as started; a config naming an unknown or a resolved column fails every command with the message in AC-2 or AC-3; a new project's config has the key.
- **Verified when:** `go test ./internal/config/...` passes with tests for each case, and `diskette check` in a scratch copy with `started: [done]` exits non-zero with "config.yml workflow.started: done is resolved".

### VP-2: The rule and the follow pass (covers AC-5, AC-6, AC-7, AC-8, AC-9, AC-10)

- **Preconditions:** a scratch project with an epic and tickets in each column.
- **Expectations:** the epic takes the column AC-5 to AC-7 give after each write AC-8 names, stays put when archived or when it loses its last ticket, and moves in the same command as the ticket.
- **Verified when:** `go test ./internal/domain/...` passes with a test per trigger, and in a scratch copy of this repo `diskette move` of an epic's last open ticket to `done` prints the ticket's path and leaves the epic in `done` (`diskette find`).

### VP-3: The refusal and its exceptions (covers AC-11, AC-12, AC-13, AC-14, AC-15, AC-24, AC-26)

- **Preconditions:** a scratch project with an epic that has tickets and an epic with none; the board served from it.
- **Expectations:** a move of the first epic to another visible column is refused with the same message and hint from the CLI, MCP and the API; archiving it, restoring it and reordering it succeed; the second epic moves anywhere; the board toasts the refusal; `diskette move --help` explains the rule.
- **Verified when:** the domain, MCP and HTTP tests pass, and `diskette move <epic> todo` in the scratch copy exits non-zero printing "<epic> follows its tickets" and "move its tickets instead".

### VP-4: Board controls (covers AC-16, AC-17, AC-18, AC-19, AC-20, AC-27)

- **Preconditions:** the board served from a scratch copy, epic cards shown in the lanes, an epic with tickets and an epic with none.
- **Expectations:** the meta marks the started columns; the status menu of the first epic shows the other lanes disabled with the reason; its card stays in its lane while dragged and toasts the reason; Alt+Left and Alt+Right announce the reason; the second epic moves by every route; the controls look right in the dark theme and at 390 px.
- **Verified when:** `npm test` in `web/` passes with tests for each control, and a browser check of the drawer menu, the drag and Alt+arrows shows the disabled rows, the toast and the announcement.

### VP-5: The epic follows a ticket on the board (covers AC-21, AC-22, AC-23, AC-25)

- **Preconditions:** the board served from a scratch copy with an epic whose last open ticket is in `review`.
- **Expectations:** dragging that ticket to Done moves the epic card to Done at once and announces "<epic> moved to Done"; a refused move puts both back; a ticket moved from the CLI moves the epic on the board, in the drawer and in the Epics card without a reload.
- **Verified when:** the `useTicketWrites` tests pass for the move and the refusal, and in the browser the epic changes column within a second of the CLI move with no reload.

## Amendments

- 2026-11-18, planning: AC-21 changed from "When the board moves a ticket and the move changes the column its epic's tickets give, the board shall show the epic in that column at once." to the text above. The board mirrors the server, which moves an affected epic whenever its column differs from the one its tickets give.
- 2026-11-18, planning: AC-22 changed from "When the board shows an epic in a new column because of a ticket it moved, the board's live region shall announce ..." to the text above. The announcement waits for the server, so a refused move announces nothing, and it follows the moved card's own announcement in the live region.
- 2026-11-18, review: AC-17 changed from "While the drawer shows an epic with tickets, its status menu ..." to "While the drawer shows an epic with tickets in a visible column, its status menu ...". The board follows the server's refusal, which applies only to an epic in a visible column, so an archived epic's drawer offers every lane.
- 2026-11-18, review: AC-27 added. The browser check found that a drag refused at another lane could still reorder the epic within its own lane and toast the reorder; the drop now keeps its place.
