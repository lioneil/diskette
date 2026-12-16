package httpserver_test

import (
	"io/fs"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/httpserver"
)

// open makes a project with the key ABC and Ada on the team, and a server for it with assets.
func open(t *testing.T, assets fs.FS) (*domain.Service, *httpserver.Server) {
	t.Helper()
	return openKeys(t, assets)
}

// openKeys is open with the project's keys set to keys, or its one key when none are given.
func openKeys(t *testing.T, assets fs.FS, keys ...string) (*domain.Service, *httpserver.Server) {
	t.Helper()
	cfg, err := config.Init(t.TempDir(), "ABC", "Shop")
	if err != nil {
		t.Fatal(err)
	}
	cfg.Team = []config.Member{{Handle: "ada", Name: "Ada Lovelace"}}
	cfg.Project.Keys = keys
	svc, err := domain.Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	svc.GitEmail = func() string { return "" }
	svc.GitName = func() string { return "" }
	svc.MachineUser = func() (string, string) { return "", "" }
	t.Cleanup(func() { svc.Close() })
	return svc, httpserver.New(svc, assets)
}

// get sends h a GET for target from the board's own origin on this machine, with header holding name and value pairs.
func get(h http.Handler, target string, header ...string) *httptest.ResponseRecorder {
	r := httptest.NewRequest(http.MethodGet, target, nil)
	r.Host = "127.0.0.1:7700"
	r.RemoteAddr = "127.0.0.1:50123"
	for i := 0; i+1 < len(header); i += 2 {
		r.Header.Set(header[i], header[i+1])
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	return w
}

func TestGuardsRefuseAnotherHostOrOrigin(t *testing.T) {
	_, h := open(t, fstest.MapFS{})
	forbidden := func(name string, w *httptest.ResponseRecorder, message string) {
		t.Helper()
		want := `{"error":{"code":"forbidden","message":"` + message + `"}}` + "\n"
		if w.Code != http.StatusForbidden || w.Body.String() != want {
			t.Errorf("%s: %d %s", name, w.Code, w.Body)
		}
	}
	r := httptest.NewRequest(http.MethodGet, "/api/v1/meta", nil)
	r.Host = "evil.test:7700"
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	forbidden("host", w, "host evil.test:7700 is not this machine")
	forbidden("origin", get(h, "/api/v1/meta", "Origin", "http://evil.test"), "origin http://evil.test may not call this board")
	forbidden("https origin", get(h, "/api/v1/meta", "Origin", "https://localhost"), "origin https://localhost may not call this board")

	for _, host := range []string{"localhost", "localhost:7700", "[::1]:7700", "127.0.0.1", "127.0.0.2:7700", "127.255.0.1"} {
		r := httptest.NewRequest(http.MethodGet, "/api/v1/meta", nil)
		r.Host = host
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != http.StatusOK {
			t.Errorf("host %s: %d %s", host, w.Code, w.Body)
		}
	}
	if w := get(h, "/api/v1/meta", "Origin", "http://localhost:5173"); w.Code != http.StatusOK {
		t.Errorf("dev server origin: %d %s", w.Code, w.Body)
	}
}

func TestGuardsAcceptTheHostsTheyAreTold(t *testing.T) {
	_, h := open(t, fstest.MapFS{})
	status := func(host, origin string) int {
		r := httptest.NewRequest(http.MethodGet, "/api/v1/meta", nil)
		r.Host = host
		if origin != "" {
			r.Header.Set("Origin", origin)
		}
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		return w.Code
	}
	if got := status("box.local", ""); got != http.StatusForbidden {
		t.Errorf("default server, box.local: %d", got)
	}
	h.AllowHosts("box.local", "192.168.1.20")
	for _, c := range [][2]string{{"box.local:7700", ""}, {"192.168.1.20:7700", ""}, {"box.local:7700", "http://box.local:7700"}} {
		if got := status(c[0], c[1]); got != http.StatusOK {
			t.Errorf("host %s origin %q: %d", c[0], c[1], got)
		}
	}
	for _, c := range [][2]string{{"evil.test", ""}, {"box.local:7700", "http://evil.test"}} {
		if got := status(c[0], c[1]); got != http.StatusForbidden {
			t.Errorf("host %s origin %q: %d", c[0], c[1], got)
		}
	}
}

func TestMetaDescribesTheProject(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	svc.Now = func() time.Time { return time.Date(2026, 11, 3, 9, 0, 0, 0, time.UTC) }
	columns := `[{"name":"backlog","resolved":false,"hidden":false,"started":false},{"name":"todo","resolved":false,"hidden":false,"started":false},{"name":"in-progress","resolved":false,"hidden":false,"started":true},{"name":"review","resolved":false,"hidden":false,"started":true},{"name":"done","resolved":true,"hidden":false,"started":false},{"name":"archived","resolved":true,"hidden":true,"started":false}]`
	head := `{"name":"Shop","key":"ABC","keys":["ABC"],"dir":` + strconv.Quote(svc.Config().Dir) + `,"columns":`
	w := get(h, "/api/v1/meta")
	want := head + columns + `,"team":[{"handle":"ada","name":"Ada Lovelace"}],"me":null,"doc_kinds":[],"sprints":true,"can_write":true,"today":"2026-11-03","version":""}` + "\n"
	if w.Code != http.StatusOK || w.Header().Get("Content-Type") != "application/json" || w.Body.String() != want {
		t.Fatalf("no handle: %d %q\n%s", w.Code, w.Header().Get("Content-Type"), w.Body)
	}
	if _, err := svc.SetMe("ada"); err != nil {
		t.Fatal(err)
	}
	w = get(h, "/api/v1/meta")
	want = head + columns + `,"team":[{"handle":"ada","name":"Ada Lovelace"}],"me":{"handle":"ada","name":"Ada Lovelace","source":"set"},"doc_kinds":[],"sprints":true,"can_write":true,"today":"2026-11-03","version":""}` + "\n"
	if w.Body.String() != want {
		t.Errorf("with a handle:\n%s", w.Body)
	}
}

// post sends h a POST for target from this machine, with header holding name and value pairs.
func post(h http.Handler, target string, header ...string) *httptest.ResponseRecorder {
	r := httptest.NewRequest(http.MethodPost, target, nil)
	r.Host = "127.0.0.1:7700"
	r.RemoteAddr = "127.0.0.1:50123"
	for i := 0; i+1 < len(header); i += 2 {
		r.Header.Set(header[i], header[i+1])
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	return w
}

func TestShutdownRefusesAMissingOrWrongSecret(t *testing.T) {
	_, h := open(t, fstest.MapFS{})
	stopped := 0
	h.EnableShutdown("s3cret", func() { stopped++ })
	cases := map[string][]string{
		"no header":    nil,
		"wrong secret": {"Authorization", "Bearer wrong"},
		"empty secret": {"Authorization", "Bearer "},
		"other header": {"X-Secret", "s3cret"},
	}
	for name, header := range cases {
		w := post(h, "/api/v1/shutdown", header...)
		if w.Code != http.StatusForbidden || !strings.Contains(w.Body.String(), `"code":"forbidden"`) {
			t.Errorf("%s: %d %s", name, w.Code, w.Body)
		}
	}
	if stopped != 0 {
		t.Errorf("stop was called %d times", stopped)
	}
}

func TestShutdownStopsWithTheSecret(t *testing.T) {
	_, h := open(t, fstest.MapFS{})
	stopped := 0
	h.EnableShutdown("s3cret", func() { stopped++ })
	for i := 1; i <= 2; i++ {
		if w := post(h, "/api/v1/shutdown", "Authorization", "Bearer s3cret"); w.Code != http.StatusAccepted || stopped != i {
			t.Errorf("request %d: %d, stop called %d times", i, w.Code, stopped)
		}
	}
}

func TestShutdownIsMissingUntilEnabled(t *testing.T) {
	_, h := open(t, fstest.MapFS{})
	if w := post(h, "/api/v1/shutdown", "Authorization", "Bearer s3cret"); w.Code != http.StatusNotFound {
		t.Errorf("%d %s", w.Code, w.Body)
	}
}

func TestAnUnknownAPIPathIsNotFound(t *testing.T) {
	_, h := open(t, fstest.MapFS{})
	for _, target := range []string{"/api/x", "/api/tickets", "/api/meta", "/api/v1/x"} {
		w := get(h, target)
		if w.Code != http.StatusNotFound || w.Body.String() != `{"error":{"code":"not_found","message":"no route GET `+target+`"}}`+"\n" {
			t.Errorf("%s: %d %s", target, w.Code, w.Body)
		}
	}
}
