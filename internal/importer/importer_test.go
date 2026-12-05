package importer

import (
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"testing"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/gitseq"
	"github.com/lioneil/diskette/internal/store"
)

// tree writes files given relative to dir, making their folders.
func tree(t *testing.T, dir string, files map[string]string) {
	t.Helper()
	for rel, text := range files {
		path := filepath.Join(dir, filepath.FromSlash(rel))
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte(text), 0o644); err != nil {
			t.Fatal(err)
		}
	}
}

func git(t *testing.T, dir string, args ...string) {
	t.Helper()
	cmd := exec.Command("git", args...)
	cmd.Dir = dir
	cmd.Env = append(os.Environ(), "GIT_AUTHOR_DATE=2026-07-03T02:46:22+08:00", "GIT_COMMITTER_DATE=2026-07-03T02:46:22+08:00")
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("git %v: %v\n%s", args, err, out)
	}
}

func read(t *testing.T, dir, rel string) string {
	t.Helper()
	data, err := os.ReadFile(filepath.Join(dir, filepath.FromSlash(rel)))
	if err != nil {
		t.Fatal(err)
	}
	return string(data)
}

func TestImportMovesTicketsDocsAndLinks(t *testing.T) {
	dir := t.TempDir()
	tree(t, dir, map[string]string{
		"docs/DEVELOPMENT.md":       "# Board\n\n[dev](./dev/)\n",
		"docs/dev/_sequence":        "3\n",
		"docs/dev/_index_header.md": "# Header\n",
		"docs/dev/_done_note.md":    "Pruned.\n",
		"docs/dev/backlog/ABC-0001-cache-the-config.md": "---\ntitle: Cache the config\npriority: Medium\nsize: S\norder: 2\n---\n\n" +
			"See the [spec](../../specs/ABC-0001-cache-the-config.md#goal) and [the fix](../in-progress/ABC-20260703-024622a-fix-the-parser.md).\n",
		"docs/dev/done/ABC-20260703-024622a-fix-the-parser.md":   "---\ntitle: Fix: the parser\ntype: bug\npriority: High\n---\n\n![shot](../artifacts/ABC-20260703-024622a/shot.png)\n",
		"docs/dev/artifacts/README.md":                           "# Artifacts\n",
		"docs/dev/artifacts/.gitignore":                          "*\n",
		"docs/dev/artifacts/ABC-20260703-024622a/shot.png":       "png\n",
		"docs/specs/README.md":                                   "# Specs\n",
		"docs/specs/ABC-0001-cache-the-config.md":                "# Spec\n\nBack to [the ticket](../dev/backlog/ABC-0001-cache-the-config.md), found through [the board](../DEVELOPMENT.md#backlog) ![and its header](../dev/_index_header.md).\n",
		"docs/specs/ABC-0009-no-ticket.md":                       "# Spec of a ticket that is gone\n",
		"docs/plan/README.md":                                    "# Plans\n",
		"docs/plan/ABC-0001-cache-the-config.md":                 "# Plan\n\nFrom [the spec](../specs/ABC-0001-cache-the-config.md).\n",
		"docs/reviews/README.md":                                 "# Reviews\n",
		"docs/reviews/ABC-20260703-024622a-review-2026-07-04.md": "# Review\n\nOf [the fix](../dev/done/ABC-20260703-024622a-fix-the-parser.md).\n",
		"docs/changes/README.md":                                 "# Changes\n",
		"docs/wiki/home.md":                                      "[cache](../dev/backlog/ABC-0001-cache-the-config.md)\n",
	})
	git(t, dir, "init", "-q")
	git(t, dir, "config", "user.email", "ada@example.com")
	git(t, dir, "config", "user.name", "Ada Lovelace")
	if err := gitseq.InstallDriver(dir); err != nil {
		t.Fatal(err)
	}
	git(t, dir, "add", "-A")
	git(t, dir, "commit", "-qm", "tracker")

	r, err := Run(dir)
	if err != nil {
		t.Fatal(err)
	}
	if r.Root != "docs/dev" || r.Tickets != 2 || !slices.Equal(r.Left, []string{"docs/specs/ABC-0009-no-ticket.md"}) || len(r.Problems) != 0 {
		t.Fatalf("result %+v", r)
	}
	cache := "docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md"
	fix := "docs/dev/done/ABC-20260703-024622a/ABC-20260703-024622a-ticket-fix-the-parser.md"
	for _, rel := range []string{"docs/dev/backlog/ABC-0001/ABC-0001-plan-cache-the-config.md", "docs/dev/done/ABC-20260703-024622a/ABC-20260703-024622a-review-2026-07-04.md", "docs/dev/done/ABC-20260703-024622a/artifacts/shot.png", "docs/specs/ABC-0009-no-ticket.md"} {
		if _, err := os.Stat(filepath.Join(dir, filepath.FromSlash(rel))); err != nil {
			t.Errorf("missing %s", rel)
		}
	}
	for _, rel := range []string{"docs/DEVELOPMENT.md", "docs/dev/_sequence", "docs/dev/_index_header.md", "docs/dev/_done_note.md", "docs/dev/artifacts", "docs/specs/README.md", "docs/plan", "docs/reviews", "docs/changes"} {
		if _, err := os.Stat(filepath.Join(dir, filepath.FromSlash(rel))); !os.IsNotExist(err) {
			t.Errorf("%s still there: %v", rel, err)
		}
	}
	for rel, wants := range map[string][]string{
		cache: {"size: S\n", "rank: ", "type: feature\n", "created: 2026-07-03T02:46:22+08:00\n", "updated: 2026-07-03T02:46:22+08:00\n",
			"[spec](ABC-0001-spec-cache-the-config.md#goal)", "[the fix](../../done/ABC-20260703-024622a/ABC-20260703-024622a-ticket-fix-the-parser.md)"},
		fix: {"title: 'Fix: the parser'\n", "type: bug\n", "resolved: 2026-07-03T02:46:22+08:00\n", "![shot](artifacts/shot.png)"},
		"docs/dev/backlog/ABC-0001/ABC-0001-spec-cache-the-config.md": {"[the ticket](ABC-0001-ticket-cache-the-config.md), found through the board and its header.\n"},
		"docs/dev/backlog/ABC-0001/ABC-0001-plan-cache-the-config.md": {"[the spec](ABC-0001-spec-cache-the-config.md)"},
		"docs/wiki/home.md":  {"[cache](../dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md)"},
		".diskette/sequence": {"3\n"},
	} {
		file := read(t, dir, rel)
		for _, want := range wants {
			if !strings.Contains(file, want) {
				t.Errorf("%s has no %q:\n%s", rel, want, file)
			}
		}
	}
	if strings.Contains(read(t, dir, cache), "order:") {
		t.Error("the imported ticket still holds order:")
	}
	if strings.Contains(read(t, dir, cache), "resolved:") {
		t.Error("a backlog ticket got resolved")
	}
	cfg, err := config.Load(dir)
	if err != nil || cfg.Project.Key != "ABC" || cfg.Root != "docs/dev" {
		t.Errorf("config %+v %v", cfg, err)
	}
}

