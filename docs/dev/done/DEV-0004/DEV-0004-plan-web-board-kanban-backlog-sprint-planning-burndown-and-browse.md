# Web board: serve, the JSON API, live updates and the read-only board: Implementation Plan

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes.

**Code:** DEV-0004 · **Date:** 2026-10-28 · **Spec:** [DEV-0004-spec-web-board-kanban-backlog-sprint-planning-burndown-and-browse.md](DEV-0004-spec-web-board-kanban-backlog-sprint-planning-burndown-and-browse.md)

**Goal:** Add `diskette serve`, a localhost-only HTTP server with the read side of the `/api` JSON mirror, project files under `/files/` and live updates over Server-Sent Events, and embed in the binary a Vue 3 SPA ported from agent-kit's docs viewer and restyled with Gesso, showing the kanban board and every ticket read-only.

**Architecture:** A new `httpserver` package holds one `Server`: an `http.Handler` that checks `Host` and `Origin`, routes `/api/`, `/files/` and the SPA assets, and calls the domain service under one mutex. Every read and a one-second ticker go through a single `refresh`, which turns the index's changes and a per-ticket folder fingerprint into events for the SSE subscribers. `index.ParseQuery` and `domain.Tickets` move the `list` command's query handling where the CLI and the API share it. The SPA in `web/` is built by Vite, precompressed by a Node script, and embedded through `web.Dist`; a committed `web/dist/.gitkeep` keeps `go build` working without Node. `diskette serve` wires the server to the embedded build and the signal context.

**Tech stack:** Go 1.26, `net/http` (method and wildcard patterns), `embed`, `github.com/spf13/cobra`, `modernc.org/sqlite`, `github.com/rogpeppe/go-internal/testscript`; Node 22, Vue 3, Vue Router 4, Vite, `marked`, DOMPurify, Mermaid (lazy). The front end has no automated tests: it is checked by `npm run build` and the Manual walkthroughs. No new Go dependencies.

## Global constraints

- Repo: `/storage/development/lioneil/diskette`, branch `feature/DEV-0004-web-board` (it exists and is checked out). Commit as `git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "<subject>"`.
- Commit messages are a Conventional Commits subject line only: no body, no trailer of any kind, no AI attribution.
- Source files, comments, test names, fixtures and commit messages that touch source never mention ticket codes such as DEV-0004, phases, tasks, acceptance criteria, specs, plans, or the `docs/dev` paths of this repo's tracker. Fixture projects use the key `ABC`.
- No em dashes or en dashes anywhere: code, comments, docs, fixtures, commit messages.
- Tests: TDD; happy paths plus a test only where it guards a real invariant; real temp directories and real SQLite; the filesystem is never mocked.
- Before every commit: `gofmt -l .` prints nothing, `go vet ./...` exits 0, and the package's tests pass; a commit that changes `web/` also passes `npm run build` in `web/`. The front end has no automated tests (no Vitest, no Playwright, no `*.test.js`). Before the last code commit, `go test -count=1 ./...` passes.
- The server binds to `127.0.0.1` only. Every API error is `{"error":{"code","message","hint"}}` with the status mapped from the `fail` kind: `validation` 422, `not_found` 404, `conflict` 409, `lock_busy` 503, `internal` 500; a guard refusal is 403 with code `forbidden`.
- The front end follows Gesso's conventions (`/storage/development/codrasil/gesso/CLAUDE.md`): tokens only, scoped selectors, Lucide icons copied verbatim, visible focus, full keyboard use, no sideways page scroll at 390px.
- Node 22 is on `PATH` through nvm. npm 10.9.3 can crash on `npm install`; `--legacy-peer-deps` works around it, and `npm ci` from the lockfile is fine.

## Code grounding

- Create: `internal/index/query.go`: `QueryKeys` and `ParseQuery`, the list query language, moved out of the CLI so `list` and `/api/tickets` share it.
- Create: `internal/index/query_test.go`: `TestParseQuery`, moved from `internal/cli/table_test.go`.
- Modify: `internal/cli/table_test.go:3-11, 30-41`: drop `TestParseQuery` and the `slices` and `fail` imports it alone used.
- Create: `internal/domain/list.go`: `Tickets`, the column check, sprint resolution and body blanking that `list` and `/api/tickets` share.
- Modify: `internal/domain/domain_test.go:1194`: append `TestTicketsResolvesTheSprintAndLeavesOutBodies`.
- Modify: `internal/cli/list.go:3-13, 21-55, 61-89`: `list` calls `index.ParseQuery` and `Tickets`; `queryKeys` and `parseQuery` go.
- Modify: `internal/api/api.go:123`: add `Column`, `Meta` and `Event`.
- Create: `internal/httpserver/server.go`: `Server`, `New`, `ServeHTTP` with the Host and Origin guards and the clean-path refusal, `read`, `writeJSON`, `writeError`, `status`, `forbidden`.
- Create: `internal/httpserver/api.go`: `GET /api/meta`, `/api/tickets`, `/api/tickets/{code}`, `/api/sprints` and the `/api/` catch-all 404.
- Create: `internal/httpserver/files.go`: `GET /files/{path...}`, project files under the link roots only, with the nosniff and sandbox headers.
- Create: `internal/httpserver/events.go`: `refresh` (index changes plus ticket folder fingerprints), the subscriber hub, `Watch` and `GET /api/events`.
- Create: `internal/httpserver/assets.go`: the SPA from an `fs.FS`, its Brotli and gzip variants, the cache headers, the fallback to `index.html` and the page naming `make web`.
- Create: `internal/httpserver/server_test.go`, `api_test.go`, `files_test.go`, `events_test.go`, `assets_test.go`, `export_test.go`: the guards, the CLI contract, the status mapping, the file rules, the live updates and the asset rules, through `httptest` on a real temp project.
- Create: `web/embed.go`, `web/dist/.gitkeep`, `web/.gitignore`: `web.Dist`, the embedded build, empty until `make web` runs.
- Create: `internal/cli/serve.go`, `internal/cli/serve_test.go`: `diskette serve [--port N]` and its run until cancelled.
- Modify: `internal/cli/root.go:44`: register `serve`.
- Create: `Makefile`: `make web` and `make build`.
- Modify: `.gitignore:13`: ignore the `/diskette` binary `make build` writes.
- Create: `web/package.json`, `web/package-lock.json`: Vue 3, Vue Router 4, `marked`, DOMPurify, Mermaid; dev: Vite, `@vitejs/plugin-vue`, `@fontsource-variable/eb-garamond`. Scripts `dev` and `build` (`vite build && node scripts/compress.mjs`).
- Create: `web/vite.config.js`: no source maps, hashed `assets/`, Mermaid in its own chunk, `emptyOutDir` that keeps `dist/.gitkeep`, dev proxy of `/api` and `/files` to `http://127.0.0.1:7700`.
- Create: `web/index.html`: the `#app` mount and the font preload.
- Create: `web/scripts/compress.mjs`: `.br` and `.gz` beside every `.js`, `.css`, `.svg` and `.html` in `dist/`, and the 150 KB budget on the initial gzipped JavaScript.
- Create: `web/public/fonts/eb-garamond-latin-wght-normal.woff2`: Gesso's serif, latin subset, copied from `@fontsource-variable/eb-garamond`.
- Create: `web/src/styles/imago-tokens.css`, `web/src/styles/imago-components.css`: verbatim copies of Gesso's two style blocks; `web/src/styles/app.css`: the `@font-face` and the app layout, on the tokens only.
- Create: `web/src/lib/links.js`, `web/src/lib/boardView.js`, `web/src/lib/live.js`: relative link resolution, filter and sort, live update dispatch.
- Create: `web/src/api.js`, `web/src/router.js`, `web/src/main.js`, `web/src/App.vue`: the routes and the shell.
- Create: `web/src/composables/useMeta.js`, `useBoard.js`, `useBoardView.js`, `useTicket.js`, `useLiveUpdates.js`, `useTheme.js`, `useShortcuts.js`, `useFocusTrap.js`.
- Copy from agent-kit and rewrite onto Gesso: `tools/docs/src/components/kanban/{KanbanBoard,KanbanColumn,KanbanCard,ItemDetail,TicketMeta}.vue`, `components/board/{BoardToolbar,FilterPopover,SortControl,SearchInput}.vue`, `components/controls/{Markdown,DocSection,CommandPalette,ShortcutsModal,ThemeSwitcher,Kbd}.vue`, `components/sidebar/Sidebar.vue`, and the Lucide icons they use, into `web/src/components/`.
- Create: `web/src/components/ticket/{TicketLinks,TicketComments}.vue`, `web/src/components/shell/OfflineBanner.vue`.

## Phase 1: The server and the API

`diskette serve` runs a loopback-only server whose JSON API returns what `list --json`, `show --json` and `sprint list --json` print, serves the project files under the link roots, streams live updates, and serves the embedded front end (or, until the front end is built, a page naming `make web`).

### Task 1: The shared query parser and ticket listing

**Files:**
- Create: `internal/index/query.go`, `internal/domain/list.go`
- Modify: `internal/cli/list.go:3-13, 21-55, 61-89`, `internal/cli/table_test.go:3-11, 30-41`
- Test: `internal/index/query_test.go`, `internal/domain/domain_test.go`, `cmd/diskette/testdata/list.txtar` (unchanged, must still pass)

**Interfaces:**
- Consumes: `index.Query{Columns, Types, Priorities, Assignees, Labels, Sprints []string; Text string; All bool}`, `(*Service).List(q index.Query) ([]api.Ticket, error)`, `(*Service).SprintCode(ref string) (string, error)`, `(*config.Config).HasColumn(name string) bool`, `fail.New(kind fail.Kind, message, hint string) *fail.Error`, `fail.Suggest(value string, options []string) string`, `fail.As(err error) *fail.Error`, `(*app).fresh() (*domain.Service, error)`, `(*app).printJSON(v any) error`, `writeTable(w io.Writer, tickets []api.Ticket) error`, and in tests `setup(t *testing.T) *Service`, `(*Service).NewSprint(in SprintInput) (api.Sprint, error)`, `(*Service).Create(in NewTicket) (api.Ticket, error)`, `(*Service).StartSprint(ref string) (api.Sprint, error)`.
- Produces: `index.QueryKeys []string`, `index.ParseQuery(argv []string, all bool) (index.Query, error)`, `(*domain.Service).Tickets(q index.Query) ([]api.Ticket, error)` (a non-nil slice, every `Body` empty; an unknown column is `fail.Validation` "unknown column X" with a "did you mean" hint; a sprint ref is a code or `current`).

Reuse and confidence:
- `ParseQuery` and `QueryKeys` move verbatim from `internal/cli/list.go:61-89` and `:13`, and their test from `internal/cli/table_test.go:30-41`. Rejected: a second parser in `httpserver`, which would drift from the CLI's.
- `Tickets` takes the column check, the sprint resolution and the body blanking from `internal/cli/list.go:31-51`, and leaves the refresh to its caller as `Get` does (`internal/domain/service.go:45`). Rejected: repeating those lines in the handler, which would need its own copy of the column hint. `list` now blanks bodies for the table too, which prints no body.

