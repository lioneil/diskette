package httpserver

import (
	"bytes"
	"io/fs"
	"mime"
	"net/http"
	"path"
	"strings"
	"time"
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
	name := strings.TrimPrefix(r.URL.Path, "/")
	if !isFile(s.assets, name) {
		name = "index.html"
	}
	if !isFile(s.assets, name) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-cache")
		_, _ = w.Write([]byte(missingBuild))
		return
	}
	file := name
	for _, enc := range encodings {
		if !isFile(s.assets, name+enc.ext) {
			continue
		}
		w.Header().Set("Vary", "Accept-Encoding")
		if file == name && accepts(r.Header.Get("Accept-Encoding"), enc.name) {
			file = name + enc.ext
			w.Header().Set("Content-Encoding", enc.name)
		}
	}
	data, err := fs.ReadFile(s.assets, file)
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
	http.ServeContent(w, r, name, time.Time{}, bytes.NewReader(data))
}

// isFile reports whether name is a file in fsys.
func isFile(fsys fs.FS, name string) bool {
	if !fs.ValidPath(name) {
		return false
	}
	info, err := fs.Stat(fsys, name)
	return err == nil && !info.IsDir()
}

// accepts reports whether an Accept-Encoding header names encoding. Quality values are not weighed.
func accepts(header, encoding string) bool {
	for _, part := range strings.Split(header, ",") {
		token, _, _ := strings.Cut(part, ";")
		if strings.TrimSpace(token) == encoding {
			return true
		}
	}
	return false
}
