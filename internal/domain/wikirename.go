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
	"unicode"
	"unicode/utf8"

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
// files under the tickets folder. A heading that is the old name in words becomes the new name. A name the wiki cannot
// take is refused before anything changes. A file that cannot be rewritten is left as it is and listed in Failed, and a
// double-bracket link that now opens something else is listed in Retargeted.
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

// MovesSoFar returns a function that forgets the renames recorded by now. A listing of the pages made after this call
// shows each of them, so once it has been compared with the one before, they have nothing left to tell.
func (s *Service) MovesSoFar() func() {
	moves := map[any]any{}
	s.moved.Range(func(from, to any) bool {
		moves[from] = to
		return true
	})
	return func() {
		for from, to := range moves {
			s.moved.CompareAndDelete(from, to)
		}
	}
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
	rewrites, err := s.planRename(from, to, paths, oldInfo, &out)
	if err != nil {
		return none, err
	}
	// Planning reads every file, so another program may have made a file of the new name since it was checked.
	if err := movePage(root, old, file, recased(from, to)); errors.Is(err, fs.ErrExist) {
		return none, exists
	} else if errors.Is(err, fs.ErrPermission) {
		return refused("The page cannot be moved: " + reason(err))
	} else if err != nil {
		return none, err
	}
	s.recordMove(from, to)
	for _, r := range rewrites {
		if _, err := store.Write(r.path, []byte(r.text), r.hash); err != nil {
			out.Failed = append(out.Failed, api.LinkFailure{Path: s.rel(r.path), Error: reason(err)})
			continue
		}
		// The page itself can have a new heading and no changed link.
		if r.links > 0 {
			out.Updated = append(out.Updated, s.rel(r.path))
			out.Links += r.links
		}
	}
	removeEmptied(root, filepath.Dir(old))
	out.Page, err = s.readPage(to)
	return out, err
}

// recordMove keeps where the page from went until it is announced. An earlier rename to from now ends at to, and one
// from the name to no longer says where the page of that name is.
func (s *Service) recordMove(from, to string) {
	s.moved.Range(func(old, at any) bool {
		if at == from {
			s.moved.Store(old, to)
		}
		return true
	})
	s.moved.Delete(to)
	s.moved.Store(from, to)
}

// reason is err in plain words, without the path of the file, which is listed beside it.
func reason(err error) string {
	var path *fs.PathError
	var link *os.LinkError
	switch {
	case errors.As(err, &path):
		return path.Err.Error()
	case errors.As(err, &link):
		return link.Err.Error()
	}
	return err.Error()
}

// retitled is the text of a page renamed from the file name from to the file name to. Its heading follows the name when it
// is the old name in words, ignoring case. A README keeps its heading, which names the folder. So does a page with a
// section named like the old or the new heading, whose anchor would move to the other of the two.
func retitled(text, from, to string) string {
	old, title := mdlink.Title(text), headingOf(to)
	if to == "README" || title == headingOf(from) || !strings.EqualFold(headingOf(old), headingOf(from)) {
		return text
	}
	oldSlug, slug := wikilink.Slug(old), wikilink.Slug(title)
	named := map[string]int{}
	for _, h := range mdlink.Headings(text) {
		named[wikilink.Slug(h)]++
	}
	if slug != oldSlug && (named[slug] > 0 || named[oldSlug] > 1) {
		return text
	}
	return mdlink.Retitle(text, title)
}

// headingOf is the heading a new page of this file name starts with: the name in words, with a capital first letter.
func headingOf(name string) string {
	words := strings.Join(strings.FieldsFunc(name, func(r rune) bool { return r == '-' || r == '_' || r == ' ' }), " ")
	first, size := utf8.DecodeRuneInString(cmp.Or(words, name))
	return string(unicode.ToUpper(first)) + cmp.Or(words, name)[size:]
}

