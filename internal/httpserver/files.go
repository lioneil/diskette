package httpserver

import (
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/lioneil/diskette/internal/fail"
)

// file serves a project file under the link roots, so the board can show documents and images and follow relative
// links. Any other path, the .diskette folder and a folder are not found. The headers keep an SVG or HTML file opened
// on its own from running script with the board's origin, and no-cache lets an edited document show on its next
// fetch.
func (s *Server) file(w http.ResponseWriter, r *http.Request) {
	rel := r.PathValue("path")
	missing := fail.New(fail.NotFound, "no file "+rel, "")
	local, err := filepath.Localize(rel)
	if err != nil || strings.EqualFold(strings.SplitN(rel, "/", 2)[0], ".diskette") {
		writeError(w, missing)
		return
	}
	s.mu.Lock()
	cfg := s.svc.Config()
	s.mu.Unlock()
	// Symlinks are resolved on both sides, so a link that leaves a root or reaches the state folder is not found.
	path, err := filepath.EvalSymlinks(filepath.Join(cfg.Dir, local))
	if err != nil || within(path, filepath.Join(cfg.Dir, ".diskette")) {
		writeError(w, missing)
		return
	}
	inside := false
	for _, root := range cfg.LinkRoots() {
		inside = inside || within(path, root)
	}
	if !inside {
		writeError(w, missing)
		return
	}
	f, err := os.Open(path)
	if err != nil {
		writeError(w, missing)
		return
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil || !info.Mode().IsRegular() {
		writeError(w, missing)
		return
	}
	if filepath.Ext(path) == ".md" {
		w.Header().Set("Content-Type", "text/markdown; charset=utf-8")
	}
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Content-Security-Policy", "sandbox")
	w.Header().Set("Cache-Control", "no-cache")
	http.ServeContent(w, r, info.Name(), info.ModTime(), f)
}

// within reports whether path, once symlinks in both are resolved, is strictly inside dir. A dir that does not exist
// contains nothing.
func within(path, dir string) bool {
	resolved, err := filepath.EvalSymlinks(dir)
	return err == nil && strings.HasPrefix(path, resolved+string(filepath.Separator))
}
