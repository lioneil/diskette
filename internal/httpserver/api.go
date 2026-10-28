package httpserver

import (
	"net/http"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
)

// meta describes the project, its columns and team, and me, which is null when whoami would fail.
func (s *Server) meta(w http.ResponseWriter, r *http.Request) {
	s.read(w, func() (any, error) {
		cfg := s.svc.Config()
		columns := make([]api.Column, len(cfg.Workflow.Columns))
		for i, name := range cfg.Workflow.Columns {
			columns[i] = api.Column{Name: name, Resolved: cfg.IsResolved(name), Hidden: cfg.IsHidden(name)}
		}
		m := api.Meta{Name: cfg.Project.Name, Key: cfg.Project.Key, Dir: cfg.Dir, Columns: columns, Team: s.svc.Team()}
		if me, err := s.svc.Me(); err == nil {
			m.Me = &me
		}
		return m, nil
	})
}

// noRoute answers an /api/ path no route takes.
func (s *Server) noRoute(w http.ResponseWriter, r *http.Request) {
	writeError(w, fail.New(fail.NotFound, "no route "+r.Method+" "+r.URL.Path, ""))
}
