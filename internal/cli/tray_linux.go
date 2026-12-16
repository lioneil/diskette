//go:build linux

package cli

import (
	"os"
	"path/filepath"

	"github.com/godbus/dbus/v5"
)

// trayHost reports whether a program on the session bus hosts tray icons.
func trayHost() bool {
	conn, err := dbus.ConnectSessionBus()
	if err != nil {
		return false
	}
	defer conn.Close()
	var owned bool
	if err := conn.BusObject().Call("org.freedesktop.DBus.NameHasOwner", 0, "org.kde.StatusNotifierWatcher").Store(&owned); err != nil {
		return false
	}
	return owned
}

// desktopAvailable reports whether the session has a display or a session bus, which a headless run, such as CI or an
// SSH session, does not.
func desktopAvailable() bool {
	if os.Getenv("DISPLAY") != "" || os.Getenv("WAYLAND_DISPLAY") != "" || os.Getenv("DBUS_SESSION_BUS_ADDRESS") != "" {
		return true
	}
	_, err := os.Stat(filepath.Join(os.Getenv("XDG_RUNTIME_DIR"), "bus"))
	return err == nil
}
