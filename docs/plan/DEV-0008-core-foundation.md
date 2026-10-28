# Core foundation: Implementation Plan

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes.

**Code:** DEV-0008 · **Date:** 2026-10-27 · **Spec:** [DEV-0008-core-foundation.md](../specs/DEV-0008-core-foundation.md)

**Goal:** Replace the Laravel spike with a Go `diskette` binary that initialises a project and creates, shows, edits, moves, finds, lists and deletes tickets as markdown files, behind a repo-wide lock, with a SQLite index and a generated board file.

**Architecture:** One Go module at the repo root. `internal/store` reads and writes ticket files, `internal/lock` serialises writers, `internal/index` caches the files in `.diskette/state.sqlite` and refreshes from file mtimes and sizes, `internal/domain` is the only API the CLI calls (every mutation: lock, refresh, validate, write, refresh), and `internal/cli` is the cobra command tree. `internal/fail` carries error kinds and exit codes, `internal/api` the JSON shapes.

**Tech stack:** Go 1.26, `github.com/spf13/cobra`, `go.yaml.in/yaml/v3` (the maintained `yaml.v3`; if the module path does not resolve, use `gopkg.in/yaml.v3`, same API), `github.com/gofrs/flock`, `modernc.org/sqlite` v1.61.0, `golang.org/x/term`, `github.com/rogpeppe/go-internal/testscript`.

## Global constraints

- Repo: `/home/user/diskette`, branch `feature/DEV-0008-core-foundation`. Commit as `git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "<subject>"`.
- Commit messages are a Conventional Commits subject line only, with no body and no trailer of any kind.
- Source files, comments, test names, fixtures and commit messages that touch source never mention ticket codes such as DEV-0008, phases, tasks, acceptance criteria, specs, plans or `docs/plan`/`docs/specs`/`docs/dev` paths of this repo's tracker. Fixture codes use the key `ABC`.
- No em dashes or en dashes anywhere, in code, comments, docs or commit messages.
- Tests: happy paths plus a test only where it guards a real invariant. Real temp directories and real SQLite; the filesystem is never mocked.
- Code is `gofmt`-clean and `go vet`-clean before every commit.
- Markdown is never hard-wrapped.
- This repo is tracked with agent-kit's `tracker` CLI: run `tracker build` before any commit that touches `docs/`.

## Code grounding

- Delete: the Laravel app (`app/`, `artisan`, `bootstrap/`, `composer.json`, `composer.lock`, `config/`, `database/`, `package.json`, `phpunit.xml`, `public/`, `resources/`, `routes/`, `storage/`, `tests/`, `vendor/`, `vite.config.js`, `.env.example`, `.npmrc`), `static-build.Dockerfile`, `.dockerignore`, `.github/workflows/spike-static-build.yml`, `.github/workflows/spike-go-build.yml`, `scripts/spike-measure.py`, `go/`.
- Modify: `.gitignore`, `.gitattributes`, `.editorconfig`, `README.md` (build section).
- Create: `go.mod`, `go.sum`, `cmd/diskette/main.go`: the binary.
- Create: `internal/fail/fail.go`: error kinds, exit codes, nearest-match hints.
- Create: `internal/api/api.go`: the JSON shapes for a ticket and an error.
- Create: `internal/config/config.go`: find, load, validate and initialise `.diskette/config.yml`.
- Create: `internal/store/doc.go`, `internal/store/file.go`, `internal/store/ticket.go`: frontmatter parsing and rewriting, atomic writes, hashes, slugs, ticket paths.
- Create: `internal/lock/lock.go`: the `.diskette/lock` file lock.
- Create: `internal/index/index.go`: `state.sqlite`, refresh and queries.
- Create: `internal/domain/service.go`, `validate.go`, `create.go`, `update.go`, `move.go`, `board.go`, `templates/{feature,bug,task,epic}.md`: ticket services.
- Create: `internal/cli/root.go`, `init.go`, `new.go`, `show.go`, `find.go`, `edit.go`, `move.go`, `delete.go`, `list.go`, `table.go`, `board.go`: the commands.
- Create: `.github/workflows/ci.yml`: format, vet, test and build on Linux, macOS and Windows.
- Test: `internal/*/..._test.go` per package, `cmd/diskette/main_test.go` (testscript runner and the parallel-create test), `cmd/diskette/testdata/*.txtar`.

Reuse and confidence:

- Frontmatter reading mirrors the spike's `go/tickets.go` (`(?s)\A---\n(.*?)\n---\n` after CRLF normalisation), extended to `yaml.v3` nodes so a rewrite keeps order, comments and unknown fields. Rejected a struct-based `yaml.Unmarshal` because it drops unknown fields and comments on rewrite.
- Lenient parsing mirrors agent-kit's `parse_frontmatter` in `/home/user/agent-kit/tools/tracker/tracker.py` (split each line at the first colon), because existing tickets carry unquoted titles such as `title: Core: storage, index, ...`.
- The feature and bug body templates are agent-kit's `_ticket_skeleton` in `/home/user/agent-kit/tools/tracker/tracker.py:474-523`, with em dashes replaced and the Jellow-specific example removed.
- SQLite and MCP choices are proven by the spike in `go/` (`modernc.org/sqlite`, WAL mode).
- Index writes run in `BEGIN IMMEDIATE` transactions (`_txlock=immediate`) on a single connection, so concurrent refreshes wait on the busy timeout instead of failing a lock upgrade. Rejected deferred transactions: two refreshers that both read then write fail with `database is locked` immediately.

---

## Phase 1: The Go project replaces Laravel

The repo stops being a Laravel app and becomes a Go module with the error and JSON packages every later task uses, a `diskette` binary that prints its help, and a CI workflow on three operating systems. It ships alone: CI green on the branch proves the swap.

### Task 1: Remove Laravel, start the module, add CI

**Files:**
- Delete: the Laravel and spike files listed in Code grounding.
- Create: `go.mod`, `cmd/diskette/main.go`, `internal/fail/fail.go`, `internal/api/api.go`, `internal/cli/root.go`, `.github/workflows/ci.yml`
- Modify: `.gitignore`, `.gitattributes`, `.editorconfig`, `README.md`
- Test: `internal/fail/fail_test.go`

**Interfaces:**
- Produces: `fail.New(kind fail.Kind, message, hint string) *fail.Error`, `fail.As(err error) *fail.Error`, `fail.ExitCode(err error) int`, `fail.Suggest(value string, options []string) string`; kinds `fail.Validation`, `fail.NotFound`, `fail.Conflict`, `fail.LockBusy`, `fail.Stale`, `fail.Internal`.
- Produces: `api.Ticket`, `api.Error`, `api.ErrorEnvelope`.
- Produces: `cli.Execute(args []string, stdin io.Reader, stdout, stderr io.Writer) int`.

- [x] **Step 1: Remove the Laravel app and the spike build**

```bash
cd /home/user/diskette
git rm -r -q app artisan bootstrap composer.json composer.lock config database package.json phpunit.xml public resources routes storage tests vite.config.js .env.example .npmrc static-build.Dockerfile .dockerignore .github/workflows/spike-static-build.yml .github/workflows/spike-go-build.yml scripts/spike-measure.py go
rm -rf vendor node_modules .env dist
```

- [x] **Step 2: Rewrite the repo dotfiles.** `.gitignore`:

```
.DS_Store
Thumbs.db
*.log
.env
/.idea
/.vscode
/.zed
/.cursor/
/.codex
/dist
```

`.gitattributes`:

```
* text=auto eol=lf
```

`.editorconfig`:

```
root = true

[*]
charset = utf-8
end_of_line = lf
indent_size = 4
indent_style = space
insert_final_newline = true
trim_trailing_whitespace = true

[*.go]
indent_style = tab

[*.md]
trim_trailing_whitespace = false

[*.{yml,yaml}]
indent_size = 2
```

- [x] **Step 3: Start the module**

```bash
cd /home/user/diskette
go mod init github.com/lioneil/diskette
go mod edit -go=1.26.0
go get github.com/spf13/cobra@latest
```

- [x] **Step 4: Write the failing test** in `internal/fail/fail_test.go`

```go
package fail

import (
	"errors"
	"testing"
)

func TestExitCodes(t *testing.T) {
	cases := map[Kind]int{Validation: 2, NotFound: 2, Conflict: 3, LockBusy: 4, Stale: 1, Internal: 1}
	for kind, want := range cases {
		if got := ExitCode(New(kind, "x", "")); got != want {
			t.Errorf("%s: got %d, want %d", kind, got, want)
		}
	}
	if got := ExitCode(errors.New("disk full")); got != 1 {
		t.Errorf("plain error: got %d, want 1", got)
	}
}

func TestSuggestNearest(t *testing.T) {
	options := []string{"Highest", "High", "Medium", "Low", "Lowest"}
	if got := Suggest("Hihg", options); got != "did you mean High?" {
		t.Errorf("got %q", got)
	}
	if got := Suggest("medium", options); got != "did you mean Medium?" {
		t.Errorf("got %q", got)
	}
	if got := Suggest("Catastrophic", options); got != "" {
		t.Errorf("got %q, want no suggestion", got)
	}
}
```

- [x] **Step 5: Run it, watch it fail:** `go test ./internal/fail/` FAILS to compile with `undefined: Kind`.
- [x] **Step 6: Write `internal/fail/fail.go`**

```go
// Package fail carries the error kinds that every interface maps to exit codes.
package fail

import (
	"errors"
	"strings"
)

type Kind string

const (
	Validation Kind = "validation"
	NotFound   Kind = "not_found"
	Conflict   Kind = "conflict"
	LockBusy   Kind = "lock_busy"
	Stale      Kind = "stale"
	Internal   Kind = "internal"
)

// Error is an error a user can act on: a kind, a message and an optional hint.
type Error struct {
	Kind    Kind
	Message string
	Hint    string
}

func (e *Error) Error() string { return e.Message }

func New(kind Kind, message, hint string) *Error {
	return &Error{Kind: kind, Message: message, Hint: hint}
}

// As returns err as an *Error, treating any other error as Internal.
func As(err error) *Error {
	var e *Error
	if errors.As(err, &e) {
		return e
	}
	return &Error{Kind: Internal, Message: err.Error()}
}

// ExitCode is the process exit code for err.
func ExitCode(err error) int {
	switch As(err).Kind {
	case Validation, NotFound:
		return 2
	case Conflict:
		return 3
	case LockBusy:
		return 4
	}
	return 1
}

// Suggest returns "did you mean X?" for the option nearest to value, or "" when none is within three edits.
func Suggest(value string, options []string) string {
	best, bestDistance := "", 4
	for _, option := range options {
		if d := distance(strings.ToLower(value), strings.ToLower(option)); d < bestDistance {
			best, bestDistance = option, d
		}
	}
	if best == "" {
		return ""
	}
	return "did you mean " + best + "?"
}

// distance is the Levenshtein edit distance between a and b.
func distance(a, b string) int {
	ra, rb := []rune(a), []rune(b)
	prev := make([]int, len(rb)+1)
	for j := range prev {
		prev[j] = j
	}
	for i := 1; i <= len(ra); i++ {
		cur := make([]int, len(rb)+1)
		cur[0] = i
		for j := 1; j <= len(rb); j++ {
			cost := 1
			if ra[i-1] == rb[j-1] {
				cost = 0
			}
			cur[j] = min(prev[j]+1, cur[j-1]+1, prev[j-1]+cost)
		}
		prev = cur
	}
	return prev[len(rb)]
}
```

- [x] **Step 7: Run it, watch it pass:** `go test ./internal/fail/` PASSES.
- [x] **Step 8: Write `internal/api/api.go`**

```go
// Package api holds the JSON shapes the CLI, the MCP server and the HTTP API all return.
package api

// Ticket is one ticket. Path is relative to the project folder, with / separators.
type Ticket struct {
	Code     string   `json:"code"`
	Column   string   `json:"column"`
	Title    string   `json:"title"`
	Type     string   `json:"type"`
	Priority string   `json:"priority"`
	Assignee string   `json:"assignee,omitempty"`
	Reporter string   `json:"reporter,omitempty"`
	Labels   []string `json:"labels"`
	Points   *int     `json:"points,omitempty"`
	Due      string   `json:"due,omitempty"`
	Parent   string   `json:"parent,omitempty"`
	Order    *int     `json:"order,omitempty"`
	Created  string   `json:"created,omitempty"`
	Updated  string   `json:"updated,omitempty"`
	Resolved string   `json:"resolved,omitempty"`
	Path     string   `json:"path"`
	Hash     string   `json:"hash"`
	Body     string   `json:"body,omitempty"`
}

type Error struct {
	Code    string `json:"code"`
	Message string `json:"message"`
	Hint    string `json:"hint,omitempty"`
}

type ErrorEnvelope struct {
	Error Error `json:"error"`
}
```

- [x] **Step 9: Write `internal/cli/root.go`** (later tasks add commands to `root.AddCommand`)

```go
// Package cli is the diskette command line.
package cli

import (
	"encoding/json"
	"fmt"
	"io"
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
)

type app struct {
	json   bool
	stdin  io.Reader
	stdout io.Writer
	stderr io.Writer
}

// Execute runs the command line and returns the process exit code.
func Execute(args []string, stdin io.Reader, stdout, stderr io.Writer) int {
	a := &app{stdin: stdin, stdout: stdout, stderr: stderr}
	root := &cobra.Command{
		Use:           "diskette",
		Short:         "A local-first issue tracker that keeps tickets as markdown files",
		SilenceErrors: true,
		SilenceUsage:  true,
	}
	root.PersistentFlags().BoolVar(&a.json, "json", false, "print JSON")
	root.SetFlagErrorFunc(func(c *cobra.Command, err error) error {
		return fail.New(fail.Validation, err.Error(), "run diskette "+c.Name()+" --help")
	})
	root.SetArgs(args)
	root.SetIn(stdin)
	root.SetOut(stdout)
	root.SetErr(stderr)
	if err := root.Execute(); err != nil {
		if strings.HasPrefix(err.Error(), "unknown command") {
			err = fail.New(fail.Validation, err.Error(), "run diskette --help")
		}
		return a.report(err)
	}
	return 0
}

// report prints err (as the error shape with --json) and returns its exit code.
func (a *app) report(err error) int {
	f := fail.As(err)
	if a.json {
		_ = json.NewEncoder(a.stdout).Encode(api.ErrorEnvelope{Error: api.Error{Code: string(f.Kind), Message: f.Message, Hint: f.Hint}})
	} else {
		fmt.Fprintln(a.stderr, "error: "+f.Message)
		if f.Hint != "" {
			fmt.Fprintln(a.stderr, "hint: "+f.Hint)
		}
	}
	return fail.ExitCode(f)
}

// printJSON writes v as one line of JSON.
func (a *app) printJSON(v any) error {
	return json.NewEncoder(a.stdout).Encode(v)
}

// args checks the number of positional arguments and reports a mismatch as a validation error.
func args(n int, usage string) cobra.PositionalArgs {
	return func(_ *cobra.Command, got []string) error {
		if len(got) != n {
			return fail.New(fail.Validation, fmt.Sprintf("expected %d argument(s), got %d", n, len(got)), "usage: diskette "+usage)
		}
		return nil
	}
}
```

`printJSON` and `args` are unused until Task 7; if `go vet` flags them, keep them anyway (vet does not report unused unexported functions; `staticcheck` would, and is not run).

- [x] **Step 10: Write `cmd/diskette/main.go`**

```go
package main

import (
	"os"

	"github.com/lioneil/diskette/internal/cli"
)

func main() {
	os.Exit(cli.Execute(os.Args[1:], os.Stdin, os.Stdout, os.Stderr))
}
```

- [x] **Step 11: Write `.github/workflows/ci.yml`**

```yaml
name: ci

on:
  push:
  pull_request:

permissions:
  contents: read

jobs:
  test:
    strategy:
      fail-fast: false
      matrix:
        os: [ubuntu-latest, macos-14, windows-latest]
    runs-on: ${{ matrix.os }}
    timeout-minutes: 15
    defaults:
      run:
        shell: bash
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-go@v5
        with:
          go-version-file: go.mod

      - name: Format
        if: runner.os == 'Linux'
        run: test -z "$(gofmt -l .)"

      - name: Vet
        run: go vet ./...

      - name: Test
        run: go test ./...

      - name: Build
        run: go build -o dist/ ./cmd/diskette
```

- [x] **Step 12: Point the README at the new build.** In `README.md`, replace the Building code block with:

```bash
go test ./...
go build -o dist/ ./cmd/diskette
```

- [x] **Step 13: Check it all:** `go mod tidy && gofmt -l . && go vet ./... && go test ./... && go build -o dist/ ./cmd/diskette && ./dist/diskette --help` prints nothing from `gofmt`, passes, and prints the help with the `--json` flag. `git ls-files | grep -E '\.php$|composer\.(json|lock)$'` prints nothing.
- [x] **Step 14: Commit:** `git add -A && git commit -m "build: replace the Laravel app with the Go module"`.

### Testing

- [x] **Unit** · `internal/fail/fail_test.go`: each kind's exit code (validation and not_found 2, conflict 3, lock_busy 4, stale and internal 1, a plain error 1); `Suggest("Hihg")` is `did you mean High?`, `Suggest("medium")` is `did you mean Medium?`, `Suggest("Catastrophic")` is empty.
- [x] **Feature** · N/A: no command exists yet beyond `--help`; Phase 2 adds the first ones with end-to-end scripts.
- [ ] **Verification** · Spec VP-1 (the Go project replaces Laravel): tick only after the `ci` workflow is green on the branch head on `ubuntu-latest`, `macos-14` and `windows-latest` (checked once the branch is pushed at the end of Phase 3, since CI runs on push).

##### Manual *(covers VP-1)*
1. `cd /home/user/diskette`
2. `git ls-files | grep -E '\.php$|composer\.(json|lock)$'` and expect no output.
3. `go build -o dist/ ./cmd/diskette && ./dist/diskette --help` and expect the usage text with a `--json` flag.
4. After the branch is pushed, open https://github.com/lioneil/diskette/actions/workflows/ci.yml and expect the latest run on `feature/DEV-0008-core-foundation` to be green on all three operating systems.
5. Cleanup: `rm -rf dist`.

