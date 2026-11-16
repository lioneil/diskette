# Keep epics out of sprints and out of the Planning page's rows

**Goal:** an epic never joins a sprint through any write path, the Planning page lists no epic, the server's group order matches the page, and the board's New ticket modal and drawer offer no sprint to an epic.

**Architecture:** One domain helper, `sprintRule`, called by `Create`, `Update` and `AddToSprint`, refuses a write that would leave an epic in a sprint; the CLI, MCP and HTTP layers reach it through those functions and change only their help text. `groupRows` skips epics. A hand edit that gives an epic a sprint stands: `check` and `doctor` gain nothing. On the web, `usePlanningGroups` filters epics once, `useTicketBreadcrumbs` gives an epic no sprint menu, and the New ticket modal disables its Sprint `SelectButton` while Type is Epic.

**Tech stack:** Go (cobra CLI, the MCP Go SDK, `net/http`), Vue 3 single-file components, Vitest with happy-dom.

## Global constraints

- Conventional Commits subject only, no trailer of any kind; no ticket code, task number, criterion or spec reference in source, tests or commit messages.
- No em dash or en dash anywhere, comments included.
- A new `Flex` or `Grid` that replaces markup with no gap passes `gap="none"` (`makeLayoutProps` defaults `gap` to `default`, 12 px). This plan adds none.
- When a shared default changes, update every caller that spelled out the old value, and check every caller that relied on it. `SelectButton`'s new `disabled` defaults to `false`, so its callers (`NewTicketModal.vue`, `TicketLinks.vue`) keep today's behaviour.
- Never add a class, a lint suppression or a rule exception only to make lint pass.
- Every visible change is one the user approved: the drawer's sprint crumb on an epic reads "No sprint" as plain text, and the New ticket modal's Sprint field is disabled while Type is Epic. Any other visible difference is a regression.
- Before any Vue component is written, the user approves its pseudo-code shape (Phase 0).
- Servers run in the foreground and are stopped before an agent finishes; none is left running.
- Go: `go vet ./... && go test ./...` pass. Web: `cd web && npm run lint && npm run lint:rules && npm test && npm run build` pass.
- Error messages are plain statements in the domain's style: "DEV-0094 is an epic", "an epic cannot join a sprint", "DEV-0042 is in SPRINT-0004".

## Code grounding

- Modify: `internal/domain/sprints.go`: a new `sprintRule` beside `joinable`, and `AddToSprint`'s check loop calls it for each loaded ticket before `setSprint`.
  - Reuse: `joinable` and `leavable` in the same file are the model: small refusals returning `fail.New(fail.Validation, message, hint)`. `checkParent` in `validate.go` already refuses by the literal type `"epic"` ("an epic cannot have a parent"), so the rule names `"epic"` the same way.
  - Tests: extends `internal/domain/domain_test.go` with `wantRefusal` (line 1569) and `setup` (line 22); core.
  - Layers: the server's domain changes; the CLI (`internal/cli/sprint.go` `sprintAddCmd`), MCP (`internal/mcpserver/tools.go` `sprintAdd`) and nothing in HTTP (no `sprint add` route) call `AddToSprint` unchanged.
- Modify: `internal/domain/create.go`: `Create` calls `sprintRule("", "", in.Type, "", in.Sprint)` right after the `first(checkTitle(...), ...)` field checks and before `joinable`.
  - Layers: `diskette new` (`internal/cli/new.go`), MCP `ticketCreate` (`internal/mcpserver/tools.go:143`) and `POST /api/v1/tickets` (`internal/httpserver/writes.go` `create`, line 157) call `Create` unchanged.
- Modify: `internal/domain/update.go`: `Update` calls `sprintRule(code, d.Get("type"), typ, d.Get("sprint"), sprintNow)` after the `joinable` and `leavable` block (today lines 65 to 76), where `typ` is the existing `pick(e.Type, d.Get("type"))` and `sprintNow` is `*e.Sprint` when `e.Sprint` is set (already resolved by `joinable`, so `current` compares as its code) and `d.Get("sprint")` otherwise.
  - Layers: `diskette edit` (`internal/cli/edit.go`), MCP `ticketUpdate` (`tools.go:150`) and `PATCH /api/v1/tickets/{code}` (`writes.go` `edit`, line 170) call `Update` unchanged.
- Modify: `internal/domain/move.go`: `groupRows` (line 218) skips a listed ticket whose `Type` is `"epic"`.
  - Reuse: the loop already skips resolved columns for the Backlog; the epic skip is one more `continue`, for every group.
  - Tests: `internal/domain/domain_test.go`, beside `TestPositionAtTheTop` (line 2118); core.
- Modify: `internal/cli/sprint.go` (`sprintAddCmd`), `internal/cli/new.go:46` and `internal/cli/edit.go:109` (the `--sprint` flags), `internal/mcpserver/tools.go` (the `Sprint` fields of `createInput`, line 65, and `updateInput`, line 80) and `internal/mcpserver/server.go:45` (the `sprint_add` description): help text only.
  - Layers: CLI and MCP help; the HTTP API has no help text.
