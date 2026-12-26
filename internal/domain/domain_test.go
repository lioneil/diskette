package domain

import (
	"encoding/json"
	"maps"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/lock"
	"github.com/lioneil/diskette/internal/store"
)

func setup(t *testing.T) *Service {
	t.Helper()
	cfg, err := config.Init(t.TempDir(), "ABC", "")
	if err != nil {
		t.Fatal(err)
	}
	cfg.Team = []config.Member{{Handle: "ada", Name: "Ada Lovelace"}}
	s, err := Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	s.Now = func() time.Time { return time.Date(2026, 10, 27, 14, 2, 0, 0, time.FixedZone("", 8*3600)) }
	s.GitEmail = func() string { return "" }
	s.GitName = func() string { return "" }
	s.MachineUser = func() (string, string) { return "", "" }
	t.Cleanup(func() { s.Close() })
	return s
}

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

func TestMeComesFromLocalThenTheGitEmail(t *testing.T) {
	s := setup(t)
	s.cfg.Team = append(s.cfg.Team, config.Member{Handle: "bob", Name: "Bob", Email: "Bob@Example.com"})
	if _, err := s.Me(); fail.As(err).Message != "no handle for this clone" || fail.As(err).Hint != "run diskette whoami HANDLE" {
		t.Fatalf("nobody: %v", err)
	}
	s.GitEmail = func() string { return "bob@example.com" }
	if me, err := s.Me(); err != nil || me.Handle != "bob" || me.Source != "team" {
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

func TestMeMatchesTheGitNameOnTheTeam(t *testing.T) {
	s := setup(t)
	s.GitName = func() string { return "ada lovelace" }
	if me, err := s.Me(); err != nil || me.Handle != "ada" || me.Source != "team" {
		t.Fatalf("by name: %+v %v", me, err)
	}
	s.cfg.Team = append(s.cfg.Team, config.Member{Handle: "bob", Name: "Ada Lovelace", Email: "bob@example.com"})
	s.GitName = func() string { return "Ada Lovelace" }
	s.GitEmail = func() string { return "bob@example.com" }
	if me, err := s.Me(); err != nil || me.Handle != "bob" {
		t.Errorf("email before name: %+v %v", me, err)
	}
}

func TestMeMakesAnIdentityFromGitThenTheMachine(t *testing.T) {
	s := setup(t)
	check := func(step, handle, name, source string) {
		t.Helper()
		me, err := s.Me()
		if err != nil || me.Handle != handle || me.Name != name || me.Source != source {
			t.Fatalf("%s: %+v %v", step, me, err)
		}
	}
	git := func(email, name string) {
		s.GitEmail = func() string { return email }
		s.GitName = func() string { return name }
	}
	machine := func(login, name string) { s.MachineUser = func() (string, string) { return login, name } }

	git("J.O'Brien+dsk@Example.org", "Jo O'Brien")
	check("git", "j-o-brien-dsk", "Jo O'Brien", "git")

	ticket, err := s.Create(NewTicket{Title: "A"})
	if err != nil || ticket.Reporter != "j-o-brien-dsk" {
		t.Fatalf("reporter: %+v %v", ticket, err)
	}
	comment, err := s.Comment(ticket.Code, NewComment{Text: "hi"})
	if err != nil || comment.Author != "j-o-brien-dsk" {
		t.Fatalf("author: %+v %v", comment, err)
	}
	if len(s.cfg.Team) != 1 {
		t.Errorf("team grew: %+v", s.cfg.Team)
	}
	if _, err := os.Stat(filepath.Join(s.cfg.Dir, config.LocalFile)); !os.IsNotExist(err) {
		t.Errorf("local.yml was written: %v", err)
	}

	git("..@example.org", "Grace Hopper")
	check("name fallback", "grace-hopper", "Grace Hopper", "git")
	git("grace@example.org", "")
	check("no name", "grace", "grace", "git")
	git("", "")
	machine("lioneil", "John Lioneil")
	check("machine", "lioneil", "John Lioneil", "machine")
	machine("Ada.L", "")
	check("machine no name", "ada-l", "ada-l", "machine")
	machine("", "")
	if _, err := s.Me(); fail.As(err).Message != "no handle for this clone" || fail.As(err).Hint != "run diskette whoami HANDLE" {
		t.Fatalf("nobody: %v", err)
	}
	if _, err := s.SetMe("ada"); err != nil {
		t.Fatal(err)
	}
	s.cfg.Team = nil
	if _, err := s.Me(); fail.As(err).Message != "ada is not on the team" {
		t.Errorf("set off the team: %v", err)
	}
}

func TestMeMadeHandleOnTheTeamIsThatMember(t *testing.T) {
	s := setup(t)
	s.GitEmail = func() string { return "ada@other.example" }
	s.GitName = func() string { return "Someone Else" }
	if me, err := s.Me(); err != nil || me.Handle != "ada" || me.Name != "Ada Lovelace" || me.Source != "git" {
		t.Fatalf("git: %+v %v", me, err)
	}
	s.GitEmail = func() string { return "" }
	s.GitName = func() string { return "" }
	s.MachineUser = func() (string, string) { return "Ada", "" }
	if me, err := s.Me(); err != nil || me.Handle != "ada" || me.Name != "Ada Lovelace" || me.Source != "machine" {
		t.Fatalf("machine: %+v %v", me, err)
	}
}

func TestAnEmptyTeamPointsAtTeamAdd(t *testing.T) {
	s := setup(t)
	s.cfg.Team = nil
	if _, err := s.Create(NewTicket{Title: "A", Assignee: "ada"}); fail.As(err).Hint != "run diskette team add HANDLE" {
		t.Errorf("assignee: %v", err)
	}
	if _, err := s.SetMe("ada"); fail.As(err).Hint != "run diskette team add HANDLE" {
		t.Errorf("whoami: %v", err)
	}
	if _, err := s.Me(); fail.As(err).Hint != "run diskette team add HANDLE" {
		t.Errorf("me: %v", err)
	}
	if _, err := s.Create(NewTicket{Title: "A"}); err != nil {
		t.Errorf("create: %v", err)
	}
	if _, err := s.List(index.Query{}); err != nil {
		t.Errorf("list: %v", err)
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
	if !strings.Contains(read(t, s, ".diskette/team.yml"), "handle: claude") {
		t.Error("team.yml has no claude")
	}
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
	for _, want := range []string{"title: Cache the config\n", "type: feature\n", "priority: High\n", "assignee: ada\n", "labels: [perf]\n", "points: 3\n", "created: 2026-10-27T14:02:00+08:00\n", "### Goal"} {
		if !strings.Contains(file, want) {
			t.Errorf("missing %q in:\n%s", want, file)
		}
	}
	second, err := s.Create(NewTicket{Title: "Fix the parser", Type: "bug"})
	if err != nil || second.Code != "ABC-0002" || !strings.Contains(read(t, s, second.Path), "### Steps to reproduce") {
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

func TestEmptyLabelsAreDropped(t *testing.T) {
	s := setup(t)
	ticket, err := s.Create(NewTicket{Title: "Cache the config", Labels: []string{"", "perf"}})
	if err != nil {
		t.Fatal(err)
	}
	if file := read(t, s, ticket.Path); !strings.Contains(file, "labels: [perf]\n") {
		t.Errorf("labels not filtered:\n%s", file)
	}
	bare, err := s.Create(NewTicket{Title: "No labels", Labels: []string{""}})
	if err != nil {
		t.Fatal(err)
	}
	if file := read(t, s, bare.Path); strings.Contains(file, "labels:") {
		t.Errorf("empty label written:\n%s", file)
	}
	labels := []string{"", "cache", ""}
	updated, err := s.Update(ticket.Code, Edit{Labels: &labels})
	if err != nil || len(updated.Labels) != 1 || updated.Labels[0] != "cache" {
		t.Errorf("update: %+v %v", updated.Labels, err)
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

func TestMoveKeepsTheRankAcrossColumns(t *testing.T) {
	s := setup(t)
	placeTickets(t, s, placed{"backlog", 2048})
	moved, err := s.Move("ABC-0001", "todo", nil)
	if err != nil {
		t.Fatal(err)
	}
	if moved.Rank == nil || *moved.Rank != 2048 || !strings.Contains(read(t, s, moved.Path), "rank: 2048") {
		t.Errorf("rank after a column move: %v", moved.Rank)
	}
}

func TestMovingAPartlyReadTicketLeavesItInPlace(t *testing.T) {
	s := setup(t)
	ticket, err := s.Create(NewTicket{Title: "Fix the parser"})
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(s.Config().Dir, filepath.FromSlash(ticket.Path))
	broken := "---\ntitle: Fix: the parser\nnotes: [unclosed\n  - item\n---\n\nBody.\n"
	if err := os.WriteFile(path, []byte(broken), 0o644); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Move(ticket.Code, "todo", nil); fail.As(err).Kind != fail.Validation {
		t.Fatalf("move: %v", err)
	}
	if data, err := os.ReadFile(path); err != nil || string(data) != broken {
		t.Errorf("file changed or moved: %v\n%s", err, data)
	}
}

// snapshot maps every file under the tickets directory to its bytes.
func snapshot(t *testing.T, s *Service) map[string]string {
	t.Helper()
	files := map[string]string{}
	err := filepath.WalkDir(s.Config().TicketsDir(), func(path string, d os.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		data, err := os.ReadFile(path)
		files[path] = string(data)
		return err
	})
	if err != nil {
		t.Fatal(err)
	}
	return files
}

// changed lists the paths whose bytes differ, or that exist on only one side.
func changed(before, after map[string]string) []string {
	var out []string
	for p, b := range before {
		if a, ok := after[p]; !ok || a != b {
			out = append(out, filepath.Base(p))
		}
	}
	for p := range after {
		if _, ok := before[p]; !ok {
			out = append(out, "new:"+filepath.Base(p))
		}
	}
	slices.Sort(out)
	return out
}

// laneWithAPartlyReadMiddle builds todo = A (rank 1024), B (partly read, so it has no readable rank), C (rank 3072) plus D in backlog with rank 2048.
func laneWithAPartlyReadMiddle(t *testing.T) *Service {
	t.Helper()
	s := setup(t)
	for _, title := range []string{"A", "B", "C", "D"} {
		if _, err := s.Create(NewTicket{Title: title}); err != nil {
			t.Fatal(err)
		}
	}
	for i, code := range []string{"ABC-0001", "ABC-0002", "ABC-0003"} {
		if _, err := s.Move(code, "todo", &i); err != nil {
			t.Fatal(err)
		}
	}
	writeRank(t, s, "ABC-0001", 1024)
	writeRank(t, s, "ABC-0003", 3072)
	writeRank(t, s, "ABC-0004", 2048)
	b, err := s.Get("ABC-0002")
	if err != nil {
		t.Fatal(err)
	}
	broken := "---\ntitle: B\nnotes: [unclosed\n  - item\n---\n\nBody.\n"
	if err := os.WriteFile(filepath.Join(s.Config().Dir, filepath.FromSlash(b.Path)), []byte(broken), 0o644); err != nil {
		t.Fatal(err)
	}
	return s
}

func TestMoveIntoALaneWithAPartlyReadNeighbourChangesNothing(t *testing.T) {
	s := laneWithAPartlyReadMiddle(t)
	before := snapshot(t, s)
	end, two := 3, 2
	if _, err := s.Move("ABC-0004", "todo", &end); fail.As(err).Kind != fail.Validation {
		t.Fatalf("cross-column move: %v", err)
	}
	if after := snapshot(t, s); !maps.Equal(before, after) {
		t.Errorf("files changed or moved: %v", changed(before, after))
	}
	if _, err := s.Move("ABC-0003", "todo", &two); fail.As(err).Kind != fail.Validation {
		t.Fatalf("same-column move: %v", err)
	}
	if after := snapshot(t, s); !maps.Equal(before, after) {
		t.Errorf("files changed after the same-column move: %v", changed(before, after))
	}
}

func TestAMoveIntoAnEmptyLaneWritesOnlyTheMovedTicket(t *testing.T) {
	s := setup(t)
	for i := 0; i < 8; i++ {
		if _, err := s.Create(NewTicket{Title: "T" + strconv.Itoa(i), Column: "backlog"}); err != nil {
			t.Fatal(err)
		}
	}
	before := snapshot(t, s)
	zero := 0
	if _, err := s.Move("ABC-0001", "review", &zero); err != nil {
		t.Fatal(err)
	}
	if got := changed(before, snapshot(t, s)); len(got) != 2 {
		t.Errorf("changed %v, want only the moved ticket's old and new path", got)
	}
	if r := rankOf(t, s, "ABC-0001"); r != nil {
		t.Errorf("ABC-0001 rank %d, want none", *r)
	}
	list, err := s.List(index.Query{})
	if err != nil {
		t.Fatal(err)
	}
	if len(list) == 0 || list[0].Code != "ABC-0001" {
		t.Errorf("the list has %d tickets and does not start with ABC-0001", len(list))
	}
}

func TestAMoveToTheEndOfALaneThatAlreadyFitsWritesOnlyTheMove(t *testing.T) {
	s := setup(t)
	placeTickets(t, s, placed{"todo", 1024}, placed{"todo", 2048}, placed{"done", 3072})
	before := snapshot(t, s)
	two := 2
	if _, err := s.Move("ABC-0003", "todo", &two); err != nil {
		t.Fatal(err)
	}
	if got := changed(before, snapshot(t, s)); len(got) != 2 {
		t.Errorf("changed %v, want only the moved ticket's old and new path", got)
	}
	wantRank(t, s, "ABC-0003", 3072)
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

func TestRemoveRefusesAnEpicThatTicketsName(t *testing.T) {
	s := setup(t)
	mk := func(n NewTicket) api.Ticket {
		t.Helper()
		ticket, err := s.Create(n)
		if err != nil {
			t.Fatal(err)
		}
		return ticket
	}
	a := mk(NewTicket{Title: "Checkout", Type: "epic"})
	for _, title := range []string{"Pay", "Cart", "Receipt"} {
		mk(NewTicket{Title: title, Parent: a.Code})
	}
	b := mk(NewTicket{Title: "Search", Type: "epic"})
	child := mk(NewTicket{Title: "Index", Parent: b.Code})
	if _, err := s.Archive(child.Code); err != nil {
		t.Fatal(err)
	}
	c := mk(NewTicket{Title: "Empty", Type: "epic"})
	d := mk(NewTicket{Title: "Plain"})

	refused := func(code, want string) {
		t.Helper()
		err := s.Remove(code)
		if err == nil {
			t.Fatalf("Remove(%s) returned nil, want %q", code, want)
		}
		if e := fail.As(err); e.Kind != fail.Validation || e.Message != want {
			t.Errorf("Remove(%s) = %v %q, want validation %q", code, e.Kind, e.Message, want)
		}
		if _, err := s.Get(code); err != nil {
			t.Errorf("get %s after refused remove: %v", code, err)
		}
	}
	refused(a.Code, a.Code+" has 3 tickets: move them to another epic first")
	refused(b.Code, b.Code+" has 1 ticket: move it to another epic first")
	for _, code := range []string{c.Code, d.Code} {
		if err := s.Remove(code); err != nil {
			t.Fatalf("Remove(%s): %v", code, err)
		}
		if _, err := s.Get(code); fail.As(err).Kind != fail.NotFound {
			t.Errorf("get %s after remove: %v", code, err)
		}
	}
}

func TestRemoveRefusesATicketThatTicketsNameAfterItsTypeChanged(t *testing.T) {
	s := setup(t)
	a, err := s.Create(NewTicket{Title: "Checkout", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.Create(NewTicket{Title: "Pay", Parent: a.Code}); err != nil {
		t.Fatal(err)
	}
	typ := "feature"
	if _, err := s.Update(a.Code, Edit{Type: &typ}); err != nil {
		t.Fatal(err)
	}
	want := a.Code + " has 1 ticket: move it to another epic first"
	err = s.Remove(a.Code)
	if err == nil {
		t.Fatalf("Remove(%s) returned nil, want %q", a.Code, want)
	}
	if e := fail.As(err); e.Kind != fail.Validation || e.Message != want {
		t.Errorf("Remove(%s) = %v %q, want validation %q", a.Code, e.Kind, e.Message, want)
	}
	if _, err := s.Get(a.Code); err != nil {
		t.Errorf("get %s after refused remove: %v", a.Code, err)
	}
}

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

func TestOnlyTheAuthorEditsOrDeletesAComment(t *testing.T) {
	s := setup(t)
	s.cfg.Team = append(s.cfg.Team, config.Member{Handle: "sam", Name: "Sam Field"})
	ticket, _ := s.Create(NewTicket{Title: "A"})
	as := func(handle string) {
		if _, err := s.SetMe(handle); err != nil {
			t.Fatal(err)
		}
	}
	as("sam")
	theirs, err := s.Comment(ticket.Code, NewComment{Text: "Mine"})
	if err != nil {
		t.Fatal(err)
	}
	as("ada")
	mine, err := s.Comment(ticket.Code, NewComment{Text: "First", ReplyTo: theirs.ID})
	if err != nil {
		t.Fatal(err)
	}

	before := read(t, s, theirs.Path)
	_, editErr := s.EditComment(ticket.Code, theirs.ID, CommentEdit{Text: "Changed"})
	for _, err := range []error{editErr, s.DeleteComment(ticket.Code, theirs.ID), s.CheckOwnComment(ticket.Code, theirs.ID)} {
		if err == nil || fail.As(err).Kind != fail.Validation || fail.As(err).Message != "comment "+theirs.ID+" was written by sam" {
			t.Errorf("another author: %v", err)
		}
	}
	if got := read(t, s, theirs.Path); got != before {
		t.Errorf("another author's file changed:\n%s", got)
	}

	s.Now = func() time.Time { return time.Date(2026, 10, 28, 9, 0, 0, 0, time.FixedZone("", 8*3600)) }
	edited, err := s.EditComment(ticket.Code, mine.ID, CommentEdit{Text: "Second", ExpectedHash: mine.Hash})
	if err != nil {
		t.Fatal(err)
	}
	want := "---\nauthor: ada\ncreated: 2026-10-27T14:02:00+08:00\nreply_to: " + theirs.ID + "\nedited: 2026-10-28T09:00:00+08:00\n---\n\nSecond\n"
	if got := read(t, s, mine.Path); got != want {
		t.Errorf("edited file:\n%s", got)
	}
	if list, err := s.Comments(ticket.Code); err != nil || len(list) != 2 || list[0] != edited {
		t.Errorf("listed %+v, returned %+v, %v", list, edited, err)
	}

	_, err = s.EditComment(ticket.Code, mine.ID, CommentEdit{Text: "Third", ExpectedHash: mine.Hash})
	if err == nil || fail.As(err).Kind != fail.Conflict || fail.As(err).Hint != "its current hash is "+edited.Hash {
		t.Errorf("stale hash: %v", err)
	}
	// The same text writes nothing, so the edited time stays that of the last change.
	s.Now = func() time.Time { return time.Date(2026, 10, 29, 9, 0, 0, 0, time.FixedZone("", 8*3600)) }
	if same, err := s.EditComment(ticket.Code, mine.ID, CommentEdit{Text: "Second"}); err != nil || same != edited || read(t, s, mine.Path) != want {
		t.Errorf("same text: %+v %v", same, err)
	}

	// An ID that is a path must not reach a file, even one that names the caller as its author.
	planted := filepath.ToSlash(filepath.Join(filepath.Dir(mine.Path), "x.md"))
	if err := os.WriteFile(filepath.Join(s.Config().Dir, planted), []byte(want), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := s.DeleteComment(ticket.Code, "../../x"); err == nil || fail.As(err).Kind != fail.NotFound {
		t.Errorf("path as ID: %v", err)
	}
	if read(t, s, planted) != want {
		t.Error("a path as ID reached a file")
	}
	if err := os.Remove(filepath.Join(s.Config().Dir, planted)); err != nil {
		t.Fatal(err)
	}

	dir := filepath.Join(s.Config().Dir, filepath.Dir(mine.Path))
	if err := s.DeleteComment(ticket.Code, mine.ID); err != nil {
		t.Fatal(err)
	}
	if list, err := s.Comments(ticket.Code); err != nil || len(list) != 1 {
		t.Errorf("after one delete: %+v %v", list, err)
	}
	as("sam")
	if err := s.DeleteComment(ticket.Code, theirs.ID); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(dir); !os.IsNotExist(err) {
		t.Errorf("the empty comments folder stayed: %v", err)
	}
}

func TestMentions(t *testing.T) {
	got := mentions("@ada and @bob-, not a@b.c or `@x`\n```\n@y\n```\nnor x@z, but (@claude)")
	if !slices.Equal(got, []string{"ada", "bob", "claude"}) {
		t.Errorf("got %v", got)
	}
	for _, text := range []string{"run ``@x`` here", "~~~\n@y\n~~~", "````\n```\n@y\n````", "```py\n@z"} {
		if got := mentions(text); len(got) != 0 {
			t.Errorf("%q: got %v", text, got)
		}
	}
	if got := mentions("ada`x`@bob and `lone @cy"); !slices.Equal(got, []string{"bob", "cy"}) {
		t.Errorf("joined text: %v", got)
	}
}

func TestCommentsListAFileThatDoesNotParse(t *testing.T) {
	s := setup(t)
	ticket, _ := s.Create(NewTicket{Title: "Cache the config"})
	dir := filepath.Join(s.Config().Dir, "docs", "dev", "backlog", ticket.Code, "comments")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	name := ticket.Code + "-comment-20261028-100000-ada.md"
	if err := os.WriteFile(filepath.Join(dir, name), []byte("oops\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	comments, err := s.Comments(ticket.Code)
	if err != nil || len(comments) != 1 {
		t.Fatalf("%+v %v", comments, err)
	}
	if c := comments[0]; c.ID != "20261028-100000-ada" || c.Body != "oops\n" || c.Author != "" || c.Created != "" {
		t.Errorf("got %+v", c)
	}
}

func TestDocAddsAFileOnceAndIgnoresLocalKinds(t *testing.T) {
	s := setup(t)
	ticket, _ := s.Create(NewTicket{Title: "Cache the config"})
	doc, created, err := s.Doc(ticket.Code, "spec")
	if err != nil || !created || doc.Path != "docs/dev/backlog/ABC-0001/ABC-0001-spec-cache-the-config.md" || !strings.HasPrefix(read(t, s, doc.Path), "# Cache the config\n\n") {
		t.Fatalf("%+v %v %v", doc, created, err)
	}
	if again, created, err := s.Doc(ticket.Code, "spec"); err != nil || created || again != doc {
		t.Errorf("second: %+v %v %v", again, created, err)
	}
	s.cfg.LocalKinds = append(s.cfg.LocalKinds, "notes")
	if _, _, err := s.Doc(ticket.Code, "notes"); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(read(t, s, "docs/dev/.gitignore"), "**/notes/\n") {
		t.Errorf("docs/dev/.gitignore:\n%s", read(t, s, "docs/dev/.gitignore"))
	}
	if _, err := os.Stat(filepath.Join(s.cfg.Dir, ".gitignore")); !os.IsNotExist(err) {
		t.Errorf("root .gitignore: %v", err)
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

func TestSprintsAreNumberedAndOnlyOneIsActive(t *testing.T) {
	s := setup(t)
	three := 3
	a, err := s.Create(NewTicket{Title: "A", Points: &three})
	if err != nil {
		t.Fatal(err)
	}
	one, err := s.NewSprint(SprintInput{Name: "Checkout polish", Goal: "Ship checkout."})
	if err != nil || one.Code != "SPRINT-0001" || one.State != "planned" || one.Goal != "Ship checkout." || one.Path != "docs/dev/sprints/SPRINT-0001-checkout-polish.md" {
		t.Fatalf("one %+v %v", one, err)
	}
	two, err := s.NewSprint(SprintInput{Name: "Next", Start: "2026-11-16"})
	if err != nil || two.Code != "SPRINT-0002" || two.Start != "2026-11-16" {
		t.Fatalf("two %+v %v", two, err)
	}
	if _, err := s.NewSprint(SprintInput{Name: "Bad", Start: "2026-11-16", End: "2026-11-01"}); err == nil || fail.As(err).Message != "end 2026-11-01 is before start 2026-11-16" {
		t.Errorf("bad dates: %v", err)
	}
	if _, err := s.SprintCode("current"); err == nil || fail.As(err).Message != "no active sprint" {
		t.Errorf("no current: %v", err)
	}
	if _, err := s.Create(NewTicket{Title: "B", Sprint: one.Code}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Update(a.Code, Edit{Sprint: &one.Code}); err != nil {
		t.Fatal(err)
	}
	started, err := s.StartSprint(one.Code)
	if err != nil {
		t.Fatal(err)
	}
	if started.State != "active" || started.Start != "2026-10-27" || started.End != "2026-11-09" || started.ScopePoints != 3 || len(started.Committed) != 2 || started.Committed[0].Code != a.Code || started.Committed[0].Points == nil || *started.Committed[0].Points != 3 {
		t.Errorf("started %+v", started)
	}
	if _, err := s.StartSprint(two.Code); err == nil || fail.As(err).Message != "SPRINT-0001 is active" {
		t.Errorf("second start: %v", err)
	}
	if code, err := s.SprintCode("current"); err != nil || code != one.Code {
		t.Errorf("current %q %v", code, err)
	}
	if _, err := s.SprintCode("SPRINT-0010"); err == nil || fail.As(err).Kind != fail.NotFound || fail.As(err).Hint != "did you mean SPRINT-0001?" {
		t.Errorf("unknown: %v", err)
	}
	all, err := s.Sprints()
	if err != nil || len(all) != 2 || all[1].Code != two.Code {
		t.Errorf("sprints %+v %v", all, err)
	}
	shown, err := s.Sprint("current")
	if err != nil || len(shown.Tickets) != 2 || !strings.Contains(shown.Body, "Ship checkout.") {
		t.Errorf("show %+v %v", shown, err)
	}
}

func TestAddAndRemoveSetTheSprintField(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	a, err := s.Create(NewTicket{Title: "A", Sprint: one.Code})
	if err != nil || a.Sprint != one.Code {
		t.Fatalf("create %+v %v", a, err)
	}
	if _, err := s.Create(NewTicket{Title: "X", Sprint: "SPRINT-0010"}); err == nil || fail.As(err).Hint != "did you mean SPRINT-0001?" {
		t.Errorf("unknown sprint: %v", err)
	}
	if _, err := s.Create(NewTicket{Title: "X", Sprint: "current"}); err == nil || fail.As(err).Message != "no active sprint" {
		t.Errorf("no current: %v", err)
	}
	b, err := s.Create(NewTicket{Title: "B"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.AddToSprint(one.Code, []string{b.Code, "ABC-0099"}); err == nil || fail.As(err).Kind != fail.NotFound {
		t.Errorf("unknown ticket: %v", err)
	}
	if got, _ := s.Get(b.Code); got.Sprint != "" {
		t.Errorf("a refused add wrote %s", b.Code)
	}
	if _, err := s.AddToSprint(one.Code, []string{b.Code, b.Code}); err != nil {
		t.Fatal(err)
	}
	if got, _ := s.Get(b.Code); got.Sprint != one.Code {
		t.Errorf("added %+v", got)
	}
	empty := ""
	if got, err := s.Update(b.Code, Edit{Sprint: &empty}); err != nil || got.Sprint != "" {
		t.Errorf("edit clears %+v %v", got, err)
	}
	removed, err := s.RemoveFromSprint([]string{a.Code})
	if err != nil || len(removed) != 1 || removed[0].Sprint != "" {
		t.Errorf("removed %+v %v", removed, err)
	}
}

func TestReconcileLogsEachScopeChangeOnce(t *testing.T) {
	s := setup(t)
	three := 3
	a, err := s.Create(NewTicket{Title: "A", Points: &three})
	if err != nil {
		t.Fatal(err)
	}
	b, err := s.Create(NewTicket{Title: "B"})
	if err != nil {
		t.Fatal(err)
	}
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.AddToSprint(one.Code, []string{a.Code}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.StartSprint(one.Code); err != nil {
		t.Fatal(err)
	}

	// A hand edit puts B in the sprint; the next sprint command logs it once.
	path := filepath.Join(s.cfg.Dir, b.Path)
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(strings.Replace(string(data), "title: B\n", "title: B\nsprint: SPRINT-0001\n", 1)), 0o644); err != nil {
		t.Fatal(err)
	}
	got, err := s.Sprint(one.Code)
	if err != nil || len(got.Added) != 1 || got.Added[0].Code != b.Code || got.Added[0].At == "" {
		t.Fatalf("added %+v %v", got.Added, err)
	}

	// Reading again, or rebuilding the index, adds nothing.
	if got, err = s.Sprint(one.Code); err != nil || len(got.Added) != 1 {
		t.Fatalf("second read %+v %v", got.Added, err)
	}
	s.Close()
	for _, name := range []string{"state.sqlite", "state.sqlite-wal", "state.sqlite-shm"} {
		os.Remove(filepath.Join(s.cfg.StateDir(), name))
	}
	fresh, err := Open(s.cfg)
	if err != nil {
		t.Fatal(err)
	}
	fresh.Now, fresh.GitEmail, fresh.GitName = s.Now, s.GitEmail, s.GitName
	t.Cleanup(func() { fresh.Close() })
	if got, err = fresh.Sprint(one.Code); err != nil || len(got.Added) != 1 || len(got.Removed) != 0 {
		t.Fatalf("after rebuild %+v %+v %v", got.Added, got.Removed, err)
	}

	// Removing A and deleting B are both logged, B with now as its time.
	if _, err := fresh.RemoveFromSprint([]string{a.Code}); err != nil {
		t.Fatal(err)
	}
	if err := fresh.Remove(b.Code); err != nil {
		t.Fatal(err)
	}
	got, err = fresh.Sprint(one.Code)
	if err != nil || len(got.Removed) != 2 || got.Removed[0].Code != a.Code || *got.Removed[0].Points != 3 || got.Removed[1].Code != b.Code || got.Removed[1].At != "2026-10-27T14:02:00+08:00" {
		t.Errorf("removed %+v %v", got.Removed, err)
	}
}

func TestCompleteMovesUnresolvedTicketsOn(t *testing.T) {
	s := setup(t)
	three, five := 3, 5
	a, err := s.Create(NewTicket{Title: "A", Points: &three})
	if err != nil {
		t.Fatal(err)
	}
	b, err := s.Create(NewTicket{Title: "B", Points: &five})
	if err != nil {
		t.Fatal(err)
	}
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	two, err := s.NewSprint(SprintInput{Name: "Two"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.AddToSprint(one.Code, []string{a.Code, b.Code}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.CompleteSprint(one.Code); err == nil || fail.As(err).Message != "SPRINT-0001 is not active" {
		t.Errorf("planned: %v", err)
	}
	if _, err := s.StartSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Move(a.Code, "done", nil); err != nil {
		t.Fatal(err)
	}
	closed, err := s.CompleteSprint("current")
	if err != nil {
		t.Fatal(err)
	}
	if closed.State != "closed" || closed.Closed != "2026-10-27T14:02:00+08:00" || closed.DonePoints != 3 || closed.ScopePoints != 8 {
		t.Errorf("closed %+v", closed)
	}
	if len(closed.Completed) != 1 || closed.Completed[0].Code != a.Code || len(closed.Moved) != 1 || closed.Moved[0] != (api.SprintEntry{Code: b.Code, Points: closed.Moved[0].Points, To: two.Code}) || *closed.Moved[0].Points != 5 {
		t.Errorf("lists %+v %+v", closed.Completed, closed.Moved)
	}
	if got, _ := s.Get(b.Code); got.Sprint != two.Code {
		t.Errorf("b %+v", got)
	}
	if got, _ := s.Get(a.Code); got.Sprint != one.Code {
		t.Errorf("a %+v", got)
	}

	// A closed sprint keeps its tickets.
	empty := ""
	if _, err := s.Update(a.Code, Edit{Sprint: &empty}); err == nil || fail.As(err).Message != "SPRINT-0001 is closed" {
		t.Errorf("leave closed: %v", err)
	}
	if _, err := s.AddToSprint(one.Code, []string{b.Code}); err == nil || fail.As(err).Message != "SPRINT-0001 is closed" {
		t.Errorf("join closed: %v", err)
	}
	if _, err := s.Update(a.Code, Edit{Sprint: &one.Code}); err != nil {
		t.Errorf("unchanged closed sprint: %v", err)
	}

	// With no planned sprint left, completing takes the ticket out of any sprint and leaves its column alone.
	if _, err := s.StartSprint(two.Code); err != nil {
		t.Fatal(err)
	}
	again, err := s.CompleteSprint(two.Code)
	if err != nil || len(again.Moved) != 1 || again.Moved[0].To != "" {
		t.Fatalf("again %+v %v", again, err)
	}
	if got, _ := s.Get(b.Code); got.Sprint != "" || got.Column != "backlog" {
		t.Errorf("b after the last sprint %+v", got)
	}
}

func TestABrokenActiveSprintFileStopsAWriteBeforeItLands(t *testing.T) {
	s := setup(t)
	a, err := s.Create(NewTicket{Title: "A"})
	if err != nil {
		t.Fatal(err)
	}
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.AddToSprint(one.Code, []string{a.Code}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.StartSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(s.cfg.Dir, filepath.FromSlash(one.Path))
	if err := os.WriteFile(path, []byte("---\nname: One\nstate: active\ncommitted: [unclosed\n---\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	sp, err := store.LoadSprint(path)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := sp.Doc.Bytes(); err == nil {
		t.Fatal("the test frontmatter should be read only in part")
	}

	_, err = s.Create(NewTicket{Title: "X"})
	if f := fail.As(err); f.Kind != fail.Validation || !strings.HasPrefix(f.Message, "docs/dev/sprints/SPRINT-0001-one.md: ") {
		t.Fatalf("create: %v", err)
	}
	if _, err := s.Get("ABC-0002"); err == nil || fail.As(err).Kind != fail.NotFound {
		t.Errorf("ABC-0002 was written: %v", err)
	}
}

func TestStartRefusesAHandEditedEndBeforeTheStart(t *testing.T) {
	s := setup(t)
	sp, err := s.NewSprint(SprintInput{Name: "One", Start: "2026-11-02"})
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(s.cfg.Dir, sp.Path)
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(strings.Replace(string(data), "start: 2026-11-02\n", "start: 2026-11-02\nend: 2026-11-01\n", 1)), 0o644); err != nil {
		t.Fatal(err)
	}
	if _, err := s.StartSprint(sp.Code); err == nil || fail.As(err).Message != "end 2026-11-01 is before start 2026-11-02" {
		t.Errorf("start: %v", err)
	}
}

// writeFile writes text to a file given relative to the project, making its folder.
func writeFile(t *testing.T, s *Service, rel, text string) {
	t.Helper()
	path := s.abs(rel)
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(text), 0o644); err != nil {
		t.Fatal(err)
	}
}

func TestMoveKeepsLinksIntoAndOutOfTheFolder(t *testing.T) {
	s := setup(t)
	a, _ := s.Create(NewTicket{Title: "A"})
	b, _ := s.Create(NewTicket{Title: "B"})
	toB, toA := "See [B](../ABC-0002/ABC-0002-ticket-b.md#notes).", "See [A](../ABC-0001/ABC-0001-ticket-a.md)."
	if _, err := s.Update(a.Code, Edit{Body: &toB}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Update(b.Code, Edit{Body: &toA}); err != nil {
		t.Fatal(err)
	}
	writeFile(t, s, "docs/wiki/notes.md", "[A](../dev/backlog/ABC-0001/ABC-0001-ticket-a.md)\n")

	moved, err := s.Move(a.Code, "done", nil)
	if err != nil {
		t.Fatal(err)
	}
	for rel, want := range map[string]string{
		moved.Path:           "[B](../../backlog/ABC-0002/ABC-0002-ticket-b.md#notes)",
		b.Path:               "[A](../../done/ABC-0001/ABC-0001-ticket-a.md)",
		"docs/wiki/notes.md": "[A](../dev/done/ABC-0001/ABC-0001-ticket-a.md)",
	} {
		if file := read(t, s, rel); !strings.Contains(file, want) {
			t.Errorf("%s has no %s:\n%s", rel, want, file)
		}
	}
}

func TestReindexRebuildsFromTheFiles(t *testing.T) {
	s := setup(t)
	for _, title := range []string{"A", "B"} {
		if _, err := s.Create(NewTicket{Title: title}); err != nil {
			t.Fatal(err)
		}
	}
	n, err := s.Reindex()
	if err != nil || n != 2 {
		t.Fatalf("reindex %d %v", n, err)
	}
	if tickets, err := s.List(index.Query{All: true}); err != nil || len(tickets) != 2 {
		t.Errorf("list %v %v", tickets, err)
	}
}

func TestRenumberAFolderOfItsOwn(t *testing.T) {
	s := setup(t)
	a, _ := s.Create(NewTicket{Title: "A"})
	b, _ := s.Create(NewTicket{Title: "B"})
	if _, err := s.Link(a.Code, "relates", b.Code); err != nil {
		t.Fatal(err)
	}
	toB, toA := "See [B](../ABC-0002/ABC-0002-ticket-b.md).", "Tracked as ABC-0002, after [A](../ABC-0001/ABC-0001-ticket-a.md)."
	if _, err := s.Update(a.Code, Edit{Body: &toB}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Update(b.Code, Edit{Body: &toA}); err != nil {
		t.Fatal(err)
	}
	if _, _, err := s.Doc(b.Code, "spec"); err != nil {
		t.Fatal(err)
	}

	r, err := s.Renumber(b.Code)
	if err != nil {
		t.Fatal(err)
	}
	if r.Old != "ABC-0002" || r.Ticket.Code != "ABC-0003" || r.Ticket.Path != "docs/dev/backlog/ABC-0003/ABC-0003-ticket-b.md" {
		t.Fatalf("got %+v", r)
	}
	if _, err := os.Stat(s.abs("docs/dev/backlog/ABC-0003/ABC-0003-spec-b.md")); err != nil {
		t.Errorf("spec not renamed: %v", err)
	}
	if _, err := os.Stat(s.abs("docs/dev/backlog/ABC-0002")); !os.IsNotExist(err) {
		t.Errorf("old folder still there: %v", err)
	}
	if file := read(t, s, r.Ticket.Path); !strings.Contains(file, "Tracked as ABC-0003, after [A](../ABC-0001/ABC-0001-ticket-a.md).") {
		t.Errorf("ticket:\n%s", file)
	}
	if file := read(t, s, a.Path); !strings.Contains(file, "[B](../ABC-0003/ABC-0003-ticket-b.md)") {
		t.Errorf("link not rewritten:\n%s", file)
	}
	if !slices.Equal(r.Mentions, []string{a.Path}) {
		t.Errorf("mentions %v", r.Mentions)
	}
}

func TestRenumberKeepsLinksToFilesLeftBehind(t *testing.T) {
	s := setup(t)
	a, _ := s.Create(NewTicket{Title: "A"})
	writeFile(t, s, "docs/dev/backlog/ABC-0001/ABC-0001-ticket-other.md", "---\ntitle: Other\n---\n")
	writeFile(t, s, "docs/dev/backlog/ABC-0001/ABC-0001-spec-other.md", "Spec for ABC-0001.\n\n[t](ABC-0001-ticket-a.md)\n\n[c](comments/ABC-0001-comment-x.md)\n\n[o](ABC-0001-ticket-other.md)\n")
	writeFile(t, s, "docs/dev/backlog/ABC-0001/comments/ABC-0001-comment-x.md", "---\nauthor: ada\n---\n")

	if _, err := s.Renumber(s.abs("docs/dev/backlog/ABC-0001/ABC-0001-ticket-other.md")); err != nil {
		t.Fatal(err)
	}
	specPath := "docs/dev/backlog/ABC-0002/ABC-0002-spec-other.md"
	spec := read(t, s, specPath)
	if !strings.HasPrefix(spec, "Spec for ABC-0002.") {
		t.Errorf("plain text not renumbered:\n%s", spec)
	}
	for _, link := range []string{"[t](../ABC-0001/ABC-0001-ticket-a.md)", "[c](../ABC-0001/comments/ABC-0001-comment-x.md)", "[o](ABC-0002-ticket-other.md)"} {
		if !strings.Contains(spec, link) {
			t.Errorf("want %s in:\n%s", link, spec)
		}
		target := link[strings.Index(link, "(")+1 : len(link)-1]
		if _, err := os.Stat(filepath.Join(filepath.Dir(s.abs(specPath)), target)); err != nil {
			t.Errorf("%s does not resolve: %v", link, err)
		}
	}
	if _, err := os.Stat(s.abs(a.Path)); err != nil {
		t.Errorf("the other ticket moved: %v", err)
	}
}

func TestRenumberOneOfTwoTicketsInAFolder(t *testing.T) {
	s := setup(t)
	a, _ := s.Create(NewTicket{Title: "A"})
	writeFile(t, s, "docs/dev/backlog/ABC-0001/ABC-0001-ticket-other.md", "---\ntitle: Other\n---\n")
	writeFile(t, s, "docs/dev/backlog/ABC-0001/ABC-0001-spec-other.md", "# Spec for ABC-0001\n")
	writeFile(t, s, "docs/dev/backlog/ABC-0001/comments/ABC-0001-comment-20261027-140200-ada.md", "---\nauthor: ada\n---\n")

	_, err := s.Renumber(a.Code)
	if f := fail.As(err); f.Kind != fail.Validation || f.Hint != "run diskette renumber docs/dev/backlog/ABC-0001/ABC-0001-ticket-other.md" {
		t.Fatalf("shared code: %v (hint %q)", err, f.Hint)
	}
	r, err := s.Renumber(s.abs("docs/dev/backlog/ABC-0001/ABC-0001-ticket-other.md"))
	if err != nil {
		t.Fatal(err)
	}
	if r.Ticket.Code != "ABC-0002" || r.Ticket.Title != "Other" {
		t.Fatalf("got %+v", r.Ticket)
	}
	if spec := read(t, s, "docs/dev/backlog/ABC-0002/ABC-0002-spec-other.md"); spec != "# Spec for ABC-0002\n" {
		t.Errorf("spec %q", spec)
	}
	if _, err := os.Stat(s.abs(a.Path)); err != nil {
		t.Errorf("the other ticket moved: %v", err)
	}
	if !slices.Equal(r.Left, []string{"docs/dev/backlog/ABC-0001/comments/ABC-0001-comment-20261027-140200-ada.md"}) {
		t.Errorf("left %v", r.Left)
	}
}

func TestDoctorRenumbersTheLaterDuplicate(t *testing.T) {
	s := setup(t)
	first, _ := s.Create(NewTicket{Title: "First"})
	writeFile(t, s, "docs/dev/todo/ABC-0001/ABC-0001-ticket-later.md", "---\ntitle: Later\ncreated: 2026-10-28T09:00:00+08:00\n---\n")
	writeFile(t, s, "docs/wiki/later.md", "[later](../dev/todo/ABC-0001/ABC-0001-ticket-later.md)\n")

	found, err := s.Doctor(false)
	if err != nil || len(found) != 1 || found[0].Kind != "duplicate" || found[0].Fixed {
		t.Fatalf("found %+v %v", found, err)
	}
	fixed, err := s.Doctor(true)
	if err != nil {
		t.Fatal(err)
	}
	if len(fixed) != 1 || !fixed[0].Fixed || fixed[0].Message != "renumbered docs/dev/todo/ABC-0001/ABC-0001-ticket-later.md to ABC-0002" {
		t.Fatalf("fixed %+v", fixed)
	}
	if later, err := s.Get("ABC-0002"); err != nil || later.Title != "Later" || later.Column != "todo" {
		t.Errorf("later %+v %v", later, err)
	}
	if kept, err := s.Get(first.Code); err != nil || kept.Title != "First" {
		t.Errorf("first %+v %v", kept, err)
	}
	if wiki := read(t, s, "docs/wiki/later.md"); wiki != "[later](../dev/todo/ABC-0002/ABC-0002-ticket-later.md)\n" {
		t.Errorf("wiki %q", wiki)
	}
}

func TestDoctorFixLogsARenumberedTicketInTheActiveSprint(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.Create(NewTicket{Title: "First", Sprint: one.Code}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.StartSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	writeFile(t, s, "docs/dev/todo/ABC-0001/ABC-0001-ticket-later.md", "---\ntitle: Later\nsprint: SPRINT-0001\ncreated: 2026-10-28T09:00:00+08:00\n---\n")

	if _, err := s.Doctor(true); err != nil {
		t.Fatal(err)
	}
	files, err := filepath.Glob(s.abs("docs/dev/sprints/SPRINT-0001-*.md"))
	if err != nil || len(files) != 1 {
		t.Fatalf("sprint files %v %v", files, err)
	}
	log, err := os.ReadFile(files[0])
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(log), "added:") || !strings.Contains(string(log), "ABC-0002") {
		t.Errorf("sprint log lacks the renumbered ticket:\n%s", log)
	}
}

func TestDoctorFixRenumbersAboveTheHighestCodeWhenTheSequenceIsLow(t *testing.T) {
	s := setup(t)
	if _, err := s.Create(NewTicket{Title: "First"}); err != nil {
		t.Fatal(err)
	}
	writeFile(t, s, "docs/dev/todo/ABC-0001/ABC-0001-ticket-later.md", "---\ntitle: Later\ncreated: 2026-10-28T09:00:00+08:00\n---\n")
	writeFile(t, s, "docs/dev/backlog/ABC-0005/ABC-0005-ticket-far.md", "---\ntitle: Far\n---\n")

	fixed, err := s.Doctor(true)
	if err != nil {
		t.Fatal(err)
	}
	var kinds []string
	for _, p := range fixed {
		kinds = append(kinds, p.Kind)
	}
	if !slices.Equal(kinds, []string{"sequence", "duplicate"}) || fixed[1].Message != "renumbered docs/dev/todo/ABC-0001/ABC-0001-ticket-later.md to ABC-0006" {
		t.Fatalf("fixed %+v", fixed)
	}
	if later, err := s.Get("ABC-0006"); err != nil || later.Title != "Later" {
		t.Errorf("later %+v %v", later, err)
	}
	if seq := read(t, s, ".diskette/sequence"); seq != "6\n" {
		t.Errorf("sequence %q", seq)
	}
}

func TestDoctorFixReportsABrokenSprintFileInsteadOfFailing(t *testing.T) {
	s := setup(t)
	s.Create(NewTicket{Title: "First"})
	writeFile(t, s, "docs/dev/sprints/SPRINT-0001-broken.md", "no frontmatter\n")
	var warned []string
	s.Warn = func(m string) { warned = append(warned, m) }

	found, err := s.Doctor(true)
	if err != nil {
		t.Fatalf("doctor --fix failed: %v", err)
	}
	parse := false
	for _, p := range found {
		parse = parse || p.Kind == "parse"
	}
	if !parse {
		t.Errorf("found %+v, want a parse problem for the sprint file", found)
	}
	if len(warned) != 1 {
		t.Errorf("warnings %q, want one about the sprint log", warned)
	}
}

func TestALocalKindDocumentLivesInItsOwnFolder(t *testing.T) {
	s := setup(t)
	s.Create(NewTicket{Title: "Cache the config"})
	d, created, err := s.Doc("ABC-0001", "progress")
	if err != nil || !created || d.Path != "docs/dev/backlog/ABC-0001/progress/ABC-0001-progress-cache-the-config.md" {
		t.Fatalf("doc %+v %v %v", d, created, err)
	}
	writeFile(t, s, "docs/dev/backlog/ABC-0001/progress/notes.md", "Scratch.\n")
	if _, _, err := s.Doc("ABC-0001", "spec"); err != nil {
		t.Fatal(err)
	}
	docs, err := s.Docs("ABC-0001")
	if err != nil || len(docs) != 2 || docs[0].Kind != "progress" || docs[1].Kind != "spec" {
		t.Fatalf("docs %+v %v", docs, err)
	}
	again, created, err := s.Doc("ABC-0001", "progress")
	if err != nil || created || again.Path != d.Path {
		t.Errorf("second doc %+v %v %v", again, created, err)
	}
}

func TestTicketsCountCommentsAndDocumentsAndShowAgrees(t *testing.T) {
	s := setup(t)
	if _, err := s.SetMe("ada"); err != nil {
		t.Fatal(err)
	}
	busy, _ := s.Create(NewTicket{Title: "Busy"})
	quiet, _ := s.Create(NewTicket{Title: "Quiet"})
	for _, text := range []string{"one", "two"} {
		if _, err := s.Comment(busy.Code, NewComment{Text: text}); err != nil {
			t.Fatal(err)
		}
	}
	for _, kind := range []string{"spec", "plan"} {
		if _, _, err := s.Doc(busy.Code, kind); err != nil {
			t.Fatal(err)
		}
	}
	writeFile(t, s, "docs/dev/backlog/"+busy.Code+"/progress/notes.md", "Scratch.\n")
	tickets, err := s.Tickets(index.Query{})
	if err != nil || len(tickets) != 2 {
		t.Fatalf("%+v %v", tickets, err)
	}
	if tickets[0].CommentCount != 2 || tickets[0].DocCount != 2 || tickets[1].CommentCount != 0 || tickets[1].DocCount != 0 {
		t.Errorf("counts: %+v", tickets)
	}
	for _, code := range []string{busy.Code, quiet.Code} {
		d, err := s.Show(code)
		if err != nil {
			t.Fatal(err)
		}
		listed := tickets[0]
		if code == quiet.Code {
			listed = tickets[1]
		}
		if d.CommentCount != len(d.Comments) || d.DocCount != len(d.Docs) || d.CommentCount != listed.CommentCount || d.DocCount != listed.DocCount {
			t.Errorf("%s: show %d/%d, list %d/%d", code, d.CommentCount, d.DocCount, listed.CommentCount, listed.DocCount)
		}
	}
	out, err := json.Marshal(tickets[1])
	if err != nil || strings.Contains(string(out), "_count") {
		t.Errorf("a ticket with none omits both keys: %s %v", out, err)
	}
}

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

func TestTicketsListsTheTicketsInNoSprint(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	two, err := s.NewSprint(SprintInput{Name: "Two"})
	if err != nil {
		t.Fatal(err)
	}
	for _, in := range []NewTicket{{Title: "A", Sprint: one.Code}, {Title: "B", Sprint: two.Code}, {Title: "C", Column: "todo"}, {Title: "D"}, {Title: "E", Column: "archived"}} {
		if _, err := s.Create(in); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := s.StartSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	codes := func(q index.Query) []string {
		t.Helper()
		tickets, err := s.Tickets(q)
		if err != nil {
			t.Fatal(err)
		}
		var out []string
		for _, ticket := range tickets {
			out = append(out, ticket.Code)
		}
		return out
	}
	if got := codes(index.Query{Sprints: []string{""}}); !slices.Equal(got, []string{"ABC-0003", "ABC-0004"}) {
		t.Errorf("no sprint: %v", got)
	}
	if got := codes(index.Query{Sprints: []string{"", two.Code}}); !slices.Equal(got, []string{"ABC-0002", "ABC-0003", "ABC-0004"}) {
		t.Errorf("no sprint or %s: %v", two.Code, got)
	}
	if got := codes(index.Query{Sprints: []string{"current"}}); !slices.Equal(got, []string{"ABC-0001"}) {
		t.Errorf("current: %v", got)
	}
	if got := codes(index.Query{Sprints: []string{""}, All: true}); !slices.Equal(got, []string{"ABC-0003", "ABC-0004", "ABC-0005"}) {
		t.Errorf("all: %v", got)
	}
}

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
	if file := read(t, s, ticket.Path); !strings.HasSuffix(file, "---\n\nRead the config once.\n") || strings.Contains(file, "### Goal") {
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

func TestCreateInAColumnPutsTheTicketAtTheBottomOfItsLane(t *testing.T) {
	s := setup(t)
	for _, title := range []string{"Cache the config", "Fix the parser"} {
		if _, err := s.Create(NewTicket{Title: title, Column: "todo"}); err != nil {
			t.Fatal(err)
		}
	}
	top := 0
	if _, err := s.Move("ABC-0002", "todo", &top); err != nil {
		t.Fatal(err)
	}
	third, err := s.Create(NewTicket{Title: "Write the docs", Column: "todo"})
	if err != nil {
		t.Fatal(err)
	}
	if third.Column != "todo" || third.Path != "docs/dev/todo/ABC-0003/ABC-0003-ticket-write-the-docs.md" {
		t.Fatalf("got %+v", third)
	}
	lane, err := s.List(index.Query{Columns: []string{"todo"}})
	if err != nil {
		t.Fatal(err)
	}
	var codes []string
	for _, l := range lane {
		codes = append(codes, l.Code)
	}
	if !slices.Equal(codes, []string{"ABC-0002", "ABC-0001", "ABC-0003"}) {
		t.Errorf("lane %v", codes)
	}
	done, err := s.Create(NewTicket{Title: "Ship it", Column: "done"})
	if err != nil {
		t.Fatal(err)
	}
	if file := read(t, s, done.Path); !strings.Contains(file, "resolved: 2026-10-27T14:02:00+08:00\n") {
		t.Errorf("not stamped resolved:\n%s", file)
	}
	_, err = s.Create(NewTicket{Title: "Lost", Column: "doing"})
	if f := fail.As(err); err == nil || f.Kind != fail.Validation || f.Message != `column "doing" is not valid` || f.Hint != "did you mean done?" {
		t.Errorf("unknown column: %v (hint %q)", err, f.Hint)
	}
}

func TestDocKindsListsTheKindsOfEveryTicketsDocuments(t *testing.T) {
	s := setup(t)
	for _, title := range []string{"Cache the config", "Fix the parser"} {
		if _, err := s.Create(NewTicket{Title: title}); err != nil {
			t.Fatal(err)
		}
	}
	for _, d := range [][2]string{{"ABC-0001", "spec"}, {"ABC-0001", "plan"}, {"ABC-0002", "design"}, {"ABC-0002", "spec"}} {
		if _, _, err := s.Doc(d[0], d[1]); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := s.Archive("ABC-0002"); err != nil {
		t.Fatal(err)
	}
	kinds, err := s.DocKinds()
	if err != nil || !slices.Equal(kinds, []string{"design", "plan", "spec"}) {
		t.Errorf("kinds %v %v", kinds, err)
	}
}

func TestAWriteNamingARenamedPriorityIsRefusedWithTheNewName(t *testing.T) {
	s := setup(t)
	for old, now := range map[string]string{"Highest": "Critical", "Lowest": "Trivial"} {
		_, err := s.Create(NewTicket{Title: "A", Priority: old})
		if f := fail.As(err); f.Kind != fail.Validation || f.Message != `priority "`+old+`" is not valid` || f.Hint != "use "+now {
			t.Errorf("create %s: got %v (hint %q)", old, err, f.Hint)
		}
		ticket, err := s.Create(NewTicket{Title: "B", Priority: now})
		if err != nil || ticket.Priority != now {
			t.Fatalf("create %s: %+v %v", now, ticket, err)
		}
		if _, err := s.Update(ticket.Code, Edit{Priority: &old}); fail.As(err).Hint != "use "+now {
			t.Errorf("update %s: got %v", old, err)
		}
	}
}

func TestAFileWithAnOldPriorityNameReadsAsTheNewOne(t *testing.T) {
	s := setup(t)
	writeFile(t, s, "docs/dev/todo/ABC-0001/ABC-0001-ticket-old-top.md", "---\ntitle: Old top\npriority: Highest\n---\n")
	writeFile(t, s, "docs/dev/todo/ABC-0002/ABC-0002-ticket-old-bottom.md", "---\ntitle: Old bottom\npriority: Lowest\n---\n")
	if _, err := s.ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	for code, want := range map[string]string{"ABC-0001": "Critical", "ABC-0002": "Trivial"} {
		if got, err := s.Get(code); err != nil || got.Priority != want {
			t.Errorf("%s: got %+v %v, want %s", code, got, err, want)
		}
	}
}

func TestRankRunsFromCriticalToTrivial(t *testing.T) {
	for priority, want := range map[string]int{"Critical": 1, "Highest": 1, "High": 2, "Medium": 3, "Low": 4, "Trivial": 5, "Lowest": 5, "": 3} {
		if got := Rank(priority); got != want {
			t.Errorf("%q: got %d, want %d", priority, got, want)
		}
	}
}

func TestEverySprintAnswerHasTheHashOfItsFile(t *testing.T) {
	s := setup(t)
	fileHash := func(path string) string {
		t.Helper()
		data, err := os.ReadFile(s.abs(path))
		if err != nil {
			t.Fatal(err)
		}
		return store.HashBytes(data)
	}
	planned, err := s.NewSprint(SprintInput{Name: "One", Goal: "Ship it."})
	if err != nil || planned.Hash == "" || planned.Hash != fileHash(planned.Path) {
		t.Fatalf("planned %+v %v", planned, err)
	}
	all, err := s.Sprints()
	if err != nil || len(all) != 1 || all[0].Hash != planned.Hash {
		t.Errorf("list %+v %v", all, err)
	}
	shown, err := s.Sprint(planned.Code)
	if err != nil || shown.Hash != planned.Hash {
		t.Errorf("show %+v %v", shown, err)
	}
	started, err := s.StartSprint(planned.Code)
	if err != nil || started.Hash == planned.Hash || started.Hash != fileHash(started.Path) {
		t.Errorf("start %+v %v", started, err)
	}
	completed, err := s.CompleteSprint(planned.Code)
	if err != nil || completed.Hash == started.Hash || completed.Hash != fileHash(completed.Path) {
		t.Errorf("complete %+v %v", completed, err)
	}
}

// wantRefusal fails the test unless err is a validation error with the given message and hint.
func wantRefusal(t *testing.T, err error, message, hint string) {
	t.Helper()
	if err == nil {
		t.Errorf("no error, want %q", message)
		return
	}
	if f := fail.As(err); f.Kind != fail.Validation || f.Message != message || f.Hint != hint {
		t.Errorf("got %v (hint %q), want %q (hint %q)", err, f.Hint, message, hint)
	}
}

func str(v string) *string { return &v }

func TestEditSprintChangesTheFieldsEachStateAllows(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "Checkout polish", Goal: "Ship checkout.", Start: "2026-11-02", End: "2026-11-13"})
	if err != nil {
		t.Fatal(err)
	}

	// A planned sprint changes every field and keeps its file name.
	got, err := s.EditSprint(one.Code, SprintEdit{Name: str("Checkout and cart"), Goal: str("Ship checkout and cart."), Start: str("2026-11-03"), End: str("2026-11-16"), ExpectedHash: one.Hash})
	if err != nil || got.Name != "Checkout and cart" || got.Goal != "Ship checkout and cart." || got.Start != "2026-11-03" || got.End != "2026-11-16" || got.Path != one.Path || got.Hash == one.Hash {
		t.Fatalf("planned edit %+v %v", got, err)
	}
	data, err := os.ReadFile(s.abs(got.Path))
	if err != nil || !strings.Contains(string(data), "\n## Goal\n\nShip checkout and cart.\n\n## Retro\n") || !strings.Contains(string(data), "name: Checkout and cart\n") {
		t.Errorf("file %q %v", data, err)
	}
	cleared, err := s.EditSprint(one.Code, SprintEdit{Start: str(""), End: str(""), Goal: str("")})
	if err != nil || cleared.Start != "" || cleared.End != "" || cleared.Goal != "" {
		t.Fatalf("cleared %+v %v", cleared, err)
	}
	if _, err := s.EditSprint(one.Code, SprintEdit{Start: str("2026-11-03"), End: str("2026-11-16")}); err != nil {
		t.Fatal(err)
	}

	// An active sprint changes name, goal, end and a start on or before today.
	s.Now = func() time.Time { return time.Date(2026, 11, 10, 9, 0, 0, 0, time.UTC) }
	if _, err := s.StartSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	got, err = s.EditSprint(one.Code, SprintEdit{Start: str("2026-11-04")})
	if err != nil || got.Start != "2026-11-04" || got.End != "2026-11-16" {
		t.Fatalf("active start edit %+v %v", got, err)
	}
	got, err = s.EditSprint(one.Code, SprintEdit{Start: str("2026-11-10")})
	if err != nil || got.Start != "2026-11-10" {
		t.Fatalf("a start of today %+v %v", got, err)
	}
	got, err = s.EditSprint("current", SprintEdit{Name: str("Checkout"), Start: str("2026-11-03"), End: str("2026-11-20")})
	if err != nil || got.Name != "Checkout" || got.Start != "2026-11-03" || got.End != "2026-11-20" {
		t.Fatalf("active edit %+v %v", got, err)
	}
	_, err = s.EditSprint(one.Code, SprintEdit{Start: str("2026-11-11")})
	wantRefusal(t, err, "start 2026-11-11 is after today", "an active sprint has already started")
	_, err = s.EditSprint(one.Code, SprintEdit{Start: str("2026-11-21")})
	wantRefusal(t, err, "end 2026-11-20 is before start 2026-11-21", "")
	_, err = s.EditSprint(one.Code, SprintEdit{Start: str("")})
	wantRefusal(t, err, "start date is required for an active sprint", "")
	_, err = s.EditSprint(one.Code, SprintEdit{End: str("")})
	wantRefusal(t, err, "end date is required for an active sprint", "")
	_, err = s.EditSprint(one.Code, SprintEdit{End: str("2026-11-01")})
	wantRefusal(t, err, "end 2026-11-01 is before start 2026-11-03", "")

	// An active sprint that holds a start after today still changes its end.
	s.Now = func() time.Time { return time.Date(2026, 11, 1, 9, 0, 0, 0, time.UTC) }
	got, err = s.EditSprint(one.Code, SprintEdit{End: str("2026-11-18")})
	if err != nil || got.Start != "2026-11-03" || got.End != "2026-11-18" {
		t.Fatalf("end edit with a later stored start %+v %v", got, err)
	}
	got, err = s.EditSprint(one.Code, SprintEdit{Start: str("2026-11-03"), End: str("2026-11-20")})
	if err != nil || got.End != "2026-11-20" {
		t.Fatalf("the start it already has is no change %+v %v", got, err)
	}
	s.Now = func() time.Time { return time.Date(2026, 11, 10, 9, 0, 0, 0, time.UTC) }

	// A closed sprint changes name and goal and keeps its dates.
	if _, err := s.CompleteSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	_, err = s.EditSprint(one.Code, SprintEdit{End: str("2026-11-30")})
	wantRefusal(t, err, "SPRINT-0001 is closed", "a closed sprint keeps its dates")
	_, err = s.EditSprint(one.Code, SprintEdit{Start: str("2026-11-01")})
	wantRefusal(t, err, "SPRINT-0001 is closed", "a closed sprint keeps its dates")
	got, err = s.EditSprint(one.Code, SprintEdit{Goal: str("Shipped."), End: str("2026-11-20")})
	if err != nil || got.Goal != "Shipped." || got.End != "2026-11-20" || got.State != "closed" {
		t.Fatalf("closed edit %+v %v", got, err)
	}
}

func TestEditSprintKeepsTheScopeListsAndTheRetro(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "Checkout polish", Goal: "Ship checkout.", Start: "2026-11-02", End: "2026-11-13"})
	if err != nil {
		t.Fatal(err)
	}
	a, err := s.Create(NewTicket{Title: "A", Sprint: one.Code})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.StartSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	s.Now = func() time.Time { return time.Date(2026, 11, 10, 9, 0, 0, 0, time.UTC) }
	b, err := s.Create(NewTicket{Title: "B", Sprint: one.Code})
	if err != nil {
		t.Fatal(err)
	}
	path := s.abs(one.Path)
	scope := func(data []byte) string {
		var kept []string
		for _, line := range strings.Split(string(data), "\n") {
			if strings.Contains(line, a.Code) || strings.Contains(line, b.Code) || strings.HasPrefix(line, "committed:") || strings.HasPrefix(line, "added:") {
				kept = append(kept, line)
			}
		}
		return strings.Join(kept, "\n")
	}
	beforeStart, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(scope(beforeStart), "added:") || !strings.Contains(scope(beforeStart), b.Code) {
		t.Fatalf("the sprint file has no added entry: %q", beforeStart)
	}
	if _, err := s.EditSprint(one.Code, SprintEdit{Start: str("2026-11-03")}); err != nil {
		t.Fatal(err)
	}
	afterStart, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(afterStart), "start: 2026-11-03") || scope(beforeStart) != scope(afterStart) {
		t.Errorf("start edit changed the scope lists:\nbefore %q\nafter  %q", scope(beforeStart), scope(afterStart))
	}
	if _, err := s.CompleteSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(strings.TrimRight(string(data), "\n")+"\nThe retro line.\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	before, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	got, err := s.EditSprint(one.Code, SprintEdit{Name: str("Checkout and cart"), Goal: str("Ship checkout and cart.")})
	if err != nil || got.Path != one.Path {
		t.Fatalf("edit %+v %v", got, err)
	}
	after, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	list := func(data []byte) string {
		var kept []string
		for _, line := range strings.Split(string(data), "\n") {
			if strings.Contains(line, a.Code) || strings.HasPrefix(line, "committed:") || strings.HasPrefix(line, "moved:") || strings.HasPrefix(line, "completed:") {
				kept = append(kept, line)
			}
		}
		return strings.Join(kept, "\n")
	}
	if list(before) == "" || list(before) != list(after) {
		t.Errorf("scope lists changed:\nbefore %q\nafter  %q", list(before), list(after))
	}
	if !strings.HasSuffix(string(after), "\n## Retro\nThe retro line.\n") {
		t.Errorf("retro line lost: %q", after)
	}
	if !strings.Contains(string(after), "name: Checkout and cart\n") || !strings.Contains(string(after), "\n## Goal\n\nShip checkout and cart.\n") {
		t.Errorf("edit not written: %q", after)
	}
}

func TestEditSprintRefusesBadInputAndStaleHashes(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One", Start: "2026-11-16"})
	if err != nil {
		t.Fatal(err)
	}
	for _, c := range []struct {
		edit    SprintEdit
		message string
	}{
		{SprintEdit{Name: str("  ")}, "sprint name is required"},
		{SprintEdit{Start: str("soon")}, `start "soon" is not a YYYY-MM-DD date`},
		{SprintEdit{End: str("2026-13-40")}, `end "2026-13-40" is not a YYYY-MM-DD date`},
		{SprintEdit{End: str("2026-11-01")}, "end 2026-11-01 is before start 2026-11-16"},
	} {
		_, err := s.EditSprint(one.Code, c.edit)
		wantRefusal(t, err, c.message, "")
	}

	changed, err := s.EditSprint(one.Code, SprintEdit{Goal: str("Ship it.")})
	if err != nil {
		t.Fatal(err)
	}
	_, err = s.EditSprint(one.Code, SprintEdit{Name: str("Two"), ExpectedHash: one.Hash})
	if f := fail.As(err); err == nil || f.Kind != fail.Conflict || f.Message != "SPRINT-0001 changed since it was read" || f.Hint != "its current hash is "+changed.Hash {
		t.Errorf("stale hash: %v", err)
	}
	if got, _ := s.Sprint(one.Code); got.Name != "One" {
		t.Errorf("the refused edit renamed the sprint to %q", got.Name)
	}

	_, err = s.EditSprint("SPRINT-0010", SprintEdit{Name: str("Two")})
	if f := fail.As(err); err == nil || f.Kind != fail.NotFound || f.Hint != "did you mean SPRINT-0001?" {
		t.Errorf("unknown sprint: %v", err)
	}
	_, err = s.EditSprint("current", SprintEdit{Name: str("Two")})
	wantRefusal(t, err, "no active sprint", "run diskette sprint start SPRINT")

	// Fields sent with the values they have change nothing, so the file is not written.
	path := s.abs(one.Path)
	old := time.Date(2026, 10, 1, 9, 0, 0, 0, time.UTC)
	if err := os.Chtimes(path, old, old); err != nil {
		t.Fatal(err)
	}
	same, err := s.EditSprint(one.Code, SprintEdit{Name: str("One"), Goal: str("Ship it."), Start: str("2026-11-16"), ExpectedHash: changed.Hash})
	if err != nil || same.Hash != changed.Hash {
		t.Fatalf("no change %+v %v", same, err)
	}
	if info, err := os.Stat(path); err != nil || !info.ModTime().Equal(old) {
		t.Errorf("the file was rewritten: %v %v", info, err)
	}
}

func parseRankRows(spec string) []rankRow {
	var rows []rankRow
	for _, f := range strings.Fields(strings.Trim(spec, "[]")) {
		code, rank, _ := strings.Cut(strings.TrimSuffix(f, ","), ":")
		row := rankRow{code: code}
		if rank != "-" {
			n, _ := strconv.Atoi(rank)
			row.rank = &n
		}
		rows = append(rows, row)
	}
	return rows
}

func TestPlanRanks(t *testing.T) {
	cases := []struct {
		name string
		rows string
		code string
		pos  int
		want map[string]int
	}{
		{"midpoint", "[A:1024, B:2048, C:3072]", "C", 1, map[string]int{"C": 1536}},
		{"top", "[A:1024, B:2048]", "B", 0, map[string]int{"B": 512}},
		{"after the last ranked row", "[A:1024, B:2048, C:3072]", "A", 2, map[string]int{"A": 4096}},
		{"among unranked rows ranks the rows above", "[A:-, B:-, C:-, D:-]", "D", 2, map[string]int{"A": 1024, "B": 2048, "D": 3072}},
		{"mixed, between two ranked rows", "[A:1024, B:2048, C:-, D:-]", "D", 1, map[string]int{"D": 1536}},
		{"mixed, past the unranked rows above it", "[A:1024, B:2048, C:-, D:-, E:-]", "E", 3, map[string]int{"C": 3072, "E": 4096}},
		{"no room", "[A:1, B:2, C:3]", "C", 1, map[string]int{"A": 1024, "C": 2048, "B": 3072}},
		{"no room with an unranked mover", "[A:1, B:2, C:-]", "C", 1, map[string]int{"A": 1024, "C": 2048, "B": 3072}},
		{"no room leaves the unranked tail", "[A:5, B:6, C:7, D:-, E:-]", "E", 1, map[string]int{"A": 1024, "E": 2048, "B": 3072, "C": 4096}},
		{"widens to a bounded right side", "[A:1000, B:1001, C:3000, D:9000]", "C", 1, map[string]int{"A": 2250, "C": 4500, "B": 6750}},
		{"the very top with rank 1 above nothing", "[A:1, B:2]", "B", 0, map[string]int{"B": 1024, "A": 2048}},
		{"the very bottom", "[A:1024, B:1025]", "A", 1, map[string]int{"A": 2049}},
		{"unranked below the spot", "[A:5, B:6, C:-]", "C", 1, map[string]int{"A": 1024, "C": 2048, "B": 3072}},
		{"the same place, ranked", "[A:1024, B:2048, C:3072]", "B", 1, map[string]int{}},
		{"the same place, unranked", "[A:-, B:-]", "B", 1, map[string]int{}},
		{"a position past the end clamps", "[A:1024, B:2048]", "A", 99, map[string]int{"A": 3072}},
		{"equal ranks order by code", "[A:1024, B:1024, C:2048]", "C", 1, map[string]int{"B": 3072}},
		{"from another group into a ranked group", "[A:1024, B:2048]", "X", 1, map[string]int{"X": 1536}},
		{"into an empty group", "[]", "X", 0, map[string]int{"X": 1024}},
		{"into an unranked group", "[A:-, B:-]", "X", 1, map[string]int{"A": 1024, "X": 2048}},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			if got := planRanks(parseRankRows(c.rows), c.code, c.pos); !maps.Equal(got, c.want) {
				t.Errorf("%s: move %s to %d gave %v, want %v", c.rows, c.code, c.pos, got, c.want)
			}
		})
	}
}

// sprintOfThree makes a sprint holding three tickets and returns its code and theirs, in code order.
func sprintOfThree(t *testing.T, s *Service) (string, []string) {
	t.Helper()
	sp, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	var codes []string
	for _, title := range []string{"A", "B", "C"} {
		tk, err := s.Create(NewTicket{Title: title, Sprint: sp.Code})
		if err != nil {
			t.Fatal(err)
		}
		codes = append(codes, tk.Code)
	}
	return sp.Code, codes
}

// writeRank puts a rank line into a ticket's file and refreshes the index.
func writeRank(t *testing.T, s *Service, code string, rank int) {
	t.Helper()
	tk, err := s.Get(code)
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(s.Config().Dir, filepath.FromSlash(tk.Path))
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	text := strings.Replace(string(data), "---\n", "---\nrank: "+strconv.Itoa(rank)+"\n", 1)
	if err := os.WriteFile(path, []byte(text), 0o644); err != nil {
		t.Fatal(err)
	}
	if _, err := s.ix.Refresh(); err != nil {
		t.Fatal(err)
	}
}

func TestInsertAt(t *testing.T) {
	cases := []struct {
		name     string
		rows     string
		view     []string
		code     string
		pos      int
		wantAt   int
		wantSame bool
	}{
		{"before the view member at the place", "[A:1024, B:2048, C:3072, D:4096]", []string{"A", "C"}, "D", 1, 2, false},
		{"after the view's last member", "[A:1024, B:2048, C:3072, D:4096]", []string{"B", "C"}, "A", 2, 2, false},
		{"an empty view goes to the end", "[A:1024, B:2048, C:3072, D:4096]", []string{}, "X", 0, 4, false},
		{"a position past the end clamps", "[A:1024, B:2048, C:3072, D:4096]", []string{"B", "C"}, "A", 99, 2, false},
		{"the current place", "[A:1024, B:2048, C:3072, D:4096]", []string{"A", "C", "D"}, "D", 2, 0, true},
		{"the code is in another view", "[A:1024, B:2048, C:3072]", []string{"A", "C"}, "B", 2, 2, false},
		{"an empty view with the code in the order", "[A:1024, B:2048, C:3072]", []string{}, "A", 0, 0, true},
		{"every view member precedes the code", "[A:1024, B:2048, C:3072]", []string{"A", "B"}, "C", 2, 0, true},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			at, same := insertAt(parseRankRows(c.rows), c.view, c.code, c.pos)
			if at != c.wantAt || same != c.wantSame {
				t.Errorf("insertAt gave (%d, %v), want (%d, %v)", at, same, c.wantAt, c.wantSame)
			}
		})
	}
}

// laneOf lists the codes of a column's lane in order.
func laneOf(t *testing.T, s *Service, column string) []string {
	t.Helper()
	lane, err := s.laneCodes(column)
	if err != nil {
		t.Fatal(err)
	}
	return lane
}

// placed is a ticket for placeTickets: the column it is in and its rank, 0 for none.
type placed struct {
	column string
	rank   int
}

// placeTickets creates one ticket per entry, ABC-0001 on, in its column and with its rank.
func placeTickets(t *testing.T, s *Service, tickets ...placed) {
	t.Helper()
	for i, p := range tickets {
		tk, err := s.Create(NewTicket{Title: "T" + strconv.Itoa(i)})
		if err != nil {
			t.Fatal(err)
		}
		if _, err := s.Move(tk.Code, p.column, nil); err != nil {
			t.Fatal(err)
		}
		if p.rank > 0 {
			writeRank(t, s, tk.Code, p.rank)
		}
	}
}

func TestPlaceBetweenNeighboursWritesOneFile(t *testing.T) {
	start := func() *Service {
		s := setup(t)
		placeTickets(t, s, placed{"todo", 1024}, placed{"done", 2048}, placed{"todo", 3072})
		return s
	}
	s := start()
	before := snapshot(t, s)
	zero := 0
	if _, err := s.Move("ABC-0003", "todo", &zero); err != nil {
		t.Fatal(err)
	}
	if got := laneOf(t, s, "todo"); !slices.Equal(got, []string{"ABC-0003", "ABC-0001"}) {
		t.Errorf("lane %v", got)
	}
	wantRank(t, s, "ABC-0003", 512)
	wantRank(t, s, "ABC-0002", 2048)
	if got := changed(before, snapshot(t, s)); !slices.Equal(got, []string{fileOf(t, s, "ABC-0003")}) {
		t.Errorf("changed %v", got)
	}

	s = start()
	before = snapshot(t, s)
	one := 1
	if _, err := s.Move("ABC-0001", "todo", &one); err != nil {
		t.Fatal(err)
	}
	if got := laneOf(t, s, "todo"); !slices.Equal(got, []string{"ABC-0003", "ABC-0001"}) {
		t.Errorf("lane %v", got)
	}
	wantRank(t, s, "ABC-0001", 4096)
	if got := changed(before, snapshot(t, s)); !slices.Equal(got, []string{fileOf(t, s, "ABC-0001")}) {
		t.Errorf("changed %v", got)
	}
}

func TestPlaceAmongUnrankedRanksOnlyTheTicketsAbove(t *testing.T) {
	s := setup(t)
	placeTickets(t, s, placed{"todo", 0}, placed{"todo", 0}, placed{"todo", 0}, placed{"todo", 0}, placed{"todo", 0})
	before := snapshot(t, s)
	two := 2
	if _, err := s.Move("ABC-0005", "todo", &two); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, "ABC-0001", 1024)
	wantRank(t, s, "ABC-0002", 2048)
	wantRank(t, s, "ABC-0005", 3072)
	for _, code := range []string{"ABC-0003", "ABC-0004"} {
		if rankOf(t, s, code) != nil {
			t.Errorf("%s was ranked", code)
		}
	}
	if got := laneOf(t, s, "todo"); !slices.Equal(got, []string{"ABC-0001", "ABC-0002", "ABC-0005", "ABC-0003", "ABC-0004"}) {
		t.Errorf("lane %v", got)
	}
	want := []string{fileOf(t, s, "ABC-0001"), fileOf(t, s, "ABC-0002"), fileOf(t, s, "ABC-0005")}
	slices.Sort(want)
	if got := changed(before, snapshot(t, s)); !slices.Equal(got, want) {
		t.Errorf("changed %v, want %v", got, want)
	}
}

func TestPlaceWithNoGapRespacesTheWholeOrderAndKeepsEveryView(t *testing.T) {
	s := setup(t)
	placeTickets(t, s, placed{"todo", 1}, placed{"todo", 2}, placed{"done", 2}, placed{"todo", 3})
	one := 1
	if _, err := s.Move("ABC-0004", "todo", &one); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, "ABC-0001", 1024)
	wantRank(t, s, "ABC-0004", 2048)
	wantRank(t, s, "ABC-0002", 3072)
	wantRank(t, s, "ABC-0003", 4096)
	if got := laneOf(t, s, "todo"); !slices.Equal(got, []string{"ABC-0001", "ABC-0004", "ABC-0002"}) {
		t.Errorf("lane %v", got)
	}
}

func TestAFourteenMoveRunIntoOneSpotWritesAWindowAndKeepsTheOrder(t *testing.T) {
	s := setup(t)
	var tickets []placed
	for i := 1; i <= 40; i++ {
		tickets = append(tickets, placed{"todo", i * 1024})
	}
	placeTickets(t, s, tickets...)
	model := laneOf(t, s, "todo")
	for n := range 14 {
		before := snapshot(t, s)
		last := model[len(model)-1]
		pos := 20
		if _, err := s.Move(last, "todo", &pos); err != nil {
			t.Fatal(err)
		}
		model = slices.Insert(model[:len(model)-1], pos, last)
		if got := changed(before, snapshot(t, s)); len(got) > 8 {
			t.Errorf("move %d changed %d files: %v", n+1, len(got), got)
		}
		list, err := s.List(index.Query{Columns: []string{"todo"}})
		if err != nil {
			t.Fatal(err)
		}
		var codes []string
		for _, l := range list {
			codes = append(codes, l.Code)
		}
		if !slices.Equal(codes, model) {
			t.Fatalf("move %d: lane %v, want %v", n+1, codes, model)
		}
	}
}

func TestARespaceAtTheVeryTopKeepsTheRestInPlace(t *testing.T) {
	s := setup(t)
	placeTickets(t, s, placed{"todo", 1}, placed{"todo", 2048}, placed{"todo", 3072})
	before := snapshot(t, s)
	zero := 0
	if _, err := s.Move("ABC-0003", "todo", &zero); err != nil {
		t.Fatal(err)
	}
	if got, want := changed(before, snapshot(t, s)), []string{"ABC-0001-ticket-t0.md", "ABC-0003-ticket-t2.md"}; !slices.Equal(got, want) {
		t.Errorf("changed %v, want %v", got, want)
	}
	wantRank(t, s, "ABC-0003", 682)
	wantRank(t, s, "ABC-0001", 1365)
	if got := laneOf(t, s, "todo"); !slices.Equal(got, []string{"ABC-0003", "ABC-0001", "ABC-0002"}) {
		t.Errorf("lane %v", got)
	}
}

func TestPlaceOnTheCurrentPlaceWritesNothing(t *testing.T) {
	s := setup(t)
	placeTickets(t, s, placed{"todo", 1024}, placed{"done", 2048}, placed{"todo", 3072})
	before := snapshot(t, s)
	one := 1
	if _, err := s.Move("ABC-0003", "todo", &one); err != nil {
		t.Fatal(err)
	}
	if after := snapshot(t, s); !maps.Equal(before, after) {
		t.Errorf("changed %v", changed(before, after))
	}
}

func TestPlaceOfAPartlyReadNeighbourFailsBeforeAnyWrite(t *testing.T) {
	s := laneWithAPartlyReadMiddle(t)
	before := snapshot(t, s)
	end := 2
	if _, err := s.Move("ABC-0003", "todo", &end); fail.As(err).Kind != fail.Validation {
		t.Fatalf("got %v", err)
	}
	if after := snapshot(t, s); !maps.Equal(before, after) {
		t.Errorf("changed %v", changed(before, after))
	}
}

func rankOf(t *testing.T, s *Service, code string) *int {
	t.Helper()
	tk, err := s.Get(code)
	if err != nil {
		t.Fatal(err)
	}
	return tk.Rank
}

func at(n int) *int { return &n }

func wantRank(t *testing.T, s *Service, code string, want int) {
	t.Helper()
	if got := rankOf(t, s, code); got == nil || *got != want {
		t.Errorf("%s rank %v, want %d", code, got, want)
	}
}

// sprintWith makes a sprint holding n tickets and returns its code and theirs, in code order.
func sprintWith(t *testing.T, s *Service, name string, n int) (string, []string) {
	t.Helper()
	sp, err := s.NewSprint(SprintInput{Name: name})
	if err != nil {
		t.Fatal(err)
	}
	var codes []string
	for i := range n {
		tk, err := s.Create(NewTicket{Title: "T" + strconv.Itoa(i), Sprint: sp.Code})
		if err != nil {
			t.Fatal(err)
		}
		codes = append(codes, tk.Code)
	}
	return sp.Code, codes
}

func rankedSprintOfThree(t *testing.T, s *Service) []string {
	t.Helper()
	_, codes := sprintWith(t, s, "One", 3)
	for i, c := range codes {
		writeRank(t, s, c, (i+1)*1024)
	}
	return codes
}

func fileOf(t *testing.T, s *Service, code string) string {
	t.Helper()
	tk, err := s.Get(code)
	if err != nil {
		t.Fatal(err)
	}
	return filepath.Base(tk.Path)
}

func TestPositionBetweenTwoRankedRowsWritesOneFile(t *testing.T) {
	s := setup(t)
	codes := rankedSprintOfThree(t, s)
	before := snapshot(t, s)
	if _, err := s.Update(codes[2], Edit{Position: at(1)}); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, codes[2], 1536)
	if got := changed(before, snapshot(t, s)); !slices.Equal(got, []string{fileOf(t, s, codes[2])}) {
		t.Errorf("changed %v", got)
	}
}

func TestPositionAtTheTop(t *testing.T) {
	s := setup(t)
	codes := rankedSprintOfThree(t, s)
	before := snapshot(t, s)
	if _, err := s.Update(codes[2], Edit{Position: at(0)}); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, codes[2], 512)
	if got := changed(before, snapshot(t, s)); len(got) != 1 {
		t.Errorf("changed %v", got)
	}
}

func TestPositionAfterTheLastRankedRow(t *testing.T) {
	s := setup(t)
	codes := rankedSprintOfThree(t, s)
	before := snapshot(t, s)
	if _, err := s.Update(codes[0], Edit{Position: at(2)}); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, codes[0], 4096)
	if got := changed(before, snapshot(t, s)); len(got) != 1 {
		t.Errorf("changed %v", got)
	}
}

func TestPositionAmongUnrankedRowsRanksTheRowsAbove(t *testing.T) {
	s := setup(t)
	_, codes := sprintWith(t, s, "One", 4)
	before := snapshot(t, s)
	if _, err := s.Update(codes[3], Edit{Position: at(2)}); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, codes[0], 1024)
	wantRank(t, s, codes[1], 2048)
	wantRank(t, s, codes[3], 3072)
	if rankOf(t, s, codes[2]) != nil {
		t.Errorf("the third row was ranked")
	}
	want := []string{fileOf(t, s, codes[0]), fileOf(t, s, codes[1]), fileOf(t, s, codes[3])}
	if got := changed(before, snapshot(t, s)); !slices.Equal(got, want) {
		t.Errorf("changed %v, want %v", got, want)
	}
}

func TestPositionWithNoRoomRenumbersTheGroup(t *testing.T) {
	s := setup(t)
	_, codes := sprintWith(t, s, "One", 3)
	for i, c := range codes {
		writeRank(t, s, c, i+1)
	}
	if _, err := s.Update(codes[2], Edit{Position: at(1)}); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, codes[0], 1024)
	wantRank(t, s, codes[2], 2048)
	wantRank(t, s, codes[1], 3072)
}

func TestPositionOnTheCurrentPlaceWritesNothing(t *testing.T) {
	s := setup(t)
	codes := rankedSprintOfThree(t, s)
	before := snapshot(t, s)
	got, err := s.Update(codes[1], Edit{Position: at(1)})
	if err != nil || got.Code != codes[1] {
		t.Fatalf("%+v %v", got, err)
	}
	if after := snapshot(t, s); !maps.Equal(before, after) {
		t.Errorf("changed %v", changed(before, after))
	}
}

func listedCodes(t *testing.T, s *Service, sprint string) []string {
	t.Helper()
	tickets, err := s.List(index.Query{Sprints: []string{sprint}})
	if err != nil {
		t.Fatal(err)
	}
	var codes []string
	for _, tk := range tickets {
		codes = append(codes, tk.Code)
	}
	return codes
}

func TestPositionThatOnlyRenumbersTheNeighboursStillWritesThem(t *testing.T) {
	s := setup(t)
	sprint, codes := sprintWith(t, s, "One", 3)
	for i, r := range []int{1024, 1024, 2048} {
		writeRank(t, s, codes[i], r)
	}
	before := snapshot(t, s)
	if _, err := s.Update(codes[2], Edit{Position: at(1)}); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, codes[1], 3072)
	wantRank(t, s, codes[2], 2048)
	if got, want := listedCodes(t, s, sprint), []string{codes[0], codes[2], codes[1]}; !slices.Equal(got, want) {
		t.Errorf("order %v, want %v", got, want)
	}
	if got := changed(before, snapshot(t, s)); !slices.Contains(got, fileOf(t, s, codes[1])) {
		t.Errorf("changed %v", got)
	}
}

func TestPositionInACrowdedGapRenumbersTheNeighboursAndKeepsTheTicketRank(t *testing.T) {
	s := setup(t)
	sprint, codes := sprintWith(t, s, "One", 4)
	for i, r := range []int{1024, 2048, 2049, 3072} {
		writeRank(t, s, codes[i], r)
	}
	before := snapshot(t, s)
	if _, err := s.Update(codes[3], Edit{Position: at(2)}); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, codes[2], 4096)
	wantRank(t, s, codes[3], 3072)
	if got, want := listedCodes(t, s, sprint), []string{codes[0], codes[1], codes[3], codes[2]}; !slices.Equal(got, want) {
		t.Errorf("order %v, want %v", got, want)
	}
	if got := changed(before, snapshot(t, s)); !slices.Contains(got, fileOf(t, s, codes[2])) {
		t.Errorf("changed %v", got)
	}
}

func TestAnEditWithNoFieldsStillStampsUpdated(t *testing.T) {
	s := setup(t)
	_, codes := sprintWith(t, s, "One", 1)
	before := snapshot(t, s)
	s.Now = func() time.Time { return time.Date(2026, 10, 28, 9, 0, 0, 0, time.UTC) }
	if _, err := s.Update(codes[0], Edit{}); err != nil {
		t.Fatal(err)
	}
	if got := changed(before, snapshot(t, s)); !slices.Equal(got, []string{fileOf(t, s, codes[0])}) {
		t.Errorf("changed %v", got)
	}
}

func TestSprintChangeKeepsTheRank(t *testing.T) {
	s := setup(t)
	one, codes := sprintWith(t, s, "One", 1)
	two, err := s.NewSprint(SprintInput{Name: "Two"})
	if err != nil {
		t.Fatal(err)
	}
	writeRank(t, s, codes[0], 1024)
	if _, err := s.Update(codes[0], Edit{Sprint: &one}); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, codes[0], 1024)
	moved, err := s.Update(codes[0], Edit{Sprint: &two.Code})
	if err != nil {
		t.Fatal(err)
	}
	if moved.Rank == nil || *moved.Rank != 1024 || !strings.Contains(read(t, s, moved.Path), "rank: 1024") {
		t.Errorf("rank after a sprint change: %v", moved.Rank)
	}
}

func TestMoveWithNoPositionLeavesTheOrderAlone(t *testing.T) {
	s := setup(t)
	placeTickets(t, s, placed{"backlog", 0}, placed{"backlog", 0}, placed{"backlog", 0})
	order := func() []string {
		list, err := s.List(index.Query{All: true})
		if err != nil {
			t.Fatal(err)
		}
		var codes []string
		for _, tk := range list {
			codes = append(codes, tk.Code)
		}
		return codes
	}
	want := order()
	before := snapshot(t, s)
	if _, err := s.Move("ABC-0001", "todo", nil); err != nil {
		t.Fatal(err)
	}
	if got := order(); !slices.Equal(got, want) {
		t.Errorf("order %v, want %v", got, want)
	}
	if got := changed(before, snapshot(t, s)); len(got) != 2 {
		t.Errorf("changed %v", got)
	}
}

func TestSprintChangeWithAPositionRanksInTheNewSprint(t *testing.T) {
	s := setup(t)
	_, first := sprintWith(t, s, "One", 2)
	two, second := sprintWith(t, s, "Two", 2)
	writeRank(t, s, first[0], 4096)
	writeRank(t, s, first[1], 8192)
	writeRank(t, s, second[0], 1024)
	writeRank(t, s, second[1], 2048)
	before := snapshot(t, s)
	if _, err := s.Update(first[0], Edit{Sprint: &two, Position: at(1)}); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, first[0], 1536)
	wantRank(t, s, first[1], 8192)
	if got := changed(before, snapshot(t, s)); !slices.Equal(got, []string{fileOf(t, s, first[0])}) {
		t.Errorf("changed %v", got)
	}
}

func TestAddRemoveAndCompleteKeepTheRank(t *testing.T) {
	s := setup(t)
	one, codes := sprintWith(t, s, "One", 2)
	two, err := s.NewSprint(SprintInput{Name: "Two"})
	if err != nil {
		t.Fatal(err)
	}
	a, b := codes[0], codes[1]
	writeRank(t, s, a, 1024)
	writeRank(t, s, b, 2048)
	if _, err := s.AddToSprint(two.Code, []string{a}); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, a, 1024)
	if _, err := s.RemoveFromSprint([]string{b}); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, b, 2048)
	if _, err := s.AddToSprint(one, []string{a, b}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.StartSprint(one); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Move(a, "done", nil); err != nil {
		t.Fatal(err)
	}
	if _, err := s.CompleteSprint(one); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, b, 2048)
	wantRank(t, s, a, 1024)
}

func TestAPositionInAClosedSprintIsRefused(t *testing.T) {
	s := setup(t)
	one, codes := sprintWith(t, s, "One", 1)
	if _, err := s.NewSprint(SprintInput{Name: "Two"}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.StartSprint(one); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Move(codes[0], "done", nil); err != nil {
		t.Fatal(err)
	}
	if _, err := s.CompleteSprint(one); err != nil {
		t.Fatal(err)
	}
	before := snapshot(t, s)
	_, err := s.Update(codes[0], Edit{Position: at(0)})
	if f := fail.As(err); err == nil || f.Kind != fail.Validation || f.Message != "SPRINT-0001 is closed and its order cannot change" {
		t.Fatalf("got %v", err)
	}
	if after := snapshot(t, s); !maps.Equal(before, after) {
		t.Errorf("changed %v", changed(before, after))
	}
}

func TestANegativePositionIsRefused(t *testing.T) {
	s := setup(t)
	tk, err := s.Create(NewTicket{Title: "A"})
	if err != nil {
		t.Fatal(err)
	}
	_, err = s.Update(tk.Code, Edit{Position: at(-1)})
	if f := fail.As(err); err == nil || f.Kind != fail.Validation || f.Message != "position must be zero or more" {
		t.Errorf("got %v", err)
	}
}

func TestAResolvedTicketSentToTheBacklogWithAPositionKeepsItsRank(t *testing.T) {
	s := setup(t)
	_, codes := sprintWith(t, s, "One", 1)
	other, err := s.Create(NewTicket{Title: "Other"})
	if err != nil {
		t.Fatal(err)
	}
	writeRank(t, s, codes[0], 1024)
	if _, err := s.Move(codes[0], "done", nil); err != nil {
		t.Fatal(err)
	}
	before := snapshot(t, s)
	none := ""
	got, err := s.Update(codes[0], Edit{Sprint: &none, Position: at(0)})
	if err != nil || got.Rank == nil || *got.Rank != 1024 || !strings.Contains(read(t, s, got.Path), "rank: 1024") {
		t.Fatalf("%+v %v", got, err)
	}
	if files := changed(before, snapshot(t, s)); slices.Contains(files, fileOf(t, s, other.Code)) || len(files) != 1 {
		t.Errorf("changed %v", files)
	}
}

func TestAColumnMoveKeepsTheRank(t *testing.T) {
	s := setup(t)
	codes := rankedSprintOfThree(t, s)
	if _, err := s.Move(codes[1], "todo", nil); err != nil {
		t.Fatal(err)
	}
	wantRank(t, s, codes[1], 2048)
}

func TestPositionOfAPartlyReadNeighbourChangesNothing(t *testing.T) {
	s := setup(t)
	sprint, codes := sprintWith(t, s, "One", 3)
	middle, err := s.Get(codes[1])
	if err != nil {
		t.Fatal(err)
	}
	broken := "---\ntitle: B\nsprint: " + sprint + "\nnotes: [unclosed\n  - item\n---\n\nBody.\n"
	if err := os.WriteFile(filepath.Join(s.Config().Dir, filepath.FromSlash(middle.Path)), []byte(broken), 0o644); err != nil {
		t.Fatal(err)
	}
	before := snapshot(t, s)
	if _, err := s.Update(codes[0], Edit{Position: at(2)}); fail.As(err).Kind != fail.Validation {
		t.Fatalf("got %v", err)
	}
	if after := snapshot(t, s); !maps.Equal(before, after) {
		t.Errorf("changed %v", changed(before, after))
	}
}

func TestAStaleHashStillRefusesAPlacement(t *testing.T) {
	s := setup(t)
	codes := rankedSprintOfThree(t, s)
	if _, err := s.Update(codes[0], Edit{Position: at(0), ExpectedHash: "stale"}); fail.As(err).Kind != fail.Conflict {
		t.Errorf("got %v", err)
	}
}

func TestUpdateClearsThePoints(t *testing.T) {
	s := setup(t)
	three := 3
	ticket, err := s.Create(NewTicket{Title: "Cache the config", Points: &three})
	if err != nil {
		t.Fatal(err)
	}
	if file := read(t, s, ticket.Path); !strings.Contains(file, "points: 3\n") {
		t.Fatalf("points not written:\n%s", file)
	}
	five := 5
	before := read(t, s, ticket.Path)
	_, err = s.Update(ticket.Code, Edit{Points: &five, ClearPoints: true})
	if err == nil || fail.As(err).Kind != fail.Validation || fail.As(err).Message != "give points or clear them, not both" {
		t.Errorf("both: %v", err)
	}
	if after := read(t, s, ticket.Path); after != before {
		t.Errorf("a refused edit changed the file")
	}
	cleared, err := s.Update(ticket.Code, Edit{ClearPoints: true})
	if err != nil {
		t.Fatal(err)
	}
	if cleared.Points != nil {
		t.Errorf("points %v", *cleared.Points)
	}
	if file := read(t, s, cleared.Path); strings.Contains(file, "points:") {
		t.Errorf("points left in:\n%s", file)
	}
	if again, err := s.Update(ticket.Code, Edit{ClearPoints: true}); err != nil || again.Points != nil {
		t.Errorf("clearing empty points: %+v %v", again.Points, err)
	}
}

func TestBuiltInTicketTemplatesHaveTheSpecDrivenSections(t *testing.T) {
	heading := regexp.MustCompile(`(?m)^### (.+)$`)
	cases := map[string][]string{
		"feature": {"Goal", "Need / Pain / Gain", "Business Value", "Out of Scope", "Additional information"},
		"bug":     {"Description", "Steps to reproduce", "Current result", "Expected result", "Additional information"},
		"task":    {"Summary", "Impact", "Approach", "Done when"},
		"epic":    {"Goal", "Business Value", "Done when", "Scope"},
	}
	for typ, want := range cases {
		t.Run(typ, func(t *testing.T) {
			s := setup(t)
			ticket, err := s.Create(NewTicket{Title: "Cache the config", Type: typ})
			if err != nil {
				t.Fatal(err)
			}
			got := []string{}
			for _, m := range heading.FindAllStringSubmatch(ticket.Body, -1) {
				got = append(got, m[1])
			}
			if !slices.Equal(got, want) {
				t.Errorf("headings %q, want %q", got, want)
			}
			if strings.Contains(ticket.Body, "Acceptance Criteria") || strings.Contains(ticket.Body, "User Story") {
				t.Errorf("body names a section the spec holds:\n%s", ticket.Body)
			}
			if typ == "feature" && regexp.MustCompile(`(?m)^#### `).MatchString(ticket.Body) {
				t.Errorf("feature body has a #### heading:\n%s", ticket.Body)
			}
		})
	}
}

func TestDocWritesTheSpecSkeletonUnderTheTitle(t *testing.T) {
	s := setup(t)
	ticket, _ := s.Create(NewTicket{Title: "Cache the config"})
	doc, _, err := s.Doc(ticket.Code, "spec")
	if err != nil {
		t.Fatal(err)
	}
	built, err := templates.ReadFile("templates/docs/spec.md")
	if err != nil {
		t.Fatal(err)
	}
	file := read(t, s, doc.Path)
	if want := "# Cache the config\n\n" + strings.TrimRight(string(built), "\n") + "\n"; file != want {
		t.Errorf("file:\n%s\nwant:\n%s", file, want)
	}
	got := []string{}
	for _, m := range regexp.MustCompile(`(?m)^## (.+)$`).FindAllStringSubmatch(file, -1) {
		got = append(got, m[1])
	}
	if want := []string{"Decisions", "User Stories", "Acceptance Criteria", "Design", "Verification Plan", "Amendments"}; !slices.Equal(got, want) {
		t.Errorf("headings %q, want %q", got, want)
	}
	if !strings.Contains(file, "Where:") || strings.Contains(file, "Today") || !strings.HasSuffix(file, "## Amendments\n\nNone yet.\n") {
		t.Errorf("spec:\n%s", file)
	}
}

func TestDocWritesTheFeaturePlanSkeletonForAFeatureAndATask(t *testing.T) {
	s := setup(t)
	for _, typ := range []string{"feature", "task"} {
		ticket, _ := s.Create(NewTicket{Title: "Cache the " + typ, Type: typ})
		doc, _, err := s.Doc(ticket.Code, "plan")
		if err != nil {
			t.Fatal(err)
		}
		file := read(t, s, doc.Path)
		if !strings.HasPrefix(file, "# Cache the "+typ+"\n\n**Goal:**") || !strings.Contains(file, "## Phase 1") || !strings.Contains(file, "## User Testing Guide") {
			t.Errorf("%s plan:\n%s", typ, file)
		}
	}
}

func TestDocWritesTheBugfixPlanSkeletonForABug(t *testing.T) {
	s := setup(t)
	ticket, _ := s.Create(NewTicket{Title: "Fix the bug in the parser", Type: "bug"})
	doc, _, err := s.Doc(ticket.Code, "plan")
	if err != nil {
		t.Fatal(err)
	}
	file := read(t, s, doc.Path)
	if !strings.HasPrefix(file, "# Fix the bug in the parser\n\n**Expected.**") || !strings.Contains(file, "## Root cause") || !strings.Contains(file, "## Fix") || strings.Contains(file, "## Phase") {
		t.Errorf("bug plan:\n%s", file)
	}
}

func TestDocWritesTheSkeletonOnEveryTicketType(t *testing.T) {
	s := setup(t)
	for _, c := range []struct{ typ, kind, first string }{
		{"bug", "spec", "## Decisions"}, {"task", "spec", "## Decisions"}, {"epic", "spec", "## Decisions"}, {"epic", "plan", "**Goal:**"},
	} {
		ticket, _ := s.Create(NewTicket{Title: "Cache the config", Type: c.typ})
		doc, created, err := s.Doc(ticket.Code, c.kind)
		if err != nil || !created || !strings.Contains(read(t, s, doc.Path), c.first) {
			t.Errorf("%s %s: %+v %v %v", c.typ, c.kind, doc, created, err)
		}
	}
}

func TestDocWritesOnlyTheTitleForOtherKinds(t *testing.T) {
	s := setup(t)
	ticket, _ := s.Create(NewTicket{Title: "Cache the config"})
	for _, kind := range []string{"progress", "notes"} {
		doc, _, err := s.Doc(ticket.Code, kind)
		if err != nil || read(t, s, doc.Path) != "# Cache the config\n" {
			t.Errorf("%s: %q %v", kind, read(t, s, doc.Path), err)
		}
	}
}

func TestDocLeavesAnExistingDocumentAlone(t *testing.T) {
	s := setup(t)
	ticket, _ := s.Create(NewTicket{Title: "Cache the config"})
	first, created, err := s.Doc(ticket.Code, "spec")
	if err != nil || !created {
		t.Fatalf("%+v %v %v", first, created, err)
	}
	before := read(t, s, first.Path)
	again, created, err := s.Doc(ticket.Code, "spec")
	if err != nil || created || again.Path != first.Path || read(t, s, again.Path) != before {
		t.Errorf("second: %+v %v %v", again, created, err)
	}
}

func TestADocSkeletonWithWindowsLineEndingsIsWrittenWithNewlines(t *testing.T) {
	s := setup(t)
	dir := filepath.Join(s.Config().StateDir(), "templates", "docs")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "spec.md"), []byte("## Ours\r\n\r\nLine.\r\n\r\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	ticket, _ := s.Create(NewTicket{Title: "Ship it"})
	spec, _, err := s.Doc(ticket.Code, "spec")
	if got := read(t, s, spec.Path); err != nil || got != "# Ship it\n\n## Ours\n\nLine.\n" {
		t.Errorf("spec %q %v", got, err)
	}
}

func TestAProjectDocSkeletonOverridesTheBuiltIn(t *testing.T) {
	s := setup(t)
	dir := filepath.Join(s.Config().StateDir(), "templates", "docs")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "spec.md"), []byte("## Our own section\n\nSecond line.\n\n\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	ticket, _ := s.Create(NewTicket{Title: "Ship it"})
	spec, _, err := s.Doc(ticket.Code, "spec")
	if err != nil || read(t, s, spec.Path) != "# Ship it\n\n## Our own section\n\nSecond line.\n" {
		t.Errorf("spec %q %v", read(t, s, spec.Path), err)
	}
	plan, _, err := s.Doc(ticket.Code, "plan")
	if err != nil || !strings.HasPrefix(read(t, s, plan.Path), "# Ship it\n\n**Goal:**") {
		t.Errorf("plan %q %v", read(t, s, plan.Path), err)
	}
	if err := os.WriteFile(filepath.Join(dir, "plan.md"), nil, 0o644); err != nil {
		t.Fatal(err)
	}
	second, _ := s.Create(NewTicket{Title: "Ship it again"})
	empty, _, err := s.Doc(second.Code, "plan")
	if err != nil || read(t, s, empty.Path) != "# Ship it again\n" {
		t.Errorf("empty override %q %v", read(t, s, empty.Path), err)
	}
}

func TestSprintAddRefusesAnEpicAndWritesNothing(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	feature, err := s.Create(NewTicket{Title: "F"})
	if err != nil {
		t.Fatal(err)
	}
	epic, err := s.Create(NewTicket{Title: "E", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	before := snapshot(t, s)
	_, err = s.AddToSprint(one.Code, []string{feature.Code, epic.Code})
	wantRefusal(t, err, epic.Code+" is an epic", "put its tickets in the sprint instead")
	if got := changed(before, snapshot(t, s)); len(got) != 0 {
		t.Errorf("changed %v", got)
	}
}

func TestSprintAddRefusesAnEpicAlreadyInTheSprint(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	epic, err := s.Create(NewTicket{Title: "E", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(s.Config().Dir, filepath.FromSlash(epic.Path))
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	text := strings.Replace(string(data), "type: epic\n", "type: epic\nsprint: "+one.Code+"\n", 1)
	if text == string(data) {
		t.Fatal("sprint line not added")
	}
	writeFile(t, s, epic.Path, text)
	_, err = s.AddToSprint(one.Code, []string{epic.Code})
	wantRefusal(t, err, epic.Code+" is an epic", "put its tickets in the sprint instead")
}

func TestEditToEpicInAClosedSprintKeepsItsType(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	f, err := s.Create(NewTicket{Title: "F", Sprint: one.Code})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.StartSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Move(f.Code, "done", nil); err != nil {
		t.Fatal(err)
	}
	if _, err := s.CompleteSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	_, err = s.Update(f.Code, Edit{Type: str("epic")})
	wantRefusal(t, err, f.Code+" is in "+one.Code, "a ticket in a closed sprint keeps its type")
}

func TestEditToTheCurrentSprintRefusesAnEpic(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.StartSprint(one.Code); err != nil {
		t.Fatal(err)
	}
	epic, err := s.Create(NewTicket{Title: "E", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	_, err = s.Update(epic.Code, Edit{Sprint: str("current")})
	wantRefusal(t, err, epic.Code+" is an epic", "put its tickets in the sprint instead")
}

func TestCreateRefusesAnEpicWithASprint(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	_, err = s.Create(NewTicket{Title: "E", Type: "epic", Sprint: one.Code})
	wantRefusal(t, err, "an epic cannot join a sprint", "put its tickets in the sprint instead")
}

func TestEditRefusesASprintOnAnEpic(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	epic, err := s.Create(NewTicket{Title: "E", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	_, err = s.Update(epic.Code, Edit{Sprint: str(one.Code)})
	wantRefusal(t, err, epic.Code+" is an epic", "put its tickets in the sprint instead")
}

func TestEditRefusesTheEpicTypeInASprint(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	f, err := s.Create(NewTicket{Title: "F", Sprint: one.Code})
	if err != nil {
		t.Fatal(err)
	}
	_, err = s.Update(f.Code, Edit{Type: str("epic")})
	wantRefusal(t, err, f.Code+" is in "+one.Code, "take it out of the sprint first")
}

func TestEditToEpicThatClearsTheSprintSaves(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	f, err := s.Create(NewTicket{Title: "F", Sprint: one.Code})
	if err != nil {
		t.Fatal(err)
	}
	got, err := s.Update(f.Code, Edit{Type: str("epic"), Sprint: str("")})
	if err != nil {
		t.Fatal(err)
	}
	if got.Type != "epic" || got.Sprint != "" {
		t.Errorf("type %q sprint %q", got.Type, got.Sprint)
	}
}

func TestUnrelatedEditOnAnEpicInASprintSaves(t *testing.T) {
	s := setup(t)
	one, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	epic, err := s.Create(NewTicket{Title: "E", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(s.Config().Dir, filepath.FromSlash(epic.Path))
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	text := strings.Replace(string(data), "type: epic\n", "type: epic\nsprint: "+one.Code+"\n", 1)
	if text == string(data) {
		t.Fatal("sprint line not added")
	}
	if err := os.WriteFile(path, []byte(text), 0o644); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Update(epic.Code, Edit{Title: str("Renamed")}); err != nil {
		t.Fatal(err)
	}
}

func TestBacklogPositionCountsNoEpic(t *testing.T) {
	s := setup(t)
	epic, err := s.Create(NewTicket{Title: "E", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	a, err := s.Create(NewTicket{Title: "A"})
	if err != nil {
		t.Fatal(err)
	}
	b, err := s.Create(NewTicket{Title: "B"})
	if err != nil {
		t.Fatal(err)
	}
	writeRank(t, s, epic.Code, 512)
	writeRank(t, s, a.Code, 1024)
	writeRank(t, s, b.Code, 1536)
	if _, err := s.Update(a.Code, Edit{Position: at(1)}); err != nil {
		t.Fatal(err)
	}
	var got []string
	for _, c := range listedCodes(t, s, "") {
		if c != epic.Code {
			got = append(got, c)
		}
	}
	if want := []string{b.Code, a.Code}; !slices.Equal(got, want) {
		t.Errorf("backlog order %v, want %v", got, want)
	}
}

func TestEpicColumnFollowsTheRule(t *testing.T) {
	s := setup(t)
	cases := []struct {
		columns []string
		want    string
		ok      bool
	}{
		{nil, "", false},
		{[]string{"backlog", "todo"}, "backlog", true},
		{[]string{"todo", "in-progress"}, "in-progress", true},
		{[]string{"backlog", "done"}, "in-progress", true},
		{[]string{"review"}, "in-progress", true},
		{[]string{"done", "done"}, "done", true},
	}
	for _, c := range cases {
		got, ok := epicColumn(s.Config(), c.columns)
		if got != c.want || ok != c.ok {
			t.Errorf("%v: got %q, %v", c.columns, got, ok)
		}
	}
	short := &config.Config{Workflow: config.Workflow{
		Columns:  []string{"todo", "doing", "done", "archived"},
		Resolved: []string{"done", "archived"},
	}}
	if got, _ := epicColumn(short, []string{"todo", "done"}); got != "todo" {
		t.Errorf("no started column, mixed: got %q", got)
	}
	if got, _ := epicColumn(short, []string{"done"}); got != "done" {
		t.Errorf("no started column, resolved: got %q", got)
	}
}

func TestAnEpicFollowsItsTicketsThroughEveryWrite(t *testing.T) {
	s := setup(t)
	mustCreate := func(in NewTicket) string {
		t.Helper()
		got, err := s.Create(in)
		if err != nil {
			t.Fatal(err)
		}
		return got.Code
	}
	mustMove := func(code, column string) {
		t.Helper()
		if _, err := s.Move(code, column, nil); err != nil {
			t.Fatal(err)
		}
	}
	column := func(code string) api.Ticket {
		t.Helper()
		got, err := s.Get(code)
		if err != nil {
			t.Fatal(err)
		}
		return got
	}
	check := func(step, code, want string) {
		t.Helper()
		if got := column(code).Column; got != want {
			t.Errorf("%s: %s is in %s, want %s", step, code, got, want)
		}
	}
	e := mustCreate(NewTicket{Title: "Checkout", Type: "epic"})
	a := mustCreate(NewTicket{Title: "A", Parent: e})
	check("child A", e, "backlog")
	b := mustCreate(NewTicket{Title: "B", Parent: e, Column: "todo"})
	check("child B in todo", e, "backlog")
	mustMove(a, "in-progress")
	check("A in progress", e, "in-progress")
	mustMove(a, "done")
	check("A done, B todo", e, "in-progress")
	mustMove(b, "done")
	check("both done", e, "done")
	got := column(e)
	if got.Resolved == "" || !strings.HasPrefix(got.Path, "docs/dev/done/") {
		t.Errorf("resolved epic: resolved %q, path %q", got.Resolved, got.Path)
	}
	c := mustCreate(NewTicket{Title: "C", Parent: e})
	check("child C", e, "in-progress")
	f := mustCreate(NewTicket{Title: "F", Type: "epic"})
	if _, err := s.Update(c, Edit{Parent: &f}); err != nil {
		t.Fatal(err)
	}
	check("C moved to F", e, "done")
	check("C moved to F", f, "backlog")
	d := mustCreate(NewTicket{Title: "D", Parent: e})
	check("child D", e, "in-progress")
	if _, err := s.Archive(d); err != nil {
		t.Fatal(err)
	}
	check("D archived", e, "done")
	empty := ""
	for _, code := range []string{b, a} {
		if _, err := s.Update(code, Edit{Parent: &empty}); err != nil {
			t.Fatal(err)
		}
	}
	check("no tickets left", e, "done")
	g := mustCreate(NewTicket{Title: "G", Parent: f, Column: "review"})
	check("child G in review", f, "in-progress")
	if err := s.Remove(g); err != nil {
		t.Fatal(err)
	}
	check("G removed", f, "backlog")
}

func TestArchivingAnEpicsLastTicketLeavesItsColumn(t *testing.T) {
	s := setup(t)
	e, err := s.Create(NewTicket{Title: "E", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	a, err := s.Create(NewTicket{Title: "A", Parent: e.Code, Column: "in-progress"})
	if err != nil {
		t.Fatal(err)
	}
	if got, _ := s.Get(e.Code); got.Column != "in-progress" {
		t.Fatalf("before archiving: epic in %s, want in-progress", got.Column)
	}
	if _, err := s.Archive(a.Code); err != nil {
		t.Fatal(err)
	}
	if got, _ := s.Get(e.Code); got.Column != "in-progress" {
		t.Errorf("after archiving: epic in %s, want in-progress", got.Column)
	}
}

func TestRenumberingAnEpicOrItsTicketKeepsTheEpicInLine(t *testing.T) {
	s := setup(t)
	var warned []string
	s.Warn = func(m string) { warned = append(warned, m) }
	e, err := s.Create(NewTicket{Title: "E", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	a, err := s.Create(NewTicket{Title: "A", Parent: e.Code, Column: "done"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.Create(NewTicket{Title: "B", Parent: e.Code}); err != nil {
		t.Fatal(err)
	}
	if got, _ := s.Get(e.Code); got.Column != "in-progress" {
		t.Fatalf("before renumbering: epic in %s, want in-progress", got.Column)
	}
	for _, ref := range []string{a.Code, e.Code} {
		moved, err := s.Renumber(ref)
		if err != nil {
			t.Fatal(err)
		}
		epic := e.Code
		if ref == e.Code {
			epic = moved.Ticket.Code
		}
		got, err := s.Get(epic)
		if err != nil {
			t.Fatal(err)
		}
		if got.Column != "in-progress" {
			t.Errorf("after renumbering %s: epic %s in %s, want in-progress", ref, epic, got.Column)
		}
		if len(warned) != 0 {
			t.Errorf("after renumbering %s: warnings %q", ref, warned)
		}
	}
}

func TestAnArchivedEpicKeepsItsColumn(t *testing.T) {
	s := setup(t)
	e, err := s.Create(NewTicket{Title: "E", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	a, err := s.Create(NewTicket{Title: "A", Parent: e.Code})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.Archive(e.Code); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Move(a.Code, "done", nil); err != nil {
		t.Fatal(err)
	}
	if got, _ := s.Get(e.Code); got.Column != "archived" {
		t.Errorf("got %s", got.Column)
	}
}

func TestAnEpicThatCannotMoveIsReportedAndTheTicketStillMoves(t *testing.T) {
	s := setup(t)
	var warned []string
	s.Warn = func(m string) { warned = append(warned, m) }
	e, err := s.Create(NewTicket{Title: "E", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	a, err := s.Create(NewTicket{Title: "A", Parent: e.Code})
	if err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(filepath.Join(s.cfg.Dir, "docs", "dev", "in-progress", e.Code), 0o755); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Move(a.Code, "in-progress", nil); err != nil {
		t.Fatalf("move: %v", err)
	}
	if got, _ := s.Get(a.Code); got.Column != "in-progress" {
		t.Errorf("ticket in %s", got.Column)
	}
	if got, _ := s.Get(e.Code); got.Column != "backlog" {
		t.Errorf("epic in %s", got.Column)
	}
	if len(warned) != 1 || !strings.Contains(warned[0], e.Code) || !strings.Contains(warned[0], "in-progress") {
		t.Errorf("warnings: %v", warned)
	}
}

func TestMovingAnEpicWithTicketsIsRefused(t *testing.T) {
	s := setup(t)
	e, err := s.Create(NewTicket{Title: "E", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	a, err := s.Create(NewTicket{Title: "A", Parent: e.Code})
	if err != nil {
		t.Fatal(err)
	}
	if e.Code != "ABC-0001" {
		t.Fatalf("epic code %s", e.Code)
	}
	_, err = s.Move(e.Code, "todo", nil)
	if err == nil {
		t.Fatal("refusal: the move succeeded")
	}
	if f := fail.As(err); f.Kind != fail.Validation || f.Message != "ABC-0001 follows its tickets" || f.Hint != "move its tickets instead" {
		t.Fatalf("refusal: %v", err)
	}
	if got, _ := s.Get(e.Code); got.Hash != e.Hash {
		t.Error("the refused move changed the epic")
	}
	if _, err := s.Move(e.Code, "nowhere", nil); err == nil || !strings.Contains(fail.As(err).Message, "not valid") {
		t.Errorf("unknown column: %v", err)
	}
	zero := 0
	if _, err := s.Move(e.Code, "backlog", &zero); err != nil {
		t.Errorf("reorder: %v", err)
	}
	if _, err := s.Move(a.Code, "done", nil); err != nil {
		t.Fatal(err)
	}
	if got, _ := s.Get(e.Code); got.Column != "done" {
		t.Fatalf("epic in %s", got.Column)
	}
	dev := filepath.Join(s.cfg.Dir, "docs", "dev")
	if err := os.Rename(filepath.Join(dev, "done", e.Code), filepath.Join(dev, "todo", e.Code)); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Refresh(); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Move(e.Code, "review", nil); err == nil || fail.As(err).Message != "ABC-0001 follows its tickets" {
		t.Errorf("out of line epic to review: %v", err)
	}
	if _, err := s.Move(e.Code, "done", nil); err != nil {
		t.Errorf("out of line epic to its column: %v", err)
	}
	if _, err := s.Archive(e.Code); err != nil {
		t.Errorf("archive: %v", err)
	}
	if got, err := s.Move(e.Code, "todo", nil); err != nil || got.Column != "done" {
		t.Errorf("restore: %v, in %s", err, got.Column)
	}
	g, err := s.Create(NewTicket{Title: "G", Type: "epic"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.Move(g.Code, "review", nil); err != nil {
		t.Errorf("epic without tickets: %v", err)
	}
}

func TestCreateUnderEachKeyCountsApart(t *testing.T) {
	s := setup(t)
	s.cfg.Project.Keys = []string{"ABC", "DEV"}
	var got []string
	for _, key := range []string{"DEV", "", "DEV"} {
		ticket, err := s.Create(NewTicket{Title: "A", Key: key})
		if err != nil {
			t.Fatal(err)
		}
		got = append(got, ticket.Code)
	}
	if !slices.Equal(got, []string{"DEV-0001", "ABC-0001", "DEV-0002"}) {
		t.Errorf("codes %v", got)
	}
	if seq := read(t, s, ".diskette/sequence"); seq != "ABC 1\nDEV 2\n" {
		t.Errorf("sequence %q", seq)
	}
}

func TestCreateKeepsABareSequenceWithOneKey(t *testing.T) {
	s := setup(t)
	if _, err := s.Create(NewTicket{Title: "A"}); err != nil {
		t.Fatal(err)
	}
	if seq := read(t, s, ".diskette/sequence"); seq != "1\n" {
		t.Errorf("sequence %q", seq)
	}
}

func TestCreateRefusesAKeyThatIsNotTheProjects(t *testing.T) {
	s := setup(t)
	before := snapshot(t, s)
	_, err := s.Create(NewTicket{Title: "A", Key: "XYZ"})
	wantRefusal(t, err, "XYZ is not a key of this project", "this project's key is ABC; list ABC and XYZ under project.keys in .diskette/config.yml")
	if c := changed(before, snapshot(t, s)); len(c) != 0 {
		t.Errorf("changed %v", c)
	}
	s.cfg.Project.Keys = []string{"ABC", "DEV"}
	_, err = s.Create(NewTicket{Title: "A", Key: "XYZ"})
	wantRefusal(t, err, "XYZ is not a key of this project", "this project's keys are ABC and DEV; add XYZ to project.keys in .diskette/config.yml")

	if _, err := s.Create(NewTicket{Title: "A", Key: "DEV"}); err != nil {
		t.Fatal(err)
	}
	good := snapshot(t, s)
	_, err = s.Create(NewTicket{Title: "B", Key: "XYZ"})
	wantRefusal(t, err, "XYZ is not a key of this project", "this project's keys are ABC and DEV; add XYZ to project.keys in .diskette/config.yml")
	if c := changed(good, snapshot(t, s)); len(c) != 0 {
		t.Errorf("changed after the refusal %v", c)
	}
}

func TestMintSkipsCodesInUseUnderItsKey(t *testing.T) {
	s := setup(t)
	s.cfg.Project.Keys = []string{"ABC", "DEV"}
	writeFile(t, s, "docs/dev/todo/ABC-0003/ABC-0003-ticket-hand.md", "---\ntitle: Hand\ncreated: 2026-10-28T09:00:00+08:00\n---\n")
	var got []string
	for range 3 {
		ticket, err := s.Create(NewTicket{Title: "A"})
		if err != nil {
			t.Fatal(err)
		}
		got = append(got, ticket.Code)
	}
	if !slices.Equal(got, []string{"ABC-0001", "ABC-0002", "ABC-0004"}) {
		t.Errorf("codes %v", got)
	}
}

func TestRenumberKeepsAProjectKey(t *testing.T) {
	s := setup(t)
	s.cfg.Project.Keys = []string{"ABC", "DEV"}
	writeFile(t, s, ".diskette/sequence", "ABC 0\nDEV 5\n")
	writeFile(t, s, "docs/dev/todo/DEV-0005/DEV-0005-ticket-first.md", "---\ntitle: First\ncreated: 2026-10-27T09:00:00+08:00\n---\n")
	writeFile(t, s, "docs/dev/todo/DEV-0005/DEV-0005-ticket-later.md", "---\ntitle: Later\ncreated: 2026-10-28T09:00:00+08:00\n---\n")

	fixed, err := s.Doctor(true)
	if err != nil {
		t.Fatal(err)
	}
	if len(fixed) != 1 || !fixed[0].Fixed || fixed[0].Message != "renumbered docs/dev/todo/DEV-0005/DEV-0005-ticket-later.md to DEV-0006" {
		t.Fatalf("fixed %+v", fixed)
	}
	if later, err := s.Get("DEV-0006"); err != nil || later.Title != "Later" {
		t.Errorf("later %+v %v", later, err)
	}
}

func TestRenumberGivesAForeignKeyTheDefault(t *testing.T) {
	s := setup(t)
	writeFile(t, s, "docs/dev/todo/XYZ-0001/XYZ-0001-ticket-odd.md", "---\ntitle: Odd\ncreated: 2026-10-28T09:00:00+08:00\n---\n")
	if _, err := s.Renumber("XYZ-0001"); err != nil {
		t.Fatal(err)
	}
	if odd, err := s.Get("ABC-0001"); err != nil || odd.Title != "Odd" {
		t.Errorf("odd %+v %v", odd, err)
	}
}

func TestCreateRefusesASequenceWithABadLine(t *testing.T) {
	s := setup(t)
	writeFile(t, s, ".diskette/sequence", "<<<<<<< HEAD\n3\n=======\n4\n>>>>>>> other\n")
	_, err := s.Create(NewTicket{Title: "A"})
	if err == nil || !strings.Contains(err.Error(), filepath.Join(".diskette", "sequence")) || !strings.Contains(err.Error(), "is not a counter") {
		t.Errorf("got %v", err)
	}
}

func TestRenumberGivesALegacyCodeItsOwnKey(t *testing.T) {
	s := setup(t)
	s.cfg.Project.Key = "DEV"
	s.cfg.Project.Keys = []string{"DEV", "ABC"}
	writeFile(t, s, "docs/dev/todo/ABC-20260703-024622a/ABC-20260703-024622a-ticket-old.md", "---\ntitle: Old\ncreated: 2026-10-28T09:00:00+08:00\n---\n")
	if _, err := s.Renumber("ABC-20260703-024622a"); err != nil {
		t.Fatal(err)
	}
	if old, err := s.Get("ABC-0001"); err != nil || old.Title != "Old" {
		t.Errorf("old %+v %v", old, err)
	}
}

func TestCreateWithNoKeyUsesTheDefaultWhenItIsListedLast(t *testing.T) {
	s := setup(t)
	s.cfg.Project.Key = "DEV"
	s.cfg.Project.Keys = []string{"ABC", "DEV"}
	ticket, err := s.Create(NewTicket{Title: "A"})
	if err != nil || ticket.Code != "DEV-0001" {
		t.Errorf("got %+v %v", ticket, err)
	}
}

func TestCreateNamesEveryKeyInTheRefusalHint(t *testing.T) {
	s := setup(t)
	s.cfg.Project.Keys = []string{"DEV", "ABC", "OPS"}
	_, err := s.Create(NewTicket{Title: "A", Key: "XYZ"})
	wantRefusal(t, err, "XYZ is not a key of this project", "this project's keys are DEV and ABC and OPS; add XYZ to project.keys in .diskette/config.yml")
}

func TestSetSettingsTurnsSprintsOffAndOn(t *testing.T) {
	s := setup(t)
	off, on := false, true
	for _, c := range []struct {
		name string
		edit SettingsEdit
		want bool
	}{{"off", SettingsEdit{Sprints: &off}, false}, {"on", SettingsEdit{Sprints: &on}, true}} {
		got, err := s.SetSettings(c.edit)
		if read, rerr := config.ReadSprints(s.cfg.Dir); err != nil || got.Sprints != c.want || rerr != nil || read != c.want {
			t.Errorf("%s: %+v %v, file %v %v", c.name, got, err, read, rerr)
		}
	}
	if _, err := s.SetSettings(SettingsEdit{Sprints: &off}); err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(s.cfg.Dir, config.File)
	before, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	got, err := s.SetSettings(SettingsEdit{})
	after, _ := os.ReadFile(path)
	if err != nil || got.Sprints || string(before) != string(after) {
		t.Errorf("empty edit: %+v %v, file changed %v", got, err, string(before) != string(after))
	}
}

func TestSetSettingsWaitsForTheLock(t *testing.T) {
	s := setup(t)
	held, err := lock.Acquire(s.Config().StateDir())
	if err != nil {
		t.Fatal(err)
	}
	defer held.Release()
	was := lock.Timeout
	lock.Timeout = 50 * time.Millisecond
	t.Cleanup(func() { lock.Timeout = was })
	off := false
	if _, err := s.SetSettings(SettingsEdit{Sprints: &off}); err == nil || fail.As(err).Kind != fail.LockBusy {
		t.Errorf("err = %v, want the lock refusal", err)
	}
	if on, err := config.ReadSprints(s.cfg.Dir); err != nil || !on {
		t.Errorf("ReadSprints: %v %v", on, err)
	}
}

func TestTurningSprintsOffLeavesAnActiveSprintAlone(t *testing.T) {
	s := setup(t)
	sp, err := s.NewSprint(SprintInput{Name: "Checkout"})
	if err != nil {
		t.Fatal(err)
	}
	for _, title := range []string{"A", "B"} {
		if _, err := s.Create(NewTicket{Title: title, Sprint: sp.Code}); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := s.StartSprint(sp.Code); err != nil {
		t.Fatal(err)
	}
	before := snapshot(t, s)
	off := false
	if _, err := s.SetSettings(SettingsEdit{Sprints: &off}); err != nil {
		t.Fatal(err)
	}
	if after := snapshot(t, s); len(before) == 0 || len(changed(before, after)) != 0 {
		t.Errorf("files changed: %v", changed(before, after))
	}
}
