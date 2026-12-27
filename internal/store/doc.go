// Package store reads and writes ticket files. It knows nothing about the index or the lock.
package store

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"slices"
	"strconv"
	"strings"

	"go.yaml.in/yaml/v3"

	"github.com/lioneil/diskette/internal/fail"
)

// Doc is a markdown file with YAML frontmatter.
type Doc struct {
	Hash    string // sha256 of the bytes the doc was read from; empty for a new doc
	Body    string // everything after the closing ---, as written
	Lenient bool   // the frontmatter was not valid YAML as written
	partial bool   // the frontmatter was read line by line, so rewriting the file could drop or re-type values
	fields  *yaml.Node
}

var ErrNoFrontmatter = errors.New("no frontmatter block")

func NewDoc(body string) *Doc {
	return &Doc{Body: body, fields: &yaml.Node{Kind: yaml.MappingNode}}
}

func HashBytes(data []byte) string {
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:])
}

// Parse reads a doc from a file's bytes. Frontmatter that is not valid YAML is first repaired by quoting
// values that contain a colon, such as the title "Fix: the parser". If that still fails it is read line
// by line, and that doc refuses to be written back, since values such as 'x', [a, b] and {..} are kept
// as plain strings and would be re-encoded with a different meaning.
func Parse(data []byte) (*Doc, error) {
	text := strings.ReplaceAll(strings.TrimPrefix(string(data), "\ufeff"), "\r\n", "\n")
	rest, ok := strings.CutPrefix(text, "---\n")
	if !ok {
		return nil, ErrNoFrontmatter
	}
	var front, body string
	switch {
	case strings.HasPrefix(rest, "---\n"):
		body = rest[len("---\n"):]
	case rest == "---":
	default:
		i := strings.Index(rest, "\n---\n")
		switch {
		case i >= 0:
			front, body = rest[:i], rest[i+len("\n---\n"):]
		case strings.HasSuffix(rest, "\n---"):
			front = strings.TrimSuffix(rest, "\n---")
		default:
			return nil, ErrNoFrontmatter
		}
	}

	d := NewDoc(body)
	d.Hash = HashBytes(data)
	if fields, ok := decodeFields(front); ok {
		d.fields = fields
		return d, nil
	}
	d.Lenient = true
	if repaired := quoteColonValues(front); repaired != front {
		if fields, ok := decodeFields(repaired); ok {
			d.fields = fields
			return d, nil
		}
	}
	d.partial = true
	for _, line := range strings.Split(front, "\n") {
		trimmed := strings.TrimSpace(line)
		if trimmed == "" || strings.HasPrefix(trimmed, "#") {
			continue
		}
		key, value, ok := strings.Cut(line, ":")
		key, value = strings.TrimSpace(key), strings.TrimSpace(value)
		if ok && key != "" && value != "" && line[0] != ' ' && line[0] != '\t' {
			d.put(key, &yaml.Node{Kind: yaml.ScalarNode, Value: value})
		}
	}
	return d, nil
}

// decodeFields parses frontmatter text as a YAML mapping. Empty text is an empty mapping.
func decodeFields(front string) (*yaml.Node, bool) {
	var root yaml.Node
	if err := yaml.Unmarshal([]byte(front), &root); err != nil {
		return nil, false
	}
	switch {
	case root.Kind == 0:
		return &yaml.Node{Kind: yaml.MappingNode}, true
	case len(root.Content) == 1 && root.Content[0].Kind == yaml.MappingNode:
		return root.Content[0], true
	}
	return nil, false
}

// quoteColonValues single-quotes the value of each top-level "key: value" line whose unquoted value
// contains ": ", the usual reason a hand-written title is not valid YAML. A trailing " # comment" is not
// part of the value: it is left outside the quotes and ignored when looking for the colon.
func quoteColonValues(front string) string {
	lines := strings.Split(front, "\n")
	for i, line := range lines {
		if line == "" || line[0] == ' ' || line[0] == '\t' || line[0] == '#' || line[0] == '-' {
			continue
		}
		key, value, ok := strings.Cut(line, ": ")
		comment := ""
		if c := strings.Index(value, " #"); c >= 0 {
			value, comment = value[:c], value[c:]
		}
		value = strings.TrimSpace(value)
		if !ok || value == "" || strings.ContainsAny(value[:1], `'"[{`) || !strings.Contains(value, ": ") {
			continue
		}
		lines[i] = key + ": '" + strings.ReplaceAll(value, "'", "''") + "'" + comment
	}
	return strings.Join(lines, "\n")
}

func (d *Doc) find(key string) int {
	for i := 0; i+1 < len(d.fields.Content); i += 2 {
		if d.fields.Content[i].Value == key {
			return i
		}
	}
	return -1
}

