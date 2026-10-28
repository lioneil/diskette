# Sprints: Implementation Plan

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [x]` checkboxes.

**Code:** DEV-0010 · **Date:** 2026-10-28 · **Spec:** [DEV-0010-sprints.md](../specs/DEV-0010-sprints.md)

**Goal:** Add sprints: a `sprint:` field on tickets, sprint files under `<root>/sprints/`, the `sprint` command group (`new`, `start`, `add`, `remove`, `complete`, `list`, `show`), a scope log kept in step with the tickets by reconciling, and completion that moves unresolved tickets on.

**Architecture:** The existing layers stay. `api` gains `Sprint` and `SprintEntry` and `Ticket.Sprint`. `store` gains the sprint file (`store/sprint.go`) and list-of-mapping fields on `Doc`. `index` gains a `sprint` column (schema 4) and a `Sprints` query filter. `domain` gains `sprints.go` (files, start, add, remove, complete, reconcile), and `mutate` reconciles the active sprint after every write. `cli` gains `sprint.go` and the `--sprint` flag, the `sprint` query key and the `sprint` row in `show`. Sprint files are read from disk on each call and are not indexed.

**Tech stack:** Go 1.26, `github.com/spf13/cobra`, `go.yaml.in/yaml/v3` (node API), `modernc.org/sqlite`, `github.com/rogpeppe/go-internal/testscript`. No new dependencies.

## Global constraints

- Repo: `/home/user/diskette`, branch `feat/DEV-0010-sprints`. Commit as `git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "<subject>"`.
- Commit messages are a Conventional Commits subject line only, with no body and no trailer of any kind.
- Source files, comments, test names, fixtures and commit messages that touch source never mention ticket codes such as DEV-0010, phases, tasks, acceptance criteria, specs, plans or `docs/plan`/`docs/specs`/`docs/dev` paths of this repo's tracker. Fixture ticket codes use the key `ABC`; sprint codes are `SPRINT-0001` and up.
- No em dashes or en dashes anywhere, in code, comments, docs or commit messages.
- Tests: happy paths plus a test only where it guards a real invariant. Real temp directories and real SQLite; the filesystem is never mocked.
- Before every commit: `gofmt -l .` prints nothing, `go vet ./...` exits 0, and the package's tests pass. Before the last commit, `go test -count=1 ./...` passes.
- Every sprint error is a `fail.Validation` (exit 2) except an unknown sprint, which is `fail.NotFound` (also exit 2).

## Code grounding

- Modify: `internal/api/api.go`: `Ticket.Sprint`; new `Sprint` and `SprintEntry`.
- Modify: `internal/store/ticket.go:36-56`: `Ticket.API` fills `Sprint`.
- Create: `internal/store/sprint.go`: `SprintPrefix`, `Sprint`, `SprintFileName`, `SprintCode`, `LoadSprint`, `SprintBody`, `(*Sprint).Goal`, `(*Sprint).API`, `(*Doc).GetEntries`, `SetEntries`, `AppendEntries`.
- Modify: `internal/store/store_test.go`: sprint file round trip.
- Modify: `internal/index/index.go:24-57, 76-80, 329-340, 389-410, 461-475`: schema 4, `sprint` column, `Query.Sprints`.
- Modify: `internal/index/index_test.go`: list by sprint.
- Modify: `internal/domain/validate.go:65-74`: `checkDate`, used by `checkDue`.
- Create: `internal/domain/sprints.go`: everything sprint in the domain.
- Modify: `internal/domain/service.go:51-65`: `mutate` reconciles after the second refresh.
- Modify: `internal/domain/create.go:21-25, 36-66`: `NewTicket.Sprint`.
- Modify: `internal/domain/update.go:12-18, 21-75`: `Edit.Sprint`.
- Modify: `internal/domain/domain_test.go`: the sprint tests.
- Create: `internal/cli/sprint.go`: the `sprint` command group.
- Modify: `internal/cli/root.go`: register `sprint`, add `minArgs`.
- Modify: `internal/cli/new.go`, `internal/cli/edit.go`, `internal/cli/list.go`, `internal/cli/show.go`: `--sprint`, the `sprint` query key, the `sprint` row.
- Create: `cmd/diskette/testdata/sprints.txtar`: the end-to-end script.

Reuse and confidence:

- List fields of mappings are edited through the node tree like `Doc.SetLinks` (`internal/store/doc.go:302`), so comments in a sprint file survive. Rejected: a typed struct unmarshalled from the frontmatter, which drops unknown keys and comments.
- A sprint's tickets come from `index.List` with a new `Sprints` filter, mirroring `Assignees` (`internal/index/index.go:389-405`). Rejected: a separate `Members` query, which would duplicate `List`.
- Every write goes through `Service.mutate` (`internal/domain/service.go:51`), like `Update` and `Move`. Multi-ticket writes render every file before writing any, like `Move`'s `pendingWrite` (`internal/domain/move.go:79`).
- The scope log is reconciled from counts in the sprint file against the indexed `sprint` fields. Rejected: remembering each ticket's previous sprint in the index, which is deleted on every schema change and empty on a fresh clone, so it would log twice or never.
- Sprint numbers are the highest existing number plus one, read under the lock. Rejected: a second sequence file, which a sprint folder never needs since sprint files are never deleted.

---

## Phase 1: Sprints

Everything ships together: the commands share the sprint files and the scope log, and the testscript drives them as one cycle.

### Task 1: Sprint files and entries in the store

**Files:**
- Modify: `internal/api/api.go`
- Modify: `internal/store/ticket.go`
- Create: `internal/store/sprint.go`
- Test: `internal/store/store_test.go`

**Interfaces:**
- Consumes: `store.Read(path string) (*Doc, error)`, `(*Doc).find(key string) int`, `(*Doc).put(key string, value *yaml.Node)`, `(*Doc).Delete(key string)`, `(*Doc).Get(key string) string`.
- Produces: `api.Sprint`, `api.SprintEntry{Code string; Points *int; At, To string}`, `api.Ticket.Sprint string`; `store.SprintPrefix = "SPRINT-"`, `store.Sprint{Code, Path string; Doc *Doc}`, `store.SprintFileName(code, slug string) string`, `store.SprintCode(name string) (string, bool)`, `store.LoadSprint(path string) (*Sprint, error)`, `store.SprintBody(goal string) string`, `(*Sprint).Goal() string`, `(*Sprint).API(projectDir string) api.Sprint`, `(*Doc).GetEntries(key string) []api.SprintEntry`, `(*Doc).SetEntries(key string, entries []api.SprintEntry)`, `(*Doc).AppendEntries(key string, entries []api.SprintEntry)`.

- [x] **Step 1: Write the failing tests.** Append to `internal/store/store_test.go`, and add `"reflect"` and `"github.com/lioneil/diskette/internal/api"` to its imports:

```go
func TestSprintEntriesRoundTripAndKeepComments(t *testing.T) {
	d, err := Parse([]byte("---\nname: Checkout polish # kept\nstate: active\ncommitted:\n  - {code: ABC-0001, points: 3}\n---\n\n## Goal\n\nShip it.\n\n## Retro\n"))
	if err != nil {
		t.Fatal(err)
	}
	three := 3
	if got := d.GetEntries("committed"); !reflect.DeepEqual(got, []api.SprintEntry{{Code: "ABC-0001", Points: &three}}) {
		t.Fatalf("committed %+v", got)
	}
	d.AppendEntries("committed", []api.SprintEntry{{Code: "ABC-0003", To: "SPRINT-0002"}})
	d.AppendEntries("added", []api.SprintEntry{{Code: "ABC-0002", At: "2026-10-27T14:02:00+08:00"}})
	data, err := d.Bytes()
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(data), "# kept") {
		t.Errorf("comment dropped:\n%s", data)
	}
	back, err := Parse(data)
	if err != nil {
		t.Fatal(err)
	}
	want := []api.SprintEntry{{Code: "ABC-0001", Points: &three}, {Code: "ABC-0003", To: "SPRINT-0002"}}
	if got := back.GetEntries("committed"); !reflect.DeepEqual(got, want) {
		t.Errorf("committed after append %+v", got)
	}
	if got := back.GetEntries("added"); len(got) != 1 || got[0].At != "2026-10-27T14:02:00+08:00" {
		t.Errorf("added %+v", got)
	}
	back.SetEntries("added", nil)
	if got := back.GetEntries("added"); len(got) != 0 {
		t.Errorf("added after clearing %+v", got)
	}
	if goal := (&Sprint{Doc: back}).Goal(); goal != "Ship it." {
		t.Errorf("goal %q", goal)
	}
}

