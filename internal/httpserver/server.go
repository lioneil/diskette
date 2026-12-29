// Package httpserver serves the web board on loopback: the JSON API, the project files and the SPA.
package httpserver

import (
	"crypto/subtle"
	"encoding/json"
	"io/fs"
	"net"
	"net/http"
	"path"
	"strings"
	"sync"

	"github.com/modelcontextprotocol/go-sdk/mcp"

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
	// subs holds the open event streams, folders the ticket folders, sprintFolders the sprint files and pageStamps the wiki
	// pages the last refresh saw, all guarded by mu.
	subs          map[chan api.Event]bool
	folders       map[string]folder
	sprintFolders map[string]folder
	pageStamps    map[string]domain.PageStamp
	// hosts holds the extra host names and addresses the guards accept, set once by AllowHosts before serving.
	hosts map[string]bool
	// writes lets a client on another address change tickets, set once by AllowWrites before serving.
	writes bool
	// version is the release version the meta reports and the MCP servers name themselves with, set once by SetVersion
	// before serving.
	version string
	// newerVersion returns the release newer than version, or an empty string, set once by SetNewerVersion before serving.
	newerVersion func() string
	// tokens finds the handle an MCP bearer token acts as, set once by EnableMCP before serving. agents holds the MCP
	// server built for each handle, guarded by mu, and mcpHandler serves them over streamable HTTP.
	tokens     func(token string) (string, bool, error)
	agents     map[string]*mcp.Server
	mcpHandler http.Handler
}

// AllowHosts makes the Host and Origin guards accept hosts besides loopback, for a board bound beyond it. Call it
// before serving. IPv6 addresses are given without brackets.
func (s *Server) AllowHosts(hosts ...string) {
	s.hosts = make(map[string]bool, len(hosts))
	for _, h := range hosts {
		s.hosts[strings.ToLower(h)] = true
	}
}

// AllowWrites lets a client on another address change tickets, which only this machine may do otherwise. Call it
// before serving.
func (s *Server) AllowWrites() { s.writes = true }

// SetVersion sets the release version `/api/v1/meta` reports and the MCP server names itself with. Call it before
// serving.
func (s *Server) SetVersion(version string) { s.version = version }

// SetNewerVersion sets the function `/api/v1/meta` calls at each request for the release newer than the running one,
// which returns an empty string when none is known. Call it before serving.
func (s *Server) SetNewerVersion(newer func() string) { s.newerVersion = newer }

// New builds the server for svc, serving the SPA from assets.
func New(svc *domain.Service, assets fs.FS) *Server {
	svc.Via = "web"
	s := &Server{svc: svc, assets: assets, mux: http.NewServeMux(), subs: map[chan api.Event]bool{}, agents: map[string]*mcp.Server{}}
	// ticket_attach takes an image in base64, and one of the largest size is past the SDK's limit of 4 MiB.
	s.mcpHandler = mcp.NewStreamableHTTPHandler(agentFor, &mcp.StreamableHTTPOptions{Stateless: true, JSONResponse: true, MaxRequestBodyBytes: 14 << 20})
	s.mux.HandleFunc("/mcp", s.serveMCP)
	s.mux.HandleFunc("GET /api/v1/meta", s.meta)
	s.mux.HandleFunc("GET /api/v1/tickets", s.tickets)
	s.mux.HandleFunc("POST /api/v1/tickets", s.create)
	s.mux.HandleFunc("GET /api/v1/tickets/{code}", s.ticket)
	s.mux.HandleFunc("GET /api/v1/tickets/{code}/history", s.history)
	s.mux.HandleFunc("PATCH /api/v1/tickets/{code}", s.edit)
	s.mux.HandleFunc("DELETE /api/v1/tickets/{code}", s.remove)
	s.mux.HandleFunc("POST /api/v1/tickets/{code}/move", s.move)
	s.mux.HandleFunc("POST /api/v1/tickets/{code}/links", s.link)
	s.mux.HandleFunc("DELETE /api/v1/tickets/{code}/links", s.unlink)
	s.mux.HandleFunc("POST /api/v1/tickets/{code}/docs", s.doc)
	s.mux.HandleFunc("POST /api/v1/tickets/{code}/comments", s.comment)
	s.mux.HandleFunc("PATCH /api/v1/tickets/{code}/comments/{id}", s.editComment)
	s.mux.HandleFunc("DELETE /api/v1/tickets/{code}/comments/{id}", s.removeComment)
	s.mux.HandleFunc("POST /api/v1/tickets/{code}/images", s.addImage)
	s.mux.HandleFunc("DELETE /api/v1/tickets/{code}/images/{name}", s.removeImage)
	s.mux.HandleFunc("GET /api/v1/sprints", s.sprints)
	s.mux.HandleFunc("GET /api/v1/sprints/{code}", s.sprint)
	s.mux.HandleFunc("POST /api/v1/sprints", s.newSprint)
	s.mux.HandleFunc("PATCH /api/v1/sprints/{code}", s.editSprint)
	s.mux.HandleFunc("POST /api/v1/sprints/{code}/start", s.startSprint)
	s.mux.HandleFunc("POST /api/v1/sprints/{code}/complete", s.completeSprint)
	s.mux.HandleFunc("GET /api/v1/wiki/pages", s.wikiPages)
	s.mux.HandleFunc("GET /api/v1/wiki/resolve", s.resolveWiki)
	s.mux.HandleFunc("GET /api/v1/wiki/backlinks", s.wikiBacklinks)
	s.mux.HandleFunc("GET /api/v1/wiki/pages/{path...}", s.wikiPage)
	s.mux.HandleFunc("PUT /api/v1/wiki/pages/{path...}", s.writePage)
	s.mux.HandleFunc("DELETE /api/v1/wiki/pages/{path...}", s.removePage)
	s.mux.HandleFunc("POST /api/v1/wiki/rename", s.renamePage)
	s.mux.HandleFunc("PATCH /api/v1/settings", s.settings)
	s.mux.HandleFunc("GET /api/v1/events", s.events)
	s.mux.HandleFunc("/api/", s.noRoute)
	s.mux.HandleFunc("GET /files/{path...}", s.file)
	s.mux.HandleFunc("/", s.asset)
	return s
}

