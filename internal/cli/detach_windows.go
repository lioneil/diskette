//go:build windows

package cli

import (
	"os/exec"
	"syscall"
)

// startDetached starts the command newCmd makes with no console and in a process group of its own, so closing the
// terminal does not stop it. The flag 0x00000008 is DETACHED_PROCESS and 0x01000000 is CREATE_BREAKAWAY_FROM_JOB, which
// syscall does not name. A terminal that runs its processes in a job object with kill-on-close would kill the board when
// it closes, so the board asks to leave the job. A job that forbids breakaway refuses the flag, and the board then
// starts without it.
func startDetached(newCmd func() *exec.Cmd) (*exec.Cmd, error) {
	const detached = 0x00000008 | syscall.CREATE_NEW_PROCESS_GROUP
	const breakaway = 0x01000000
	cmd := newCmd()
	cmd.SysProcAttr = &syscall.SysProcAttr{CreationFlags: detached | breakaway, HideWindow: true}
	if err := cmd.Start(); err == nil {
		return cmd, nil
	}
	cmd = newCmd()
	cmd.SysProcAttr = &syscall.SysProcAttr{CreationFlags: detached, HideWindow: true}
	return cmd, cmd.Start()
}
