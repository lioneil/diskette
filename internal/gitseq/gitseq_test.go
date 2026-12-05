package gitseq

import (
	"context"
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"testing"
	"time"
)

func identity(t *testing.T) {
	t.Helper()
	t.Setenv("GIT_AUTHOR_NAME", "tester")
	t.Setenv("GIT_AUTHOR_EMAIL", "tester@invalid")
	t.Setenv("GIT_COMMITTER_NAME", "tester")
	t.Setenv("GIT_COMMITTER_EMAIL", "tester@invalid")
}

func git(t *testing.T, dir string, args ...string) string {
	t.Helper()
	cmd := exec.Command("git", args...)
	cmd.Dir = dir
	out, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("git %s: %v\n%s", strings.Join(args, " "), err, out)
	}
	return strings.TrimSpace(string(out))
}

// bare makes an empty bare repository to act as the remote.
func bare(t *testing.T) string {
	t.Helper()
	identity(t)
	dir := t.TempDir()
	git(t, dir, "init", "--bare", "-q")
	return dir
}

// clone clones remote into a new directory.
func clone(t *testing.T, remote string) string {
	t.Helper()
	identity(t)
	dir := filepath.Join(t.TempDir(), "work")
	git(t, filepath.Dir(dir), "clone", "-q", remote, dir)
	return dir
}

func remoteOf(dir string) Remote {
	return Remote{Dir: dir, Name: "origin", Deadline: 20 * time.Second}
}

var abc = Counters{DefaultKey: "ABC", Order: []string{"ABC"}}

func refText(t *testing.T, remote string) string {
	t.Helper()
	cmd := exec.Command("git", "cat-file", "-p", Ref+":sequence")
	cmd.Dir = remote
	out, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("cat-file: %v\n%s", err, out)
	}
	return string(out)
}

func TestDetect(t *testing.T) {
	identity(t)
	plain := t.TempDir()
	if _, ok := Detect(plain, ""); ok {
		t.Error("a directory outside git detected a remote")
	}

	norem := t.TempDir()
	git(t, norem, "init", "-q")
	if _, ok := Detect(norem, ""); ok {
		t.Error("a repository with no remote detected one")
	}

	repo := clone(t, bare(t))
	if r, ok := Detect(repo, "off"); ok {
		t.Errorf("off detected %v", r)
	}
	if r, ok := Detect(repo, ""); !ok || r.Name != "origin" || r.Dir != repo || r.Deadline != DefaultDeadline {
		t.Errorf("origin only: got %+v, %v", r, ok)
	}
	if r, ok := Detect(repo, "nowhere"); !ok || r.Name != "nowhere" {
		t.Errorf("configured name: got %+v, %v", r, ok)
	}

	// origin and upstream, with a branch tracking upstream/main.
	up := bare(t)
	git(t, repo, "commit", "-q", "--allow-empty", "-m", "init")
	git(t, repo, "branch", "-M", "main")
	git(t, repo, "remote", "add", "upstream", up)
	git(t, repo, "push", "-q", "upstream", "main")
	if r, _ := Detect(repo, ""); r.Name != "origin" {
		t.Errorf("no upstream should pick origin, got %q", r.Name)
	}
	git(t, repo, "fetch", "-q", "upstream")
	git(t, repo, "branch", "--set-upstream-to=upstream/main", "main")
	if r, ok := Detect(repo, ""); !ok || r.Name != "upstream" {
		t.Errorf("tracking upstream: got %+v, %v", r, ok)
	}

	mirror := t.TempDir()
	git(t, mirror, "init", "-q")
	git(t, mirror, "remote", "add", "mirror", bare(t))
	if r, ok := Detect(mirror, ""); !ok || r.Name != "mirror" {
		t.Errorf("single remote: got %+v, %v", r, ok)
	}
}

func TestReserveCreatesTheRef(t *testing.T) {
	remote := bare(t)
	a := clone(t, remote)
	n, err := remoteOf(a).Reserve("ABC", 214, abc, nil)
	if err != nil || n != 215 {
		t.Fatalf("got %d, %v; want 215", n, err)
	}
	if got := refText(t, remote); got != "215\n" {
		t.Errorf("ref reads %q; want %q", got, "215\n")
	}
	if got := git(t, a, "rev-parse", Ref); got != git(t, remote, "rev-parse", Ref) {
		t.Errorf("local ref %s differs from the remote's", got)
	}
}

