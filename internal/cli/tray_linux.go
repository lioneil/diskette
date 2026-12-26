//go:build linux

package cli

import (
	"os"

	"github.com/godbus/dbus/v5"
)

// trayHost reports whether a program on the session bus hosts tray icons. The error says the bus cannot be reached.
func trayHost() (bool, error) {
	conn, err := dbus.ConnectSessionBus()
	if err != nil {
		return false, err
	}
	defer conn.Close()
	var owned bool
	if err := conn.BusObject().Call("org.freedesktop.DBus.NameHasOwner", 0, "org.kde.StatusNotifierWatcher").Store(&owned); err != nil {
		return false, nil
	}
	return owned, nil
}

// desktopAvailable reports whether the session has a display, which a headless run, such as CI or an SSH session, does
// not. An SSH session can still reach the user's session bus, so the bus says nothing about whether a desktop is in front
// of the user.
func desktopAvailable() bool {
	return os.Getenv("DISPLAY") != "" || os.Getenv("WAYLAND_DISPLAY") != ""
}