- Modify: `web/src/composables/usePlanningGroups.js`: a `withoutEpics` computed, `ordered` without `type: 'epic'`, which `bySprint` and `backlogRows` read; the JSDoc says epics are left out of every group.
  - Reuse: the one place every Planning count comes from: `rowsFor` feeds `tally`, `tallyAfter`, `completion`, `usePlanningFilter`'s `matchText` and `shownRowsFor`, `usePlanningNoMatch` and `usePlanningRowMoves`.
  - Composable state: unchanged; the composable holds no state of its own.
  - Events and docs: the `@returns` JSDoc and the leading comment name the epic rule.
  - Tests: extends `web/tests/usePlanningGroups.test.js` (its `ticket` factory and `seed`); core.
  - Layers: the server's group order changes in `groupRows` (above).
- Modify: `web/src/composables/useTicketBreadcrumbs.js`: `menus.sprint` is `null` for an epic, as `menus.epic` already is (line 74).
  - Reuse: `TicketBreadcrumbs.vue` already computes `sprintItems` as `canWrite.value ? menus.value.sprint : null` and makes the chip read-only when there are no items and no link, so the component's script needs no change; `useFieldChip`'s `open` does nothing when the chip has no trigger, which is how `Shift+E` opens nothing on an epic today.
  - Events and docs: the `@returns` JSDoc says the sprint menu is null for an epic.
  - Tests: extends `web/tests/useTicketBreadcrumbs.test.js` (its `setup` and the epic tickets at lines 10 and 11); core.
- Modify: `web/src/components/ticket/TicketBreadcrumbs.vue`: the leading comment only, which says an epic has no epic menu; it now also says an epic has no sprint menu.
  - Tier and composition: molecule, unchanged.
- Modify: `web/src/components/controls/SelectButton.vue`: a `disabled` prop bound to `ControlField` and to the native `Button`.
  - Props: `disabled: { type: Boolean, default: false }` declared on its own, as `SearchInput.vue` (line 28) declares it and binds it to its field (line 57). `makeControlProps` is not spread: its `label` is visible text above a control, while `SelectButton`'s `label` is an accessible name, and `SelectButton` draws no hint and no details line.
  - Reuse: `ControlField` already declares `disabled` and draws `control-field-disabled`; `Button.vue` styles `.button:disabled`.
  - Tier and composition: atom, unchanged; `ControlField`, `Button`, `Flex`, `Block`.
  - Classes: none added.
  - Events and docs: the new prop gets a JSDoc comment.
  - Shared defaults: callers `NewTicketModal.vue` and `TicketLinks.vue`; the default `false` keeps both as they are.
  - Tests: peripheral; covered by the User Testing Guide (the disabled look and Tab order need a real browser).
- Modify: `web/src/composables/useNewTicketModal.js`: `pick('type', 'epic')` also clears `form.sprint`; a new `isDisabled(field)` returns true for `'sprint'` while `form.type` is `'epic'`.
  - Events and docs: the `@returns` JSDoc names `isDisabled`.
  - Composable state: unchanged; the form is already module-level state.
  - Tests: extends `web/tests/useNewTicketModal.test.js`; core.
- Modify: `web/src/components/board/NewTicketModal.vue`: the `SelectButton` binds `:disabled="isDisabled(s.field)"`.
  - Tier and composition: container, unchanged.
- Test: `internal/domain/domain_test.go`, `internal/mcpserver/server_test.go`, `internal/httpserver/writes_test.go`, `web/tests/usePlanningGroups.test.js`, `web/tests/useTicketBreadcrumbs.test.js`, `web/tests/useNewTicketModal.test.js`.

**Confidence.** High for the domain work: it mirrors a function in the same file. High for the Planning filter: every count reads `rowsFor`. Medium for the drawer: the claim that `open('sprint')` does nothing on a read-only chip rests on `useFieldChip`'s `open` (`element.value?.click()`) and the read-only branch of `FieldChip.vue` rendering no `ref="trigger"`; Task 6's test and the browser check prove it. Untested while planning: every code snippet below.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2 | VP-1, VP-2 | Task 1, `internal/domain/domain_test.go`, `internal/mcpserver/server_test.go` |
| US-2 | AC-1, AC-3, AC-4 | VP-1, VP-2 | Task 1, `internal/domain/domain_test.go`, `internal/mcpserver/server_test.go`, `internal/httpserver/writes_test.go` |
| US-3 | AC-5, AC-6, AC-21 | VP-1 | Task 1, Task 8, `internal/domain/domain_test.go` |
| US-4 | AC-8, AC-9 | VP-5 | Task 7, `web/tests/useNewTicketModal.test.js`, User Testing Guide |
| US-5 | AC-10, AC-11 | VP-5 | Task 6, `web/tests/useTicketBreadcrumbs.test.js`, User Testing Guide |
| US-6 | AC-12, AC-13, AC-22 | VP-4 | Task 5, Task 8, `web/tests/usePlanningGroups.test.js`, `web/tests/usePlanningView.test.js` |
| US-7 | AC-14, AC-23 | VP-4 | Task 2, Task 8, `internal/domain/domain_test.go` |
| US-9 | AC-7 | VP-1 | Task 1, `internal/domain/domain_test.go` |
| US-10 | AC-20, AC-23 | VP-1, VP-2 | Task 4, Task 8 |

## Phase 0: Component shape