---

## Phase 2: Create and read tickets

`diskette init`, `new`, `show` and `find` work end to end on top of config, store, lock, index and the domain service. It ships alone: a project can be initialised and filled with tickets, and twenty parallel creates mint twenty distinct codes.

### Task 2: Project config

**Files:**
- Create: `internal/config/config.go`
- Test: `internal/config/config_test.go`

**Interfaces:**
- Consumes: `fail.New(kind fail.Kind, message, hint string) *fail.Error`, `fail.Validation`, `fail.Internal`.
- Produces: `config.Config` with fields `Project{Key, Name}`, `Root string`, `Workflow{Columns, Resolved, Hidden []string}`, `Types []string`, `LocalKinds []string`, `Roster []config.Member{Handle, Name, Email, Kind}`, `Dir string`.
- Produces: `config.Init(dir, key, name string) (*config.Config, error)`, `config.Find(dir string) (*config.Config, error)`, `config.Load(dir string) (*config.Config, error)`, `(*Config).Validate() error`, `(*Config).StateDir() string`, `(*Config).TicketsDir() string`, `HasColumn`, `IsResolved`, `IsHidden`, `HasType(name string) bool`, `Handles() []string`, `ColumnIndex(name string) int`.

- [x] **Step 1: Add the YAML module:** `go get go.yaml.in/yaml/v3@latest` (if it does not resolve, `go get gopkg.in/yaml.v3@latest` and use that import path in every file of this plan).
- [x] **Step 2: Write the failing test** in `internal/config/config_test.go`

```go
package config

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"testing"

	"github.com/lioneil/diskette/internal/fail"
)

func TestInitWritesTheProject(t *testing.T) {
	dir := t.TempDir()
	git := func(args ...string) {
		cmd := exec.Command("git", args...)
		cmd.Dir = dir
		if out, err := cmd.CombinedOutput(); err != nil {
			t.Fatalf("git %v: %v\n%s", args, err, out)
		}
	}
	git("init", "-q")
	git("config", "user.email", "Ada.Lovelace@example.com")
	git("config", "user.name", "Ada Lovelace")

	cfg, err := Init(dir, "ABC", "")
	if err != nil {
		t.Fatal(err)
	}
	for _, path := range []string{".diskette/config.yml", ".diskette/sequence", ".diskette/.gitignore", "docs/dev/backlog/.gitkeep", "docs/dev/archived/.gitkeep"} {
		if _, err := os.Stat(filepath.Join(dir, path)); err != nil {
			t.Errorf("missing %s", path)
		}
	}
	if cfg.Project.Name != filepath.Base(dir) {
		t.Errorf("name %q", cfg.Project.Name)
	}
	if len(cfg.Roster) != 1 || cfg.Roster[0].Handle != "ada-lovelace" || cfg.Roster[0].Name != "Ada Lovelace" {
		t.Errorf("roster %+v", cfg.Roster)
	}

	sub := filepath.Join(dir, "docs", "dev")
	found, err := Find(sub)
	if err != nil {
		t.Fatal(err)
	}
	if found.Dir != dir || found.Project.Key != "ABC" || !found.IsResolved("done") || !found.IsHidden("archived") {
		t.Errorf("found %+v", found)
	}

	if _, err := Init(dir, "ABC", ""); fail.As(err).Kind != fail.Validation {
		t.Errorf("second init: %v", err)
	}
}

func TestValidateRejectsReservedColumns(t *testing.T) {
	cfg := &Config{Project: Project{Key: "ABC"}, Root: "docs/dev", Workflow: Workflow{Columns: []string{"backlog", "sprints", "archived"}}}
	var e *fail.Error
	if err := cfg.Validate(); !errors.As(err, &e) || e.Kind != fail.Validation {
		t.Errorf("got %v", err)
	}
}

func TestFindOutsideAProject(t *testing.T) {
	if _, err := Find(t.TempDir()); err == nil || fail.As(err).Message != "not a diskette project (run diskette init)" {
		t.Errorf("got %v", err)
	}
}
```

- [x] **Step 3: Run it, watch it fail:** `go test ./internal/config/` FAILS to compile with `undefined: Init`.
- [x] **Step 4: Write `internal/config/config.go`**

```go
// Package config loads and creates a project's .diskette/config.yml.
package config

import (
	"bytes"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"slices"
	"strings"

	"go.yaml.in/yaml/v3"

	"github.com/lioneil/diskette/internal/fail"
)

// File is the config path relative to the project folder.
const File = ".diskette/config.yml"

type Project struct {
	Key  string `yaml:"key"`
	Name string `yaml:"name"`
}

type Workflow struct {
	Columns  []string `yaml:"columns"`
	Resolved []string `yaml:"resolved"`
	Hidden   []string `yaml:"hidden"`
}

type Member struct {
	Handle string `yaml:"handle"`
	Name   string `yaml:"name"`
	Email  string `yaml:"email,omitempty"`
	Kind   string `yaml:"kind,omitempty"`
}

type Config struct {
	Project    Project  `yaml:"project"`
	Root       string   `yaml:"root"`
	Workflow   Workflow `yaml:"workflow"`
	Types      []string `yaml:"types"`
	LocalKinds []string `yaml:"local_kinds"`
	Roster     []Member `yaml:"roster"`

	// Dir is the project folder, the one holding .diskette/.
	Dir string `yaml:"-"`
}

var (
	keyPattern    = regexp.MustCompile(`^[A-Z][A-Z0-9]{1,9}$`)
	handlePattern = regexp.MustCompile(`^[a-z0-9][a-z0-9-]*$`)
	nonHandle     = regexp.MustCompile(`[^a-z0-9-]+`)
	reserved      = []string{"sprints", "releases"}
)

func (c *Config) StateDir() string           { return filepath.Join(c.Dir, ".diskette") }
func (c *Config) TicketsDir() string         { return filepath.Join(c.Dir, filepath.FromSlash(c.Root)) }
func (c *Config) HasColumn(name string) bool  { return slices.Contains(c.Workflow.Columns, name) }
func (c *Config) IsResolved(name string) bool { return slices.Contains(c.Workflow.Resolved, name) }
func (c *Config) IsHidden(name string) bool   { return slices.Contains(c.Workflow.Hidden, name) }
func (c *Config) HasType(name string) bool    { return slices.Contains(c.Types, name) }

func (c *Config) Handles() []string {
	handles := make([]string, len(c.Roster))
	for i, m := range c.Roster {
		handles[i] = m.Handle
	}
	return handles
}

// ColumnIndex is the column's position in the workflow, or the number of columns when it is not one.
func (c *Config) ColumnIndex(name string) int {
	if i := slices.Index(c.Workflow.Columns, name); i >= 0 {
		return i
	}
	return len(c.Workflow.Columns)
}

// Find loads the config of the project that contains dir, walking up to the filesystem root.
func Find(dir string) (*Config, error) {
	dir, err := filepath.Abs(dir)
	if err != nil {
		return nil, err
	}
	for {
		if _, err := os.Stat(filepath.Join(dir, File)); err == nil {
			return Load(dir)
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			return nil, fail.New(fail.Internal, "not a diskette project (run diskette init)", "")
		}
		dir = parent
	}
}

// Load reads and validates the config of the project in dir.
func Load(dir string) (*Config, error) {
	data, err := os.ReadFile(filepath.Join(dir, File))
	if err != nil {
		return nil, err
	}
	var c Config
	if err := yaml.Unmarshal(data, &c); err != nil {
		return nil, fail.New(fail.Validation, "config.yml: "+err.Error(), "")
	}
	c.Dir = dir
	return &c, c.Validate()
}

func (c *Config) Validate() error {
	bad := func(field, message string) error {
		return fail.New(fail.Validation, fmt.Sprintf("config.yml %s: %s", field, message), "")
	}
	if !keyPattern.MatchString(c.Project.Key) {
		return bad("project.key", "must be 2 to 10 capital letters or digits, starting with a letter")
	}
	if c.Root == "" {
		return bad("root", "is empty")
	}
	if len(c.Workflow.Columns) == 0 {
		return bad("workflow.columns", "is empty")
	}
	for _, column := range c.Workflow.Columns {
		if slices.Contains(reserved, column) {
			return bad("workflow.columns", column+" is a reserved name")
		}
	}
	for _, column := range append(slices.Clone(c.Workflow.Resolved), c.Workflow.Hidden...) {
		if !c.HasColumn(column) {
			return bad("workflow", column+" is not a column")
		}
	}
	if !c.HasColumn("archived") {
		return bad("workflow.columns", "must include archived")
	}
	seen := map[string]bool{}
	for _, m := range c.Roster {
		if !handlePattern.MatchString(m.Handle) {
			return bad("roster", m.Handle+" is not a valid handle")
		}
		if seen[m.Handle] {
			return bad("roster", m.Handle+" appears twice")
		}
		seen[m.Handle] = true
	}
	return nil
}

// Init makes dir a project: the config, the code sequence, the state .gitignore and one folder per column.
func Init(dir, key, name string) (*Config, error) {
	if !keyPattern.MatchString(key) {
		return nil, fail.New(fail.Validation, fmt.Sprintf("invalid key %q", key), "use 2 to 10 capital letters or digits, starting with a letter, such as DEV")
	}
	if _, err := os.Stat(filepath.Join(dir, File)); err == nil {
		return nil, fail.New(fail.Validation, "this folder is already a diskette project", "")
	}
	if name == "" {
		name = filepath.Base(dir)
	}
	c := &Config{
		Project: Project{Key: key, Name: name},
		Root:    "docs/dev",
		Workflow: Workflow{
			Columns:  []string{"backlog", "todo", "in-progress", "review", "done", "archived"},
			Resolved: []string{"done", "archived"},
			Hidden:   []string{"archived"},
		},
		Types:      []string{"feature", "task", "bug", "epic"},
		LocalKinds: []string{"progress"},
		Roster:     gitUser(dir),
		Dir:        dir,
	}
	data, err := yaml.Marshal(c)
	if err != nil {
		return nil, err
	}
	if err := os.MkdirAll(c.StateDir(), 0o755); err != nil {
		return nil, err
	}
	files := map[string]string{"config.yml": string(data), "sequence": "0\n", ".gitignore": "lock\n*.sqlite*\n"}
	for file, content := range files {
		if err := os.WriteFile(filepath.Join(c.StateDir(), file), []byte(content), 0o644); err != nil {
			return nil, err
		}
	}
	for _, column := range c.Workflow.Columns {
		columnDir := filepath.Join(c.TicketsDir(), column)
		if err := os.MkdirAll(columnDir, 0o755); err != nil {
			return nil, err
		}
		if err := os.WriteFile(filepath.Join(columnDir, ".gitkeep"), nil, 0o644); err != nil {
			return nil, err
		}
	}
	return c, nil
}

// gitUser is the roster entry for the git user configured in dir, or an empty roster.
func gitUser(dir string) []Member {
	email := gitConfig(dir, "user.email")
	local, _, _ := strings.Cut(email, "@")
	handle := strings.Trim(nonHandle.ReplaceAllString(strings.ToLower(local), "-"), "-")
	if handle == "" {
		return []Member{}
	}
	name := gitConfig(dir, "user.name")
	if name == "" {
		name = handle
	}
	return []Member{{Handle: handle, Name: name, Email: email}}
}

func gitConfig(dir, key string) string {
	cmd := exec.Command("git", "config", key)
	cmd.Dir = dir
	out, err := cmd.Output()
	if err != nil {
		return ""
	}
	return string(bytes.TrimSpace(out))
}
```

- [x] **Step 5: Run it, watch it pass:** `go test ./internal/config/` PASSES.
- [x] **Step 6: Commit:** `gofmt -l . && go vet ./... && git add -A && git commit -m "feat: initialise and load a project config"`.

### Task 3: Ticket file store

**Files:**
- Create: `internal/store/doc.go`, `internal/store/file.go`, `internal/store/ticket.go`
- Test: `internal/store/store_test.go`

**Interfaces:**
- Consumes: `fail.New(kind fail.Kind, message, hint string) *fail.Error`, `fail.Conflict`; `api.Ticket` (fields `Code, Column, Title, Type, Priority, Assignee, Reporter string; Labels []string; Points *int; Due, Parent string; Order *int; Created, Updated, Resolved, Path, Hash, Body string`).
- Produces: `store.Parse(data []byte) (*store.Doc, error)`, `store.NewDoc(body string) *store.Doc`, `store.HashBytes(data []byte) string`, `store.ErrNoFrontmatter`.
- Produces: `(*Doc).Get(key string) string`, `GetInt(key string) *int`, `GetList(key string) []string`, `Set(key, value string)`, `SetInt(key string, n int)`, `SetTime(key, value string)`, `SetList(key string, values []string)`, `Delete(key string)`, `Bytes() ([]byte, error)`; fields `Hash`, `Body`, `Lenient`.
- Produces: `store.Read(path string) (*store.Doc, error)`, `store.Write(path string, data []byte, expectedHash string) (string, error)`, `store.Rename(from, to string) error`.
- Produces: `store.Ticket{Code, Column, Path string; Doc *store.Doc}`, `store.LoadTicket(path string) (*store.Ticket, error)`, `(*Ticket).API(projectDir string) api.Ticket`, `store.FileName(code, slug string) string`, `store.Slug(title string) string`, `store.CodeLess(a, b string) bool`.

- [x] **Step 1: Write the failing test** in `internal/store/store_test.go`

```go
package store

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"go.yaml.in/yaml/v3"

	"github.com/lioneil/diskette/internal/fail"
)

func TestRewriteKeepsOrderCommentsAndUnknownFields(t *testing.T) {
	input := "---\ntitle: Cache the config\n# sizing from the old tracker\nsize: M\npriority: High # bumped after the outage\n---\n\nBody.\n"
	d, err := Parse([]byte(input))
	if err != nil {
		t.Fatal(err)
	}
	d.Set("priority", "Low")
	d.SetList("labels", []string{"perf", "cache"})
	out, err := d.Bytes()
	if err != nil {
		t.Fatal(err)
	}
	want := "---\ntitle: Cache the config\n# sizing from the old tracker\nsize: M\npriority: Low # bumped after the outage\nlabels: [perf, cache]\n---\n\nBody.\n"
	if string(out) != want {
		t.Errorf("got:\n%s\nwant:\n%s", out, want)
	}
}

func TestLenientTitleReadsAndIsRewrittenAsValidYAML(t *testing.T) {
	d, err := Parse([]byte("---\ntitle: Fix: the parser\npriority: High\nsize: M\n---\n\nBody.\n"))
	if err != nil {
		t.Fatal(err)
	}
	if !d.Lenient || d.Get("title") != "Fix: the parser" || d.Get("size") != "M" {
		t.Fatalf("lenient=%v title=%q size=%q", d.Lenient, d.Get("title"), d.Get("size"))
	}
	out, err := d.Bytes()
	if err != nil {
		t.Fatal(err)
	}
	again, err := Parse(out)
	if err != nil {
		t.Fatal(err)
	}
	if again.Lenient || again.Get("title") != "Fix: the parser" {
		t.Errorf("rewrite is not valid YAML:\n%s", out)
	}
	var check map[string]any
	front := strings.Split(string(out), "---\n")[1]
	if err := yaml.Unmarshal([]byte(front), &check); err != nil {
		t.Errorf("frontmatter does not parse: %v", err)
	}
}

func TestWindowsLineEndings(t *testing.T) {
	d, err := Parse([]byte("---\r\ntitle: Cache the config\r\npriority: High\r\n---\r\n\r\nBody.\r\n"))
	if err != nil {
		t.Fatal(err)
	}
	if d.Get("title") != "Cache the config" || d.Get("priority") != "High" || d.Body != "\nBody.\n" {
		t.Errorf("title=%q priority=%q body=%q", d.Get("title"), d.Get("priority"), d.Body)
	}
}

func TestWriteRefusesAStaleHash(t *testing.T) {
	path := filepath.Join(t.TempDir(), "ABC-0001-ticket-x.md")
	first, err := Write(path, []byte("one\n"), "")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := Write(path, []byte("two\n"), "not-the-hash"); fail.As(err).Kind != fail.Conflict {
		t.Fatalf("stale hash: %v", err)
	}
	if _, err := Write(path, []byte("two\n"), first); err != nil {
		t.Fatal(err)
	}
	if data, _ := os.ReadFile(path); string(data) != "two\n" {
		t.Errorf("file holds %q", data)
	}
}

func TestSlug(t *testing.T) {
	cases := map[string]string{
		"Cache the config":     "cache-the-config",
		"Core: storage, index": "core-storage-index",
		"  !!!  ":              "untitled",
		"Core foundation: Go layout, file store, lock, index and ticket CRUD": "core-foundation-go-layout-file-store-lock-index-and-ticket",
	}
	for title, want := range cases {
		if got := Slug(title); got != want {
			t.Errorf("Slug(%q) = %q, want %q", title, got, want)
		}
	}
}

func TestCodeLessComparesNumbers(t *testing.T) {
	if !CodeLess("ABC-9999", "ABC-10000") || CodeLess("ABC-0002", "ABC-0001") {
		t.Error("codes must sort by number")
	}
}

func TestLoadTicketAndAPI(t *testing.T) {
	project := t.TempDir()
	path := filepath.Join(project, "docs", "dev", "todo", "ABC-0001", "ABC-0001-ticket-cache-the-config.md")
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte("---\ntitle: Cache the config\npriority: High\nlabels: [perf]\npoints: 3\n---\n\nBody.\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	ticket, err := LoadTicket(path)
	if err != nil {
		t.Fatal(err)
	}
	a := ticket.API(project)
	if a.Code != "ABC-0001" || a.Column != "todo" || a.Title != "Cache the config" || a.Path != "docs/dev/todo/ABC-0001/ABC-0001-ticket-cache-the-config.md" || len(a.Labels) != 1 || *a.Points != 3 || a.Body != "Body.\n" || len(a.Hash) != 64 {
		t.Errorf("got %+v", a)
	}
}
```

- [x] **Step 2: Run it, watch it fail:** `go test ./internal/store/` FAILS to compile with `undefined: Parse`.
- [x] **Step 3: Write `internal/store/doc.go`**

