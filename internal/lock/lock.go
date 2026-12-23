// Package lock serialises writers with an exclusive lock on a file at a given path: the project's .diskette/lock, the
// .diskette/state.sqlite.lock held while the index opens, and the user's tray.lock.
package lock

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"time"

	"github.com/gofrs/flock"

	"github.com/lioneil/diskette/internal/fail"
)

// Timeout is how long each wait for the project's lock or for the index lasts before the command gives up. Commands
// started together hold a lock one at a time, and on a busy Windows machine each can hold it for most of a second, so
// the wait leaves room for about twenty of them.
var Timeout = 30 * time.Second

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

// TryAcquire takes the exclusive lock on the file path without waiting. It returns false and no error when another
// process holds the lock. The folder of path is made when it does not exist yet.
func TryAcquire(path string) (*Lock, bool, error) {
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return nil, false, err
	}
	// Taking the lock needs only read access, so a lock file that root made does not shut the project's owner out.
	f := flock.New(path, flock.SetPermissions(0o644))
	ok, err := f.TryLock()
	if err != nil {
		return nil, false, err
	}
	if !ok {
		return nil, false, nil
	}
	return &Lock{f: f}, true, nil
}

func (l *Lock) Release() error { return l.f.Unlock() }
