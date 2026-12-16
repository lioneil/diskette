//go:build windows

package cli

import (
	"os/exec"
	"syscall"
)

// detach starts cmd with no console and in a process group of its own, so closing the terminal does not stop it. The
// flag 0x00000008 is DETACHED_PROCESS, which syscall does not name.
func detach(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{CreationFlags: 0x00000008 | syscall.CREATE_NEW_PROCESS_GROUP, HideWindow: true}
}
