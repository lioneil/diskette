package domain

import (
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"runtime"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

func TestWritePageNeverOverwritesAChange(t *testing.T) {
	s := setup(t)
	page, err := s.WritePage("work/onboarding", "# One", "")
	if err != nil {
		t.Fatal(err)
	}
	for _, name := range []string{"work/onboarding", "Work/Onboarding"} {
		if _, err := s.WritePage(name, "# Two", ""); err == nil || fail.As(err).Kind != fail.Conflict {
			t.Errorf("create %s over a page: %v", name, err)
		}
	}
	file := filepath.Join(s.cfg.WikiDir(), "work", "onboarding.md")
	writeFile(t, s, "docs/wiki/work/onboarding.md", "# Theirs\n")
	if _, err := s.WritePage("work/onboarding", "# Two", page.Hash); err == nil || fail.As(err).Kind != fail.Conflict {
		t.Errorf("a stale hash: %v", err)
	}
	if data, err := os.ReadFile(file); err != nil || string(data) != "# Theirs\n" {
		t.Errorf("after a stale hash: %q %v", data, err)
	}
	if err := os.Remove(file); err != nil {
		t.Fatal(err)
	}
	if _, err := s.WritePage("work/onboarding", "# Two", page.Hash); err == nil || fail.As(err).Kind != fail.Conflict {
		t.Errorf("a hash for a page that is gone: %v", err)
	}
	if _, err := os.Lstat(file); !os.IsNotExist(err) {
		t.Errorf("a page that is gone was written: %v", err)
	}
}

func TestRestorePageKeepsItsPathAndNeverOverwrites(t *testing.T) {
	s := setup(t)
	if _, err := s.WritePage("Q&A", "# Mine", ""); err == nil || fail.As(err).Kind != fail.Validation {
		t.Errorf("a plain create of Q&A: %v", err)
	}
	names := []string{"Q&A", "work/notes (old)"}
	for _, name := range names {
		if page, err := s.RestorePage(name, "# Mine"); err != nil || page.Path != name {
			t.Errorf("restore %s: %q %v", name, page.Path, err)
		}
	}
	writeFile(t, s, "docs/wiki/Q&A.md", "# Theirs\n")
	for _, name := range []string{"Q&A", "q&a"} {
		page, err := s.RestorePage(name, "# Mine")
		if err == nil || fail.As(err).Kind != fail.Conflict || page.Content != "# Theirs\n" {
			t.Errorf("restore %s over a page: %q %v", name, page.Content, err)
		}
	}
	if data, err := os.ReadFile(filepath.Join(s.cfg.WikiDir(), "Q&A.md")); err != nil || string(data) != "# Theirs\n" {
		t.Errorf("after a refused restore: %q %v", data, err)
	}
}

func TestWritePageSpellsAReservedNameInLowerCase(t *testing.T) {
	s := setup(t)
	for name, want := range map[string]string{"Home": "home", " SideBar ": "sidebar", "FOOTER": "footer", "work/Home": "work/Home"} {
		page, err := s.WritePage(name, "# Page", "")
		if err != nil || page.Path != want || page.Reserved != (want != "work/Home") {
			t.Errorf("%q: %q %t %v", name, page.Path, page.Reserved, err)
		}
	}
}

func TestAnotherSpellingOfAReservedNameIsThatPage(t *testing.T) {
	s := setup(t)
	writeFile(t, s, "docs/wiki/Home.md", "# Welcome\n")
	pages, err := s.WikiPages()
	if err != nil || len(pages) != 1 || pages[0].Path != "home" || !pages[0].Reserved {
		t.Fatalf("pages: %+v %v", pages, err)
	}
	home, err := s.WikiPage("home")
	if err != nil || home.Content != "# Welcome\n" {
		t.Fatalf("home: %q %v", home.Content, err)
	}
	if _, err := s.WritePage("home", "# Changed", home.Hash); err != nil {
		t.Fatal(err)
	}
	if data, err := os.ReadFile(filepath.Join(s.cfg.WikiDir(), "Home.md")); err != nil || string(data) != "# Changed\n" {
		t.Errorf("Home.md: %q %v", data, err)
	}
	if stamps, err := s.WikiStamps(); err != nil || len(stamps) != 1 || stamps["home"] == (PageStamp{}) {
		t.Errorf("stamps: %v %v", stamps, err)
	}
	if err := s.DeletePage("home"); err == nil {
		t.Error("home was deleted")
	}
	if entries, err := os.ReadDir(s.cfg.WikiDir()); err != nil || len(entries) != 1 {
		t.Errorf("files: %v %v", entries, err)
	}
}

func TestWritePageStaysInTheWiki(t *testing.T) {
	s := setup(t)
	outside := t.TempDir()
	if err := os.MkdirAll(s.cfg.WikiDir(), 0o755); err != nil {
		t.Fatal(err)
	}
	refused := []string{"../secret", ".hidden", "a/.b", "a//b"}
	if err := os.Symlink(outside, filepath.Join(s.cfg.WikiDir(), "out")); err != nil {
		t.Logf("symlinks unavailable: %v", err)
	} else {
		refused = append(refused, "out/plan", "out/new/plan")
	}
	for _, name := range refused {
		if _, err := s.WritePage(name, "# private", ""); err == nil || fail.As(err).Kind != fail.Validation {
			t.Errorf("%q: %v", name, err)
		}
		if _, err := s.RestorePage(name, "# private"); err == nil || fail.As(err).Kind != fail.Validation {
			t.Errorf("restore %q: %v", name, err)
		}
	}
	if entries, err := os.ReadDir(outside); err != nil || len(entries) != 0 {
		t.Errorf("outside the wiki: %v %v", entries, err)
	}
	// The refusal has to come before the write, so no file is left behind.
	for _, name := range []string{"../secret.md", ".hidden.md", "a/.b.md"} {
		if _, err := os.Lstat(filepath.Join(s.cfg.WikiDir(), name)); !os.IsNotExist(err) {
			t.Errorf("%s was written: %v", name, err)
		}
	}
}

func TestWritePageEndsAFileInItsOwnStyle(t *testing.T) {
	s := setup(t)
	for name, c := range map[string]struct{ content, want string }{
		"windows": {"# W\r\n\r\nText\r\n\r\n\r\n", "# W\r\n\r\nText\r\n"},
		"unix":    {"# U\n\nText\r\n\n\n", "# U\n\nText\n"},
		"mixed":   {"# M\r\n\r\nOne\r\n\nTwo\n", "# M\r\n\r\nOne\r\n\nTwo\n"},
	} {
		page, err := s.WritePage(name, c.content, "")
		if err != nil || page.Content != c.want {
			t.Errorf("%s: %q %v", name, page.Content, err)
		}
	}
}

func TestWritePageUsesTheFolderThatExists(t *testing.T) {
	s := setup(t)
	writeFile(t, s, "docs/wiki/work/plans/a.md", "# A\n")
	page, err := s.WritePage("Work/Plans/B", "# B", "")
	if err != nil || page.Path != "work/plans/B" {
		t.Fatalf("%q %v", page.Path, err)
	}
	if entries, err := os.ReadDir(s.cfg.WikiDir()); err != nil || len(entries) != 1 {
		t.Errorf("folders: %v %v", entries, err)
	}
}

func TestWritePageLeavesAnUnchangedFile(t *testing.T) {
	s := setup(t)
	writeFile(t, s, "docs/wiki/page.md", "# Same\n")
	writeFile(t, s, "docs/wiki/latin.md", "caf\xe9\n")
	file := filepath.Join(s.cfg.WikiDir(), "page.md")
	old := time.Date(2020, 1, 1, 0, 0, 0, 0, time.UTC)
	if err := os.Chtimes(file, old, old); err != nil {
		t.Fatal(err)
	}
	if _, err := s.WritePage("page", "# Same", store.HashBytes([]byte("# Same\n"))); err != nil {
		t.Fatal(err)
	}
	if info, err := os.Stat(file); err != nil || !info.ModTime().Equal(old) {
		t.Errorf("the same text was written again: %v %v", info, err)
	}
	if _, err := s.WritePage("latin", "cafe", store.HashBytes([]byte("caf\xe9\n"))); err == nil || fail.As(err).Kind != fail.Validation {
		t.Errorf("a page that is not UTF-8: %v", err)
	}
	if data, err := os.ReadFile(filepath.Join(s.cfg.WikiDir(), "latin.md")); err != nil || string(data) != "caf\xe9\n" {
		t.Errorf("a page that is not UTF-8 changed: %q %v", data, err)
	}
}

func TestDeletePageRemovesOnlyThePage(t *testing.T) {
	s := setup(t)
	writeFile(t, s, "docs/wiki/home.md", "# Home\n")
	writeFile(t, s, "docs/wiki/page.md", "# Page\n")
	if err := s.DeletePage("home"); err == nil || fail.As(err).Kind != fail.Validation {
		t.Errorf("delete home: %v", err)
	}
	if _, err := os.Stat(filepath.Join(s.cfg.WikiDir(), "home.md")); err != nil {
		t.Errorf("home after a refused delete: %v", err)
	}
	link, target := filepath.Join(s.cfg.WikiDir(), "link.md"), filepath.Join(s.cfg.WikiDir(), "page.md")
	if err := os.Symlink(target, link); err != nil {
		t.Skipf("symlinks unavailable: %v", err)
	}
	if err := s.DeletePage("link"); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Lstat(link); !os.IsNotExist(err) {
		t.Errorf("the link is still there: %v", err)
	}
	if _, err := os.Stat(target); err != nil {
		t.Errorf("the file the link points to: %v", err)
	}
}

func TestRenamePageRewritesLinks(t *testing.T) {
	s := setup(t)
	body := "[by path](../../../wiki/work/onboarding.md) and [[Onboarding]]"
	ticket, err := s.Create(NewTicket{Title: "A", Body: body})
	if err != nil {
		t.Fatal(err)
	}
	writeFile(t, s, "docs/wiki/work/onboarding.md", "# Onboarding\n\n[plan](plan.md) [self](onboarding.md)\n")
	writeFile(t, s, "docs/wiki/work/plan.md", "[steps](onboarding.md) [[Onboarding|the intro]]\n")
	writeFile(t, s, "docs/wiki/guide/welcome.md", "# Welcome\n")
	writeFile(t, s, "docs/wiki/guide/setup.md", "[[Onboarding]]\n")

	// The new name is taken by a page in another folder, so links by name now open that one there.
	out, err := s.RenamePage("work/onboarding", "team/welcome")
	if err != nil {
		t.Fatal(err)
	}
	read := func(rel string) string {
		t.Helper()
		data, err := os.ReadFile(s.abs(rel))
		if err != nil {
			t.Fatal(err)
		}
		return string(data)
	}
	for rel, want := range map[string]string{
		"docs/wiki/team/welcome.md": "# Onboarding\n\n[plan](../work/plan.md) [self](welcome.md)\n",
		"docs/wiki/work/plan.md":    "[steps](../team/welcome.md) [[welcome|the intro]]\n",
		"docs/wiki/guide/setup.md":  "[[welcome]]\n",
	} {
		if got := read(rel); got != want {
			t.Errorf("%s: %q", rel, got)
		}
	}
	if got := read(ticket.Path); !strings.Contains(got, "[by path](../../../wiki/team/welcome.md) and [[welcome]]") {
		t.Errorf("ticket: %q", got)
	}
	opened := []string{}
	for _, r := range out.Retargeted {
		opened = append(opened, r.Path+" "+r.Link+" "+r.Opens)
	}
	slices.Sort(opened)
	// The ticket has no folder, and guide/welcome is first in path order.
	want := []string{ticket.Path + " [[Onboarding]] guide/welcome", "docs/wiki/guide/setup.md [[Onboarding]] guide/welcome", "docs/wiki/work/plan.md [[Onboarding|the intro]] guide/welcome"}
	slices.Sort(want)
	if !slices.Equal(opened, want) {
		t.Errorf("retargeted: %q", opened)
	}
	if out.From != "work/onboarding" || out.Page.Path != "team/welcome" || out.Links != 7 || len(out.Updated) != 4 || len(out.Failed) != 0 {
		t.Errorf("result: %+v", out)
	}
	if after, err := s.Get(ticket.Code); err != nil || after.Updated != ticket.Updated {
		t.Errorf("the ticket's updated time: %q %v", after.Updated, err)
	}

	// A move that keeps the name keeps the double brackets, and a file that cannot be written does not stop the rest.
	guide := filepath.Join(s.cfg.WikiDir(), "guide")
	if err := os.Chmod(guide, 0o555); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { os.Chmod(guide, 0o755) })
	writeFile(t, s, "docs/wiki/work/plan.md", "[steps](../team/welcome.md) [[welcome]]\n")
	writeFile(t, s, "docs/wiki/guide/setup.md", "[x](../team/welcome.md)\n")
	out, err = s.RenamePage("team/welcome", "work/deep/welcome")
	if err != nil {
		t.Fatal(err)
	}
	if got := read("docs/wiki/work/plan.md"); got != "[steps](deep/welcome.md) [[welcome]]\n" {
		t.Errorf("moved: %q", got)
	}
	if _, err := os.Stat(filepath.Join(s.cfg.WikiDir(), "team")); !os.IsNotExist(err) {
		t.Errorf("the emptied folder: %v", err)
	}
	// The administrator writes into a read-only folder all the same.
	if os.Geteuid() != 0 && runtime.GOOS != "windows" {
		if len(out.Failed) != 1 || out.Failed[0].Path != "docs/wiki/guide/setup.md" || read("docs/wiki/guide/setup.md") != "[x](../team/welcome.md)\n" {
			t.Errorf("failed: %+v", out.Failed)
		}
	}
}

