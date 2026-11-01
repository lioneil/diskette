package cli

import (
	"bytes"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/lioneil/diskette/internal/lock"
)

func run(t *testing.T, args ...string) (int, string, string) {
	t.Helper()
	var out, errOut bytes.Buffer
	code := Execute(args, strings.NewReader(""), &out, &errOut)
	return code, out.String(), errOut.String()
}

func TestExitCodesAndTheErrorShape(t *testing.T) {
	dir := t.TempDir()
	t.Chdir(dir)

	if code, _, stderr := run(t, "list"); code != 1 || !strings.Contains(stderr, "not a diskette project") {
		t.Errorf("outside a project: %d %q", code, stderr)
	}
	if code, _, _ := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatal("init failed")
	}
	if code, _, stderr := run(t, "init", "--key", "ABC"); code != 2 || !strings.Contains(stderr, "already a diskette project") {
		t.Errorf("second init: %d %q", code, stderr)
	}
	if code, _, _ := run(t, "new", "Cache the config"); code != 0 {
		t.Fatal("new failed")
	}

	code, stdout, _ := run(t, "edit", "ABC-0001", "--priority", "Hihg", "--json")
	if code != 2 || !strings.Contains(stdout, `{"error":{"code":"validation","message":"priority \"Hihg\" is not valid","hint":"did you mean High?"}}`) {
		t.Errorf("validation: %d %s", code, stdout)
	}
	code, stdout, _ = run(t, "edit", "ABC-0001", "--priority", "Highest", "--json")
	if code != 2 || !strings.Contains(stdout, `{"error":{"code":"validation","message":"priority \"Highest\" is not valid","hint":"use Critical"}}`) {
		t.Errorf("renamed priority: %d %s", code, stdout)
	}
	if code, _, stderr := run(t, "edit", "ABC-0001", "--title", "X", "--expected-hash", "stale"); code != 3 || !strings.Contains(stderr, "changed since it was read") {
		t.Errorf("conflict: %d %q", code, stderr)
	}
	if code, _, _ := run(t, "show", "ABC-0099"); code != 2 {
		t.Errorf("unknown code: %d", code)
	}
	if code, _, _ := run(t, "completion", "bash"); code != 2 {
		t.Errorf("completion command should not exist: %d", code)
	}
	if code, _, _ := run(t, "frobnicate"); code != 2 {
		t.Errorf("unknown command: %d", code)
	}

	lock.Timeout = 200 * time.Millisecond
	t.Cleanup(func() { lock.Timeout = 5 * time.Second })
	held, err := lock.Acquire(filepath.Join(dir, ".diskette"))
	if err != nil {
		t.Fatal(err)
	}
	defer held.Release()
	if code, _, stderr := run(t, "new", "Blocked"); code != 4 || !strings.Contains(stderr, "another diskette process is writing") {
		t.Errorf("lock busy: %d %q", code, stderr)
	}
}
