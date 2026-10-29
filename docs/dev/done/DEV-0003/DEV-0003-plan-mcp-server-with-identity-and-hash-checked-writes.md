# MCP server with identity and hash-checked writes: Implementation Plan

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes.

**Code:** DEV-0003 · **Date:** 2026-10-29 · **Spec:** [DEV-0003-spec-mcp-server-with-identity-and-hash-checked-writes.md](DEV-0003-spec-mcp-server-with-identity-and-hash-checked-writes.md)

**Goal:** Add `diskette mcp --as HANDLE`, an MCP server over stdin and stdout whose 13 tools and two resources call the domain services, return the CLI's `--json` shapes, act as the given team handle and refuse a stale or missing hash on the writes that replace content; then `diskette mcp token HANDLE` and a bearer-token `/mcp` endpoint under `diskette serve` that serves the same tools as the token's handle.

**Architecture:** `domain.Service.As(handle)` returns a copy of the service whose `Me()` is that handle, so the reporter, the comment author and `assignee=me` follow it with no other change. `domain` gains `ReadDoc` and `WriteDoc` for documents with hashes. A new `mcpserver` package builds one `*mcp.Server` from a service and a `sync.Locker`, with typed tool handlers that refresh the index, call one domain method under the lock, and return its value or the CLI's error shape as a tool error. The CLI runs it on stdin and stdout. A new `userdb` package keeps one token per project and handle in the per-user `diskette.sqlite`. `httpserver` checks the bearer token on `/mcp`, builds an `mcpserver` per handle on first use sharing the board's mutex, and serves it through the SDK's stateless streamable HTTP handler.

**Tech stack:** Go 1.26, `github.com/modelcontextprotocol/go-sdk v1.8.0` (package `mcp`), `github.com/spf13/cobra`, `modernc.org/sqlite`, `net/http`, `crypto/rand.Text`, `github.com/rogpeppe/go-internal/testscript`.

## Global constraints

- Repo: `/storage/development/lioneil/diskette`, branch `feature/DEV-0003-mcp-server` (it exists and is checked out). Commit with the repo's configured identity: `git -C /storage/development/lioneil/diskette add <paths>`, then `git -C /storage/development/lioneil/diskette commit -m "<subject>"`.
- Run exactly one command per Bash call: no `&&`, `;` or pipes, no `cd X && cmd` (use `go -C`, `git -C` or absolute paths), and write files with the Edit and Write tools, never with shell redirection or `sed -i`.
- Commit messages are a Conventional Commits subject line only: no body, no trailer of any kind, no AI attribution.
- Source files, comments, test names, fixtures and commit messages that touch source never mention ticket codes such as DEV-0003, phases, tasks, acceptance criteria, specs, plans, or the `docs/dev` paths of this repo's tracker. Fixture projects use the key `ABC`.
- No em dashes or en dashes anywhere: code, comments, docs, fixtures, commit messages.
- Tests: TDD; happy paths plus a test only where it guards a real invariant; real temp directories and real SQLite; the filesystem is never mocked. No test may write under the real home folder: a test that reaches the per-user database sets `XDG_CONFIG_HOME` and `HOME` to temp folders.
- Before every commit: `gofmt -l cmd internal web/embed.go` prints nothing, `go -C /storage/development/lioneil/diskette vet ./...` exits 0, and the package's tests pass. Before the last code commit of each phase, `go -C /storage/development/lioneil/diskette test -count=1 ./...` passes.
- Nothing but the MCP protocol is written to stdout while `diskette mcp` serves; warnings go to stderr.
- Every error a tool returns is the CLI's `{"error":{"code","message","hint"}}`, built from `fail.As(err)` exactly as `internal/cli/root.go:59-70` builds it.

## Code grounding

- Modify: `internal/domain/service.go:19-30`: `Service` gains the unexported `as` field.
- Modify: `internal/domain/team.go:29-41`: `Me()` returns the `as` handle first; append `As`.
- Modify: `internal/api/api.go:50-54`: `Me.Source` documents `as`; append `DocContent` and `Token`.
- Modify: `internal/domain/create.go:21-25, 55-59`: `NewTicket.Body` replaces the template when not blank.
- Modify: `internal/domain/list.go:19-26`: `Tickets` resolves `assignee=me` to `Me().Handle`.
- Modify: `internal/cli/list.go:14`: the `list` help names `assignee=me`.
- Modify: `internal/domain/docs.go:21-67`: `Doc` uses a new `docSlot` helper; append `ReadDoc` and `WriteDoc`.
- Test: `internal/domain/domain_test.go`: append `TestAsActsAsAHandleOnTheTeam` and `TestWriteDocNeedsTheHashOfTheDocumentItReplaces`.
- Modify: `go.mod`, `go.sum`: require `github.com/modelcontextprotocol/go-sdk v1.8.0`.
- Create: `internal/mcpserver/server.go`: `New`, `call`, `toolError`, `resource`, the resources.
- Create: `internal/mcpserver/tools.go`: the tool inputs and the 13 handlers.
- Create: `internal/mcpserver/server_test.go`: the contract with the CLI, the write rules, the tool list and the resources, through an in-memory client.
- Create: `internal/cli/mcp.go`: `diskette mcp --as HANDLE`, `diskette mcp token HANDLE [--rotate]`, `tokenLookup`.
- Create: `internal/cli/mcp_test.go`: `mcp` errors, and serving a client over pipes until it closes.
- Modify: `internal/cli/root.go:44`: register `mcp`.
- Create: `internal/userdb/userdb.go`, `internal/userdb/userdb_test.go`: the per-user database and its tokens.
- Create: `cmd/diskette/testdata/mcp.txtar`: the token's shape, reuse and rotation, and the handle check.
- Modify: `internal/httpserver/server.go:18-30, 41-53`: `Server` gains `tokens`, `agents` and `mcpHandler`; `New` builds the handler and routes `/mcp`.
- Create: `internal/httpserver/mcp.go`: `EnableMCP`, `serveMCP`, `agent`, `agentFor`.
- Create: `internal/httpserver/mcp_test.go`: `/mcp` acting as the token's handle, 401, and 404 without `EnableMCP`.
- Modify: `internal/cli/serve.go:38, 61`: the help names `/mcp`; `serve` calls `EnableMCP(tokenLookup(...))`.

SDK facts this plan relies on, read from the v1.8.0 source in the module cache (`mcp/server.go`, `mcp/tool.go`, `mcp/transport.go`, `mcp/streamable.go`, `mcp/resource.go`):

- `mcp.NewServer(impl *mcp.Implementation, opts *mcp.ServerOptions) *mcp.Server`; `ServerOptions.Instructions string`.
- `mcp.AddTool[In, Out any](s *mcp.Server, t *mcp.Tool, h mcp.ToolHandlerFor[In, Out])` with `ToolHandlerFor[In, Out] func(ctx context.Context, req *mcp.CallToolRequest, in In) (*mcp.CallToolResult, Out, error)`. `In` must be a struct; its JSON schema is inferred, a field without `omitempty` is required, and the `jsonschema:"..."` tag is the field's description. With `Out` as `any` there is no output schema: a nil `*CallToolResult` with a value makes the SDK marshal the value into `StructuredContent` and into a JSON `TextContent`; a non-nil result and a nil value is sent as given.
- `mcp.CallToolResult{Content []mcp.Content, StructuredContent any, IsError bool}`; `&mcp.TextContent{Text: string}`.
- `(*mcp.Server).AddResource(r *mcp.Resource, h mcp.ResourceHandler)`, `(*mcp.Server).AddResourceTemplate(t *mcp.ResourceTemplate, h mcp.ResourceHandler)`, `ResourceHandler func(context.Context, *mcp.ReadResourceRequest) (*mcp.ReadResourceResult, error)`, `req.Params.URI`, `mcp.ReadResourceResult{Contents []*mcp.ResourceContents}`, `mcp.ResourceContents{URI, MIMEType, Text string}`, `mcp.ResourceNotFoundError(uri string) error`.
- `(*mcp.Server).Run(ctx context.Context, t mcp.Transport) error` and `(*mcp.Server).Connect(ctx, t, nil) (*mcp.ServerSession, error)`; `&mcp.IOTransport{Reader io.ReadCloser, Writer io.WriteCloser}`; `mcp.NewInMemoryTransports() (*mcp.InMemoryTransport, *mcp.InMemoryTransport)`, server connected first.
- `mcp.NewClient(impl, nil).Connect(ctx, t, nil) (*mcp.ClientSession, error)`; `(*mcp.ClientSession).CallTool(ctx, &mcp.CallToolParams{Name string, Arguments any})`, `ListTools(ctx, nil)`, `ReadResource(ctx, &mcp.ReadResourceParams{URI string})`, `Close()`.
- `mcp.NewStreamableHTTPHandler(getServer func(*http.Request) *mcp.Server, &mcp.StreamableHTTPOptions{Stateless: true, JSONResponse: true})`: in stateless mode every POST gets a temporary session and `getServer` is called for each request; `&mcp.StreamableClientTransport{Endpoint string, HTTPClient *http.Client, DisableStandaloneSSE bool, MaxRetries int}` is the matching client.

## Phase 1: An agent over stdio

`diskette mcp --as HANDLE` serves the 13 tools and two resources on stdin and stdout, acting as the handle, returning the CLI's JSON, and refusing a missing or stale hash on `ticket_update` and on `doc_write` over an existing document.

### Task 1: Acting as a handle, and a ticket body on create

*Suggested model: sonnet.*

**Files:**
- Modify: `internal/domain/service.go:19-30`, `internal/domain/team.go:29-41`, `internal/api/api.go:50-54`, `internal/domain/create.go:21-25, 55-59`, `internal/domain/list.go:19-26`, `internal/cli/list.go:14`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `(*Service).checkHandle(value string) error` (validation error "X is not on the team" with the nearest handle as "did you mean X?"), `(*Service).member(handle string) api.Member`, `(*Service).Me() (api.Me, error)`, `(*Service).SetMe(handle string) (api.Me, error)`, `(*Service).Create(in NewTicket) (api.Ticket, error)`, `(*Service).Comment(code string, in NewComment) (api.Comment, error)`, `(*Service).Tickets(q index.Query) ([]api.Ticket, error)`, `bodyText(body string) string` in `internal/domain/update.go:114`, and in tests `setup(t *testing.T) *Service` (key ABC, Ada on the team, fixed clock, no git user) and `read(t, s, rel string) string`.
- Produces: `(*Service).As(handle string) (*Service, error)`; `Me()` on that copy returns `api.Me{Member: <handle's member>, Source: "as"}`; `NewTicket.Body string`; `Tickets` with `Assignees` holding `"me"` matches `Me().Handle`.

Reuse and confidence:
- `As` copies the `Service` struct (`internal/domain/service.go:19-30`), which holds only pointers and funcs, so the copy shares the index and config and needs no lock of its own. Rejected: an `as` argument on every domain method, which would touch `Create`, `Comment` and every caller for one value `Me()` already answers.
- The `Me()` check goes first in `internal/domain/team.go:31`, ahead of `local.yml`, the only change `Create` (`create.go:40-45`) and `Comment` (`comments.go:38`) need. Rejected: a second "actor" method, which every place that asks `Me()` would have to learn.
- The body uses `bodyText`, the shape `Update` writes (`update.go:113-119`). Rejected: a create followed by an update, which writes the file twice and needs a hash in between.

- [x] **Step 1: Write the failing test.** Append to `internal/domain/domain_test.go`:

```go
func TestAsActsAsAHandleOnTheTeam(t *testing.T) {
	s := setup(t)
	s.cfg.Team = append(s.cfg.Team, config.Member{Handle: "claude", Name: "Claude", Kind: "agent"})
	if _, err := s.SetMe("ada"); err != nil {
		t.Fatal(err)
	}
	if _, err := s.As("claud"); fail.As(err).Hint != "did you mean claude?" {
		t.Fatalf("unknown: %v", err)
	}
	agent, err := s.As("claude")
	if err != nil {
		t.Fatal(err)
	}
	if me, err := agent.Me(); err != nil || me.Handle != "claude" || me.Name != "Claude" || me.Source != "as" {
		t.Fatalf("me: %+v %v", me, err)
	}
	ticket, err := agent.Create(NewTicket{Title: "Cache the config", Assignee: "claude", Body: "Read the config once."})
	if err != nil || ticket.Reporter != "claude" {
		t.Fatalf("create: %+v %v", ticket, err)
	}
	if file := read(t, s, ticket.Path); !strings.HasSuffix(file, "---\n\nRead the config once.\n") || strings.Contains(file, "### User Story") {
		t.Errorf("body:\n%s", file)
	}
	if c, err := agent.Comment(ticket.Code, NewComment{Text: "On it."}); err != nil || c.Author != "claude" {
		t.Errorf("comment: %+v %v", c, err)
	}
	if mine, err := agent.Tickets(index.Query{Assignees: []string{"me"}}); err != nil || len(mine) != 1 || mine[0].Code != ticket.Code {
		t.Errorf("assignee=me as claude: %+v %v", mine, err)
	}
	if theirs, err := s.Tickets(index.Query{Assignees: []string{"me"}}); err != nil || len(theirs) != 0 {
		t.Errorf("assignee=me as ada: %+v %v", theirs, err)
	}
	if me, err := s.Me(); err != nil || me.Handle != "ada" || me.Source != "set" {
		t.Errorf("the original acts as ada still: %+v %v", me, err)
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go -C /storage/development/lioneil/diskette test ./internal/domain -run TestAsActsAsAHandleOnTheTeam -count=1` fails to compile: `s.As undefined` and `unknown field Body in struct literal of type NewTicket`.

- [x] **Step 3: Implement.** In `internal/domain/service.go`, replace the struct's first two fields (lines 19-21):

```go
type Service struct {
	cfg *config.Config
	ix  *index.Index
```

with:

```go
type Service struct {
	cfg *config.Config
	ix  *index.Index
	// as is the handle this service acts as whatever local.yml and git say, set by As.
	as string
```

