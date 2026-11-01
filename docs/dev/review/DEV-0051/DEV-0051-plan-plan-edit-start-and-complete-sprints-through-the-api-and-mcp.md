# Plan, edit, start and complete sprints through the API and MCP: Implementation Plan

**Code:** DEV-0051 · **Date:** 2026-11-02 · **Ticket:** [DEV-0051-ticket-plan-edit-start-and-complete-sprints-through-the-api-and-mcp.md](DEV-0051-ticket-plan-edit-start-and-complete-sprints-through-the-api-and-mcp.md) · **Spec:** [DEV-0051-spec-plan-edit-start-and-complete-sprints-through-the-api-and-mcp.md](DEV-0051-spec-plan-edit-start-and-complete-sprints-through-the-api-and-mcp.md)

**Estimate:** 5 points: 3 phases and 6 tasks.

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes for tracking.

**Goal:** Let the JSON API and the MCP server plan, edit, start and complete sprints as the CLI does, add `diskette sprint edit`, and give every sprint answer the hash of its file so an edit can refuse to overwrite a file that changed since it was read.

**Design:** Approved by the user on 2026-11-02, with the rule for which sprint fields change in which state: name and goal in any state, start and end on a planned sprint, only the end on an active one, neither date on a closed one. The spec has the error table, the routes and the JSON shapes.

**Architecture:** `store.Sprint.API` fills a new `api.Sprint.Hash` from the file's `Doc.Hash`, and `store.Sprint.SetGoal` rewrites the `## Goal` section. A new `domain.Service.EditSprint`, built like `Update` for tickets (hash check inside `mutate`), validates the fields against the sprint's state. `diskette sprint edit` calls it. The HTTP routes and MCP tools call `EditSprint`, `NewSprint`, `StartSprint`, `CompleteSprint`, `Sprints` and `Sprint` through `Server.write`, `Server.read` and `handlers.call`, which already refresh the index, hold the lock and announce changes. `Server.write` learns to read a sprint file for a 409.

**Tech stack:** Go 1.26 (`go test ./...`, testscript `.txtar` files under `cmd/diskette/testdata`), cobra, the MCP Go SDK, `net/http` with `httptest`.

## Global Constraints

- Commits are Conventional Commits, subject line only, with no trailer and no attribution of any kind (no `Co-Authored-By`, no generated-with line, no session URL). No ticket code, phase, task, Acceptance Criterion, spec or `docs/` path in code, comments, test names or commit messages.
- Comments are plain sentences in the style of the surrounding file, with no em dash and no en dash, and no negative parallelisms.
- Every route, tool and command calls the `domain.Service` method the CLI calls. No route or tool builds a sprint file itself.
- Do not add helpers that already exist: use `decodeBody`, `Server.write`, `Server.read`, `writeJSON`, `handlers.call`, `first`, `pick`, `checkDate`, `fail.New` and the `Flags().Changed` pattern of `internal/cli/edit.go`.
- At the end of every task: `cd /storage/development/lioneil/diskette && go test ./... 2>&1 | tail -20` exits 0 with every package `ok`, `gofmt -l internal cmd` prints nothing and `go vet ./...` exits 0.
- A sprint file is rewritten only through `Service.writeSprint`, which sends the hash the file was read with, so a concurrent change is refused as a conflict.
- Tests that write a sprint file and then read an event for it leave 20 ms between two writes, because the live-event fingerprint is the file's modification time.

## Code grounding

Go:

- Modify: `internal/api/api.go:93-113`: add `Hash string` (`json:"hash"`) after `Path`, and the doc comment says what it is. `internal/api/api.go:32-33`: the doc comment of `Error` says a conflict over a ticket's or a sprint's file sets `Hash` and `Content`.
- Modify: `internal/store/sprint.go:67-88` (`Sprint.API`): `Hash: d.Hash`. Add `SetGoal` after `Goal` (`sprint.go:55-65`).
- Modify: `internal/domain/sprints.go`: add `SprintEdit`, `EditSprint` after `NewSprint` (`sprints.go:208-250`), and `SprintFile` after `SprintCode` (`sprints.go:107-114`). `EditSprint` mirrors `Service.Update` (`internal/domain/update.go:20-30` for the hash check) and uses `writeSprint` (`sprints.go:169-177`), `view` (`sprints.go:138-166`), `checkDate` (`internal/domain/validate.go:77-85`), `first` (`validate.go:133`) and `pick` (`update.go:112`).
- Modify: `internal/cli/sprint.go:15-24` (command list and usage line); add `sprintEditCmd` after `sprintNewCmd` (`sprint.go:60-82`), shaped like `editCmd` (`internal/cli/edit.go:14-60`).
- Modify: `internal/httpserver/server.go:71`: the routes. `internal/httpserver/api.go:51-54`: add `sprint` after `sprints`. `internal/httpserver/writes.go:73-117`: `write` and `ticketFile`; add the sprint request types and handlers, `needHash` and `sprintFile`; `edit` (`writes.go:133-153`) uses `needHash`.
- Modify: `internal/mcpserver/server.go:20,35-44`: `instructions`, the tool list. `internal/mcpserver/tools.go:46-48,112-175`: input types and handlers, after `sprintCurrent`.
- Unchanged and relied on: `Server.refresh` and `announceSprints` (`internal/httpserver/events.go:30-107,127-155`) publish the sprint event and each changed ticket's event; `Server.ServeHTTP` (`server.go:81-103`) is the write guard; `status` (`server.go:178-191`) maps error kinds.

Tests:

- `internal/store/store_test.go` (after `TestSprintCodeAndBody`, line 344), `internal/domain/domain_test.go` (after `TestSprintsAreNumberedAndOnlyOneIsActive`, line 672), `cmd/diskette/testdata/sprints.txtar` (end of script, line 65), `internal/httpserver/api_test.go:46-76`, `internal/httpserver/writes_test.go` (helpers at lines 165-200, new tests after `TestOnlyThisMachineWritesUntilWritesAreAllowed`, line 319), `internal/mcpserver/server_test.go:104-160,162-177,268-312`.

## Confidence

- `Doc.Hash` is `store.HashBytes` of the bytes the file was read from (`internal/store/doc.go:20,33,66`), and `StartSprint`, `CompleteSprint` and `NewSprint` all answer through `view`, which loads the sprint file again, so every answer holds the hash of the file as it is after the write, including a later `reconcile` write.
- `Server.write` already publishes sprint events: its second `refresh` runs `announceSprints` (`events.go:107`) before the answer is written. `complete` rewrites each moved ticket's file, so `refresh` announces each as `updated` through the folder fingerprints. No event code changes; Task 5's test proves both.
- `Service.sprint` accepts `current` (`sprints.go:53-72`), so `PATCH /api/v1/sprints/current` and the others work. A 409 for `current` finds its file through `SprintFile`, which resolves the same reference.
- `ticketFile` returns nil for a sprint code because `Service.Get` answers not found for it, so `write` can try `ticketFile` first and `sprintFile` second without a prefix test.
- `fail.Suggest` returns no hint for `nope`, so the 404 tests use that code and expect the hint `run diskette sprint list` (`internal/fail/fail.go:54-66`, `sprints.go:70`). Two sprints make `SPRINT-0099` a tie between `SPRINT-0001` and `SPRINT-0002`, so no test relies on it there.
- `diskette new` has a `--sprint` flag (`internal/cli/new.go:46`), which the parity test uses.
- This plan was not applied to a scratch copy; each task's run steps are the check.

## Batching

- Tasks 1 to 3 go to one implementer (Task 2 needs Task 1's hash and `SetGoal`, Task 3 needs Task 2's `EditSprint`).
- Tasks 4 and 5 go to one implementer after Task 2.
- Task 6 goes to one implementer after Task 2 and may run beside Tasks 4 and 5.

---

## Phase 1: Hash, edit and the command

Every sprint answer from the domain and the CLI has `hash`, `EditSprint` changes a sprint under the per-state rules, and `diskette sprint edit` exposes it. Testable alone with `go test ./...` and the CLI.

### Task 1: The file hash on every sprint answer and the goal rewrite

**Files:**
- Modify: `internal/api/api.go`, `internal/store/sprint.go`
- Test: `internal/store/store_test.go`, `internal/domain/domain_test.go`

**Interfaces:**
- Produces: `api.Sprint.Hash string` (`json:"hash"`); `(*store.Sprint).SetGoal(goal string)`.
- Consumes: `store.Doc.Hash`, `store.HashBytes(data []byte) string`, `Sprint.Goal() string`.

- [x] **Step 1: Write the failing tests.**

Append to `internal/store/store_test.go`:

```go
func TestSetGoalRewritesOnlyTheGoalSection(t *testing.T) {
	retro := "## Retro\n\nWent well.\n"
	for _, c := range []struct{ name, body, goal, want string }{
		{"replaces the goal", "\n## Goal\n\nShip it.\n\n" + retro, "Ship it twice.", "\n## Goal\n\nShip it twice.\n\n" + retro},
		{"trims the goal", "\n## Goal\n\nShip it.\n\n" + retro, "  Ship it twice.\n", "\n## Goal\n\nShip it twice.\n\n" + retro},
		{"clears the goal", "\n## Goal\n\nShip it.\n\n" + retro, "", "\n## Goal\n\n" + retro},
		{"fills an empty goal", "\n## Goal\n\n" + retro, "Ship it.", "\n## Goal\n\nShip it.\n\n" + retro},
		{"keeps a body that ends with the goal", "\n## Goal\n\nOld.\n", "New.", "\n## Goal\n\nNew.\n"},
		{"adds a goal heading ahead of other text", "\n" + retro, "New.", "\n## Goal\n\nNew.\n\n" + retro},
		{"writes a goal into an empty body", "", "New.", "\n## Goal\n\nNew.\n"},
	} {
		sp := &Sprint{Doc: NewDoc(c.body)}
		sp.SetGoal(c.goal)
		if sp.Doc.Body != c.want {
			t.Errorf("%s:\ngot  %q\nwant %q", c.name, sp.Doc.Body, c.want)
		}
		if want := strings.TrimSpace(c.goal); sp.Goal() != want {
			t.Errorf("%s: Goal() is %q, want %q", c.name, sp.Goal(), want)
		}
	}
}
```

