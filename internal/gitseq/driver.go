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

// InstallDriver adds the attribute line to dir's .gitattributes and the driver entry to the clone's .git/config. dir
// is the project folder. It does nothing outside a git repository, and running it again changes nothing.
func InstallDriver(dir string) error {
	if _, err := TopLevel(dir); err != nil {
		return nil
	}
	if err := ensureAttribute(filepath.Join(dir, ".gitattributes")); err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(context.Background(), DefaultDeadline)
	defer cancel()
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

// DriverProblems reports what is missing: attributes is true when the .gitattributes line is missing, entry when the
// .git/config entry is. Both are false outside a git repository.
func DriverProblems(dir string) (attributes, entry bool, err error) {
	if _, err := TopLevel(dir); err != nil {
		return false, false, nil
	}
	data, err := os.ReadFile(filepath.Join(dir, ".gitattributes"))
	if err != nil && !os.IsNotExist(err) {
		return false, false, err
	}
	attributes = !hasLine(string(data), Attribute)
	ctx, cancel := context.WithTimeout(context.Background(), DefaultDeadline)
	defer cancel()
	out, err := run(ctx, dir, nil, "config", "--local", "--get", "merge.diskette-sequence.driver")
	entry = err != nil || strings.TrimSpace(string(out)) == ""
	return attributes, entry, nil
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
