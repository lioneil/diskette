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
	"unicode"
	"unicode/utf8"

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

// WikiPage reads one page with its text, the hash of its bytes and its double-bracket links.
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
		p.Links, err = s.wikiLinks(page, p.Content, paths)
		return p, err
	}
	hint := fail.Suggest(page, paths)
	if hint == "" {
		hint = "run diskette wiki list"
	}
	return api.WikiContent{}, fail.New(fail.NotFound, "Page not found: "+page, hint)
}

// WritePage writes content, ended with one line ending of its own kind, as a page's file, and returns the page with its
// new hash. Without expectedHash it creates the page, and with it replaces the page that hash was read from, so a change
// made since is never overwritten. When a new page's name is taken, the page that has it is returned with the conflict,
// because its name may differ in case. A new page goes into the folders that exist, however its name spells them.
func (s *Service) WritePage(page, content, expectedHash string) (api.WikiContent, error) {
	return s.writePage(content, func(data []byte) (api.WikiContent, error) {
		if expectedHash == "" {
			return s.createPage(page, data, false)
		}
		return s.replacePage(page, data, expectedHash)
	})
}

// RestorePage writes content back as the file of a page that was removed, at the path it had, even one that a new page
// could not be given. A page that has the path again is returned with the conflict and left as it is.
func (s *Service) RestorePage(page, content string) (api.WikiContent, error) {
	return s.writePage(content, func(data []byte) (api.WikiContent, error) { return s.createPage(page, data, true) })
}

// writePage runs write, holding the lock, with the bytes a page's file takes for content.
func (s *Service) writePage(content string, write func([]byte) (api.WikiContent, error)) (api.WikiContent, error) {
	if !utf8.ValidString(content) {
		return api.WikiContent{}, fail.New(fail.Validation, "Page content is not valid UTF-8", "")
	}
	data := []byte(strings.TrimRight(content, "\r\n") + lineEnding(content))
	var out api.WikiContent
	err := s.mutate(func() error {
		var err error
		out, err = write(data)
		return err
	})
	return out, err
}

// lineEnding is CRLF when every line of content ends with it, and LF otherwise.
func lineEnding(content string) string {
	if n := strings.Count(content, "\n"); n > 0 && n == strings.Count(content, "\r\n") {
		return "\r\n"
	}
	return "\n"
}

// createPage writes data as a page that has no file. The name of a new page has to pass the naming rules, and the path of
// a restored one only has to be a plain path inside the wiki. No folder is made until the name has passed every check.
func (s *Service) createPage(name string, data []byte, isRestore bool) (api.WikiContent, error) {
	var none api.WikiContent
	page := name
	var err error
	if isRestore {
		_, err = localPage(page)
	} else {
		page, err = newPageName(name)
	}
	if err != nil {
		return none, err
	}
	// The home page, sidebar and footer have lower-case paths, so any spelling of one makes that page.
	if lower := strings.ToLower(page); reserved(lower) {
		page = lower
	}
	paths, err := s.pagePaths()
	if err != nil {
		return none, err
	}
	// A disk that ignores case would write over a page that differs only in case, so no disk may hold both.
	exists := fail.New(fail.Conflict, "Page already exists", "read it first and send the hash it returns")
	if i := slices.IndexFunc(paths, func(p string) bool { return strings.EqualFold(p, page) }); i >= 0 {
		current, err := s.readPage(paths[i])
		// A link that reaches no file still has the name.
		if errors.Is(err, fs.ErrNotExist) {
			return none, exists
		}
		if err != nil {
			return none, err
		}
		return current, exists
	}
	if _, err := os.Lstat(s.cfg.WikiDir()); errors.Is(err, fs.ErrNotExist) {
		if err := os.MkdirAll(s.cfg.WikiDir(), 0o755); err != nil {
			return none, err
		}
	} else if err != nil {
		return none, err
	}
	root, err := s.wikiRoot()
	if errors.Is(err, fs.ErrNotExist) {
		return none, refusedPage()
	}
	if err != nil {
		return none, err
	}
	page, file, err := pageTarget(root, page, "")
	if err != nil {
		return none, err
	}
	if _, err := os.Lstat(file); err == nil {
		return none, exists
	} else if !errors.Is(err, fs.ErrNotExist) {
		return none, nameError(err)
	}
	if err := os.MkdirAll(filepath.Dir(file), 0o755); err != nil {
		return none, nameError(err)
	}
	if _, err := store.Write(file, data, ""); err != nil {
		return none, nameError(err)
	}
	// Where a page of this name went before says nothing about this one.
	s.moved.Delete(page)
	return s.readPage(page)
}