Append to `internal/domain/domain_test.go`:

```go
func TestEverySprintAnswerHasTheHashOfItsFile(t *testing.T) {
	s := setup(t)
	fileHash := func(path string) string {
		t.Helper()
		data, err := os.ReadFile(s.abs(path))
		if err != nil {
			t.Fatal(err)
		}
		return store.HashBytes(data)
	}
	planned, err := s.NewSprint(SprintInput{Name: "One", Goal: "Ship it."})
	if err != nil || planned.Hash == "" || planned.Hash != fileHash(planned.Path) {
		t.Fatalf("planned %+v %v", planned, err)
	}
	all, err := s.Sprints()
	if err != nil || len(all) != 1 || all[0].Hash != planned.Hash {
		t.Errorf("list %+v %v", all, err)
	}
	shown, err := s.Sprint(planned.Code)
	if err != nil || shown.Hash != planned.Hash {
		t.Errorf("show %+v %v", shown, err)
	}
	started, err := s.StartSprint(planned.Code)
	if err != nil || started.Hash == planned.Hash || started.Hash != fileHash(started.Path) {
		t.Errorf("start %+v %v", started, err)
	}
	completed, err := s.CompleteSprint(planned.Code)
	if err != nil || completed.Hash == started.Hash || completed.Hash != fileHash(completed.Path) {
		t.Errorf("complete %+v %v", completed, err)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette && go test ./internal/store ./internal/domain 2>&1 | head -20` → build FAIL (`sp.SetGoal undefined`, `planned.Hash undefined`).

- [x] **Step 3: Minimal implementation.**

`internal/api/api.go`: change the `Sprint` comment's last sentence to "Body and Tickets are filled by show only. Hash is the hash of the sprint file, which an edit sends back as its expected hash." and add after the `Path` field:

```go
	Hash        string        `json:"hash"`
```

and in the `Error` comment (line 32) change "a conflict over a ticket's file" to "a conflict over a ticket's or a sprint's file".

`internal/store/sprint.go`: in `Sprint.API` add `Hash:      d.Hash,` after `Path`, and add after `Goal`:

```go
// SetGoal replaces the text under the body's Goal heading, up to the next heading, and leaves the heading line, the Retro
// section and every other line of the body as they were. A body with no Goal heading gets one ahead of its other text.
func (sp *Sprint) SetGoal(goal string) {
	section := "## Goal\n"
	if goal = strings.TrimSpace(goal); goal != "" {
		section += "\n" + goal + "\n"
	}
	before, rest, ok := strings.Cut(sp.Doc.Body, "## Goal\n")
	if !ok {
		tail := strings.TrimLeft(sp.Doc.Body, "\n")
		if tail != "" {
			tail = "\n" + tail
		}
		sp.Doc.Body = "\n" + section + tail
		return
	}
	tail := ""
	if i := strings.Index(rest, "\n## "); i >= 0 {
		tail = rest[i:]
	}
	sp.Doc.Body = before + section + tail
}
```

- [x] **Step 4: Run them, watch them pass.** `cd /storage/development/lioneil/diskette && go test ./internal/store ./internal/domain 2>&1 | tail -5` → both `ok`. Then `go test ./... 2>&1 | tail -20` → every package `ok` (the existing sprint JSON comparisons in `httpserver` and `mcpserver` compare the same code on both sides, so the new field does not break them); `gofmt -l internal cmd` prints nothing; `go vet ./...` exits 0.

- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add internal && git commit -m "feat: add the file hash to every sprint answer"`.

### Task 2: EditSprint

**Files:**
- Modify: `internal/domain/sprints.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `(*Service).sprint(ref string) (*store.Sprint, error)`, `(*Service).mutate(fn func() error) error`, `(*Service).writeSprint(sp *store.Sprint) error`, `(*Service).view(ref string, full bool) (api.Sprint, error)`, `(*store.Sprint).SetGoal`, `(*store.Sprint).Goal`, `checkDate(field, value string) error`, `first(errs ...error) error`, `pick(given *string, current string) string`.
- Produces: `type SprintEdit struct { Name, Goal, Start, End *string; ExpectedHash string }` and `(*Service).EditSprint(ref string, e SprintEdit) (api.Sprint, error)`.

- [x] **Step 1: Write the failing tests.** Append to `internal/domain/domain_test.go`:

```go
// wantRefusal fails the test unless err is a validation error with the given message and hint.
func wantRefusal(t *testing.T, err error, message, hint string) {
	t.Helper()
	if err == nil {
		t.Errorf("no error, want %q", message)
		return
	}
	if f := fail.As(err); f.Kind != fail.Validation || f.Message != message || f.Hint != hint {
		t.Errorf("got %v (hint %q), want %q (hint %q)", err, f.Hint, message, hint)
	}
}

func str(v string) *string { return &v }

func TestEditSprintChangesTheFieldsEachStateAllows(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "Checkout polish", Goal: "Ship checkout.", Start: "2026-11-02", End: "2026-11-13"})
	if err != nil {
		t.Fatal(err)
	}

	// A planned sprint changes every field and keeps its file name.
	got, err := s.EditSprint(one.Code, SprintEdit{Name: str("Checkout and cart"), Goal: str("Ship checkout and cart."), Start: str("2026-11-03"), End: str("2026-11-16"), ExpectedHash: one.Hash})
	if err != nil || got.Name != "Checkout and cart" || got.Goal != "Ship checkout and cart." || got.Start != "2026-11-03" || got.End != "2026-11-16" || got.Path != one.Path || got.Hash == one.Hash {
		t.Fatalf("planned edit %+v %v", got, err)
	}
	data, err := os.ReadFile(s.abs(got.Path))
	if err != nil || !strings.Contains(string(data), "\n## Goal\n\nShip checkout and cart.\n\n## Retro\n") || !strings.Contains(string(data), "name: Checkout and cart\n") {
		t.Errorf("file %q %v", data, err)
	}
	cleared, err := s.EditSprint(one.Code, SprintEdit{Start: str(""), End: str(""), Goal: str("")})
	if err != nil || cleared.Start != "" || cleared.End != "" || cleared.Goal != "" {
		t.Fatalf("cleared %+v %v", cleared, err)
	}
	if _, err := s.EditSprint(one.Code, SprintEdit{Start: str("2026-11-03"), End: str("2026-11-16")}); err != nil {
		t.Fatal(err)
	}

	// An active sprint changes name, goal and end, and refuses a new start.
	if _, err := s.StartSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	_, err = s.EditSprint(one.Code, SprintEdit{Start: str("2026-11-04")})
	wantRefusal(t, err, "SPRINT-0001 is active", "only its end can change once it has started")
	got, err = s.EditSprint("current", SprintEdit{Name: str("Checkout"), Start: str("2026-11-03"), End: str("2026-11-20")})
	if err != nil || got.Name != "Checkout" || got.Start != "2026-11-03" || got.End != "2026-11-20" {
		t.Fatalf("active edit %+v %v", got, err)
	}
	_, err = s.EditSprint(one.Code, SprintEdit{End: str("")})
	wantRefusal(t, err, "an active sprint needs an end date", "")
	_, err = s.EditSprint(one.Code, SprintEdit{End: str("2026-11-01")})
	wantRefusal(t, err, "end 2026-11-01 is before start 2026-11-03", "")

	// A closed sprint changes name and goal and keeps its dates.
	if _, err := s.CompleteSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	_, err = s.EditSprint(one.Code, SprintEdit{End: str("2026-11-30")})
	wantRefusal(t, err, "SPRINT-0001 is closed", "a closed sprint keeps its dates")
	_, err = s.EditSprint(one.Code, SprintEdit{Start: str("2026-11-01")})
	wantRefusal(t, err, "SPRINT-0001 is closed", "a closed sprint keeps its dates")
	got, err = s.EditSprint(one.Code, SprintEdit{Goal: str("Shipped."), End: str("2026-11-20")})
	if err != nil || got.Goal != "Shipped." || got.End != "2026-11-20" || got.State != "closed" {
		t.Fatalf("closed edit %+v %v", got, err)
	}
}

func TestEditSprintRefusesBadInputAndStaleHashes(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One", Start: "2026-11-16"})
	if err != nil {
		t.Fatal(err)
	}
	for _, c := range []struct {
		edit    SprintEdit
		message string
	}{
		{SprintEdit{Name: str("  ")}, "a sprint needs a name"},
		{SprintEdit{Start: str("soon")}, `start "soon" is not a YYYY-MM-DD date`},
		{SprintEdit{End: str("2026-13-40")}, `end "2026-13-40" is not a YYYY-MM-DD date`},
		{SprintEdit{End: str("2026-11-01")}, "end 2026-11-01 is before start 2026-11-16"},
	} {
		_, err := s.EditSprint(one.Code, c.edit)
		wantRefusal(t, err, c.message, "")
	}

	changed, err := s.EditSprint(one.Code, SprintEdit{Goal: str("Ship it.")})
	if err != nil {
		t.Fatal(err)
	}
	_, err = s.EditSprint(one.Code, SprintEdit{Name: str("Two"), ExpectedHash: one.Hash})
	if f := fail.As(err); err == nil || f.Kind != fail.Conflict || f.Message != "SPRINT-0001 changed since it was read" || f.Hint != "its current hash is "+changed.Hash {
		t.Errorf("stale hash: %v", err)
	}
	if got, _ := s.Sprint(one.Code); got.Name != "One" {
		t.Errorf("the refused edit renamed the sprint to %q", got.Name)
	}

	_, err = s.EditSprint("SPRINT-0010", SprintEdit{Name: str("Two")})
	if f := fail.As(err); err == nil || f.Kind != fail.NotFound || f.Hint != "did you mean SPRINT-0001?" {
		t.Errorf("unknown sprint: %v", err)
	}
	_, err = s.EditSprint("current", SprintEdit{Name: str("Two")})
	wantRefusal(t, err, "no active sprint", "run diskette sprint start SPRINT")

	// Fields sent with the values they have change nothing, so the file is not written.
	path := s.abs(one.Path)
	old := time.Date(2026, 10, 1, 9, 0, 0, 0, time.UTC)
	if err := os.Chtimes(path, old, old); err != nil {
		t.Fatal(err)
	}
	same, err := s.EditSprint(one.Code, SprintEdit{Name: str("One"), Goal: str("Ship it."), Start: str("2026-11-16"), ExpectedHash: changed.Hash})
	if err != nil || same.Hash != changed.Hash {
		t.Fatalf("no change %+v %v", same, err)
	}
	if info, err := os.Stat(path); err != nil || !info.ModTime().Equal(old) {
		t.Errorf("the file was rewritten: %v %v", info, err)
	}
}
```

