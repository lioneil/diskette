package domain

import (
	"os"
	"path/filepath"
	"slices"
	"testing"

	"github.com/lioneil/diskette/internal/fail"
)

func TestWikiRefusesAPathThatLeavesTheWiki(t *testing.T) {
	s := setup(t)
	wiki := s.cfg.WikiDir()
	for _, name := range []string{"page.md", ".hidden.md", ".git/config.md", "../secret.md"} {
		writeFile(t, s, "docs/wiki/"+name, "# private\n")
	}
	refused := []string{"", "..", "../secret", "a/../page", "a//page", "./page", "page/", "/page", ".hidden", ".missing", ".git/config", `a\page`}
	links := map[string]string{"leaves": filepath.Join(wiki, "..", "secret.md"), "disguised": filepath.Join(wiki, ".hidden.md")}
	for name, target := range links {
		if err := os.Symlink(target, filepath.Join(wiki, name+".md")); err != nil {
			t.Logf("symlinks unavailable: %v", err)
			continue
		}
		refused = append(refused, name)
	}
	for _, page := range refused {
		got, err := s.WikiPage(page)
		if err == nil || fail.As(err).Kind != fail.Validation || got.Content != "" {
			t.Errorf("%q: %+v %v", page, got, err)
		}
	}
	pages, err := s.WikiPages()
	var listed []string
	for _, p := range pages {
		listed = append(listed, p.Path)
	}
	if err != nil || !slices.Equal(listed, []string{"page"}) {
		t.Errorf("listed %v %v", listed, err)
	}
}

func TestWikiLinkedToTheProjectOrADottedFolderHasNoPages(t *testing.T) {
	for _, target := range []string{".", "..", ".private"} {
		s := setup(t)
		writeFile(t, s, ".private/page.md", "# private\n")
		writeFile(t, s, "page.md", "# private\n")
		wiki := s.cfg.WikiDir()
		if err := os.MkdirAll(filepath.Dir(wiki), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.RemoveAll(wiki); err != nil {
			t.Fatal(err)
		}
		if err := os.Symlink(filepath.Join(s.cfg.Dir, target), wiki); err != nil {
			t.Skipf("symlinks unavailable: %v", err)
		}
		pages, err := s.WikiPages()
		if err != nil || len(pages) != 0 {
			t.Errorf("%s: listed %v %v", target, pages, err)
		}
		if got, err := s.WikiPage("page"); err == nil || fail.As(err).Kind != fail.NotFound || got.Content != "" {
			t.Errorf("%s: %+v %v", target, got, err)
		}
	}
}
