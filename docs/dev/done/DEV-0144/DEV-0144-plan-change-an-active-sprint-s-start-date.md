# Change an active sprint's start date

**Goal:** An active sprint's start can be changed to a date on or before today and on or before its end, from the board, the CLI, MCP and the API.

**Architecture:** `EditSprint` in `internal/domain/sprints.go` swaps its active-start refusal for two narrower ones (cleared, after today), so every caller follows. The CLI, MCP and doc texts are rewritten to match. The Edit sprint dialog unlocks Start for the active sprint and gives it the End field's required mark and field message.

**Tech stack:** Go (cobra, testscript txtar, the MCP Go SDK), Vue 3 with Vitest.

## Global constraints

- Conventional Commits subject only, no trailer of any kind; no ticket code, task number, criterion or spec reference in source, tests or commit messages.
- No em dash or en dash anywhere, comments and strings included.
- `gofmt -l .` prints nothing; `go vet ./...` and `go test ./...` pass; `npm --prefix web test` and `npm --prefix web run lint` pass.
- No class, lint suppression or rule exception added only to make lint pass.
- Servers run in the foreground and are stopped before the agent finishes.

## Code grounding

- Modify: `internal/domain/sprints.go`: `EditSprint`, the `case "active":` branch of its state switch and its doc comment.
  - Reuse: `fail.New(fail.Validation, ...)` as the existing refusals in `EditSprint` use it; `s.Now().Format("2006-01-02")` as `StartSprint` uses it for an unset start; the cleared-end check `end date is required for an active sprint` in the same branch is the model for the cleared-start one.
  - Shared defaults: the refusal "only its end can change once it has started" is removed; its callers are the tests `TestEditSprintChangesTheFieldsEachStateAllows` (`internal/domain/domain_test.go`), the refusal table in `internal/httpserver/writes_test.go` and `cmd/diskette/testdata/sprints.txtar` (`grep -rn "only its end can change" internal cmd web/src`).
  - Tests: extends `internal/domain/domain_test.go`; core (it decides which edits are written).
  - Layers: domain changes; the CLI (`sprintEditCmd` in `internal/cli/sprint.go`), MCP (`sprintEdit` in `internal/mcpserver/tools.go`) and API (the `PATCH` handler in `internal/httpserver/writes.go`) all call `EditSprint` and change only in text.
- Modify: `internal/cli/sprint.go`: `sprintEditCmd`, its `Long` and the `--start` flag text, worded as the spec's Design gives them.
  - Reuse: the `--end` flag text "last day, YYYY-MM-DD; not on a closed sprint" is the shape for `--start`.
  - Tests: `cmd/diskette/testdata/sprints.txtar`; peripheral (text and wiring).
- Modify: `internal/mcpserver/server.go`: the `sprint_edit` tool's `Description`.
  - Tests: none; `TestTheToolsAreNineteenAndNoneDeletes` in `internal/mcpserver/server_test.go` checks the tool names only, and no test reads tool descriptions. Peripheral (text).
- Modify: `internal/mcpserver/tools.go`: the `Start` field's `jsonschema` text on the `sprint_edit` input struct.
  - Reuse: the `End` field's text on the same struct.
  - Tests: `internal/mcpserver/server_test.go` already asserts a validation refusal from `sprint_edit` (around the `sprint_edit with %s` loop); extend it only if one of its cases sends a start to an active sprint.
