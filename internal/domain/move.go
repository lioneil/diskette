package domain

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"slices"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
)

// Move puts a ticket in column and, when pos is set, at that 0-based position in the column's lane.
// Every file the move will write is rendered first, so a file that refuses to be rewritten fails the
// move before anything is renamed or written.
func (s *Service) Move(code, column string, pos *int) (api.Ticket, error) {
	err := s.mutate(func() error {
		if err := s.checkColumn(column); err != nil {
			return err
		}
		if err := s.follows(code, column); err != nil {
			return err
		}
		return s.move(code, column, pos)
	})
	if err != nil {
		return api.Ticket{}, err
	}
	return s.Get(code)
}

// follows refuses to put an epic in a column its tickets do not give. It lets through a ticket that is not an epic,
// a move into the epic's own column, and a move out of or into a hidden column.
func (s *Service) follows(code, column string) error {
	t, err := s.Get(code)
	if err != nil {
		return err
	}
	if t.Type != "epic" || t.Column == column || s.cfg.IsHidden(t.Column) || s.cfg.IsHidden(column) {
		return nil
	}
	list, err := s.ix.List(index.Query{All: true})
	if err != nil {
		return err
	}
	if target, ok := epicColumn(s.cfg, childColumns(s.cfg, list, code)); ok && target != column {
		return fail.New(fail.Validation, code+" follows its tickets", "move its tickets instead")
	}
	return nil
}

// move is the body of Move, run inside mutate.
func (s *Service) move(code, column string, pos *int) error {
	if err := s.checkColumn(column); err != nil {
		return err
	}
	t, err := s.load(code)
	if err != nil {
		return err
	}
	cross := t.Column != column
	target := ""
	if cross {
		if target, err = s.prepareRelocate(t, column); err != nil {
			return err
		}
	}
	var others []pendingWrite
	orderChanged := false
	if pos != nil {
		if _, err := s.ix.Refresh(); err != nil {
			return err
		}
		lane, err := s.laneCodes(column)
		if err != nil {
			return err
		}
		if orderChanged, others, err = s.planPlace(t, lane, *pos); err != nil {
			return err
		}
	}
	var moved []byte
	if cross || orderChanged {
		if moved, err = t.Doc.Bytes(); err != nil {
			return err
		}
	}

	path := t.Path
	moves := mdlink.Moves{}
	if cross {
		if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
			return err
		}
		absorbed, err := absorb(target, filepath.Dir(t.Path))
		if err != nil {
			return err
		}
		// An absorbed file ends where it started, so its links are not read as links from the ticket's old folder.
		for _, file := range absorbed {
			moves[file] = file
		}
		moves[filepath.Dir(t.Path)] = target
		if err := store.Rename(filepath.Dir(t.Path), target); err != nil {
			return err
		}
		path = filepath.Join(target, filepath.Base(t.Path))
	}
	if moved != nil {
		if _, err := store.Write(path, moved, t.Doc.Hash); err != nil {
			return err
		}
	}
	for _, w := range others {
		if _, err := store.Write(w.path, w.data, w.hash); err != nil {
			return err
		}
	}
	if cross {
		s.rewriteLinks(moves)
	}
	return nil
}

// pendingWrite is a file rendered ahead of time, with the hash it must still match when written.
type pendingWrite struct {
	path string
	data []byte
	hash string
}

// prepareRelocate edits the ticket's doc for its move into column and returns the folder it will move to.
// It stamps resolved when the ticket enters a resolved column and clears it when it leaves one. The rank stays, so the
// ticket keeps its place in the order. Nothing is renamed or written.
func (s *Service) prepareRelocate(t *store.Ticket, column string) (string, error) {
	target := filepath.Join(s.cfg.TicketsDir(), column, t.Code)
	if _, err := os.Stat(target); err == nil {
		if err := s.checkLeftover(t, target); err != nil {
			return "", err
		}
	}
	d := t.Doc
	switch from, to := s.cfg.IsResolved(t.Column), s.cfg.IsResolved(column); {
	case !from && to:
		d.SetTime("resolved", s.stamp())
	case from && !to:
		d.Delete("resolved")
	}
	d.SetTime("updated", s.stamp())
	return target, nil
}