func TestReserveIncrementsFromTheRef(t *testing.T) {
	remote := bare(t)
	if _, err := remoteOf(clone(t, remote)).Reserve("ABC", 214, abc, nil); err != nil {
		t.Fatal(err)
	}
	n, err := remoteOf(clone(t, remote)).Reserve("ABC", 0, abc, nil)
	if err != nil || n != 216 {
		t.Fatalf("got %d, %v; want 216", n, err)
	}
}

func TestReserveSkipsTheSeedWhenTheRefExists(t *testing.T) {
	remote := bare(t)
	if _, err := remoteOf(clone(t, remote)).Reserve("ABC", 5, abc, nil); err != nil {
		t.Fatal(err)
	}
	called := false
	seed := func(context.Context) (int, error) { called = true; return 900, nil }
	n, err := remoteOf(clone(t, remote)).Reserve("ABC", 0, abc, seed)
	if err != nil || n != 7 {
		t.Fatalf("got %d, %v; want 7", n, err)
	}
	if called {
		t.Error("seed was called although the remote had the ref")
	}
}

func TestReserveKeepsOtherKeys(t *testing.T) {
	remote := bare(t)
	a := clone(t, remote)
	// Seed the ref by hand with two counters.
	blob := gitIn(t, a, "ABC 5\nXYZ 9\n", "hash-object", "-w", "--stdin")
	tree := gitIn(t, a, "100644 blob "+blob+"\tsequence\n", "mktree")
	commit := git(t, a, "commit-tree", tree, "-m", "seed")
	git(t, a, "push", "-q", "origin", commit+":"+Ref)

	c := Counters{"ABC", []string{"ABC", "XYZ"}}
	n, err := remoteOf(a).Reserve("XYZ", 0, c, nil)
	if err != nil || n != 10 {
		t.Fatalf("got %d, %v; want 10", n, err)
	}
	if got := refText(t, remote); got != "ABC 5\nXYZ 10\n" {
		t.Errorf("ref reads %q", got)
	}
}

func gitIn(t *testing.T, dir, stdin string, args ...string) string {
	t.Helper()
	cmd := exec.Command("git", args...)
	cmd.Dir = dir
	cmd.Stdin = strings.NewReader(stdin)
	out, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("git %v: %v\n%s", args, err, out)
	}
	return strings.TrimSpace(string(out))
}

func TestReserveConcurrent(t *testing.T) {
	remote := bare(t)
	const clones = 5
	dirs := make([]string, clones)
	for i := range dirs {
		dirs[i] = clone(t, remote)
	}
	var mu sync.Mutex
	var got []int
	var wg sync.WaitGroup
	for _, d := range dirs {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for range 2 {
				n, err := remoteOf(d).Reserve("ABC", 0, abc, nil)
				if err != nil {
					t.Errorf("Reserve: %v", err)
					return
				}
				mu.Lock()
				got = append(got, n)
				mu.Unlock()
			}
		}()
	}
	wg.Wait()
	sort.Ints(got)
	if len(got) != 10 {
		t.Fatalf("got %d results: %v", len(got), got)
	}
	for i, n := range got {
		if n != i+1 {
			t.Fatalf("results %v are not 1..10", got)
		}
	}
	if text := refText(t, remote); text != "10\n" {
		t.Errorf("ref reads %q; want 10", text)
	}
}

func TestReserveRetriesARefusal(t *testing.T) {
	remote := bare(t)
	if _, err := remoteOf(clone(t, remote)).Reserve("ABC", 0, abc, nil); err != nil {
		t.Fatal(err)
	}
	a := clone(t, remote)
	git(t, a, "fetch", "-q", "--no-tags", "origin", "+refs/diskette/*:refs/diskette/*")
	b, err := remoteOf(clone(t, remote)).Reserve("ABC", 0, abc, nil)
	if err != nil || b != 2 {
		t.Fatalf("b: %d, %v", b, err)
	}
	// A's own fetch inside Reserve would normally see B's work, so hide the fetch result:
	// the push is refused only when A's view is stale, which the fetch prevents. Race the
	// fetch with a wrapper git that serves the stale ref once.
	n, err := staleOnce(t, a).Reserve("ABC", 0, abc, nil)
	if err != nil || n != 3 {
		t.Fatalf("a: %d, %v; want 3", n, err)
	}
}

