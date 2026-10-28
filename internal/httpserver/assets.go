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
)

// missingBuild is every page of a binary built without the front end, which still serves the API.
const missingBuild = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>diskette</title>
<p>This diskette was built without its web board. Run <code>make web</code> in the diskette source folder, then build diskette again.</p>
</html>
`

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
	if isVariant(name) || !hasFile(s.assets, name) {
		name = "index.html"
	}
	if !hasFile(s.assets, name) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-cache")
		_, _ = w.Write([]byte(missingBuild))
		return
	}
	file, encoding := "", ""
	for _, enc := range encodings {
		if !isFile(s.assets, name+enc.ext) {
			continue
		}
		w.Header().Set("Vary", "Accept-Encoding")
		if encoding == "" && accepts(r.Header.Get("Accept-Encoding"), enc.name) {
			file, encoding = name+enc.ext, enc.name
		}
	}
	if encoding == "" && isFile(s.assets, name) {
		file = name
	}
	if t := mime.TypeByExtension(path.Ext(name)); t != "" {
		w.Header().Set("Content-Type", t)
	}
	if strings.HasPrefix(name, "assets/") {
		w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	} else {
		w.Header().Set("Cache-Control", "no-cache")
	}
	if file == "" {
		s.inflate(w, r, name+".gz")
		return
	}
	data, err := fs.ReadFile(s.assets, file)
	if err != nil {
		writeError(w, err)
		return
	}
	if encoding != "" {
		w.Header().Set("Content-Encoding", encoding)
	}
	http.ServeContent(w, r, name, time.Time{}, bytes.NewReader(data))
}

// inflate serves a gzip file to a client that takes no compressed coding, as plain bytes of unknown length.
func (s *Server) inflate(w http.ResponseWriter, r *http.Request, name string) {
	f, err := s.assets.Open(name)
	if err != nil {
		writeError(w, err)
		return
	}
	defer f.Close()
	zr, err := gzip.NewReader(f)
	if err != nil {
		writeError(w, err)
		return
	}
	defer zr.Close()
	w.WriteHeader(http.StatusOK)
	if r.Method != http.MethodHead {
		_, _ = io.Copy(w, zr)
	}
}

// hasFile reports whether name is a file in the build, as itself or as a compressed copy of itself.
func hasFile(fsys fs.FS, name string) bool {
	return isFile(fsys, name) || isFile(fsys, name+".gz") || isFile(fsys, name+".br")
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
