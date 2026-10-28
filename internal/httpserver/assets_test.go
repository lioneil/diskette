package httpserver_test

import (
	"bytes"
	"compress/gzip"
	"net/http"
	"net/http/httptest"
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
		{"br;q=0, gzip", "gzip bytes", "gzip"},
		{"gzip;q=0", "console.log(1)", ""},
		{"br;q=0.000, gzip;q=0.5", "gzip bytes", "gzip"},
		{"BR", "brotli bytes", "br"},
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
	for _, target := range []string{"/", "/board/ABC-0001", "/assets/gone.js", "/assets/app-1a2b.js.br", "/assets/app-1a2b.js.gz"} {
		w := get(h, target)
		if w.Code != http.StatusOK || w.Body.String() != "<!doctype html><title>Board</title>" || w.Header().Get("Content-Type") != "text/html; charset=utf-8" || w.Header().Get("Cache-Control") != "no-cache" || w.Header().Get("Content-Encoding") != "" {
			t.Errorf("%s: %d %q %v", target, w.Code, w.Body, w.Header())
		}
	}
}

func TestAssetsServeAFileThatOnlyExistsCompressed(t *testing.T) {
	var gz bytes.Buffer
	zw := gzip.NewWriter(&gz)
	_, _ = zw.Write([]byte("console.log(1)"))
	_ = zw.Close()
	_, h := open(t, fstest.MapFS{
		"index.html":            {Data: []byte("<!doctype html><title>Board</title>")},
		"assets/app-1a2b.js.br": {Data: []byte("brotli bytes")},
		"assets/app-1a2b.js.gz": {Data: gz.Bytes()},
	})
	for _, c := range []struct{ accept, body, encoding string }{
		{"br, gzip", "brotli bytes", "br"},
		{"gzip", gz.String(), "gzip"},
		{"", "console.log(1)", ""},
		{"br;q=0, gzip;q=0", "console.log(1)", ""},
	} {
		w := get(h, "/assets/app-1a2b.js", "Accept-Encoding", c.accept)
		if w.Code != http.StatusOK || w.Body.String() != c.body || w.Header().Get("Content-Encoding") != c.encoding {
			t.Errorf("%q: %d %q %q", c.accept, w.Code, w.Body, w.Header().Get("Content-Encoding"))
		}
		if w.Header().Get("Content-Type") != "text/javascript; charset=utf-8" || w.Header().Get("Vary") != "Accept-Encoding" || w.Header().Get("Cache-Control") != "public, max-age=31536000, immutable" {
			t.Errorf("%q headers: %v", c.accept, w.Header())
		}
	}
	r := httptest.NewRequest(http.MethodHead, "/assets/app-1a2b.js", nil)
	r.Host = "127.0.0.1:7700"
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	if w.Code != http.StatusOK || w.Body.Len() != 0 || w.Header().Get("Content-Encoding") != "" {
		t.Errorf("HEAD: %d %q %v", w.Code, w.Body, w.Header())
	}
}

func TestAssetsAnswerOnlyGetAndHead(t *testing.T) {
	_, h := open(t, fstest.MapFS{"index.html": {Data: []byte("<title>Board</title>")}})
	r := httptest.NewRequest(http.MethodPost, "/board", nil)
	r.Host = "127.0.0.1:7700"
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	want := `{"error":{"code":"method_not_allowed","message":"method not allowed"}}` + "\n"
	if w.Code != http.StatusMethodNotAllowed || w.Header().Get("Allow") != "GET, HEAD" || w.Body.String() != want {
		t.Errorf("POST: %d %v %q", w.Code, w.Header(), w.Body)
	}
	r = httptest.NewRequest(http.MethodHead, "/board", nil)
	r.Host = "127.0.0.1:7700"
	w = httptest.NewRecorder()
	h.ServeHTTP(w, r)
	if w.Code != http.StatusOK {
		t.Errorf("HEAD: %d", w.Code)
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