- [x] **Step 1: Write the failing tests.** Create `internal/index/query_test.go` (the CLI's `TestParseQuery`, moved):

```go
package index

import (
	"slices"
	"testing"

	"github.com/lioneil/diskette/internal/fail"
)

func TestParseQuery(t *testing.T) {
	q, err := ParseQuery([]string{"status=todo", "label=perf", "label=parser", "cache", "config"}, false)
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(q.Columns, []string{"todo"}) || !slices.Equal(q.Labels, []string{"perf", "parser"}) || q.Text != "cache config" {
		t.Errorf("got %+v", q)
	}
	if _, err := ParseQuery([]string{"staus=todo"}, false); fail.As(err).Hint != "did you mean status?" {
		t.Errorf("unknown key: %v", err)
	}
}
```

In `internal/cli/table_test.go`, delete `TestParseQuery` (lines 30-41):

```go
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

and replace its import block (lines 3-11):

```go
import (
	"bytes"
	"slices"
	"strings"
	"testing"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
)
```

with:

```go
import (
	"bytes"
	"strings"
	"testing"

	"github.com/lioneil/diskette/internal/api"
)
```

Append to `internal/domain/domain_test.go`:

```go
func TestTicketsResolvesTheSprintAndLeavesOutBodies(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	for _, in := range []NewTicket{{Title: "A", Sprint: one.Code}, {Title: "B"}} {
		if _, err := s.Create(in); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := s.StartSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	tickets, err := s.Tickets(index.Query{Sprints: []string{"current"}})
	if err != nil || len(tickets) != 1 || tickets[0].Code != "ABC-0001" || tickets[0].Body != "" {
		t.Fatalf("current sprint: %+v %v", tickets, err)
	}
	if tickets, err := s.Tickets(index.Query{Text: "nothing"}); err != nil || tickets == nil || len(tickets) != 0 {
		t.Errorf("no match: %#v %v", tickets, err)
	}
	_, err = s.Tickets(index.Query{Columns: []string{"dne"}})
	if f := fail.As(err); f.Kind != fail.Validation || f.Message != "unknown column dne" || f.Hint != "did you mean done?" {
		t.Errorf("unknown column: %+v", f)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/index/ -run TestParseQuery` fails to compile: `undefined: ParseQuery`. `go test ./internal/domain/ -run TestTickets` fails to compile: `s.Tickets undefined (type *Service has no field or method Tickets)`.
- [x] **Step 3: Move the parser.** Create `internal/index/query.go`:

```go
package index

import (
	"strings"

	"github.com/lioneil/diskette/internal/fail"
)

// QueryKeys are the keys the query language takes, status and column being one key.
var QueryKeys = []string{"status", "column", "type", "priority", "assignee", "label", "sprint"}

// ParseQuery reads the list query language: each term is key=value or a word of free text. all sets Query.All.
func ParseQuery(argv []string, all bool) (Query, error) {
	q := Query{All: all}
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
		case "sprint":
			q.Sprints = append(q.Sprints, value)
		default:
			return q, fail.New(fail.Validation, "unknown query key "+key, fail.Suggest(key, QueryKeys))
		}
	}
	q.Text = strings.Join(words, " ")
	return q, nil
}
```

- [x] **Step 4: Add the shared listing.** Create `internal/domain/list.go`:

```go
package domain

import (
	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
)

// Tickets lists the indexed tickets matching q without their bodies, and an empty list when none match. Each column
// in q must be a workflow column, and each sprint is a code or current. Callers refresh first.
func (s *Service) Tickets(q index.Query) ([]api.Ticket, error) {
	for _, column := range q.Columns {
		if !s.cfg.HasColumn(column) {
			return nil, fail.New(fail.Validation, "unknown column "+column, fail.Suggest(column, s.cfg.Workflow.Columns))
		}
	}
	for i, ref := range q.Sprints {
		code, err := s.SprintCode(ref)
		if err != nil {
			return nil, err
		}
		q.Sprints[i] = code
	}
	tickets, err := s.List(q)
	if err != nil {
		return nil, err
	}
	if tickets == nil {
		tickets = []api.Ticket{}
	}
	for i := range tickets {
		tickets[i].Body = ""
	}
	return tickets, nil
}
```

- [x] **Step 5: Make list use both.** Replace `internal/cli/list.go` with:

```go
package cli

import (
	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/index"
)

func (a *app) listCmd() *cobra.Command {
	var all bool
	c := &cobra.Command{
		Use:   "list [QUERY...]",
		Short: "List tickets",
		Long:  "Each QUERY term is key=value (status, column, type, priority, assignee, label, sprint) or free text. sprint=current names the active sprint. Repeating a key matches any of its values; different keys must all match.",
		RunE: func(_ *cobra.Command, argv []string) error {
			q, err := index.ParseQuery(argv, all)
			if err != nil {
				return err
			}
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			tickets, err := s.Tickets(q)
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(tickets)
			}
			return writeTable(a.stdout, tickets)
		},
	}
	c.Flags().BoolVar(&all, "all", false, "include hidden columns such as archived")
	return c
}
```

- [x] **Step 6: Run them, watch them pass.** `go test ./internal/index/ ./internal/domain/ ./internal/cli/ && go test ./cmd/diskette/ -run TestScripts/list` → four `ok` lines; `list.txtar` still passes unchanged, so the table, the JSON without bodies and both "did you mean" hints are kept.
- [x] **Step 7: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal/index internal/domain internal/cli && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "refactor: share the list query parser and ticket listing outside the cli"`.

### Task 2: The server, its guards and the meta route

**Files:**
- Modify: `internal/api/api.go:123` (append)
- Create: `internal/httpserver/server.go`, `internal/httpserver/api.go`
- Test: `internal/httpserver/server_test.go`

**Interfaces:**
- Consumes: `domain.Open(cfg *config.Config) (*domain.Service, error)`, `Service.GitEmail func() string`, `Service.GitName func() string`, `(*domain.Service).Close() error`, `(*domain.Service).Config() *config.Config`, `(*domain.Service).Refresh() (index.Changes, error)`, `(*domain.Service).Team() []api.Member`, `(*domain.Service).Me() (api.Me, error)`, `(*domain.Service).SetMe(handle string) (api.Me, error)`, `config.Init(dir, key, name string) (*config.Config, error)`, `config.Member{Handle, Name, Email, Kind string}`, `(*config.Config).IsResolved(name string) bool`, `(*config.Config).IsHidden(name string) bool`, `config.Config.Project{Key, Name string}`, `config.Config.Workflow.Columns []string`, `fail.As(err error) *fail.Error`, `fail.New(kind fail.Kind, message, hint string) *fail.Error`, `fail.Validation`, `fail.NotFound`, `fail.Conflict`, `fail.LockBusy`, `api.ErrorEnvelope{Error api.Error}`, `api.Error{Code, Message, Hint string}`, `api.Member`, `api.Me`.
- Produces: `api.Column{Name string; Resolved, Hidden bool}`, `api.Meta{Name, Key, Dir string; Columns []api.Column; Team []api.Member; Me *api.Me}`, `api.Event{Kind, Code, Hash string}`, `httpserver.Server`, `httpserver.New(svc *domain.Service, assets fs.FS) *httpserver.Server`, `(*Server).ServeHTTP(w http.ResponseWriter, r *http.Request)`, `loopback(host string) bool`, `(*Server).read(w http.ResponseWriter, fn func() (any, error))`, `(*Server).refresh() error`, `writeJSON(w http.ResponseWriter, status int, v any)`, `writeError(w http.ResponseWriter, err error)`, `status(f *fail.Error) int`, `forbidden(w http.ResponseWriter, message string)`, `(*Server).meta(w http.ResponseWriter, r *http.Request)`, `(*Server).noRoute(w http.ResponseWriter, r *http.Request)`, and the test helpers `open(t *testing.T, assets fs.FS) (*domain.Service, *httpserver.Server)` and `get(h http.Handler, target string, header ...string) *httptest.ResponseRecorder`.

Reuse and confidence:
- Routing is the standard `http.ServeMux` with method and wildcard patterns. Rejected: a router module; `go.mod` has none and the routes are a handful of GETs.
- `writeJSON` mirrors `(*app).encode` (`internal/cli/root.go:76-80`, `SetEscapeHTML(false)`), `writeError` mirrors `(*app).report` (`internal/cli/root.go:59-70`) and `status` mirrors the switch in `fail.ExitCode` (`internal/fail/fail.go:42-52`). Rejected: a kind to status map, a second style for the same mapping.
- One `sync.Mutex` is held around every `Service` call, as the spec says. Rejected: a `Service` per request, which would open SQLite on every request and gain nothing, since writers already serialise on the lock file.
- The guard checks `Host` and `Origin` before routing. Rejected: trusting the `127.0.0.1` bind alone, which DNS rebinding gets past, since the browser then sends the attacker's host name.
- `read` refreshes before each read. In this task `refresh` only refreshes the index, as `(*app).fresh` does (`internal/cli/root.go:131-145`); Task 5 replaces it with the refresh that also announces changes.
- The tests are in package `httpserver_test`, because Task 3's contract test imports `cli`, which imports `httpserver` from Task 7 on, and an internal test package importing `cli` would be an import cycle.

- [x] **Step 1: Write the failing tests.** Create `internal/httpserver/server_test.go`:

```go
package httpserver_test

import (
	"io/fs"
	"net/http"
	"net/http/httptest"
	"strconv"
	"testing"
	"testing/fstest"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/httpserver"
)

// open makes a project with the key ABC and Ada on the team, and a server for it with assets.
func open(t *testing.T, assets fs.FS) (*domain.Service, *httpserver.Server) {
	t.Helper()
	cfg, err := config.Init(t.TempDir(), "ABC", "Shop")
	if err != nil {
		t.Fatal(err)
	}
	cfg.Team = []config.Member{{Handle: "ada", Name: "Ada Lovelace"}}
	svc, err := domain.Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	svc.GitEmail = func() string { return "" }
	svc.GitName = func() string { return "" }
	t.Cleanup(func() { svc.Close() })
	return svc, httpserver.New(svc, assets)
}

// get sends h a GET for target from the board's own origin, with header holding name and value pairs.
func get(h http.Handler, target string, header ...string) *httptest.ResponseRecorder {
	r := httptest.NewRequest(http.MethodGet, target, nil)
	r.Host = "127.0.0.1:7700"
	for i := 0; i+1 < len(header); i += 2 {
		r.Header.Set(header[i], header[i+1])
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	return w
}

func TestGuardsRefuseAnotherHostOrOrigin(t *testing.T) {
	_, h := open(t, fstest.MapFS{})
	forbidden := func(name string, w *httptest.ResponseRecorder, message string) {
		t.Helper()
		want := `{"error":{"code":"forbidden","message":"` + message + `"}}` + "\n"
		if w.Code != http.StatusForbidden || w.Body.String() != want {
			t.Errorf("%s: %d %s", name, w.Code, w.Body)
		}
	}
	r := httptest.NewRequest(http.MethodGet, "/api/meta", nil)
	r.Host = "evil.test:7700"
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	forbidden("host", w, "host evil.test:7700 is not this machine")
	forbidden("origin", get(h, "/api/meta", "Origin", "http://evil.test"), "origin http://evil.test may not call this board")
	forbidden("https origin", get(h, "/api/meta", "Origin", "https://localhost"), "origin https://localhost may not call this board")

	for _, host := range []string{"localhost", "localhost:7700", "[::1]:7700", "127.0.0.1"} {
		r := httptest.NewRequest(http.MethodGet, "/api/meta", nil)
		r.Host = host
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != http.StatusOK {
			t.Errorf("host %s: %d %s", host, w.Code, w.Body)
		}
	}
	if w := get(h, "/api/meta", "Origin", "http://localhost:5173"); w.Code != http.StatusOK {
		t.Errorf("dev server origin: %d %s", w.Code, w.Body)
	}
}

func TestMetaDescribesTheProject(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	columns := `[{"name":"backlog","resolved":false,"hidden":false},{"name":"todo","resolved":false,"hidden":false},{"name":"in-progress","resolved":false,"hidden":false},{"name":"review","resolved":false,"hidden":false},{"name":"done","resolved":true,"hidden":false},{"name":"archived","resolved":true,"hidden":true}]`
	head := `{"name":"Shop","key":"ABC","dir":` + strconv.Quote(svc.Config().Dir) + `,"columns":`
	w := get(h, "/api/meta")
	want := head + columns + `,"team":[{"handle":"ada","name":"Ada Lovelace"}],"me":null}` + "\n"
	if w.Code != http.StatusOK || w.Header().Get("Content-Type") != "application/json" || w.Body.String() != want {
		t.Fatalf("no handle: %d %q\n%s", w.Code, w.Header().Get("Content-Type"), w.Body)
	}
	if _, err := svc.SetMe("ada"); err != nil {
		t.Fatal(err)
	}
	w = get(h, "/api/meta")
	want = head + columns + `,"team":[{"handle":"ada","name":"Ada Lovelace"}],"me":{"handle":"ada","name":"Ada Lovelace","source":"set"}}` + "\n"
	if w.Body.String() != want {
		t.Errorf("with a handle:\n%s", w.Body)
	}
}

func TestAnUnknownAPIPathIsNotFound(t *testing.T) {
	_, h := open(t, fstest.MapFS{})
	w := get(h, "/api/x")
	if w.Code != http.StatusNotFound || w.Body.String() != `{"error":{"code":"not_found","message":"no route GET /api/x"}}`+"\n" {
		t.Errorf("%d %s", w.Code, w.Body)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/httpserver/` → FAIL, `[build failed]`: `no non-test Go files in /storage/development/lioneil/diskette/internal/httpserver`.
- [x] **Step 3: Add the shapes.** Append to `internal/api/api.go`:

```go
// Column is one workflow column as the web board shows it.
type Column struct {
	Name     string `json:"name"`
	Resolved bool   `json:"resolved"`
	Hidden   bool   `json:"hidden"`
}

// Meta describes the project to the web board. Dir is the project folder's absolute path, which the board
// joins to a ticket's path to copy it. Me is null when this clone has no handle.
type Meta struct {
	Name    string   `json:"name"`
	Key     string   `json:"key"`
	Dir     string   `json:"dir"`
	Columns []Column `json:"columns"`
	Team    []Member `json:"team"`
	Me      *Me      `json:"me"`
}

// Event is one live update: Kind is added, updated, removed or moved, and Hash is empty for removed.
type Event struct {
	Kind string `json:"kind"`
	Code string `json:"code"`
	Hash string `json:"hash"`
}
```

- [x] **Step 4: Write the server.** Create `internal/httpserver/server.go`:

```go
// Package httpserver serves the web board on loopback: the JSON API, the project files and the SPA.
package httpserver

import (
	"encoding/json"
	"io/fs"
	"net"
	"net/http"
	"strings"
	"sync"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
)

// Server is the whole web board as one http.Handler.
type Server struct {
	// mu guards every call to svc, which is not safe for concurrent use.
	mu     sync.Mutex
	svc    *domain.Service
	assets fs.FS
	mux    *http.ServeMux
}

// New builds the server for svc, serving the SPA from assets.
func New(svc *domain.Service, assets fs.FS) *Server {
	s := &Server{svc: svc, assets: assets, mux: http.NewServeMux()}
	s.mux.HandleFunc("GET /api/meta", s.meta)
	s.mux.HandleFunc("/api/", s.noRoute)
	return s
}

// ServeHTTP refuses a request whose Host or Origin is not this machine, against DNS rebinding and against other
// sites calling the API from a browser, then routes it.
func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if !loopback(r.Host) {
		forbidden(w, "host "+r.Host+" is not this machine")
		return
	}
	if origin := r.Header.Get("Origin"); origin != "" {
		if host, ok := strings.CutPrefix(origin, "http://"); !ok || !loopback(host) {
			forbidden(w, "origin "+origin+" may not call this board")
			return
		}
	}
	s.mux.ServeHTTP(w, r)
}

// loopback reports whether host, with or without a port, is localhost, 127.0.0.1 or [::1]. Any port is allowed so
// the Vite dev server can call the API.
func loopback(host string) bool {
	if h, _, err := net.SplitHostPort(host); err == nil {
		host = h
	} else {
		host = strings.TrimSuffix(strings.TrimPrefix(host, "["), "]")
	}
	return host == "localhost" || host == "127.0.0.1" || host == "::1"
}

// read refreshes the index, then runs fn holding the lock and writes what it returns, or its error.
func (s *Server) read(w http.ResponseWriter, fn func() (any, error)) {
	if err := s.refresh(); err != nil {
		writeError(w, err)
		return
	}
	s.mu.Lock()
	v, err := fn()
	s.mu.Unlock()
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, v)
}

// refresh brings the index up to date with the files.
func (s *Server) refresh() error {
	s.mu.Lock()
	defer s.mu.Unlock()
	_, err := s.svc.Refresh()
	return err
}

// writeJSON writes v as JSON without escaping <, > and &, as the CLI prints it.
func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	enc := json.NewEncoder(w)
	enc.SetEscapeHTML(false)
	_ = enc.Encode(v)
}

// writeError writes err in the CLI's error shape, with the status for its kind.
func writeError(w http.ResponseWriter, err error) {
	f := fail.As(err)
	writeJSON(w, status(f), api.ErrorEnvelope{Error: api.Error{Code: string(f.Kind), Message: f.Message, Hint: f.Hint}})
}

// status is the HTTP status for an error of f's kind, as fail.ExitCode is its exit code.
func status(f *fail.Error) int {
	switch f.Kind {
	case fail.Validation:
		return http.StatusUnprocessableEntity
	case fail.NotFound:
		return http.StatusNotFound
	case fail.Conflict:
		return http.StatusConflict
	case fail.LockBusy:
		return http.StatusServiceUnavailable
	}
	return http.StatusInternalServerError
}

// forbidden refuses a request that failed a guard.
func forbidden(w http.ResponseWriter, message string) {
	writeJSON(w, http.StatusForbidden, api.ErrorEnvelope{Error: api.Error{Code: "forbidden", Message: message}})
}
```

- [x] **Step 5: Add the meta route.** Create `internal/httpserver/api.go`:

