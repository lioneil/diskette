package httpserver

import (
	"bytes"
	"compress/gzip"
	"io"
	"io/fs"
	"mime"
	"net/http"
	"path"
	"strconv"
	"strings"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
)

// missingBuild is every page of a binary built without the front end, which still serves the API.
const missingBuild = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>diskette</title>
<p>This diskette was built without its web board. Run <code>make web</code> in the diskette source folder, then build diskette again.</p>
</html>
`

// The system's own table of file types decides what mime.TypeByExtension answers, and Windows keeps it in the registry,
// where .js is application/javascript. These are set here so every system serves the scripts, stylesheets, JSON and SVG files with the same types.
func init() {
	for ext, typ := range map[string]string{
		".js":   "text/javascript; charset=utf-8",
		".mjs":  "text/javascript; charset=utf-8",
		".css":  "text/css; charset=utf-8",
		".json": "application/json",
		".svg":  "image/svg+xml",
	} {
		if err := mime.AddExtensionType(ext, typ); err != nil {
			panic(err)
		}
	}
}

// encodings are the precompressed variants the build writes beside a file, in the order they are preferred.
var encodings = []struct{ ext, name string }{{".br", "br"}, {".gz", "gzip"}}

// asset serves the built SPA. A file in assets is served as is, or as its Brotli or gzip variant when the browser
// takes one. Any other path gets index.html, so a deep link such as /board/ABC-0001 loads the app. The hashed files
// under assets/ never change and are cached for a year; everything else is revalidated on each load.
func (s *Server) asset(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		w.Header().Set("Allow", "GET, HEAD")
		writeJSON(w, http.StatusMethodNotAllowed, api.ErrorEnvelope{Error: api.Error{Code: "method_not_allowed", Message: "method not allowed"}})
		return
	}
	name := strings.TrimPrefix(r.URL.Path, "/")
	accept := r.Header.Get("Accept-Encoding")
	file, encoding, ok := "", "", false
	if !isVariant(name) {
		file, encoding, ok = s.pick(w, name, accept)
	}
	if !ok {
		// A missing hashed file is an error, not the page: the browser would reject the page as the wrong type.
		if strings.HasPrefix(name, "assets/") {
			writeError(w, fail.New(fail.NotFound, "no file "+name, ""))
			return
		}
		name = "index.html"
		if file, encoding, ok = s.pick(w, name, accept); !ok {
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.Header().Set("Cache-Control", "no-cache")
			_, _ = w.Write([]byte(missingBuild))
			return
		}
	}
	data, err := fs.ReadFile(s.assets, file)
	if err == nil && encoding == "inflate" {
		data, err = gunzip(data)
		encoding = ""
	}
	if err != nil {
		writeError(w, err)
		return
	}
	if t := mime.TypeByExtension(path.Ext(name)); t != "" {
		w.Header().Set("Content-Type", t)
	}
	if strings.HasPrefix(name, "assets/") {
		w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	} else {
		w.Header().Set("Cache-Control", "no-cache")
	}
	if encoding != "" {
		w.Header().Set("Content-Encoding", encoding)
	}
	http.ServeContent(w, r, name, time.Time{}, bytes.NewReader(data))
}

// pick chooses the file to send for name: its Brotli or gzip copy when the client takes one, else the file itself,
// else its gzip copy to inflate (the encoding "inflate"). It marks a response that varies by encoding. ok is false
// when nothing in the build can answer name.
func (s *Server) pick(w http.ResponseWriter, name, accept string) (file, encoding string, ok bool) {
	for _, enc := range encodings {
		if !isFile(s.assets, name+enc.ext) {
			continue
		}
		w.Header().Set("Vary", "Accept-Encoding")
		if encoding == "" && accepts(accept, enc.name) {
			file, encoding = name+enc.ext, enc.name
		}
	}
	switch {
	case encoding != "":
	case isFile(s.assets, name):
		file = name
	case isFile(s.assets, name+".gz"):
		file, encoding = name+".gz", "inflate"
	default:
		return "", "", false
	}
	return file, encoding, true
}

// gunzip inflates data whole, so a truncated or corrupt file fails before any byte is sent.
func gunzip(data []byte) ([]byte, error) {
	zr, err := gzip.NewReader(bytes.NewReader(data))
	if err != nil {
		return nil, err
	}
	defer zr.Close()
	return io.ReadAll(zr)
}

// isFile reports whether name is a file in fsys.
func isFile(fsys fs.FS, name string) bool {
	if !fs.ValidPath(name) {
		return false
	}
	info, err := fs.Stat(fsys, name)
	return err == nil && !info.IsDir()
}

// isVariant reports whether name is a precompressed variant, which is only ever served in place of its original.
func isVariant(name string) bool {
	for _, enc := range encodings {
		if strings.HasSuffix(name, enc.ext) {
			return true
		}
	}
	return false
}

// accepts reports whether an Accept-Encoding header allows encoding: it names it, in any case, with a quality other
// than zero. Quality values are not weighed against each other.
func accepts(header, encoding string) bool {
	for _, part := range strings.Split(header, ",") {
		token, params, _ := strings.Cut(part, ";")
		if !strings.EqualFold(strings.TrimSpace(token), encoding) {
			continue
		}
		accepted := true
		for _, param := range strings.Split(params, ";") {
			key, value, _ := strings.Cut(param, "=")
			if strings.EqualFold(strings.TrimSpace(key), "q") {
				q, err := strconv.ParseFloat(strings.TrimSpace(value), 64)
				accepted = err != nil || q != 0
			}
		}
		if accepted {
			return true
		}
	}
	return false
}
