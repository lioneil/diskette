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
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/store"
)

// A kind has no hyphen, so <code>-<kind>-<slug>.md splits back into its parts.
var docKindPattern = regexp.MustCompile(`^[a-z][a-z0-9]*$`)

// Doc adds a document of kind to the ticket's folder, headed with the ticket's title, and reports whether it wrote
// one. A spec or a plan gets its skeleton under the title, and any other kind only the title. When the ticket has a
// document of that kind already, that one is returned. A kind in local_kinds is first added to the tickets folder's
// .gitignore, and its document goes in the <kind>/ folder of the ticket's folder.
func (s *Service) Doc(code, kind string) (api.DocFile, bool, error) {
	var out api.DocFile
	created := false
	by := s.acting()
	err := s.mutateAs(&by, func() error {
		t, existing, path, err := s.docSlot(code, kind)
		if err != nil {
			return err
		}
		if existing != nil {
			out = *existing
			return nil
		}
		content := "# " + t.Title + "\n"
		body, err := s.docSkeleton(kind, t)
		if err != nil {
			return err
		}
		if body = strings.ReplaceAll(body, "\r\n", "\n"); body != "" {
			content += "\n" + strings.TrimRight(body, "\n") + "\n"
		}
		if _, err := store.Write(path, []byte(content), ""); err != nil {
			return err
		}
		out, created = api.DocFile{Kind: kind, Path: s.rel(path)}, true
		by.documents = append(by.documents, addedDoc{code, kind})
		return nil
	})
	return out, created, err
}

// docSkeleton is the body a new document of kind starts with under its title: the spec skeleton for a spec, the
// bugfix plan skeleton for the plan of a bug, the feature plan skeleton for any other plan, and an empty string for
// any other kind. A project's .diskette/templates/docs/ file wins over the built-in one.
func (s *Service) docSkeleton(kind string, t api.Ticket) (string, error) {
	switch kind {
	case "spec":
		return s.readTemplate("docs/spec.md")
	case "plan":
		if t.Type == "bug" {
			return s.readTemplate("docs/plan-bug.md")
		}
		return s.readTemplate("docs/plan.md")
	}
	return "", nil
}

// docSlot checks kind and returns code's ticket with its document of that kind, or, when it has none, the path a new
// one takes. A kind in local_kinds is first added to the tickets folder's .gitignore and its folder is made. The caller
// holds the lock.
func (s *Service) docSlot(code, kind string) (api.Ticket, *api.DocFile, string, error) {
	// history is the folder of a ticket's history, which a local kind of the same name would keep out of git.
	if !docKindPattern.MatchString(kind) || kind == "ticket" || kind == "comment" || kind == "history" {
		return api.Ticket{}, nil, "", fail.New(fail.Validation, fmt.Sprintf("%q is not a document kind", kind), "use one lowercase word other than ticket, comment or history, such as spec or plan")
	}
	t, err := s.Get(code)
	if err != nil {
		return api.Ticket{}, nil, "", err
	}
	local := slices.Contains(s.cfg.LocalKinds, kind)
	if local {
		if err := s.cfg.IgnoreKind(kind); err != nil {
			return api.Ticket{}, nil, "", err
		}
	}
	docs, err := s.docsOf(t)
	if err != nil {
		return api.Ticket{}, nil, "", err
	}
	for _, d := range docs {
		if d.Kind == kind {
			return t, &d, "", nil
		}
	}
	ticketFile := s.abs(t.Path)
	slug := strings.TrimSuffix(strings.TrimPrefix(filepath.Base(ticketFile), code+"-ticket-"), ".md")
	dir := filepath.Dir(ticketFile)
	if local {
		dir = filepath.Join(dir, kind)
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return api.Ticket{}, nil, "", err
		}
	}
	return t, nil, filepath.Join(dir, store.DocFileName(code, kind, slug)), nil
}

// ReadDoc returns code's document of kind with its content and the hash a WriteDoc of it sends back.
func (s *Service) ReadDoc(code, kind string) (api.DocContent, error) {
	docs, err := s.Docs(code)
	if err != nil {
		return api.DocContent{}, err
	}
	for _, d := range docs {
		if d.Kind == kind {
			data, err := os.ReadFile(s.abs(d.Path))
			if err != nil {
				return api.DocContent{}, err
			}
			return api.DocContent{Kind: d.Kind, Path: d.Path, Hash: store.HashBytes(data), Content: string(data)}, nil
		}
	}
	return api.DocContent{}, fail.New(fail.NotFound, fmt.Sprintf("%s has no %s document", code, kind), "run diskette doc "+code+" "+kind+" to add one")
}

// WriteDoc writes content, ended with one newline, as code's document of kind, and returns it with its new hash.
// Replacing a document needs expectedHash, the hash ReadDoc returned, so a change made since it was read is never
// overwritten; a new document is written only when no hash is sent.
func (s *Service) WriteDoc(code, kind, content, expectedHash string) (api.DocContent, error) {
	var out api.DocContent
	by := s.acting()
	err := s.mutateAs(&by, func() error {
		_, existing, path, err := s.docSlot(code, kind)
		if err != nil {
			return err
		}
		switch {
		case existing != nil && expectedHash == "":
			return fail.New(fail.Validation, fmt.Sprintf("%s has a %s document already", code, kind), "read it first and send the hash it returns")
		case existing == nil && expectedHash != "":
			return fail.New(fail.Conflict, fmt.Sprintf("%s has no %s document any more", code, kind), "send no hash to write a new one")
		case existing != nil:
			path = s.abs(existing.Path)
		}
		data := []byte(strings.TrimRight(content, "\n") + "\n")
		hash, err := store.Write(path, data, expectedHash)
		if err != nil {
			return err
		}
		out = api.DocContent{Kind: kind, Path: s.rel(path), Hash: hash, Content: string(data)}
		if existing == nil {
			by.documents = append(by.documents, addedDoc{code, kind})
		}
		return nil
	})
	return out, err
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

// DocKinds lists the kinds of the documents every ticket in the project has, the archived ones included, sorted.
// Callers refresh first.
func (s *Service) DocKinds() ([]string, error) {
	tickets, err := s.List(index.Query{All: true})
	if err != nil {
		return nil, err
	}
	kinds := []string{}
	for _, t := range tickets {
		docs, err := s.docsOf(t)
		if err != nil {
			return nil, err
		}
		for _, d := range docs {
			if !slices.Contains(kinds, d.Kind) {
				kinds = append(kinds, d.Kind)
			}
		}
	}
	slices.Sort(kinds)
	return kinds, nil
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
	t.Cover = cover(t.Body)
	return api.Detail{Ticket: t, Links: links, Docs: docs, Comments: comments}, nil
}
