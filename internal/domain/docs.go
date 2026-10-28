package domain

import (
	"fmt"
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
// is first added to the project's .gitignore.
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
		path := filepath.Join(filepath.Dir(ticketFile), store.DocFileName(code, kind, slug))
		if _, err := store.Write(path, []byte("# "+t.Title+"\n"), ""); err != nil {
			return err
		}
		out, created = api.DocFile{Kind: kind, Path: s.rel(path)}, true
		return nil
	})
	return out, created, err
}

// Docs lists the documents in a ticket's folder other than the ticket file, in file name order.
func (s *Service) Docs(code string) ([]api.DocFile, error) {
	t, err := s.Get(code)
	if err != nil {
		return nil, err
	}
	dir := filepath.Dir(s.abs(t.Path))
	entries, err := os.ReadDir(dir)
	if err != nil {
		return nil, err
	}
	out := []api.DocFile{}
	for _, e := range entries {
		if kind, ok := store.DocKind(code, e.Name()); ok && !e.IsDir() && kind != "ticket" {
			out = append(out, api.DocFile{Kind: kind, Path: s.rel(filepath.Join(dir, e.Name()))})
		}
	}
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
	return api.Detail{Ticket: t, Links: links, Docs: docs, Comments: comments}, nil
}