The pseudo-code shape of `SelectButton.vue`, `NewTicketModal.vue` and the comment change in `TicketBreadcrumbs.vue` is approved by the user before Task 6's comment edit and Task 7 start. Approved on 2026-11-16; the shape is in this ticket's `progress/shapes.md`. No mockup: the only new look is `ControlField`'s existing disabled style on the modal's Sprint field. Phase 1 needs no approval and runs while the shape is reviewed.

## Phase 1: The server keeps epics out of sprints

The domain rule, the group order and the help text. This phase is complete and testable from the CLI, MCP and API without the web changes.

### Task 1: The epic rule in `Create`, `Update` and `AddToSprint`

**Kind:** core (the rule every write path depends on)
**Breaking cases:** `diskette edit DEV-0042 --type epic --sprint ""` on a ticket in a planned sprint saves (targets a rule that reads the old sprint and refuses a type change that also clears it); an unrelated `--title` edit on an epic whose file was given `sprint: SPRINT-0001` by hand saves (targets a rule that checks the state after the write without asking whether the write changed the type or the sprint)

**Files:**

- Modify: `internal/domain/sprints.go`, `internal/domain/create.go`, `internal/domain/update.go`
- Test: `internal/domain/domain_test.go`, `internal/mcpserver/server_test.go`, `internal/httpserver/writes_test.go`

**Interfaces:**

- Consumes: `fail.New(kind fail.Kind, message, hint string) *fail.Error`; `(s *Service) joinable(ref string) (string, error)`; `(s *Service) leavable(code, current string) error`; `wantRefusal(t *testing.T, err error, message, hint string)` in the domain tests.
- Produces: `func sprintRule(code, typeWas, typeNow, sprintWas, sprintNow string) error`.

The rule, since its precedence is the decision:

    // sprintRule refuses a write that would leave an epic in a sprint. code is empty for a ticket not yet created.
    // Only a write that changes the type or the sprint is checked, so an unrelated edit to an epic that a hand edit
    // left in a sprint still saves; diskette check reports that file.
    func sprintRule(code, typeWas, typeNow, sprintWas, sprintNow string) error {
        if typeNow != "epic" || sprintNow == "" || (typeNow == typeWas && sprintNow == sprintWas) {
            return nil
        }
        const join = "put its tickets in the sprint instead"
        switch {
        case code == "":
            return fail.New(fail.Validation, "an epic cannot join a sprint", join)
        case sprintNow != sprintWas:
            return fail.New(fail.Validation, code+" is an epic", join)
        default:
            return fail.New(fail.Validation, code+" is in "+sprintNow, "take it out of the sprint first")
        }
    }

- [x] **Step 1: Write the failing tests** in `internal/domain/domain_test.go`, each building its tickets with `s.Create` and `s.NewSprint(SprintInput{Name: "One"})`:
  - `TestSprintAddRefusesAnEpicAndWritesNothing`: an epic and a feature in no sprint; `s.AddToSprint(one.Code, []string{feature.Code, epic.Code})` gives `wantRefusal(t, err, epic.Code+" is an epic", "put its tickets in the sprint instead")`, and `snapshot` before and after is equal (no file changed).
  - `TestCreateRefusesAnEpicWithASprint`: `s.Create(NewTicket{Title: "E", Type: "epic", Sprint: one.Code})` gives `wantRefusal(t, err, "an epic cannot join a sprint", "put its tickets in the sprint instead")`.
  - `TestEditRefusesASprintOnAnEpic`: `s.Update(epic.Code, Edit{Sprint: str(one.Code)})` gives `wantRefusal(t, err, epic.Code+" is an epic", "put its tickets in the sprint instead")`.
  - `TestEditRefusesTheEpicTypeInASprint`: a feature created with `Sprint: one.Code`; `s.Update(f.Code, Edit{Type: str("epic")})` gives `wantRefusal(t, err, f.Code+" is in "+one.Code, "take it out of the sprint first")`.
  - `TestEditToEpicThatClearsTheSprintSaves`: the same feature; `s.Update(f.Code, Edit{Type: str("epic"), Sprint: str("")})` returns a ticket with `Type == "epic"` and `Sprint == ""`.
  - `TestUnrelatedEditOnAnEpicInASprintSaves`: an epic whose file is rewritten with `writeFile` to hold `sprint: SPRINT-0001`; `s.Update(epic.Code, Edit{Title: str("Renamed")})` returns no error.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/domain -run 'Epic|EpicType' -v` → the refusal tests fail with "no error, want ..." from `wantRefusal`; the two saving tests pass already, which is expected (they guard the rule's limits).
- [x] **Step 3: Implement.** Add `sprintRule` to `internal/domain/sprints.go` below `leavable`. In `AddToSprint`'s loop over `tickets`, call `sprintRule(t.Code, t.Doc.Get("type"), t.Doc.Get("type"), t.Doc.Get("sprint"), sprint)` first and return its error. In `Create`, return `sprintRule("", "", in.Type, "", in.Sprint)` when it is not nil, right after the `first(...)` field checks. In `Update`, after the `leavable` block, compute `sprintNow` (`*e.Sprint` when `e.Sprint != nil`, else `d.Get("sprint")`) and return `sprintRule(code, d.Get("type"), typ, d.Get("sprint"), sprintNow)` when it is not nil.
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/domain -v -run 'Epic'` → PASS.
- [x] **Step 5: The MCP and HTTP callers.** In `internal/mcpserver/server_test.go`, add a test that creates an epic and a planned sprint, calls `sprint_add` with the epic's code and checks `isError` is true and the result's message is `"<epic code> is an epic"`, using the file's `call` helper. In `internal/httpserver/writes_test.go`, add one row to `TestBadWritesAreRefusedWithTheirStatus`'s table after creating a sprint in the test's setup: `POST /api/v1/tickets` with `{"title":"E","type":"epic","sprint":"SPRINT-0001"}` returns `422` and `{"error":{"code":"validation","message":"an epic cannot join a sprint","hint":"put its tickets in the sprint instead"}}`. Run `go test ./internal/mcpserver ./internal/httpserver` → PASS.
- [x] **Step 6: Commit.** `feat: refuse to put an epic in a sprint`

