package httpserver_test

import (
	"net/http"
	"strings"
	"testing"
	"testing/fstest"
)

func TestAssetsPickAVariantAndCacheHashedFilesForever(t *testing.T) {
	_, h := open(t, fstest.MapFS{
		"index.html":            {Data: []byte("<!doctype html><title>Board</title>")},
		"assets/app-1a2b.js":    {Data: []byte("console.log(1)")},
		"assets/app-1a2b.js.br": {Data: []byte("brotli bytes")},
		"assets/app-1a2b.js.gz": {Data: []byte("gzip bytes")},
		"favicon.svg":           {Data: []byte("<svg/>")},
	})
	for _, c := range []struct{ accept, body, encoding string }{
		{"br, gzip", "brotli bytes", "br"},
		{"gzip, deflate", "gzip bytes", "gzip"},
		{"", "console.log(1)", ""},
	} {
		w := get(h, "/assets/app-1a2b.js", "Accept-Encoding", c.accept)
		if w.Code != http.StatusOK || w.Body.String() != c.body || w.Header().Get("Content-Encoding") != c.encoding {
			t.Errorf("%q: %d %q %q", c.accept, w.Code, w.Body, w.Header().Get("Content-Encoding"))
		}
		if w.Header().Get("Content-Type") != "text/javascript; charset=utf-8" || w.Header().Get("Vary") != "Accept-Encoding" || w.Header().Get("Cache-Control") != "public, max-age=31536000, immutable" {
			t.Errorf("%q headers: %v", c.accept, w.Header())
		}
	}
	if w := get(h, "/favicon.svg"); w.Body.String() != "<svg/>" || w.Header().Get("Cache-Control") != "no-cache" || w.Header().Get("Vary") != "" {
		t.Errorf("unhashed file: %q %v", w.Body, w.Header())
	}
	for _, target := range []string{"/", "/board/ABC-0001", "/assets/gone.js"} {
		w := get(h, target)
		if w.Code != http.StatusOK || w.Body.String() != "<!doctype html><title>Board</title>" || w.Header().Get("Content-Type") != "text/html; charset=utf-8" || w.Header().Get("Cache-Control") != "no-cache" {
			t.Errorf("%s: %d %q %v", target, w.Code, w.Body, w.Header())
		}
	}
}

func TestABuildWithoutTheBoardNamesMakeWeb(t *testing.T) {
	_, h := open(t, fstest.MapFS{".gitkeep": {}})
	if w := get(h, "/board"); w.Code != http.StatusOK || !strings.Contains(w.Body.String(), "<code>make web</code>") || w.Header().Get("Content-Type") != "text/html; charset=utf-8" {
		t.Errorf("page: %d %q %s", w.Code, w.Header().Get("Content-Type"), w.Body)
	}
	if w := get(h, "/api/meta"); w.Code != http.StatusOK {
		t.Errorf("api: %d", w.Code)
	}
}
