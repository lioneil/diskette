//go:build windows

package cli

import (
	"bufio"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"testing"
	"time"
)

// TestHoldProcess is the program the swap tests start: it prints ready, then runs until its standard input closes.
func TestHoldProcess(t *testing.T) {
	if os.Getenv("DISKETTE_TEST_HOLD") == "" {
		t.Skip("runs only as the held program")
	}
	os.Stdout.WriteString("ready\n")
	io.Copy(io.Discard, os.Stdin)
}

// holdCopy writes a copy of the test binary at path, runs it as the held program and waits until it says it is running.
// The returned function stops it and waits for it to exit.
func holdCopy(t *testing.T, path string) func() {
	t.Helper()
	self, err := os.ReadFile(os.Args[0])
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, self, 0o755); err != nil {
		t.Fatal(err)
	}
	cmd := exec.Command(path, "-test.run=^TestHoldProcess$")
	cmd.Env = append(os.Environ(), "DISKETTE_TEST_HOLD=1")
	stdin, err := cmd.StdinPipe()
	if err != nil {
		t.Fatal(err)
	}
	stdout, err := cmd.StdoutPipe()
	if err != nil {
		t.Fatal(err)
	}
	if err := cmd.Start(); err != nil {
		t.Fatal(err)
	}
	stopped := false
	stop := func() {
		if stopped {
			return
		}
		stopped = true
		stdin.Close()
		cmd.Wait()
	}
	t.Cleanup(stop)
	line, err := bufio.NewReader(stdout).ReadString('\n')
	if err != nil || line != "ready\n" {
		t.Fatalf("the held program did not start: %q %v", line, err)
	}
	return stop
}

// removedWithin reports whether cleanAfterUpdate removes path within five seconds.
func removedWithin(path string) bool {
	deadline := time.Now().Add(5 * time.Second)
	for {
		cleanAfterUpdate()
		if _, err := os.Stat(path); os.IsNotExist(err) {
			return true
		}
		if time.Now().After(deadline) {
			return false
		}
		time.Sleep(100 * time.Millisecond)
	}
}

func useSelfPath(t *testing.T, target string) {
	t.Helper()
	oldSelf := selfPath
	selfPath = func() (string, error) { return target, nil }
	t.Cleanup(func() { selfPath = oldSelf })
}

func TestSwapWhileRunning(t *testing.T) {
	dir := t.TempDir()
	target := filepath.Join(dir, "diskette.exe")
	stop := holdCopy(t, target)

	staged := filepath.Join(dir, ".diskette.new")
	if err := os.WriteFile(staged, []byte("new binary"), 0o755); err != nil {
		t.Fatal(err)
	}
	useSelfPath(t, target)

	if err := swapBinary(staged, target); err != nil {
		t.Fatalf("swap while running: %v", err)
	}
	if got := content(t, target); got != "new binary" {
		t.Errorf("target holds %d bytes, want the new binary", len(got))
	}
	if _, err := os.Stat(target + ".old"); err != nil {
		t.Errorf("the old binary is not kept: %v", err)
	}
	cleanAfterUpdate()
	if _, err := os.Stat(target + ".old"); err != nil {
		t.Errorf("cleanup removed the old binary while it runs: %v", err)
	}

	stop()
	if !removedWithin(target + ".old") {
		t.Fatal("cleanup did not remove the old binary after the process exited")
	}
}

func TestSwapWhileAnEarlierCopyRuns(t *testing.T) {
	dir := t.TempDir()
	target := filepath.Join(dir, "diskette.exe")
	stop := holdCopy(t, target+".old")
	if err := os.WriteFile(target, []byte("installed binary"), 0o755); err != nil {
		t.Fatal(err)
	}
	staged := filepath.Join(dir, ".diskette.new")
	if err := os.WriteFile(staged, []byte("new binary"), 0o755); err != nil {
		t.Fatal(err)
	}
	useSelfPath(t, target)

	if err := swapBinary(staged, target); err != nil {
		t.Fatalf("swap with a running .old: %v", err)
	}
	if got := content(t, target); got != "new binary" {
		t.Errorf("target holds %q, want the new binary", got)
	}
	if got := content(t, target+".old.1"); got != "installed binary" {
		t.Errorf(".old.1 holds %d bytes, want the installed binary", len(got))
	}

	stop()
	if !removedWithin(target+".old") || !removedWithin(target+".old.1") {
		t.Fatal("cleanup did not remove both old copies after the process exited")
	}
}

func TestSwapPutsTheOldBinaryBack(t *testing.T) {
	dir := t.TempDir()
	target := filepath.Join(dir, "diskette.exe")
	if err := os.WriteFile(target, []byte("old binary"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := swapBinary(filepath.Join(dir, ".diskette.new"), target); err == nil {
		t.Fatal("swap with no staged file succeeded")
	}
	if got := content(t, target); got != "old binary" {
		t.Errorf("target holds %q, want the old binary", got)
	}
	if _, err := os.Stat(target + ".old"); !os.IsNotExist(err) {
		t.Errorf("the .old file is left: %v", err)
	}
}
