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
)

// Doc is a markdown file with YAML frontmatter.
type Doc struct {
	Hash    string // sha256 of the bytes the doc was read from; empty for a new doc
	Body    string // everything after the closing ---, as written
	Lenient bool   // the frontmatter was not valid YAML and was read line by line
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

// Parse reads a doc from a file's bytes. Frontmatter that is not valid YAML is read line by line,
// taking everything after a key's first colon as its value, so titles such as "Fix: the parser" still read.
func Parse(data []byte) (*Doc, error) {
	text := strings.ReplaceAll(string(data), "\r\n", "\n")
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
	var root yaml.Node
	err := yaml.Unmarshal([]byte(front), &root)
	switch {
	case err == nil && root.Kind == 0:
		return d, nil
	case err == nil && len(root.Content) == 1 && root.Content[0].Kind == yaml.MappingNode:
		d.fields = root.Content[0]
		return d, nil
	}
	d.Lenient = true
	for _, line := range strings.Split(front, "\n") {
		key, value, ok := strings.Cut(line, ":")
		key, value = strings.TrimSpace(key), strings.TrimSpace(value)
		if ok && key != "" && value != "" && !strings.HasPrefix(key, "#") {
			d.put(key, &yaml.Node{Kind: yaml.ScalarNode, Value: value})
		}
	}
	return d, nil
}

func (d *Doc) find(key string) int {
	for i := 0; i+1 < len(d.fields.Content); i += 2 {
		if d.fields.Content[i].Value == key {
			return i
		}
	}
	return -1
}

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
