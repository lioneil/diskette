package cli

import (
	"strings"
	"testing"
)

func TestReindexNeedsForceWithoutATerminal(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatal("init failed")
	}
	if code, _, _ := run(t, "new", "Cache the config"); code != 0 {
		t.Fatal("new failed")
	}
	if code, _, stderr := run(t, "reindex"); code != 2 || !strings.Contains(stderr, "hint: run diskette reindex --force") {
		t.Errorf("without --force: %d %q", code, stderr)
	}
	if code, stdout, _ := run(t, "reindex", "--force"); code != 0 || stdout != "indexed 1 ticket\n" {
		t.Errorf("with --force: %d %q", code, stdout)
	}
}

func TestReindexRefusesToAskUnderJSON(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatal("init failed")
	}
	code, stdout, stderr := run(t, "reindex", "--json")
	if code != 2 || stderr != "" || !strings.Contains(stdout, `"message":"reindex --json needs --force"`) || !strings.Contains(stdout, `"hint":"run diskette reindex --force"`) {
		t.Errorf("--json without --force: %d %q %q", code, stdout, stderr)
	}
	if code, stdout, _ := run(t, "reindex", "--json", "--force"); code != 0 || stdout != "{\"indexed\":0}\n" {
		t.Errorf("--json with --force: %d %q", code, stdout)
	}
}
