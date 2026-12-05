package domain

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/lioneil/diskette/internal/config"
)

// gitIn runs git in dir and returns its trimmed output.
func gitIn(t *testing.T, dir string, args ...string) string {
	t.Helper()
	cmd := exec.Command("git", args...)
	cmd.Dir = dir
	out, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("git %s: %v\n%s", strings.Join(args, " "), err, out)
	}
	return strings.TrimSpace(string(out))
}

// gitSetup makes a bare remote and a clone of it, initialises a project in the clone with remote as its sequence.remote
// setting when that is not empty, and opens the service.
func gitSetup(t *testing.T, remote string) (s *Service, bare string) {
	t.Helper()
	t.Setenv("GIT_AUTHOR_NAME", "tester")
	t.Setenv("GIT_AUTHOR_EMAIL", "tester@invalid")
	t.Setenv("GIT_COMMITTER_NAME", "tester")
	t.Setenv("GIT_COMMITTER_EMAIL", "tester@invalid")
	bare = t.TempDir()
	gitIn(t, bare, "init", "--bare", "-q")
	work := filepath.Join(t.TempDir(), "work")
	gitIn(t, filepath.Dir(work), "clone", "-q", bare, work)
	cfg, err := config.Init(work, "ABC", "")
	if err != nil {
		t.Fatal(err)
	}
	cfg.Team = []config.Member{{Handle: "ada", Name: "Ada Lovelace"}}
	cfg.Sequence.Remote = remote
	s, err = Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	s.Now = func() time.Time { return time.Date(2026, 10, 27, 14, 2, 0, 0, time.UTC) }
	s.GitEmail = func() string { return "" }
	s.GitName = func() string { return "" }
	t.Cleanup(func() { s.Close() })
	return s, bare
}

// remoteSequence returns the sequence file on the remote's hidden ref, or "" when the ref does not exist.
func remoteSequence(t *testing.T, bare string) string {
	t.Helper()
	cmd := exec.Command("git", "cat-file", "-p", "refs/diskette/sequence:sequence")
	cmd.Dir = bare
	out, err := cmd.Output()
	if err != nil {
		return ""
	}
	return strings.TrimSpace(string(out))
}

// localSequence returns the project's .diskette/sequence file.
func localSequence(t *testing.T, s *Service) string {
	t.Helper()
	data, err := os.ReadFile(filepath.Join(s.cfg.StateDir(), "sequence"))
	if err != nil {
		t.Fatal(err)
	}
	return strings.TrimSpace(string(data))
}

func TestCreateReservesOnTheRemote(t *testing.T) {
	s, bare := gitSetup(t, "")
	tk, err := s.Create(NewTicket{Title: "First"})
	if err != nil {
		t.Fatal(err)
	}
	if tk.Code != "ABC-0001" || tk.Warning != "" {
		t.Errorf("code %q, warning %q", tk.Code, tk.Warning)
	}
	if got := remoteSequence(t, bare); got != "1" {
		t.Errorf("remote reads %q, want 1", got)
	}
	if got := localSequence(t, s); got != "1" {
		t.Errorf("local reads %q, want 1", got)
	}
}

func TestCreateSkipsALocallyUsedCode(t *testing.T) {
	s, bare := gitSetup(t, "")
	if _, err := s.Create(NewTicket{Title: "First"}); err != nil {
		t.Fatal(err)
	}
	// A second ticket takes the number 2 by hand, as a merge from another branch would, so the remote still reads 1.
	copyTicket(t, s, "ABC-0001", "ABC-0002", "")
	tk, err := s.Create(NewTicket{Title: "Third"})
	if err != nil {
		t.Fatal(err)
	}
	if tk.Code != "ABC-0003" {
		t.Errorf("code %q, want ABC-0003", tk.Code)
	}
	if got := remoteSequence(t, bare); got != "3" {
		t.Errorf("remote reads %q, want 3", got)
	}
}