If a helper named `str` already exists in `internal/domain`, rename this one to `strPtr`; `go vet ./internal/domain` reports the clash.

- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette && go test ./internal/domain 2>&1 | head -10` → build FAIL (`undefined: SprintEdit`, `s.EditSprint undefined`).

- [x] **Step 3: Minimal implementation.** In `internal/domain/sprints.go`, add after the `SprintInput` type (line 22):

```go
// SprintEdit names the sprint fields to change. A nil field is left as it is; an empty Goal, Start or End clears the
// field.
type SprintEdit struct {
	Name, Goal, Start, End *string
	// ExpectedHash, when set, must match the sprint file's current hash or the edit is refused as a conflict.
	ExpectedHash string
}
```

and add after `NewSprint` (after line 250):

```go
// EditSprint changes a sprint's name, goal, start or end and keeps the rest of its file, including the scope lists and
// the Retro section. Name and goal change in any state, start and end while the sprint is planned, and only end while
// it is active, since the burndown counts from the start. A closed sprint keeps its dates. A field sent with the
// value it already has is no change, and an edit that changes nothing writes nothing. The file keeps its name.
func (s *Service) EditSprint(ref string, e SprintEdit) (api.Sprint, error) {
	var code string
	err := s.mutate(func() error {
		sp, err := s.sprint(ref)
		if err != nil {
			return err
		}
		code = sp.Code
		d := sp.Doc
		if e.ExpectedHash != "" && e.ExpectedHash != d.Hash {
			return fail.New(fail.Conflict, code+" changed since it was read", "its current hash is "+d.Hash)
		}
		if e.Name != nil && strings.TrimSpace(*e.Name) == "" {
			return fail.New(fail.Validation, "a sprint needs a name", "")
		}
		var checks []error
		if e.Start != nil {
			checks = append(checks, checkDate("start", *e.Start))
		}
		if e.End != nil {
			checks = append(checks, checkDate("end", *e.End))
		}
		if err := first(checks...); err != nil {
			return err
		}
		start, end := pick(e.Start, d.Get("start")), pick(e.End, d.Get("end"))
		if (e.Start != nil || e.End != nil) && start != "" && end != "" && end < start {
			return fail.New(fail.Validation, "end "+end+" is before start "+start, "")
		}
		startChanges := e.Start != nil && *e.Start != d.Get("start")
		endChanges := e.End != nil && *e.End != d.Get("end")
		switch d.Get("state") {
		case "closed":
			if startChanges || endChanges {
				return fail.New(fail.Validation, code+" is closed", "a closed sprint keeps its dates")
			}
		case "active":
			if startChanges {
				return fail.New(fail.Validation, code+" is active", "only its end can change once it has started")
			}
			if endChanges && *e.End == "" {
				return fail.New(fail.Validation, "an active sprint needs an end date", "")
			}
		}
		changed := false
		if e.Name != nil && *e.Name != d.Get("name") {
			d.Set("name", *e.Name)
			changed = true
		}
		if startChanges {
			d.SetTime("start", *e.Start)
			changed = true
		}
		if endChanges {
			d.SetTime("end", *e.End)
			changed = true
		}
		if e.Goal != nil && strings.TrimSpace(*e.Goal) != sp.Goal() {
			sp.SetGoal(*e.Goal)
			changed = true
		}
		if !changed {
			return nil
		}
		return s.writeSprint(sp)
	})
	if err != nil {
		return api.Sprint{}, err
	}
	return s.view(code, false)
}

// SprintFile reads a sprint's file, the bytes its hash covers. ref is a code or current.
func (s *Service) SprintFile(ref string) ([]byte, error) {
	sp, err := s.sprint(ref)
	if err != nil {
		return nil, err
	}
	return os.ReadFile(sp.Path)
}
```

- [x] **Step 4: Run them, watch them pass.** `cd /storage/development/lioneil/diskette && go test ./internal/domain 2>&1 | tail -5` → `ok`. Then the Global Constraints check (`go test ./...`, `gofmt -l internal cmd`, `go vet ./...`).

- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add internal && git commit -m "feat: edit a sprint's name, dates and goal"`.

### Task 3: diskette sprint edit

**Files:**
- Modify: `internal/cli/sprint.go`
- Test: `cmd/diskette/testdata/sprints.txtar`

**Interfaces:**
- Consumes: `domain.SprintEdit`, `(*domain.Service).EditSprint`, `(*app).with`, `(*app).printJSON`, `args(n int, usage string) cobra.PositionalArgs`.
- Produces: `diskette sprint edit SPRINT [--name] [--goal] [--start] [--end] [--expected-hash]`.

- [x] **Step 1: Write the failing test.** Append to the end of `cmd/diskette/testdata/sprints.txtar` (after the last `stdout '"done_points":3'` line):

```

# edit changes a sprint's name, goal and dates by its state
diskette sprint edit --help
stdout '--expected-hash'
diskette sprint new 'Third' --goal 'Old goal.' --start 2026-11-02 --end 2026-11-13
stdout '^SPRINT-0003\t'
diskette sprint edit SPRINT-0003 --name 'Third try' --goal 'New goal.' --start 2026-11-03 --end 2026-11-16
stdout '^SPRINT-0003\tdocs/dev/sprints/SPRINT-0003-third\.md$'
grep '^name: Third try$' docs/dev/sprints/SPRINT-0003-third.md
grep '^start: 2026-11-03$' docs/dev/sprints/SPRINT-0003-third.md
grep '^end: 2026-11-16$' docs/dev/sprints/SPRINT-0003-third.md
grep '^New goal\.$' docs/dev/sprints/SPRINT-0003-third.md
grep '^## Retro$' docs/dev/sprints/SPRINT-0003-third.md
! grep 'Old goal' docs/dev/sprints/SPRINT-0003-third.md
! diskette sprint edit SPRINT-0003 --expected-hash 0000
stderr 'SPRINT-0003 changed since it was read'
diskette sprint start SPRINT-0003
! diskette sprint edit SPRINT-0003 --start 2026-11-05
stderr 'SPRINT-0003 is active'
stderr 'only its end can change once it has started'
diskette sprint edit current --end 2026-11-20
grep '^end: 2026-11-20$' docs/dev/sprints/SPRINT-0003-third.md
diskette sprint complete current
! diskette sprint edit SPRINT-0003 --end 2026-11-30
stderr 'SPRINT-0003 is closed'
stderr 'a closed sprint keeps its dates'
diskette sprint edit SPRINT-0003 --goal 'Retold after the close.' --json
stdout '"goal":"Retold after the close\."'
stdout '"hash":"[0-9a-f]{64}"'
! diskette sprint edit SPRINT-0003 --name ''
stderr 'a sprint needs a name'
```

- [x] **Step 2: Run it, watch it fail.** `cd /storage/development/lioneil/diskette && go test ./cmd/diskette -run 'TestScript/sprints' 2>&1 | head -20` → FAIL at `diskette sprint edit --help` (`unknown command "edit" for "diskette sprint"`). If the test function has another name, `go test ./cmd/diskette 2>&1 | head -20` shows the failing script.

- [x] **Step 3: Minimal implementation.** In `internal/cli/sprint.go` change the usage line (line 20) to `args(0, "sprint new|edit|start|add|remove|complete|list|show")`, the `AddCommand` call to `sprint.AddCommand(a.sprintNewCmd(), a.sprintEditCmd(), a.sprintStartCmd(), ...)` with the rest unchanged, and add after `sprintNewCmd`:

```go
func (a *app) sprintEditCmd() *cobra.Command {
	var name, goal, start, end string
	var e domain.SprintEdit
	c := &cobra.Command{
		Use:   "edit SPRINT",
		Short: "Change a sprint's name, goal or dates",
		Long:  "Name and goal change in any state. Start and end change while the sprint is planned, only end changes while it is active, and a closed sprint keeps its dates. An empty --goal, --start or --end clears the field.",
		Args:  args(1, "sprint edit SPRINT [--name TEXT] [--goal TEXT] [--start YYYY-MM-DD] [--end YYYY-MM-DD] [--expected-hash HASH]"),
		RunE: func(c *cobra.Command, argv []string) error {
			f := c.Flags()
			for _, field := range []struct {
				name string
				from *string
				to   **string
			}{
				{"name", &name, &e.Name}, {"goal", &goal, &e.Goal}, {"start", &start, &e.Start}, {"end", &end, &e.End},
			} {
				if f.Changed(field.name) {
					*field.to = field.from
				}
			}
			return a.with(func(s *domain.Service) error {
				sp, err := s.EditSprint(argv[0], e)
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(sp)
				}
				fmt.Fprintf(a.stdout, "%s\t%s\n", sp.Code, sp.Path)
				return nil
			})
		},
	}
	f := c.Flags()
	f.StringVar(&name, "name", "", "new name")
	f.StringVar(&goal, "goal", "", "what the sprint is for, or empty to clear")
	f.StringVar(&start, "start", "", "first day, YYYY-MM-DD, or empty to clear; a planned sprint only")
	f.StringVar(&end, "end", "", "last day, YYYY-MM-DD; not on a closed sprint")
	f.StringVar(&e.ExpectedHash, "expected-hash", "", "refuse the edit unless the file still has this hash")
	return c
}
```

