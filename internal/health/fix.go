package health

import (
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
)

// Fix repairs the split, sequence, duplicate, link and priority problems that have one right answer, kind by kind in that order,
// scanning afresh before each kind, and returns each repair as a fixed problem. The sequence is raised before a
// duplicate is renumbered so the new code is above every code in use. renumber gives the ticket file at path the next
// code and returns that code.
func Fix(cfg *config.Config, renumber func(path string) (string, error)) ([]api.Problem, error) {
	var fixed []api.Problem
	for _, kind := range []string{"split", "sequence", "duplicate", "link", "priority"} {
		found, err := scan(cfg)
		if err != nil {
			return fixed, err
		}
		for _, f := range found {
			if f.Kind != kind {
				continue
			}
			message := ""
			switch kind {
			case "split":
				message, err = merge(cfg, f.abs)
			case "duplicate":
				message, err = renumberLater(cfg, f.abs, renumber)
			case "sequence":
				message, err = raise(cfg, f.Code)
			case "link":
				message, err = relink(cfg, f.abs[0], f.target)
			case "priority":
				message, err = renamePriority(f.abs[0])
			}
			if err != nil {
				return fixed, err
			}
			if message != "" {
				f.Fixed, f.Message = true, message
				fixed = append(fixed, f.Problem)
			}
		}
	}
	return fixed, nil
}

func rel(cfg *config.Config, path string) string {
	r, err := filepath.Rel(cfg.Dir, path)
	if err != nil {
		return path
	}
	return filepath.ToSlash(r)
}

func modTime(path string) time.Time {
	info, err := os.Stat(path)
	if err != nil {
		return time.Time{}
	}
	return info.ModTime()
}

// merge folds the copies of a split ticket into the copy that has a ticket file, or into the copy whose ticket file is
// newer when more than one has one, the first in column order when they are as new. Every file of the other copies
// moves across, the newer one winning where both hold a file of the same name, the emptied copies are deleted, and
// links into them and out of the moved files are rewritten.
func merge(cfg *config.Config, folders []string) (string, error) {
	keeper, newest := "", time.Time{}
	for _, folder := range folders {
		code := filepath.Base(folder)
		entries, err := os.ReadDir(folder)
		if err != nil {
			return "", err
		}
		for _, e := range entries {
			if ok, _ := filepath.Match(code+"-ticket-*.md", e.Name()); ok {
				if t := modTime(filepath.Join(folder, e.Name())); keeper == "" || t.After(newest) {
					keeper, newest = folder, t
				}
			}
		}
	}
	// A file that moves is in moves, and is rewritten too since it now sits in another column. A file the keeper's newer
	// copy replaces, and the copy's folder, are only in redirects, so links into them follow the keeper while the keeper's
	// own files are not taken for moved ones.
	moves, redirects, moved := mdlink.Moves{}, mdlink.Moves{}, []string{}
	var losing []string
	for _, folder := range folders {
		if folder == keeper {
			continue
		}
		losing = append(losing, folder)
		redirects[folder] = keeper
		err := filepath.WalkDir(folder, func(p string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() {
				return err
			}
			r, _ := filepath.Rel(folder, p)
			dest := filepath.Join(keeper, r)
			if info, err := os.Stat(dest); err == nil && !info.ModTime().Before(modTime(p)) {
				redirects[p] = dest
				return nil
			}
			moves[p] = dest
			if err := os.MkdirAll(filepath.Dir(dest), 0o755); err != nil {
				return err
			}
			moved = append(moved, dest)
			return store.Rename(p, dest)
		})
		if err != nil {
			return "", err
		}
		if err := os.RemoveAll(folder); err != nil {
			return "", err
		}
	}
	files, err := mdlink.Files(cfg.LinkRoots()...)
	if err != nil {
		return "", err
	}
	sources, err := mdlink.Sources(files, append(moves.From(), losing...))
	if err != nil {
		return "", err
	}
	movedDocs, err := mdlink.Files(moved...)
	if err != nil {
		return "", err
	}
	if _, failed := mdlink.RewriteFiles(append(sources, movedDocs...), moves, redirects); len(failed) > 0 {
		return "", fmt.Errorf("links in %s were not rewritten: %w", rel(cfg, failed[0].Path), failed[0].Err)
	}
	return "merged into " + rel(cfg, keeper), nil
}

