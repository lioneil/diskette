//go:build !windows

package cli

import (
	"os/exec"
	"syscall"
)

// startDetached starts the command newCmd makes in a session of its own, so closing the terminal does not stop it.
func startDetached(newCmd func() *exec.Cmd) (*exec.Cmd, error) {
	cmd := newCmd()
	cmd.SysProcAttr = &syscall.SysProcAttr{Setsid: true}
	return cmd, cmd.Start()
}
