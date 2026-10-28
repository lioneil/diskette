package domain

import (
	"fmt"
	"slices"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

var linkVerbs = map[string]string{"blocks": "block", "relates": "relate to", "duplicates": "duplicate"}

// Link records on code's file that it blocks, relates to or duplicates target. A link that exists already,
// or a relates link that target holds to code, changes nothing.
func (s *Service) Link(code, kind, target string) (api.Ticket, error) {
	err := s.mutate(func() error {
		t, err := s.linkable(code, kind, target)
		if err != nil {
			return err
		}
		if _, err := s.Get(target); err != nil {
			return err
		}
		links := t.Doc.GetLinks()
		if slices.Contains(links[kind], target) {
			return nil
		}
		if kind == "relates" {
			other, err := s.load(target)
			if err != nil {
				return err
			}
			if slices.Contains(other.Doc.GetLinks()["relates"], code) {
				return nil
			}
		}
		links[kind] = append(links[kind], target)
		return s.writeLinks(t, links)
	})
	if err != nil {
		return api.Ticket{}, err
	}
	return s.Get(code)
}

// Unlink removes a link from code's file, or for relates from whichever of the two files holds it.
// target need not exist, so a link to a deleted ticket can be removed.
func (s *Service) Unlink(code, kind, target string) (api.Ticket, error) {
	err := s.mutate(func() error {
		t, err := s.linkable(code, kind, target)
		if err != nil {
			return err
		}
		if links := t.Doc.GetLinks(); slices.Contains(links[kind], target) {
			links[kind] = slices.DeleteFunc(links[kind], func(c string) bool { return c == target })
			return s.writeLinks(t, links)
		}
		if kind == "relates" {
			other, err := s.load(target)
			if err != nil && fail.As(err).Kind != fail.NotFound {
				return err
			}
			if other != nil {
				if links := other.Doc.GetLinks(); slices.Contains(links["relates"], code) {
					links["relates"] = slices.DeleteFunc(links["relates"], func(c string) bool { return c == code })
					return s.writeLinks(other, links)
				}
			}
		}
		return fail.New(fail.Validation, fmt.Sprintf("%s does not %s %s", code, linkVerbs[kind], target), "")
	})
	if err != nil {
		return api.Ticket{}, err
	}
	return s.Get(code)
}

// linkable checks the kind and that code and target differ, and loads code's ticket.
func (s *Service) linkable(code, kind, target string) (*store.Ticket, error) {
	if !slices.Contains(store.LinkKinds, kind) {
		return nil, invalid("link kind", kind, store.LinkKinds)
	}
	if code == target {
		return nil, fail.New(fail.Validation, code+" cannot link to itself", "")
	}
	return s.load(code)
}

func (s *Service) writeLinks(t *store.Ticket, links map[string][]string) error {
	t.Doc.SetLinks(links)
	t.Doc.SetTime("updated", s.stamp())
	data, err := t.Doc.Bytes()
	if err != nil {
		return err
	}
	_, err = store.Write(t.Path, data, t.Doc.Hash)
	return err
}
