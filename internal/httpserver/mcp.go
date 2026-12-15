package httpserver

import (
	"context"
	"net/http"
	"strings"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/mcpserver"
)

// agentKey carries, in a request's context, the MCP server acting as the request token's handle.
type agentKey struct{}

// EnableMCP serves the MCP tools at /mcp to a request whose bearer token tokens knows, acting as the handle tokens
// returns for it. version is the diskette version the MCP servers report. Call it before serving; until then /mcp is
// not found.
func (s *Server) EnableMCP(version string, tokens func(token string) (handle string, ok bool, err error)) {
	s.version = version
	s.tokens = tokens
}

// agentFor is the MCP server serveMCP chose for the request.
func agentFor(r *http.Request) *mcp.Server {
	agent, _ := r.Context().Value(agentKey{}).(*mcp.Server)
	return agent
}

// serveMCP checks the bearer token and runs the request on the MCP server acting as the token's handle.
func (s *Server) serveMCP(w http.ResponseWriter, r *http.Request) {
	if s.tokens == nil {
		s.noRoute(w, r)
		return
	}
	handle, known := "", false
	if h := r.Header.Get("Authorization"); len(h) > len("Bearer ") && strings.EqualFold(h[:len("Bearer ")], "Bearer ") {
		token := h[len("Bearer "):]
		var err error
		if handle, known, err = s.tokens(token); err != nil {
			writeError(w, err)
			return
		}
	}
	if !known {
		w.Header().Set("WWW-Authenticate", "Bearer")
		writeJSON(w, http.StatusUnauthorized, api.ErrorEnvelope{Error: api.Error{Code: "unauthorized", Message: "bearer token is required", Hint: "run diskette mcp token HANDLE and send it as Authorization: Bearer TOKEN"}})
		return
	}
	agent, err := s.agent(handle)
	if err != nil {
		writeError(w, err)
		return
	}
	s.mcpHandler.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), agentKey{}, agent)))
}

// agent returns the MCP server acting as handle, built on first use and shared by every request with a token for it.
// Its tools hold mu, as every other call to svc does.
func (s *Server) agent(handle string) (*mcp.Server, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if agent := s.agents[handle]; agent != nil {
		return agent, nil
	}
	acting, err := s.svc.As(handle)
	if err != nil {
		return nil, err
	}
	agent := mcpserver.New(acting, &s.mu, s.version)
	s.agents[handle] = agent
	return agent, nil
}