func TestSprintCodeAndBody(t *testing.T) {
	if code, ok := SprintCode("SPRINT-0003-checkout-polish.md"); !ok || code != "SPRINT-0003" {
		t.Errorf("code %q %v", code, ok)
	}
	if _, ok := SprintCode("notes.md"); ok {
		t.Error("notes.md read as a sprint")
	}
	if goal := (&Sprint{Doc: NewDoc(SprintBody(""))}).Goal(); goal != "" {
		t.Errorf("empty goal %q", goal)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/store/` fails to compile: `undefined: api.SprintEntry`, `d.GetEntries undefined`, `undefined: Sprint`.

- [x] **Step 3: Add the API shapes.** In `internal/api/api.go`, add `Sprint` to `Ticket` right after `Parent`:

```go
	Sprint   string   `json:"sprint,omitempty"`
```

and append:

```go
// Sprint is one sprint. DonePoints and ScopePoints are the done and total points: for a closed sprint from its
// completed and moved lists, otherwise from the tickets in it now. Body and Tickets are filled by show only.
type Sprint struct {
	Code        string        `json:"code"`
	Name        string        `json:"name"`
	State       string        `json:"state"`
	Start       string        `json:"start,omitempty"`
	End         string        `json:"end,omitempty"`
	Closed      string        `json:"closed,omitempty"`
	Goal        string        `json:"goal,omitempty"`
	Committed   []SprintEntry `json:"committed"`
	Added       []SprintEntry `json:"added"`
	Removed     []SprintEntry `json:"removed"`
	Completed   []SprintEntry `json:"completed"`
	Moved       []SprintEntry `json:"moved"`
	DonePoints  int           `json:"done_points"`
	ScopePoints int           `json:"scope_points"`
	Path        string        `json:"path"`
	Body        string        `json:"body,omitempty"`
	Tickets     []Ticket      `json:"tickets,omitempty"`
}

// SprintEntry is a ticket in one of a sprint's lists. At is set on added and removed entries, and To on a moved
// entry whose ticket went to another sprint.
type SprintEntry struct {
	Code   string `json:"code"`
	Points *int   `json:"points,omitempty"`
	At     string `json:"at,omitempty"`
	To     string `json:"to,omitempty"`
}
```

In `internal/store/ticket.go`, `(*Ticket).API`, add after `Parent:   d.Get("parent"),`:

```go
		Sprint:   d.Get("sprint"),
```

- [x] **Step 4: Write the sprint file.** Create `internal/store/sprint.go`:

```go
package store

import (
	"path/filepath"
	"regexp"
	"strconv"
	"strings"

	"go.yaml.in/yaml/v3"

	"github.com/lioneil/diskette/internal/api"
)

// SprintPrefix starts every sprint code, as in SPRINT-0003.
const SprintPrefix = "SPRINT-"

var sprintName = regexp.MustCompile(`^(SPRINT-[0-9]{4,})-[a-z0-9-]+\.md$`)

// Sprint is a sprint file: <root>/sprints/<code>-<slug>.md.
type Sprint struct {
	Code string
	Path string // absolute path of the sprint file
	Doc  *Doc
}

func SprintFileName(code, slug string) string { return code + "-" + slug + ".md" }

// SprintCode returns the code a sprint file's name starts with, and false for any other file.
func SprintCode(name string) (string, bool) {
	m := sprintName.FindStringSubmatch(name)
	if m == nil {
		return "", false
	}
	return m[1], true
}

func LoadSprint(path string) (*Sprint, error) {
	d, err := Read(path)
	if err != nil {
		return nil, err
	}
	code, _ := SprintCode(filepath.Base(path))
	return &Sprint{Code: code, Path: path, Doc: d}, nil
}

// SprintBody is the body of a new sprint file: the goal under a Goal heading, then an empty Retro heading.
func SprintBody(goal string) string {
	if goal = strings.TrimSpace(goal); goal == "" {
		return "\n## Goal\n\n## Retro\n"
	}
	return "\n## Goal\n\n" + goal + "\n\n## Retro\n"
}

// Goal returns the text under the body's Goal heading, up to the next heading.
func (sp *Sprint) Goal() string {
	_, rest, ok := strings.Cut(sp.Doc.Body, "## Goal\n")
	if !ok {
		return ""
	}
	if i := strings.Index(rest, "\n## "); i >= 0 {
		rest = rest[:i]
	}
	return strings.TrimSpace(rest)
}

// API is the sprint's JSON shape without its points, body or tickets, with Path relative to projectDir.
func (sp *Sprint) API(projectDir string) api.Sprint {
	rel, err := filepath.Rel(projectDir, sp.Path)
	if err != nil {
		rel = sp.Path
	}
	d := sp.Doc
	return api.Sprint{
		Code:      sp.Code,
		Name:      d.Get("name"),
		State:     d.Get("state"),
		Start:     d.Get("start"),
		End:       d.Get("end"),
		Closed:    d.Get("closed"),
		Goal:      sp.Goal(),
		Committed: d.GetEntries("committed"),
		Added:     d.GetEntries("added"),
		Removed:   d.GetEntries("removed"),
		Completed: d.GetEntries("completed"),
		Moved:     d.GetEntries("moved"),
		Path:      filepath.ToSlash(rel),
	}
}

// GetEntries reads a list of {code, points, at, to} mappings. Items without a code are skipped.
func (d *Doc) GetEntries(key string) []api.SprintEntry {
	out := []api.SprintEntry{}
	i := d.find(key)
	if i < 0 || d.fields.Content[i+1].Kind != yaml.SequenceNode {
		return out
	}
	for _, item := range d.fields.Content[i+1].Content {
		if item.Kind != yaml.MappingNode {
			continue
		}
		var e api.SprintEntry
		for j := 0; j+1 < len(item.Content); j += 2 {
			value := item.Content[j+1].Value
			switch item.Content[j].Value {
			case "code":
				e.Code = value
			case "points":
				if n, err := strconv.Atoi(value); err == nil {
					e.Points = &n
				}
			case "at":
				e.At = value
			case "to":
				e.To = value
			}
		}
		if e.Code != "" {
			out = append(out, e)
		}
	}
	return out
}

// SetEntries writes a list of entries, one flow mapping per line. An empty list removes the field.
func (d *Doc) SetEntries(key string, entries []api.SprintEntry) {
	if len(entries) == 0 {
		d.Delete(key)
		return
	}
	seq := &yaml.Node{Kind: yaml.SequenceNode}
	for _, e := range entries {
		seq.Content = append(seq.Content, entryNode(e))
	}
	d.put(key, seq)
}

// AppendEntries adds entries to the end of a list, keeping the items already there and their comments.
func (d *Doc) AppendEntries(key string, entries []api.SprintEntry) {
	if len(entries) == 0 {
		return
	}
	i := d.find(key)
	if i < 0 || d.fields.Content[i+1].Kind != yaml.SequenceNode {
		d.SetEntries(key, entries)
		return
	}
	seq := d.fields.Content[i+1]
	for _, e := range entries {
		seq.Content = append(seq.Content, entryNode(e))
	}
}

func entryNode(e api.SprintEntry) *yaml.Node {
	m := &yaml.Node{Kind: yaml.MappingNode, Style: yaml.FlowStyle}
	add := func(key, tag, value string) {
		if value != "" {
			m.Content = append(m.Content, &yaml.Node{Kind: yaml.ScalarNode, Value: key}, &yaml.Node{Kind: yaml.ScalarNode, Tag: tag, Value: value})
		}
	}
	add("code", "!!str", e.Code)
	if e.Points != nil {
		add("points", "!!int", strconv.Itoa(*e.Points))
	}
	add("at", "!!str", e.At)
	add("to", "!!str", e.To)
	return m
}
```

- [x] **Step 5: Run them, watch them pass.** `go test ./internal/store/` → `ok`.
- [x] **Step 6: Commit.** `gofmt -l . && go vet ./...` print nothing; `git add -A internal && git commit -m "feat(store): read and write sprint files"`.

### Task 2: The sprint column in the index

**Files:**
- Modify: `internal/index/index.go`
- Test: `internal/index/index_test.go`

**Interfaces:**
- Consumes: `api.Ticket.Sprint string`.
- Produces: `index.Query.Sprints []string` (ORed like `Assignees`), schema version `"4"`.

- [x] **Step 1: Write the failing test.** Append to `internal/index/index_test.go` (the file's `setup(t)` returns `(*config.Config, *Index)`, and `write(t, cfg, column, code, front, body)` writes `---\n<front>---\n\n<body>\n` to `<root>/<column>/<code>/<code>-ticket-x.md`):

```go
func TestListFiltersBySprint(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "backlog", "ABC-0001", "title: A\nsprint: SPRINT-0001\n", "")
	write(t, cfg, "archived", "ABC-0002", "title: B\nsprint: SPRINT-0001\n", "")
	write(t, cfg, "backlog", "ABC-0003", "title: C\n", "")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	got, err := ix.List(Query{Sprints: []string{"SPRINT-0001"}, All: true})
	if err != nil {
		t.Fatal(err)
	}
	if len(got) != 2 || got[0].Code != "ABC-0001" || got[1].Code != "ABC-0002" || got[0].Sprint != "SPRINT-0001" {
		t.Errorf("%+v", got)
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/index/ -run TestListFiltersBySprint` fails to compile: `unknown field Sprints in struct literal`.

- [x] **Step 3: Add the column.** In `internal/index/index.go`:

Change `const schemaVersion = "3"` to `const schemaVersion = "4"`.

In the `CREATE TABLE tickets` statement, add after `parent TEXT NOT NULL,`:

```sql
	sprint TEXT NOT NULL,
```

Change `ticketColumns` to:

```go
const ticketColumns = `code, column_name, path, hash, title, type, priority, assignee, reporter, points, due, parent, sprint, ord, created, updated, resolved, body`
```

Add the field to `Query`:

```go
type Query struct {
	Columns, Types, Priorities, Assignees, Labels, Sprints []string
	Text                                                   string
	All                                                    bool
}
```

In `upsert`, change the insert to:

```go
	res, err := tx.Exec(`INSERT INTO tickets (code, column_name, path, mtime, size, hash, title, type, priority, assignee, reporter, points, due, parent, sprint, ord, created, updated, resolved, body)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		t.Code, t.Column, state.path, state.mtime, state.size, t.Hash, t.Title, t.Type, t.Priority, t.Assignee, t.Reporter, t.Points, t.Due, t.Parent, t.Sprint, t.Order, t.Created, t.Updated, t.Resolved, t.Body)
```

In `List`, add after `in("assignee", q.Assignees)`:

```go
	in("sprint", q.Sprints)
```

In `query`, change the scan to:

```go
		if err := rows.Scan(&t.Code, &t.Column, &path, &t.Hash, &t.Title, &t.Type, &t.Priority, &t.Assignee, &t.Reporter, &points, &t.Due, &t.Parent, &t.Sprint, &order, &t.Created, &t.Updated, &t.Resolved, &t.Body); err != nil {
```

- [x] **Step 4: Run it, watch it pass.** `go test ./internal/index/` → `ok` (the schema test rebuilds from any other version, so it still passes).
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...` print nothing; `git add -A internal && git commit -m "feat(index): index the sprint field"`.

### Task 3: Creating, starting and reading sprints in the domain

**Files:**
- Modify: `internal/domain/validate.go`
- Create: `internal/domain/sprints.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `(*Service).mutate(fn func() error) error`, `(*Service).rel(path string) string`, `(*Service).stamp() string`, `s.Now func() time.Time`, `s.cfg.TicketsDir() string`, `s.cfg.IsResolved(column string) bool`, `s.ix.List(index.Query) ([]api.Ticket, error)`, `store.LoadSprint`, `store.SprintCode`, `store.SprintFileName`, `store.SprintBody`, `store.SprintPrefix`, `store.Slug(title string) string`, `store.CodeLess(a, b string) bool`, `store.Write(path string, data []byte, expectedHash string) (string, error)`, `first(errs ...error) error`, `fail.Suggest(value string, options []string) string`.
- Produces: `domain.SprintInput{Name, Goal, Start, End string}`, `(*Service).NewSprint(in SprintInput) (api.Sprint, error)`, `(*Service).StartSprint(ref string) (api.Sprint, error)`, `(*Service).Sprints() ([]api.Sprint, error)`, `(*Service).Sprint(ref string) (api.Sprint, error)`, `(*Service).SprintCode(ref string) (string, error)`, and unexported `sprints`, `sprint`, `active`, `members`, `view`, `writeSprint`, `checkDate`, `pointsOf`, `sumPoints`.

- [x] **Step 1: Write the failing test.** Append to `internal/domain/domain_test.go` (its `setup(t)` gives a project with key `ABC`, team member `ada`, and a clock fixed at `2026-10-27T14:02:00+08:00`):

```go
func TestSprintsAreNumberedAndOnlyOneIsActive(t *testing.T) {
	s := setup(t)
	three := 3
	a, err := s.Create(NewTicket{Title: "A", Points: &three})
	if err != nil {
		t.Fatal(err)
	}
	one, err := s.NewSprint(SprintInput{Name: "Checkout polish", Goal: "Ship checkout."})
	if err != nil || one.Code != "SPRINT-0001" || one.State != "planned" || one.Goal != "Ship checkout." || one.Path != "docs/dev/sprints/SPRINT-0001-checkout-polish.md" {
		t.Fatalf("one %+v %v", one, err)
	}
	two, err := s.NewSprint(SprintInput{Name: "Next", Start: "2026-11-16"})
	if err != nil || two.Code != "SPRINT-0002" || two.Start != "2026-11-16" {
		t.Fatalf("two %+v %v", two, err)
	}
	if _, err := s.NewSprint(SprintInput{Name: "Bad", Start: "2026-11-16", End: "2026-11-01"}); err == nil || fail.As(err).Message != "end 2026-11-01 is before start 2026-11-16" {
		t.Errorf("bad dates: %v", err)
	}
	if _, err := s.SprintCode("current"); err == nil || fail.As(err).Message != "no active sprint" {
		t.Errorf("no current: %v", err)
	}
	if _, err := s.Create(NewTicket{Title: "B", Sprint: one.Code}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Update(a.Code, Edit{Sprint: &one.Code}); err != nil {
		t.Fatal(err)
	}
	started, err := s.StartSprint(one.Code)
	if err != nil {
		t.Fatal(err)
	}
	if started.State != "active" || started.Start != "2026-10-27" || started.End != "2026-11-09" || started.ScopePoints != 3 || len(started.Committed) != 2 || started.Committed[0].Code != a.Code || *started.Committed[0].Points != 3 {
		t.Errorf("started %+v", started)
	}
	if _, err := s.StartSprint(two.Code); err == nil || fail.As(err).Message != "SPRINT-0001 is active" {
		t.Errorf("second start: %v", err)
	}
	if code, err := s.SprintCode("current"); err != nil || code != one.Code {
		t.Errorf("current %q %v", code, err)
	}
	if _, err := s.SprintCode("SPRINT-0010"); err == nil || fail.As(err).Kind != fail.NotFound || fail.As(err).Hint != "did you mean SPRINT-0001?" {
		t.Errorf("unknown: %v", err)
	}
	all, err := s.Sprints()
	if err != nil || len(all) != 2 || all[1].Code != two.Code {
		t.Errorf("sprints %+v %v", all, err)
	}
	shown, err := s.Sprint("current")
	if err != nil || len(shown.Tickets) != 2 || !strings.Contains(shown.Body, "Ship checkout.") {
		t.Errorf("show %+v %v", shown, err)
	}
}
```

This test also uses `NewTicket.Sprint` and `Edit.Sprint`, which Task 4 adds; write Task 3's code and Task 4's field changes before running it. Steps 3 to 5 here add the sprint files; Task 4, Step 3 adds the ticket field. Run this test at the end of Task 4.

- [x] **Step 2: Add `checkDate`.** In `internal/domain/validate.go`, replace `checkDue` with:

```go
func checkDue(value string) error { return checkDate("due", value) }

func checkDate(field, value string) error {
	if value == "" {
		return nil
	}
	if _, err := time.Parse("2006-01-02", value); err != nil {
		return fail.New(fail.Validation, fmt.Sprintf("%s %q is not a YYYY-MM-DD date", field, value), "")
	}
	return nil
}
```

- [x] **Step 3: Write the sprint files.** Create `internal/domain/sprints.go`:

```go
package domain

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/store"
)

// SprintInput is a new sprint. Start and End are YYYY-MM-DD dates and may be empty.
type SprintInput struct {
	Name, Goal, Start, End string
}

func (s *Service) sprintsDir() string { return filepath.Join(s.cfg.TicketsDir(), "sprints") }

// sprints loads every sprint file, in code order.
func (s *Service) sprints() ([]*store.Sprint, error) {
	entries, err := os.ReadDir(s.sprintsDir())
	if errors.Is(err, fs.ErrNotExist) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var out []*store.Sprint
	for _, e := range entries {
		if _, ok := store.SprintCode(e.Name()); !ok || e.IsDir() {
			continue
		}
		path := filepath.Join(s.sprintsDir(), e.Name())
		sp, err := store.LoadSprint(path)
		if err != nil {
			return nil, fail.New(fail.Validation, fmt.Sprintf("cannot read %s: %v", s.rel(path), err), "fix its frontmatter by hand")
		}
		out = append(out, sp)
	}
	sort.Slice(out, func(i, j int) bool { return store.CodeLess(out[i].Code, out[j].Code) })
	return out, nil
}

// sprint finds a sprint by its code, or the active sprint for "current".
func (s *Service) sprint(ref string) (*store.Sprint, error) {
	all, err := s.sprints()
	if err != nil {
		return nil, err
	}
	codes := make([]string, 0, len(all))
	for _, sp := range all {
		if sp.Code == ref || (ref == "current" && sp.Doc.Get("state") == "active") {
			return sp, nil
		}
		codes = append(codes, sp.Code)
	}
	if ref == "current" {
		return nil, fail.New(fail.Validation, "no active sprint", "run diskette sprint start SPRINT")
	}
	hint := fail.Suggest(ref, codes)
	if hint == "" {
		hint = "run diskette sprint list"
	}
	return nil, fail.New(fail.NotFound, "no sprint "+ref, hint)
}

// active returns the active sprint, or nil when no sprint is active.
func (s *Service) active() (*store.Sprint, error) {
	all, err := s.sprints()
	if err != nil {
		return nil, err
	}
	for _, sp := range all {
		if sp.Doc.Get("state") == "active" {
			return sp, nil
		}
	}
	return nil, nil
}

// SprintCode resolves a sprint reference, a code or "current", to the sprint's code.
func (s *Service) SprintCode(ref string) (string, error) {
	sp, err := s.sprint(ref)
	if err != nil {
		return "", err
	}
	return sp.Code, nil
}

// members lists the tickets whose sprint field names code, in every column, by code.
func (s *Service) members(code string) ([]api.Ticket, error) {
	tickets, err := s.ix.List(index.Query{Sprints: []string{code}, All: true})
	if err != nil {
		return nil, err
	}
	sort.Slice(tickets, func(i, j int) bool { return store.CodeLess(tickets[i].Code, tickets[j].Code) })
	return tickets, nil
}

func pointsOf(p *int) int {
	if p == nil {
		return 0
	}
	return *p
}

func sumPoints(entries []api.SprintEntry) int {
	n := 0
	for _, e := range entries {
		n += pointsOf(e.Points)
	}
	return n
}

// view loads a sprint with its points, and with full set its body and tickets too.
func (s *Service) view(ref string, full bool) (api.Sprint, error) {
	sp, err := s.sprint(ref)
	if err != nil {
		return api.Sprint{}, err
	}
	out := sp.API(s.cfg.Dir)
	members, err := s.members(sp.Code)
	if err != nil {
		return api.Sprint{}, err
	}
	if out.State == "closed" {
		out.DonePoints = sumPoints(out.Completed)
		out.ScopePoints = out.DonePoints + sumPoints(out.Moved)
	} else {
		for _, t := range members {
			out.ScopePoints += pointsOf(t.Points)
			if s.cfg.IsResolved(t.Column) {
				out.DonePoints += pointsOf(t.Points)
			}
		}
	}
	if full {
		out.Body = strings.TrimPrefix(sp.Doc.Body, "\n")
		for i := range members {
			members[i].Body = ""
		}
		out.Tickets = members
	}
	return out, nil
}

func (s *Service) writeSprint(sp *store.Sprint) error {
	data, err := sp.Doc.Bytes()
	if err != nil {
		return err
	}
	_, err = store.Write(sp.Path, data, sp.Doc.Hash)
	return err
}

// Sprints lists every sprint with its points. Like every sprint command it first logs any scope change of the
// active sprint that its file does not record yet.
func (s *Service) Sprints() ([]api.Sprint, error) {
	if err := s.mutate(func() error { return nil }); err != nil {
		return nil, err
	}
	all, err := s.sprints()
	if err != nil {
		return nil, err
	}
	out := make([]api.Sprint, 0, len(all))
	for _, sp := range all {
		v, err := s.view(sp.Code, false)
		if err != nil {
			return nil, err
		}
		out = append(out, v)
	}
	return out, nil
}

// Sprint returns one sprint with its body and tickets, after logging any unlogged scope change.
func (s *Service) Sprint(ref string) (api.Sprint, error) {
	if err := s.mutate(func() error { return nil }); err != nil {
		return api.Sprint{}, err
	}
	return s.view(ref, true)
}

// NewSprint writes a planned sprint numbered one past the highest sprint number in use.
func (s *Service) NewSprint(in SprintInput) (api.Sprint, error) {
	if strings.TrimSpace(in.Name) == "" {
		return api.Sprint{}, fail.New(fail.Validation, "a sprint needs a name", "")
	}
	if err := first(checkDate("start", in.Start), checkDate("end", in.End)); err != nil {
		return api.Sprint{}, err
	}
	if in.Start != "" && in.End != "" && in.End < in.Start {
		return api.Sprint{}, fail.New(fail.Validation, "end "+in.End+" is before start "+in.Start, "")
	}
	var code string
	err := s.mutate(func() error {
		all, err := s.sprints()
		if err != nil {
			return err
		}
		n := 0
		for _, sp := range all {
			number, _ := strconv.Atoi(strings.TrimPrefix(sp.Code, store.SprintPrefix))
			n = max(n, number)
		}
		code = fmt.Sprintf("%s%04d", store.SprintPrefix, n+1)
		d := store.NewDoc(store.SprintBody(in.Goal))
		d.Set("name", in.Name)
		d.Set("state", "planned")
		d.SetTime("start", in.Start)
		d.SetTime("end", in.End)
		data, err := d.Bytes()
		if err != nil {
			return err
		}
		if err := os.MkdirAll(s.sprintsDir(), 0o755); err != nil {
			return err
		}
		_, err = store.Write(filepath.Join(s.sprintsDir(), store.SprintFileName(code, store.Slug(in.Name))), data, "")
		return err
	})
	if err != nil {
		return api.Sprint{}, err
	}
	return s.view(code, false)
}

// StartSprint makes a planned sprint active. It fills in an unset start (today) and end (two weeks on, both ends
// counted) and records the tickets in the sprint as committed.
func (s *Service) StartSprint(ref string) (api.Sprint, error) {
	var code string
	err := s.mutate(func() error {
		sp, err := s.sprint(ref)
		if err != nil {
			return err
		}
		code = sp.Code
		if state := sp.Doc.Get("state"); state != "planned" {
			return fail.New(fail.Validation, code+" is "+state, "only a planned sprint can start")
		}
		current, err := s.active()
		if err != nil {
			return err
		}
		if current != nil {
			return fail.New(fail.Validation, current.Code+" is active", "run diskette sprint complete "+current.Code)
		}
		members, err := s.members(code)
		if err != nil {
			return err
		}
		committed := make([]api.SprintEntry, 0, len(members))
		for _, t := range members {
			committed = append(committed, api.SprintEntry{Code: t.Code, Points: t.Points})
		}
		d := sp.Doc
		start := d.Get("start")
		if start == "" {
			start = s.Now().Format("2006-01-02")
			d.SetTime("start", start)
		}
		if err := checkDate("start", start); err != nil {
			return err
		}
		if d.Get("end") == "" {
			day, _ := time.Parse("2006-01-02", start)
			d.SetTime("end", day.AddDate(0, 0, 13).Format("2006-01-02"))
		}
		d.Set("state", "active")
		d.SetEntries("committed", committed)
		return s.writeSprint(sp)
	})
	if err != nil {
		return api.Sprint{}, err
	}
	return s.view(code, false)
}
```

- [x] **Step 4: Build.** `go build ./...` fails only on the test's `NewTicket.Sprint` and `Edit.Sprint` until Task 4, Step 3; `go vet ./internal/domain/` without the test is clean.
- [x] **Step 5: Commit after Task 4.** This task's code is committed with Task 4, once `TestSprintsAreNumberedAndOnlyOneIsActive` passes.

### Task 4: The sprint field on tickets, add and remove

**Files:**
- Modify: `internal/domain/create.go`, `internal/domain/update.go`
- Modify: `internal/domain/sprints.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `(*Service).sprint(ref string) (*store.Sprint, error)` (a code, or `"current"` for the active one; `fail.NotFound` with a `did you mean` hint for an unknown code), `(*Service).load(code string) (*store.Ticket, error)`, `(*Service).Get(code string) (api.Ticket, error)`, `(*Service).view(ref string, full bool) (api.Sprint, error)`, `pendingWrite{path string; data []byte; hash string}` from `internal/domain/move.go`.
- Produces: `NewTicket.Sprint string`, `Edit.Sprint *string`, `(*Service).AddToSprint(ref string, codes []string) (api.Sprint, error)`, `(*Service).RemoveFromSprint(codes []string) ([]api.Ticket, error)`, and unexported `joinable(ref string) (string, error)`, `leavable(code, current string) error`, `loadAll(codes []string) ([]*store.Ticket, error)`, `setSprint(tickets []*store.Ticket, sprint string) error`.

- [x] **Step 1: Write the failing test.** Append to `internal/domain/domain_test.go`:

```go
func TestAddAndRemoveSetTheSprintField(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	a, err := s.Create(NewTicket{Title: "A", Sprint: one.Code})
	if err != nil || a.Sprint != one.Code {
		t.Fatalf("create %+v %v", a, err)
	}
	if _, err := s.Create(NewTicket{Title: "X", Sprint: "SPRINT-0010"}); err == nil || fail.As(err).Hint != "did you mean SPRINT-0001?" {
		t.Errorf("unknown sprint: %v", err)
	}
	if _, err := s.Create(NewTicket{Title: "X", Sprint: "current"}); err == nil || fail.As(err).Message != "no active sprint" {
		t.Errorf("no current: %v", err)
	}
	b, err := s.Create(NewTicket{Title: "B"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.AddToSprint(one.Code, []string{b.Code, "ABC-0099"}); err == nil || fail.As(err).Kind != fail.NotFound {
		t.Errorf("unknown ticket: %v", err)
	}
	if got, _ := s.Get(b.Code); got.Sprint != "" {
		t.Errorf("a refused add wrote %s", b.Code)
	}
	if _, err := s.AddToSprint(one.Code, []string{b.Code, b.Code}); err != nil {
		t.Fatal(err)
	}
	if got, _ := s.Get(b.Code); got.Sprint != one.Code {
		t.Errorf("added %+v", got)
	}
	empty := ""
	if got, err := s.Update(b.Code, Edit{Sprint: &empty}); err != nil || got.Sprint != "" {
		t.Errorf("edit clears %+v %v", got, err)
	}
	removed, err := s.RemoveFromSprint([]string{a.Code})
	if err != nil || len(removed) != 1 || removed[0].Sprint != "" {
		t.Errorf("removed %+v %v", removed, err)
	}
}
```

- [x] **Step 2: Run both sprint tests, watch them fail.** `go test ./internal/domain/ -run 'Sprint'` fails to compile: `unknown field Sprint in struct literal of type NewTicket`, `s.AddToSprint undefined`.

- [x] **Step 3: Add the field to create and update.** In `internal/domain/create.go`, change `NewTicket` to:

```go
type NewTicket struct {
	Title, Type, Priority, Assignee, Due, Parent, Sprint string
	Points                                               *int
	Labels                                               []string
}
```

In `Create`, replace

```go
		var err error
		if code, err = s.mint(); err != nil {
```

with

```go
		var err error
		if in.Sprint != "" {
			if in.Sprint, err = s.joinable(in.Sprint); err != nil {
				return err
			}
		}
		if code, err = s.mint(); err != nil {
```

and add after `d.Set("parent", in.Parent)`:

```go
		d.Set("sprint", in.Sprint)
```

In `internal/domain/update.go`, change `Edit` to:

```go
// Edit names the fields to change. A nil field is left as it is; an empty Assignee, Due, Parent or Sprint clears the field.
type Edit struct {
	Title, Type, Priority, Assignee, Due, Parent, Sprint, Body *string
	Points                                                     *int
	Labels                                                     *[]string
	// ExpectedHash, when set, must match the ticket file's current hash or the edit is refused as a conflict.
	ExpectedHash string
}
```

In `Update`, add right after the `if err := first(checks...); err != nil { return err }` block:

```go
		if e.Sprint != nil && *e.Sprint != "" {
			joined, err := s.joinable(*e.Sprint)
			if err != nil {
				return err
			}
			e.Sprint = &joined
		}
		if e.Sprint != nil && *e.Sprint != d.Get("sprint") {
			if err := s.leavable(code, d.Get("sprint")); err != nil {
				return err
			}
		}
```

and add after `set("parent", e.Parent)`:

```go
		set("sprint", e.Sprint)
```

- [x] **Step 4: Add add, remove and their checks.** Append to `internal/domain/sprints.go`:

```go
// joinable resolves the sprint a ticket is being put in, refusing a closed one.
func (s *Service) joinable(ref string) (string, error) {
	sp, err := s.sprint(ref)
	if err != nil {
		return "", err
	}
	if sp.Doc.Get("state") == "closed" {
		return "", fail.New(fail.Validation, sp.Code+" is closed", "run diskette sprint list")
	}
	return sp.Code, nil
}

// leavable refuses to take a ticket out of a closed sprint, which keeps the tickets it held when it closed.
// A sprint field naming no sprint file can always change.
func (s *Service) leavable(code, current string) error {
	if current == "" {
		return nil
	}
	sp, err := s.sprint(current)
	if err != nil {
		if fail.As(err).Kind == fail.NotFound {
			return nil
		}
		return err
	}
	if sp.Doc.Get("state") == "closed" {
		return fail.New(fail.Validation, sp.Code+" is closed", code+" keeps the closed sprint it was in")
	}
	return nil
}

// loadAll reads each ticket once, in the order given, and fails on the first code that does not exist.
func (s *Service) loadAll(codes []string) ([]*store.Ticket, error) {
	seen := map[string]bool{}
	var out []*store.Ticket
	for _, code := range codes {
		if seen[code] {
			continue
		}
		seen[code] = true
		t, err := s.load(code)
		if err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, nil
}

// setSprint sets each ticket's sprint field, stamping updated, and skips a ticket already in that sprint. Every file
// is rendered before any is written, so a ticket that cannot be rewritten stops the change before it starts.
func (s *Service) setSprint(tickets []*store.Ticket, sprint string) error {
	var writes []pendingWrite
	for _, t := range tickets {
		if t.Doc.Get("sprint") == sprint {
			continue
		}
		t.Doc.Set("sprint", sprint)
		t.Doc.SetTime("updated", s.stamp())
		data, err := t.Doc.Bytes()
		if err != nil {
			return err
		}
		writes = append(writes, pendingWrite{t.Path, data, t.Doc.Hash})
	}
	for _, w := range writes {
		if _, err := store.Write(w.path, w.data, w.hash); err != nil {
			return err
		}
	}
	return nil
}

// AddToSprint puts tickets in a sprint. Every code is checked before any ticket is written.
func (s *Service) AddToSprint(ref string, codes []string) (api.Sprint, error) {
	var sprint string
	err := s.mutate(func() error {
		var err error
		if sprint, err = s.joinable(ref); err != nil {
			return err
		}
		tickets, err := s.loadAll(codes)
		if err != nil {
			return err
		}
		for _, t := range tickets {
			if current := t.Doc.Get("sprint"); current != sprint {
				if err := s.leavable(t.Code, current); err != nil {
					return err
				}
			}
		}
		return s.setSprint(tickets, sprint)
	})
	if err != nil {
		return api.Sprint{}, err
	}
	return s.view(sprint, false)
}

// RemoveFromSprint takes tickets out of their sprint. Every code is checked before any ticket is written.
func (s *Service) RemoveFromSprint(codes []string) ([]api.Ticket, error) {
	err := s.mutate(func() error {
		tickets, err := s.loadAll(codes)
		if err != nil {
			return err
		}
		for _, t := range tickets {
			if err := s.leavable(t.Code, t.Doc.Get("sprint")); err != nil {
				return err
			}
		}
		return s.setSprint(tickets, "")
	})
	if err != nil {
		return nil, err
	}
	out := make([]api.Ticket, 0, len(codes))
	for _, code := range codes {
		t, err := s.Get(code)
		if err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, nil
}
```

- [x] **Step 5: Run them, watch them pass.** `go test ./internal/domain/` → `ok` (both `TestSprintsAreNumberedAndOnlyOneIsActive` and `TestAddAndRemoveSetTheSprintField` pass, and the existing tests still pass).
- [x] **Step 6: Commit.** `gofmt -l . && go vet ./...` print nothing; `git add -A internal && git commit -m "feat(domain): plan, start, fill and empty sprints"`.

### Task 5: Reconciling the scope log

**Files:**
- Modify: `internal/domain/service.go`
- Modify: `internal/domain/sprints.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `(*Service).active() (*store.Sprint, error)` (nil when no sprint is active), `(*Service).members(code string) ([]api.Ticket, error)` (by code), `(*Service).writeSprint(sp *store.Sprint) error`, `(*Service).abs(rel string) string`, `(*Service).stamp() string`, `s.ix.Get(code string) (api.Ticket, bool, error)`, `(*Doc).GetEntries`, `(*Doc).AppendEntries`.
- Produces: unexported `(*Service).reconcile() error`, `(*Service).modified(rel string) string`; `mutate` calls `reconcile` after its second refresh.

- [x] **Step 1: Write the failing test.** Append to `internal/domain/domain_test.go`:

```go
func TestReconcileLogsEachScopeChangeOnce(t *testing.T) {
	s := setup(t)
	three := 3
	a, err := s.Create(NewTicket{Title: "A", Points: &three})
	if err != nil {
		t.Fatal(err)
	}
	b, err := s.Create(NewTicket{Title: "B"})
	if err != nil {
		t.Fatal(err)
	}
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.AddToSprint(one.Code, []string{a.Code}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.StartSprint(one.Code); err != nil {
		t.Fatal(err)
	}

	// A hand edit puts B in the sprint; the next sprint command logs it once.
	path := filepath.Join(s.cfg.Dir, b.Path)
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(strings.Replace(string(data), "title: B\n", "title: B\nsprint: SPRINT-0001\n", 1)), 0o644); err != nil {
		t.Fatal(err)
	}
	got, err := s.Sprint(one.Code)
	if err != nil || len(got.Added) != 1 || got.Added[0].Code != b.Code || got.Added[0].At == "" {
		t.Fatalf("added %+v %v", got.Added, err)
	}

	// Reading again, or rebuilding the index, adds nothing.
	if got, err = s.Sprint(one.Code); err != nil || len(got.Added) != 1 {
		t.Fatalf("second read %+v %v", got.Added, err)
	}
	s.Close()
	for _, name := range []string{"state.sqlite", "state.sqlite-wal", "state.sqlite-shm"} {
		os.Remove(filepath.Join(s.cfg.StateDir(), name))
	}
	fresh, err := Open(s.cfg)
	if err != nil {
		t.Fatal(err)
	}
	fresh.Now, fresh.GitEmail = s.Now, s.GitEmail
	t.Cleanup(func() { fresh.Close() })
	if got, err = fresh.Sprint(one.Code); err != nil || len(got.Added) != 1 || len(got.Removed) != 0 {
		t.Fatalf("after rebuild %+v %+v %v", got.Added, got.Removed, err)
	}

	// Removing A and deleting B are both logged, B with now as its time.
	if _, err := fresh.RemoveFromSprint([]string{a.Code}); err != nil {
		t.Fatal(err)
	}
	if err := fresh.Remove(b.Code); err != nil {
		t.Fatal(err)
	}
	got, err = fresh.Sprint(one.Code)
	if err != nil || len(got.Removed) != 2 || got.Removed[0].Code != a.Code || *got.Removed[0].Points != 3 || got.Removed[1].Code != b.Code || got.Removed[1].At != "2026-10-27T14:02:00+08:00" {
		t.Errorf("removed %+v %v", got.Removed, err)
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/domain/ -run TestReconcileLogsEachScopeChangeOnce` → FAIL at `added [] <nil>`.

- [x] **Step 3: Reconcile.** Append to `internal/domain/sprints.go`:

```go
// reconcile appends to the active sprint's added and removed lists each membership change they do not record yet.
// A code is a logged member while it appears more often in committed and added than in removed; the actual members
// are the tickets whose sprint field names the sprint. Comparing the two logs a change made by hand or on another
// clone exactly once, at the ticket file's modification time. The caller holds the lock and has refreshed the index.
func (s *Service) reconcile() error {
	sp, err := s.active()
	if err != nil || sp == nil {
		return err
	}
	d := sp.Doc
	count := map[string]int{}
	points := map[string]*int{}
	for _, key := range []string{"committed", "added"} {
		for _, e := range d.GetEntries(key) {
			count[e.Code]++
			points[e.Code] = e.Points
		}
	}
	for _, e := range d.GetEntries("removed") {
		count[e.Code]--
	}
	members, err := s.members(sp.Code)
	if err != nil {
		return err
	}
	in := map[string]bool{}
	var added, removed []api.SprintEntry
	for _, t := range members {
		in[t.Code] = true
		if count[t.Code] <= 0 {
			added = append(added, api.SprintEntry{Code: t.Code, Points: t.Points, At: s.modified(t.Path)})
		}
	}
	var gone []string
	for code, n := range count {
		if n > 0 && !in[code] {
			gone = append(gone, code)
		}
	}
	sort.Slice(gone, func(i, j int) bool { return store.CodeLess(gone[i], gone[j]) })
	for _, code := range gone {
		e := api.SprintEntry{Code: code, Points: points[code], At: s.stamp()}
		t, ok, err := s.ix.Get(code)
		if err != nil {
			return err
		}
		if ok {
			e.Points, e.At = t.Points, s.modified(t.Path)
		}
		removed = append(removed, e)
	}
	if len(added)+len(removed) == 0 {
		return nil
	}
	d.AppendEntries("added", added)
	d.AppendEntries("removed", removed)
	return s.writeSprint(sp)
}

// modified is the modification time of a file given relative to the project, or now when it cannot be read.
func (s *Service) modified(rel string) string {
	info, err := os.Stat(s.abs(rel))
	if err != nil {
		return s.stamp()
	}
	return info.ModTime().In(s.Now().Location()).Format(time.RFC3339)
}
```

In `internal/domain/service.go`, change the doc comment and the end of `mutate` to:

```go
// mutate runs fn holding the repo lock, with the index refreshed before and after, then logs any scope change of the
// active sprint.
func (s *Service) mutate(fn func() error) error {
	l, err := lock.Acquire(s.cfg.StateDir())
	if err != nil {
		return err
	}
	defer l.Release()
	if _, err := s.ix.Refresh(); err != nil {
		return err
	}
	if err := fn(); err != nil {
		return err
	}
	if _, err := s.ix.Refresh(); err != nil {
		return err
	}
	return s.reconcile()
}
```

- [x] **Step 4: Run it, watch it pass.** `go test ./internal/domain/` → `ok`.
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...` print nothing; `git add -A internal && git commit -m "feat(domain): log every scope change of the active sprint once"`.

### Task 6: Completing a sprint

**Files:**
- Modify: `internal/domain/sprints.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `(*Service).sprint`, `(*Service).sprints() ([]*store.Sprint, error)` (in code order), `(*Service).reconcile() error`, `(*Service).members`, `(*Service).loadAll`, `(*Service).setSprint(tickets []*store.Ticket, sprint string) error`, `(*Service).writeSprint`, `(*Service).view`, `s.cfg.IsResolved(column string) bool`.
- Produces: `(*Service).CompleteSprint(ref string) (api.Sprint, error)`.

- [x] **Step 1: Write the failing test.** Append to `internal/domain/domain_test.go`:

```go
func TestCompleteMovesUnresolvedTicketsOn(t *testing.T) {
	s := setup(t)
	three, five := 3, 5
	a, err := s.Create(NewTicket{Title: "A", Points: &three})
	if err != nil {
		t.Fatal(err)
	}
	b, err := s.Create(NewTicket{Title: "B", Points: &five})
	if err != nil {
		t.Fatal(err)
	}
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	two, err := s.NewSprint(SprintInput{Name: "Two"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.AddToSprint(one.Code, []string{a.Code, b.Code}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.CompleteSprint(one.Code); err == nil || fail.As(err).Message != "SPRINT-0001 is not active" {
		t.Errorf("planned: %v", err)
	}
	if _, err := s.StartSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Move(a.Code, "done", nil); err != nil {
		t.Fatal(err)
	}
	closed, err := s.CompleteSprint("current")
	if err != nil {
		t.Fatal(err)
	}
	if closed.State != "closed" || closed.Closed != "2026-10-27T14:02:00+08:00" || closed.DonePoints != 3 || closed.ScopePoints != 8 {
		t.Errorf("closed %+v", closed)
	}
	if len(closed.Completed) != 1 || closed.Completed[0].Code != a.Code || len(closed.Moved) != 1 || closed.Moved[0] != (api.SprintEntry{Code: b.Code, Points: closed.Moved[0].Points, To: two.Code}) || *closed.Moved[0].Points != 5 {
		t.Errorf("lists %+v %+v", closed.Completed, closed.Moved)
	}
	if got, _ := s.Get(b.Code); got.Sprint != two.Code {
		t.Errorf("b %+v", got)
	}
	if got, _ := s.Get(a.Code); got.Sprint != one.Code {
		t.Errorf("a %+v", got)
	}

	// A closed sprint keeps its tickets.
	empty := ""
	if _, err := s.Update(a.Code, Edit{Sprint: &empty}); err == nil || fail.As(err).Message != "SPRINT-0001 is closed" {
		t.Errorf("leave closed: %v", err)
	}
	if _, err := s.AddToSprint(one.Code, []string{b.Code}); err == nil || fail.As(err).Message != "SPRINT-0001 is closed" {
		t.Errorf("join closed: %v", err)
	}

	// With no planned sprint left, completing takes the ticket out of any sprint and leaves its column alone.
	if _, err := s.StartSprint(two.Code); err != nil {
		t.Fatal(err)
	}
	again, err := s.CompleteSprint(two.Code)
	if err != nil || len(again.Moved) != 1 || again.Moved[0].To != "" {
		t.Fatalf("again %+v %v", again, err)
	}
	if got, _ := s.Get(b.Code); got.Sprint != "" || got.Column != "backlog" {
		t.Errorf("b after the last sprint %+v", got)
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/domain/ -run TestCompleteMovesUnresolvedTicketsOn` fails to compile: `s.CompleteSprint undefined`.

- [x] **Step 3: Complete.** Append to `internal/domain/sprints.go`:

```go
// CompleteSprint closes the active sprint. It logs any unlogged scope change first, records the resolved tickets as
// completed, and moves every unresolved ticket to the planned sprint with the lowest number, or out of any sprint
// when none is planned. The tickets are written before the sprint file.
func (s *Service) CompleteSprint(ref string) (api.Sprint, error) {
	var code string
	err := s.mutate(func() error {
		sp, err := s.sprint(ref)
		if err != nil {
			return err
		}
		code = sp.Code
		if sp.Doc.Get("state") != "active" {
			return fail.New(fail.Validation, code+" is not active", "only the active sprint can be completed")
		}
		if err := s.reconcile(); err != nil {
			return err
		}
		all, err := s.sprints()
		if err != nil {
			return err
		}
		next := ""
		for _, other := range all {
			if other.Code == code {
				sp = other
			} else if next == "" && other.Doc.Get("state") == "planned" {
				next = other.Code
			}
		}
		members, err := s.members(code)
		if err != nil {
			return err
		}
		var completed, moved []api.SprintEntry
		var unresolved []string
		for _, t := range members {
			if s.cfg.IsResolved(t.Column) {
				completed = append(completed, api.SprintEntry{Code: t.Code, Points: t.Points})
				continue
			}
			moved = append(moved, api.SprintEntry{Code: t.Code, Points: t.Points, To: next})
			unresolved = append(unresolved, t.Code)
		}
		tickets, err := s.loadAll(unresolved)
		if err != nil {
			return err
		}
		if err := s.setSprint(tickets, next); err != nil {
			return err
		}
		d := sp.Doc
		d.Set("state", "closed")
		d.SetTime("closed", s.stamp())
		d.SetEntries("completed", completed)
		d.SetEntries("moved", moved)
		return s.writeSprint(sp)
	})
	if err != nil {
		return api.Sprint{}, err
	}
	return s.view(code, false)
}
```

The loop over `all` reloads `sp` after `reconcile`, which may have rewritten its file and changed its hash.

- [x] **Step 4: Run it, watch it pass.** `go test ./internal/domain/` → `ok`.
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...` print nothing; `git add -A internal && git commit -m "feat(domain): complete a sprint and move its open tickets on"`.

### Task 7: The sprint commands and the sprint field on the command line

**Files:**
- Create: `internal/cli/sprint.go`
- Modify: `internal/cli/root.go`, `internal/cli/new.go`, `internal/cli/edit.go`, `internal/cli/list.go`, `internal/cli/show.go`

**Interfaces:**
- Consumes: `domain.SprintInput{Name, Goal, Start, End string}`, `(*Service).NewSprint(SprintInput) (api.Sprint, error)`, `StartSprint(ref string) (api.Sprint, error)`, `AddToSprint(ref string, codes []string) (api.Sprint, error)`, `RemoveFromSprint(codes []string) ([]api.Ticket, error)`, `CompleteSprint(ref string) (api.Sprint, error)`, `Sprints() ([]api.Sprint, error)`, `Sprint(ref string) (api.Sprint, error)` (with `Body` and `Tickets`), `SprintCode(ref string) (string, error)`; `a.service() (*domain.Service, error)`, `a.printJSON(v any) error`, `writeRows(w io.Writer, rows [][]string) error`, `writeTable(w io.Writer, tickets []api.Ticket) error`, `args(n int, usage string) cobra.PositionalArgs`.
- Produces: `(*app).sprintCmd() *cobra.Command`, `minArgs(n int, usage string) cobra.PositionalArgs`, `count(n int, noun string) string`, `tally(entries []api.SprintEntry) string`.

- [x] **Step 1: Add `minArgs` and register the group.** In `internal/cli/root.go`, add after `maxArgs`:

```go
// minArgs requires at least n positional arguments and reports fewer as a validation error.
func minArgs(n int, usage string) cobra.PositionalArgs {
	return func(_ *cobra.Command, got []string) error {
		if len(got) < n {
			return fail.New(fail.Validation, fmt.Sprintf("expected at least %d argument(s), got %d", n, len(got)), "usage: diskette "+usage)
		}
		return nil
	}
}
```

and append `a.sprintCmd()` to the `root.AddCommand(...)` list, after `a.docCmd()`.

- [x] **Step 2: Write the commands.** Create `internal/cli/sprint.go`:

```go
package cli

import (
	"fmt"
	"strconv"
	"strings"
	"text/tabwriter"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) sprintCmd() *cobra.Command {
	sprint := &cobra.Command{
		Use:   "sprint",
		Short: "Plan, start and complete sprints",
		Long:  "Wherever a command takes SPRINT, current names the active sprint.",
		Args:  args(0, "sprint new|start|add|remove|complete|list|show"),
		RunE:  func(c *cobra.Command, _ []string) error { return c.Help() },
	}
	sprint.AddCommand(a.sprintNewCmd(), a.sprintStartCmd(), a.sprintAddCmd(), a.sprintRemoveCmd(), a.sprintCompleteCmd(), a.sprintListCmd(), a.sprintShowCmd())
	return sprint
}

// with opens the project, runs fn and closes the project.
func (a *app) with(fn func(*domain.Service) error) error {
	s, err := a.service()
	if err != nil {
		return err
	}
	defer s.Close()
	return fn(s)
}

// count is "1 ticket" or "3 tickets".
func count(n int, noun string) string {
	if n == 1 {
		return "1 " + noun
	}
	return strconv.Itoa(n) + " " + noun + "s"
}

// tally is "<N> tickets, <P> points" for one of a sprint's lists, or "" when it is empty.
func tally(entries []api.SprintEntry) string {
	if len(entries) == 0 {
		return ""
	}
	points := 0
	for _, e := range entries {
		if e.Points != nil {
			points += *e.Points
		}
	}
	return count(len(entries), "ticket") + ", " + count(points, "point")
}

func (a *app) sprintNewCmd() *cobra.Command {
	var in domain.SprintInput
	c := &cobra.Command{
		Use:   `new "Name"`,
		Short: "Plan a sprint",
		Args:  args(1, `sprint new "Name" [--goal TEXT] [--start YYYY-MM-DD] [--end YYYY-MM-DD]`),
		RunE: func(_ *cobra.Command, argv []string) error {
			in.Name = argv[0]
			return a.with(func(s *domain.Service) error {
				sp, err := s.NewSprint(in)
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
	f.StringVar(&in.Goal, "goal", "", "what the sprint is for")
	f.StringVar(&in.Start, "start", "", "first day, YYYY-MM-DD (default: the day it starts)")
	f.StringVar(&in.End, "end", "", "last day, YYYY-MM-DD (default: two weeks from the start)")
	return c
}

func (a *app) sprintStartCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "start SPRINT",
		Short: "Start a planned sprint and record the tickets it commits to",
		Args:  args(1, "sprint start SPRINT"),
		RunE: func(_ *cobra.Command, argv []string) error {
			return a.with(func(s *domain.Service) error {
				sp, err := s.StartSprint(argv[0])
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(sp)
				}
				fmt.Fprintf(a.stdout, "started %s, %s committed\n", sp.Code, count(sp.ScopePoints, "point"))
				return nil
			})
		},
	}
}

func (a *app) sprintAddCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "add SPRINT CODE...",
		Short: "Put tickets in a sprint",
		Args:  minArgs(2, "sprint add SPRINT CODE..."),
		RunE: func(_ *cobra.Command, argv []string) error {
			return a.with(func(s *domain.Service) error {
				sp, err := s.AddToSprint(argv[0], argv[1:])
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(sp)
				}
				fmt.Fprintf(a.stdout, "added %s to %s\n", strings.Join(argv[1:], ", "), sp.Code)
				return nil
			})
		},
	}
}

func (a *app) sprintRemoveCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "remove CODE...",
		Short: "Take tickets out of their sprint",
		Args:  minArgs(1, "sprint remove CODE..."),
		RunE: func(_ *cobra.Command, argv []string) error {
			return a.with(func(s *domain.Service) error {
				tickets, err := s.RemoveFromSprint(argv)
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(tickets)
				}
				fmt.Fprintf(a.stdout, "removed %s from their sprint\n", strings.Join(argv, ", "))
				return nil
			})
		},
	}
}

func (a *app) sprintCompleteCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "complete SPRINT",
		Short: "Close the active sprint and move its open tickets to the next planned sprint",
		Args:  args(1, "sprint complete SPRINT"),
		RunE: func(_ *cobra.Command, argv []string) error {
			return a.with(func(s *domain.Service) error {
				sp, err := s.CompleteSprint(argv[0])
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(sp)
				}
				if len(sp.Moved) == 0 {
					fmt.Fprintf(a.stdout, "completed %s: %s done, no tickets moved\n", sp.Code, count(sp.DonePoints, "point"))
					return nil
				}
				to := sp.Moved[0].To
				if to == "" {
					to = "the backlog"
				}
				fmt.Fprintf(a.stdout, "completed %s: %s done, %s moved to %s\n", sp.Code, count(sp.DonePoints, "point"), count(len(sp.Moved), "ticket"), to)
				return nil
			})
		},
	}
}

func (a *app) sprintListCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "list",
		Short: "List the sprints",
		Args:  args(0, "sprint list"),
		RunE: func(*cobra.Command, []string) error {
			return a.with(func(s *domain.Service) error {
				sprints, err := s.Sprints()
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(sprints)
				}
				rows := [][]string{{"CODE", "STATE", "START", "END", "POINTS", "NAME"}}
				for _, sp := range sprints {
					rows = append(rows, []string{sp.Code, sp.State, sp.Start, sp.End, fmt.Sprintf("%d/%d", sp.DonePoints, sp.ScopePoints), sp.Name})
				}
				return writeRows(a.stdout, rows)
			})
		},
	}
}

