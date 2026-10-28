// Package httpserver serves the web board on loopback: the JSON API, the project files and the SPA.
package httpserver

import (
	"encoding/json"
	"io/fs"
	"net"
	"net/http"
	"path"
	"strings"
	"sync"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
)

// Server is the whole web board as one http.Handler.
type Server struct {
	// mu guards every call to svc, which is not safe for concurrent use.
	mu     sync.Mutex
	svc    *domain.Service
	assets fs.FS
	mux    *http.ServeMux
	// subs holds the open event streams and folders the ticket folders the last refresh saw, both guarded by mu.
	subs    map[chan api.Event]bool
	folders map[string]folder
}

// New builds the server for svc, serving the SPA from assets.
func New(svc *domain.Service, assets fs.FS) *Server {
	s := &Server{svc: svc, assets: assets, mux: http.NewServeMux(), subs: map[chan api.Event]bool{}}
	s.mux.HandleFunc("GET /api/meta", s.meta)
	s.mux.HandleFunc("GET /api/tickets", s.tickets)
	s.mux.HandleFunc("GET /api/tickets/{code}", s.ticket)
	s.mux.HandleFunc("GET /api/sprints", s.sprints)
	s.mux.HandleFunc("GET /api/events", s.events)
	s.mux.HandleFunc("/api/", s.noRoute)
	s.mux.HandleFunc("GET /files/{path...}", s.file)
	s.mux.HandleFunc("/", s.asset)
	return s
}

// ServeHTTP refuses a request whose Host or Origin is not this machine, against DNS rebinding and against other
// sites calling the API from a browser, then routes it.
func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if !loopback(r.Host) {
		forbidden(w, "host "+r.Host+" is not this machine")
		return
	}
	if origin := r.Header.Get("Origin"); origin != "" {
		if host, ok := strings.CutPrefix(origin, "http://"); !ok || !loopback(host) {
			forbidden(w, "origin "+origin+" may not call this board")
			return
		}
	}
	// The mux would answer a path holding . or .. with a redirect to its clean form; a project file path must
	// already be clean.
	if strings.HasPrefix(r.URL.Path, "/files/") && path.Clean(r.URL.Path) != r.URL.Path {
		writeError(w, fail.New(fail.NotFound, "no file "+strings.TrimPrefix(r.URL.Path, "/files/"), ""))
		return
	}
	s.mux.ServeHTTP(w, r)
}

// loopback reports whether host, with or without a port, is localhost, 127.0.0.1 or [::1]. Any port is allowed so
// the Vite dev server can call the API.
func loopback(host string) bool {
	if h, _, err := net.SplitHostPort(host); err == nil {
		host = h
	} else {
		host = strings.TrimSuffix(strings.TrimPrefix(host, "["), "]")
	}
	return host == "localhost" || host == "127.0.0.1" || host == "::1"
}

// read refreshes the index, then runs fn holding the lock and writes what it returns, or its error.
func (s *Server) read(w http.ResponseWriter, fn func() (any, error)) {
	if err := s.refresh(); err != nil {
		writeError(w, err)
		return
	}
	s.mu.Lock()
	v, err := fn()
	s.mu.Unlock()
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, v)
}

// writeJSON writes v as JSON without escaping <, > and &, as the CLI prints it.
func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	enc := json.NewEncoder(w)
	enc.SetEscapeHTML(false)
	_ = enc.Encode(v)
}

// writeError writes err in the CLI's error shape, with the status for its kind.
func writeError(w http.ResponseWriter, err error) {
	f := fail.As(err)
	writeJSON(w, status(f), api.ErrorEnvelope{Error: api.Error{Code: string(f.Kind), Message: f.Message, Hint: f.Hint}})
}

// status is the HTTP status for an error of f's kind, as fail.ExitCode is its exit code.
func status(f *fail.Error) int {
	switch f.Kind {
	case fail.Validation:
		return http.StatusUnprocessableEntity
	case fail.NotFound:
		return http.StatusNotFound
	case fail.Conflict:
		return http.StatusConflict
	case fail.LockBusy:
		return http.StatusServiceUnavailable
	}
	return http.StatusInternalServerError
}

// forbidden refuses a request that failed a guard.
func forbidden(w http.ResponseWriter, message string) {
	writeJSON(w, http.StatusForbidden, api.ErrorEnvelope{Error: api.Error{Code: "forbidden", Message: message}})
}
