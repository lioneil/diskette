package domain

import (
	"slices"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/wikilink"
)

// ResolveWikiLink tells what a double-bracket link opens. inner is the text between its brackets, and from the path of
// the page it is on, empty when it is on none. A name that finds nothing is an answer with Found false. Callers refresh
// first when the files may have changed.
func (s *Service) ResolveWikiLink(inner, from string) (api.WikiLink, error) {
	paths, err := s.pagePaths()
	if err != nil {
		return api.WikiLink{}, err
	}
	return s.resolveLink(wikilink.Parse(inner), from, paths)
}

// wikiLinks resolves each link of a page's content, in order.
func (s *Service) wikiLinks(page, content string, paths []string) ([]api.WikiLink, error) {
	out := []api.WikiLink{}
	for _, l := range wikilink.Find(content) {
		link, err := s.resolveLink(l, page, paths)
		if err != nil {
			return nil, err
		}
		out = append(out, link)
	}
	return out, nil
}

// resolveLink resolves a parsed link against the pages at paths and the indexed tickets.
func (s *Service) resolveLink(l wikilink.Link, from string, paths []string) (api.WikiLink, error) {
	out := api.WikiLink{Target: l.Target, Label: l.Label, Anchor: l.Anchor}
	// A heading is a link without a name; with neither there is nothing to open.
	if l.Name == "" && l.Anchor == "" {
		return out, nil
	}
	var lookup error
	r := wikilink.Resolve(l.Name, from, paths, s.cfg.Keys(), func(code string) bool {
		_, ok, err := s.ix.Get(code)
		lookup = err
		return ok
	})
	if lookup != nil {
		return api.WikiLink{}, lookup
	}
	out.Page, out.Ticket = r.Page, r.Ticket
	out.Found = r.Page != "" || r.Ticket != ""
	// A heading alone answers with the page it is asked from, which may not be a page.
	if r.Kind == wikilink.KindHeading {
		out.Found = slices.Contains(paths, from)
	}
	return out, nil
}