// checkLeftover refuses a move to target, a folder that exists, unless it holds only files git ignores, left there by
// a branch switch, none of which has the path of a file in the ticket's own folder.
func (s *Service) checkLeftover(t *store.Ticket, target string) error {
	column := filepath.Base(filepath.Dir(target))
	if store.HoldsTicket(target) || !store.OnlyIgnored(s.cfg.Dir, target) {
		return fail.New(fail.Validation, t.Code+" already has a folder in "+column, "run diskette doctor --fix")
	}
	own := filepath.Dir(t.Path)
	return eachFile(target, func(rel string) error {
		if _, err := os.Lstat(filepath.Join(own, rel)); !errors.Is(err, fs.ErrNotExist) {
			return fail.New(fail.Validation, fmt.Sprintf("%s has %s in both %s and %s", t.Code, filepath.ToSlash(rel), t.Column, column), "rename or delete one of the two files, then move the ticket again")
		}
		return nil
	})
}

// absorb moves the files of target into the ticket's own folder and deletes the emptied target, so the ticket's folder
// can take its place. It returns the paths the files had in target. A target that does not exist is no error, and one
// that gains a file meanwhile is kept and fails the move.
func absorb(target, own string) ([]string, error) {
	if _, err := os.Stat(target); errors.Is(err, fs.ErrNotExist) {
		return nil, nil
	}
	var absorbed []string
	err := eachFile(target, func(rel string) error {
		dest := filepath.Join(own, rel)
		if err := os.MkdirAll(filepath.Dir(dest), 0o755); err != nil {
			return err
		}
		absorbed = append(absorbed, filepath.Join(target, rel))
		return store.Rename(filepath.Join(target, rel), dest)
	})
	if err != nil {
		return nil, err
	}
	var folders []string
	err = filepath.WalkDir(target, func(path string, d fs.DirEntry, err error) error {
		if err == nil && d.IsDir() {
			folders = append(folders, path)
		}
		return err
	})
	if err != nil {
		return nil, err
	}
	for _, folder := range slices.Backward(folders) {
		if err := os.Remove(folder); err != nil {
			return nil, err
		}
	}
	return absorbed, nil
}

// eachFile calls do with the path of every file below folder, relative to it, and stops at the first error.
func eachFile(folder string, do func(rel string) error) error {
	return filepath.WalkDir(folder, func(path string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		rel, err := filepath.Rel(folder, path)
		if err != nil {
			return err
		}
		return do(rel)
	})
}

// rankStep is the gap between the ranks Diskette assigns, so a ticket dropped between two others usually fits without
// renumbering them.
const rankStep = 1024

// respaceSpacing is the smallest spacing between ranks that a respaced window may have.
const respaceSpacing = 64

// rankRow is a member of a group with the rank its file holds, nil when it holds none.
type rankRow struct {
	code string
	rank *int
}

