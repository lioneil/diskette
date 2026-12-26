//go:build linux

package cli

import (
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
)

// loginPath is the login entry's file, or on Windows its registry value as HKCU\...\Run\Diskette.
func loginPath() (string, error) {
	dir, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(dir, "autostart", "diskette.desktop"), nil
}

// loginOn writes the entry that runs exe with tray --foreground at login, replacing any entry there.
func loginOn(exe string) error {
	path, err := loginPath()
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	lines := []string{
		"[Desktop Entry]",
		"Type=Application",
		"Name=Diskette",
		"Comment=Show the running boards in the system tray",
		"Exec=" + desktopExec(exe) + " tray --foreground",
		"Icon=diskette",
		"Terminal=false",
		"NoDisplay=true",
		"X-GNOME-Autostart-enabled=true",
	}
	return os.WriteFile(path, []byte(strings.Join(lines, "\n")+"\n"), 0o644)
}

// loginOff removes the entry; an entry that is not there is no error.
func loginOff() error {
	path, err := loginPath()
	if err != nil {
		return err
	}
	if err := os.Remove(path); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	return nil
}

// loginEnabled reports whether the entry is there and switched on. GNOME's Startup Applications switches an entry off
// with Hidden=true or X-GNOME-Autostart-enabled=false.
func loginEnabled() bool {
	path, err := loginPath()
	if err != nil {
		return false
	}
	data, err := os.ReadFile(path)
	if err != nil {
		return false
	}
	for _, line := range strings.Split(string(data), "\n") {
		switch strings.TrimSpace(line) {
		case "Hidden=true", "X-GNOME-Autostart-enabled=false":
			return false
		}
	}
	return true
}

// desktopExec is exe quoted for the Exec key of a desktop entry.
func desktopExec(exe string) string {
	var b strings.Builder
	b.WriteByte('"')
	for _, r := range exe {
		switch r {
		case '"', '`', '$':
			b.WriteString(`\\`)
			b.WriteRune(r)
		case '\\':
			b.WriteString(`\\\\`)
		case '%':
			b.WriteString("%%")
		default:
			b.WriteRune(r)
		}
	}
	b.WriteByte('"')
	return b.String()
}