```go
package httpserver

import (
	"net/http"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
)

// meta describes the project, its columns and team, and me, which is null when whoami would fail.
func (s *Server) meta(w http.ResponseWriter, r *http.Request) {
	s.read(w, func() (any, error) {
		cfg := s.svc.Config()
		columns := make([]api.Column, len(cfg.Workflow.Columns))
		for i, name := range cfg.Workflow.Columns {
			columns[i] = api.Column{Name: name, Resolved: cfg.IsResolved(name), Hidden: cfg.IsHidden(name)}
		}
		m := api.Meta{Name: cfg.Project.Name, Key: cfg.Project.Key, Dir: cfg.Dir, Columns: columns, Team: s.svc.Team()}
		if me, err := s.svc.Me(); err == nil {
			m.Me = &me
		}
		return m, nil
	})
}

// noRoute answers an /api/ path no route takes.
func (s *Server) noRoute(w http.ResponseWriter, r *http.Request) {
	writeError(w, fail.New(fail.NotFound, "no route "+r.Method+" "+r.URL.Path, ""))
}
```

- [x] **Step 6: Run them, watch them pass.** `go test ./internal/httpserver/` → `ok`.
- [x] **Step 7: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal/api internal/httpserver && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(httpserver): add the loopback server with its guards and the meta route"`.

### Task 3: Tickets, a ticket and sprints, the same as the CLI

**Files:**
- Modify: `internal/httpserver/server.go` (the routes in `New`), `internal/httpserver/api.go` (whole file)
- Test: `internal/httpserver/api_test.go`

**Interfaces:**
- Consumes: `index.ParseQuery(argv []string, all bool) (index.Query, error)`, `(*domain.Service).Tickets(q index.Query) ([]api.Ticket, error)`, `(*domain.Service).Show(code string) (api.Detail, error)`, `(*domain.Service).Sprints() ([]api.Sprint, error)` (takes the lock through `mutate`, and returns a non-nil slice), `(*Server).read(w http.ResponseWriter, fn func() (any, error))`, `writeError(w http.ResponseWriter, err error)`, `cli.Execute(args []string, stdin io.Reader, stdout, stderr io.Writer) int`, `lock.Acquire(stateDir string) (*lock.Lock, error)`, `(*lock.Lock).Release() error`, `lock.Timeout time.Duration`, `(*config.Config).StateDir() string`, and in the test `(*domain.Service).Link(code, kind, target string) (api.Ticket, error)`, `(*domain.Service).Doc(code, kind string) (api.DocFile, bool, error)`, `(*domain.Service).Comment(code string, in domain.NewComment) (api.Comment, error)` (`NewComment{Text, ReplyTo string}`), `(*domain.Service).NewSprint(in domain.SprintInput) (api.Sprint, error)` (`SprintInput{Name, Goal, Start, End string}`), the helpers `open` and `get` from `server_test.go`.
- Produces: `(*Server).tickets(w http.ResponseWriter, r *http.Request)` (`q` split with `strings.Fields`, `all=1`), `(*Server).ticket(w http.ResponseWriter, r *http.Request)`, `(*Server).sprints(w http.ResponseWriter, r *http.Request)`.

Reuse and confidence:
- Each handler calls the domain method its CLI command calls: `Tickets` as `list` does since Task 1, `Show` as `show` does (`internal/cli/show.go:26`), `Sprints` as `sprint list` does (`internal/cli/sprint.go:186`), so the shapes match by construction. The contract test proves it by running `cli.Execute` in the same project and comparing decoded JSON values. Rejected: golden JSON files, which pin a snapshot and say nothing about the CLI.
- The status mapping is proven on real failures: an unknown code (404), an unknown query key (422) and a sprint read while another process holds the lock (503). A conflict needs a write, and no route writes yet.

- [x] **Step 1: Write the failing tests.** Create `internal/httpserver/api_test.go`:

```go
package httpserver_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/url"
	"reflect"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"github.com/lioneil/diskette/internal/cli"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/lock"
)

// decode reads one JSON value.
func decode(t *testing.T, data []byte) any {
	t.Helper()
	var v any
	if err := json.Unmarshal(data, &v); err != nil {
		t.Fatalf("%v: %s", err, data)
	}
	return v
}

func TestTheAPIReturnsWhatTheCLIPrints(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	points := 3
	for _, in := range []domain.NewTicket{{Title: "Cache the config", Labels: []string{"perf"}, Points: &points}, {Title: "Fix the parser", Type: "bug"}} {
		if _, err := svc.Create(in); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := svc.Link("ABC-0001", "blocks", "ABC-0002"); err != nil {
		t.Fatal(err)
	}
	if _, _, err := svc.Doc("ABC-0001", "spec"); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.SetMe("ada"); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.Comment("ABC-0001", domain.NewComment{Text: "Looks <right> & done."}); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.NewSprint(domain.SprintInput{Name: "One", Goal: "Ship it."}); err != nil {
		t.Fatal(err)
	}
	t.Chdir(svc.Config().Dir)

	for _, c := range []struct {
		target string
		status int
		args   []string
	}{
		{"/api/tickets", 200, []string{"list", "--json"}},
		{"/api/tickets?q=" + url.QueryEscape("type=bug parser"), 200, []string{"list", "type=bug", "parser", "--json"}},
		{"/api/tickets?all=1&q=nothing", 200, []string{"list", "--all", "nothing", "--json"}},
		{"/api/tickets/ABC-0001", 200, []string{"show", "ABC-0001", "--json"}},
		{"/api/sprints", 200, []string{"sprint", "list", "--json"}},
		{"/api/tickets/ABC-0099", 404, []string{"show", "ABC-0099", "--json"}},
		{"/api/tickets?q=" + url.QueryEscape("bogus=1"), 422, []string{"list", "bogus=1", "--json"}},
	} {
		w := get(h, c.target)
		var out, errOut bytes.Buffer
		cli.Execute(c.args, strings.NewReader(""), &out, &errOut)
		if w.Code != c.status || !reflect.DeepEqual(decode(t, w.Body.Bytes()), decode(t, out.Bytes())) {
			t.Errorf("%s: %d\napi %s\ncli %s%s", c.target, w.Code, w.Body, out.String(), errOut.String())
		}
	}
	if w := get(h, "/api/tickets/ABC-0001"); !strings.Contains(w.Body.String(), `"body":"Looks <right> & done.\n"`) {
		t.Errorf("escaped: %s", w.Body)
	}
}

func TestAReadWaitsOnAWriterThenReportsTheLock(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	lock.Timeout = 100 * time.Millisecond
	t.Cleanup(func() { lock.Timeout = 5 * time.Second })
	held, err := lock.Acquire(svc.Config().StateDir())
	if err != nil {
		t.Fatal(err)
	}
	defer held.Release()
	if w := get(h, "/api/sprints"); w.Code != http.StatusServiceUnavailable || !strings.Contains(w.Body.String(), `"code":"lock_busy"`) {
		t.Errorf("%d %s", w.Code, w.Body)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/httpserver/ -run 'TestTheAPI|TestARead'` → FAIL: each target reports a 404 such as `api {"error":{"code":"not_found","message":"no route GET /api/tickets"}}`, and `TestAReadWaitsOnAWriterThenReportsTheLock` reports `404 {"error":{"code":"not_found","message":"no route GET /api/sprints"}}`.
- [x] **Step 3: Register the routes.** In `New` in `internal/httpserver/server.go`, replace:

```go
	s.mux.HandleFunc("GET /api/meta", s.meta)
	s.mux.HandleFunc("/api/", s.noRoute)
```

with:

```go
	s.mux.HandleFunc("GET /api/meta", s.meta)
	s.mux.HandleFunc("GET /api/tickets", s.tickets)
	s.mux.HandleFunc("GET /api/tickets/{code}", s.ticket)
	s.mux.HandleFunc("GET /api/sprints", s.sprints)
	s.mux.HandleFunc("/api/", s.noRoute)
```

- [x] **Step 4: Add the handlers.** Replace `internal/httpserver/api.go` with:

```go
package httpserver

import (
	"net/http"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
)

// meta describes the project, its columns and team, and me, which is null when whoami would fail.
func (s *Server) meta(w http.ResponseWriter, r *http.Request) {
	s.read(w, func() (any, error) {
		cfg := s.svc.Config()
		columns := make([]api.Column, len(cfg.Workflow.Columns))
		for i, name := range cfg.Workflow.Columns {
			columns[i] = api.Column{Name: name, Resolved: cfg.IsResolved(name), Hidden: cfg.IsHidden(name)}
		}
		m := api.Meta{Name: cfg.Project.Name, Key: cfg.Project.Key, Dir: cfg.Dir, Columns: columns, Team: s.svc.Team()}
		if me, err := s.svc.Me(); err == nil {
			m.Me = &me
		}
		return m, nil
	})
}

// tickets lists the tickets matching the q query without their bodies, as diskette list --json does. all=1 takes in
// the hidden columns.
func (s *Server) tickets(w http.ResponseWriter, r *http.Request) {
	q, err := index.ParseQuery(strings.Fields(r.URL.Query().Get("q")), r.URL.Query().Get("all") == "1")
	if err != nil {
		writeError(w, err)
		return
	}
	s.read(w, func() (any, error) { return s.svc.Tickets(q) })
}

// ticket returns one ticket with its links, documents and comments, as diskette show --json does.
func (s *Server) ticket(w http.ResponseWriter, r *http.Request) {
	code := r.PathValue("code")
	s.read(w, func() (any, error) { return s.svc.Show(code) })
}

// sprints lists the sprints, as diskette sprint list --json does.
func (s *Server) sprints(w http.ResponseWriter, r *http.Request) {
	s.read(w, func() (any, error) { return s.svc.Sprints() })
}

// noRoute answers an /api/ path no route takes.
func (s *Server) noRoute(w http.ResponseWriter, r *http.Request) {
	writeError(w, fail.New(fail.NotFound, "no route "+r.Method+" "+r.URL.Path, ""))
}
```

- [x] **Step 5: Run them, watch them pass.** `go test ./internal/httpserver/` → `ok`.
- [x] **Step 6: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal/httpserver && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(httpserver): add the ticket and sprint routes"`.

### Task 4: Project files

**Files:**
- Create: `internal/httpserver/files.go`
- Modify: `internal/httpserver/server.go` (imports, the route in `New`, the end of `ServeHTTP`)
- Test: `internal/httpserver/files_test.go`

**Interfaces:**
- Consumes: `(*config.Config).LinkRoots() []string` (the tickets root and `docs/wiki`, absolute), `config.Config.Dir string`, `config.InitAt(dir, key, name, root string) (*config.Config, error)`, `filepath.Localize(path string) (string, error)`, `http.ServeContent(w http.ResponseWriter, req *http.Request, name string, modtime time.Time, content io.ReadSeeker)`, `writeError(w http.ResponseWriter, err error)`, the helpers `open` and `get`.
- Produces: `(*Server).file(w http.ResponseWriter, r *http.Request)`.

Reuse and confidence:
- The root check is the separator-suffixed prefix test `mdlink.Sources` uses (`internal/mdlink/mdlink.go:397`), against `LinkRoots` (`internal/config/config.go:77`), the folders whose links Diskette keeps working. `filepath.Localize` refuses `..`, an absolute path and, on Windows, a backslash. Rejected: `http.FileServer` over the project folder, which lists folders and would need every refusal wrapped around it anyway.
- `http.ServeContent` answers HEAD, ranges and conditional requests.
- The refusal of a path that is not clean is in `ServeHTTP`, before routing: `ServeMux` answers `/files/docs/dev/../../go.mod` with a 307 to `/files/go.mod` before any handler runs (checked with a throwaway mux, and the test fails with that 307 when the check is removed).
- `.diskette` is refused by name, since a project whose `root` is `.` has its state folder under the tickets root; `TestFilesNeverServesTheStateFolder` makes that project.
- `Cache-Control: no-cache` lets a document edited on disk show on the board's next fetch; the spec names no cache header for `/files/`.

- [x] **Step 1: Write the failing tests.** Create `internal/httpserver/files_test.go`:

```go
package httpserver_test

import (
	"net/http"
	"os"
	"path/filepath"
	"testing"
	"testing/fstest"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/httpserver"
)

func TestFilesServesTheLinkRootsOnly(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config"}); err != nil {
		t.Fatal(err)
	}
	dir := svc.Config().Dir
	if err := os.MkdirAll(filepath.Join(dir, "docs", "wiki"), 0o755); err != nil {
		t.Fatal(err)
	}
	for rel, text := range map[string]string{"docs/wiki/shot.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\"/>", "go.mod": "module x\n"} {
		if err := os.WriteFile(filepath.Join(dir, filepath.FromSlash(rel)), []byte(text), 0o644); err != nil {
			t.Fatal(err)
		}
	}

	ticket := "/files/docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md"
	w := get(h, ticket)
	want, _ := os.ReadFile(filepath.Join(dir, "docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md"))
	if w.Code != http.StatusOK || w.Body.String() != string(want) || w.Header().Get("Content-Type") != "text/markdown; charset=utf-8" {
		t.Fatalf("ticket: %d %q", w.Code, w.Header().Get("Content-Type"))
	}
	for name, value := range map[string]string{"X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox", "Cache-Control": "no-cache"} {
		if got := w.Header().Get(name); got != value {
			t.Errorf("%s: %q", name, got)
		}
	}
	if w := get(h, "/files/docs/wiki/shot.svg"); w.Code != http.StatusOK || w.Header().Get("Content-Type") != "image/svg+xml" || w.Header().Get("Content-Security-Policy") != "sandbox" {
		t.Errorf("svg: %d %q", w.Code, w.Header().Get("Content-Type"))
	}
	for _, target := range []string{"/files/go.mod", "/files/.diskette/config.yml", "/files/docs/dev/../../go.mod", "/files/docs/dev/backlog/ABC-0001", "/files/docs/dev/backlog/ABC-0002/x.md"} {
		if w := get(h, target); w.Code != http.StatusNotFound {
			t.Errorf("%s: %d %s", target, w.Code, w.Body)
		}
	}
}

func TestFilesNeverServesTheStateFolder(t *testing.T) {
	cfg, err := config.InitAt(t.TempDir(), "ABC", "", ".")
	if err != nil {
		t.Fatal(err)
	}
	svc, err := domain.Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer svc.Close()
	h := httpserver.New(svc, fstest.MapFS{})
	if w := get(h, "/files/backlog/.gitkeep"); w.Code != http.StatusOK {
		t.Errorf("under the root: %d", w.Code)
	}
	if w := get(h, "/files/.diskette/config.yml"); w.Code != http.StatusNotFound {
		t.Errorf("state folder: %d", w.Code)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/httpserver/ -run TestFiles` → FAIL: `ticket: 404 "text/plain; charset=utf-8"` (the mux's own 404, no route takes `/files/` yet) and `under the root: 404`.
- [x] **Step 3: Route and refuse unclean paths.** In `internal/httpserver/server.go`, replace the imports:

```go
	"net/http"
	"strings"
```

with:

```go
	"net/http"
	"path"
	"strings"
```

in `New` replace:

```go
	s.mux.HandleFunc("/api/", s.noRoute)
```

with:

```go
	s.mux.HandleFunc("/api/", s.noRoute)
	s.mux.HandleFunc("GET /files/{path...}", s.file)
```

and at the end of `ServeHTTP` replace:

```go
	s.mux.ServeHTTP(w, r)
}
```

with:

```go
	// The mux would answer a path holding . or .. with a redirect to its clean form; a project file path must
	// already be clean.
	if strings.HasPrefix(r.URL.Path, "/files/") && path.Clean(r.URL.Path) != r.URL.Path {
		writeError(w, fail.New(fail.NotFound, "no file "+strings.TrimPrefix(r.URL.Path, "/files/"), ""))
		return
	}
	s.mux.ServeHTTP(w, r)
}
```

- [x] **Step 4: Serve the files.** Create `internal/httpserver/files.go`:

```go
package httpserver

import (
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/lioneil/diskette/internal/fail"
)

// file serves a project file under the link roots, so the board can show documents and images and follow relative
// links. Any other path, the .diskette folder and a folder are not found. The headers keep an SVG or HTML file opened
// on its own from running script with the board's origin, and no-cache lets an edited document show on its next
// fetch.
func (s *Server) file(w http.ResponseWriter, r *http.Request) {
	rel := r.PathValue("path")
	missing := fail.New(fail.NotFound, "no file "+rel, "")
	local, err := filepath.Localize(rel)
	if err != nil || rel == ".diskette" || strings.HasPrefix(rel, ".diskette/") {
		writeError(w, missing)
		return
	}
	s.mu.Lock()
	cfg := s.svc.Config()
	s.mu.Unlock()
	path := filepath.Join(cfg.Dir, local)
	inside := false
	for _, root := range cfg.LinkRoots() {
		inside = inside || strings.HasPrefix(path, root+string(filepath.Separator))
	}
	if !inside {
		writeError(w, missing)
		return
	}
	f, err := os.Open(path)
	if err != nil {
		writeError(w, missing)
		return
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil || info.IsDir() {
		writeError(w, missing)
		return
	}
	if filepath.Ext(path) == ".md" {
		w.Header().Set("Content-Type", "text/markdown; charset=utf-8")
	}
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Content-Security-Policy", "sandbox")
	w.Header().Set("Cache-Control", "no-cache")
	http.ServeContent(w, r, info.Name(), info.ModTime(), f)
}
```

- [x] **Step 5: Run them, watch them pass.** `go test ./internal/httpserver/` → `ok`.
- [x] **Step 6: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal/httpserver && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(httpserver): serve project files under the link roots"`.

### Task 5: Live updates

**Files:**
- Create: `internal/httpserver/events.go`
- Modify: `internal/httpserver/server.go` (the `Server` fields, `New`, delete the index-only `refresh`)
- Test: `internal/httpserver/events_test.go`, `internal/httpserver/export_test.go`

**Interfaces:**
- Consumes: `(*domain.Service).Refresh() (index.Changes, error)` (`Changes{Added, Updated, Removed, Moved, Warnings []string}`), `(*domain.Service).Get(code string) (api.Ticket, error)`, `(*config.Config).TicketsDir() string`, `config.Config.Workflow.Columns []string`, `config.Load(dir string) (*config.Config, error)`, `store.TicketFolders(ticketsDir string, columns []string) ([]string, error)`, `store.CodeLess(a, b string) bool`, `store.HashBytes(data []byte) string`, `api.Event{Kind, Code, Hash string}`, `http.NewResponseController(rw http.ResponseWriter) *http.ResponseController`, `(*Server).read(w http.ResponseWriter, fn func() (any, error))`, the helpers `open` and `get`.
- Produces: `pingInterval time.Duration` (15 s, a package var), `folder{path string; files int; newest int64}`, `(*Server).refresh() error` (now announcing), `fingerprint(dir string) folder`, `(*Server).publish(e api.Event)` (caller holds `mu`), `(*Server).subscribe() chan api.Event` (buffer 64), `(*Server).unsubscribe(ch chan api.Event)`, `(*Server).Watch(ctx context.Context)`, `(*Server).events(w http.ResponseWriter, r *http.Request)`, the `Server` fields `subs map[chan api.Event]bool` and `folders map[string]folder`, and for tests `httpserver.PingInterval *time.Duration` (in `export_test.go` only).

Reuse and confidence:
- The ticket folders come from `store.TicketFolders` (`internal/store/ticket.go:67`), the walk the index refresh uses, and the codes are announced in `store.CodeLess` order as `index.refresh` sorts its lists (`internal/index/index.go:290`).
- The fingerprints also give `added`, `moved` and `removed` for codes the index did not report. The index is shared: every CLI write refreshes `.diskette/state.sqlite` (`internal/index/index.go:93`) itself, in `mutate` (`internal/domain/service.go:74`), so this process's `Changes` is empty for a ticket the CLI made, moved or edited, and only the folder shows it. Rejected: `Changes` alone, which would miss `diskette new`, `move` and `comment` in an open browser; the third case of the test fails without the fingerprints.
- Polling once a second while a stream is open, as the spec says. Rejected: fsnotify, a new dependency with per-platform watch limits.
- `fingerprint` walks `os.DirFS(dir)` so a symlinked ticket folder is followed, as `store.TicketFolders` follows it; `filepath.WalkDir` does not descend into a symlinked root.
- The first refresh only records the folders, so starting the server announces nothing.
- `export_test.go` gives the external tests `pingInterval`. Rejected: an exported setter, which would add test-only API to the package.

- [x] **Step 1: Write the failing test.** Create `internal/httpserver/export_test.go`:

```go
package httpserver

// PingInterval lets a test shorten the stream's keep-alive comment.
var PingInterval = &pingInterval
```

and `internal/httpserver/events_test.go`:

```go
package httpserver_test

import (
	"bufio"
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/httpserver"
	"github.com/lioneil/diskette/internal/store"
)

func TestEventsAnnounceEditsCommentsAndOtherWriters(t *testing.T) {
	*httpserver.PingInterval = 50 * time.Millisecond
	t.Cleanup(func() { *httpserver.PingInterval = 15 * time.Second })
	svc, h := open(t, fstest.MapFS{})
	ticket, err := svc.Create(domain.NewTicket{Title: "Cache the config"})
	if err != nil {
		t.Fatal(err)
	}
	dir := svc.Config().Dir
	ts := httptest.NewServer(h)
	defer ts.Close()

	client := &http.Client{Timeout: 10 * time.Second}
	read := func(target string) {
		t.Helper()
		resp, err := client.Get(ts.URL + target)
		if err != nil {
			t.Fatal(err)
		}
		resp.Body.Close()
	}
	read("/api/meta")
	resp, err := client.Get(ts.URL + "/api/events")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	if resp.Header.Get("Content-Type") != "text/event-stream" {
		t.Errorf("content type %q", resp.Header.Get("Content-Type"))
	}
	stream := bufio.NewReader(resp.Body)
	pinged := false
	next := func() string {
		t.Helper()
		for {
			line, err := stream.ReadString('\n')
			if err != nil {
				t.Fatalf("stream: %v", err)
			}
			line = strings.TrimSuffix(line, "\n")
			pinged = pinged || line == ": ping"
			if line != "" && line != ": ping" {
				return line
			}
		}
	}
	if line := next(); line != "retry: 2000" {
		t.Fatalf("first line %q", line)
	}

	// an edit in an editor, noticed by the next API read
	path := filepath.Join(dir, filepath.FromSlash(ticket.Path))
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	data = []byte(strings.Replace(string(data), "title: Cache the config", "title: Cache the whole config", 1))
	if err := os.WriteFile(path, data, 0o644); err != nil {
		t.Fatal(err)
	}
	later := time.Now().Add(time.Minute)
	if err := os.Chtimes(path, later, later); err != nil {
		t.Fatal(err)
	}
	read("/api/tickets")
	hash := store.HashBytes(data)
	if line := next(); line != `data: {"kind":"updated","code":"ABC-0001","hash":"`+hash+`"}` {
		t.Errorf("edit: %s", line)
	}

	// a comment file, which leaves the ticket file alone, noticed by the ticker
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	go h.Watch(ctx)
	comment := filepath.Join(filepath.Dir(path), "comments", "ABC-0001-comment-20261027-140200-ada.md")
	if err := os.MkdirAll(filepath.Dir(comment), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(comment, []byte("---\nauthor: ada\ncreated: 2026-10-27T14:02:00+08:00\n---\n\nLooks right.\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if line := next(); line != `data: {"kind":"updated","code":"ABC-0001","hash":"`+hash+`"}` {
		t.Errorf("comment: %s", line)
	}

	// a ticket made by another process, which refreshes the shared index itself
	cfg, err := config.Load(dir)
	if err != nil {
		t.Fatal(err)
	}
	other, err := domain.Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer other.Close()
	made, err := other.Create(domain.NewTicket{Title: "Fix the parser"})
	if err != nil {
		t.Fatal(err)
	}
	if line := next(); line != `data: {"kind":"added","code":"ABC-0002","hash":"`+made.Hash+`"}` {
		t.Errorf("other writer: %s", line)
	}
	if !pinged {
		t.Error("no ping")
	}
}
```

The edit bumps the ticket file's modification time a minute ahead, so the index sees the change whatever the file system's time resolution.

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/httpserver/ -run TestEvents` fails to compile: `undefined: pingInterval`.
- [x] **Step 3: Give the server its streams.** In `internal/httpserver/server.go`, replace the end of the `Server` struct:

```go
	mux    *http.ServeMux
}
```

with:

```go
	mux    *http.ServeMux
	// subs holds the open event streams and folders the ticket folders the last refresh saw, both guarded by mu.
	subs    map[chan api.Event]bool
	folders map[string]folder
}
```

in `New` replace:

```go
	s := &Server{svc: svc, assets: assets, mux: http.NewServeMux()}
```

with:

```go
	s := &Server{svc: svc, assets: assets, mux: http.NewServeMux(), subs: map[chan api.Event]bool{}}
```

and:

```go
	s.mux.HandleFunc("GET /api/sprints", s.sprints)
```

with:

```go
	s.mux.HandleFunc("GET /api/sprints", s.sprints)
	s.mux.HandleFunc("GET /api/events", s.events)
```

and delete the index-only refresh:

```go
// refresh brings the index up to date with the files.
func (s *Server) refresh() error {
	s.mu.Lock()
	defer s.mu.Unlock()
	_, err := s.svc.Refresh()
	return err
}
```

- [x] **Step 4: Write the hub.** Create `internal/httpserver/events.go`:

```go
package httpserver

import (
	"context"
	"encoding/json"
	"fmt"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/store"
)

// pingInterval is how often a stream sends a comment, so proxies and sleeping laptops notice a dead connection.
var pingInterval = 15 * time.Second

// folder is what a refresh saw of one ticket folder: where it is, how many files are below it and the newest
// modification time among them.
type folder struct {
	path   string
	files  int
	newest int64
}

// refresh brings the index up to date with the files and announces each ticket that changed since the last refresh.
// The index reports what this process found changed. Another process, such as the CLI, refreshes the same index
// after its own writes, so a ticket added, moved or edited there is found through its folder, which also changes
// when a comment or a document is added. The first refresh only records the folders.
func (s *Server) refresh() error {
	s.mu.Lock()
	defer s.mu.Unlock()
	ch, err := s.svc.Refresh()
	if err != nil {
		return err
	}
	cfg := s.svc.Config()
	dirs, err := store.TicketFolders(cfg.TicketsDir(), cfg.Workflow.Columns)
	if err != nil {
		return err
	}
	seen := make(map[string]folder, len(dirs))
	for _, dir := range dirs {
		seen[filepath.Base(dir)] = fingerprint(dir)
	}
	last := s.folders
	s.folders = seen
	if last == nil {
		return nil
	}
	kinds := map[string]string{}
	for kind, codes := range map[string][]string{"added": ch.Added, "updated": ch.Updated, "removed": ch.Removed, "moved": ch.Moved} {
		for _, code := range codes {
			kinds[code] = kind
		}
	}
	for code, now := range seen {
		if kinds[code] != "" {
			continue
		}
		before, ok := last[code]
		switch {
		case !ok:
			kinds[code] = "added"
		case before.path != now.path:
			kinds[code] = "moved"
		case before != now:
			kinds[code] = "updated"
		}
	}
	for code := range last {
		if _, ok := seen[code]; !ok && kinds[code] == "" {
			kinds[code] = "removed"
		}
	}
	codes := make([]string, 0, len(kinds))
	for code := range kinds {
		codes = append(codes, code)
	}
	sort.Slice(codes, func(i, j int) bool { return store.CodeLess(codes[i], codes[j]) })
	for _, code := range codes {
		e := api.Event{Kind: kinds[code], Code: code}
		if e.Kind != "removed" {
			// A folder whose ticket file does not parse has no indexed ticket, and is announced without a hash.
			if t, err := s.svc.Get(code); err == nil {
				e.Hash = t.Hash
			}
		}
		s.publish(e)
	}
	return nil
}

// fingerprint counts the files below a ticket folder and finds the newest modification time among them. A file that
// goes away during the walk is skipped. It reads the folder through os.DirFS so a symlinked ticket folder is followed,
// as the index follows it.
func fingerprint(dir string) folder {
	f := folder{path: dir}
	_ = fs.WalkDir(os.DirFS(dir), ".", func(_ string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return nil
		}
		info, err := d.Info()
		if err != nil {
			return nil
		}
		f.files++
		f.newest = max(f.newest, info.ModTime().UnixNano())
		return nil
	})
	return f
}

// publish sends e to every open stream. The caller holds mu. A stream 64 events behind is closed, and its
// EventSource reconnects and reloads.
func (s *Server) publish(e api.Event) {
	for ch := range s.subs {
		select {
		case ch <- e:
		default:
			delete(s.subs, ch)
			close(ch)
		}
	}
}

func (s *Server) subscribe() chan api.Event {
	ch := make(chan api.Event, 64)
	s.mu.Lock()
	s.subs[ch] = true
	s.mu.Unlock()
	return ch
}

func (s *Server) unsubscribe(ch chan api.Event) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.subs[ch] {
		delete(s.subs, ch)
		close(ch)
	}
}

// Watch refreshes once a second while at least one stream is open, until ctx is done, so a change made outside the
// board reaches every browser without a request. A refresh that fails is reported by the next API read.
func (s *Server) Watch(ctx context.Context) {
	tick := time.NewTicker(time.Second)
	defer tick.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-tick.C:
			s.mu.Lock()
			open := len(s.subs) > 0
			s.mu.Unlock()
			if open {
				_ = s.refresh()
			}
		}
	}
}