- [x] **Step 4: Run it, watch it pass.** `cd /storage/development/lioneil/diskette && go test ./cmd/diskette ./internal/cli 2>&1 | tail -5` → both `ok`. Then the Global Constraints check.

- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add internal cmd && git commit -m "feat: add diskette sprint edit"`.

### Testing

- [x] **Unit** · `internal/store/store_test.go`: `SetGoal` for each body shape. `internal/domain/domain_test.go`: the hash on every answer; the fields each state allows and refuses; bad input; a stale hash; an edit that changes nothing writes nothing.
- [x] **Feature** · `cmd/diskette/testdata/sprints.txtar`: `sprint edit` on a planned, active and closed sprint, the refusal messages, the printed code and path, `--json`, the stale hash. `cd /storage/development/lioneil/diskette && go test ./... 2>&1 | tail -20` → all `ok`.
- [x] **Verification** · Spec VP-1 and VP-2: tick only after their Verified when holds (use the `verification` skill). Manual driven 2026-11-02: hash matched sha256sum, active and closed refusals as written.

##### Manual *(covers VP-1, VP-2)*

1. Build: `cd /storage/development/lioneil/diskette && go build -o $SCRATCH/diskette ./cmd/diskette`.
2. Make a scratch project: `rm -rf $SCRATCH/sprints && mkdir -p $SCRATCH/sprints && cd $SCRATCH/sprints && git init -q && $SCRATCH/diskette init --key ABC && $SCRATCH/diskette sprint new 'Checkout polish' --goal 'Ship checkout.' --start 2026-11-02 --end 2026-11-13`. Expect `SPRINT-0001	docs/dev/sprints/SPRINT-0001-checkout-polish.md`.
3. `$SCRATCH/diskette sprint edit SPRINT-0001 --name 'Checkout and cart' --goal 'Ship both.'` prints the same code and path (the file name keeps `checkout-polish`). `cat docs/dev/sprints/SPRINT-0001-checkout-polish.md` shows `name: Checkout and cart` and, under `## Goal`, `Ship both.`, with `## Retro` after it.
4. `$SCRATCH/diskette sprint show SPRINT-0001 --json | jq -r .hash` prints 64 hex digits, equal to `sha256sum docs/dev/sprints/SPRINT-0001-checkout-polish.md | cut -d' ' -f1`.
5. `$SCRATCH/diskette sprint start SPRINT-0001 && $SCRATCH/diskette sprint edit SPRINT-0001 --start 2026-11-05; echo $?` prints `error: SPRINT-0001 is active`, `hint: only its end can change once it has started`, then a non-zero code. `$SCRATCH/diskette sprint edit current --end 2026-11-20` succeeds.
6. `$SCRATCH/diskette sprint complete current && $SCRATCH/diskette sprint edit SPRINT-0001 --end 2026-11-30; echo $?` prints `error: SPRINT-0001 is closed` and `hint: a closed sprint keeps its dates`.
7. Cleanup: `rm -rf $SCRATCH/sprints`.

---

## Phase 2: The HTTP routes

The board's API can read one sprint and plan, edit, start and complete sprints, with the hash check, the write guard and live events. Testable alone with `go test ./internal/httpserver` and curl.

### Task 4: GET /api/v1/sprints/{code}

**Files:**
- Modify: `internal/httpserver/server.go`, `internal/httpserver/api.go`
- Test: `internal/httpserver/api_test.go`

**Interfaces:**
- Consumes: `(*Server).read(w, fn func() (any, error))`, `(*domain.Service).Sprint(ref string) (api.Sprint, error)`.
- Produces: `GET /api/v1/sprints/{code}`, handler `(*Server).sprint`.

- [x] **Step 1: Write the failing tests.** In `internal/httpserver/api_test.go` add `"os"`, `"path/filepath"` and `"github.com/lioneil/diskette/internal/store"` to the imports, add three rows after the `/api/v1/sprints` row of the table in `TestTheAPIReturnsWhatTheCLIPrints`:

```go
		{"/api/v1/sprints/SPRINT-0001", 200, []string{"sprint", "show", "SPRINT-0001", "--json"}},
		{"/api/v1/sprints/SPRINT-0099", 404, []string{"sprint", "show", "SPRINT-0099", "--json"}},
		{"/api/v1/sprints/current", 422, []string{"sprint", "show", "current", "--json"}},
```

and append:

```go
func TestSprintReadsHaveTheHashOfTheFile(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	planned, err := svc.NewSprint(domain.SprintInput{Name: "One", Goal: "Ship it."})
	if err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(filepath.Join(svc.Config().Dir, filepath.FromSlash(planned.Path)))
	if err != nil {
		t.Fatal(err)
	}
	want := store.HashBytes(data)
	list, _ := decode(t, get(h, "/api/v1/sprints").Body.Bytes()).([]any)
	if len(list) != 1 || list[0].(map[string]any)["hash"] != want {
		t.Errorf("list %v, want hash %s", list, want)
	}
	shown, _ := decode(t, get(h, "/api/v1/sprints/SPRINT-0001").Body.Bytes()).(map[string]any)
	if shown["hash"] != want || shown["goal"] != "Ship it." || shown["body"] == "" {
		t.Errorf("show %v, want hash %s", shown, want)
	}
	if w := get(h, "/api/v1/sprints/SPRINT-0099"); w.Code != http.StatusNotFound || !strings.Contains(w.Body.String(), `"code":"not_found"`) {
		t.Errorf("unknown: %d %s", w.Code, w.Body)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette && go test ./internal/httpserver 2>&1 | head -20` → FAIL (`GET /api/v1/sprints/SPRINT-0001` answers 404 `no route GET /api/v1/sprints/SPRINT-0001`).

- [x] **Step 3: Minimal implementation.** `internal/httpserver/server.go`, after the `GET /api/v1/sprints` line:

```go
	s.mux.HandleFunc("GET /api/v1/sprints/{code}", s.sprint)
```

`internal/httpserver/api.go`, after `sprints`:

```go
// sprint returns one sprint with its body and tickets, as diskette sprint show --json does. The code current names the
// active sprint.
func (s *Server) sprint(w http.ResponseWriter, r *http.Request) {
	code := r.PathValue("code")
	s.read(w, func() (any, error) { return s.svc.Sprint(code) })
}
```

- [x] **Step 4: Run them, watch them pass.** `cd /storage/development/lioneil/diskette && go test ./internal/httpserver 2>&1 | tail -5` → `ok`. Then the Global Constraints check.

- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add internal && git commit -m "feat: serve one sprint over the API"`.

### Task 5: The sprint write routes

**Files:**
- Modify: `internal/httpserver/server.go`, `internal/httpserver/writes.go`
- Test: `internal/httpserver/writes_test.go`

**Interfaces:**
- Consumes: `decodeBody(w, r, v) bool`, `(*Server).write(w, code string, fn func() (int, any, error))`, `domain.SprintInput`, `domain.SprintEdit`, `(*domain.Service).NewSprint`, `EditSprint`, `StartSprint`, `CompleteSprint`, `SprintFile(ref string) ([]byte, error)`, `store.HashBytes`.
- Produces: `POST /api/v1/sprints`, `PATCH /api/v1/sprints/{code}`, `POST /api/v1/sprints/{code}/start`, `POST /api/v1/sprints/{code}/complete`; `needHash(w, hash string) bool`; a 409 for a sprint includes the file's hash and text.

- [x] **Step 1: Write the failing tests.** In `internal/httpserver/writes_test.go` add `"slices"` to the imports. Change the `stamps` pattern and the keys `unstamped` drops, since a closed sprint has a `closed` time stamp:

```go
var stamps = regexp.MustCompile(`(?m)^(created|updated|resolved|closed): .*\n`)
```

```go
		for _, key := range []string{"created", "updated", "resolved", "closed", "hash"} {
```

Append these tests:

```go
func TestSprintWritesChangeTheFilesAsTheCLIDoes(t *testing.T) {
	svc, h, served, here := twins(t)
	for _, c := range []struct {
		method, target, body string
		status               int
		args                 []string
	}{
		{"POST", "/api/v1/sprints", `{"name":"Checkout polish","goal":"Ship checkout.","start":"2026-11-02","end":"2026-11-13"}`, 201, []string{"sprint", "new", "Checkout polish", "--goal", "Ship checkout.", "--start", "2026-11-02", "--end", "2026-11-13", "--json"}},
		{"POST", "/api/v1/sprints", `{"name":"Next up"}`, 201, []string{"sprint", "new", "Next up", "--json"}},
		{"POST", "/api/v1/tickets", `{"title":"Cache the config","points":3,"sprint":"SPRINT-0001"}`, 201, []string{"new", "Cache the config", "--points", "3", "--sprint", "SPRINT-0001", "--json"}},
		{"PATCH", "/api/v1/sprints/SPRINT-0001", `{"name":"Checkout and cart","goal":"Ship checkout and cart.","end":"2026-11-16","expected_hash":"HASH"}`, 200, []string{"sprint", "edit", "SPRINT-0001", "--name", "Checkout and cart", "--goal", "Ship checkout and cart.", "--end", "2026-11-16", "--json"}},
		{"POST", "/api/v1/sprints/SPRINT-0001/start", "", 200, []string{"sprint", "start", "SPRINT-0001", "--json"}},
		{"POST", "/api/v1/sprints/current/complete", "", 200, []string{"sprint", "complete", "current", "--json"}},
	} {
		body := c.body
		if strings.Contains(body, "HASH") {
			sprint, err := svc.Sprint("SPRINT-0001")
			if err != nil {
				t.Fatal(err)
			}
			body = strings.ReplaceAll(body, "HASH", sprint.Hash)
		}
		w := request(h, local, c.method, c.target, body)
		var out, errOut bytes.Buffer
		if code := cli.Execute(c.args, strings.NewReader(""), &out, &errOut); code != 0 || w.Code != c.status {
			t.Fatalf("%s %s: %d %s\ncli exit %d %s", c.method, c.target, w.Code, w.Body, code, errOut.String())
		}
		if !reflect.DeepEqual(unstamped(t, w.Body.Bytes()), unstamped(t, out.Bytes())) {
			t.Errorf("%s %s answered\n%s\nthe command printed\n%s", c.method, c.target, w.Body, out.String())
		}
		if api, cmd := files(t, served), files(t, here); !reflect.DeepEqual(api, cmd) {
			t.Errorf("%s %s left the files\n%v\nthe command left\n%v", c.method, c.target, api, cmd)
		}
	}
	closed, err := svc.Sprint("SPRINT-0001")
	if err != nil || len(closed.Completed) != 0 || len(closed.Moved) != 1 || closed.Moved[0].To != "SPRINT-0002" {
		t.Errorf("the completed sprint %+v %v", closed, err)
	}
}

func TestASprintWriteIsRefusedWithItsStatus(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	for _, name := range []string{"One", "Two"} {
		if _, err := svc.NewSprint(domain.SprintInput{Name: name, Start: "2026-11-02", End: "2026-11-13"}); err != nil {
			t.Fatal(err)
		}
	}
	type refusal struct {
		method, target, body string
		status               int
		want                 string
	}
	run := func(rows []refusal) {
		t.Helper()
		for _, c := range rows {
			if strings.Contains(c.body, "HASH") {
				sprint, err := svc.Sprint("SPRINT-0001")
				if err != nil {
					t.Fatal(err)
				}
				c.body = strings.ReplaceAll(c.body, "HASH", sprint.Hash)
			}
			w := request(h, local, c.method, c.target, c.body)
			if w.Code != c.status || w.Body.String() != c.want+"\n" {
				t.Errorf("%s %s %.50s: %d %s", c.method, c.target, c.body, w.Code, w.Body)
			}
		}
	}
	missingHash := `{"error":{"code":"validation","message":"an edit needs expected_hash","hint":"send the hash the edit started from"}}`
	run([]refusal{
		{"POST", "/api/v1/sprints", `{"name":""}`, 422, `{"error":{"code":"validation","message":"a sprint needs a name"}}`},
		{"POST", "/api/v1/sprints", `{"name":"A","start":"soon"}`, 422, `{"error":{"code":"validation","message":"start \"soon\" is not a YYYY-MM-DD date"}}`},
		{"POST", "/api/v1/sprints", `{"name":"A","start":"2026-11-16","end":"2026-11-01"}`, 422, `{"error":{"code":"validation","message":"end 2026-11-01 is before start 2026-11-16"}}`},
		{"POST", "/api/v1/sprints", `{"name":"A","colour":"red"}`, 400, `{"error":{"code":"validation","message":"unknown field \"colour\""}}`},
		{"PATCH", "/api/v1/sprints/nope", `{"name":"A","expected_hash":"x"}`, 404, `{"error":{"code":"not_found","message":"no sprint nope","hint":"run diskette sprint list"}}`},
		{"PATCH", "/api/v1/sprints/SPRINT-0001", `{"name":"A"}`, 428, missingHash},
		{"PATCH", "/api/v1/sprints/SPRINT-0001", `{"name":"A","expected_hash":""}`, 428, missingHash},
		{"POST", "/api/v1/sprints/SPRINT-0001/complete", "", 422, `{"error":{"code":"validation","message":"SPRINT-0001 is not active","hint":"only the active sprint can be completed"}}`},
		{"POST", "/api/v1/sprints/current/start", "", 422, `{"error":{"code":"validation","message":"no active sprint","hint":"run diskette sprint start SPRINT"}}`},
	})

	if _, err := svc.StartSprint("SPRINT-0001"); err != nil {
		t.Fatal(err)
	}
	run([]refusal{
		{"POST", "/api/v1/sprints/SPRINT-0002/start", "", 422, `{"error":{"code":"validation","message":"SPRINT-0001 is active","hint":"run diskette sprint complete SPRINT-0001"}}`},
		{"POST", "/api/v1/sprints/SPRINT-0001/start", "", 422, `{"error":{"code":"validation","message":"SPRINT-0001 is active","hint":"only a planned sprint can start"}}`},
		{"POST", "/api/v1/sprints/SPRINT-0002/complete", "", 422, `{"error":{"code":"validation","message":"SPRINT-0002 is not active","hint":"only the active sprint can be completed"}}`},
		{"PATCH", "/api/v1/sprints/SPRINT-0001", `{"start":"2026-11-04","expected_hash":"HASH"}`, 422, `{"error":{"code":"validation","message":"SPRINT-0001 is active","hint":"only its end can change once it has started"}}`},
		{"PATCH", "/api/v1/sprints/SPRINT-0001", `{"end":"","expected_hash":"HASH"}`, 422, `{"error":{"code":"validation","message":"an active sprint needs an end date"}}`},
	})

	if _, err := svc.CompleteSprint("SPRINT-0001"); err != nil {
		t.Fatal(err)
	}
	run([]refusal{
		{"PATCH", "/api/v1/sprints/SPRINT-0001", `{"end":"2026-11-30","expected_hash":"HASH"}`, 422, `{"error":{"code":"validation","message":"SPRINT-0001 is closed","hint":"a closed sprint keeps its dates"}}`},
	})
}

func TestAStaleSprintEditGetsTheCurrentFile(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	sprint, err := svc.NewSprint(domain.SprintInput{Name: "Checkout polish", Goal: "Ship checkout."})
	if err != nil {
		t.Fatal(err)
	}
	goal := "Ship checkout and cart."
	if _, err := svc.EditSprint(sprint.Code, domain.SprintEdit{Goal: &goal}); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(filepath.Join(svc.Config().Dir, filepath.FromSlash(sprint.Path)))
	if err != nil {
		t.Fatal(err)
	}
	current := store.HashBytes(data)

	w := request(h, local, "PATCH", "/api/v1/sprints/SPRINT-0001", `{"name":"Checkout and cart","expected_hash":"`+sprint.Hash+`"}`)
	var got struct {
		Error struct{ Code, Message, Hint, Hash, Content string }
	}
	if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	e := got.Error
	if w.Code != http.StatusConflict || e.Code != "conflict" || e.Message != "SPRINT-0001 changed since it was read" || e.Hint != "its current hash is "+current || e.Hash != current || e.Content != string(data) {
		t.Fatalf("stale: %d %s", w.Code, w.Body)
	}

	// No sprint is active, so current names none.
	w = request(h, local, "PATCH", "/api/v1/sprints/current", `{"name":"Checkout and cart","expected_hash":"`+e.Hash+`"}`)
	if w.Code != http.StatusUnprocessableEntity {
		t.Errorf("current with no active sprint: %d %s", w.Code, w.Body)
	}

	// Keep mine: the same edit again with the hash the conflict returned.
	w = request(h, local, "PATCH", "/api/v1/sprints/SPRINT-0001", `{"name":"Checkout and cart","expected_hash":"`+e.Hash+`"}`)
	if saved, _ := decode(t, w.Body.Bytes()).(map[string]any); w.Code != http.StatusOK || saved["name"] != "Checkout and cart" || saved["goal"] != goal {
		t.Errorf("keep mine: %d %s", w.Code, w.Body)
	}
}

func TestOnlyThisMachineWritesSprintsUntilWritesAreAllowed(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if _, err := svc.NewSprint(domain.SprintInput{Name: "One"}); err != nil {
		t.Fatal(err)
	}
	h.AllowHosts("192.168.1.20")
	forbidden := `{"error":{"code":"forbidden","message":"only the machine serving this board can change its tickets","hint":"restart diskette serve with --allow-writes"}}` + "\n"
	for _, c := range []struct{ method, target, body string }{
		{"POST", "/api/v1/sprints", `{"name":"From the phone"}`},
		{"PATCH", "/api/v1/sprints/SPRINT-0001", `{"name":"From the phone","expected_hash":"x"}`},
		{"POST", "/api/v1/sprints/SPRINT-0001/start", ""},
		{"POST", "/api/v1/sprints/SPRINT-0001/complete", ""},
	} {
		if w := request(h, lan, c.method, c.target, c.body); w.Code != http.StatusForbidden || w.Body.String() != forbidden {
			t.Errorf("%s %s from another device: %d %s", c.method, c.target, w.Code, w.Body)
		}
	}
	for _, target := range []string{"/api/v1/sprints", "/api/v1/sprints/SPRINT-0001"} {
		if w := request(h, lan, "GET", target, ""); w.Code != http.StatusOK {
			t.Errorf("GET %s from another device: %d %s", target, w.Code, w.Body)
		}
	}
	if all, err := svc.Sprints(); err != nil || len(all) != 1 || all[0].Name != "One" || all[0].State != "planned" {
		t.Errorf("a refused write changed a sprint: %+v %v", all, err)
	}

	h.AllowWrites()
	if w := request(h, lan, "POST", "/api/v1/sprints/SPRINT-0001/start", ""); w.Code != http.StatusOK {
		t.Errorf("another device, writes allowed: %d %s", w.Code, w.Body)
	}
}

func TestASprintWriteIsAnnouncedBeforeItIsAnswered(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if _, err := svc.NewSprint(domain.SprintInput{Name: "One", Start: "2026-11-02", End: "2026-11-13"}); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config", Sprint: "SPRINT-0001"}); err != nil {
		t.Fatal(err)
	}
	ts := httptest.NewServer(h)
	defer ts.Close()
	client := &http.Client{Timeout: 10 * time.Second}

	// The first request records what the files hold, so only later changes are announced.
	first, err := client.Get(ts.URL + "/api/v1/meta")
	if err != nil {
		t.Fatal(err)
	}
	first.Body.Close()
	stream, err := client.Get(ts.URL + "/api/v1/events")
	if err != nil {
		t.Fatal(err)
	}
	defer stream.Body.Close()
	lines := make(chan string, 16)
	go func() {
		reader := bufio.NewReader(stream.Body)
		for {
			line, err := reader.ReadString('\n')
			if err != nil {
				close(lines)
				return
			}
			lines <- strings.TrimSuffix(line, "\n")
		}
	}()

	// send makes a write and decodes its answer. The pause keeps two writes out of one clock tick, which would leave a
	// file's fingerprint unchanged.
	send := func(method, target, body string) map[string]any {
		t.Helper()
		time.Sleep(20 * time.Millisecond)
		req, err := http.NewRequest(method, ts.URL+target, strings.NewReader(body))
		if err != nil {
			t.Fatal(err)
		}
		req.Header.Set("Content-Type", "application/json")
		res, err := client.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		data, err := io.ReadAll(res.Body)
		res.Body.Close()
		if err != nil || res.StatusCode >= 300 {
			t.Fatalf("%s %s: %d %s %v", method, target, res.StatusCode, data, err)
		}
		answer, _ := decode(t, data).(map[string]any)
		return answer
	}
	// await waits for one event line that starts with each prefix, in any order.
	await := func(prefixes ...string) {
		t.Helper()
		deadline := time.After(time.Second)
		for len(prefixes) > 0 {
			select {
			case line := <-lines:
				for i, prefix := range prefixes {
					if strings.HasPrefix(line, prefix) {
						prefixes = slices.Delete(prefixes, i, i+1)
						break
					}
				}
			case <-deadline:
				t.Fatalf("no event for %q", prefixes)
			}
		}
	}

	two := send("POST", "/api/v1/sprints", `{"name":"Two"}`)
	await(`data: {"kind":"added","code":"SPRINT-0002","hash":""}`)
	send("PATCH", "/api/v1/sprints/SPRINT-0002", `{"goal":"Next.","expected_hash":"`+two["hash"].(string)+`"}`)
	await(`data: {"kind":"updated","code":"SPRINT-0002","hash":""}`)
	send("POST", "/api/v1/sprints/SPRINT-0001/start", "")
	await(`data: {"kind":"updated","code":"SPRINT-0001","hash":""}`)
	send("POST", "/api/v1/sprints/SPRINT-0001/complete", "")
	await(`data: {"kind":"updated","code":"SPRINT-0001","hash":""}`, `data: {"kind":"updated","code":"ABC-0001","hash":"`)
}
```

- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette && go test ./internal/httpserver 2>&1 | head -30` → FAIL (every sprint write answers 404 `no route POST /api/v1/sprints` or 405-equivalent from the catch-all).

