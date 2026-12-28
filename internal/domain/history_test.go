package domain

import (
	"maps"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/store"
)

// recording returns s acting as ada through the command line.
func recording(t *testing.T, s *Service) *Service {
	t.Helper()
	s.Via = "cli"
	acting, err := s.As("ada")
	if err != nil {
		t.Fatal(err)
	}
	return acting
}

func historyOf(t *testing.T, s *Service, code string) []store.HistoryEntry {
	t.Helper()
	entries, bad, err := store.ReadHistory(s.cfg.StateDir(), code)
	if err != nil || len(bad) > 0 {
		t.Fatalf("history of %s: %v %v", code, err, bad)
	}
	return entries
}

// actions sums up a history as the action of each entry, followed by its changed fields.
func actions(entries []store.HistoryEntry) []string {
	var out []string
	for _, e := range entries {
		out = append(out, strings.Join(append([]string{e.Action}, slices.Sorted(maps.Keys(e.Changes))...), " "))
	}
	return out
}

func wantActions(t *testing.T, s *Service, code string, want ...string) []store.HistoryEntry {
	t.Helper()
	entries := historyOf(t, s, code)
	if got := actions(entries); !slices.Equal(got, want) {
		t.Fatalf("%s history: %q, want %q", code, got, want)
	}
	return entries
}

func create(t *testing.T, s *Service, title string) string {
	t.Helper()
	tk, err := s.Create(NewTicket{Title: title, Body: "### Goal\n\nOne.\n\n### Notes\n\nTwo.\n"})
	if err != nil {
		t.Fatal(err)
	}
	return tk.Code
}

func setPriority(t *testing.T, s *Service, code, priority string) {
	t.Helper()
	if _, err := s.Update(code, Edit{Priority: &priority}); err != nil {
		t.Fatal(err)
	}
}

// editByHand replaces old with text in the ticket file, as an editor would.
func editByHand(t *testing.T, s *Service, code, old, text string) {
	t.Helper()
	tk, err := s.Get(code)
	if err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(s.abs(tk.Path))
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(data), old) {
		t.Fatalf("%s holds no %q", code, old)
	}
	writeFile(t, s, tk.Path, strings.Replace(string(data), old, text, 1))
}

// forget deletes a ticket's history, as for a ticket filed before histories were kept.
func forget(t *testing.T, s *Service, code string) {
	t.Helper()
	if err := os.RemoveAll(store.HistoryDir(s.cfg.StateDir(), code)); err != nil {
		t.Fatal(err)
	}
}

func commitAll(t *testing.T, dir, message string) {
	t.Helper()
	gitIn(t, dir, "add", "-A")
	gitIn(t, dir, "commit", "-q", "-m", message)
}

func wantClean(t *testing.T, s *Service, step string) {
	t.Helper()
	if status := gitIn(t, s.cfg.Dir, "status", "--porcelain"); status != "" {
		t.Errorf("%s left %q", step, status)
	}
}

