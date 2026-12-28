package domain

import (
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/lock"
	"github.com/lioneil/diskette/internal/store"
)

// Reindex empties the index and rebuilds it from the ticket files under the lock, and returns how many tickets it
// indexed. What the rebuild skips is reported through Warn. It does not go through mutate, so a sprint file that
// cannot be read does not stop the rebuild.
func (s *Service) Reindex() (int, error) {
	l, err := lock.Acquire(s.cfg.StateDir())
	if err != nil {
		return 0, err
	}
	defer l.Release()
	// A hand edit is told by the values the index holds, so it is noted before they are emptied.
	if _, err := s.ix.Refresh(); err != nil {
		return 0, err
	}
	if err := s.ix.Reset(); err != nil {
		return 0, err
	}
	ch, err := s.ix.Refresh()
	if err != nil {
		return 0, err
	}
	for _, w := range ch.Warnings {
		s.Warn(w)
	}
	// While git is writing, a ticket can be on disk before its history is, so the pending tickets wait.
	if !store.GitWriting(s.cfg.Dir) {
		if _, err := s.record(actor{}, nil); err != nil {
			s.Warn(fail.As(err).Message)
		}
	}
	return len(ch.Added), nil
}
