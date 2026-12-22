package cli

import (
	"strings"
	"testing"
)

// Scripts and agents parse the output, so nothing that does not go to a terminal may hold a color code.
func TestOutputOffATerminalHasNoColorCodes(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, stderr := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatalf("init: %d %q", code, stderr)
	}
	if code, _, stderr := run(t, "new", "Cache the config"); code != 0 {
		t.Fatalf("new: %d %q", code, stderr)
	}
	for _, args := range [][]string{
		{"--help"}, {"serve", "--help"}, {"--version"}, {"list"}, {"show", "ABC-0001"}, {"check"}, {"delete", "ABC-0001"}, {"list", "--nope"},
	} {
		_, stdout, stderr := run(t, args...)
		if strings.Contains(stdout+stderr, "\x1b") {
			t.Errorf("%v: stdout %q stderr %q", args, stdout, stderr)
		}
	}
}