// planRename makes the new text of every file that changes when the page from, whose file is old, becomes to,
// writing nothing. A path is the one the file has after the move. It adds to out the files it cannot rewrite, the
// folders it cannot read and the links that open something else afterwards.
func (s *Service) planRename(from, to string, paths []string, old fs.FileInfo, out *api.WikiRename) ([]linkRewrite, error) {
	files, err := s.linkFiles(old, out)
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
		failed := func(why string) {
			out.Failed = append(out.Failed, api.LinkFailure{Path: s.rel(at), Error: why})
		}
		// Reading a pipe would block while the project is locked.
		if info, err := os.Stat(f.path); err == nil && !info.Mode().IsRegular() {
			continue
		}
		data, err := os.ReadFile(f.path)
		// A symlink that reaches nothing holds no links.
		if errors.Is(err, fs.ErrNotExist) {
			continue
		}
		if err != nil {
			failed(reason(err))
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
		if page == to {
			text = retitled(text, path.Base(from), path.Base(to))
		}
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
// the two folders reaches the other through a symlink. It adds to out each folder of the two that it cannot read, and
// each symlink under the tickets folder that reaches the page being renamed, whose file is renamed.
func (s *Service) linkFiles(renamed fs.FileInfo, out *api.WikiRename) ([]linkFile, error) {
	listed := map[string]bool{}
	failed := func(name, why string) {
		if path := s.rel(name); !listed[path] {
			listed[path] = true
			out.Failed = append(out.Failed, api.LinkFailure{Path: path, Error: why})
		}
	}
	// walk calls each for what is under root, whose folders are listed as folders of shown.
	walk := func(root, shown string, each func(name string, d fs.DirEntry) error) error {
		return filepath.WalkDir(root, func(name string, d fs.DirEntry, err error) error {
			switch {
			case errors.Is(err, fs.ErrNotExist):
				return nil
			case err != nil:
				failed(shown+strings.TrimPrefix(name, root), reason(err))
				return nil
			}
			return each(name, d)
		})
	}
	var tickets []string
	err := walk(s.cfg.TicketsDir(), s.cfg.TicketsDir(), func(name string, d fs.DirEntry) error {
		if d.Type()&fs.ModeSymlink != 0 {
			if info, err := os.Stat(name); err == nil && os.SameFile(info, renamed) {
				failed(name, "is a symlink to the renamed page")
				return nil
			}
		}
		if !d.IsDir() && strings.HasSuffix(name, ".md") {
			tickets = append(tickets, name)
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	// The walk that lists the pages passes over a folder it cannot read without saying so.
	wiki, err := s.wikiRoot()
	if err != nil {
		return nil, err
	}
	err = walk(wiki, s.cfg.WikiDir(), func(name string, d fs.DirEntry) error {
		if d.IsDir() && name != wiki && strings.HasPrefix(d.Name(), ".") {
			return filepath.SkipDir
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	pages, err := s.pagePaths()
	if err != nil {
		return nil, err
	}
	var files []linkFile
	seen := map[string]int{}
	add := func(f linkFile) {
		key := f.path
		if dir, err := filepath.EvalSymlinks(filepath.Dir(f.path)); err == nil {
			key = filepath.Join(dir, filepath.Base(f.path))
		}
		i, ok := seen[key]
		switch {
		case !ok:
			seen[key] = len(files)
			files = append(files, f)
		case f.page != "":
			files[i] = f
		}
	}
	for _, file := range tickets {
		add(linkFile{path: file})
	}
	for _, page := range pages {
		file := filepath.Join(s.cfg.WikiDir(), filepath.FromSlash(page)+".md")
		if _, err := os.Lstat(file); errors.Is(err, fs.ErrNotExist) && reserved(page) {
			file = filepath.Join(s.cfg.WikiDir(), otherSpelling(wiki, page+".md"))
		}
		add(linkFile{path: file, page: page})
	}
	return files, nil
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
		return errors.Join(err, os.MkdirAll(filepath.Dir(old), 0o755), store.Move(tmp.Name(), old))
	}
	return nil
}

// moveInto moves from to file, making the folders file needs under root and removing them again when the move fails. A
// file that has the name already is kept, and the error is fs.ErrExist.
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
		err = store.Move(from, file)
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
