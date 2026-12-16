//go:build !windows

package cli

import (
	"syscall"

	"golang.org/x/sys/unix"
)

// leadsOwnSession reports whether the process pid leads a session of its own, as a board that up detached does.
func leadsOwnSession(pid int) bool {
	sid, err := unix.Getsid(pid)
	return err == nil && sid == pid
}

// running reports whether the process pid still exists.
func running(pid int) bool {
	return syscall.Kill(pid, 0) == nil
}
