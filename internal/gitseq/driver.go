package gitseq

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/lioneil/diskette/internal/store"
)

// MergeSequence reads the sequence files at ours and theirs and writes the larger counter of each key to ours. A
// key that only one side has keeps its counter. Either file failing to parse returns its error before anything is
// written, so ours keeps its bytes.
func MergeSequence(ours, theirs, defaultKey string, order []string) error {
	oursCounters, err := readCounters(ours, defaultKey)
	if err != nil {
		return err
	}
	theirsCounters, err := readCounters(theirs, defaultKey)
	if err != nil {
		return err
	}
	merged := oursCounters
	for key, n := range theirsCounters {
		if m, ok := merged[key]; !ok || n > m {
			merged[key] = n
		}
	}
	if err := store.WriteSequence(ours, defaultKey, order, merged); err != nil {
		return fmt.Errorf("write %s: %w", ours, err)
	}
	return nil
}

// readCounters returns the counters in the sequence file at path. Unlike store.ReadSequence, a missing file is an
// error, because a merge always has both sides.
func readCounters(path, defaultKey string) (map[string]int, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	return store.ParseSequence(data, path, defaultKey)
}

// Attribute is the .gitattributes line that sends the sequence file to the merge driver.
const Attribute = ".diskette/sequence merge=diskette-sequence"

// driverCommand is the command git runs to merge the sequence file; %O, %A, %B and %P are the base, ours, theirs and
// the file's path from the top level.
const driverCommand = "diskette sequence %O %A %B %P"

// InstallDriver adds the attribute line to dir's .gitattributes, unless git already sends the sequence file to the
// driver by some other attributes file, and the driver entry to the clone's .git/config. dir is the project folder. It
// does nothing outside a git repository, and running it again changes nothing.
func InstallDriver(dir string) error {
	if _, err := TopLevel(dir); err != nil {
		return nil
	}
	ctx, cancel := context.WithTimeout(context.Background(), DefaultDeadline)
	defer cancel()
	if !attributeSet(ctx, dir) {
		if err := ensureAttribute(filepath.Join(dir, ".gitattributes")); err != nil {
			return err
		}
	}
	for _, kv := range [][2]string{
		{"merge.diskette-sequence.name", "diskette sequence counters"},
		{"merge.diskette-sequence.driver", driverCommand},
	} {
		if _, err := run(ctx, dir, nil, "config", "--local", kv[0], kv[1]); err != nil {
			return err
		}
	}
	return nil
}

// DriverProblems reports what is missing, as git itself sees it: attributes is true when git does not send the sequence
// file to the driver, whichever attributes file says so, and entry when no scope of git's configuration has the driver
// entry. Both are false outside a git repository.
func DriverProblems(dir string) (attributes, entry bool, err error) {
	if _, err := TopLevel(dir); err != nil {
		return false, false, nil
	}
	ctx, cancel := context.WithTimeout(context.Background(), DefaultDeadline)
	defer cancel()
	attributes = !attributeSet(ctx, dir)
	out, err := run(ctx, dir, nil, "config", "--get", "merge.diskette-sequence.driver")
	entry = err != nil || strings.TrimSpace(string(out)) == ""
	return attributes, entry, nil
}

// attributeSet reports whether git sends the sequence file of the project in dir to the diskette-sequence driver.
func attributeSet(ctx context.Context, dir string) bool {
	out, err := run(ctx, dir, nil, "check-attr", "merge", "--", ".diskette/sequence")
	return err == nil && strings.HasSuffix(strings.TrimSpace(string(out)), ": merge: diskette-sequence")
}

// ConfigPath returns the path of the clone's git config that holds the driver entry, as git reports it for the project
// in dir. It is relative to dir when it is inside it and absolute otherwise.
func ConfigPath(dir string) (string, error) {
	ctx, cancel := context.WithTimeout(context.Background(), DefaultDeadline)
	defer cancel()
	out, err := run(ctx, dir, nil, "rev-parse", "--git-path", "config")
	if err != nil {
		return "", err
	}
	path := strings.TrimSpace(string(out))
	if !filepath.IsAbs(path) {
		path = filepath.Join(dir, path)
	}
	path, err = filepath.Abs(path)
	if err != nil {
		return "", err
	}
	if rel, err := filepath.Rel(dir, path); err == nil && rel != ".." && !strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
		return rel, nil
	}
	return path, nil
}

// hasLine reports whether text has a line equal to line.
func hasLine(text, line string) bool {
	for _, l := range strings.Split(text, "\n") {
		if strings.TrimRight(l, "\r") == line {
			return true
		}
	}
	return false
}

// ensureAttribute adds Attribute to the file at path once, creating the file when it is missing and starting the line
// on its own when the file does not end in a newline.
func ensureAttribute(path string) error {
	data, err := os.ReadFile(path)
	if err != nil && !os.IsNotExist(err) {
		return err
	}
	text := string(data)
	if hasLine(text, Attribute) {
		return nil
	}
	if text != "" && !strings.HasSuffix(text, "\n") {
		text += "\n"
	}
	return os.WriteFile(path, []byte(text+Attribute+"\n"), 0o644)
}
