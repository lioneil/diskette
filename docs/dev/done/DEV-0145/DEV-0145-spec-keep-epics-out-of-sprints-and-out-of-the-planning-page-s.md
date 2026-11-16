# Keep epics out of sprints and out of the Planning page's rows

An epic never joins a sprint. Every way of putting a ticket in a sprint (the CLI, the MCP tools, the `/api/v1` routes, the board's New ticket modal and the drawer's sprint crumb) refuses an epic or does not offer it, and a ticket in a sprint cannot become an epic. The Planning page lists no epic among its sprint and Backlog rows, and its totals and match counts leave epics out. The ticket files stay the user's: a hand edit that gives an epic a sprint stands, and no command rewrites it. A sprint's commitment and burndown then count only tickets that can be finished in it, and an epic's size stays the sum of its tickets.

## Decisions

- **One domain rule for every write path.** `Create`, `Update` and `AddToSprint` in `internal/domain` check the state the write would leave: a ticket of type `epic` with a sprint is refused. The CLI (`new`, `edit`, `sprint add`), the MCP tools (`ticket_create`, `ticket_update`, `sprint_add`) and `POST` and `PATCH /api/v1/tickets` all call these functions (`internal/mcpserver/tools.go` `ticketCreate`, `ticketUpdate`, `sprintAdd`; `internal/httpserver/writes.go` `create`, `edit`), so they give one message. Rejected: the check in `joinable` (`internal/domain/sprints.go`), which resolves only the sprint and never sees the ticket's type, so it cannot catch a type change; and a check in the store's write, which has no caller context for a hint and would also stop `doctor` and `renumber` from rewriting a bad file.
- **`sprint add` stays all-or-nothing.** An epic among the codes refuses the whole command and writes no ticket, as an unknown code or a ticket held by a closed sprint does today (`AddToSprint`, which checks every code before any write). The ticket's first criterion asked for the other codes to be added; the user chose the all-or-nothing refusal on 2026-11-16, since no command reports a partial result and a new result shape for the CLI and MCP is not worth it.
- **Only a change of type or sprint is checked.** An edit that changes neither the type nor the sprint goes through on an epic a hand edit left in a sprint, so fixing a title is never blocked and the hand edit stands. An edit that changes the type to epic and clears the sprint in one call is saved, since it leaves no sprint.
- **The messages.** Putting an existing epic in a sprint: "DEV-0094 is an epic", hint "put its tickets in the sprint instead". Filing a new epic with a sprint, which has no code yet: "an epic cannot join a sprint", with the same hint. Changing a ticket in a sprint to epic: "DEV-0042 is in SPRINT-0004", hint "take it out of the sprint first". The closed-sprint refusal in `leavable` still comes first when it applies.
- **No health check for an epic in a sprint.** The ticket files are plain files under the user's control, so `diskette check` and `diskette doctor` gain no `epic` kind, and nothing rewrites a hand edit. The refusals cover every command, tool and route that writes a sprint. Decided by the user on 2026-11-16, after the whole-ticket review found that a check of the sprint files' logs deleted legal history.
- **Sprint start and close do not check the type.** `StartSprint` commits, and `CompleteSprint` moves, every member by its `sprint` field. Only a hand edit makes an epic a member, and it stands.
- **The Planning rows filter in one place.** `usePlanningGroups` (`web/src/composables/usePlanningGroups.js`) drops `type: epic` from the board's ordered tickets before it groups them, so the sprint rows, the Backlog rows, `tally`, `tallyAfter`, `completion` and the match counts in `usePlanningFilter` all leave epics out.
- **The server's group order matches the page.** `groupRows` (`internal/domain/move.go`) leaves epics out of every group. `Update` reads a Planning drop's `position` against `groupCodes`, which calls `groupRows`; with an epic counted there and not on the page, a drop below an epic would be placed one row off.
- **The drawer's sprint crumb on an epic mirrors its epic crumb.** `useTicketBreadcrumbs` already gives an epic no epic menu (`menus.epic` is null when `isEpic`); its sprint menu gets the same rule, and `TicketBreadcrumbs.vue` already makes a chip with no items and no link read-only, so it reads "No sprint" as plain text with no menu and no link, and the `S` shortcut opens nothing, as `Shift+E` does on an epic.
- **The New ticket modal disables Sprint for an epic.** While Type is Epic, the modal's Sprint `SelectButton` is disabled and reads "No sprint", and choosing Epic clears a sprint already picked. `SelectButton` gains a `disabled` prop, passed to `ControlField`, which already draws the `control-field-disabled` look, and to its native button, so Tab skips the field and a screen reader hears it as unavailable. The component's pseudo-code shape is approved by the user before it is written. Rejected: disabling each sprint item in the menu, which still opens a menu with nothing to pick.
- **Size.** Raised from 3 to 5 points on 2026-11-16, when the drawer crumb and the New ticket modal joined the ticket.