In `internal/domain/team.go`, replace the head of `Me` (lines 29-35):

```go
// Me is the member this clone acts as: the handle in local.yml, else the member whose email is git's user.email,
// else the member whose name is git's user.name.
func (s *Service) Me() (api.Me, error) {
	l, err := s.cfg.ReadLocal()
```

with:

```go
// Me is the member this service acts as: the handle As was given, else the handle in local.yml, else the member whose
// email is git's user.email, else the member whose name is git's user.name.
func (s *Service) Me() (api.Me, error) {
	if s.as != "" {
		return api.Me{Member: s.member(s.as), Source: "as"}, nil
	}
	l, err := s.cfg.ReadLocal()
```

and append to `internal/domain/team.go`:

```go
// As returns a service that acts as handle, which must be on the team, whatever local.yml and git say: it is the
// reporter of the tickets the copy creates, the author of its comments and me in its queries. The copy shares the
// index, so close only the service it came from.
func (s *Service) As(handle string) (*Service, error) {
	if err := s.checkHandle(handle); err != nil {
		return nil, err
	}
	acting := *s
	acting.as = handle
	return &acting, nil
}
```

In `internal/api/api.go`, replace the `Me` comment (line 50):

```go
// Me is the member this clone acts as. Source is "set" when local.yml names it and "git" when git's email matched.
```

with:

```go
// Me is the member this clone acts as. Source is "set" when local.yml names it, "git" when git's email or name
// matched, and "as" when the process was given the handle to act as, as diskette mcp --as is.
```

In `internal/domain/create.go`, replace `NewTicket` (lines 21-25):

```go
type NewTicket struct {
	Title, Type, Priority, Assignee, Due, Parent, Sprint string
	Points                                               *int
	Labels                                               []string
}
```

with:

```go
// NewTicket is a ticket to create. Body, when not blank, replaces the type's template.
type NewTicket struct {
	Title, Type, Priority, Assignee, Due, Parent, Sprint, Body string
	Points                                                     *int
	Labels                                                     []string
}
```

and replace the doc line (line 59):

```go
		d := store.NewDoc("\n" + strings.NewReplacer("{{code}}", code, "{{title}}", in.Title).Replace(body))
```

with:

```go
		text := "\n" + strings.NewReplacer("{{code}}", code, "{{title}}", in.Title).Replace(body)
		if strings.TrimSpace(in.Body) != "" {
			text = bodyText(in.Body)
		}
		d := store.NewDoc(text)
```

In `internal/domain/list.go`, update the comment and add the `me` loop. Replace lines 9-25:

```go
// Tickets lists the indexed tickets matching q without their bodies, and an empty list when none match. Each column
// in q must be a workflow column, and each sprint is a code or current. Callers refresh first. Each ticket carries
// its comment and document counts, read from its folder, since a new comment or document does not change the
// ticket file the index is keyed on.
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
```

with:

```go
// Tickets lists the indexed tickets matching q without their bodies, and an empty list when none match. Each column
// in q must be a workflow column, each sprint is a code or current, and an assignee of me is the handle Me returns.
// Callers refresh first. Each ticket carries its comment and document counts, read from its folder, since a new
// comment or document does not change the ticket file the index is keyed on.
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
	for i, handle := range q.Assignees {
		if handle == "me" {
			me, err := s.Me()
			if err != nil {
				return nil, err
			}
			q.Assignees[i] = me.Handle
		}
	}
```

In `internal/cli/list.go`, replace the `Long` line (line 14):

```go
		Long:  "Each QUERY term is key=value (status, column, type, priority, assignee, label, sprint) or free text. sprint=current names the active sprint. Repeating a key matches any of its values; different keys must all match.",
```

with:

```go
		Long:  "Each QUERY term is key=value (status, column, type, priority, assignee, label, sprint) or free text. sprint=current names the active sprint and assignee=me the handle diskette whoami prints. Repeating a key matches any of its values; different keys must all match.",
```

- [x] **Step 4: Run it, watch it pass.** `go -C /storage/development/lioneil/diskette test ./internal/domain ./internal/cli ./cmd/diskette -count=1` passes.

- [x] **Step 5: Format and vet.** `gofmt -l cmd internal web/embed.go` prints nothing; `go -C /storage/development/lioneil/diskette vet ./...` exits 0.

- [x] **Step 6: Commit.** `git -C /storage/development/lioneil/diskette add internal/domain internal/api internal/cli/list.go`, then `git -C /storage/development/lioneil/diskette commit -m "feat(domain): act as a given team handle and take a body on create"`.

### Task 2: Reading and writing a document by hash

*Suggested model: sonnet.*

**Files:**
- Modify: `internal/domain/docs.go:21-67`, `internal/api/api.go` (append)
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `docKindPattern` (`internal/domain/docs.go:19`), `(*Service).Get(code string) (api.Ticket, error)`, `(*Service).docsOf(t api.Ticket) ([]api.DocFile, error)`, `(*Service).Docs(code string) ([]api.DocFile, error)`, `(*Service).mutate(fn func() error) error`, `(*Service).abs(rel string) string`, `(*Service).rel(path string) string`, `(*config.Config).IgnoreKind(kind string) error`, `store.DocFileName(code, kind, slug string) string`, `store.Write(path string, data []byte, expectedHash string) (string, error)` (a non-empty `expectedHash` that does not match is `fail.Conflict` "<file name> changed since it was read" with the hint "its current hash is <hash>"; it returns the new hash), `store.HashBytes(data []byte) string`.
- Produces: `api.DocContent{Kind, Path, Hash, Content string}` (JSON `kind`, `path`, `hash`, `content`); `(*Service).ReadDoc(code, kind string) (api.DocContent, error)` (no document of that kind is `fail.NotFound`); `(*Service).WriteDoc(code, kind, content, expectedHash string) (api.DocContent, error)`.

Reuse and confidence:
- `docSlot` is the body of today's `Doc` (`internal/domain/docs.go:28-62`) up to the point it writes, so `Doc` and `WriteDoc` share the kind check, the local-kind handling and the file name. Rejected: a second copy of those lines in `WriteDoc`, which would drift on the next naming change.
- The hash check is `store.Write`'s (`internal/store/file.go:28-37`), the same one `Update` relies on. Rejected: comparing hashes in `WriteDoc`, which would leave a window between the compare and the write.

- [x] **Step 1: Write the failing test.** Append to `internal/domain/domain_test.go`:

```go
func TestWriteDocNeedsTheHashOfTheDocumentItReplaces(t *testing.T) {
	s := setup(t)
	ticket, _ := s.Create(NewTicket{Title: "Cache the config"})
	if _, err := s.ReadDoc(ticket.Code, "spec"); fail.As(err).Kind != fail.NotFound {
		t.Fatalf("missing: %v", err)
	}
	written, err := s.WriteDoc(ticket.Code, "spec", "# Cache the config\n\nRead it once.", "")
	if err != nil || written.Path != "docs/dev/backlog/ABC-0001/ABC-0001-spec-cache-the-config.md" || read(t, s, written.Path) != "# Cache the config\n\nRead it once.\n" {
		t.Fatalf("new: %+v %v", written, err)
	}
	doc, err := s.ReadDoc(ticket.Code, "spec")
	if err != nil || doc != written {
		t.Fatalf("read: %+v %v", doc, err)
	}
	if _, err := s.WriteDoc(ticket.Code, "spec", "Overwritten.", ""); fail.As(err).Kind != fail.Validation {
		t.Errorf("no hash: %v", err)
	}
	if err := os.WriteFile(s.abs(doc.Path), []byte("# Edited in an editor\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if _, err := s.WriteDoc(ticket.Code, "spec", "Overwritten.", doc.Hash); fail.As(err).Kind != fail.Conflict {
		t.Errorf("stale hash: %v", err)
	}
	current, err := s.ReadDoc(ticket.Code, "spec")
	if err != nil || current.Content != "# Edited in an editor\n" {
		t.Fatalf("after the editor: %+v %v", current, err)
	}
	if _, err := s.WriteDoc(ticket.Code, "spec", "Rewritten.\n\n", current.Hash); err != nil || read(t, s, doc.Path) != "Rewritten.\n" {
		t.Errorf("fresh hash: %v %q", err, read(t, s, doc.Path))
	}
	if _, err := s.WriteDoc(ticket.Code, "plan", "A plan.", "somehash"); fail.As(err).Kind != fail.Conflict {
		t.Errorf("hash for a document that is not there: %v", err)
	}
	if _, err := s.WriteDoc(ticket.Code, "ticket", "x", ""); fail.As(err).Kind != fail.Validation {
		t.Errorf("ticket kind: %v", err)
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go -C /storage/development/lioneil/diskette test ./internal/domain -run TestWriteDocNeedsTheHashOfTheDocumentItReplaces -count=1` fails to compile: `s.ReadDoc undefined`.

- [x] **Step 3: Implement.** Append to `internal/api/api.go`:

```go
// DocContent is a ticket's document with its text and the hash of its bytes, which a write of it sends back.
type DocContent struct {
	Kind    string `json:"kind"`
	Path    string `json:"path"`
	Hash    string `json:"hash"`
	Content string `json:"content"`
}
```

In `internal/domain/docs.go`, replace `Doc` (lines 21-67, from its comment to its closing brace) with `Doc`, `docSlot`, `ReadDoc` and `WriteDoc`:

```go
// Doc adds a document of kind to the ticket's folder, headed with the ticket's title, and reports whether it
// wrote one: when the ticket has a document of that kind already, that one is returned. A kind in local_kinds
// is first added to the project's .gitignore, and its document goes in the <kind>/ folder of the ticket's folder.
func (s *Service) Doc(code, kind string) (api.DocFile, bool, error) {
	var out api.DocFile
	created := false
	err := s.mutate(func() error {
		t, existing, path, err := s.docSlot(code, kind)
		if err != nil {
			return err
		}
		if existing != nil {
			out = *existing
			return nil
		}
		if _, err := store.Write(path, []byte("# "+t.Title+"\n"), ""); err != nil {
			return err
		}
		out, created = api.DocFile{Kind: kind, Path: s.rel(path)}, true
		return nil
	})
	return out, created, err
}

// docSlot checks kind and returns code's ticket with its document of that kind, or, when it has none, the path a new
// one takes. A kind in local_kinds is first added to the project's .gitignore and its folder is made. The caller holds
// the lock.
func (s *Service) docSlot(code, kind string) (api.Ticket, *api.DocFile, string, error) {
	if !docKindPattern.MatchString(kind) || kind == "ticket" || kind == "comment" {
		return api.Ticket{}, nil, "", fail.New(fail.Validation, fmt.Sprintf("%q is not a document kind", kind), "use one lowercase word other than ticket or comment, such as spec or plan")
	}
	t, err := s.Get(code)
	if err != nil {
		return api.Ticket{}, nil, "", err
	}
	local := slices.Contains(s.cfg.LocalKinds, kind)
	if local {
		if err := s.cfg.IgnoreKind(kind); err != nil {
			return api.Ticket{}, nil, "", err
		}
	}
	docs, err := s.docsOf(t)
	if err != nil {
		return api.Ticket{}, nil, "", err
	}
	for _, d := range docs {
		if d.Kind == kind {
			return t, &d, "", nil
		}
	}
	ticketFile := s.abs(t.Path)
	slug := strings.TrimSuffix(strings.TrimPrefix(filepath.Base(ticketFile), code+"-ticket-"), ".md")
	dir := filepath.Dir(ticketFile)
	if local {
		dir = filepath.Join(dir, kind)
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return api.Ticket{}, nil, "", err
		}
	}
	return t, nil, filepath.Join(dir, store.DocFileName(code, kind, slug)), nil
}

// ReadDoc returns code's document of kind with its content and the hash a WriteDoc of it sends back.
func (s *Service) ReadDoc(code, kind string) (api.DocContent, error) {
	docs, err := s.Docs(code)
	if err != nil {
		return api.DocContent{}, err
	}
	for _, d := range docs {
		if d.Kind == kind {
			data, err := os.ReadFile(s.abs(d.Path))
			if err != nil {
				return api.DocContent{}, err
			}
			return api.DocContent{Kind: d.Kind, Path: d.Path, Hash: store.HashBytes(data), Content: string(data)}, nil
		}
	}
	return api.DocContent{}, fail.New(fail.NotFound, fmt.Sprintf("%s has no %s document", code, kind), "run diskette doc "+code+" "+kind+" to add one")
}

// WriteDoc writes content, ended with one newline, as code's document of kind, and returns it with its new hash.
// Replacing a document needs expectedHash, the hash ReadDoc returned, so a change made since it was read is never
// overwritten; a new document is written only when no hash is sent.
func (s *Service) WriteDoc(code, kind, content, expectedHash string) (api.DocContent, error) {
	var out api.DocContent
	err := s.mutate(func() error {
		_, existing, path, err := s.docSlot(code, kind)
		if err != nil {
			return err
		}
		switch {
		case existing != nil && expectedHash == "":
			return fail.New(fail.Validation, fmt.Sprintf("%s has a %s document already", code, kind), "read it first and send the hash it returns")
		case existing == nil && expectedHash != "":
			return fail.New(fail.Conflict, fmt.Sprintf("%s has no %s document any more", code, kind), "send no hash to write a new one")
		case existing != nil:
			path = s.abs(existing.Path)
		}
		data := []byte(strings.TrimRight(content, "\n") + "\n")
		hash, err := store.Write(path, data, expectedHash)
		if err != nil {
			return err
		}
		out = api.DocContent{Kind: kind, Path: s.rel(path), Hash: hash, Content: string(data)}
		return nil
	})
	return out, err
}
```

- [x] **Step 4: Run it, watch it pass.** `go -C /storage/development/lioneil/diskette test ./internal/domain ./internal/cli ./cmd/diskette -count=1` passes, `TestDocAddsAFileOnceAndIgnoresLocalKinds` and `TestALocalKindDocumentLivesInItsOwnFolder` included.

