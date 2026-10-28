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
	if _, err := s.Create(NewTicket{Title: "Child", Parent: "ABC-0099"}); fail.As(err).Kind != fail.Validation || fail.As(err).Message != "parent ABC-0099 does not exist" {
		t.Errorf("a missing parent: %v", err)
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
	before := read(t, s, ticket.Path)
	if _, err := s.Update(ticket.Code, Edit{Title: &title, ExpectedHash: "stale"}); fail.As(err).Kind != fail.Conflict {
		t.Errorf("got %v", err)
	}
	if after := read(t, s, ticket.Path); after != before {
		t.Errorf("a refused edit changed the file")
	}
	priority := "Hihg"
	if _, err := s.Update(ticket.Code, Edit{Priority: &priority, ExpectedHash: "stale"}); fail.As(err).Kind != fail.Conflict {
		t.Errorf("stale hash with an invalid priority: got %v", err)
	}
	if _, err := s.Update(ticket.Code, Edit{Title: &title, ExpectedHash: ticket.Hash}); err != nil {
		t.Errorf("current hash: %v", err)
	}
}