- [x] **Step 3: Minimal implementation.**

`internal/httpserver/server.go`, after the `GET /api/v1/sprints/{code}` line:

```go
	s.mux.HandleFunc("POST /api/v1/sprints", s.newSprint)
	s.mux.HandleFunc("PATCH /api/v1/sprints/{code}", s.editSprint)
	s.mux.HandleFunc("POST /api/v1/sprints/{code}/start", s.startSprint)
	s.mux.HandleFunc("POST /api/v1/sprints/{code}/complete", s.completeSprint)
```

`internal/httpserver/writes.go`. Change the comment of `write` to end "A conflict over the ticket or sprint code includes that file's current hash and text." and its conflict lookup to:

```go
	if err != nil && code != "" && fail.As(err).Kind == fail.Conflict {
		current = s.ticketFile(code)
		if current == nil {
			current = s.sprintFile(code)
		}
	}
```

Add after `ticketFile`:

```go
// sprintFile reads the sprint's file, a code or current, or returns nil when it cannot. The caller holds mu.
func (s *Server) sprintFile(ref string) []byte {
	data, err := s.svc.SprintFile(ref)
	if err != nil {
		return nil
	}
	return data
}

// needHash answers 428 and reports false when an edit sent no expected_hash.
func needHash(w http.ResponseWriter, hash string) bool {
	if hash != "" {
		return true
	}
	writeJSON(w, http.StatusPreconditionRequired, api.ErrorEnvelope{Error: api.Error{Code: string(fail.Validation), Message: "an edit needs expected_hash", Hint: "send the hash the edit started from"}})
	return false
}
```

In `edit`, replace the `if in.ExpectedHash == "" { ... return }` block with:

```go
	if !needHash(w, in.ExpectedHash) {
		return
	}
```

Add the request types after `editRequest`:

```go
type sprintRequest struct {
	Name  string `json:"name"`
	Goal  string `json:"goal"`
	Start string `json:"start"`
	End   string `json:"end"`
}

// sprintEditRequest names the sprint fields to change; a field left out is kept.
type sprintEditRequest struct {
	Name         *string `json:"name"`
	Goal         *string `json:"goal"`
	Start        *string `json:"start"`
	End          *string `json:"end"`
	ExpectedHash string  `json:"expected_hash"`
}
```

and the handlers after `remove`:

```go
// newSprint plans a sprint, as diskette sprint new does.
func (s *Server) newSprint(w http.ResponseWriter, r *http.Request) {
	var in sprintRequest
	if !decodeBody(w, r, &in) {
		return
	}
	s.write(w, "", func() (int, any, error) {
		sp, err := s.svc.NewSprint(domain.SprintInput{Name: in.Name, Goal: in.Goal, Start: in.Start, End: in.End})
		return http.StatusCreated, sp, err
	})
}

// editSprint changes the sprint fields the request names, as diskette sprint edit does. It needs the hash the edit
// started from, so the board never overwrites a sprint it has not read.
func (s *Server) editSprint(w http.ResponseWriter, r *http.Request) {
	var in sprintEditRequest
	if !decodeBody(w, r, &in) {
		return
	}
	if !needHash(w, in.ExpectedHash) {
		return
	}
	code := r.PathValue("code")
	s.write(w, code, func() (int, any, error) {
		sp, err := s.svc.EditSprint(code, domain.SprintEdit{Name: in.Name, Goal: in.Goal, Start: in.Start, End: in.End, ExpectedHash: in.ExpectedHash})
		return http.StatusOK, sp, err
	})
}

// startSprint makes a planned sprint active, as diskette sprint start does.
func (s *Server) startSprint(w http.ResponseWriter, r *http.Request) {
	code := r.PathValue("code")
	s.write(w, "", func() (int, any, error) {
		sp, err := s.svc.StartSprint(code)
		return http.StatusOK, sp, err
	})
}

// completeSprint closes the active sprint, as diskette sprint complete does.
func (s *Server) completeSprint(w http.ResponseWriter, r *http.Request) {
	code := r.PathValue("code")
	s.write(w, "", func() (int, any, error) {
		sp, err := s.svc.CompleteSprint(code)
		return http.StatusOK, sp, err
	})
}
```

- [x] **Step 4: Run them, watch them pass.** `cd /storage/development/lioneil/diskette && go test ./internal/httpserver 2>&1 | tail -10` → `ok`. Then run `go test -count=5 ./internal/httpserver 2>&1 | tail -5` → `ok` each time (the event test depends on timing), and the Global Constraints check.

- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add internal && git commit -m "feat: plan, edit, start and complete sprints through the API"`.

### Testing

- [x] **Unit** · `internal/httpserver/api_test.go`: show parity with the CLI for a known code, an unknown code and `current`; the hash on list and show. `internal/httpserver/writes_test.go`: every row of the error table, the 409 body, the 428 answer.
- [x] **Feature** · `internal/httpserver/writes_test.go`: the twin-project parity test for create, edit, start and complete; the write guard for the four routes; the live events for a create, an edit, a start and a complete. `cd /storage/development/lioneil/diskette && go test -count=3 ./internal/httpserver 2>&1 | tail -5` → `ok`.
- [x] **Verification** · Spec VP-3, VP-4, VP-6 and VP-7: tick only after their Verified when holds (use the `verification` skill). Manual driven 2026-11-02 on port 7759 (201, 409 hash equal to sha256sum, 428, 422, complete and live events as written); VP-6 by `TestOnlyThisMachineWritesSprintsUntilWritesAreAllowed`.

##### Manual *(covers VP-3, VP-4, VP-7)*

1. Build the binary: `cd /storage/development/lioneil/diskette && go build -o $SCRATCH/diskette ./cmd/diskette`.
2. Make a scratch project: `rm -rf $SCRATCH/api && mkdir -p $SCRATCH/api && cd $SCRATCH/api && git init -q && $SCRATCH/diskette init --key ABC && $SCRATCH/diskette new 'Cache the config' --points 3 && $SCRATCH/diskette new 'Fix the parser' --points 5`.
3. Start the server in the background: `cd $SCRATCH/api && $SCRATCH/diskette serve --port 7759 > $SCRATCH/api-serve.log 2>&1 & echo $! > $SCRATCH/api-serve.pid`, and the event stream: `curl -sN http://localhost:7759/api/v1/events > $SCRATCH/api-events.log & echo $! > $SCRATCH/api-events.pid`. Wait two seconds so the watcher records the files.
4. `curl -s -o /dev/null -w '%{http_code}\n' -X POST http://localhost:7759/api/v1/sprints -H 'Content-Type: application/json' -d '{"name":"Checkout polish","goal":"Ship checkout.","start":"2026-11-02","end":"2026-11-13"}'` prints `201`; `cat $SCRATCH/api-events.log` has `data: {"kind":"added","code":"SPRINT-0001","hash":""}`.
5. `diff <($SCRATCH/diskette sprint show SPRINT-0001 --json | jq -S .) <(curl -s http://localhost:7759/api/v1/sprints/SPRINT-0001 | jq -S .)` prints nothing.
6. `HASH=$(curl -s http://localhost:7759/api/v1/sprints/SPRINT-0001 | jq -r .hash)`, then `curl -s -X PATCH http://localhost:7759/api/v1/sprints/SPRINT-0001 -H 'Content-Type: application/json' -d "{\"name\":\"Checkout and cart\",\"goal\":\"Ship both.\",\"expected_hash\":\"$HASH\"}" | jq '{name,goal,hash}'` shows the new name and goal and a new hash. Sending the same body again answers 409 with `.error.hash` equal to `sha256sum docs/dev/sprints/SPRINT-0001-checkout-polish.md`. A body with no `expected_hash` answers 428.
7. `$SCRATCH/diskette sprint add SPRINT-0001 ABC-0001 ABC-0002`, then `curl -s -X POST http://localhost:7759/api/v1/sprints/SPRINT-0001/start | jq '{state,committed}'` shows `active` and both tickets; a second identical request answers 422 `SPRINT-0001 is active`.
8. `$SCRATCH/diskette move ABC-0001 done`, then `curl -s -X POST http://localhost:7759/api/v1/sprints/current/complete | jq '{state,completed,moved}'` shows ABC-0001 completed, ABC-0002 moved with no `to`, and `$SCRATCH/api-events.log` has `updated` events for SPRINT-0001 and ABC-0002.
9. Cleanup: `kill $(cat $SCRATCH/api-serve.pid) $(cat $SCRATCH/api-events.pid)` and `rm -rf $SCRATCH/api`.