## User Stories

**US-1. As someone planning a sprint**, _I want `diskette sprint add` to refuse an epic_, **so that** _a sprint holds only work it can finish_. Where: this ticket.

**US-2. As an agent or a script filing and editing tickets**, _I want `diskette new`, `diskette edit`, the MCP tools and `POST` and `PATCH /api/v1/tickets` to refuse a sprint on an epic with the same message_, **so that** _every way in gives the same answer_. Where: this ticket.

**US-3. As someone changing a ticket's type**, _I want a change to epic refused while the ticket is in a sprint_, **so that** _a type change cannot put an epic in a sprint_. Where: this ticket.

**US-4. As someone filing an epic on the board**, _I want the New ticket modal's Sprint field disabled while Type is Epic_, **so that** _I cannot pick a sprint the server would refuse_. Where: this ticket.

**US-5. As someone reading an epic in its drawer**, _I want its sprint crumb to read "No sprint" as plain text, as its epic crumb does_, **so that** _the header offers no sprint for it_. Where: this ticket.

**US-6. As someone planning on the Planning page**, _I want no epic among the sprint and Backlog rows, and the totals and match counts to leave epics out_, **so that** _the page lists only work that can be planned_. Where: this ticket.

**US-7. As someone dragging a row on the Planning page**, _I want the row placed where I drop it_, **so that** _the order I set is the order saved_. Where: this ticket.

**US-8. As someone with the Planning page open while a ticket becomes an epic from the CLI, an agent or another browser**, _I want its row removed from the page without a reload_, **so that** _the page stays true without my help_. Where: exists: `web/src/composables/usePlanningGroups.js` derives the rows from `useBoard`'s tickets, which the board's ticket events update.

**US-9. As someone who edits ticket files by hand**, _I want my hand edits to stand and my other edits to a hand-edited ticket to still save_, **so that** _I keep full control of my plain files_. Where: this ticket.

**US-10. As someone reading the CLI and MCP help**, _I want the `sprint add` and `--sprint` help to say an epic cannot join a sprint_, **so that** _I know before I try_. Where: this ticket.

**US-11. As someone planning**, _I want to see the epics and their tickets on the Planning page_, **so that** _I can plan by epic_. Where: sibling: DEV-0146, Show the epics and their tickets in an Epics card beside the Planning page's sprints.

## Acceptance Criteria

- AC-1: If `diskette sprint add` or the MCP `sprint_add` tool names an epic, then the server shall refuse with the message "<code> is an epic" and the hint "put its tickets in the sprint instead". (US-1, US-2)
- AC-2: If `diskette sprint add` names an epic among other codes, then the CLI shall leave every named ticket's file unchanged. (US-1)
- AC-3: If `diskette edit --sprint`, the MCP `ticket_update` tool or `PATCH /api/v1/tickets/{code}` would put an epic in a sprint, then the server shall refuse with "<code> is an epic" and the hint "put its tickets in the sprint instead". (US-2)
- AC-4: If `diskette new`, the MCP `ticket_create` tool or `POST /api/v1/tickets` names the type epic and a sprint, then the server shall refuse with "an epic cannot join a sprint" and the hint "put its tickets in the sprint instead". (US-2)
- AC-5: If an edit changes the type of a ticket that stays in a planned or active sprint to epic, then the server shall refuse with "<code> is in <sprint>" and the hint "take it out of the sprint first". (US-3)
- AC-6: When one edit changes the type of a ticket in a planned or active sprint to epic and clears its sprint, the server shall save both changes. (US-3)
- AC-7: When an edit to an epic that a hand edit left in a sprint changes neither its type nor its sprint, the server shall save the edit. (US-9)
- AC-8: While the New ticket modal's Type is Epic, the modal shall show its Sprint field disabled, reading "No sprint". (US-4)
- AC-9: When the New ticket modal's Type changes to Epic, the modal shall clear the sprint already picked. (US-4)
- AC-10: While the drawer shows an epic, the drawer header shall show the sprint crumb as plain text with no menu, reading "No sprint", or the code of a sprint a hand edit left in the epic's file. (US-5)
- AC-11: While the drawer shows an epic, the `S` shortcut shall open no menu. (US-5)
- AC-12: The Planning page's sprint groups and Backlog shall list no ticket of type epic. (US-6)
- AC-13: The Planning page's group tallies, match counts and Complete dialog shall leave epics out of their counts and points. (US-6)
- AC-14: When a row is dropped at a place in a Planning group, the server shall save it at that place among the group's tickets that are not epics. (US-7)
- AC-15: When a Backlog ticket's type changes to epic from the CLI, an agent or another browser, the Planning page shall remove its row without a reload. (US-8)
- ~~AC-16: If an epic's file has a `sprint` field, then `diskette check` shall report an `epic` problem naming the epic and the sprint. (US-9)~~ (removed 2026-11-16, see Amendments)
- ~~AC-17: If a sprint file lists an epic in its `committed`, `added`, `removed`, `completed` or `moved` entries, then `diskette check` shall report an `epic` problem naming the epic and the sprint. (US-9)~~ (removed 2026-11-16, see Amendments)
- ~~AC-18: When `diskette doctor --fix` runs on a project with an `epic` problem, the doctor shall clear each such epic's `sprint` field and leave every sprint file's lists as they are. (US-9)~~ (removed 2026-11-16, see Amendments)
- ~~AC-19: When `diskette doctor --fix` takes an epic out of a sprint, the doctor shall list that repair as fixed. (US-9)~~ (removed 2026-11-16, see Amendments)
- AC-20: The help of `diskette sprint add`, of the `--sprint` flags of `diskette new` and `diskette edit`, and of the MCP `sprint_add` tool and the `sprint` fields of `ticket_create` and `ticket_update` shall say an epic cannot join a sprint. (US-10)
- AC-21: If an edit changes the type of a ticket in a closed sprint to epic, then the server shall refuse with "<code> is in <sprint>" and the hint "a ticket in a closed sprint keeps its type". (US-3)
- AC-22: The Planning page's filter menus shall offer only the types, labels and assignees found on tickets that are not epics. (US-6)
- AC-23: The help of the `--position` flag of `diskette edit` and of the `position` field of the MCP `ticket_update` tool shall say epics are not counted. (US-7, US-10)

