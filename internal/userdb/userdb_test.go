package userdb

import (
	"os"
	"path/filepath"
	"regexp"
	"testing"
	"time"
)

// openTemp opens a database in a folder the test removes.
func openTemp(t *testing.T) *DB {
	t.Helper()
	d, err := Open(filepath.Join(t.TempDir(), "diskette.sqlite"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { d.Close() })
	return d
}

func TestATokenActsAsOneHandleInOneProject(t *testing.T) {
	path := filepath.Join(t.TempDir(), "diskette", "diskette.sqlite")
	d, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer d.Close()
	token, err := d.Token("/work/shop", "claude", false)
	if err != nil || !regexp.MustCompile(`^dsk_[A-Z2-7]{26}$`).MatchString(token) {
		t.Fatalf("token %q %v", token, err)
	}
	if again, err := d.Token("/work/shop", "claude", false); err != nil || again != token {
		t.Errorf("again %q %v", again, err)
	}
	if other, err := d.Token("/work/shop", "ada", false); err != nil || other == token {
		t.Errorf("ada %q %v", other, err)
	}
	if handle, ok, err := d.Handle("/work/shop", token); err != nil || !ok || handle != "claude" {
		t.Errorf("handle %q %v %v", handle, ok, err)
	}
	if _, ok, err := d.Handle("/work/cafe", token); err != nil || ok {
		t.Errorf("another project took the token: %v %v", ok, err)
	}
	rotated, err := d.Token("/work/shop", "claude", true)
	if err != nil || rotated == token {
		t.Fatalf("rotated %q %v", rotated, err)
	}
	if _, ok, _ := d.Handle("/work/shop", token); ok {
		t.Error("the old token still works")
	}
	if handle, ok, _ := d.Handle("/work/shop", rotated); !ok || handle != "claude" {
		t.Errorf("rotated handle %q %v", handle, ok)
	}
	checkPrivate(t, path, 0o600)
	checkPrivate(t, filepath.Dir(path), 0o700)
}

// On Windows the wider modes set here change no access list, so there the test checks only the inherited list.
func TestOpenTightensAWiderDatabaseFile(t *testing.T) {
	t.Setenv("XDG_CONFIG_HOME", t.TempDir())
	t.Setenv("HOME", t.TempDir())
	dir := filepath.Join(t.TempDir(), "diskette")
	if err := os.Mkdir(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.Chmod(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(dir, "diskette.sqlite")
	if err := os.WriteFile(path, nil, 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.Chmod(path, 0o644); err != nil {
		t.Fatal(err)
	}
	d, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	d.Close()
	checkPrivate(t, path, 0o600)
	checkPrivate(t, dir, 0o700)
}

func TestAddBoardReplacesTheFolder(t *testing.T) {
	d := openTemp(t)
	b := Board{Folder: "/work/alpha", Name: "Alpha", Key: "AL", URL: "http://127.0.0.1:7713", Host: "127.0.0.1", Port: 7713, PID: 4127, Started: time.Now(), Secret: "old"}
	if err := d.AddBoard(b); err != nil {
		t.Fatal(err)
	}
	b.PID, b.Port, b.Secret = 9083, 7721, "new"
	if err := d.AddBoard(b); err != nil {
		t.Fatal(err)
	}
	got, err := d.Boards()
	if err != nil {
		t.Fatal(err)
	}
	if len(got) != 1 || got[0].PID != 9083 || got[0].Port != 7721 || got[0].Secret != "new" {
		t.Fatalf("boards = %+v, want one row with pid 9083", got)
	}
}

func TestRemoveBoardKeepsAnotherPID(t *testing.T) {
	d := openTemp(t)
	b := Board{Folder: "/work/alpha", Name: "Alpha", Key: "AL", URL: "http://127.0.0.1:7713", Host: "127.0.0.1", Port: 7713, PID: 4127, Started: time.Now(), Secret: "x"}
	if err := d.AddBoard(b); err != nil {
		t.Fatal(err)
	}
	b.PID = 9083
	if err := d.AddBoard(b); err != nil {
		t.Fatal(err)
	}
	if err := d.RemoveBoard(b.Folder, 4127); err != nil {
		t.Fatal(err)
	}
	if got, _ := d.Boards(); len(got) != 1 {
		t.Fatalf("a stale pid removed the new row: %+v", got)
	}
	if err := d.RemoveBoard(b.Folder, 9083); err != nil {
		t.Fatal(err)
	}
	if got, _ := d.Boards(); len(got) != 0 {
		t.Fatalf("row not removed: %+v", got)
	}
}