### Task 2: Leave epics out of the server's Planning groups

**Kind:** core (the order a Planning drop is saved in)
**Breaking cases:** a Backlog of an epic ranked first, then features B and A; dropping A at the page's position 1 saves it after B (targets a `groupRows` that still counts the epic, where position 1 is B's place, so A is saved above B). A drop at position 0 cannot show the defect: the epic and the first feature are both above it.

**Files:**

- Modify: `internal/domain/move.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**

- Consumes: `(s *Service) groupRows(sprint string) ([]rankRow, error)`, where each listed `api.Ticket` has `Code`, `Rank`, `Column` and `Type`.
- Produces: no new signature.

- [x] **Step 1: Write the failing test** `TestBacklogPositionCountsNoEpic`: an epic ranked first, then features A and B in no sprint; drop A at the page's position 1 with `s.Update(a.Code, Edit{Position: at(1)})`; then `listedCodes(t, s, "")` with the epic's code removed reads `[B, A]`. That order is the key assertion.
- [x] **Step 2: Run it, watch it fail.** `go test ./internal/domain -run TestBacklogPositionCountsNoEpic -v` → FAIL: `backlog order [A B], want [B A]`.
- [x] **Step 3: Implement.** In `groupRows`, `continue` when `l.Type == "epic"`, before the resolved-column check; update its comment: "Epics are in no group."
- [x] **Step 4: Run it, watch it pass.** `go test ./internal/domain -v` → PASS, the existing `TestPosition*` tests included.
- [x] **Step 5: Commit.** `fix: place a Planning drop among the group's rows without epics`

### ~~Task 3: The `epic` problem in `check` and `doctor --fix`~~

Removed on 2026-11-16: the user decided the ticket files stay under the user's control, so no check or repair for an epic in a sprint. Its commit `1da85cf` is reverted by `ebc9b81`.

### Task 4: Help text

**Kind:** peripheral (help strings)
**Breaking cases:** N/A: text only.

**Files:**

- Modify: `internal/cli/sprint.go`, `internal/cli/new.go`, `internal/cli/edit.go`, `internal/mcpserver/tools.go`, `internal/mcpserver/server.go`

- [x] **Step 1: Write the text.**
  - `sprintAddCmd` gains `Long: "Put tickets in a sprint. Every code is checked before any ticket changes, and an epic cannot join a sprint: put its tickets in it instead."`
  - `new.go` `--sprint`: `"sprint code, or current for the active sprint; an epic cannot join one"`.
  - `edit.go` `--sprint`: `"sprint code, current for the active sprint, or empty to clear; an epic cannot join one"`.
  - `tools.go` `createInput.Sprint` jsonschema: `"a sprint code, or current for the active sprint; an epic cannot join a sprint"`; `updateInput.Sprint`: `"a sprint code, current for the active sprint, or empty to clear; an epic cannot join a sprint"`.
  - `server.go` `sprint_add` description: `"Put tickets in a sprint. An epic cannot join a sprint: put its tickets in it instead."`
- [x] **Step 2: Run** `go vet ./... && go test ./...` → PASS. Covered by: User Testing Guide step 9.
- [x] **Step 3: Commit.** `docs: say an epic cannot join a sprint in the CLI and MCP help`

### Testing

- [x] **Unit** · `internal/domain/domain_test.go`: the six epic rule tests and `TestBacklogPositionCountsNoEpic`.
- [x] **Feature** · `internal/mcpserver/server_test.go`: `sprint_add` refuses an epic; `internal/httpserver/writes_test.go`: `POST /api/v1/tickets` with an epic and a sprint returns 422 with the message and hint.
- [x] **Verification** · Spec VP-1 and VP-2 (VP-3 was removed after it ran), driven on 2026-11-16 with the branch binary in a scratch project; `go test -count=1 ./...` passed in every package.
  - AC-1: pass (VP-1, VP-2)
  - AC-2: pass (VP-1)
  - AC-3: pass (VP-1, VP-2)
  - AC-4: pass (VP-1, VP-2)
  - AC-5: pass (VP-1)
  - AC-6: pass (VP-1)
  - AC-7: pass (VP-1)
  - AC-20: pass (VP-1; the MCP descriptions by reading `internal/mcpserver/server.go` and `tools.go`)
  - AC-21: pass (VP-1, by `TestEditToEpicInAClosedSprintKeepsItsType`, added after the review)
  - AC-23: pass (VP-1, `diskette edit --help` and `updateInput.Position` read on 2026-11-16)

##### Manual *(covers VP-1, VP-2)*

