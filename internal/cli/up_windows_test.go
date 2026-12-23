//go:build windows

package cli

import "syscall"

// leadsOwnSession reports true: Windows has no sessions to lead, and the board's console is detached by its start flags.
func leadsOwnSession(int) bool { return true }

// running reports whether the process pid still exists and has not exited. It asks whether the process is signaled,
// because Windows sets the exit code some milliseconds earlier, while the process still holds its files and folder open.
func running(pid int) bool {
	h, err := syscall.OpenProcess(syscall.SYNCHRONIZE, false, uint32(pid))
	if err != nil {
		return false
	}
	defer syscall.CloseHandle(h)
	event, err := syscall.WaitForSingleObject(h, 0)
	return err == nil && event == syscall.WAIT_TIMEOUT
}
