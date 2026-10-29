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
