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
