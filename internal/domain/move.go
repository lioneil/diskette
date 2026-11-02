package domain

import (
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
			if orderChanged, others, err = s.planOrder(t, column, *pos); err != nil {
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
		if cross {
			if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
				return err
			}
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
			s.rewriteLinks(mdlink.Moves{filepath.Dir(t.Path): target})
		}
		return nil
	})
	if err != nil {
		return api.Ticket{}, err
	}
	return s.Get(code)
}

// pendingWrite is a file rendered ahead of time, with the hash it must still match when written.
type pendingWrite struct {
	path string
	data []byte
	hash string
}

// prepareRelocate edits the ticket's doc for its move into column and returns the folder it will move to.
// It stamps resolved when the ticket enters a resolved column and clears it when it leaves one. The old
// lane position is dropped, since order only means something within a column. Nothing is renamed or written.
func (s *Service) prepareRelocate(t *store.Ticket, column string) (string, error) {
	target := filepath.Join(s.cfg.TicketsDir(), column, t.Code)
	if _, err := os.Stat(target); err == nil {
		return "", fail.New(fail.Validation, t.Code+" already has a folder in "+column, "")
	}
	d := t.Doc
	switch from, to := s.cfg.IsResolved(t.Column), s.cfg.IsResolved(column); {
	case !from && to:
		d.SetTime("resolved", s.stamp())
	case from && !to:
		d.Delete("resolved")
	}
	d.Delete("order")
	d.SetTime("updated", s.stamp())
	return target, nil
}

// planOrder works out where t sits at pos in column's lane after the move and numbers the lane 1 to n.
// It sets order on t's doc when t's number changes, and returns the other tickets whose number changes,
// already rendered. Nothing is written.
func (s *Service) planOrder(t *store.Ticket, column string, pos int) (bool, []pendingWrite, error) {
	lane, err := s.ix.List(index.Query{Columns: []string{column}, All: true})
	if err != nil {
		return false, nil, err
	}
	orders := map[string]*int{}
	codes := []string{}
	for _, l := range lane {
		orders[l.Code] = l.Order
		if l.Code != t.Code {
			codes = append(codes, l.Code)
		}
	}
	codes = slices.Insert(codes, min(max(pos, 0), len(codes)), t.Code)
	selfChanged := false
	var others []pendingWrite
	for i, c := range codes {
		want := i + 1
		if c == t.Code {
			if o := orders[c]; o == nil || *o != want {
				t.Doc.SetInt("order", want)
				selfChanged = true
			}
			continue
		}
		if o := orders[c]; o != nil && *o == want {
			continue
		}
		n, err := s.load(c)
		if err != nil {
			return false, nil, err
		}
		n.Doc.SetInt("order", want)
		data, err := n.Doc.Bytes()
		if err != nil {
			return false, nil, err
		}
		others = append(others, pendingWrite{n.Path, data, n.Doc.Hash})
	}
	return selfChanged, others, nil
}

// rankStep is the gap between the ranks Diskette assigns, so a ticket dropped between two others usually fits without
// renumbering them.
const rankStep = 1024

// rankRow is a member of a group with the rank its file holds, nil when it holds none.
type rankRow struct {
	code string
	rank *int
}

// planRanks places code at the 0-based position pos among the group's other members and returns the new rank of every
// ticket whose rank changes, code included. rows are the group's members in planning order and may include code. A
// position past either end is clamped. The result is empty when code already has that place.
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
		last := i
		for j := i + 1; j < len(ordered); j++ {
			if ranked[j] {
				last = j
			}
		}
		for j := 0; j <= last; j++ {
			ranks[j] = (j + 1) * rankStep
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
// the hidden columns.
func (s *Service) groupRows(sprint string) ([]rankRow, error) {
	list, err := s.ix.List(index.Query{Sprints: []string{sprint}})
	if err != nil {
		return nil, err
	}
	var rows []rankRow
	for _, l := range list {
		if sprint == "" && s.cfg.IsResolved(l.Column) {
			continue
		}
		rows = append(rows, rankRow{l.Code, l.Rank})
	}
	return rows, nil
}

// planRank works out where t sits at pos in the group of sprint (the Backlog when sprint is empty) and numbers the
// tickets that need a new rank. It sets rank on t's doc when t's number changes and returns the other tickets whose
// number changes, already rendered. Nothing is written.
func (s *Service) planRank(t *store.Ticket, sprint string, pos int) (bool, []pendingWrite, error) {
	rows, err := s.groupRows(sprint)
	if err != nil {
		return false, nil, err
	}
	changed := planRanks(rows, t.Code, pos)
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

// Archive moves a ticket to the archived column.
func (s *Service) Archive(code string) (api.Ticket, error) { return s.Move(code, "archived", nil) }

// Remove deletes a ticket's folder.
func (s *Service) Remove(code string) error {
	return s.mutate(func() error {
		t, err := s.Get(code)
		if err != nil {
			return err
		}
		return os.RemoveAll(filepath.Dir(filepath.Join(s.cfg.Dir, filepath.FromSlash(t.Path))))
	})
}
