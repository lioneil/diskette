package domain

import (
	"errors"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"runtime"
	"slices"
	"strings"
	"syscall"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
)

// The pages of the wiki are the Markdown files under docs/wiki, read from the files on every call so a change made in
// an editor is seen at once. A page path is the file's path under that folder, with / and without .md.

// WikiPages lists the pages that can be read, in page path order.
func (s *Service) WikiPages() ([]api.WikiPage, error) {
	out := []api.WikiPage{}
	// The walk does not follow a root that is itself a symlink, so it starts at the folder the link names.
	wiki, _, err := resolve(s.cfg.WikiDir())
	if errors.Is(err, fs.ErrNotExist) {
		return out, nil
	}
	if err != nil {
		return nil, err
	}
	files, err := mdlink.Files(wiki)
	if err != nil {
		return nil, err
	}
	for _, file := range files {
		rel, err := filepath.Rel(wiki, file)
		if err != nil {
			return nil, err
		}
		p, err := s.readPage(strings.TrimSuffix(filepath.ToSlash(rel), ".md"))
		// A file no page path can name is left out, as is one that vanished since the walk.
		if errors.Is(err, fs.ErrNotExist) || err != nil && fail.As(err).Kind == fail.Validation {
			continue
		}
		if err != nil {
			return nil, err
		}
		out = append(out, p.WikiPage)
	}
	// The files are in file path order, where a-b.md comes before a.md.
	slices.SortFunc(out, func(a, b api.WikiPage) int { return strings.Compare(a.Path, b.Path) })
	return out, nil
}

// WikiPage reads one page with its text and the hash of its bytes.
func (s *Service) WikiPage(page string) (api.WikiContent, error) {
	p, err := s.readPage(page)
	if !errors.Is(err, fs.ErrNotExist) {
		return p, err
	}
	// The hint only helps, so a listing that fails leaves the page not found.
	pages, _ := s.WikiPages()
	paths := make([]string, len(pages))
	for i, other := range pages {
		paths[i] = other.Path
	}
	hint := fail.Suggest(page, paths)
	if hint == "" {
		hint = "run diskette wiki list"
	}
	return api.WikiContent{}, fail.New(fail.NotFound, "Page not found: "+page, hint)
}

// readPage reads a page. Its error is fs.ErrNotExist when there is no such page.
func (s *Service) readPage(page string) (api.WikiContent, error) {
	file, info, err := s.wikiFile(page)
	if err != nil {
		return api.WikiContent{}, err
	}
	data, err := os.ReadFile(file)
	if err != nil {
		return api.WikiContent{}, err
	}
	title := mdlink.Title(string(data))
	if title == "" {
		title = path.Base(page)
	}
	return api.WikiContent{
		WikiPage: api.WikiPage{
			Path:     page,
			Title:    title,
			Updated:  info.ModTime().In(s.Now().Location()).Format(time.RFC3339),
			Reserved: page == "home" || page == "sidebar" || page == "footer",
		},
		Hash:    store.HashBytes(data),
		Content: string(data),
	}, nil
}

// wikiFile is the one place a page path becomes a file to read. It refuses a path that is not a plain path inside the
// wiki, and a symlink that leaves the wiki or reaches a dotted file or folder. Its error is fs.ErrNotExist when there
// is no regular file for the page.
func (s *Service) wikiFile(page string) (string, fs.FileInfo, error) {
	refused := fail.New(fail.Validation, "Page path is not allowed", "name a page as diskette wiki list prints it")
	local, err := filepath.Localize(page)
	if err != nil || strings.Contains(page, `\`) || dotted(page) {
		return "", nil, refused
	}
	wiki, _, err := resolve(s.cfg.WikiDir())
	if err != nil {
		return "", nil, err
	}
	file, info, err := resolve(filepath.Join(wiki, local+".md"))
	if err != nil {
		return "", nil, err
	}
	// A file outside the wiki has a relative path that starts with .., which is dotted too.
	if rel, err := filepath.Rel(wiki, file); err != nil || dotted(filepath.ToSlash(rel)) {
		return "", nil, refused
	}
	// A pipe would block the read, so only a regular file is a page.
	if !info.Mode().IsRegular() {
		return "", nil, fs.ErrNotExist
	}
	return file, info, nil
}

// resolve follows the symlinks of name and describes what it reaches, without opening it. Its error is fs.ErrNotExist
// when name reaches nothing.
func resolve(name string) (string, fs.FileInfo, error) {
	info, err := os.Stat(name)
	if err == nil {
		name, err = filepath.EvalSymlinks(name)
	}
	if err != nil {
		if unreachable(err) {
			err = fs.ErrNotExist
		}
		return "", nil, err
	}
	return name, info, nil
}

// unreachable reports whether err says a path names nothing: a missing file, a path through a file, a symlink loop or
// a name the file system cannot hold.
func unreachable(err error) bool {
	// 123 is ERROR_INVALID_NAME, which Windows gives for a name holding a character such as ? or *.
	if runtime.GOOS == "windows" && errors.Is(err, syscall.Errno(123)) {
		return true
	}
	return errors.Is(err, fs.ErrNotExist) || errors.Is(err, syscall.ENOTDIR) || errors.Is(err, syscall.ELOOP) || errors.Is(err, syscall.ENAMETOOLONG)
}

// dotted reports whether a slash-separated path has a segment starting with a dot.
func dotted(rel string) bool {
	return strings.HasPrefix(rel, ".") || strings.Contains(rel, "/.")
}