// events streams the live updates as Server-Sent Events: a retry line, one data frame per event and a ping comment
// every pingInterval.
func (s *Server) events(w http.ResponseWriter, r *http.Request) {
	ch := s.subscribe()
	defer s.unsubscribe(ch)
	rc := http.NewResponseController(w)
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	fmt.Fprint(w, "retry: 2000\n\n")
	if err := rc.Flush(); err != nil {
		return
	}
	ping := time.NewTicker(pingInterval)
	defer ping.Stop()
	for {
		select {
		case <-r.Context().Done():
			return
		case e, ok := <-ch:
			if !ok {
				return
			}
			data, _ := json.Marshal(e)
			fmt.Fprintf(w, "data: %s\n\n", data)
		case <-ping.C:
			fmt.Fprint(w, ": ping\n\n")
		}
		if err := rc.Flush(); err != nil {
			return
		}
	}
}
```

- [x] **Step 5: Run it, watch it pass.** `go test -race -count=1 ./internal/httpserver/` → `ok` (about 4 s: the ticker steps wait for one tick each).
- [x] **Step 6: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal/httpserver && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(httpserver): stream live updates as server-sent events"`.

### Task 6: The embedded front end

**Files:**
- Create: `internal/httpserver/assets.go`, `web/embed.go`, `web/dist/.gitkeep`, `web/.gitignore`
- Modify: `internal/httpserver/server.go` (the route in `New`)
- Test: `internal/httpserver/assets_test.go`

**Interfaces:**
- Consumes: `fs.Stat(fsys fs.FS, name string) (fs.FileInfo, error)`, `fs.ReadFile(fsys fs.FS, name string) ([]byte, error)`, `fs.ValidPath(name string) bool`, `mime.TypeByExtension(ext string) string`, `http.ServeContent(w http.ResponseWriter, req *http.Request, name string, modtime time.Time, content io.ReadSeeker)`, `fstest.MapFS`, `writeError(w http.ResponseWriter, err error)`, the helpers `open` and `get`.
- Produces: `web.Dist embed.FS`, `missingBuild string`, `encodings []struct{ ext, name string }`, `(*Server).asset(w http.ResponseWriter, r *http.Request)`, `isFile(fsys fs.FS, name string) bool`, `accepts(header, encoding string) bool`.

Reuse and confidence:
- `asset` reads from the `fs.FS` that `New` takes, so tests pass an `fstest.MapFS` and `serve` passes the embedded build. Rejected: `http.FileServerFS`, which cannot pick a precompressed variant and redirects `/index.html` to `/`.
- `"/"` is registered without a method: `GET /` conflicts with `/api/` in `ServeMux`, which panics at registration (checked with a throwaway mux).
- `web/embed.go` embeds `all:dist`, so the committed `.gitkeep` keeps the pattern valid before any build; without `all:` an unbuilt `dist` fails to compile.
- The `Content-Type` comes from the uncompressed name, so `app.js.br` is still `text/javascript`.

- [x] **Step 1: Write the failing tests.** Create `internal/httpserver/assets_test.go`:

```go
package httpserver_test

import (
	"net/http"
	"strings"
	"testing"
	"testing/fstest"
)

func TestAssetsPickAVariantAndCacheHashedFilesForever(t *testing.T) {
	_, h := open(t, fstest.MapFS{
		"index.html":            {Data: []byte("<!doctype html><title>Board</title>")},
		"assets/app-1a2b.js":    {Data: []byte("console.log(1)")},
		"assets/app-1a2b.js.br": {Data: []byte("brotli bytes")},
		"assets/app-1a2b.js.gz": {Data: []byte("gzip bytes")},
		"favicon.svg":           {Data: []byte("<svg/>")},
	})
	for _, c := range []struct{ accept, body, encoding string }{
		{"br, gzip", "brotli bytes", "br"},
		{"gzip, deflate", "gzip bytes", "gzip"},
		{"", "console.log(1)", ""},
	} {
		w := get(h, "/assets/app-1a2b.js", "Accept-Encoding", c.accept)
		if w.Code != http.StatusOK || w.Body.String() != c.body || w.Header().Get("Content-Encoding") != c.encoding {
			t.Errorf("%q: %d %q %q", c.accept, w.Code, w.Body, w.Header().Get("Content-Encoding"))
		}
		if w.Header().Get("Content-Type") != "text/javascript; charset=utf-8" || w.Header().Get("Vary") != "Accept-Encoding" || w.Header().Get("Cache-Control") != "public, max-age=31536000, immutable" {
			t.Errorf("%q headers: %v", c.accept, w.Header())
		}
	}
	if w := get(h, "/favicon.svg"); w.Body.String() != "<svg/>" || w.Header().Get("Cache-Control") != "no-cache" || w.Header().Get("Vary") != "" {
		t.Errorf("unhashed file: %q %v", w.Body, w.Header())
	}
	for _, target := range []string{"/", "/board/ABC-0001", "/assets/gone.js"} {
		w := get(h, target)
		if w.Code != http.StatusOK || w.Body.String() != "<!doctype html><title>Board</title>" || w.Header().Get("Content-Type") != "text/html; charset=utf-8" || w.Header().Get("Cache-Control") != "no-cache" {
			t.Errorf("%s: %d %q %v", target, w.Code, w.Body, w.Header())
		}
	}
}

func TestABuildWithoutTheBoardNamesMakeWeb(t *testing.T) {
	_, h := open(t, fstest.MapFS{".gitkeep": {}})
	if w := get(h, "/board"); w.Code != http.StatusOK || !strings.Contains(w.Body.String(), "<code>make web</code>") || w.Header().Get("Content-Type") != "text/html; charset=utf-8" {
		t.Errorf("page: %d %q %s", w.Code, w.Header().Get("Content-Type"), w.Body)
	}
	if w := get(h, "/api/meta"); w.Code != http.StatusOK {
		t.Errorf("api: %d", w.Code)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/httpserver/ -run 'TestAssets|TestABuild'` → FAIL: every target answers `404 "404 page not found\n"`, and `page: 404 "text/plain; charset=utf-8" 404 page not found`.
- [x] **Step 3: Route the rest.** In `New` in `internal/httpserver/server.go`, replace:

```go
	s.mux.HandleFunc("GET /files/{path...}", s.file)
```

with:

```go
	s.mux.HandleFunc("GET /files/{path...}", s.file)
	s.mux.HandleFunc("/", s.asset)
```

- [x] **Step 4: Serve the assets.** Create `internal/httpserver/assets.go`:

```go
package httpserver

import (
	"bytes"
	"io/fs"
	"mime"
	"net/http"
	"path"
	"strings"
	"time"
)

// missingBuild is every page of a binary built without the front end, which still serves the API.
const missingBuild = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>diskette</title>
<p>This diskette was built without its web board. Run <code>make web</code> in the diskette source folder, then build diskette again.</p>
</html>
`

// encodings are the precompressed variants the build writes beside a file, in the order they are preferred.
var encodings = []struct{ ext, name string }{{".br", "br"}, {".gz", "gzip"}}

// asset serves the built SPA. A file in assets is served as is, or as its Brotli or gzip variant when the browser
// takes one. Any other path gets index.html, so a deep link such as /board/ABC-0001 loads the app. The hashed files
// under assets/ never change and are cached for a year; everything else is revalidated on each load.
func (s *Server) asset(w http.ResponseWriter, r *http.Request) {
	name := strings.TrimPrefix(r.URL.Path, "/")
	if !isFile(s.assets, name) {
		name = "index.html"
	}
	if !isFile(s.assets, name) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-cache")
		_, _ = w.Write([]byte(missingBuild))
		return
	}
	file := name
	for _, enc := range encodings {
		if !isFile(s.assets, name+enc.ext) {
			continue
		}
		w.Header().Set("Vary", "Accept-Encoding")
		if file == name && accepts(r.Header.Get("Accept-Encoding"), enc.name) {
			file = name + enc.ext
			w.Header().Set("Content-Encoding", enc.name)
		}
	}
	data, err := fs.ReadFile(s.assets, file)
	if err != nil {
		writeError(w, err)
		return
	}
	if t := mime.TypeByExtension(path.Ext(name)); t != "" {
		w.Header().Set("Content-Type", t)
	}
	if strings.HasPrefix(name, "assets/") {
		w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	} else {
		w.Header().Set("Cache-Control", "no-cache")
	}
	http.ServeContent(w, r, name, time.Time{}, bytes.NewReader(data))
}

// isFile reports whether name is a file in fsys.
func isFile(fsys fs.FS, name string) bool {
	if !fs.ValidPath(name) {
		return false
	}
	info, err := fs.Stat(fsys, name)
	return err == nil && !info.IsDir()
}

// accepts reports whether an Accept-Encoding header names encoding. Quality values are not weighed.
func accepts(header, encoding string) bool {
	for _, part := range strings.Split(header, ",") {
		token, _, _ := strings.Cut(part, ";")
		if strings.TrimSpace(token) == encoding {
			return true
		}
	}
	return false
}
```

- [x] **Step 5: Embed the build.** Create `web/embed.go`:

```go
// Package web holds the web board's front end, built into dist by npm run build.
package web

import "embed"

