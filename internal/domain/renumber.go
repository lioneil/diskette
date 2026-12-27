package domain

import (
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"sort"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
)

// Renumbered is a ticket that took a new code. Left lists the files that stayed in its old folder, which it shared
// with another ticket, and Mentions the files that still name the old code. Paths are relative to the project.
type Renumbered struct {
	Old      string
	Ticket   api.Ticket
	Left     []string
	Mentions []string
}

// Renumber gives a ticket the next code from the sequence. ref is a code held by one ticket file, or the absolute path
// of a ticket file, which tells apart two tickets that share a code.
func (s *Service) Renumber(ref string) (Renumbered, error) {
	// The new code is reserved on the remote before the lock is taken, as Create does.
	path, err := s.ticketFile(ref)
	if err != nil {
		return Renumbered{}, err
	}
	pre, err := s.reserveAhead(s.keyOf(filepath.Base(filepath.Dir(path))))
	if err != nil {
		return Renumbered{}, err
	}
	var out Renumbered
	by := s.acting()
	err = s.mutateAs(&by, func() error {
		path, err := s.ticketFile(ref)
		if err != nil {
			return err
		}
		out, err = s.renumber(path, pre, &by)
		return err
	})
	if err != nil {
		return Renumbered{}, err
	}
	warning := out.Ticket.Warning
	out.Ticket, err = s.Get(out.Ticket.Code)
	out.Ticket.Warning = warning
	return out, err
}

// ticketFile finds the one ticket file that ref names, by its absolute path or by its code.
func (s *Service) ticketFile(ref string) (string, error) {
	files, err := store.TicketFiles(s.cfg.TicketsDir(), s.cfg.Workflow.Columns)
	if err != nil {
		return "", err
	}
	var found []string
	for _, f := range files {
		if f == ref || filepath.Base(filepath.Dir(f)) == ref {
			found = append(found, s.rel(f))
		}
	}
	switch len(found) {
	case 0:
		return "", fail.New(fail.NotFound, "no ticket "+ref, "run diskette list --all to see every code")
	case 1:
		return s.abs(found[0]), nil
	}
	return "", fail.New(fail.Validation, ref+" is the code of "+strings.Join(found, " and "), "run diskette renumber "+found[len(found)-1])
}

// keyOf returns the key of code, or the project's key when the project does not list it.
func (s *Service) keyOf(code string) string {
	key, _, _ := strings.Cut(code, "-")
	if !s.cfg.HasKey(key) {
		return s.cfg.Project.Key
	}
	return key
}

// renumber gives the ticket file at path the next code, taking pre as mint does. With the folder to itself, the folder
// and every file in it named after the old code take the new code. Sharing it, the ticket file and the documents with
// its subject move to a new folder and everything else stays. The old code is replaced in the moved Markdown files
// and links to the moved files are rewritten. The caller holds the lock and has refreshed the index.
func (s *Service) renumber(path string, pre *reservation, by *actor) (Renumbered, error) {
	folder := filepath.Dir(path)
	old := filepath.Base(folder)
	out := Renumbered{Old: old}
	tickets, err := store.TicketFiles(filepath.Dir(filepath.Dir(folder)), []string{filepath.Base(filepath.Dir(folder))})
	if err != nil {
		return out, err
	}
	shared := 0
	for _, t := range tickets {
		if filepath.Dir(t) == folder {
			shared++
		}
	}
	// A history that cannot be written is refused before the ticket is renamed away from it.
	if _, err := store.WritableHistory(s.cfg.StateDir(), old); err != nil {
		return out, err
	}
	// A ticket with the old code in another folder or column shares the history of that code.
	holders, err := store.CodeFiles(s.cfg.TicketsDir(), s.cfg.Workflow.Columns, old)
	if err != nil {
		return out, err
	}
	var staying []string
	for _, other := range holders {
		if d, err := store.Read(other); err == nil && other != path {
			staying = append(staying, d.Get("title"))
		}
	}
	code, warning, err := s.freeCode(s.keyOf(old), pre)
	if err != nil {
		return out, err
	}
	out.Ticket.Code = code
	out.Ticket.Warning = warning
	var before map[string]any
	title := ""
	if t, err := store.LoadTicket(path); err == nil {
		before, title = recorded(t.API(s.cfg.Dir), t.Doc.GetLinks()), t.Doc.Get("title")
	}
	target := filepath.Join(filepath.Dir(folder), code)
	moves := mdlink.Moves{}
	if shared == 1 {
		if err := store.Rename(folder, target); err != nil {
			return out, err
		}
		moves[folder] = target
		err = filepath.WalkDir(target, func(p string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() || !strings.HasPrefix(d.Name(), old+"-") {
				return err
			}
			renamed := filepath.Join(filepath.Dir(p), code+strings.TrimPrefix(d.Name(), old))
			rel, _ := filepath.Rel(target, p)
			moves[filepath.Join(folder, rel)] = renamed
			return store.Rename(p, renamed)
		})
	} else {
		err = s.split(path, target, moves, &out)
	}
	if err == nil {
		if len(holders) > 1 {
			by.shared[old] = true
			err = takeCreate(s.cfg.StateDir(), old, code, title, staying)
		} else {
			err = store.RenameHistory(s.cfg.StateDir(), old, code)
		}
	}
	if err != nil {
		return out, err
	}
	if err := replaceCode(target, old, code); err != nil {
		return out, err
	}
	by.renumbered[code] = renumbering{old, before}
	s.rewriteLinks(moves)
	out.Mentions, err = s.mentions(old, target, folder)
	return out, err
}