---

## Phase 3: The MCP tools

An agent can list, read, plan, edit, start and complete sprints with the same checks. Testable alone with `go test ./internal/mcpserver`.

### Task 6: The six sprint tools

**Files:**
- Modify: `internal/mcpserver/server.go`, `internal/mcpserver/tools.go`
- Test: `internal/mcpserver/server_test.go`

**Interfaces:**
- Consumes: `(*handlers).call(fn func() (any, error)) (*mcp.CallToolResult, any, error)`, `domain.SprintInput`, `domain.SprintEdit`, the `Sprints`, `Sprint`, `NewSprint`, `EditSprint`, `StartSprint` and `CompleteSprint` methods of `*domain.Service`, `fail.New`.
- Produces: the tools `sprint_list`, `sprint_get`, `sprint_new`, `sprint_edit`, `sprint_start`, `sprint_complete`.

- [x] **Step 1: Write the failing tests.** In `internal/mcpserver/server_test.go`:

Add three rows to the table in `TestReadToolsReturnWhatTheCLIPrints`, after the `sprint_current` row:

```go
		{"sprint_list", map[string]any{}, false, []string{"sprint", "list"}},
		{"sprint_get", map[string]any{"sprint": "current"}, false, []string{"sprint", "show", "current"}},
		{"sprint_get", map[string]any{"sprint": "SPRINT-0099"}, true, []string{"sprint", "show", "SPRINT-0099"}},
```

Rename `TestTheToolsAreThirteenAndNoneDeletes` to `TestTheToolsAreNineteenAndNoneDeletes` and set:

```go
	want := []string{"doc_get", "doc_write", "sprint_add", "sprint_complete", "sprint_current", "sprint_edit", "sprint_get", "sprint_list", "sprint_new", "sprint_remove", "sprint_start", "team_list", "ticket_comment", "ticket_create", "ticket_get", "ticket_link", "ticket_move", "ticket_search", "ticket_update"}
```

Append:

```go
func TestSprintWriteTools(t *testing.T) {
	svc, cs := connect(t)
	created, isError := call(t, cs, "sprint_new", map[string]any{"name": "Checkout polish", "goal": "Ship checkout.", "start": "2026-11-02", "end": "2026-11-13"})
	sprint, _ := created.(map[string]any)
	if isError || sprint["code"] != "SPRINT-0001" || sprint["state"] != "planned" || sprint["hash"] == "" || sprint["goal"] != "Ship checkout." {
		t.Fatalf("sprint_new: %v", created)
	}
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config", Sprint: "SPRINT-0001"}); err != nil {
		t.Fatal(err)
	}
	if got, isError := call(t, cs, "sprint_new", map[string]any{"name": ""}); !isError || errorCode(got) != "validation" {
		t.Errorf("blank name: %v", got)
	}

	for name, args := range map[string]map[string]any{
		"a blank hash":     {"sprint": "SPRINT-0001", "expected_hash": "", "name": "Overwrite"},
		"no hash":          {"sprint": "SPRINT-0001", "name": "Overwrite"},
		"a blank-only hash": {"sprint": "SPRINT-0001", "expected_hash": "  ", "name": "Overwrite"},
	} {
		if got, isError := call(t, cs, "sprint_edit", args); !isError || errorCode(got) != "validation" {
			t.Errorf("sprint_edit with %s: %v", name, got)
		}
	}
	read := sprint["hash"].(string)
	edited, isError := call(t, cs, "sprint_edit", map[string]any{"sprint": "SPRINT-0001", "expected_hash": read, "name": "Checkout and cart", "goal": "Ship both."})
	if m, _ := edited.(map[string]any); isError || m["name"] != "Checkout and cart" || m["goal"] != "Ship both." || m["hash"] == read {
		t.Fatalf("sprint_edit: %v", edited)
	}
	if got, isError := call(t, cs, "sprint_edit", map[string]any{"sprint": "SPRINT-0001", "expected_hash": read, "name": "Stale"}); !isError || errorCode(got) != "conflict" {
		t.Errorf("stale hash: %v", got)
	}

	started, isError := call(t, cs, "sprint_start", map[string]any{"sprint": "SPRINT-0001"})
	if m, _ := started.(map[string]any); isError || m["state"] != "active" || len(m["committed"].([]any)) != 1 {
		t.Fatalf("sprint_start: %v", started)
	}
	if got, isError := call(t, cs, "sprint_start", map[string]any{"sprint": "SPRINT-0001"}); !isError || errorCode(got) != "validation" {
		t.Errorf("second start: %v", got)
	}

	completed, isError := call(t, cs, "sprint_complete", map[string]any{"sprint": "current"})
	m, _ := completed.(map[string]any)
	if isError || m["state"] != "closed" || len(m["completed"].([]any)) != 0 || len(m["moved"].([]any)) != 1 {
		t.Fatalf("sprint_complete: %v", completed)
	}
	if moved := m["moved"].([]any)[0].(map[string]any); moved["code"] != "ABC-0001" || moved["to"] != nil {
		t.Errorf("moved entry: %v", moved)
	}
	if got, isError := call(t, cs, "sprint_complete", map[string]any{"sprint": "SPRINT-0001"}); !isError || errorCode(got) != "validation" {
		t.Errorf("second complete: %v", got)
	}
}

func TestTheInstructionsSayWhereSprintEditGetsItsHash(t *testing.T) {
	_, cs := connect(t)
	got := cs.InitializeResult().Instructions
	if !strings.Contains(got, "sprint_edit") || !strings.Contains(got, "sprint_get") {
		t.Errorf("instructions %q", got)
	}
}
```

If `ClientSession.InitializeResult()` is not in the SDK version in `go.mod`, drop the second test and check the string through `go doc github.com/modelcontextprotocol/go-sdk/mcp ClientSession` for the accessor it offers.

- [x] **Step 2: Run them, watch them fail.** `cd /storage/development/lioneil/diskette && go test ./internal/mcpserver 2>&1 | head -20` → FAIL (`tool "sprint_list" not found`, the tool-name list has thirteen entries).

- [x] **Step 3: Minimal implementation.**

`internal/mcpserver/server.go`: end `instructions` with " Read a sprint with sprint_get and send the hash it returns as expected_hash to sprint_edit." (before the closing quote, after "archive a ticket by moving it to archived."). Register, after the `sprint_current` line:

```go
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_list", Description: "List the sprints with their state, dates and points.", Annotations: read}, h.sprintList)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_get", Description: "Read a sprint, or current for the active one, with its goal, points, tickets and the hash sprint_edit needs.", Annotations: read}, h.sprintGet)
```

and after the `sprint_remove` line:

```go
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_new", Description: "Plan a sprint, numbered after the highest one."}, h.sprintNew)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_edit", Description: "Change a sprint's name, goal, start or end; a field left out is kept. Name and goal change in any state, start and end while the sprint is planned, and only end while it is active. Send the hash sprint_get returned as expected_hash."}, h.sprintEdit)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_start", Description: "Start a planned sprint and record the tickets it commits to."}, h.sprintStart)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_complete", Description: "Close the active sprint and move its open tickets to the next planned sprint, or to the backlog when none is planned."}, h.sprintComplete)
```

`internal/mcpserver/tools.go`: add the input types after `codesInput`:

```go
type sprintInput struct {
	Sprint string `json:"sprint" jsonschema:"a sprint code, or current for the active sprint"`
}

type sprintNewInput struct {
	Name  string `json:"name" jsonschema:"the sprint's name"`
	Goal  string `json:"goal,omitempty" jsonschema:"what the sprint is for"`
	Start string `json:"start,omitempty" jsonschema:"the first day, YYYY-MM-DD; the day it starts when left out"`
	End   string `json:"end,omitempty" jsonschema:"the last day, YYYY-MM-DD; two weeks from the start when left out"`
}

type sprintEditInput struct {
	Sprint       string  `json:"sprint" jsonschema:"a sprint code, or current for the active sprint"`
	ExpectedHash string  `json:"expected_hash,omitempty" jsonschema:"the hash sprint_get returned; the edit is refused when the sprint changed since"`
	Name         *string `json:"name,omitempty" jsonschema:"the new name"`
	Goal         *string `json:"goal,omitempty" jsonschema:"what the sprint is for, or empty to clear"`
	Start        *string `json:"start,omitempty" jsonschema:"the first day, YYYY-MM-DD, or empty to clear; a planned sprint only"`
	End          *string `json:"end,omitempty" jsonschema:"the last day, YYYY-MM-DD; not on a closed sprint"`
}
```

and the handlers after `sprintRemove`:

```go
func (h *handlers) sprintList(_ context.Context, _ *mcp.CallToolRequest, _ none) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.Sprints() })
}

func (h *handlers) sprintGet(_ context.Context, _ *mcp.CallToolRequest, in sprintInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.Sprint(in.Sprint) })
}

func (h *handlers) sprintNew(_ context.Context, _ *mcp.CallToolRequest, in sprintNewInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		return h.svc.NewSprint(domain.SprintInput{Name: in.Name, Goal: in.Goal, Start: in.Start, End: in.End})
	})
}

// sprintEdit refuses a blank hash, which the CLI allows, so an agent always changes the sprint it read.
func (h *handlers) sprintEdit(_ context.Context, _ *mcp.CallToolRequest, in sprintEditInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		if strings.TrimSpace(in.ExpectedHash) == "" {
			return nil, fail.New(fail.Validation, "sprint_edit needs expected_hash", "call sprint_get "+in.Sprint+" and send the hash it returns")
		}
		return h.svc.EditSprint(in.Sprint, domain.SprintEdit{Name: in.Name, Goal: in.Goal, Start: in.Start, End: in.End, ExpectedHash: in.ExpectedHash})
	})
}

func (h *handlers) sprintStart(_ context.Context, _ *mcp.CallToolRequest, in sprintInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.StartSprint(in.Sprint) })
}

func (h *handlers) sprintComplete(_ context.Context, _ *mcp.CallToolRequest, in sprintInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.CompleteSprint(in.Sprint) })
}
```