- [x] **Step 5: Format and vet.** `gofmt -l cmd internal web/embed.go` prints nothing; `go -C /storage/development/lioneil/diskette vet ./...` exits 0.

- [x] **Step 6: Commit.** `git -C /storage/development/lioneil/diskette add internal/domain internal/api`, then `git -C /storage/development/lioneil/diskette commit -m "feat(domain): read and write a ticket's documents by hash"`.

### Task 3: The MCP server and its read tools

*Suggested model: sonnet.*

**Files:**
- Create: `internal/mcpserver/server.go`, `internal/mcpserver/tools.go`
- Modify: `go.mod`, `go.sum`
- Test: `internal/mcpserver/server_test.go`

**Interfaces:**
- Consumes: `(*domain.Service).As(handle string) (*domain.Service, error)`, `(*domain.Service).Me() (api.Me, error)`, `(*domain.Service).Refresh() (index.Changes, error)`, `index.ParseQuery(argv []string, all bool) (index.Query, error)`, `(*domain.Service).Tickets(q index.Query) ([]api.Ticket, error)`, `(*domain.Service).Show(code string) (api.Detail, error)`, `(*domain.Service).ReadDoc(code, kind string) (api.DocContent, error)`, `(*domain.Service).Sprint(ref string) (api.Sprint, error)`, `(*domain.Service).Team() []api.Member`, `fail.As(err error) *fail.Error`, `api.ErrorEnvelope{Error: api.Error{Code, Message, Hint string}}`, `cli.Execute(args []string, stdin io.Reader, stdout, stderr io.Writer) int`, `config.Init(dir, key, name string) (*config.Config, error)`, `config.Load(dir string) (*config.Config, error)`, `config.TeamFile` (`.diskette/team.yml`), and the SDK calls listed under Code grounding.
- Produces: `mcpserver.New(svc *domain.Service, mu sync.Locker) *mcp.Server` with the tools `ticket_search`, `ticket_get`, `doc_get`, `sprint_current`, `team_list`; `(*handlers).call(fn func() (any, error)) (*mcp.CallToolResult, any, error)`; `toolError(err error) *mcp.CallToolResult`.

Reuse and confidence:
- `call` is `httpserver`'s `read` (`internal/httpserver/server.go:101-115`): refresh, lock, call, write the value or the error shape. Rejected: one generic handler with a tool name switch, which loses the SDK's typed input schemas.
- `toolError` builds the envelope as `(*app).report` does (`internal/cli/root.go:59-70`). Rejected: returning a Go error from the handler, which the SDK turns into the bare message and drops the code and the hint.
- `Out` is `any`, so the SDK infers no output schema and sends the domain value as it marshals. Rejected: typed outputs such as `api.Ticket`, whose inferred schema marks `labels` required and non-null and would fail validation on a value the CLI prints today.

- [x] **Step 1: Add the SDK.** `go -C /storage/development/lioneil/diskette get github.com/modelcontextprotocol/go-sdk@v1.8.0` adds it to `go.mod` as an indirect requirement until code imports it.

- [x] **Step 2: Write the failing test.** Create `internal/mcpserver/server_test.go`:

```go
package mcpserver_test

import (
	"bytes"
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"sync"
	"testing"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/lioneil/diskette/internal/cli"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/mcpserver"
)

// connect makes a project with the key ABC, Ada and the agent Claude on the team, and a client session with a server
// that acts as claude.
func connect(t *testing.T) (*domain.Service, *mcp.ClientSession) {
	t.Helper()
	dir := t.TempDir()
	if _, err := config.Init(dir, "ABC", "Shop"); err != nil {
		t.Fatal(err)
	}
	team := "- {handle: ada, name: Ada Lovelace}\n- {handle: claude, name: Claude, kind: agent}\n"
	if err := os.WriteFile(filepath.Join(dir, config.TeamFile), []byte(team), 0o644); err != nil {
		t.Fatal(err)
	}
	cfg, err := config.Load(dir)
	if err != nil {
		t.Fatal(err)
	}
	svc, err := domain.Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	svc.GitEmail = func() string { return "" }
	svc.GitName = func() string { return "" }
	t.Cleanup(func() { svc.Close() })
	agent, err := svc.As("claude")
	if err != nil {
		t.Fatal(err)
	}
	serverSide, clientSide := mcp.NewInMemoryTransports()
	ctx := context.Background()
	if _, err := mcpserver.New(agent, &sync.Mutex{}).Connect(ctx, serverSide, nil); err != nil {
		t.Fatal(err)
	}
	cs, err := mcp.NewClient(&mcp.Implementation{Name: "test", Version: "1"}, nil).Connect(ctx, clientSide, nil)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { cs.Close() })
	return svc, cs
}

// decode reads one JSON value.
func decode(t *testing.T, data []byte) any {
	t.Helper()
	var v any
	if err := json.Unmarshal(data, &v); err != nil {
		t.Fatalf("%v: %s", err, data)
	}
	return v
}

// call calls a tool and returns its structured result as decoded JSON, and whether it was a tool error.
func call(t *testing.T, cs *mcp.ClientSession, name string, args any) (any, bool) {
	t.Helper()
	res, err := cs.CallTool(context.Background(), &mcp.CallToolParams{Name: name, Arguments: args})
	if err != nil {
		t.Fatalf("%s: %v", name, err)
	}
	data, err := json.Marshal(res.StructuredContent)
	if err != nil {
		t.Fatal(err)
	}
	return decode(t, data), res.IsError
}

// printed runs the command line with --json in the working directory and returns what it printed, decoded.
func printed(t *testing.T, args ...string) any {
	t.Helper()
	var out, errOut bytes.Buffer
	cli.Execute(append(args, "--json"), strings.NewReader(""), &out, &errOut)
	return decode(t, out.Bytes())
}

// errorCode is the code of a tool error's {"error":{...}} result, or "" for any other result.
func errorCode(v any) string {
	m, _ := v.(map[string]any)
	e, _ := m["error"].(map[string]any)
	code, _ := e["code"].(string)
	return code
}

func TestReadToolsReturnWhatTheCLIPrints(t *testing.T) {
	svc, cs := connect(t)
	points := 3
	for _, in := range []domain.NewTicket{{Title: "Cache the config", Labels: []string{"perf"}, Points: &points, Assignee: "claude"}, {Title: "Fix the parser", Type: "bug"}} {
		if _, err := svc.Create(in); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := svc.Link("ABC-0001", "blocks", "ABC-0002"); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.WriteDoc("ABC-0001", "spec", "# Cache the config\n\nRead it <once> & keep it.", ""); err != nil {
		t.Fatal(err)
	}
	sprint, err := svc.NewSprint(domain.SprintInput{Name: "One", Goal: "Ship it."})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := svc.AddToSprint(sprint.Code, []string{"ABC-0001"}); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.StartSprint(sprint.Code); err != nil {
		t.Fatal(err)
	}
	t.Chdir(svc.Config().Dir)

	for _, c := range []struct {
		tool    string
		args    map[string]any
		isError bool
		cli     []string
	}{
		{"ticket_search", map[string]any{}, false, []string{"list"}},
		{"ticket_search", map[string]any{"query": "type=bug parser"}, false, []string{"list", "type=bug", "parser"}},
		{"ticket_search", map[string]any{"query": "assignee=claude", "all": true}, false, []string{"list", "--all", "assignee=claude"}},
		{"ticket_search", map[string]any{"query": "bogus=1"}, true, []string{"list", "bogus=1"}},
		{"ticket_get", map[string]any{"code": "ABC-0001"}, false, []string{"show", "ABC-0001"}},
		{"ticket_get", map[string]any{"code": "ABC-0099"}, true, []string{"show", "ABC-0099"}},
		{"sprint_current", map[string]any{}, false, []string{"sprint", "show", "current"}},
		{"team_list", map[string]any{}, false, []string{"team", "list"}},
	} {
		got, isError := call(t, cs, c.tool, c.args)
		if want := printed(t, c.cli...); isError != c.isError || !reflect.DeepEqual(got, want) {
			t.Errorf("%s %v: error %v\nmcp %v\ncli %v", c.tool, c.args, isError, got, want)
		}
	}
	if code := errorCode(must(call(t, cs, "ticket_get", map[string]any{"code": "ABC-0099"}))); code != "not_found" {
		t.Errorf("missing ticket: %q", code)
	}
	doc, isError := call(t, cs, "doc_get", map[string]any{"code": "ABC-0001", "kind": "spec"})
	if m, _ := doc.(map[string]any); isError || m["content"] != "# Cache the config\n\nRead it <once> & keep it.\n" || m["hash"] == "" {
		t.Errorf("doc_get: %v", doc)
	}
}

// must drops the tool error flag from call's results.
func must(v any, _ bool) any { return v }
```

- [x] **Step 3: Run it, watch it fail.** `go -C /storage/development/lioneil/diskette test ./internal/mcpserver -count=1` fails to compile: `no non-test Go files` in `internal/mcpserver`.

- [x] **Step 4: Implement.** Create `internal/mcpserver/server.go`:

```go
// Package mcpserver serves the domain services to AI agents as MCP tools and resources. A result is the JSON the CLI
// prints with --json, and an error is the CLI's error shape, marked as a tool error so the model can read it.
package mcpserver

import (
	"encoding/json"
	"sync"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
)

const instructions = "Diskette keeps this project's tickets as Markdown files in the repository. Read a ticket with ticket_get before you change it and send the hash it returns as expected_hash; a conflict means the file changed since you read it, so read it again. Nothing here removes a file: archive a ticket by moving it to archived."

// New builds the MCP server for svc, which acts as the agent's handle. Every call holds mu, the lock that guards svc,
// so a server that shares svc with the web board shares its lock too.
func New(svc *domain.Service, mu sync.Locker) *mcp.Server {
	text := instructions
	if me, err := svc.Me(); err == nil {
		text += " You act as " + me.Handle + ", and assignee=me in ticket_search means you."
	}
	s := mcp.NewServer(&mcp.Implementation{Name: "diskette", Version: "dev"}, &mcp.ServerOptions{Instructions: text})
	h := &handlers{svc: svc, mu: mu}
	read := &mcp.ToolAnnotations{ReadOnlyHint: true}
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_search", Description: "List the tickets matching a query, without their bodies.", Annotations: read}, h.ticketSearch)
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_get", Description: "Read a ticket with its body, links, documents and comments, and the hash ticket_update needs.", Annotations: read}, h.ticketGet)
	mcp.AddTool(s, &mcp.Tool{Name: "doc_get", Description: "Read one of a ticket's documents, such as its spec or plan, with the hash doc_write needs.", Annotations: read}, h.docGet)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_current", Description: "Read the active sprint with its goal, points and tickets.", Annotations: read}, h.sprintCurrent)
	mcp.AddTool(s, &mcp.Tool{Name: "team_list", Description: "List the people and agents on the team, whose handles assignees and @mentions take.", Annotations: read}, h.teamList)
	return s
}

type handlers struct {
	svc *domain.Service
	mu  sync.Locker
}

// call runs fn holding the lock, after refreshing the index so a change made in an editor or by the CLI is seen. The
// value fn returns is the tool's result, and its error is reported to the agent in the CLI's error shape.
func (h *handlers) call(fn func() (any, error)) (*mcp.CallToolResult, any, error) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if _, err := h.svc.Refresh(); err != nil {
		return toolError(err), nil, nil
	}
	v, err := fn()
	if err != nil {
		return toolError(err), nil, nil
	}
	return nil, v, nil
}

// toolError is err as the CLI's error shape, in both the structured and the text content, with isError set.
func toolError(err error) *mcp.CallToolResult {
	f := fail.As(err)
	e := api.ErrorEnvelope{Error: api.Error{Code: string(f.Kind), Message: f.Message, Hint: f.Hint}}
	data, _ := json.Marshal(e)
	return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: string(data)}}, StructuredContent: e, IsError: true}
}
```

Create `internal/mcpserver/tools.go`:

```go
package mcpserver

import (
	"context"
	"strings"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/lioneil/diskette/internal/index"
)

// none is the input of a tool that takes no arguments.
type none struct{}

type searchInput struct {
	Query string `json:"query,omitempty" jsonschema:"the list query language: key=value terms for status, type, priority, assignee, label and sprint, and free text; assignee=me is you and sprint=current the active sprint"`
	All   bool   `json:"all,omitempty" jsonschema:"also search hidden columns such as archived"`
}

type codeInput struct {
	Code string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
}

type docInput struct {
	Code string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
	Kind string `json:"kind" jsonschema:"the document's kind, one lowercase word such as spec or plan"`
}

func (h *handlers) ticketSearch(_ context.Context, _ *mcp.CallToolRequest, in searchInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		q, err := index.ParseQuery(strings.Fields(in.Query), in.All)
		if err != nil {
			return nil, err
		}
		return h.svc.Tickets(q)
	})
}

func (h *handlers) ticketGet(_ context.Context, _ *mcp.CallToolRequest, in codeInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.Show(in.Code) })
}

func (h *handlers) docGet(_ context.Context, _ *mcp.CallToolRequest, in docInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.ReadDoc(in.Code, in.Kind) })
}

func (h *handlers) sprintCurrent(_ context.Context, _ *mcp.CallToolRequest, _ none) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.Sprint("current") })
}

func (h *handlers) teamList(_ context.Context, _ *mcp.CallToolRequest, _ none) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.Team(), nil })
}
```

- [x] **Step 5: Tidy the module.** `go -C /storage/development/lioneil/diskette mod tidy` makes the SDK a direct requirement and adds its dependencies to `go.sum`.

- [x] **Step 6: Run it, watch it pass.** `go -C /storage/development/lioneil/diskette test ./internal/mcpserver -count=1` passes.

- [x] **Step 7: Format and vet.** `gofmt -l cmd internal web/embed.go` prints nothing; `go -C /storage/development/lioneil/diskette vet ./...` exits 0.