// A file another program made at the new path after it was checked.
func TestMovePageKeepsAFileThatHasTheName(t *testing.T) {
	for _, recased := range []bool{false, true} {
		s := setup(t)
		writeFile(t, s, "docs/wiki/work/a.md", "moving\n")
		writeFile(t, s, "docs/wiki/team/b.md", "made meanwhile\n")
		root := s.cfg.WikiDir()
		err := movePage(root, filepath.Join(root, "work", "a.md"), filepath.Join(root, "team", "b.md"), recased)
		if !errors.Is(err, fs.ErrExist) {
			t.Errorf("recased %v: %v", recased, err)
		}
		for rel, want := range map[string]string{"docs/wiki/work/a.md": "moving\n", "docs/wiki/team/b.md": "made meanwhile\n"} {
			if data, err := os.ReadFile(s.abs(rel)); err != nil || string(data) != want {
				t.Errorf("recased %v: %s: %q %v", recased, rel, data, err)
			}
		}
		if entries, err := os.ReadDir(root); err != nil || len(entries) != 2 {
			t.Errorf("recased %v: left in the wiki: %v %v", recased, entries, err)
		}
	}
}

func TestRenamePageListsFoldersItCannotRead(t *testing.T) {
	if os.Geteuid() == 0 || runtime.GOOS == "windows" {
		t.Skip("every folder can be read")
	}
	s := setup(t)
	writeFile(t, s, "docs/wiki/a.md", "# A\n")
	want := []string{"docs/dev/locked permission denied", "docs/wiki/locked permission denied"}
	for _, rel := range []string{"docs/dev/locked", "docs/wiki/locked", "docs/wiki/.hidden"} {
		writeFile(t, s, rel+"/c.md", "[a](../a.md)\n")
		dir := s.abs(rel)
		if err := os.Chmod(dir, 0); err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { os.Chmod(dir, 0o755) })
	}
	out, err := s.RenamePage("a", "b")
	if err != nil {
		t.Fatal(err)
	}
	var got []string
	for _, f := range out.Failed {
		got = append(got, f.Path+" "+f.Error)
	}
	if !slices.Equal(got, want) || out.Page.Path != "b" {
		t.Errorf("failed: %q, page %q", got, out.Page.Path)
	}
}