1. Build the branch: `go build -o /tmp/diskette ./cmd/diskette` from `/storage/development/lioneil/diskette`.
2. Make a scratch project: `rm -rf /tmp/epic-check && mkdir /tmp/epic-check && cd /tmp/epic-check && git init -q && /tmp/diskette init --key ABC`.
3. Seed it: `/tmp/diskette sprint new "One"`, `/tmp/diskette new "Epic" --type epic`, `/tmp/diskette new "In sprint" --sprint SPRINT-0001`, `/tmp/diskette new "Free"`, `/tmp/diskette new "Hand edited" --type epic`. The codes are ABC-0001 to ABC-0004.
4. Run `/tmp/diskette sprint add SPRINT-0001 ABC-0003 ABC-0001`. Expect exit 2 and `ABC-0001 is an epic` with the hint `put its tickets in the sprint instead`; `/tmp/diskette show ABC-0003` shows no sprint.
5. Run `/tmp/diskette new "E2" --type epic --sprint SPRINT-0001`. Expect exit 2 and `an epic cannot join a sprint`.
6. Run `/tmp/diskette edit ABC-0001 --sprint SPRINT-0001`. Expect exit 2 and `ABC-0001 is an epic`.
7. Run `/tmp/diskette edit ABC-0002 --type epic`. Expect exit 2 and `ABC-0002 is in SPRINT-0001` with the hint `take it out of the sprint first`. Then `/tmp/diskette edit ABC-0002 --type epic --sprint ""`. Expect exit 0, and `/tmp/diskette show ABC-0002` shows type epic and no sprint.
8. Add `sprint: SPRINT-0001` by hand to ABC-0004's frontmatter (`/tmp/diskette find ABC-0004` prints its column and then the file's path). Run `/tmp/diskette edit ABC-0004 --title "Hand edited epic"`. Expect exit 0.
9. Run `/tmp/diskette sprint add --help`, `/tmp/diskette new --help` and `/tmp/diskette edit --help`. Expect each to say an epic cannot join a sprint.
10. Run `/tmp/diskette check`. Expect `no problems`: the hand edit stands.
11. MCP and API (VP-2): from `/tmp/epic-check`, run `/tmp/diskette serve --port 7799` in the foreground in a second terminal; `curl -s -X POST localhost:7799/api/v1/tickets -H 'Content-Type: application/json' -d '{"title":"E3","type":"epic","sprint":"SPRINT-0001"}'`. Expect `{"error":{"code":"validation","message":"an epic cannot join a sprint","hint":"put its tickets in the sprint instead"}}`. `curl -s -X PATCH localhost:7799/api/v1/tickets/ABC-0001 -H 'Content-Type: application/json' -d '{"sprint":"SPRINT-0001","expected_hash":"'$(/tmp/diskette show ABC-0001 --json | python3 -c 'import json,sys; print(json.load(sys.stdin)["hash"])')'"}'`. Expect `ABC-0001 is an epic`. Stop the server with Ctrl+C. The MCP refusal is proven by the `sprint_add` test in `internal/mcpserver/server_test.go`.
12. Cleanup: `rm -rf /tmp/epic-check`.

## Phase 2: The board offers no sprint to an epic

The Planning rows, the drawer's sprint crumb and the New ticket modal. Task 5 and Task 6's composable change need no approval; Task 6's comment edit and Task 7 wait for the Phase 0 shape.

### Task 5: Leave epics out of the Planning groups

**Kind:** core (every Planning count)
**Breaking cases:** an epic with `points: 13` in the Backlog and one in `SPRINT-0002` leave the Backlog tally and the sprint's `tally` and `completion` points unchanged (targets a filter applied to the rows but not the totals); a ticket whose type changes to `epic` in `useBoard().tickets` drops from `rowsFor(backlog)` without a new call (targets a filter computed once)

**Files:**

- Modify: `web/src/composables/usePlanningGroups.js`
- Test: `web/tests/usePlanningGroups.test.js`

**Interfaces:**

- Consumes: `useBoard()` returning `{ tickets, ordered, columns }` refs; tickets carry `type`.
- Produces: no new export; `rowsFor`, `tally`, `completion`, `tallyAfter` leave epics out.

- [x] **Step 1: Write the failing tests** in `web/tests/usePlanningGroups.test.js`, using its `ticket` factory and `seed`: add `ticket('DEV-0016', { type: 'epic', points: 13 })` (Backlog) and `ticket('DEV-0017', { type: 'epic', sprint: 'SPRINT-0002', points: 8 })`.
  - `leaves epics out of every group`: `rowsFor(backlog)` and `rowsFor({ code: 'SPRINT-0002' })` contain neither code.
  - `leaves epics out of the tallies and the completion`: `tally(rowsFor({ code: 'SPRINT-0002' }))` reads `2 tickets, 8 points` (DEV-0010 at 5 and DEV-0009 at 3) and `completion('SPRINT-0002').points` is `5`.
  - `drops a ticket that becomes an epic`: set DEV-0013's `type` to `'epic'` in `useBoard().tickets.value`; `rowsFor(backlog)` no longer contains DEV-0013.
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/usePlanningGroups.test.js` → FAIL: the epic codes are in the rows.
- [x] **Step 3: Implement.** Add `const withoutEpics = computed(() => ordered.value.filter((t) => t.type !== 'epic'));` and read it in `bySprint` and `backlogRows`; add to the leading JSDoc: "Epics never join a sprint, so every group leaves them out."
- [x] **Step 4: Run them, watch them pass.** Same command → PASS.
- [x] **Step 5: Commit.** `feat(web): leave epics out of the Planning page's groups`