// staleOnce returns a Remote whose first fetch is a no-op, so its first push is built on a stale parent.
func staleOnce(t *testing.T, dir string) Remote {
	t.Helper()
	bin := t.TempDir()
	real, err := exec.LookPath("git")
	if err != nil {
		t.Fatal(err)
	}
	marker := filepath.Join(bin, "done")
	script := "#!/bin/sh\nif [ \"$1\" = fetch ] && [ ! -e '" + marker + "' ]; then : > '" + marker + "'; exit 0; fi\nexec '" + real + "' \"$@\"\n"
	if err := os.WriteFile(filepath.Join(bin, "git"), []byte(script), 0o755); err != nil {
		t.Fatal(err)
	}
	t.Setenv("PATH", bin+string(os.PathListSeparator)+os.Getenv("PATH"))
	return remoteOf(dir)
}

func TestReserveErrorGivesTheReason(t *testing.T) {
	a := clone(t, bare(t))
	_, err := Remote{Dir: a, Name: "nowhere", Deadline: 5 * time.Second}.Reserve("ABC", 0, abc, nil)
	var e *Error
	if !errors.As(err, &e) || e.Reason != "could not reach nowhere" || e.Err == nil {
		t.Fatalf("got %#v from %v", e, err)
	}
}

func TestReserveUnreachable(t *testing.T) {
	a := clone(t, bare(t))
	_, err := Remote{Dir: a, Name: "nowhere", Deadline: 5 * time.Second}.Reserve("ABC", 0, abc, nil)
	if err == nil || !strings.Contains(err.Error(), "could not reach nowhere") {
		t.Fatalf("got %v", err)
	}
}

func TestReserveDeadline(t *testing.T) {
	identity(t)
	a := clone(t, bare(t))
	git(t, a, "remote", "add", "slow", "ssh://example.invalid/x.git")
	t.Setenv("GIT_SSH_COMMAND", "sleep 30 #")
	start := time.Now()
	_, err := Remote{Dir: a, Name: "slow", Deadline: time.Second}.Reserve("ABC", 0, abc, nil)
	if err == nil {
		t.Fatal("expected an error")
	}
	if !strings.Contains(err.Error(), "within 1s") {
		t.Errorf("error %q does not name the deadline", err)
	}
	if d := time.Since(start); d > 2*time.Second {
		t.Errorf("took %v", d)
	}
}

func TestReserveUnreadableCounter(t *testing.T) {
	remote := bare(t)
	a := clone(t, remote)
	blob := gitIn(t, a, "garbage\n", "hash-object", "-w", "--stdin")
	tree := gitIn(t, a, "100644 blob "+blob+"\tsequence\n", "mktree")
	commit := git(t, a, "commit-tree", tree, "-m", "bad")
	git(t, a, "push", "-q", "origin", commit+":"+Ref)

	_, err := remoteOf(a).Reserve("ABC", 0, abc, nil)
	if err == nil || !strings.Contains(err.Error(), "the counter on origin is unreadable") {
		t.Fatalf("got %v", err)
	}
	if got := git(t, remote, "rev-parse", Ref); got != commit {
		t.Errorf("ref moved to %s", got)
	}
}

func TestReserveHookRefusal(t *testing.T) {
	remote := bare(t)
	a := clone(t, remote)
	log := filepath.Join(t.TempDir(), "calls")
	hook := "#!/bin/sh\necho x >> '" + log + "'\nexit 1\n"
	if err := os.WriteFile(filepath.Join(remote, "hooks", "pre-receive"), []byte(hook), 0o755); err != nil {
		t.Fatal(err)
	}
	_, err := remoteOf(a).Reserve("ABC", 0, abc, nil)
	if err == nil || !strings.Contains(err.Error(), "refused the push") {
		t.Fatalf("got %v", err)
	}
	data, _ := os.ReadFile(log)
	if n := strings.Count(string(data), "x"); n != 1 {
		t.Errorf("hook ran %d times; want 1", n)
	}
}