```go
// Package store reads and writes ticket files. It knows nothing about the index or the lock.
package store

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"slices"
	"strconv"
	"strings"

	"go.yaml.in/yaml/v3"
)

// Doc is a markdown file with YAML frontmatter.
type Doc struct {
	Hash    string // sha256 of the bytes the doc was read from; empty for a new doc
	Body    string // everything after the closing ---, as written
	Lenient bool   // the frontmatter was not valid YAML and was read line by line
	fields  *yaml.Node
}

var ErrNoFrontmatter = errors.New("no frontmatter block")

func NewDoc(body string) *Doc {
	return &Doc{Body: body, fields: &yaml.Node{Kind: yaml.MappingNode}}
}

func HashBytes(data []byte) string {
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:])
}

// Parse reads a doc from a file's bytes. Frontmatter that is not valid YAML is read line by line,
// taking everything after a key's first colon as its value, so titles such as "Fix: the parser" still read.
func Parse(data []byte) (*Doc, error) {
	text := strings.ReplaceAll(string(data), "\r\n", "\n")
	rest, ok := strings.CutPrefix(text, "---\n")
	if !ok {
		return nil, ErrNoFrontmatter
	}
	var front, body string
	switch {
	case strings.HasPrefix(rest, "---\n"):
		body = rest[len("---\n"):]
	case rest == "---":
	default:
		i := strings.Index(rest, "\n---\n")
		switch {
		case i >= 0:
			front, body = rest[:i], rest[i+len("\n---\n"):]
		case strings.HasSuffix(rest, "\n---"):
			front = strings.TrimSuffix(rest, "\n---")
		default:
			return nil, ErrNoFrontmatter
		}
	}

	d := NewDoc(body)
	d.Hash = HashBytes(data)
	var root yaml.Node
	err := yaml.Unmarshal([]byte(front), &root)
	switch {
	case err == nil && root.Kind == 0:
		return d, nil
	case err == nil && len(root.Content) == 1 && root.Content[0].Kind == yaml.MappingNode:
		d.fields = root.Content[0]
		return d, nil
	}
	d.Lenient = true
	for _, line := range strings.Split(front, "\n") {
		key, value, ok := strings.Cut(line, ":")
		key, value = strings.TrimSpace(key), strings.TrimSpace(value)
		if ok && key != "" && value != "" && !strings.HasPrefix(key, "#") {
			d.put(key, &yaml.Node{Kind: yaml.ScalarNode, Value: value})
		}
	}
	return d, nil
}

func (d *Doc) find(key string) int {
	for i := 0; i+1 < len(d.fields.Content); i += 2 {
		if d.fields.Content[i].Value == key {
			return i
		}
	}
	return -1
}

// Get returns a scalar field's value, or "" when the field is missing, null or not a scalar.
func (d *Doc) Get(key string) string {
	i := d.find(key)
	if i < 0 {
		return ""
	}
	value := d.fields.Content[i+1]
	if value.Kind != yaml.ScalarNode || value.Tag == "!!null" {
		return ""
	}
	return value.Value
}

// GetInt returns an integer field, or nil when it is missing or not a number.
func (d *Doc) GetInt(key string) *int {
	n, err := strconv.Atoi(d.Get(key))
	if err != nil {
		return nil
	}
	return &n
}

// GetList returns a sequence field's values. A scalar such as "[a, b]" from a lenient read is split on commas.
func (d *Doc) GetList(key string) []string {
	out := []string{}
	i := d.find(key)
	if i < 0 {
		return out
	}
	value := d.fields.Content[i+1]
	switch value.Kind {
	case yaml.SequenceNode:
		for _, item := range value.Content {
			if item.Kind == yaml.ScalarNode && item.Value != "" {
				out = append(out, item.Value)
			}
		}
	case yaml.ScalarNode:
		for _, part := range strings.Split(strings.Trim(value.Value, "[] "), ",") {
			if part = strings.TrimSpace(part); part != "" {
				out = append(out, part)
			}
		}
	}
	return out
}

// Set writes a string field, appending it when missing. An empty value removes the field.
func (d *Doc) Set(key, value string) { d.setScalar(key, value, "!!str") }

func (d *Doc) SetInt(key string, n int) { d.setScalar(key, strconv.Itoa(n), "!!int") }

// SetTime writes a date or RFC 3339 timestamp, unquoted. An empty value removes the field.
func (d *Doc) SetTime(key, value string) { d.setScalar(key, value, "!!timestamp") }

// SetList writes a flow sequence such as [perf, cache]. An empty list removes the field.
func (d *Doc) SetList(key string, values []string) {
	if len(values) == 0 {
		d.Delete(key)
		return
	}
	seq := &yaml.Node{Kind: yaml.SequenceNode, Style: yaml.FlowStyle}
	for _, v := range values {
		seq.Content = append(seq.Content, &yaml.Node{Kind: yaml.ScalarNode, Tag: "!!str", Value: v})
	}
	d.put(key, seq)
}

func (d *Doc) Delete(key string) {
	if i := d.find(key); i >= 0 {
		d.fields.Content = slices.Delete(d.fields.Content, i, i+2)
	}
}

func (d *Doc) setScalar(key, value, tag string) {
	if value == "" {
		d.Delete(key)
		return
	}
	d.put(key, &yaml.Node{Kind: yaml.ScalarNode, Tag: tag, Value: value})
}

// put replaces a field's value, keeping its line comment, or appends the field.
func (d *Doc) put(key string, value *yaml.Node) {
	if i := d.find(key); i >= 0 {
		value.LineComment = d.fields.Content[i+1].LineComment
		d.fields.Content[i+1] = value
		return
	}
	d.fields.Content = append(d.fields.Content, &yaml.Node{Kind: yaml.ScalarNode, Value: key}, value)
}

// Bytes renders the file: the frontmatter between --- lines, then the body.
func (d *Doc) Bytes() ([]byte, error) {
	var buf bytes.Buffer
	buf.WriteString("---\n")
	if len(d.fields.Content) > 0 {
		enc := yaml.NewEncoder(&buf)
		enc.SetIndent(2)
		if err := enc.Encode(d.fields); err != nil {
			return nil, err
		}
		if err := enc.Close(); err != nil {
			return nil, err
		}
	}
	buf.WriteString("---\n")
	buf.WriteString(d.Body)
	return buf.Bytes(), nil
}
```

- [x] **Step 4: Write `internal/store/file.go`**

```go
package store

import (
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"time"

	"github.com/lioneil/diskette/internal/fail"
)

// Read parses the file at path.
func Read(path string) (*Doc, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	d, err := Parse(data)
	if err != nil {
		return nil, fmt.Errorf("%s: %w", path, err)
	}
	return d, nil
}

// Write replaces path through a temp file and a rename, so readers never see half a file.
// A non-empty expectedHash must match the file's current hash, or Write refuses with a conflict.
func Write(path string, data []byte, expectedHash string) (string, error) {
	if expectedHash != "" {
		current, err := os.ReadFile(path)
		if err != nil {
			return "", err
		}
		if hash := HashBytes(current); hash != expectedHash {
			return "", fail.New(fail.Conflict, filepath.Base(path)+" changed since it was read", "its current hash is "+hash)
		}
	}
	tmp, err := os.CreateTemp(filepath.Dir(path), ".diskette-*.tmp")
	if err != nil {
		return "", err
	}
	defer os.Remove(tmp.Name())
	if _, err := tmp.Write(data); err != nil {
		tmp.Close()
		return "", err
	}
	if err := tmp.Sync(); err != nil {
		tmp.Close()
		return "", err
	}
	if err := tmp.Close(); err != nil {
		return "", err
	}
	if err := Rename(tmp.Name(), path); err != nil {
		return "", err
	}
	return HashBytes(data), nil
}

// Rename moves a file or folder. Windows refuses while a file inside is open, so there it retries for up to 2 s.
func Rename(from, to string) error {
	err := os.Rename(from, to)
	for i := 0; err != nil && runtime.GOOS == "windows" && i < 20; i++ {
		time.Sleep(100 * time.Millisecond)
		err = os.Rename(from, to)
	}
	return err
}
```

- [x] **Step 5: Write `internal/store/ticket.go`**

```go
package store

import (
	"path/filepath"
	"regexp"
	"strconv"
	"strings"

	"github.com/lioneil/diskette/internal/api"
)

// Ticket is a ticket file: <root>/<column>/<code>/<code>-ticket-<slug>.md.
type Ticket struct {
	Code   string
	Column string
	Path   string // absolute path of the ticket file
	Doc    *Doc
}

func LoadTicket(path string) (*Ticket, error) {
	d, err := Read(path)
	if err != nil {
		return nil, err
	}
	dir := filepath.Dir(path)
	return &Ticket{Code: filepath.Base(dir), Column: filepath.Base(filepath.Dir(dir)), Path: path, Doc: d}, nil
}

// API is the ticket's JSON shape, with Path relative to projectDir.
func (t *Ticket) API(projectDir string) api.Ticket {
	rel, err := filepath.Rel(projectDir, t.Path)
	if err != nil {
		rel = t.Path
	}
	d := t.Doc
	return api.Ticket{
		Code:     t.Code,
		Column:   t.Column,
		Title:    d.Get("title"),
		Type:     d.Get("type"),
		Priority: d.Get("priority"),
		Assignee: d.Get("assignee"),
		Reporter: d.Get("reporter"),
		Labels:   d.GetList("labels"),
		Points:   d.GetInt("points"),
		Due:      d.Get("due"),
		Parent:   d.Get("parent"),
		Order:    d.GetInt("order"),
		Created:  d.Get("created"),
		Updated:  d.Get("updated"),
		Resolved: d.Get("resolved"),
		Path:     filepath.ToSlash(rel),
		Hash:     d.Hash,
		Body:     strings.TrimPrefix(d.Body, "\n"),
	}
}

func FileName(code, slug string) string { return code + "-ticket-" + slug + ".md" }

var nonSlug = regexp.MustCompile(`[^a-z0-9]+`)

// Slug turns a title into a file name subject: lowercase words joined by hyphens, at most 60 characters,
// cut at a hyphen.
func Slug(title string) string {
	s := strings.Trim(nonSlug.ReplaceAllString(strings.ToLower(title), "-"), "-")
	if len(s) > 60 {
		cut := 60
		if s[60] != '-' {
			if i := strings.LastIndex(s[:60], "-"); i > 0 {
				cut = i
			}
		}
		s = strings.TrimRight(s[:cut], "-")
	}
	if s == "" {
		return "untitled"
	}
	return s
}

// CodeLess orders codes by number, so ABC-10000 sorts after ABC-9999.
func CodeLess(a, b string) bool {
	na, nb := codeNumber(a), codeNumber(b)
	if na != nb {
		return na < nb
	}
	return a < b
}

func codeNumber(code string) int {
	n, err := strconv.Atoi(code[strings.LastIndex(code, "-")+1:])
	if err != nil {
		return -1
	}
	return n
}
```

- [x] **Step 6: Run it, watch it pass:** `go test ./internal/store/` PASSES. If `TestRewriteKeepsOrderCommentsAndUnknownFields` differs only in where the encoder places the `# sizing from the old tracker` comment, keep the comment and the field order intact and adjust `want` to the encoder's placement; if the comment is lost, fix `put`/`Bytes` instead.
- [x] **Step 7: Commit:** `gofmt -l . && go vet ./... && git add -A && git commit -m "feat: read and write ticket files with frontmatter and content hashes"`.

### Task 4: Repo-wide lock

**Files:**
- Create: `internal/lock/lock.go`
- Test: `internal/lock/lock_test.go`

**Interfaces:**
- Consumes: `fail.New(kind fail.Kind, message, hint string) *fail.Error`, `fail.LockBusy`.
- Produces: `lock.Acquire(stateDir string) (*lock.Lock, error)`, `(*Lock).Release() error`, `lock.Timeout time.Duration` (5 s, a variable so tests can shorten it).

- [x] **Step 1: Add the module:** `go get github.com/gofrs/flock@latest`.
- [x] **Step 2: Write the failing test** in `internal/lock/lock_test.go`

```go
package lock

import (
	"testing"
	"time"

	"github.com/lioneil/diskette/internal/fail"
)

func TestASecondWriterWaitsThenGivesUp(t *testing.T) {
	dir := t.TempDir()
	Timeout = 200 * time.Millisecond
	t.Cleanup(func() { Timeout = 5 * time.Second })

	held, err := Acquire(dir)
	if err != nil {
		t.Fatal(err)
	}
	started := time.Now()
	if _, err := Acquire(dir); fail.As(err).Kind != fail.LockBusy {
		t.Fatalf("second acquire: %v", err)
	}
	if waited := time.Since(started); waited < 150*time.Millisecond {
		t.Errorf("gave up after %v, before the timeout", waited)
	}
	if err := held.Release(); err != nil {
		t.Fatal(err)
	}
	again, err := Acquire(dir)
	if err != nil {
		t.Fatalf("after release: %v", err)
	}
	again.Release()
}
```

- [x] **Step 3: Run it, watch it fail:** `go test ./internal/lock/` FAILS to compile with `undefined: Timeout`.
- [x] **Step 4: Write `internal/lock/lock.go`**

```go
// Package lock serialises writers with an exclusive lock on .diskette/lock.
package lock

import (
	"context"
	"errors"
	"path/filepath"
	"time"

	"github.com/gofrs/flock"

	"github.com/lioneil/diskette/internal/fail"
)

// Timeout is how long Acquire waits for another writer before giving up.
var Timeout = 5 * time.Second

type Lock struct {
	f *flock.Flock
}

// Acquire takes the exclusive lock in stateDir, waiting up to Timeout.
func Acquire(stateDir string) (*Lock, error) {
	f := flock.New(filepath.Join(stateDir, "lock"))
	ctx, cancel := context.WithTimeout(context.Background(), Timeout)
	defer cancel()
	ok, err := f.TryLockContext(ctx, 50*time.Millisecond)
	if err != nil && !errors.Is(err, context.DeadlineExceeded) {
		return nil, err
	}
	if !ok {
		return nil, fail.New(fail.LockBusy, "another diskette process is writing", "try again in a moment")
	}
	return &Lock{f: f}, nil
}

func (l *Lock) Release() error { return l.f.Unlock() }
```

- [x] **Step 5: Run it, watch it pass:** `go test ./internal/lock/` PASSES.
- [x] **Step 6: Commit:** `gofmt -l . && go vet ./... && git add -A && git commit -m "feat: serialise writers with a repo-wide file lock"`.

### Task 5: SQLite index

**Files:**
- Create: `internal/index/index.go`
- Test: `internal/index/index_test.go`

**Interfaces:**
- Consumes: `config.Config` with `Dir`, `Workflow.Columns`, `Workflow.Hidden`, `StateDir() string`, `TicketsDir() string`, `ColumnIndex(name string) int`; `config.Init(dir, key, name string) (*config.Config, error)` in tests.
- Consumes: `store.LoadTicket(path string) (*store.Ticket, error)`, `(*store.Ticket).API(projectDir string) api.Ticket`, `store.CodeLess(a, b string) bool`.
- Produces: `index.Open(cfg *config.Config) (*index.Index, error)`, `(*Index).Close() error`, `(*Index).Refresh() (index.Changes, error)`, `(*Index).Get(code string) (api.Ticket, bool, error)`, `(*Index).List(q index.Query) ([]api.Ticket, error)`.
- Produces: `index.Changes{Added, Updated, Removed, Moved, Warnings []string}`, `index.Query{Columns, Types, Priorities, Assignees, Labels []string; Text string; All bool}`.

- [x] **Step 1: Add the module:** `go get modernc.org/sqlite@v1.61.0`.
- [x] **Step 2: Write the failing test** in `internal/index/index_test.go`

```go
package index

import (
	"os"
	"path/filepath"
	"slices"
	"testing"

	"github.com/lioneil/diskette/internal/config"
)

func setup(t *testing.T) (*config.Config, *Index) {
	t.Helper()
	cfg, err := config.Init(t.TempDir(), "ABC", "")
	if err != nil {
		t.Fatal(err)
	}
	ix, err := Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { ix.Close() })
	return cfg, ix
}

func write(t *testing.T, cfg *config.Config, column, code, front, body string) string {
	t.Helper()
	path := filepath.Join(cfg.TicketsDir(), column, code, code+"-ticket-x.md")
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte("---\n"+front+"---\n\n"+body+"\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	return path
}

func TestRefreshReportsEachKindOfChange(t *testing.T) {
	cfg, ix := setup(t)
	first := write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\n", "Body.")
	write(t, cfg, "backlog", "ABC-0002", "title: Fix the parser\n", "Body.")

	ch, err := ix.Refresh()
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(ch.Added, []string{"ABC-0001", "ABC-0002"}) {
		t.Fatalf("added %v", ch.Added)
	}

	write(t, cfg, "backlog", "ABC-0001", "title: Cache the resolved config\n", "Edited in an editor.")
	if err := os.Rename(filepath.Join(cfg.TicketsDir(), "backlog", "ABC-0002"), filepath.Join(cfg.TicketsDir(), "done", "ABC-0002")); err != nil {
		t.Fatal(err)
	}
	ch, err = ix.Refresh()
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(ch.Updated, []string{"ABC-0001"}) || !slices.Equal(ch.Moved, []string{"ABC-0002"}) {
		t.Fatalf("updated %v moved %v", ch.Updated, ch.Moved)
	}
	got, ok, err := ix.Get("ABC-0001")
	if err != nil || !ok || got.Title != "Cache the resolved config" {
		t.Fatalf("get: %+v %v %v", got, ok, err)
	}

	if err := os.RemoveAll(filepath.Dir(first)); err != nil {
		t.Fatal(err)
	}
	ch, err = ix.Refresh()
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(ch.Removed, []string{"ABC-0001"}) {
		t.Fatalf("removed %v", ch.Removed)
	}
}

func TestListFiltersSearchesAndHidesArchived(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\ntype: feature\npriority: High\nassignee: ada\nlabels: [perf]\n", "Read it once per request.")
	write(t, cfg, "todo", "ABC-0002", "title: Fix the parser\ntype: bug\nlabels: [parser]\n", "Titles with colons break.")
	write(t, cfg, "archived", "ABC-0003", "title: Old idea\ntype: feature\n", "Parked.")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	codes := func(q Query) []string {
		t.Helper()
		tickets, err := ix.List(q)
		if err != nil {
			t.Fatal(err)
		}
		var out []string
		for _, ticket := range tickets {
			out = append(out, ticket.Code)
		}
		return out
	}
	cases := []struct {
		name string
		q    Query
		want []string
	}{
		{"default hides archived", Query{}, []string{"ABC-0001", "ABC-0002"}},
		{"all", Query{All: true}, []string{"ABC-0001", "ABC-0002", "ABC-0003"}},
		{"naming a hidden column shows it", Query{Columns: []string{"archived"}}, []string{"ABC-0003"}},
		{"type", Query{Types: []string{"bug"}}, []string{"ABC-0002"}},
		{"labels OR", Query{Labels: []string{"perf", "parser"}}, []string{"ABC-0001", "ABC-0002"}},
		{"keys AND", Query{Assignees: []string{"ada"}, Priorities: []string{"High"}}, []string{"ABC-0001"}},
		{"free text prefix", Query{Text: "colo"}, []string{"ABC-0002"}},
	}
	for _, c := range cases {
		if got := codes(c.q); !slices.Equal(got, c.want) {
			t.Errorf("%s: got %v, want %v", c.name, got, c.want)
		}
	}
}

func TestSchemaMismatchRebuilds(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\n", "Body.")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	if _, err := ix.db.Exec(`UPDATE meta SET value = '0' WHERE key = 'schema_version'`); err != nil {
		t.Fatal(err)
	}
	ix.Close()

	again, err := Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer again.Close()
	ch, err := again.Refresh()
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(ch.Added, []string{"ABC-0001"}) {
		t.Errorf("rebuilt index added %v", ch.Added)
	}
}
```

