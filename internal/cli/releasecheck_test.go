package cli

import (
	"context"
	"testing"
	"time"

	"github.com/lioneil/diskette/internal/userdb"
)

func TestWatchReleasesFollowsTheStoredChoice(t *testing.T) {
	r := &fakeRelease{latest: "0.2.0"}
	setupUpdate(t, "0.1.0", serveRelease(t, r, "new binary"))
	path, err := boardsDBPath()
	if err != nil {
		t.Fatal(err)
	}
	db, err := userdb.Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()

	if err := db.SetReleaseCheckOff(true); err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 500*time.Millisecond)
	defer cancel()
	watchReleases(ctx, db)
	if n := r.requests.Load(); n != 0 {
		t.Fatalf("%d requests with the check off, want 0", n)
	}

	// The same setup with the choice on: a request shows the check is still due, so the run above left its claim unused.
	if err := db.SetReleaseCheckOff(false); err != nil {
		t.Fatal(err)
	}
	ctx, cancel = context.WithCancel(context.Background())
	done := make(chan struct{})
	go func() {
		watchReleases(ctx, db)
		close(done)
	}()
	for deadline := time.Now().Add(5 * time.Second); r.requests.Load() == 0 && time.Now().Before(deadline); {
		time.Sleep(10 * time.Millisecond)
	}
	cancel()
	<-done
	if n := r.requests.Load(); n != 1 {
		t.Fatalf("%d requests with the check on, want 1", n)
	}
}