// TestReserveNotFooledByAnIdenticalCommit has two clones build the same tree on the same parent with the same
// author and date. Without a nonce in the message the commits are identical, the second push reports the ref
// up to date, and both clones would hand out the same number.
func TestReserveNotFooledByAnIdenticalCommit(t *testing.T) {
	t.Setenv("GIT_AUTHOR_DATE", "2026-01-01T00:00:00Z")
	t.Setenv("GIT_COMMITTER_DATE", "2026-01-01T00:00:00Z")
	remote := bare(t)
	a := clone(t, remote)
	b := clone(t, remote)
	first, err := remoteOf(a).Reserve("ABC", 0, abc, nil)
	if err != nil || first != 1 {
		t.Fatalf("a: %d, %v", first, err)
	}
	second, err := staleOnce(t, b).Reserve("ABC", 0, abc, nil)
	if err != nil || second != 2 {
		t.Fatalf("b: %d, %v; want 2", second, err)
	}
}

// pushTicket commits a ticket file for code on branch in dir and pushes the branch.
func pushTicket(t *testing.T, dir, branch, code string) {
	t.Helper()
	git(t, dir, "checkout", "-q", "-b", branch)
	folder := filepath.Join(dir, "docs", "dev", "todo", code)
	if err := os.MkdirAll(folder, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(folder, code+"-ticket-x.md"), []byte("x\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	git(t, dir, "add", ".")
	git(t, dir, "commit", "-q", "-m", "add "+code)
	git(t, dir, "push", "-q", "origin", branch)
}

func seedFrom(r Remote) func(ctx context.Context) (int, error) {
	return func(ctx context.Context) (int, error) { return r.Seed(ctx, "ABC", "docs/dev") }
}

func TestSeedReadsRemoteBranches(t *testing.T) {
	remote := bare(t)
	pushTicket(t, clone(t, remote), "feature/x", "ABC-0300")
	b := remoteOf(clone(t, remote))
	n, err := b.Reserve("ABC", 214, abc, seedFrom(b))
	if err != nil || n != 301 {
		t.Fatalf("got %d, %v; want 301", n, err)
	}
}

func TestSeedIgnoresOtherKeys(t *testing.T) {
	remote := bare(t)
	pushTicket(t, clone(t, remote), "feature/x", "XYZ-0900")
	b := remoteOf(clone(t, remote))
	n, err := b.Reserve("ABC", 214, abc, seedFrom(b))
	if err != nil || n != 215 {
		t.Fatalf("got %d, %v; want 215", n, err)
	}
}

func TestSeedTakesTheHighestAcrossBranches(t *testing.T) {
	remote := bare(t)
	a := clone(t, remote)
	pushTicket(t, a, "feature/x", "ABC-0300")
	git(t, a, "checkout", "-q", "--orphan", "feature/y")
	git(t, a, "rm", "-rqf", ".")
	pushTicket(t, a, "feature/z", "ABC-0450")
	b := remoteOf(clone(t, remote))
	n, err := b.Seed(context.Background(), "ABC", "docs/dev")
	if err != nil || n != 450 {
		t.Fatalf("got %d, %v; want 450", n, err)
	}
}

func TestSeedOnlyWhenTheRefIsAbsent(t *testing.T) {
	remote := bare(t)
	a := clone(t, remote)
	if _, err := remoteOf(a).Reserve("ABC", 4, abc, nil); err != nil {
		t.Fatal(err)
	}
	n, err := remoteOf(a).Reserve("ABC", 0, abc, func(context.Context) (int, error) {
		t.Error("the seed ran although the ref exists")
		return 900, nil
	})
	if err != nil || n != 6 {
		t.Fatalf("got %d, %v; want 6", n, err)
	}
}

func TestReserveIgnoresThePrePushHook(t *testing.T) {
	remote := bare(t)
	a := clone(t, remote)
	hook := "#!/bin/sh\nexit 1\n"
	if err := os.WriteFile(filepath.Join(a, ".git", "hooks", "pre-push"), []byte(hook), 0o755); err != nil {
		t.Fatal(err)
	}
	n, err := remoteOf(a).Reserve("ABC", 0, abc, nil)
	if err != nil || n != 1 {
		t.Fatalf("got %d, %v; want 1", n, err)
	}
	if got := refText(t, remote); got != "1\n" {
		t.Errorf("ref reads %q; want 1", got)
	}
}

// TestReserveRetriesAnUnfamiliarRefusalWhenTheRefMoved has the remote's hook move the ref by itself and then refuse the
// push with wording no list of known reasons has, as a server that locks refs in its own way would.
func TestReserveRetriesAnUnfamiliarRefusalWhenTheRefMoved(t *testing.T) {
	remote := bare(t)
	a := clone(t, remote)
	mark := filepath.Join(t.TempDir(), "mark")
	hook := "#!/bin/sh\nif [ -e '" + mark + "' ]; then exit 0; fi\n: > '" + mark + "'\n" +
		"unset GIT_QUARANTINE_PATH GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES\n" +
		"blob=$(echo 5 | git hash-object -w --stdin)\n" +
		"tree=$(printf '100644 blob %s\\tsequence\\n' \"$blob\" | git mktree)\n" +
		"c=$(git commit-tree \"$tree\" -m other)\n" +
		"git update-ref " + Ref + " \"$c\"\n" +
		"echo busy >&2\nexit 1\n"
	if err := os.WriteFile(filepath.Join(remote, "hooks", "pre-receive"), []byte(hook), 0o755); err != nil {
		t.Fatal(err)
	}
	n, err := remoteOf(a).Reserve("ABC", 0, abc, nil)
	if err != nil || n != 6 {
		t.Fatalf("got %d, %v; want 6", n, err)
	}
}

func TestPorcelainStatus(t *testing.T) {
	ref := Ref
	cases := []struct {
		name     string
		out      string
		line     string
		flag     byte
		hasFlag  bool
		lost     bool
		rejected bool
	}{
		{"created", "To /r.git\n*\tabc:" + ref + "\t[new reference]\nDone\n", "*\tabc:" + ref + "\t[new reference]", '*', true, false, false},
		{"fast forward", "To /r.git\n \tabc..def:" + ref + "\tabc..def\nDone\n", " \tabc..def:" + ref + "\tabc..def", ' ', true, false, false},
		{"stale", "To /r.git\n!\tabc:" + ref + "\t[rejected] (fetch first)\nDone\n", "!\tabc:" + ref + "\t[rejected] (fetch first)", '!', true, true, false},
		{"non fast forward", "To /r.git\n!\tabc:" + ref + "\t[rejected] (non-fast-forward)\nDone\n", "!\tabc:" + ref + "\t[rejected] (non-fast-forward)", '!', true, true, false},
		{"hook", "To /r.git\n!\tabc:" + ref + "\t[remote rejected] (pre-receive hook declined)\nDone\n", "!\tabc:" + ref + "\t[remote rejected] (pre-receive hook declined)", '!', true, false, true},
		{"exists", "To /r.git\n!\tabc:" + ref + "\t[remote rejected] (reference already exists)\nDone\n", "!\tabc:" + ref + "\t[remote rejected] (reference already exists)", '!', true, false, true},
		{"no status", "fatal: could not read from remote repository\n", "", 0, false, false, false},
		{"another ref", "To /r.git\n*\tabc:refs/heads/x\t[new branch]\nDone\n", "", 0, false, false, false},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			if got := string(statusLine([]byte(c.out))); got != c.line {
				t.Errorf("statusLine = %q, want %q", got, c.line)
			}
			flag, ok := pushFlag([]byte(c.out))
			if flag != c.flag || ok != c.hasFlag {
				t.Errorf("pushFlag = %q, %v; want %q, %v", flag, ok, c.flag, c.hasFlag)
			}
			if got := lostRace([]byte(c.line)); got != c.lost {
				t.Errorf("lostRace = %v, want %v", got, c.lost)
			}
			if got := remoteRejected([]byte(c.line)); got != c.rejected {
				t.Errorf("remoteRejected = %v, want %v", got, c.rejected)
			}
		})
	}
}

func TestLocalCounter(t *testing.T) {
	remote := bare(t)
	a := clone(t, remote)
	r := remoteOf(a)
	if got := r.LocalCounter("ABC", abc); got != 0 {
		t.Errorf("no ref: got %d, want 0", got)
	}
	if _, err := r.Reserve("ABC", 4, abc, nil); err != nil {
		t.Fatal(err)
	}
	if got := r.LocalCounter("ABC", abc); got != 5 {
		t.Errorf("got %d, want 5", got)
	}
	if got := r.LocalCounter("XYZ", abc); got != 0 {
		t.Errorf("other key: got %d, want 0", got)
	}
}
