// Package lock serialises writers with an exclusive lock on .diskette/lock.
package lock

import (
	"context"
	"errors"
	"path/filepath"
	"time"

	"github.com/gofrs/flock"

	"github.com/lioneil/diskette/internal/fail"
)

// Timeout is how long Acquire waits for another writer before giving up.
var Timeout = 5 * time.Second

type Lock struct {
	f *flock.Flock
}

// Acquire takes the exclusive lock in stateDir, waiting up to Timeout.
func Acquire(stateDir string) (*Lock, error) {
	f := flock.New(filepath.Join(stateDir, "lock"))
	ctx, cancel := context.WithTimeout(context.Background(), Timeout)
	defer cancel()
	ok, err := f.TryLockContext(ctx, 50*time.Millisecond)
	if err != nil && !errors.Is(err, context.DeadlineExceeded) {
		return nil, err
	}
	if !ok {
		return nil, fail.New(fail.LockBusy, "another diskette process is writing", "try again in a moment")
	}
	return &Lock{f: f}, nil
}

func (l *Lock) Release() error { return l.f.Unlock() }
