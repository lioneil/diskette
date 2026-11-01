package store

import (
	"path/filepath"
	"regexp"
	"strconv"
	"strings"

	"go.yaml.in/yaml/v3"

	"github.com/lioneil/diskette/internal/api"
)

// SprintPrefix starts every sprint code, as in SPRINT-0003.
const SprintPrefix = "SPRINT-"

var sprintName = regexp.MustCompile(`^(SPRINT-[0-9]{4,})-[a-z0-9-]+\.md$`)

// Sprint is a sprint file: <root>/sprints/<code>-<slug>.md.
type Sprint struct {
	Code string
	Path string // absolute path of the sprint file
	Doc  *Doc
}

func SprintFileName(code, slug string) string { return code + "-" + slug + ".md" }

// SprintCode returns the code a sprint file's name starts with, and false for any other file.
func SprintCode(name string) (string, bool) {
	m := sprintName.FindStringSubmatch(name)
	if m == nil {
		return "", false
	}
	return m[1], true
}

func LoadSprint(path string) (*Sprint, error) {
	d, err := Read(path)
	if err != nil {
		return nil, err
	}
	code, _ := SprintCode(filepath.Base(path))
	return &Sprint{Code: code, Path: path, Doc: d}, nil
}

// SprintBody is the body of a new sprint file: the goal under a Goal heading, then an empty Retro heading.
func SprintBody(goal string) string {
	if goal = strings.TrimSpace(goal); goal == "" {
		return "\n## Goal\n\n## Retro\n"
	}
	return "\n## Goal\n\n" + goal + "\n\n## Retro\n"
}

var (
	goalHeading    = regexp.MustCompile(`(?m)^## Goal[ \t]*$`)
	sectionHeading = regexp.MustCompile(`(?m)^## `)
)

// goalSection splits a body at its Goal section. before is the text ahead of the heading line, text is the section
// under the heading, and tail is what follows the section, starting at the blank line ahead of the next heading. The
// heading is a whole line, so a deeper heading or a line that only ends in "## Goal" does not match.
func goalSection(body string) (before, text, tail string, ok bool) {
	loc := goalHeading.FindStringIndex(body)
	if loc == nil {
		return "", "", "", false
	}
	before, rest := body[:loc[0]], strings.TrimPrefix(body[loc[1]:], "\n")
	if next := sectionHeading.FindStringIndex(rest); next != nil {
		i := next[0]
		if i > 0 && rest[i-1] == '\n' {
			i--
		}
		return before, rest[:i], rest[i:], true
	}
	return before, rest, "", true
}

// Goal returns the text under the body's Goal heading, up to the next heading.
func (sp *Sprint) Goal() string {
	_, text, _, ok := goalSection(sp.Doc.Body)
	if !ok {
		return ""
	}
	return strings.TrimSpace(text)
}

// SetGoal replaces the text under the body's Goal heading, up to the next heading, and leaves the heading line, the Retro
// section and every other line of the body as they were. A body with no Goal heading gets one ahead of its other text.
func (sp *Sprint) SetGoal(goal string) {
	section := "## Goal\n"
	if goal = strings.TrimSpace(goal); goal != "" {
		section += "\n" + goal + "\n"
	}
	before, _, tail, ok := goalSection(sp.Doc.Body)
	if !ok {
		tail := strings.TrimLeft(sp.Doc.Body, "\n")
		if tail != "" {
			tail = "\n" + tail
		}
		sp.Doc.Body = "\n" + section + tail
		return
	}
	sp.Doc.Body = before + section + tail
}

// API is the sprint's JSON shape without its points, body or tickets, with Path relative to projectDir.
func (sp *Sprint) API(projectDir string) api.Sprint {
	rel, err := filepath.Rel(projectDir, sp.Path)
	if err != nil {
		rel = sp.Path
	}
	d := sp.Doc
	return api.Sprint{
		Code:      sp.Code,
		Name:      d.Get("name"),
		State:     d.Get("state"),
		Start:     d.Get("start"),
		End:       d.Get("end"),
		Closed:    d.Get("closed"),
		Goal:      sp.Goal(),
		Committed: d.GetEntries("committed"),
		Added:     d.GetEntries("added"),
		Removed:   d.GetEntries("removed"),
		Completed: d.GetEntries("completed"),
		Moved:     d.GetEntries("moved"),
		Path:      filepath.ToSlash(rel),
		Hash:      d.Hash,
	}
}

// GetEntries reads a list of {code, points, at, to} mappings. Items without a code are skipped.
func (d *Doc) GetEntries(key string) []api.SprintEntry {
	out := []api.SprintEntry{}
	i := d.find(key)
	if i < 0 || d.fields.Content[i+1].Kind != yaml.SequenceNode {
		return out
	}
	for _, item := range d.fields.Content[i+1].Content {
		if item.Kind != yaml.MappingNode {
			continue
		}
		var e api.SprintEntry
		for j := 0; j+1 < len(item.Content); j += 2 {
			value := item.Content[j+1].Value
			switch item.Content[j].Value {
			case "code":
				e.Code = value
			case "points":
				if n, err := strconv.Atoi(value); err == nil {
					e.Points = &n
				}
			case "at":
				e.At = value
			case "to":
				e.To = value
			}
		}
		if e.Code != "" {
			out = append(out, e)
		}
	}
	return out
}

// SetEntries writes a list of entries, one flow mapping per line. An empty list removes the field.
func (d *Doc) SetEntries(key string, entries []api.SprintEntry) {
	if len(entries) == 0 {
		d.Delete(key)
		return
	}
	seq := &yaml.Node{Kind: yaml.SequenceNode}
	for _, e := range entries {
		seq.Content = append(seq.Content, entryNode(e))
	}
	d.put(key, seq)
}

// AppendEntries adds entries to the end of a list, keeping the items already there and their comments.
func (d *Doc) AppendEntries(key string, entries []api.SprintEntry) {
	if len(entries) == 0 {
		return
	}
	i := d.find(key)
	if i < 0 || d.fields.Content[i+1].Kind != yaml.SequenceNode {
		d.SetEntries(key, entries)
		return
	}
	seq := d.fields.Content[i+1]
	for _, e := range entries {
		seq.Content = append(seq.Content, entryNode(e))
	}
}

func entryNode(e api.SprintEntry) *yaml.Node {
	m := &yaml.Node{Kind: yaml.MappingNode, Style: yaml.FlowStyle}
	add := func(key, tag, value string) {
		if value != "" {
			m.Content = append(m.Content, &yaml.Node{Kind: yaml.ScalarNode, Value: key}, &yaml.Node{Kind: yaml.ScalarNode, Tag: tag, Value: value})
		}
	}
	add("code", "!!str", e.Code)
	if e.Points != nil {
		add("points", "!!int", strconv.Itoa(*e.Points))
	}
	add("at", "!!str", e.At)
	add("to", "!!str", e.To)
	return m
}
