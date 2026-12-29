//go:build unix

package domain

import (
	"syscall"
	"testing"
	"time"
)

// Opening a pipe to read it blocks until something writes to it.
func TestRenamePagePassesOverAPipe(t *testing.T) {
	s := setup(t)
	writeFile(t, s, "docs/wiki/a.md", "# A\n")
	if err := syscall.Mkfifo(s.abs("docs/wiki/pipe.md"), 0o644); err != nil {
		t.Skipf("pipes unavailable: %v", err)
	}
	done := make(chan error, 1)
	go func() {
		out, err := s.RenamePage("a", "b")
		if err == nil && len(out.Failed) != 0 {
			t.Errorf("failed: %+v", out.Failed)
		}
		done <- err
	}()
	select {
	case err := <-done:
		if err != nil {
			t.Fatal(err)
		}
	case <-time.After(10 * time.Second):
		t.Fatal("the rename waits for the pipe")
	}
}
