package cli

import (
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"testing"

	"github.com/lioneil/diskette/internal/gitseq"
)

// testBinary is the path of the diskette binary TestMain builds.
var testBinary string

// TestMain builds the diskette binary once and puts it first on PATH, so the merge driver git runs is the code under
// test.
func TestMain(m *testing.M) {
	dir, err := os.MkdirTemp("", "diskette-cli-test")
	if err != nil {
		panic(err)
	}
	name := "diskette"
	if runtime.GOOS == "windows" {
		name += ".exe"
	}
	testBinary = filepath.Join(dir, name)
	boardsDBPath = func() (string, error) {
		return filepath.Join(dir, "config", "diskette", "diskette.sqlite"), nil
	}
	build := exec.Command("go", "build", "-o", testBinary, "github.com/lioneil/diskette/cmd/diskette")
	if out, err := build.CombinedOutput(); err != nil {
		os.RemoveAll(dir)
		panic("build diskette: " + err.Error() + "\n" + string(out))
	}
	os.Setenv("PATH", dir+string(os.PathListSeparator)+os.Getenv("PATH"))
	code := m.Run()
	os.RemoveAll(dir)
	os.Exit(code)
}

// git runs git in dir and returns its output and error.
func git(t *testing.T, dir string, args ...string) (string, error) {
	t.Helper()
	cmd := exec.Command("git", args...)
	cmd.Dir = dir
	out, err := cmd.CombinedOutput()
	return string(out), err
}

// mustGit runs git in dir and fails the test when it exits non-zero.
func mustGit(t *testing.T, dir string, args ...string) {
	t.Helper()
	if out, err := git(t, dir, args...); err != nil {
		t.Fatalf("git %v: %v: %s", args, err, out)
	}
}

// writeSequence replaces the sequence file in dir and commits it with message.
func writeSequence(t *testing.T, dir, text, message string) {
	t.Helper()
	if err := os.WriteFile(filepath.Join(dir, ".diskette", "sequence"), []byte(text), 0o644); err != nil {
		t.Fatal(err)
	}
	mustGit(t, dir, "commit", "-q", "-a", "-m", message)
}

// sequenceRepo makes a git repository with a project at key ABC, the merge driver installed and a first commit whose
// sequence file reads 214. It returns the repository.
func sequenceRepo(t *testing.T) string {
	t.Helper()
	for _, who := range []string{"AUTHOR", "COMMITTER"} {
		t.Setenv("GIT_"+who+"_NAME", "tester")
		t.Setenv("GIT_"+who+"_EMAIL", "tester@example.com")
	}
	dir := t.TempDir()
	mustGit(t, dir, "init", "-q", "-b", "main")
	mustGit(t, dir, "config", "--local", "core.autocrlf", "false")
	t.Chdir(dir)
	if code, _, stderr := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatalf("init: %d %q", code, stderr)
	}
	if err := gitseq.InstallDriver(dir); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, ".diskette", "sequence"), []byte("214\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	mustGit(t, dir, "add", "-A")
	mustGit(t, dir, "commit", "-q", "-m", "start")
	return dir
}

// diverge leaves main with the counter at 215 and a branch named feature with it at 216, both changed since the common
// commit, and checks out feature.
func diverge(t *testing.T, dir string) {
	t.Helper()
	mustGit(t, dir, "checkout", "-q", "-b", "feature")
	writeSequence(t, dir, "216\n", "feature files tickets")
	mustGit(t, dir, "checkout", "-q", "main")
	writeSequence(t, dir, "215\n", "main files tickets")
	mustGit(t, dir, "checkout", "-q", "feature")
}

// wantSequence fails the test unless the sequence file in dir reads want and no path is unmerged.
func wantSequence(t *testing.T, dir, want string) {
	t.Helper()
	data, err := os.ReadFile(filepath.Join(dir, ".diskette", "sequence"))
	if err != nil {
		t.Fatal(err)
	}
	if string(data) != want {
		t.Errorf("sequence = %q, want %q", data, want)
	}
	if out, _ := git(t, dir, "diff", "--name-only", "--diff-filter=U"); out != "" {
		t.Errorf("unmerged paths after the operation: %q", out)
	}
}

func TestGitMergeUsesTheDriver(t *testing.T) {
	dir := sequenceRepo(t)
	diverge(t, dir)
	mustGit(t, dir, "checkout", "-q", "main")
	if out, err := git(t, dir, "merge", "feature", "-m", "merge feature"); err != nil {
		t.Fatalf("merge: %v: %s", err, out)
	}
	wantSequence(t, dir, "216\n")
}

func TestGitRebaseUsesTheDriver(t *testing.T) {
	dir := sequenceRepo(t)
	diverge(t, dir)
	if out, err := git(t, dir, "rebase", "main"); err != nil {
		t.Fatalf("rebase: %v: %s", err, out)
	}
	wantSequence(t, dir, "216\n")
}