## Design

### The domain rule: `internal/domain`

A helper beside `joinable` in `sprints.go` takes the ticket's code (empty for a new ticket), its type before and after the write, and its sprint before and after, and returns the refusal or nil. It refuses only when the type after is `epic`, the sprint after is not empty, and the write changes the type or the sprint (AC-7). When the sprint changes it gives the "is an epic" message (or "an epic cannot join a sprint" with no code); when only the type changes it gives the "is in" message (AC-5). `Create` (`create.go`) calls it after the field checks and before `joinable`; `Update` (`update.go`) calls it after `joinable` and `leavable`, with `pick(e.Type, ...)` and the resolved `e.Sprint`, so `--sprint current` is compared as the code it names; `AddToSprint` calls it for every loaded ticket before `setSprint`, so one epic stops the command before any write (AC-2). The CLI, MCP and HTTP layers change only their help text (AC-20). Tests extend `internal/domain/domain_test.go`, with one MCP and one HTTP test that the refusal reaches the caller with its message and hint.

### The group order: `internal/domain/move.go`

`groupRows` skips a listed ticket whose `Type` is `epic`, for the Backlog and for every sprint. A test drops a ticket at a place in a Backlog that holds an epic above that place and reads the saved order (AC-14).

### The Planning page: `web/src/composables/usePlanningGroups.js`

A `withoutEpics` computed holds `ordered` without the epics; `bySprint` and `backlogRows` read it. Every consumer of `rowsFor` reads the filtered rows. Tests extend `web/tests/usePlanningGroups.test.js` with an epic in a sprint and one in the Backlog (AC-12, AC-13).

### The drawer's sprint crumb: `web/src/composables/useTicketBreadcrumbs.js`

`menus.sprint` is null while `isEpic`, as `menus.epic` is. `TicketBreadcrumbs.vue` computes `sprintItems` as `canWrite ? menus.sprint : null` and makes the `FieldChip` read-only when it has no items and no link, so the crumb is plain text with no change to the component's script; only its leading comment changes. `open('sprint')` then presses no trigger, since `useFieldChip`'s `open` does nothing on a chip without one (AC-11). The crumb shows "No sprint" since an epic has no sprint. Tests extend `web/tests/useTicketBreadcrumbs.test.js`.

### The New ticket modal: `web/src/composables/useNewTicketModal.js` and `SelectButton.vue`

`pick('type', 'epic')` clears `form.sprint`; the modal passes `disabled` to the Sprint `SelectButton` while `form.type` is `epic`. `SelectButton` declares `disabled` with a JSDoc comment and binds it to `ControlField` and its button. Tests extend `web/tests/useNewTicketModal.test.js`. The modal is checked in a real browser at 1440 px and 390 px in both themes, with the Sprint field disabled and focused neighbours.

### Feature checklist

- **Settings, keyboard shortcut, context menu, bulk operations:** none added. `diskette sprint add` with several codes refuses the whole command when one is an epic.
- **Keyboard navigation:** the disabled Sprint field leaves the modal's Tab order; `S` opens nothing on an epic's drawer.
- **Accessibility:** the native `disabled` button reads as unavailable; the epic's sprint crumb keeps its accessible name "Sprint: none".
- **Read-only board:** a viewer sees an epic's sprint crumb as the same plain text.
- **Live updates:** exists through the board's ticket events (US-8).
- **CLI, MCP and API parity:** one domain rule (Decisions).
- **Documentation:** the help text in AC-20.

