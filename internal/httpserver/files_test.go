package httpserver_test

import (
	"net/http"
	"os"
	"path/filepath"
	"syscall"
	"testing"
	"testing/fstest"
	"time"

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

func TestFilesRefuseSymlinksLeavingTheLinkRoots(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config"}); err != nil {
		t.Fatal(err)
	}
	dir := svc.Config().Dir
	wiki := filepath.Join(dir, "docs", "wiki")
	if err := os.MkdirAll(wiki, 0o755); err != nil {
		t.Fatal(err)
	}
	outside := t.TempDir()
	if err := os.WriteFile(filepath.Join(outside, "secret.txt"), []byte("secret\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	tickets := filepath.Join(dir, "docs", "dev", "backlog", "ABC-0001")
	links := map[string]string{
		filepath.Join(wiki, "file.txt"):    filepath.Join(outside, "secret.txt"),
		filepath.Join(wiki, "dir"):         outside,
		filepath.Join(tickets, "file.txt"): filepath.Join(outside, "secret.txt"),
		filepath.Join(tickets, "dir"):      outside,
	}
	for link, target := range links {
		if err := os.Symlink(target, link); err != nil {
			t.Skipf("symlinks unavailable: %v", err)
		}
	}
	for _, target := range []string{
		"/files/docs/wiki/file.txt", "/files/docs/wiki/dir/secret.txt",
		"/files/docs/dev/backlog/ABC-0001/file.txt", "/files/docs/dev/backlog/ABC-0001/dir/secret.txt",
	} {
		if w := get(h, target); w.Code != http.StatusNotFound {
			t.Errorf("%s: %d %s", target, w.Code, w.Body)
		}
	}
}

func TestFilesServeSymlinksWithinTheSameLinkRoot(t *testing.T) {
	svc, h := open(t, fstest.MapFS{})
	dir := svc.Config().Dir
	wiki := filepath.Join(dir, "docs", "wiki")
	if err := os.MkdirAll(filepath.Join(wiki, "real"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(wiki, "real", "page.md"), []byte("# page\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(filepath.Join(wiki, "real", "page.md"), filepath.Join(wiki, "alias.md")); err != nil {
		t.Skipf("symlinks unavailable: %v", err)
	}
	w := get(h, "/files/docs/wiki/alias.md")
	if w.Code != http.StatusOK || w.Body.String() != "# page\n" {
		t.Errorf("alias: %d %q", w.Code, w.Body)
	}
}

func TestFilesRefuseTheStateFolderInAnyCase(t *testing.T) {
	cfg, err := config.InitAt(t.TempDir(), "ABC", "", ".")
	if err != nil {
		t.Fatal(err)
	}
	svc, err := domain.Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer svc.Close()
	upper := filepath.Join(cfg.Dir, ".DISKETTE")
	if err := os.MkdirAll(upper, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(upper, "config.yml"), []byte("x\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	h := httpserver.New(svc, fstest.MapFS{})
	if w := get(h, "/files/.DISKETTE/config.yml"); w.Code != http.StatusNotFound {
		t.Errorf("uppercase state folder: %d", w.Code)
	}
}

func TestFilesNeverServesTheStateFolder(t *testing.T) {
	h, _ := openAtProjectRoot(t)
	if w := get(h, "/files/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md"); w.Code != http.StatusOK {
		t.Errorf("under the root: %d", w.Code)
	}
	if w := get(h, "/files/.diskette/config.yml"); w.Code != http.StatusNotFound {
		t.Errorf("state folder: %d", w.Code)
	}
}

// openAtProjectRoot makes a project whose tickets root is the project folder, holding one ticket.
func openAtProjectRoot(t *testing.T) (*httpserver.Server, string) {
	t.Helper()
	cfg, err := config.InitAt(t.TempDir(), "ABC", "", ".")
	if err != nil {
		t.Fatal(err)
	}
	svc, err := domain.Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { svc.Close() })
	if _, err := svc.Create(domain.NewTicket{Title: "Cache the config"}); err != nil {
		t.Fatal(err)
	}
	return httpserver.New(svc, fstest.MapFS{}), cfg.Dir
}

func TestFilesServeOnlyTicketsSprintsAndWikiWhenTheRootIsTheProject(t *testing.T) {
	h, dir := openAtProjectRoot(t)
	for rel, text := range map[string]string{
		".git/config": "[core]\n", ".env": "SECRET=1\n", "go.mod": "module x\n", "web/package.json": "{}\n",
		"sprints/SPR-0001-one.md": "# one\n", "docs/wiki/page.md": "# page\n",
		"backlog/ABC-0001/.hidden.md": "x\n",
	} {
		path := filepath.Join(dir, filepath.FromSlash(rel))
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte(text), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	ticket := "/files/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md"
	for _, target := range []string{ticket, "/files/sprints/SPR-0001-one.md", "/files/docs/wiki/page.md"} {
		if w := get(h, target); w.Code != http.StatusOK {
			t.Errorf("%s: %d %s", target, w.Code, w.Body)
		}
	}
	for _, target := range []string{"/files/.git/config", "/files/.env", "/files/go.mod", "/files/web/package.json", "/files/backlog/ABC-0001/.hidden.md", "/files/.diskette/config.yml"} {
		if w := get(h, target); w.Code != http.StatusNotFound {
			t.Errorf("%s: %d %s", target, w.Code, w.Body)
		}
	}

	// A link inside a ticket folder that reaches the state folder is not found.
	if err := os.Symlink(filepath.Join(dir, ".diskette", "config.yml"), filepath.Join(dir, "backlog", "ABC-0001", "state.md")); err != nil {
		t.Skipf("symlinks unavailable: %v", err)
	}
	if w := get(h, "/files/backlog/ABC-0001/state.md"); w.Code != http.StatusNotFound {
		t.Errorf("link into the state folder: %d %s", w.Code, w.Body)
	}
}

func TestFilesRefuseAServeRootLinkedBackToTheProject(t *testing.T) {
	for name, link := range map[string]string{"wiki": "docs/wiki", "column": "done", "sprints": "sprints"} {
		t.Run(name, func(t *testing.T) {
			h, dir := openAtProjectRoot(t)
			for rel, text := range map[string]string{"go.mod": "module x\n", "web/package.json": "{}\n"} {
				path := filepath.Join(dir, filepath.FromSlash(rel))
				if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
					t.Fatal(err)
				}
				if err := os.WriteFile(path, []byte(text), 0o644); err != nil {
					t.Fatal(err)
				}
			}
			path := filepath.Join(dir, filepath.FromSlash(link))
			if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
				t.Fatal(err)
			}
			if err := os.RemoveAll(path); err != nil {
				t.Fatal(err)
			}
			if err := os.Symlink(dir, path); err != nil {
				t.Skipf("symlinks unavailable: %v", err)
			}
			for _, target := range []string{"/files/go.mod", "/files/web/package.json", "/files/" + link + "/go.mod"} {
				if w := get(h, target); w.Code != http.StatusNotFound {
					t.Errorf("%s: %d %s", target, w.Code, w.Body)
				}
			}
			if w := get(h, "/files/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md"); w.Code != http.StatusOK {
				t.Errorf("ticket file: %d %s", w.Code, w.Body)
			}
		})
	}
}

func TestFilesRefuseAFifoWithoutBlocking(t *testing.T) {
	h, dir := openAtProjectRoot(t)
	fifo := filepath.Join(dir, "backlog", "ABC-0001", "pipe.md")
	if err := syscall.Mkfifo(fifo, 0o644); err != nil {
		t.Skipf("fifo unavailable: %v", err)
	}
	done := make(chan int, 1)
	go func() { done <- get(h, "/files/backlog/ABC-0001/pipe.md").Code }()
	select {
	case code := <-done:
		if code != http.StatusNotFound {
			t.Errorf("fifo: %d", code)
		}
	case <-time.After(3 * time.Second):
		t.Fatal("the request for a fifo blocked")
	}
}
