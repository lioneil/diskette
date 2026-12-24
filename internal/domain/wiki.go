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

// WikiPages lists the pages, in page path order. A page that cannot be read is left out, so that one bad file never hides
// the rest.
func (s *Service) WikiPages() ([]api.WikiPage, error) {
	paths, err := s.pagePaths()
	if err != nil {
		return nil, err
	}
	out := []api.WikiPage{}
	for _, page := range paths {
		p, err := s.readPage(page)
		if errors.Is(err, fs.ErrNotExist) || errors.Is(err, fs.ErrPermission) || err != nil && fail.As(err).Kind == fail.Validation {
			continue
		}
		if err != nil {
			return nil, err
		}
		out = append(out, p.WikiPage)
	}
	return out, nil
}

// WikiPage reads one page with its text and the hash of its bytes.
func (s *Service) WikiPage(page string) (api.WikiContent, error) {
	p, err := s.readPage(page)
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return api.WikiContent{}, err
	}
	paths, listErr := s.pagePaths()
	if listErr != nil {
		return api.WikiContent{}, listErr
	}
	// A disk that ignores case opens home.md for HOME, and a symlinked folder gives its pages a second path. Only the
	// path the walk finds names the page, so each page has one.
	if err == nil && slices.Contains(paths, page) {
		return p, nil
	}
	hint := fail.Suggest(page, paths)
	if hint == "" {
		hint = "run diskette wiki list"
	}
	return api.WikiContent{}, fail.New(fail.NotFound, "Page not found: "+page, hint)
}

// PageStamp is what tells a changed page from an unchanged one without reading it.
type PageStamp struct {
	Modified int64
	Size     int64
}

// WikiStamps stamps each page WikiPages would list, by page path, without reading any of them. A project with no wiki
// has an empty map.
func (s *Service) WikiStamps() (map[string]PageStamp, error) {
	paths, err := s.pagePaths()
	if err != nil {
		return nil, err
	}
	out := make(map[string]PageStamp, len(paths))
	for _, page := range paths {
		file, info, err := s.wikiFile(page)
		if err == nil {
			// Only opening a file tells whether it may be read.
			var f *os.File
			if f, err = os.Open(file); err == nil {
				err = f.Close()
			}
		}
		if errors.Is(err, fs.ErrNotExist) || errors.Is(err, fs.ErrPermission) || err != nil && fail.As(err).Kind == fail.Validation {
			continue
		}
		if err != nil {
			return nil, err
		}
		out[page] = PageStamp{Modified: info.ModTime().UnixNano(), Size: info.Size()}
	}
	return out, nil
}

// pagePaths walks the wiki for the paths of its Markdown files, sorted. It enters no dotted folder and no symlinked
// one, and passes over a folder it may not read.
func (s *Service) pagePaths() ([]string, error) {
	wiki, err := s.wikiRoot()
	if errors.Is(err, fs.ErrNotExist) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var out []string
	err = filepath.WalkDir(wiki, func(name string, d fs.DirEntry, err error) error {
		if err != nil {
			if name != wiki && (errors.Is(err, fs.ErrPermission) || errors.Is(err, fs.ErrNotExist)) {
				return nil
			}
			return err
		}
		if name != wiki && strings.HasPrefix(d.Name(), ".") {
			if d.IsDir() {
				return filepath.SkipDir
			}
			return nil
		}
		if d.IsDir() || !strings.HasSuffix(d.Name(), ".md") {
			return nil
		}
		rel, err := filepath.Rel(wiki, name)
		if err != nil {
			return err
		}
		out = append(out, strings.TrimSuffix(filepath.ToSlash(rel), ".md"))
		return nil
	})
	// The walk is in file path order, where a-b.md comes before a.md.
	slices.Sort(out)
	return out, err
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
	wiki, err := s.wikiRoot()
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

// wikiRoot is the folder docs/wiki is, with its symlinks followed. A link to the project folder, to a folder holding it or
// to a dotted folder in it would show files that are no pages, such as the ones in .diskette, so it counts as no wiki.
func (s *Service) wikiRoot() (string, error) {
	wiki, _, err := resolve(s.cfg.WikiDir())
	if err != nil {
		return "", err
	}
	project, err := filepath.EvalSymlinks(s.cfg.Dir)
	if err != nil {
		return "", err
	}
	if up, err := filepath.Rel(wiki, project); err == nil && filepath.IsLocal(up) {
		return "", fs.ErrNotExist
	}
	if in, err := filepath.Rel(project, wiki); err == nil && filepath.IsLocal(in) && dotted(filepath.ToSlash(in)) {
		return "", fs.ErrNotExist
	}
	return wiki, nil
}

// resolve follows the symlinks of name and describes what it reaches, without opening it. Its error is fs.ErrNotExist
// when name reaches nothing.
func resolve(name string) (string, fs.FileInfo, error) {
	info, err := os.Stat(name)
	if err != nil {
		if unreachable(err) {
			err = fs.ErrNotExist
		}
		return "", nil, err
	}
	// EvalSymlinks fails below a Windows junction that Stat can follow. That error is returned as it is, so the wiki of a
	// project reached through one never looks empty.
	name, err = filepath.EvalSymlinks(name)
	return name, info, err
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