func TestEveryChangeThroughDisketteIsRecorded(t *testing.T) {
	s := recording(t, setup(t))
	a, b := create(t, s, "A"), create(t, s, "B")
	first := wantActions(t, s, a, "create")[0]
	if first.By != "ada" || first.Via != "cli" || first.State["column"] != "backlog" || first.State["title"] != "A" || first.State["reporter"] != "ada" {
		t.Errorf("create: %+v", first)
	}
	body, labels := "### Goal\n\nOne.\n\n### Notes\n\nThree.\n", []string{"web"}
	high := "High"
	if _, err := s.Update(a, Edit{Priority: &high, Labels: &labels, Body: &body}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Move(a, "todo", nil); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Link(a, "blocks", b); err != nil {
		t.Fatal(err)
	}
	entries := wantActions(t, s, a, "create", "edit body labels priority", "move column", "edit blocks")
	if got := entries[1].Changes["priority"]; got != (store.Change{From: "Medium", To: "High"}) {
		t.Errorf("priority: %v", got)
	}
	if got := slices.Collect(maps.Keys(entries[1].Changes["body"].(map[string]string))); !slices.Equal(got, []string{"Notes"}) {
		t.Errorf("sections: %v", got)
	}
	wantActions(t, s, b, "create")

	// Placing a ticket in its own lane only changes ranks.
	c := create(t, s, "C")
	zero := 0
	if _, err := s.Move(c, "backlog", &zero); err != nil {
		t.Fatal(err)
	}
	wantActions(t, s, b, "create")
	wantActions(t, s, c, "create")
}

func TestAHandEditIsRecordedOnceAndBeforeACommandsChange(t *testing.T) {
	s := recording(t, setup(t))
	code := create(t, s, "A")
	editByHand(t, s, code, "title: A", "title: By hand")
	for range 2 {
		if _, err := s.Refresh(); err != nil {
			t.Fatal(err)
		}
	}
	found := wantActions(t, s, code, "create", "edit title")[1]
	if found.By != "" || found.Via != "" {
		t.Errorf("hand edit: by %q via %q", found.By, found.Via)
	}
	editByHand(t, s, code, "Two.", "Changed.")
	setPriority(t, s, code, "Low")
	entries := wantActions(t, s, code, "create", "edit title", "edit body", "edit priority")
	if entries[2].By != "" || entries[3].By != "ada" {
		t.Errorf("authors: %q %q", entries[2].By, entries[3].By)
	}
}

func TestATicketWithNoHistoryStartsFromItsValuesBeforeTheChange(t *testing.T) {
	s, _ := gitSetup(t, "")
	s = recording(t, s)
	code := create(t, s, "A")
	forget(t, s, code)
	if _, err := s.Refresh(); err != nil {
		t.Fatal(err)
	}
	wantActions(t, s, code)
	setPriority(t, s, code, "Low")
	entries := wantActions(t, s, code, "create", "edit priority")
	created := entries[0]
	if created.State["priority"] != "Medium" || created.By != "ada" || created.Via != "" || !created.At.Truncate(time.Second).Equal(s.Now()) {
		t.Errorf("first entry: %+v", created)
	}
}

func TestSwitchingBranchesAndReindexingRecordNothing(t *testing.T) {
	s, _ := gitSetup(t, "")
	s = recording(t, s)
	code := create(t, s, "A")
	forget(t, s, code)
	dir := s.cfg.Dir
	commitAll(t, dir, "base")
	gitIn(t, dir, "checkout", "-q", "-b", "other")
	setPriority(t, s, code, "Low")
	commitAll(t, dir, "low")
	for _, branch := range []string{"-", "-", "-"} {
		gitIn(t, dir, "checkout", "-q", branch)
		if _, err := s.Refresh(); err != nil {
			t.Fatal(err)
		}
		wantClean(t, s, "a switch")
		if _, err := s.Reindex(); err != nil {
			t.Fatal(err)
		}
		wantClean(t, s, "a reindex")
	}
}

// cloneOf pushes what a has and returns a service on a second clone of it. Both clocks are in one second, so the two
// clones' ticket files agree on when they were updated, and b's clock is the later one.
func cloneOf(t *testing.T, a *Service, bare string) *Service {
	t.Helper()
	commitAll(t, a.cfg.Dir, "base")
	gitIn(t, a.cfg.Dir, "push", "-q", "origin", "HEAD")

	work := filepath.Join(t.TempDir(), "other")
	gitIn(t, bare, "clone", "-q", bare, work)
	cfg, err := config.Find(work)
	if err != nil {
		t.Fatal(err)
	}
	cfg.Team = a.cfg.Team
	opened, err := Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { opened.Close() })
	b := recording(t, opened)
	if _, err := b.Refresh(); err != nil {
		t.Fatal(err)
	}
	at := a.Now().Add(time.Minute)
	a.Now = func() time.Time { return at.Add(100 * time.Millisecond) }
	b.Now = func() time.Time { return at.Add(200 * time.Millisecond) }
	return b
}

// mergeClones commits both clones' changes, merges them in b and then in a, and lets a look at the result.
func mergeClones(t *testing.T, a, b *Service) {
	t.Helper()
	commitAll(t, a.cfg.Dir, "ours")
	commitAll(t, b.cfg.Dir, "theirs")
	gitIn(t, b.cfg.Dir, "pull", "-q", "--no-rebase", "--no-edit", "origin")
	gitIn(t, a.cfg.Dir, "pull", "-q", "--no-rebase", "--no-edit", b.cfg.Dir, "HEAD")
	if _, err := a.Refresh(); err != nil {
		t.Fatal(err)
	}
}

