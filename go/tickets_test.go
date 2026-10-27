package main

import (
	"bytes"
	"context"
	"database/sql"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

func fixture(t *testing.T) string {
	root := t.TempDir()
	tickets := map[string]string{
		"todo/ABC-0001/ABC-0001-ticket-cache-the-config.md": "---\ntitle: Cache the config\npriority: High\n---\n\nBody.\n",
		"done/ABC-0002/ABC-0002-ticket-ship-it.md":          "---\ntitle: Ship it\n---\n\nBody.\n",
	}
	for name, body := range tickets {
		path := filepath.Join(root, "docs", "dev", filepath.FromSlash(name))
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte(body), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	return root
}

func TestListPrintsTheTicketsAndIndexesThem(t *testing.T) {
	root := fixture(t)
	var out bytes.Buffer

	if err := list(&out, root); err != nil {
		t.Fatal(err)
	}

	lines := strings.Split(strings.TrimSpace(out.String()), "\n")
	want := [][]string{{"ID", "P", "STATUS", "TITLE"}, {"ABC-0001", "2", "todo", "Cache", "the", "config"}, {"ABC-0002", "3", "done", "Ship", "it"}}
	if len(lines) != len(want) {
		t.Fatalf("got %d lines:\n%s", len(lines), out.String())
	}
	for i, fields := range want {
		if got := strings.Fields(lines[i]); strings.Join(got, " ") != strings.Join(fields, " ") {
			t.Errorf("line %d: got %q, want %q", i, got, fields)
		}
	}

	db, err := sql.Open("sqlite", filepath.Join(root, ".diskette", "state.sqlite"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	var title string
	if err := db.QueryRow("SELECT title FROM tickets WHERE code = 'ABC-0001'").Scan(&title); err != nil {
		t.Fatal(err)
	}
	if title != "Cache the config" {
		t.Errorf("indexed title %q", title)
	}
}

func TestTicketSearchFiltersByStatus(t *testing.T) {
	root := fixture(t)
	ctx := context.Background()
	serverTransport, clientTransport := mcp.NewInMemoryTransports()
	if _, err := newServer(root).Connect(ctx, serverTransport, nil); err != nil {
		t.Fatal(err)
	}
	session, err := mcp.NewClient(&mcp.Implementation{Name: "test", Version: "0"}, nil).Connect(ctx, clientTransport, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer session.Close()

	result, err := session.CallTool(ctx, &mcp.CallToolParams{Name: "ticket_search", Arguments: map[string]any{"status": "todo"}})
	if err != nil {
		t.Fatal(err)
	}

	text := result.Content[0].(*mcp.TextContent).Text
	if !strings.Contains(text, "Cache the config") || strings.Contains(text, "Ship it") {
		t.Errorf("unexpected result: %s", text)
	}
}

func TestScanReadsFrontmatterWithWindowsLineEndings(t *testing.T) {
	root := t.TempDir()
	path := filepath.Join(root, "docs", "dev", "todo", "ABC-0003", "ABC-0003-ticket-crlf.md")
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte("---\r\ntitle: Cache the config\r\npriority: High\r\n---\r\n\r\nBody.\r\n"), 0o644); err != nil {
		t.Fatal(err)
	}

	tickets, err := Scan(root)
	if err != nil {
		t.Fatal(err)
	}

	if len(tickets) != 1 || tickets[0].Title != "Cache the config" || tickets[0].Priority != 2 {
		t.Errorf("got %+v", tickets)
	}
}
