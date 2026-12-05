package store

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"slices"
	"strconv"
	"strings"
)

// ErrBadSequence is what the error of ReadSequence wraps when a line of the file is not a counter, so a caller can
// tell it from an I/O error with errors.Is.
var ErrBadSequence = errors.New("bad sequence line")

type badLine struct{ msg string }

func (e badLine) Error() string { return e.msg }
func (e badLine) Unwrap() error { return ErrBadSequence }

// ReadSequence reads the counters in a .diskette/sequence file. A bare number is the counter of defaultKey, and a
// "KEY N" line is the counter of KEY. A missing file reads as no counters. A line that is neither makes an error
// naming the file and the line, which satisfies errors.Is(err, ErrBadSequence); the counters read from the other
// lines are returned with it. Any other error is an I/O error.
func ReadSequence(path, defaultKey string) (map[string]int, error) {
	data, err := os.ReadFile(path)
	if errors.Is(err, fs.ErrNotExist) {
		return map[string]int{}, nil
	}
	if err != nil {
		return map[string]int{}, err
	}
	return ParseSequence(data, path, defaultKey)
}

// ParseSequence reads the counters in the text of a sequence file, as ReadSequence does. name stands in for the
// file's path in the error for a line that is not a counter.
func ParseSequence(data []byte, name, defaultKey string) (map[string]int, error) {
	counters := map[string]int{}
	var bad error
	for _, line := range strings.Split(string(data), "\n") {
		fields := strings.Fields(line)
		if len(fields) == 0 {
			continue
		}
		key, number := defaultKey, ""
		switch len(fields) {
		case 1:
			number = fields[0]
		case 2:
			key, number = fields[0], fields[1]
		}
		n, err := strconv.Atoi(number)
		if number == "" || err != nil {
			if bad == nil {
				bad = badLine{fmt.Sprintf("%s: %q is not a counter", name, strings.TrimSpace(line))}
			}
			continue
		}
		counters[key] = n
	}
	return counters, bad
}

// WriteSequence writes the counters: a bare number while order lists defaultKey alone and it is the only key with a
// counter, else one "KEY N" line per key, the keys in order first and then any other key in alphabetical order.
func WriteSequence(path, defaultKey string, order []string, counters map[string]int) error {
	_, err := Write(path, FormatSequence(defaultKey, order, counters), "")
	return err
}

// FormatSequence renders the counters as the text of a sequence file, in the form WriteSequence writes: a bare
// number while order lists defaultKey alone and it is the only key with a counter, else one "KEY N" line per key,
// the keys in order first and then any other key in alphabetical order.
func FormatSequence(defaultKey string, order []string, counters map[string]int) []byte {
	if n, ok := counters[defaultKey]; ok && len(counters) == 1 && len(order) == 1 {
		return []byte(fmt.Sprintf("%d\n", n))
	}
	var keys []string
	for _, key := range order {
		if _, ok := counters[key]; ok && !slices.Contains(keys, key) {
			keys = append(keys, key)
		}
	}
	var rest []string
	for key := range counters {
		if !slices.Contains(keys, key) {
			rest = append(rest, key)
		}
	}
	slices.Sort(rest)
	var out strings.Builder
	for _, key := range append(keys, rest...) {
		fmt.Fprintf(&out, "%s %d\n", key, counters[key])
	}
	return []byte(out.String())
}
