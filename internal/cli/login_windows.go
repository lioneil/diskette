//go:build windows

package cli

import (
	"errors"

	"golang.org/x/sys/windows/registry"
)

const (
	runKey    = `Software\Microsoft\Windows\CurrentVersion\Run`
	runValue  = "Diskette"
	runKeyDoc = `HKCU\` + runKey + `\` + runValue
	// approvedKey holds a binary value named like the Run value. Task Manager's Startup apps page switches an entry off
	// by writing it, with a first byte other than 0x02 or 0x06, and keeps the Run value, which Windows then skips at login.
	approvedKey = `Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run`
)

// loginPath is the login entry's file, or on Windows its registry value as HKCU\...\Run\Diskette.
func loginPath() (string, error) {
	return runKeyDoc, nil
}

// loginOn writes the entry that runs exe with tray --foreground at login, replacing any entry there, and removes the
// approval value so an entry switched off in Task Manager runs again.
func loginOn(exe string) error {
	k, _, err := registry.CreateKey(registry.CURRENT_USER, runKey, registry.SET_VALUE)
	if err != nil {
		return err
	}
	defer k.Close()
	if err := k.SetStringValue(runValue, `"`+exe+`" tray --foreground`); err != nil {
		return err
	}
	a, err := registry.OpenKey(registry.CURRENT_USER, approvedKey, registry.SET_VALUE)
	if err != nil {
		if errors.Is(err, registry.ErrNotExist) {
			return nil
		}
		return err
	}
	defer a.Close()
	if err := a.DeleteValue(runValue); err != nil && !errors.Is(err, registry.ErrNotExist) {
		return err
	}
	return nil
}

// loginOff removes the entry; an entry that is not there is no error.
func loginOff() error {
	k, err := registry.OpenKey(registry.CURRENT_USER, runKey, registry.SET_VALUE)
	if err != nil {
		if errors.Is(err, registry.ErrNotExist) {
			return nil
		}
		return err
	}
	defer k.Close()
	if err := k.DeleteValue(runValue); err != nil && !errors.Is(err, registry.ErrNotExist) {
		return err
	}
	return nil
}

// loginEnabled reports whether the entry is there and switched on.
func loginEnabled() bool {
	k, err := registry.OpenKey(registry.CURRENT_USER, runKey, registry.QUERY_VALUE)
	if err != nil {
		return false
	}
	defer k.Close()
	if _, _, err = k.GetStringValue(runValue); err != nil {
		return false
	}
	a, err := registry.OpenKey(registry.CURRENT_USER, approvedKey, registry.QUERY_VALUE)
	if err != nil {
		return true
	}
	defer a.Close()
	b, _, err := a.GetBinaryValue(runValue)
	if err != nil {
		return true
	}
	return len(b) > 0 && (b[0] == 0x02 || b[0] == 0x06)
}
