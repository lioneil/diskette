package domain

import (
	"os"
	"path/filepath"
	"slices"
	"testing"

	"github.com/lioneil/diskette/internal/fail"
)

func TestWikiPagesAreTitledAndOrderedByPagePath(t *testing.T) {
	s := setup(t)
	cases := []struct{ page, text, title string }{
		{"a", "# Plain\n", "Plain"},
		{"a-b", "\ufeff#\tTabbed ##\r\n", "Tabbed"},
		{"c/bare", "## Second level\n", "bare"},
		{"c/closing", "   # C#\n", "C#"},
		{"c/code", "```\n# fenced\n```\n<!--\n# commented\n-->\n    # indented\n# With `code`\n", "With `code`"},
		{"c/empty", "#\n# #\n#none\n# Later\n", "Later"},
		{"home", "", "home"},
	}
	for _, c := range cases {
		writeFile(t, s, "docs/wiki/"+c.page+".md", c.text)
	}
	pages, err := s.WikiPages()
	if err != nil || len(pages) != len(cases) {
		t.Fatalf("%v %v", pages, err)
	}
	for i, c := range cases {
		if p := pages[i]; p.Path != c.page || p.Title != c.title || p.Reserved != (c.page == "home") {
			t.Errorf("page %d: %+v, want %s titled %q", i, p, c.page, c.title)
		}
	}
}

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