// Partial reports whether the frontmatter could not be read in full, as while a merge conflict is in it.
func (d *Doc) Partial() bool { return d.partial }

// Get returns a scalar field's value, or "" when the field is missing, null or not a scalar.
func (d *Doc) Get(key string) string {
	i := d.find(key)
	if i < 0 {
		return ""
	}
	value := d.fields.Content[i+1]
	if value.Kind != yaml.ScalarNode || value.Tag == "!!null" {
		return ""
	}
	return value.Value
}

// GetInt returns an integer field, or nil when it is missing or not a number.
func (d *Doc) GetInt(key string) *int {
	n, err := strconv.Atoi(d.Get(key))
	if err != nil {
		return nil
	}
	return &n
}

// GetList returns a sequence field's values. A scalar such as "[a, b]" from a lenient read is split on commas.
func (d *Doc) GetList(key string) []string {
	out := []string{}
	i := d.find(key)
	if i < 0 {
		return out
	}
	value := d.fields.Content[i+1]
	switch value.Kind {
	case yaml.SequenceNode:
		for _, item := range value.Content {
			if item.Kind == yaml.ScalarNode && item.Value != "" {
				out = append(out, item.Value)
			}
		}
	case yaml.ScalarNode:
		for _, part := range strings.Split(strings.Trim(value.Value, "[] "), ",") {
			if part = strings.TrimSpace(part); part != "" {
				out = append(out, part)
			}
		}
	}
	return out
}

// Set writes a string field, appending it when missing. An empty value removes the field.
func (d *Doc) Set(key, value string) { d.setScalar(key, value, "!!str") }

func (d *Doc) SetInt(key string, n int) { d.setScalar(key, strconv.Itoa(n), "!!int") }

// SetTime writes a date or RFC 3339 timestamp, unquoted. An empty value removes the field.
func (d *Doc) SetTime(key, value string) { d.setScalar(key, value, "!!timestamp") }

// SetList writes a flow sequence such as [perf, cache]. An empty list removes the field.
func (d *Doc) SetList(key string, values []string) {
	if len(values) == 0 {
		d.Delete(key)
		return
	}
	seq := &yaml.Node{Kind: yaml.SequenceNode, Style: yaml.FlowStyle}
	for _, v := range values {
		seq.Content = append(seq.Content, &yaml.Node{Kind: yaml.ScalarNode, Tag: "!!str", Value: v})
	}
	d.put(key, seq)
}

func (d *Doc) Delete(key string) {
	if i := d.find(key); i >= 0 {
		d.fields.Content = slices.Delete(d.fields.Content, i, i+2)
	}
}

func (d *Doc) setScalar(key, value, tag string) {
	if value == "" {
		d.Delete(key)
		return
	}
	d.put(key, &yaml.Node{Kind: yaml.ScalarNode, Tag: tag, Value: value})
}

// put replaces a field's value, keeping its line comment, or appends the field.
func (d *Doc) put(key string, value *yaml.Node) {
	if i := d.find(key); i >= 0 {
		value.LineComment = d.fields.Content[i+1].LineComment
		d.fields.Content[i+1] = value
		return
	}
	d.fields.Content = append(d.fields.Content, &yaml.Node{Kind: yaml.ScalarNode, Value: key}, value)
}

// Bytes renders the file: the frontmatter between --- lines, then the body.
func (d *Doc) Bytes() ([]byte, error) {
	if d.partial {
		return nil, fail.New(fail.Validation, "the frontmatter is not valid YAML and could not be read in full, so it was not rewritten", "fix the frontmatter by hand, for example by quoting values that contain a colon")
	}
	var buf bytes.Buffer
	buf.WriteString("---\n")
	if len(d.fields.Content) > 0 {
		enc := yaml.NewEncoder(&buf)
		enc.SetIndent(2)
		if err := enc.Encode(d.fields); err != nil {
			return nil, err
		}
		if err := enc.Close(); err != nil {
			return nil, err
		}
	}
	buf.WriteString("---\n")
	buf.WriteString(d.Body)
	return buf.Bytes(), nil
}

// LinkKinds are the kinds of link a ticket holds, in the order they are written.
var LinkKinds = []string{"blocks", "relates", "duplicates"}

