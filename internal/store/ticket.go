package store

import (
	"errors"
	"io/fs"
	"os"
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
	return ticketAt(path, d), nil
}

// ParseTicket reads a ticket from the bytes of a file at path, such as a copy git holds.
func ParseTicket(path string, data []byte) (*Ticket, error) {
	d, err := Parse(data)
	if err != nil {
		return nil, err
	}
	return ticketAt(path, d), nil
}

func ticketAt(path string, d *Doc) *Ticket {
	dir := filepath.Dir(path)
	return &Ticket{Code: filepath.Base(dir), Column: filepath.Base(filepath.Dir(dir)), Path: path, Doc: d}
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
		Priority: CanonicalPriority(d.Get("priority")),
		Assignee: d.Get("assignee"),
		Reporter: d.Get("reporter"),
		Labels:   d.GetList("labels"),
		Points:   d.GetInt("points"),
		Due:      d.Get("due"),
		Parent:   d.Get("parent"),
		Sprint:   d.Get("sprint"),
		Rank:     d.GetInt("rank"),
		Created:  d.Get("created"),
		Updated:  d.Get("updated"),
		Resolved: d.Get("resolved"),
		Path:     filepath.ToSlash(rel),
		Hash:     d.Hash,
		Body:     strings.TrimPrefix(d.Body, "\n"),
	}
}

func FileName(code, slug string) string { return code + "-ticket-" + slug + ".md" }

// TicketFolders lists the folders in each column under ticketsDir, as <column>/<code>, in column order and then name
// order. It reads the folders instead of globbing so a project path with glob characters still works, and it follows
// a symlinked folder.
func TicketFolders(ticketsDir string, columns []string) ([]string, error) {
	var out []string
	for _, column := range columns {
		columnDir := filepath.Join(ticketsDir, column)
		entries, err := os.ReadDir(columnDir)
		if errors.Is(err, fs.ErrNotExist) {
			continue
		}
		if err != nil {
			return nil, err
		}
		for _, e := range entries {
			if isFolder(columnDir, e) {
				out = append(out, filepath.Join(columnDir, e.Name()))
			}
		}
	}
	return out, nil
}

// filesIn lists the ticket files in one ticket folder, and none when the folder is gone.
func filesIn(folder string) ([]string, error) {
	entries, err := os.ReadDir(folder)
	if errors.Is(err, fs.ErrNotExist) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var out []string
	for _, e := range entries {
		if ok, _ := filepath.Match(filepath.Base(folder)+"-ticket-*.md", e.Name()); ok {
			out = append(out, filepath.Join(folder, e.Name()))
		}
	}
	return out, nil
}

// HoldsTicket reports whether a ticket folder has a ticket file.
func HoldsTicket(folder string) bool {
	files, err := filesIn(folder)
	return err == nil && len(files) > 0
}

// TicketFiles lists the ticket files in the column folders under ticketsDir, as <column>/<code>/<code>-ticket-*.md.
func TicketFiles(ticketsDir string, columns []string) ([]string, error) {
	folders, err := TicketFolders(ticketsDir, columns)
	if err != nil {
		return nil, err
	}
	var out []string
	for _, folder := range folders {
		files, err := filesIn(folder)
		if err != nil {
			return nil, err
		}
		out = append(out, files...)
	}
	return out, nil
}

// isFolder reports whether a directory entry is a folder, following a symlink to its target.
func isFolder(dir string, entry os.DirEntry) bool {
	if entry.Type()&fs.ModeSymlink == 0 {
		return entry.IsDir()
	}
	info, err := os.Stat(filepath.Join(dir, entry.Name()))
	return err == nil && info.IsDir()
}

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

// CodePattern matches a ticket code: KEY-<digits>, or a legacy KEY-<date>-<time> code with an optional letter after
// the time, as in ABC-20260703-024622a.
const CodePattern = `[A-Z][A-Z0-9]*-(?:[0-9]{8}-[0-9]{6}[a-z]?|[0-9]+)`

var docName = regexp.MustCompile(`^(` + CodePattern + `)-([a-z][a-z0-9]*)-(.+)\.md$`)

// SplitDocName cuts a file name of the form <code>-<kind>-<subject>.md into its parts, and reports false for any
// other name.
func SplitDocName(name string) (code, kind, subject string, ok bool) {
	m := docName.FindStringSubmatch(name)
	if m == nil {
		return "", "", "", false
	}
	return m[1], m[2], m[3], true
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

// CodeFiles lists the ticket files that carry code, in every column.
func CodeFiles(ticketsDir string, columns []string, code string) ([]string, error) {
	var out []string
	for _, column := range columns {
		files, err := filesIn(filepath.Join(ticketsDir, column, code))
		if err != nil {
			return nil, err
		}
		out = append(out, files...)
	}
	return out, nil
}