- [x] **Step 3: Run it, watch it fail:** `go test ./internal/index/` FAILS to compile with `undefined: Open`.
- [x] **Step 4: Write `internal/index/index.go`**

```go
// Package index keeps .diskette/state.sqlite in line with the ticket files and answers queries from it.
package index

import (
	"database/sql"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"sort"
	"strings"

	_ "modernc.org/sqlite"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/store"
)

const schemaVersion = "1"

const schema = `
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE tickets (
	code TEXT PRIMARY KEY,
	column_name TEXT NOT NULL,
	path TEXT NOT NULL,
	mtime INTEGER NOT NULL,
	size INTEGER NOT NULL,
	hash TEXT NOT NULL,
	title TEXT NOT NULL,
	type TEXT NOT NULL,
	priority TEXT NOT NULL,
	assignee TEXT NOT NULL,
	reporter TEXT NOT NULL,
	points INTEGER,
	due TEXT NOT NULL,
	parent TEXT NOT NULL,
	ord INTEGER,
	created TEXT NOT NULL,
	updated TEXT NOT NULL,
	resolved TEXT NOT NULL,
	body TEXT NOT NULL
);
CREATE TABLE labels (code TEXT NOT NULL, label TEXT NOT NULL);
CREATE INDEX labels_code ON labels (code);
CREATE VIRTUAL TABLE tickets_fts USING fts5 (code UNINDEXED, title, body);
`

const ticketColumns = `code, column_name, path, hash, title, type, priority, assignee, reporter, points, due, parent, ord, created, updated, resolved, body`

type Index struct {
	db  *sql.DB
	cfg *config.Config
}

// Changes lists the codes a refresh found added, updated, removed or moved, and anything it skipped.
type Changes struct {
	Added, Updated, Removed, Moved []string
	Warnings                       []string
}

// Query filters a listing. Values within one field are ORed, fields are ANDed, and Text is matched
// word by word as prefixes. Hidden columns are left out unless All is set or Columns names them.
type Query struct {
	Columns, Types, Priorities, Assignees, Labels []string
	Text                                          string
	All                                           bool
}

// Open opens the project's index, rebuilding it from scratch when it is unreadable or from another schema.
func Open(cfg *config.Config) (*Index, error) {
	path := filepath.Join(cfg.StateDir(), "state.sqlite")
	ix, err := open(cfg, path)
	if err == nil {
		return ix, nil
	}
	for _, suffix := range []string{"", "-wal", "-shm"} {
		os.Remove(path + suffix)
	}
	return open(cfg, path)
}

func open(cfg *config.Config, path string) (*Index, error) {
	dsn := "file:" + filepath.ToSlash(path) + "?_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)&_txlock=immediate"
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	ix := &Index{db: db, cfg: cfg}
	if err := ix.ensureSchema(); err != nil {
		db.Close()
		return nil, err
	}
	return ix, nil
}

func (ix *Index) Close() error { return ix.db.Close() }

// ensureSchema creates the tables in an empty database and refuses any other schema version.
func (ix *Index) ensureSchema() error {
	tx, err := ix.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var version string
	err = tx.QueryRow(`SELECT value FROM meta WHERE key = 'schema_version'`).Scan(&version)
	switch {
	case err == nil && version == schemaVersion:
		return tx.Commit()
	case err == nil:
		return fmt.Errorf("index schema %s is not %s", version, schemaVersion)
	}
	var tables int
	if err := tx.QueryRow(`SELECT count(*) FROM sqlite_master`).Scan(&tables); err != nil {
		return err
	}
	if tables > 0 {
		return errors.New("index schema is unknown")
	}
	if _, err := tx.Exec(schema); err != nil {
		return err
	}
	if _, err := tx.Exec(`INSERT INTO meta (key, value) VALUES ('schema_version', ?)`, schemaVersion); err != nil {
		return err
	}
	return tx.Commit()
}

type fileState struct {
	path        string
	mtime, size int64
}

// Refresh re-reads every ticket file whose path, mtime or size changed since the last refresh,
// drops rows whose file is gone, and reports the changes.
func (ix *Index) Refresh() (Changes, error) {
	var ch Changes
	found := map[string]fileState{}
	for _, column := range ix.cfg.Workflow.Columns {
		paths, err := filepath.Glob(filepath.Join(ix.cfg.TicketsDir(), column, "*", "*-ticket-*.md"))
		if err != nil {
			return ch, err
		}
		for _, path := range paths {
			info, err := os.Stat(path)
			if err != nil {
				continue
			}
			code := filepath.Base(filepath.Dir(path))
			state := fileState{path, info.ModTime().UnixNano(), info.Size()}
			if prev, dup := found[code]; dup {
				ch.Warnings = append(ch.Warnings, fmt.Sprintf("%s is in two folders: %s and %s", code, prev.path, path))
				if prev.mtime >= state.mtime {
					continue
				}
			}
			found[code] = state
		}
	}

	tx, err := ix.db.Begin()
	if err != nil {
		return ch, err
	}
	defer tx.Rollback()
	known := map[string]fileState{}
	rows, err := tx.Query(`SELECT code, path, mtime, size FROM tickets`)
	if err != nil {
		return ch, err
	}
	for rows.Next() {
		var code string
		var state fileState
		if err := rows.Scan(&code, &state.path, &state.mtime, &state.size); err != nil {
			rows.Close()
			return ch, err
		}
		known[code] = state
	}
	if err := rows.Close(); err != nil {
		return ch, err
	}

	for code, state := range found {
		old, ok := known[code]
		if ok && old == state {
			continue
		}
		ticket, err := store.LoadTicket(state.path)
		if err != nil {
			ch.Warnings = append(ch.Warnings, "skipped "+err.Error())
			continue
		}
		if err := upsert(tx, ticket.API(ix.cfg.Dir), state); err != nil {
			return ch, err
		}
		switch {
		case !ok:
			ch.Added = append(ch.Added, code)
		case filepath.Dir(filepath.Dir(old.path)) != filepath.Dir(filepath.Dir(state.path)):
			ch.Moved = append(ch.Moved, code)
		default:
			ch.Updated = append(ch.Updated, code)
		}
	}
	for code := range known {
		if _, ok := found[code]; !ok {
			if err := remove(tx, code); err != nil {
				return ch, err
			}
			ch.Removed = append(ch.Removed, code)
		}
	}
	for _, list := range [][]string{ch.Added, ch.Updated, ch.Removed, ch.Moved} {
		sort.Slice(list, func(i, j int) bool { return store.CodeLess(list[i], list[j]) })
	}
	return ch, tx.Commit()
}

func upsert(tx *sql.Tx, t api.Ticket, state fileState) error {
	if err := remove(tx, t.Code); err != nil {
		return err
	}
	_, err := tx.Exec(`INSERT INTO tickets (code, column_name, path, mtime, size, hash, title, type, priority, assignee, reporter, points, due, parent, ord, created, updated, resolved, body)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		t.Code, t.Column, state.path, state.mtime, state.size, t.Hash, t.Title, t.Type, t.Priority, t.Assignee, t.Reporter, t.Points, t.Due, t.Parent, t.Order, t.Created, t.Updated, t.Resolved, t.Body)
	if err != nil {
		return err
	}
	for _, label := range t.Labels {
		if _, err := tx.Exec(`INSERT INTO labels (code, label) VALUES (?, ?)`, t.Code, label); err != nil {
			return err
		}
	}
	_, err = tx.Exec(`INSERT INTO tickets_fts (code, title, body) VALUES (?, ?, ?)`, t.Code, t.Title, t.Body)
	return err
}

func remove(tx *sql.Tx, code string) error {
	for _, q := range []string{`DELETE FROM tickets WHERE code = ?`, `DELETE FROM labels WHERE code = ?`, `DELETE FROM tickets_fts WHERE code = ?`} {
		if _, err := tx.Exec(q, code); err != nil {
			return err
		}
	}
	return nil
}

// Get returns the indexed ticket with code, and false when there is none.
func (ix *Index) Get(code string) (api.Ticket, bool, error) {
	tickets, err := ix.query(`SELECT `+ticketColumns+` FROM tickets WHERE code = ?`, code)
	if err != nil || len(tickets) == 0 {
		return api.Ticket{}, false, err
	}
	return tickets[0], true, nil
}

// List returns the tickets matching q, in workflow column order, then lane order, then code.
func (ix *Index) List(q Query) ([]api.Ticket, error) {
	var where []string
	var args []any
	in := func(expr string, values []string) {
		if len(values) == 0 {
			return
		}
		where = append(where, expr+" IN ("+strings.TrimSuffix(strings.Repeat("?, ", len(values)), ", ")+")")
		for _, v := range values {
			args = append(args, v)
		}
	}
	in("column_name", q.Columns)
	in("type", q.Types)
	in("priority", q.Priorities)
	in("assignee", q.Assignees)
	if len(q.Labels) > 0 {
		where = append(where, "code IN (SELECT code FROM labels WHERE label IN ("+strings.TrimSuffix(strings.Repeat("?, ", len(q.Labels)), ", ")+"))")
		for _, l := range q.Labels {
			args = append(args, l)
		}
	}
	if match := ftsQuery(q.Text); match != "" {
		where = append(where, "code IN (SELECT code FROM tickets_fts WHERE tickets_fts MATCH ?)")
		args = append(args, match)
	}
	if !q.All {
		for _, hidden := range ix.cfg.Workflow.Hidden {
			if !slices.Contains(q.Columns, hidden) {
				where = append(where, "column_name != ?")
				args = append(args, hidden)
			}
		}
	}
	text := `SELECT ` + ticketColumns + ` FROM tickets`
	if len(where) > 0 {
		text += " WHERE " + strings.Join(where, " AND ")
	}
	tickets, err := ix.query(text, args...)
	if err != nil {
		return nil, err
	}
	sort.SliceStable(tickets, func(i, j int) bool { return ix.less(tickets[i], tickets[j]) })
	return tickets, nil
}

func (ix *Index) less(a, b api.Ticket) bool {
	if ca, cb := ix.cfg.ColumnIndex(a.Column), ix.cfg.ColumnIndex(b.Column); ca != cb {
		return ca < cb
	}
	switch {
	case a.Order != nil && b.Order != nil && *a.Order != *b.Order:
		return *a.Order < *b.Order
	case a.Order != nil && b.Order == nil:
		return true
	case a.Order == nil && b.Order != nil:
		return false
	}
	return store.CodeLess(a.Code, b.Code)
}

// ftsQuery turns free text into an FTS5 query that matches every word as a prefix.
func ftsQuery(text string) string {
	var terms []string
	for _, word := range strings.Fields(text) {
		if word = strings.ReplaceAll(word, `"`, ""); word != "" {
			terms = append(terms, `"`+word+`"*`)
		}
	}
	return strings.Join(terms, " ")
}

func (ix *Index) query(text string, args ...any) ([]api.Ticket, error) {
	rows, err := ix.db.Query(text, args...)
	if err != nil {
		return nil, err
	}
	var out []api.Ticket
	for rows.Next() {
		var t api.Ticket
		var path string
		var points, order sql.NullInt64
		if err := rows.Scan(&t.Code, &t.Column, &path, &t.Hash, &t.Title, &t.Type, &t.Priority, &t.Assignee, &t.Reporter, &points, &t.Due, &t.Parent, &order, &t.Created, &t.Updated, &t.Resolved, &t.Body); err != nil {
			rows.Close()
			return nil, err
		}
		if points.Valid {
			n := int(points.Int64)
			t.Points = &n
		}
		if order.Valid {
			n := int(order.Int64)
			t.Order = &n
		}
		rel, err := filepath.Rel(ix.cfg.Dir, path)
		if err != nil {
			rel = path
		}
		t.Path = filepath.ToSlash(rel)
		t.Labels = []string{}
		out = append(out, t)
	}
	if err := rows.Close(); err != nil {
		return nil, err
	}
	if len(out) == 0 {
		return out, nil
	}
	labels := map[string][]string{}
	rows, err = ix.db.Query(`SELECT code, label FROM labels ORDER BY rowid`)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var code, label string
		if err := rows.Scan(&code, &label); err != nil {
			rows.Close()
			return nil, err
		}
		labels[code] = append(labels[code], label)
	}
	if err := rows.Close(); err != nil {
		return nil, err
	}
	for i := range out {
		if l, ok := labels[out[i].Code]; ok {
			out[i].Labels = l
		}
	}
	return out, nil
}
```

- [x] **Step 5: Run it, watch it pass:** `go test ./internal/index/` PASSES. If modernc rejects the `_txlock` DSN parameter, check `$(go env GOMODCACHE)/modernc.org/sqlite@v1.61.0/sqlite.go` for the supported name and use it; the transactions must be `BEGIN IMMEDIATE`.
- [x] **Step 6: Commit:** `gofmt -l . && go vet ./... && git add -A && git commit -m "feat: index ticket files in SQLite with an mtime refresh"`.

### Task 6: Domain service: create and read

**Files:**
- Create: `internal/domain/service.go`, `internal/domain/validate.go`, `internal/domain/create.go`, `internal/domain/templates/feature.md`, `bug.md`, `task.md`, `epic.md`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `config.Config` (`Dir`, `Project.Key`, `Workflow.Columns`, `Types`, `StateDir()`, `TicketsDir()`, `HasType`, `HasColumn`, `Handles()`), `index.Open(cfg) (*index.Index, error)`, `(*Index).Refresh() (index.Changes, error)`, `(*Index).Get(code string) (api.Ticket, bool, error)`, `(*Index).List(q index.Query) ([]api.Ticket, error)`, `lock.Acquire(stateDir string) (*lock.Lock, error)`, `store.NewDoc`, `store.Write`, `store.FileName`, `store.Slug`, `store.LoadTicket`, `fail.New`, `fail.Suggest`.
- Produces: `domain.Open(cfg *config.Config) (*domain.Service, error)`, `(*Service).Close() error`, `(*Service).Config() *config.Config`, `(*Service).Refresh() (index.Changes, error)`, `(*Service).Get(code string) (api.Ticket, error)`, `(*Service).List(q index.Query) ([]api.Ticket, error)`, `(*Service).Create(in domain.NewTicket) (api.Ticket, error)`; field `Now func() time.Time`.
- Produces: `domain.NewTicket{Title, Type, Priority, Assignee, Due, Parent string; Points *int; Labels []string}`.

- [x] **Step 1: Write the four templates.** `internal/domain/templates/feature.md`:

```markdown
<!-- one-line summary of the change; link the source (ticket, chat thread, report) inline -->

### Need / Pain / Gain

<!-- the problem in a sentence or two: what hurts today and why now -->

### Business Value

<!-- why it's worth doing: the outcome, metric or risk it addresses -->

### User Story

As a <specific role>, I want <capability>, so that <benefit>.

### Acceptance Criteria

1. [ ] **Given** <precondition>, **when** <action>, **then** <observable result>.
2. [ ] <plain criterion when Given/When/Then is overkill, for example "The export includes archived rows.">
3. [ ] <validation, empty or error case: the path QA actually checks>.

### Out of Scope

- <what this ticket deliberately does not do, so reviewers don't expect it>

### Additional Information

- Design: <mockup link>
- Related: <ticket codes, pull requests>
- Open questions: <anything unresolved that shapes the build, or "none">
```

`internal/domain/templates/bug.md`:

```markdown
<!-- one-line summary of the bug; link the source report inline -->

### Steps to Reproduce

1. <!-- exact step: full URL as a link, the input, who is logged in -->
2. <!-- next action -->
3. <!-- the action that triggers the failure -->

### Expected Result

<!-- what should happen -->

### Actual Result

<!-- what happens instead: the exact error string, status code or wrong behaviour, inlined -->

### Environment

<!-- environment, browser and version, account: be specific -->

### Severity / Impact

<!-- who is affected, how often, and whether there is a workaround -->

### Additional Information

- Error: `<exact message>`
- Where: `path/to/file.ext:LINE` (if known)
- Logs / screenshots: <link or reference>
- Suspected cause: <a lead, or "unknown, to investigate">.
```

`internal/domain/templates/task.md`:

```markdown
<!-- one or two sentences: what and why -->

**Done when:** <the single observable result>
```

`internal/domain/templates/epic.md`:

```markdown
### Goal

<!-- the outcome this epic delivers -->

### Scope

- <!-- a feature, task or bug this epic groups -->
```

- [x] **Step 2: Write the failing test** in `internal/domain/domain_test.go`

```go
package domain

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
)

