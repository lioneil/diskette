package httpserver_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/lioneil/diskette/internal/config"
)

// bearer sends every request with a bearer token.
type bearer struct{ token string }

func (b bearer) RoundTrip(r *http.Request) (*http.Response, error) {
	r = r.Clone(r.Context())
	r.Header.Set("Authorization", "Bearer "+b.token)
	return http.DefaultTransport.RoundTrip(r)
}

func TestTheMCPEndpointActsAsTheTokensHandle(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if w := get(h, "/mcp"); w.Code != http.StatusNotFound || !strings.Contains(w.Body.String(), `"code":"not_found"`) {
		t.Errorf("without EnableMCP: %d %s", w.Code, w.Body)
	}
	svc.Config().Team = append(svc.Config().Team, config.Member{Handle: "claude", Name: "Claude", Kind: "agent"})
	h.SetVersion("test")
	h.EnableMCP(func(token string) (string, bool, error) { return "claude", token == "dsk_good", nil })
	srv := httptest.NewServer(h)
	defer srv.Close()
	dial := func(token string) (*mcp.ClientSession, error) {
		transport := &mcp.StreamableClientTransport{Endpoint: srv.URL + "/mcp", HTTPClient: &http.Client{Transport: bearer{token}}, DisableStandaloneSSE: true, MaxRetries: -1}
		return mcp.NewClient(&mcp.Implementation{Name: "test", Version: "1"}, nil).Connect(context.Background(), transport, nil)
	}
	if cs, err := dial("dsk_bad"); err == nil {
		cs.Close()
		t.Error("an unknown token connected")
	}
	cs, err := dial("dsk_good")
	if err != nil {
		t.Fatal(err)
	}
	defer cs.Close()
	res, err := cs.CallTool(context.Background(), &mcp.CallToolParams{Name: "ticket_create", Arguments: map[string]any{"title": "Cache the config"}})
	if err != nil || res.IsError {
		t.Fatalf("create: %+v %v", res, err)
	}
	if ticket, err := svc.Get("ABC-0001"); err != nil || ticket.Reporter != "claude" {
		t.Errorf("reporter: %+v %v", ticket, err)
	}
	// A token must not copy a file of the machine that serves the board into a ticket.
	image := filepath.Join(t.TempDir(), "secret.png")
	if err := os.WriteFile(image, []byte("\x89PNG\r\n\x1a\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	res, err = cs.CallTool(context.Background(), &mcp.CallToolParams{Name: "ticket_attach", Arguments: map[string]any{"code": "ABC-0001", "file": image}})
	if err != nil || !res.IsError || !strings.Contains(res.Content[0].(*mcp.TextContent).Text, "ticket_attach cannot read a file on this address") {
		t.Errorf("attach a file: %+v %v", res, err)
	}
	ticket, err := svc.Get("ABC-0001")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(svc.Config().Dir, filepath.Dir(ticket.Path), "images")); !os.IsNotExist(err) {
		t.Errorf("images folder: %v", err)
	}
	for _, header := range [][]string{nil, {"Authorization", "Bearer dsk_bad"}, {"Authorization", "dsk_good"}, {"Authorization", "Bearer "}, {"Authorization", "bearer "}} {
		r := httptest.NewRequest(http.MethodPost, "/mcp", strings.NewReader(`{"jsonrpc":"2.0","id":1,"method":"tools/list"}`))
		r.Host = "127.0.0.1:7700"
		if header != nil {
			r.Header.Set(header[0], header[1])
		}
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != http.StatusUnauthorized || w.Header().Get("WWW-Authenticate") != "Bearer" || !strings.Contains(w.Body.String(), `"code":"unauthorized"`) {
			t.Errorf("%v: %d %v %s", header, w.Code, w.Header(), w.Body)
		}
	}
	for _, scheme := range []string{"bearer", "BEARER"} {
		r := httptest.NewRequest(http.MethodPost, "/mcp", strings.NewReader(`{"jsonrpc":"2.0","id":1,"method":"tools/list"}`))
		r.Host = "127.0.0.1:7700"
		r.Header.Set("Authorization", scheme+" dsk_good")
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code == http.StatusUnauthorized {
			t.Errorf("%s scheme refused: %d %s", scheme, w.Code, w.Body)
		}
	}
}