func TestImportRefusesBeforeWritingAnything(t *testing.T) {
	dir := t.TempDir()
	tree(t, dir, map[string]string{
		"docs/dev/backlog/ABC-0001-cache-the-config.md": "---\ntitle: Cache the config\n---\n",
		"docs/dev/todo/ABC-0002-fix-the-parser.md":      "lost its frontmatter\n",
	})
	_, err := Run(dir)
	if f := fail.As(err); f.Kind != fail.Validation || f.Message != "docs/dev/todo/ABC-0002-fix-the-parser.md has no frontmatter block" {
		t.Fatalf("got %v", err)
	}
	if _, err := os.Stat(filepath.Join(dir, ".diskette")); !os.IsNotExist(err) {
		t.Errorf(".diskette was written: %v", err)
	}
	if _, err := os.Stat(filepath.Join(dir, "docs/dev/backlog/ABC-0001-cache-the-config.md")); err != nil {
		t.Errorf("a ticket moved: %v", err)
	}

	tree(t, dir, map[string]string{"docs/dev/todo/ABC-0002-fix-the-parser.md": "---\ntitle: Fix the parser\n---\n", "docs/dev/done/XYZ-0003-other.md": "---\ntitle: Other\n---\n"})
	if _, err := Run(dir); fail.As(err).Message != "every code must start with ABC-, and these do not: XYZ-0003" {
		t.Errorf("prefixes: %v", err)
	}
}

func TestImportKeepsTrackerValuesAsWritten(t *testing.T) {
	dir := t.TempDir()
	tree(t, dir, map[string]string{
		"docs/dev/todo/ABC-0001-fix-the-parser.md": "---\ntitle: Fix bug #42 in parser\nsummary: |\npriority: High\nsize: ~\norder: 3\n---\n\nBody.\n",
	})
	if _, err := Run(dir); err != nil {
		t.Fatal(err)
	}
	path := "docs/dev/todo/ABC-0001/ABC-0001-ticket-fix-the-parser.md"
	d, err := store.Read(filepath.Join(dir, filepath.FromSlash(path)))
	if err != nil {
		t.Fatal(err)
	}
	if got := d.Get("title"); got != "Fix bug #42 in parser" {
		t.Errorf("title reads %q", got)
	}
	if got := d.Get("summary"); got != "|" {
		t.Errorf("summary reads %q", got)
	}
	file := read(t, dir, path)
	for _, want := range []string{"priority: High\n", "size: ~\n"} {
		if !strings.Contains(file, want) {
			t.Errorf("no %q in:\n%s", want, file)
		}
	}
}

