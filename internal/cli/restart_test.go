package cli

import (
	"os"
	"os/exec"
	"strings"
	"testing"
	"time"

	"github.com/lioneil/diskette/internal/userdb"
)

// TestSelfUpdateRestartsBoards starts two boards open to the network, one of which lets other devices change tickets,
// and checks that both come back from an update as they were, each in a new process.
func TestSelfUpdateRestartsBoards(t *testing.T) {
	binary, err := os.ReadFile(testBinary)
	if err != nil {
		t.Fatal(err)
	}
	path := setupUpdate(t, "0.1.0", serveRelease(t, &fakeRelease{latest: "0.2.0"}, string(binary)))
	// The built binary finds the registry from the environment, so the test process has to look in the same place.
	boardsDBPath = userdb.Path

	read := func() []userdb.Board {
		t.Helper()
		db, _, err := openBoards()
		if err != nil {
			t.Fatal(err)
		}
		defer db.Close()
		boards, err := db.Boards()
		if err != nil {
			t.Fatal(err)
		}
		return boards
	}
	diskette := func(dir string, args ...string) {
		t.Helper()
		cmd := exec.Command(testBinary, args...)
		cmd.Dir = dir
		if out, err := cmd.CombinedOutput(); err != nil {
			t.Fatalf("diskette %s: %v\n%s", strings.Join(args, " "), err, out)
		}
	}

	writable, readOnly := t.TempDir(), t.TempDir()
	var pids []int
	t.Cleanup(func() {
		for _, b := range read() {
			pids = append(pids, b.PID)
		}
		diskette(writable, "down", "--all")
		// Wait for the processes to exit, so the folders they hold open can be removed.
		for _, pid := range pids {
			for end := time.Now().Add(10 * time.Second); running(pid) && time.Now().Before(end); {
				time.Sleep(50 * time.Millisecond)
			}
		}
	})
	diskette(writable, "init", "--key", "RW", "--name", "Writable")
	diskette(writable, "up", "--no-tray", "--port", "0", "--host", "0.0.0.0", "--allow-writes")
	diskette(readOnly, "init", "--key", "RO", "--name", "ReadOnly")
	diskette(readOnly, "up", "--no-tray", "--port", "0", "--host", "0.0.0.0")
	before := read()
	for _, b := range before {
		pids = append(pids, b.PID)
	}
	if len(before) != 2 {
		t.Fatalf("want 2 boards, got %+v", before)
	}

	// The update installs over this file, and the restarted boards run it.
	code, stdout, stderr := run(t, "self-update")
	if code != 0 {
		t.Fatalf("self-update: %d %q %q", code, stdout, stderr)
	}
	if got := content(t, path); got != string(binary) {
		t.Fatal("the program was not replaced")
	}

	after := map[string]userdb.Board{}
	for _, b := range read() {
		after[b.Folder] = b
	}
	for _, was := range before {
		now, ok := after[was.Folder]
		if !ok {
			t.Errorf("%s did not come back: %q %q", was.Name, stdout, stderr)
			continue
		}
		if now.PID == was.PID || now.Port != was.Port || now.Host != was.Host || now.AllowWrites != was.AllowWrites {
			t.Errorf("%s: pid %d, port %d, host %q, writes %v; before the update pid %d, port %d, host %q, writes %v", was.Name,
				now.PID, now.Port, now.Host, now.AllowWrites, was.PID, was.Port, was.Host, was.AllowWrites)
		}
		if probeWithin(now, upProbeWait) != answering {
			t.Errorf("%s does not answer at %s", now.Name, now.URL)
		}
	}
}