func setup(t *testing.T) *Service {
	t.Helper()
	cfg, err := config.Init(t.TempDir(), "ABC", "")
	if err != nil {
		t.Fatal(err)
	}
	cfg.Roster = []config.Member{{Handle: "ada", Name: "Ada Lovelace"}}
	s, err := Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	s.Now = func() time.Time { return time.Date(2026, 10, 27, 14, 2, 0, 0, time.FixedZone("", 8*3600)) }
	t.Cleanup(func() { s.Close() })
	return s
}

func read(t *testing.T, s *Service, rel string) string {
	t.Helper()
	data, err := os.ReadFile(filepath.Join(s.Config().Dir, filepath.FromSlash(rel)))
	if err != nil {
		t.Fatal(err)
	}
	return string(data)
}

func TestCreateWritesATicketFromTheTemplate(t *testing.T) {
	s := setup(t)
	points := 3
	ticket, err := s.Create(NewTicket{Title: "Cache the config", Priority: "High", Assignee: "ada", Points: &points, Labels: []string{"perf"}})
	if err != nil {
		t.Fatal(err)
	}
	if ticket.Code != "ABC-0001" || ticket.Column != "backlog" || ticket.Path != "docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md" {
		t.Fatalf("got %+v", ticket)
	}
	file := read(t, s, ticket.Path)
	for _, want := range []string{"title: Cache the config\n", "type: feature\n", "priority: High\n", "assignee: ada\n", "labels: [perf]\n", "points: 3\n", "created: 2026-10-27T14:02:00+08:00\n", "### User Story"} {
		if !strings.Contains(file, want) {
			t.Errorf("missing %q in:\n%s", want, file)
		}
	}
	second, err := s.Create(NewTicket{Title: "Fix the parser", Type: "bug"})
	if err != nil || second.Code != "ABC-0002" || !strings.Contains(read(t, s, second.Path), "### Steps to Reproduce") {
		t.Fatalf("second: %+v %v", second, err)
	}
	if seq := read(t, s, ".diskette/sequence"); seq != "2\n" {
		t.Errorf("sequence %q", seq)
	}
}

func TestCreateValidatesWithHints(t *testing.T) {
	s := setup(t)
	cases := []struct {
		in   NewTicket
		hint string
	}{
		{NewTicket{Title: "A", Priority: "Hihg"}, "did you mean High?"},
		{NewTicket{Title: "A", Type: "featur"}, "did you mean feature?"},
		{NewTicket{Title: "A", Assignee: "adda"}, "did you mean ada?"},
		{NewTicket{Title: "A", Due: "next week"}, ""},
		{NewTicket{Title: "  "}, ""},
	}
	for _, c := range cases {
		_, err := s.Create(c.in)
		if f := fail.As(err); err == nil || f.Kind != fail.Validation || f.Hint != c.hint {
			t.Errorf("%+v: got %v (hint %q)", c.in, err, fail.As(err).Hint)
		}
	}
	story, err := s.Create(NewTicket{Title: "A story"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.Create(NewTicket{Title: "Child", Parent: story.Code}); fail.As(err).Kind != fail.Validation {
		t.Errorf("a feature as parent: %v", err)
	}
	epic, err := s.Create(NewTicket{Title: "An epic", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.Create(NewTicket{Title: "Child", Parent: epic.Code}); err != nil {
		t.Errorf("an epic as parent: %v", err)
	}
}

func TestATemplateInTheProjectOverridesTheBuiltIn(t *testing.T) {
	s := setup(t)
	dir := filepath.Join(s.Config().StateDir(), "templates")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "task.md"), []byte("Do {{title}} ({{code}}).\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	ticket, err := s.Create(NewTicket{Title: "Ship it", Type: "task"})
	if err != nil {
		t.Fatal(err)
	}
	if ticket.Body != "Do Ship it (ABC-0001).\n" {
		t.Errorf("body %q", ticket.Body)
	}
}
```

- [x] **Step 3: Run it, watch it fail:** `go test ./internal/domain/` FAILS to compile with `undefined: Open`.
- [x] **Step 4: Write `internal/domain/service.go`**

```go
// Package domain is the ticket API the command line, the MCP server and the HTTP API call.
// Every change takes the repo lock, refreshes the index, validates, writes the files and refreshes again.
package domain

import (
	"path/filepath"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/lock"
	"github.com/lioneil/diskette/internal/store"
)

type Service struct {
	cfg *config.Config
	ix  *index.Index
	// Now is the clock used for created, updated and resolved stamps.
	Now func() time.Time
}

func Open(cfg *config.Config) (*Service, error) {
	ix, err := index.Open(cfg)
	if err != nil {
		return nil, err
	}
	return &Service{cfg: cfg, ix: ix, Now: time.Now}, nil
}

func (s *Service) Close() error                     { return s.ix.Close() }
func (s *Service) Config() *config.Config           { return s.cfg }
func (s *Service) Refresh() (index.Changes, error)  { return s.ix.Refresh() }
func (s *Service) List(q index.Query) ([]api.Ticket, error) { return s.ix.List(q) }

// Get returns an indexed ticket. Callers refresh first when the files may have changed.
func (s *Service) Get(code string) (api.Ticket, error) {
	t, ok, err := s.ix.Get(code)
	if err != nil {
		return t, err
	}
	if !ok {
		return t, fail.New(fail.NotFound, "no ticket "+code, "run diskette list --all to see every code")
	}
	return t, nil
}

// mutate runs fn holding the repo lock, with the index refreshed before and after.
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
	_, err = s.ix.Refresh()
	return err
}

// load reads an indexed ticket's file.
func (s *Service) load(code string) (*store.Ticket, error) {
	t, err := s.Get(code)
	if err != nil {
		return nil, err
	}
	return store.LoadTicket(filepath.Join(s.cfg.Dir, filepath.FromSlash(t.Path)))
}

func (s *Service) stamp() string { return s.Now().Format(time.RFC3339) }
```

- [x] **Step 5: Write `internal/domain/validate.go`**

```go
package domain

import (
	"fmt"
	"slices"
	"strings"
	"time"

	"github.com/lioneil/diskette/internal/fail"
)

var priorities = []string{"Highest", "High", "Medium", "Low", "Lowest"}

func invalid(field, value string, options []string) error {
	return fail.New(fail.Validation, fmt.Sprintf("%s %q is not valid", field, value), fail.Suggest(value, options))
}

func checkTitle(title string) error {
	if strings.TrimSpace(title) == "" {
		return fail.New(fail.Validation, "a ticket needs a title", "")
	}
	return nil
}

func (s *Service) checkType(value string) error {
	if !s.cfg.HasType(value) {
		return invalid("type", value, s.cfg.Types)
	}
	return nil
}

func checkPriority(value string) error {
	if !slices.Contains(priorities, value) {
		return invalid("priority", value, priorities)
	}
	return nil
}

func (s *Service) checkColumn(value string) error {
	if !s.cfg.HasColumn(value) {
		return invalid("column", value, s.cfg.Workflow.Columns)
	}
	return nil
}

func (s *Service) checkAssignee(value string) error {
	if value != "" && !slices.Contains(s.cfg.Handles(), value) {
		return invalid("assignee", value, s.cfg.Handles())
	}
	return nil
}

func checkDue(value string) error {
	if value == "" {
		return nil
	}
	if _, err := time.Parse("2006-01-02", value); err != nil {
		return fail.New(fail.Validation, fmt.Sprintf("due %q is not a YYYY-MM-DD date", value), "")
	}
	return nil
}

func checkPoints(points *int) error {
	if points != nil && *points < 0 {
		return fail.New(fail.Validation, "points must be zero or more", "")
	}
	return nil
}

// checkParent allows only an existing epic as the parent, and no parent for an epic.
func (s *Service) checkParent(parent, childType string) error {
	if parent == "" {
		return nil
	}
	if childType == "epic" {
		return fail.New(fail.Validation, "an epic cannot have a parent", "")
	}
	p, err := s.Get(parent)
	if err != nil {
		return err
	}
	if p.Type != "epic" {
		return fail.New(fail.Validation, fmt.Sprintf("%s is a %s, and only an epic can be a parent", parent, p.Type), "")
	}
	return nil
}

// first returns the first non-nil error.
func first(errs ...error) error {
	for _, err := range errs {
		if err != nil {
			return err
		}
	}
	return nil
}
```

- [x] **Step 6: Write `internal/domain/create.go`**

```go
package domain

import (
	"embed"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/store"
)

//go:embed templates/*.md
var templates embed.FS

type NewTicket struct {
	Title, Type, Priority, Assignee, Due, Parent string
	Points                                       *int
	Labels                                       []string
}

// Create mints the next code and writes the ticket into the first column, with the body from its type's template.
func (s *Service) Create(in NewTicket) (api.Ticket, error) {
	if in.Type == "" {
		in.Type = "feature"
	}
	if in.Priority == "" {
		in.Priority = "Medium"
	}
	var code string
	err := s.mutate(func() error {
		if err := first(checkTitle(in.Title), s.checkType(in.Type), checkPriority(in.Priority), s.checkAssignee(in.Assignee), checkDue(in.Due), checkPoints(in.Points), s.checkParent(in.Parent, in.Type)); err != nil {
			return err
		}
		var err error
		if code, err = s.mint(); err != nil {
			return err
		}
		body, err := s.template(in.Type)
		if err != nil {
			return err
		}
		d := store.NewDoc("\n" + strings.NewReplacer("{{code}}", code, "{{title}}", in.Title).Replace(body))
		now := s.stamp()
		d.Set("title", in.Title)
		d.Set("type", in.Type)
		d.Set("priority", in.Priority)
		d.Set("assignee", in.Assignee)
		d.SetList("labels", in.Labels)
		if in.Points != nil {
			d.SetInt("points", *in.Points)
		}
		d.SetTime("due", in.Due)
		d.Set("parent", in.Parent)
		d.SetTime("created", now)
		d.SetTime("updated", now)
		data, err := d.Bytes()
		if err != nil {
			return err
		}
		dir := filepath.Join(s.cfg.TicketsDir(), s.cfg.Workflow.Columns[0], code)
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return err
		}
		_, err = store.Write(filepath.Join(dir, store.FileName(code, store.Slug(in.Title))), data, "")
		return err
	})
	if err != nil {
		return api.Ticket{}, err
	}
	return s.Get(code)
}

// mint takes the next number from .diskette/sequence, skipping codes already in use. The caller holds the lock.
func (s *Service) mint() (string, error) {
	path := filepath.Join(s.cfg.StateDir(), "sequence")
	data, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}
	n, err := strconv.Atoi(strings.TrimSpace(string(data)))
	if err != nil {
		return "", fmt.Errorf("%s: %w", path, err)
	}
	for {
		n++
		code := fmt.Sprintf("%s-%04d", s.cfg.Project.Key, n)
		if _, used, err := s.ix.Get(code); err != nil {
			return "", err
		} else if used {
			continue
		}
		if _, err := store.Write(path, []byte(strconv.Itoa(n)+"\n"), ""); err != nil {
			return "", err
		}
		return code, nil
	}
}

// template is .diskette/templates/<type>.md when present, else the built-in one, else an empty body.
func (s *Service) template(typ string) (string, error) {
	if data, err := os.ReadFile(filepath.Join(s.cfg.StateDir(), "templates", typ+".md")); err == nil {
		return string(data), nil
	}
	data, err := templates.ReadFile("templates/" + typ + ".md")
	if err != nil {
		return "", nil
	}
	return string(data), nil
}
```

- [x] **Step 7: Run it, watch it pass:** `go test ./internal/domain/` PASSES.
- [x] **Step 8: Commit:** `gofmt -l . && go vet ./... && git add -A && git commit -m "feat: create tickets from type templates under the repo lock"`.

### Task 7: Commands init, new, show and find

**Files:**
- Create: `internal/cli/init.go`, `internal/cli/new.go`, `internal/cli/show.go`, `internal/cli/find.go`
- Modify: `internal/cli/root.go` (register the commands, add `service` and `fresh`)
- Test: `cmd/diskette/main_test.go`, `cmd/diskette/testdata/create.txtar`

**Interfaces:**
- Consumes: `config.Init(dir, key, name string) (*config.Config, error)`, `config.Find(dir string) (*config.Config, error)`, `domain.Open(cfg) (*domain.Service, error)`, `(*Service).Create(domain.NewTicket) (api.Ticket, error)`, `(*Service).Get(code string) (api.Ticket, error)`, `(*Service).Refresh() (index.Changes, error)`, `(*Service).Close() error`.
- Produces: `diskette init --key KEY [--name N]`, `diskette new "Title" [--type] [--priority] [--assignee] [--points] [--due] [--parent] [--label]...`, `diskette show CODE`, `diskette find CODE`, each with `--json`.

- [x] **Step 1: Add the module:** `go get github.com/rogpeppe/go-internal@latest`.
- [x] **Step 2: Write the failing tests.** `cmd/diskette/main_test.go`:

```go
package main

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"testing"

	"github.com/rogpeppe/go-internal/testscript"

	"github.com/lioneil/diskette/internal/cli"
)

func TestMain(m *testing.M) {
	testscript.Main(m, map[string]func(){
		"diskette": func() { os.Exit(cli.Execute(os.Args[1:], os.Stdin, os.Stdout, os.Stderr)) },
	})
}

func TestScripts(t *testing.T) {
	testscript.Run(t, testscript.Params{Dir: "testdata"})
}

func TestParallelCreatesMintDistinctCodes(t *testing.T) {
	bin := filepath.Join(t.TempDir(), "diskette")
	if runtime.GOOS == "windows" {
		bin += ".exe"
	}
	if out, err := exec.Command("go", "build", "-o", bin, ".").CombinedOutput(); err != nil {
		t.Fatalf("build: %v\n%s", err, out)
	}
	dir := t.TempDir()
	run := func(args ...string) (string, error) {
		cmd := exec.Command(bin, args...)
		cmd.Dir = dir
		out, err := cmd.CombinedOutput()
		return string(out), err
	}
	if out, err := run("init", "--key", "ABC"); err != nil {
		t.Fatalf("init: %v\n%s", err, out)
	}

	const n = 20
	codes, errs := make([]string, n), make([]error, n)
	var wg sync.WaitGroup
	for i := range n {
		wg.Add(1)
		go func() {
			defer wg.Done()
			out, err := run("new", fmt.Sprintf("Ticket %d", i))
			codes[i], _, _ = strings.Cut(out, "\t")
			if err != nil {
				errs[i] = fmt.Errorf("%v: %s", err, out)
			}
		}()
	}
	wg.Wait()

	seen := map[string]bool{}
	for i, code := range codes {
		if errs[i] != nil {
			t.Fatalf("new %d: %v", i, errs[i])
		}
		if seen[code] {
			t.Errorf("code %s minted twice", code)
		}
		seen[code] = true
	}
	if seq, _ := os.ReadFile(filepath.Join(dir, ".diskette", "sequence")); strings.TrimSpace(string(seq)) != "20" {
		t.Errorf("sequence %q", seq)
	}
}
```

If `testscript.Main` has a different signature in the fetched go-internal version, use the documented one for that version (older versions: `os.Exit(testscript.RunMain(m, map[string]func() int{"diskette": func() int { return cli.Execute(os.Args[1:], os.Stdin, os.Stdout, os.Stderr) }}))`).

`cmd/diskette/testdata/create.txtar`:

```
# init seeds the roster from git and refuses to run twice
exec git init -q
exec git config user.email ada@example.com
exec git config user.name 'Ada Lovelace'
diskette init --key ABC
stdout 'initialised ABC in docs/dev'
exists .diskette/sequence
exists .diskette/.gitignore
exists docs/dev/archived/.gitkeep
grep 'handle: ada' .diskette/config.yml
! diskette init --key ABC
stderr 'already a diskette project'

# new writes the ticket folder and file from the feature template
diskette new 'Cache the config' --priority High --assignee ada --label perf
stdout '^ABC-0001\tdocs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md$'
grep '^title: Cache the config$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
grep '^labels: \[perf\]$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
grep '### User Story' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md

# show and find read it back
diskette show ABC-0001
stdout 'priority +High'
stdout 'hash +[0-9a-f]{64}'
diskette show ABC-0001 --json
stdout '"code":"ABC-0001"'
stdout '"assignee":"ada"'
diskette find ABC-0001
stdout '^backlog\tdocs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md$'
! diskette show ABC-0099
stderr 'no ticket ABC-0099'
```

- [x] **Step 3: Run them, watch them fail:** `go test ./cmd/diskette/` FAILS: `create.txtar` stops at `diskette init` with `unknown command "init"`, and the parallel test fails at `init`.
- [x] **Step 4: Add the service helpers and register the commands in `internal/cli/root.go`.** Add `"os"` and the `config` and `domain` imports, register the commands after the `SetFlagErrorFunc` call, and add the two helpers at the end of the file:

```go
	root.AddCommand(a.initCmd(), a.newCmd(), a.showCmd(), a.findCmd())
```

```go
// service opens the project that contains the working directory.
func (a *app) service() (*domain.Service, error) {
	wd, err := os.Getwd()
	if err != nil {
		return nil, err
	}
	cfg, err := config.Find(wd)
	if err != nil {
		return nil, err
	}
	return domain.Open(cfg)
}

// fresh opens the project and refreshes the index, printing what the refresh skipped to stderr.
func (a *app) fresh() (*domain.Service, error) {
	s, err := a.service()
	if err != nil {
		return nil, err
	}
	ch, err := s.Refresh()
	if err != nil {
		s.Close()
		return nil, err
	}
	for _, w := range ch.Warnings {
		fmt.Fprintln(a.stderr, "warning: "+w)
	}
	return s, nil
}
```

- [x] **Step 5: Write `internal/cli/init.go`**

```go
package cli

import (
	"fmt"
	"os"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/config"
)