// copyTicket copies the folder of ticket from to a folder named to, in column when that is not empty and in the same
// column otherwise, renaming the files that carry the code. It returns the path of the copied ticket file.
func copyTicket(t *testing.T, s *Service, from, to, column string) string {
	t.Helper()
	tk, err := s.Get(from)
	if err != nil {
		t.Fatal(err)
	}
	src := filepath.Dir(s.abs(tk.Path))
	parent := filepath.Dir(src)
	if column != "" {
		parent = filepath.Join(s.cfg.TicketsDir(), column)
	}
	dst := filepath.Join(parent, to)
	if err := os.MkdirAll(dst, 0o755); err != nil {
		t.Fatal(err)
	}
	entries, err := os.ReadDir(src)
	if err != nil {
		t.Fatal(err)
	}
	var ticket string
	for _, e := range entries {
		data, err := os.ReadFile(filepath.Join(src, e.Name()))
		if err != nil {
			t.Fatal(err)
		}
		text := strings.ReplaceAll(string(data), from, to)
		file := filepath.Join(dst, strings.Replace(e.Name(), from, to, 1))
		if err := os.WriteFile(file, []byte(text), 0o644); err != nil {
			t.Fatal(err)
		}
		if strings.Contains(e.Name(), "-ticket-") {
			ticket = file
		}
	}
	return ticket
}

func TestCreateFallsBackWithAWarning(t *testing.T) {
	s, _ := gitSetup(t, "nowhere")
	tk, err := s.Create(NewTicket{Title: "First"})
	if err != nil {
		t.Fatal(err)
	}
	want := "ABC-0001 is not reserved on nowhere (could not reach nowhere); diskette doctor finds a clash after a merge"
	if tk.Code != "ABC-0001" || tk.Warning != want {
		t.Errorf("code %q, warning %q", tk.Code, tk.Warning)
	}
	if got := localSequence(t, s); got != "1" {
		t.Errorf("local reads %q, want 1", got)
	}
}

func TestCreateWithoutGitHasNoWarning(t *testing.T) {
	s := setup(t)
	tk, err := s.Create(NewTicket{Title: "First"})
	if err != nil {
		t.Fatal(err)
	}
	if tk.Code != "ABC-0001" || tk.Warning != "" {
		t.Errorf("code %q, warning %q", tk.Code, tk.Warning)
	}
}

func TestCreateOffMakesNoPush(t *testing.T) {
	s, bare := gitSetup(t, "off")
	tk, err := s.Create(NewTicket{Title: "First"})
	if err != nil {
		t.Fatal(err)
	}
	if tk.Code != "ABC-0001" || tk.Warning != "" {
		t.Errorf("code %q, warning %q", tk.Code, tk.Warning)
	}
	if got := remoteSequence(t, bare); got != "" {
		t.Errorf("remote has a sequence: %q", got)
	}
}

func TestCreateSeedsFromTheRemoteBranches(t *testing.T) {
	s, bare := gitSetup(t, "")
	// Another clone pushed a branch that holds ABC-0007 under the ticket root.
	other := filepath.Join(t.TempDir(), "other")
	gitIn(t, filepath.Dir(other), "clone", "-q", bare, other)
	gitIn(t, other, "checkout", "-q", "-b", "side")
	folder := filepath.Join(other, "docs", "dev", "backlog", "ABC-0007")
	if err := os.MkdirAll(folder, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(folder, "x.md"), []byte("x"), 0o644); err != nil {
		t.Fatal(err)
	}
	gitIn(t, other, "add", ".")
	gitIn(t, other, "commit", "-q", "-m", "side")
	gitIn(t, other, "push", "-q", "origin", "side")
	tk, err := s.Create(NewTicket{Title: "First"})
	if err != nil {
		t.Fatal(err)
	}
	if tk.Code != "ABC-0008" {
		t.Errorf("code %q, want ABC-0008", tk.Code)
	}
}

func TestRenumberReserves(t *testing.T) {
	s, bare := gitSetup(t, "")
	if _, err := s.Create(NewTicket{Title: "First"}); err != nil {
		t.Fatal(err)
	}
	dup := copyTicket(t, s, "ABC-0001", "ABC-0001", "todo")
	out, err := s.Renumber(dup)
	if err != nil {
		t.Fatal(err)
	}
	if out.Ticket.Code != "ABC-0002" || out.Ticket.Warning != "" {
		t.Errorf("code %q, warning %q", out.Ticket.Code, out.Ticket.Warning)
	}
	if got := remoteSequence(t, bare); got != "2" {
		t.Errorf("remote reads %q, want 2", got)
	}
}

func TestRenumberCarriesTheWarning(t *testing.T) {
	s, _ := gitSetup(t, "nowhere")
	if _, err := s.Create(NewTicket{Title: "First"}); err != nil {
		t.Fatal(err)
	}
	dup := copyTicket(t, s, "ABC-0001", "ABC-0001", "todo")
	out, err := s.Renumber(dup)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasPrefix(out.Ticket.Warning, "ABC-0002 is not reserved on nowhere") {
		t.Errorf("warning %q", out.Ticket.Warning)
	}
}