func (a *app) sprintShowCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "show SPRINT",
		Short: "Print a sprint's fields, goal and tickets",
		Args:  args(1, "sprint show SPRINT"),
		RunE: func(_ *cobra.Command, argv []string) error {
			return a.with(func(s *domain.Service) error {
				sp, err := s.Sprint(argv[0])
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(sp)
				}
				w := tabwriter.NewWriter(a.stdout, 0, 0, 2, ' ', 0)
				for _, field := range [][2]string{
					{"code", sp.Code}, {"name", sp.Name}, {"state", sp.State}, {"start", sp.Start}, {"end", sp.End}, {"closed", sp.Closed},
					{"points", fmt.Sprintf("%d/%d", sp.DonePoints, sp.ScopePoints)}, {"committed", tally(sp.Committed)}, {"added", tally(sp.Added)},
					{"removed", tally(sp.Removed)}, {"completed", tally(sp.Completed)}, {"moved", tally(sp.Moved)}, {"path", sp.Path},
				} {
					if field[1] != "" {
						fmt.Fprintf(w, "%s\t%s\n", field[0], field[1])
					}
				}
				if err := w.Flush(); err != nil {
					return err
				}
				fmt.Fprintf(a.stdout, "\n%s", sp.Body)
				if len(sp.Tickets) == 0 {
					return nil
				}
				fmt.Fprintln(a.stdout)
				return writeTable(a.stdout, sp.Tickets)
			})
		},
	}
}
```

- [x] **Step 3: Add `--sprint` to new and edit.** In `internal/cli/new.go`, add after the `parent` flag:

```go
	f.StringVar(&in.Sprint, "sprint", "", "sprint code, or current for the active sprint")
