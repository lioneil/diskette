package domain

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

// A kind has no hyphen, so <code>-<kind>-<slug>.md splits back into its parts.
var docKindPattern = regexp.MustCompile(`^[a-z][a-z0-9]*$`)

// Doc adds a document of kind to the ticket's folder, headed with the ticket's title, and reports whether it
// wrote one: when the ticket has a document of that kind already, that one is returned. A kind in local_kinds
// is first added to the project's .gitignore, and its document goes in the <kind>/ folder of the ticket's folder.
func (s *Service) Doc(code, kind string) (api.DocFile, bool, error) {
	var out api.DocFile
	created := false
	err := s.mutate(func() error {
		if !docKindPattern.MatchString(kind) || kind == "ticket" || kind == "comment" {
			return fail.New(fail.Validation, fmt.Sprintf("%q is not a document kind", kind), "use one lowercase word other than ticket or comment, such as spec or plan")
		}
		t, err := s.Get(code)
		if err != nil {
			return err
		}
		if slices.Contains(s.cfg.LocalKinds, kind) {
			if err := s.cfg.IgnoreKind(kind); err != nil {
				return err
			}
		}
		docs, err := s.Docs(code)
		if err != nil {
			return err
		}
		for _, d := range docs {
			if d.Kind == kind {
				out = d
				return nil
			}
		}
		ticketFile := s.abs(t.Path)
		slug := strings.TrimSuffix(strings.TrimPrefix(filepath.Base(ticketFile), code+"-ticket-"), ".md")
		dir := filepath.Dir(ticketFile)
		if slices.Contains(s.cfg.LocalKinds, kind) {
			dir = filepath.Join(dir, kind)
			if err := os.MkdirAll(dir, 0o755); err != nil {
				return err
			}
		}
		path := filepath.Join(dir, store.DocFileName(code, kind, slug))
		if _, err := store.Write(path, []byte("# "+t.Title+"\n"), ""); err != nil {
			return err
		}
		out, created = api.DocFile{Kind: kind, Path: s.rel(path)}, true
		return nil
	})
	return out, created, err
}

// Docs lists the documents in a ticket's folder other than the ticket file, and in its local kinds' folders,
// in file name order.
func (s *Service) Docs(code string) ([]api.DocFile, error) {
	t, err := s.Get(code)
	if err != nil {
		return nil, err
	}
	return s.docsOf(t)
}

// docsOf lists the documents of the indexed ticket t, as Docs does.
func (s *Service) docsOf(t api.Ticket) ([]api.DocFile, error) {
	code := t.Code
	dir := filepath.Dir(s.abs(t.Path))
	out := []api.DocFile{}
	add := func(dir, only string) error {
		entries, err := os.ReadDir(dir)
		if err != nil {
			if only != "" && errors.Is(err, fs.ErrNotExist) {
				return nil
			}
			return err
		}
		for _, e := range entries {
			if kind, ok := store.DocKind(code, e.Name()); ok && !e.IsDir() && kind != "ticket" && (only == "" || kind == only) {
				out = append(out, api.DocFile{Kind: kind, Path: s.rel(filepath.Join(dir, e.Name()))})
			}
		}
		return nil
	}
	if err := add(dir, ""); err != nil {
		return nil, err
	}
	for _, kind := range s.cfg.LocalKinds {
		if err := add(filepath.Join(dir, kind), kind); err != nil {
			return nil, err
		}
	}
	slices.SortFunc(out, func(a, b api.DocFile) int { return strings.Compare(filepath.Base(a.Path), filepath.Base(b.Path)) })
	return out, nil
}

// Show returns a ticket with its links in both directions, its documents and its comments.
func (s *Service) Show(code string) (api.Detail, error) {
	t, err := s.Get(code)
	if err != nil {
		return api.Detail{}, err
	}
	links, err := s.ix.Links(code)
	if err != nil {
		return api.Detail{}, err
	}
	docs, err := s.Docs(code)
	if err != nil {
		return api.Detail{}, err
	}
	comments, err := s.Comments(code)
	if err != nil {
		return api.Detail{}, err
	}
	t.DocCount, t.CommentCount = len(docs), len(comments)
	return api.Detail{Ticket: t, Links: links, Docs: docs, Comments: comments}, nil
}
