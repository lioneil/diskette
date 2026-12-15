package cli

import "testing"

func TestVersionFlagPrintsTheVersion(t *testing.T) {
	code, stdout, stderr := run(t, "--version")
	if code != 0 || stdout != "diskette dev\n" || stderr != "" {
		t.Errorf("--version: %d %q %q", code, stdout, stderr)
	}
}
