package store

import (
	"fmt"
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
	err := os.Rename(from, to)
	for i := 0; err != nil && runtime.GOOS == "windows" && i < 20; i++ {
		time.Sleep(100 * time.Millisecond)
		err = os.Rename(from, to)
	}
	return err
}