// GetLinks returns the links field as kind to codes, for the kinds in LinkKinds only. A kind written as a single
// code instead of a list is read as a list of one.
func (d *Doc) GetLinks() map[string][]string {
	out := map[string][]string{}
	i := d.find("links")
	if i < 0 || d.fields.Content[i+1].Kind != yaml.MappingNode {
		return out
	}
	m := d.fields.Content[i+1]
	for j := 0; j+1 < len(m.Content); j += 2 {
		kind := m.Content[j].Value
		if !slices.Contains(LinkKinds, kind) {
			continue
		}
		out[kind] = linkCodes(m.Content[j+1])
		if len(out[kind]) == 0 {
			delete(out, kind)
		}
	}
	return out
}

// linkCodes lists the codes in a link kind's value, a sequence of codes or a single code.
func linkCodes(n *yaml.Node) []string {
	var out []string
	switch n.Kind {
	case yaml.ScalarNode:
		if n.Value != "" && n.Tag != "!!null" {
			out = append(out, n.Value)
		}
	case yaml.SequenceNode:
		for _, item := range n.Content {
			if item.Kind == yaml.ScalarNode && item.Value != "" {
				out = append(out, item.Value)
			}
		}
	}
	return out
}

// SetLinks writes the links field. An existing mapping is edited in place, so its comments, its style and any
// other kinds in it stay: a known kind keeps its key and value nodes and gets the new codes, a kind with no codes
// is removed, and a missing kind is added before the first kind that comes after it in LinkKinds, or after the
// last known kind. With no mapping yet, a flow mapping is written in LinkKinds order. With nothing left, the
// field is removed.
func (d *Doc) SetLinks(links map[string][]string) {
	i := d.find("links")
	if i < 0 || d.fields.Content[i+1].Kind != yaml.MappingNode {
		m := &yaml.Node{Kind: yaml.MappingNode, Style: yaml.FlowStyle}
		for _, kind := range LinkKinds {
			if len(links[kind]) > 0 {
				m.Content = append(m.Content, &yaml.Node{Kind: yaml.ScalarNode, Value: kind}, linkSequence(links[kind], nil))
			}
		}
		if len(m.Content) == 0 {
			d.Delete("links")
			return
		}
		d.put("links", m)
		return
	}
	m := d.fields.Content[i+1]
	kept := m.Content[:0:0]
	present := map[string]bool{}
	for j := 0; j+1 < len(m.Content); j += 2 {
		key, value := m.Content[j], m.Content[j+1]
		if slices.Contains(LinkKinds, key.Value) {
			codes := links[key.Value]
			if len(codes) == 0 || len(linkCodes(value)) == 0 {
				continue
			}
			present[key.Value] = true
			value = editedLinks(value, codes)
		}
		kept = append(kept, key, value)
	}
	m.Content = kept
	for k, kind := range LinkKinds {
		if present[kind] || len(links[kind]) == 0 {
			continue
		}
		at, last := len(m.Content), -1
		for j := 0; j+1 < len(m.Content); j += 2 {
			if n := slices.Index(LinkKinds, m.Content[j].Value); n > k {
				at = j
				break
			} else if n >= 0 {
				last = j
			}
		}
		if at == len(m.Content) && last >= 0 {
			at = last + 2
		}
		pair := []*yaml.Node{{Kind: yaml.ScalarNode, Value: kind}, linkSequence(links[kind], nil)}
		m.Content = slices.Insert(m.Content, at, pair...)
	}
	if len(m.Content) == 0 {
		d.Delete("links")
	}
}

// editedLinks returns the value of a link kind holding codes. A value that already holds exactly those codes is
// returned as it is; a sequence keeps its node, style and item nodes, and a single code becomes a flow sequence
// that keeps the comments.
func editedLinks(value *yaml.Node, codes []string) *yaml.Node {
	if slices.Equal(linkCodes(value), codes) {
		return value
	}
	if value.Kind == yaml.SequenceNode {
		old := value.Content
		value.Content = nil
		for _, code := range codes {
			item := &yaml.Node{Kind: yaml.ScalarNode, Tag: "!!str", Value: code}
			if at := slices.IndexFunc(old, func(n *yaml.Node) bool { return n.Value == code }); at >= 0 {
				item = old[at]
			}
			value.Content = append(value.Content, item)
		}
		return value
	}
	return linkSequence(codes, value)
}

// linkSequence is a flow sequence of codes. It takes the comments of replaced, when there is one.
func linkSequence(codes []string, replaced *yaml.Node) *yaml.Node {
	seq := &yaml.Node{Kind: yaml.SequenceNode, Style: yaml.FlowStyle}
	if replaced != nil {
		seq.HeadComment, seq.LineComment, seq.FootComment = replaced.HeadComment, replaced.LineComment, replaced.FootComment
	}
	for _, code := range codes {
		seq.Content = append(seq.Content, &yaml.Node{Kind: yaml.ScalarNode, Tag: "!!str", Value: code})
	}
	return seq
}