```

In `internal/cli/edit.go`, change the first line of `editCmd` to

```go
	var title, typ, priority, assignee, due, parent, sprint, body, bodyFile string
```

add `{"sprint", &sprint, &e.Sprint},` to the field list after `{"parent", &parent, &e.Parent},`, and add after the `parent` flag:

```go
	f.StringVar(&sprint, "sprint", "", "sprint code, current for the active sprint, or empty to clear")
```

- [x] **Step 4: Add the `sprint` query key.** In `internal/cli/list.go`, change `queryKeys` to

```go
var queryKeys = []string{"status", "column", "type", "priority", "assignee", "label", "sprint"}
```

change the `Long` text to `"Each QUERY term is key=value (status, column, type, priority, assignee, label, sprint) or free text. sprint=current names the active sprint. Repeating a key matches any of its values; different keys must all match."`, add to the `switch key` in `parseQuery`:

```go
		case "sprint":
			q.Sprints = append(q.Sprints, value)
```

and in `listCmd`'s `RunE`, right after the loop that checks `q.Columns`, add:

```go
			for i, ref := range q.Sprints {
				if q.Sprints[i], err = s.SprintCode(ref); err != nil {
					return err
				}
			}
```

- [x] **Step 5: Show the field.** In `internal/cli/show.go`, change `{"due", t.Due}, {"parent", t.Parent},` to `{"due", t.Due}, {"parent", t.Parent}, {"sprint", t.Sprint},`.

- [x] **Step 6: Build and run the suite.** `go build ./... && go test ./internal/...` → every package `ok`.
- [x] **Step 7: Commit.** `gofmt -l . && go vet ./...` print nothing; `git add -A internal && git commit -m "feat(cli): add the sprint commands and the sprint field"`.

### Task 8: The sprint cycle end to end

**Files:**
- Create: `cmd/diskette/testdata/sprints.txtar`

**Interfaces:**
- Consumes: the built `diskette` binary through testscript (`cmd/diskette/main_test.go` registers it as the `diskette` command; `TestScripts` runs every file in `testdata`).

- [x] **Step 1: Write the script.** Create `cmd/diskette/testdata/sprints.txtar`:

```
# sprints are numbered files, and only one can be active
exec git init -q
exec git config user.email ada@example.com
exec git config user.name 'Ada Lovelace'
diskette init --key ABC
diskette new 'Cache the config' --points 3
diskette new 'Fix the parser' --points 5
diskette new 'Write the docs' --points 2
diskette new 'Tidy the logs' --points 1
diskette sprint new 'Checkout polish' --goal 'Ship checkout.'
stdout '^SPRINT-0001\tdocs/dev/sprints/SPRINT-0001-checkout-polish.md$'
diskette sprint new 'Next up'
stdout '^SPRINT-0002\t'
diskette sprint add SPRINT-0001 ABC-0001 ABC-0002
stdout '^added ABC-0001, ABC-0002 to SPRINT-0001$'
grep '^sprint: SPRINT-0001$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
diskette sprint start SPRINT-0001
stdout '^started SPRINT-0001, 8 points committed$'
grep '^state: active$' docs/dev/sprints/SPRINT-0001-checkout-polish.md
grep '\{code: ABC-0002, points: 5\}' docs/dev/sprints/SPRINT-0001-checkout-polish.md
! diskette sprint start SPRINT-0002
stderr 'SPRINT-0001 is active'
diskette list sprint=current
stdout 'ABC-0001'
stdout 'ABC-0002'
! stdout 'ABC-0003'

