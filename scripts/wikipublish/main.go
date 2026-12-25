// Command wikipublish builds the copy of the wiki that is published on GitHub: the pages under docs/wiki whose front
// matter has publish: true. Run it from the repository root with a folder that is missing or empty:
//
//	go run ./scripts/wikipublish OUT
package main

import (
	"errors"
	"fmt"
	"io/fs"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"slices"
	"strings"
	"unicode"

	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
)

const (
	repository = "https://github.com/lioneil/diskette"
	wikiURL    = repository + "/wiki"
	rawURL     = "https://raw.githubusercontent.com/lioneil/diskette/main"
)

// fixedNames are the pages at the top of the wiki that GitHub knows by name. Every other page is named after its title.
var fixedNames = map[string]string{
	"docs/wiki/home.md":    "Home",
	"docs/wiki/sidebar.md": "_Sidebar",
	"docs/wiki/footer.md":  "_Footer",
}

// page is a page to publish. source is its path from the repository root, with forward slashes, and body is its text
// without the front matter and the title.
type page struct {
	source, name, body string
}

func main() {
	if len(os.Args) != 2 {
		fmt.Fprintln(os.Stderr, "usage: go run ./scripts/wikipublish OUT")
		os.Exit(2)
	}
	written, err := build(".", os.Args[1])
	if err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}
	for _, file := range written {
		fmt.Println(file)
	}
}

// build writes the published copy of the wiki of the project at root into the folder out, and returns the names of the
// files it wrote, in order. Every page is read and rewritten before the first file is written, so an error leaves
// nothing behind.
func build(root, out string) ([]string, error) {
	pages, err := read(root)
	if err != nil {
		return nil, err
	}
	// GitHub tells page names apart without their case, so two that differ only in case would be one page.
	names, sources := map[string]string{}, map[string]string{}
	for _, p := range pages {
		key := strings.ToLower(p.name)
		if other, ok := sources[key]; ok {
			return nil, fmt.Errorf("%s: it has the same page name as %s: %s", p.source, other, p.name)
		}
		sources[key] = p.source
		names[p.source] = p.name
	}
	files := map[string]string{}
	for _, p := range pages {
		text, err := relink(root, p, names)
		if err != nil {
			return nil, fmt.Errorf("%s: %w", p.source, err)
		}
		files[p.name+".md"] = text
	}

	entries, err := os.ReadDir(out)
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return nil, err
	}
	if len(entries) > 0 {
		return nil, fmt.Errorf("%s is not empty", out)
	}
	if err := os.MkdirAll(out, 0o755); err != nil {
		return nil, err
	}
	written := make([]string, 0, len(files))
	for name := range files {
		written = append(written, name)
	}
	slices.Sort(written)
	for _, name := range written {
		if err := os.WriteFile(filepath.Join(out, name), []byte(files[name]), 0o644); err != nil {
			return nil, err
		}
	}
	return written, nil
}

// read lists the pages to publish. A page is published only when its front matter says so, which keeps a new page in
// the repository until someone decides otherwise. A dotted name is not part of the wiki,
// and a symlink could reach a file outside it, so both are passed over.
func read(root string) ([]page, error) {
	wiki := filepath.Join(root, "docs", "wiki")
	var pages []page
	err := filepath.WalkDir(wiki, func(file string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if file != wiki && strings.HasPrefix(d.Name(), ".") {
			if d.IsDir() {
				return filepath.SkipDir
			}
			return nil
		}
		if !d.Type().IsRegular() || !strings.HasSuffix(d.Name(), ".md") {
			return nil
		}
		data, err := os.ReadFile(file)
		if err != nil {
			return err
		}
		doc, err := store.Parse(data)
		if errors.Is(err, store.ErrNoFrontmatter) {
			return nil
		}
		if err != nil {
			return err
		}
		if !strings.EqualFold(doc.Get("publish"), "true") {
			return nil
		}
		rel, err := filepath.Rel(root, file)
		if err != nil {
			return err
		}
		p := page{source: filepath.ToSlash(rel)}
		if p.name, p.body, err = name(p.source, doc.Body); err != nil {
			return fmt.Errorf("%s: %w", p.source, err)
		}
		pages = append(pages, p)
		return nil
	})
	return pages, err
}

// name returns the published name of a page and its body without the title, which GitHub draws from the name. The
// sidebar and the footer need no title.
func name(source, body string) (string, string, error) {
	body = strings.TrimLeft(body, "\n")
	first, rest, _ := strings.Cut(body, "\n")
	title := ""
	if strings.HasPrefix(first, "# ") {
		title = mdlink.Title(first)
	}
	if title != "" {
		body = strings.TrimLeft(rest, "\n")
	}
	fixed := fixedNames[source]
	if fixed == "_Sidebar" || fixed == "_Footer" {
		return fixed, body, nil
	}
	if title == "" {
		return "", "", errors.New(`the page must start with "# Title"`)
	}
	if fixed != "" {
		return fixed, body, nil
	}
	// The name is the page's file name and its address, so it holds nothing that either would change.
	if strings.ContainsFunc(title, func(r rune) bool {
		return !unicode.IsLetter(r) && !unicode.IsDigit(r) && r != ' ' && r != '-'
	}) {
		return "", "", fmt.Errorf("the title may hold letters, digits, spaces and hyphens only: %s", title)
	}
	return strings.ReplaceAll(title, " ", "-"), body, nil
}

// relink rewrites the relative links of a page to full addresses, since the published copy is in another repository.
// names maps the source of each published page to its name.
func relink(root string, p page, names map[string]string) (string, error) {
	var b strings.Builder
	last := 0
	for _, l := range mdlink.Find(p.body) {
		if !mdlink.IsRelative(l.Target) {
			continue
		}
		file, suffix := mdlink.Split(l.Target)
		if file == "" {
			continue
		}
		if decoded, err := url.PathUnescape(file); err == nil {
			file = decoded
		}
		target := path.Join(path.Dir(p.source), file)
		if target == ".." || strings.HasPrefix(target, "../") {
			return "", fmt.Errorf("the link leaves the repository: %s", l.Target)
		}
		info, err := os.Stat(filepath.Join(root, filepath.FromSlash(target)))
		if err != nil {
			return "", fmt.Errorf("the link's file is missing: %s", l.Target)
		}
		escaped := ""
		if target != "." {
			escaped = (&url.URL{Path: "/" + target}).EscapedPath()
		}
		var address string
		switch published, ok := names[target]; {
		case l.Open >= 0 && p.body[l.Open] == '!':
			address = rawURL + escaped
		case ok && published == "Home":
			address = wikiURL
		case ok:
			address = wikiURL + "/" + published
		case info.IsDir():
			address = repository + "/tree/main" + escaped
		default:
			address = repository + "/blob/main" + escaped
		}
		b.WriteString(p.body[last:l.Start])
		b.WriteString(address + suffix)
		last = l.End
	}
	b.WriteString(p.body[last:])
	return b.String(), nil
}
