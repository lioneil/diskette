package gitseq

import (
	"fmt"
	"os"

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
