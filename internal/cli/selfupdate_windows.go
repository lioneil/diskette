//go:build windows

package cli

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"golang.org/x/sys/windows"
)

const (
	renameRetryEvery = 100 * time.Millisecond
	renameRetryFor   = 10 * time.Second
)

// renameRetrying renames from to to, and tries again every renameRetryEvery for up to renameRetryFor while the error is
// a sharing violation or access denied, which a virus scanner holding the file for a moment causes. It returns the last
// error.
func renameRetrying(from, to string) error {
	deadline := time.Now().Add(renameRetryFor)
	for {
		err := os.Rename(from, to)
		if err == nil || !(errors.Is(err, windows.ERROR_SHARING_VIOLATION) || errors.Is(err, windows.ERROR_ACCESS_DENIED)) || time.Now().After(deadline) {
			return err
		}
		time.Sleep(renameRetryEvery)
	}
}

// asideName is the name for the nth old copy of target: target.old, then target.old.1, target.old.2 and so on.
func asideName(target string, n int) string {
	if n == 0 {
		return target + ".old"
	}
	return target + ".old." + strconv.Itoa(n)
}

// freeAside returns the first aside name of target that is free after removing what can be removed. A copy that a
// process from an earlier update still runs cannot be removed, so the next name is tried.
func freeAside(target string) (string, error) {
	for n := 0; n < 1000; n++ {
		name := asideName(target, n)
		_ = os.Remove(name)
		if _, err := os.Lstat(name); os.IsNotExist(err) {
			return name, nil
		}
	}
	return "", errors.New("no free name to keep the old diskette under")
}

// swapBinary renames target aside to the first free target.old name, which Windows allows while target runs, and
// renames the staged file to target. When the last rename fails it puts the aside file back, and when that fails too it
// returns a *rollbackError.
func swapBinary(staged, target string) error {
	old, err := freeAside(target)
	if err != nil {
		return err
	}
	if err := renameRetrying(target, old); err != nil {
		return err
	}
	if err := renameRetrying(staged, target); err != nil {
		if back := renameRetrying(old, target); back != nil {
			return &rollbackError{aside: old, err: fmt.Errorf("%w; putting %s back failed: %v", err, old, back)}
		}
		return err
	}
	return nil
}

// cleanAfterUpdate removes the .old and .old.<n> files beside the running binary, ignoring any error. A copy a process
// still runs stays.
func cleanAfterUpdate() {
	path, err := selfPath()
	if err != nil {
		return
	}
	entries, err := os.ReadDir(filepath.Dir(path))
	if err != nil {
		return
	}
	prefix := filepath.Base(path) + ".old"
	for _, e := range entries {
		rest, ok := strings.CutPrefix(e.Name(), prefix)
		if !ok {
			continue
		}
		if rest != "" {
			if _, err := strconv.Atoi(strings.TrimPrefix(rest, ".")); err != nil || !strings.HasPrefix(rest, ".") {
				continue
			}
		}
		_ = os.Remove(filepath.Join(filepath.Dir(path), e.Name()))
	}
}
