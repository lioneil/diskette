package store

import (
	"path/filepath"
	"regexp"
	"strconv"
	"strings"

	"github.com/lioneil/diskette/internal/api"
)

// Ticket is a ticket file: <root>/<column>/<code>/<code>-ticket-<slug>.md.
type Ticket struct {
	Code   string
	Column string
	Path   string // absolute path of the ticket file
	Doc    *Doc
}

func LoadTicket(path string) (*Ticket, error) {
	d, err := Read(path)
	if err != nil {
		return nil, err
	}
	dir := filepath.Dir(path)
	return &Ticket{Code: filepath.Base(dir), Column: filepath.Base(filepath.Dir(dir)), Path: path, Doc: d}, nil
}

// API is the ticket's JSON shape, with Path relative to projectDir.
func (t *Ticket) API(projectDir string) api.Ticket {
	rel, err := filepath.Rel(projectDir, t.Path)
	if err != nil {
		rel = t.Path
	}
	d := t.Doc
	return api.Ticket{
		Code:     t.Code,
		Column:   t.Column,
		Title:    d.Get("title"),
		Type:     d.Get("type"),
		Priority: d.Get("priority"),
		Assignee: d.Get("assignee"),
		Reporter: d.Get("reporter"),
		Labels:   d.GetList("labels"),
		Points:   d.GetInt("points"),
		Due:      d.Get("due"),
		Parent:   d.Get("parent"),
		Sprint:   d.Get("sprint"),
		Order:    d.GetInt("order"),
		Created:  d.Get("created"),
		Updated:  d.Get("updated"),
		Resolved: d.Get("resolved"),
		Path:     filepath.ToSlash(rel),
		Hash:     d.Hash,
		Body:     strings.TrimPrefix(d.Body, "\n"),
	}
}

func FileName(code, slug string) string { return code + "-ticket-" + slug + ".md" }

var nonSlug = regexp.MustCompile(`[^a-z0-9]+`)

// Slug turns a title into a file name subject: lowercase words joined by hyphens, at most 60 characters,
// cut at a hyphen.
func Slug(title string) string {
	s := strings.Trim(nonSlug.ReplaceAllString(strings.ToLower(title), "-"), "-")
	if len(s) > 60 {
		cut := 60
		if s[60] != '-' {
			if i := strings.LastIndex(s[:60], "-"); i > 0 {
				cut = i
			}
		}
		s = strings.TrimRight(s[:cut], "-")
	}
	if s == "" {
		return "untitled"
	}
	return s
}

// CodeLess orders codes by number, so ABC-10000 sorts after ABC-9999.
func CodeLess(a, b string) bool {
	na, nb := codeNumber(a), codeNumber(b)
	if na != nb {
		return na < nb
	}
	return a < b
}

func codeNumber(code string) int {
	n, err := strconv.Atoi(code[strings.LastIndex(code, "-")+1:])
	if err != nil {
		return -1
	}
	return n
}