### Task 6: No sprint menu on an epic's drawer

**Kind:** core (what the drawer offers an epic)
**Breaking cases:** an epic whose file a hand edit gave `sprint: SPRINT-0005` still has `menus.sprint` null (targets a rule keyed on the sprint field); a feature keeps its sprint menu with Show and the sprint items (targets a rule that hides every sprint menu)

**Files:**

- Modify: `web/src/composables/useTicketBreadcrumbs.js`, `web/src/components/ticket/TicketBreadcrumbs.vue` (comment only, after Phase 0)
- Test: `web/tests/useTicketBreadcrumbs.test.js`

**Interfaces:**

- Consumes: `useTicketBreadcrumbs(ticket, writes, chips)` returning `{ isEpic, epic, sprint, menus, pick, open }`.
- Produces: `menus.value.sprint` is `null` when `isEpic`.

- [x] **Step 1: Write the failing tests** in `web/tests/useTicketBreadcrumbs.test.js`, with its `setup`:
  - `gives an epic no sprint menu`: `setup({ type: 'epic' })`; `menus.value.sprint` is `null`.
  - `gives an epic left in a sprint no sprint menu`: `setup({ type: 'epic', sprint: 'SPRINT-0005' })`; `menus.value.sprint` is `null`.
  - The existing sprint menu tests for a feature still pass.
- [x] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/useTicketBreadcrumbs.test.js` → FAIL: `menus.value.sprint` is an array.
- [x] **Step 3: Implement.** In `menus`, `sprint: isEpic.value ? null : [...showSprint, ...sprintItems(sprints.value, t.sprint || '')]`; the `@returns` JSDoc reads "the items of the epic menu and of the sprint menu (each null for an epic)". After Phase 0's approval, the leading comment of `TicketBreadcrumbs.vue` reads "An epic has no epic menu and no sprint menu, so both are plain text."
- [x] **Step 4: Run them, watch them pass.** Same command → PASS; `npx vitest run tests/useDrawerShortcuts.test.js` → PASS.
- [x] **Step 5: Commit.** `feat(web): offer no sprint menu on an epic's drawer`

### Task 7: Disable the New ticket modal's Sprint field for an epic

**Kind:** core for `pick` and `isDisabled`; peripheral for the `SelectButton` binding
**Breaking cases:** pick sprint SPRINT-0002, then Type Epic, then Type Feature: Sprint is enabled again and reads "No sprint" (targets a rule that disables on the type but forgets to clear, or restores the old sprint); stepping Type to Epic with the arrows on the closed Type field clears the sprint too (targets a clear wired only to `@pick`)

**Files:**

- Modify: `web/src/composables/useNewTicketModal.js`, `web/src/components/controls/SelectButton.vue`, `web/src/components/board/NewTicketModal.vue`
- Test: `web/tests/useNewTicketModal.test.js`

**Interfaces:**

- Consumes: `useNewTicketModal()` returning `{ form, menus, chosen, pick, open, close, submit, ... }`; `pick(field: string, key: string): void`, which both `@pick` and `@step` of the modal's `DropMenu` call.
- Produces: `isDisabled(field: string): boolean`; `SelectButton` prop `disabled: boolean` (default `false`).

- [ ] **Step 1: Write the failing tests** in `web/tests/useNewTicketModal.test.js`:
  - `clears the sprint when the type becomes epic`: `pick('sprint', 'SPRINT-0002')`, `pick('type', 'epic')`; `form.value.sprint` is `''` and `chosen('sprint')` is `'No sprint'` (seed the mocked `sprints` ref with SPRINT-0002 planned for this test).
  - `disables Sprint only while the type is epic`: `isDisabled('sprint')` is `false` for `feature`, `true` after `pick('type', 'epic')`, `false` after `pick('type', 'task')`; `isDisabled('type')` is always `false`.
  - `files an epic with no sprint`: after the picks above and a title, `submit()` calls `create` with fields that have no `sprint` key.
- [ ] **Step 2: Run them, watch them fail.** `cd web && npx vitest run tests/useNewTicketModal.test.js` → FAIL: `isDisabled` is not a function and the sprint stays.
- [ ] **Step 3: Implement.** In `useNewTicketModal.js`, `pick` sets `form.value.sprint = ''` when `field === 'type' && key === 'epic'`; add `const isDisabled = (field) => field === 'sprint' && form.value.type === 'epic';`, return it, and name it in the `@returns` JSDoc. After Phase 0's approval: `SelectButton.vue` declares `/** Whether the button is disabled: the field shows its disabled look and Tab skips it. */ disabled: { type: Boolean, default: false }` and binds `:disabled="props.disabled"` on `ControlField` and on `Button`, as `SearchInput.vue` binds its own; `NewTicketModal.vue` binds `:disabled="isDisabled(s.field)"` on its `SelectButton` and takes `isDisabled` from the composable.
- [ ] **Step 4: Run them, watch them pass.** Same command → PASS; then `cd web && npm run lint && npm run lint:rules && npm test && npm run build` → PASS.
- [ ] **Step 5: Commit.** `feat(web): disable the New ticket modal's sprint for an epic`

