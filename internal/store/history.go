package store

import (
	"bytes"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"go.yaml.in/yaml/v3"
)

// Change is a field's value before and after a change.
type Change struct {
	From any `yaml:"from"`
	To   any `yaml:"to"`
}

// HistoryEntry is one change of a ticket, kept as its own file in the history folder of its code, so two branches that
// change the same ticket add different files. By is empty when the author is unknown, and Via is empty for a change
// made outside Diskette. A value is a string, an int, a bool, a []string, or for body a map[string]string from a
// section's name to the fingerprint of its text.
type HistoryEntry struct {
	At     time.Time
	By     string
	Via    string
	Action string
	// State holds the ticket's values, in a create entry only.
	State map[string]any
	// Changes holds a Change for each field that changed, and under body the sections that changed.
	Changes  map[string]any
	Document string
}

// HistoryFields are the fields a history entry records, in the order they are written. code is recorded only when a
// ticket takes a new one.
var HistoryFields = []string{"code", "column", "title", "type", "priority", "assignee", "reporter", "labels", "points", "due", "parent", "sprint", "blocks", "relates", "duplicates", "body"}

// HistoryTime is the layout of an entry's time, with milliseconds, which order the entries of one second.
const HistoryTime = "2006-01-02T15:04:05.000Z07:00"

// HistoryDir is the folder that holds the history of code, under the project's state folder. It is outside the ticket's
// folder, which a move renames: git would then conflict with, or leave behind, an entry another branch added.
func HistoryDir(stateDir, code string) string { return filepath.Join(stateDir, "history", code) }

// HistoryFileName names an entry by its time in UTC, to the millisecond, and its author, such as
// ABC-0001-history-20261228-011000-120-ada.yml. An author who is not a handle is named unknown.
func HistoryFileName(code string, at time.Time, handle string) string {
	if handle == "" || strings.ContainsFunc(handle, func(r rune) bool { return (r < 'a' || r > 'z') && (r < '0' || r > '9') && r != '-' }) {
		handle = "unknown"
	}
	at = at.UTC()
	return fmt.Sprintf("%s-history-%s-%03d-%s.yml", code, at.Format("20060102-150405"), at.Nanosecond()/int(time.Millisecond), handle)
}

// ReadHistory reads the entries of code, ordered by time and then file name. A file that cannot be read is left out, and
// its reason is returned in bad.
func ReadHistory(stateDir, code string) (entries []HistoryEntry, bad []error, err error) {
	dir := HistoryDir(stateDir, code)
	files, err := os.ReadDir(dir)
	if errors.Is(err, fs.ErrNotExist) {
		return nil, nil, nil
	}
	if err != nil {
		return nil, nil, err
	}
	// ReadDir lists by name, and the sort below is stable.
	for _, f := range files {
		name := f.Name()
		if f.IsDir() || !strings.HasPrefix(name, code+"-history-") || !strings.HasSuffix(name, ".yml") {
			continue
		}
		e, err := readHistoryEntry(filepath.Join(dir, name))
		if err != nil {
			bad = append(bad, fmt.Errorf("%s: %w", filepath.Join(dir, name), err))
			continue
		}
		entries = append(entries, e)
	}
	sort.SliceStable(entries, func(i, j int) bool { return entries[i].At.Before(entries[j].At) })
	return entries, bad, nil
}

// maxHistoryEntry is far above the size of any entry Diskette writes.
const maxHistoryEntry = 1 << 20

func readHistoryEntry(path string) (HistoryEntry, error) {
	// Git carries symbolic links, so an entry of a cloned project could name a file that never ends.
	info, err := os.Lstat(path)
	if err != nil {
		return HistoryEntry{}, err
	}
	if !info.Mode().IsRegular() {
		return HistoryEntry{}, errors.New("not a regular file")
	}
	if info.Size() > maxHistoryEntry {
		return HistoryEntry{}, errors.New("too large for a history entry")
	}
	data, err := os.ReadFile(path)
	if err != nil {
		return HistoryEntry{}, err
	}
	var raw struct {
		At       time.Time      `yaml:"at"`
		By       string         `yaml:"by"`
		Via      string         `yaml:"via"`
		Action   string         `yaml:"action"`
		State    map[string]any `yaml:"state"`
		Changes  map[string]any `yaml:"changes"`
		Document string         `yaml:"document"`
	}
	// The reason YAML gives names Go types and spans lines, so it is left out of the warning.
	if err := yaml.Unmarshal(data, &raw); err != nil || raw.At.IsZero() || raw.Action == "" {
		return HistoryEntry{}, errors.New("not a history entry")
	}
	e := HistoryEntry{At: raw.At, By: raw.By, Via: raw.Via, Action: raw.Action, Document: raw.Document}
	if raw.State != nil {
		e.State = map[string]any{}
		for field, v := range raw.State {
			if sections, ok := v.(map[string]any); ok && field == "body" {
				e.State[field] = bodySections(sections)
				continue
			}
			e.State[field] = historyValue(v)
		}
	}
	if raw.Changes != nil {
		e.Changes = map[string]any{}
		for field, v := range raw.Changes {
			change, ok := v.(map[string]any)
			switch {
			case !ok:
				return HistoryEntry{}, fmt.Errorf("%s holds no change", field)
			case field == "body":
				e.Changes[field] = bodySections(change)
			default:
				e.Changes[field] = Change{From: historyValue(change["from"]), To: historyValue(change["to"])}
			}
		}
	}
	return e, nil
}

