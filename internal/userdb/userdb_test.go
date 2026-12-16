package userdb

import (
	"path/filepath"
	"testing"
	"time"
)

func openTemp(t *testing.T) *DB {
	t.Helper()
	d, err := Open(filepath.Join(t.TempDir(), "diskette.sqlite"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { d.Close() })
	return d
}

func TestBoardsListsWhatWasAdded(t *testing.T) {
	d := openTemp(t)
	first := Board{Folder: "/work/alpha", Name: "Alpha", Key: "AL", URL: "http://127.0.0.1:7713", Host: "127.0.0.1", Port: 7713, PID: 4127, Started: time.Date(2026, 3, 4, 5, 6, 7, 123456789, time.UTC), Log: "/work/alpha/serve.log", Secret: "s-one"}
	second := Board{Folder: "/work/beta", Name: "Beta", Key: "BE", URL: "http://127.0.0.1:7719", Host: "127.0.0.1", Port: 7719, PID: 9083, Started: first.Started.Add(time.Minute), Secret: "s-two"}
	if err := d.AddBoard(second); err != nil {
		t.Fatal(err)
	}
	if err := d.AddBoard(first); err != nil {
		t.Fatal(err)
	}
	got, err := d.Boards()
	if err != nil {
		t.Fatal(err)
	}
	if len(got) != 2 {
		t.Fatalf("got %d boards, want 2", len(got))
	}
	for i, want := range []Board{first, second} {
		if !got[i].Started.Equal(want.Started) {
			t.Errorf("board %d started %v, want %v", i, got[i].Started, want.Started)
		}
		got[i].Started = want.Started
		if got[i] != want {
			t.Errorf("board %d = %+v, want %+v", i, got[i], want)
		}
	}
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
