package cli

import (
	"strings"
	"testing"
)

func TestListSprintNoneShowsTheTicketsInNoSprint(t *testing.T) {
	t.Chdir(t.TempDir())
	for _, args := range [][]string{
		{"init", "--key", "ABC", "--name", "Shop"},
		{"sprint", "new", "One"},
		{"new", "Cache the config"},
		{"new", "Fix the parser"},
		{"sprint", "add", "SPRINT-0001", "ABC-0001"},
	} {
		if code, _, stderr := run(t, args...); code != 0 {
			t.Fatalf("%v: %d %s", args, code, stderr)
		}
	}
	code, out, _ := run(t, "list", "sprint=none")
	if code != 0 || !strings.Contains(out, "ABC-0002") || strings.Contains(out, "ABC-0001") {
		t.Errorf("table: %d %q", code, out)
	}
	code, out, _ = run(t, "list", "sprint=none", "--json")
	if code != 0 || !strings.Contains(out, `"ABC-0002"`) || strings.Contains(out, `"ABC-0001"`) {
		t.Errorf("json: %d %q", code, out)
	}
	if code, out, _ := run(t, "list", "--help"); code != 0 || !strings.Contains(out, "sprint=none the tickets in no sprint") {
		t.Errorf("help: %d %q", code, out)
	}
}
