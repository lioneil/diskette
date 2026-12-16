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
)

// loginPath is the login entry's file, or on Windows its registry value as HKCU\...\Run\Diskette.
func loginPath() (string, error) {
	return runKeyDoc, nil
}

// loginOn writes the entry that runs exe with tray at login, replacing any entry there.
func loginOn(exe string) error {
	k, _, err := registry.CreateKey(registry.CURRENT_USER, runKey, registry.SET_VALUE)
	if err != nil {
		return err
	}
	defer k.Close()
	return k.SetStringValue(runValue, `"`+exe+`" tray`)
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
	_, _, err = k.GetStringValue(runValue)
	return err == nil
}
