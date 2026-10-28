package domain

import (
	"os"
	"path/filepath"
	"slices"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/store"
)

// Move puts a ticket in column and, when pos is set, at that 0-based position in the column's lane.
func (s *Service) Move(code, column string, pos *int) (api.Ticket, error) {
	err := s.mutate(func() error {
		if err := s.checkColumn(column); err != nil {
			return err
		}
		t, err := s.load(code)
		if err != nil {
			return err
		}
		if t.Column != column {
			if err := s.relocate(t, column); err != nil {
				return err
			}
		}
		if pos == nil {
			return nil
		}
		if _, err := s.ix.Refresh(); err != nil {
			return err
		}
		return s.reorder(code, column, *pos)
	})
	if err != nil {
		return api.Ticket{}, err
	}
	return s.Get(code)
}

// relocate renames the ticket folder into column, stamping resolved when it enters a resolved column
// and clearing it when it leaves one. The old lane position is dropped, since order only means something within a column.
func (s *Service) relocate(t *store.Ticket, column string) error {
	target := filepath.Join(s.cfg.TicketsDir(), column, t.Code)
	if _, err := os.Stat(target); err == nil {
		return fail.New(fail.Validation, t.Code+" already has a folder in "+column, "")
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
	// Render before renaming, so a file that refuses to be rewritten is not left in the new column unchanged.
	data, err := d.Bytes()
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
		return err
	}
	if err := store.Rename(filepath.Dir(t.Path), target); err != nil {
		return err
	}
	_, err = store.Write(filepath.Join(target, filepath.Base(t.Path)), data, d.Hash)
	return err
}

// reorder places code at pos in column's lane and rewrites order as 1 to n where it changed.
func (s *Service) reorder(code, column string, pos int) error {
	lane, err := s.ix.List(index.Query{Columns: []string{column}, All: true})
	if err != nil {
		return err
	}
	orders := map[string]*int{}
	codes := []string{}
	for _, t := range lane {
		orders[t.Code] = t.Order
		if t.Code != code {
			codes = append(codes, t.Code)
		}
	}
	codes = slices.Insert(codes, min(max(pos, 0), len(codes)), code)
	for i, c := range codes {
		want := i + 1
		if o := orders[c]; o != nil && *o == want {
			continue
		}
		t, err := s.load(c)
		if err != nil {
			return err
		}
		t.Doc.SetInt("order", want)
		data, err := t.Doc.Bytes()
		if err != nil {
			return err
		}
		if _, err := store.Write(t.Path, data, t.Doc.Hash); err != nil {
			return err
		}
	}
	return nil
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