func TestRenamePageRefusalsChangeNothing(t *testing.T) {
	s := setup(t)
	files := map[string]string{
		"docs/wiki/home.md":         "[a](work/a.md)\n",
		"docs/wiki/work/a.md":       "# A\n",
		"docs/wiki/work/b.md":       "# B\n",
		"docs/wiki/work/target.md":  "# Target\n",
		"docs/wiki/guide/other.md":  "[[a]]\n",
		"docs/wiki/guide/.draft.md": "draft\n",
	}
	for rel, text := range files {
		writeFile(t, s, rel, text)
	}
	cases := []struct {
		from, to string
		kind     fail.Kind
		message  string
	}{
		{"home", "start", fail.Validation, "Home, sidebar and footer cannot be renamed"},
		{"work/a", "Sidebar", fail.Validation, "The names home, sidebar and footer are reserved"},
		{"work/a", "Work/B", fail.Conflict, "Page already exists"},
		{"work/a", "../a", fail.Validation, "Page name has a character that is not allowed: ."},
		{"work/a", " work / a ", fail.Validation, "The new name is the same as the old one"},
		{"work/a", "Work/a", fail.Validation, "The new name is the same as the old one"},
		{"work/gone", "work/c", fail.NotFound, "Page not found: work/gone"},
	}
	link := filepath.Join(s.cfg.WikiDir(), "work", "alias.md")
	if err := os.Symlink("target.md", link); err != nil {
		t.Logf("symlinks unavailable: %v", err)
	} else {
		cases = append(cases, []struct {
			from, to string
			kind     fail.Kind
			message  string
		}{
			{"work/alias", "work/c", fail.Validation, "A symlinked page cannot be renamed"},
			{"work/target", "work/c", fail.Validation, "Page work/alias is a symlink to work/target, so it cannot be renamed"},
		}...)
	}
	for _, c := range cases {
		_, err := s.RenamePage(c.from, c.to)
		if err == nil || fail.As(err).Kind != c.kind || fail.As(err).Message != c.message {
			t.Errorf("%s to %s: %v", c.from, c.to, err)
		}
	}
	for rel, want := range files {
		if data, err := os.ReadFile(s.abs(rel)); err != nil || string(data) != want {
			t.Errorf("%s: %q %v", rel, data, err)
		}
	}
}

