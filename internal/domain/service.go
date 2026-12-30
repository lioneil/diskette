// Package domain is the ticket API the command line, the MCP server and the HTTP API call.
// Every change takes the repo lock, refreshes the index, validates, writes the files and refreshes again.
package domain

import (
	"fmt"
	"path/filepath"
	"sync"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/gitseq"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/lock"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
)

type Service struct {
	cfg *config.Config
	ix  *index.Index
	// as is the handle this service acts as whatever local.yml and git say, set by As.
	as string
	// Now is the clock used for created, updated and resolved stamps.
	Now func() time.Time
	// GitEmail returns git's user.email, used to find me when local.yml names no handle, and to make a handle when no
	// member matches.
	GitEmail func() string
	// GitName returns git's user.name, used to find me when no member's email matches, and to make a handle when no
	// member matches.
	GitName func() string
	// MachineUser returns the operating system login and the account's full name, used to make me when git gives no
	// handle.
	MachineUser func() (login, name string)
	// Via is what this service's changes are recorded as made through: cli, web or mcp.
	Via string
	// warned holds the history warnings reported so far. Copies made by As share it.
	warned map[string]bool
	// left holds, for each ticket whose file could not be recorded, the stamp of that file. Copies made by As share it.
	left *sync.Map
	// moved holds the new path of each wiki page renamed and not yet announced, by its old one. Copies made by As share it.
	moved *sync.Map

	// Warn reports something that went wrong after a change was made, such as a link left unrewritten.
	Warn func(message string)

	// remote is the git remote that reserves new codes, found once by the first mint. Copies made by As share it.
	remote *remoteState
}

// remoteState is the result of looking for the git remote once.
type remoteState struct {
	once sync.Once
	gitseq.Remote
	found bool
}

func Open(cfg *config.Config) (*Service, error) {
	ix, err := index.Open(cfg)
	if err != nil {
		return nil, err
	}
	return newService(cfg, ix), nil
}

// OpenBriefly opens the service as Open does, over an index that waits only briefly for another process, for work that
// can do without it.
func OpenBriefly(cfg *config.Config) (*Service, error) {
	ix, err := index.OpenBriefly(cfg)
	if err != nil {
		return nil, err
	}
	return newService(cfg, ix), nil
}

func newService(cfg *config.Config, ix *index.Index) *Service {
	return &Service{cfg: cfg, ix: ix, Now: time.Now, GitEmail: func() string { return config.GitEmail(cfg.Dir) }, GitName: func() string { return config.GitName(cfg.Dir) }, MachineUser: config.MachineUser, Warn: func(string) {}, remote: &remoteState{}, warned: map[string]bool{}, left: &sync.Map{}, moved: &sync.Map{}}
}

func (s *Service) Close() error                             { return s.ix.Close() }
func (s *Service) Config() *config.Config                   { return s.cfg }
func (s *Service) List(q index.Query) ([]api.Ticket, error) { return s.ix.List(q) }

// Refresh brings the index up to date with the files, and records in their histories the changes it finds that no
// command made.
func (s *Service) Refresh() (index.Changes, error) {
	ch, err := s.ix.Refresh()
	if err != nil {
		return ch, err
	}
	s.recordFound()
	return ch, nil
}

// RefreshIndex brings the index up to date without recording anything, for work that must not take the lock or write a
// file. The changes it finds are recorded later.
func (s *Service) RefreshIndex() (index.Changes, error) { return s.ix.Refresh() }

// Get returns an indexed ticket. Callers refresh first when the files may have changed.
func (s *Service) Get(code string) (api.Ticket, error) {
	t, ok, err := s.ix.Get(code)
	if err != nil {
		return t, err
	}
	if !ok {
		return t, fail.New(fail.NotFound, "no ticket "+code, "run diskette list --all to see every code")
	}
	return t, nil
}

// mutate runs fn holding the repo lock, with the index refreshed before and after, then logs any scope change of the
// active sprint and records the changes in the tickets' histories. It refuses to start while the active sprint file
// cannot be loaded or rewritten.
func (s *Service) mutate(fn func() error) error {
	by := s.acting()
	return s.mutateAs(&by, fn)
}

// mutateAs is mutate for a command that resolved its actor already, or that fn tells what it did.
func (s *Service) mutateAs(by *actor, fn func() error) error {
	l, err := lock.Acquire(s.cfg.StateDir())
	if err != nil {
		return err
	}
	defer l.Release()
	if _, err := s.ix.Refresh(); err != nil {
		return err
	}
	// What changed before this command is recorded first, so it is not taken for the command's own.
	stuck, err := s.record(actor{}, nil)
	if err != nil {
		s.warnOnce(fail.As(err).Message)
	}
	if err := s.checkActiveWritable(); err != nil {
		return err
	}
	before, err := s.snapshot()
	if err != nil {
		return err
	}
	if err := fn(); err != nil {
		// What fn wrote before it failed is still the command's change. Its error is the one to return.
		if unrecorded := s.refreshAndRecord(*by, stuck); unrecorded != nil {
			s.warnOnce(fail.As(unrecorded).Message)
		}
		return err
	}
	if _, err := s.ix.Refresh(); err != nil {
		return err
	}
	err = s.follow(before)
	if err == nil {
		err = s.reconcile()
	}
	// The change is made by now, so it is recorded even when a step after it failed.
	return first(err, s.refreshAndRecord(*by, stuck))
}

// refreshAndRecord records what changed on disk since the last refresh, and whatever was pending, as by's changes.
func (s *Service) refreshAndRecord(by actor, stuck map[string]string) error {
	if _, err := s.ix.Refresh(); err != nil {
		return err
	}
	_, err := s.record(by, stuck)
	return err
}

// load reads an indexed ticket's file.
func (s *Service) load(code string) (*store.Ticket, error) {
	t, err := s.Get(code)
	if err != nil {
		return nil, err
	}
	return store.LoadTicket(filepath.Join(s.cfg.Dir, filepath.FromSlash(t.Path)))
}

func (s *Service) stamp() string { return s.Now().Format(time.RFC3339) }

// abs turns a path relative to the project folder, with / separators, into an absolute one.
func (s *Service) abs(rel string) string { return filepath.Join(s.cfg.Dir, filepath.FromSlash(rel)) }

// rel turns an absolute path into one relative to the project folder, with / separators.
func (s *Service) rel(path string) string {
	r, err := filepath.Rel(s.cfg.Dir, path)
	if err != nil {
		return path
	}
	return filepath.ToSlash(r)
}

// rewriteLinks rewrites, for moves that have already happened, the links of the files under the link roots that link
// into a moved path and of the moved files themselves. A file it cannot rewrite is reported through Warn and left as
// it is.
func (s *Service) rewriteLinks(moves mdlink.Moves) {
	files, err := mdlink.Files(s.cfg.LinkRoots()...)
	if err != nil {
		s.Warn("links were not rewritten: " + err.Error())
		return
	}
	sources, err := mdlink.Sources(files, moves.From())
	if err != nil {
		s.Warn("links were not rewritten: " + err.Error())
		return
	}
	moved, err := mdlink.Files(moves.To()...)
	if err != nil {
		s.Warn("links were not rewritten: " + err.Error())
		return
	}
	_, failed := mdlink.RewriteFiles(append(sources, moved...), moves, nil)
	for _, f := range failed {
		s.Warn(fmt.Sprintf("links in %s were not rewritten: %v", s.rel(f.Path), f.Err))
	}
}