### Task 8: Fixes from the whole-ticket review

**Kind:** core (refusals, Planning menus); peripheral for the help text and comments
**Breaking cases:** an epic whose file names SPRINT-0001 by hand, then `sprint add SPRINT-0001 <epic>`, is refused (targets the "only a change is checked" exemption reaching `sprint add`); a done feature in a closed sprint, `edit --type epic`, gets the closed-sprint hint (targets the dead-end "take it out of the sprint first"); an epic with the label `roadmap` and the assignee `ada` on the board, and no other ticket with them, offers neither in the Planning menus (targets menus read from every board ticket)

**Files:**

- Modify: `internal/domain/sprints.go`, `internal/domain/update.go`, `internal/cli/edit.go`, `internal/mcpserver/tools.go`, `web/src/composables/usePlanningView.js`, `web/src/composables/useNewTicketModal.js`, `web/src/composables/useTicketBreadcrumbs.js`
- Test: `internal/domain/domain_test.go`, `internal/mcpserver/server_test.go`, `web/tests/usePlanningView.test.js`

- [x] **Step 1: `sprint add` refuses an epic in every case.** In `AddToSprint`, call `sprintRule(t.Code, typ, typ, "", sprint)` (an empty `sprintWas`, so the call is always a change) after the `leavable` check for the same ticket, so the closed-sprint refusal comes first as the spec says. Test `TestSprintAddRefusesAnEpicAlreadyInTheSprint`: an epic whose file is given `sprint: SPRINT-0001` with `writeFile`; `s.AddToSprint(one.Code, []string{epic.Code})` gives `wantRefusal(t, err, epic.Code+" is an epic", "put its tickets in the sprint instead")`.
- [x] **Step 2: The closed-sprint hint.** When the refusal is the "is in" case and that sprint is closed, the hint is `a ticket in a closed sprint keeps its type`; the message stays `<code> is in <sprint>`. Test `TestEditToEpicInAClosedSprintKeepsItsType`: a feature in a sprint that is started and completed (it is done first, so it stays in the closed sprint); `s.Update(f.Code, Edit{Type: str("epic")})` gives `wantRefusal(t, err, f.Code+" is in "+one.Code, "a ticket in a closed sprint keeps its type")`.
- [x] **Step 3: One target in `Update`.** `sprintNow` and the existing `target` compute the same value; compute it once above the rule and pass it to both uses.
- [x] **Step 4: Tests the review asked for.** `TestEditToTheCurrentSprintRefusesAnEpic`: an active sprint and an epic; `s.Update(epic.Code, Edit{Sprint: str("current")})` gives `wantRefusal(t, err, epic.Code+" is an epic", "put its tickets in the sprint instead")`. The MCP `sprint_add` refusal test also checks the hint `put its tickets in the sprint instead`.
- [x] **Step 5: The `sprintRule` comment.** Its doc comment ends "so an unrelated edit to an epic that a hand edit left in a sprint still saves." with no mention of `diskette check`.
- [x] **Step 6: Position help.** `internal/cli/edit.go` `--position`: `"0-based place in the ticket's sprint, or in the backlog when it has no sprint; epics are not counted"`. `internal/mcpserver/tools.go` `updateInput.Position` jsonschema: `"the 0-based place in the ticket's sprint, or in the backlog when it has none; with sprint, the place in the new sprint; epics are not counted"`.
- [x] **Step 7: The Planning filter menus leave epics out.** In `web/src/composables/usePlanningView.js`, `values` reads the board's tickets without `type: 'epic'`, so the Type, Label and Assignee menus offer only values found on tickets that are not epics. Test in `web/tests/usePlanningView.test.js`: with an epic labelled `roadmap` and assigned to `ada` and a feature labelled `web`, the Type menu has no `epic` option, the Label menu offers `web` and not `roadmap`, and the Assignee menu does not offer `ada`.
- [x] **Step 8: Comment widths.** Rewrap to 120 columns the `@returns` text in `web/src/composables/useNewTicketModal.js` and `web/src/composables/useTicketBreadcrumbs.js`.
- [x] **Step 9: Run** `go vet ./... && go test ./...` and `cd web && npm run lint && npm run lint:rules && npm test && npm run build` → PASS.
- [x] **Step 10: Commit** in three commits: `fix: refuse an epic in every sprint add and give a closed sprint its own hint`, `docs: say epics are not counted in a Planning position`, `fix(web): leave epics out of the Planning filter menus`.

### Testing

- [x] **Unit** · `web/tests/usePlanningGroups.test.js` (three cases), `web/tests/useTicketBreadcrumbs.test.js` (two cases), `web/tests/useNewTicketModal.test.js` (three cases), `web/tests/usePlanningView.test.js` (the filter menus); `npm test` 1221 passed.
- [x] **Feature** · N/A: the web has no feature-test layer; the real browser run covers the wiring.
- [x] **Verification** · Spec VP-4 and VP-5, driven on 2026-11-16 in Chrome by the User Testing Guide rehearsal and a check at 1440 px and 390 px in both themes (`progress/rehearsal.md`).
  - AC-8: pass (VP-5)
  - AC-9: pass (VP-5)
  - AC-10: pass (VP-5)
  - AC-11: pass (VP-5)
  - AC-12: pass (VP-4)
  - AC-13: pass (VP-4)
  - AC-14: pass (VP-4, by `TestBacklogPositionCountsNoEpic`; the browser drag is Walkthrough step 7 for the user)
  - AC-15: pass (VP-4)
  - AC-22: pass (VP-4, the Planning Type menu has no Epic)

