package mcpserver_test

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"slices"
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
	return connectKeys(t)
}

// connectKeys is connect with the project's keys set to keys, or its one key when none are given.
func connectKeys(t *testing.T, keys ...string) (*domain.Service, *mcp.ClientSession) {
	t.Helper()
	return connectIn(t, t.TempDir(), "", keys...)
}

// connectIn is connectKeys for a project made in dir, with sequence.remote set to remote when that is not empty.
func connectIn(t *testing.T, dir, remote string, keys ...string) (*domain.Service, *mcp.ClientSession) {
	t.Helper()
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
	cfg.Project.Keys = keys
	cfg.Sequence.Remote = remote
	svc, err := domain.Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	svc.GitEmail = func() string { return "" }
	svc.GitName = func() string { return "" }
	svc.MachineUser = func() (string, string) { return "", "" }
	t.Cleanup(func() { svc.Close() })
	agent, err := svc.As("claude")
	if err != nil {
		t.Fatal(err)
	}
	serverSide, clientSide := mcp.NewInMemoryTransports()
	ctx := context.Background()
	if _, err := mcpserver.New(agent, &sync.Mutex{}, "test", true).Connect(ctx, serverSide, nil); err != nil {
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
	wiki := svc.Config().WikiDir()
	if err := os.MkdirAll(wiki, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(wiki, "home.md"), []byte("# Home <wiki> & more\n"), 0o644); err != nil {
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
		{"ticket_search", map[string]any{"query": "sprint=none"}, false, []string{"list", "sprint=none"}},
		{"ticket_search", map[string]any{"query": "bogus=1"}, true, []string{"list", "bogus=1"}},
		{"ticket_get", map[string]any{"code": "ABC-0001"}, false, []string{"show", "ABC-0001"}},
		{"ticket_get", map[string]any{"code": "ABC-0099"}, true, []string{"show", "ABC-0099"}},
		{"ticket_get", map[string]any{"code": "ABC-0001", "history": true}, false, []string{"show", "ABC-0001", "--history"}},
		{"sprint_current", map[string]any{}, false, []string{"sprint", "show", "current"}},
		{"sprint_list", map[string]any{}, false, []string{"sprint", "list"}},
		{"sprint_get", map[string]any{"sprint": "current"}, false, []string{"sprint", "show", "current"}},
		{"sprint_get", map[string]any{"sprint": "SPRINT-0099"}, true, []string{"sprint", "show", "SPRINT-0099"}},
		{"team_list", map[string]any{}, false, []string{"team", "list"}},
		{"wiki_list", map[string]any{}, false, []string{"wiki", "list"}},
		{"wiki_get", map[string]any{"page": "home"}, false, []string{"wiki", "show", "home"}},
		{"wiki_get", map[string]any{"page": "hom"}, true, []string{"wiki", "show", "hom"}},
		{"wiki_get", map[string]any{"page": "../config"}, true, []string{"wiki", "show", "../config"}},
	} {
		got, isError := call(t, cs, c.tool, c.args)
		if want := printed(t, c.cli...); isError != c.isError || !reflect.DeepEqual(got, want) {
			t.Errorf("%s %v: error %v\nmcp %v\ncli %v", c.tool, c.args, isError, got, want)
		}
	}
	if none, isError := call(t, cs, "ticket_search", map[string]any{"query": "sprint=none"}); isError || len(none.([]any)) != 1 || none.([]any)[0].(map[string]any)["code"] != "ABC-0002" {
		t.Errorf("sprint=none: %v", none)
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

func TestTicketCreateTakesAKeyOfTheProject(t *testing.T) {
	_, cs := connectKeys(t, "ABC", "DEF")
	for _, c := range []struct {
		args map[string]any
		code string
	}{
		{map[string]any{"title": "Second", "key": "DEF"}, "DEF-0001"},
		{map[string]any{"title": "Default"}, "ABC-0001"},
	} {
		created, isError := call(t, cs, "ticket_create", c.args)
		if m, _ := created.(map[string]any); isError || m["code"] != c.code {
			t.Errorf("%v: %v", c.args, created)
		}
	}
	got, isError := call(t, cs, "ticket_create", map[string]any{"title": "Stray", "key": "XYZ"})
	if !isError || errorCode(got) != "validation" || !strings.Contains(fmt.Sprint(got), "XYZ is not a key of this project") {
		t.Errorf("unknown key: %v", got)
	}
}

// TestCreateReturnsTheWarning checks that a ticket whose code is not reserved on the remote reaches the agent with its
// warning. The project is in a git repository whose sequence.remote is nowhere, which the repository does not have.
func TestCreateReturnsTheWarning(t *testing.T) {
	dir := t.TempDir()
	cmd := exec.Command("git", "init", "-q")
	cmd.Dir = dir
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("git init: %v\n%s", err, out)
	}
	_, cs := connectIn(t, dir, "nowhere")
	created, isError := call(t, cs, "ticket_create", map[string]any{"title": "First"})
	m, _ := created.(map[string]any)
	if warning, _ := m["warning"].(string); isError || m["code"] != "ABC-0001" || !strings.Contains(warning, "is not reserved on nowhere") {
		t.Errorf("ticket_create: %v", created)
	}
}

func TestTheToolsAreTheseAndNoneDeletesATicket(t *testing.T) {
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
	want := []string{"comment_delete", "comment_edit", "doc_get", "doc_write", "settings_update", "sprint_add", "sprint_complete", "sprint_current", "sprint_edit", "sprint_get", "sprint_list", "sprint_new", "sprint_remove", "sprint_start", "team_list", "ticket_attach", "ticket_comment", "ticket_create", "ticket_get", "ticket_link", "ticket_move", "ticket_search", "ticket_update", "wiki_backlinks", "wiki_get", "wiki_list", "wiki_rename", "wiki_resolve", "wiki_write"}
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
	if got, isError := call(t, cs, "ticket_update", map[string]any{"code": "ABC-0001", "title": "Overwrite"}); !isError || errorCode(got) != "validation" {
		t.Errorf("no hash key: %v", got)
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

func TestTicketUpdatePositionPlacesATicket(t *testing.T) {
	_, cs := connect(t)
	var third map[string]any
	for _, title := range []string{"A", "B", "C"} {
		created, isError := call(t, cs, "ticket_create", map[string]any{"title": title})
		if isError {
			t.Fatalf("create: %v", created)
		}
		third = created.(map[string]any)
	}
	hash := third["hash"].(string)
	if got, isError := call(t, cs, "ticket_update", map[string]any{"code": "ABC-0003", "expected_hash": hash, "position": -1}); !isError || errorCode(got) != "validation" {
		t.Errorf("negative: %v", got)
	}
	if got, isError := call(t, cs, "ticket_update", map[string]any{"code": "ABC-0003", "expected_hash": hash, "position": 0}); isError {
		t.Fatalf("place: %v", got)
	}
	found, isError := call(t, cs, "ticket_search", map[string]any{"query": "sprint=none"})
	list, _ := found.([]any)
	if isError || len(list) != 3 || list[0].(map[string]any)["code"] != "ABC-0003" {
		t.Errorf("search: %v", found)
	}
}

func TestTicketMovePlacesATicketAmongTheColumn(t *testing.T) {
	_, cs := connect(t)
	for _, title := range []string{"A", "B", "C"} {
		if created, isError := call(t, cs, "ticket_create", map[string]any{"title": title, "column": "todo"}); isError {
			t.Fatalf("create: %v", created)
		}
	}
	if got, isError := call(t, cs, "ticket_move", map[string]any{"code": "ABC-0003", "column": "todo", "position": 0}); isError {
		t.Fatalf("move: %v", got)
	}
	found, isError := call(t, cs, "ticket_search", map[string]any{"query": "column=todo"})
	list, _ := found.([]any)
	if isError || len(list) != 3 || list[0].(map[string]any)["code"] != "ABC-0003" {
		t.Errorf("search: %v", found)
	}
}

func TestTicketMoveRefusesAnEpicWithTickets(t *testing.T) {
	_, cs := connect(t)
	if got, isError := call(t, cs, "ticket_create", map[string]any{"title": "Checkout", "type": "epic"}); isError {
		t.Fatalf("epic: %v", got)
	}
	if got, isError := call(t, cs, "ticket_create", map[string]any{"title": "Card form", "parent": "ABC-0001"}); isError {
		t.Fatalf("child: %v", got)
	}
	got, isError := call(t, cs, "ticket_move", map[string]any{"code": "ABC-0001", "column": "todo"})
	if !isError || !strings.Contains(fmt.Sprint(got), "ABC-0001 follows its tickets") {
		t.Errorf("got %v (error %v)", got, isError)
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
	if got, isError := call(t, cs, "doc_write", map[string]any{"code": "ABC-0001", "kind": "plan", "content": "# Plan", "expected_hash": hash}); !isError || errorCode(got) != "conflict" {
		t.Errorf("hash for a missing document: %v", got)
	}
}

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

func TestCreateStartsInTheColumnItNames(t *testing.T) {
	_, cs := connect(t)
	got, isError := call(t, cs, "ticket_create", map[string]any{"title": "Fix the parser", "column": "todo"})
	if m, _ := got.(map[string]any); isError || m["column"] != "todo" || m["path"] != "docs/dev/todo/ABC-0001/ABC-0001-ticket-fix-the-parser.md" {
		t.Errorf("create in todo: %v", got)
	}
	if got, isError := call(t, cs, "ticket_create", map[string]any{"title": "Lost", "column": "doing"}); !isError || errorCode(got) != "validation" {
		t.Errorf("unknown column: %v", got)
	}
}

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
		"a blank hash":      {"sprint": "SPRINT-0001", "expected_hash": "", "name": "Overwrite"},
		"no hash":           {"sprint": "SPRINT-0001", "name": "Overwrite"},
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

func TestSettingsUpdateTurnsSprintsOff(t *testing.T) {
	svc, cs := connect(t)
	got, isError := call(t, cs, "settings_update", map[string]any{"sprints": false})
	if m, _ := got.(map[string]any); isError || m["sprints"] != false {
		t.Fatalf("settings_update: %v", got)
	}
	if on, err := config.ReadSprints(svc.Config().Dir); err != nil || on {
		t.Fatalf("ReadSprints = %v, %v", on, err)
	}
	got, isError = call(t, cs, "settings_update", map[string]any{})
	if m, _ := got.(map[string]any); isError || m["sprints"] != false {
		t.Fatalf("settings_update with no fields: %v", got)
	}
}

func TestTheInstructionsSayWhereSprintEditGetsItsHash(t *testing.T) {
	_, cs := connect(t)
	got := cs.InitializeResult().Instructions
	if !strings.Contains(got, "sprint_edit") || !strings.Contains(got, "sprint_get") {
		t.Errorf("instructions %q", got)
	}
}

func TestTicketUpdateClearsThePoints(t *testing.T) {
	_, cs := connect(t)
	created, isError := call(t, cs, "ticket_create", map[string]any{"title": "Cache the config", "points": 5})
	if isError || created.(map[string]any)["points"] != float64(5) {
		t.Fatalf("create: %v", created)
	}
	hash := created.(map[string]any)["hash"].(string)
	got, isError := call(t, cs, "ticket_update", map[string]any{"code": "ABC-0001", "expected_hash": hash, "clear_points": true})
	cleared, _ := got.(map[string]any)
	if _, has := cleared["points"]; isError || cleared == nil || has {
		t.Errorf("clear: %v", got)
	}
}

func TestSprintAddRefusesAnEpic(t *testing.T) {
	svc, cs := connect(t)
	epic, err := svc.Create(domain.NewTicket{Title: "Checkout", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	sprint, err := svc.NewSprint(domain.SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	got, isError := call(t, cs, "sprint_add", map[string]any{"sprint": sprint.Code, "codes": []string{epic.Code}})
	e, _ := got.(map[string]any)["error"].(map[string]any)
	if !isError || e["message"] != epic.Code+" is an epic" || e["hint"] != "put its tickets in the sprint instead" {
		t.Errorf("sprint_add an epic: %v", got)
	}
}
