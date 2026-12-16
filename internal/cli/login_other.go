//go:build !linux && !darwin && !windows

package cli

import (
	"errors"
	"runtime"
)

var errLoginUnsupported = errors.New("start at login is not supported on " + runtime.GOOS)

// loginPath is the login entry's file, or on Windows its registry value as HKCU\...\Run\Diskette.
func loginPath() (string, error) {
	return "", errLoginUnsupported
}

// loginOn writes the entry that runs exe with tray at login, replacing any entry there.
func loginOn(exe string) error {
	return errLoginUnsupported
}

// loginOff removes the entry; an entry that is not there is no error.
func loginOff() error {
	return errLoginUnsupported
}

// loginEnabled reports whether the entry is there and switched on.
func loginEnabled() bool {
	return false
}