// freeCode mints codes of key until one has no folder in any column and no history, since a folder the index does not
// know, such as one holding no ticket file, would otherwise be reused, and so would the history of a deleted ticket. It
// returns the warning of the last mint.
func (s *Service) freeCode(key string, pre *reservation) (string, string, error) {
	folders, err := store.TicketFolders(s.cfg.TicketsDir(), s.cfg.Workflow.Columns)
	if err != nil {
		return "", "", err
	}
	for {
		code, warning, err := s.mint(key, pre)
		if err != nil {
			return "", "", err
		}
		if slices.ContainsFunc(folders, func(f string) bool { return filepath.Base(f) == code }) {
			continue
		}
		if _, err := os.Lstat(store.HistoryDir(s.cfg.StateDir(), code)); errors.Is(err, fs.ErrNotExist) {
			return code, warning, nil
		} else if err != nil {
			return "", "", err
		}
	}
}

// split moves the ticket file at path and the documents with its subject from their shared folder to target, and
// lists in out.Left every other file of the folder but the other ticket files.
func (s *Service) split(path, target string, moves mdlink.Moves, out *Renumbered) error {
	folder, old, code := filepath.Dir(path), out.Old, out.Ticket.Code
	subject := strings.TrimSuffix(strings.TrimPrefix(filepath.Base(path), old+"-ticket-"), ".md")
	if err := os.MkdirAll(target, 0o755); err != nil {
		return err
	}
	return filepath.WalkDir(folder, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		kind, ok := store.DocKind(old, d.Name())
		if filepath.Dir(p) != folder || !ok || kind == "comment" || d.Name() != store.DocFileName(old, kind, subject) {
			if kind != "ticket" {
				out.Left = append(out.Left, s.rel(p))
			}
			return nil
		}
		moved := filepath.Join(target, store.DocFileName(code, kind, subject))
		moves[p] = moved
		return store.Rename(p, moved)
	})
}

// replaceCode replaces the old code with the new one in every Markdown file under dir, except inside link targets,
// which the link rewrite maps through the moves.
func replaceCode(dir, old, code string) error {
	pattern := regexp.MustCompile(`\b` + regexp.QuoteMeta(old) + `\b`)
	return filepath.WalkDir(dir, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || !strings.HasSuffix(d.Name(), ".md") {
			return err
		}
		data, err := os.ReadFile(p)
		if err != nil {
			return err
		}
		text := string(data)
		var out strings.Builder
		last := 0
		for _, l := range mdlink.Find(text) {
			out.WriteString(pattern.ReplaceAllString(text[last:l.Start], code))
			out.WriteString(text[l.Start:l.End])
			last = l.End
		}
		out.WriteString(pattern.ReplaceAllString(text[last:], code))
		if out.String() == text {
			return nil
		}
		_, err = store.Write(p, []byte(out.String()), store.HashBytes(data))
		return err
	})
}

// mentions lists the Markdown files under the link roots that still name code, outside the folders skipped.
func (s *Service) mentions(code string, skip ...string) ([]string, error) {
	files, err := mdlink.Files(s.cfg.LinkRoots()...)
	if err != nil {
		return nil, err
	}
	pattern := regexp.MustCompile(`\b` + regexp.QuoteMeta(code) + `\b`)
	var out []string
	for _, f := range files {
		inside := false
		for _, dir := range skip {
			inside = inside || strings.HasPrefix(f, dir+string(filepath.Separator))
		}
		if inside {
			continue
		}
		data, err := os.ReadFile(f)
		if err != nil {
			return nil, err
		}
		if pattern.Match(data) {
			out = append(out, s.rel(f))
		}
	}
	sort.Strings(out)
	return out, nil
}
