package domain

import (
	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/health"
	"github.com/lioneil/diskette/internal/lock"
)

// Doctor scans the files for problems under the lock. With fix set it first repairs every problem that has one right
// answer, renumbering a duplicate as Renumber does and logging in the active sprint the scope changes that causes, and
// returns those repairs, marked fixed, ahead of the problems left. It does not go through mutate, so a file that fails
// to parse is reported instead of stopping it.
func (s *Service) Doctor(fix bool) ([]api.Problem, error) {
	// Before the lock, since resolving it can run git.
	var by actor
	if fix {
		by = s.acting()
	}
	l, err := lock.Acquire(s.cfg.StateDir())
	if err != nil {
		return nil, err
	}
	defer l.Release()
	var fixed []api.Problem
	if fix {
		if _, err := s.ix.Refresh(); err != nil {
			return nil, err
		}
		stuck, err := s.record(actor{}, nil)
		if err != nil {
			s.warnOnce(fail.As(err).Message)
		}
		fixed, err = health.Fix(s.cfg, func(path string) (string, error) {
			// Doctor is an explicit maintenance command, so reserving on the remote under its lock is accepted.
			r, err := s.renumber(path, nil, &by)
			if r.Ticket.Warning != "" {
				s.Warn(r.Ticket.Warning)
			}
			return r.Ticket.Code, err
		})
		if err != nil {
			// The repairs made before the failure are still the command's changes.
			if unrecorded := s.refreshAndRecord(by, stuck); unrecorded != nil {
				s.warnOnce(fail.As(unrecorded).Message)
			}
			return nil, err
		}
		if _, err := s.ix.Refresh(); err != nil {
			return nil, err
		}
		// A sprint file that cannot be read is reported by the scan below, so it only skips the log update.
		if err := s.reconcile(); err != nil {
			s.Warn("the active sprint's log was not updated: " + fail.As(err).Message)
		}
		if _, err := s.record(by, stuck); err != nil {
			return nil, err
		}
	}
	left, err := health.Scan(s.cfg)
	if err != nil {
		return nil, err
	}
	return append(fixed, left...), nil
}
