package domain

import (
	"cmp"
	"errors"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"slices"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
	"github.com/lioneil/diskette/internal/wikilink"
)

// linkFile is a Markdown file whose links may name a page: its path under the project folder as it is written, and its
// page path, empty for a file that is no page.
type linkFile struct{ path, page string }

// linkRewrite is the new text of a file, the hash of the bytes it was made from and the number of links it changes.
type linkRewrite struct {
	path, text, hash string
	links            int
}

// RenamePage renames or moves the page from to the page path to, and rewrites the links to it in the pages and in the
// files under the tickets folder. A name the wiki cannot take is refused before anything changes. A file that cannot be
// rewritten is left as it is and listed in Failed, and a double-bracket link that now opens something else is listed in
// Retargeted.
func (s *Service) RenamePage(from, to string) (api.WikiRename, error) {
	var out api.WikiRename
	err := s.mutate(func() error {
		var err error
		out, err = s.renamePage(from, to)
		return err
	})
	return out, err
}

// MovedTo answers where the page at page was renamed to by this service or a copy of it, once, and then forgets it.
func (s *Service) MovedTo(page string) (string, bool) {
	to, ok := s.moved.LoadAndDelete(page)
	if !ok {
		return "", false
	}
	return to.(string), true
}

func (s *Service) renamePage(from, to string) (api.WikiRename, error) {
	var none api.WikiRename
	refused := func(message string) (api.WikiRename, error) { return none, fail.New(fail.Validation, message, "") }
	exists := fail.New(fail.Conflict, "Page already exists", "")
	if reserved(from) {
		return refused("Home, sidebar and footer cannot be renamed")
	}
	paths, err := s.pagePaths()
	if err != nil {
		return none, err
	}
	// A symlink that reaches no page is refused as a symlink too, so this comes before the page is read.
	if slices.Contains(paths, from) {
		root, err := s.wikiRoot()
		if err != nil {
			return none, err
		}
		if info, err := os.Lstat(filepath.Join(root, filepath.FromSlash(from)+".md")); err == nil && info.Mode()&fs.ModeSymlink != 0 {
			return refused("A symlinked page cannot be renamed")
		}
	}
	if _, err := s.WikiPage(from); err != nil {
		return none, err
	}
	root, err := s.wikiRoot()
	if err != nil {
		return none, err
	}
	old := filepath.Join(root, filepath.FromSlash(from)+".md")
	oldInfo, err := os.Lstat(old)
	if err != nil {
		return none, err
	}
	for _, page := range paths {
		alias := filepath.Join(root, filepath.FromSlash(page)+".md")
		if info, err := os.Lstat(alias); page == from || err != nil || info.Mode()&fs.ModeSymlink == 0 {
			continue
		}
		if info, err := os.Stat(alias); err == nil && os.SameFile(info, oldInfo) {
			return refused("Page " + page + " is a symlink to " + from + ", so it cannot be renamed")
		}
	}
	name, err := newPageName(to)
	if err != nil {
		return none, err
	}
	to, file, err := pageTarget(root, name, old)
	if err != nil {
		return none, err
	}
	if to == from {
		return refused("The new name is the same as the old one")
	}
	if reserved(strings.ToLower(to)) {
		return refused("The names home, sidebar and footer are reserved")
	}
	if slices.ContainsFunc(paths, func(p string) bool { return p != from && strings.EqualFold(p, to) }) {
		return none, exists
	}
	// A disk that ignores case finds the page's own file under a name that differs only in case.
	if info, err := os.Lstat(file); err == nil && !os.SameFile(info, oldInfo) {
		return none, exists
	} else if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return none, nameError(err)
	}

	out := api.WikiRename{From: from, Updated: []string{}, Failed: []api.LinkFailure{}, Retargeted: []api.Retarget{}}
	rewrites, err := s.planRename(from, to, paths, &out)
	if err != nil {
		return none, err
	}
	if err := movePage(root, old, file, recased(from, to)); err != nil {
		return none, err
	}
	s.moved.Store(from, to)
	for _, r := range rewrites {
		if _, err := store.Write(r.path, []byte(r.text), r.hash); err != nil {
			out.Failed = append(out.Failed, api.LinkFailure{Path: s.rel(r.path), Error: err.Error()})
			continue
		}
		out.Updated = append(out.Updated, s.rel(r.path))
		out.Links += r.links
	}
	removeEmptied(root, filepath.Dir(old))
	out.Page, err = s.readPage(to)
	return out, err
}