func (a *app) initCmd() *cobra.Command {
	var key, name string
	c := &cobra.Command{
		Use:   "init --key KEY",
		Short: "Make the current folder a diskette project",
		Args:  args(0, "init --key KEY [--name NAME]"),
		RunE: func(*cobra.Command, []string) error {
			wd, err := os.Getwd()
			if err != nil {
				return err
			}
			cfg, err := config.Init(wd, key, name)
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(map[string]string{"key": cfg.Project.Key, "root": cfg.Root})
			}
			fmt.Fprintf(a.stdout, "initialised %s in %s\n", cfg.Project.Key, cfg.Root)
			return nil
		},
	}
	c.Flags().StringVar(&key, "key", "", "project key that prefixes every code, such as DEV")
	c.Flags().StringVar(&name, "name", "", "project name (default: the folder name)")
	return c
}
```

- [x] **Step 6: Write `internal/cli/new.go`**

```go
package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) newCmd() *cobra.Command {
	var in domain.NewTicket
	var points int
	c := &cobra.Command{
		Use:   `new "Title"`,
		Short: "Create a ticket in the first column",
		Args:  args(1, `new "Title" [flags]`),
		RunE: func(c *cobra.Command, argv []string) error {
			in.Title = argv[0]
			if c.Flags().Changed("points") {
				in.Points = &points
			}
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			t, err := s.Create(in)
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(t)
			}
			fmt.Fprintf(a.stdout, "%s\t%s\n", t.Code, t.Path)
			return nil
		},
	}
	f := c.Flags()
	f.StringVar(&in.Type, "type", "", "feature, task, bug or epic (default feature)")
	f.StringVar(&in.Priority, "priority", "", "Highest, High, Medium, Low or Lowest (default Medium)")
	f.StringVar(&in.Assignee, "assignee", "", "roster handle")
	f.IntVar(&points, "points", 0, "story points")
	f.StringVar(&in.Due, "due", "", "due date, YYYY-MM-DD")
	f.StringVar(&in.Parent, "parent", "", "code of the parent epic")
	f.StringArrayVar(&in.Labels, "label", nil, "label (repeatable)")
	return c
}
```

- [x] **Step 7: Write `internal/cli/show.go`**

```go
package cli

import (
	"fmt"
	"strconv"
	"strings"
	"text/tabwriter"

	"github.com/spf13/cobra"
)

func (a *app) showCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "show CODE",
		Short: "Print a ticket's fields, hash and body",
		Args:  args(1, "show CODE"),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			t, err := s.Get(argv[0])
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(t)
			}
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
			if err := w.Flush(); err != nil {
				return err
			}
			fmt.Fprintf(a.stdout, "\n%s", t.Body)
			return nil
		},
	}
}
```

- [x] **Step 8: Write `internal/cli/find.go`**

```go
package cli

import (
	"fmt"

	"github.com/spf13/cobra"
)

func (a *app) findCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "find CODE",
		Short: "Print a ticket's column and path",
		Args:  args(1, "find CODE"),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			t, err := s.Get(argv[0])
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(map[string]string{"code": t.Code, "column": t.Column, "path": t.Path})
			}
			fmt.Fprintf(a.stdout, "%s\t%s\n", t.Column, t.Path)
			return nil
		},
	}
}
```

- [x] **Step 9: Run them, watch them pass:** `go test ./cmd/diskette/` PASSES (both `TestScripts/create` and `TestParallelCreatesMintDistinctCodes`).
- [x] **Step 10: Commit:** `gofmt -l . && go vet ./... && go test ./... && git add -A && git commit -m "feat: add the init, new, show and find commands"`.

### Testing

- [x] **Unit** · `internal/config/config_test.go`: init writes config, sequence, state `.gitignore` and column folders, seeds `ada-lovelace` from git, `Find` works from a subfolder, a second init and a `sprints` column are validation errors, `Find` outside a project names `diskette init`. `internal/store/store_test.go`: a rewrite keeps order, comments and `size: M`; `title: Fix: the parser` reads leniently and is rewritten as valid YAML; CRLF parses; a stale hash is a conflict; slugs; `ABC-9999` sorts before `ABC-10000`; `LoadTicket` and `API` give the relative path, labels, points and hash. `internal/lock/lock_test.go`: a second writer waits for the timeout then gets `lock_busy`. `internal/index/index_test.go`: refresh reports added, updated, moved and removed codes; list filters, searches and hides archived; a schema mismatch rebuilds. `internal/domain/domain_test.go`: create writes the template and fields, mints `ABC-0001` then `ABC-0002`, validation hints, epic-only parents, project template override.
- [x] **Feature** · `cmd/diskette/testdata/create.txtar`: `init` (roster from git, refuses twice), `new` (file, frontmatter, template), `show` (text and JSON), `find`, an unknown code. `cmd/diskette/main_test.go` `TestParallelCreatesMintDistinctCodes`: twenty parallel `new` processes print twenty distinct codes and leave `sequence` at 20.
- [x] **Verification** · Spec VP-3 (concurrency and the lock): tick only after the parallel test reports twenty distinct codes and `sequence` at 20, and a `new` run while another process holds `.diskette/lock` exits 4 after about 5 s (checked in the Manual below).

##### Manual *(covers VP-3)*
1. `cd /home/user/diskette && go build -o dist/ ./cmd/diskette`
2. `export DSK=/home/user/diskette/dist/diskette && rm -rf /tmp/dsk-vp3 && mkdir /tmp/dsk-vp3 && cd /tmp/dsk-vp3 && $DSK init --key ABC`
3. `for i in $(seq 1 20); do $DSK new "Ticket $i" & done; wait`
4. `ls docs/dev/backlog | sort | uniq -d` and expect no output, `ls docs/dev/backlog | wc -l` and expect `21` (20 folders and `.gitkeep`), `cat .diskette/sequence` and expect `20`.
5. `flock .diskette/lock sleep 8 & sleep 1; time $DSK new "Blocked"; echo "exit $?"` and expect `error: another diskette process is writing`, `exit 4`, and a real time of about 5 s.
6. Cleanup: `cd /home/user/diskette && rm -rf /tmp/dsk-vp3 dist`.

---

## Phase 3: Change, list and publish tickets

`edit`, `move`, `delete`, `list`, `build` and `check` complete the ticket lifecycle on the CLI, with edits made outside Diskette picked up on the next read and the documented error contract. It ships alone: every acceptance criterion is provable from the CLI.

### Task 8: Edit

**Files:**
- Create: `internal/domain/update.go`, `internal/cli/edit.go`
- Modify: `internal/cli/root.go` (register `a.editCmd()`), `internal/domain/domain_test.go`
- Test: `cmd/diskette/testdata/edit.txtar`

**Interfaces:**
- Consumes: `(*Service).mutate(fn func() error) error`, `(*Service).load(code string) (*store.Ticket, error)`, `(*Service).stamp() string`, `checkTitle`, `(*Service).checkType`, `checkPriority`, `(*Service).checkAssignee`, `checkDue`, `checkPoints`, `(*Service).checkParent(parent, childType string) error`, `first(errs ...error) error`, `store.Write(path string, data []byte, expectedHash string) (string, error)`, `(*store.Doc).Set/SetInt/SetTime/SetList/Get/Bytes`.
- Produces: `domain.Edit{Title, Type, Priority, Assignee, Due, Parent, Body *string; Points *int; Labels *[]string; ExpectedHash string}`, `(*Service).Update(code string, e domain.Edit) (api.Ticket, error)`.
- Produces: `diskette edit CODE [--title] [--type] [--priority] [--assignee] [--points] [--due] [--parent] [--label L]... [--body TEXT|-] [--body-file F] [--expected-hash H]`.

- [x] **Step 1: Write the failing tests.** Append to `internal/domain/domain_test.go`:

```go
func TestUpdateSetsOnlyTheGivenFieldsAndKeepsUnknownOnes(t *testing.T) {
	s := setup(t)
	ticket, err := s.Create(NewTicket{Title: "Cache the config"})
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(s.Config().Dir, filepath.FromSlash(ticket.Path))
	file := read(t, s, ticket.Path)
	if err := os.WriteFile(path, []byte(strings.Replace(file, "priority: Medium\n", "priority: Medium # agreed in planning\nsize: M\n", 1)), 0o644); err != nil {
		t.Fatal(err)
	}
	priority, labels := "High", []string{"perf", "cache"}
	updated, err := s.Update(ticket.Code, Edit{Priority: &priority, Labels: &labels})
	if err != nil {
		t.Fatal(err)
	}
	file = read(t, s, updated.Path)
	for _, want := range []string{"title: Cache the config\n", "priority: High # agreed in planning\n", "size: M\n", "labels: [perf, cache]\n"} {
		if !strings.Contains(file, want) {
			t.Errorf("missing %q in:\n%s", want, file)
		}
	}
}

func TestUpdateRefusesAStaleHash(t *testing.T) {
	s := setup(t)
	ticket, err := s.Create(NewTicket{Title: "Cache the config"})
	if err != nil {
		t.Fatal(err)
	}
	title := "Cache the resolved config"
	if _, err := s.Update(ticket.Code, Edit{Title: &title, ExpectedHash: "stale"}); fail.As(err).Kind != fail.Conflict {
		t.Errorf("got %v", err)
	}
	if _, err := s.Update(ticket.Code, Edit{Title: &title, ExpectedHash: ticket.Hash}); err != nil {
		t.Errorf("current hash: %v", err)
	}
}
```

`cmd/diskette/testdata/edit.txtar`:

```
diskette init --key ABC
diskette new 'Cache the config'

# edit sets only the given fields
diskette edit ABC-0001 --title 'Cache the resolved config' --priority Highest --label perf --label cache
grep '^title: Cache the resolved config$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
grep '^priority: Highest$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
grep '^labels: \[perf, cache\]$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
grep '^type: feature$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md

# --body - replaces the body from stdin
stdin body.txt
diskette edit ABC-0001 --body -
grep 'Read the config once per request.' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
! grep '### User Story' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md

# a hand-written ticket with an unquoted colon in its title and a field diskette does not know
mkdir docs/dev/todo/ABC-0007
cp lenient.md docs/dev/todo/ABC-0007/ABC-0007-ticket-fix-the-parser.md
diskette show ABC-0007
stdout 'title +Fix: the parser'
diskette edit ABC-0007 --priority Low
grep '^title: ''Fix: the parser''$' docs/dev/todo/ABC-0007/ABC-0007-ticket-fix-the-parser.md
grep '^size: M$' docs/dev/todo/ABC-0007/ABC-0007-ticket-fix-the-parser.md
grep '^priority: Low$' docs/dev/todo/ABC-0007/ABC-0007-ticket-fix-the-parser.md

-- body.txt --
Read the config once per request.
-- lenient.md --
---
title: Fix: the parser
priority: High
size: M
---

The old tracker wrote this title unquoted.
```

- [x] **Step 2: Run them, watch them fail:** `go test ./internal/domain/ ./cmd/diskette/` FAILS: domain with `undefined: Edit`, the script with `unknown command "edit"`.
- [x] **Step 3: Write `internal/domain/update.go`**

```go
package domain

import (
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

// Edit names the fields to change; nil leaves a field as it is. An empty Assignee, Due or Parent clears it.
type Edit struct {
	Title, Type, Priority, Assignee, Due, Parent, Body *string
	Points                                             *int
	Labels                                             *[]string
	// ExpectedHash, when set, must match the file's current hash.
	ExpectedHash string
}

// Update rewrites the given fields and stamps updated. The file name keeps the subject it was created with.
func (s *Service) Update(code string, e Edit) (api.Ticket, error) {
	err := s.mutate(func() error {
		t, err := s.load(code)
		if err != nil {
			return err
		}
		d := t.Doc
		if e.ExpectedHash != "" && e.ExpectedHash != d.Hash {
			return fail.New(fail.Conflict, code+" changed since it was read", "its current hash is "+d.Hash)
		}
		typ, parent := d.Get("type"), d.Get("parent")
		if e.Type != nil {
			typ = *e.Type
		}
		if e.Parent != nil {
			parent = *e.Parent
		}
		checks := []error{}
		if e.Title != nil {
			checks = append(checks, checkTitle(*e.Title))
		}
		if e.Type != nil {
			checks = append(checks, s.checkType(typ))
		}
		if e.Priority != nil {
			checks = append(checks, checkPriority(*e.Priority))
		}
		if e.Assignee != nil {
			checks = append(checks, s.checkAssignee(*e.Assignee))
		}
		if e.Due != nil {
			checks = append(checks, checkDue(*e.Due))
		}
		checks = append(checks, checkPoints(e.Points))
		if e.Type != nil || e.Parent != nil {
			checks = append(checks, s.checkParent(parent, typ))
		}
		if err := first(checks...); err != nil {
			return err
		}

		if e.Title != nil {
			d.Set("title", *e.Title)
		}
		if e.Type != nil {
			d.Set("type", typ)
		}
		if e.Priority != nil {
			d.Set("priority", *e.Priority)
		}
		if e.Assignee != nil {
			d.Set("assignee", *e.Assignee)
		}
		if e.Points != nil {
			d.SetInt("points", *e.Points)
		}
		if e.Due != nil {
			d.SetTime("due", *e.Due)
		}
		if e.Parent != nil {
			d.Set("parent", parent)
		}
		if e.Labels != nil {
			d.SetList("labels", *e.Labels)
		}
		if e.Body != nil {
			body := "\n" + strings.TrimPrefix(*e.Body, "\n")
			if !strings.HasSuffix(body, "\n") {
				body += "\n"
			}
			d.Body = body
		}
		d.SetTime("updated", s.stamp())
		data, err := d.Bytes()
		if err != nil {
			return err
		}
		_, err = store.Write(t.Path, data, d.Hash)
		return err
	})
	if err != nil {
		return api.Ticket{}, err
	}
	return s.Get(code)
}
```

- [x] **Step 4: Write `internal/cli/edit.go`** and add `a.editCmd()` to `root.AddCommand` in `internal/cli/root.go`.

```go
package cli

import (
	"fmt"
	"io"
	"os"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) editCmd() *cobra.Command {
	var title, typ, priority, assignee, due, parent, body, bodyFile, expected string
	var points int
	var labels []string
	c := &cobra.Command{
		Use:   "edit CODE [flags]",
		Short: "Change a ticket's fields or body",
		Args:  args(1, "edit CODE [flags]"),
		RunE: func(c *cobra.Command, argv []string) error {
			f := c.Flags()
			changed := func(name string, v *string) *string {
				if f.Changed(name) {
					return v
				}
				return nil
			}
			e := domain.Edit{
				Title: changed("title", &title), Type: changed("type", &typ), Priority: changed("priority", &priority),
				Assignee: changed("assignee", &assignee), Due: changed("due", &due), Parent: changed("parent", &parent),
				ExpectedHash: expected,
			}
			if f.Changed("points") {
				e.Points = &points
			}
			if f.Changed("label") {
				e.Labels = &labels
			}
			switch {
			case f.Changed("body") && body == "-":
				data, err := io.ReadAll(a.stdin)
				if err != nil {
					return err
				}
				text := string(data)
				e.Body = &text
			case f.Changed("body"):
				e.Body = &body
			case f.Changed("body-file"):
				data, err := os.ReadFile(bodyFile)
				if err != nil {
					return err
				}
				text := string(data)
				e.Body = &text
			}
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			t, err := s.Update(argv[0], e)
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(t)
			}
			fmt.Fprintf(a.stdout, "%s\t%s\n", t.Code, t.Path)
			return nil
		},
	}
	f := c.Flags()
	f.StringVar(&title, "title", "", "new title (the file name keeps its subject)")
	f.StringVar(&typ, "type", "", "feature, task, bug or epic")
	f.StringVar(&priority, "priority", "", "Highest, High, Medium, Low or Lowest")
	f.StringVar(&assignee, "assignee", "", `roster handle, or "" to unassign`)
	f.IntVar(&points, "points", 0, "story points")
	f.StringVar(&due, "due", "", `due date YYYY-MM-DD, or "" to clear`)
	f.StringVar(&parent, "parent", "", `code of the parent epic, or "" to clear`)
	f.StringArrayVar(&labels, "label", nil, "label, repeatable; replaces the list")
	f.StringVar(&body, "body", "", `new body, or "-" to read it from stdin`)
	f.StringVar(&bodyFile, "body-file", "", "read the new body from this file")
	f.StringVar(&expected, "expected-hash", "", "refuse the edit when the file's hash differs")
	return c
}
```

- [x] **Step 5: Run them, watch them pass:** `go test ./internal/domain/ ./cmd/diskette/` PASSES. If the lenient rewrite quotes the title with double quotes, the YAML is still valid: change the `grep` in `edit.txtar` to `'^title: "Fix: the parser"$'`.
- [x] **Step 6: Commit:** `gofmt -l . && go vet ./... && go test ./... && git add -A && git commit -m "feat: edit ticket fields and bodies with hash checks"`.

### Task 9: Move and delete

**Files:**
- Create: `internal/domain/move.go`, `internal/cli/move.go`, `internal/cli/delete.go`
- Modify: `internal/cli/root.go` (register `a.moveCmd()`, `a.deleteCmd()`), `internal/domain/domain_test.go`
- Test: `cmd/diskette/testdata/move.txtar`

**Interfaces:**
- Consumes: `(*Service).mutate`, `(*Service).load(code string) (*store.Ticket, error)`, `(*Service).Get(code string) (api.Ticket, error)`, `(*Service).checkColumn(value string) error`, `(*Service).stamp() string`, `(*index.Index).Refresh()`, `(*index.Index).List(index.Query{Columns: []string{column}, All: true})`, `config.IsResolved(name string) bool`, `store.Write`, `store.Rename(from, to string) error`.
- Produces: `(*Service).Move(code, column string, pos *int) (api.Ticket, error)`, `(*Service).Archive(code string) (api.Ticket, error)`, `(*Service).Remove(code string) error`.
- Produces: `diskette move CODE COLUMN [--index N]`, `diskette delete CODE [--hard] [--yes]`.

- [x] **Step 1: Write the failing tests.** Append to `internal/domain/domain_test.go` (add `"slices"` to its imports and `"github.com/lioneil/diskette/internal/index"`):

```go
func TestMoveStampsResolvedAndReordersTheLane(t *testing.T) {
	s := setup(t)
	for _, title := range []string{"First", "Second", "Third"} {
		if _, err := s.Create(NewTicket{Title: title}); err != nil {
			t.Fatal(err)
		}
	}
	done, err := s.Move("ABC-0001", "done", nil)
	if err != nil {
		t.Fatal(err)
	}
	if done.Column != "done" || done.Resolved != "2026-10-27T14:02:00+08:00" {
		t.Fatalf("got %+v", done)
	}
	back, err := s.Move("ABC-0001", "backlog", nil)
	if err != nil || back.Resolved != "" {
		t.Fatalf("got %+v %v", back, err)
	}
	top := 0
	if _, err := s.Move("ABC-0003", "backlog", &top); err != nil {
		t.Fatal(err)
	}
	lane, err := s.List(index.Query{Columns: []string{"backlog"}})
	if err != nil {
		t.Fatal(err)
	}
	var codes []string
	for _, ticket := range lane {
		codes = append(codes, ticket.Code)
	}
	if !slices.Equal(codes, []string{"ABC-0003", "ABC-0001", "ABC-0002"}) {
		t.Errorf("lane %v", codes)
	}
}