// EnableShutdown answers POST /api/v1/shutdown with 202 and calls stop to a request that sends secret as its bearer
// token, and with 403 to any other. Call it once, before serving; until then the route is not found, and a second call
// panics on the duplicate route. A second request
// while the first is still stopping the board calls stop again, so stop must be safe to call twice.
func (s *Server) EnableShutdown(secret string, stop func()) {
	s.mux.HandleFunc("POST /api/v1/shutdown", func(w http.ResponseWriter, r *http.Request) {
		given, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
		if !ok || given == "" || subtle.ConstantTimeCompare([]byte(given), []byte(secret)) != 1 {
			writeJSON(w, http.StatusForbidden, api.ErrorEnvelope{Error: api.Error{Code: "forbidden", Message: "this request may not stop the board", Hint: "run diskette down"}})
			return
		}
		w.WriteHeader(http.StatusAccepted)
		stop()
	})
}

// ServeHTTP refuses a request whose Host or Origin is not this machine, against DNS rebinding and against other
// sites calling the API from a browser, and a write from another device unless AllowWrites was called, then routes
// it.
func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if !s.allowed(r.Host) {
		forbidden(w, "host "+r.Host+" is not this machine")
		return
	}
	if origin := r.Header.Get("Origin"); origin != "" {
		if host, ok := strings.CutPrefix(origin, "http://"); !ok || !s.allowed(host) {
			forbidden(w, "origin "+origin+" may not call this board")
			return
		}
	}
	if writing(r) && !s.canWrite(r) {
		writeJSON(w, http.StatusForbidden, api.ErrorEnvelope{Error: api.Error{Code: "forbidden", Message: "only the machine serving this board can change its tickets and wiki pages", Hint: "restart diskette serve with --allow-writes"}})
		return
	}
	// The mux would answer a path holding . or .. with a redirect to its clean form; a project file path must
	// already be clean.
	if strings.HasPrefix(r.URL.Path, "/files/") && path.Clean(r.URL.Path) != r.URL.Path {
		writeError(w, fail.New(fail.NotFound, "no file "+strings.TrimPrefix(r.URL.Path, "/files/"), ""))
		return
	}
	// A page path is refused for what it holds, so an unclean one reaches the handler as it was sent.
	if page, ok := strings.CutPrefix(r.URL.Path, "/api/v1/wiki/pages/"); ok && path.Clean(r.URL.Path) != r.URL.Path {
		handlers := map[string]http.HandlerFunc{http.MethodGet: s.wikiPage, http.MethodHead: s.wikiPage, http.MethodPut: s.writePage, http.MethodDelete: s.removePage}
		if handle := handlers[r.Method]; handle != nil {
			r.SetPathValue("path", page)
			handle(w, r)
			return
		}
	}
	s.mux.ServeHTTP(w, r)
}

// allowed reports whether host, with or without a port, is loopback or one of the hosts AllowHosts was given.
func (s *Server) allowed(host string) bool {
	host = bare(host)
	return loopback(host) || s.hosts[strings.ToLower(host)]
}

// bare strips the port and any brackets from host.
func bare(host string) string {
	if h, _, err := net.SplitHostPort(host); err == nil {
		return h
	}
	return strings.TrimSuffix(strings.TrimPrefix(host, "["), "]")
}

// loopback reports whether host, without a port, is localhost or a loopback address such as 127.0.0.1, 127.0.0.2 or
// ::1. Any port is allowed so the Vite dev server can call the API.
func loopback(host string) bool {
	if strings.EqualFold(host, "localhost") {
		return true
	}
	ip := net.ParseIP(host)
	return ip != nil && ip.IsLoopback()
}

// writing reports whether r asks to change something: any method but GET and HEAD under /api/v1/.
func writing(r *http.Request) bool {
	return strings.HasPrefix(r.URL.Path, "/api/v1/") && r.Method != http.MethodGet && r.Method != http.MethodHead
}

// canWrite reports whether r may change tickets: a request from the machine serving the board always may, one from
// any other address once AllowWrites was called. The serving machine connects from a loopback address, or from the
// address that accepted the connection when its browser opens the LAN address serve prints. A TCP handshake cannot
// complete from a spoofed source, and forwarded headers are never read.
func (s *Server) canWrite(r *http.Request) bool {
	if s.writes {
		return true
	}
	ip := net.ParseIP(bare(r.RemoteAddr))
	if ip == nil {
		return false
	}
	if ip.IsLoopback() {
		return true
	}
	accepted, ok := r.Context().Value(http.LocalAddrContextKey).(net.Addr)
	if !ok {
		return false
	}
	at := net.ParseIP(bare(accepted.String()))
	return at != nil && at.Equal(ip)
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
