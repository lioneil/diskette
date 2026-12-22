package store

import (
	"bytes"
	"errors"
	"io/fs"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

// GitDates returns the author dates of the first and the last commit that touched the file at path, following
// renames. It reports false when git is missing, the file is outside a repository or no commit has it.
func GitDates(path string) (time.Time, time.Time, bool) {
	cmd := exec.Command("git", "log", "--follow", "--format=%aI", "--", ":(literal)"+filepath.Base(path))
	cmd.Dir = filepath.Dir(path)
	out, err := cmd.Output()
	dates := strings.Fields(string(out))
	if err != nil || len(dates) == 0 {
		return time.Time{}, time.Time{}, false
	}
	last, err := time.Parse(time.RFC3339, dates[0])
	if err != nil {
		return time.Time{}, time.Time{}, false
	}
	first, err := time.Parse(time.RFC3339, dates[len(dates)-1])
	if err != nil {
		return time.Time{}, time.Time{}, false
	}
	return first, last, true
}

// OnlyIgnored reports whether git ignores every file in folder, as in a ticket folder that a branch switch left behind
// with nothing but its local documents. It is false when git cannot tell: git is missing, dir, the project folder, is
// outside a repository, or folder is reached through a symlink. git runs in dir, since a hook may set GIT_DIR relative
// to the project folder.
func OnlyIgnored(dir, folder string) bool {
	var paths strings.Builder
	files := 0
	err := filepath.WalkDir(folder, func(path string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		rel, err := filepath.Rel(dir, path)
		files++
		paths.WriteString(filepath.ToSlash(rel) + "\x00")
		return err
	})
	if err != nil {
		return false
	}
	cmd := exec.Command("git", "check-ignore", "--stdin", "-z")
	cmd.Dir = dir
	cmd.Stdin = strings.NewReader(paths.String())
	out, err := cmd.Output()
	// check-ignore prints each path git ignores, and exits with 1 when it ignores none.
	var exit *exec.ExitError
	if err != nil && !(errors.As(err, &exit) && exit.ExitCode() == 1) {
		return false
	}
	return bytes.Count(out, []byte{0}) == files
}
