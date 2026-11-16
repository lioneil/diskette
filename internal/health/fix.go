package health

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
)

// Fix repairs the split, sequence, duplicate, epic, link, priority and order problems that have one right answer, kind by
// kind in that order, scanning afresh before each kind, and returns each repair as a fixed problem. The sequence is raised
// before a duplicate is renumbered so the new code is above every code in use. An epic is taken out of the sprint its
// ticket file names, and its entries are deleted from a sprint file that lists it. renumber gives the ticket file at path
// the next code and returns that code.
func Fix(cfg *config.Config, renumber func(path string) (string, error)) ([]api.Problem, error) {
	var fixed []api.Problem
	for _, kind := range []string{"split", "sequence", "duplicate", "epic", "link", "priority", "order"} {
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
			case "epic":
				if filepath.Dir(f.abs[0]) == filepath.Join(cfg.TicketsDir(), "sprints") {
					message, err = dropEpicEntries(f.abs[0], f.Code)
				} else {
					message, err = takeEpicOut(f.abs[0])
				}
			case "link":
				message, err = relink(cfg, f.abs[0], f.target)
			case "priority":
				message, err = renamePriority(f.abs[0])
			case "order":
				message, err = rerank(cfg)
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

// takeEpicOut removes the sprint field from an epic's ticket file. Every other field and the updated stamp stay as they
// were, since the repair is no one's edit. It changes nothing and returns "" when the file names no sprint.
func takeEpicOut(path string) (string, error) {
	d, err := store.Read(path)
	if err != nil {
		return "", err
	}
	sprint := d.Get("sprint")
	if sprint == "" {
		return "", nil
	}
	d.Delete("sprint")
	data, err := d.Bytes()
	if err != nil {
		return "", err
	}
	if _, err := store.Write(path, data, d.Hash); err != nil {
		return "", err
	}
	return "took this epic out of " + sprint, nil
}

// dropEpicEntries deletes the entries that name code from every list of a sprint file, and keeps the other entries, the
// other fields, the body and the updated stamp. It changes nothing and returns "" when no list names code.
func dropEpicEntries(path, code string) (string, error) {
	d, err := store.Read(path)
	if err != nil {
		return "", err
	}
	changed := false
	for _, list := range sprintLists {
		entries := d.GetEntries(list)
		kept := entries[:0:0]
		for _, e := range entries {
			if e.Code != code {
				kept = append(kept, e)
			}
		}
		if len(kept) != len(entries) {
			d.SetEntries(list, kept)
			changed = true
		}
	}
	if !changed {
		return "", nil
	}
	data, err := d.Bytes()
	if err != nil {
		return "", err
	}
	if _, err := store.Write(path, data, d.Hash); err != nil {
		return "", err
	}
	sprint, _ := store.SprintCode(filepath.Base(path))
	return "deleted this epic's entries from " + sprint, nil
}

// migrating is a ticket as the rank repair reads it: where it is and the rank and order it holds.
type migrating struct {
	code, column, sprint string
	rank, order          *int
}

// migratingSprint is a sprint as the rank repair reads it.
type migratingSprint struct {
	code, state string
}

// rankGap is the gap between the ranks the repair numbers, the same as the step Diskette uses when it places a ticket
// (rankStep in the domain package).
const rankGap = 1024

// migrationOrder returns every ticket code in the one order the migration numbers: the active sprints by code, the
// planned sprints by code, the Backlog, the closed sprints newest first, then the tickets in none of those. Inside a
// group the tickets with a rank come first, by rank then code, and the others follow by workflow column, old order and
// code. The last group has no rank to go by, so it orders every ticket the second way.
func migrationOrder(tickets []migrating, sprints []migratingSprint, cfg *config.Config) []string {
	var active, planned, closed []string
	known := map[string]bool{}
	for _, sp := range sprints {
		known[sp.code] = true
		switch sp.state {
		case "active":
			active = append(active, sp.code)
		case "closed":
			closed = append(closed, sp.code)
		default:
			planned = append(planned, sp.code)
		}
	}
	byCode := func(codes []string) {
		sort.Slice(codes, func(i, j int) bool { return store.CodeLess(codes[i], codes[j]) })
	}
	byCode(active)
	byCode(planned)
	byCode(closed)
	slices.Reverse(closed)

	member := func(in func(migrating) bool) []migrating {
		var out []migrating
		for _, t := range tickets {
			if in(t) {
				out = append(out, t)
			}
		}
		return out
	}
	var groups [][]migrating
	inSprint := func(code string) []migrating { return member(func(t migrating) bool { return t.sprint == code }) }
	for _, code := range append(append([]string{}, active...), planned...) {
		groups = append(groups, inSprint(code))
	}
	backlog := func(t migrating) bool { return t.sprint == "" && !cfg.IsResolved(t.column) }
	groups = append(groups, member(backlog))
	for _, code := range closed {
		groups = append(groups, inSprint(code))
	}
	rest := member(func(t migrating) bool { return !backlog(t) && !known[t.sprint] })

	unranked := func(a, b migrating) bool {
		if ca, cb := cfg.ColumnIndex(a.column), cfg.ColumnIndex(b.column); ca != cb {
			return ca < cb
		}
		if (a.order == nil) != (b.order == nil) {
			return a.order != nil
		}
		if a.order != nil && b.order != nil && *a.order != *b.order {
			return *a.order < *b.order
		}
		return store.CodeLess(a.code, b.code)
	}
	var out []string
	for _, g := range groups {
		sort.SliceStable(g, func(i, j int) bool {
			a, b := g[i], g[j]
			switch {
			case a.rank != nil && b.rank != nil:
				if *a.rank != *b.rank {
					return *a.rank < *b.rank
				}
				return store.CodeLess(a.code, b.code)
			case a.rank != nil || b.rank != nil:
				return a.rank != nil
			}
			return unranked(a, b)
		})
		for _, t := range g {
			out = append(out, t.code)
		}
	}
	sort.SliceStable(rest, func(i, j int) bool { return unranked(rest[i], rest[j]) })
	for _, t := range rest {
		out = append(out, t.code)
	}
	return out
}

// separateTies returns the new rank of each ticket that has to change so that no two ranked tickets share a rank, and
// the order of the ranked tickets (by rank, then code) stays as it is. The first ticket of a run that shares a rank
// keeps it, and the others spread evenly up to the next rank. When a run has no room before the next rank, every ranked
// ticket is numbered afresh in its current order. Tickets with no rank are left out.
func separateTies(rows []migrating) map[string]int {
	var ranked []migrating
	for _, r := range rows {
		if r.rank != nil {
			ranked = append(ranked, r)
		}
	}
	sort.Slice(ranked, func(i, j int) bool {
		if *ranked[i].rank != *ranked[j].rank {
			return *ranked[i].rank < *ranked[j].rank
		}
		return store.CodeLess(ranked[i].code, ranked[j].code)
	})
	out := map[string]int{}
	for i := 0; i < len(ranked); {
		r, k := *ranked[i].rank, 1
		for i+k < len(ranked) && *ranked[i+k].rank == r {
			k++
		}
		for j := 1; j < k; j++ {
			if i+k == len(ranked) {
				out[ranked[i+j].code] = r + j*rankGap
				continue
			}
			next := *ranked[i+k].rank
			if next-r < k {
				return renumbered(ranked)
			}
			out[ranked[i+j].code] = r + j*(next-r)/k
		}
		i += k
	}
	return out
}

// renumbered numbers the rows in the order given at rankGap steps, and returns the ones whose rank changes.
func renumbered(rows []migrating) map[string]int {
	out := map[string]int{}
	for i, r := range rows {
		if n := rankGap * (i + 1); *r.rank != n {
			out[r.code] = n
		}
	}
	return out
}

// Rerank runs the order repair for a caller that already holds the project lock, as the importer does after it writes
// tickets that still carry order:. It returns "" when nothing changed.
func Rerank(cfg *config.Config) (string, error) { return rerank(cfg) }

// rerank brings the ticket files to one global rank order. A repository that still holds order: is migrated: every
// ticket is numbered in the order of migrationOrder and loses order:. Otherwise only tickets that share a rank change.
// The files are written as they were read, with no updated stamp, since the repair is no one's edit. It returns ""
// when nothing changed.
func rerank(cfg *config.Config) (string, error) {
	files, err := store.TicketFiles(cfg.TicketsDir(), cfg.Workflow.Columns)
	if err != nil {
		return "", err
	}
	perCode := map[string]int{}
	for _, path := range files {
		perCode[filepath.Base(filepath.Dir(path))]++
	}
	docs, paths := map[string]*store.Doc{}, map[string]string{}
	var rows []migrating
	held := 0
	for _, path := range files {
		code := filepath.Base(filepath.Dir(path))
		if perCode[code] > 1 {
			continue
		}
		d, err := store.Read(path)
		if err == nil {
			_, err = d.Bytes()
		}
		if err != nil {
			continue
		}
		docs[code], paths[code] = d, path
		rows = append(rows, migrating{code: code, column: filepath.Base(filepath.Dir(filepath.Dir(path))), sprint: d.Get("sprint"), rank: d.GetInt("rank"), order: d.GetInt("order")})
		if d.GetInt("order") != nil {
			held++
		}
	}
	numbers := map[string]int{}
	if held > 0 {
		sprints, err := migratingSprints(cfg)
		if err != nil {
			return "", err
		}
		for i, code := range migrationOrder(rows, sprints, cfg) {
			numbers[code] = rankGap * (i + 1)
		}
	} else {
		numbers = separateTies(rows)
	}
	changed, removed := 0, 0
	for _, row := range rows {
		n, numbered := numbers[row.code]
		renumber := numbered && (row.rank == nil || *row.rank != n)
		if !renumber && row.order == nil {
			continue
		}
		d := docs[row.code]
		if renumber {
			d.SetInt("rank", n)
			changed++
		}
		if row.order != nil {
			d.Delete("order")
			removed++
		}
		data, err := d.Bytes()
		if err != nil {
			return "", err
		}
		if _, err := store.Write(paths[row.code], data, d.Hash); err != nil {
			return "", err
		}
	}
	if changed == 0 && removed == 0 {
		return "", nil
	}
	var parts []string
	if changed > 0 {
		parts = append(parts, "re-ranked "+counted(changed, "ticket"))
	}
	if removed > 0 {
		parts = append(parts, "removed order from "+counted(removed, "file"))
	}
	return strings.Join(parts, " and "), nil
}

// counted writes a count with its noun, in the singular for 1.
func counted(n int, noun string) string {
	if n == 1 {
		return "1 " + noun
	}
	return strconv.Itoa(n) + " " + noun + "s"
}

// migratingSprints reads the code and state of every sprint file that parses.
func migratingSprints(cfg *config.Config) ([]migratingSprint, error) {
	dir := filepath.Join(cfg.TicketsDir(), "sprints")
	entries, err := os.ReadDir(dir)
	if errors.Is(err, os.ErrNotExist) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var out []migratingSprint
	for _, e := range entries {
		code, ok := store.SprintCode(e.Name())
		if !ok || e.IsDir() {
			continue
		}
		if d, err := store.Read(filepath.Join(dir, e.Name())); err == nil {
			out = append(out, migratingSprint{code: code, state: d.Get("state")})
		}
	}
	return out, nil
}
