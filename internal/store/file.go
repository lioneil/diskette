package store

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"runtime"
	"time"

	"github.com/lioneil/diskette/internal/fail"
)

// Read parses the file at path.
func Read(path string) (*Doc, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	d, err := Parse(data)
	if err != nil {
		return nil, fmt.Errorf("%s: %w", path, err)
	}
	return d, nil
}

// Write replaces path through a temp file and a rename, so readers never see half a file.
// A non-empty expectedHash must match the file's current hash, or Write refuses with a conflict.
func Write(path string, data []byte, expectedHash string) (string, error) {
	if expectedHash != "" {
		current, err := os.ReadFile(path)
		if err != nil {
			return "", err
		}
		if hash := HashBytes(current); hash != expectedHash {
			return "", fail.New(fail.Conflict, filepath.Base(path)+" changed since it was read", "its current hash is "+hash)
		}
	}
	mode := os.FileMode(0o644)
	if info, err := os.Stat(path); err == nil {
		mode = info.Mode().Perm()
	}
	tmp, err := os.CreateTemp(filepath.Dir(path), ".diskette-*.tmp")
	if err != nil {
		return "", err
	}
	defer os.Remove(tmp.Name())
	if _, err := tmp.Write(data); err != nil {
		tmp.Close()
		return "", err
	}
	if err := tmp.Chmod(mode); err != nil && runtime.GOOS != "windows" {
		tmp.Close()
		return "", err
	}
	if err := tmp.Sync(); err != nil {
		tmp.Close()
		return "", err
	}
	if err := tmp.Close(); err != nil {
		return "", err
	}
	if err := Rename(tmp.Name(), path); err != nil {
		return "", err
	}
	return HashBytes(data), nil
}

// Rename moves a file or folder. Windows refuses while a file inside is open, so there it retries for up to 2 s.
func Rename(from, to string) error {
	return retry(func() error { return os.Rename(from, to) })
}

// Move moves the file from to the name to, and refuses with fs.ErrExist when another file has it, so nothing is
// overwritten. A disk with no hard links is asked whether the name is free directly before the move.
func Move(from, to string) error {
	// A link refuses a taken name in the same step that takes it, which a rename does not.
	linked := os.Link(from, to)
	if linked == nil {
		if err := retry(func() error { return os.Remove(from) }); err != nil {
			_ = os.Remove(to)
			return err
		}
		return nil
	}
	taken, err := os.Lstat(to)
	if errors.Is(err, fs.ErrNotExist) {
		return Rename(from, to)
	}
	if err != nil {
		return err
	}
	// A disk that reads two spellings as one name finds the file itself at to.
	if own, err := os.Lstat(from); err == nil && os.SameFile(own, taken) {
		return Rename(from, to)
	}
	return &os.LinkError{Op: "rename", Old: from, New: to, Err: fs.ErrExist}
}

// retry runs change, and on Windows again for up to 2 s while it fails.
func retry(change func() error) error {
	err := change()
	for i := 0; err != nil && runtime.GOOS == "windows" && i < 20; i++ {
		time.Sleep(100 * time.Millisecond)
		err = change()
	}
	return err
}
