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
