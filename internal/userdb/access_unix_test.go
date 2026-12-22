//go:build !windows

package userdb

import (
	"os"
	"testing"
)

// checkPrivate fails the test when path's mode is not want.
func checkPrivate(t *testing.T, path string, want os.FileMode) {
	t.Helper()
	info, err := os.Stat(path)
	if err != nil {
		t.Fatal(err)
	}
	if info.Mode().Perm() != want {
		t.Errorf("%s: mode %v, want %v", path, info.Mode().Perm(), want)
	}
}