- [x] **Step 8: Commit.** `git -C /storage/development/lioneil/diskette add go.mod go.sum internal/mcpserver`, then `git -C /storage/development/lioneil/diskette commit -m "feat(mcp): serve the read tools over MCP"`.

### Task 4: The write tools

*Suggested model: sonnet.*

**Files:**
- Modify: `internal/mcpserver/server.go` (`New`), `internal/mcpserver/tools.go` (append)
- Test: `internal/mcpserver/server_test.go` (append)

**Interfaces:**
- Consumes: `(*handlers).call(fn func() (any, error)) (*mcp.CallToolResult, any, error)`, `(*domain.Service).Create(in domain.NewTicket) (api.Ticket, error)` with `domain.NewTicket{Title, Type, Priority, Assignee, Due, Parent, Sprint, Body string; Points *int; Labels []string}`, `(*domain.Service).Update(code string, e domain.Edit) (api.Ticket, error)` with `domain.Edit{Title, Type, Priority, Assignee, Due, Parent, Sprint, Body *string; Points *int; Labels *[]string; ExpectedHash string}` (a stale hash is `fail.Conflict` "<code> changed since it was read", hint "its current hash is <hash>"), `(*domain.Service).Move(code, column string, pos *int) (api.Ticket, error)`, `(*domain.Service).Comment(code string, in domain.NewComment) (api.Comment, error)` with `domain.NewComment{Text, ReplyTo string}`, `(*domain.Service).Link(code, kind, target string) (api.Ticket, error)` and `Unlink` with the same signature, `(*domain.Service).Show(code string) (api.Detail, error)` (`Detail.Links []api.Link`), `(*domain.Service).WriteDoc(code, kind, content, expectedHash string) (api.DocContent, error)`, `(*domain.Service).AddToSprint(ref string, codes []string) (api.Sprint, error)`, `(*domain.Service).RemoveFromSprint(codes []string) ([]api.Ticket, error)`, `fail.New(kind fail.Kind, message, hint string) *fail.Error`, and in tests `connect`, `call`, `errorCode` from `internal/mcpserver/server_test.go`.
- Produces: the tools `ticket_create`, `ticket_update`, `ticket_move`, `ticket_comment`, `ticket_link`, `doc_write`, `sprint_add`, `sprint_remove`; `ticket_update` with a blank `expected_hash` is `fail.Validation` "ticket_update needs expected_hash".

Reuse and confidence:
- Each handler is one domain call through `call`, as the read tools are. `ticket_link` returns `Show(code).Links`, as `internal/cli/link.go:36-41` prints. Rejected: returning the linked ticket, which would differ from `link --json`.
- The blank-hash refusal is in the tool, since the domain's `Edit.ExpectedHash` is optional for the CLI and the board (`internal/domain/update.go:16-17`). Rejected: making it required in `Update`, which would break `diskette edit` without `--expected-hash`.

- [x] **Step 1: Write the failing tests.** Append to `internal/mcpserver/server_test.go` (add `"slices"` to its imports):

```go
func TestTheToolsAreThirteenAndNoneDeletes(t *testing.T) {
	_, cs := connect(t)
	res, err := cs.ListTools(context.Background(), nil)
	if err != nil {
		t.Fatal(err)
	}
	var names []string
	for _, tool := range res.Tools {
		names = append(names, tool.Name)
	}
	slices.Sort(names)
	want := []string{"doc_get", "doc_write", "sprint_add", "sprint_current", "sprint_remove", "team_list", "ticket_comment", "ticket_create", "ticket_get", "ticket_link", "ticket_move", "ticket_search", "ticket_update"}
	if !slices.Equal(names, want) {
		t.Errorf("tools %v", names)
	}
}

func TestWritesActAsTheAgentAndNeedAFreshHash(t *testing.T) {
	svc, cs := connect(t)
	created, isError := call(t, cs, "ticket_create", map[string]any{"title": "Cache the config", "assignee": "claude", "body": "Read it once."})
	ticket, _ := created.(map[string]any)
	if isError || ticket["code"] != "ABC-0001" || ticket["reporter"] != "claude" {
		t.Fatalf("create: %v", created)
	}
	if mine, isError := call(t, cs, "ticket_search", map[string]any{"query": "assignee=me"}); isError || len(mine.([]any)) != 1 {
		t.Errorf("assignee=me: %v", mine)
	}
	if comment, isError := call(t, cs, "ticket_comment", map[string]any{"code": "ABC-0001", "text": "On it."}); isError || comment.(map[string]any)["author"] != "claude" {
		t.Errorf("comment: %v", comment)
	}
	if got, isError := call(t, cs, "ticket_update", map[string]any{"code": "ABC-0001", "expected_hash": "", "title": "Overwrite"}); !isError || errorCode(got) != "validation" {
		t.Errorf("no hash: %v", got)
	}
	read := ticket["hash"].(string)
	if got, isError := call(t, cs, "ticket_update", map[string]any{"code": "ABC-0001", "expected_hash": read, "priority": "High"}); isError {
		t.Fatalf("fresh hash: %v", got)
	}
	got, isError := call(t, cs, "ticket_update", map[string]any{"code": "ABC-0001", "expected_hash": read, "title": "Overwrite"})
	current, err := svc.Get("ABC-0001")
	if err != nil {
		t.Fatal(err)
	}
	e, _ := got.(map[string]any)["error"].(map[string]any)
	if !isError || e["code"] != "conflict" || e["hint"] != "its current hash is "+current.Hash || current.Title != "Cache the config" {
		t.Errorf("stale hash: %v", got)
	}
	moved, isError := call(t, cs, "ticket_move", map[string]any{"code": "ABC-0001", "column": "archived"})
	if isError || moved.(map[string]any)["column"] != "archived" {
		t.Errorf("archive: %v", moved)
	}
	if _, err := os.Stat(filepath.Join(svc.Config().Dir, "docs", "dev", "archived", "ABC-0001")); err != nil {
		t.Errorf("archived folder: %v", err)
	}
}

func TestDocWriteNeedsTheHashDocGetReturns(t *testing.T) {
	_, cs := connect(t)
	if _, isError := call(t, cs, "ticket_create", map[string]any{"title": "Cache the config"}); isError {
		t.Fatal("create failed")
	}
	written, isError := call(t, cs, "doc_write", map[string]any{"code": "ABC-0001", "kind": "spec", "content": "# Spec"})
	if isError || written.(map[string]any)["content"] != "# Spec\n" {
		t.Fatalf("new: %v", written)
	}
	if got, isError := call(t, cs, "doc_write", map[string]any{"code": "ABC-0001", "kind": "spec", "content": "Again"}); !isError || errorCode(got) != "validation" {
		t.Errorf("no hash: %v", got)
	}
	doc, _ := call(t, cs, "doc_get", map[string]any{"code": "ABC-0001", "kind": "spec"})
	hash := doc.(map[string]any)["hash"]
	if hash != written.(map[string]any)["hash"] {
		t.Errorf("hash %v, written %v", hash, written)
	}
	if got, isError := call(t, cs, "doc_write", map[string]any{"code": "ABC-0001", "kind": "spec", "content": "# Spec, second draft", "expected_hash": hash}); isError {
		t.Errorf("fresh hash: %v", got)
	}
	if got, isError := call(t, cs, "doc_write", map[string]any{"code": "ABC-0001", "kind": "spec", "content": "# Spec, third draft", "expected_hash": hash}); !isError || errorCode(got) != "conflict" {
		t.Errorf("stale hash: %v", got)
	}
}

func TestLinkAndSprintTools(t *testing.T) {
	svc, cs := connect(t)
	for _, title := range []string{"Cache the config", "Fix the parser"} {
		if _, err := svc.Create(domain.NewTicket{Title: title}); err != nil {
			t.Fatal(err)
		}
	}
	sprint, err := svc.NewSprint(domain.SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	links, isError := call(t, cs, "ticket_link", map[string]any{"code": "ABC-0001", "kind": "blocks", "target": "ABC-0002"})
	if want := []any{map[string]any{"kind": "blocks", "code": "ABC-0002", "title": "Fix the parser"}}; isError || !reflect.DeepEqual(links, want) {
		t.Errorf("link: %v", links)
	}
	links, isError = call(t, cs, "ticket_link", map[string]any{"code": "ABC-0001", "kind": "blocks", "target": "ABC-0002", "remove": true})
	if left, _ := links.([]any); isError || len(left) != 0 {
		t.Errorf("unlink: %v", links)
	}
	added, isError := call(t, cs, "sprint_add", map[string]any{"sprint": sprint.Code, "codes": []string{"ABC-0001", "ABC-0002"}})
	if isError || added.(map[string]any)["code"] != sprint.Code {
		t.Errorf("sprint_add: %v", added)
	}
	removed, isError := call(t, cs, "sprint_remove", map[string]any{"codes": []string{"ABC-0002"}})
	if left, _ := removed.([]any); isError || len(left) != 1 {
		t.Errorf("sprint_remove: %v", removed)
	}
	if one, _ := svc.Get("ABC-0001"); one.Sprint != sprint.Code {
		t.Errorf("ABC-0001 sprint %q", one.Sprint)
	}
	if two, _ := svc.Get("ABC-0002"); two.Sprint != "" {
		t.Errorf("ABC-0002 sprint %q", two.Sprint)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go -C /storage/development/lioneil/diskette test ./internal/mcpserver -count=1` fails: `tools [doc_get sprint_current team_list ticket_get ticket_search]`, and the write calls fail with the SDK's unknown tool error.

- [x] **Step 3: Implement.** In `internal/mcpserver/server.go`, add after the `team_list` line in `New`:

```go
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_create", Description: "Create a ticket in the first column, with you as its reporter."}, h.ticketCreate)
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_update", Description: "Change a ticket's fields or body; a field left out is kept. Send the hash ticket_get returned as expected_hash."}, h.ticketUpdate)
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_move", Description: "Move a ticket to a column, optionally to a position in it. Moving it to archived is how a ticket is deleted."}, h.ticketMove)
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_comment", Description: "Add a comment by you to a ticket, optionally as a reply. Each @handle it mentions must be on the team."}, h.ticketComment)
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_link", Description: "Record that a ticket blocks, relates to or duplicates another, or remove that link, and return the ticket's links."}, h.ticketLink)
	mcp.AddTool(s, &mcp.Tool{Name: "doc_write", Description: "Write one of a ticket's documents, such as its spec or plan. Replacing one needs the hash doc_get returned; a new one needs none."}, h.docWrite)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_add", Description: "Put tickets in a sprint."}, h.sprintAdd)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_remove", Description: "Take tickets out of their sprint."}, h.sprintRemove)
```

In `internal/mcpserver/tools.go`, add to the imports:

```go
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
```

and append:

```go
type createInput struct {
	Title    string   `json:"title" jsonschema:"the ticket's title"`
	Type     string   `json:"type,omitempty" jsonschema:"feature, task, bug or epic; feature when left out"`
	Priority string   `json:"priority,omitempty" jsonschema:"Highest, High, Medium, Low or Lowest; Medium when left out"`
	Assignee string   `json:"assignee,omitempty" jsonschema:"a team handle"`
	Points   *int     `json:"points,omitempty" jsonschema:"story points"`
	Due      string   `json:"due,omitempty" jsonschema:"the due date, YYYY-MM-DD"`
	Parent   string   `json:"parent,omitempty" jsonschema:"the code of the parent epic"`
	Sprint   string   `json:"sprint,omitempty" jsonschema:"a sprint code, or current for the active sprint"`
	Labels   []string `json:"labels,omitempty" jsonschema:"the ticket's labels"`
	Body     string   `json:"body,omitempty" jsonschema:"the Markdown body; the type's template when left out"`
}

type updateInput struct {
	Code         string    `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
	ExpectedHash string    `json:"expected_hash" jsonschema:"the hash ticket_get returned; the update is refused when the ticket changed since"`
	Title        *string   `json:"title,omitempty" jsonschema:"the new title"`
	Type         *string   `json:"type,omitempty" jsonschema:"feature, task, bug or epic"`
	Priority     *string   `json:"priority,omitempty" jsonschema:"Highest, High, Medium, Low or Lowest"`
	Assignee     *string   `json:"assignee,omitempty" jsonschema:"a team handle, or empty to clear"`
	Due          *string   `json:"due,omitempty" jsonschema:"the due date, YYYY-MM-DD, or empty to clear"`
	Parent       *string   `json:"parent,omitempty" jsonschema:"the code of the parent epic, or empty to clear"`
	Sprint       *string   `json:"sprint,omitempty" jsonschema:"a sprint code, current for the active sprint, or empty to clear"`
	Body         *string   `json:"body,omitempty" jsonschema:"the new Markdown body"`
	Points       *int      `json:"points,omitempty" jsonschema:"story points"`
	Labels       *[]string `json:"labels,omitempty" jsonschema:"the labels, replacing the current ones; an empty list clears them"`
}

type moveInput struct {
	Code     string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
	Column   string `json:"column" jsonschema:"a workflow column; archived archives the ticket"`
	Position *int   `json:"position,omitempty" jsonschema:"the 0-based position in the column"`
}

type commentInput struct {
	Code    string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
	Text    string `json:"text" jsonschema:"the comment in Markdown"`
	ReplyTo string `json:"reply_to,omitempty" jsonschema:"the ID of the comment this one answers"`
}

type linkInput struct {
	Code   string `json:"code" jsonschema:"the code of the ticket the link is written on"`
	Kind   string `json:"kind" jsonschema:"blocks, relates or duplicates"`
	Target string `json:"target" jsonschema:"the other ticket's code"`
	Remove bool   `json:"remove,omitempty" jsonschema:"remove the link instead of adding it"`
}

type docWriteInput struct {
	Code         string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
	Kind         string `json:"kind" jsonschema:"the document's kind, one lowercase word such as spec or plan"`
	Content      string `json:"content" jsonschema:"the whole document in Markdown"`
	ExpectedHash string `json:"expected_hash,omitempty" jsonschema:"the hash doc_get returned, needed to replace a document and left out to write a new one"`
}

