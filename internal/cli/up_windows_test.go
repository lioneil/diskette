//go:build windows

package cli

import "syscall"

// leadsOwnSession reports true: Windows has no sessions to lead, and the board's console is detached by its start flags.
func leadsOwnSession(int) bool { return true }

// running reports whether the process pid still exists and has not exited.
func running(pid int) bool {
	const queryLimited, stillActive = 0x1000, 259
	h, err := syscall.OpenProcess(queryLimited, false, uint32(pid))
	if err != nil {
		return false
	}
	defer syscall.CloseHandle(h)
	var code uint32
	return syscall.GetExitCodeProcess(h, &code) == nil && code == stillActive
}