// Dist is the built front end. It holds only .gitkeep until make web has run, and the server then serves a page
// naming make web.
//
//go:embed all:dist
var Dist embed.FS
```

an empty `web/dist/.gitkeep` (`mkdir -p web/dist && : > web/dist/.gitkeep`), and `web/.gitignore`:

```text
/dist/*
!/dist/.gitkeep
/node_modules
```

- [x] **Step 6: Run them, watch them pass.** `go test ./internal/httpserver/ && go build ./web/` → `ok` and no output. `git check-ignore -v web/dist/.gitkeep web/dist/index.html` prints `web/.gitignore:2:!/dist/.gitkeep	web/dist/.gitkeep` (kept) and `web/.gitignore:1:/dist/*	web/dist/index.html` (ignored).
- [x] **Step 7: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal/httpserver web && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(httpserver): serve the embedded front end with precompressed variants"`.

### Task 7: The serve command and the build

**Files:**
- Create: `internal/cli/serve.go`, `Makefile`
- Modify: `internal/cli/root.go:44`, `.gitignore:13` (append)
- Test: `internal/cli/serve_test.go`

**Interfaces:**
- Consumes: `(*app).with(fn func(*domain.Service) error) error`, `args(n int, usage string) cobra.PositionalArgs`, `fail.New(kind fail.Kind, message, hint string) *fail.Error`, `httpserver.New(svc *domain.Service, assets fs.FS) *httpserver.Server`, `(*httpserver.Server).Watch(ctx context.Context)`, `web.Dist embed.FS`, `fs.Sub(fsys fs.FS, dir string) (fs.FS, error)`, `signal.NotifyContext(parent context.Context, signals ...os.Signal) (context.Context, context.CancelFunc)`, `http.Server{Handler http.Handler; BaseContext func(net.Listener) context.Context}`, `(*http.Server).Serve(l net.Listener) error`, `(*http.Server).Shutdown(ctx context.Context) error`, `(*http.Server).Close() error`, and in the test `run(t *testing.T, args ...string) (int, string, string)` (`internal/cli/errors_test.go`), `Execute(args []string, stdin io.Reader, stdout, stderr io.Writer) int`.
- Produces: `serveContext func() (context.Context, context.CancelFunc)` (a package var), `(*app).serveCmd() *cobra.Command` (`--port`, default 7700), the `make web` and `make build` targets.

Reuse and confidence:
- `serve` opens and closes the project with `(*app).with` (`internal/cli/sprint.go:28`), as `sprint list` does. It listens with `net.Listen` before it prints, so `--port 0` prints the port it got and a taken port is refused before anything prints. Rejected: `http.ListenAndServe`, which hides the listener.
- The listen error is the message, as `fail.Validation` (exit 2) with the spec's hint. Rejected: matching `syscall.EADDRINUSE`, whose value differs on Windows.
- `BaseContext` ends every request context with the signal context, so an open event stream returns at once and `Shutdown` is not held for its full second (checked: SIGINT with a stream open exits 0 within milliseconds). Requests that do not watch their context, every API read, still get the second.
- `serveContext` is a package var a test replaces, like `lock.Timeout` (`internal/lock/lock.go:16`).
- `.PHONY: web build` is needed: `web` is also a folder, so without it `make web` reports the target up to date and builds nothing.

- [x] **Step 1: Write the failing test.** Create `internal/cli/serve_test.go`:

```go
package cli

import (
	"bufio"
	"context"
	"fmt"
	"io"
	"net"
	"net/http"
	"strings"
	"testing"
	"time"
)

func TestServeAnswersUntilInterrupted(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}

	taken, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer taken.Close()
	port := fmt.Sprint(taken.Addr().(*net.TCPAddr).Port)
	if code, _, stderr := run(t, "serve", "--port", port); code != 2 || !strings.Contains(stderr, "hint: run diskette serve --port N with a free port") {
		t.Errorf("port in use: %d %q", code, stderr)
	}

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	original := serveContext
	serveContext = func() (context.Context, context.CancelFunc) { return ctx, cancel }
	t.Cleanup(func() { serveContext = original })
	out, in := io.Pipe()
	done := make(chan int, 1)
	go func() { done <- Execute([]string{"serve", "--port", "0"}, strings.NewReader(""), in, io.Discard) }()
	line, err := bufio.NewReader(out).ReadString('\n')
	if err != nil || !strings.HasPrefix(line, "serving Shop at http://127.0.0.1:") {
		t.Fatalf("printed %q %v", line, err)
	}
	_, url, _ := strings.Cut(strings.TrimSpace(line), " at ")
	resp, err := http.Get(url + "/api/meta")
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Errorf("meta: %d", resp.StatusCode)
	}
	cancel()
	select {
	case code := <-done:
		if code != 0 {
			t.Errorf("exit %d", code)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("serve did not stop")
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/cli/ -run TestServe` fails to compile: `undefined: serveContext`.
- [x] **Step 3: Write the command.** Create `internal/cli/serve.go`:

```go
package cli

import (
	"context"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"syscall"
	"time"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/httpserver"
	"github.com/lioneil/diskette/web"
)

// serveContext is what serve runs until: SIGINT or SIGTERM. A test replaces it to stop serve itself.
var serveContext = func() (context.Context, context.CancelFunc) {
	return signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
}

func (a *app) serveCmd() *cobra.Command {
	var port int
	c := &cobra.Command{
		Use:   "serve",
		Short: "Serve the web board on this machine",
		Long:  "Serves the web board and its JSON API on 127.0.0.1 only, until interrupted. --port 0 takes a free port.",
		Args:  args(0, "serve [--port N]"),
		RunE: func(*cobra.Command, []string) error {
			return a.with(func(s *domain.Service) error {
				assets, err := fs.Sub(web.Dist, "dist")
				if err != nil {
					return err
				}
				ln, err := net.Listen("tcp", net.JoinHostPort("127.0.0.1", strconv.Itoa(port)))
				if err != nil {
					return fail.New(fail.Validation, err.Error(), "run diskette serve --port N with a free port")
				}
				ctx, stop := serveContext()
				defer stop()
				srv := httpserver.New(s, assets)
				go srv.Watch(ctx)
				// Request contexts end with ctx, so an open event stream closes at once on shutdown.
				hs := &http.Server{Handler: srv, BaseContext: func(net.Listener) context.Context { return ctx }}
				served := make(chan error, 1)
				go func() { served <- hs.Serve(ln) }()
				fmt.Fprintf(a.stdout, "serving %s at http://%s\n", s.Config().Project.Name, ln.Addr())
				select {
				case err := <-served:
					return err
				case <-ctx.Done():
				}
				// Open requests get a second to finish.
				timeout, cancel := context.WithTimeout(context.Background(), time.Second)
				defer cancel()
				if err := hs.Shutdown(timeout); err != nil {
					hs.Close()
				}
				return nil
			})
		},
	}
	c.Flags().IntVar(&port, "port", 7700, "the port to listen on, 0 for any free one")
	return c
}
```

and in `internal/cli/root.go`, in the `root.AddCommand(...)` call on line 44, replace:

```go
a.checkCmd(), a.importCmd())
```

with:

```go
a.checkCmd(), a.importCmd(), a.serveCmd())
```

- [x] **Step 4: Run it, watch it pass.** `go test ./internal/cli/ -run TestServe` → `ok`.
- [x] **Step 5: Add the build targets.** Create `Makefile` (recipe lines start with a tab):

```make
.PHONY: web build

web:
	cd web && npm ci && npm run build

build: web
	go build -o diskette ./cmd/diskette
```

and append to `.gitignore`:

```text
/diskette
```

`make -n build` prints `cd web && npm ci && npm run build` and `go build -o diskette ./cmd/diskette`. `make web` itself runs once the front end's `web/package.json` exists.

- [x] **Step 6: Run the suite.** `test -z "$(gofmt -l .)" && go vet ./... && go test -count=1 ./...` → every package `ok`, with `internal/httpserver` among them and `web` reporting `[no test files]`.
- [x] **Step 7: Commit.** `git add internal/cli Makefile .gitignore && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(cli): add serve and the make targets for the web build"`.

### Testing

- [x] **Unit** · `internal/index/query_test.go`: `TestParseQuery`. `internal/domain/domain_test.go`: `TestTicketsResolvesTheSprintAndLeavesOutBodies`.
- [x] **Feature** · `internal/httpserver/server_test.go`: `TestGuardsRefuseAnotherHostOrOrigin`, `TestMetaDescribesTheProject`, `TestAnUnknownAPIPathIsNotFound`. `internal/httpserver/api_test.go`: `TestTheAPIReturnsWhatTheCLIPrints`, `TestAReadWaitsOnAWriterThenReportsTheLock`. `internal/httpserver/files_test.go`: `TestFilesServesTheLinkRootsOnly`, `TestFilesNeverServesTheStateFolder`. `internal/httpserver/events_test.go`: `TestEventsAnnounceEditsCommentsAndOtherWriters`. `internal/httpserver/assets_test.go`: `TestAssetsPickAVariantAndCacheHashedFilesForever`, `TestABuildWithoutTheBoardNamesMakeWeb`. `internal/cli/serve_test.go`: `TestServeAnswersUntilInterrupted`. `cmd/diskette/testdata/list.txtar`, unchanged, still passes.
- [x] **Verification** · Spec VP-1, VP-2, VP-3, VP-4. Tick only after Verified when holds (use the verification skill). VP-1 builds with `make build` and expects `/` to return the SPA; the SPA and `web/package.json` arrive with the front-end phase, so this Manual builds with `go build` and `/` returns the page naming `make web`. VP-1's `make build` and SPA checks are completed after the front-end phase. *Verified 2026-10-28: Manual steps 1 to 14 driven against a real `serve` on a copy of the repo, 14/14 held (step 12's live events also cover part of VP-6); `go test -count=1 ./...` all ok, `gofmt -l .` empty, `go vet ./...` clean.*

##### Manual *(covers VP-1, VP-2, VP-3, VP-4)*

Run every step in one shell: the steps share `D` and `PID`.

1. Build: `rm -rf /tmp/serve-manual && mkdir -p /tmp/serve-manual && cd /storage/development/lioneil/diskette && go build -o /tmp/serve-manual/diskette ./cmd/diskette`.
2. Copy the repo, which keeps `.diskette/team.yml` and `.diskette/local.yml` if this clone has them (git holds neither): `cp -r /storage/development/lioneil/diskette /tmp/serve-manual/repo && cd /tmp/serve-manual/repo && D=/tmp/serve-manual/diskette`. Then `$D whoami lioneil`; if it says `lioneil` is not on the team, run `$D team add lioneil --name "John Lioneil Dionisio"` and `$D whoami lioneil` again. Without a handle `me` is null in step 7 and `comment` in step 12 fails for want of an author.
3. Start it: `$D serve > /tmp/serve-manual/serve.log 2>&1 & PID=$!; sleep 1; cat /tmp/serve-manual/serve.log`. Expect `serving diskette at http://127.0.0.1:7700`.
4. A page: `curl -si http://127.0.0.1:7700/board/DEV-0004 | grep -E '^(HTTP|Cache-Control|Content-Type)|make web'`. Expect `HTTP/1.1 200 OK`, `Cache-Control: no-cache`, `Content-Type: text/html; charset=utf-8` and `<p>This diskette was built without its web board. Run <code>make web</code> in the diskette source folder, then build diskette again.</p>` (the SPA is not built in this phase).
5. A second server on the same port: `$D serve; echo "exit $?"`. Expect `error: listen tcp 127.0.0.1:7700: bind: address already in use`, `hint: run diskette serve --port N with a free port` and `exit 2`.
6. The guards: `curl -s -H 'Host: evil.test' -w ' %{http_code}\n' http://127.0.0.1:7700/api/meta; curl -s -H 'Origin: http://evil.test' -w ' %{http_code}\n' http://127.0.0.1:7700/api/meta; curl -s -o /dev/null -H 'Origin: http://localhost:5173' -w '%{http_code}\n' http://127.0.0.1:7700/api/meta`. Expect `{"error":{"code":"forbidden","message":"host evil.test is not this machine"}}` then ` 403`, `{"error":{"code":"forbidden","message":"origin http://evil.test may not call this board"}}` then ` 403`, and `200`.
7. The meta: `curl -s http://127.0.0.1:7700/api/meta | jq -c '{name, key, columns: [.columns[].name], hidden: [.columns[] | select(.hidden) | .name], me: .me.handle}'`. Expect `{"name":"diskette","key":"DEV","columns":["backlog","todo","in-progress","review","done","archived"],"hidden":["archived"],"me":"lioneil"}`.
8. The API mirrors the CLI: `diff <(curl -s http://127.0.0.1:7700/api/tickets | jq -S .) <($D list --json | jq -S .) && echo same; diff <(curl -s 'http://127.0.0.1:7700/api/tickets?all=1&q=type%3Dfeature' | jq -S .) <($D list --all type=feature --json | jq -S .) && echo same; diff <(curl -s http://127.0.0.1:7700/api/tickets/DEV-0004 | jq -S .) <($D show DEV-0004 --json | jq -S .) && echo same; diff <(curl -s http://127.0.0.1:7700/api/sprints | jq -S .) <($D sprint list --json | jq -S .) && echo same`. Expect `same` four times and no diff lines.
9. The errors: `curl -s -w ' %{http_code}\n' http://127.0.0.1:7700/api/tickets/DEV-9999; curl -s -w ' %{http_code}\n' 'http://127.0.0.1:7700/api/tickets?q=bogus%3D1'`. Expect `{"error":{"code":"not_found","message":"no ticket DEV-9999","hint":"run diskette list --all to see every code"}}` then ` 404`, and `{"error":{"code":"validation","message":"unknown query key bogus"}}` then ` 422`.
10. A spec: `curl -sI http://127.0.0.1:7700/files/docs/dev/in-progress/DEV-0004/DEV-0004-spec-web-board-kanban-backlog-sprint-planning-burndown-and-browse.md | grep -E '^(HTTP|Content-Type|Content-Security-Policy|X-Content-Type-Options)'`. Expect `HTTP/1.1 200 OK`, `Content-Security-Policy: sandbox`, `Content-Type: text/markdown; charset=utf-8` and `X-Content-Type-Options: nosniff`.
11. Everything else under `/files/`: `for p in .diskette/config.yml go.mod docs/dev/in-progress/DEV-0004; do curl -s -o /dev/null -w "$p %{http_code}\n" http://127.0.0.1:7700/files/$p; done; curl -s --path-as-is -w ' %{http_code}\n' http://127.0.0.1:7700/files/docs/dev/../../go.mod`. Expect `.diskette/config.yml 404`, `go.mod 404`, `docs/dev/in-progress/DEV-0004 404`, then `{"error":{"code":"not_found","message":"no file docs/dev/../../go.mod"}}` and ` 404` (`--path-as-is` keeps curl from cleaning the path itself).
12. Live updates from the CLI, which refreshes the shared index itself: `curl -sN --max-time 4 http://127.0.0.1:7700/api/events > /tmp/serve-manual/events.txt & sleep 1; C=$($D new 'Live' | cut -f1); sleep 1; $D comment $C 'hello' > /dev/null; wait $!; cat /tmp/serve-manual/events.txt; $D show $C --json | jq -r .hash`. Expect `retry: 2000`, `data: {"kind":"added","code":"DEV-0020","hash":"<H>"}` and `data: {"kind":"updated","code":"DEV-0020","hash":"<H>"}`, each followed by a blank line, then `<H>` again: the three hashes are equal. `DEV-0020` is the next code at the time of writing; `$C` holds whichever code `new` printed.
13. Stop it with the signal Ctrl+C sends while a stream is still open: `curl -sN http://127.0.0.1:7700/api/events > /dev/null & S=$!; sleep 1; kill -INT $PID; wait $PID; echo "exit $?"; kill $S`. Expect `exit 0` at once, well inside the one-second grace.
14. Cleanup: `cd /storage/development/lioneil/diskette && rm -rf /tmp/serve-manual`.

## Phase 2: The board in the browser

The viewer's Vue SPA, ported onto the API from Phase 1 and restyled with Gesso, is built, precompressed and embedded, and shows the board, every ticket and live changes.

This phase is planned to the task and behaviour level. The component markup is written during implementation against Gesso's kits, since `/storage/development/codrasil/gesso/index.html` holds the reference markup for every part named below. The pure modules are specified test first with their cases.

Every task in this phase reads, before it starts: `/storage/development/codrasil/gesso/CLAUDE.md` (Gesso's anatomy and conventions), the agent-kit viewer at `/home/lioneil/Code/lioneil/agent-kit/tools/docs/src/` (the code being ported), and the approved mockup at `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0004/progress/mockup/` (`index.html`, `styles/app.css`, `app.js`). The mockup is the visual and behavioural target: its `app.css` rules move into `web/src/styles/app.css` and the components, keeping the `dk-` prefix, and its `app.js` behaviour is reimplemented in Vue. Its field dropdowns, notifications bell and "Mockup:" palette commands are not built here (DEV-0016, DEV-0018, mockup-only). The API it consumes, served by Phase 1:

- `GET /api/meta` (`dir` is the project folder's absolute path) → `{name, key, dir, columns: [{name, resolved, hidden}], team: [{handle, name, email?, kind?}], me: {handle, name, source} | null}`.
- `GET /api/tickets?q=QUERY&all=1` → `[Ticket]` without `body`. Ticket keys: `code, column, title, type, priority, assignee?, reporter?, labels[], points?, due?, parent?, sprint?, order?, created?, updated?, resolved?, path, hash`. Priorities: Highest, High, Medium, Low, Lowest.
- `GET /api/tickets/{code}` → the Ticket with `body`, `links: [{kind, code, title?}]` (kinds `blocks`, `blocked-by`, `relates`, `duplicates`, `duplicated-by`), `docs: [{kind, path}]`, `comments: [{id, author, created, reply_to?, path, body}]`.
- `GET /api/sprints` → `[{code, name, state, start?, end?, goal?, ...}]`.
- `GET /api/events` → SSE frames `data: {"kind":"added|updated|removed|moved","code":"ABC-0001","hash":"..."}`.
- `GET /files/<path relative to the project folder>` → the raw file, under the tickets root (config `root`, default `docs/dev`) or `docs/wiki/` only.
- Errors: `{"error":{"code","message","hint"}}`.

### Task 8: Scaffold `web/` and the build

**Files:** `web/package.json`, `web/package-lock.json`, `web/vite.config.js`, `web/index.html`, `web/scripts/compress.mjs`, `web/public/fonts/eb-garamond-latin-wght-normal.woff2`, `web/src/styles/{imago-tokens,imago-components,app}.css`, `web/src/main.js`, `web/src/router.js`, `web/src/App.vue`. `web/.gitignore`, `web/embed.go` and `web/dist/.gitkeep` already exist from Task 6.

Reuse and confidence: the Vite and plugin setup mirrors `/home/lioneil/Code/lioneil/agent-kit/tools/docs/package.json` and its Vite config, upgraded to current pinned versions. Rejected: a compression plugin for Vite, a dependency where `node:zlib` does the same in thirty lines.

- [x] **Step 1: Packages.** In `web/`, `npm init -y`, then install with exact versions (`npm install --save-exact`) checked with `npm view <pkg> time` to be at least two weeks old: `vue`, `vue-router`, `marked`, `dompurify`, `mermaid`; dev: `vite`, `@vitejs/plugin-vue`, `@fontsource-variable/eb-garamond`. Set `"type": "module"`, `"private": true` and the two scripts: `dev` `vite`, `build` `vite build && node scripts/compress.mjs`. (Built first with Vitest and Playwright as well; both were removed with their scripts when the front end dropped automated tests.)
- [x] **Step 2: Gesso styles.** Copy the inner text of `<style id="imago-tokens">` and `<style id="imago-components">` from `/storage/development/codrasil/gesso/index.html` verbatim into `web/src/styles/imago-tokens.css` and `imago-components.css` with a Node one-liner that slices between the opening tag and the next `</style>`, and prepend `/* Copied verbatim from Gesso vN. */` with the version from the guide's `<span class="badge sg-ver">vN</span>`. Copy `node_modules/@fontsource-variable/eb-garamond/files/eb-garamond-latin-wght-normal.woff2` to `web/public/fonts/`. `app.css` opens with the `@font-face` for `'EB Garamond'` at `/fonts/eb-garamond-latin-wght-normal.woff2`, weight `400 800`, `font-display: swap`.
- [x] **Step 3: Vite config.** `build.sourcemap: false`, output under `assets/` with hashed names, Mermaid split into its own chunk by the dynamic `import('mermaid')` that Task 11 adds. `build.emptyOutDir: false` with a small plugin in the config that empties `dist/` except `.gitkeep` at build start, so `go build` keeps compiling `web.Dist` after a build. `server.proxy` sends `/api` and `/files` to `http://127.0.0.1:7700`. `test.environment: 'node'`.
- [x] **Step 4: `compress.mjs`.** Walk `dist/`; for each `.js`, `.css`, `.svg` and `.html`, write `<file>.br` (`zlib.brotliCompressSync` at quality 11) and `<file>.gz` (`zlib.gzipSync` at level 9). Read `dist/index.html`, collect the `src` of its module script and the `href` of each `<link rel="modulepreload">`, sum their gzipped sizes, print `initial JavaScript: N KB gzipped (budget 150 KB)`, and exit 1 when N passes 150.
- [x] **Step 5: A shell that renders.** `index.html` mounts `#app` and preloads `/fonts/eb-garamond-latin-wght-normal.woff2` (`as="font" type="font/woff2" crossorigin`). `main.js` imports the three style files in token, component, app order and mounts `App.vue` with the router; `router.js` uses `createWebHistory` with `/` redirecting to `/board` and `/board/:code?` lazily importing `KanbanBoard.vue` (an empty placeholder until Task 10).
- [x] **Step 6: Build.** `cd /storage/development/lioneil/diskette/web && npm run build` → Vite writes `dist/index.html` and `dist/assets/*`, the compress script prints the initial size under 150 KB, and `ls -a dist` still lists `.gitkeep`. Then `cd .. && go build ./... && git status --short web/dist` → nothing listed.
- [x] **Step 7: Commit.** `git add web && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "build: scaffold the web board with Gesso styles and precompressed assets"`.

