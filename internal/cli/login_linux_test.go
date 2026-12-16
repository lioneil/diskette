//go:build linux

package cli

import "testing"

func TestDesktopExec(t *testing.T) {
	cases := map[string]string{
		"/tmp/my $dir%/diskette":      `"/tmp/my \\$dir%%/diskette"`,
		"/home/a/.local/bin/diskette": `"/home/a/.local/bin/diskette"`,
	}
	for exe, want := range cases {
		if got := desktopExec(exe); got != want {
			t.Errorf("desktopExec(%q) = %s, want %s", exe, got, want)
		}
	}
}
