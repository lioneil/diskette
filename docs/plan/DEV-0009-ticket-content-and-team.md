# Ticket content and team: Implementation Plan

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [x]` checkboxes.

**Code:** DEV-0009 · **Date:** 2026-10-28 · **Spec:** [DEV-0009-ticket-content-and-team.md](../specs/DEV-0009-ticket-content-and-team.md)

**Goal:** Add comments, links and documents to tickets through the CLI, rename the roster to the team with `team list` and `team add`, add `whoami`, and check every handle against the team.

**Architecture:** The existing layers stay: `config` owns `config.yml`, `local.yml` and `.gitignore` lines; `store` owns file formats (the `links` field, comment and document file names); `index` gains a `links` table and a two-way `Links` query; `domain` gains the services (every write through `Service.mutate`, which locks and refreshes); `cli` gains the commands. Comments and documents are read from the ticket folder, not indexed.

**Tech stack:** Go 1.26, `github.com/spf13/cobra`, `go.yaml.in/yaml/v3` (node API), `modernc.org/sqlite`, `github.com/rogpeppe/go-internal/testscript`. No new dependencies.

## Global constraints

- Repo: `/home/user/diskette`, branch `chore/DEV-0004-reorder-backlog` (the user asked for this work on that branch). Commit as `git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "<subject>"`.
- Commit messages are a Conventional Commits subject line only, with no body and no trailer of any kind.
- Source files, comments, test names, fixtures and commit messages that touch source never mention ticket codes such as DEV-0009, phases, tasks, acceptance criteria, specs, plans or `docs/plan`/`docs/specs`/`docs/dev` paths of this repo's tracker. Fixture codes use the key `ABC`.
- No em dashes or en dashes anywhere, in code, comments, docs or commit messages.
- Tests: happy paths plus a test only where it guards a real invariant. Real temp directories and real SQLite; the filesystem is never mocked.
- Code is `gofmt`-clean and `go vet`-clean before every commit: `gofmt -l . && go vet ./...` prints nothing.
- Markdown is never hard-wrapped.
- Every handle error reads `<handle> is not on the team`, with the hint `did you mean <nearest>?` or, when nothing is within edit distance 3, `run diskette team list`.

## Code grounding

- Modify: `internal/config/config.go`: `Roster` becomes `Team` (`yaml:"team"`); add `Local`, `ReadLocal`, `WriteLocal`, `IgnoreKind`, `AddMember`, `GitEmail`, `ensureLine`, `encode`; `Init` writes `local.yml` into `.diskette/.gitignore` and the local-kind lines into the project `.gitignore`.
- Modify: `internal/config/config_test.go`: the rename, plus tests for `AddMember`, `local.yml` and `IgnoreKind`.
- Modify: `internal/api/api.go`: add `Member`, `Me`, `Link`, `DocFile`, `Comment`, `Detail`.
- Modify: `internal/store/doc.go`: add `LinkKinds`, `GetLinks`, `SetLinks`.
- Create: `internal/store/content.go`: comment and document file names.
- Modify: `internal/store/store_test.go`: links round trip, document names.
- Modify: `internal/index/index.go:24-52, 300-367`: schema version 3 with a `links` table, `upsert` and `remove` keep it, new `Links`.
- Modify: `internal/index/index_test.go`: a link shows on both tickets.
- Modify: `internal/domain/service.go`: `GitEmail` field, `abs` and `rel` helpers.
- Modify: `internal/domain/validate.go:47-52`: `checkHandle`, used by `checkAssignee`.
- Modify: `internal/domain/create.go:36-60`: set `reporter` from me.
- Create: `internal/domain/team.go`: `Team`, `AddMember`, `Me`, `SetMe`.
- Create: `internal/domain/links.go`: `Link`, `Unlink`.
- Create: `internal/domain/comments.go`: `Comment`, `Comments`, `mentions`.
- Create: `internal/domain/docs.go`: `Doc`, `Docs`, `Show`.
- Modify: `internal/domain/domain_test.go`: setup rename and the new service tests.
- Create: `internal/cli/whoami.go`, `team.go`, `comment.go`, `link.go`, `doc.go`.
- Modify: `internal/cli/root.go`: register the commands, add `maxArgs`.
- Modify: `internal/cli/show.go`: print links, documents and comments.
- Modify: `internal/cli/table.go`: add `writeRows`.
- Modify: `internal/cli/new.go:42`, `internal/cli/edit.go:90`: flag help says "team handle".
- Modify: `cmd/diskette/testdata/create.txtar:1`: "seeds the team".
- Create: `cmd/diskette/testdata/content.txtar`: the end-to-end script.

Reuse and confidence:

- Handle errors reuse `fail.Suggest` (`internal/fail/fail.go:55`), as `invalid` does in `internal/domain/validate.go:15`. A separate `checkHandle` is needed only for the message wording the spec sets.
- Frontmatter edits mirror `Doc.SetList` and `Doc.put` (`internal/store/doc.go:196-231`), so the `links` map keeps its line comment and position. Rejected: a typed struct for the frontmatter, which would drop unknown fields.
- `config.yml` editing mirrors the node-tree approach of `store.Doc`; rejected `yaml.Marshal` of the struct, which drops the user's comments.
- Every write goes through `Service.mutate` (`internal/domain/service.go:50-64`), like `Update` and `Move`.
- The two-way link query is plain SQL over one table; rejected writing both sides to files, which the DEV-0001 spec rules out ("the two sides cannot disagree").
- Me lives in `.diskette/local.yml` because `index.Open` deletes `state.sqlite` on any schema change (`internal/index/index.go:81-88`).

---

## Phase 1: Ticket content and team

Everything ships together: the commands share the team checks and the `show` output, and the testscript drives them as one flow.

### Task 1: Rename the roster to the team and word handle errors

**Files:**
- Modify: `internal/config/config.go`, `internal/config/config_test.go`
- Modify: `internal/domain/validate.go`, `internal/domain/domain_test.go`
- Modify: `internal/cli/new.go`, `internal/cli/edit.go`, `cmd/diskette/testdata/create.txtar`

**Interfaces:**
- Consumes: `fail.Suggest(value string, options []string) string` (returns `"did you mean X?"` or `""`), `fail.New(kind fail.Kind, message, hint string) *fail.Error`.
- Produces: `Config.Team []Member` (yaml key `team`), `(*Service).checkHandle(value string) error`.

- [x] **Step 1: Write the failing tests.** In `internal/config/config_test.go`, change the roster assertion in `TestInitWritesTheProject` to:

```go
	if len(cfg.Team) != 1 || cfg.Team[0].Handle != "ada-lovelace" || cfg.Team[0].Name != "Ada Lovelace" {
		t.Errorf("team %+v", cfg.Team)
	}
	data, err := os.ReadFile(filepath.Join(dir, File))
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(data), "\nteam:\n") {
		t.Errorf("config.yml has no team key:\n%s", data)
	}