- Modify: `web/src/composables/useSprintDialog.js`: `startLocked`, `endLocked` and `endRequired` renamed `isStartLocked`, `isEndLocked` and `isEndRequired` (the naming guide's `is` prefix for booleans), a new `isStartRequired`, a new module-level `startError`, `open`, `submit`, `takeTheirs`, the returned object and the `@returns` JSDoc.
  - Reuse: `isEndLocked`, `isEndRequired` and `endError` in the same file, line for line.
  - Shared defaults: the three renamed return keys are read by `SprintDialog.vue` and `web/tests/useSprintDialog.test.js` only (`grep -rn "startLocked\|endLocked\|endRequired" web/src web/tests`); both follow the renames.
  - Composable state: `startError` is a module-level `ref('')` beside `endError`, since the dialog's state is shared by its openers; no watcher, timer or listener is added.
  - Events and docs: no emit; the `@returns` JSDoc lists `startError` and `isStartRequired` in the order the object returns them.
  - Tests: extends `web/tests/useSprintDialog.test.js`; core (it decides what the dialog sends).
  - Layers: web only; the server rules are the domain change above.
- Modify: `web/src/components/planning/SprintDialog.vue`: the Start `TextField` gains `:required="isStartRequired"` and `:error-messages="startError"`, and the script destructures both.
  - Props: `errorMessages` comes to `TextField` from `makeControlProps` (`web/src/props/makeControlProps.js`), and `required` is a `defineProps` key of `TextField.vue` itself; the End field passes both the same way.
  - Reuse: the End `TextField` in the same template.
  - Tier and composition: unchanged container `Grid :columns="2" gap="default"` holding two `TextField` controls.
  - Classes: none added.
  - Icons: none.
  - Tests: a new `web/tests/SprintDialog.test.js` mounts the dialog and checks the Start field's bindings (enabled, required mark, message, closed lock), added by the review; the visible states are also checked in a real browser (VP-3).
- Test: `internal/domain/domain_test.go`: AC-1 to AC-6.
- Test: `internal/httpserver/writes_test.go`: the API refusal row for a future start on the active sprint.
- Test: `cmd/diskette/testdata/sprints.txtar`: the CLI saves a past start on the active sprint and refuses a future and a cleared one.
- Test: `web/tests/useSprintDialog.test.js`: AC-7, AC-8 and the closed-sprint lock.
- Test: `web/tests/SprintDialog.test.js`: the Start field's bindings on the active, closed and planned sprint.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-6 | VP-1 | Task 1, `internal/domain/domain_test.go` |
| US-2 | AC-11 | VP-2 | Task 1, `sprints.txtar`, `writes_test.go` |
| US-1 | AC-7 to AC-10, AC-12 | VP-3 | Task 2, `web/tests/useSprintDialog.test.js`, the browser check |

## Phase 1: The server rules and their texts

Every caller of `EditSprint` takes an active sprint's start under the new rules; testable with `go test ./...`.

### Task 1: `EditSprint` and the CLI, MCP and API texts

**Kind:** core (it decides which sprint edits are written)
**Breaking cases:** an active sprint with a stored start after today has only its end edited, which must save (targets a check on the stored start instead of the changed one); a start after both today and the end, which must give the end-before-start message (targets a reordered check).

**Files:**

- Modify: `internal/domain/sprints.go`, `internal/cli/sprint.go`, `internal/mcpserver/server.go`, `internal/mcpserver/tools.go`
- Test: `internal/domain/domain_test.go`, `internal/httpserver/writes_test.go`, `cmd/diskette/testdata/sprints.txtar`

**Interfaces:**

- Consumes: `(s *Service) EditSprint(ref string, e SprintEdit) (api.Sprint, error)`; `s.Now func() time.Time`, which domain tests replace; `wantRefusal(t, err, message, hint)` in `domain_test.go`.
- Produces: no new signature. New refusals: `start date is required for an active sprint` (no hint) and `start YYYY-MM-DD is after today` with the hint `an active sprint has already started`.

- [x] **Step 1: Write the failing tests.** In `TestEditSprintChangesTheFieldsEachStateAllows`, set `s.Now` to a day after the sprint's start and replace the active refusal with: a past start on or before the end saves and is returned; a start after today is refused with the AC-2 message and hint; a start after the end is refused with the end-before-start message; a cleared start is refused with the AC-4 message; a start after both today and the end gives the end-before-start message. Add a case where the active sprint's stored start is after `s.Now` (set it while planned, start the sprint, then move `s.Now` back) and only `End` is edited: it saves. In `TestEditSprintKeepsTheScopeListsAndTheRetro`, change the start of the active sprint before completing it and assert the `committed:` lines and their `at` times are byte for byte the same. In `writes_test.go`, replace the `{"start":"2026-11-04",...}` refusal row with a start far after today (such as `2999-01-01`, with an end after it) expecting `start 2999-01-01 is after today` and the hint. In `sprints.txtar`, the `--start 2026-11-05` edit on the active sprint succeeds and `grep '^start: 2026-11-05$'` finds it; add `! diskette sprint edit SPRINT-0003 --start 2999-01-01 --end 2999-01-31` with both stderr lines, and `! diskette sprint edit SPRINT-0003 --start ''` with `start date is required for an active sprint`; keep the help assertions and add one for `planned or active`.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/domain/ ./internal/httpserver/ ./cmd/diskette/`: the active-start cases fail on the old "only its end can change" refusal.
- [x] **Step 3: Implement.** The `case "active":` branch as the spec's Design shows; the doc comment; `Long` and the `--start` flag in `sprint.go`; the `sprint_edit` description in `server.go`; the `Start` field text in `tools.go`. All texts word for word from the spec's Design.
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/domain/ ./internal/httpserver/ ./cmd/diskette/ ./internal/mcpserver/`, then `gofmt -l . && go vet ./... && go test ./...`.
- [x] **Step 5: Commit.** `feat: change an active sprint's start date`

### Testing

- [x] **Unit** · `internal/domain/domain_test.go`: the cases in Step 1.
- [x] **Feature** · `cmd/diskette/testdata/sprints.txtar` and `internal/httpserver/writes_test.go`: the CLI and API paths through `EditSprint`.
- [x] **Verification** · Spec VP-1 and VP-2.

##### Manual *(covers VP-2)*

1. `go build -o /tmp/diskette-start ./cmd/diskette`
2. `rm -rf /tmp/sprint-start && mkdir /tmp/sprint-start && cd /tmp/sprint-start && git init -q && /tmp/diskette-start init --key ST --name Start`
3. `/tmp/diskette-start new "One" --points 3 && /tmp/diskette-start sprint new Week --start $(date -d '+1 day' +%F) --end $(date -d '+7 day' +%F) && /tmp/diskette-start sprint add SPRINT-0001 ST-0001 && /tmp/diskette-start sprint start SPRINT-0001`; expect the sprint active with tomorrow's start kept.
4. `cp docs/dev/sprints/SPRINT-0001-*.md /tmp/sprint-before.md`
5. `/tmp/diskette-start sprint edit current --end $(date -d '+8 day' +%F)`; expect it to save although the stored start is tomorrow.
6. `/tmp/diskette-start sprint edit current --start $(date -d '-1 day' +%F)`; expect `SPRINT-0001	docs/dev/sprints/...`.
7. `git diff --no-index /tmp/sprint-before.md docs/dev/sprints/SPRINT-0001-*.md`; expect only the `start:` and `end:` lines changed.
8. `/tmp/diskette-start sprint edit current --start $(date -d '+1 day' +%F); echo $?`; expect `error: start <tomorrow> is after today`, `hint: an active sprint has already started`, and a non-zero code.
9. `/tmp/diskette-start sprint edit current --start ''; echo $?`; expect `error: start date is required for an active sprint` and a non-zero code.
10. `/tmp/diskette-start sprint edit current --start $(date -d '+30 day' +%F); echo $?`; expect `error: end <end> is before start <start>`.
11. `/tmp/diskette-start sprint edit --help`; expect the new `Long` text and `--start` line.
12. Cleanup: `rm -rf /tmp/sprint-start /tmp/sprint-before.md /tmp/diskette-start`.

## Phase 2: The Edit sprint dialog

The dialog offers Start for the active sprint; testable with `npm --prefix web test` and in a browser.

### Task 2: `useSprintDialog` and `SprintDialog.vue`

**Kind:** core (it decides what the dialog sends)
**Breaking cases:** Start and End both cleared on the active sprint must show both messages and send nothing (targets an early return after the first message); a planned sprint with Start cleared must still save the clear (targets a `isStartRequired` that is true for planned sprints).

**Files:**

- Modify: `web/src/composables/useSprintDialog.js`, `web/src/components/planning/SprintDialog.vue`
- Test: `web/tests/useSprintDialog.test.js`

**Interfaces:**

- Consumes: `useSprintWrites().edit(code, edits, hash)`, mocked in the test file as the existing cases do.
- Produces: `useSprintDialog()` also returns `startError: Ref<string>` and `isStartRequired: ComputedRef<boolean>`; `isStartLocked` is true only for a closed sprint.

- [x] **Step 1: Write the failing tests.** In `useSprintDialog.test.js`: the lock test reads `[isStartLocked, isEndLocked, isStartRequired, isEndRequired]` and expects planned `[false, false, false, false]`, active `[false, false, true, true]`, closed `[true, true, false, false]`; "refuses a cleared Start on the active sprint without sending anything" (`startError` is `Start date is required`, no request); "marks a cleared Start and a cleared End together"; "still saves a cleared Start on a planned sprint"; "sends a changed start on the active sprint with the hash it opened with" (the edits are `{ start: ... }` only); the reopen and Take theirs cases also assert `startError` is cleared.
- [x] **Step 2: Run them, watch them fail.** `npm --prefix web test -- useSprintDialog`: the lock and Start cases fail.
- [x] **Step 3: Implement.** In `useSprintDialog.js`, mirror `isEndLocked`, `isEndRequired` and `endError` for Start as the spec's Design says; in `SprintDialog.vue`, pass `:required="isStartRequired"` and `:error-messages="startError"` to the Start field, written in the End field's attribute order.
- [x] **Step 4: Run them, watch them pass.** `npm --prefix web test`, then `npm --prefix web run lint`.
- [x] **Step 5: Commit.** `feat(web): edit the active sprint's start in the Edit sprint dialog`

### Testing

- [x] **Unit** · `web/tests/useSprintDialog.test.js`: the cases in Step 1.
- [x] **Feature** · N/A: happy-dom lays nothing out; the dialog is checked in a real browser (Manual below).
- [x] **Verification** · Spec VP-3.

##### Manual *(covers VP-3)*

1. `make web && go build -o /tmp/diskette-start ./cmd/diskette`
2. Make the scratch project as in Phase 1's Manual steps 2 and 3, then add a closed sprint: `/tmp/diskette-start sprint complete current && /tmp/diskette-start sprint new Next --start $(date -d '-3 day' +%F) --end $(date -d '+4 day' +%F) && /tmp/diskette-start sprint start SPRINT-0002`.
3. In the foreground, `cd /tmp/sprint-start && /tmp/diskette-start serve --port 0`, and open the printed URL at `/planning`.
4. Open SPRINT-0002's menu, Edit: expect Start enabled with the required mark, as End has; Tab from Name reaches Start, then End.
5. Set Start one day earlier and Save: expect the dialog to close and the header's days to change.
6. Edit again, clear Start, Save: expect "Start date is required" under Start and no request in the network panel.
7. Set Start to tomorrow and Save: expect a toast "start <tomorrow> is after today" and the dialog open with tomorrow's date still typed. Cancel.
8. Show the closed sprints and open SPRINT-0001's Edit: expect Start and End disabled.
9. With the page open, run `/tmp/diskette-start sprint edit current --start $(date -d '-5 day' +%F)` in another shell: expect the header to update without a reload.
10. Repeat step 4 in the dark theme and at 390 px wide; take a screenshot of the dialog in each theme.
11. Stop serve with Ctrl+C, then clean up as in Phase 1's Manual step 12.

## User Testing Guide

*Rehearsed 2026-11-20: driven once, 0 steps corrected and re-driven.*
*Needs you: nothing.*

### Setup

1. In the diskette checkout on this branch, build the web board and the binary:

   ```
   make web
   go build -o /tmp/diskette-start ./cmd/diskette
   ```

2. Make a scratch project:

   ```
   rm -rf /tmp/sprint-start
   mkdir /tmp/sprint-start
   cd /tmp/sprint-start
   git init -q
   /tmp/diskette-start init --key ST --name Start
   ```

3. File a ticket, plan a sprint that started two days ago, and start it:

   ```
   /tmp/diskette-start new "One" --points 3
   /tmp/diskette-start sprint new Week --start $(date -d '-2 day' +%F) --end $(date -d '+5 day' +%F)
   /tmp/diskette-start sprint add SPRINT-0001 ST-0001
   /tmp/diskette-start sprint start SPRINT-0001
   ```

### Walkthrough *(covers VP-1, VP-2, VP-3)*

1. Move the active sprint's start one day earlier:

   ```
   /tmp/diskette-start sprint edit current --start $(date -d '-3 day' +%F)
   ```

   Expect the code and the path:

   ```
   SPRINT-0001	docs/dev/sprints/SPRINT-0001-week.md
   ```

   Then read the file's start:

   ```
   grep '^start:' docs/dev/sprints/SPRINT-0001-week.md
   ```

   Expect the date from three days ago.

2. Try a start of tomorrow:

   ```
   /tmp/diskette-start sprint edit current --start $(date -d '+1 day' +%F)
   ```

   Expect the refusal, with tomorrow's date in place of `YYYY-MM-DD`:

   ```
   error: start YYYY-MM-DD is after today
   hint: an active sprint has already started
   ```

3. Start the board in the foreground:

   ```
   /tmp/diskette-start serve --port 0
   ```

   Open the printed URL and go to `/planning`.

4. Open SPRINT-0001's menu and choose Edit. Expect Start enabled with the required mark, as End has.
5. Set Start one day earlier and Save. Expect the header's days to change.
6. Edit again, clear Start and Save. Expect "Start date is required" under Start.
7. Set Start to tomorrow and Save. Expect the toast "start YYYY-MM-DD is after today", with tomorrow's date, and the dialog still open. Cancel.

### Cleanup

1. Stop serve with Ctrl+C.
2. Remove the scratch project and the binary:

   ```
   rm -rf /tmp/sprint-start /tmp/diskette-start
   ```
