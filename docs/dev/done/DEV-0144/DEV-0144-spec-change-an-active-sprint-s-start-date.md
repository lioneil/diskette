# Change an active sprint's start date

An active sprint's start date can be changed from the Edit sprint dialog, `diskette sprint edit --start`, the MCP `sprint_edit` tool and `PATCH /api/v1/sprints/{code}`, to any date on or before today and on or before its end. A sprint that began on another day than planned then records the day the work began, and the readers of the start count from that day: the Planning page's sprint header (`sprintDays` in `web/src/composables/useSprintDays.js`), the board's Done column when it shows the active sprint (`windowStart` in `web/src/composables/useDoneWindow.js`), and the sprint list. The burndown (DEV-0055, not built yet) will read it too. A closed sprint keeps its dates, as today.

## Decisions

- **Today is the server's date.** The new start is compared with `s.Now()` formatted as `2006-01-02`, the date `StartSprint` gives an unset start. The dialog sends the typed date and toasts the server's refusal. The browser's own idea of today is DEV-0079's change.
- **The checks keep today's order, then add the active rules.** The date format is checked first, then "end before start" for any edit that sends a date, then the state rules. For an active sprint whose start changes, a cleared start is refused with "start date is required for an active sprint", then a start after today with "start 2026-11-21 is after today" and the hint "an active sprint has already started". A start after both today and the end therefore gets the end-before-start refusal.
- **Only a changed start is checked against today.** `StartSprint` keeps a future start that was set while planned, so an active sprint can hold one. Its name, goal and end still change, and sending the start it already has is no change. Rejected: checking the stored start on every edit, which would refuse an end change on such a sprint.
- **Start gets the End field's treatment from DEV-0075.** In the dialog, for the active sprint, Start is required: it shows the required mark, and a cleared Start shows "Start date is required" under the field and sends nothing, as a cleared End shows "End date is required". The ticket's Additional Information set this, since DEV-0075 shipped first. The after-today and after-end refusals stay the server's and are toasted.
- **The scope lists stay as they are.** A changed start rewrites only the `start:` line; `committed`, `added` and their `at` times are kept, as the ticket's Out of Scope says.

## User Stories

**US-1. As someone running a sprint**, _I want to change its start date after it has started_, **so that** _the sprint records the day the work began_. Where: this ticket.

**US-2. As an agent or a script that edits sprints**, _I want the CLI, MCP and API to take the same change under the same rules_, **so that** _a sprint's start can be corrected without the board_. Where: this ticket.

## Acceptance Criteria

- AC-1: When an active sprint's start is changed to a valid date on or before today and on or before its end, the sprint service shall write the new start to the sprint file and keep its `committed` and `added` lists, their `at` times, its end, name, goal and Retro section unchanged. (US-1, US-2)
- AC-2: If an active sprint's start is changed to a date after today, then the sprint service shall refuse the edit with "start 2026-11-21 is after today" and the hint "an active sprint has already started", and write nothing. (US-1, US-2)
- AC-3: If an active sprint's start is changed to a date after its end, then the sprint service shall refuse the edit with the existing "end 2026-11-20 is before start 2026-11-21" and write nothing. (US-1, US-2)
- AC-4: If an active sprint's start is cleared, then the sprint service shall refuse the edit with "start date is required for an active sprint" and write nothing. (US-1, US-2)
- AC-5: While a sprint is active and its file holds a start after today, when only its name, goal or end is edited, the sprint service shall save the edit. (US-1)
- AC-6: The sprint service shall change a planned sprint's start and end as it does today, and refuse a changed date on a closed sprint with "SPRINT-0003 is closed" and the hint "a closed sprint keeps its dates". (US-1, US-2)
- AC-7: When a writer opens the Edit sprint dialog on the active sprint, the dialog shall enable its Start field and mark it required. (US-1)
- AC-8: If Start is empty when the Edit sprint dialog on the active sprint is saved, then the dialog shall show "Start date is required" under the field and send nothing. (US-1)
- AC-9: If the server refuses a start sent from the Edit sprint dialog, then the dialog shall toast the server's message and stay open with the typed values. (US-1)
- AC-10: When the Edit sprint dialog opens on a closed sprint, the dialog shall disable its Start and End fields, as today. (US-1)
- AC-11: The `diskette sprint edit` command, the MCP `sprint_edit` tool and `PATCH /api/v1/sprints/{code}` shall apply AC-1 to AC-6, and the command's long help, its `--start` flag text, the `sprint_edit` description, its `start` field text and the `EditSprint` doc comment shall say that start and end change while a sprint is planned or active. (US-2)
- AC-12: When an active sprint's start changes from the CLI, an agent or another browser, the Planning page shall show the sprint's new days in its header without a reload. (US-1)