// planRanks places code at the 0-based position pos among the group's other members and returns the new rank of every
// ticket whose rank changes, code included. rows are the group's members in planning order and may include code. A
// position past either end is clamped. The result is empty when code already has that place. When no whole number fits
// between the neighbours, a local window of rows around the spot is renumbered, the smallest one that leaves each row
// respaceSpacing from the next.
func planRanks(rows []rankRow, code string, pos int) map[string]int {
	cur := slices.IndexFunc(rows, func(r rankRow) bool { return r.code == code })
	others := make([]rankRow, 0, len(rows))
	for _, r := range rows {
		if r.code != code {
			others = append(others, r)
		}
	}
	i := min(max(pos, 0), len(others))
	if cur == i {
		return map[string]int{}
	}
	moving := rankRow{code: code}
	if cur >= 0 {
		moving = rows[cur]
	}
	ordered := slices.Insert(slices.Clone(others), i, moving)
	ranks := make([]int, len(ordered))
	ranked := make([]bool, len(ordered))
	for j, r := range ordered {
		if r.rank != nil {
			ranks[j], ranked[j] = *r.rank, true
		}
	}
	// Ranked rows come before unranked ones, so every row above the ticket needs a rank.
	for j := range i {
		if !ranked[j] {
			ranks[j], ranked[j] = rankStep, true
			if j > 0 {
				ranks[j] = ranks[j-1] + rankStep
			}
		}
	}
	above := 0
	if i > 0 {
		above = ranks[i-1]
	}
	switch {
	case i+1 >= len(ordered) || !ranked[i+1]:
		ranks[i] = above + rankStep
	case ranks[i+1]-above >= 2:
		ranks[i] = above + (ranks[i+1]-above)/2
	default:
		// A window [lo, hi] of ordered rows is renumbered. lo and hi start at i and widen one row per side until the span
		// between the window's outer neighbours holds the window at respaceSpacing or more per row. A side with no ranked
		// neighbour is open.
		lo, hi := i, i
		for {
			left := 0 // the rank just below the window, 0 when nothing is above it
			if lo > 0 {
				left = ranks[lo-1]
			}
			n := hi - lo + 1
			if hi+1 >= len(ordered) || !ranked[hi+1] { // an open side always fits, at rankStep per row
				for k := lo; k <= hi; k++ {
					ranks[k] = left + (k-lo+1)*rankStep
				}
				break
			}
			right := ranks[hi+1]
			if right-left >= (n+1)*respaceSpacing {
				for k := lo; k <= hi; k++ {
					ranks[k] = left + (k-lo+1)*(right-left)/(n+1)
				}
				break
			}
			if lo > 0 {
				lo--
			}
			hi++ // hi+1 is a ranked row here
		}
		for k := lo; k <= hi; k++ {
			ranked[k] = true
		}
	}
	ranked[i] = true
	changed := map[string]int{}
	for j, r := range ordered {
		if ranked[j] && (r.rank == nil || *r.rank != ranks[j]) {
			changed[r.code] = ranks[j]
		}
	}
	return changed
}

// groupRows lists the members of a group in planning order. sprint is a sprint's code, or the empty string for the
// Backlog, whose members are the tickets with no sprint that are not in a resolved column. A sprint's members leave out
// the hidden columns. Epics are in no group.
func (s *Service) groupRows(sprint string) ([]rankRow, error) {
	list, err := s.ix.List(index.Query{Sprints: []string{sprint}})
	if err != nil {
		return nil, err
	}
	var rows []rankRow
	for _, l := range list {
		if l.Type == "epic" {
			continue
		}
		if sprint == "" && s.cfg.IsResolved(l.Column) {
			continue
		}
		rows = append(rows, rankRow{l.Code, l.Rank})
	}
	return rows, nil
}

// insertAt works out where code goes in the whole order so that it has the place pos in view. rows are every ticket in
// order and may include code, and view is the view's codes in order and may include code. It returns the 0-based place
// in the order without code, and same is true when code already has the place pos in view: either it is in view at pos,
// or exactly pos members of the view come before it in rows.
func insertAt(rows []rankRow, view []string, code string, pos int) (int, bool) {
	others := make([]string, 0, len(rows))
	for _, r := range rows {
		if r.code != code {
			others = append(others, r.code)
		}
	}
	inView := slices.DeleteFunc(slices.Clone(view), func(c string) bool { return c == code })
	p := min(max(pos, 0), len(inView))
	if slices.Index(view, code) == p {
		return 0, true
	}
	if cur := slices.IndexFunc(rows, func(r rankRow) bool { return r.code == code }); cur >= 0 {
		before := 0
		for _, r := range rows[:cur] {
			if slices.Contains(inView, r.code) {
				before++
			}
		}
		if before == p {
			return 0, true
		}
	}
	switch {
	case p < len(inView): // right before the view member now at p
		return max(slices.Index(others, inView[p]), 0), false
	case len(inView) > 0: // right after the view's last member
		return slices.Index(others, inView[len(inView)-1]) + 1, false
	}
	return len(others), false
}