type sprintAddInput struct {
	Sprint string   `json:"sprint" jsonschema:"a sprint code, or current for the active sprint"`
	Codes  []string `json:"codes" jsonschema:"the codes of the tickets to add"`
}

type codesInput struct {
	Codes []string `json:"codes" jsonschema:"the codes of the tickets"`
}

func (h *handlers) ticketCreate(_ context.Context, _ *mcp.CallToolRequest, in createInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		return h.svc.Create(domain.NewTicket{Title: in.Title, Type: in.Type, Priority: in.Priority, Assignee: in.Assignee, Due: in.Due, Parent: in.Parent, Sprint: in.Sprint, Body: in.Body, Points: in.Points, Labels: in.Labels})
	})
}

// ticketUpdate refuses a blank hash, which the CLI allows, so an agent always changes the ticket it read.
func (h *handlers) ticketUpdate(_ context.Context, _ *mcp.CallToolRequest, in updateInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		if strings.TrimSpace(in.ExpectedHash) == "" {
			return nil, fail.New(fail.Validation, "ticket_update needs expected_hash", "call ticket_get "+in.Code+" and send the hash it returns")
		}
		return h.svc.Update(in.Code, domain.Edit{Title: in.Title, Type: in.Type, Priority: in.Priority, Assignee: in.Assignee, Due: in.Due, Parent: in.Parent, Sprint: in.Sprint, Body: in.Body, Points: in.Points, Labels: in.Labels, ExpectedHash: in.ExpectedHash})
	})
}

func (h *handlers) ticketMove(_ context.Context, _ *mcp.CallToolRequest, in moveInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.Move(in.Code, in.Column, in.Position) })
}

func (h *handlers) ticketComment(_ context.Context, _ *mcp.CallToolRequest, in commentInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.Comment(in.Code, domain.NewComment{Text: in.Text, ReplyTo: in.ReplyTo}) })
}

// ticketLink returns the ticket's links, as diskette link --json prints them.
func (h *handlers) ticketLink(_ context.Context, _ *mcp.CallToolRequest, in linkInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		do := h.svc.Link
		if in.Remove {
			do = h.svc.Unlink
		}
		if _, err := do(in.Code, in.Kind, in.Target); err != nil {
			return nil, err
		}
		d, err := h.svc.Show(in.Code)
		return d.Links, err
	})
}

func (h *handlers) docWrite(_ context.Context, _ *mcp.CallToolRequest, in docWriteInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.WriteDoc(in.Code, in.Kind, in.Content, in.ExpectedHash) })
}

func (h *handlers) sprintAdd(_ context.Context, _ *mcp.CallToolRequest, in sprintAddInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.AddToSprint(in.Sprint, in.Codes) })
}

func (h *handlers) sprintRemove(_ context.Context, _ *mcp.CallToolRequest, in codesInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.RemoveFromSprint(in.Codes) })
}
```

- [x] **Step 4: Run them, watch them pass.** `go -C /storage/development/lioneil/diskette test ./internal/mcpserver -count=1` passes.

- [x] **Step 5: Format and vet.** `gofmt -l cmd internal web/embed.go` prints nothing; `go -C /storage/development/lioneil/diskette vet ./...` exits 0.

- [x] **Step 6: Commit.** `git -C /storage/development/lioneil/diskette add internal/mcpserver`, then `git -C /storage/development/lioneil/diskette commit -m "feat(mcp): add the write tools with hash-checked updates"`.

### Task 5: The board and ticket resources

*Suggested model: haiku.*

**Files:**
- Modify: `internal/mcpserver/server.go`
- Test: `internal/mcpserver/server_test.go` (append)

**Interfaces:**
- Consumes: `(*handlers)` with `svc *domain.Service` and `mu sync.Locker`, `(*domain.Service).Tickets(q index.Query) ([]api.Ticket, error)` (an empty `index.Query{}` is every ticket in the visible columns), `(*domain.Service).Show(code string) (api.Detail, error)`, `fail.As(err).Kind == fail.NotFound`, `mcp.ResourceNotFoundError(uri string) error`, and in tests `connect` and the `cli.Execute` call `printed` wraps.
- Produces: the resource `diskette://board` and the template `diskette://ticket/{code}`, each one `application/json` content whose text is exactly what `diskette list --json` and `diskette show CODE --json` print.

Reuse and confidence:
- The text is written with `SetEscapeHTML(false)` and a trailing newline, as `(*app).encode` writes it (`internal/cli/root.go:75-80`), so the resource and the CLI agree byte for byte. Rejected: `json.Marshal`, which escapes `<`, `>` and `&` in ticket bodies.

- [x] **Step 1: Write the failing test.** Append to `internal/mcpserver/server_test.go` (add `"io"` to its imports):

```go
func TestResourcesAreTheBoardAndATicketAsTheCLIPrintsThem(t *testing.T) {
	svc, cs := connect(t)
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config", Body: "Read it <once> & keep it."}); err != nil {
		t.Fatal(err)
	}
	t.Chdir(svc.Config().Dir)
	ctx := context.Background()
	for uri, args := range map[string][]string{"diskette://board": {"list", "--json"}, "diskette://ticket/ABC-0001": {"show", "ABC-0001", "--json"}} {
		res, err := cs.ReadResource(ctx, &mcp.ReadResourceParams{URI: uri})
		var out bytes.Buffer
		cli.Execute(args, strings.NewReader(""), &out, io.Discard)
		if err != nil || len(res.Contents) != 1 || res.Contents[0].MIMEType != "application/json" || res.Contents[0].Text != out.String() {
			t.Errorf("%s: %v\nmcp %+v\ncli %s", uri, err, res, out.String())
		}
	}
	if _, err := cs.ReadResource(ctx, &mcp.ReadResourceParams{URI: "diskette://ticket/ABC-0099"}); err == nil {
		t.Error("a missing ticket was read")
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go -C /storage/development/lioneil/diskette test ./internal/mcpserver -run TestResourcesAreTheBoardAndATicketAsTheCLIPrintsThem -count=1` fails: the client reports an unknown resource for `diskette://board`.

- [x] **Step 3: Implement.** In `internal/mcpserver/server.go`, add to the imports:

```go
	"bytes"
	"context"
	"strings"

	"github.com/lioneil/diskette/internal/index"
```

add before `return s` in `New`:

```go
	s.AddResource(&mcp.Resource{URI: "diskette://board", Name: "board", Description: "Every ticket in the visible columns, without bodies.", MIMEType: "application/json"}, h.board)
	s.AddResourceTemplate(&mcp.ResourceTemplate{URITemplate: "diskette://ticket/{code}", Name: "ticket", Description: "A ticket with its body, links, documents and comments.", MIMEType: "application/json"}, h.ticket)
```

and append:

```go
func (h *handlers) board(_ context.Context, req *mcp.ReadResourceRequest) (*mcp.ReadResourceResult, error) {
	return h.resource(req.Params.URI, func() (any, error) { return h.svc.Tickets(index.Query{}) })
}

func (h *handlers) ticket(_ context.Context, req *mcp.ReadResourceRequest) (*mcp.ReadResourceResult, error) {
	code := strings.TrimPrefix(req.Params.URI, "diskette://ticket/")
	return h.resource(req.Params.URI, func() (any, error) { return h.svc.Show(code) })
}

// resource reads uri as the JSON of fn's value, written as the CLI writes it, holding the lock after a refresh. A
// missing ticket is the protocol's resource-not-found error.
func (h *handlers) resource(uri string, fn func() (any, error)) (*mcp.ReadResourceResult, error) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if _, err := h.svc.Refresh(); err != nil {
		return nil, err
	}
	v, err := fn()
	if err != nil {
		if fail.As(err).Kind == fail.NotFound {
			return nil, mcp.ResourceNotFoundError(uri)
		}
		return nil, err
	}
	var buf bytes.Buffer
	enc := json.NewEncoder(&buf)
	enc.SetEscapeHTML(false)
	if err := enc.Encode(v); err != nil {
		return nil, err
	}
	return &mcp.ReadResourceResult{Contents: []*mcp.ResourceContents{{URI: uri, MIMEType: "application/json", Text: buf.String()}}}, nil
}
```

- [x] **Step 4: Run it, watch it pass.** `go -C /storage/development/lioneil/diskette test ./internal/mcpserver -count=1` passes.

- [x] **Step 5: Format and vet.** `gofmt -l cmd internal web/embed.go` prints nothing; `go -C /storage/development/lioneil/diskette vet ./...` exits 0.

- [ ] **Step 6: Commit.** `git -C /storage/development/lioneil/diskette add internal/mcpserver`, then `git -C /storage/development/lioneil/diskette commit -m "feat(mcp): add the board and ticket resources"`.

### Task 6: `diskette mcp --as HANDLE`

*Suggested model: sonnet.*

**Files:**
- Create: `internal/cli/mcp.go`, `internal/cli/mcp_test.go`
- Modify: `internal/cli/root.go:44`

**Interfaces:**
- Consumes: `(*app).with(fn func(*domain.Service) error) error` (`internal/cli/sprint.go:28`), `args(n int, usage string) cobra.PositionalArgs`, `(*domain.Service).As(handle string) (*domain.Service, error)`, `mcpserver.New(svc *domain.Service, mu sync.Locker) *mcp.Server`, `(*mcp.Server).Run(ctx context.Context, t mcp.Transport) error`, `&mcp.IOTransport{Reader io.ReadCloser, Writer io.WriteCloser}`, the fields `a.stdin io.Reader` and `a.stdout io.Writer`, and in tests `run(t, args...) (code int, stdout, stderr string)` (`internal/cli/errors_test.go:13`) and `Execute(args []string, stdin io.Reader, stdout, stderr io.Writer) int`.
- Produces: `(*app).mcpCmd() *cobra.Command`; `diskette mcp --as HANDLE` exits 0 once stdin closes; a missing `--as` is `fail.Validation` "mcp needs --as HANDLE" with the hint "run diskette team list to see the handles".

Reuse and confidence:
- The command opens the project through `a.with`, as every sprint command does, and reads and writes `a.stdin` and `a.stdout` through `IOTransport`, so a test drives it through `Execute` with pipes. Rejected: the SDK's `StdioTransport`, which reads `os.Stdin` directly and cannot be tested in process.

- [x] **Step 1: Write the failing test.** Create `internal/cli/mcp_test.go`:

```go
package cli

import (
	"context"
	"io"
	"strings"
	"testing"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

func TestMCPNeedsAHandleOnTheTeam(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	if code, _, _ := run(t, "team", "add", "claude", "--agent"); code != 0 {
		t.Fatal("team add failed")
	}
	if code, _, stderr := run(t, "mcp"); code != 2 || !strings.Contains(stderr, "error: mcp needs --as HANDLE") {
		t.Errorf("no handle: %d %q", code, stderr)
	}
	if code, _, stderr := run(t, "mcp", "--as", "claud"); code != 2 || !strings.Contains(stderr, "hint: did you mean claude?") {
		t.Errorf("unknown handle: %d %q", code, stderr)
	}
}

func TestMCPServesAnAgentOnStdinAndStdoutUntilItCloses(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC", "--name", "Shop"); code != 0 {
		t.Fatal("init failed")
	}
	if code, _, _ := run(t, "team", "add", "claude", "--agent"); code != 0 {
		t.Fatal("team add failed")
	}
	serverIn, clientOut := io.Pipe()
	clientIn, serverOut := io.Pipe()
	done := make(chan int, 1)
	go func() { done <- Execute([]string{"mcp", "--as", "claude"}, serverIn, serverOut, io.Discard) }()
	ctx := context.Background()
	cs, err := mcp.NewClient(&mcp.Implementation{Name: "test", Version: "1"}, nil).Connect(ctx, &mcp.IOTransport{Reader: clientIn, Writer: clientOut}, nil)
	if err != nil {
		t.Fatal(err)
	}
	res, err := cs.CallTool(ctx, &mcp.CallToolParams{Name: "ticket_create", Arguments: map[string]any{"title": "Cache the config"}})
	if err != nil || res.IsError || !strings.Contains(res.Content[0].(*mcp.TextContent).Text, `"reporter":"claude"`) {
		t.Fatalf("create: %+v %v", res, err)
	}
	cs.Close()
	select {
	case code := <-done:
		if code != 0 {
			t.Errorf("exit %d", code)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("mcp did not stop")
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go -C /storage/development/lioneil/diskette test ./internal/cli -run TestMCP -count=1` fails: `no handle: 2 "error: unknown command \"mcp\" for \"diskette\"..."`.

- [x] **Step 3: Implement.** Create `internal/cli/mcp.go`:

```go
package cli

import (
	"errors"
	"io"
	"sync"

	"github.com/modelcontextprotocol/go-sdk/mcp"
	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/mcpserver"
)

func (a *app) mcpCmd() *cobra.Command {
	var as string
	c := &cobra.Command{
		Use:   "mcp --as HANDLE",
		Short: "Serve the tickets to an AI agent over MCP on stdin and stdout",
		Long:  "Runs an MCP server on stdin and stdout until the agent disconnects. HANDLE, which must be on the team, is the reporter of the tickets the agent creates, the author of its comments and me in its searches. Register it with an agent, for example: claude mcp add diskette -- diskette mcp --as claude",
		Args:  args(0, "mcp --as HANDLE"),
		RunE: func(c *cobra.Command, _ []string) error {
			if as == "" {
				return fail.New(fail.Validation, "mcp needs --as HANDLE", "run diskette team list to see the handles")
			}
			return a.with(func(s *domain.Service) error {
				agent, err := s.As(as)
				if err != nil {
					return err
				}
				t := &mcp.IOTransport{Reader: io.NopCloser(a.stdin), Writer: nopWriteCloser{a.stdout}}
				err = mcpserver.New(agent, &sync.Mutex{}).Run(c.Context(), t)
				if errors.Is(err, io.EOF) || errors.Is(err, io.ErrClosedPipe) {
					return nil
				}
				return err
			})
		},
	}
	c.Flags().StringVar(&as, "as", "", "the team handle the agent acts as")
	return c
}

// nopWriteCloser keeps stdout open when the MCP connection closes.
type nopWriteCloser struct{ io.Writer }

func (nopWriteCloser) Close() error { return nil }
```

