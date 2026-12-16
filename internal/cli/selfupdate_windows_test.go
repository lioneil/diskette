//go:build windows

package cli

import (
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"testing"
	"time"
)

// TestHoldProcess is the program TestSwapWhileRunning starts: it runs until its standard input closes.
func TestHoldProcess(t *testing.T) {
	if os.Getenv("DISKETTE_TEST_HOLD") == "" {
		t.Skip("runs only as the held program")
	}
	io.Copy(io.Discard, os.Stdin)
}

func TestSwapWhileRunning(t *testing.T) {
	dir := t.TempDir()
	target := filepath.Join(dir, "diskette.exe")
	self, err := os.ReadFile(os.Args[0])
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(target, self, 0o755); err != nil {
		t.Fatal(err)
	}
	cmd := exec.Command(target, "-test.run=^TestHoldProcess$")
	cmd.Env = append(os.Environ(), "DISKETTE_TEST_HOLD=1")
	stdin, err := cmd.StdinPipe()
	if err != nil {
		t.Fatal(err)
	}
	if err := cmd.Start(); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		stdin.Close()
		cmd.Wait()
	})

	staged := filepath.Join(dir, ".diskette.new")
	if err := os.WriteFile(staged, []byte("new binary"), 0o755); err != nil {
		t.Fatal(err)
	}
	oldSelf := selfPath
	selfPath = func() (string, error) { return target, nil }
	t.Cleanup(func() { selfPath = oldSelf })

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

	stdin.Close()
	cmd.Wait()
	deadline := time.Now().Add(5 * time.Second)
	for {
		cleanAfterUpdate()
		if _, err := os.Stat(target + ".old"); os.IsNotExist(err) {
			return
		}
		if time.Now().After(deadline) {
			t.Fatal("cleanup did not remove the old binary after the process exited")
		}
		time.Sleep(100 * time.Millisecond)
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