## Verification Plan

### VP-1: Refusals through the CLI (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-20)

- **Preconditions:** a scratch project from `diskette init`, built from the branch, with a planned sprint, an epic, a feature in the sprint and a feature in no sprint, and a second epic whose file was given a `sprint` field by hand.
- **Expectations:** each refused command prints its message and hint and exits non-zero; the allowed edits save; the help text names the rule.
- **Verified when:** `sprint add` with the epic and the free feature exits 2 (the CLI's exit code for a refused write) with "is an epic" and leaves both files byte-identical; `new --type epic --sprint` and `edit <epic> --sprint` exit 2 with their messages; `edit <feature in sprint> --type epic` exits 2 with "is in"; `edit <feature in sprint> --type epic --sprint ""` exits 0; `edit <hand-edited epic> --title` exits 0; `sprint add --help`, `new --help` and `edit --help` mention epics.

### VP-2: Refusals through MCP and the API (covers AC-1, AC-3, AC-4, AC-20)

- **Preconditions:** the same project, served by the branch's `diskette serve` in the foreground and reached by `diskette mcp`.
- **Expectations:** `sprint_add`, `ticket_create` and `ticket_update` and `POST` and `PATCH /api/v1/tickets` refuse an epic in a sprint with the same message and hint as the CLI.
- **Verified when:** each call returns the validation error with that message and hint, and the MCP tool list's descriptions mention epics.

### ~~VP-3: Health check and fix~~ (removed 2026-11-16, see Amendments)

### VP-4: Planning page rows and drops (covers AC-12, AC-13, AC-14, AC-15)

- **Preconditions:** the same project on the board in a browser, with an epic in the Backlog above two features, filters cleared.
- **Expectations:** no epic row in any group; tallies and match counts leave epics out; a drop is saved where it was dropped; a ticket made an epic from the CLI leaves the Backlog without a reload.
- **Verified when:** the Backlog tally equals its visible rows, a feature dropped at the top of the Backlog is first in `diskette list sprint=none` order among non-epics after a reload, and `diskette edit <feature> --type epic` removes its row within a second.

### VP-5: Drawer crumb and New ticket modal (covers AC-8, AC-9, AC-10, AC-11)

- **Preconditions:** the same board in a browser at 1440 px and 390 px, light and dark themes.
- **Expectations:** an epic's drawer shows "No sprint" as plain text and `S` opens nothing; the New ticket modal disables Sprint when Type is Epic and clears a picked sprint.
- **Verified when:** in both themes and both widths, the epic's sprint crumb has no menu button and pressing `S` opens no menu; in the modal, picking a sprint and then Type Epic leaves Sprint disabled and reading "No sprint", Tab skips it, and Create files an epic with no sprint.

## Amendments

- 2026-11-16, implementation: VP-1 changed from "exits 1" to "exits 2" for each refused command. The CLI exits 2 on a refused write (`fail.ExitCode`); exit 1 is `diskette check` finding a problem.
- 2026-11-16, review: AC-17 removed, and AC-18 changed from "take each epic out of every sprint by clearing its `sprint` field and deleting its entries from every sprint file" to "clear each such epic's `sprint` field and leave every sprint file's lists as they are". A sprint file's lists are a log, and a ticket retyped to epic after it left a sprint is legally listed there; the user chose the sprint field only.
- 2026-11-16, review: VP-3 changed to the hand-edited epic and a retyped epic whose log entries stay, following the AC-17 and AC-18 change.
- 2026-11-16, review: AC-5 changed from "stays in a sprint" to "stays in a planned or active sprint", and AC-21 added: a ticket in a closed sprint cannot leave it, so "take it out of the sprint first" was a dead end there.
- 2026-11-16, review: AC-10 changed from "the plain text \"No sprint\", with no menu and no link" to "plain text with no menu, reading \"No sprint\", or the code of a sprint a hand edit left in the epic's file". Showing the code tells the user the file is wrong.
- 2026-11-16, review: AC-22 added. The Planning page's Type menu offered Epic, which emptied every group.
- 2026-11-16, review: AC-23 added. A Planning position counts no epic, while `diskette list sprint=none` prints epics.
- 2026-11-16, review: AC-16, AC-18, AC-19 and VP-3 removed, US-9 changed to the user's full control of hand edits, and the decision on the `epic` problem kind replaced. The user decided that ticket files are plain files under the user's control and that a check and repair for an epic in a sprint is not wanted; this supersedes the two sprint-field entries above.