```

Add `"strings"` to the imports. In `internal/domain/domain_test.go`, change `setup` to set `cfg.Team = []config.Member{{Handle: "ada", Name: "Ada Lovelace"}}`, and add:

```go
func TestAnUnknownHandleIsNotOnTheTeam(t *testing.T) {
	s := setup(t)
	_, err := s.Create(NewTicket{Title: "A", Assignee: "adda"})
	if f := fail.As(err); f.Kind != fail.Validation || f.Message != "adda is not on the team" || f.Hint != "did you mean ada?" {
		t.Errorf("near: %q (hint %q)", f.Message, f.Hint)
	}
	_, err = s.Create(NewTicket{Title: "A", Assignee: "zzzzzzzz"})
	if f := fail.As(err); f.Hint != "run diskette team list" {
		t.Errorf("far: hint %q", f.Hint)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/config/ ./internal/domain/` → FAIL: `cfg.Team undefined`.
- [x] **Step 3: Implement.** In `internal/config/config.go`, rename the field and its uses:

```go
	Team       []Member `yaml:"team"`
```

`Handles()` ranges over `c.Team`; `Validate` ranges over `c.Team` and its two messages use the field name `"team"` (`bad("team", m.Handle+" is not a valid handle")`, `bad("team", m.Handle+" appears twice")`); `Init` sets `Team: gitUser(dir)`; the `gitUser` comment reads `// gitUser is the team entry for the git user configured in dir, or an empty team.` In `internal/domain/validate.go`, replace `checkAssignee` with:

```go
// checkHandle refuses a handle that is not on the team, suggesting the nearest one.
func (s *Service) checkHandle(value string) error {
	if slices.Contains(s.cfg.Handles(), value) {
		return nil
	}
	hint := fail.Suggest(value, s.cfg.Handles())
	if hint == "" {
		hint = "run diskette team list"
	}
	return fail.New(fail.Validation, value+" is not on the team", hint)
}

func (s *Service) checkAssignee(value string) error {
	if value == "" {
		return nil
	}
	return s.checkHandle(value)
}
```

In `internal/cli/new.go` and `internal/cli/edit.go` the `--assignee` help text says `team handle` (edit: `team handle, or empty to clear`). In `cmd/diskette/testdata/create.txtar` line 1 reads `# init seeds the team from git and refuses to run twice`.

- [x] **Step 4: Run them, watch them pass.** `go test ./...` → ok for every package.
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...`, then commit `refactor: call the roster the team`.

### Task 2: Local settings, gitignore lines and adding a member in config

**Files:**
- Modify: `internal/config/config.go`, `internal/config/config_test.go`

**Interfaces:**
- Consumes: `Config.Dir string`, `Config.Root string`, `Config.StateDir() string`, `Config.Handles() []string`, `handlePattern` (`^[a-z0-9][a-z0-9-]*$`), `gitConfig(dir, key string) string`.
- Produces:
  - `const LocalFile = ".diskette/local.yml"`, `type Local struct { Handle string \`yaml:"handle"\` }`
  - `(c *Config) ReadLocal() (Local, error)`, `(c *Config) WriteLocal(l Local) error`
  - `(c *Config) IgnoreKind(kind string) error`
  - `(c *Config) AddMember(m Member) error`
  - `GitEmail(dir string) string`

- [x] **Step 1: Write the failing tests** in `internal/config/config_test.go`:

```go
func TestLocalSettingsRoundTripAndStayIgnored(t *testing.T) {
	cfg := &Config{Dir: t.TempDir()}
	if err := os.MkdirAll(cfg.StateDir(), 0o755); err != nil {
		t.Fatal(err)
	}
	if l, err := cfg.ReadLocal(); err != nil || l.Handle != "" {
		t.Fatalf("empty: %+v %v", l, err)
	}
	for range 2 {
		if err := cfg.WriteLocal(Local{Handle: "ada"}); err != nil {
			t.Fatal(err)
		}
	}
	if l, err := cfg.ReadLocal(); err != nil || l.Handle != "ada" {
		t.Fatalf("read back: %+v %v", l, err)
	}
	ignore, err := os.ReadFile(filepath.Join(cfg.StateDir(), ".gitignore"))
	if err != nil || string(ignore) != "local.yml\n" {
		t.Errorf(".diskette/.gitignore %q %v", ignore, err)
	}
}

func TestIgnoreKindAppendsTheLineOnce(t *testing.T) {
	cfg := &Config{Dir: t.TempDir(), Root: "docs/dev"}
	path := filepath.Join(cfg.Dir, ".gitignore")
	if err := os.WriteFile(path, []byte("/dist"), 0o644); err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if err := cfg.IgnoreKind("progress"); err != nil {
			t.Fatal(err)
		}
	}
	data, _ := os.ReadFile(path)
	if string(data) != "/dist\n/docs/dev/**/*-progress-*.md\n" {
		t.Errorf("got %q", data)
	}
}

func TestAddMemberKeepsCommentsAndStyle(t *testing.T) {
	dir := t.TempDir()
	if err := os.MkdirAll(filepath.Join(dir, ".diskette"), 0o755); err != nil {
		t.Fatal(err)
	}
	original := "project: {key: ABC, name: demo}\nroot: docs/dev\nworkflow:\n  columns: [backlog, archived] # the lanes\ntypes: [task]\nteam:\n  - {handle: ada, name: Ada Lovelace}\n"
	if err := os.WriteFile(filepath.Join(dir, File), []byte(original), 0o644); err != nil {
		t.Fatal(err)
	}
	cfg, err := Load(dir)
	if err != nil {
		t.Fatal(err)
	}
	if err := cfg.AddMember(Member{Handle: "claude", Name: "Claude", Kind: "agent"}); err != nil {
		t.Fatal(err)
	}
	data, _ := os.ReadFile(filepath.Join(dir, File))
	for _, want := range []string{"# the lanes", "  - {handle: ada, name: Ada Lovelace}\n", "  - {handle: claude, name: Claude, kind: agent}\n"} {
		if !strings.Contains(string(data), want) {
			t.Errorf("missing %q in:\n%s", want, data)
		}
	}
	reloaded, err := Load(dir)
	if err != nil || !slices.Equal(reloaded.Handles(), []string{"ada", "claude"}) {
		t.Errorf("reloaded %v %v", reloaded, err)
	}
	if err := cfg.AddMember(Member{Handle: "ada", Name: "Ada"}); fail.As(err).Message != "ada is already on the team" {
		t.Errorf("duplicate: %v", err)
	}
	if err := cfg.AddMember(Member{Handle: "Bad Name", Name: "x"}); fail.As(err).Kind != fail.Validation {
		t.Errorf("bad handle: %v", err)
	}
}
```

Add `"slices"` to the imports. In `TestInitWritesTheProject`, after the `Init` call, add:

```go
	for path, want := range map[string]string{".diskette/.gitignore": "local.yml\n", ".gitignore": "/docs/dev/**/*-progress-*.md\n"} {
		data, err := os.ReadFile(filepath.Join(dir, path))
		if err != nil || !strings.Contains(string(data), want) {
			t.Errorf("%s: %q %v", path, data, err)
		}
	}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/config/` → FAIL: `cfg.ReadLocal undefined`.
- [x] **Step 3: Implement** in `internal/config/config.go`. Add `"errors"`, `"io/fs"` and `"path"` to the imports, then:

```go
// LocalFile holds this clone's own settings. .diskette/.gitignore keeps it out of git.
const LocalFile = ".diskette/local.yml"

// Local is this clone's settings: the team handle this clone acts as.
type Local struct {
	Handle string `yaml:"handle,omitempty"`
}

// ReadLocal returns this clone's settings, empty when local.yml does not exist.
func (c *Config) ReadLocal() (Local, error) {
	var l Local
	data, err := os.ReadFile(filepath.Join(c.Dir, LocalFile))
	if errors.Is(err, fs.ErrNotExist) {
		return l, nil
	}
	if err != nil {
		return l, err
	}
	if err := yaml.Unmarshal(data, &l); err != nil {
		return l, fail.New(fail.Validation, "local.yml: "+err.Error(), "")
	}
	return l, nil
}

// WriteLocal saves this clone's settings, first making sure .diskette/.gitignore lists local.yml.
func (c *Config) WriteLocal(l Local) error {
	if err := ensureLine(filepath.Join(c.StateDir(), ".gitignore"), "local.yml"); err != nil {
		return err
	}
	data, err := encode(l)
	if err != nil {
		return err
	}
	return os.WriteFile(filepath.Join(c.Dir, LocalFile), data, 0o644)
}

// IgnoreKind makes sure the project's .gitignore leaves out every document of kind under the tickets root.
func (c *Config) IgnoreKind(kind string) error {
	return ensureLine(filepath.Join(c.Dir, ".gitignore"), "/"+path.Clean(filepath.ToSlash(c.Root))+"/**/*-"+kind+"-*.md")
}

// ensureLine appends line to the file at path unless the file already has it, creating the file when missing.
func ensureLine(path, line string) error {
	data, err := os.ReadFile(path)
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	for _, l := range strings.Split(string(data), "\n") {
		if strings.TrimRight(l, "\r") == line {
			return nil
		}
	}
	if len(data) > 0 && data[len(data)-1] != '\n' {
		data = append(data, '\n')
	}
	return os.WriteFile(path, append(data, line+"\n"...), 0o644)
}

// encode renders v as YAML with two-space indentation, the style config.yml is written in.
func encode(v any) ([]byte, error) {
	var buf bytes.Buffer
	enc := yaml.NewEncoder(&buf)
	enc.SetIndent(2)
	if err := enc.Encode(v); err != nil {
		return nil, err
	}
	if err := enc.Close(); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// AddMember appends m to the team in config.yml. It edits the YAML tree, so the file keeps its comments and
// field order, and the new entry copies the style of the entry before it, so a list of {handle: ...} stays one.
func (c *Config) AddMember(m Member) error {
	if !handlePattern.MatchString(m.Handle) {
		return fail.New(fail.Validation, fmt.Sprintf("%q is not a valid handle", m.Handle), "use lowercase letters, digits and hyphens, starting with a letter or digit")
	}
	if slices.Contains(c.Handles(), m.Handle) {
		return fail.New(fail.Validation, m.Handle+" is already on the team", "")
	}
	file := filepath.Join(c.Dir, File)
	data, err := os.ReadFile(file)
	if err != nil {
		return err
	}
	var doc yaml.Node
	if err := yaml.Unmarshal(data, &doc); err != nil || len(doc.Content) == 0 || doc.Content[0].Kind != yaml.MappingNode {
		return fail.New(fail.Validation, "config.yml is not a YAML mapping", "")
	}
	root := doc.Content[0]
	var team *yaml.Node
	for i := 0; i+1 < len(root.Content); i += 2 {
		if root.Content[i].Value == "team" {
			team = root.Content[i+1]
		}
	}
	if team == nil {
		team = &yaml.Node{Kind: yaml.SequenceNode}
		root.Content = append(root.Content, &yaml.Node{Kind: yaml.ScalarNode, Value: "team"}, team)
	}
	if team.Kind != yaml.SequenceNode {
		*team = yaml.Node{Kind: yaml.SequenceNode}
	}
	if len(team.Content) == 0 {
		team.Style = 0
	}
	var entry yaml.Node
	if err := entry.Encode(m); err != nil {
		return err
	}
	if n := len(team.Content); n > 0 {
		entry.Style = team.Content[n-1].Style
	}
	team.Content = append(team.Content, &entry)
	out, err := encode(&doc)
	if err != nil {
		return err
	}
	if err := os.WriteFile(file, out, 0o644); err != nil {
		return err
	}
	c.Team = append(c.Team, m)
	return nil
}

// GitEmail is git's user.email in dir, or "" when it is not set.
func GitEmail(dir string) string { return gitConfig(dir, "user.email") }
```

In `Init`, replace `data, err := yaml.Marshal(c)` with `data, err := encode(c)`, change the `.gitignore` entry of the `files` map to `"lock\n*.sqlite*\nlocal.yml\n"`, and after the column loop, before `return c, nil`, add:

```go
	for _, kind := range c.LocalKinds {
		if err := c.IgnoreKind(kind); err != nil {
			return nil, err
		}
	}
```

- [x] **Step 4: Run them, watch them pass.** `go test ./...` → ok for every package.
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...`, then commit `feat: keep a local handle and add team members to config.yml`.

### Task 3: Me, the team and the reporter in the domain

**Files:**
- Modify: `internal/api/api.go`, `internal/domain/service.go`, `internal/domain/create.go`, `internal/domain/domain_test.go`
- Create: `internal/domain/team.go`

**Interfaces:**
- Consumes: `config.Member{Handle, Name, Email, Kind string}`, `(c *Config) ReadLocal() (config.Local, error)`, `(c *Config) WriteLocal(l config.Local) error`, `(c *Config) AddMember(m config.Member) error`, `config.GitEmail(dir string) string`, `(*Service).checkHandle(value string) error`, `(*Service).mutate(fn func() error) error`.
- Produces:
  - `api.Member{Handle, Name, Email, Kind string}` (json `handle`, `name`, `email,omitempty`, `kind,omitempty`), `api.Me{Member; Source string}` (json `source`).
  - `Service.GitEmail func() string`
  - `(s *Service) Team() []api.Member`, `(s *Service) AddMember(m api.Member) (api.Member, error)`, `(s *Service) Me() (api.Me, error)`, `(s *Service) SetMe(handle string) (api.Me, error)`.

- [x] **Step 1: Write the failing test** in `internal/domain/domain_test.go`. In `setup`, after `s.Now = ...`, add `s.GitEmail = func() string { return "" }` so the machine's git config never leaks into a test. Then add:

```go
func TestMeComesFromLocalThenTheGitEmail(t *testing.T) {
	s := setup(t)
	s.cfg.Team = append(s.cfg.Team, config.Member{Handle: "bob", Name: "Bob", Email: "Bob@Example.com"})
	if _, err := s.Me(); fail.As(err).Message != "no handle for this clone" || fail.As(err).Hint != "run diskette whoami HANDLE" {
		t.Fatalf("nobody: %v", err)
	}
	s.GitEmail = func() string { return "bob@example.com" }
	if me, err := s.Me(); err != nil || me.Handle != "bob" || me.Source != "git" {
		t.Fatalf("git: %+v %v", me, err)
	}
	ticket, err := s.Create(NewTicket{Title: "A"})
	if err != nil || ticket.Reporter != "bob" {
		t.Fatalf("reporter: %+v %v", ticket, err)
	}
	if _, err := s.SetMe("adda"); fail.As(err).Hint != "did you mean ada?" {
		t.Errorf("unknown: %v", err)
	}
	if me, err := s.SetMe("ada"); err != nil || me.Handle != "ada" || me.Name != "Ada Lovelace" || me.Source != "set" {
		t.Fatalf("set: %+v %v", me, err)
	}
	if me, err := s.Me(); err != nil || me.Handle != "ada" || me.Source != "set" {
		t.Errorf("after set: %+v %v", me, err)
	}
}

func TestAddMemberDefaultsTheNameToTheHandle(t *testing.T) {
	s := setup(t)
	added, err := s.AddMember(api.Member{Handle: "claude", Kind: "agent"})
	if err != nil || added.Name != "claude" {
		t.Fatalf("%+v %v", added, err)
	}
	if team := s.Team(); team[len(team)-1] != (api.Member{Handle: "claude", Name: "claude", Kind: "agent"}) {
		t.Errorf("team %+v", team)
	}
	if !strings.Contains(read(t, s, ".diskette/config.yml"), "handle: claude") {
		t.Error("config.yml has no claude")
	}
}
```

Add `"github.com/lioneil/diskette/internal/api"` to the test imports.

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/domain/` → FAIL: `s.GitEmail undefined`.
- [x] **Step 3: Implement.** In `internal/api/api.go`, add:

```go
// Member is a person or agent on the team. Kind is "agent" for an agent and empty for a person.
type Member struct {
	Handle string `json:"handle"`
	Name   string `json:"name"`
	Email  string `json:"email,omitempty"`
	Kind   string `json:"kind,omitempty"`
}

// Me is the member this clone acts as. Source is "set" when local.yml names it and "git" when git's email matched.
type Me struct {
	Member
	Source string `json:"source"`
}
```

In `internal/domain/service.go`, add the field and set it in `Open`:

```go
	// GitEmail returns git's user.email, used to find me when local.yml names no handle.
	GitEmail func() string
```

```go
	return &Service{cfg: cfg, ix: ix, Now: time.Now, GitEmail: func() string { return config.GitEmail(cfg.Dir) }}, nil
```

Create `internal/domain/team.go`:

```go
package domain

import (
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
)

// Team lists the team in config.yml order.
func (s *Service) Team() []api.Member {
	out := make([]api.Member, len(s.cfg.Team))
	for i, m := range s.cfg.Team {
		out[i] = api.Member(m)
	}
	return out
}

// AddMember adds a person, or an agent when Kind is "agent", to the team. The name defaults to the handle.
func (s *Service) AddMember(m api.Member) (api.Member, error) {
	if m.Name == "" {
		m.Name = m.Handle
	}
	err := s.mutate(func() error { return s.cfg.AddMember(config.Member(m)) })
	return m, err
}

// Me is the member this clone acts as: the handle in local.yml, else the member whose email is git's user.email.
func (s *Service) Me() (api.Me, error) {
	l, err := s.cfg.ReadLocal()
	if err != nil {
		return api.Me{}, err
	}
	if l.Handle != "" {
		if err := s.checkHandle(l.Handle); err != nil {
			return api.Me{}, err
		}
		return api.Me{Member: s.member(l.Handle), Source: "set"}, nil
	}
	if email := s.GitEmail(); email != "" {
		for _, m := range s.cfg.Team {
			if strings.EqualFold(m.Email, email) {
				return api.Me{Member: api.Member(m), Source: "git"}, nil
			}
		}
	}
	return api.Me{}, fail.New(fail.Validation, "no handle for this clone", "run diskette whoami HANDLE")
}

// SetMe records in local.yml that this clone acts as handle.
func (s *Service) SetMe(handle string) (api.Me, error) {
	if err := s.checkHandle(handle); err != nil {
		return api.Me{}, err
	}
	if err := s.cfg.WriteLocal(config.Local{Handle: handle}); err != nil {
		return api.Me{}, err
	}
	return api.Me{Member: s.member(handle), Source: "set"}, nil
}

func (s *Service) member(handle string) api.Member {
	for _, m := range s.cfg.Team {
		if m.Handle == handle {
			return api.Member(m)
		}
	}
	return api.Member{Handle: handle}
}
```

In `internal/domain/create.go`, inside the `mutate` closure right after the validation `if`, add:

```go
			reporter := ""
			if me, err := s.Me(); err == nil {
				reporter = me.Handle
			} else if fail.As(err).Kind != fail.Validation {
				return err
			}
```

and after `d.Set("assignee", in.Assignee)` add `d.Set("reporter", reporter)`. Add `"github.com/lioneil/diskette/internal/fail"` to its imports.

- [x] **Step 4: Run it, watch it pass.** `go test ./...` → ok for every package.
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...`, then commit `feat: find the clone's handle and record it as the reporter`.

### Task 4: The links field in the frontmatter

**Files:**
- Modify: `internal/store/doc.go`, `internal/store/store_test.go`

**Interfaces:**
- Consumes: `(d *Doc) find(key string) int` (index of the key node in `d.fields.Content`, or -1), `(d *Doc) put(key string, value *yaml.Node)`, `(d *Doc) Delete(key string)`.
- Produces: `var LinkKinds = []string{"blocks", "relates", "duplicates"}`, `(d *Doc) GetLinks() map[string][]string`, `(d *Doc) SetLinks(links map[string][]string)`.

- [x] **Step 1: Write the failing test** in `internal/store/store_test.go`:

```go
func TestLinksRoundTripInKindOrder(t *testing.T) {
	d, err := Parse([]byte("---\ntitle: A\nlinks: {duplicates: [ABC-0003], causes: [ABC-0009], blocks: []}\n---\n"))
	if err != nil {
		t.Fatal(err)
	}
	links := d.GetLinks()
	if len(links) != 1 || !slices.Equal(links["duplicates"], []string{"ABC-0003"}) {
		t.Fatalf("read %v", links)
	}
	links["blocks"] = []string{"ABC-0002"}
	d.SetLinks(links)
	data, err := d.Bytes()
	if err != nil {
		t.Fatal(err)
	}
	if want := "links: {blocks: [ABC-0002], duplicates: [ABC-0003], causes: [ABC-0009]}\n"; !strings.Contains(string(data), want) {
		t.Errorf("want %q in:\n%s", want, data)
	}

	plain, _ := Parse([]byte("---\ntitle: A\nlinks: {blocks: [ABC-0002]}\n---\n"))
	plain.SetLinks(map[string][]string{})
	data, _ = plain.Bytes()
	if strings.Contains(string(data), "links") {
		t.Errorf("empty links kept:\n%s", data)
	}
}
```

Add `"slices"` to the imports if missing.

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/store/` → FAIL: `d.GetLinks undefined`.
- [x] **Step 3: Implement** in `internal/store/doc.go`:

```go
// LinkKinds are the kinds of link a ticket holds, in the order they are written.
var LinkKinds = []string{"blocks", "relates", "duplicates"}

// GetLinks returns the links field as kind to codes, for the kinds in LinkKinds only.
func (d *Doc) GetLinks() map[string][]string {
	out := map[string][]string{}
	i := d.find("links")
	if i < 0 || d.fields.Content[i+1].Kind != yaml.MappingNode {
		return out
	}
	m := d.fields.Content[i+1]
	for j := 0; j+1 < len(m.Content); j += 2 {
		kind, codes := m.Content[j].Value, m.Content[j+1]
		if !slices.Contains(LinkKinds, kind) || codes.Kind != yaml.SequenceNode {
			continue
		}
		for _, item := range codes.Content {
			if item.Kind == yaml.ScalarNode && item.Value != "" {
				out[kind] = append(out[kind], item.Value)
			}
		}
	}
	return out
}

// SetLinks writes the links field as a flow map in LinkKinds order, leaving out kinds with no codes and keeping
// any other kinds already in the file after them. With nothing left, the field is removed.
func (d *Doc) SetLinks(links map[string][]string) {
	m := &yaml.Node{Kind: yaml.MappingNode, Style: yaml.FlowStyle}
	for _, kind := range LinkKinds {
		if len(links[kind]) == 0 {
			continue
		}
		seq := &yaml.Node{Kind: yaml.SequenceNode, Style: yaml.FlowStyle}
		for _, code := range links[kind] {
			seq.Content = append(seq.Content, &yaml.Node{Kind: yaml.ScalarNode, Tag: "!!str", Value: code})
		}
		m.Content = append(m.Content, &yaml.Node{Kind: yaml.ScalarNode, Value: kind}, seq)
	}
	if i := d.find("links"); i >= 0 && d.fields.Content[i+1].Kind == yaml.MappingNode {
		old := d.fields.Content[i+1]
		for j := 0; j+1 < len(old.Content); j += 2 {
			if !slices.Contains(LinkKinds, old.Content[j].Value) {
				m.Content = append(m.Content, old.Content[j], old.Content[j+1])
			}
		}
	}
	if len(m.Content) == 0 {
		d.Delete("links")
		return
	}
	d.put("links", m)
}
```

- [x] **Step 4: Run it, watch it pass.** `go test ./internal/store/` → ok.
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...`, then commit `feat: read and write a ticket's links`.

### Task 5: Links in the index, both ways

**Files:**
- Modify: `internal/api/api.go`, `internal/index/index.go`, `internal/index/index_test.go`

**Interfaces:**
- Consumes: `store.LinkKinds []string`, `(d *store.Doc) GetLinks() map[string][]string`, `store.LoadTicket(path string) (*store.Ticket, error)` (fields `Code`, `Column`, `Path`, `Doc`), `(t *store.Ticket) API(projectDir string) api.Ticket`.
- Produces: `api.Link{Kind, Code, Title string}` (json `kind`, `code`, `title,omitempty`), `(ix *Index) Links(code string) ([]api.Link, error)`.

- [x] **Step 1: Write the failing test** in `internal/index/index_test.go`, using the file's `setup(t) (*config.Config, *Index)` and `write(t, cfg, column, code, front, body string) string` helpers:

```go
func TestALinkShowsOnBothTickets(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\nlinks: {blocks: [ABC-0002, ABC-0009], relates: [ABC-0003]}\n", "Body.")
	write(t, cfg, "backlog", "ABC-0002", "title: Fix the parser\n", "Body.")
	write(t, cfg, "backlog", "ABC-0003", "title: Docs\nlinks: {duplicates: [ABC-0002]}\n", "Body.")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	own, err := ix.Links("ABC-0001")
	if err != nil {
		t.Fatal(err)
	}
	wantOwn := []api.Link{{Kind: "blocks", Code: "ABC-0002", Title: "Fix the parser"}, {Kind: "blocks", Code: "ABC-0009"}, {Kind: "relates", Code: "ABC-0003", Title: "Docs"}}
	if !slices.Equal(own, wantOwn) {
		t.Errorf("ABC-0001 %+v", own)
	}
	in, err := ix.Links("ABC-0002")
	if err != nil {
		t.Fatal(err)
	}
	wantIn := []api.Link{{Kind: "blocked-by", Code: "ABC-0001", Title: "Cache the config"}, {Kind: "duplicated-by", Code: "ABC-0003", Title: "Docs"}}
	if !slices.Equal(in, wantIn) {
		t.Errorf("ABC-0002 %+v", in)
	}
	write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\n", "Body.")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	if in, _ := ix.Links("ABC-0002"); len(in) != 1 || in[0].Kind != "duplicated-by" {
		t.Errorf("after the link was removed: %+v", in)
	}
}
```

Add `"github.com/lioneil/diskette/internal/api"` to the test imports.

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/index/` → FAIL: `ix.Links undefined`.
- [x] **Step 3: Implement.** In `internal/api/api.go`, add:

```go
// Link is one link of a ticket: its own kinds blocks, relates and duplicates, or the inverses blocked-by,
// relates and duplicated-by for a link another ticket holds. Title is empty when the other ticket does not exist.
type Link struct {
	Kind  string `json:"kind"`
	Code  string `json:"code"`
	Title string `json:"title,omitempty"`
}
```

In `internal/index/index.go`, set `const schemaVersion = "3"` and add to the `schema` string, after the labels index:

```sql
CREATE TABLE links (code TEXT NOT NULL, kind TEXT NOT NULL, target TEXT NOT NULL);
CREATE INDEX links_code ON links (code);
CREATE INDEX links_target ON links (target);
```

In `refresh`, change the upsert call to `upsert(tx, ticket.API(ix.cfg.Dir), ticket.Doc.GetLinks(), state)`. Change `upsert`'s signature to `func upsert(tx *sql.Tx, t api.Ticket, links map[string][]string, state fileState) error` and, after the labels loop, add:

```go
	for _, kind := range store.LinkKinds {
		for _, target := range links[kind] {
			if _, err := tx.Exec(`INSERT INTO links (code, kind, target) VALUES (?, ?, ?)`, t.Code, kind, target); err != nil {
				return err
			}
		}
	}
```

In `remove`, add `` `DELETE FROM links WHERE code = ?` `` to the list of statements. Then add:

```go
var inverse = map[string]string{"blocks": "blocked-by", "relates": "relates", "duplicates": "duplicated-by"}

// Links returns a ticket's own links in the order written, then the inverse of every link another ticket holds
// to it, grouped as blocked-by, relates, duplicated-by. Each link carries the other ticket's title.
func (ix *Index) Links(code string) ([]api.Link, error) {
	own, err := ix.links(`SELECT l.kind, l.target, coalesce(t.title, '') FROM links l LEFT JOIN tickets t ON t.code = l.target WHERE l.code = ? ORDER BY l.rowid`, code)
	if err != nil {
		return nil, err
	}
	in, err := ix.links(`SELECT l.kind, l.code, coalesce(t.title, '') FROM links l LEFT JOIN tickets t ON t.code = l.code WHERE l.target = ? ORDER BY l.rowid`, code)
	if err != nil {
		return nil, err
	}
	sort.SliceStable(in, func(i, j int) bool {
		return slices.Index(store.LinkKinds, in[i].Kind) < slices.Index(store.LinkKinds, in[j].Kind)
	})
	for i := range in {
		in[i].Kind = inverse[in[i].Kind]
	}
	return append(own, in...), nil
}

func (ix *Index) links(query, code string) ([]api.Link, error) {
	rows, err := ix.db.Query(query, code)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []api.Link{}
	for rows.Next() {
		var l api.Link
		if err := rows.Scan(&l.Kind, &l.Code, &l.Title); err != nil {
			return nil, err
		}
		out = append(out, l)
	}
	return out, rows.Err()
}
```

- [x] **Step 4: Run it, watch it pass.** `go test ./internal/index/ ./internal/domain/` → ok (the schema version test sets the version to `0`, so it still proves a rebuild).
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...`, then commit `feat: index links and read them from both tickets`.

### Task 6: Link and unlink in the domain

**Files:**
- Create: `internal/domain/links.go`
- Modify: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `store.LinkKinds`, `(d *store.Doc) GetLinks() map[string][]string`, `(d *store.Doc) SetLinks(map[string][]string)`, `(d *store.Doc) SetTime(key, value string)`, `(d *store.Doc) Bytes() ([]byte, error)`, `store.Write(path string, data []byte, expectedHash string) (string, error)`, `(s *Service) load(code string) (*store.Ticket, error)`, `(s *Service) Get(code string) (api.Ticket, error)`, `invalid(field, value string, options []string) error`, `s.stamp() string`.
- Produces: `(s *Service) Link(code, kind, target string) (api.Ticket, error)`, `(s *Service) Unlink(code, kind, target string) (api.Ticket, error)`.

- [x] **Step 1: Write the failing test** in `internal/domain/domain_test.go`:

```go
func TestLinkWritesOneSideAndUnlinkRemovesIt(t *testing.T) {
	s := setup(t)
	a, _ := s.Create(NewTicket{Title: "A"})
	b, _ := s.Create(NewTicket{Title: "B"})
	if _, err := s.Link(a.Code, "blocks", b.Code); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(read(t, s, a.Path), "links: {blocks: [ABC-0002]}\n") || strings.Contains(read(t, s, b.Path), "links:") {
		t.Fatalf("a:\n%s\nb:\n%s", read(t, s, a.Path), read(t, s, b.Path))
	}
	before := read(t, s, a.Path)
	if _, err := s.Link(a.Code, "blocks", b.Code); err != nil || read(t, s, a.Path) != before {
		t.Errorf("a repeated link changed the file: %v", err)
	}
	if _, err := s.Link(b.Code, "relates", a.Code); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Link(a.Code, "relates", b.Code); err != nil || strings.Contains(read(t, s, a.Path), "relates") {
		t.Errorf("relates was written twice: %v", err)
	}
	if _, err := s.Unlink(a.Code, "relates", b.Code); err != nil || strings.Contains(read(t, s, b.Path), "links:") {
		t.Errorf("relates was not removed from the other side: %v", err)
	}
	if _, err := s.Unlink(a.Code, "blocks", b.Code); err != nil || strings.Contains(read(t, s, a.Path), "links:") {
		t.Errorf("unlink: %v", err)
	}
	if _, err := s.Unlink(a.Code, "blocks", b.Code); fail.As(err).Message != "ABC-0001 does not block ABC-0002" {
		t.Errorf("unlinking a missing link: %v", err)
	}
	if _, err := s.Link(a.Code, "block", b.Code); fail.As(err).Hint != "did you mean blocks?" {
		t.Errorf("bad kind: %v", err)
	}
	if _, err := s.Link(a.Code, "blocks", a.Code); fail.As(err).Kind != fail.Validation {
		t.Errorf("self link: %v", err)
	}
	if _, err := s.Link(a.Code, "blocks", "ABC-0099"); fail.As(err).Kind != fail.NotFound {
		t.Errorf("missing target: %v", err)
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/domain/` → FAIL: `s.Link undefined`.
- [x] **Step 3: Implement** `internal/domain/links.go`:

```go
package domain

import (
	"fmt"
	"slices"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

var linkVerbs = map[string]string{"blocks": "block", "relates": "relate to", "duplicates": "duplicate"}

// Link records on code's file that it blocks, relates to or duplicates target. A link that exists already,
// or a relates link that target holds to code, changes nothing.
func (s *Service) Link(code, kind, target string) (api.Ticket, error) {
	err := s.mutate(func() error {
		t, err := s.linkable(code, kind, target)
		if err != nil {
			return err
		}
		if _, err := s.Get(target); err != nil {
			return err
		}
		links := t.Doc.GetLinks()
		if slices.Contains(links[kind], target) {
			return nil
		}
		if kind == "relates" {
			other, err := s.load(target)
			if err != nil {
				return err
			}
			if slices.Contains(other.Doc.GetLinks()["relates"], code) {
				return nil
			}
		}
		links[kind] = append(links[kind], target)
		return s.writeLinks(t, links)
	})
	if err != nil {
		return api.Ticket{}, err
	}
	return s.Get(code)
}

// Unlink removes a link from code's file, or for relates from whichever of the two files holds it.
// target need not exist, so a link to a deleted ticket can be removed.
func (s *Service) Unlink(code, kind, target string) (api.Ticket, error) {
	err := s.mutate(func() error {
		t, err := s.linkable(code, kind, target)
		if err != nil {
			return err
		}
		if links := t.Doc.GetLinks(); slices.Contains(links[kind], target) {
			links[kind] = slices.DeleteFunc(links[kind], func(c string) bool { return c == target })
			return s.writeLinks(t, links)
		}
		if kind == "relates" {
			other, err := s.load(target)
			if err != nil && fail.As(err).Kind != fail.NotFound {
				return err
			}
			if other != nil {
				if links := other.Doc.GetLinks(); slices.Contains(links["relates"], code) {
					links["relates"] = slices.DeleteFunc(links["relates"], func(c string) bool { return c == code })
					return s.writeLinks(other, links)
				}
			}
		}
		return fail.New(fail.Validation, fmt.Sprintf("%s does not %s %s", code, linkVerbs[kind], target), "")
	})
	if err != nil {
		return api.Ticket{}, err
	}
	return s.Get(code)
}

// linkable checks the kind and that code and target differ, and loads code's ticket.
func (s *Service) linkable(code, kind, target string) (*store.Ticket, error) {
	if !slices.Contains(store.LinkKinds, kind) {
		return nil, invalid("link kind", kind, store.LinkKinds)
	}
	if code == target {
		return nil, fail.New(fail.Validation, code+" cannot link to itself", "")
	}
	return s.load(code)
}

func (s *Service) writeLinks(t *store.Ticket, links map[string][]string) error {
	t.Doc.SetLinks(links)
	t.Doc.SetTime("updated", s.stamp())
	data, err := t.Doc.Bytes()
	if err != nil {
		return err
	}
	_, err = store.Write(t.Path, data, t.Doc.Hash)
	return err
}
```

- [x] **Step 4: Run it, watch it pass.** `go test ./internal/domain/` → ok.
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...`, then commit `feat: link and unlink tickets`.

### Task 7: Comments

**Files:**
- Create: `internal/store/content.go`, `internal/domain/comments.go`
- Modify: `internal/api/api.go`, `internal/domain/service.go`, `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `(s *Service) Me() (api.Me, error)`, `(s *Service) checkHandle(value string) error`, `(s *Service) Get(code string) (api.Ticket, error)` (`Path` is relative to the project folder with `/`), `bodyText(body string) string` (returns `"\n" + text + "\n"`, or `""` for blank text), `store.NewDoc(body string) *store.Doc`, `store.Read(path string) (*store.Doc, error)`, `store.Write`.
- Produces:
  - `store.CommentID(when time.Time, handle string) string`, `store.CommentFileName(code, id string) string`
  - `api.Comment{ID, Author, Created, ReplyTo, Path, Body string}` (json `id`, `author`, `created`, `reply_to,omitempty`, `path`, `body`)
  - `domain.NewComment{Text, ReplyTo string}`, `(s *Service) Comment(code string, in NewComment) (api.Comment, error)`, `(s *Service) Comments(code string) ([]api.Comment, error)`
  - `(s *Service) abs(rel string) string`, `(s *Service) rel(path string) string`

- [x] **Step 1: Write the failing tests** in `internal/domain/domain_test.go`:

```go
func TestCommentWritesAFileAndChecksMentions(t *testing.T) {
	s := setup(t)
	ticket, _ := s.Create(NewTicket{Title: "A"})
	if _, err := s.Comment(ticket.Code, NewComment{Text: "hi"}); fail.As(err).Message != "no handle for this clone" {
		t.Fatalf("without me: %v", err)
	}
	if _, err := s.SetMe("ada"); err != nil {
		t.Fatal(err)
	}
	before := read(t, s, ticket.Path)
	c, err := s.Comment(ticket.Code, NewComment{Text: "Looks good @ada, mail ada@example.com, run `@decorator`\n"})
	if err != nil {
		t.Fatal(err)
	}
	if c.ID != "20261027-140200-ada" || c.Path != "docs/dev/backlog/ABC-0001/comments/ABC-0001-comment-20261027-140200-ada.md" {
		t.Fatalf("comment %+v", c)
	}
	if got := read(t, s, c.Path); got != "---\nauthor: ada\ncreated: 2026-10-27T14:02:00+08:00\n---\n\nLooks good @ada, mail ada@example.com, run `@decorator`\n" {
		t.Errorf("file:\n%s", got)
	}
	reply, err := s.Comment(ticket.Code, NewComment{Text: "Thanks", ReplyTo: c.ID})
	if err != nil || reply.ID != "20261027-140201-ada" || !strings.Contains(read(t, s, reply.Path), "reply_to: 20261027-140200-ada\n") {
		t.Fatalf("reply %+v %v", reply, err)
	}
	if read(t, s, ticket.Path) != before {
		t.Error("a comment changed the ticket file")
	}
	if _, err := s.Comment(ticket.Code, NewComment{Text: "ping @adda"}); fail.As(err).Message != "adda is not on the team" {
		t.Errorf("mention: %v", err)
	}
	if _, err := s.Comment(ticket.Code, NewComment{Text: "x", ReplyTo: "20261027-000000-ada"}); fail.As(err).Message != "ABC-0001 has no comment 20261027-000000-ada" {
		t.Errorf("reply to nothing: %v", err)
	}
	if _, err := s.Comment(ticket.Code, NewComment{Text: " \n"}); fail.As(err).Kind != fail.Validation {
		t.Errorf("blank: %v", err)
	}
	comments, err := s.Comments(ticket.Code)
	if err != nil || len(comments) != 2 || comments[0].Body != "Looks good @ada, mail ada@example.com, run `@decorator`\n" || comments[1].ReplyTo != c.ID || comments[1].Author != "ada" {
		t.Errorf("comments %+v %v", comments, err)
	}
}

func TestMentions(t *testing.T) {
	got := mentions("@ada and @bob-, not a@b.c or `@x`\n```\n@y\n```\nnor x@z, but (@claude)")
	if !slices.Equal(got, []string{"ada", "bob", "claude"}) {
		t.Errorf("got %v", got)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/domain/` → FAIL: `undefined: NewComment`.
- [x] **Step 3: Implement.** Create `internal/store/content.go`:

```go
package store

import (
	"strings"
	"time"
)

// CommentID names a comment by its time, to the second, and its author, such as 20261028-151000-ada.
func CommentID(when time.Time, handle string) string {
	return when.Format("20060102-150405") + "-" + handle
}

// CommentFileName is the file of comment id in a ticket's comments folder.
func CommentFileName(code, id string) string { return code + "-comment-" + id + ".md" }

// DocFileName is a document of kind in a ticket's folder, named with the ticket file's slug.
func DocFileName(code, kind, slug string) string { return code + "-" + kind + "-" + slug + ".md" }

// DocKind returns the kind of a file named <code>-<kind>-<slug>.md, or false when name is not one.
func DocKind(code, name string) (string, bool) {
	rest, ok := strings.CutPrefix(name, code+"-")
	if !ok || !strings.HasSuffix(rest, ".md") {
		return "", false
	}
	kind, slug, ok := strings.Cut(strings.TrimSuffix(rest, ".md"), "-")
	if !ok || kind == "" || slug == "" {
		return "", false
	}
	return kind, true
}
```

In `internal/api/api.go`, add:

```go
// Comment is one comment file. ID is the file name after "comment-", without ".md".
type Comment struct {
	ID      string `json:"id"`
	Author  string `json:"author"`
	Created string `json:"created"`
	ReplyTo string `json:"reply_to,omitempty"`
	Path    string `json:"path"`
	Body    string `json:"body"`
}
```

In `internal/domain/service.go`, add:

```go
// abs turns a path relative to the project folder, with / separators, into an absolute one.
func (s *Service) abs(rel string) string { return filepath.Join(s.cfg.Dir, filepath.FromSlash(rel)) }

// rel turns an absolute path into one relative to the project folder, with / separators.
func (s *Service) rel(path string) string {
	r, err := filepath.Rel(s.cfg.Dir, path)
	if err != nil {
		return path
	}
	return filepath.ToSlash(r)
}
```

Create `internal/domain/comments.go`:

```go
package domain

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

type NewComment struct {
	Text    string
	ReplyTo string // the ID of the comment this answers
}

var (
	commentIDPattern = regexp.MustCompile(`^\d{8}-\d{6}-[a-z0-9][a-z0-9-]*$`)
	fencedCode       = regexp.MustCompile("(?s)```.*?```")
	inlineCode       = regexp.MustCompile("`[^`\n]*`")
	mentionPattern   = regexp.MustCompile(`(?:^|[^\p{L}\p{N}._@])@([a-z0-9][a-z0-9-]*)`)
)

// Comment writes a comment by me into the ticket's comments folder. The ticket file is not written, so a
// comment never conflicts with an edit to the ticket.
func (s *Service) Comment(code string, in NewComment) (api.Comment, error) {
	var out api.Comment
	err := s.mutate(func() error {
		t, err := s.Get(code)
		if err != nil {
			return err
		}
		me, err := s.Me()
		if err != nil {
			return err
		}
		if strings.TrimSpace(in.Text) == "" {
			return fail.New(fail.Validation, "a comment needs text", "")
		}
		for _, handle := range mentions(in.Text) {
			if err := s.checkHandle(handle); err != nil {
				return err
			}
		}
		dir := filepath.Join(filepath.Dir(s.abs(t.Path)), "comments")
		if in.ReplyTo != "" {
			_, err := os.Stat(filepath.Join(dir, store.CommentFileName(code, in.ReplyTo)))
			if !commentIDPattern.MatchString(in.ReplyTo) || err != nil {
				return fail.New(fail.Validation, fmt.Sprintf("%s has no comment %s", code, in.ReplyTo), "run diskette show "+code+" to see its comment IDs")
			}
		}
		// Two comments by one author in the same second would share a name, so the later one takes the next free second.
		when := s.Now().Truncate(time.Second)
		var path string
		for {
			path = filepath.Join(dir, store.CommentFileName(code, store.CommentID(when, me.Handle)))
			if _, err := os.Stat(path); errors.Is(err, fs.ErrNotExist) {
				break
			} else if err != nil {
				return err
			}
			when = when.Add(time.Second)
		}
		d := store.NewDoc(bodyText(in.Text))
		d.Set("author", me.Handle)
		d.SetTime("created", when.Format(time.RFC3339))
		d.Set("reply_to", in.ReplyTo)
		data, err := d.Bytes()
		if err != nil {
			return err
		}
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return err
		}
		if _, err := store.Write(path, data, ""); err != nil {
			return err
		}
		out = s.commentAPI(code, path, d)
		return nil
	})
	return out, err
}

// Comments reads a ticket's comments in file name order, which is the order they were written.
func (s *Service) Comments(code string) ([]api.Comment, error) {
	t, err := s.Get(code)
	if err != nil {
		return nil, err
	}
	dir := filepath.Join(filepath.Dir(s.abs(t.Path)), "comments")
	entries, err := os.ReadDir(dir)
	if errors.Is(err, fs.ErrNotExist) {
		return []api.Comment{}, nil
	}
	if err != nil {
		return nil, err
	}
	out := []api.Comment{}
	for _, e := range entries {
		if e.IsDir() || !strings.HasPrefix(e.Name(), code+"-comment-") || !strings.HasSuffix(e.Name(), ".md") {
			continue
		}
		path := filepath.Join(dir, e.Name())
		d, err := store.Read(path)
		if err != nil {
			return nil, err
		}
		out = append(out, s.commentAPI(code, path, d))
	}
	return out, nil
}

func (s *Service) commentAPI(code, path string, d *store.Doc) api.Comment {
	id := strings.TrimSuffix(strings.TrimPrefix(filepath.Base(path), code+"-comment-"), ".md")
	return api.Comment{ID: id, Author: d.Get("author"), Created: d.Get("created"), ReplyTo: d.Get("reply_to"), Path: s.rel(path), Body: strings.TrimPrefix(d.Body, "\n")}
}

// mentions lists the handles a text names as @handle, leaving out code spans and fenced code. An @ right after
// a letter, digit, '.', '_' or '@' is part of something else, such as an email address.
func mentions(text string) []string {
	text = inlineCode.ReplaceAllString(fencedCode.ReplaceAllString(text, ""), "")
	var out []string
	for _, m := range mentionPattern.FindAllStringSubmatch(text, -1) {
		if handle := strings.TrimRight(m[1], "-"); !slices.Contains(out, handle) {
			out = append(out, handle)
		}
	}
	return out
}
```

- [x] **Step 4: Run them, watch them pass.** `go test ./internal/domain/ ./internal/store/` → ok.
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...`, then commit `feat: comment on tickets`.

### Task 8: Documents and the show detail

**Files:**
- Create: `internal/domain/docs.go`
- Modify: `internal/api/api.go`, `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `store.DocFileName(code, kind, slug string) string`, `store.DocKind(code, name string) (string, bool)`, `(c *config.Config) IgnoreKind(kind string) error`, `Config.LocalKinds []string`, `(s *Service) abs(rel string) string`, `(s *Service) rel(path string) string`, `(s *Service) Comments(code string) ([]api.Comment, error)`, `(ix *index.Index) Links(code string) ([]api.Link, error)`.
- Produces:
  - `api.DocFile{Kind, Path string}`, `api.Detail{Ticket; Links []Link; Docs []DocFile; Comments []Comment}` (json `links`, `docs`, `comments`)
  - `(s *Service) Doc(code, kind string) (api.DocFile, bool, error)` (the bool is true when the file was written), `(s *Service) Docs(code string) ([]api.DocFile, error)`, `(s *Service) Show(code string) (api.Detail, error)`

- [x] **Step 1: Write the failing tests** in `internal/domain/domain_test.go`:

```go
func TestDocAddsAFileOnceAndIgnoresLocalKinds(t *testing.T) {
	s := setup(t)
	ticket, _ := s.Create(NewTicket{Title: "Cache the config"})
	doc, created, err := s.Doc(ticket.Code, "spec")
	if err != nil || !created || doc.Path != "docs/dev/backlog/ABC-0001/ABC-0001-spec-cache-the-config.md" || read(t, s, doc.Path) != "# Cache the config\n" {
		t.Fatalf("%+v %v %v", doc, created, err)
	}
	if again, created, err := s.Doc(ticket.Code, "spec"); err != nil || created || again != doc {
		t.Errorf("second: %+v %v %v", again, created, err)
	}
	s.cfg.LocalKinds = append(s.cfg.LocalKinds, "notes")
	if _, _, err := s.Doc(ticket.Code, "notes"); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(read(t, s, ".gitignore"), "/docs/dev/**/*-notes-*.md\n") {
		t.Errorf(".gitignore:\n%s", read(t, s, ".gitignore"))
	}
	for _, kind := range []string{"my-spec", "ticket", "comment", "Spec"} {
		if _, _, err := s.Doc(ticket.Code, kind); fail.As(err).Kind != fail.Validation {
			t.Errorf("%s: %v", kind, err)
		}
	}
	docs, err := s.Docs(ticket.Code)
	if err != nil || len(docs) != 2 || docs[0].Kind != "notes" || docs[1].Kind != "spec" {
		t.Errorf("docs %+v %v", docs, err)
	}
}

func TestShowCollectsLinksDocsAndComments(t *testing.T) {
	s := setup(t)
	a, _ := s.Create(NewTicket{Title: "A"})
	b, _ := s.Create(NewTicket{Title: "B"})
	if _, err := s.SetMe("ada"); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Link(a.Code, "blocks", b.Code); err != nil {
		t.Fatal(err)
	}
	if _, _, err := s.Doc(a.Code, "spec"); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Comment(a.Code, NewComment{Text: "hi"}); err != nil {
		t.Fatal(err)
	}
	da, err := s.Show(a.Code)
	if err != nil || da.Code != a.Code || len(da.Links) != 1 || len(da.Docs) != 1 || len(da.Comments) != 1 {
		t.Fatalf("a %+v %v", da, err)
	}
	db, err := s.Show(b.Code)
	if err != nil || len(db.Links) != 1 || db.Links[0] != (api.Link{Kind: "blocked-by", Code: a.Code, Title: "A"}) || len(db.Docs) != 0 || len(db.Comments) != 0 {
		t.Errorf("b %+v %v", db, err)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/domain/` → FAIL: `s.Doc undefined`.
- [x] **Step 3: Implement.** In `internal/api/api.go`, add:

```go
// DocFile is a document in a ticket's folder other than the ticket file, such as its spec or plan.
type DocFile struct {
	Kind string `json:"kind"`
	Path string `json:"path"`
}

// Detail is a ticket with its links in both directions, its documents and its comments.
type Detail struct {
	Ticket
	Links    []Link    `json:"links"`
	Docs     []DocFile `json:"docs"`
	Comments []Comment `json:"comments"`
}
```

Create `internal/domain/docs.go`:

```go
package domain

import (
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

// A kind has no hyphen, so <code>-<kind>-<slug>.md splits back into its parts.
var docKindPattern = regexp.MustCompile(`^[a-z][a-z0-9]*$`)

// Doc adds a document of kind to the ticket's folder, headed with the ticket's title, and reports whether it
// wrote one: when the ticket has a document of that kind already, that one is returned. A kind in local_kinds
// is first added to the project's .gitignore.
func (s *Service) Doc(code, kind string) (api.DocFile, bool, error) {
	var out api.DocFile
	created := false
	err := s.mutate(func() error {
		if !docKindPattern.MatchString(kind) || kind == "ticket" || kind == "comment" {
			return fail.New(fail.Validation, fmt.Sprintf("%q is not a document kind", kind), "use one lowercase word other than ticket or comment, such as spec or plan")
		}
		t, err := s.Get(code)
		if err != nil {
			return err
		}
		if slices.Contains(s.cfg.LocalKinds, kind) {
			if err := s.cfg.IgnoreKind(kind); err != nil {
				return err
			}
		}
		docs, err := s.Docs(code)
		if err != nil {
			return err
		}
		for _, d := range docs {
			if d.Kind == kind {
				out = d
				return nil
			}
		}
		ticketFile := s.abs(t.Path)
		slug := strings.TrimSuffix(strings.TrimPrefix(filepath.Base(ticketFile), code+"-ticket-"), ".md")
		path := filepath.Join(filepath.Dir(ticketFile), store.DocFileName(code, kind, slug))
		if _, err := store.Write(path, []byte("# "+t.Title+"\n"), ""); err != nil {
			return err
		}
		out, created = api.DocFile{Kind: kind, Path: s.rel(path)}, true
		return nil
	})
	return out, created, err
}

// Docs lists the documents in a ticket's folder other than the ticket file, in file name order.
func (s *Service) Docs(code string) ([]api.DocFile, error) {
	t, err := s.Get(code)
	if err != nil {
		return nil, err
	}
	dir := filepath.Dir(s.abs(t.Path))
	entries, err := os.ReadDir(dir)
	if err != nil {
		return nil, err
	}
	out := []api.DocFile{}
	for _, e := range entries {
		if kind, ok := store.DocKind(code, e.Name()); ok && !e.IsDir() && kind != "ticket" {
			out = append(out, api.DocFile{Kind: kind, Path: s.rel(filepath.Join(dir, e.Name()))})
		}
	}
	return out, nil
}

// Show returns a ticket with its links in both directions, its documents and its comments.
func (s *Service) Show(code string) (api.Detail, error) {
	t, err := s.Get(code)
	if err != nil {
		return api.Detail{}, err
	}
	links, err := s.ix.Links(code)
	if err != nil {
		return api.Detail{}, err
	}
	docs, err := s.Docs(code)
	if err != nil {
		return api.Detail{}, err
	}
	comments, err := s.Comments(code)
	if err != nil {
		return api.Detail{}, err
	}
	return api.Detail{Ticket: t, Links: links, Docs: docs, Comments: comments}, nil
}
```

- [x] **Step 4: Run them, watch them pass.** `go test ./internal/domain/` → ok.
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...`, then commit `feat: add documents to tickets and collect a ticket's detail`.

### Task 9: The whoami and team commands

**Files:**
- Create: `internal/cli/whoami.go`, `internal/cli/team.go`
- Modify: `internal/cli/root.go`, `internal/cli/table.go`

**Interfaces:**
- Consumes: `(a *app) service() (*domain.Service, error)`, `(a *app) printJSON(v any) error`, `args(n int, usage string) cobra.PositionalArgs`, `terminal(w io.Writer) (bool, int)`, constants `bold`, `reset` in `table.go`, `(s *Service) Me() (api.Me, error)`, `(s *Service) SetMe(handle string) (api.Me, error)`, `(s *Service) Team() []api.Member`, `(s *Service) AddMember(m api.Member) (api.Member, error)`.
- Produces: `(a *app) whoamiCmd() *cobra.Command`, `(a *app) teamCmd() *cobra.Command`, `maxArgs(n int, usage string) cobra.PositionalArgs`, `writeRows(w io.Writer, rows [][]string) error`.

- [x] **Step 1: Write the failing script.** Create `cmd/diskette/testdata/content.txtar` with this first part; the comment, link and document cases are appended to the same file in the next task:

```
# whoami falls back to the git email, and init keeps local files out of git
exec git init -q
exec git config user.email ada@example.com
exec git config user.name 'Ada Lovelace'
diskette init --key ABC
diskette whoami
stdout '^ada \(Ada Lovelace\)$'
diskette whoami --json
stdout '"handle":"ada"'
stdout '"source":"git"'
grep '^local.yml$' .diskette/.gitignore
grep '^/docs/dev/\*\*/\*-progress-\*\.md$' .gitignore

# team add appends a member and team list prints the team
diskette team add claude --name Claude --agent
stdout '^added claude \(Claude\)$'
grep 'kind: agent' .diskette/config.yml
diskette team list
stdout '^HANDLE +NAME +EMAIL +KIND$'
stdout '^ada +Ada Lovelace +ada@example.com *$'
stdout '^claude +Claude +agent$'
diskette team list --json
stdout '"handle":"claude","name":"Claude","kind":"agent"'
! diskette team add claude
stderr 'claude is already on the team'

# unknown handles are refused with the nearest one
! diskette whoami cluade
stderr 'cluade is not on the team'
stderr 'did you mean claude\?'
! diskette new X --assignee adaa --json
stdout '"code":"validation"'
stdout 'adaa is not on the team'
```

- [x] **Step 2: Run it, watch it fail.** `go test ./cmd/diskette/ -run TestScripts/content` → FAIL: `unknown command "whoami"`.
- [x] **Step 3: Implement.** In `internal/cli/root.go`, add after `args`:

```go
// maxArgs allows up to n positional arguments and reports more as a validation error.
func maxArgs(n int, usage string) cobra.PositionalArgs {
	return func(_ *cobra.Command, got []string) error {
		if len(got) > n {
			return fail.New(fail.Validation, fmt.Sprintf("expected at most %d argument(s), got %d", n, len(got)), "usage: diskette "+usage)
		}
		return nil
	}
}
```

and change the `AddCommand` line to `root.AddCommand(a.initCmd(), a.newCmd(), a.showCmd(), a.findCmd(), a.editCmd(), a.moveCmd(), a.deleteCmd(), a.listCmd(), a.whoamiCmd(), a.teamCmd())`. In `internal/cli/table.go`, add:

```go
// writeRows prints rows borderless with two spaces between columns, the first row as the header. On a terminal
// without NO_COLOR the header and the first column are bold.
func writeRows(w io.Writer, rows [][]string) error {
	color, _ := terminal(w)
	widths := make([]int, len(rows[0]))
	for _, r := range rows {
		for i, cell := range r {
			widths[i] = max(widths[i], utf8.RuneCountInString(cell))
		}
	}
	var b strings.Builder
	for n, r := range rows {
		for i, cell := range r {
			text := cell
			if color && (n == 0 || i == 0) {
				text = bold + text + reset
			}
			b.WriteString(text)
			if i < len(r)-1 {
				b.WriteString(strings.Repeat(" ", widths[i]-utf8.RuneCountInString(cell)+2))
			}
		}
		b.WriteString("\n")
	}
	_, err := io.WriteString(w, b.String())
	return err
}
```

Create `internal/cli/whoami.go`:

```go
package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
)

func (a *app) whoamiCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "whoami [HANDLE]",
		Short: "Print the team handle this clone acts as, or set it",
		Long:  "Without HANDLE, prints the handle set for this clone, else the team member whose email is git's user.email. With HANDLE, sets it in .diskette/local.yml, which git ignores.",
		Args:  maxArgs(1, "whoami [HANDLE]"),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			var me api.Me
			if len(argv) == 1 {
				me, err = s.SetMe(argv[0])
			} else {
				me, err = s.Me()
			}
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(me)
			}
			fmt.Fprintf(a.stdout, "%s (%s)\n", me.Handle, me.Name)
			return nil
		},
	}
}
```

Create `internal/cli/team.go`:

```go
package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
)

func (a *app) teamCmd() *cobra.Command {
	team := &cobra.Command{
		Use:   "team",
		Short: "List the team or add to it",
		Args:  args(0, "team list | team add HANDLE"),
		RunE:  func(c *cobra.Command, _ []string) error { return c.Help() },
	}
	team.AddCommand(&cobra.Command{
		Use:   "list",
		Short: "List the people and agents on the team",
		Args:  args(0, "team list"),
		RunE: func(*cobra.Command, []string) error {
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			members := s.Team()
			if a.json {
				return a.printJSON(members)
			}
			rows := [][]string{{"HANDLE", "NAME", "EMAIL", "KIND"}}
			for _, m := range members {
				rows = append(rows, []string{m.Handle, m.Name, m.Email, m.Kind})
			}
			return writeRows(a.stdout, rows)
		},
	})
	var m api.Member
	var agent bool
	add := &cobra.Command{
		Use:   "add HANDLE",
		Short: "Add a person or agent to the team",
		Args:  args(1, `team add HANDLE [--name "Name"] [--email EMAIL] [--agent]`),
		RunE: func(_ *cobra.Command, argv []string) error {
			m.Handle = argv[0]
			if agent {
				m.Kind = "agent"
			}
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			added, err := s.AddMember(m)
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(added)
			}
			fmt.Fprintf(a.stdout, "added %s (%s)\n", added.Handle, added.Name)
			return nil
		},
	}
	f := add.Flags()
	f.StringVar(&m.Name, "name", "", "display name (default: the handle)")
	f.StringVar(&m.Email, "email", "", "email address")
	f.BoolVar(&agent, "agent", false, "the member is an agent")
	team.AddCommand(add)
	return team
}
```

- [x] **Step 4: Run it, watch it pass.** `go test ./cmd/diskette/ -run TestScripts/content` → PASS, then `go test ./...` → ok.
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...`, then commit `feat: add the whoami and team commands`.

### Task 10: The comment, link, unlink and doc commands, and the new show

**Files:**
- Create: `internal/cli/comment.go`, `internal/cli/link.go`, `internal/cli/doc.go`
- Modify: `internal/cli/root.go`, `internal/cli/show.go`, `cmd/diskette/testdata/content.txtar`

**Interfaces:**
- Consumes: `(s *Service) Comment(code string, in domain.NewComment) (api.Comment, error)`, `domain.NewComment{Text, ReplyTo string}`, `(s *Service) Link(code, kind, target string) (api.Ticket, error)`, `(s *Service) Unlink(code, kind, target string) (api.Ticket, error)`, `(s *Service) Doc(code, kind string) (api.DocFile, bool, error)`, `(s *Service) Show(code string) (api.Detail, error)`, `api.Detail{Ticket; Links []api.Link; Docs []api.DocFile; Comments []api.Comment}`, `(a *app) fresh() (*domain.Service, error)` (opens and refreshes), `a.stdin io.Reader`.
- Produces: `(a *app) commentCmd()`, `(a *app) linkCmd()`, `(a *app) unlinkCmd()`, `(a *app) docCmd()`, `writeComments(w io.Writer, comments []api.Comment)`.

- [x] **Step 1: Write the failing script.** Append to `cmd/diskette/testdata/content.txtar`, before any `-- file --` section:

```
# new records me as the reporter
diskette new 'Cache the config'
diskette new 'Fix the parser' --type bug
grep '^reporter: ada$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md

# a comment, a reply, a link and a spec appear as files and in show
diskette comment ABC-0001 'Needs a cache key, @claude. Mail ada@example.com'
stdout '^\d{8}-\d{6}-ada\tdocs/dev/backlog/ABC-0001/comments/ABC-0001-comment-\d{8}-\d{6}-ada\.md$'
cp seed.md docs/dev/backlog/ABC-0001/comments/ABC-0001-comment-20261028-090000-claude.md
diskette comment ABC-0001 Agreed --reply-to 20261028-090000-claude
! diskette comment ABC-0001 x --reply-to 20261028-000000-claude
stderr 'ABC-0001 has no comment 20261028-000000-claude'
! diskette comment ABC-0001 'ping @cluade'
stderr 'cluade is not on the team'
stdin reply.txt
diskette comment ABC-0002 -
diskette link ABC-0001 blocks ABC-0002
stdout '^ABC-0001 blocks ABC-0002$'
grep '^links: \{blocks: \[ABC-0002\]\}$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
diskette doc ABC-0001 spec
stdout '^docs/dev/backlog/ABC-0001/ABC-0001-spec-cache-the-config\.md$'
grep '^# Cache the config$' docs/dev/backlog/ABC-0001/ABC-0001-spec-cache-the-config.md
diskette show ABC-0001
stdout '^blocks +ABC-0002 Fix the parser$'
stdout '^spec +docs/dev/backlog/ABC-0001/ABC-0001-spec-cache-the-config\.md$'
stdout '^Comments$'
stdout '^claude  2026-10-28T09:00:00\+08:00  20261028-090000-claude$'
stdout '^  ada  \S+  \d{8}-\d{6}-ada$'
stdout '^  Agreed$'
diskette show ABC-0002
stdout '^blocked by +ABC-0001 Cache the config$'
stdout '^From stdin$'
diskette show ABC-0002 --json
stdout '"links":\[\{"kind":"blocked-by","code":"ABC-0001","title":"Cache the config"\}\]'
stdout '"docs":\[\]'

# unlink removes the link, and a missing link or a bad kind is refused
diskette unlink ABC-0001 blocks ABC-0002
! grep 'links:' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
! diskette unlink ABC-0001 blocks ABC-0002
stderr 'ABC-0001 does not block ABC-0002'
! diskette link ABC-0001 block ABC-0002
stderr 'did you mean blocks\?'

# a local kind stays out of git
diskette doc ABC-0001 progress
exec git check-ignore -q docs/dev/backlog/ABC-0001/ABC-0001-progress-cache-the-config.md

# whoami HANDLE switches who this clone acts as
diskette whoami claude
stdout '^claude \(Claude\)$'
diskette whoami --json
stdout '"source":"set"'
diskette new 'Agent ticket'
grep '^reporter: claude$' docs/dev/backlog/ABC-0003/ABC-0003-ticket-agent-ticket.md

-- seed.md --
---
author: claude
created: 2026-10-28T09:00:00+08:00
---

Use the resolved path as the key.
-- reply.txt --
From stdin
```

- [x] **Step 2: Run it, watch it fail.** `go test ./cmd/diskette/ -run TestScripts/content` → FAIL: `unknown command "comment"`.
- [x] **Step 3: Implement.** Create `internal/cli/comment.go`:

```go
package cli

import (
	"fmt"
	"io"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) commentCmd() *cobra.Command {
	var replyTo string
	c := &cobra.Command{
		Use:   `comment CODE "text"`,
		Short: "Add a comment to a ticket",
		Long:  "Writes the comment as a file in the ticket's comments folder, by the handle diskette whoami prints. Text of - reads the comment from stdin.",
		Args:  args(2, `comment CODE "text" [--reply-to ID]`),
		RunE: func(_ *cobra.Command, argv []string) error {
			text := argv[1]
			if text == "-" {
				data, err := io.ReadAll(a.stdin)
				if err != nil {
					return err
				}
				text = string(data)
			}
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			c, err := s.Comment(argv[0], domain.NewComment{Text: text, ReplyTo: replyTo})
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(c)
			}
			fmt.Fprintf(a.stdout, "%s\t%s\n", c.ID, c.Path)
			return nil
		},
	}
	c.Flags().StringVar(&replyTo, "reply-to", "", "ID of the comment this one answers")
	return c
}
```

Create `internal/cli/link.go`:

```go
package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) linkCmd() *cobra.Command {
	return a.linkCommand("link", "Record that a ticket blocks, relates to or duplicates another", "%s %s %s\n", (*domain.Service).Link)
}

func (a *app) unlinkCmd() *cobra.Command {
	return a.linkCommand("unlink", "Remove a link between two tickets", "removed %s %s %s\n", (*domain.Service).Unlink)
}

// linkCommand builds link and unlink, which take the same arguments and print the first ticket's links with --json.
func (a *app) linkCommand(name, short, done string, do func(*domain.Service, string, string, string) (api.Ticket, error)) *cobra.Command {
	return &cobra.Command{
		Use:   name + " CODE KIND CODE",
		Short: short,
		Long:  "KIND is blocks, relates or duplicates. The link is written on the first ticket only.",
		Args:  args(3, name+" CODE blocks|relates|duplicates CODE"),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			if _, err := do(s, argv[0], argv[1], argv[2]); err != nil {
				return err
			}
			if a.json {
				d, err := s.Show(argv[0])
				if err != nil {
					return err
				}
				return a.printJSON(d.Links)
			}
			fmt.Fprintf(a.stdout, done, argv[0], argv[1], argv[2])
			return nil
		},
	}
}
```

Create `internal/cli/doc.go`:

```go
package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
)

func (a *app) docCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "doc CODE KIND",
		Short: "Add a document such as a spec or plan to a ticket's folder",
		Long:  "Writes <CODE>-<KIND>-<slug>.md beside the ticket file and prints its path, or prints the path of the ticket's existing document of that kind.",
		Args:  args(2, "doc CODE KIND"),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			d, created, err := s.Doc(argv[0], argv[1])
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(struct {
					api.DocFile
					Created bool `json:"created"`
				}{d, created})
			}
			fmt.Fprintln(a.stdout, d.Path)
			return nil
		},
	}
}
```

In `internal/cli/root.go`, add `a.commentCmd(), a.linkCmd(), a.unlinkCmd(), a.docCmd()` to the end of the `AddCommand` call. Replace `internal/cli/show.go` with:

```go
package cli