### Task 9: Links, filters and live dispatch

**Files:** `web/src/lib/links.js`, `web/src/lib/boardView.js`, `web/src/lib/live.js`.

**Interfaces (produced):**
- `resolveLink(href: string, fromPath: string, root: string) => {external: string} | {anchor: string} | {route: string, doc?: string} | {href: string}`
- `TICKET_FILE: RegExp` matching `<root>/<column>/<CODE>/<CODE>-ticket-<slug>.md`
- `PRIORITY_RANK = {Highest: 0, High: 1, Medium: 2, Low: 3, Lowest: 4}`, `SORT_FIELDS = ['manual', 'priority', 'code', 'updated']`, `DEFAULT_FILTERS`, `DEFAULT_SORT = {field: 'manual', dir: 'asc'}`
- `filterTickets(tickets, text, filters) => Ticket[]`, `sortTickets(tickets, sort) => Ticket[]`, `groupByColumn(tickets, columns) => [{name, resolved, tickets}]` (non-hidden columns only, in config order)
- `dispatch(event: {kind, code, hash}, openCode: string | null) => {reloadBoard: boolean, refetchTicket: boolean}`, `debounce(fn, ms) => (...args) => void`

Reuse and confidence: `boardView.js` mirrors `/home/lioneil/Code/lioneil/agent-kit/tools/docs/src/boardView.js` with Diskette's fields in place of size, spec and plan flags; `live.js` takes the dispatch out of `useLiveUpdates.js` there so it can be tested without a DOM. 

- [x] **Step 1: The behaviour.** The three modules satisfy these cases (written first as Vitest tests, which were removed with the rest of the front-end tests). `resolveLink`, with root `docs/dev` and the source `docs/dev/backlog/ABC-0001/ABC-0001-ticket-first.md`:
  - `../ABC-0002/ABC-0002-ticket-second.md` → `{route: '/board/ABC-0002'}`; the same link from a file in another column (`../../todo/ABC-0002/ABC-0002-ticket-second.md`) → `{route: '/board/ABC-0002'}`.
  - `ABC-0001-spec-first.md` → `{route: '/board/ABC-0001', doc: 'docs/dev/backlog/ABC-0001/ABC-0001-spec-first.md'}`.
  - `artifacts/shot.png` → `{href: '/files/docs/dev/backlog/ABC-0001/artifacts/shot.png'}`; `../../../wiki/home.md` → `{href: '/files/docs/wiki/home.md'}`.
  - `https://example.com/x` → `{external: 'https://example.com/x'}`; `#goal` → `{anchor: 'goal'}`; `ABC-0001-spec-first.md#goal` keeps `#goal` on the route as `doc` plus anchor.
  - a link that climbs above the project folder resolves to `{href: '/files/<cleaned path>'}` without `..` segments, and the server's 404 handles it.

  `boardView.js`: text matches code and title case-insensitively; type, priority, assignee, label and sprint filters each narrow; an empty filter keeps all; `manual` keeps the server order; `priority` puts Highest first and unset last; `code` orders `ABC-0002` before `ABC-0010`; `updated` puts the newest first; `groupByColumn` drops hidden columns and keeps config order with empty columns present. `live.js`: every kind reloads the board; `updated` for the open code refetches it and for another code does not; `removed` of the open code refetches (so the drawer can show not-found); `debounce` collapses three calls inside 150 ms into one.
- [x] **Step 2: Implement the three modules.** `resolveLink` joins `href` (without its `#fragment`) onto the directory of `fromPath` with POSIX path rules, normalises `.` and `..`, then tests the result against `TICKET_FILE` built from `root`, then against `<root>/<column>/<CODE>/<file>`, and returns the matching shape.
- [x] **Step 3: Commit.** `git add web/src/lib && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(web): resolve relative links, filter and sort tickets, and dispatch live updates"`.

### Task 10: The board

**Files:** `web/src/api.js`; `web/src/composables/{useMeta,useBoard,useBoardView}.js`; `web/src/components/kanban/{KanbanBoard,KanbanColumn,KanbanCard}.vue`, `web/src/components/board/{BoardToolbar,FilterPopover,SortControl,SearchInput}.vue` and the Lucide icons they use, ported from the same paths under `/home/lioneil/Code/lioneil/agent-kit/tools/docs/src/components/`.

**Interfaces (consumed):** `GET /api/meta`, `GET /api/tickets`, `filterTickets`, `sortTickets`, `groupByColumn`, `DEFAULT_FILTERS`, `DEFAULT_SORT` from Task 9. **(Produced):** `getMeta()`, `getTickets(q?, all?)`, `getTicket(code)`, `getSprints()`, `getFile(path)` (text), `openEvents(onEvent, onOpen, onError)`, each throwing an `Error` carrying the API's `message` and `hint`; `useBoard() => {columns, tickets, loading, error, load}`; `useBoardView() => {text, filters, sort, viewColumns}`.

Reuse and confidence: `useBoard` mirrors the viewer's `composables/useBoard.js` without `move` (drag and drop is a later change); `useBoardView` mirrors `composables/useBoardView.js` with storage reads and writes inside `try`. Rejected: Pinia, a store library for two module-level refs.

- [x] **Step 1: Port the API client and composables.** Module-level refs as in the viewer, so the board, the palette and the live updates share one copy. `useBoardView` stores `{filters, sort}` under the key `diskette.board.view` and falls back to the defaults when storage throws or holds something unreadable.
- [x] **Step 2: Port the board onto Gesso, to the mockup.** Copy the four kanban and four toolbar components, drop drag and drop, `featured_image`, size, and the spec and plan flags, and rewrite their templates onto the Gesso kanban kit (`kcol`, `kcol-head`, `kcol-body`, `kcol-empty`, `kcard`, `k-top`, `k-title`, `k-meta`, `k-labels`, `.prio`, `.label`, `.avatar`) and the mockup's `dk-` classes. A card shows code, type icon, points, title, labels, priority, sprint, comment and document counts and the assignee's avatar (an agent's is the bot glyph); it is a link to `/board/<CODE>`, so Tab reaches it and Enter opens it, and arrow keys move between cards. A resolved column's titles are struck through in `--text`. Each column head has its status dot, count and a collapse button (the column narrows to a rail with a `flex-basis` transition). `BoardToolbar` is the mockup's one-row `.dk-head`: title and count on the left; on the right the white `.field-text` filter (`/` focuses it), borderless `btn ghost sm` filter menus in Gesso's `.menu-panel` with `.mi` rows (assignee rows lead with the avatar, which the tick replaces when chosen), a "Clear" button with an `x` icon while a filter is on, Gesso's `.vsep`, then the sort menu; it wraps into two rows under a `container` query at 940px. The board has no padding: the columns carry the gutters as margin (first and last) and the board pads only its top, so columns are `max-height: 100%`, end flush with the bottom, and the board never scrolls vertically. A wheel over empty board space eases `scrollLeft` toward an accumulated target each frame (at least 1px a step, instant under reduced motion); Shift+wheel and wheels inside a column are left to the browser. The page never scrolls sideways.
- [x] **Step 3: Check it by hand against the dev server.** In one terminal `cd /storage/development/lioneil/diskette && go run ./cmd/diskette serve`; in another `cd web && npm run dev`, then open the printed Vite URL at `/board`. Expect this repo's columns and tickets; type `web` in the filter and expect only the web board tickets; reload and expect the filter kept.
- [x] **Step 4: Build.** `npm run build` → budget printed under 150 KB.
- [x] **Step 5: Commit.** `git add web && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(web): show the kanban board with filters and sorting"`.

### Task 11: The ticket drawer

**Files:** `web/src/composables/useTicket.js`, `web/src/composables/useFocusTrap.js`; `web/src/components/kanban/{ItemDetail,TicketMeta}.vue`, `web/src/components/controls/{Markdown,DocSection}.vue` (ported); `web/src/components/ticket/{TicketLinks,TicketComments}.vue` (new).

**Interfaces (consumed):** `GET /api/tickets/{code}`, `GET /files/<path>`, `resolveLink(href, fromPath, root)` from Task 9, the route `/board/:code` with an optional `doc` query. **(Produced):** `useTicket() => {ticket, notFound, loading, load(code)}`.

Reuse and confidence: the drawer mirrors the viewer's `ItemDetail.vue` and `DocSection.vue`, with Diskette's `docs` list in place of the tracker's specs and plans, and the mockup's overlay panel and bottom sheet in place of the viewer's `ResizablePanel`. The resize is the mockup's pointer-capture handle (`.dk-resize`, `role="separator"`), a few lines in the component. Rejected: keeping `ResizablePanel`, which docks the panel beside the board.

- [x] **Step 1: The drawer.** `KanbanBoard` opens `ItemDetail` when the route has a code, inside a `<Transition>`: a panel absolutely placed over the board's right side above `.dk-drawer-scrim` (clicking it routes to `/board`; the main area and sidebar are `inert` while it is open), and a bottom sheet over a fixed scrim at 760px and below. Its left edge resizes it between 360px and `innerWidth - 160`, by pointer drag, by the arrow keys (Shift for 96px steps), Home and End, and a double-click back to 480px; the width is kept in `localStorage` under `diskette.drawer.width` inside `try`. The 55px head has the type icon, the code, a copy-path button (copies `meta.dir + '/' + ticket.path` and toasts "Copied <file name>"), a copy-link button and close. Then the serif title; `TicketMeta` as the meta grid (type, priority, column, assignee, reporter, points, sprint, parent as a link, labels, due, created, updated, resolved, each row only when set), each value a 24px `.dk-slot` glyph then its text, the four editable-later fields read-only; the body through `Markdown`; `TicketLinks` grouped by kind, each title a link to its ticket; one `DocSection` per entry of `docs` (Gesso accordion read as a file row: file icon, kind, file name, a copy-path button that does not toggle the section, the caret; collapsed; fetching `/files/<path>` on first open with a skeleton meanwhile); `TicketComments` in order, with replies indented under their `reply_to`, or the CLI hint when there are none. An unknown code shows "No ticket <CODE>" with a link back to the board.
- [x] **Step 2: Markdown.** `Markdown.vue` renders with `marked`, sanitises with DOMPurify, then rewrites every `a[href]` and `img[src]` with `resolveLink` against the file the text came from: routes navigate through the router (a `doc` result adds `?doc=<path>`, which expands that section and scrolls it into view), `href` results become `/files/...`, external links get `target="_blank" rel="noopener"`, anchors scroll inside the drawer. A `mermaid` code block triggers `await import('mermaid')` and renders in place; no Mermaid code loads otherwise.
- [x] **Step 3: Focus.** Escape or the scrim closes the drawer by routing to `/board`, after clearing `inert`; focus returns to the card that opened it, found by its code. The drawer traps focus while open (`useFocusTrap`, ported).
- [x] **Step 4: Check it by hand.** With the two dev servers from Task 10, open `/board/DEV-0004`: expect its fields, body, and its spec and plan as sections; the copy-path buttons put `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0004/DEV-0004-ticket-…md` and the spec's path on the clipboard; drag the left edge and expect the width kept after a reload; click the DEV-0016 link in its body and expect DEV-0016's drawer; reload on `/board/DEV-0004` and expect the drawer open; click the scrim, open it again and press Escape, and each time expect focus on the DEV-0004 card.
- [x] **Step 5: Build, check the budget, commit.** `npm run build` → passes, and the budget line still under 150 KB with Mermaid outside it. `git add web && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(web): open a ticket with its fields, body, links, documents and comments"`.

### Task 12: The shell and live updates

**Files:** `web/src/App.vue`; `web/src/composables/{useLiveUpdates,useTheme,useShortcuts}.js`; `web/src/components/sidebar/Sidebar.vue`, `web/src/components/controls/{CommandPalette,ShortcutsModal,Kbd}.vue` (ported); `web/src/components/shell/{AppBar,CommandCentre,SettingsModal,OfflineBanner}.vue` (new); `web/src/assets/freehand/{board,sprints,reports,wiki,chat}.svg`, copied from `/home/lioneil/Downloads/freehand-icons/` (Layouts-Top-Three-Columns, Focus-Motion, Performance-Increase-Clipboard, Bookmarks-Document, Messages-Bubble-Square-Text) with the `#0c6fff` fills given `class="tint"` and the `#020202` fills `class="ink"`, as the mockup's sprite does.

**Interfaces (consumed):** `GET /api/meta`, `GET /api/tickets?q=`, `GET /api/events`, `dispatch` and `debounce` from Task 9, `useBoard().load`, `useTicket().load`. **(Produced):** `useLiveUpdates() => {start, connected}`.

Reuse and confidence: the viewer's `useLiveUpdates.js`, `useTheme.js`, `useShortcuts.js`, `CommandPalette.vue` and `Sidebar.vue` are ported with the wiki and logs parts removed. Rejected: one `EventSource` per view, which multiplies connections and misses events between mounts.

- [x] **Step 1: Live updates.** One `EventSource` on `/api/events` for the app's lifetime. Each event goes through `dispatch`: a board reload debounced by 150 ms, and a refetch of the open ticket that keeps the drawer's scroll position. On `open` after an error, and on focus or visibility after 30 s or more away, reload the board and the open ticket. `connected` is false while the stream is down; `OfflineBanner` shows "Can't reach diskette serve. Retrying." while it is false.
- [x] **Step 2: The shell.** `AppBar` is the mockup's 48px `.dk-bar`: the sidebar toggle (`[` too) and the project name from `/api/meta` in the navy serif with its key as a `.badge` on the left, `CommandCentre` in the middle, and on the right the Live pill (from `connected`), the shortcuts button and the Settings button, whose tooltips open downward. The sidebar has no project name, search or theme switch: Board with its count, the columns with counts (each scrolls the board to its column), the later views disabled with the freehand icons, and `me` at the bottom opening Settings. `SettingsModal` is Gesso's flush dialog with a borderless close and sections of titled rows: Appearance with the theme as a `.btn-group` of `btn depressed sm` buttons (System, Light, Dark) that sets `data-theme` on `<html>` or removes it for system and remembers the choice in `localStorage` inside `try`; This board with the project, `dir`, the served address and `me`. At 760px and below the sidebar is a bottom sheet with a grabber (at most 80dvh, rising with a transform) over a full-screen scrim that closes it, as the ticket panel is, the project name hides and the command centre fills the bar. The drawer, sidebar, menus, palette, dialogs and scrims enter and leave through `<Transition>` with the mockup's keyframes. The document title is `<project name> board`.
- [x] **Step 3: Palette and shortcuts.** The command centre, Cmd+K on macOS and Ctrl+K elsewhere open Gesso's command palette in place over it (`.dk-palette`); empty, it lists recently opened tickets; typing queries `/api/tickets?q=<text>` (debounced 150 ms), arrows move, Enter opens the ticket. Cmd+Shift+P or Ctrl+Shift+P, or a leading `>`, lists the commands (go to the board, open settings, the three themes, show shortcuts, toggle the sidebar, copy the open ticket's link). `?` opens the shortcuts dialog. Key hints read the platform from `navigator.platform` (or `userAgentData`).
- [x] **Step 4: Check it by hand.** Serve a copy so the test writes stay out of the branch: `rm -rf /tmp/web-dev && cp -r /storage/development/lioneil/diskette /tmp/web-dev && cd /tmp/web-dev && go run ./cmd/diskette serve`, and `cd /storage/development/lioneil/diskette/web && npm run dev` in a second terminal. With `/board/DEV-0004` open, run `go run /storage/development/lioneil/diskette/cmd/diskette comment DEV-0004 "live"` from `/tmp/web-dev`: the comment appears within two seconds. Stop the Go server and expect the banner; start it again and expect the banner gone and the board reloaded. Then `rm -rf /tmp/web-dev`.
- [x] **Step 5: Build, commit.** `npm run build` → passes, budget under 150 KB. `git add web && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(web): add the shell, command palette, themes and live updates"`.

