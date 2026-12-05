package cli

import (
	"bytes"
	"encoding/json"
	"os"
	"os/exec"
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

// unreservedProject makes a git repository in a new folder, initializes a project in it with the key ST, and sets
// sequence.remote to nowhere, which the repository does not have, so the code cannot be reserved. It changes the
// working directory into the folder.
func unreservedProject(t *testing.T) {
	t.Helper()
	dir := t.TempDir()
	cmd := exec.Command("git", "init", "-q")
	cmd.Dir = dir
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("git init: %v\n%s", err, out)
	}
	t.Chdir(dir)
	if code, _, _ := run(t, "init", "--key", "ST"); code != 0 {
		t.Fatal("init failed")
	}
	f, err := os.OpenFile(filepath.Join(dir, ".diskette", "config.yml"), os.O_APPEND|os.O_WRONLY, 0)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := f.WriteString("sequence:\n  remote: nowhere\n"); err != nil {
		t.Fatal(err)
	}
	if err := f.Close(); err != nil {
		t.Fatal(err)
	}
}

func TestNewPrintsTheWarning(t *testing.T) {
	unreservedProject(t)
	code, stdout, stderr := run(t, "new", "X")
	if code != 0 || !strings.HasPrefix(stdout, "ST-0001\t") || !strings.Contains(stderr, "is not reserved on nowhere") {
		t.Errorf("new: %d stdout %q stderr %q", code, stdout, stderr)
	}

	code, stdout, stderr = run(t, "new", "Y", "--json")
	var got struct {
		Code    string `json:"code"`
		Warning string `json:"warning"`
	}
	if err := json.Unmarshal([]byte(stdout), &got); err != nil {
		t.Fatalf("stdout is not JSON: %v\n%s", err, stdout)
	}
	if code != 0 || got.Code != "ST-0002" || !strings.Contains(got.Warning, "is not reserved on nowhere") || !strings.Contains(stderr, "is not reserved on nowhere") {
		t.Errorf("new --json: %d stdout %q stderr %q", code, stdout, stderr)
	}
}

func TestRenumberPrintsTheWarning(t *testing.T) {
	unreservedProject(t)
	if code, _, _ := run(t, "new", "X"); code != 0 {
		t.Fatal("new failed")
	}
	code, stdout, stderr := run(t, "renumber", "ST-0001")
	if code != 0 || !strings.HasPrefix(stdout, "renumbered ST-0001 to ST-0002") || !strings.Contains(stderr, "ST-0002 is not reserved on nowhere") {
		t.Errorf("renumber: %d stdout %q stderr %q", code, stdout, stderr)
	}
}