## Design

### Domain: `EditSprint` in `internal/domain/sprints.go`

The `case "active":` branch of the state switch drops the "only its end can change once it has started" refusal and gains, ahead of the existing cleared-end check:

    if startChanges && *e.Start == "" {
        return fail.New(fail.Validation, "start date is required for an active sprint", "")
    }
    if startChanges && *e.Start > s.Now().Format("2006-01-02") {
        return fail.New(fail.Validation, "start "+*e.Start+" is after today", "an active sprint has already started")
    }

The format check and the end-before-start check above the switch are unchanged, and so is the write path: `d.SetTime("start", *e.Start)` already runs when `startChanges`. The doc comment says that name and goal change in any state, start and end while the sprint is planned or active, that an active sprint keeps both dates set and its start on or before today, and that a closed sprint keeps its dates; the sentence about the burndown counting from the start goes.

Tests extend `TestEditSprintChangesTheFieldsEachStateAllows` (the active refusal becomes a saved change, plus the three refusals and AC-5) and `TestEditSprintKeepsTheScopeListsAndTheRetro` (a start change on the active sprint keeps the scope lines byte for byte) in `internal/domain/domain_test.go`, with `s.Now` set so that "today" is known.

### CLI, MCP and API text

- `internal/cli/sprint.go`, `sprintEditCmd`: `Long` reads "Name and goal change in any state. Start and end change while the sprint is planned or active, and a closed sprint keeps its dates. An active sprint's start and end stay set, and its start stays on or before today. An empty --goal, --start or --end clears the field." The `--start` flag reads "first day, YYYY-MM-DD, or empty to clear; not on a closed sprint", the shape the `--end` flag has.
- `internal/mcpserver/server.go`: the `sprint_edit` description reads "Change a sprint's name, goal, start or end; a field left out is kept. Name and goal change in any state, and start and end while the sprint is planned or active; an active sprint's start stays on or before today. Send the hash sprint_get returned as expected_hash."
- `internal/mcpserver/tools.go`: the `sprint_edit` input's `Start` field reads "the first day, YYYY-MM-DD, or empty to clear; not on a closed sprint".
- `PATCH /api/v1/sprints/{code}` (`editSprint` in `internal/httpserver/writes.go`) passes the fields to `EditSprint` and has no text of its own; it follows the domain.

Tests: `cmd/diskette/testdata/sprints.txtar` turns the active-start refusal into a saved change and adds the after-today and cleared refusals (the after-today case uses a far future start with a far future end, since the script runs on the real clock); `internal/httpserver/writes_test.go` swaps the refusal row for the after-today one; the MCP test file gains a case only if one already covers `sprint_edit` refusals.

### Web: `useSprintDialog.js` and `SprintDialog.vue`

