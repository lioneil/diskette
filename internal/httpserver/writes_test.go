package httpserver_test

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/store"
)

// local is this machine's address; lan is another device's on the network.
const (
	local = "127.0.0.1"
	lan   = "192.168.1.30"
)

// request sends h a request with a JSON body, or none when body is empty, from the address from. A request from
// another device names the board by its LAN address, which the test allows with AllowHosts("192.168.1.20").
func request(h http.Handler, from, method, target, body string) *httptest.ResponseRecorder {
	var reader io.Reader
	if body != "" {
		reader = strings.NewReader(body)
	}
	r := httptest.NewRequest(method, target, reader)
	r.Host = "127.0.0.1:7700"
	if from != local {
		r.Host = "192.168.1.20:7700"
	}
	r.RemoteAddr = from + ":50123"
	if body != "" {
		r.Header.Set("Content-Type", "application/json")
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	return w
}

func TestAStaleEditGetsTheCurrentFile(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	ticket, err := svc.Create(domain.NewTicket{Title: "Cache the config"})
	if err != nil {
		t.Fatal(err)
	}
	high := "High"
	if _, err := svc.Update("ABC-0001", domain.Edit{Priority: &high}); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(filepath.Join(svc.Config().Dir, filepath.FromSlash(ticket.Path)))
	if err != nil {
		t.Fatal(err)
	}
	current := store.HashBytes(data)

	w := request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", `{"title":"Cache it once","expected_hash":"`+ticket.Hash+`"}`)
	var got struct {
		Error struct{ Code, Message, Hint, Hash, Content string }
	}
	if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	e := got.Error
	if w.Code != http.StatusConflict || e.Code != "conflict" || e.Message != "ABC-0001 changed since it was read" || e.Hint != "its current hash is "+current || e.Hash != current || e.Content != string(data) {
		t.Fatalf("stale: %d %s", w.Code, w.Body)
	}

	// Keep mine: the same edit again with the hash the conflict returned.
	w = request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", `{"title":"Cache it once","expected_hash":"`+e.Hash+`"}`)
	if saved, _ := decode(t, w.Body.Bytes()).(map[string]any); w.Code != http.StatusOK || saved["title"] != "Cache it once" || saved["priority"] != "High" {
		t.Errorf("keep mine: %d %s", w.Code, w.Body)
	}

	for _, body := range []string{`{"title":"Overwrite"}`, `{"title":"Overwrite","expected_hash":""}`} {
		w := request(h, local, "PATCH", "/api/v1/tickets/ABC-0001", body)
		if w.Code != http.StatusPreconditionRequired || w.Body.String() != `{"error":{"code":"validation","message":"an edit needs expected_hash","hint":"send the hash the edit started from"}}`+"\n" {
			t.Errorf("%s: %d %s", body, w.Code, w.Body)
		}
	}
}

func TestBadWritesAreRefusedWithTheirStatus(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config"}); err != nil {
		t.Fatal(err)
	}
	huge := `{"title":"` + strings.Repeat("a", 1<<20) + `"}`
	for _, c := range []struct {
		method, target, body string
		status               int
		want                 string
	}{
		{"POST", "/api/v1/tickets", `{"title":"A","colour":"red"}`, 400, `{"error":{"code":"validation","message":"unknown field \"colour\""}}`},
		{"POST", "/api/v1/tickets", huge, 400, `{"error":{"code":"validation","message":"the request body is over 1 MiB"}}`},
		{"POST", "/api/v1/tickets", `{"title":`, 400, `{"error":{"code":"validation","message":"the request body is not valid JSON: unexpected EOF"}}`},
		{"POST", "/api/v1/tickets", `{"title":"A"} {}`, 400, `{"error":{"code":"validation","message":"the request body is not valid JSON: more than one JSON value"}}`},
		{"POST", "/api/v1/tickets", "", 400, `{"error":{"code":"validation","message":"the request needs a JSON body"}}`},
		{"POST", "/api/v1/tickets", `{"title":"A","priority":"Hihg"}`, 422, `{"error":{"code":"validation","message":"priority \"Hihg\" is not valid","hint":"did you mean High?"}}`},
		{"PATCH", "/api/v1/tickets/ABC-0099", `{"title":"A","expected_hash":"x"}`, 404, `{"error":{"code":"not_found","message":"no ticket ABC-0099","hint":"run diskette list --all to see every code"}}`},
		{"PUT", "/api/v1/tickets/ABC-0001", `{}`, 404, `{"error":{"code":"not_found","message":"no route PUT /api/v1/tickets/ABC-0001"}}`},
	} {
		w := request(h, local, c.method, c.target, c.body)
		if w.Code != c.status || w.Body.String() != c.want+"\n" {
			t.Errorf("%s %s %.40s: %d %s", c.method, c.target, c.body, w.Code, w.Body)
		}
	}
}