func TestTwoClonesKeepBothEntries(t *testing.T) {
	t.Run("two fields", func(t *testing.T) {
		a, bare := gitSetup(t, "")
		a = recording(t, a)
		withHistory, without := create(t, a, "A"), create(t, a, "B")
		forget(t, a, without)
		b := cloneOf(t, a, bare)

		body := "### Goal\n\nOne.\n\n### Notes\n\nTheirs.\n"
		for _, code := range []string{withHistory, without} {
			setPriority(t, a, code, "Low")
			if _, err := b.Update(code, Edit{Body: &body}); err != nil {
				t.Fatal(err)
			}
		}
		mergeClones(t, a, b)
		wantActions(t, a, withHistory, "create", "edit priority", "edit body")
		wantActions(t, a, without, "create", "edit priority", "edit body")
		wantClean(t, a, "the merge")
	})
	// A move renames the ticket's folder, which must not carry the other clone's entry with it or leave it behind.
	for name, kept := range map[string]bool{"a move and an edit": true, "a move and an edit with no history": false} {
		t.Run(name, func(t *testing.T) {
			a, bare := gitSetup(t, "")
			a = recording(t, a)
			code := create(t, a, "A")
			if !kept {
				forget(t, a, code)
			}
			b := cloneOf(t, a, bare)

			if _, err := a.Move(code, "todo", nil); err != nil {
				t.Fatal(err)
			}
			setPriority(t, b, code, "Low")
			mergeClones(t, a, b)
			wantActions(t, a, code, "create", "move column", "edit priority")
			wantClean(t, a, "the merge")
		})
	}
}

func TestAnEntrySortsAfterOneFromAClockAhead(t *testing.T) {
	s := recording(t, setup(t))
	code := create(t, s, "A")
	now := s.Now()
	s.Now = func() time.Time { return now.Add(-time.Hour) }
	setPriority(t, s, code, "Low")
	setPriority(t, s, code, "High")
	if _, err := s.Refresh(); err != nil {
		t.Fatal(err)
	}
	entries := wantActions(t, s, code, "create", "edit priority", "edit priority")
	if got := entries[2].Changes["priority"]; got != (store.Change{From: "Low", To: "High"}) || !entries[2].At.After(entries[1].At) {
		t.Errorf("latest: %v at %v after %v", got, entries[2].At, entries[1].At)
	}
}

func TestAMoveThatRewritesALinkRecordsNothingForTheOtherTicket(t *testing.T) {
	s := recording(t, setup(t))
	a, b := create(t, s, "A"), create(t, s, "B")
	body := "See [A](../ABC-0001/ABC-0001-ticket-a.md)."
	if _, err := s.Update(b, Edit{Body: &body}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Move(a, "todo", nil); err != nil {
		t.Fatal(err)
	}
	moved, err := s.Get(b)
	if err != nil || !strings.Contains(moved.Body, "todo/ABC-0001") {
		t.Fatalf("link: %q %v", moved.Body, err)
	}
	wantActions(t, s, b, "create", "edit body")
}

func TestARenumberMovesTheHistoryToTheNewCode(t *testing.T) {
	s := recording(t, setup(t))
	old := create(t, s, "A")
	out, err := s.Renumber(old)
	if err != nil {
		t.Fatal(err)
	}
	entries := wantActions(t, s, out.Ticket.Code, "create", "renumber code")
	if got := entries[1].Changes["code"]; got != (store.Change{From: old, To: out.Ticket.Code}) || entries[1].By != "ada" {
		t.Errorf("renumber: %+v", entries[1])
	}
}

func TestAHandEditMadeWhileATicketIsRecordedIsKept(t *testing.T) {
	s := recording(t, setup(t))
	code := create(t, s, "A")
	other, err := Open(s.cfg)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { other.Close() })
	tk, err := s.Get(code)
	if err != nil {
		t.Fatal(err)
	}
	// The first time the clock is read after the command wrote the file is to date its entry, when the file has been
	// read and the pending ticket is not cleared yet.
	now, edited := s.Now(), false
	s.Now = func() time.Time {
		data, err := os.ReadFile(s.abs(tk.Path))
		if err == nil && !edited && strings.Contains(string(data), "priority: Low") {
			edited = true
			editByHand(t, s, code, "title: A", "title: By hand")
			if _, err := other.RefreshIndex(); err != nil {
				t.Error(err)
			}
		}
		return now
	}
	setPriority(t, s, code, "Low")
	if _, err := s.Refresh(); err != nil {
		t.Fatal(err)
	}
	setPriority(t, s, code, "High")
	entries := wantActions(t, s, code, "create", "edit priority", "edit title", "edit priority")
	if entries[2].By != "" {
		t.Errorf("hand edit: by %q", entries[2].By)
	}
}