##### Manual *(covers VP-4, VP-5)*

1. Build the branch with the web: `cd /storage/development/lioneil/diskette && make build`, which writes `./diskette`.
2. Make a scratch project: `rm -rf /tmp/epic-board && mkdir /tmp/epic-board && cd /tmp/epic-board && git init -q && /storage/development/lioneil/diskette/diskette init --key ABC`.
3. Seed it with the branch binary as `D=/storage/development/lioneil/diskette/diskette`: `$D sprint new "One"`, `$D new "Epic" --type epic --points 13`, `$D new "Alpha" --points 3`, `$D new "Beta" --points 5`. A new ticket goes to the bottom of its lane, so the epic ranks first in the Backlog's whole order.
4. Run `$D serve --port 7798` in the foreground and open http://127.0.0.1:7798/planning in Chrome at 1440 px.
5. Expect the Backlog to list Alpha and Beta only, with the tally `2 tickets, 8 points`.
6. Drag Beta above Alpha. Reload. Expect Beta first; `$D list sprint=none` lists ABC-0003 before ABC-0002 (the epic may print anywhere).
7. In another terminal, run `$D edit ABC-0002 --type epic`. Expect Alpha's row to leave the Backlog within a second, with no reload.
8. Open the epic ABC-0001's drawer (click its card on the Board). Expect the sprint crumb to read "No sprint" as plain text, with no menu on click; press `S` and expect no menu.
9. Open the New ticket modal (`c`). Pick Sprint `SPRINT-0001`, then Type `Epic`. Expect Sprint to read "No sprint" in the disabled look, and Tab from Points to skip Sprint. Type a title and Create. Expect the new epic's drawer, with "No sprint".
10. Repeat steps 8 and 9 in the dark theme and at 390 px, where the modal is one column. Expect the same, and no sideways page scroll.
11. Stop the server with Ctrl+C. Cleanup: `rm -rf /tmp/epic-board`.

## User Testing Guide

*Rehearsed 2026-11-16: driven once, 1 step corrected and re-driven.*
*Needs you: Walkthrough step 7, the drag (the browser automation cannot drive the Planning page's drag and drop; `TestBacklogPositionCountsNoEpic` covers the saved order).*

### Setup

1. Build the branch with the web: `cd /storage/development/lioneil/diskette && make build`.
2. Make and seed a scratch project:

        rm -rf /tmp/epic-guide && mkdir /tmp/epic-guide && cd /tmp/epic-guide && git init -q
        D=/storage/development/lioneil/diskette/diskette
        $D init --key ABC
        $D sprint new "One"
        $D new "Roadmap" --type epic --points 13
        $D new "Parser" --points 3 --sprint SPRINT-0001
        $D new "Exporter" --points 5
        $D new "Importer" --points 2

### Walkthrough *(covers VP-1, VP-2, VP-4, VP-5)*

1. US-1: run `$D sprint add SPRINT-0001 ABC-0003 ABC-0001`. Expect `ABC-0001 is an epic` and the hint `put its tickets in the sprint instead`; `$D show ABC-0003` shows no sprint.
2. US-2: run `$D new "Platform" --type epic --sprint SPRINT-0001`. Expect `an epic cannot join a sprint`. Run `$D edit ABC-0001 --sprint SPRINT-0001`. Expect `ABC-0001 is an epic`.
3. US-3: run `$D edit ABC-0002 --type epic`. Expect `ABC-0002 is in SPRINT-0001` and the hint `take it out of the sprint first`.
4. US-10: run `$D sprint add --help`. Expect the line that says an epic cannot join a sprint.
5. Run `$D serve --port 7797` in the foreground and open http://127.0.0.1:7797/planning in Chrome.
6. US-6: expect SPRINT-0001 to list Parser only, `1 ticket, 3 points`, and the Backlog Exporter and Importer only, `2 tickets, 7 points`; Roadmap is in no group.
7. US-7: drag Importer above Exporter and reload. Expect Importer first.
8. US-8: in a second terminal, `$D edit ABC-0003 --type epic`. Expect Exporter to leave the Backlog without a reload, and the tally to read `1 ticket, 2 points`.
9. US-5: open Roadmap from the Board. Expect its sprint crumb to read "No sprint" with no menu, and `S` to open nothing.
10. US-4: press `c` for a New ticket. Pick Sprint SPRINT-0001, then Type Epic. Expect Sprint disabled and reading "No sprint". Set Type back to Feature: Sprint is enabled and still reads "No sprint".
11. US-9: stop the server with Ctrl+C. Add `sprint: SPRINT-0001` by hand to Roadmap's frontmatter (`$D find ABC-0001` prints its column and then the file's path). Run `$D edit ABC-0001 --title "Roadmap 2027"`. Expect exit 0, and `$D show ABC-0001` to keep `sprint SPRINT-0001`. Run `$D check`. Expect `no problems`.

### Cleanup

1. `rm -rf /tmp/epic-guide`