func TestArchiveThenRemove(t *testing.T) {
	s := setup(t)
	ticket, err := s.Create(NewTicket{Title: "Old idea"})
	if err != nil {
		t.Fatal(err)
	}
	archived, err := s.Archive(ticket.Code)
	if err != nil || archived.Column != "archived" || archived.Resolved == "" {
		t.Fatalf("got %+v %v", archived, err)
	}
	if err := s.Remove(ticket.Code); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(s.Config().TicketsDir(), "archived", ticket.Code)); !os.IsNotExist(err) {
		t.Errorf("folder still there: %v", err)
	}
	if _, err := s.Get(ticket.Code); fail.As(err).Kind != fail.NotFound {
		t.Errorf("get after remove: %v", err)
	}
}
```

`cmd/diskette/testdata/move.txtar`:

```
diskette init --key ABC
diskette new 'First'
diskette new 'Second'
diskette new 'Third'

# moving into a resolved column stamps resolved, moving out clears it
diskette move ABC-0001 done
exists docs/dev/done/ABC-0001/ABC-0001-ticket-first.md
! exists docs/dev/backlog/ABC-0001
grep '^resolved: ' docs/dev/done/ABC-0001/ABC-0001-ticket-first.md
diskette move ABC-0001 backlog
! grep '^resolved:' docs/dev/backlog/ABC-0001/ABC-0001-ticket-first.md

# --index places the ticket in its lane and renumbers order
diskette move ABC-0003 backlog --index 0
grep '^order: 1$' docs/dev/backlog/ABC-0003/ABC-0003-ticket-third.md
grep '^order: 2$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-first.md
grep '^order: 3$' docs/dev/backlog/ABC-0002/ABC-0002-ticket-second.md

# an unknown column suggests the nearest
! diskette move ABC-0001 dne
stderr 'did you mean done'

# delete archives
diskette delete ABC-0002
stdout 'archived ABC-0002'
exists docs/dev/archived/ABC-0002/ABC-0002-ticket-second.md

# delete --hard asks first and keeps the ticket on no
stdin no.txt
diskette delete ABC-0002 --hard
stdout 'kept ABC-0002'
exists docs/dev/archived/ABC-0002
stdin yes.txt
diskette delete ABC-0002 --hard
stdout 'deleted ABC-0002'
! exists docs/dev/archived/ABC-0002
! diskette delete ABC-0001 --hard --json
stdout '"code":"validation"'

-- no.txt --
n
-- yes.txt --
y
```

- [x] **Step 2: Run them, watch them fail:** `go test ./internal/domain/ ./cmd/diskette/` FAILS: domain with `s.Move undefined`, the script with `unknown command "move"`.
- [x] **Step 3: Write `internal/domain/move.go`**

```go
package domain

import (
	"os"
	"path/filepath"
	"slices"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/store"
)

// Move puts a ticket in column and, when pos is set, at that 0-based position in the column's lane.
func (s *Service) Move(code, column string, pos *int) (api.Ticket, error) {
	err := s.mutate(func() error {
		if err := s.checkColumn(column); err != nil {
			return err
		}
		t, err := s.load(code)
		if err != nil {
			return err
		}
		if t.Column != column {
			if err := s.relocate(t, column); err != nil {
				return err
			}
		}
		if pos == nil {
			return nil
		}
		if _, err := s.ix.Refresh(); err != nil {
			return err
		}
		return s.reorder(code, column, *pos)
	})
	if err != nil {
		return api.Ticket{}, err
	}
	return s.Get(code)
}

// relocate renames the ticket folder into column, stamping resolved when it enters a resolved column
// and clearing it when it leaves one.
func (s *Service) relocate(t *store.Ticket, column string) error {
	target := filepath.Join(s.cfg.TicketsDir(), column, t.Code)
	if _, err := os.Stat(target); err == nil {
		return fail.New(fail.Validation, t.Code+" already has a folder in "+column, "")
	}
	if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
		return err
	}
	if err := store.Rename(filepath.Dir(t.Path), target); err != nil {
		return err
	}
	d := t.Doc
	switch from, to := s.cfg.IsResolved(t.Column), s.cfg.IsResolved(column); {
	case !from && to:
		d.SetTime("resolved", s.stamp())
	case from && !to:
		d.Delete("resolved")
	}
	d.SetTime("updated", s.stamp())
	data, err := d.Bytes()
	if err != nil {
		return err
	}
	_, err = store.Write(filepath.Join(target, filepath.Base(t.Path)), data, d.Hash)
	return err
}

// reorder places code at pos in column's lane and rewrites order as 1 to n where it changed.
func (s *Service) reorder(code, column string, pos int) error {
	lane, err := s.ix.List(index.Query{Columns: []string{column}, All: true})
	if err != nil {
		return err
	}
	orders := map[string]*int{}
	codes := []string{}
	for _, t := range lane {
		orders[t.Code] = t.Order
		if t.Code != code {
			codes = append(codes, t.Code)
		}
	}
	codes = slices.Insert(codes, min(max(pos, 0), len(codes)), code)
	for i, c := range codes {
		want := i + 1
		if o := orders[c]; o != nil && *o == want {
			continue
		}
		t, err := s.load(c)
		if err != nil {
			return err
		}
		t.Doc.SetInt("order", want)
		data, err := t.Doc.Bytes()
		if err != nil {
			return err
		}
		if _, err := store.Write(t.Path, data, t.Doc.Hash); err != nil {
			return err
		}
	}
	return nil
}

// Archive moves a ticket to the archived column.
func (s *Service) Archive(code string) (api.Ticket, error) { return s.Move(code, "archived", nil) }

// Remove deletes a ticket's folder.
func (s *Service) Remove(code string) error {
	return s.mutate(func() error {
		t, err := s.Get(code)
		if err != nil {
			return err
		}
		return os.RemoveAll(filepath.Dir(filepath.Join(s.cfg.Dir, filepath.FromSlash(t.Path))))
	})
}
```

- [x] **Step 4: Write `internal/cli/move.go`**

```go
package cli

import (
	"fmt"

	"github.com/spf13/cobra"
)

func (a *app) moveCmd() *cobra.Command {
	var pos int
	c := &cobra.Command{
		Use:   "move CODE COLUMN",
		Short: "Move a ticket to a column, optionally to a position in it",
		Args:  args(2, "move CODE COLUMN [--index N]"),
		RunE: func(c *cobra.Command, argv []string) error {
			var p *int
			if c.Flags().Changed("index") {
				p = &pos
			}
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			t, err := s.Move(argv[0], argv[1], p)
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(t)
			}
			fmt.Fprintf(a.stdout, "%s\t%s\n", t.Code, t.Path)
			return nil
		},
	}
	c.Flags().IntVar(&pos, "index", 0, "0-based position in the column")
	return c
}
```

- [x] **Step 5: Write `internal/cli/delete.go`** and add `a.moveCmd(), a.deleteCmd()` to `root.AddCommand` in `internal/cli/root.go`.

```go
package cli

import (
	"bufio"
	"fmt"
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/fail"
)

func (a *app) deleteCmd() *cobra.Command {
	var hard, yes bool
	c := &cobra.Command{
		Use:   "delete CODE",
		Short: "Archive a ticket, or remove its folder with --hard",
		Args:  args(1, "delete CODE [--hard [--yes]]"),
		RunE: func(_ *cobra.Command, argv []string) error {
			code := argv[0]
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			if !hard {
				t, err := s.Archive(code)
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(t)
				}
				fmt.Fprintf(a.stdout, "archived %s\n", t.Code)
				return nil
			}
			if _, err := s.Get(code); err != nil {
				return err
			}
			if !yes {
				if a.json {
					return fail.New(fail.Validation, "delete --hard with --json needs --yes", "")
				}
				fmt.Fprintf(a.stdout, "Delete %s and its folder? [y/N] ", code)
				line, _ := bufio.NewReader(a.stdin).ReadString('\n')
				if answer := strings.ToLower(strings.TrimSpace(line)); answer != "y" && answer != "yes" {
					fmt.Fprintf(a.stdout, "kept %s\n", code)
					return nil
				}
			}
			if err := s.Remove(code); err != nil {
				return err
			}
			if a.json {
				return a.printJSON(map[string]string{"deleted": code})
			}
			fmt.Fprintf(a.stdout, "deleted %s\n", code)
			return nil
		},
	}
	c.Flags().BoolVar(&hard, "hard", false, "remove the ticket folder instead of archiving")
	c.Flags().BoolVar(&yes, "yes", false, "skip the confirmation")
	return c
}
```

- [x] **Step 6: Run them, watch them pass:** `go test ./internal/domain/ ./cmd/diskette/` PASSES.
- [x] **Step 7: Commit:** `gofmt -l . && go vet ./... && go test ./... && git add -A && git commit -m "feat: move, reorder, archive and delete tickets"`.

### Task 10: List

**Files:**
- Create: `internal/cli/list.go`, `internal/cli/table.go`, `internal/domain/board.go` (only `Rank` in this task)
- Modify: `internal/cli/root.go` (register `a.listCmd()`)
- Test: `internal/cli/table_test.go`, `cmd/diskette/testdata/list.txtar`, `cmd/diskette/testdata/external.txtar`

**Interfaces:**
- Consumes: `index.Query{Columns, Types, Priorities, Assignees, Labels []string; Text string; All bool}`, `(*Service).List(q index.Query) ([]api.Ticket, error)`, `fail.Suggest(value string, options []string) string`.
- Produces: `domain.Rank(priority string) int` (Highest 1 to Lowest 5, Medium for missing), `cli.parseQuery(argv []string, all bool) (index.Query, error)`, `cli.writeTable(w io.Writer, tickets []api.Ticket) error`.
- Produces: `diskette list [QUERY...] [--all]`.

- [x] **Step 1: Add the module:** `go get golang.org/x/term@latest`.
- [x] **Step 2: Write the failing tests.** `internal/cli/table_test.go`:

```go
package cli

import (
	"bytes"
	"slices"
	"strings"
	"testing"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
)

func TestTableIsBorderlessAndAligned(t *testing.T) {
	var out bytes.Buffer
	err := writeTable(&out, []api.Ticket{
		{Code: "ABC-0001", Priority: "High", Column: "backlog", Assignee: "ada", Title: "Cache the config"},
		{Code: "ABC-0002", Column: "todo", Title: "Ship it"},
	})
	if err != nil {
		t.Fatal(err)
	}
	want := "ID        P  STATUS   ASSIGNEE  TITLE\n" +
		"ABC-0001  2  backlog  ada       Cache the config\n" +
		"ABC-0002  3  todo" + strings.Repeat(" ", 15) + "Ship it\n"
	if out.String() != want {
		t.Errorf("got:\n%q\nwant:\n%q", out.String(), want)
	}
}

func TestParseQuery(t *testing.T) {
	q, err := parseQuery([]string{"status=todo", "label=perf", "label=parser", "cache", "config"}, false)
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(q.Columns, []string{"todo"}) || !slices.Equal(q.Labels, []string{"perf", "parser"}) || q.Text != "cache config" {
		t.Errorf("got %+v", q)
	}
	if _, err := parseQuery([]string{"staus=todo"}, false); fail.As(err).Hint != "did you mean status?" {
		t.Errorf("unknown key: %v", err)
	}
}
```

`cmd/diskette/testdata/list.txtar`:

```
exec git init -q
exec git config user.email ada@example.com
diskette init --key ABC
diskette new 'Cache the config' --priority High --assignee ada --label perf
diskette new 'Fix the parser' --type bug --label parser
diskette new 'Ship the release' --type task
diskette move ABC-0003 done
diskette new 'Old idea'
diskette delete ABC-0004

# the table: header, rows in column order, archived hidden
diskette list
stdout '^ID +P +STATUS +ASSIGNEE +TITLE$'
stdout '^ABC-0001 +2 +backlog +ada +Cache the config$'
stdout '^ABC-0003 +3 +done +Ship the release$'
! stdout 'ABC-0004'

# keys AND across each other and OR within one key
diskette list type=bug
stdout 'ABC-0002'
! stdout 'ABC-0001'
diskette list label=perf label=parser
stdout 'ABC-0001'
stdout 'ABC-0002'
diskette list assignee=ada priority=High
stdout 'ABC-0001'
! stdout 'ABC-0002'
diskette list status=done
stdout 'ABC-0003'
! stdout 'ABC-0001'

# free text matches words by prefix
diskette list pars
stdout 'ABC-0002'
! stdout 'ABC-0001'

# hidden columns show with --all or when named
diskette list --all
stdout 'ABC-0004'
diskette list status=archived
stdout 'ABC-0004'

# JSON leaves out the body
diskette list --json type=bug
stdout '"code":"ABC-0002"'
! stdout '"body"'

# an unknown key suggests the nearest one
! diskette list staus=done
stderr 'unknown query key staus'
stderr 'did you mean status'
```

`cmd/diskette/testdata/external.txtar`:

```
diskette init --key ABC
diskette new 'Cache the config'
diskette new 'Fix the parser'
diskette new 'Ship it'
diskette list
stdout 'Cache the config'

# an editor rewrites one ticket, someone adds a folder by hand and deletes another
cp edited.md docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
mkdir docs/dev/todo/ABC-0009
cp added.md docs/dev/todo/ABC-0009/ABC-0009-ticket-added-by-hand.md
rm docs/dev/backlog/ABC-0003

diskette list
stdout 'Cache the resolved config'
stdout '^ABC-0009 +3 +todo +Added by hand$'
! stdout 'ABC-0003'
diskette show ABC-0001
stdout 'title +Cache the resolved config'

-- edited.md --
---
title: Cache the resolved config
type: feature
priority: Medium
---

Edited in a text editor.
-- added.md --
---
title: Added by hand
type: task
---
```

- [x] **Step 3: Run them, watch them fail:** `go test ./internal/cli/ ./cmd/diskette/` FAILS: cli with `undefined: writeTable`, the scripts with `unknown command "list"`.
- [x] **Step 4: Write `internal/domain/board.go`** (Task 11 adds the board itself to this file)

```go
package domain

var ranks = map[string]int{"Highest": 1, "High": 2, "Medium": 3, "Low": 4, "Lowest": 5}

// Rank is the priority as a number, Highest 1 to Lowest 5, with Medium for a missing or unknown priority.
func Rank(priority string) int {
	if r, ok := ranks[priority]; ok {
		return r
	}
	return 3
}
```

- [x] **Step 5: Write `internal/cli/table.go`**

```go
package cli

import (
	"io"
	"os"
	"strconv"
	"strings"
	"unicode/utf8"

	"golang.org/x/term"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
)

const (
	bold  = "\x1b[1m"
	dim   = "\x1b[2m"
	reset = "\x1b[0m"
)

// writeTable prints tickets borderless: ID  P  STATUS  ASSIGNEE  TITLE. On a terminal without NO_COLOR,
// the header and codes are bold, the status dimmed and the title cut to the terminal width.
func writeTable(w io.Writer, tickets []api.Ticket) error {
	color, width := terminal(w)
	rows := [][]string{{"ID", "P", "STATUS", "ASSIGNEE", "TITLE"}}
	for _, t := range tickets {
		rows = append(rows, []string{t.Code, strconv.Itoa(domain.Rank(t.Priority)), t.Column, t.Assignee, t.Title})
	}
	widths := make([]int, 4)
	for _, r := range rows {
		for i := range widths {
			widths[i] = max(widths[i], utf8.RuneCountInString(r[i]))
		}
	}
	room := 0
	if width > 0 {
		room = max(width-(widths[0]+widths[1]+widths[2]+widths[3]+8), 10)
	}
	var b strings.Builder
	for n, r := range rows {
		for i := range widths {
			text, gap := r[i], strings.Repeat(" ", widths[i]-utf8.RuneCountInString(r[i])+2)
			if color && (n == 0 || i == 0) {
				text = bold + text + reset
			} else if color && i == 2 {
				text = dim + text + reset
			}
			b.WriteString(text + gap)
		}
		title := r[4]
		if room > 0 && utf8.RuneCountInString(title) > room {
			title = string([]rune(title)[:room-1]) + "…"
		}
		if color && n == 0 {
			title = bold + title + reset
		}
		b.WriteString(title + "\n")
	}
	_, err := io.WriteString(w, b.String())
	return err
}

// terminal reports whether w takes colour and its width: false and 0 unless w is a terminal and NO_COLOR is unset.
func terminal(w io.Writer) (bool, int) {
	f, ok := w.(*os.File)
	if !ok || os.Getenv("NO_COLOR") != "" || !term.IsTerminal(int(f.Fd())) {
		return false, 0
	}
	width, _, err := term.GetSize(int(f.Fd()))
	if err != nil {
		return true, 0
	}
	return true, width
}
```

- [x] **Step 6: Write `internal/cli/list.go`** and add `a.listCmd()` to `root.AddCommand` in `internal/cli/root.go`.

```go
package cli

import (
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
)

var queryKeys = []string{"status", "column", "type", "priority", "assignee", "label"}

func (a *app) listCmd() *cobra.Command {
	var all bool
	c := &cobra.Command{
		Use:   "list [QUERY...]",
		Short: "List tickets",
		Long:  "Each QUERY term is key=value (status, column, type, priority, assignee, label) or free text. Repeating a key matches any of its values; different keys must all match.",
		RunE: func(_ *cobra.Command, argv []string) error {
			q, err := parseQuery(argv, all)
			if err != nil {
				return err
			}
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			tickets, err := s.List(q)
			if err != nil {
				return err
			}
			if a.json {
				if tickets == nil {
					tickets = []api.Ticket{}
				}
				for i := range tickets {
					tickets[i].Body = ""
				}
				return a.printJSON(tickets)
			}
			return writeTable(a.stdout, tickets)
		},
	}
	c.Flags().BoolVar(&all, "all", false, "include hidden columns such as archived")
	return c
}