// renumberLater keeps the ticket file created first and renumbers the others. Created is the created field, then the
// first git commit, then the modification time, each compared only when both files have it and it differs.
func renumberLater(cfg *config.Config, files []string, renumber func(string) (string, error)) (string, error) {
	type when struct {
		path                string
		created, git, mtime time.Time
	}
	all := make([]when, len(files))
	for i, path := range files {
		all[i] = when{path: path, mtime: modTime(path)}
		if d, err := store.Read(path); err == nil {
			all[i].created, _ = time.Parse(time.RFC3339, d.Get("created"))
		}
		all[i].git, _, _ = store.GitDates(path)
	}
	sort.SliceStable(all, func(i, j int) bool {
		a, b := all[i], all[j]
		for _, pair := range [][2]time.Time{{a.created, b.created}, {a.git, b.git}, {a.mtime, b.mtime}} {
			if !pair[0].IsZero() && !pair[1].IsZero() && !pair[0].Equal(pair[1]) {
				return pair[0].Before(pair[1])
			}
		}
		return false
	})
	var done []string
	for _, w := range all[1:] {
		code, err := renumber(w.path)
		if err != nil {
			return "", err
		}
		done = append(done, "renumbered "+rel(cfg, w.path)+" to "+code)
	}
	return strings.Join(done, "; "), nil
}

// raise sets .diskette/sequence to the number of code.
func raise(cfg *config.Config, code string) (string, error) {
	n, err := strconv.Atoi(code[strings.LastIndex(code, "-")+1:])
	if err != nil {
		return "", err
	}
	if _, err := store.Write(filepath.Join(cfg.StateDir(), "sequence"), []byte(strconv.Itoa(n)+"\n"), ""); err != nil {
		return "", err
	}
	return "raised to " + strconv.Itoa(n), nil
}

// relink points a broken link at the one scanned file with the target's file name or, failing that, the one with the
// same kind and subject under another code. It changes nothing and returns "" when there is no single candidate.
func relink(cfg *config.Config, file, target string) (string, error) {
	files, err := mdlink.Files(cfg.LinkRoots()...)
	if err != nil {
		return "", err
	}
	p, _ := mdlink.Split(target)
	name := filepath.Base(filepath.FromSlash(unescape(p)))
	code, kind, subject, ok := store.SplitDocName(name)
	var named, similar []string
	for _, f := range files {
		c, k, s, isDoc := store.SplitDocName(filepath.Base(f))
		switch {
		case filepath.Base(f) == name:
			named = append(named, f)
		case ok && isDoc && c != code && k == kind && s == subject:
			similar = append(similar, f)
		}
	}
	candidates := named
	if len(named) != 1 {
		candidates = similar
	}
	if len(candidates) != 1 {
		return "", nil
	}
	data, err := os.ReadFile(file)
	if err != nil {
		return "", err
	}
	dir, missing := filepath.Dir(file), filepath.Join(filepath.Dir(file), filepath.FromSlash(p))
	text, changed := mdlink.Rewrite(string(data), dir, dir, func(path string) (string, bool) {
		return candidates[0], path == missing
	})
	if !changed {
		return "", nil
	}
	if _, err := store.Write(file, []byte(text), store.HashBytes(data)); err != nil {
		return "", err
	}
	to, _ := filepath.Rel(dir, candidates[0])
	return target + " now points at " + filepath.ToSlash(to), nil
}

// renamePriority writes the current name over a renamed priority in a ticket file. Every other field, a comment on the
// priority line and the updated stamp stay as they were, since the repair is no one's edit. It changes nothing and
// returns "" when the file no longer holds a renamed name.
func renamePriority(path string) (string, error) {
	d, err := store.Read(path)
	if err != nil {
		return "", err
	}
	old := d.Get("priority")
	now, renamed := store.RenamedPriorities[old]
	if !renamed {
		return "", nil
	}
	d.Set("priority", now)
	data, err := d.Bytes()
	if err != nil {
		return "", err
	}
	if _, err := store.Write(path, data, d.Hash); err != nil {
		return "", err
	}
	return old + " rewritten to " + now, nil
}