// bodySections is the body of an entry: each section's name with the fingerprint of its text.
func bodySections(m map[string]any) map[string]string {
	out := make(map[string]string, len(m))
	for name, print := range m {
		out[name] = fmt.Sprint(print)
	}
	return out
}

// historyValue turns a decoded YAML value into the types a HistoryEntry holds. A value of any other type becomes text,
// because JSON cannot hold some of them, such as .nan, and one of those would empty the whole answer.
func historyValue(v any) any {
	switch v := v.(type) {
	case nil:
		return ""
	case []any:
		out := make([]string, len(v))
		for i, item := range v {
			out[i] = fmt.Sprint(item)
		}
		return out
	case time.Time:
		return v.Format(time.DateOnly)
	case string, int, bool:
		return v
	}
	return fmt.Sprint(v)
}

// WriteHistory writes e as a new file in the history of code. An entry never replaces another, so one whose name is
// taken is dated a millisecond later. It returns the time the entry was written with.
func WriteHistory(stateDir, code string, e HistoryEntry) (time.Time, error) {
	dir, err := WritableHistory(stateDir, code)
	if err != nil {
		return e.At, err
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return e.At, err
	}
	e.At = e.At.Truncate(time.Millisecond)
	var path string
	for {
		path = filepath.Join(dir, HistoryFileName(code, e.At, e.By))
		if _, err := os.Lstat(path); errors.Is(err, fs.ErrNotExist) {
			break
		} else if err != nil {
			return e.At, err
		}
		e.At = e.At.Add(time.Millisecond)
	}
	data, err := historyBytes(e)
	if err != nil {
		return e.At, err
	}
	_, err = Write(path, data, "")
	return e.At, err
}

// RemoveHistory deletes the file of an entry of code.
func RemoveHistory(stateDir, code string, e HistoryEntry) error {
	dir, err := WritableHistory(stateDir, code)
	if err != nil {
		return err
	}
	return os.Remove(filepath.Join(dir, HistoryFileName(code, e.At, e.By)))
}

// RenameHistory gives every entry of code old to code, with the new code in its file name. The caller picks a code
// that has no history, so no entry is replaced. After a failure each entry is still under one of the two codes.
func RenameHistory(stateDir, old, code string) error {
	from, err := WritableHistory(stateDir, old)
	if err != nil {
		return err
	}
	to, err := WritableHistory(stateDir, code)
	if err != nil {
		return err
	}
	files, err := os.ReadDir(from)
	if errors.Is(err, fs.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	if err := os.MkdirAll(to, 0o755); err != nil {
		return err
	}
	for _, f := range files {
		if rest, ok := strings.CutPrefix(f.Name(), old+"-"); ok {
			if err := Rename(filepath.Join(from, f.Name()), filepath.Join(to, code+"-"+rest)); err != nil {
				return err
			}
		}
	}
	// The folder stays when it holds a file that is no entry.
	_ = os.Remove(from)
	return nil
}

// WritableHistory is the history folder of code, refused when something other than a folder has its name or the name of
// the folder that holds it, since a symbolic link would take a write outside the project.
func WritableHistory(stateDir, code string) (string, error) {
	dir := HistoryDir(stateDir, code)
	for _, path := range []string{filepath.Dir(dir), dir} {
		info, err := os.Lstat(path)
		if errors.Is(err, fs.ErrNotExist) {
			continue
		}
		if err != nil {
			return "", err
		}
		if !info.IsDir() {
			return "", fmt.Errorf("%s is a symbolic link or a file, and history is written only into a folder", path)
		}
	}
	return dir, nil
}

// historyBytes renders an entry, with the fields in the order of HistoryFields and each value on one line.
func historyBytes(e HistoryEntry) ([]byte, error) {
	root := &yaml.Node{Kind: yaml.MappingNode}
	add := func(m *yaml.Node, key string, value *yaml.Node) {
		m.Content = append(m.Content, &yaml.Node{Kind: yaml.ScalarNode, Value: key}, value)
	}
	text := func(key, value string) {
		if value != "" {
			add(root, key, &yaml.Node{Kind: yaml.ScalarNode, Tag: "!!str", Value: value})
		}
	}
	add(root, "at", &yaml.Node{Kind: yaml.ScalarNode, Tag: "!!timestamp", Value: e.At.Format(HistoryTime)})
	text("by", e.By)
	text("via", e.Via)
	text("action", e.Action)
	text("document", e.Document)
	for _, part := range []struct {
		key    string
		values map[string]any
	}{{"state", e.State}, {"changes", e.Changes}} {
		if part.values == nil {
			continue
		}
		m := &yaml.Node{Kind: yaml.MappingNode}
		for _, field := range HistoryFields {
			v, ok := part.values[field]
			if !ok {
				continue
			}
			var node yaml.Node
			if err := node.Encode(v); err != nil {
				return nil, err
			}
			flow(&node)
			add(m, field, &node)
		}
		add(root, part.key, m)
	}
	var buf bytes.Buffer
	enc := yaml.NewEncoder(&buf)
	enc.SetIndent(2)
	if err := enc.Encode(root); err != nil {
		return nil, err
	}
	if err := enc.Close(); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// flow puts a list or a mapping, and everything in it, on one line.
func flow(n *yaml.Node) {
	if n.Kind == yaml.SequenceNode || n.Kind == yaml.MappingNode {
		n.Style = yaml.FlowStyle
	}
	for _, child := range n.Content {
		flow(child)
	}
}
