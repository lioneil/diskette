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