import (
	"fmt"
	"io"
	"strconv"
	"strings"
	"text/tabwriter"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
)

func (a *app) showCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "show CODE",
		Short: "Print a ticket's fields, links, documents, body and comments",
		Args:  args(1, "show CODE"),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			d, err := s.Show(argv[0])
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(d)
			}
			t := d.Ticket
			points := ""
			if t.Points != nil {
				points = strconv.Itoa(*t.Points)
			}
			w := tabwriter.NewWriter(a.stdout, 0, 0, 2, ' ', 0)
			for _, field := range [][2]string{
				{"code", t.Code}, {"title", t.Title}, {"status", t.Column}, {"type", t.Type}, {"priority", t.Priority},
				{"assignee", t.Assignee}, {"reporter", t.Reporter}, {"labels", strings.Join(t.Labels, ", ")}, {"points", points},
				{"due", t.Due}, {"parent", t.Parent}, {"created", t.Created}, {"updated", t.Updated}, {"resolved", t.Resolved},
				{"path", t.Path}, {"hash", t.Hash},
			} {
				if field[1] != "" {
					fmt.Fprintf(w, "%s\t%s\n", field[0], field[1])
				}
			}
			for _, l := range d.Links {
				fmt.Fprintf(w, "%s\t%s\n", strings.ReplaceAll(l.Kind, "-", " "), strings.TrimSpace(l.Code+" "+l.Title))
			}
			for _, doc := range d.Docs {
				fmt.Fprintf(w, "%s\t%s\n", doc.Kind, doc.Path)
			}
			if err := w.Flush(); err != nil {
				return err
			}
			fmt.Fprintf(a.stdout, "\n%s", t.Body)
			if len(d.Comments) > 0 {
				fmt.Fprint(a.stdout, "\nComments\n")
				writeComments(a.stdout, d.Comments)
			}
			return nil
		},
	}
}