// newPageName is name with the spaces around each of its parts trimmed, or why a new page cannot be called that.
func newPageName(name string) (string, error) {
	refused := func(message string) (string, error) { return "", fail.New(fail.Validation, message, "") }
	parts := strings.Split(name, "/")
	for i := range parts {
		parts[i] = strings.Trim(parts[i], " ")
	}
	if parts[len(parts)-1] == "" {
		return refused("Page name is required")
	}
	if slices.Contains(parts, "") {
		return refused("Page name has an empty folder name")
	}
	page := strings.Join(parts, "/")
	start := true
	for _, r := range page {
		if start && r == '.' || !unicode.IsLetter(r) && !unicode.IsMark(r) && !unicode.IsNumber(r) && !strings.ContainsRune(" -_./", r) {
			return refused("Page name has a character that is not allowed: " + string(r))
		}
		start = r == '/'
	}
	if strings.HasSuffix(strings.ToLower(page), ".md") {
		return refused("Leave out .md")
	}
	return page, nil
}

// pageTarget spells page as the folders under root do and returns it with the file it would be, once the disk can hold
// each part of its name and nothing but folders is on the way. moving is the file of the page being renamed, empty for
// a new page.
func pageTarget(root, page, moving string) (string, string, error) {
	page = spelledAsFolders(root, page, moving)
	parts := strings.Split(page+".md", "/")
	// Each part is tried in the wiki's root, so a name the disk cannot hold is refused before any folder is made.
	for _, part := range parts {
		if _, err := os.Lstat(filepath.Join(root, part)); err != nil && !errors.Is(err, fs.ErrNotExist) {
			return "", "", nameError(err)
		}
	}
	dir := root
	for _, part := range parts[:len(parts)-1] {
		dir = filepath.Join(dir, part)
		info, err := os.Lstat(dir)
		if errors.Is(err, fs.ErrNotExist) {
			break
		}
		if err != nil {
			return "", "", nameError(err)
		}
		// The walk that lists the pages enters no symlinked folder, so a page in one would never be listed.
		if !info.IsDir() {
			return "", "", refusedPage()
		}
	}
	return page, filepath.Join(root, filepath.FromSlash(page)+".md"), nil
}

// spelledAsFolders is page with each folder that exists under root in another letter case spelled as it is there, since
// a disk that ignores case cannot hold both. A folder that holds nothing but the file moving is renamed with it, so it
// keeps the spelling of page. A folder that cannot be read leaves the rest as typed.
func spelledAsFolders(root, page, moving string) string {
	parts := strings.Split(page, "/")
	dir := root
	for i, part := range parts[:len(parts)-1] {
		entries, err := os.ReadDir(dir)
		if err != nil {
			break
		}
		name := part
		if !slices.ContainsFunc(entries, func(e fs.DirEntry) bool { return e.Name() == part }) {
			other := slices.IndexFunc(entries, func(e fs.DirEntry) bool {
				return (e.IsDir() || e.Type()&fs.ModeSymlink != 0) && strings.EqualFold(e.Name(), part)
			})
			if other >= 0 {
				name = entries[other].Name()
				if !holdsOnly(filepath.Join(dir, name), moving) {
					parts[i] = name
				}
			}
		}
		dir = filepath.Join(dir, name)
	}
	return strings.Join(parts, "/")
}

// holdsOnly reports whether folder holds file and, apart from the folders that lead to it, nothing else.
func holdsOnly(folder, file string) bool {
	if !strings.HasPrefix(file, folder+string(filepath.Separator)) {
		return false
	}
	return filepath.WalkDir(folder, func(name string, _ fs.DirEntry, err error) error {
		if err == nil && name != folder && name != file && !strings.HasPrefix(file, name+string(filepath.Separator)) {
			return fs.ErrExist
		}
		return err
	}) == nil
}

// nameError is err, or the refusal of a page's name when err says the disk cannot hold it.
func nameError(err error) error {
	if unreachable(err) && !errors.Is(err, fs.ErrNotExist) && !errors.Is(err, syscall.ENOTDIR) {
		return fail.New(fail.Validation, "Page name is too long", "")
	}
	return err
}

