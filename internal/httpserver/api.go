package httpserver

import (
	"net/http"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
)

// meta describes the project, its columns and team, me, which is null when whoami would fail, the kinds of document
// its tickets have, whether the asking board may change tickets, the server's date, its version and the newer
// release it knows of.
func (s *Server) meta(w http.ResponseWriter, r *http.Request) {
	// Asked before s.read takes the lock, so that a slow answer holds up no other request.
	newer := ""
	if s.newerVersion != nil {
		newer = s.newerVersion()
	}
	s.read(w, func() (any, error) {
		cfg := s.svc.Config()
		columns := make([]api.Column, len(cfg.Workflow.Columns))
		for i, name := range cfg.Workflow.Columns {
			columns[i] = api.Column{Name: name, Resolved: cfg.IsResolved(name), Hidden: cfg.IsHidden(name), Started: cfg.IsStarted(name)}
		}
		m := api.Meta{Name: cfg.Project.Name, Key: cfg.Project.Key, Keys: cfg.Keys(), Dir: cfg.Dir, Columns: columns, Team: s.svc.Team(), CanWrite: s.canWrite(r), Today: s.svc.Now().Format("2006-01-02"), Version: s.version, NewerVersion: newer}
		if me, err := s.svc.Me(); err == nil {
			m.Me = &me
		}
		kinds, err := s.svc.DocKinds()
		if err != nil {
			return nil, err
		}
		m.DocKinds = kinds
		settings, err := s.svc.Settings()
		if err != nil {
			return nil, err
		}
		m.Sprints = settings.Sprints
		return m, nil
	})
}

// tickets lists the tickets matching the q query without their bodies, as diskette list --json does. all=1 takes in
// the hidden columns.
func (s *Server) tickets(w http.ResponseWriter, r *http.Request) {
	q, err := index.ParseQuery(strings.Fields(r.URL.Query().Get("q")), r.URL.Query().Get("all") == "1")
	if err != nil {
		writeError(w, err)
		return
	}
	s.read(w, func() (any, error) { return s.svc.Tickets(q) })
}

// ticket returns one ticket with its links, documents and comments, as diskette show --json does.
func (s *Server) ticket(w http.ResponseWriter, r *http.Request) {
	code := r.PathValue("code")
	s.read(w, func() (any, error) { return s.svc.Show(code) })
}

// history returns a ticket's history, as diskette show --history --json holds it.
func (s *Server) history(w http.ResponseWriter, r *http.Request) {
	code := r.PathValue("code")
	s.read(w, func() (any, error) { return s.svc.History(code) })
}

// sprints lists the sprints, as diskette sprint list --json does.
func (s *Server) sprints(w http.ResponseWriter, r *http.Request) {
	s.read(w, func() (any, error) { return s.svc.Sprints() })
}

// sprint returns one sprint with its body and tickets, as diskette sprint show --json does. The code current names the
// active sprint.
func (s *Server) sprint(w http.ResponseWriter, r *http.Request) {
	code := r.PathValue("code")
	s.read(w, func() (any, error) { return s.svc.Sprint(code) })
}

// wikiPages lists the wiki's pages, as diskette wiki list --json does.
func (s *Server) wikiPages(w http.ResponseWriter, r *http.Request) {
	s.read(w, func() (any, error) { return s.svc.WikiPages() })
}

// wikiPage returns one wiki page with its text, as diskette wiki show --json does.
func (s *Server) wikiPage(w http.ResponseWriter, r *http.Request) {
	page := r.PathValue("path")
	s.read(w, func() (any, error) { return s.svc.WikiPage(page) })
}

// resolveWiki tells what a double-bracket link opens, as diskette wiki resolve --json does.
func (s *Server) resolveWiki(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	s.read(w, func() (any, error) { return s.svc.ResolveWikiLink(q.Get("name"), q.Get("from")) })
}

// wikiBacklinks lists what links to a wiki page, as diskette wiki backlinks --json does.
func (s *Server) wikiBacklinks(w http.ResponseWriter, r *http.Request) {
	page := r.URL.Query().Get("page")
	s.read(w, func() (any, error) { return s.svc.Backlinks(page) })
}

// noRoute answers an /api/ path no route takes.
func (s *Server) noRoute(w http.ResponseWriter, r *http.Request) {
	writeError(w, fail.New(fail.NotFound, "no route "+r.Method+" "+r.URL.Path, ""))
}
