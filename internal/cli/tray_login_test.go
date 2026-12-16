//go:build linux || darwin

package cli

import (
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
)

func TestTrayLogin(t *testing.T) {
	config := t.TempDir()
	env := append(os.Environ(), "XDG_CONFIG_HOME="+config, "HOME="+config)
	entry := filepath.Join(config, "autostart", "diskette.desktop")
	if runtime.GOOS == "darwin" {
		entry = filepath.Join(config, "Library", "LaunchAgents", "io.github.lioneil.diskette.tray.plist")
	}
	run := func(args ...string) (string, error) {
		cmd := exec.Command(testBinary, args...)
		cmd.Dir = config
		cmd.Env = env
		out, err := cmd.CombinedOutput()
		return string(out), err
	}

	out, err := run("tray", "--login", "on")
	if err != nil {
		t.Fatalf("tray --login on failed: %v\n%s", err, out)
	}
	if !strings.Contains(out, "Start at login is on: "+entry) {
		t.Fatalf("tray --login on: unexpected output:\n%s", out)
	}
	data, err := os.ReadFile(entry)
	if err != nil {
		t.Fatalf("the entry is missing: %v", err)
	}
	if !strings.Contains(string(data), filepath.Base(testBinary)) || !strings.Contains(string(data), "tray") {
		t.Fatalf("the entry does not run the binary with tray:\n%s", data)
	}

	out, err = run("--json", "tray", "--login", "off")
	if err != nil {
		t.Fatalf("--json tray --login off failed: %v\n%s", err, out)
	}
	var got struct {
		Login bool   `json:"login"`
		Path  string `json:"path"`
	}
	if err := json.Unmarshal([]byte(out), &got); err != nil {
		t.Fatalf("the output is not JSON: %v\n%s", err, out)
	}
	if got.Login || got.Path != entry {
		t.Fatalf("got %+v, want login false and path %s", got, entry)
	}
	if _, err := os.Stat(entry); !os.IsNotExist(err) {
		t.Fatalf("the entry is still there: %v", err)
	}

	out, err = run("tray", "--login", "off")
	if err != nil || !strings.Contains(out, "Start at login is off") {
		t.Fatalf("a second tray --login off: %v\n%s", err, out)
	}

	out, err = run("tray", "--login", "maybe")
	if err == nil || !strings.Contains(out, `invalid --login "maybe"`) || !strings.Contains(out, "use --login on or --login off") {
		t.Fatalf("tray --login maybe: %v\n%s", err, out)
	}
}
