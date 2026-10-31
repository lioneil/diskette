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

func TestTheFirstRefreshAnnouncesNothing(t *testing.T) {
	*httpserver.PingInterval = 50 * time.Millisecond
	t.Cleanup(func() { *httpserver.PingInterval = 15 * time.Second })
	svc, h := open(t, fstest.MapFS{})
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config"}); err != nil {
		t.Fatal(err)
	}
	ts := httptest.NewServer(h)
	defer ts.Close()

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Get(ts.URL + "/api/v1/events")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	lines := make(chan string, 16)
	go func() {
		stream := bufio.NewReader(resp.Body)
		for {
			line, err := stream.ReadString('\n')
			if err != nil {
				close(lines)
				return
			}
			lines <- strings.TrimSuffix(line, "\n")
		}
	}()

	// The first refresh sees the project's tickets for the first time and says nothing about them.
	meta, err := client.Get(ts.URL + "/api/v1/tickets")
	if err != nil {
		t.Fatal(err)
	}
	meta.Body.Close()
	deadline := time.After(400 * time.Millisecond)
	for quiet := false; !quiet; {
		select {
		case line := <-lines:
			if strings.HasPrefix(line, "data:") {
				t.Fatalf("announced on the first refresh: %s", line)
			}
		case <-deadline:
			quiet = true
		}
	}
}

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
	read("/api/v1/meta")
	resp, err := client.Get(ts.URL + "/api/v1/events")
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
	read("/api/v1/tickets")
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

func TestEventsAnnounceSprintFileChanges(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	ts := httptest.NewServer(h)
	defer ts.Close()

	client := &http.Client{Timeout: 3 * time.Second}
	read := func(target string) {
		t.Helper()
		resp, err := client.Get(ts.URL + target)
		if err != nil {
			t.Fatal(err)
		}
		resp.Body.Close()
	}
	read("/api/v1/meta")
	resp, err := client.Get(ts.URL + "/api/v1/events")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	stream := bufio.NewReader(resp.Body)
	next := func() string {
		t.Helper()
		for {
			line, err := stream.ReadString('\n')
			if err != nil {
				t.Fatalf("stream: %v", err)
			}
			line = strings.TrimSuffix(line, "\n")
			if line != "" && line != ": ping" {
				return line
			}
		}
	}
	if line := next(); line != "retry: 2000" {
		t.Fatalf("first line %q", line)
	}

	dir := filepath.Join(svc.Config().TicketsDir(), "sprints")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(dir, "SPRINT-0001-board-editing.md")
	write := func(state string, mtime time.Time) {
		t.Helper()
		if err := os.WriteFile(path, []byte("---\nname: Board editing\nstate: "+state+"\n---\n"), 0o644); err != nil {
			t.Fatal(err)
		}
		if err := os.Chtimes(path, mtime, mtime); err != nil {
			t.Fatal(err)
		}
	}

	write("planned", time.Now())
	read("/api/v1/tickets")
	if line := next(); line != `data: {"kind":"added","code":"SPRINT-0001","hash":""}` {
		t.Errorf("added: %s", line)
	}
	write("active", time.Now().Add(time.Minute))
	read("/api/v1/tickets")
	if line := next(); line != `data: {"kind":"updated","code":"SPRINT-0001","hash":""}` {
		t.Errorf("updated: %s", line)
	}
	if err := os.Remove(path); err != nil {
		t.Fatal(err)
	}
	read("/api/v1/tickets")
	if line := next(); line != `data: {"kind":"removed","code":"SPRINT-0001","hash":""}` {
		t.Errorf("removed: %s", line)
	}
}