// replacePage writes data over the page whose file has expectedHash. A file that holds data already is left untouched.
func (s *Service) replacePage(page string, data []byte, expectedHash string) (api.WikiContent, error) {
	current, err := s.WikiPage(page)
	if err != nil {
		if fail.As(err).Kind == fail.NotFound {
			err = fail.New(fail.Conflict, "Page no longer exists: "+page, "send no hash to write a new one")
		}
		return api.WikiContent{}, err
	}
	// A hash that differs is left to store.Write, which refuses it.
	if current.Hash == expectedHash {
		// An editor shows other bytes as replacement characters, so writing its text back would lose them.
		if !utf8.ValidString(current.Content) {
			return api.WikiContent{}, fail.New(fail.Validation, "Page is not valid UTF-8, so it cannot be edited here", "")
		}
		if current.Content == string(data) {
			// A written page has no list of links, changed or not.
			current.Links = nil
			return current, nil
		}
	}
	file, _, err := s.wikiFile(page)
	if err != nil {
		return api.WikiContent{}, err
	}
	if _, err := store.Write(file, data, expectedHash); err != nil {
		return api.WikiContent{}, err
	}
	return s.readPage(page)
}

// DeletePage removes a page's file. A page that is a symlink loses the link, and the file it points to is kept.
func (s *Service) DeletePage(page string) error {
	return s.mutate(func() error {
		if err := s.CheckDeletePage(page); err != nil {
			return err
		}
		root, err := s.wikiRoot()
		if err != nil {
			return err
		}
		return os.Remove(filepath.Join(root, filepath.FromSlash(page)+".md"))
	})
}

// CheckDeletePage reports why a page cannot be deleted, so that nobody is asked to confirm a deletion that would be
// refused.
func (s *Service) CheckDeletePage(page string) error {
	if reserved(page) {
		return fail.New(fail.Validation, "Home, sidebar and footer cannot be deleted", "")
	}
	_, err := s.WikiPage(page)
	return err
}

// reserved reports whether page is the wiki's home page, sidebar or footer.
func reserved(page string) bool { return page == "home" || page == "sidebar" || page == "footer" }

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
	// A wiki made elsewhere may spell its home page Home.md, so another spelling of a reserved name is that page while no
	// file has the lower-case one.
	for i, page := range out {
		if lower := strings.ToLower(page); reserved(lower) && !slices.Contains(out, lower) {
			out[i] = lower
		}
	}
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
			Reserved: reserved(page),
		},
		Hash:    store.HashBytes(data),
		Content: string(data),
	}, nil
}

// wikiFile is the one place a page path becomes a file to read. It refuses a path that is not a plain path inside the
// wiki, and a symlink that leaves the wiki or reaches a dotted file or folder. Its error is fs.ErrNotExist when there
// is no regular file for the page.
func (s *Service) wikiFile(page string) (string, fs.FileInfo, error) {
	local, err := localPage(page)
	if err != nil {
		return "", nil, err
	}
	wiki, err := s.wikiRoot()
	if err != nil {
		return "", nil, err
	}
	file, info, err := resolve(filepath.Join(wiki, local+".md"))
	if errors.Is(err, fs.ErrNotExist) && reserved(page) {
		file, info, err = resolve(filepath.Join(wiki, otherSpelling(wiki, local+".md")))
	}
	if err != nil {
		return "", nil, err
	}
	// A file outside the wiki has a relative path that starts with .., which is dotted too.
	if rel, err := filepath.Rel(wiki, file); err != nil || dotted(filepath.ToSlash(rel)) {
		return "", nil, refusedPage()
	}
	// A pipe would block the read, so only a regular file is a page.
	if !info.Mode().IsRegular() {
		return "", nil, fs.ErrNotExist
	}
	return file, info, nil
}

// otherSpelling is the first name in dir that differs from name only in letter case, or name when there is none. A disk
// that tells case apart needs it to find the Home.md that pagePaths lists as home.
func otherSpelling(dir, name string) string {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return name
	}
	if i := slices.IndexFunc(entries, func(e fs.DirEntry) bool { return e.Name() != name && strings.EqualFold(e.Name(), name) }); i >= 0 {
		return entries[i].Name()
	}
	return name
}

// localPage is page as a file path under the wiki, without .md. It refuses one that is not a plain path or has a dotted
// part.
func localPage(page string) (string, error) {
	local, err := filepath.Localize(page)
	if err != nil || strings.Contains(page, `\`) || dotted(page) {
		return "", refusedPage()
	}
	return local, nil
}

// refusedPage is the refusal of a page path that leads where no page can be.
func refusedPage() error {
	return fail.New(fail.Validation, "Page path is not allowed", "name a page as diskette wiki list prints it")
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
