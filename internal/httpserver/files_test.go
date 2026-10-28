package httpserver_test

import (
	"net/http"
	"os"
	"path/filepath"
	"testing"
	"testing/fstest"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/httpserver"
)

func TestFilesServesTheLinkRootsOnly(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config"}); err != nil {
		t.Fatal(err)
	}
	dir := svc.Config().Dir
	if err := os.MkdirAll(filepath.Join(dir, "docs", "wiki"), 0o755); err != nil {
		t.Fatal(err)
	}
	for rel, text := range map[string]string{"docs/wiki/shot.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\"/>", "go.mod": "module x\n"} {
		if err := os.WriteFile(filepath.Join(dir, filepath.FromSlash(rel)), []byte(text), 0o644); err != nil {
			t.Fatal(err)
		}
	}

	ticket := "/files/docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md"
	w := get(h, ticket)
	want, _ := os.ReadFile(filepath.Join(dir, "docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md"))
	if w.Code != http.StatusOK || w.Body.String() != string(want) || w.Header().Get("Content-Type") != "text/markdown; charset=utf-8" {
		t.Fatalf("ticket: %d %q", w.Code, w.Header().Get("Content-Type"))
	}
	for name, value := range map[string]string{"X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox", "Cache-Control": "no-cache"} {
		if got := w.Header().Get(name); got != value {
			t.Errorf("%s: %q", name, got)
		}
	}
	if w := get(h, "/files/docs/wiki/shot.svg"); w.Code != http.StatusOK || w.Header().Get("Content-Type") != "image/svg+xml" || w.Header().Get("Content-Security-Policy") != "sandbox" {
		t.Errorf("svg: %d %q", w.Code, w.Header().Get("Content-Type"))
	}
	for _, target := range []string{"/files/go.mod", "/files/.diskette/config.yml", "/files/docs/dev/../../go.mod", "/files/docs/dev/backlog/ABC-0001", "/files/docs/dev/backlog/ABC-0002/x.md"} {
		if w := get(h, target); w.Code != http.StatusNotFound {
			t.Errorf("%s: %d %s", target, w.Code, w.Body)
		}
	}
}

func TestFilesNeverServesTheStateFolder(t *testing.T) {
	cfg, err := config.InitAt(t.TempDir(), "ABC", "", ".")
	if err != nil {
		t.Fatal(err)
	}
	svc, err := domain.Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer svc.Close()
	h := httpserver.New(svc, fstest.MapFS{})
	if w := get(h, "/files/backlog/.gitkeep"); w.Code != http.StatusOK {
		t.Errorf("under the root: %d", w.Code)
	}
	if w := get(h, "/files/.diskette/config.yml"); w.Code != http.StatusNotFound {
		t.Errorf("state folder: %d", w.Code)
	}
}