// planPlace places t at the 0-based position pos in view, a list of codes taken from the whole order, and numbers the
// tickets that need a new rank. It sets rank on t's doc when t's number changes and returns whether it did, plus the
// other tickets whose number changes, already rendered. Nothing is written.
func (s *Service) planPlace(t *store.Ticket, view []string, pos int) (bool, []pendingWrite, error) {
	list, err := s.ix.List(index.Query{All: true})
	if err != nil {
		return false, nil, err
	}
	rows := make([]rankRow, len(list))
	for i, l := range list {
		rows[i] = rankRow{l.Code, l.Rank}
	}
	at, same := insertAt(rows, view, t.Code, pos)
	if same {
		return false, nil, nil
	}
	changed := planRanks(rows, t.Code, at)
	selfChanged := false
	if n, ok := changed[t.Code]; ok {
		t.Doc.SetInt("rank", n)
		selfChanged = true
	}
	var others []pendingWrite
	for _, r := range rows {
		n, ok := changed[r.code]
		if !ok || r.code == t.Code {
			continue
		}
		o, err := s.load(r.code)
		if err != nil {
			return false, nil, err
		}
		o.Doc.SetInt("rank", n)
		data, err := o.Doc.Bytes()
		if err != nil {
			return false, nil, err
		}
		others = append(others, pendingWrite{o.Path, data, o.Doc.Hash})
	}
	return selfChanged, others, nil
}

// laneCodes lists the codes of a column's lane in order.
func (s *Service) laneCodes(column string) ([]string, error) {
	list, err := s.ix.List(index.Query{Columns: []string{column}, All: true})
	if err != nil {
		return nil, err
	}
	codes := make([]string, len(list))
	for i, l := range list {
		codes[i] = l.Code
	}
	return codes, nil
}

// groupCodes lists the codes of a group in order.
func (s *Service) groupCodes(sprint string) ([]string, error) {
	rows, err := s.groupRows(sprint)
	if err != nil {
		return nil, err
	}
	codes := make([]string, len(rows))
	for i, r := range rows {
		codes[i] = r.code
	}
	return codes, nil
}

// Archive moves a ticket to the archived column.
func (s *Service) Archive(code string) (api.Ticket, error) { return s.Move(code, "archived", nil) }

// Remove deletes a ticket's folder. It refuses a ticket that any other ticket, archived ones included, names as its parent.
func (s *Service) Remove(code string) error {
	return s.mutate(func() error {
		t, err := s.Get(code)
		if err != nil {
			return err
		}
		all, err := s.ix.List(index.Query{All: true})
		if err != nil {
			return err
		}
		n := 0
		for _, other := range all {
			if other.Parent == code {
				n++
			}
		}
		if n == 1 {
			return fail.New(fail.Validation, fmt.Sprintf("%s has 1 ticket: move it to another epic first", code), "")
		}
		if n > 1 {
			return fail.New(fail.Validation, fmt.Sprintf("%s has %d tickets: move them to another epic first", code, n), "")
		}
		folder := filepath.Dir(s.abs(t.Path))
		// Checked before anything is removed, so a history that is refused leaves the ticket whole.
		history, err := store.WritableHistory(s.cfg.StateDir(), code)
		if err != nil {
			return err
		}
		files, err := store.CodeFiles(s.cfg.TicketsDir(), s.cfg.Workflow.Columns, code)
		if err != nil {
			return err
		}
		if err := os.RemoveAll(folder); err != nil {
			return err
		}
		// A ticket with the same code in another column shares the history, so it keeps it.
		if slices.ContainsFunc(files, func(f string) bool { return filepath.Dir(f) != folder }) {
			return nil
		}
		return os.RemoveAll(history)
	})
}
