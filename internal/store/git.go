package store

import (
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
// with nothing but its local documents. It is false when git is missing or dir, the project folder, is outside a
// repository. git runs in dir, since a hook may set GIT_DIR relative to the project folder.
func OnlyIgnored(dir, folder string) bool {
	rel, err := filepath.Rel(dir, folder)
	if err != nil {
		return false
	}
	cmd := exec.Command("git", "ls-files", "--cached", "--others", "--exclude-standard", "--", ":(literal)"+filepath.ToSlash(rel))
	cmd.Dir = dir
	out, err := cmd.Output()
	return err == nil && len(out) == 0
}
