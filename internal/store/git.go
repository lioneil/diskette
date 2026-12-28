package store

import (
	"bytes"
	"errors"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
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

// GitCopies returns, for each of paths that is in git's index, the file as the index holds it, which is what a checkout
// or a pull wrote until an edit is staged. It returns none when git cannot tell. git runs in dir, the project folder.
func GitCopies(dir string, paths []string) map[string][]byte {
	var names strings.Builder
	for _, path := range paths {
		rel, err := filepath.Rel(dir, path)
		if err != nil {
			return nil
		}
		names.WriteString(":./" + filepath.ToSlash(rel) + "\n")
	}
	cmd := exec.Command("git", "cat-file", "--batch")
	cmd.Dir = dir
	cmd.Stdin = strings.NewReader(names.String())
	out, err := cmd.Output()
	if err != nil {
		return nil
	}
	copies := map[string][]byte{}
	// Each answer, in the order asked, is a line ending in missing, or one ending in the size of the content that follows.
	for _, path := range paths {
		header, rest, ok := bytes.Cut(out, []byte("\n"))
		if !ok {
			break
		}
		out = rest
		fields := strings.Fields(string(header))
		if len(fields) == 0 {
			break
		}
		size, err := strconv.Atoi(fields[len(fields)-1])
		if err != nil || size >= len(out) {
			continue
		}
		copies[path], out = out[:size], out[size+1:]
	}
	return copies
}

// GitWriting reports whether git holds the lock of its index, as it does while a checkout, a merge or a pull is writing
// files. It is false when git cannot tell.
func GitWriting(dir string) bool {
	cmd := exec.Command("git", "rev-parse", "--git-path", "index.lock")
	cmd.Dir = dir
	out, err := cmd.Output()
	if err != nil {
		return false
	}
	path := strings.TrimSpace(string(out))
	if !filepath.IsAbs(path) {
		path = filepath.Join(dir, path)
	}
	_, err = os.Lstat(path)
	return err == nil
}