- [x] **Step 4: Run them, watch them pass.** `cd /storage/development/lioneil/diskette && go test ./internal/mcpserver 2>&1 | tail -5` → `ok`. Then the Global Constraints check, including `go test ./cmd/diskette` (the `mcp.txtar` script lists nothing about tools, so it keeps passing).

- [x] **Step 5: Commit.** `cd /storage/development/lioneil/diskette && git add internal && git commit -m "feat: add the sprint tools to the MCP server"`.

### Testing

- [x] **Unit** · `internal/mcpserver/server_test.go`: the nineteen tool names; `sprint_list` and `sprint_get` against the CLI's JSON, including `current` and an unknown code; each write tool's success and its refusals (blank, missing and whitespace hash, stale hash, a second start, a second complete).
- [x] **Feature** · `internal/mcpserver/server_test.go`: `TestSprintWriteTools` runs plan, edit, start and complete in order through a client session. `cd /storage/development/lioneil/diskette && go test ./... 2>&1 | tail -20` → all `ok`.
- [x] **Verification** · Spec VP-5: tick only after its Verified when holds (use the `verification` skill). Manual driven 2026-11-02: nineteen tools over stdio, the instructions name sprint_edit, a whitespace hash is refused.

##### Manual *(covers VP-5)*

1. Build: `cd /storage/development/lioneil/diskette && go build -o $SCRATCH/diskette ./cmd/diskette`.
2. Make a scratch project with a team member: `rm -rf $SCRATCH/mcp && mkdir -p $SCRATCH/mcp && cd $SCRATCH/mcp && git init -q && $SCRATCH/diskette init --key ABC && $SCRATCH/diskette team add ada --name 'Ada Lovelace' && $SCRATCH/diskette whoami ada`.
3. List the tools over stdio: `printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"check","version":"1"}}}' '{"jsonrpc":"2.0","method":"notifications/initialized"}' '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' | $SCRATCH/diskette mcp --as ada | jq -r 'select(.id==2) | .result.tools[].name'` prints nineteen names including `sprint_complete`, `sprint_edit`, `sprint_get`, `sprint_list`, `sprint_new` and `sprint_start`.
4. Cleanup: `rm -rf $SCRATCH/mcp`.

---

## User Testing Guide

*Not rehearsed: rehearsal skipped for this session at the user's request.*
*Needs you: step 12 needs a second device on your network, or skip it; an automated test covers the refusal.*

### Setup

1. Build the board and the binary: `cd /storage/development/lioneil/diskette && make build`.
2. Make a scratch project and tickets: `rm -rf /tmp/sprint-api && mkdir -p /tmp/sprint-api && cd /tmp/sprint-api && git init -q && export D=/storage/development/lioneil/diskette/diskette && $D init --key ABC && $D new 'Cache the config' --points 3 && $D new 'Fix the parser' --points 5 && $D new 'Write the docs' --points 2`.
3. Add a team member for the MCP step: `$D team add ada --name 'Ada Lovelace' && $D whoami ada`.
4. Terminal 1, serve it in the foreground on the spare port: `cd /tmp/sprint-api && /storage/development/lioneil/diskette/diskette serve --port 7759`.
5. Terminal 2, the working terminal: `cd /tmp/sprint-api && export D=/storage/development/lioneil/diskette/diskette B=http://localhost:7759/api/v1`.
6. Terminal 3, the live events: `curl -sN http://localhost:7759/api/v1/events`. It prints `retry: 2000` and then waits. Leave it open and wait two seconds.

### Walkthrough *(covers VP-1 to VP-7)*

1. In terminal 2, plan a sprint: `curl -s -X POST $B/sprints -H 'Content-Type: application/json' -d '{"name":"Checkout polish","goal":"Ship checkout.","start":"2026-11-02","end":"2026-11-13"}' | jq .`. Expect a JSON object with `"code": "SPRINT-0001"`, `"state": "planned"`, `"goal": "Ship checkout."`, a `path` of `docs/dev/sprints/SPRINT-0001-checkout-polish.md` and a 64-digit `hash`. Terminal 3 prints `data: {"kind":"added","code":"SPRINT-0001","hash":""}`.
2. Check the refusals: `curl -s -X POST $B/sprints -H 'Content-Type: application/json' -d '{"name":""}'` prints `{"error":{"code":"validation","message":"a sprint needs a name"}}`; with `{"name":"A","start":"soon"}` it prints the message `start \"soon\" is not a YYYY-MM-DD date`; with `{"name":"A","start":"2026-11-16","end":"2026-11-01"}` it prints `end 2026-11-01 is before start 2026-11-16`.
3. Compare the API with the CLI: `diff <($D sprint show SPRINT-0001 --json | jq -S .) <(curl -s $B/sprints/SPRINT-0001 | jq -S .)` prints nothing. `curl -s $B/sprints | jq '.[0].hash'` prints the same hash as step 1. `curl -s $B/sprints/SPRINT-0099` prints a `not_found` error with the message `no sprint SPRINT-0099` and the hint `did you mean SPRINT-0001?`.
4. Put tickets in the sprint: `$D sprint add SPRINT-0001 ABC-0001 ABC-0002`.
5. Edit it with the hash you read: `HASH=$(curl -s $B/sprints/SPRINT-0001 | jq -r .hash)`, then `curl -s -X PATCH $B/sprints/SPRINT-0001 -H 'Content-Type: application/json' -d "{\"name\":\"Checkout and cart\",\"goal\":\"Ship checkout and cart.\",\"end\":\"2026-11-16\",\"expected_hash\":\"$HASH\"}" | jq '{name,goal,end,hash}'`. Expect the new name, goal and end, and a hash different from `$HASH`. Terminal 3 prints an `updated` event for SPRINT-0001. `cat docs/dev/sprints/SPRINT-0001-checkout-polish.md` shows `name: Checkout and cart`, the new goal under `## Goal`, and `## Retro` after it; the file name still says `checkout-polish`.
6. Check the hash rules. Send the same request again with the old `$HASH`: it answers 409 with `.error.message` `SPRINT-0001 changed since it was read`, and `.error.hash` equal to `sha256sum docs/dev/sprints/SPRINT-0001-checkout-polish.md | cut -d' ' -f1`. Send a request with no `expected_hash`: `curl -s -X PATCH $B/sprints/SPRINT-0001 -H 'Content-Type: application/json' -d '{"name":"X"}'` answers 428 with the message `an edit needs expected_hash`.
7. Edit from the CLI: `$D sprint edit SPRINT-0001 --goal 'Ship checkout and cart, then tidy.'` prints `SPRINT-0001` and the path. `$D sprint edit SPRINT-0001 --expected-hash 0000 --name X` fails with `SPRINT-0001 changed since it was read`.
8. Start the sprint: `curl -s -X POST $B/sprints/SPRINT-0001/start | jq '{state,start,end,committed}'`. Expect `"state": "active"`, the dates, and both tickets in `committed`. Terminal 3 prints an `updated` event for SPRINT-0001. Run the same request again: it answers 422 with `SPRINT-0001 is active` and the hint `only a planned sprint can start`. Plan a second sprint with `curl -s -X POST $B/sprints -H 'Content-Type: application/json' -d '{"name":"Next up"}' | jq .code` and start it: `curl -s -X POST $B/sprints/SPRINT-0002/start` answers 422 with `SPRINT-0001 is active` and the hint `run diskette sprint complete SPRINT-0001`.
9. Edit the active sprint: `HASH=$(curl -s $B/sprints/SPRINT-0001 | jq -r .hash)`; a request with `{"start":"2026-11-05","expected_hash":"$HASH"}` (send the real hash) answers 422 with `SPRINT-0001 is active` and the hint `only its end can change once it has started`. A request with `{"end":"2026-11-20","expected_hash":"..."}` answers 200.
10. Complete it: `$D move ABC-0001 done`, then `curl -s -X POST $B/sprints/current/complete | jq '{state,completed,moved}'`. Expect `closed`, ABC-0001 in `completed`, and ABC-0002 in `moved` with `"to": "SPRINT-0002"`. Terminal 3 prints `updated` events for SPRINT-0001 and ABC-0002. `curl -s -X POST $B/sprints/SPRINT-0001/complete` answers 422 with `SPRINT-0001 is not active`.
11. Edit the closed sprint: a request with `{"goal":"Shipped.","expected_hash":"<current hash>"}` answers 200; one with `{"end":"2026-11-30","expected_hash":"<current hash>"}` answers 422 with `SPRINT-0001 is closed` and the hint `a closed sprint keeps its dates`.
12. Needs a second device: stop terminal 1 with Ctrl+C and run `cd /tmp/sprint-api && /storage/development/lioneil/diskette/diskette serve --host <this machine's LAN address> --port 7759`. From another device on the network run `curl -s -X POST http://<that address>:7759/api/v1/sprints -H 'Content-Type: application/json' -d '{"name":"From the phone"}'`: it answers 403 with `only the machine serving this board can change its tickets` and the hint `restart diskette serve with --allow-writes`, and `curl -s http://<that address>:7759/api/v1/sprints` still answers the list.
13. The MCP tools: `printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"check","version":"1"}}}' '{"jsonrpc":"2.0","method":"notifications/initialized"}' '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' | $D mcp --as ada | jq -r 'select(.id==2) | .result.tools[].name'` lists nineteen names, including `sprint_list`, `sprint_get`, `sprint_new`, `sprint_edit`, `sprint_start` and `sprint_complete`.

### Cleanup

1. Press Ctrl+C in terminal 1 (the server) and terminal 3 (the event stream).
2. `rm -rf /tmp/sprint-api`.