func TestACommandThatFailsPartwayStillNamesItsAuthor(t *testing.T) {
	s := recording(t, setup(t))
	a, b := create(t, s, "A"), create(t, s, "B")
	sprint, err := s.NewSprint(SprintInput{Name: "One"})
	if err != nil {
		t.Fatal(err)
	}
	tk, err := s.Get(b)
	if err != nil {
		t.Fatal(err)
	}
	folder := filepath.Dir(s.abs(tk.Path))
	if err := os.Chmod(folder, 0o555); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { os.Chmod(folder, 0o755) })
	if _, err := s.AddToSprint(sprint.Code, []string{a, b}); err == nil {
		t.Skip("the folder's permissions do not stop a write here")
	}
	entries := wantActions(t, s, a, "create", "edit sprint")
	if entries[1].By != "ada" || entries[1].Via != "cli" {
		t.Errorf("partial change: by %q via %q", entries[1].By, entries[1].Via)
	}
}

func TestAReindexKeepsAHandEditOfATicketWithNoHistory(t *testing.T) {
	s := recording(t, setup(t))
	code := create(t, s, "A")
	forget(t, s, code)
	editByHand(t, s, code, "priority: Medium", "priority: Low")
	if _, err := s.Reindex(); err != nil {
		t.Fatal(err)
	}
	wantActions(t, s, code, "create", "edit priority")
}

func TestAFirstEntryHoldsNoValuesOfAnotherBranch(t *testing.T) {
	s, _ := gitSetup(t, "")
	s = recording(t, s)
	code := create(t, s, "A")
	forget(t, s, code)
	dir := s.cfg.Dir
	commitAll(t, dir, "base")
	gitIn(t, dir, "checkout", "-q", "-b", "other")
	editByHand(t, s, code, "title: A", "title: Other branch")
	commitAll(t, dir, "title")
	if _, err := s.Refresh(); err != nil {
		t.Fatal(err)
	}
	gitIn(t, dir, "checkout", "-q", "-")
	editByHand(t, s, code, "priority: Medium", "priority: Low")
	if _, err := s.Refresh(); err != nil {
		t.Fatal(err)
	}
	entries := wantActions(t, s, code, "create", "edit priority")
	if got := entries[0].State["title"]; got != "A" {
		t.Errorf("first title: %v", got)
	}
}

func TestHistoryAnswersForEveryTicket(t *testing.T) {
	s := recording(t, setup(t))
	code := create(t, s, "A")
	setPriority(t, s, code, "High")
	editByHand(t, s, code, "One.", "Changed.")
	s.Via = ""
	if _, err := s.Refresh(); err != nil {
		t.Fatal(err)
	}
	got, err := s.History(code)
	if err != nil {
		t.Fatal(err)
	}
	if len(got) != 3 || got[0].Action != "create" || len(got[0].Changes) != 0 || got[0].By != "ada" {
		t.Fatalf("%+v", got)
	}
	if c := got[1].Changes; len(c) != 1 || c[0].Field != "priority" || c[0].From != "Medium" || c[0].To != "High" {
		t.Errorf("edit: %+v", c)
	}
	if c := got[2].Changes; got[2].By != "" || got[2].Via != "" || len(c) != 1 || !slices.Equal(c[0].Sections, []string{"Goal"}) {
		t.Errorf("hand edit: %+v", got[2])
	}
	// A ticket from before histories were kept still says when it was created, and by whom.
	forget(t, s, code)
	got, err = s.History(code)
	if err != nil || len(got) != 1 || got[0].Action != "create" || got[0].Via != "" || got[0].By != "ada" || got[0].At != "2026-10-27T14:02:00.000+08:00" {
		t.Errorf("no history files: %+v %v", got, err)
	}
	if _, err := s.History("ABC-0099"); err == nil {
		t.Error("a code that does not exist has a history")
	}
}
