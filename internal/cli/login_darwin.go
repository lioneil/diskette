//go:build darwin

package cli

import (
	"bytes"
	"encoding/xml"
	"errors"
	"io/fs"
	"os"
	"path/filepath"
)

// loginPath is the login entry's file, or on Windows its registry value as HKCU\...\Run\Diskette.
func loginPath() (string, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(home, "Library", "LaunchAgents", "io.github.lioneil.diskette.tray.plist"), nil
}

// xmlText is s escaped for the text of an XML element.
func xmlText(s string) string {
	var b bytes.Buffer
	xml.EscapeText(&b, []byte(s))
	return b.String()
}

// loginOn writes the entry that runs exe with tray --foreground at login, replacing any entry there.
func loginOn(exe string) error {
	path, err := loginPath()
	if err != nil {
		return err
	}
	dbPath, err := boardsDBPath()
	if err != nil {
		return err
	}
	logs := filepath.Join(filepath.Dir(dbPath), "logs")
	if err := os.MkdirAll(logs, 0o700); err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	log := xmlText(filepath.Join(logs, "tray.log"))
	plist := `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>Label</key>
	<string>io.github.lioneil.diskette.tray</string>
	<key>ProgramArguments</key>
	<array>
		<string>` + xmlText(exe) + `</string>
		<string>tray</string>
		<string>--foreground</string>
	</array>
	<key>RunAtLoad</key>
	<true/>
	<key>LimitLoadToSessionType</key>
	<string>Aqua</string>
	<key>StandardOutPath</key>
	<string>` + log + `</string>
	<key>StandardErrorPath</key>
	<string>` + log + `</string>
</dict>
</plist>
`
	return os.WriteFile(path, []byte(plist), 0o644)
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

// loginEnabled reports whether the entry is there and switched on.
func loginEnabled() bool {
	path, err := loginPath()
	if err != nil {
		return false
	}
	_, err = os.Stat(path)
	return err == nil
}