### Task 13: End to end

Dropped: the front end has no automated tests. The board is proven by the Manual walkthrough below and the User Testing Guide.

### Testing

- [x] **Unit** · N/A: the front end has no automated tests.
- [x] **Feature** · N/A: the front end has no automated tests; the Manual walkthrough below drives the board in a browser.
- [x] **Verification** · Spec VP-1 (its `make build` and SPA checks), VP-5, VP-6, VP-7. Tick only after Verified when holds (use the verification skill). *Verified 2026-10-28: the Manual below was driven against the `make build` binary on a scratch copy of the repo at 1280 by 800 and 390 by 844 (11 of 12 steps held at aab4ead; the one failure, Clear under the sort button at 1280, was fixed in 4b97878 and checked headlessly at 390, 760, 941, 1024, 1280 and 1920 with the sidebar and the drawer open and closed). Live updates appeared in 0.2 to 1 s; brotli, gzip and the inflated fallback, immutable and no-cache headers, the deep-link reload and the plain `go build` page naming `make web` all held. Mermaid flowchart, sequence, class, state, ER, gantt, pie, journey, git graph and mindmap rendered; architecture and math showed the not-available note. The board, drawer, shell and header headless checks passed again at 7992d5d.*

##### Manual *(covers VP-1, VP-5, VP-6, VP-7)*
1. Build: `cd /storage/development/lioneil/diskette && make build` → the budget line under 150 KB, then `./diskette` exists.
2. Copy the repo with its untracked team files: `rm -rf /tmp/board-manual && cp -r /storage/development/lioneil/diskette /tmp/board-manual && cd /tmp/board-manual`. Run `./diskette whoami lioneil`; if it says `lioneil` is not on the team, run `./diskette team add lioneil --name "John Lioneil Dionisio"` and `./diskette whoami lioneil` (this clone keeps no team file). Then `./diskette serve` → an `INFO` badge with `Serving diskette at http://127.0.0.1:7700`. Leave it running.
3. In a second terminal: `curl -s http://127.0.0.1:7700/ | grep -c '<div id="app">'` → `1`.
4. Open http://127.0.0.1:7700/board at 1280px. Expect the backlog, todo, in-progress, review and done columns, DEV-0004 in in-progress, DEV-0016 and DEV-0017 in backlog, and no archived column.
5. Filter by type `bug` → only DEV-0013. Clear it and sort by priority → DEV-0003 (High) first in backlog.
6. Click DEV-0004 → `/board/DEV-0004` with its fields, body, and the spec and plan sections. Open the spec section → it renders with its tables.
7. Click the DEV-0016 link in the body → DEV-0016's drawer. Back → DEV-0004. Reload → still open. Escape → closed, focus on the DEV-0004 card.
8. Tab through the toolbar and cards and press Enter on one → its drawer opens. Cmd+K or Ctrl+K, type `MCP`, Enter → DEV-0003's drawer.
9. Settings → Dark → the board is dark and readable. At 390px wide (device toolbar) → `document.documentElement.scrollWidth` in the console equals `390`, and the drawer is a bottom sheet.
10. With DEV-0004 open, from `/tmp/board-manual` in the second terminal: `./diskette new "Live check" --type task` → a card in backlog within two seconds; `./diskette move <the code new printed, DEV-0020 at the time of writing> todo` → it moves within two seconds; `./diskette comment DEV-0004 "hello"` → the comment appears in the drawer within two seconds.
11. Headers: `A=$(curl -s http://127.0.0.1:7700/ | grep -o '/assets/[^"]*\.js' | head -1); curl -sI -H 'Accept-Encoding: br, gzip' http://127.0.0.1:7700$A | grep -iE 'content-encoding|cache-control'` → `Content-Encoding: br` and `Cache-Control: public, max-age=31536000, immutable`; the same with `-H 'Accept-Encoding: gzip'` → `Content-Encoding: gzip`; the same with no `Accept-Encoding` → no `Content-Encoding` (the build embeds only `.br` and `.gz` copies, so the server inflates the gzip copy) and a `Content-Type` of `text/javascript`; `curl -sI http://127.0.0.1:7700/ | grep -i cache-control` → `Cache-Control: no-cache`.
12. Cleanup: Ctrl+C the server (it exits 0), then `rm -rf /tmp/board-manual`.

## Phase 3: The suite

Every local check passes on the branch, and the board is proven against the spec before review.

### Task 14: Run the suite

**Files:** none changed unless a check fails.

- [x] **Step 1: Format and vet** `cd /storage/development/lioneil/diskette && gofmt -l . && go vet ./...` → no output from `gofmt`, exit 0.
- [x] **Step 2: Go tests** `go test -count=1 ./...` → every package `ok`, none `FAIL`.
- [x] **Step 4: Build with the SPA** `cd /storage/development/lioneil/diskette && make build` → the compress script prints the initial gzipped JavaScript size under 150 KB and `./diskette` exists. `git status --short` lists nothing under `web/dist/` and no `diskette` binary (both ignored).
- [x] **Step 6: Clean tree** `git status --short` prints nothing. If a step above needed a fix, it was committed with its own Conventional Commits subject.

### Testing

- [x] **Unit** · N/A: this task runs the Go unit suites written in Tasks 1 to 7.
- [x] **Feature** · N/A: this task runs the Go feature suites written in Tasks 1 to 7.
- [x] **Verification** · Spec VP-8: tick when `gofmt -l .` prints nothing, `go vet ./...` and `go test -count=1 ./...` exit 0, and `npm run build` in `web/` exits 0 with the budget line under 150 KB. *Verified 2026-10-28 at aab4ead: `gofmt -l .` empty, `go vet ./...` clean, `go test -count=1 ./...` ok in every package, `make build` printed `initial JavaScript: 62 KB gzipped (budget 150 KB)`, and `git status --short` was empty afterwards.*

##### Manual *(covers VP-8)*
1. `cd /storage/development/lioneil/diskette && gofmt -l .` → no output.
2. `go vet ./... && echo vet-ok` → `vet-ok`.
3. `go test -count=1 ./... 2>&1 | grep -c FAIL` → `0`.
4. `cd web && npm run build` → the last line reads `initial JavaScript: N KB gzipped (budget 150 KB)` with N under 150.

## User Testing Guide

*Rehearsed 2026-10-28: driven end to end twice, 6 steps corrected; the second run passed all 22 steps.*
*Needs you: nothing beyond a browser on your machine for steps 2 to 14 of the Walkthrough.*

### Setup
1. Build the binary with the board embedded: `cd /storage/development/lioneil/diskette && make build`. The last lines print the initial JavaScript size (under 150 KB) and `./diskette` exists.
2. Make a scratch copy to serve, so nothing you do touches the branch, and work in it from here on: `rm -rf /tmp/board-try && cp -r /storage/development/lioneil/diskette /tmp/board-try && cd /tmp/board-try && ./diskette whoami lioneil`. If `whoami` says `lioneil` is not on the team (this clone keeps no team file), run `./diskette team add lioneil --name "John Lioneil Dionisio"`, then `./diskette whoami lioneil` again; it prints `lioneil (John Lioneil Dionisio)`.
3. Start the server: `./diskette serve`. It prints a blue `INFO` badge with `Serving diskette at http://127.0.0.1:7700`, then `Press Ctrl+C to stop the server.`, and keeps running. Leave this terminal open.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-6, VP-7)*
1. In a second terminal: `curl -s http://127.0.0.1:7700/api/meta | head -c 120` → JSON starting `{"name":"diskette","key":"DEV","dir":"/tmp/board-try","columns":[{"name":"backlog"`.
2. Open http://127.0.0.1:7700/board in a browser. Expect the columns Backlog, Todo, In progress, Review and Done, with DEV-0001 and DEV-0004 in In progress and DEV-0016 and DEV-0017 in Backlog. There is no Archived column. The sidebar's Board row has a hand-drawn cursor-click glyph. Collapse Backlog with the arrows in its header: its coloured dot stays level with the dots of the expanded lanes. Expand it again. Click In progress in the sidebar's Columns list: every other lane collapses and the row is highlighted. Click it again: every lane opens.
3. Click the DEV-0004 card. Expect the URL to become http://127.0.0.1:7700/board/DEV-0004 and a panel sliding over the board from the right, above a dimmed board, with the title "Web board: serve, the JSON API, live updates and the read-only board", its type, priority, column, assignee, created and updated dates, the body, and, scrolling down, a Documents list with two collapsed rows, the spec (notebook-and-pen icon) and then the plan (numbered-list icon). Click the link icon in the drawer's header: it turns into a green check for about a second, then back into the link icon, and a "Link copied" toast appears.
4. Click the spec's row (not its copy icon). Expect it to open with the spec rendered as formatted text: headings, and its tables drawn as tables. A column of short marks appears at the drawer's left edge, one per heading, with the heading in view in blue. Hover the marks: a list of the headings opens over them, the one in view highlighted, under a "Spec" header with the spec's file name. Click "Design": the drawer scrolls to that heading and it becomes the highlighted one. Open the plan too: the list gains a "Plan" group below a horizontal rule. Collapse the plan, then pick one of its headings from the list: the plan opens again and the drawer slides to that heading.
5. In the drawer body, click the DEV-0016 link. Expect the drawer to switch to DEV-0016 and the URL to become `/board/DEV-0016`. Press the browser's back button: the drawer shows DEV-0004 again.
6. Reload the page. Expect the drawer still open on DEV-0004.
7. Press Escape. Expect the drawer to close and focus to be on the DEV-0004 card.
8. Press Cmd+K (macOS) or Ctrl+K. Type `MCP`. Expect DEV-0003 in the results; press Enter and expect its drawer.
9. In the board header, open the Type menu and choose `bug`: only DEV-0013 is left on the board. Press Clear, then open the sort menu (the button reading "Manual order") and choose Priority: DEV-0003 (High) comes before the Medium tickets in Backlog.
10. Press Ctrl+, (Cmd+, on macOS). Settings opens, its section headings in bold; press Ctrl+, again and it closes. Open it with the gear in the top bar and choose Dark. Expect the whole board dark with readable text.
11. In the second terminal, from `/tmp/board-try`, run `./diskette new "Live check" --type task`. Within two seconds, without reloading, a "Live check" card appears in backlog.
12. Run `./diskette move <code> todo`, with the code `new` printed in the last step (DEV-0020 at the time of writing). Within two seconds the card moves to todo.
13. Open DEV-0004 in the browser, then run `./diskette comment DEV-0004 "hello from the CLI"`. Within two seconds the comment appears at the end of the drawer.
14. Narrow the window to phone width, or open the browser's device toolbar at 390px wide. Expect the columns to scroll sideways inside the board while the page itself does not, and the drawer to open as a bottom sheet.
15. `curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: evil.test' http://127.0.0.1:7700/api/meta` → `403`.
16. `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:7700/files/go.mod` → `404`.
17. Stop the server with Ctrl+C and start it open to your network: `./diskette serve --host 0.0.0.0`. Expect an `INFO` badge with `Serving diskette at http://<your LAN address>:7700`, the address other machines reach you at (such as 192.168.1.63), and a yellow `WARN` badge reading `The board has no login, and anyone on your network can read every ticket.` The board still opens at http://127.0.0.1:7700/board. Stop it with Ctrl+C; a plain `./diskette serve` prints no warning.

### Cleanup
1. Stop the server with Ctrl+C in its terminal; it exits without an error.
2. `rm -rf /tmp/board-try`.
