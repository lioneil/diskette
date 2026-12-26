//go:build !linux

package cli

// trayHost is true: macOS and Windows always have a place for a tray icon.
func trayHost() (bool, error) { return true, nil }

// desktopAvailable is true: macOS and Windows sessions always have a desktop.
func desktopAvailable() bool { return true }
