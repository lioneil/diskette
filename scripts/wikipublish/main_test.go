package main

import (
	"os"
	"path/filepath"
	"slices"
	"testing"
)

func TestBuild(t *testing.T) {
	root := t.TempDir()
	for file, text := range map[string]string{
		"docs/wiki/home.md":               "---\npublish: true\n---\n# Diskette\n\nHome.\n",
		"docs/wiki/sidebar.md":            "---\npublish: true\n---\n- [Home](home.md)\n",
		"docs/wiki/footer.md":             "---\npublish: true\n---\nFooter.\n",
		"docs/wiki/guide/ticket-files.md": "---\r\npublish: true\r\n---\r\n# Ticket files\r\n\r\nFiles.\r\n",
		"docs/wiki/guide/getting-started.md": "---\npublish: true\n---\n# Getting started\n\n" +
			"[files](ticket-files.md#names), [notes](../notes.md), [code](../../../main.go)\n\n" +
			"![logo](../../logo.png)\n\n" +
			"```\n[files](ticket-files.md#names)\n```\n",
		"docs/wiki/notes.md":       "---\npublish: false\n---\n# Notes\n",
		"docs/wiki/plain.md":       "# Plain\n",
		"docs/wiki/.hidden/old.md": "---\npublish: true\n---\n# Old\n",
		"docs/logo.png":            "png",
		"main.go":                  "package main\n",
	} {
		path := filepath.Join(root, filepath.FromSlash(file))
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte(text), 0o644); err != nil {
			t.Fatal(err)
		}
	}

	out := filepath.Join(t.TempDir(), "out")
	written, err := build(root, out)
	if err != nil {
		t.Fatal(err)
	}
	want := []string{"Getting-started.md", "Home.md", "Ticket-files.md", "_Footer.md", "_Sidebar.md"}
	if !slices.Equal(written, want) {
		t.Fatalf("written = %v, want %v", written, want)
	}

	got, err := os.ReadFile(filepath.Join(out, "Getting-started.md"))
	if err != nil {
		t.Fatal(err)
	}
	page := "[files](https://github.com/lioneil/diskette/wiki/Ticket-files#names), " +
		"[notes](https://github.com/lioneil/diskette/blob/main/docs/wiki/notes.md), " +
		"[code](https://github.com/lioneil/diskette/blob/main/main.go)\n\n" +
		"![logo](https://raw.githubusercontent.com/lioneil/diskette/main/docs/logo.png)\n\n" +
		"```\n[files](ticket-files.md#names)\n```\n"
	if string(got) != page {
		t.Errorf("page = %q, want %q", got, page)
	}
}