- `web/src/composables/useSprintDialog.js`: the dialog's boolean flags follow the naming guide's `is` prefix (`docs/wiki/coding/javascript/naming.md`), so `startLocked`, `endLocked` and `endRequired` are renamed `isStartLocked`, `isEndLocked` and `isEndRequired`. `isStartLocked` becomes `sprint.value?.state === 'closed'`, as `isEndLocked` is; a new `isStartRequired` is `sprint.value?.state === 'active'`, as `isEndRequired` is; a new module-level `startError` ref beside `endError` is set to "Start date is required" by `submit` when `isStartRequired` and Start is empty, and cleared by `open` and `takeTheirs`, exactly where `endError` is. `submit` returns before sending when any field message is set. The `@returns` JSDoc gains `startError` and `isStartRequired` and follows the renames.
- `web/src/components/planning/SprintDialog.vue`: the Start `TextField` gains `:required="isStartRequired"` and `:error-messages="startError"`, matching the End field, and both fields read the renamed flags.
- Tests extend `web/tests/useSprintDialog.test.js`: the lock test reads all four computeds per state, and new cases cover a cleared Start on the active sprint, Start and End cleared together, a changed start sent as the only edit with the opening hash, and the Start message cleared on reopen and on Take theirs.

The dialog's copy after the change: the title "Edit SPRINT-0005" or "Plan a sprint", the labels Name, Start, End and Goal, the messages "Sprint name is required", "Start date is required" and "End date is required", and the buttons Cancel and Save.

### Live updates

Unchanged code: a sprint file change already reaches the Planning page through the events stream, since `onEvent` in `web/src/composables/useLiveUpdates.js` reloads the sprints on every event, as for a changed end today. AC-12 is checked in the browser.

## Verification Plan

### VP-1: The domain rules (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-6)

- **Preconditions:** the branch checked out.
- **Expectations:** an active sprint takes a past start and keeps its scope lists and Retro; a future start, a start after the end and a cleared start are refused with the messages above; an end edit on an active sprint with a future stored start saves; planned and closed sprints behave as today.
- **Verified when:** `go test ./internal/domain/ -run 'TestEditSprint'` passes and the test file asserts each message and hint.

### VP-2: CLI, MCP and API (covers AC-11)

- **Preconditions:** the branch's binary built to a scratch path; a scratch project with a sprint started from it.
- **Expectations:** `diskette sprint edit current --start <yesterday>` saves and the file's `start:` line changes while its `committed:` block does not; `--start <tomorrow>` and `--start ''` are refused with the AC-2 and AC-4 messages; the help, the flag and the MCP texts read as the Design says.
- **Verified when:** `go test ./...` passes (the txtar script, `writes_test.go`, the MCP tests), the scratch run prints the expected lines and exit codes, `git diff --no-index` of the sprint file before and after shows only the `start:` line, and `diskette sprint edit --help` shows the new `Long` and `--start` texts.

### VP-3: The Edit sprint dialog (covers AC-7, AC-8, AC-9, AC-10, AC-12)

- **Preconditions:** the scratch project with an active sprint and a closed one; `diskette serve` running in the foreground; the Planning page open in a browser.
- **Expectations:** the active sprint's dialog has an enabled, required Start; an earlier start saves and the header's days change; a cleared Start shows "Start date is required" and sends nothing; tomorrow's date is toasted with "start <date> is after today" and the dialog keeps the typed values; the closed sprint's dialog has Start and End disabled; a start changed from the CLI while the page is open shows in the header without a reload. The dialog reads the same in the dark theme and at 390 px, and Tab reaches Start between Name and End.
- **Verified when:** `npm --prefix web test` passes, and each expectation is observed in the browser and recorded with a screenshot of the active sprint's dialog in both themes.

## Amendments

- 2026-11-20, review: AC-8 changed from "If Start is cleared in the Edit sprint dialog on the active sprint" to "If Start is empty when the Edit sprint dialog on the active sprint is saved". The dialog requires both dates of an active sprint on every save, as it has required End since DEV-0075, so an active sprint whose file lost its start by a hand edit asks for one before any other change saves; the CLI, MCP and API check only a changed start.