In `internal/cli/root.go`, replace line 44:

```go
	root.AddCommand(a.initCmd(), a.newCmd(), a.showCmd(), a.findCmd(), a.editCmd(), a.moveCmd(), a.deleteCmd(), a.listCmd(), a.whoamiCmd(), a.teamCmd(), a.commentCmd(), a.linkCmd(), a.unlinkCmd(), a.docCmd(), a.sprintCmd(), a.reindexCmd(), a.renumberCmd(), a.doctorCmd(), a.checkCmd(), a.importCmd(), a.serveCmd())
```

with:

```go
	root.AddCommand(a.initCmd(), a.newCmd(), a.showCmd(), a.findCmd(), a.editCmd(), a.moveCmd(), a.deleteCmd(), a.listCmd(), a.whoamiCmd(), a.teamCmd(), a.commentCmd(), a.linkCmd(), a.unlinkCmd(), a.docCmd(), a.sprintCmd(), a.reindexCmd(), a.renumberCmd(), a.doctorCmd(), a.checkCmd(), a.importCmd(), a.serveCmd(), a.mcpCmd())
```

- [x] **Step 4: Run it, watch it pass.** `go -C /storage/development/lioneil/diskette test ./internal/cli -run TestMCP -count=1` passes. If the second test exits 1 because `Run` reports the closed pipe as an error other than `io.EOF` or `io.ErrClosedPipe`, print that error in the test, add its sentinel to the `errors.Is` check, and run it again.

- [x] **Step 5: Run the whole suite.** `go -C /storage/development/lioneil/diskette test -count=1 ./...` passes.

- [x] **Step 6: Format and vet.** `gofmt -l cmd internal web/embed.go` prints nothing; `go -C /storage/development/lioneil/diskette vet ./...` exits 0.

- [x] **Step 7: Commit.** `git -C /storage/development/lioneil/diskette add internal/cli`, then `git -C /storage/development/lioneil/diskette commit -m "feat(cli): serve an agent over MCP with diskette mcp --as"`.

### Testing

- [x] **Unit** · `internal/domain/domain_test.go`: `TestAsActsAsAHandleOnTheTeam` (reporter, author and `assignee=me` follow the copy, the original keeps acting as ada, a create body replaces the template) and `TestWriteDocNeedsTheHashOfTheDocumentItReplaces` (no hash, stale hash, fresh hash, a hash for a missing document, the `ticket` kind).
- [x] **Feature** · `internal/mcpserver/server_test.go`: `TestReadToolsReturnWhatTheCLIPrints` (search, get, sprint and team agree with `list`, `show`, `sprint show current` and `team list` `--json`, errors included), `TestTheToolsAreThirteenAndNoneDeletes`, `TestWritesActAsTheAgentAndNeedAFreshHash`, `TestDocWriteNeedsTheHashDocGetReturns`, `TestLinkAndSprintTools`, `TestResourcesAreTheBoardAndATicketAsTheCLIPrintsThem`; `internal/cli/mcp_test.go`: `TestMCPNeedsAHandleOnTheTeam`, `TestMCPServesAnAgentOnStdinAndStdoutUntilItCloses`.
- [x] **Verification** · Spec VP-1 and VP-2: tick only after each "Verified when" holds (use the verification skill). Verified 2026-10-29 by driving the Manual below from a real `claude -p` session: 13 tools and no delete, `reporter: claude` and `author: claude` on disk, the stale update refused with the hash `diskette show` printed, `not_found` in the CLI's shape, `mcp` without `--as` and with `--as claud` exiting 2, and `go test -count=1 ./...` passing.

##### Manual *(covers VP-1, VP-2)*

1. Build the binary: `go -C /storage/development/lioneil/diskette build -o /tmp/diskette-mcp/diskette ./cmd/diskette`.
2. Make the scratch project folder: `mkdir -p /tmp/diskette-mcp/shop`.
3. Make it a git repository: `git -C /tmp/diskette-mcp/shop init`.
4. In `/tmp/diskette-mcp/shop`, run `/tmp/diskette-mcp/diskette init --key SHOP --name Shop`.
5. In `/tmp/diskette-mcp/shop`, run `/tmp/diskette-mcp/diskette team add claude --agent --name Claude`.
6. In `/tmp/diskette-mcp/shop`, run `/tmp/diskette-mcp/diskette mcp`. Expect `error: mcp needs --as HANDLE` and exit code 2.
7. In `/tmp/diskette-mcp/shop`, run `/tmp/diskette-mcp/diskette mcp --as claud`. Expect `hint: did you mean claude?` and exit code 2.
8. In `/tmp/diskette-mcp/shop`, register the server with Claude Code: `claude mcp add --scope local diskette -- /tmp/diskette-mcp/diskette mcp --as claude`.
9. In `/tmp/diskette-mcp/shop`, run `claude -p "Using the diskette MCP tools, list the names of every tool you have from that server, one per line." --allowedTools "mcp__diskette"`. Expect exactly the 13 names `doc_get`, `doc_write`, `sprint_add`, `sprint_current`, `sprint_remove`, `team_list`, `ticket_comment`, `ticket_create`, `ticket_get`, `ticket_link`, `ticket_move`, `ticket_search`, `ticket_update`, and no delete.
10. In `/tmp/diskette-mcp/shop`, run `claude -p "Using the diskette MCP tools: create a ticket titled 'Cache the config', add the comment 'On it.' to it, raise its priority to High, then move it to in-progress. Reply with its code only." --allowedTools "mcp__diskette"`. Expect the reply `SHOP-0001`.
11. Read the ticket file: `/tmp/diskette-mcp/shop/docs/dev/in-progress/SHOP-0001/SHOP-0001-ticket-cache-the-config.md`. Expect `reporter: claude` and `priority: High`.
12. List the comments folder: `ls /tmp/diskette-mcp/shop/docs/dev/in-progress/SHOP-0001/comments`. Read the one file in it. Expect `author: claude` and the text `On it.`.
13. In `/tmp/diskette-mcp/shop`, run `/tmp/diskette-mcp/diskette show SHOP-0001 --json` and note its `hash`.
14. In `/tmp/diskette-mcp/shop`, run `claude -p "Call the diskette ticket_update tool once, on SHOP-0001, with expected_hash set to the string stale and title set to Overwritten. Reply with the exact JSON text it returned and nothing else." --allowedTools "mcp__diskette"`. Expect `{"error":{"code":"conflict","message":"SHOP-0001 changed since it was read","hint":"its current hash is <the hash from step 13>"}}`, and the ticket's title still `Cache the config`.
15. In `/tmp/diskette-mcp/shop`, run `claude -p "Call the diskette ticket_get tool once, for SHOP-9999. Reply with the exact JSON text it returned and nothing else." --allowedTools "mcp__diskette"`. Expect `{"error":{"code":"not_found","message":"no ticket SHOP-9999","hint":"run diskette list --all to see every code"}}`.
16. Run `go -C /storage/development/lioneil/diskette test ./internal/mcpserver -count=1`. Expect `ok`.
17. Cleanup: in `/tmp/diskette-mcp/shop`, run `claude mcp remove --scope local diskette`; then `rm -rf /tmp/diskette-mcp`.

## Phase 2: Tokens and the HTTP endpoint

`diskette mcp token HANDLE` prints a per-project, per-handle bearer token kept in the per-user database, and `diskette serve` answers MCP requests at `/mcp` as the token's handle.

### Task 7: The per-user database and its tokens

*Suggested model: haiku.*

**Files:**
- Create: `internal/userdb/userdb.go`, `internal/userdb/userdb_test.go`

**Interfaces:**
- Consumes: `database/sql` with the `sqlite` driver from `modernc.org/sqlite`, `os.UserConfigDir() (string, error)`, `crypto/rand.Text() string` (26 base32 characters, 128 bits).
- Produces: `userdb.Path() (string, error)` (`<UserConfigDir>/diskette/diskette.sqlite`), `userdb.Open(path string) (*userdb.DB, error)` (folder mode 700 and file mode 600 when new), `(*DB).Token(project, handle string, rotate bool) (string, error)` (`dsk_` plus `rand.Text()`), `(*DB).Handle(project, token string) (string, bool, error)`, `(*DB).Close() error`.

Reuse and confidence:
- The connection string takes the busy timeout and immediate transactions of the index (`internal/index/index.go:117`). Rejected: copying the index's WAL switch, which retries for brand-new databases opened by many processes at once; a token is read or minted by one command at a time.
- `crypto/rand.Text` is the standard library's token generator. Rejected: hex of `rand.Read` bytes, which needs a buffer and an encoder for the same 128 bits.

- [x] **Step 1: Write the failing test.** Create `internal/userdb/userdb_test.go`:

```go
package userdb

import (
	"os"
	"path/filepath"
	"regexp"
	"testing"
)

func TestATokenActsAsOneHandleInOneProject(t *testing.T) {
	path := filepath.Join(t.TempDir(), "diskette", "diskette.sqlite")
	d, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer d.Close()
	token, err := d.Token("/work/shop", "claude", false)
	if err != nil || !regexp.MustCompile(`^dsk_[A-Z2-7]{26}$`).MatchString(token) {
		t.Fatalf("token %q %v", token, err)
	}
	if again, err := d.Token("/work/shop", "claude", false); err != nil || again != token {
		t.Errorf("again %q %v", again, err)
	}
	if other, err := d.Token("/work/shop", "ada", false); err != nil || other == token {
		t.Errorf("ada %q %v", other, err)
	}
	if handle, ok, err := d.Handle("/work/shop", token); err != nil || !ok || handle != "claude" {
		t.Errorf("handle %q %v %v", handle, ok, err)
	}
	if _, ok, err := d.Handle("/work/cafe", token); err != nil || ok {
		t.Errorf("another project took the token: %v %v", ok, err)
	}
	rotated, err := d.Token("/work/shop", "claude", true)
	if err != nil || rotated == token {
		t.Fatalf("rotated %q %v", rotated, err)
	}
	if _, ok, _ := d.Handle("/work/shop", token); ok {
		t.Error("the old token still works")
	}
	if handle, ok, _ := d.Handle("/work/shop", rotated); !ok || handle != "claude" {
		t.Errorf("rotated handle %q %v", handle, ok)
	}
	for p, want := range map[string]os.FileMode{path: 0o600, filepath.Dir(path): 0o700} {
		if info, err := os.Stat(p); err != nil || info.Mode().Perm() != want {
			t.Errorf("%s: %v %v", p, info.Mode().Perm(), err)
		}
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go -C /storage/development/lioneil/diskette test ./internal/userdb -count=1` fails: `undefined: Open`.

- [x] **Step 3: Implement.** Create `internal/userdb/userdb.go`:

```go
// Package userdb is this user's own database, diskette.sqlite in the diskette folder of the user's config folder,
// readable by the user alone. It holds the bearer tokens agents send to diskette serve's MCP endpoint, one per project
// folder and team handle.
package userdb

import (
	"crypto/rand"
	"database/sql"
	"errors"
	"os"
	"path/filepath"
	"time"

	_ "modernc.org/sqlite"
)

type DB struct{ db *sql.DB }

// Path is where the database is kept.
func Path() (string, error) {
	dir, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(dir, "diskette", "diskette.sqlite"), nil
}

// Open opens the database at path, creating it, and its folder, readable by this user alone when they are new.
func Open(path string) (*DB, error) {
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return nil, err
	}
	f, err := os.OpenFile(path, os.O_RDWR|os.O_CREATE, 0o600)
	if err != nil {
		return nil, err
	}
	f.Close()
	db, err := sql.Open("sqlite", "file:"+filepath.ToSlash(path)+"?_pragma=busy_timeout(5000)&_txlock=immediate")
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	if _, err := db.Exec(`CREATE TABLE IF NOT EXISTS mcp_tokens (project TEXT NOT NULL, handle TEXT NOT NULL, token TEXT NOT NULL UNIQUE, created TEXT NOT NULL, PRIMARY KEY (project, handle))`); err != nil {
		db.Close()
		return nil, err
	}
	return &DB{db: db}, nil
}

func (d *DB) Close() error { return d.db.Close() }

// Token returns the token that acts as handle in the project folder project, minting one the first time, and a new
// one in its place when rotate is set.
func (d *DB) Token(project, handle string, rotate bool) (string, error) {
	if !rotate {
		var token string
		err := d.db.QueryRow(`SELECT token FROM mcp_tokens WHERE project = ? AND handle = ?`, project, handle).Scan(&token)
		if err == nil {
			return token, nil
		}
		if !errors.Is(err, sql.ErrNoRows) {
			return "", err
		}
	}
	token := "dsk_" + rand.Text()
	_, err := d.db.Exec(`INSERT INTO mcp_tokens (project, handle, token, created) VALUES (?, ?, ?, ?) ON CONFLICT (project, handle) DO UPDATE SET token = excluded.token, created = excluded.created`, project, handle, token, time.Now().Format(time.RFC3339))
	if err != nil {
		return "", err
	}
	return token, nil
}

// Handle returns the handle token acts as in the project folder project, and false for a token it does not know there.
func (d *DB) Handle(project, token string) (string, bool, error) {
	var handle string
	err := d.db.QueryRow(`SELECT handle FROM mcp_tokens WHERE project = ? AND token = ?`, project, token).Scan(&handle)
	if errors.Is(err, sql.ErrNoRows) {
		return "", false, nil
	}
	if err != nil {
		return "", false, err
	}
	return handle, true, nil
}
```