func TestRenamePageChangesLetterCase(t *testing.T) {
	s := setup(t)
	writeFile(t, s, "docs/wiki/work/onboarding.md", "# O\n\n[self](onboarding.md) [[onboarding]]\n")
	out, err := s.RenamePage("work/onboarding", "Work/Onboarding")
	if err != nil {
		t.Fatal(err)
	}
	if out.Page.Path != "Work/Onboarding" || out.Page.Content != "# O\n\n[self](Onboarding.md) [[onboarding]]\n" {
		t.Errorf("page: %q %q", out.Page.Path, out.Page.Content)
	}
	if !slices.Equal(out.Updated, []string{"docs/wiki/Work/Onboarding.md"}) {
		t.Errorf("updated: %q", out.Updated)
	}
	if paths, err := s.pagePaths(); err != nil || !slices.Equal(paths, []string{"Work/Onboarding"}) {
		t.Errorf("pages: %q %v", paths, err)
	}
	entries, err := os.ReadDir(s.cfg.WikiDir())
	if err != nil || len(entries) != 1 || entries[0].Name() != "Work" {
		t.Errorf("folders: %v %v", entries, err)
	}

	// A folder that holds another file keeps its spelling.
	writeFile(t, s, "docs/wiki/Work/.notes", "")
	out, err = s.RenamePage("Work/Onboarding", "work/welcome")
	if err != nil || out.Page.Path != "Work/welcome" {
		t.Errorf("into a folder that exists: %q %v", out.Page.Path, err)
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