// planRename makes the new text of every file whose links change when the page from becomes to, writing nothing. A path
// is the one the file has after the move. It adds to out the files it cannot rewrite and the links that open something
// else afterwards.
func (s *Service) planRename(from, to string, paths []string, out *api.WikiRename) ([]linkRewrite, error) {
	files, err := s.linkFiles()
	if err != nil {
		return nil, err
	}
	renamed := slices.Clone(paths)
	renamed[slices.Index(renamed, from)] = to
	oldFile := filepath.Join(s.cfg.WikiDir(), filepath.FromSlash(from)+".md")
	newFile := filepath.Join(s.cfg.WikiDir(), filepath.FromSlash(to)+".md")
	moves := mdlink.Moves{oldFile: newFile}

	var lookup error
	resolve := func(name, page string, pages []string) wikilink.Result {
		return wikilink.Resolve(name, page, pages, s.cfg.Keys(), func(code string) bool {
			_, ok, err := s.ix.Get(code)
			lookup = cmp.Or(lookup, err)
			return ok
		})
	}
	var rewrites []linkRewrite
	for _, f := range files {
		at, page := f.path, f.page
		if page == from {
			at, page = newFile, to
		}
		failed := func(reason string) {
			out.Failed = append(out.Failed, api.LinkFailure{Path: s.rel(at), Error: reason})
		}
		data, err := os.ReadFile(f.path)
		if err != nil {
			failed(err.Error())
			continue
		}
		moved, _ := mdlink.Rewrite(string(data), filepath.Dir(f.path), filepath.Dir(at), moves.Map)
		text, names := wikilink.Rename(moved, func(l wikilink.Link) (string, bool) {
			before := resolve(l.Name, f.page, paths)
			if before.Kind != wikilink.KindPage {
				return "", false
			}
			name, expected := l.Name, before.Page
			if before.Page == from {
				expected = to
				if wikilink.Key(path.Base(from)) != wikilink.Key(path.Base(to)) {
					name = path.Base(to)
				}
			}
			if after := resolve(name, page, renamed); after.Page != expected {
				out.Retargeted = append(out.Retargeted, api.Retarget{Path: s.rel(at), Link: moved[l.Start:l.End], Opens: cmp.Or(after.Page, after.Ticket)})
			}
			return name, name != l.Name
		})
		if text == string(data) {
			continue
		}
		if info, err := os.Lstat(f.path); err == nil && info.Mode()&fs.ModeSymlink != 0 {
			// The file a symlink points to is rewritten under its own path when it is one of the files.
			if !isOneOf(f.path, files) {
				failed("is a symlink")
			}
			continue
		}
		rewrites = append(rewrites, linkRewrite{path: at, text: text, hash: store.HashBytes(data), links: names + changedTargets(string(data), moved)})
	}
	return rewrites, lookup
}

// linkFiles lists the Markdown files under the tickets folder and the pages of the wiki, each once, also when one of
// the two folders reaches the other through a symlink.
func (s *Service) linkFiles() ([]linkFile, error) {
	tickets, err := mdlink.Files(s.cfg.TicketsDir())
	if err != nil {
		return nil, err
	}
	pages, err := s.pagePaths()
	if err != nil {
		return nil, err
	}
	var out []linkFile
	seen := map[string]int{}
	add := func(f linkFile) {
		key := f.path
		if dir, err := filepath.EvalSymlinks(filepath.Dir(f.path)); err == nil {
			key = filepath.Join(dir, filepath.Base(f.path))
		}
		i, ok := seen[key]
		switch {
		case !ok:
			seen[key] = len(out)
			out = append(out, f)
		case f.page != "":
			out[i] = f
		}
	}
	for _, file := range tickets {
		add(linkFile{path: file})
	}
	for _, page := range pages {
		add(linkFile{path: filepath.Join(s.cfg.WikiDir(), filepath.FromSlash(page)+".md"), page: page})
	}
	return out, nil
}

// isOneOf reports whether the file the symlink link reaches is one of files that is no symlink.
func isOneOf(link string, files []linkFile) bool {
	target, err := os.Stat(link)
	return err == nil && slices.ContainsFunc(files, func(f linkFile) bool {
		info, err := os.Lstat(f.path)
		return err == nil && info.Mode().IsRegular() && os.SameFile(info, target)
	})
}

// changedTargets counts the link targets of before that differ in after, which holds the same links.
func changedTargets(before, after string) int {
	old, now := mdlink.Find(before), mdlink.Find(after)
	n := 0
	for i := range min(len(old), len(now)) {
		if old[i].Target != now[i].Target {
			n++
		}
	}
	return n
}

// recased reports whether to spells a folder or the name of from with another letter case.
func recased(from, to string) bool {
	old, now := strings.Split(from, "/"), strings.Split(to, "/")
	for i := range min(len(old), len(now)) {
		if !strings.EqualFold(old[i], now[i]) {
			return false
		}
		if old[i] != now[i] {
			return true
		}
	}
	return false
}

// movePage moves the page's file old to file, both under root. With recased the file goes by way of a temporary name and
// the folders it empties are removed first, since a disk that ignores case would keep the old spelling. When the move
// fails, the page stays where it was and no new folder is left.
func movePage(root, old, file string, recased bool) error {
	if !recased {
		return moveInto(root, old, file)
	}
	tmp, err := os.CreateTemp(root, ".diskette-rename-*.tmp")
	if err != nil {
		return err
	}
	// The page is renamed over the empty file just made, so nothing else can take the name first.
	err = tmp.Close()
	if err == nil {
		err = store.Rename(old, tmp.Name())
	}
	if err != nil {
		_ = os.Remove(tmp.Name())
		return err
	}
	removeEmptied(root, filepath.Dir(old))
	if err := moveInto(root, tmp.Name(), file); err != nil {
		return errors.Join(err, os.MkdirAll(filepath.Dir(old), 0o755), store.Rename(tmp.Name(), old))
	}
	return nil
}

// moveInto moves from to file, making the folders file needs under root and removing them again when the move fails.
func moveInto(root, from, file string) error {
	var missing []string
	for dir := filepath.Dir(file); dir != root; dir = filepath.Dir(dir) {
		if _, err := os.Lstat(dir); !errors.Is(err, fs.ErrNotExist) {
			break
		}
		missing = append(missing, dir)
	}
	err := os.MkdirAll(filepath.Dir(file), 0o755)
	if err == nil {
		err = store.Rename(from, file)
	}
	if err != nil {
		for _, dir := range missing {
			_ = os.Remove(dir)
		}
	}
	return err
}

// removeEmptied removes dir and then each folder above it while they are empty, stopping at root.
func removeEmptied(root, dir string) {
	for dir != root && os.Remove(dir) == nil {
		dir = filepath.Dir(dir)
	}
}