- [x] **Step 4: Run it, watch it pass.** `go -C /storage/development/lioneil/diskette test ./internal/userdb -count=1` passes.

- [x] **Step 5: Format and vet.** `gofmt -l cmd internal web/embed.go` prints nothing; `go -C /storage/development/lioneil/diskette vet ./...` exits 0.

- [x] **Step 6: Commit.** `git -C /storage/development/lioneil/diskette add internal/userdb`, then `git -C /storage/development/lioneil/diskette commit -m "feat(userdb): keep MCP bearer tokens in the per-user database"`.

### Task 8: `diskette mcp token HANDLE`

*Suggested model: haiku.*

**Files:**
- Modify: `internal/cli/mcp.go`, `internal/api/api.go` (append)
- Test: `cmd/diskette/testdata/mcp.txtar`

**Interfaces:**
- Consumes: `(*app).with(fn func(*domain.Service) error) error`, `args(n int, usage string) cobra.PositionalArgs`, `(*app).printJSON(v any) error`, `(*domain.Service).As(handle string) (*domain.Service, error)`, `(*domain.Service).Config() *config.Config` (`Dir` is the project folder's absolute path), `userdb.Path() (string, error)`, `userdb.Open(path string) (*userdb.DB, error)`, `(*userdb.DB).Token(project, handle string, rotate bool) (string, error)`, `(*userdb.DB).Close() error`.
- Produces: `api.Token{Handle, Token string}` (JSON `handle`, `token`); `(*app).mcpTokenCmd() *cobra.Command`, registered under `mcp`; `diskette mcp token HANDLE [--rotate]` prints the token alone on a line.

Reuse and confidence:
- `As` checks the handle, the same check `mcp --as` uses, so both commands give the same hint. Rejected: calling the unexported `checkHandle` through a new exported wrapper, which would add a second public way to ask the same question.

- [x] **Step 1: Write the failing test.** Create `cmd/diskette/testdata/mcp.txtar`:

```
env HOME=$WORK/home
env XDG_CONFIG_HOME=$WORK/config
diskette init --key ABC
diskette team add claude --agent

# a token is made once, kept in the per-user database and replaced by --rotate
diskette mcp token claude
stdout '^dsk_[A-Z2-7]{26}$'
cp stdout first.txt
diskette mcp token claude
cmp stdout first.txt
exists $WORK/config/diskette/diskette.sqlite
diskette mcp token claude --rotate
stdout '^dsk_[A-Z2-7]{26}$'
! cmp stdout first.txt
diskette mcp token claude --json
stdout '^\{"handle":"claude","token":"dsk_[A-Z2-7]{26}"\}$'

# a token is for a handle on the team
! diskette mcp token claud
stderr 'hint: did you mean claude\?'
```

- [x] **Step 2: Run it, watch it fail.** `go -C /storage/development/lioneil/diskette test ./cmd/diskette -run TestScripts/mcp -count=1` fails at `diskette mcp token claude` with `expected 0 argument(s), got 2`.

- [x] **Step 3: Implement.** Append to `internal/api/api.go`:

```go
// Token is the bearer token that acts as Handle on diskette serve's MCP endpoint.
type Token struct {
	Handle string `json:"handle"`
	Token  string `json:"token"`
}
```

In `internal/cli/mcp.go`, add to the imports:

```go
	"fmt"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/userdb"
```

replace the end of `mcpCmd`:

```go
	c.Flags().StringVar(&as, "as", "", "the team handle the agent acts as")
	return c
}
```

with:

```go
	c.Flags().StringVar(&as, "as", "", "the team handle the agent acts as")
	c.AddCommand(a.mcpTokenCmd())
	return c
}

func (a *app) mcpTokenCmd() *cobra.Command {
	var rotate bool
	c := &cobra.Command{
		Use:   "token HANDLE",
		Short: "Print the bearer token an agent sends to diskette serve's MCP endpoint",
		Long:  "Prints the token that acts as HANDLE, which must be on the team, in this project, making one the first time. While diskette serve runs, an agent sends it as Authorization: Bearer TOKEN to /mcp. The token is kept in diskette.sqlite in your config folder, readable by you alone. --rotate replaces it, and the old one stops working.",
		Args:  args(1, "mcp token HANDLE [--rotate]"),
		RunE: func(_ *cobra.Command, argv []string) error {
			return a.with(func(s *domain.Service) error {
				if _, err := s.As(argv[0]); err != nil {
					return err
				}
				path, err := userdb.Path()
				if err != nil {
					return err
				}
				db, err := userdb.Open(path)
				if err != nil {
					return err
				}
				defer db.Close()
				token, err := db.Token(s.Config().Dir, argv[0], rotate)
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(api.Token{Handle: argv[0], Token: token})
				}
				fmt.Fprintln(a.stdout, token)
				return nil
			})
		},
	}
	c.Flags().BoolVar(&rotate, "rotate", false, "replace the token with a new one")
	return c
}
```

- [x] **Step 4: Run it, watch it pass.** `go -C /storage/development/lioneil/diskette test ./cmd/diskette ./internal/cli -count=1` passes.

- [x] **Step 5: Format and vet.** `gofmt -l cmd internal web/embed.go` prints nothing; `go -C /storage/development/lioneil/diskette vet ./...` exits 0.

- [x] **Step 6: Commit.** `git -C /storage/development/lioneil/diskette add internal/cli/mcp.go internal/api cmd/diskette/testdata/mcp.txtar`, then `git -C /storage/development/lioneil/diskette commit -m "feat(cli): mint MCP bearer tokens with diskette mcp token"`.

### Task 9: The `/mcp` endpoint under `diskette serve`

*Suggested model: opus.*

**Files:**
- Create: `internal/httpserver/mcp.go`, `internal/httpserver/mcp_test.go`
- Modify: `internal/httpserver/server.go:18-30, 41-53`, `internal/cli/mcp.go` (append), `internal/cli/serve.go:38, 61`

**Interfaces:**
- Consumes: `Server{mu sync.Mutex; svc *domain.Service; mux *http.ServeMux; ...}` and `New(svc *domain.Service, assets fs.FS) *Server` (`internal/httpserver/server.go:18-53`), `(*Server).noRoute(w, r)`, `writeError(w http.ResponseWriter, err error)`, `writeJSON(w http.ResponseWriter, status int, v any)`, `(*domain.Service).As(handle string) (*domain.Service, error)`, `mcpserver.New(svc *domain.Service, mu sync.Locker) *mcp.Server`, `mcp.NewStreamableHTTPHandler(getServer func(*http.Request) *mcp.Server, opts *mcp.StreamableHTTPOptions) *mcp.StreamableHTTPHandler`, `userdb.Path`, `userdb.Open`, `(*userdb.DB).Handle(project, token string) (string, bool, error)`, and in tests `open(t, assets fs.FS) (*domain.Service, *httpserver.Server)` (key ABC, Ada on the team in memory) and `get(h http.Handler, target string, header ...string) *httptest.ResponseRecorder` (`internal/httpserver/server_test.go:16-44`).
- Produces: `(*httpserver.Server).EnableMCP(tokens func(token string) (handle string, ok bool, err error))`; `/mcp` answering 404 without `EnableMCP`, 401 with code `unauthorized` and `WWW-Authenticate: Bearer` without a known token, and the MCP tools as the token's handle otherwise; `cli.tokenLookup(project string) func(string) (string, bool, error)`.

Reuse and confidence:
- `/mcp` goes through the same `ServeHTTP` guards as the API (`internal/httpserver/server.go:55-75`), and its servers take `&s.mu`, the mutex every other call to `svc` holds (`server.go:20-21`), so the board and the agents take turns on one service. Rejected: a second listener for MCP, which would need its own guards and a second service on the same index.
- Stateless mode calls `getServer` on every request (`mcp/streamable.go:349, 400`), so the token is checked per request and the server is picked from the request's context. Rejected: stateful sessions, where a session created with one token would keep serving after the token is rotated.
- The servers are kept per handle in `agents`, built on first use. Rejected: building one per request, which reflects the 13 input schemas again on every POST.
- `tokenLookup` opens the per-user database for each check, so a token minted or rotated while `serve` runs takes effect at once, and a board that no agent calls never creates the file. Rejected: opening it when `serve` starts, which would create it for every board.

- [x] **Step 1: Write the failing test.** Create `internal/httpserver/mcp_test.go`:

```go
package httpserver_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/lioneil/diskette/internal/config"
)

// bearer sends every request with a bearer token.
type bearer struct{ token string }

func (b bearer) RoundTrip(r *http.Request) (*http.Response, error) {
	r = r.Clone(r.Context())
	r.Header.Set("Authorization", "Bearer "+b.token)
	return http.DefaultTransport.RoundTrip(r)
}

func TestTheMCPEndpointActsAsTheTokensHandle(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if w := get(h, "/mcp"); w.Code != http.StatusNotFound || !strings.Contains(w.Body.String(), `"code":"not_found"`) {
		t.Errorf("without EnableMCP: %d %s", w.Code, w.Body)
	}
	svc.Config().Team = append(svc.Config().Team, config.Member{Handle: "claude", Name: "Claude", Kind: "agent"})
	h.EnableMCP(func(token string) (string, bool, error) { return "claude", token == "dsk_good", nil })
	srv := httptest.NewServer(h)
	defer srv.Close()
	dial := func(token string) (*mcp.ClientSession, error) {
		transport := &mcp.StreamableClientTransport{Endpoint: srv.URL + "/mcp", HTTPClient: &http.Client{Transport: bearer{token}}, DisableStandaloneSSE: true, MaxRetries: -1}
		return mcp.NewClient(&mcp.Implementation{Name: "test", Version: "1"}, nil).Connect(context.Background(), transport, nil)
	}
	if cs, err := dial("dsk_bad"); err == nil {
		cs.Close()
		t.Error("an unknown token connected")
	}
	cs, err := dial("dsk_good")
	if err != nil {
		t.Fatal(err)
	}
	defer cs.Close()
	res, err := cs.CallTool(context.Background(), &mcp.CallToolParams{Name: "ticket_create", Arguments: map[string]any{"title": "Cache the config"}})
	if err != nil || res.IsError {
		t.Fatalf("create: %+v %v", res, err)
	}
	if ticket, err := svc.Get("ABC-0001"); err != nil || ticket.Reporter != "claude" {
		t.Errorf("reporter: %+v %v", ticket, err)
	}
	for _, header := range [][]string{nil, {"Authorization", "Bearer dsk_bad"}, {"Authorization", "dsk_good"}} {
		r := httptest.NewRequest(http.MethodPost, "/mcp", strings.NewReader(`{"jsonrpc":"2.0","id":1,"method":"tools/list"}`))
		r.Host = "127.0.0.1:7700"
		if header != nil {
			r.Header.Set(header[0], header[1])
		}
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != http.StatusUnauthorized || w.Header().Get("WWW-Authenticate") != "Bearer" || !strings.Contains(w.Body.String(), `"code":"unauthorized"`) {
			t.Errorf("%v: %d %v %s", header, w.Code, w.Header(), w.Body)
		}
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go -C /storage/development/lioneil/diskette test ./internal/httpserver -run TestTheMCPEndpointActsAsTheTokensHandle -count=1` fails to compile: `h.EnableMCP undefined`.

- [x] **Step 3: Implement.** In `internal/httpserver/server.go`, add to the imports:

```go
	"github.com/modelcontextprotocol/go-sdk/mcp"
```

replace the end of the `Server` struct (lines 27-30):

```go
	// hosts holds the extra host names and addresses the guards accept, set once by AllowHosts before serving.
	hosts map[string]bool
}
```

with:

```go
	// hosts holds the extra host names and addresses the guards accept, set once by AllowHosts before serving.
	hosts map[string]bool
	// tokens finds the handle an MCP bearer token acts as, set once by EnableMCP before serving. agents holds the MCP
	// server built for each handle, guarded by mu, and mcpHandler serves them over streamable HTTP.
	tokens     func(token string) (string, bool, error)
	agents     map[string]*mcp.Server
	mcpHandler http.Handler
}
```

and in `New` (lines 41-53), replace:

```go
	s := &Server{svc: svc, assets: assets, mux: http.NewServeMux(), subs: map[chan api.Event]bool{}}
```

with:

```go
	s := &Server{svc: svc, assets: assets, mux: http.NewServeMux(), subs: map[chan api.Event]bool{}, agents: map[string]*mcp.Server{}}
	s.mcpHandler = mcp.NewStreamableHTTPHandler(agentFor, &mcp.StreamableHTTPOptions{Stateless: true, JSONResponse: true})
	s.mux.HandleFunc("/mcp", s.serveMCP)
```

Create `internal/httpserver/mcp.go`:

```go
package httpserver

import (
	"context"
	"net/http"
	"strings"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/mcpserver"
)

// agentKey carries, in a request's context, the MCP server acting as the request token's handle.
type agentKey struct{}

// EnableMCP serves the MCP tools at /mcp to a request whose bearer token tokens knows, acting as the handle tokens
// returns for it. Call it before serving; until then /mcp is not found.
func (s *Server) EnableMCP(tokens func(token string) (handle string, ok bool, err error)) {
	s.tokens = tokens
}

// agentFor is the MCP server serveMCP chose for the request.
func agentFor(r *http.Request) *mcp.Server {
	agent, _ := r.Context().Value(agentKey{}).(*mcp.Server)
	return agent
}

// serveMCP checks the bearer token and runs the request on the MCP server acting as the token's handle.
func (s *Server) serveMCP(w http.ResponseWriter, r *http.Request) {
	if s.tokens == nil {
		s.noRoute(w, r)
		return
	}
	handle, known := "", false
	if token, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer "); ok && token != "" {
		var err error
		if handle, known, err = s.tokens(token); err != nil {
			writeError(w, err)
			return
		}
	}
	if !known {
		w.Header().Set("WWW-Authenticate", "Bearer")
		writeJSON(w, http.StatusUnauthorized, api.ErrorEnvelope{Error: api.Error{Code: "unauthorized", Message: "the MCP endpoint needs a bearer token", Hint: "run diskette mcp token HANDLE and send it as Authorization: Bearer TOKEN"}})
		return
	}
	agent, err := s.agent(handle)
	if err != nil {
		writeError(w, err)
		return
	}
	s.mcpHandler.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), agentKey{}, agent)))
}

// agent returns the MCP server acting as handle, built on first use and shared by every request with a token for it.
// Its tools hold mu, as every other call to svc does.
func (s *Server) agent(handle string) (*mcp.Server, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if agent := s.agents[handle]; agent != nil {
		return agent, nil
	}
	acting, err := s.svc.As(handle)
	if err != nil {
		return nil, err
	}
	agent := mcpserver.New(acting, &s.mu)
	s.agents[handle] = agent
	return agent, nil
}
```

Append to `internal/cli/mcp.go`:

```go
// tokenLookup finds the handle an MCP bearer token acts as in project. It opens this user's database for each lookup,
// so a token minted or rotated while serve runs takes effect at once and a board no agent calls never creates it.
func tokenLookup(project string) func(string) (string, bool, error) {
	return func(token string) (string, bool, error) {
		path, err := userdb.Path()
		if err != nil {
			return "", false, err
		}
		db, err := userdb.Open(path)
		if err != nil {
			return "", false, err
		}
		defer db.Close()
		return db.Handle(project, token)
	}
}
```

In `internal/cli/serve.go`, replace the `Long` line (line 38):

```go
		Long:  "Serves the web board and its JSON API on 127.0.0.1 until interrupted. --port 0 takes a free port. The board has no login: --host 0.0.0.0, :: or a LAN address opens it to your network and prints a warning.",
```

with:

```go
		Long:  "Serves the web board and its JSON API on 127.0.0.1 until interrupted. --port 0 takes a free port. The board has no login: --host 0.0.0.0, :: or a LAN address opens it to your network and prints a warning. /mcp serves the MCP tools over HTTP to an agent that sends a token from diskette mcp token.",
```

and replace line 61:

```go
				srv := httpserver.New(s, assets)
```

with:

```go
				srv := httpserver.New(s, assets)
				srv.EnableMCP(tokenLookup(s.Config().Dir))
```

- [x] **Step 4: Run it, watch it pass.** `go -C /storage/development/lioneil/diskette test ./internal/httpserver ./internal/cli -count=1` passes, the serve tests included.

- [x] **Step 5: Run the whole suite.** `go -C /storage/development/lioneil/diskette test -count=1 ./...` passes.

- [x] **Step 6: Format and vet.** `gofmt -l cmd internal web/embed.go` prints nothing; `go -C /storage/development/lioneil/diskette vet ./...` exits 0.

- [x] **Step 7: Commit.** `git -C /storage/development/lioneil/diskette add internal/httpserver internal/cli`, then `git -C /storage/development/lioneil/diskette commit -m "feat(serve): serve the MCP tools at /mcp to a bearer token's handle"`.

### Testing

- [x] **Unit** · `internal/userdb/userdb_test.go`: `TestATokenActsAsOneHandleInOneProject` (one token per project and handle, reuse, rotation retires the old one, folder 700 and file 600).
- [x] **Feature** · `cmd/diskette/testdata/mcp.txtar`: the token's `dsk_` shape, reuse, the database file, `--rotate`, `--json` and the handle check; `internal/httpserver/mcp_test.go`: `TestTheMCPEndpointActsAsTheTokensHandle` (404 without `EnableMCP`, a client with the token creates a ticket as claude, an unknown token cannot connect, and no header, a bad token or a header without `Bearer ` get 401 with `unauthorized`).
- [x] **Verification** · Spec VP-3, VP-4 and VP-5: tick only after each "Verified when" holds (use the verification skill). Verified 2026-10-29 by driving the Manual below: the same `dsk_` token twice, `-rw-------` in `drwx------`, `claud` exiting 2, 401 `unauthorized` without a token, 403 for `Host: evil.test`, a token create with `reporter: claude` on disk and an `added` event on `/api/events` within the one-second refresh (standing in for the open board), the old token 401 after `--rotate`, a `claude -p` session over `--transport http` creating a ticket as `claude`, and `gofmt`, `vet` and `go test -count=1 ./...` clean. A ticket created in the first second after `serve` starts is absorbed into the first refresh's baseline and announces no event, so wait a moment after starting the board.

##### Manual *(covers VP-3, VP-4, VP-5)*

1. Build the binary: `go -C /storage/development/lioneil/diskette build -o /tmp/diskette-mcp/diskette ./cmd/diskette`.
2. Make the scratch project folder: `mkdir -p /tmp/diskette-mcp/shop`.
3. Make it a git repository: `git -C /tmp/diskette-mcp/shop init`.
4. In `/tmp/diskette-mcp/shop`, run `/tmp/diskette-mcp/diskette init --key SHOP --name Shop`.
5. In `/tmp/diskette-mcp/shop`, run `/tmp/diskette-mcp/diskette team add claude --agent --name Claude`.
6. In `/tmp/diskette-mcp/shop`, run `XDG_CONFIG_HOME=/tmp/diskette-mcp/config /tmp/diskette-mcp/diskette mcp token claude` twice. Expect the same `dsk_` token both times; call it TOKEN.
7. Run `ls -ld /tmp/diskette-mcp/config/diskette`. Expect `drwx------`.
8. Run `ls -l /tmp/diskette-mcp/config/diskette/diskette.sqlite`. Expect `-rw-------`.
9. In `/tmp/diskette-mcp/shop`, run `/tmp/diskette-mcp/diskette mcp token claud`. Expect `hint: did you mean claude?` and exit code 2.
10. In `/tmp/diskette-mcp/shop`, start the board in the background: `XDG_CONFIG_HOME=/tmp/diskette-mcp/config /tmp/diskette-mcp/diskette serve --port 7799`. Expect `serving Shop at http://127.0.0.1:7799`.
11. Open http://127.0.0.1:7799/board in a browser and leave it open.
12. Run `curl -s -i http://127.0.0.1:7799/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`. Expect `HTTP/1.1 401`, `Www-Authenticate: Bearer` and `"code":"unauthorized"`.
13. Run `curl -s -i http://127.0.0.1:7799/mcp -H 'Host: evil.test' -H 'Content-Type: application/json' -d '{}'`. Expect `HTTP/1.1 403` and `"code":"forbidden"`.
14. Run `curl -s http://127.0.0.1:7799/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -H 'MCP-Protocol-Version: 2025-06-18' -H 'Authorization: Bearer TOKEN' -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"ticket_create","arguments":{"title":"Served over HTTP"}}}'`, with TOKEN from step 6. Expect a JSON-RPC result whose text holds `"code":"SHOP-0001"` and `"reporter":"claude"`.
15. Look at the open board. Expect a `SHOP-0001` card titled "Served over HTTP" in Backlog within two seconds, without a reload.
16. Read `/tmp/diskette-mcp/shop/docs/dev/backlog/SHOP-0001/SHOP-0001-ticket-served-over-http.md`. Expect `reporter: claude`.
17. In `/tmp/diskette-mcp/shop`, run `XDG_CONFIG_HOME=/tmp/diskette-mcp/config /tmp/diskette-mcp/diskette mcp token claude --rotate`. Expect a different `dsk_` token.
18. Run `curl -s -i http://127.0.0.1:7799/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -H 'MCP-Protocol-Version: 2025-06-18' -H 'Authorization: Bearer TOKEN' -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"ticket_search","arguments":{}}}'`, with the old TOKEN from step 6. Expect `HTTP/1.1 401` and `"code":"unauthorized"`.
19. Run `gofmt -l cmd internal web/embed.go` from `/storage/development/lioneil/diskette`. Expect no output.
20. Run `go -C /storage/development/lioneil/diskette vet ./...`. Expect exit 0.
21. Run `go -C /storage/development/lioneil/diskette test -count=1 ./...`. Expect every package `ok`.
22. Cleanup: stop the board with Ctrl+C (or kill its process); then `rm -rf /tmp/diskette-mcp`.

## User Testing Guide

*Rehearsed 2026-10-29: driven end to end, 2 steps corrected (step 5's tool names carry Claude Code's `mcp__diskette__` prefix, step 14's `serving` is lowercase), then driven again from the top with every step passing.*
*Needs you: Setup step 3 (a Claude Code login on this machine) and Walkthrough step 15 (watching the board in a browser).*

### Setup

1. Built the binary from this branch: `go -C /storage/development/lioneil/diskette build -o /tmp/diskette-mcp/diskette ./cmd/diskette`.
2. Made a scratch project: `mkdir -p /tmp/diskette-mcp/shop`, `git -C /tmp/diskette-mcp/shop init`, then in `/tmp/diskette-mcp/shop` ran `/tmp/diskette-mcp/diskette init --key SHOP --name Shop` and `/tmp/diskette-mcp/diskette team add claude --agent --name Claude`.
3. Needs you: Claude Code installed as `claude` and logged in on this machine.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4)*

1. Open a terminal in the scratch project: `cd /tmp/diskette-mcp/shop`.
2. Run `/tmp/diskette-mcp/diskette mcp`, then `echo $?`. Expect `error: mcp needs --as HANDLE` and `2`.
3. Run `/tmp/diskette-mcp/diskette mcp --as claud`. Expect `hint: did you mean claude?`.
4. Register the server: `claude mcp add --scope local diskette -- /tmp/diskette-mcp/diskette mcp --as claude`.
5. Run `claude -p "Using the diskette MCP tools, list the names of every tool you have from that server, one per line." --allowedTools "mcp__diskette"`. Expect 13 tools, which Claude Code may print with the `mcp__diskette__` prefix: `doc_get`, `doc_write`, `sprint_add`, `sprint_current`, `sprint_remove`, `team_list`, `ticket_comment`, `ticket_create`, `ticket_get`, `ticket_link`, `ticket_move`, `ticket_search`, `ticket_update`, with no delete among them.
6. Run `claude -p "Using the diskette MCP tools: create a ticket titled 'Cache the config', add the comment 'On it.' to it, raise its priority to High, then move it to in-progress. Reply with its code only." --allowedTools "mcp__diskette"`. Expect `SHOP-0001`.
7. Run `cat docs/dev/in-progress/SHOP-0001/SHOP-0001-ticket-cache-the-config.md`. Expect `reporter: claude` and `priority: High`.
8. Run `cat docs/dev/in-progress/SHOP-0001/comments/*.md`. Expect `author: claude` and `On it.`.
9. Run `/tmp/diskette-mcp/diskette show SHOP-0001 --json` and note the `hash`.
10. Run `claude -p "Call the diskette ticket_update tool once, on SHOP-0001, with expected_hash set to the string stale and title set to Overwritten. Reply with the exact JSON text it returned and nothing else." --allowedTools "mcp__diskette"`. Expect `{"error":{"code":"conflict","message":"SHOP-0001 changed since it was read","hint":"its current hash is <the hash from step 9>"}}`; `/tmp/diskette-mcp/diskette show SHOP-0001` still shows the title `Cache the config`.
11. Run `claude -p "Call the diskette ticket_get tool once, for SHOP-9999. Reply with the exact JSON text it returned and nothing else." --allowedTools "mcp__diskette"`. Expect `{"error":{"code":"not_found","message":"no ticket SHOP-9999","hint":"run diskette list --all to see every code"}}`.
12. Mint a token: `XDG_CONFIG_HOME=/tmp/diskette-mcp/config /tmp/diskette-mcp/diskette mcp token claude`, and again. Expect the same `dsk_` token twice. Keep it as TOKEN: `TOKEN=<the token>`.
13. Run `ls -l /tmp/diskette-mcp/config/diskette/diskette.sqlite`. Expect `-rw-------`.
14. In a second terminal in `/tmp/diskette-mcp/shop`, run `XDG_CONFIG_HOME=/tmp/diskette-mcp/config /tmp/diskette-mcp/diskette serve --port 7799`. Expect `serving Shop at http://127.0.0.1:7799`, then wait a couple of seconds before the next step.
15. Open http://127.0.0.1:7799/board in a browser and keep it in view.
16. Back in the first terminal, run `curl -s -i http://127.0.0.1:7799/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`. Expect `401` and `"code":"unauthorized"`.
17. Run `curl -s http://127.0.0.1:7799/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -H 'MCP-Protocol-Version: 2025-06-18' -H "Authorization: Bearer $TOKEN" -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"ticket_create","arguments":{"title":"Served over HTTP"}}}'`. Expect a result holding `"code":"SHOP-0002"` and `"reporter":"claude"`, and the `SHOP-0002` card on the open board within two seconds.
18. Register the HTTP endpoint with Claude Code: `claude mcp add --scope local --transport http diskette-http http://127.0.0.1:7799/mcp --header "Authorization: Bearer $TOKEN"`.
19. Run `claude -p "Using the diskette-http MCP tools, create a ticket titled 'Asked over HTTP'. Reply with its code only." --allowedTools "mcp__diskette-http"`. Expect `SHOP-0003`, its card on the board, and `reporter: claude` in `docs/dev/backlog/SHOP-0003/SHOP-0003-ticket-asked-over-http.md`.
20. Rotate the token: `XDG_CONFIG_HOME=/tmp/diskette-mcp/config /tmp/diskette-mcp/diskette mcp token claude --rotate`. Expect a new token.
21. Run `curl -s -i http://127.0.0.1:7799/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -H 'MCP-Protocol-Version: 2025-06-18' -H "Authorization: Bearer $TOKEN" -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"ticket_search","arguments":{}}}'`, where `$TOKEN` still holds the old token from step 12. Expect `401` and `"code":"unauthorized"`.

### Cleanup

1. Stop the board with Ctrl+C in the second terminal.
2. In `/tmp/diskette-mcp/shop`, run `claude mcp remove --scope local diskette` and `claude mcp remove --scope local diskette-http`.
3. Run `rm -rf /tmp/diskette-mcp`.
