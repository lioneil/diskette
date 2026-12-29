package domain

import (
	"cmp"
	"io/fs"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"slices"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
	"github.com/lioneil/diskette/internal/wikilink"
)

// Backlinks lists the pages and tickets that link to a page, each once: the pages in path order, then the tickets in code
// order. A ticket links to it from any Markdown file of its folder, and the page's links to itself do not count. It reads
// the files on every call without taking the project's lock, and leaves out a file it cannot read. Callers refresh first.
func (s *Service) Backlinks(page string) ([]api.Backlink, error) {
	if _, err := s.WikiPage(page); err != nil {
		return nil, err
	}
	paths, err := s.pagePaths()
	if err != nil {
		return nil, err
	}
	tickets, err := s.ix.List(index.Query{All: true})
	if err != nil {
		return nil, err
	}
	folders, codes := map[string]api.Ticket{}, map[string]bool{}
	for _, t := range tickets {
		folders[filepath.Dir(s.abs(t.Path))] = t
		codes[t.Code] = true
	}
	files, err := s.markdownFiles(func(string, string) {}, func(string, fs.DirEntry) bool { return false })
	if err != nil {
		return nil, err
	}
	target := filepath.Join(s.cfg.WikiDir(), filepath.FromSlash(page)+".md")

	links := func(text string, f linkFile) bool {
		dir := filepath.Dir(f.path)
		for _, l := range mdlink.Find(text) {
			p, _ := mdlink.Split(l.Target)
			if !mdlink.IsRelative(l.Target) || p == "" {
				continue
			}
			// The path as written is tried too, so a file whose name holds such an escape is still found.
			plain, err := url.PathUnescape(p)
			if filepath.Join(dir, filepath.FromSlash(p)) == target || err == nil && filepath.Join(dir, filepath.FromSlash(plain)) == target {
				return true
			}
		}
		return slices.ContainsFunc(wikilink.Find(text), func(l wikilink.Link) bool {
			r := wikilink.Resolve(l.Name, f.page, paths, s.cfg.Keys(), func(code string) bool { return codes[code] })
			return r.Kind == wikilink.KindPage && r.Page == page
		})
	}

	pages, referrers := []api.Backlink{}, map[string]api.Backlink{}
	for _, f := range files {
		var ticket api.Ticket
		if f.page == "" {
			for dir := filepath.Dir(f.path); ticket.Code == "" && dir != filepath.Dir(dir); dir = filepath.Dir(dir) {
				ticket = folders[dir]
			}
			if _, found := referrers[ticket.Code]; found || ticket.Code == "" {
				continue
			}
		} else if f.page == page {
			continue
		}
		// Reading a pipe would block, and a symlink may reach nothing.
		if info, err := os.Stat(f.path); err != nil || !info.Mode().IsRegular() {
			continue
		}
		data, err := os.ReadFile(f.path)
		if err != nil || !links(string(data), f) {
			continue
		}
		if f.page == "" {
			referrers[ticket.Code] = api.Backlink{Kind: "ticket", Code: ticket.Code, TicketType: ticket.Type, Title: ticket.Title}
			continue
		}
		pages = append(pages, api.Backlink{Kind: "page", Page: f.page, Title: cmp.Or(mdlink.Title(string(data)), path.Base(f.page))})
	}

	slices.SortFunc(pages, func(a, b api.Backlink) int { return cmp.Compare(a.Page, b.Page) })
	found := make([]api.Backlink, 0, len(referrers))
	for _, r := range referrers {
		found = append(found, r)
	}
	slices.SortFunc(found, func(a, b api.Backlink) int {
		if store.CodeLess(a.Code, b.Code) {
			return -1
		}
		return 1
	})
	return append(pages, found...), nil
}
