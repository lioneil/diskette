package httpserver

import (
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
)

// file serves a project file under the link roots, so the board can show documents and images and follow relative
// links. Any other path, a path through a folder or file whose name starts with a dot (.diskette, .git, .env) and a
// folder are not found. When the tickets root is the project folder, only the column folders, the sprint files and
// docs/wiki are served. The headers keep an SVG or HTML file opened on its own from running script with the board's
// origin, and no-cache lets an edited document show on its next fetch.
func (s *Server) file(w http.ResponseWriter, r *http.Request) {
	rel := r.PathValue("path")
	missing := fail.New(fail.NotFound, "no file "+rel, "")
	local, err := filepath.Localize(rel)
	if err != nil || dotted(rel) {
		writeError(w, missing)
		return
	}
	s.mu.Lock()
	cfg := s.svc.Config()
	s.mu.Unlock()
	// Symlinks are resolved on both sides, so a link that leaves a root or reaches a dotted path is not found.
	path, err := filepath.EvalSymlinks(filepath.Join(cfg.Dir, local))
	if err != nil {
		writeError(w, missing)
		return
	}
	project, err := filepath.EvalSymlinks(cfg.Dir)
	if err != nil {
		writeError(w, missing)
		return
	}
	// A root outside the project folder is not covered by this check; the request path was checked above.
	if inProject, err := filepath.Rel(project, path); err == nil && !strings.HasPrefix(inProject, "..") && dotted(filepath.ToSlash(inProject)) {
		writeError(w, missing)
		return
	}
	inside := false
	for _, root := range serveRoots(cfg, project) {
		inside = inside || within(path, root)
	}
	if !inside {
		writeError(w, missing)
		return
	}
	// A pipe or device would block the open, so only a regular file is opened.
	if info, err := os.Stat(path); err != nil || !info.Mode().IsRegular() {
		writeError(w, missing)
		return
	}
	f, err := os.Open(path)
	if err != nil {
		writeError(w, missing)
		return
	}
	defer f.Close()
	// Checked again on the open file, in case the path was swapped between the Stat above and the Open.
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

// dotted reports whether a slash-separated path has a segment starting with a dot.
func dotted(rel string) bool {
	for _, seg := range strings.Split(rel, "/") {
		if strings.HasPrefix(seg, ".") {
			return true
		}
	}
	return false
}

// serveRoots are the folders /files/ may serve from: the link roots, narrowed when the tickets root is the project
// folder itself to the column folders, the sprint files and docs/wiki, so the rest of the project stays private.
func serveRoots(cfg *config.Config, project string) []string {
	tickets, err := filepath.EvalSymlinks(cfg.TicketsDir())
	if err != nil || tickets != project {
		return cfg.LinkRoots()
	}
	candidates := []string{filepath.Join(project, "sprints"), filepath.Join(project, "docs", "wiki")}
	for _, column := range cfg.Workflow.Columns {
		candidates = append(candidates, filepath.Join(project, column))
	}
	// A folder that is a link back to the project folder, or to one holding it, would serve everything the narrowing
	// keeps private, so it is dropped.
	var roots []string
	for _, root := range candidates {
		if resolved, err := filepath.EvalSymlinks(root); err == nil && (resolved == project || strings.HasPrefix(project, resolved+string(filepath.Separator))) {
			continue
		}
		roots = append(roots, root)
	}
	return roots
}

// within reports whether path, once symlinks in both are resolved, is strictly inside dir. A dir that does not exist
// contains nothing.
func within(path, dir string) bool {
	resolved, err := filepath.EvalSymlinks(dir)
	return err == nil && strings.HasPrefix(path, resolved+string(filepath.Separator))
}