// writeComments prints each comment as "author  created  id" and its text, with replies indented two spaces
// under the comment they answer. A reply to a comment that is not there prints at the top level.
func writeComments(w io.Writer, comments []api.Comment) {
	ids := map[string]bool{}
	for _, c := range comments {
		ids[c.ID] = true
	}
	replies := map[string][]api.Comment{}
	var top []api.Comment
	for _, c := range comments {
		if c.ReplyTo != "" && ids[c.ReplyTo] {
			replies[c.ReplyTo] = append(replies[c.ReplyTo], c)
		} else {
			top = append(top, c)
		}
	}
	var print func(cs []api.Comment, depth int)
	print = func(cs []api.Comment, depth int) {
		pad := strings.Repeat("  ", depth)
		for _, c := range cs {
			fmt.Fprintf(w, "\n%s%s  %s  %s\n", pad, c.Author, c.Created, c.ID)
			for _, line := range strings.Split(strings.TrimRight(c.Body, "\n"), "\n") {
				fmt.Fprintf(w, "%s%s\n", pad, line)
			}
			print(replies[c.ID], depth+1)
		}
	}
	print(top, 0)
}
```

- [x] **Step 4: Run it, watch it pass.** `go test ./cmd/diskette/ -run TestScripts/content` → PASS, then `go test -count=1 ./...` → ok for every package.
- [x] **Step 5: Commit.** `gofmt -l . && go vet ./...`, then commit `feat: add the comment, link, unlink and doc commands`.

### Testing

- [x] **Unit** · `internal/config/config_test.go`: `local.yml` round trip and its `.gitignore` line, `IgnoreKind` appends once, `AddMember` keeps comments and flow style; `internal/store/store_test.go`: links round trip in kind order; `internal/index/index_test.go`: a link shows on both tickets and goes when removed; `internal/domain/domain_test.go`: handle wording, me from local then git, reporter, link and unlink rules, comments with mentions, replies and collisions, documents and local kinds, show detail.
- [x] **Feature** · `cmd/diskette/testdata/content.txtar`: `whoami`, `team list`, `team add`, `comment` (with `--reply-to` and stdin), `link`, `unlink`, `doc`, `show` and `show --json` against the built binary, and `go test -count=1 ./...` green.
- [x] **Verification** · Spec VP-1, VP-2, VP-3 and VP-4: tick only after each Verified when holds (use the `verification` skill).

##### Manual *(covers VP-1, VP-2, VP-3)*

1. Build: `cd /home/user/diskette && go build -o /tmp/diskette ./cmd/diskette`.
2. Make a repo: `rm -rf /tmp/dk && mkdir /tmp/dk && cd /tmp/dk && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace'`.
3. `/tmp/diskette init --key ABC && /tmp/diskette new 'Cache the config' && /tmp/diskette new 'Fix the parser' && printf '# who works here\n' >> .diskette/config.yml && git add -A && git commit -qm init`.
4. `/tmp/diskette comment ABC-0001 'Needs a key'`, then `git status --porcelain -uall`: expect exactly one new file `docs/dev/backlog/ABC-0001/comments/ABC-0001-comment-<time>-ada.md`.
5. Reply to it with the ID printed in step 4: `/tmp/diskette comment ABC-0001 'Agreed' --reply-to <ID>`, then `git status --porcelain -uall`: expect the two comment files and nothing else. Commit them: `git add -A && git commit -qm comments`.
6. `/tmp/diskette link ABC-0001 blocks ABC-0002 && git status --porcelain -uall`: expect only ` M docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md`, and that file has `links: {blocks: [ABC-0002]}`. Commit: `git add -A && git commit -qm link`.
7. `/tmp/diskette doc ABC-0001 spec && git status --porcelain -uall`: expect only `?? docs/dev/backlog/ABC-0001/ABC-0001-spec-cache-the-config.md`. Commit: `git add -A && git commit -qm spec`.
8. `/tmp/diskette show ABC-0001`: expect a row `blocks` with `ABC-0002 Fix the parser`, a row `spec` with the spec's path, and both comments under `Comments` with the reply indented. `/tmp/diskette show ABC-0002 --json`: expect `{"kind":"blocked-by","code":"ABC-0001","title":"Cache the config"}` in `links`.
9. `/tmp/diskette whoami --json`: expect `"source":"git"`. `/tmp/diskette team add claude --agent`, then `grep '# who works here' .diskette/config.yml` still matches. `/tmp/diskette whoami claude && /tmp/diskette whoami --json`: expect `"source":"set"`. `/tmp/diskette new 'Agent ticket' && grep reporter docs/dev/backlog/ABC-0003/*.md`: expect `reporter: claude`. `/tmp/diskette comment ABC-0003 'On it'`: the printed path ends in `-claude.md`, and that file has `author: claude`.
10. Each of these exits 2 (`echo $?`) with `not on the team` and `did you mean`: `/tmp/diskette new X --assignee adaa`, `/tmp/diskette whoami cluade`, `/tmp/diskette comment ABC-0001 'ping @cluade'`.
11. `git add -A && git commit -qm content && /tmp/diskette doc ABC-0001 progress && git status --porcelain -uall`: expect no output; `git check-ignore docs/dev/backlog/ABC-0001/ABC-0001-progress-cache-the-config.md` prints the path. `/tmp/diskette new 'Show a progress bar' && git status --porcelain -uall`: expect ` M .diskette/sequence` and the new ticket file `?? docs/dev/backlog/ABC-0004/ABC-0004-ticket-show-a-progress-bar.md`.
12. Cleanup: `rm -rf /tmp/dk /tmp/diskette`.