func TestImportUnlinksFoldersTheCleanUpRemoves(t *testing.T) {
	dir := t.TempDir()
	tree(t, dir, map[string]string{
		"docs/dev/todo/ABC-0001-fix-the-parser.md": "---\ntitle: Fix the parser\n---\n",
		"docs/plan/README.md":                      "# Plans\n",
		"docs/reviews/ABC-0009-no-ticket.md":       "# Review of a ticket that is gone\n",
		"docs/wiki/home.md":                        "All [plans](../plan/), the [plan folder](../plan), and the [reviews](../reviews/).\n",
	})
	if _, err := Run(dir); err != nil {
		t.Fatal(err)
	}
	want := "All plans, the plan folder, and the [reviews](../reviews/).\n"
	if got := read(t, dir, "docs/wiki/home.md"); got != want {
		t.Errorf("home.md is %q, want %q", got, want)
	}
}

func TestImportRanksTicketsByTheirTrackerOrder(t *testing.T) {
	dir := t.TempDir()
	tree(t, dir, map[string]string{
		"docs/dev/todo/ABC-0001-first-by-code.md":  "---\ntitle: First by code\norder: 20\n---\n",
		"docs/dev/todo/ABC-0002-second-by-code.md": "---\ntitle: Second by code\norder: 10\n---\n",
	})
	r, err := Run(dir)
	if err != nil {
		t.Fatal(err)
	}
	if len(r.Problems) != 0 {
		t.Fatalf("problems %+v", r.Problems)
	}
	rank := func(code, slug string) int {
		d, err := store.Read(filepath.Join(dir, "docs/dev/todo", code, code+"-ticket-"+slug+".md"))
		if err != nil {
			t.Fatal(err)
		}
		n, err := strconv.Atoi(d.Get("rank"))
		if err != nil {
			t.Fatalf("%s rank %q: %v", code, d.Get("rank"), err)
		}
		return n
	}
	if first, second := rank("ABC-0001", "first-by-code"), rank("ABC-0002", "second-by-code"); second >= first {
		t.Errorf("ranks %d for the order 10 ticket and %d for the order 20 ticket", second, first)
	}
}

// keyedProject makes a project with key DEV that lists the given keys, and a tracker holding two ABC tickets with a
// _sequence of 7.
func keyedProject(t *testing.T, keys ...string) string {
	t.Helper()
	dir := t.TempDir()
	if _, err := config.Init(dir, "DEV", ""); err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(dir, ".diskette", "config.yml")
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	list := "  key: DEV\n  keys:\n"
	for _, key := range keys {
		list += "    - " + key + "\n"
	}
	if err := os.WriteFile(path, []byte(strings.Replace(string(data), "  key: DEV\n", list, 1)), 0o644); err != nil {
		t.Fatal(err)
	}
	tree(t, dir, map[string]string{
		"docs/dev/_sequence":                 "7\n",
		"docs/dev/backlog/ABC-0001-first.md": "---\ntitle: First\n---\n",
		"docs/dev/todo/ABC-0002-second.md":   "---\ntitle: Second\n---\n",
	})
	return dir
}

func TestImportAcceptsAnyProjectKey(t *testing.T) {
	dir := keyedProject(t, "DEV", "ABC")
	r, err := Run(dir)
	if err != nil {
		t.Fatal(err)
	}
	if r.Tickets != 2 {
		t.Errorf("result %+v", r)
	}
	for _, rel := range []string{"docs/dev/backlog/ABC-0001/ABC-0001-ticket-first.md", "docs/dev/todo/ABC-0002/ABC-0002-ticket-second.md"} {
		if _, err := os.Stat(filepath.Join(dir, filepath.FromSlash(rel))); err != nil {
			t.Errorf("missing %s", rel)
		}
	}
	if got := read(t, dir, ".diskette/sequence"); got != "DEV 0\nABC 7\n" {
		t.Errorf("sequence %q", got)
	}
}

func TestImportRefusesAPrefixOutsideTheKeys(t *testing.T) {
	dir := keyedProject(t, "DEV", "XYZ")
	_, err := Run(dir)
	if f := fail.As(err); f.Kind != fail.Validation || f.Message != "the project keys are DEV and XYZ but the tracker codes start with ABC" {
		t.Fatalf("got %v", err)
	}
	if _, err := os.Stat(filepath.Join(dir, "docs/dev/backlog/ABC-0001-first.md")); err != nil {
		t.Errorf("a ticket moved: %v", err)
	}
	if got := read(t, dir, ".diskette/sequence"); got != "0\n" {
		t.Errorf("sequence %q", got)
	}
}

func TestImportNamesEveryKeyWhenThereAreThree(t *testing.T) {
	dir := keyedProject(t, "DEV", "XYZ", "OPS")
	_, err := Run(dir)
	if f := fail.As(err); f.Kind != fail.Validation || f.Message != "the project keys are DEV and XYZ and OPS but the tracker codes start with ABC" {
		t.Fatalf("got %v", err)
	}
}
