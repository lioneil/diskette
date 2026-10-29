package httpserver_test

import (
	"bytes"
	"compress/gzip"
	"errors"
	"io/fs"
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
	for _, target := range []string{"/", "/board/ABC-0001", "/gone.js"} {
		w := get(h, target)
		if w.Code != http.StatusOK || w.Body.String() != "<!doctype html><title>Board</title>" || w.Header().Get("Content-Type") != "text/html; charset=utf-8" || w.Header().Get("Cache-Control") != "no-cache" || w.Header().Get("Content-Encoding") != "" {
			t.Errorf("%s: %d %q %v", target, w.Code, w.Body, w.Header())
		}
	}
	// A missing file under assets/, such as a lazy chunk of an older build, is not found rather than the page, which
	// the browser would reject as the wrong type.
	for _, target := range []string{"/assets/gone.js", "/assets/app-1a2b.js.br", "/assets/app-1a2b.js.gz"} {
		w := get(h, target)
		want := `{"error":{"code":"not_found","message":"no file ` + strings.TrimPrefix(target, "/") + `"}}` + "\n"
		if w.Code != http.StatusNotFound || w.Body.String() != want || w.Header().Get("Cache-Control") == "public, max-age=31536000, immutable" {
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

func gzipped(payload string) []byte {
	var gz bytes.Buffer
	zw := gzip.NewWriter(&gz)
	_, _ = zw.Write([]byte(payload))
	_ = zw.Close()
	return gz.Bytes()
}

func TestAssetsRefuseACorruptCompressedFile(t *testing.T) {
	payload := strings.Repeat("console.log(1);\n", 200)
	whole := gzipped(payload)
	flipped := append([]byte(nil), whole...)
	flipped[len(flipped)-6] ^= 0xff
	for name, data := range map[string][]byte{"truncated": whole[:len(whole)-10], "checksum": flipped} {
		_, h := open(t, fstest.MapFS{
			"index.html":            {Data: []byte("<title>Board</title>")},
			"assets/app-1a2b.js.gz": {Data: data},
		})
		w := get(h, "/assets/app-1a2b.js")
		if w.Code != http.StatusInternalServerError || strings.Contains(w.Body.String(), "console.log") || !strings.Contains(w.Body.String(), `"error"`) {
			t.Errorf("%s: %d %q", name, w.Code, w.Body)
		}
		if cc := w.Header().Get("Cache-Control"); strings.Contains(cc, "immutable") || strings.Contains(cc, "max-age") {
			t.Errorf("%s: error response is cacheable: %q", name, cc)
		}
	}
}

// unreadable lists its files but fails to open the named one.
type unreadable struct {
	files fstest.MapFS
	name  string
}

func (u unreadable) Open(name string) (fs.File, error) {
	if name == u.name {
		return nil, errors.New("disk fault")
	}
	return u.files.Open(name)
}

func (u unreadable) Stat(name string) (fs.FileInfo, error) { return fs.Stat(u.files, name) }

func TestAssetsKeepCachingOffAReadFailure(t *testing.T) {
	both := fstest.MapFS{
		"index.html":            {Data: []byte("<title>Board</title>")},
		"assets/app-1a2b.js.br": {Data: []byte("brotli bytes")},
		"assets/app-1a2b.js.gz": {Data: gzipped("console.log(1)")},
	}
	raw := fstest.MapFS{
		"index.html":         {Data: []byte("<title>Board</title>")},
		"assets/app-1a2b.js": {Data: []byte("console.log(1)")},
	}
	for _, c := range []struct {
		files        fstest.MapFS
		fail, accept string
	}{
		{both, "assets/app-1a2b.js.br", "br"},
		{both, "assets/app-1a2b.js.gz", "gzip"},
		{both, "assets/app-1a2b.js.gz", ""},
		{raw, "assets/app-1a2b.js", ""},
	} {
		_, h := open(t, unreadable{c.files, c.fail})
		w := get(h, "/assets/app-1a2b.js", "Accept-Encoding", c.accept)
		if w.Code != http.StatusInternalServerError {
			t.Errorf("%s: %d %q", c.fail, w.Code, w.Body)
		}
		if cc := w.Header().Get("Cache-Control"); cc != "" {
			t.Errorf("%s: Cache-Control %q on an error", c.fail, cc)
		}
		if w.Header().Get("Content-Encoding") != "" {
			t.Errorf("%s: Content-Encoding on an error: %v", c.fail, w.Header())
		}
	}
}

func TestAssetsAnswerHeadOfACompressedOnlyFileWithTheInflatedLength(t *testing.T) {
	_, h := open(t, fstest.MapFS{
		"index.html":            {Data: []byte("<title>Board</title>")},
		"assets/app-1a2b.js.br": {Data: []byte("brotli bytes")},
		"assets/app-1a2b.js.gz": {Data: gzipped("console.log(1)")},
	})
	r := httptest.NewRequest(http.MethodHead, "/assets/app-1a2b.js", nil)
	r.Host = "127.0.0.1:7700"
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	if w.Code != http.StatusOK || w.Body.Len() != 0 || w.Header().Get("Content-Type") != "text/javascript; charset=utf-8" || w.Header().Get("Content-Length") != "14" {
		t.Errorf("HEAD: %d %q %v", w.Code, w.Body, w.Header())
	}
}

func TestAssetsFallBackWhenOnlyBrotliExistsAndTheClientTakesNeither(t *testing.T) {
	_, h := open(t, fstest.MapFS{
		"index.html": {Data: []byte("<title>Board</title>")},
		"app.js.br":  {Data: []byte("brotli bytes")},
	})
	if w := get(h, "/app.js"); w.Code != http.StatusOK || w.Body.String() != "<title>Board</title>" || w.Header().Get("Cache-Control") != "no-cache" {
		t.Errorf("%d %q %v", w.Code, w.Body, w.Header())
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
	if w := get(h, "/api/v1/meta"); w.Code != http.StatusOK {
		t.Errorf("api: %d", w.Code)
	}
}