## User Testing Guide

*Rehearsed 2026-10-28: driven end to end, 3 steps corrected.*
*Needs you: nothing.*

### Setup

1. Check out the branch: `cd /path/to/diskette && git fetch origin && git checkout chore/DEV-0004-reorder-backlog && git pull`.
2. Build: `go build -o /tmp/diskette ./cmd/diskette`.
3. Make a scratch repo: `rm -rf /tmp/dk && mkdir /tmp/dk && cd /tmp/dk && git init -q && git config user.email you@example.com && git config user.name 'You'`, then `/tmp/diskette init --key ABC`.

### Walkthrough *(covers VP-1, VP-2, VP-3)*

1. `/tmp/diskette whoami`: expect `you (You)`, found from your git email.
2. `/tmp/diskette team add claude --name Claude --agent`, then `/tmp/diskette team list`: expect a table with `you` (KIND blank, since you are a person) and `claude` (KIND `agent`).
3. `/tmp/diskette new 'Cache the config'` and `/tmp/diskette new 'Fix the parser'`. Open `docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md`: expect `reporter: you` in the frontmatter, above the feature template's empty sections.
4. `/tmp/diskette comment ABC-0001 'Needs a cache key, @claude'`: it prints the comment's ID and path. Open the file: expect `author: you`.
5. `/tmp/diskette comment ABC-0001 'Agreed' --reply-to <the ID from step 4>`.
6. `/tmp/diskette link ABC-0001 blocks ABC-0002` and `/tmp/diskette doc ABC-0001 spec`.
7. `/tmp/diskette show ABC-0001`: expect the `blocks` row, the `spec` row, and a `Comments` section with your reply indented under the first comment. `/tmp/diskette show ABC-0002`: expect a `blocked by` row with `ABC-0001 Cache the config`.
8. `/tmp/diskette comment ABC-0001 'ping @cluade'`: expect `error: cluade is not on the team` and `hint: did you mean claude?`, exit code 2.
9. `git add -A && git commit -qm demo`, then `/tmp/diskette doc ABC-0001 progress` (it prints the progress file's path) and `git status --porcelain`: expect no output from `git status`, since the progress file is ignored.

### Cleanup

1. `rm -rf /tmp/dk /tmp/diskette`.