func parseQuery(argv []string, all bool) (index.Query, error) {
	q := index.Query{All: all}
	var words []string
	for _, arg := range argv {
		key, value, ok := strings.Cut(arg, "=")
		if !ok {
			words = append(words, arg)
			continue
		}
		switch key {
		case "status", "column":
			q.Columns = append(q.Columns, value)
		case "type":
			q.Types = append(q.Types, value)
		case "priority":
			q.Priorities = append(q.Priorities, value)
		case "assignee":
			q.Assignees = append(q.Assignees, value)
		case "label":
			q.Labels = append(q.Labels, value)
		default:
			return q, fail.New(fail.Validation, "unknown query key "+key, fail.Suggest(key, queryKeys))
		}
	}
	q.Text = strings.Join(words, " ")
	return q, nil
}
```

- [x] **Step 7: Run them, watch them pass:** `go test ./internal/cli/ ./cmd/diskette/` PASSES.
- [x] **Step 8: Commit:** `gofmt -l . && go vet ./... && go test ./... && git add -A && git commit -m "feat: list tickets with filters, free text and a borderless table"`.

### Task 11: Build and check the board file

**Files:**
- Modify: `internal/domain/board.go`, `internal/domain/domain_test.go`, `internal/cli/root.go` (register `a.buildCmd()`, `a.checkCmd()`)
- Create: `internal/cli/board.go`
- Test: `cmd/diskette/testdata/board.txtar`

**Interfaces:**
- Consumes: `(*index.Index).List(index.Query{All: true}) ([]api.Ticket, error)`, `(*Service).mutate`, `store.Write(path string, data []byte, expectedHash string) (string, error)`, `domain.Rank(priority string) int`, `fail.New`, `fail.Stale`.
- Produces: `(*Service).Board() (string, error)`, `(*Service).BoardPath() string`, `(*Service).Build() error`, `(*Service).Stale() (bool, error)`.
- Produces: `diskette build`, `diskette check`.

- [x] **Step 1: Write the failing tests.** Append to `internal/domain/domain_test.go`:

```go
func TestBoardListsEveryColumnAndGoesStale(t *testing.T) {
	s := setup(t)
	if _, err := s.Create(NewTicket{Title: "Fix | the parser", Priority: "High", Assignee: "ada"}); err != nil {
		t.Fatal(err)
	}
	if stale, err := s.Stale(); err != nil || !stale {
		t.Fatalf("before build: stale=%v err=%v", stale, err)
	}
	if err := s.Build(); err != nil {
		t.Fatal(err)
	}
	board := read(t, s, "docs/dev/DEVELOPMENT.md")
	for _, want := range []string{"## backlog\n", "## archived\n", "| [ABC-0001](backlog/ABC-0001/ABC-0001-ticket-fix-the-parser.md) | 2 | Fix \\| the parser | ada |\n", "No tickets.\n"} {
		if !strings.Contains(board, want) {
			t.Errorf("missing %q in:\n%s", want, board)
		}
	}
	if stale, err := s.Stale(); err != nil || stale {
		t.Errorf("after build: stale=%v err=%v", stale, err)
	}
}
```

`cmd/diskette/testdata/board.txtar`:

```
diskette init --key ABC
! diskette check
stderr 'DEVELOPMENT.md is stale'
diskette build
stdout 'wrote docs/dev/DEVELOPMENT.md'
diskette check
stdout 'up to date'

diskette new 'Cache the config' --priority High
! diskette check
diskette build
grep '^\| \[ABC-0001\]\(backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md\) \| 2 \| Cache the config \|' docs/dev/DEVELOPMENT.md
grep '^## archived$' docs/dev/DEVELOPMENT.md
diskette check
```

- [x] **Step 2: Run them, watch them fail:** `go test ./internal/domain/ ./cmd/diskette/` FAILS: domain with `s.Stale undefined`, the script with `unknown command "check"`.
- [x] **Step 3: Add the board to `internal/domain/board.go`** (keep `ranks` and `Rank`; add the imports and these functions)

```go
import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/store"
)

// BoardPath is the generated board file, DEVELOPMENT.md in the tickets folder.
func (s *Service) BoardPath() string { return filepath.Join(s.cfg.TicketsDir(), "DEVELOPMENT.md") }

// Board renders the board file from the index: one section per column in workflow order.
func (s *Service) Board() (string, error) {
	tickets, err := s.ix.List(index.Query{All: true})
	if err != nil {
		return "", err
	}
	var b strings.Builder
	b.WriteString("# Board\n\nGenerated by `diskette build` from the ticket files. Edit the tickets, not this file.\n")
	prefix := strings.TrimSuffix(s.cfg.Root, "/") + "/"
	for _, column := range s.cfg.Workflow.Columns {
		fmt.Fprintf(&b, "\n## %s\n\n", column)
		var rows []api.Ticket
		for _, t := range tickets {
			if t.Column == column {
				rows = append(rows, t)
			}
		}
		if len(rows) == 0 {
			b.WriteString("No tickets.\n")
			continue
		}
		b.WriteString("| ID | P | Title | Assignee |\n|---|---|---|---|\n")
		for _, t := range rows {
			fmt.Fprintf(&b, "| [%s](%s) | %d | %s | %s |\n", t.Code, strings.TrimPrefix(t.Path, prefix), Rank(t.Priority), strings.ReplaceAll(t.Title, "|", `\|`), t.Assignee)
		}
	}
	return b.String(), nil
}

// Build writes the board file under the repo lock.
func (s *Service) Build() error {
	return s.mutate(func() error {
		board, err := s.Board()
		if err != nil {
			return err
		}
		_, err = store.Write(s.BoardPath(), []byte(board), "")
		return err
	})
}

// Stale reports whether the board file differs from what Build would write. Callers refresh first.
func (s *Service) Stale() (bool, error) {
	board, err := s.Board()
	if err != nil {
		return false, err
	}
	current, err := os.ReadFile(s.BoardPath())
	if errors.Is(err, fs.ErrNotExist) {
		return true, nil
	}
	if err != nil {
		return false, err
	}
	return string(current) != board, nil
}
```

The domain test calls `s.Stale()` right after `Create`, which refreshed inside `mutate`, so the index is current.

- [x] **Step 4: Write `internal/cli/board.go`** and add `a.buildCmd(), a.checkCmd()` to `root.AddCommand` in `internal/cli/root.go`.

```go
package cli

import (
	"fmt"
	"path"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/fail"
)

func (a *app) buildCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "build",
		Short: "Write the board file, DEVELOPMENT.md",
		Args:  args(0, "build"),
		RunE: func(*cobra.Command, []string) error {
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			if err := s.Build(); err != nil {
				return err
			}
			rel := path.Join(s.Config().Root, "DEVELOPMENT.md")
			if a.json {
				return a.printJSON(map[string]string{"path": rel})
			}
			fmt.Fprintf(a.stdout, "wrote %s\n", rel)
			return nil
		},
	}
}

func (a *app) checkCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "check",
		Short: "Exit 1 when the board file is stale",
		Args:  args(0, "check"),
		RunE: func(*cobra.Command, []string) error {
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			stale, err := s.Stale()
			if err != nil {
				return err
			}
			if stale {
				return fail.New(fail.Stale, "DEVELOPMENT.md is stale (run diskette build)", "")
			}
			if a.json {
				return a.printJSON(map[string]bool{"stale": false})
			}
			fmt.Fprintln(a.stdout, "board is up to date")
			return nil
		},
	}
}
```

- [x] **Step 5: Run them, watch them pass:** `go test ./internal/domain/ ./cmd/diskette/` PASSES.
- [x] **Step 6: Commit:** `gofmt -l . && go vet ./... && go test ./... && git add -A && git commit -m "feat: generate and check the board file"`.

### Task 12: The error contract

**Files:**
- Test: `internal/cli/errors_test.go`

**Interfaces:**
- Consumes: `cli.Execute(args []string, stdin io.Reader, stdout, stderr io.Writer) int`, `lock.Acquire(stateDir string) (*lock.Lock, error)`, `lock.Timeout`.

- [x] **Step 1: Write the test** in `internal/cli/errors_test.go`

```go
package cli

import (
	"bytes"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/lioneil/diskette/internal/lock"
)

func run(t *testing.T, args ...string) (int, string, string) {
	t.Helper()
	var out, errOut bytes.Buffer
	code := Execute(args, strings.NewReader(""), &out, &errOut)
	return code, out.String(), errOut.String()
}

func TestExitCodesAndTheErrorShape(t *testing.T) {
	dir := t.TempDir()
	t.Chdir(dir)

	if code, _, stderr := run(t, "list"); code != 1 || !strings.Contains(stderr, "not a diskette project") {
		t.Errorf("outside a project: %d %q", code, stderr)
	}
	if code, _, _ := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatal("init failed")
	}
	if code, _, _ := run(t, "new", "Cache the config"); code != 0 {
		t.Fatal("new failed")
	}

	code, stdout, _ := run(t, "edit", "ABC-0001", "--priority", "Hihg", "--json")
	if code != 2 || !strings.Contains(stdout, `{"error":{"code":"validation","message":"priority \"Hihg\" is not valid","hint":"did you mean High?"}}`) {
		t.Errorf("validation: %d %s", code, stdout)
	}
	if code, _, stderr := run(t, "edit", "ABC-0001", "--title", "X", "--expected-hash", "stale"); code != 3 || !strings.Contains(stderr, "changed since it was read") {
		t.Errorf("conflict: %d %q", code, stderr)
	}
	if code, _, _ := run(t, "show", "ABC-0099"); code != 2 {
		t.Errorf("unknown code: %d", code)
	}
	if code, _, _ := run(t, "frobnicate"); code != 2 {
		t.Errorf("unknown command: %d", code)
	}

	lock.Timeout = 200 * time.Millisecond
	t.Cleanup(func() { lock.Timeout = 5 * time.Second })
	held, err := lock.Acquire(filepath.Join(dir, ".diskette"))
	if err != nil {
		t.Fatal(err)
	}
	defer held.Release()
	if code, _, stderr := run(t, "new", "Blocked"); code != 4 || !strings.Contains(stderr, "another diskette process is writing") {
		t.Errorf("lock busy: %d %q", code, stderr)
	}
}
```

- [x] **Step 2: Run it:** `go test ./internal/cli/ -run TestExitCodesAndTheErrorShape`. It PASSES when Tasks 1 to 11 match the spec's error table; any failure here is a bug in the command that returned the wrong kind, so fix that command (not the test) and re-run.
- [x] **Step 3: Run the whole suite:** `gofmt -l . && go vet ./... && go test ./...` prints nothing from `gofmt` and PASSES.
- [x] **Step 4: Commit:** `git add -A && git commit -m "test: pin exit codes and the JSON error shape"`.
- [x] **Step 5: Push and read CI:** `git push -u origin feature/DEV-0008-core-foundation`, then open https://github.com/lioneil/diskette/actions/workflows/ci.yml and expect the run for the pushed head to be green on `ubuntu-latest`, `macos-14` and `windows-latest`. A red run is fixed and pushed before any box below is ticked.

### Testing

- [x] **Unit** · `internal/domain/domain_test.go`: update keeps the line comment and `size: M` and replaces labels; a stale hash is a conflict; move stamps and clears `resolved` and `--index 0` reorders the lane to `ABC-0003, ABC-0001, ABC-0002`; archive then remove; the board lists every column, escapes `|`, and is stale before a build and current after. `internal/cli/table_test.go`: the exact borderless table; query parsing and the `staus` hint. `internal/cli/errors_test.go`: exit codes 1, 2, 3 and 4 and the one-line JSON error shape.
- [x] **Feature** · `cmd/diskette/testdata/edit.txtar` (fields, body from stdin, the lenient ticket keeps `size: M` and becomes valid YAML), `move.txtar` (resolved stamping, lane order, column hint, archive, hard delete with no and yes, `--json` needing `--yes`), `list.txtar` (table, each filter, free text, `--all`, `status=archived`, JSON without body, unknown key), `external.txtar` (an editor's rewrite, a hand-added folder and a hand-deleted one all show in the next `list` and `show`), `board.txtar` (`check` fails, `build`, `check` passes, a new ticket makes it stale again).
- [ ] **Verification** · Spec VP-1, VP-2, VP-4 and VP-5: tick only after the `verification` skill has driven each VP's Verified when against the built binary and the CI run on the pushed head is green on all three operating systems.

##### Manual *(covers VP-2, VP-4, VP-5)*
1. `cd /home/user/diskette && go build -o dist/ ./cmd/diskette && export DSK=/home/user/diskette/dist/diskette`
2. `rm -rf /tmp/dsk-vp2 && mkdir /tmp/dsk-vp2 && cd /tmp/dsk-vp2 && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && $DSK init --key ABC && git add -A && git commit -qm init`
3. `$DSK new "Cache the config" --assignee ada && git status --porcelain` and expect `?? docs/dev/backlog/ABC-0001/` and ` M .diskette/sequence`; `git add -A && git commit -qm new`.
4. `$DSK edit ABC-0001 --priority High && git status --porcelain` and expect ` M docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md`; `git add -A && git commit -qm edit`.
5. `$DSK move ABC-0001 done && git add -A && git status --porcelain` and expect `R  docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md -> docs/dev/done/ABC-0001/ABC-0001-ticket-cache-the-config.md` (git may show it as a rename with modification, `RM`); `git commit -qm move`.
6. `$DSK delete ABC-0001 && $DSK list --all --json` and expect `"column":"archived"` for `ABC-0001`.
7. `mkdir -p docs/dev/todo/ABC-0007 && printf -- '---\ntitle: Fix: the parser\nsize: M\n---\n\nBody.\n' > docs/dev/todo/ABC-0007/ABC-0007-ticket-fix-the-parser.md && $DSK edit ABC-0007 --priority Low && head -6 docs/dev/todo/ABC-0007/ABC-0007-ticket-fix-the-parser.md` and expect `title: 'Fix: the parser'`, `size: M` and `priority: Low`.
8. Edit the title of `docs/dev/todo/ABC-0007/ABC-0007-ticket-fix-the-parser.md` in a text editor to `'Fix the frontmatter parser'`, save, then `$DSK list` and expect `ABC-0007  4  todo  ...  Fix the frontmatter parser`, and `$DSK show ABC-0007` prints a different `hash` from the one before the edit.
9. `$DSK check; echo "exit $?"` and expect `exit 1`; `$DSK build && $DSK check; echo "exit $?"` and expect `exit 0`.
10. `$DSK edit ABC-0007 --priority Hihg --json; echo "exit $?"` and expect `{"error":{"code":"validation","message":"priority \"Hihg\" is not valid","hint":"did you mean High?"}}` and `exit 2`.
11. Cleanup: `cd /home/user/diskette && rm -rf /tmp/dsk-vp2 dist`.

---

## User Testing Guide

*Rehearsed 2026-10-28: driven end to end, 4 steps corrected.*
*Needs you: Setup step 2 (check out and build the branch on your machine).*

### Setup
1. Go 1.26 or later is installed (`go version`). The agent builds the binary with `cd /home/user/diskette && go build -o dist/ ./cmd/diskette`.
2. On your machine, check out the branch and build it the same way: `git fetch origin feature/DEV-0008-core-foundation && git checkout feature/DEV-0008-core-foundation && go build -o dist/ ./cmd/diskette`, then `export DSK=$PWD/dist/diskette`.

### Walkthrough *(covers VP-2, VP-3, VP-4, VP-5)*
1. `mkdir /tmp/dsk-demo && cd /tmp/dsk-demo && git init -q && $DSK init --key DEMO` and expect `initialised DEMO in docs/dev`; `cat .diskette/config.yml` shows a roster entry whose `handle` is the part of your git email before the `@` (for `john.dionisio1@gmail.com`, `john-dionisio1`).
2. `$DSK new "Cache the config" --priority High --label perf` and expect `DEMO-0001	docs/dev/backlog/DEMO-0001/DEMO-0001-ticket-cache-the-config.md`.
3. `$DSK new "Fix the parser" --type bug` and `$DSK new "Ship the release" --type task`.
4. `$DSK list` in a terminal (not piped) and expect a borderless table with a bold header, the three tickets in `backlog`, and `P` values `2`, `3`, `3`.
5. `$DSK move DEMO-0003 done` then `$DSK list status=done` and expect only `DEMO-0003`; `$DSK show DEMO-0003` shows a `resolved` time.
6. `$DSK move DEMO-0002 backlog --index 0 && $DSK list status=backlog` and expect `DEMO-0002` above `DEMO-0001`.
7. `$DSK edit DEMO-0001 --title "Cache the resolved config"` and expect the file name to keep `cache-the-config` (`$DSK find DEMO-0001`).
8. Open `docs/dev/backlog/DEMO-0002/DEMO-0002-ticket-fix-the-parser.md` in your editor (below the frontmatter you will see the bug template's `<!-- -->` hints), change the `title:` line to `title: Fix the frontmatter parser`, save, then `$DSK list` and expect the new title without running any other command.
9. `$DSK list pars` and expect `DEMO-0002`.
10. `$DSK delete DEMO-0001` then `$DSK list` (no `DEMO-0001`) and `$DSK list --all` (`DEMO-0001` in `archived`).
11. `$DSK delete DEMO-0001 --hard`, answer `n`, and expect `kept DEMO-0001`; run it again, answer `y`, and expect `deleted DEMO-0001`.
12. `$DSK check` and expect `error: DEVELOPMENT.md is stale (run diskette build)`; `$DSK build && $DSK check` and expect `board is up to date`; open `docs/dev/DEVELOPMENT.md` and see one section per column.
13. `for i in $(seq 1 20); do $DSK new "Parallel $i" >/dev/null & done; wait; cat .diskette/sequence` and expect `23`, with no code listed twice in `$DSK list --all`.
14. `$DSK edit DEMO-0002 --priority Hihg` and expect `error: priority "Hihg" is not valid` and `hint: did you mean High?`.

### Cleanup
1. `cd ~ && rm -rf /tmp/dsk-demo`