func TestGitCherryPickUsesTheDriver(t *testing.T) {
	dir := sequenceRepo(t)
	diverge(t, dir)
	mustGit(t, dir, "checkout", "-q", "main")
	if out, err := git(t, dir, "cherry-pick", "feature"); err != nil {
		t.Fatalf("cherry-pick: %v: %s", err, out)
	}
	wantSequence(t, dir, "216\n")
}

func TestGitMergeInASubfolderProject(t *testing.T) {
	for _, who := range []string{"AUTHOR", "COMMITTER"} {
		t.Setenv("GIT_"+who+"_NAME", "tester")
		t.Setenv("GIT_"+who+"_EMAIL", "tester@example.com")
	}
	top := t.TempDir()
	mustGit(t, top, "init", "-q", "-b", "main")
	mustGit(t, top, "config", "--local", "core.autocrlf", "false")
	dir := filepath.Join(top, "sub")
	if err := os.Mkdir(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	t.Chdir(dir)
	if code, _, stderr := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatalf("init: %d %q", code, stderr)
	}
	seq := filepath.Join(dir, ".diskette", "sequence")
	write := func(text, message string) {
		if err := os.WriteFile(seq, []byte(text), 0o644); err != nil {
			t.Fatal(err)
		}
		mustGit(t, top, "add", "-A")
		mustGit(t, top, "commit", "-q", "-m", message)
	}
	write("214\n", "start")
	mustGit(t, top, "checkout", "-q", "-b", "feature")
	write("216\n", "feature")
	mustGit(t, top, "checkout", "-q", "main")
	write("215\n", "main")
	if out, err := git(t, top, "merge", "feature", "-m", "merge"); err != nil {
		t.Fatalf("merge: %v: %s", err, out)
	}
	if data, _ := os.ReadFile(seq); string(data) != "216\n" {
		t.Errorf("sequence = %q, want 216", data)
	}
}

func TestUnreadableSideLeavesAConflict(t *testing.T) {
	dir := sequenceRepo(t)
	mustGit(t, dir, "checkout", "-q", "-b", "feature")
	writeSequence(t, dir, "nope", "feature breaks the file")
	mustGit(t, dir, "checkout", "-q", "main")
	writeSequence(t, dir, "215\n", "main files tickets")
	out, err := git(t, dir, "merge", "feature", "-m", "merge feature")
	if err == nil {
		t.Fatalf("merge succeeded over an unreadable side: %s", out)
	}
	if ee, ok := err.(*exec.ExitError); !ok || ee.ExitCode() != 1 {
		t.Errorf("merge exit = %v, want 1", err)
	}
	unmerged, _ := git(t, dir, "diff", "--name-only", "--diff-filter=U")
	if !strings.Contains(unmerged, ".diskette/sequence") {
		t.Errorf("unmerged paths = %q, want .diskette/sequence", unmerged)
	}
}

func TestInitInstallsTheDriver(t *testing.T) {
	dir := t.TempDir()
	mustGit(t, dir, "init", "-q", "-b", "main")
	mustGit(t, dir, "config", "--local", "core.autocrlf", "false")
	t.Chdir(dir)
	if code, _, stderr := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatalf("init: %d %q", code, stderr)
	}
	attributes, entry, err := gitseq.DriverProblems(dir)
	if err != nil || attributes || entry {
		t.Errorf("DriverProblems = %v, %v, %v, want none", attributes, entry, err)
	}
	if data, _ := os.ReadFile(filepath.Join(dir, ".gitattributes")); string(data) != gitseq.Attribute+"\n" {
		t.Errorf(".gitattributes = %q", data)
	}
}

func TestInitOutsideGitWritesNoAttributes(t *testing.T) {
	dir := t.TempDir()
	t.Chdir(dir)
	if code, _, stderr := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatalf("init: %d %q", code, stderr)
	}
	if _, err := os.Stat(filepath.Join(dir, ".gitattributes")); err == nil {
		t.Error("init wrote .gitattributes outside a git repository")
	}
}

func TestSequenceNeedsFourArguments(t *testing.T) {
	if code, _, _ := run(t, "sequence", "a", "b"); code == 0 {
		t.Error("sequence with two arguments exited 0")
	}
}

func TestCheckIgnoresTheDriverEntry(t *testing.T) {
	dir := t.TempDir()
	mustGit(t, dir, "init", "-q", "-b", "main")
	mustGit(t, dir, "config", "--local", "core.autocrlf", "false")
	t.Chdir(dir)
	if code, _, stderr := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatalf("init: %d %q", code, stderr)
	}
	mustGit(t, dir, "config", "--local", "--unset", "merge.diskette-sequence.driver")
	if _, entry, _ := gitseq.DriverProblems(dir); !entry {
		t.Fatal("the driver entry is still set")
	}
	if code, stdout, stderr := run(t, "check"); code != 0 {
		t.Errorf("check = %d, stdout %q, stderr %q, want 0", code, stdout, stderr)
	}
}