# every scope change is logged once
diskette sprint add current ABC-0003
diskette edit ABC-0004 --sprint current
diskette sprint remove ABC-0003
stdout '^removed ABC-0003 from their sprint$'
diskette sprint show current
stdout '^added +2 tickets, 3 points$'
stdout '^removed +1 ticket, 2 points$'
stdout 'Ship checkout\.'
grep -count=2 'code: ABC-0003' docs/dev/sprints/SPRINT-0001-checkout-polish.md
grep -count=1 'code: ABC-0004' docs/dev/sprints/SPRINT-0001-checkout-polish.md
rm .diskette/state.sqlite
diskette sprint show current
grep -count=2 'code: ABC-0003' docs/dev/sprints/SPRINT-0001-checkout-polish.md

# completing moves the open tickets to the next planned sprint
diskette move ABC-0001 done
diskette sprint complete SPRINT-0001
stdout '^completed SPRINT-0001: 3 points done, 2 tickets moved to SPRINT-0002$'
grep '^state: closed$' docs/dev/sprints/SPRINT-0001-checkout-polish.md
grep '\{code: ABC-0002, points: 5, to: SPRINT-0002\}' docs/dev/sprints/SPRINT-0001-checkout-polish.md
grep '^sprint: SPRINT-0002$' docs/dev/backlog/ABC-0002/ABC-0002-ticket-fix-the-parser.md
grep '^sprint: SPRINT-0001$' docs/dev/done/ABC-0001/ABC-0001-ticket-cache-the-config.md
diskette sprint list
stdout '^SPRINT-0001 +closed +\S+ +\S+ +3/9 +Checkout polish$'
stdout '^SPRINT-0002 +planned +0/6 +Next up$'
! diskette edit ABC-0001 --sprint ''
stderr 'SPRINT-0001 is closed'

# with no planned sprint, completing returns the open tickets to the backlog
diskette sprint start SPRINT-0002
diskette sprint complete current
stdout '^completed SPRINT-0002: 0 points done, 2 tickets moved to the backlog$'
! grep '^sprint:' docs/dev/backlog/ABC-0002/ABC-0002-ticket-fix-the-parser.md
grep '\{code: ABC-0002, points: 5\}' docs/dev/sprints/SPRINT-0002-next-up.md
diskette sprint show SPRINT-0001 --json
stdout '"state":"closed"'
stdout '"done_points":3'
```

- [x] **Step 2: Run it.** `go test ./cmd/diskette/ -run TestScripts/sprints` → PASS. If a line fails, the testscript log names it; fix the code when the behaviour differs from the spec, and the script only when the script itself is wrong.
- [x] **Step 3: Run the whole suite.** `gofmt -l .` prints nothing, `go vet ./...` exits 0, `go test -count=1 ./...` → every package `ok`.
- [x] **Step 4: Commit.** `git add -A cmd && git commit -m "test: drive the sprint cycle end to end"`.

### Testing

- [x] **Unit** · `internal/store/store_test.go`: `TestSprintEntriesRoundTripAndKeepComments`, `TestSprintCodeAndBody`. `internal/index/index_test.go`: `TestListFiltersBySprint`. `internal/domain/domain_test.go`: `TestSprintsAreNumberedAndOnlyOneIsActive`, `TestAddAndRemoveSetTheSprintField`, `TestReconcileLogsEachScopeChangeOnce`, `TestCompleteMovesUnresolvedTicketsOn`.
- [x] **Feature** · `cmd/diskette/testdata/sprints.txtar` drives `sprint new`, `start`, `add`, `remove`, `complete`, `list`, `show`, `new`/`edit --sprint` and `list sprint=current` against the built binary.
- [x] **Verification** · Spec VP-1, VP-2, VP-3 and VP-4, by the Manual below and the suite (use the verification skill).

##### Manual *(covers VP-1, VP-2, VP-3, VP-4)*

1. Build the binary: `cd /home/user/diskette && go build -o /tmp/diskette-manual/diskette ./cmd/diskette`.
2. Make a repo: `rm -rf /tmp/sprints-manual && mkdir /tmp/sprints-manual && cd /tmp/sprints-manual && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && D=/tmp/diskette-manual/diskette && $D init --key ABC`.
3. Add four pointed tickets and two sprints: `$D new 'Cache the config' --points 3 && $D new 'Fix the parser' --points 5 && $D new 'Write the docs' --points 2 && $D new 'Tidy the logs' --points 1 && $D sprint new 'Checkout polish' && $D sprint new 'Next up' && $D sprint add SPRINT-0001 ABC-0001 ABC-0002`.
4. Start the first: `$D sprint start SPRINT-0001`. Expect `started SPRINT-0001, 8 points committed`, and `cat docs/dev/sprints/SPRINT-0001-checkout-polish.md` shows `state: active` and `committed` with ABC-0001 (3) and ABC-0002 (5).
5. `$D sprint start SPRINT-0002`. Expect exit 2 and `error: SPRINT-0001 is active`.
6. `$D list sprint=current`. Expect ABC-0001 and ABC-0002 only.
7. Commit everything: `git add -A && git commit -qm base`.
8. `$D sprint add current ABC-0003 && $D sprint show current >/dev/null && grep -c 'code: ABC-0003' docs/dev/sprints/SPRINT-0001-checkout-polish.md`. Expect `1`.
9. `$D sprint remove ABC-0003 && $D sprint show current >/dev/null && grep -c 'code: ABC-0003' docs/dev/sprints/SPRINT-0001-checkout-polish.md`. Expect `2`.
10. `$D edit ABC-0004 --sprint current && $D sprint show current >/dev/null && grep -c 'code: ABC-0004' docs/dev/sprints/SPRINT-0001-checkout-polish.md`. Expect `1`.
11. Hand edit: `sed -i '/^sprint: SPRINT-0001$/d' docs/dev/backlog/ABC-0004/ABC-0004-ticket-tidy-the-logs.md && $D sprint show current >/dev/null && grep -c 'code: ABC-0004' docs/dev/sprints/SPRINT-0001-checkout-polish.md`. Expect `2` (an `added` and a `removed` entry).
12. `$D sprint show current >/dev/null && rm .diskette/state.sqlite* && $D sprint show current >/dev/null && grep -c 'code: ABC-000[34]' docs/dev/sprints/SPRINT-0001-checkout-polish.md`. Expect `4`, unchanged by the second read and the rebuild.
13. Resolve one and complete: `$D move ABC-0001 done && $D sprint complete SPRINT-0001`. Expect `completed SPRINT-0001: 3 points done, 1 ticket moved to SPRINT-0002`.
14. `cat docs/dev/sprints/SPRINT-0001-checkout-polish.md`. Expect `state: closed`, `completed` with `{code: ABC-0001, points: 3}` and `moved` with `{code: ABC-0002, points: 5, to: SPRINT-0002}`; `grep '^sprint:' docs/dev/backlog/ABC-0002/*-ticket-*.md` prints `sprint: SPRINT-0002`.
15. `$D sprint list`. Expect `SPRINT-0001  closed  <start>  <end>  3/8  Checkout polish`.
16. No next sprint: `$D sprint start SPRINT-0002 && $D sprint complete current`. Expect `completed SPRINT-0002: 0 points done, 1 ticket moved to the backlog`; `grep -c '^sprint:' docs/dev/backlog/ABC-0002/*-ticket-*.md` prints `0`; the ticket is still under `docs/dev/backlog/`; and `grep 'ABC-0002' docs/dev/sprints/SPRINT-0002-next-up.md` shows a `moved` entry with no `to`.
17. Suite: `cd /home/user/diskette && test -z "$(gofmt -l .)" && go vet ./... && go test -count=1 ./...`. Expect every package `ok`.
18. Cleanup: `rm -rf /tmp/sprints-manual /tmp/diskette-manual`.

## User Testing Guide

*Rehearsed 2026-10-28: driven end to end, 0 steps corrected.*
*Needs you: nothing.*

### Setup

1. Build the binary from the branch: `cd /home/user/diskette && git checkout feat/DEV-0010-sprints && go build -o /tmp/diskette-try/diskette ./cmd/diskette`.
2. Make a scratch repo: `rm -rf /tmp/sprints-try && mkdir /tmp/sprints-try && cd /tmp/sprints-try && git init -q && git config user.email you@example.com && git config user.name You && D=/tmp/diskette-try/diskette && $D init --key ABC`.

### Walkthrough *(covers VP-1, VP-2, VP-3)*

1. Add three tickets: `$D new 'Cache the config' --points 3 && $D new 'Fix the parser' --points 5 && $D new 'Write the docs' --points 2`.
2. Plan two sprints: `$D sprint new 'Checkout polish' --goal 'Ship checkout.' && $D sprint new 'Next up'`. Expect `SPRINT-0001` and `SPRINT-0002` with their paths.
3. Fill and start the first: `$D sprint add SPRINT-0001 ABC-0001 ABC-0002 && $D sprint start SPRINT-0001`. Expect `started SPRINT-0001, 8 points committed`.
4. `$D list sprint=current`. Expect ABC-0001 and ABC-0002.
5. Change the scope by hand: open `docs/dev/backlog/ABC-0003/ABC-0003-ticket-write-the-docs.md` in an editor and add the line `sprint: SPRINT-0001` to its frontmatter, then save.
6. `$D sprint show current`. Expect the row `added  1 ticket, 2 points`, and `docs/dev/sprints/SPRINT-0001-checkout-polish.md` has an `added` entry for ABC-0003 with the time you saved the file.
7. `$D sprint show current` again. Expect the same `added` row: nothing logged twice.
8. Resolve one: `$D move ABC-0001 done`.
9. `$D sprint complete current`. Expect `completed SPRINT-0001: 3 points done, 2 tickets moved to SPRINT-0002`.
10. `$D sprint list`. Expect SPRINT-0001 `closed` with `3/10`, and SPRINT-0002 `planned` with `0/7`.
11. `$D sprint start SPRINT-0002 && $D sprint complete current`. Expect `2 tickets moved to the backlog`, and `$D show ABC-0002` has no `sprint` row.

### Cleanup

1. `rm -rf /tmp/sprints-try /tmp/diskette-try`.
