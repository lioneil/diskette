# Health and import: Implementation Plan

> **For agentic workers:** REQUIRED: use the delegating skill (recommended) or the executing skill to build this task by task. Steps use `- [ ]` checkboxes.

**Code:** DEV-0011 · **Date:** 2026-10-28 · **Spec:** [DEV-0011-health-and-import.md](DEV-0011-spec-health-and-import.md)

**Goal:** Add `diskette import` (a `tracker` layout turned into a Diskette project in place, every link still working), `doctor [--fix]` and `check` (a file scan for eight kinds of problem, with fixes for the four that have one right answer), `reindex [--force]`, `renumber CODE|PATH`, and link keeping in `move`, then import this repo so Diskette tracks itself.

**Architecture:** A new `mdlink` package finds and rewrites relative Markdown links from a move map. Links are not indexed: `move`, `renumber`, `doctor --fix` and `import` all find the files that link into a moved path through one lookup, `mdlink.Sources`, which reads the files on each call, then hand those files and the moved ones to `mdlink.RewriteFiles`. A new `health` package scans the files directly (never the index) and repairs; it takes no lock, so `domain.Doctor` holds the lock and hands it `renumber` as a callback. A new `importer` package plans the whole tracker import before writing anything, then initialises the project, moves, rewrites links, sets the sequence, cleans up and runs the `health` scan. `store` gains the ticket folder listing (moved out of `index`), git dates and document name parsing; `index` gains `Reset`; `api` gains `Problem`; `cli` gains five commands.

**Tech stack:** Go 1.26, `github.com/spf13/cobra`, `go.yaml.in/yaml/v3`, `modernc.org/sqlite`, `golang.org/x/term`, `github.com/rogpeppe/go-internal/testscript`, the `git` binary. No new dependencies.

## Global constraints

- Repo: `/home/user/diskette`, branch `feat/DEV-0011-health-and-import` (it exists and is checked out). Commit as `git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "<subject>"`.
- Commit messages are a Conventional Commits subject line only: no body, no trailer of any kind, no AI attribution.
- Source files, comments, test names, fixtures and commit messages that touch source never mention ticket codes such as DEV-0011, phases, tasks, acceptance criteria, specs, plans, or the `docs/plan`, `docs/specs` and `docs/dev` paths of this repo's tracker. Fixture tickets use the key `ABC` (legacy codes such as `ABC-20260703-024622a` where legacy codes matter); sprint codes are `SPRINT-0001` and up. A fixture tracker tree has its own `docs/specs/` and `docs/plan/` folders, since that is the layout `import` reads; those are product input, not this repo's tracker.
- No em dashes or en dashes anywhere: code, comments, docs, fixtures, commit messages.
- Tests: TDD; happy paths plus a test only where it guards a real invariant; real temp directories, real git where git dates matter, real SQLite; the filesystem is never mocked.
- Before every commit: `gofmt -l .` prints nothing, `go vet ./...` exits 0, and the package's tests pass. Before the last code commit, `go test -count=1 ./...` passes.
- Exit codes come from `internal/fail` kinds: every refusal in this plan is `fail.Validation` (exit 2), an unknown code is `fail.NotFound` (exit 2). `doctor` exits 0 whatever it finds; `check` and `import` exit 1 when the scan finds a problem.

## Code grounding

- Create: `internal/mdlink/mdlink.go`: `Find`, `IsRelative`, `Split`, `Rewrite`, `Moves` (`Map`, `Invert`, `From`, `To`), `Files`, `Sources` (the one lookup of the files that link into a path), `RewriteFiles`, `Unlink`.
- Create: `internal/mdlink/mdlink_test.go`: code is skipped, links follow moves both ways, anchors kept, `Sources` finds only the files linking into a moved path.
- Modify: `internal/config/config.go:64-69`: add `LinkRoots`; `:167-219`: `Init` becomes a call to the new `InitAt` with a `root` argument.
- Modify: `internal/domain/service.go:5-32`: `Service.Warn`, set to a no-op in `Open`; end of file: `rewriteLinks`.
- Modify: `internal/domain/move.go:3-12, 65-70`: `Move` rewrites links after a cross-column rename.
- Modify: `internal/cli/root.go:19-24, 42, 53, 110-121`: the `exit` field, the five new commands, `Execute` returns `a.exit`, `service` sets `Warn`.
- Modify: `internal/store/ticket.go:3-10, 59, 82`: `TicketFolders`, `TicketFiles`, `isFolder` (moved from `index`), `CodePattern`, `SplitDocName`.
- Create: `internal/store/git.go`: `GitDates`.
- Modify: `internal/index/index.go:8, 208-240, 252, 380, 531-538`: drop `ticketFiles` and `isFolder` for `store.TicketFiles`; add `Reset`.
- Modify: `internal/api/api.go:112`: add `Problem`.
- Create: `internal/domain/reindex.go`, `internal/domain/renumber.go`, `internal/domain/doctor.go`.
- Create: `internal/health/health.go` (`Kinds`, `Scan`), `internal/health/fix.go` (`Fix`), `internal/health/health_test.go`.
- Create: `internal/importer/importer.go` (`Run`, `Result`), `internal/importer/importer_test.go`.
- Modify: `internal/cli/table.go:103`: add `isTerminal`.
- Create: `internal/cli/reindex.go`, `internal/cli/reindex_test.go`, `internal/cli/renumber.go`, `internal/cli/doctor.go`, `internal/cli/import.go`.
- Modify: `internal/domain/domain_test.go`, `internal/index/index_test.go`, `internal/store/store_test.go`, `internal/config/config_test.go`: the tests named in each task.
- Modify: `cmd/diskette/testdata/move.txtar`; Create: `cmd/diskette/testdata/renumber.txtar`, `doctor.txtar`, `import.txtar`.
- Create (last phase): `/home/user/diskette/.agent-kit.md`, `/home/user/diskette/.diskette/`; the repo's `docs/` tree is moved by `diskette import`.

Reuse and confidence:

- One link package, `mdlink`, serves `move`, `renumber`, `doctor --fix` and `import`, the way `store` is the one file writer. Every caller finds the files to rewrite with `mdlink.Sources(files, targets []string) ([]string, error)`, which scans the files it is given on each call, since links are not indexed; it is the seam a later indexed link table (the wiki's backlinks) can back without changing a caller. Each caller adds the files that moved themselves, whose outbound links need rewriting, and `RewriteFiles` rewrites a file listed twice only once. It writes through `store.Write` with the hash of the bytes it read, like `Move`'s `pendingWrite` (`internal/domain/move.go:79`). It has its own code-span scanner instead of reusing `stripCode` (`internal/domain/comments.go:147`): it needs byte offsets, fences only at line starts, and `mdlink` cannot import `domain` (`domain` imports it).
- The ticket folder walk moves from `index` (`internal/index/index.go:208-240, 531-538`) to `store.TicketFolders` and `store.TicketFiles`, because `health`, `renumber` and `importer` need the same listing, including the second ticket file of a code that the index drops. Rejected: exporting it from `index`, which would make `health` depend on the index it must not read.
- `health` is its own package that reads files given a `*config.Config` and holds no lock. `domain.Doctor` takes the lock and passes `s.renumber` as the `renumber` callback. The lock is an flock (`internal/lock/lock.go:23`) and is not re-entrant, so calling the public `Renumber` from inside `Doctor` would wait on itself until `LockBusy`. Rejected: `health` importing `domain` (a cycle, since `domain.Doctor` calls `health`).
- `Reindex` and `Doctor` take the lock directly instead of going through `mutate` (`internal/domain/service.go:53`), since `mutate` refuses to start while the active sprint file cannot be read (`checkActiveWritable`, `internal/domain/sprints.go:91`), and these are the commands that recover from broken files. `Renumber` goes through `mutate` like every other change and mints with `mint` (`internal/domain/create.go:93`).
- Warnings travel through a `Warn func(message string)` field on `Service`, like `Now` and `GitEmail` (`internal/domain/service.go:17-24`); the CLI prints them as `warning: ` lines, as `fresh` does (`internal/cli/root.go:134-136`). Rejected: a warnings return value on `Move`, which would change `Archive`, `delete` and every caller.
- `check` and `import` exit 1 through an `exit` field on `app` that `Execute` returns, with no `error:` line: the problem lines are the output, and with `--json` stdout must stay one JSON value. A `fail` error would add an error envelope after the array.
- `store.GitDates` shells out to `git log --follow --format=%aI` the way `gitConfig` shells out (`internal/config/config.go:236`). It reads author dates.
- The tracker never rewrote links when a ticket changed column, so real trees hold links to a ticket's file name under a column it left: this repo's DEV-0002 ticket has three, agent-kit has seven. `import` maps each ticket's file name under every other column to its new path as a redirect, so those links resolve too and `check` can exit 0 as the spec's import criterion asks. Rejected: leaving them to `doctor --fix`, whose name match cannot find them because import renames ticket files to `<CODE>-ticket-<slug>.md`.
- The tracker reads every frontmatter value as a plain string, so a value YAML reads otherwise, such as agent-kit's `title: [Branding] Add icon support to tracker`, would make the ticket unwritable after import. `import` single-quotes such values while reading tracker files. Rejected: widening `quoteColonValues` (`internal/store/doc.go:111`), which changes how every Diskette file is read.
- A link to a file the import's clean up deletes (`DEVELOPMENT.md`, `_sequence`, `_index_header.md`, the column notes, the READMEs and the artifacts `.gitignore`) is replaced by its text, an image by its alt text, through `mdlink.Unlink` on the files `mdlink.Sources` finds; agent-kit's DEV-20260703-141231 spec has one such link, `[../DEVELOPMENT.md](../DEVELOPMENT.md)`, which becomes `../DEVELOPMENT.md`.
- `import` sets `created`, `updated` and `resolved` only where the key is missing, so a key already written is kept, as the spec's frontmatter rule says.

---

## Phase 1: Links that survive a move

`mdlink` and its first caller: moving a ticket to another column keeps every relative link into and out of its folder working. It ships alone because `move` is already a command and the change is visible through it.

### Task 1: The mdlink package

**Files:**
- Create: `internal/mdlink/mdlink.go`
- Test: `internal/mdlink/mdlink_test.go`

**Interfaces:**
- Consumes: `store.Write(path string, data []byte, expectedHash string) (string, error)`, `store.HashBytes(data []byte) string`.
- Produces: `mdlink.Link{Start, End, Open, Close int; Target, Text string}` (`Open` is -1 when no `[` opens the link), `mdlink.IsRelative(target string) bool`, `mdlink.Split(target string) (string, string)`, `mdlink.Find(text string) []Link`, `mdlink.Rewrite(text, oldDir, newDir string, mapPath func(string) (string, bool)) (string, bool)`, `type mdlink.Moves map[string]string`, `(Moves).Map(path string) (string, bool)`, `(Moves).Invert() Moves`, `(Moves).From() []string`, `(Moves).To() []string`, `mdlink.Files(roots ...string) ([]string, error)` (a root may be a single file), `mdlink.Sources(files, targets []string) ([]string, error)`, `mdlink.Failure{Path string; Err error}`, `mdlink.RewriteFiles(files []string, moves, redirects Moves) ([]string, []Failure)`, `mdlink.Unlink(text, dir string, drop func(string) bool) (string, bool)` (replaces a link by its text, an image by its alt text; the importer's test covers it).

- [x] **Step 1: Write the failing tests.** Create `internal/mdlink/mdlink_test.go`:

```go
package mdlink

import (
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
)

func targets(text string) []string {
	var out []string
	for _, l := range Find(text) {
		out = append(out, l.Target)
	}
	return out
}

func TestFindSkipsCodeAndReadsEveryForm(t *testing.T) {
	text := "See [spec](spec.md#goal \"Title\") and ![shot](<a b.png>).\n" +
		"Inline `[no](code.md)` stays.\n" +
		"```go\n[no](fenced.md)\n```\n" +
		"  ~~~\n  [no](indented.md)\n  ~~~\n" +
		"[web](https://example.com) [top](/abs.md) [here](#anchor) [paren](a(1).md)\n"
	want := []string{"spec.md#goal", "a b.png", "https://example.com", "/abs.md", "#anchor", "a(1).md"}
	if got := targets(text); !slices.Equal(got, want) {
		t.Errorf("got %q", got)
	}
}

func TestRewriteFollowsMovesBothWays(t *testing.T) {
	root := filepath.FromSlash("/p/docs/dev")
	moves := Moves{filepath.Join(root, "backlog", "ABC-0001"): filepath.Join(root, "done", "ABC-0001")}

	// a file that stayed, linking into the moved folder, with an anchor
	stayed := "[a](../ABC-0001/ABC-0001-ticket-a.md#notes) [web](https://x.y/z.md) [abs](/etc/x.md)\n```\n[a](../ABC-0001/ABC-0001-ticket-a.md)\n```\n"
	dir := filepath.Join(root, "backlog", "ABC-0002")
	got, changed := Rewrite(stayed, dir, dir, moves.Map)
	want := "[a](../../done/ABC-0001/ABC-0001-ticket-a.md#notes) [web](https://x.y/z.md) [abs](/etc/x.md)\n```\n[a](../ABC-0001/ABC-0001-ticket-a.md)\n```\n"
	if !changed || got != want {
		t.Errorf("stayed:\n%s", got)
	}

	// a file that moved, linking out to a file that stayed and to a sibling that moved with it
	moved := "[b](../ABC-0002/ABC-0002-ticket-b.md) [spec](ABC-0001-spec-a.md)\n"
	got, _ = Rewrite(moved, filepath.Join(root, "backlog", "ABC-0001"), filepath.Join(root, "done", "ABC-0001"), moves.Map)
	if got != "[b](../../backlog/ABC-0002/ABC-0002-ticket-b.md) [spec](ABC-0001-spec-a.md)\n" {
		t.Errorf("moved:\n%s", got)
	}

	if _, changed := Rewrite("[c](../ABC-0003/x.md)\n", dir, dir, moves.Map); changed {
		t.Error("a link outside the moves changed")
	}
}

func TestMovesMapFilesInsideAMovedFolder(t *testing.T) {
	m := Moves{filepath.FromSlash("/a/old"): filepath.FromSlash("/a/new"), filepath.FromSlash("/a/old/x.md"): filepath.FromSlash("/a/new/y.md")}
	for from, want := range map[string]string{"/a/old/z.md": "/a/new/z.md", "/a/old/x.md": "/a/new/y.md", "/a/old": "/a/new"} {
		if got, ok := m.Map(filepath.FromSlash(from)); !ok || got != filepath.FromSlash(want) {
			t.Errorf("%s: %q %v", from, got, ok)
		}
	}
	if _, ok := m.Map(filepath.FromSlash("/a/older/z.md")); ok {
		t.Error("a sibling folder with the same prefix was mapped")
	}
}

func TestSourcesAndRewriteFilesFollowAMove(t *testing.T) {
	root := t.TempDir()
	write := func(rel, text string) string {
		path := filepath.Join(root, filepath.FromSlash(rel))
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte(text), 0o644); err != nil {
			t.Fatal(err)
		}
		return path
	}
	moved := write("done/ABC-0001/ABC-0001-ticket-a.md", "[b](../ABC-0002/ABC-0002-ticket-b.md)\n")
	other := write("backlog/ABC-0002/ABC-0002-ticket-b.md", "[a](../ABC-0001/ABC-0001-ticket-a.md)\n")
	unrelated := write("backlog/ABC-0003/ABC-0003-ticket-c.md", "[b](../ABC-0002/ABC-0002-ticket-b.md)\n")
	files, err := Files(root, filepath.Join(root, "missing"))
	if err != nil || len(files) != 3 {
		t.Fatalf("files %v %v", files, err)
	}
	moves := Moves{filepath.Join(root, "backlog", "ABC-0001"): filepath.Join(root, "done", "ABC-0001")}
	sources, err := Sources(files, moves.From())
	if err != nil || !slices.Equal(sources, []string{other}) {
		t.Fatalf("sources %v %v, not %s", sources, err, unrelated)
	}
	written, failed := RewriteFiles(append(sources, moved, moved), moves, nil)
	if len(written) != 2 || len(failed) != 0 {
		t.Fatalf("written %v failed %v", written, failed)
	}
	for path, want := range map[string]string{moved: "../../backlog/ABC-0002/ABC-0002-ticket-b.md", other: "../../done/ABC-0001/ABC-0001-ticket-a.md"} {
		if data, _ := os.ReadFile(path); !strings.Contains(string(data), "("+want+")") {
			t.Errorf("%s:\n%s", path, data)
		}
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/mdlink/` fails to compile: `undefined: Find`, `undefined: Rewrite`, `undefined: Moves`, `undefined: Sources`.
- [x] **Step 3: Write the package.** Create `internal/mdlink/mdlink.go`:

```go
// Package mdlink finds and rewrites the relative links of Markdown files when files and folders move.
package mdlink

import (
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"

	"github.com/lioneil/diskette/internal/store"
)

// Link is the target of an inline link or image, [text](target) or ![alt](target). Start and End are the byte
// offsets of the target in the text, inside any <> around it, so text[Start:End] == Target. Open and Close are the
// offsets of the whole link, from its [ (or the ! of an image) to just after its ), and Text is what is between the
// brackets; Open is -1 when no [ opens the link in the same paragraph.
type Link struct {
	Start, End  int
	Open, Close int
	Target      string
	Text        string
}

var scheme = regexp.MustCompile(`^[A-Za-z][A-Za-z0-9+.-]*:`)

// IsRelative reports whether a target names a path relative to the file: no URL scheme, and no leading / or #.
func IsRelative(target string) bool {
	return target != "" && !scheme.MatchString(target) && !strings.HasPrefix(target, "/") && !strings.HasPrefix(target, "#")
}

// Split cuts a target into its path and the #anchor or ?query after it, which keeps its # or ?.
func Split(target string) (string, string) {
	if i := strings.IndexAny(target, "#?"); i >= 0 {
		return target[:i], target[i:]
	}
	return target, ""
}

// Find lists the link targets in text, in order, leaving out fenced code blocks and inline code spans.
func Find(text string) []Link {
	code := codeRanges(text)
	var out []Link
	for i := 0; i+1 < len(text); i++ {
		if text[i] != ']' || text[i+1] != '(' || inside(code, i) {
			continue
		}
		if l, ok := destination(text, i+2); ok {
			l.Open = opening(text, i)
			if l.Open >= 0 {
				l.Text = text[l.Open+1 : i]
				if text[l.Open] == '!' {
					l.Text = text[l.Open+2 : i]
				}
			}
			out = append(out, l)
		}
	}
	return out
}

// opening finds the [ that the ] at close ends, nested brackets counted, within the paragraph, and steps back onto the
// ! of an image. It returns -1 when there is none.
func opening(text string, close int) int {
	depth := 0
	for j := close - 1; j >= 0 && !strings.HasPrefix(text[j:], "\n\n"); j-- {
		switch text[j] {
		case ']':
			depth++
		case '[':
			if depth > 0 {
				depth--
				continue
			}
			if j > 0 && text[j-1] == '!' {
				return j - 1
			}
			return j
		}
	}
	return -1
}

// destination reads the link destination that starts at i, just after "](", up to the closing ")".
func destination(text string, i int) (Link, bool) {
	for i < len(text) && text[i] == ' ' {
		i++
	}
	var l Link
	end := i
	if i < len(text) && text[i] == '<' {
		close := strings.IndexAny(text[i+1:], ">\n")
		if close < 0 || text[i+1+close] != '>' {
			return l, false
		}
		l = Link{Start: i + 1, End: i + 1 + close}
		end = i + close + 2
	} else {
		depth := 0
		for end < len(text) && !strings.ContainsRune(" \t\n", rune(text[end])) {
			if text[end] == '(' {
				depth++
			} else if text[end] == ')' {
				if depth == 0 {
					break
				}
				depth--
			}
			end++
		}
		l = Link{Start: i, End: end}
	}
	for end < len(text) && text[end] == ' ' {
		end++
	}
	if end < len(text) && (text[end] == '"' || text[end] == '\'') {
		close := strings.IndexByte(text[end+1:], text[end])
		if close < 0 {
			return l, false
		}
		end += close + 2
		for end < len(text) && text[end] == ' ' {
			end++
		}
	}
	if end >= len(text) || text[end] != ')' || l.End == l.Start {
		return l, false
	}
	l.Target, l.Close = text[l.Start:l.End], end+1
	return l, true
}

// codeRanges lists the byte ranges of fenced code blocks and inline code spans. A fence is a line that starts,
// after any indentation, with three or more backticks or tildes, and it closes at a line holding only a run of the
// same character at least as long; an unclosed fence runs to the end of the text.
func codeRanges(text string) [][2]int {
	var out [][2]int
	fence, fenceLen, fenceStart, prose := byte(0), 0, 0, 0
	for lineStart := 0; lineStart < len(text); {
		lineEnd := len(text)
		if i := strings.IndexByte(text[lineStart:], '\n'); i >= 0 {
			lineEnd = lineStart + i + 1
		}
		line := strings.TrimLeft(text[lineStart:lineEnd], " \t")
		switch {
		case fence != 0:
			if n := runLength(line, fence); n >= fenceLen && strings.TrimSpace(line[n:]) == "" {
				out = append(out, [2]int{fenceStart, lineEnd})
				fence, prose = 0, lineEnd
			}
		case strings.HasPrefix(line, "```") || strings.HasPrefix(line, "~~~"):
			out = append(out, spans(text, prose, lineStart)...)
			fence, fenceLen, fenceStart = line[0], runLength(line, line[0]), lineStart
		}
		lineStart = lineEnd
	}
	if fence != 0 {
		return append(out, [2]int{fenceStart, len(text)})
	}
	return append(out, spans(text, prose, len(text))...)
}

// spans lists the inline code spans in text[from:to]: a run of backticks closed by a run of the same length before
// the paragraph ends. A run with no match is plain text.
func spans(text string, from, to int) [][2]int {
	var out [][2]int
	for i := from; i < to; {
		if text[i] != '`' {
			i++
			continue
		}
		n := runLength(text[i:to], '`')
		end := -1
		for j := i + n; j < to && !strings.HasPrefix(text[j:], "\n\n"); {
			if text[j] != '`' {
				j++
				continue
			}
			m := runLength(text[j:to], '`')
			if m == n {
				end = j + m
				break
			}
			j += m
		}
		if end < 0 {
			i += n
			continue
		}
		out = append(out, [2]int{i, end})
		i = end
	}
	return out
}

func runLength(s string, c byte) int {
	n := 0
	for n < len(s) && s[n] == c {
		n++
	}
	return n
}

func inside(ranges [][2]int, i int) bool {
	for _, r := range ranges {
		if i >= r[0] && i < r[1] {
			return true
		}
	}
	return false
}

// Rewrite rewrites the relative link targets of text, a file that moved from oldDir to newDir (the same folder when
// it stayed). Each target is resolved against oldDir, passed to mapPath, and written relative to newDir with its
// anchor kept. A target mapPath does not map keeps pointing at the same path. It reports whether anything changed.
func Rewrite(text, oldDir, newDir string, mapPath func(string) (string, bool)) (string, bool) {
	var b strings.Builder
	last, changed := 0, false
	for _, l := range Find(text) {
		if !IsRelative(l.Target) {
			continue
		}
		p, anchor := Split(l.Target)
		if p == "" {
			continue
		}
		old := filepath.Join(oldDir, filepath.FromSlash(p))
		dest, ok := mapPath(old)
		if !ok {
			dest = old
		}
		if dest == filepath.Join(newDir, filepath.FromSlash(p)) {
			continue
		}
		rel, err := filepath.Rel(newDir, dest)
		if err != nil {
			continue
		}
		rel = filepath.ToSlash(rel)
		if strings.HasSuffix(p, "/") {
			rel += "/"
		}
		b.WriteString(text[last:l.Start])
		b.WriteString(rel + anchor)
		last, changed = l.End, true
	}
	if !changed {
		return text, false
	}
	b.WriteString(text[last:])
	return b.String(), true
}

// Unlink replaces each relative link of text, a file in dir, whose target path drop reports by its text: the link text
// of a link, the alt text of an image. It reports whether anything changed.
func Unlink(text, dir string, drop func(string) bool) (string, bool) {
	var b strings.Builder
	last := 0
	for _, l := range Find(text) {
		p, _ := Split(l.Target)
		if l.Open < last || !IsRelative(l.Target) || p == "" || !drop(filepath.Join(dir, filepath.FromSlash(p))) {
			continue
		}
		b.WriteString(text[last:l.Open])
		b.WriteString(l.Text)
		last = l.Close
	}
	if last == 0 {
		return text, false
	}
	b.WriteString(text[last:])
	return b.String(), true
}

// Moves maps the old absolute paths of moved files and folders to their new ones.
type Moves map[string]string

// Map returns where path is now: its own entry, else the same place inside its nearest moved folder.
func (m Moves) Map(path string) (string, bool) {
	if to, ok := m[path]; ok {
		return to, true
	}
	best := ""
	for from := range m {
		if len(from) > len(best) && strings.HasPrefix(path, from+string(filepath.Separator)) {
			best = from
		}
	}
	if best == "" {
		return "", false
	}
	return m[best] + path[len(best):], true
}

// Invert maps the new paths back to the old ones.
func (m Moves) Invert() Moves {
	out := Moves{}
	for from, to := range m {
		out[to] = from
	}
	return out
}

// Files lists every Markdown file under the given folders, once each, in path order. A missing folder is skipped.
func Files(roots ...string) ([]string, error) {
	seen := map[string]bool{}
	for _, root := range roots {
		err := filepath.WalkDir(root, func(path string, d fs.DirEntry, err error) error {
			if err != nil {
				if errors.Is(err, fs.ErrNotExist) && path == root {
					return filepath.SkipDir
				}
				return err
			}
			if !d.IsDir() && strings.HasSuffix(d.Name(), ".md") {
				seen[path] = true
			}
			return nil
		})
		if err != nil {
			return nil, err
		}
	}
	out := make([]string, 0, len(seen))
	for path := range seen {
		out = append(out, path)
	}
	sort.Strings(out)
	return out, nil
}

// From lists the old paths, in order.
func (m Moves) From() []string {
	out := make([]string, 0, len(m))
	for from := range m {
		out = append(out, from)
	}
	sort.Strings(out)
	return out
}

// To lists the new paths, in order.
func (m Moves) To() []string {
	out := make([]string, 0, len(m))
	for _, to := range m {
		out = append(out, to)
	}
	sort.Strings(out)
	return out
}

// Sources lists the files among files that link into one of targets: a relative link whose path, resolved against the
// file's folder, is a target or lies inside a target folder. Links are not indexed, so it reads the files on every
// call and the files stay the only source of truth. Every link rewrite finds the files to rewrite through it.
func Sources(files, targets []string) ([]string, error) {
	var out []string
	for _, file := range files {
		data, err := os.ReadFile(file)
		if err != nil {
			return nil, err
		}
		if linksInto(string(data), filepath.Dir(file), targets) {
			out = append(out, file)
		}
	}
	return out, nil
}

func linksInto(text, dir string, targets []string) bool {
	for _, l := range Find(text) {
		p, _ := Split(l.Target)
		if !IsRelative(l.Target) || p == "" {
			continue
		}
		path := filepath.Join(dir, filepath.FromSlash(p))
		for _, t := range targets {
			if path == t || strings.HasPrefix(path, t+string(filepath.Separator)) {
				return true
			}
		}
	}
	return false
}

// Failure is a file whose links could not be rewritten.
type Failure struct {
	Path string
	Err  error
}

// RewriteFiles rewrites the links of each file for moves, which have already happened: a file that moved is listed at
// its new path and its links are resolved against its old folder. redirects, which may be nil, map further paths that
// no file was moved from, such as a ticket's file name under a column it is no longer in; they never tell where a file
// came from. A file listed twice is rewritten once. It returns the files it wrote and the ones it could not read or
// write, and carries on past a failure.
func RewriteFiles(files []string, moves, redirects Moves) ([]string, []Failure) {
	back, seen := moves.Invert(), map[string]bool{}
	mapPath := func(path string) (string, bool) {
		if to, ok := moves.Map(path); ok {
			return to, true
		}
		to, ok := redirects[path]
		return to, ok
	}
	var written []string
	var failed []Failure
	for _, path := range files {
		if seen[path] {
			continue
		}
		seen[path] = true
		data, err := os.ReadFile(path)
		if err != nil {
			failed = append(failed, Failure{path, err})
			continue
		}
		old := path
		if from, ok := back.Map(path); ok {
			old = from
		}
		text, changed := Rewrite(string(data), filepath.Dir(old), filepath.Dir(path), mapPath)
		if !changed {
			continue
		}
		if _, err := store.Write(path, []byte(text), store.HashBytes(data)); err != nil {
			failed = append(failed, Failure{path, err})
			continue
		}
		written = append(written, path)
	}
	return written, failed
}
```

- [x] **Step 4: Run them, watch them pass.** `go test ./internal/mdlink/` → `ok`.
- [x] **Step 5: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal/mdlink && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(mdlink): find and rewrite relative markdown links"`.

### Task 2: Move keeps links working

**Files:**
- Modify: `internal/config/config.go:64-69`
- Modify: `internal/domain/service.go`
- Modify: `internal/domain/move.go:3-12, 65-70`
- Modify: `internal/cli/root.go:110-121`
- Test: `internal/domain/domain_test.go`, `cmd/diskette/testdata/move.txtar`

**Interfaces:**
- Consumes: `mdlink.Files(roots ...string) ([]string, error)`, `mdlink.Sources(files, targets []string) ([]string, error)`, `(mdlink.Moves).From() []string`, `(mdlink.Moves).To() []string`, `mdlink.RewriteFiles(files []string, moves, redirects Moves) ([]string, []Failure)`, `mdlink.Failure{Path string; Err error}`, `(*config.Config).TicketsDir() string`, `(*Service).rel(path string) string`, `(*Service).abs(rel string) string`, `(*Service).Move(code, column string, pos *int) (api.Ticket, error)`, `(*Service).Update(code string, e Edit) (api.Ticket, error)`, the test helpers `setup(t *testing.T) *Service` and `read(t *testing.T, s *Service, rel string) string` in `internal/domain/domain_test.go`.
- Produces: `(*config.Config).LinkRoots() []string`, the field `Service.Warn func(message string)`, `(*Service).rewriteLinks(moves mdlink.Moves)`, the test helper `writeFile(t *testing.T, s *Service, rel, text string)`.

- [x] **Step 1: Write the failing test.** Append to `internal/domain/domain_test.go` (its imports already hold `os`, `path/filepath` and `strings`):

```go
// writeFile writes text to a file given relative to the project, making its folder.
func writeFile(t *testing.T, s *Service, rel, text string) {
	t.Helper()
	path := s.abs(rel)
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(text), 0o644); err != nil {
		t.Fatal(err)
	}
}

func TestMoveKeepsLinksIntoAndOutOfTheFolder(t *testing.T) {
	s := setup(t)
	a, _ := s.Create(NewTicket{Title: "A"})
	b, _ := s.Create(NewTicket{Title: "B"})
	toB, toA := "See [B](../ABC-0002/ABC-0002-ticket-b.md#notes).", "See [A](../ABC-0001/ABC-0001-ticket-a.md)."
	if _, err := s.Update(a.Code, Edit{Body: &toB}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Update(b.Code, Edit{Body: &toA}); err != nil {
		t.Fatal(err)
	}
	writeFile(t, s, "docs/wiki/notes.md", "[A](../dev/backlog/ABC-0001/ABC-0001-ticket-a.md)\n")

	moved, err := s.Move(a.Code, "done", nil)
	if err != nil {
		t.Fatal(err)
	}
	for rel, want := range map[string]string{
		moved.Path:           "[B](../../backlog/ABC-0002/ABC-0002-ticket-b.md#notes)",
		b.Path:               "[A](../../done/ABC-0001/ABC-0001-ticket-a.md)",
		"docs/wiki/notes.md": "[A](../dev/done/ABC-0001/ABC-0001-ticket-a.md)",
	} {
		if file := read(t, s, rel); !strings.Contains(file, want) {
			t.Errorf("%s has no %s:\n%s", rel, want, file)
		}
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/domain/ -run TestMoveKeepsLinksIntoAndOutOfTheFolder` → FAIL, three lines such as `docs/wiki/notes.md has no [A](../dev/done/ABC-0001/ABC-0001-ticket-a.md)`.
- [x] **Step 3: Name the folders whose links are kept.** In `internal/config/config.go`, right after the line `func (c *Config) HasType(name string) bool    { return slices.Contains(c.Types, name) }`, add:

```go
// LinkRoots are the folders whose Markdown files have their relative links kept working: the tickets root, which
// holds the sprint files, and docs/wiki.
func (c *Config) LinkRoots() []string {
	return []string{c.TicketsDir(), filepath.Join(c.Dir, "docs", "wiki")}
}
```

- [x] **Step 4: Add the warning hook and the rewrite.** In `internal/domain/service.go`, add `"fmt"` to the standard imports and `"github.com/lioneil/diskette/internal/mdlink"` after the `lock` import. Add a field to `Service` after `GitEmail func() string`:

```go
	// Warn reports something that went wrong after a change was made, such as a link left unrewritten.
	Warn func(message string)
```

Change the last line of `Open` to:

```go
	return &Service{cfg: cfg, ix: ix, Now: time.Now, GitEmail: func() string { return config.GitEmail(cfg.Dir) }, Warn: func(string) {}}, nil
```

and append to the file:

```go
// rewriteLinks rewrites, for moves that have already happened, the links of the files under the link roots that link
// into a moved path and of the moved files themselves. A file it cannot rewrite is reported through Warn and left as
// it is.
func (s *Service) rewriteLinks(moves mdlink.Moves) {
	files, err := mdlink.Files(s.cfg.LinkRoots()...)
	if err != nil {
		s.Warn("links were not rewritten: " + err.Error())
		return
	}
	sources, err := mdlink.Sources(files, moves.From())
	if err != nil {
		s.Warn("links were not rewritten: " + err.Error())
		return
	}
	moved, err := mdlink.Files(moves.To()...)
	if err != nil {
		s.Warn("links were not rewritten: " + err.Error())
		return
	}
	_, failed := mdlink.RewriteFiles(append(sources, moved...), moves, nil)
	for _, f := range failed {
		s.Warn(fmt.Sprintf("links in %s were not rewritten: %v", s.rel(f.Path), f.Err))
	}
}
```

- [x] **Step 5: Rewrite after a cross-column move.** In `internal/domain/move.go`, add `"github.com/lioneil/diskette/internal/mdlink"` to the imports after the `index` import, and in `Move`, after the loop `for _, w := range others { ... }` and before its `return nil`, add:

```go
		if cross {
			s.rewriteLinks(mdlink.Moves{filepath.Dir(t.Path): target})
		}
```

A move within one column has `cross` false, so it renames nothing and rewrites nothing. `Archive` calls `Move`, so it rewrites too.

- [x] **Step 6: Run it, watch it pass.** `go test ./internal/domain/` → `ok`.
- [x] **Step 7: Print the warnings.** In `internal/cli/root.go`, change the end of `service` from `return domain.Open(cfg)` to:

```go
	s, err := domain.Open(cfg)
	if err != nil {
		return nil, err
	}
	s.Warn = func(message string) { fmt.Fprintln(a.stderr, "warning: "+message) }
	return s, nil
```

- [x] **Step 8: Drive it end to end.** In `cmd/diskette/testdata/move.txtar`, insert before the line `-- no.txt --`:

```
# moving keeps relative links into and out of the ticket's folder working
diskette new 'Linked'
cp linked.md docs/dev/backlog/ABC-0004/ABC-0004-ticket-linked.md
cp first.md docs/dev/backlog/ABC-0001/ABC-0001-ticket-first.md
diskette move ABC-0004 review
grep '\(\.\./\.\./backlog/ABC-0001/ABC-0001-ticket-first\.md#top\)' docs/dev/review/ABC-0004/ABC-0004-ticket-linked.md
grep '\(\.\./\.\./review/ABC-0004/ABC-0004-ticket-linked\.md\)' docs/dev/backlog/ABC-0001/ABC-0001-ticket-first.md

```

and append at the end of the file:

```
-- linked.md --
---
title: Linked
type: feature
priority: Medium
---

Follows [First](../ABC-0001/ABC-0001-ticket-first.md#top).
-- first.md --
---
title: First
type: feature
priority: Medium
---

Leads to [Linked](../ABC-0004/ABC-0004-ticket-linked.md).
```

At that point of the script ABC-0002 was deleted with `--hard` and the sequence is 3, so `new 'Linked'` mints ABC-0004, and ABC-0001 is back in `backlog`.

- [x] **Step 9: Run the script.** `go test ./cmd/diskette/ -run TestScripts/move` → `ok`.
- [x] **Step 10: Commit.** `test -z "$(gofmt -l .)" && go vet ./... && go test ./internal/... ./cmd/...` → every package `ok`; then `git add internal cmd && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(domain): keep relative links working when a ticket moves"`.

### Testing

- [x] **Unit** · `internal/mdlink/mdlink_test.go`: `TestFindSkipsCodeAndReadsEveryForm`, `TestRewriteFollowsMovesBothWays`, `TestMovesMapFilesInsideAMovedFolder`, `TestSourcesAndRewriteFilesFollowAMove`. `internal/domain/domain_test.go`: `TestMoveKeepsLinksIntoAndOutOfTheFolder`.
- [x] **Feature** · `cmd/diskette/testdata/move.txtar`: a move to `review` rewrites the moved ticket's link out (anchor kept) and the staying ticket's link in.
- [x] **Verification** · Spec VP-3, its move step (its renumber step is proven with Phase 2). Tick only after Verified when holds (use the verification skill).

##### Manual *(covers VP-3, the move step)*

1. Build: `cd /home/user/diskette && go build -o /tmp/diskette-manual/diskette ./cmd/diskette`.
2. Make a project with two tickets: `rm -rf /tmp/links-manual && mkdir /tmp/links-manual && cd /tmp/links-manual && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && D=/tmp/diskette-manual/diskette && $D init --key ABC && $D new 'Cache the config' && $D new 'Fix the parser'`.
3. Link them both ways and from the wiki: `printf '\nNeeds [the parser](../ABC-0002/ABC-0002-ticket-fix-the-parser.md).\n' >> docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md && printf '\nUnblocks [the cache](../ABC-0001/ABC-0001-ticket-cache-the-config.md#plan).\n' >> docs/dev/backlog/ABC-0002/ABC-0002-ticket-fix-the-parser.md && mkdir -p docs/wiki && printf '[parser](../dev/backlog/ABC-0002/ABC-0002-ticket-fix-the-parser.md)\n' > docs/wiki/home.md`.
4. `$D move ABC-0002 todo`. Expect `ABC-0002	docs/dev/todo/ABC-0002/ABC-0002-ticket-fix-the-parser.md` and no `warning:` line.
5. `grep -h 'parser\](\|cache\](' docs/dev/*/ABC-000*/*.md docs/wiki/home.md`. Expect `Needs [the parser](../../todo/ABC-0002/ABC-0002-ticket-fix-the-parser.md).`, `Unblocks [the cache](../../backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md#plan).` and `[parser](../dev/todo/ABC-0002/ABC-0002-ticket-fix-the-parser.md)`.
6. A move within one column rewrites nothing: `cp docs/wiki/home.md /tmp/links-manual-home.md && $D move ABC-0002 todo --index 0 && cmp docs/wiki/home.md /tmp/links-manual-home.md && echo same`. Expect `same`.
7. Cleanup: `rm -rf /tmp/links-manual /tmp/links-manual-home.md /tmp/diskette-manual`.

---

## Phase 2: Reindex and renumber

`reindex` rebuilds the index on request and `renumber` gives a ticket a fresh code, renaming its files and rewriting the links to it. Both ship and are tested alone, on top of the link rewriting from Phase 1.

### Task 3: The ticket listing in the store, and Reset in the index

**Files:**
- Modify: `internal/store/ticket.go:3-10, 59`
- Modify: `internal/index/index.go:8, 208-240, 252, 380, 531-538`
- Test: `internal/index/index_test.go`

**Interfaces:**
- Consumes: `(*Index).Refresh() (Changes, error)`, `(*Index).List(q Query) ([]api.Ticket, error)`, the test helpers `setup(t *testing.T) (*config.Config, *Index)` and `write(t *testing.T, cfg *config.Config, column, code, front, body string) string` in `internal/index/index_test.go`.
- Produces: `store.TicketFolders(ticketsDir string, columns []string) ([]string, error)`, `store.TicketFiles(ticketsDir string, columns []string) ([]string, error)`, `(*Index).Reset() error`.

- [x] **Step 1: Write the failing test.** Append to `internal/index/index_test.go`:

```go
func TestResetEmptiesTheIndexUntilTheNextRefresh(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\nlabels: [perf]\n", "Body.")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	if err := ix.Reset(); err != nil {
		t.Fatal(err)
	}
	if tickets, err := ix.List(Query{All: true}); err != nil || len(tickets) != 0 {
		t.Fatalf("after reset %v %v", tickets, err)
	}
	ch, err := ix.Refresh()
	if err != nil || !slices.Equal(ch.Added, []string{"ABC-0001"}) {
		t.Fatalf("refresh %+v %v", ch, err)
	}
	if tickets, err := ix.List(Query{Labels: []string{"perf"}, Text: "cache"}); err != nil || len(tickets) != 1 {
		t.Errorf("rebuilt %v %v", tickets, err)
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/index/ -run TestReset` fails to compile: `ix.Reset undefined (type *Index has no field or method Reset)`.
- [x] **Step 3: Move the folder walk to the store.** In `internal/store/ticket.go`, add `"errors"`, `"io/fs"` and `"os"` to the imports, and right after `func FileName(code, slug string) string { return code + "-ticket-" + slug + ".md" }` add:

```go
// TicketFolders lists the folders in each column under ticketsDir, as <column>/<code>, in column order and then name
// order. It reads the folders instead of globbing so a project path with glob characters still works, and it follows
// a symlinked folder.
func TicketFolders(ticketsDir string, columns []string) ([]string, error) {
	var out []string
	for _, column := range columns {
		columnDir := filepath.Join(ticketsDir, column)
		entries, err := os.ReadDir(columnDir)
		if errors.Is(err, fs.ErrNotExist) {
			continue
		}
		if err != nil {
			return nil, err
		}
		for _, e := range entries {
			if isFolder(columnDir, e) {
				out = append(out, filepath.Join(columnDir, e.Name()))
			}
		}
	}
	return out, nil
}

// TicketFiles lists the ticket files in the column folders under ticketsDir, as <column>/<code>/<code>-ticket-*.md.
func TicketFiles(ticketsDir string, columns []string) ([]string, error) {
	folders, err := TicketFolders(ticketsDir, columns)
	if err != nil {
		return nil, err
	}
	var out []string
	for _, folder := range folders {
		files, err := os.ReadDir(folder)
		if errors.Is(err, fs.ErrNotExist) {
			continue
		}
		if err != nil {
			return nil, err
		}
		for _, file := range files {
			if ok, _ := filepath.Match(filepath.Base(folder)+"-ticket-*.md", file.Name()); ok {
				out = append(out, filepath.Join(folder, file.Name()))
			}
		}
	}
	return out, nil
}

// isFolder reports whether a directory entry is a folder, following a symlink to its target.
func isFolder(dir string, entry os.DirEntry) bool {
	if entry.Type()&fs.ModeSymlink == 0 {
		return entry.IsDir()
	}
	info, err := os.Stat(filepath.Join(dir, entry.Name()))
	return err == nil && info.IsDir()
}
```

- [x] **Step 4: Use it in the index and add Reset.** In `internal/index/index.go`: delete the method `ticketFiles` (its comment and body, lines 208-240) and the function `isFolder` (lines 531-538), remove the `"io/fs"` import, and in `refresh` change `paths, err := ix.ticketFiles()` to:

```go
	paths, err := store.TicketFiles(ix.cfg.TicketsDir(), ix.cfg.Workflow.Columns)
```

The comment at the top of `refresh` ("The folders are listed only after that") still holds. Then add, right before the comment `// Get returns the indexed ticket with code, and false when there is none.`:

```go
// Reset empties the index tables, so the next refresh reads every ticket file again.
func (ix *Index) Reset() error {
	tx, err := ix.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	for _, table := range []string{"tickets", "labels", "links", "tickets_fts"} {
		if _, err := tx.Exec(`DELETE FROM ` + table); err != nil {
			return err
		}
	}
	return tx.Commit()
}
```

- [x] **Step 5: Run the index and store tests.** `go test ./internal/index/ ./internal/store/` → both `ok`. `TestRefreshFindsTicketsInAProjectFolderWithGlobCharacters` and `TestRefreshFollowsASymlinkedTicketFolder` still pass, so the moved walk keeps both behaviours.
- [x] **Step 6: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(index): add reset and list ticket files in the store"`.

### Task 4: Reindex

**Files:**
- Create: `internal/domain/reindex.go`
- Create: `internal/cli/reindex.go`
- Modify: `internal/cli/table.go:103`, `internal/cli/root.go:42`
- Test: `internal/domain/domain_test.go`, `internal/cli/reindex_test.go`

**Interfaces:**
- Consumes: `lock.Acquire(stateDir string) (*lock.Lock, error)`, `(*lock.Lock).Release() error`, `(*index.Index).Reset() error`, `(*index.Index).Refresh() (index.Changes, error)` (`Changes.Added []string`, `Changes.Warnings []string`), `Service.Warn func(message string)`, `(*app).with(fn func(*domain.Service) error) error`, `count(n int, noun string) string` (`internal/cli/sprint.go`), `args(n int, usage string) cobra.PositionalArgs`, `fail.New(kind fail.Kind, message, hint string) *fail.Error`, the test helper `run(t *testing.T, args ...string) (int, string, string)` in `internal/cli/errors_test.go`, which passes a `strings.Reader` as stdin.
- Produces: `(*Service).Reindex() (int, error)`, `isTerminal(r io.Reader) bool`, `(*app).reindexCmd() *cobra.Command`.

- [x] **Step 1: Write the failing tests.** Append to `internal/domain/domain_test.go`:

```go
func TestReindexRebuildsFromTheFiles(t *testing.T) {
	s := setup(t)
	for _, title := range []string{"A", "B"} {
		if _, err := s.Create(NewTicket{Title: title}); err != nil {
			t.Fatal(err)
		}
	}
	n, err := s.Reindex()
	if err != nil || n != 2 {
		t.Fatalf("reindex %d %v", n, err)
	}
	if tickets, err := s.List(index.Query{All: true}); err != nil || len(tickets) != 2 {
		t.Errorf("list %v %v", tickets, err)
	}
}
```

and create `internal/cli/reindex_test.go`:

```go
package cli

import (
	"strings"
	"testing"
)

func TestReindexNeedsForceWithoutATerminal(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatal("init failed")
	}
	if code, _, _ := run(t, "new", "Cache the config"); code != 0 {
		t.Fatal("new failed")
	}
	if code, _, stderr := run(t, "reindex"); code != 2 || !strings.Contains(stderr, "hint: run diskette reindex --force") {
		t.Errorf("without --force: %d %q", code, stderr)
	}
	if code, stdout, _ := run(t, "reindex", "--force"); code != 0 || stdout != "indexed 1 ticket\n" {
		t.Errorf("with --force: %d %q", code, stdout)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/domain/ -run TestReindex` fails to compile: `s.Reindex undefined`. `go test ./internal/cli/ -run TestReindex` → FAIL: `without --force: 2 "error: unknown command \"reindex\" for \"diskette\"\nhint: run diskette --help\n"`.
- [x] **Step 3: Rebuild in the domain.** Create `internal/domain/reindex.go`:

```go
package domain

import "github.com/lioneil/diskette/internal/lock"

// Reindex empties the index and rebuilds it from the ticket files under the lock, and returns how many tickets it
// indexed. What the rebuild skips is reported through Warn. It does not go through mutate, so a sprint file that
// cannot be read does not stop the rebuild.
func (s *Service) Reindex() (int, error) {
	l, err := lock.Acquire(s.cfg.StateDir())
	if err != nil {
		return 0, err
	}
	defer l.Release()
	if err := s.ix.Reset(); err != nil {
		return 0, err
	}
	ch, err := s.ix.Refresh()
	if err != nil {
		return 0, err
	}
	for _, w := range ch.Warnings {
		s.Warn(w)
	}
	return len(ch.Added), nil
}
```

- [x] **Step 4: Ask on a terminal only.** Append to `internal/cli/table.go` (it already imports `io`, `os` and `golang.org/x/term`):

```go
// isTerminal reports whether r is a terminal, so a command can ask a question on it.
func isTerminal(r io.Reader) bool {
	f, ok := r.(*os.File)
	return ok && term.IsTerminal(int(f.Fd()))
}
```

Create `internal/cli/reindex.go`:

```go
package cli

import (
	"bufio"
	"fmt"
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
)

func (a *app) reindexCmd() *cobra.Command {
	var force bool
	c := &cobra.Command{
		Use:   "reindex",
		Short: "Rebuild the index from the ticket files",
		Args:  args(0, "reindex [--force]"),
		RunE: func(*cobra.Command, []string) error {
			if !force {
				if !isTerminal(a.stdin) {
					return fail.New(fail.Validation, "reindex asks before it rebuilds, and stdin is not a terminal", "run diskette reindex --force")
				}
				fmt.Fprint(a.stdout, "Rebuild the index from the files? [y/N] ")
				line, _ := bufio.NewReader(a.stdin).ReadString('\n')
				if answer := strings.ToLower(strings.TrimSpace(line)); answer != "y" && answer != "yes" {
					fmt.Fprintln(a.stdout, "kept the index")
					return nil
				}
			}
			return a.with(func(s *domain.Service) error {
				n, err := s.Reindex()
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(map[string]int{"indexed": n})
				}
				fmt.Fprintf(a.stdout, "indexed %s\n", count(n, "ticket"))
				return nil
			})
		},
	}
	c.Flags().BoolVar(&force, "force", false, "rebuild without asking")
	return c
}
```

and in `internal/cli/root.go` append `a.reindexCmd()` to the `root.AddCommand(...)` call, after `a.sprintCmd()`.

- [x] **Step 5: Run them, watch them pass.** `go test ./internal/domain/ ./internal/cli/` → both `ok`.
- [x] **Step 6: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(cli): add reindex"`.

### Task 5: Renumber in the domain

**Files:**
- Create: `internal/domain/renumber.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `(*Service).mutate(fn func() error) error`, `(*Service).mint() (string, error)` (takes the next number from `.diskette/sequence`, skipping codes in the index, and writes it back), `(*Service).Get(code string) (api.Ticket, error)`, `(*Service).rel(path string) string`, `(*Service).abs(rel string) string`, `(*Service).rewriteLinks(moves mdlink.Moves)`, `(*config.Config).LinkRoots() []string`, `store.TicketFolders(ticketsDir string, columns []string) ([]string, error)`, `store.TicketFiles(ticketsDir string, columns []string) ([]string, error)`, `store.DocKind(code, name string) (string, bool)`, `store.DocFileName(code, kind, slug string) string`, `store.Rename(from, to string) error`, `store.Write(path string, data []byte, expectedHash string) (string, error)`, `store.HashBytes(data []byte) string`, `mdlink.Files(roots ...string) ([]string, error)`, `type mdlink.Moves map[string]string`, the test helpers `setup`, `read` and `writeFile(t *testing.T, s *Service, rel, text string)` in `internal/domain/domain_test.go`.
- Produces: `domain.Renumbered{Old string; Ticket api.Ticket; Left, Mentions []string}`, `(*Service).Renumber(ref string) (Renumbered, error)` (ref is a code or an absolute ticket file path), and, for the caller that already holds the lock, `(*Service).renumber(path string) (Renumbered, error)`, whose result carries only `Ticket.Code`.

- [x] **Step 1: Write the failing tests.** Append to `internal/domain/domain_test.go`:

```go
func TestRenumberAFolderOfItsOwn(t *testing.T) {
	s := setup(t)
	a, _ := s.Create(NewTicket{Title: "A"})
	b, _ := s.Create(NewTicket{Title: "B"})
	if _, err := s.Link(a.Code, "relates", b.Code); err != nil {
		t.Fatal(err)
	}
	toB, toA := "See [B](../ABC-0002/ABC-0002-ticket-b.md).", "Tracked as ABC-0002, after [A](../ABC-0001/ABC-0001-ticket-a.md)."
	if _, err := s.Update(a.Code, Edit{Body: &toB}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Update(b.Code, Edit{Body: &toA}); err != nil {
		t.Fatal(err)
	}
	if _, _, err := s.Doc(b.Code, "spec"); err != nil {
		t.Fatal(err)
	}

	r, err := s.Renumber(b.Code)
	if err != nil {
		t.Fatal(err)
	}
	if r.Old != "ABC-0002" || r.Ticket.Code != "ABC-0003" || r.Ticket.Path != "docs/dev/backlog/ABC-0003/ABC-0003-ticket-b.md" {
		t.Fatalf("got %+v", r)
	}
	if _, err := os.Stat(s.abs("docs/dev/backlog/ABC-0003/ABC-0003-spec-b.md")); err != nil {
		t.Errorf("spec not renamed: %v", err)
	}
	if _, err := os.Stat(s.abs("docs/dev/backlog/ABC-0002")); !os.IsNotExist(err) {
		t.Errorf("old folder still there: %v", err)
	}
	if file := read(t, s, r.Ticket.Path); !strings.Contains(file, "Tracked as ABC-0003, after [A](../ABC-0001/ABC-0001-ticket-a.md).") {
		t.Errorf("ticket:\n%s", file)
	}
	if file := read(t, s, a.Path); !strings.Contains(file, "[B](../ABC-0003/ABC-0003-ticket-b.md)") {
		t.Errorf("link not rewritten:\n%s", file)
	}
	if !slices.Equal(r.Mentions, []string{a.Path}) {
		t.Errorf("mentions %v", r.Mentions)
	}
}

func TestRenumberOneOfTwoTicketsInAFolder(t *testing.T) {
	s := setup(t)
	a, _ := s.Create(NewTicket{Title: "A"})
	writeFile(t, s, "docs/dev/backlog/ABC-0001/ABC-0001-ticket-other.md", "---\ntitle: Other\n---\n")
	writeFile(t, s, "docs/dev/backlog/ABC-0001/ABC-0001-spec-other.md", "# Spec for ABC-0001\n")
	writeFile(t, s, "docs/dev/backlog/ABC-0001/comments/ABC-0001-comment-20261027-140200-ada.md", "---\nauthor: ada\n---\n")

	_, err := s.Renumber(a.Code)
	if f := fail.As(err); f.Kind != fail.Validation || f.Hint != "run diskette renumber docs/dev/backlog/ABC-0001/ABC-0001-ticket-other.md" {
		t.Fatalf("shared code: %v (hint %q)", err, f.Hint)
	}
	r, err := s.Renumber(s.abs("docs/dev/backlog/ABC-0001/ABC-0001-ticket-other.md"))
	if err != nil {
		t.Fatal(err)
	}
	if r.Ticket.Code != "ABC-0002" || r.Ticket.Title != "Other" {
		t.Fatalf("got %+v", r.Ticket)
	}
	if spec := read(t, s, "docs/dev/backlog/ABC-0002/ABC-0002-spec-other.md"); spec != "# Spec for ABC-0002\n" {
		t.Errorf("spec %q", spec)
	}
	if _, err := os.Stat(s.abs(a.Path)); err != nil {
		t.Errorf("the other ticket moved: %v", err)
	}
	if !slices.Equal(r.Left, []string{"docs/dev/backlog/ABC-0001/comments/ABC-0001-comment-20261027-140200-ada.md"}) {
		t.Errorf("left %v", r.Left)
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/domain/ -run TestRenumber` fails to compile: `s.Renumber undefined`.
- [x] **Step 3: Write the renumber.** Create `internal/domain/renumber.go`:

```go
package domain

import (
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"sort"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
)

// Renumbered is a ticket that took a new code. Left lists the files that stayed in its old folder, which it shared
// with another ticket, and Mentions the files that still name the old code. Paths are relative to the project.
type Renumbered struct {
	Old      string
	Ticket   api.Ticket
	Left     []string
	Mentions []string
}

// Renumber gives a ticket the next code from the sequence. ref is a code held by one ticket file, or the absolute path
// of a ticket file, which tells apart two tickets that share a code.
func (s *Service) Renumber(ref string) (Renumbered, error) {
	var out Renumbered
	err := s.mutate(func() error {
		path, err := s.ticketFile(ref)
		if err != nil {
			return err
		}
		out, err = s.renumber(path)
		return err
	})
	if err != nil {
		return Renumbered{}, err
	}
	out.Ticket, err = s.Get(out.Ticket.Code)
	return out, err
}

// ticketFile finds the one ticket file that ref names, by its absolute path or by its code.
func (s *Service) ticketFile(ref string) (string, error) {
	files, err := store.TicketFiles(s.cfg.TicketsDir(), s.cfg.Workflow.Columns)
	if err != nil {
		return "", err
	}
	var found []string
	for _, f := range files {
		if f == ref || filepath.Base(filepath.Dir(f)) == ref {
			found = append(found, s.rel(f))
		}
	}
	switch len(found) {
	case 0:
		return "", fail.New(fail.NotFound, "no ticket "+ref, "run diskette list --all to see every code")
	case 1:
		return s.abs(found[0]), nil
	}
	return "", fail.New(fail.Validation, ref+" is the code of "+strings.Join(found, " and "), "run diskette renumber "+found[len(found)-1])
}

// renumber gives the ticket file at path the next code. With the folder to itself, the folder and every file in it
// named after the old code take the new code. Sharing it, the ticket file and the documents with its subject move to
// a new folder and everything else stays. The old code is replaced in the moved Markdown files and links to the moved
// files are rewritten. The caller holds the lock and has refreshed the index.
func (s *Service) renumber(path string) (Renumbered, error) {
	folder := filepath.Dir(path)
	old := filepath.Base(folder)
	out := Renumbered{Old: old}
	tickets, err := store.TicketFiles(filepath.Dir(filepath.Dir(folder)), []string{filepath.Base(filepath.Dir(folder))})
	if err != nil {
		return out, err
	}
	shared := 0
	for _, t := range tickets {
		if filepath.Dir(t) == folder {
			shared++
		}
	}
	code, err := s.freeCode()
	if err != nil {
		return out, err
	}
	out.Ticket.Code = code
	target := filepath.Join(filepath.Dir(folder), code)
	moves := mdlink.Moves{}
	if shared == 1 {
		if err := store.Rename(folder, target); err != nil {
			return out, err
		}
		moves[folder] = target
		err = filepath.WalkDir(target, func(p string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() || !strings.HasPrefix(d.Name(), old+"-") {
				return err
			}
			renamed := filepath.Join(filepath.Dir(p), code+strings.TrimPrefix(d.Name(), old))
			rel, _ := filepath.Rel(target, p)
			moves[filepath.Join(folder, rel)] = renamed
			return store.Rename(p, renamed)
		})
	} else {
		err = s.split(path, target, moves, &out)
	}
	if err != nil {
		return out, err
	}
	if err := replaceCode(target, old, code); err != nil {
		return out, err
	}
	s.rewriteLinks(moves)
	out.Mentions, err = s.mentions(old, target, folder)
	return out, err
}

// freeCode mints codes until one has no folder in any column, since a folder the index does not know, such as one
// holding no ticket file, would otherwise be reused.
func (s *Service) freeCode() (string, error) {
	folders, err := store.TicketFolders(s.cfg.TicketsDir(), s.cfg.Workflow.Columns)
	if err != nil {
		return "", err
	}
	for {
		code, err := s.mint()
		if err != nil {
			return "", err
		}
		if !slices.ContainsFunc(folders, func(f string) bool { return filepath.Base(f) == code }) {
			return code, nil
		}
	}
}

// split moves the ticket file at path and the documents with its subject from their shared folder to target, and
// lists in out.Left every other file of the folder but the other ticket files.
func (s *Service) split(path, target string, moves mdlink.Moves, out *Renumbered) error {
	folder, old, code := filepath.Dir(path), out.Old, out.Ticket.Code
	subject := strings.TrimSuffix(strings.TrimPrefix(filepath.Base(path), old+"-ticket-"), ".md")
	if err := os.MkdirAll(target, 0o755); err != nil {
		return err
	}
	return filepath.WalkDir(folder, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		kind, ok := store.DocKind(old, d.Name())
		if filepath.Dir(p) != folder || !ok || kind == "comment" || d.Name() != store.DocFileName(old, kind, subject) {
			if kind != "ticket" {
				out.Left = append(out.Left, s.rel(p))
			}
			return nil
		}
		moved := filepath.Join(target, store.DocFileName(code, kind, subject))
		moves[p] = moved
		return store.Rename(p, moved)
	})
}

// replaceCode replaces the old code with the new one in every Markdown file under dir.
func replaceCode(dir, old, code string) error {
	pattern := regexp.MustCompile(`\b` + regexp.QuoteMeta(old) + `\b`)
	return filepath.WalkDir(dir, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || !strings.HasSuffix(d.Name(), ".md") {
			return err
		}
		data, err := os.ReadFile(p)
		if err != nil {
			return err
		}
		if !pattern.Match(data) {
			return nil
		}
		_, err = store.Write(p, pattern.ReplaceAll(data, []byte(code)), store.HashBytes(data))
		return err
	})
}

// mentions lists the Markdown files under the link roots that still name code, outside the folders skipped.
func (s *Service) mentions(code string, skip ...string) ([]string, error) {
	files, err := mdlink.Files(s.cfg.LinkRoots()...)
	if err != nil {
		return nil, err
	}
	pattern := regexp.MustCompile(`\b` + regexp.QuoteMeta(code) + `\b`)
	var out []string
	for _, f := range files {
		inside := false
		for _, dir := range skip {
			inside = inside || strings.HasPrefix(f, dir+string(filepath.Separator))
		}
		if inside {
			continue
		}
		data, err := os.ReadFile(f)
		if err != nil {
			return nil, err
		}
		if pattern.Match(data) {
			out = append(out, s.rel(f))
		}
	}
	sort.Strings(out)
	return out, nil
}
```

Two choices this code makes: a ticket with its folder to itself has every file named after the old code renamed, comments included, while a ticket sharing its folder takes only its ticket file and the documents with its own subject, leaving the rest listed in `Left` (the other ticket's ticket file is not listed). `freeCode` keeps minting while a column already has a folder of that code, since the index does not know a folder that holds no ticket file.

- [x] **Step 4: Run them, watch them pass.** `go test ./internal/domain/` → `ok`.
- [x] **Step 5: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(domain): renumber a ticket and rewrite the links to it"`.

### Task 6: The renumber command

**Files:**
- Create: `internal/cli/renumber.go`
- Modify: `internal/cli/root.go:42`
- Test: `cmd/diskette/testdata/renumber.txtar`

**Interfaces:**
- Consumes: `(*Service).Renumber(ref string) (Renumbered, error)` with `Renumbered{Old string; Ticket api.Ticket; Left, Mentions []string}`, `(*app).with(fn func(*domain.Service) error) error`, `(*app).printJSON(v any) error`, `args(n int, usage string) cobra.PositionalArgs`; the built `diskette` binary through testscript (`cmd/diskette/main_test.go` registers it, and `TestScripts` runs every file in `cmd/diskette/testdata`).
- Produces: `(*app).renumberCmd() *cobra.Command`. Output: `renumbered <OLD> to <NEW>`, then one `left in the old folder: <path>` line per file left behind, then one `still mentions <OLD>: <path>` line per file; `--json` prints the ticket.

- [x] **Step 1: Write the script.** Create `cmd/diskette/testdata/renumber.txtar`:

```
# reindex asks first, so without a terminal it needs --force
exec git init -q
exec git config user.email ada@example.com
exec git config user.name 'Ada Lovelace'
diskette init --key ABC
diskette new 'Cache the config'
diskette new 'Fix the parser'
! diskette reindex
stderr '^error: reindex asks before it rebuilds, and stdin is not a terminal$'
stderr '^hint: run diskette reindex --force$'
diskette reindex --force
stdout '^indexed 2 tickets$'
diskette list
stdout 'ABC-0001'
stdout 'ABC-0002'

# two tickets that link to each other keep both links through a move and a renumber
cp cache.md docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
cp parser.md docs/dev/backlog/ABC-0002/ABC-0002-ticket-fix-the-parser.md
diskette move ABC-0002 todo
grep '\(\.\./\.\./todo/ABC-0002/ABC-0002-ticket-fix-the-parser\.md\)' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
grep '\(\.\./\.\./backlog/ABC-0001/ABC-0001-ticket-cache-the-config\.md#plan\)' docs/dev/todo/ABC-0002/ABC-0002-ticket-fix-the-parser.md
diskette renumber ABC-0002
stdout '^renumbered ABC-0002 to ABC-0003$'
stdout '^still mentions ABC-0002: docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config\.md$'
exists docs/dev/todo/ABC-0003/ABC-0003-ticket-fix-the-parser.md
! exists docs/dev/todo/ABC-0002
grep '^Tracked as ABC-0003\.$' docs/dev/todo/ABC-0003/ABC-0003-ticket-fix-the-parser.md
grep '\(\.\./\.\./todo/ABC-0003/ABC-0003-ticket-fix-the-parser\.md\)' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
grep '\(\.\./\.\./backlog/ABC-0001/ABC-0001-ticket-cache-the-config\.md#plan\)' docs/dev/todo/ABC-0003/ABC-0003-ticket-fix-the-parser.md
grep '^links: \{relates: \[ABC-0002\]\}$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
diskette renumber ABC-0003 --json
stdout '"code":"ABC-0004"'

# a code two ticket files share is renumbered by path
cp other.md docs/dev/backlog/ABC-0001/ABC-0001-ticket-other.md
! diskette renumber ABC-0001
stderr '^error: ABC-0001 is the code of docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config\.md and docs/dev/backlog/ABC-0001/ABC-0001-ticket-other\.md$'
stderr '^hint: run diskette renumber docs/dev/backlog/ABC-0001/ABC-0001-ticket-other\.md$'
diskette renumber docs/dev/backlog/ABC-0001/ABC-0001-ticket-other.md
stdout '^renumbered ABC-0001 to ABC-0005$'
exists docs/dev/backlog/ABC-0005/ABC-0005-ticket-other.md
exists docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md

-- cache.md --
---
title: Cache the config
type: feature
priority: Medium
links: {relates: [ABC-0002]}
---

## Plan

Blocked by [the parser](../ABC-0002/ABC-0002-ticket-fix-the-parser.md).
-- parser.md --
---
title: Fix the parser
type: bug
priority: High
---

Unblocks [the cache](../ABC-0001/ABC-0001-ticket-cache-the-config.md#plan).

Tracked as ABC-0002.
-- other.md --
---
title: Other
type: task
priority: Low
---
```

- [x] **Step 2: Run it, watch it fail.** `go test ./cmd/diskette/ -run TestScripts/renumber` → FAIL at `diskette renumber ABC-0002` with `unknown command "renumber"`.
- [x] **Step 3: Add the command.** Create `internal/cli/renumber.go`:

```go
package cli

import (
	"fmt"
	"path/filepath"
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) renumberCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "renumber CODE|PATH",
		Short: "Give a ticket the next code",
		Long:  "PATH is the path of a ticket file, which picks one of two tickets that share a code.",
		Args:  args(1, "renumber CODE|PATH"),
		RunE: func(_ *cobra.Command, argv []string) error {
			ref := argv[0]
			if strings.HasSuffix(ref, ".md") {
				abs, err := filepath.Abs(ref)
				if err != nil {
					return err
				}
				ref = abs
			}
			return a.with(func(s *domain.Service) error {
				r, err := s.Renumber(ref)
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(r.Ticket)
				}
				fmt.Fprintf(a.stdout, "renumbered %s to %s\n", r.Old, r.Ticket.Code)
				for _, path := range r.Left {
					fmt.Fprintf(a.stdout, "left in the old folder: %s\n", path)
				}
				for _, path := range r.Mentions {
					fmt.Fprintf(a.stdout, "still mentions %s: %s\n", r.Old, path)
				}
				return nil
			})
		},
	}
}
```

and in `internal/cli/root.go` append `a.renumberCmd()` to the `root.AddCommand(...)` call, after `a.reindexCmd()`.

- [x] **Step 4: Run it, watch it pass.** `go test ./cmd/diskette/ -run TestScripts/renumber` → `ok`.
- [x] **Step 5: Commit.** `test -z "$(gofmt -l .)" && go vet ./... && go test ./internal/... ./cmd/...` → every package `ok`; then `git add internal cmd && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(cli): add renumber"`.

### Testing

- [x] **Unit** · `internal/index/index_test.go`: `TestResetEmptiesTheIndexUntilTheNextRefresh`. `internal/domain/domain_test.go`: `TestReindexRebuildsFromTheFiles`, `TestRenumberAFolderOfItsOwn`, `TestRenumberOneOfTwoTicketsInAFolder`. `internal/cli/reindex_test.go`: `TestReindexNeedsForceWithoutATerminal`.
- [x] **Feature** · `cmd/diskette/testdata/renumber.txtar`: `reindex` refuses without a terminal and rebuilds with `--force`; two linked tickets keep both links through a `move` and a `renumber`; `renumber` lists the file whose `links:` still names the old code; a shared code is refused with the path hint and renumbered by path.
- [x] **Verification** · Spec VP-3 and VP-4. Tick only after Verified when holds (use the verification skill).

##### Manual *(covers VP-3, VP-4)*

1. Build: `cd /home/user/diskette && go build -o /tmp/diskette-manual/diskette ./cmd/diskette`.
2. Make a project with two tickets that link to each other: `rm -rf /tmp/renumber-manual && mkdir /tmp/renumber-manual && cd /tmp/renumber-manual && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && D=/tmp/diskette-manual/diskette && $D init --key ABC && $D new 'Cache the config' && $D new 'Fix the parser' && $D link ABC-0001 relates ABC-0002 && printf '\nNeeds [the parser](../ABC-0002/ABC-0002-ticket-fix-the-parser.md).\n' >> docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md && printf '\nUnblocks [the cache](../ABC-0001/ABC-0001-ticket-cache-the-config.md#plan).\n' >> docs/dev/backlog/ABC-0002/ABC-0002-ticket-fix-the-parser.md`.
3. Move one: `$D move ABC-0002 todo`. Expect `ABC-0002	docs/dev/todo/ABC-0002/ABC-0002-ticket-fix-the-parser.md`.
4. Renumber it: `$D renumber ABC-0002`. Expect `renumbered ABC-0002 to ABC-0003` and `still mentions ABC-0002: docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md`.
5. `ls docs/dev/todo/ABC-0003 && grep -h 'parser\](\|cache\](' docs/dev/*/ABC-000*/*.md && grep '^links' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md`. Expect `ABC-0003-ticket-fix-the-parser.md`, `Needs [the parser](../../todo/ABC-0003/ABC-0003-ticket-fix-the-parser.md).`, `Unblocks [the cache](../../backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md#plan).` and `links: {relates: [ABC-0002]}` (the reference renumber reports and leaves).
6. Without a terminal: `$D reindex </dev/null; echo "exit $?"`. Expect `error: reindex asks before it rebuilds, and stdin is not a terminal`, `hint: run diskette reindex --force` and `exit 2`.
7. `$D reindex --force && $D list`. Expect `indexed 2 tickets`, then the table with `ABC-0001` in `backlog` and `ABC-0003` in `todo`.
8. On a terminal (`script` gives the command one): `printf 'n\n' | script -qec "$D reindex" /dev/null`. Expect `Rebuild the index from the files? [y/N] kept the index`. Then `printf 'y\n' | script -qec "$D reindex" /dev/null`. Expect `Rebuild the index from the files? [y/N] indexed 2 tickets`.
9. Cleanup: `rm -rf /tmp/renumber-manual /tmp/diskette-manual`.

---

## Phase 3: Doctor and check

`health` scans the files for eight kinds of problem and fixes four; `doctor` reports them (and fixes with `--fix`) and `check` fails CI on any. It ships alone: the scan reads plain Diskette projects, so it does not wait for the importer.

### Task 7: The problem scan

**Files:**
- Modify: `internal/api/api.go:112`
- Create: `internal/health/health.go`
- Test: `internal/health/health_test.go`

**Interfaces:**
- Consumes: `config.Init(dir, key, name string) (*config.Config, error)`, `(*config.Config).TicketsDir() string`, `(*config.Config).StateDir() string`, `(*config.Config).LinkRoots() []string`, `cfg.Workflow.Columns []string`, `cfg.Project.Key string`, `store.TicketFolders(ticketsDir string, columns []string) ([]string, error)`, `store.TicketFiles(ticketsDir string, columns []string) ([]string, error)`, `store.Read(path string) (*store.Doc, error)`, `(*store.Doc).Bytes() ([]byte, error)` (fails on frontmatter read line by line), `(*store.Doc).Get(key string) string`, `(*store.Doc).GetLinks() map[string][]string`, `store.LinkKinds []string`, `store.SprintCode(name string) (string, bool)`, `store.CodeLess(a, b string) bool`, `store.ErrNoFrontmatter`, `mdlink.Files(roots ...string) ([]string, error)`, `mdlink.Find(text string) []mdlink.Link`, `mdlink.Split(target string) (string, string)`, `mdlink.IsRelative(target string) bool`.
- Produces: `api.Problem{Kind, Code string; Paths []string; Message string; Fixed bool}` (JSON `kind`, `code`, `paths`, `message`, `fixed`), `health.Kinds = []string{"parse", "split", "duplicate", "orphan", "sprint", "sequence", "link", "reference"}`, `health.Scan(cfg *config.Config) ([]api.Problem, error)`, and inside the package `scan(cfg *config.Config) ([]finding, error)` with `finding{api.Problem; abs []string; target string}` (the absolute paths behind `Paths`, and a link's target as written).

Problem messages, one per kind, in the order of `Kinds` and then in code or path order: `parse` `<path> has no frontmatter block` or `<path> has frontmatter that is not valid YAML` (ticket, comment and sprint files; a file read line by line counts, since it cannot be written back); `split` `is in <column> and <column>` (same subject, or one copy with no ticket file); `duplicate` `<N> tickets share this code` (different subjects, in one folder or two); `orphan` `<folder> holds no ticket file`; `sprint` `<SPRINT> and <SPRINT> are active at once`; `sequence` `.diskette/sequence is <n>, below <CODE>`; `link` `<target> does not exist`; `reference` `parent <CODE> has no ticket` or `<kind> <CODE> has no ticket`. A link or sprint problem has no code.

- [x] **Step 1: Write the failing test.** Create `internal/health/health_test.go`:

```go
package health

import (
	"os"
	"path/filepath"
	"slices"
	"testing"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
)

func setup(t *testing.T) *config.Config {
	t.Helper()
	cfg, err := config.Init(t.TempDir(), "ABC", "")
	if err != nil {
		t.Fatal(err)
	}
	return cfg
}

// write writes text to a file given relative to the project, making its folder.
func write(t *testing.T, cfg *config.Config, rel, text string) string {
	t.Helper()
	path := filepath.Join(cfg.Dir, filepath.FromSlash(rel))
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(text), 0o644); err != nil {
		t.Fatal(err)
	}
	return path
}

func kinds(problems []api.Problem) []string {
	out := []string{}
	for _, p := range problems {
		out = append(out, p.Kind)
	}
	return out
}

func TestScanFindsEachKind(t *testing.T) {
	cfg := setup(t)
	write(t, cfg, "docs/dev/backlog/ABC-0001/ABC-0001-ticket-broken.md", "no frontmatter\n")
	write(t, cfg, "docs/dev/backlog/ABC-0002/ABC-0002-ticket-split.md", "---\ntitle: Split\nparent: ABC-0009\n---\n\n[gone](../ABC-0009/ABC-0009-ticket-gone.md)\n")
	write(t, cfg, "docs/dev/done/ABC-0002/notes.md", "Added on a branch.\n")
	write(t, cfg, "docs/dev/backlog/ABC-0003/ABC-0003-ticket-one.md", "---\ntitle: One\n---\n")
	write(t, cfg, "docs/dev/todo/ABC-0003/ABC-0003-ticket-two.md", "---\ntitle: Two\n---\n")
	write(t, cfg, "docs/dev/todo/ABC-0004/notes.txt", "left behind\n")
	write(t, cfg, "docs/dev/sprints/SPRINT-0001-first.md", "---\nname: First\nstate: active\n---\n")
	write(t, cfg, "docs/dev/sprints/SPRINT-0002-second.md", "---\nname: Second\nstate: active\n---\n")

	problems, err := Scan(cfg)
	if err != nil {
		t.Fatal(err)
	}
	if got := kinds(problems); !slices.Equal(got, Kinds) {
		t.Fatalf("kinds %v", got)
	}
	want := []api.Problem{
		{Kind: "parse", Code: "ABC-0001", Paths: []string{"docs/dev/backlog/ABC-0001/ABC-0001-ticket-broken.md"}, Message: "docs/dev/backlog/ABC-0001/ABC-0001-ticket-broken.md has no frontmatter block"},
		{Kind: "split", Code: "ABC-0002", Paths: []string{"docs/dev/backlog/ABC-0002", "docs/dev/done/ABC-0002"}, Message: "is in backlog and done"},
		{Kind: "duplicate", Code: "ABC-0003", Paths: []string{"docs/dev/backlog/ABC-0003/ABC-0003-ticket-one.md", "docs/dev/todo/ABC-0003/ABC-0003-ticket-two.md"}, Message: "2 tickets share this code"},
		{Kind: "orphan", Code: "ABC-0004", Paths: []string{"docs/dev/todo/ABC-0004"}, Message: "docs/dev/todo/ABC-0004 holds no ticket file"},
		{Kind: "sprint", Paths: []string{"docs/dev/sprints/SPRINT-0001-first.md", "docs/dev/sprints/SPRINT-0002-second.md"}, Message: "SPRINT-0001 and SPRINT-0002 are active at once"},
		{Kind: "sequence", Code: "ABC-0004", Paths: []string{".diskette/sequence"}, Message: ".diskette/sequence is 0, below ABC-0004"},
		{Kind: "link", Paths: []string{"docs/dev/backlog/ABC-0002/ABC-0002-ticket-split.md"}, Message: "../ABC-0009/ABC-0009-ticket-gone.md does not exist"},
		{Kind: "reference", Code: "ABC-0002", Paths: []string{"docs/dev/backlog/ABC-0002/ABC-0002-ticket-split.md"}, Message: "parent ABC-0009 has no ticket"},
	}
	for i := range want {
		if !slices.Equal(problems[i].Paths, want[i].Paths) || problems[i].Code != want[i].Code || problems[i].Message != want[i].Message {
			t.Errorf("%s:\n got %+v\nwant %+v", want[i].Kind, problems[i], want[i])
		}
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/health/` fails to compile: `undefined: api.Problem`, `undefined: Scan`, `undefined: Kinds`.
- [x] **Step 3: Add the shape.** Append to `internal/api/api.go`:

```go
// Problem is one thing doctor or check found in the files. Code is empty for a problem that belongs to no ticket, such
// as a broken link. Paths are relative to the project folder, with / separators. Fixed is set on a repair doctor --fix
// made, whose Message says what it did.
type Problem struct {
	Kind    string   `json:"kind"`
	Code    string   `json:"code"`
	Paths   []string `json:"paths"`
	Message string   `json:"message"`
	Fixed   bool     `json:"fixed"`
}
```

- [x] **Step 4: Write the scan.** Create `internal/health/health.go`:

```go
// Package health finds the problems doctor and check report by reading the files directly, never the index, and
// repairs the ones that have one right answer. It takes no lock: the caller holds it.
package health

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"sort"
	"strconv"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
)

// Kinds are the kinds of problem, in the order they are reported and fixed.
var Kinds = []string{"parse", "split", "duplicate", "orphan", "sprint", "sequence", "link", "reference"}

// finding is a problem with what a fix needs: the absolute paths behind Paths and, for a link, its target.
type finding struct {
	api.Problem
	abs    []string
	target string
}

// Scan reads the files and returns every problem, in the order of Kinds.
func Scan(cfg *config.Config) ([]api.Problem, error) {
	found, err := scan(cfg)
	out := make([]api.Problem, len(found))
	for i, f := range found {
		out[i] = f.Problem
	}
	return out, err
}

type scanner struct {
	cfg     *config.Config
	folders map[string][]string   // code to its folders, in column order
	files   map[string][]string   // code to its ticket files
	tickets map[string]*store.Doc // ticket file to its doc, for the files that parse
	found   []finding
}

func scan(cfg *config.Config) ([]finding, error) {
	s := &scanner{cfg: cfg, folders: map[string][]string{}, files: map[string][]string{}, tickets: map[string]*store.Doc{}}
	for _, step := range []func() error{s.read, s.sprints, s.sequence, s.links} {
		if err := step(); err != nil {
			return nil, err
		}
	}
	s.copies()
	s.references()
	sort.SliceStable(s.found, func(i, j int) bool {
		return slices.Index(Kinds, s.found[i].Kind) < slices.Index(Kinds, s.found[j].Kind)
	})
	return s.found, nil
}

func (s *scanner) rel(path string) string {
	r, err := filepath.Rel(s.cfg.Dir, path)
	if err != nil {
		return path
	}
	return filepath.ToSlash(r)
}

func (s *scanner) add(kind, code, message string, paths ...string) *finding {
	f := finding{Problem: api.Problem{Kind: kind, Code: code, Message: message}, abs: paths}
	for _, p := range paths {
		f.Paths = append(f.Paths, s.rel(p))
	}
	s.found = append(s.found, f)
	return &s.found[len(s.found)-1]
}

// parseProblem records a file that fails to parse, or that was read line by line and cannot be written back.
func (s *scanner) parseProblem(code, path string, err error) {
	why := "has frontmatter that is not valid YAML"
	if errors.Is(err, store.ErrNoFrontmatter) {
		why = "has no frontmatter block"
	}
	s.add("parse", code, s.rel(path)+" "+why, path)
}

// readDoc reads a file, and returns nil after recording a parse problem when it fails to parse or cannot be rewritten.
func (s *scanner) readDoc(code, path string) *store.Doc {
	d, err := store.Read(path)
	if err == nil {
		_, err = d.Bytes()
	}
	if err != nil {
		s.parseProblem(code, path, err)
		return nil
	}
	return d
}

// read lists the ticket folders and files and reads every ticket and comment file.
func (s *scanner) read() error {
	folders, err := store.TicketFolders(s.cfg.TicketsDir(), s.cfg.Workflow.Columns)
	if err != nil {
		return err
	}
	for _, folder := range folders {
		code := filepath.Base(folder)
		s.folders[code] = append(s.folders[code], folder)
		comments, err := os.ReadDir(filepath.Join(folder, "comments"))
		if err != nil && !errors.Is(err, os.ErrNotExist) {
			return err
		}
		for _, c := range comments {
			if !c.IsDir() && strings.HasSuffix(c.Name(), ".md") {
				s.readDoc(code, filepath.Join(folder, "comments", c.Name()))
			}
		}
	}
	files, err := store.TicketFiles(s.cfg.TicketsDir(), s.cfg.Workflow.Columns)
	if err != nil {
		return err
	}
	for _, path := range files {
		code := filepath.Base(filepath.Dir(path))
		s.files[code] = append(s.files[code], path)
		if d := s.readDoc(code, path); d != nil {
			s.tickets[path] = d
		}
	}
	return nil
}

// codes lists the codes of every ticket folder, in code order.
func (s *scanner) codes() []string {
	out := make([]string, 0, len(s.folders))
	for code := range s.folders {
		out = append(out, code)
	}
	sort.Slice(out, func(i, j int) bool { return store.CodeLess(out[i], out[j]) })
	return out
}

func subject(code, path string) string {
	return strings.TrimSuffix(strings.TrimPrefix(filepath.Base(path), code+"-ticket-"), ".md")
}

// copies finds codes held by two ticket files with different subjects, codes whose folder is in two columns as copies
// of one ticket, and folders that hold no ticket file of a code with no ticket anywhere.
func (s *scanner) copies() {
	for _, code := range s.codes() {
		folders, files := s.folders[code], s.files[code]
		subjects := map[string]bool{}
		for _, f := range files {
			subjects[subject(code, f)] = true
		}
		switch {
		case len(subjects) > 1:
			s.add("duplicate", code, fmt.Sprintf("%d tickets share this code", len(files)), files...)
		case len(folders) > 1 && len(files) > 0:
			columns := make([]string, len(folders))
			for i, f := range folders {
				columns[i] = filepath.Base(filepath.Dir(f))
			}
			s.add("split", code, "is in "+strings.Join(columns, " and "), folders...)
		case len(files) == 0:
			for _, f := range folders {
				s.add("orphan", code, s.rel(f)+" holds no ticket file", f)
			}
		}
	}
}

// sprints reads every sprint file and finds more than one active sprint.
func (s *scanner) sprints() error {
	dir := filepath.Join(s.cfg.TicketsDir(), "sprints")
	entries, err := os.ReadDir(dir)
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	var codes, paths []string
	for _, e := range entries {
		code, ok := store.SprintCode(e.Name())
		if !ok || e.IsDir() {
			continue
		}
		path := filepath.Join(dir, e.Name())
		if d := s.readDoc(code, path); d != nil && d.Get("state") == "active" {
			codes, paths = append(codes, code), append(paths, path)
		}
	}
	if len(codes) > 1 {
		s.add("sprint", "", strings.Join(codes, " and ")+" are active at once", paths...)
	}
	return nil
}

// sequence finds a .diskette/sequence lower than the highest KEY-<digits> code.
func (s *scanner) sequence() error {
	path := filepath.Join(s.cfg.StateDir(), "sequence")
	data, err := os.ReadFile(path)
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}
	n, _ := strconv.Atoi(strings.TrimSpace(string(data)))
	top, code := highest(s.cfg.Project.Key, s.codes())
	if top > n {
		s.add("sequence", code, fmt.Sprintf(".diskette/sequence is %d, below %s", n, code), path)
	}
	return nil
}

// highest returns the highest number among the KEY-<digits> codes, with its code. Legacy codes do not count.
func highest(key string, codes []string) (int, string) {
	pattern := regexp.MustCompile(`^` + regexp.QuoteMeta(key) + `-([0-9]+)$`)
	top, code := 0, ""
	for _, c := range codes {
		if m := pattern.FindStringSubmatch(c); m != nil {
			if n, _ := strconv.Atoi(m[1]); n > top {
				top, code = n, c
			}
		}
	}
	return top, code
}

// links finds relative links in the scanned files that point at a path that does not exist.
func (s *scanner) links() error {
	files, err := mdlink.Files(s.cfg.LinkRoots()...)
	if err != nil {
		return err
	}
	for _, file := range files {
		data, err := os.ReadFile(file)
		if err != nil {
			return err
		}
		for _, l := range mdlink.Find(string(data)) {
			p, _ := mdlink.Split(l.Target)
			if !mdlink.IsRelative(l.Target) || p == "" {
				continue
			}
			if _, err := os.Stat(filepath.Join(filepath.Dir(file), filepath.FromSlash(p))); errors.Is(err, os.ErrNotExist) {
				s.add("link", "", l.Target+" does not exist", file).target = l.Target
			}
		}
	}
	return nil
}

// references finds a parent or a link that names a code with no ticket.
func (s *scanner) references() {
	paths := make([]string, 0, len(s.tickets))
	for path := range s.tickets {
		paths = append(paths, path)
	}
	sort.Strings(paths)
	for _, path := range paths {
		d, code := s.tickets[path], filepath.Base(filepath.Dir(path))
		if parent := d.Get("parent"); parent != "" && len(s.files[parent]) == 0 {
			s.add("reference", code, "parent "+parent+" has no ticket", path)
		}
		links := d.GetLinks()
		for _, kind := range store.LinkKinds {
			for _, target := range links[kind] {
				if len(s.files[target]) == 0 {
					s.add("reference", code, kind+" "+target+" has no ticket", path)
				}
			}
		}
	}
}
```

- [x] **Step 5: Run it, watch it pass.** `go test ./internal/health/` → `ok`.
- [x] **Step 6: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(health): find problems in the ticket files"`.

### Task 8: Git dates and document names in the store

**Files:**
- Create: `internal/store/git.go`
- Modify: `internal/store/ticket.go:82`
- Test: `internal/store/store_test.go`

**Interfaces:**
- Consumes: the `git` binary.
- Produces: `store.GitDates(path string) (time.Time, time.Time, bool)` (author dates of the first and last commit of the file, following renames; false outside git or for a file no commit has), `store.CodePattern` (the regexp text `[A-Z][A-Z0-9]*-(?:[0-9]{8}-[0-9]{6}[a-z]?|[0-9]+)`), `store.SplitDocName(name string) (code, kind, subject string, ok bool)`.

- [x] **Step 1: Write the failing tests.** In `internal/store/store_test.go`, add `"os/exec"` and `"time"` to the imports and append:

```go
func TestGitDatesFollowRenames(t *testing.T) {
	dir := t.TempDir()
	git := func(date string, args ...string) {
		t.Helper()
		cmd := exec.Command("git", args...)
		cmd.Dir = dir
		cmd.Env = append(os.Environ(), "GIT_AUTHOR_DATE="+date, "GIT_COMMITTER_DATE="+date)
		if out, err := cmd.CombinedOutput(); err != nil {
			t.Fatalf("git %v: %v\n%s", args, err, out)
		}
	}
	git("", "init", "-q")
	git("", "config", "user.email", "ada@example.com")
	git("", "config", "user.name", "Ada Lovelace")
	if err := os.WriteFile(filepath.Join(dir, "a.md"), []byte("a\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	git("2026-07-03T02:46:22+08:00", "add", "a.md")
	git("2026-07-03T02:46:22+08:00", "commit", "-qm", "add")
	git("2026-07-05T09:00:00+08:00", "mv", "a.md", "b.md")
	git("2026-07-05T09:00:00+08:00", "commit", "-qm", "rename")

	first, last, ok := GitDates(filepath.Join(dir, "b.md"))
	if !ok || first.Format(time.RFC3339) != "2026-07-03T02:46:22+08:00" || last.Format(time.RFC3339) != "2026-07-05T09:00:00+08:00" {
		t.Errorf("dates %v %v %v", first, last, ok)
	}
	if err := os.WriteFile(filepath.Join(dir, "new.md"), []byte("n\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if _, _, ok := GitDates(filepath.Join(dir, "new.md")); ok {
		t.Error("an untracked file has git dates")
	}
}

func TestSplitDocNameKeepsLegacyCodes(t *testing.T) {
	for name, want := range map[string][3]string{
		"ABC-0002-spec-fix-the-parser.md":          {"ABC-0002", "spec", "fix-the-parser"},
		"ABC-20260703-024622a-plan-in-gui-crud.md": {"ABC-20260703-024622a", "plan", "in-gui-crud"},
	} {
		code, kind, subject, ok := SplitDocName(name)
		if !ok || [3]string{code, kind, subject} != want {
			t.Errorf("%s: %q %q %q %v", name, code, kind, subject, ok)
		}
	}
	if _, _, _, ok := SplitDocName("README.md"); ok {
		t.Error("README.md split")
	}
}
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/store/` fails to compile: `undefined: GitDates`, `undefined: SplitDocName`.
- [x] **Step 3: Read the git dates.** Create `internal/store/git.go`:

```go
package store

import (
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

// GitDates returns the author dates of the first and the last commit that touched the file at path, following
// renames. It reports false when git is missing, the file is outside a repository or no commit has it.
func GitDates(path string) (time.Time, time.Time, bool) {
	cmd := exec.Command("git", "log", "--follow", "--format=%aI", "--", filepath.Base(path))
	cmd.Dir = filepath.Dir(path)
	out, err := cmd.Output()
	dates := strings.Fields(string(out))
	if err != nil || len(dates) == 0 {
		return time.Time{}, time.Time{}, false
	}
	last, err := time.Parse(time.RFC3339, dates[0])
	if err != nil {
		return time.Time{}, time.Time{}, false
	}
	first, err := time.Parse(time.RFC3339, dates[len(dates)-1])
	if err != nil {
		return time.Time{}, time.Time{}, false
	}
	return first, last, true
}
```

- [x] **Step 4: Split document names.** In `internal/store/ticket.go`, right before the comment `// CodeLess orders codes by number, so ABC-10000 sorts after ABC-9999.`, add:

```go
// CodePattern matches a ticket code: KEY-<digits>, or a legacy KEY-<date>-<time> code with an optional letter after
// the time, as in DEV-20260703-024622a.
const CodePattern = `[A-Z][A-Z0-9]*-(?:[0-9]{8}-[0-9]{6}[a-z]?|[0-9]+)`

var docName = regexp.MustCompile(`^(` + CodePattern + `)-([a-z][a-z0-9]*)-(.+)\.md$`)

// SplitDocName cuts a file name of the form <code>-<kind>-<subject>.md into its parts, and reports false for any
// other name.
func SplitDocName(name string) (code, kind, subject string, ok bool) {
	m := docName.FindStringSubmatch(name)
	if m == nil {
		return "", "", "", false
	}
	return m[1], m[2], m[3], true
}
```

- [x] **Step 5: Run them, watch them pass.** `go test ./internal/store/` → `ok`.
- [x] **Step 6: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(store): read git dates and split document names"`.

### Task 9: The fixes

**Files:**
- Create: `internal/health/fix.go`
- Test: `internal/health/health_test.go`

**Interfaces:**
- Consumes: `scan(cfg *config.Config) ([]finding, error)` with `finding{api.Problem; abs []string; target string}`, `health.Scan(cfg *config.Config) ([]api.Problem, error)`, `store.GitDates(path string) (time.Time, time.Time, bool)`, `store.SplitDocName(name string) (code, kind, subject string, ok bool)`, `store.Read(path string) (*store.Doc, error)`, `store.Rename(from, to string) error`, `store.Write(path string, data []byte, expectedHash string) (string, error)`, `store.HashBytes(data []byte) string`, `mdlink.Files(roots ...string) ([]string, error)`, `mdlink.Sources(files, targets []string) ([]string, error)`, `(mdlink.Moves).From() []string`, `mdlink.RewriteFiles(files []string, moves, redirects Moves) ([]string, []Failure)`, `mdlink.Rewrite(text, oldDir, newDir string, mapPath func(string) (string, bool)) (string, bool)`, `mdlink.Split(target string) (string, string)`, the test helpers `setup`, `write` and `kinds` in `internal/health/health_test.go`.
- Produces: `health.Fix(cfg *config.Config, renumber func(path string) (string, error)) ([]api.Problem, error)`. Fixed messages: `merged into <folder>`, `renumbered <path> to <CODE>` (joined with `; ` when a code has more than two tickets), `raised to <n>`, `<target> now points at <new target>`.

- [x] **Step 1: Write the failing test.** In `internal/health/health_test.go`, add `"strings"` and `"time"` to the imports and append:

```go
func TestFixMergesASplitRaisesTheSequenceAndRepairsALink(t *testing.T) {
	cfg := setup(t)
	old := write(t, cfg, "docs/dev/backlog/ABC-0001/ABC-0001-ticket-a.md", "---\ntitle: A\n---\n\nOld.\n")
	write(t, cfg, "docs/dev/backlog/ABC-0001/notes.md", "Only in the old copy.\n")
	write(t, cfg, "docs/dev/done/ABC-0001/ABC-0001-ticket-a.md", "---\ntitle: A\n---\n\nNew.\n")
	write(t, cfg, "docs/dev/done/ABC-0001/extra.md", "Added on a branch.\n")
	stale := time.Now().Add(-time.Hour)
	if err := os.Chtimes(old, stale, stale); err != nil {
		t.Fatal(err)
	}
	write(t, cfg, "docs/dev/todo/ABC-0002/ABC-0002-ticket-b.md", "---\ntitle: B\n---\n")
	write(t, cfg, "docs/wiki/notes.md", "[b](../dev/backlog/ABC-0002/ABC-0002-ticket-b.md) [notes](../dev/backlog/ABC-0001/notes.md) [x](missing.md)\n")

	fixed, err := Fix(cfg, func(string) (string, error) {
		t.Fatal("nothing to renumber")
		return "", nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if got := kinds(fixed); !slices.Equal(got, []string{"split", "sequence", "link"}) {
		t.Fatalf("fixed %+v", fixed)
	}
	if fixed[0].Message != "merged into docs/dev/done/ABC-0001" || fixed[1].Message != "raised to 2" {
		t.Errorf("messages %q %q", fixed[0].Message, fixed[1].Message)
	}
	for _, rel := range []string{"docs/dev/done/ABC-0001/notes.md", "docs/dev/done/ABC-0001/extra.md"} {
		if _, err := os.Stat(filepath.Join(cfg.Dir, filepath.FromSlash(rel))); err != nil {
			t.Errorf("%s: %v", rel, err)
		}
	}
	if data, _ := os.ReadFile(filepath.Join(cfg.TicketsDir(), "done", "ABC-0001", "ABC-0001-ticket-a.md")); !strings.Contains(string(data), "New.") {
		t.Errorf("the older ticket file won:\n%s", data)
	}
	if _, err := os.Stat(filepath.Join(cfg.TicketsDir(), "backlog", "ABC-0001")); !os.IsNotExist(err) {
		t.Errorf("old copy still there: %v", err)
	}
	wiki, _ := os.ReadFile(filepath.Join(cfg.Dir, "docs", "wiki", "notes.md"))
	if string(wiki) != "[b](../dev/todo/ABC-0002/ABC-0002-ticket-b.md) [notes](../dev/done/ABC-0001/notes.md) [x](missing.md)\n" {
		t.Errorf("wiki %q", wiki)
	}
	left, err := Scan(cfg)
	if err != nil || len(left) != 1 || left[0].Message != "missing.md does not exist" {
		t.Errorf("left %+v %v", left, err)
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/health/` fails to compile: `undefined: Fix`.
- [x] **Step 3: Write the fixes.** Create `internal/health/fix.go`:

```go
package health

import (
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
)

// Fix repairs, kind by kind in the order of Kinds, the split, duplicate, sequence and link problems that have one
// right answer, scanning afresh before each kind, and returns each repair as a fixed problem. renumber gives the
// ticket file at path the next code and returns that code.
func Fix(cfg *config.Config, renumber func(path string) (string, error)) ([]api.Problem, error) {
	var fixed []api.Problem
	for _, kind := range []string{"split", "duplicate", "sequence", "link"} {
		found, err := scan(cfg)
		if err != nil {
			return fixed, err
		}
		for _, f := range found {
			if f.Kind != kind {
				continue
			}
			message := ""
			switch kind {
			case "split":
				message, err = merge(cfg, f.abs)
			case "duplicate":
				message, err = renumberLater(cfg, f.abs, renumber)
			case "sequence":
				message, err = raise(cfg, f.Code)
			case "link":
				message, err = relink(cfg, f.abs[0], f.target)
			}
			if err != nil {
				return fixed, err
			}
			if message != "" {
				f.Fixed, f.Message = true, message
				fixed = append(fixed, f.Problem)
			}
		}
	}
	return fixed, nil
}

func rel(cfg *config.Config, path string) string {
	r, err := filepath.Rel(cfg.Dir, path)
	if err != nil {
		return path
	}
	return filepath.ToSlash(r)
}

func modTime(path string) time.Time {
	info, err := os.Stat(path)
	if err != nil {
		return time.Time{}
	}
	return info.ModTime()
}

// merge folds the copies of a split ticket into the copy that has a ticket file, or into the copy whose ticket file is
// newer when more than one has one, the first in column order when they are as new. Every file of the other copies
// moves across, the newer one winning where both hold a file of the same name, the emptied copies are deleted, and
// links into them and out of the moved files are rewritten.
func merge(cfg *config.Config, folders []string) (string, error) {
	keeper, newest := "", time.Time{}
	for _, folder := range folders {
		code := filepath.Base(folder)
		entries, err := os.ReadDir(folder)
		if err != nil {
			return "", err
		}
		for _, e := range entries {
			if ok, _ := filepath.Match(code+"-ticket-*.md", e.Name()); ok {
				if t := modTime(filepath.Join(folder, e.Name())); keeper == "" || t.After(newest) {
					keeper, newest = folder, t
				}
			}
		}
	}
	// Each file of a copy maps to its place in the keeper, kept or not, so links into the copies follow; a moved file is
	// rewritten too, since it now sits in another column.
	moves, moved := mdlink.Moves{}, []string{}
	for _, folder := range folders {
		if folder == keeper {
			continue
		}
		err := filepath.WalkDir(folder, func(p string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() {
				return err
			}
			r, _ := filepath.Rel(folder, p)
			dest := filepath.Join(keeper, r)
			moves[p] = dest
			if info, err := os.Stat(dest); err == nil && !info.ModTime().Before(modTime(p)) {
				return nil
			}
			if err := os.MkdirAll(filepath.Dir(dest), 0o755); err != nil {
				return err
			}
			moved = append(moved, dest)
			return store.Rename(p, dest)
		})
		if err != nil {
			return "", err
		}
		if err := os.RemoveAll(folder); err != nil {
			return "", err
		}
	}
	files, err := mdlink.Files(cfg.LinkRoots()...)
	if err != nil {
		return "", err
	}
	sources, err := mdlink.Sources(files, moves.From())
	if err != nil {
		return "", err
	}
	movedDocs, err := mdlink.Files(moved...)
	if err != nil {
		return "", err
	}
	if _, failed := mdlink.RewriteFiles(append(sources, movedDocs...), moves, nil); len(failed) > 0 {
		return "", fmt.Errorf("links in %s were not rewritten: %w", rel(cfg, failed[0].Path), failed[0].Err)
	}
	return "merged into " + rel(cfg, keeper), nil
}

// renumberLater keeps the ticket file created first and renumbers the others. Created is the created field, then the
// first git commit, then the modification time, each compared only when both files have it and it differs.
func renumberLater(cfg *config.Config, files []string, renumber func(string) (string, error)) (string, error) {
	type when struct {
		path                string
		created, git, mtime time.Time
	}
	all := make([]when, len(files))
	for i, path := range files {
		all[i] = when{path: path, mtime: modTime(path)}
		if d, err := store.Read(path); err == nil {
			all[i].created, _ = time.Parse(time.RFC3339, d.Get("created"))
		}
		all[i].git, _, _ = store.GitDates(path)
	}
	sort.SliceStable(all, func(i, j int) bool {
		a, b := all[i], all[j]
		for _, pair := range [][2]time.Time{{a.created, b.created}, {a.git, b.git}, {a.mtime, b.mtime}} {
			if !pair[0].IsZero() && !pair[1].IsZero() && !pair[0].Equal(pair[1]) {
				return pair[0].Before(pair[1])
			}
		}
		return false
	})
	var done []string
	for _, w := range all[1:] {
		code, err := renumber(w.path)
		if err != nil {
			return "", err
		}
		done = append(done, "renumbered "+rel(cfg, w.path)+" to "+code)
	}
	return strings.Join(done, "; "), nil
}

// raise sets .diskette/sequence to the number of code.
func raise(cfg *config.Config, code string) (string, error) {
	n, err := strconv.Atoi(code[strings.LastIndex(code, "-")+1:])
	if err != nil {
		return "", err
	}
	if _, err := store.Write(filepath.Join(cfg.StateDir(), "sequence"), []byte(strconv.Itoa(n)+"\n"), ""); err != nil {
		return "", err
	}
	return "raised to " + strconv.Itoa(n), nil
}

// relink points a broken link at the one scanned file with the target's file name or, failing that, the one with the
// same kind and subject under another code. It changes nothing and returns "" when there is no single candidate.
func relink(cfg *config.Config, file, target string) (string, error) {
	files, err := mdlink.Files(cfg.LinkRoots()...)
	if err != nil {
		return "", err
	}
	p, _ := mdlink.Split(target)
	name := filepath.Base(filepath.FromSlash(p))
	code, kind, subject, ok := store.SplitDocName(name)
	var named, similar []string
	for _, f := range files {
		c, k, s, isDoc := store.SplitDocName(filepath.Base(f))
		switch {
		case filepath.Base(f) == name:
			named = append(named, f)
		case ok && isDoc && c != code && k == kind && s == subject:
			similar = append(similar, f)
		}
	}
	candidates := named
	if len(named) != 1 {
		candidates = similar
	}
	if len(candidates) != 1 {
		return "", nil
	}
	data, err := os.ReadFile(file)
	if err != nil {
		return "", err
	}
	dir, missing := filepath.Dir(file), filepath.Join(filepath.Dir(file), filepath.FromSlash(p))
	text, changed := mdlink.Rewrite(string(data), dir, dir, func(path string) (string, bool) {
		return candidates[0], path == missing
	})
	if !changed {
		return "", nil
	}
	if _, err := store.Write(file, []byte(text), store.HashBytes(data)); err != nil {
		return "", err
	}
	to, _ := filepath.Rel(dir, candidates[0])
	return target + " now points at " + filepath.ToSlash(to), nil
}
```

The duplicate fix is tested through `Doctor` with the real `renumber` (`TestDoctorRenumbersTheLaterDuplicate` in `internal/domain/domain_test.go`); here the callback fails the test if it is called.

- [x] **Step 4: Run it, watch it pass.** `go test ./internal/health/` → `ok`.
- [x] **Step 5: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(health): merge splits, renumber duplicates, raise the sequence and repair links"`.

### Task 10: Doctor in the domain

**Files:**
- Create: `internal/domain/doctor.go`
- Test: `internal/domain/domain_test.go`

**Interfaces:**
- Consumes: `lock.Acquire(stateDir string) (*lock.Lock, error)`, `(*index.Index).Refresh() (index.Changes, error)`, `health.Fix(cfg *config.Config, renumber func(path string) (string, error)) ([]api.Problem, error)`, `health.Scan(cfg *config.Config) ([]api.Problem, error)`, `(*Service).renumber(path string) (Renumbered, error)` (the caller holds the lock; `Renumbered.Ticket.Code` is the new code), the test helpers `setup`, `read` and `writeFile` in `internal/domain/domain_test.go`.
- Produces: `(*Service).Doctor(fix bool) ([]api.Problem, error)`: the repairs, marked `Fixed`, then the problems left.

- [x] **Step 1: Write the failing test.** Append to `internal/domain/domain_test.go`:

```go
func TestDoctorRenumbersTheLaterDuplicate(t *testing.T) {
	s := setup(t)
	first, _ := s.Create(NewTicket{Title: "First"})
	writeFile(t, s, "docs/dev/todo/ABC-0001/ABC-0001-ticket-later.md", "---\ntitle: Later\ncreated: 2026-10-28T09:00:00+08:00\n---\n")
	writeFile(t, s, "docs/wiki/later.md", "[later](../dev/todo/ABC-0001/ABC-0001-ticket-later.md)\n")

	found, err := s.Doctor(false)
	if err != nil || len(found) != 1 || found[0].Kind != "duplicate" || found[0].Fixed {
		t.Fatalf("found %+v %v", found, err)
	}
	fixed, err := s.Doctor(true)
	if err != nil {
		t.Fatal(err)
	}
	if len(fixed) != 1 || !fixed[0].Fixed || fixed[0].Message != "renumbered docs/dev/todo/ABC-0001/ABC-0001-ticket-later.md to ABC-0002" {
		t.Fatalf("fixed %+v", fixed)
	}
	if later, err := s.Get("ABC-0002"); err != nil || later.Title != "Later" || later.Column != "todo" {
		t.Errorf("later %+v %v", later, err)
	}
	if kept, err := s.Get(first.Code); err != nil || kept.Title != "First" {
		t.Errorf("first %+v %v", kept, err)
	}
	if wiki := read(t, s, "docs/wiki/later.md"); wiki != "[later](../dev/todo/ABC-0002/ABC-0002-ticket-later.md)\n" {
		t.Errorf("wiki %q", wiki)
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/domain/ -run TestDoctor` fails to compile: `s.Doctor undefined`.
- [x] **Step 3: Write Doctor.** Create `internal/domain/doctor.go`:

```go
package domain

import (
	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/health"
	"github.com/lioneil/diskette/internal/lock"
)

// Doctor scans the files for problems under the lock. With fix set it first repairs every problem that has one right
// answer, renumbering a duplicate as Renumber does, and returns those repairs, marked fixed, ahead of the problems
// left. It does not go through mutate, so a file that fails to parse is reported instead of stopping it.
func (s *Service) Doctor(fix bool) ([]api.Problem, error) {
	l, err := lock.Acquire(s.cfg.StateDir())
	if err != nil {
		return nil, err
	}
	defer l.Release()
	var fixed []api.Problem
	if fix {
		if _, err := s.ix.Refresh(); err != nil {
			return nil, err
		}
		fixed, err = health.Fix(s.cfg, func(path string) (string, error) {
			r, err := s.renumber(path)
			return r.Ticket.Code, err
		})
		if err != nil {
			return nil, err
		}
		if _, err := s.ix.Refresh(); err != nil {
			return nil, err
		}
	}
	left, err := health.Scan(s.cfg)
	if err != nil {
		return nil, err
	}
	return append(fixed, left...), nil
}
```

- [x] **Step 4: Run it, watch it pass.** `go test ./internal/domain/` → `ok`.
- [x] **Step 5: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(domain): add doctor"`.

### Task 11: The doctor and check commands

**Files:**
- Create: `internal/cli/doctor.go`
- Modify: `internal/cli/root.go:19-24, 42, 53`
- Test: `cmd/diskette/testdata/doctor.txtar`

**Interfaces:**
- Consumes: `(*Service).Doctor(fix bool) ([]api.Problem, error)`, `api.Problem{Kind, Code string; Paths []string; Message string; Fixed bool}`, `(*app).with(fn func(*domain.Service) error) error`, `(*app).printJSON(v any) error`, `args(n int, usage string) cobra.PositionalArgs`; the built `diskette` binary through testscript.
- Produces: the field `app.exit int` (returned by `Execute` when the command succeeds), `(*app).doctorCmd() *cobra.Command`, `(*app).checkCmd() *cobra.Command`, `(*app).writeProblems(problems []api.Problem) error`. Output: one line per problem, `<kind>  <code, or the first path when there is no code>  <message>`, `fixed ` before a repair, then `no problems` when nothing is left unfixed; `--json` prints the array.

- [x] **Step 1: Write the script.** Create `cmd/diskette/testdata/doctor.txtar`:

```
# a clean project has no problems
exec git init -q
exec git config user.email ada@example.com
exec git config user.name 'Ada Lovelace'
diskette init --key ABC
diskette new 'Cache the config'
diskette new 'Fix the parser'
diskette new 'Write the docs'
diskette check
stdout '^no problems$'

# a branch adds a file under the old column after another moves the ticket, a ticket is made by hand with a code in
# use, a link points where a ticket never was, and the sequence is lowered
diskette move ABC-0001 done
mkdir docs/dev/backlog/ABC-0001
cp extra.md docs/dev/backlog/ABC-0001/extra.md
mkdir docs/dev/todo/ABC-0002
cp handmade.md docs/dev/todo/ABC-0002/ABC-0002-ticket-handmade.md
cp docs-ticket.md docs/dev/backlog/ABC-0003/ABC-0003-ticket-write-the-docs.md
cp low-sequence.txt .diskette/sequence

! diskette check
stdout '^split  ABC-0001  is in backlog and done$'
stdout '^duplicate  ABC-0002  2 tickets share this code$'
stdout '^sequence  ABC-0003  \.diskette/sequence is 1, below ABC-0003$'
stdout '^link  docs/dev/backlog/ABC-0003/ABC-0003-ticket-write-the-docs\.md  \.\./\.\./todo/ABC-0001/ABC-0001-ticket-cache-the-config\.md does not exist$'
! stdout 'no problems'
diskette doctor
stdout '^split  ABC-0001'
diskette doctor --json
stdout '"kind":"duplicate","code":"ABC-0002","paths":\["docs/dev/backlog/ABC-0002/ABC-0002-ticket-fix-the-parser.md","docs/dev/todo/ABC-0002/ABC-0002-ticket-handmade.md"\]'

# doctor --fix merges the split, renumbers the later duplicate and repairs the link
diskette doctor --fix
stdout '^fixed split  ABC-0001  merged into docs/dev/done/ABC-0001$'
stdout '^fixed duplicate  ABC-0002  renumbered docs/dev/todo/ABC-0002/ABC-0002-ticket-handmade\.md to ABC-0004$'
stdout '^fixed link  docs/dev/backlog/ABC-0003/ABC-0003-ticket-write-the-docs\.md  \.\./\.\./todo/ABC-0001/ABC-0001-ticket-cache-the-config\.md now points at \.\./\.\./done/ABC-0001/ABC-0001-ticket-cache-the-config\.md$'
stdout '^no problems$'
exists docs/dev/done/ABC-0001/extra.md
! exists docs/dev/backlog/ABC-0001
exists docs/dev/todo/ABC-0004/ABC-0004-ticket-handmade.md
grep '^4$' .diskette/sequence
diskette check
stdout '^no problems$'

# a file that fails to parse is reported, and only check fails on it
cp broken.md docs/dev/done/ABC-0001/ABC-0001-ticket-cache-the-config.md
! diskette check
stdout '^parse  ABC-0001  docs/dev/done/ABC-0001/ABC-0001-ticket-cache-the-config\.md has no frontmatter block$'
diskette doctor --fix
stdout '^parse  ABC-0001'

-- extra.md --
Notes a branch added before it saw the move.
-- handmade.md --
---
title: Handmade
type: task
priority: Low
created: 2099-01-01T00:00:00Z
---
-- docs-ticket.md --
---
title: Write the docs
type: feature
priority: Medium
---

Explain [the cache](../../todo/ABC-0001/ABC-0001-ticket-cache-the-config.md).
-- low-sequence.txt --
1
-- broken.md --
Lost its frontmatter in a bad merge.
```

- [x] **Step 2: Run it, watch it fail.** `go test ./cmd/diskette/ -run TestScripts/doctor` → FAIL at the first `diskette check` with `unknown command "check"`.
- [x] **Step 3: Return the exit code.** In `internal/cli/root.go`, add a field to `app` right after `json bool`:

```go
	// exit is the exit code when the command succeeds: check sets 1 when it finds a problem.
	exit int
```

and change the last line of `Execute` from `return 0` to `return a.exit`.

- [x] **Step 4: Add the commands.** Create `internal/cli/doctor.go`:

```go
package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) doctorCmd() *cobra.Command {
	var fix bool
	c := &cobra.Command{
		Use:   "doctor",
		Short: "Find problems in the ticket files, and repair the ones with one right answer with --fix",
		Args:  args(0, "doctor [--fix]"),
		RunE: func(*cobra.Command, []string) error {
			return a.with(func(s *domain.Service) error {
				problems, err := s.Doctor(fix)
				if err != nil {
					return err
				}
				return a.writeProblems(problems)
			})
		},
	}
	c.Flags().BoolVar(&fix, "fix", false, "repair what has one right answer, then report what is left")
	return c
}

func (a *app) checkCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "check",
		Short: "Find problems in the ticket files and exit 1 when there is any",
		Args:  args(0, "check"),
		RunE: func(*cobra.Command, []string) error {
			return a.with(func(s *domain.Service) error {
				problems, err := s.Doctor(false)
				if err != nil {
					return err
				}
				if len(problems) > 0 {
					a.exit = 1
				}
				return a.writeProblems(problems)
			})
		},
	}
}

// writeProblems prints one line per problem, "<kind>  <code or first path>  <message>", with "fixed " before a repair,
// then "no problems" when none is left unfixed. With --json it prints the array.
func (a *app) writeProblems(problems []api.Problem) error {
	if a.json {
		if problems == nil {
			problems = []api.Problem{}
		}
		return a.printJSON(problems)
	}
	left := 0
	for _, p := range problems {
		where := p.Code
		if where == "" && len(p.Paths) > 0 {
			where = p.Paths[0]
		}
		line := p.Kind + "  " + where + "  " + p.Message
		if p.Fixed {
			line = "fixed " + line
		} else {
			left++
		}
		fmt.Fprintln(a.stdout, line)
	}
	if left == 0 {
		fmt.Fprintln(a.stdout, "no problems")
	}
	return nil
}
```

and in `internal/cli/root.go` append `a.doctorCmd(), a.checkCmd()` to the `root.AddCommand(...)` call, after `a.renumberCmd()`.

- [x] **Step 5: Run it, watch it pass.** `go test ./cmd/diskette/ -run TestScripts/doctor` → `ok`. In the script the duplicate's renumber mints past the lowered sequence (it skips ABC-0002 and ABC-0003, which the index knows) and writes 4, so no sequence repair is left to print; `TestFixMergesASplitRaisesTheSequenceAndRepairsALink` covers that repair.
- [x] **Step 6: Commit.** `test -z "$(gofmt -l .)" && go vet ./... && go test ./internal/... ./cmd/...` → every package `ok`; then `git add internal cmd && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(cli): add doctor and check"`.

### Testing

- [x] **Unit** · `internal/health/health_test.go`: `TestScanFindsEachKind`, `TestFixMergesASplitRaisesTheSequenceAndRepairsALink`. `internal/store/store_test.go`: `TestGitDatesFollowRenames`, `TestSplitDocNameKeepsLegacyCodes`. `internal/domain/domain_test.go`: `TestDoctorRenumbersTheLaterDuplicate`.
- [x] **Feature** · `cmd/diskette/testdata/doctor.txtar`: a split, a duplicate, a lowered sequence and a broken link make `check` exit 1; `doctor --fix` merges, renumbers and repairs; `check` then exits 0; a file with no frontmatter makes `check` exit 1 with a `parse` line while `doctor --fix` exits 0.
- [x] **Verification** · Spec VP-2. Tick only after Verified when holds (use the verification skill). VP-2 names an imported repo; this Manual drives the same four problems on a project made with `init` and `new`, since `import` lands in Phase 4, and the User Testing Guide drives them on an imported one.

##### Manual *(covers VP-2)*

1. Build: `cd /home/user/diskette && go build -o /tmp/diskette-manual/diskette ./cmd/diskette`.
2. Make a project with three tickets: `rm -rf /tmp/doctor-manual && mkdir /tmp/doctor-manual && cd /tmp/doctor-manual && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && D=/tmp/diskette-manual/diskette && $D init --key ABC && $D new 'Cache the config' && $D new 'Fix the parser' && $D new 'Write the docs' && $D move ABC-0001 done`.
3. Copy a ticket folder into a second column with an extra file: `cp -rp docs/dev/done/ABC-0001 docs/dev/review/ABC-0001 && echo 'Notes a branch added.' > docs/dev/review/ABC-0001/extra.md`.
4. Hand-make a ticket with a code in use: `mkdir docs/dev/todo/ABC-0002 && printf -- '---\ntitle: Handmade\ntype: task\npriority: Low\ncreated: 2099-01-01T00:00:00Z\n---\n' > docs/dev/todo/ABC-0002/ABC-0002-ticket-handmade.md`.
5. Point a link at an old path and lower the sequence: `printf '\nExplain [the cache](../../in-progress/ABC-0001/ABC-0001-ticket-cache-the-config.md).\n' >> docs/dev/backlog/ABC-0003/ABC-0003-ticket-write-the-docs.md && echo 1 > .diskette/sequence`.
6. `$D doctor; echo "exit $?"`. Expect four lines, `split  ABC-0001  is in review and done`, `duplicate  ABC-0002  2 tickets share this code`, `sequence  ABC-0003  .diskette/sequence is 1, below ABC-0003` and `link  docs/dev/backlog/ABC-0003/ABC-0003-ticket-write-the-docs.md  ../../in-progress/ABC-0001/ABC-0001-ticket-cache-the-config.md does not exist`, then `exit 0`.
7. `$D check >/dev/null; echo "exit $?"`. Expect `exit 1`.
8. `$D doctor --fix`. Expect `fixed split  ABC-0001  merged into docs/dev/review/ABC-0001` (the copies are as new, so the first in column order is kept), `fixed duplicate  ABC-0002  renumbered docs/dev/todo/ABC-0002/ABC-0002-ticket-handmade.md to ABC-0004`, `fixed link  docs/dev/backlog/ABC-0003/ABC-0003-ticket-write-the-docs.md  ../../in-progress/ABC-0001/ABC-0001-ticket-cache-the-config.md now points at ../../review/ABC-0001/ABC-0001-ticket-cache-the-config.md` and `no problems`.
9. `ls docs/dev/review/ABC-0001 docs/dev/todo; ls docs/dev/done; cat .diskette/sequence`. Expect `ABC-0001-ticket-cache-the-config.md` and `extra.md` in review, `ABC-0004` in todo, nothing in done, and `4` (the highest code).
10. `$D check; echo "exit $?"`. Expect `no problems` and `exit 0`.
11. Break a ticket file: `printf 'no frontmatter\n' > docs/dev/backlog/ABC-0003/ABC-0003-ticket-write-the-docs.md && $D check; echo "exit $?"`. Expect `parse  ABC-0003  docs/dev/backlog/ABC-0003/ABC-0003-ticket-write-the-docs.md has no frontmatter block` and `exit 1`.
12. Cleanup: `rm -rf /tmp/doctor-manual /tmp/diskette-manual`.

---

## Phase 4: Import

`diskette import` turns a `tracker` layout into a Diskette project in place. It ships alone on top of Phases 1 to 3: it uses `mdlink` for the links and the `health` scan for its last step.

### Task 12: Init at a given root

**Files:**
- Modify: `internal/config/config.go:167-190`
- Test: `internal/config/config_test.go`

**Interfaces:**
- Consumes: `config.Load(dir string) (*config.Config, error)`.
- Produces: `config.InitAt(dir, key, name, root string) (*config.Config, error)`; `config.Init(dir, key, name string) (*config.Config, error)` keeps its behaviour by calling `InitAt` with `docs/dev`.

- [x] **Step 1: Write the failing test.** Append to `internal/config/config_test.go`:

```go
func TestInitAtPutsTheTicketsUnderTheRoot(t *testing.T) {
	cfg, err := InitAt(t.TempDir(), "ABC", "", "notes/dev")
	if err != nil {
		t.Fatal(err)
	}
	loaded, err := Load(cfg.Dir)
	if err != nil || loaded.Root != "notes/dev" {
		t.Fatalf("loaded %+v %v", loaded, err)
	}
	if _, err := os.Stat(filepath.Join(cfg.Dir, "notes", "dev", "backlog", ".gitkeep")); err != nil {
		t.Error(err)
	}
}
```

- [x] **Step 2: Run it, watch it fail.** `go test ./internal/config/ -run TestInitAt` fails to compile: `undefined: InitAt`.
- [x] **Step 3: Take the root as an argument.** In `internal/config/config.go`, replace the line `func Init(dir, key, name string) (*Config, error) {` with:

```go
func Init(dir, key, name string) (*Config, error) { return InitAt(dir, key, name, "docs/dev") }

// InitAt makes dir a project whose tickets are under root, a path relative to dir with / separators.
func InitAt(dir, key, name, root string) (*Config, error) {
```

and in the `&Config{...}` literal of what is now `InitAt`, change `Root:    "docs/dev",` to `Root:    root,`.

- [x] **Step 4: Run it, watch it pass.** `go test ./internal/config/` → `ok`.
- [x] **Step 5: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(config): init a project at a given root"`.

### Task 13: The importer

**Files:**
- Create: `internal/importer/importer.go`
- Test: `internal/importer/importer_test.go`

**Interfaces:**
- Consumes: `config.Load(dir string) (*config.Config, error)`, `config.InitAt(dir, key, name, root string) (*config.Config, error)`, `config.File` (`.diskette/config.yml`), `(*config.Config).TicketsDir() string`, `(*config.Config).StateDir() string`, `cfg.Workflow.Columns`, `cfg.Workflow.Resolved`, `cfg.Root`, `lock.Acquire(stateDir string) (*lock.Lock, error)`, `index.Open(cfg *config.Config) (*index.Index, error)`, `(*index.Index).Reset() error`, `(*index.Index).Refresh() (index.Changes, error)`, `health.Scan(cfg *config.Config) ([]api.Problem, error)`, `store.Parse(data []byte) (*store.Doc, error)`, `store.Read(path string) (*store.Doc, error)`, `store.ErrNoFrontmatter`, `store.GitDates(path string) (time.Time, time.Time, bool)`, `store.CodePattern`, `store.FileName(code, slug string) string`, `store.DocFileName(code, kind, slug string) string`, `store.TicketFiles(ticketsDir string, columns []string) ([]string, error)`, `store.Rename(from, to string) error`, `store.Write(path string, data []byte, expectedHash string) (string, error)`, `(*store.Doc).Set(key, value string)`, `(*store.Doc).SetTime(key, value string)`, `type mdlink.Moves map[string]string`, `(mdlink.Moves).From() []string`, `(mdlink.Moves).To() []string`, `mdlink.Files(roots ...string) ([]string, error)`, `mdlink.Sources(files, targets []string) ([]string, error)`, `mdlink.RewriteFiles(files []string, moves, redirects Moves) ([]string, []Failure)`, `mdlink.Unlink(text, dir string, drop func(string) bool) (string, bool)`, `store.HashBytes(data []byte) string`, `fail.New(kind fail.Kind, message, hint string) *fail.Error`, `fail.As(err error) *fail.Error`.
- Produces: `importer.Result{Root string; Tickets int; Left []string; Problems []api.Problem}` (JSON `root`, `tickets`, `left`, `problems`), `importer.Run(dir string) (Result, error)`.

What `Run` does, in order: the tracker folder is `.agent-kit.md`'s `tracker_dir`, else `docs`. With `.diskette/` present it takes the lock and refuses a project that already has tickets (`this project already has diskette tickets`). It plans everything before writing: ticket files `<tracker>/dev/<column>/<CODE>-<slug>.md` in the six tracker columns (a `.md` file there that is not a ticket name, and every file in a folder of `dev/` that is not a column or `artifacts`, is listed as left in place); no ticket refuses with `no tracker tickets under <tracker>/dev`; codes with another prefix refuse with `every code must start with <KEY>-, and these do not: <codes>`; a key that differs from an existing project's refuses with `the project key is <A> but the tracker codes start with <B>`; a ticket with no frontmatter refuses with `<path> has no frontmatter block`; a move onto an existing path refuses with `<path> already exists`. Every refusal is `fail.Validation` and writes nothing. Then it initialises the project when needed, takes the lock, renames, writes the frontmatter, rewrites the links of the moved files and of every Markdown file under the tracker folder and the tickets root that `mdlink.Sources` finds linking into a moved path or a redirect, replaces each link to a file the clean up deletes by its text (an image by its alt text), sets the sequence, cleans up, rebuilds the index and runs the `health` scan.

Two choices this code makes beyond the letter of the spec. Redirects: the tracker left links to a ticket's file name under a column the ticket has since left, so each ticket's file name under every other column maps to its new path, and those links resolve after the import. Quoting: the tracker reads every frontmatter value as a plain string, so `readTicket` single-quotes a value YAML would read as something else (such as `title: [Branding] Add icon support to tracker`) before parsing, and the ticket stays writable.

- [x] **Step 1: Write the failing tests.** Create `internal/importer/importer_test.go`:

```go
package importer

import (
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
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
		cache: {"size: S\n", "order: 2\n", "type: feature\n", "created: 2026-07-03T02:46:22+08:00\n", "updated: 2026-07-03T02:46:22+08:00\n",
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
```

- [x] **Step 2: Run them, watch them fail.** `go test ./internal/importer/` fails to compile: `undefined: Run`.
- [x] **Step 3: Write the importer.** Create `internal/importer/importer.go`:

```go
// Package importer turns agent-kit's tracker layout into a Diskette project in place: flat ticket files under
// <tracker>/dev/<column>/, with specs, plans, reviews, changes and artifacts in folders of their own.
package importer

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"

	"go.yaml.in/yaml/v3"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/health"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/lock"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
)

// columns are the tracker's columns, in board order. They are also the columns init writes.
var columns = []string{"backlog", "todo", "in-progress", "review", "done", "archived"}

// ticketName splits a tracker file name, <code>-<slug>.md, keeping a legacy code whole.
var ticketName = regexp.MustCompile(`^(` + store.CodePattern + `)-(.+)\.md$`)

// Result is what an import did. Paths are relative to the project folder, with / separators.
type Result struct {
	Root     string        `json:"root"`
	Tickets  int           `json:"tickets"`
	Left     []string      `json:"left"`
	Problems []api.Problem `json:"problems"`
}

type ticket struct {
	code, column string
	from, to     string
	doc          *store.Doc
}

type move struct{ from, to string }

// plan is everything an import will do, worked out before anything is written.
type plan struct {
	key     string
	tickets []*ticket
	moves   []move
	aliases mdlink.Moves // where links to a ticket under another column, left stale by the tracker, now point
	left    []string
}

// Run imports the tracker layout of the project in dir. The tracker folder is .agent-kit.md's tracker_dir, else docs.
// Without .diskette/ it initialises the project with the codes' prefix as its key and <tracker>/dev as its root.
// It holds the lock from the moment .diskette/ exists, and writes nothing when the plan is refused.
func Run(dir string) (Result, error) {
	tracker := trackerDir(dir)
	var cfg *config.Config
	if _, err := os.Stat(filepath.Join(dir, config.File)); err == nil {
		if cfg, err = config.Load(dir); err != nil {
			return Result{}, err
		}
		held, err := lock.Acquire(cfg.StateDir())
		if err != nil {
			return Result{}, err
		}
		defer held.Release()
		if err := checkEmpty(cfg); err != nil {
			return Result{}, err
		}
	}
	ticketsDir, resolved := filepath.Join(tracker, "dev"), []string{"done", "archived"}
	if cfg != nil {
		ticketsDir, resolved = cfg.TicketsDir(), cfg.Workflow.Resolved
	}
	p, err := planImport(dir, tracker, ticketsDir, resolved)
	if err != nil {
		return Result{}, err
	}
	if cfg != nil && cfg.Project.Key != p.key {
		return Result{}, fail.New(fail.Validation, fmt.Sprintf("the project key is %s but the tracker codes start with %s", cfg.Project.Key, p.key), "")
	}
	if cfg == nil {
		root, err := filepath.Rel(dir, ticketsDir)
		if err != nil {
			return Result{}, err
		}
		if cfg, err = config.InitAt(dir, p.key, "", filepath.ToSlash(root)); err != nil {
			return Result{}, err
		}
		held, err := lock.Acquire(cfg.StateDir())
		if err != nil {
			return Result{}, err
		}
		defer held.Release()
	}
	if err := p.apply(cfg, tracker); err != nil {
		return Result{}, err
	}
	ix, err := index.Open(cfg)
	if err != nil {
		return Result{}, err
	}
	defer ix.Close()
	if err := ix.Reset(); err != nil {
		return Result{}, err
	}
	if _, err := ix.Refresh(); err != nil {
		return Result{}, err
	}
	problems, err := health.Scan(cfg)
	if err != nil {
		return Result{}, err
	}
	out := Result{Root: cfg.Root, Tickets: len(p.tickets), Left: []string{}, Problems: problems}
	for _, path := range p.left {
		out.Left = append(out.Left, rel(dir, path))
	}
	if out.Problems == nil {
		out.Problems = []api.Problem{}
	}
	return out, nil
}

func rel(dir, path string) string {
	r, err := filepath.Rel(dir, path)
	if err != nil {
		return path
	}
	return filepath.ToSlash(r)
}

// trackerDir is .agent-kit.md's tracker_dir, or docs when it names none.
func trackerDir(dir string) string {
	if d, err := store.Read(filepath.Join(dir, ".agent-kit.md")); err == nil && d.Get("tracker_dir") != "" {
		return filepath.Join(dir, filepath.FromSlash(d.Get("tracker_dir")))
	}
	return filepath.Join(dir, "docs")
}

// checkEmpty refuses a project that already holds a Diskette ticket.
func checkEmpty(cfg *config.Config) error {
	files, err := store.TicketFiles(cfg.TicketsDir(), cfg.Workflow.Columns)
	if err != nil {
		return err
	}
	if len(files) > 0 {
		return fail.New(fail.Validation, "this project already has diskette tickets", "import runs once, into a project with no tickets")
	}
	return nil
}

// planImport reads the tracker layout and works out every move and frontmatter change, refusing a ticket that fails
// to parse, codes with more than one prefix, and a move onto a path that exists.
func planImport(dir, tracker, ticketsDir string, resolved []string) (*plan, error) {
	dev := filepath.Join(tracker, "dev")
	p := &plan{aliases: mdlink.Moves{}}
	for _, column := range columns {
		entries, err := os.ReadDir(filepath.Join(dev, column))
		if err != nil && !errors.Is(err, fs.ErrNotExist) {
			return nil, err
		}
		for _, e := range entries {
			from := filepath.Join(dev, column, e.Name())
			m := ticketName.FindStringSubmatch(e.Name())
			if e.IsDir() || m == nil {
				if strings.HasSuffix(e.Name(), ".md") {
					p.left = append(p.left, from)
				}
				continue
			}
			to := filepath.Join(ticketsDir, column, m[1], store.FileName(m[1], m[2]))
			p.tickets = append(p.tickets, &ticket{code: m[1], column: column, from: from, to: to})
			p.moves = append(p.moves, move{from, to})
		}
	}
	if len(p.tickets) == 0 {
		return nil, fail.New(fail.Validation, "no tracker tickets under "+rel(dir, dev), "run diskette import in the folder that holds the tracker layout")
	}
	if err := p.checkPrefix(); err != nil {
		return nil, err
	}
	others, err := os.ReadDir(dev)
	if err != nil {
		return nil, err
	}
	for _, e := range others {
		if !e.IsDir() || e.Name() == "artifacts" || slices.Contains(columns, e.Name()) {
			continue
		}
		err := filepath.WalkDir(filepath.Join(dev, e.Name()), func(path string, d fs.DirEntry, err error) error {
			if err == nil && !d.IsDir() {
				p.left = append(p.left, path)
			}
			return err
		})
		if err != nil {
			return nil, err
		}
	}
	byCode := map[string]*ticket{}
	for _, t := range p.tickets {
		if byCode[t.code] == nil {
			byCode[t.code] = t
		}
		for _, column := range columns {
			if alias := filepath.Join(dev, column, filepath.Base(t.from)); column != t.column {
				p.aliases[alias] = t.to
			}
		}
		if err := frontmatter(dir, t, slices.Contains(resolved, t.column)); err != nil {
			return nil, err
		}
	}
	for _, folder := range []struct{ name, kind string }{{"specs", "spec"}, {"plan", "plan"}, {"reviews", ""}, {"changes", ""}} {
		if err := p.planDocs(filepath.Join(tracker, folder.name), folder.kind, byCode); err != nil {
			return nil, err
		}
	}
	if err := p.planArtifacts(filepath.Join(dev, "artifacts"), byCode); err != nil {
		return nil, err
	}
	return p, p.checkTargets(dir)
}

// checkPrefix refuses codes that do not all share the first code's prefix, the text before its first -.
func (p *plan) checkPrefix() error {
	key, _, _ := strings.Cut(p.tickets[0].code, "-")
	var differ []string
	for _, t := range p.tickets {
		if prefix, _, _ := strings.Cut(t.code, "-"); prefix != key {
			differ = append(differ, t.code)
		}
	}
	if len(differ) > 0 {
		return fail.New(fail.Validation, fmt.Sprintf("every code must start with %s-, and these do not: %s", key, strings.Join(differ, ", ")), "")
	}
	p.key = key
	return nil
}

// frontmatter defaults a ticket's type to feature and stamps created, updated and, in a resolved column, resolved,
// from the file's first and last git commits, or its modification time. A key already set is kept as written.
func frontmatter(dir string, t *ticket, resolved bool) error {
	d, err := readTicket(t.from)
	if errors.Is(err, store.ErrNoFrontmatter) {
		return fail.New(fail.Validation, rel(dir, t.from)+" has no frontmatter block", "fix it, then import again")
	}
	if err != nil {
		return err
	}
	first, last, ok := store.GitDates(t.from)
	if !ok {
		info, err := os.Stat(t.from)
		if err != nil {
			return err
		}
		first, last = info.ModTime(), info.ModTime()
	}
	if d.Get("type") == "" {
		d.Set("type", "feature")
	}
	stamps := []struct {
		key  string
		when time.Time
		set  bool
	}{{"created", first, true}, {"updated", last, true}, {"resolved", last, resolved}}
	for _, s := range stamps {
		if s.set && d.Get(s.key) == "" {
			d.SetTime(s.key, s.when.Format(time.RFC3339))
		}
	}
	if _, err := d.Bytes(); err != nil {
		return fail.New(fail.Validation, rel(dir, t.from)+": "+fail.As(err).Message, fail.As(err).Hint)
	}
	t.doc = d
	return nil
}

// readTicket reads a tracker ticket file. The tracker reads each frontmatter line as key: value with the value a plain
// string, so a line that YAML reads as something else, such as "title: [Branding] Add icons", is single-quoted first.
func readTicket(path string) (*store.Doc, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	text := strings.ReplaceAll(string(data), "\r\n", "\n")
	front, rest, ok := strings.Cut(strings.TrimPrefix(text, "---\n"), "\n---")
	if ok && strings.HasPrefix(text, "---\n") {
		lines := strings.Split(front, "\n")
		for i, line := range lines {
			key, value, found := strings.Cut(line, ": ")
			if value = strings.TrimSpace(value); !found || value == "" || strings.HasPrefix(line, " ") || strings.HasPrefix(line, "#") {
				continue
			}
			var node yaml.Node
			if yaml.Unmarshal([]byte(line), &node) == nil && len(node.Content) == 1 && len(node.Content[0].Content) == 2 && node.Content[0].Content[1].Kind == yaml.ScalarNode {
				continue
			}
			lines[i] = key + ": '" + strings.ReplaceAll(value, "'", "''") + "'"
		}
		text = "---\n" + strings.Join(lines, "\n") + "\n---" + rest
	}
	return store.Parse([]byte(text))
}

// planDocs moves each <code>-<slug>.md in folder to its ticket's folder, as <code>-<kind>-<slug>.md, or under its own
// name when kind is empty. A file whose code has no ticket stays and is listed; a README.md is left for the clean up.
func (p *plan) planDocs(folder, kind string, byCode map[string]*ticket) error {
	entries, err := os.ReadDir(folder)
	if errors.Is(err, fs.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	for _, e := range entries {
		from := filepath.Join(folder, e.Name())
		if e.IsDir() || e.Name() == "README.md" || !strings.HasSuffix(e.Name(), ".md") {
			continue
		}
		m := ticketName.FindStringSubmatch(e.Name())
		if m == nil || byCode[m[1]] == nil {
			p.left = append(p.left, from)
			continue
		}
		name := e.Name()
		if kind != "" {
			name = store.DocFileName(m[1], kind, m[2])
		}
		p.moves = append(p.moves, move{from, filepath.Join(filepath.Dir(byCode[m[1]].to), name)})
	}
	return nil
}

// planArtifacts moves each dev/artifacts/<code>/ folder to <code>/artifacts/ in its ticket's folder.
func (p *plan) planArtifacts(folder string, byCode map[string]*ticket) error {
	entries, err := os.ReadDir(folder)
	if errors.Is(err, fs.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	for _, e := range entries {
		from := filepath.Join(folder, e.Name())
		if !e.IsDir() {
			continue
		}
		if t := byCode[e.Name()]; t != nil {
			p.moves = append(p.moves, move{from, filepath.Join(filepath.Dir(t.to), "artifacts")})
		} else {
			p.left = append(p.left, from)
		}
	}
	return nil
}

// checkTargets refuses a move onto a path that exists or that another move takes.
func (p *plan) checkTargets(dir string) error {
	taken := map[string]bool{}
	for _, m := range p.moves {
		if _, err := os.Stat(m.to); err == nil || taken[m.to] {
			return fail.New(fail.Validation, rel(dir, m.to)+" already exists", "move it out of the way, then import again")
		}
		taken[m.to] = true
	}
	return nil
}

// apply carries out the plan: the renames in order, the ticket frontmatter, the links of the moved files and of every
// Markdown file under the tracker folder and the tickets root that links into a moved path, the links to the files the
// clean up deletes, the sequence, and the clean up of the tracker's own files.
func (p *plan) apply(cfg *config.Config, tracker string) error {
	moves := mdlink.Moves{}
	for _, m := range p.moves {
		if err := os.MkdirAll(filepath.Dir(m.to), 0o755); err != nil {
			return err
		}
		if err := store.Rename(m.from, m.to); err != nil {
			return err
		}
		moves[m.from] = m.to
	}
	for _, t := range p.tickets {
		data, err := t.doc.Bytes()
		if err != nil {
			return err
		}
		if _, err := store.Write(t.to, data, ""); err != nil {
			return err
		}
	}
	files, err := mdlink.Files(tracker, cfg.TicketsDir())
	if err != nil {
		return err
	}
	sources, err := mdlink.Sources(files, append(moves.From(), p.aliases.From()...))
	if err != nil {
		return err
	}
	moved, err := mdlink.Files(moves.To()...)
	if err != nil {
		return err
	}
	if _, failed := mdlink.RewriteFiles(append(sources, moved...), moves, p.aliases); len(failed) > 0 {
		return fmt.Errorf("links in %s were not rewritten: %w", rel(cfg.Dir, failed[0].Path), failed[0].Err)
	}
	removed, folders, err := cleanUpPaths(tracker)
	if err != nil {
		return err
	}
	if err := unlink(files, removed); err != nil {
		return err
	}
	if err := p.sequence(cfg, filepath.Join(tracker, "dev")); err != nil {
		return err
	}
	return cleanUp(removed, folders)
}

// unlink replaces each link to a file the clean up deletes by the link's text, or an image's alt text, so no link is
// left pointing at a file that is gone.
func unlink(files, removed []string) error {
	sources, err := mdlink.Sources(files, removed)
	if err != nil {
		return err
	}
	for _, file := range sources {
		data, err := os.ReadFile(file)
		if err != nil {
			return err
		}
		text, changed := mdlink.Unlink(string(data), filepath.Dir(file), func(path string) bool { return slices.Contains(removed, path) })
		if !changed {
			continue
		}
		if _, err := store.Write(file, []byte(text), store.HashBytes(data)); err != nil {
			return err
		}
	}
	return nil
}

// sequence sets .diskette/sequence to the largest of itself, dev/_sequence and the highest KEY-<digits> code.
func (p *plan) sequence(cfg *config.Config, dev string) error {
	pattern := regexp.MustCompile(`^` + regexp.QuoteMeta(p.key) + `-([0-9]+)$`)
	n := 0
	for _, t := range p.tickets {
		if m := pattern.FindStringSubmatch(t.code); m != nil {
			v, _ := strconv.Atoi(m[1])
			n = max(n, v)
		}
	}
	path := filepath.Join(cfg.StateDir(), "sequence")
	for _, file := range []string{filepath.Join(dev, "_sequence"), path} {
		if data, err := os.ReadFile(file); err == nil {
			v, _ := strconv.Atoi(strings.TrimSpace(string(data)))
			n = max(n, v)
		}
	}
	_, err := store.Write(path, []byte(strconv.Itoa(n)+"\n"), "")
	return err
}

// cleanUpPaths lists what the clean up deletes: the tracker's generated board, its sequence, header and column notes,
// and the READMEs and artifacts .gitignore of the folders the import empties; then those folders.
func cleanUpPaths(tracker string) ([]string, []string, error) {
	dev := filepath.Join(tracker, "dev")
	files := []string{filepath.Join(tracker, "DEVELOPMENT.md"), filepath.Join(dev, "_sequence"), filepath.Join(dev, "_index_header.md"), filepath.Join(dev, "artifacts", "README.md"), filepath.Join(dev, "artifacts", ".gitignore")}
	entries, err := os.ReadDir(dev)
	if err != nil {
		return nil, nil, err
	}
	for _, e := range entries {
		if ok, _ := filepath.Match("_*_note.md", e.Name()); ok {
			files = append(files, filepath.Join(dev, e.Name()))
		}
	}
	folders := []string{filepath.Join(dev, "artifacts")}
	for _, name := range []string{"specs", "plan", "reviews", "changes"} {
		files = append(files, filepath.Join(tracker, name, "README.md"))
		folders = append(folders, filepath.Join(tracker, name))
	}
	return files, folders, nil
}

// cleanUp deletes the files, then each of the folders that is left empty.
func cleanUp(files, folders []string) error {
	for _, f := range files {
		if err := os.Remove(f); err != nil && !errors.Is(err, fs.ErrNotExist) {
			return err
		}
	}
	for _, f := range folders {
		if entries, err := os.ReadDir(f); err == nil && len(entries) == 0 {
			if err := os.Remove(f); err != nil {
				return err
			}
		}
	}
	return nil
}
```

- [x] **Step 4: Run them, watch them pass.** `go test ./internal/importer/` → `ok`.
- [x] **Step 5: Commit.** `test -z "$(gofmt -l .)" && go vet ./...` prints nothing and exits 0; then `git add internal && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(importer): import a tracker layout in place"`.

### Task 14: The import command

**Files:**
- Create: `internal/cli/import.go`
- Modify: `internal/cli/root.go:42`
- Test: `cmd/diskette/testdata/import.txtar`

**Interfaces:**
- Consumes: `importer.Run(dir string) (importer.Result, error)` with `Result{Root string; Tickets int; Left []string; Problems []api.Problem}`, `(*app).writeProblems(problems []api.Problem) error`, the field `app.exit int`, `count(n int, noun string) string`, `(*app).printJSON(v any) error`, `args(n int, usage string) cobra.PositionalArgs`; the built `diskette` binary through testscript.
- Produces: `(*app).importCmd() *cobra.Command`. Output: `imported <N> tickets into <root>`, then one `left in place: <path>` line per leftover, then the problem lines or `no problems`; exit 1 when the scan finds a problem; `--json` prints the `Result`.

- [x] **Step 1: Write the script.** Create `cmd/diskette/testdata/import.txtar` (it holds a fenced block, so the fence around it here is four backticks):

````
# a tracker layout, committed, imports in place with every link still working
exec git init -q
exec git config user.email ada@example.com
exec git config user.name 'Ada Lovelace'
env GIT_AUTHOR_DATE=2026-07-03T02:46:22+08:00
env GIT_COMMITTER_DATE=2026-07-03T02:46:22+08:00
exec git add -A
exec git commit -qm tracker
diskette import
stdout '^imported 6 tickets into docs/dev$'
stdout '^left in place: docs/specs/ABC-0099-no-ticket\.md$'
stdout '^no problems$'

# every ticket keeps its code and its column
diskette list --all --json
stdout '"code":"ABC-0001","column":"backlog"'
stdout '"code":"ABC-20260703-024622a","column":"todo"'
stdout '"code":"ABC-0003","column":"in-progress"'
stdout '"code":"ABC-20260703-024622","column":"review"'
stdout '"code":"ABC-0002","column":"done"'
stdout '"code":"ABC-0004","column":"archived"'

# the spec, plan, review and artifact move into the ticket's folder, and the tracker's own files go
exists docs/dev/in-progress/ABC-0003/ABC-0003-ticket-ship-the-importer.md
exists docs/dev/in-progress/ABC-0003/ABC-0003-spec-ship-the-importer.md
exists docs/dev/in-progress/ABC-0003/ABC-0003-plan-ship-the-importer.md
exists docs/dev/in-progress/ABC-0003/ABC-0003-review-2026-07-04.md
exists docs/dev/in-progress/ABC-0003/artifacts/diagram.png
exists docs/specs/ABC-0099-no-ticket.md
! exists docs/DEVELOPMENT.md
! exists docs/dev/_sequence
! exists docs/dev/_done_note.md
! exists docs/dev/artifacts
! exists docs/plan
! exists docs/reviews
grep '^5$' .diskette/sequence
grep '^  key: ABC$' .diskette/config.yml

# frontmatter keeps every key and gains the git dates
grep '^size: S$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
grep '^type: feature$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
grep '^created: 2026-07-03T02:46:22\+08:00$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
grep '^resolved: 2026-07-03T02:46:22\+08:00$' docs/dev/done/ABC-0002/ABC-0002-ticket-tidy-the-logs.md
grep '^title: ''\[Parser\] Fix the parser''$' docs/dev/todo/ABC-20260703-024622a/ABC-20260703-024622a-ticket-fix-the-parser.md

# links are rewritten, a stale column included, and code is left alone
grep '\[parser\]\(\.\./\.\./todo/ABC-20260703-024622a/ABC-20260703-024622a-ticket-fix-the-parser\.md\)' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
grep '\[logs\]\(\.\./\.\./done/ABC-0002/ABC-0002-ticket-tidy-the-logs\.md\)' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
grep '^    \[not a link\]\(\.\./todo/ABC-20260703-024622a-fix-the-parser\.md\)$' docs/dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config.md
grep '!\[diagram\]\(artifacts/diagram\.png\)' docs/dev/in-progress/ABC-0003/ABC-0003-ticket-ship-the-importer.md
grep '\[spec\]\(ABC-0003-spec-ship-the-importer\.md#goal\)' docs/dev/in-progress/ABC-0003/ABC-0003-ticket-ship-the-importer.md
grep '\[the ticket\]\(ABC-0003-ticket-ship-the-importer\.md\)' docs/dev/in-progress/ABC-0003/ABC-0003-review-2026-07-04.md
grep '\[cache\]\(\.\./dev/backlog/ABC-0001/ABC-0001-ticket-cache-the-config\.md\)' docs/wiki/home.md
diskette check
stdout '^no problems$'

# import runs once
! diskette import
stderr 'this project already has diskette tickets'

-- docs/DEVELOPMENT.md --
# Board

[dev](./dev/)
-- docs/dev/_sequence --
5
-- docs/dev/_index_header.md --
# Development
-- docs/dev/_done_note.md --
Pruned by hand.
-- docs/dev/backlog/ABC-0001-cache-the-config.md --
---
title: Cache the config
priority: Medium
size: S
---

Needs [parser](../todo/ABC-20260703-024622a-fix-the-parser.md) and [logs](../review/ABC-0002-tidy-the-logs.md).

```
    [not a link](../todo/ABC-20260703-024622a-fix-the-parser.md)
```
-- docs/dev/todo/ABC-20260703-024622a-fix-the-parser.md --
---
title: [Parser] Fix the parser
type: bug
priority: High
---
-- docs/dev/in-progress/ABC-0003-ship-the-importer.md --
---
title: Ship the importer
type: feature
priority: High
---

![diagram](../artifacts/ABC-0003/diagram.png) and the [spec](../../specs/ABC-0003-ship-the-importer.md#goal).
-- docs/dev/review/ABC-20260703-024622-write-the-docs.md --
---
title: Write the docs
type: task
priority: Low
---
-- docs/dev/done/ABC-0002-tidy-the-logs.md --
---
title: Tidy the logs
type: task
priority: Low
---
-- docs/dev/archived/ABC-0004-old-idea.md --
---
title: Old idea
type: feature
priority: Low
---
-- docs/dev/artifacts/README.md --
# Artifacts
-- docs/dev/artifacts/ABC-0003/diagram.png --
png
-- docs/specs/README.md --
# Specs
-- docs/specs/ABC-0003-ship-the-importer.md --
# Spec

## Goal

Built as the [plan](../plan/ABC-0003-ship-the-importer.md) says, for [the ticket](../dev/in-progress/ABC-0003-ship-the-importer.md).
-- docs/specs/ABC-0099-no-ticket.md --
# A spec whose ticket is gone
-- docs/plan/README.md --
# Plans
-- docs/plan/ABC-0003-ship-the-importer.md --
# Plan

From the [spec](../specs/ABC-0003-ship-the-importer.md).
-- docs/reviews/README.md --
# Reviews
-- docs/reviews/ABC-0003-review-2026-07-04.md --
# Review of [the ticket](../dev/in-progress/ABC-0003-ship-the-importer.md)
-- docs/wiki/home.md --
[cache](../dev/backlog/ABC-0001-cache-the-config.md)
````

- [x] **Step 2: Run it, watch it fail.** `go test ./cmd/diskette/ -run TestScripts/import` → FAIL at `diskette import` with `unknown command "import"`.
- [x] **Step 3: Add the command.** Create `internal/cli/import.go`:

```go
package cli

import (
	"fmt"
	"os"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/importer"
)

func (a *app) importCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "import",
		Short: "Turn the tracker layout in this folder into a diskette project",
		Long:  "The tracker folder is .agent-kit.md's tracker_dir, else docs. Import moves the files and rewrites their links but stages nothing.",
		Args:  args(0, "import"),
		RunE: func(*cobra.Command, []string) error {
			wd, err := os.Getwd()
			if err != nil {
				return err
			}
			r, err := importer.Run(wd)
			if err != nil {
				return err
			}
			if len(r.Problems) > 0 {
				a.exit = 1
			}
			if a.json {
				return a.printJSON(r)
			}
			fmt.Fprintf(a.stdout, "imported %s into %s\n", count(r.Tickets, "ticket"), r.Root)
			for _, path := range r.Left {
				fmt.Fprintf(a.stdout, "left in place: %s\n", path)
			}
			return a.writeProblems(r.Problems)
		},
	}
}
```

and in `internal/cli/root.go` append `a.importCmd()` to the `root.AddCommand(...)` call, after `a.checkCmd()`.

- [x] **Step 4: Run it, watch it pass.** `go test ./cmd/diskette/ -run TestScripts/import` → `ok`.
- [x] **Step 5: Commit.** `test -z "$(gofmt -l .)" && go vet ./... && go test ./internal/... ./cmd/...` → every package `ok`; then `git add internal cmd && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat(cli): add import"`.

### Testing

- [x] **Unit** · `internal/config/config_test.go`: `TestInitAtPutsTheTicketsUnderTheRoot`. `internal/importer/importer_test.go`: `TestImportMovesTicketsDocsAndLinks` (paths, kept keys, git dates, a legacy code with a letter, a stale column link, a link and an image to deleted tracker files turned into their text, the clean up, the sequence), `TestImportRefusesBeforeWritingAnything` (no frontmatter, then two prefixes; `.diskette/` is never written).
- [x] **Feature** · `cmd/diskette/testdata/import.txtar`: a committed tracker tree with a ticket in every column, two legacy codes, a spec, a plan, a review, an artifact and cross links imports with `no problems`; `list --all --json` keeps every code in its column; `check` exits 0; a second `import` is refused.
- [x] **Verification** · Spec VP-1. Tick only after Verified when holds (use the verification skill). The tracker keeps artifacts out of git, so the artifact one agent-kit ticket links to is missing from its tree; VP-1's preconditions include an artifact, and the Manual puts it back before the import.

##### Manual *(covers VP-1)*

1. Build: `cd /home/user/diskette && go build -o /tmp/diskette-manual/diskette ./cmd/diskette`.
2. Copy agent-kit's tree into a new repo and commit it: `rm -rf /tmp/import-manual && mkdir /tmp/import-manual && cd /tmp/import-manual && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && cp -r /home/user/agent-kit/docs . && git add -A && git commit -qm tracker && D=/tmp/diskette-manual/diskette`.
3. Put back the artifact the tracker keeps out of git: `mkdir -p docs/dev/artifacts/DEV-20260703-095202 && printf '<svg/>\n' > docs/dev/artifacts/DEV-20260703-095202/01-tracker-icon.svg`.
4. Record every code and its column: `for c in backlog todo in-progress review done archived; do ls docs/dev/$c | grep -oE '^DEV-([0-9]{8}-[0-9]{6}[a-z]?|[0-9]+)' | sed "s/\$/ $c/"; done | sort > /tmp/import-manual-before.txt && wc -l < /tmp/import-manual-before.txt`. Expect `74`.
5. `$D import; echo "exit $?"`. Expect `imported 74 tickets into docs/dev`, `no problems` and `exit 0`.
6. Every code is in its column: `$D list --all --json | jq -r '.[] | "\(.code) \(.column)"' | sort > /tmp/import-manual-after.txt && diff /tmp/import-manual-before.txt /tmp/import-manual-after.txt && echo same`. Expect `same`.
7. A ticket folder holds its documents: `ls docs/dev/review/DEV-0001 docs/dev/done/DEV-20260703-095202/artifacts`. Expect `DEV-0001-plan-export-the-kit-s-skills-with-tracker-cursor.md`, `DEV-0001-spec-export-the-kit-s-skills-with-tracker-cursor.md`, `DEV-0001-ticket-export-the-kit-s-skills-with-tracker-cursor.md` and `01-tracker-icon.svg`; `ls docs` prints `dev`, `sdd` and `wiki` only.
8. The link to the deleted board became its text: `grep -o 'resolve via [^ ]*' docs/dev/done/DEV-20260703-141231/DEV-20260703-141231-spec-token-efficiency-investigate-reduce-and-enforce.md`. Expect `resolve via ../DEVELOPMENT.md`.
9. `$D check; echo "exit $?"`. Expect `no problems` and `exit 0`.
10. No relative link under `docs/` points at a missing path, `sdd/` included. Write the checker:

```
cat > /tmp/import-manual-links.py <<'PY'
import os, re, sys
link = re.compile(r'\]\(\s*<?([^)\s>]+)')
bad = 0
for d, _, files in os.walk(sys.argv[1]):
    for f in files:
        if not f.endswith('.md'):
            continue
        p = os.path.join(d, f)
        text = re.sub(r'(?ms)^\s*(```+|~~~+).*?^\s*\1\s*$', '', open(p, encoding='utf-8').read())
        text = re.sub(r'`[^`\n]*`', '', text)
        for t in link.findall(text):
            path = re.split(r'[#?]', t)[0]
            if re.match(r'[A-Za-z][A-Za-z0-9+.-]*:|/|#', t) or not path:
                continue
            if not os.path.exists(os.path.join(d, path)):
                bad += 1
                print(p, '->', t)
print(bad, 'broken')
PY
```

then run `python3 -I /tmp/import-manual-links.py docs`. Expect `0 broken`.
11. Cleanup: `rm -rf /tmp/import-manual /tmp/import-manual-before.txt /tmp/import-manual-after.txt /tmp/import-manual-links.py /tmp/diskette-manual`.

---

## Phase 5: The suite

The whole branch passes the checks the `ci` workflow runs, before the last phase moves this plan into its ticket folder.

### Task 15: Run the suite

**Files:**
- None, unless a check fails.

**Interfaces:**
- Consumes: the checks in `.github/workflows/ci.yml`: `test -z "$(gofmt -l .)"`, `go vet ./...`, `go test ./...`, `go build -o dist/ ./cmd/diskette`.

- [x] **Step 1: Format and vet.** `cd /home/user/diskette && test -z "$(gofmt -l .)" && go vet ./... && echo clean`. Expect `clean`.
- [x] **Step 2: Test without the cache.** `go test -count=1 ./...`. Expect every package `ok` and `internal/api` with `[no test files]`.
- [x] **Step 3: Build.** `go build -o /tmp/diskette-suite/ ./cmd/diskette && /tmp/diskette-suite/diskette --help | grep -E '^  (check|doctor|import|reindex|renumber) '`. Expect five lines, one per new command. Then `rm -rf /tmp/diskette-suite`.
- [x] **Step 4: Fix and commit only when a step failed.** Use the debugging skill on the failure, fix the code, rerun Steps 1 to 3, and commit with a subject naming the fix, such as `git add internal cmd && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "fix(health): <what was wrong>"`. With all three steps green, there is nothing to commit.

### Testing

- [x] **Unit** · N/A: this phase adds no code; Steps 1 to 3 run every unit test in the repo.
- [x] **Feature** · N/A: Step 2 runs every testscript in `cmd/diskette/testdata`.
- [x] **Verification** · Spec VP-6. Tick only after Verified when holds (use the verification skill).

##### Manual *(covers VP-6)*

1. `cd /home/user/diskette && git status --short -- internal cmd`. Expect no output.
2. `test -z "$(gofmt -l .)" && echo formatted`. Expect `formatted`.
3. `go vet ./... && echo vetted`. Expect `vetted`.
4. `go test -count=1 ./... 2>&1 | grep -v '^ok' ; echo done`. Expect only `?   	github.com/lioneil/diskette/internal/api	[no test files]` and `done`.

---

## Phase 6: This repo on Diskette

The branch's last commit imports this repo's own `tracker` board, so Diskette tracks itself. It comes last because it moves this plan: after the commit the plan is `/home/user/diskette/docs/dev/in-progress/DEV-0011/DEV-0011-plan-health-and-import.md`, and the remaining boxes are ticked there.

### Task 16: Import this repo

**Files:**
- Create: `/home/user/diskette/.agent-kit.md`
- Create (by `diskette import`): `/home/user/diskette/.diskette/config.yml`, `.diskette/sequence`, `.diskette/.gitignore`, one folder per ticket under `docs/dev/<column>/`.
- Modify (by `diskette import`): `/home/user/diskette/.gitignore` (the `progress` document lines that `init` writes), every Markdown file under `docs/` that links into a moved file.
- Delete (by `diskette import`): `docs/DEVELOPMENT.md`, `docs/dev/_sequence`, `docs/dev/_index_header.md`, `docs/dev/_done_note.md`, `docs/dev/_archived_note.md`, `docs/dev/artifacts/`, `docs/specs/`, `docs/plan/`, `docs/reviews/`, `docs/changes/`.

**Interfaces:**
- Consumes: the `diskette` binary built from this branch: `diskette import` (prints `imported <N> tickets into <root>`, the leftovers, then problem lines or `no problems`; exits 1 on a problem) and `diskette check` (exits 0 with `no problems`).

- [x] **Step 1: Start clean.** `cd /home/user/diskette && git status --short`. Expect nothing under `internal/` or `cmd/`; this plan file may show as modified or untracked, and the import commit carries it.
- [x] **Step 2: Count the tracker tickets.** `ls docs/dev/{backlog,todo,in-progress,review,done,archived}/ | grep -c '^DEV-'`. Expect `11` (DEV-0001 to DEV-0011, when this plan was written); a different count is the number Step 4 must print.
- [x] **Step 3: Build.** `go build -o /tmp/diskette-import/diskette ./cmd/diskette`.
- [x] **Step 4: Import.** `/tmp/diskette-import/diskette import; echo "exit $?"`. Expect `imported 11 tickets into docs/dev`, `no problems` and `exit 0`. On `exit 1`, run `/tmp/diskette-import/diskette doctor --fix`, repair by hand what it reports as left (a link to a file the clean up deleted, for instance), and continue once `check` prints `no problems`.
- [x] **Step 5: Stop the tracker here.** Create `/home/user/diskette/.agent-kit.md` holding exactly:

```
---
board: diskette
---
```

- [x] **Step 6: Check.** `/tmp/diskette-import/diskette check; echo "exit $?"`. Expect `no problems` and `exit 0`.
- [x] **Step 7: Look at the result.** `ls docs/dev/in-progress/DEV-0011 && cat .diskette/sequence && test ! -e docs/DEVELOPMENT.md && echo gone`. Expect `DEV-0011-plan-health-and-import.md`, `DEV-0011-spec-health-and-import.md`, `DEV-0011-ticket-health-and-import-doctor-reindex-renumber-and-the-tracker-im.md`, then `11`, then `gone`.
- [x] **Step 8: Stage.** `git add -A docs .diskette .gitignore .agent-kit.md && git diff --cached --name-only | grep -E '^(\.agent-kit\.md|\.diskette/|\.gitignore)'`. Expect exactly `.agent-kit.md`, `.diskette/.gitignore`, `.diskette/config.yml`, `.diskette/sequence` and `.gitignore`: `.diskette/.gitignore` keeps `state.sqlite` and `lock` out. (`git status` may show `.diskette/sequence` as a rename of `docs/dev/_sequence`, since both hold `11`.)
- [x] **Step 9: Run the checks.** `test -z "$(gofmt -l .)" && go vet ./... && go test -count=1 ./...` → every package `ok`.
- [x] **Step 10: Commit.** This commit holds only docs and project files, so it names the board: `git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "docs: import the tracker board into diskette"`. Then `rm -rf /tmp/diskette-import`.

### Testing

- [x] **Unit** · N/A: this phase changes no code.
- [x] **Feature** · N/A: the repo itself is the fixture; Step 6 runs `check` on it.
- [x] **Verification** · Spec VP-5. Tick only after Verified when holds (use the verification skill), in the plan at its new path, `/home/user/diskette/docs/dev/in-progress/DEV-0011/DEV-0011-plan-health-and-import.md`.

##### Manual *(covers VP-5)*

1. `cd /home/user/diskette && git log -1 --format=%s`. Expect `docs: import the tracker board into diskette`.
2. `go build -o /tmp/diskette-manual/diskette ./cmd/diskette && D=/tmp/diskette-manual/diskette`.
3. `ls docs/dev/*/ | grep -c '^DEV-'`. Expect `11`, one folder per ticket.
4. `ls docs/dev/in-progress/DEV-0001 docs/dev/done/DEV-0008`. Expect each to hold its `-ticket-`, `-spec-` and `-plan-` file.
5. `test ! -e docs/DEVELOPMENT.md && echo gone`. Expect `gone`.
6. `$D check; echo "exit $?"`. Expect `no problems` and `exit 0`.
7. `$D list --all`. Expect the eleven tickets, DEV-0001 to DEV-0011, each in the column the tracker had it in.
8. Cleanup: `rm -rf /tmp/diskette-manual`.

---

## Phase 7: Local documents in their own folder

A review amendment: a `local_kinds` document (`progress`) lives in a `progress/` folder inside its ticket's folder, beside any other working files, and one `.gitignore` line keeps that folder out of git.

### Task 17: The progress folder

**Files:**
- Modify: `internal/config/config.go:298-310`: `IgnoreKind` writes one line.
- Modify: `internal/config/config_test.go:32, 127-142`: the expected `.gitignore` lines.
- Modify: `internal/domain/docs.go:18-81`: `Doc` writes a local kind into its folder; `Docs` lists it.
- Modify: `internal/domain/domain_test.go`: a test for `Doc` and `Docs` with a local kind.
- Modify: `cmd/diskette/testdata/content.txtar:12, 80-84`: the `.gitignore` line and the folder.
- Modify: `/home/user/diskette/.gitignore`: the three `progress` patterns become one line.

**Interfaces:**
- Consumes: `ensureLine(path, line string) error` (`internal/config/config.go`), `store.DocFileName(code, kind, slug string) string`, `store.DocKind(code, name string) (string, bool)`, `store.Write(path string, data []byte, expectedHash string) (string, error)`.
- Produces: `(*Config).IgnoreKind(kind string) error` writing `/<root>/**/<kind>/*`; `(*Service).Doc(code, kind string) (api.DocFile, bool, error)` writing `<ticket folder>/<kind>/<code>-<kind>-<slug>.md` for a local kind; `(*Service).Docs(code string) ([]api.DocFile, error)` listing local kind documents too, in file name order.

- [x] **Step 1: Write the failing tests.** In `internal/config/config_test.go`, change the expected `.gitignore` in the `Init` test (line 32) to `"/docs/dev/**/progress/*\n"` and the expected file in `TestIgnoreKindAppendsTheLineOnce` to `"/dist\n/docs/dev/**/progress/*\n"`. Append to `internal/domain/domain_test.go`:

```go
func TestALocalKindDocumentLivesInItsOwnFolder(t *testing.T) {
	s := setup(t)
	s.Create(NewTicket{Title: "Cache the config"})
	d, created, err := s.Doc("ABC-0001", "progress")
	if err != nil || !created || d.Path != "docs/dev/backlog/ABC-0001/progress/ABC-0001-progress-cache-the-config.md" {
		t.Fatalf("doc %+v %v %v", d, created, err)
	}
	writeFile(t, s, "docs/dev/backlog/ABC-0001/progress/notes.md", "Scratch.\n")
	if _, err := s.Doc("ABC-0001", "spec"); err != nil {
		t.Fatal(err)
	}
	docs, err := s.Docs("ABC-0001")
	if err != nil || len(docs) != 2 || docs[0].Kind != "progress" || docs[1].Kind != "spec" {
		t.Fatalf("docs %+v %v", docs, err)
	}
	again, created, err := s.Doc("ABC-0001", "progress")
	if err != nil || created || again.Path != d.Path {
		t.Errorf("second doc %+v %v %v", again, created, err)
	}
}
```

In `cmd/diskette/testdata/content.txtar`, change line 12 to `grep '^/docs/dev/\*\*/progress/\*$' .gitignore` and add `! grep 'progress-\*\.md' .gitignore` under it, and replace the two lines after `diskette doc ABC-0001 progress` (around line 81) so the block reads:

```
# a local kind stays out of git, in its own folder beside other working files
diskette doc ABC-0001 progress
stdout 'docs/dev/backlog/ABC-0001/progress/ABC-0001-progress-cache-the-config.md'
exec git check-ignore -q docs/dev/backlog/ABC-0001/progress/ABC-0001-progress-cache-the-config.md
exec git check-ignore -q docs/dev/backlog/ABC-0001/progress/notes.md
diskette show ABC-0001
stdout 'progress'
diskette new 'Show a progress bar'
! exec git check-ignore -q docs/dev/backlog/ABC-0003/ABC-0003-ticket-show-a-progress-bar.md
```

(`git check-ignore` matches a path whether or not the file exists, so `notes.md` needs no file.) Read the `show` output format in `internal/cli/show.go` and tighten the `stdout 'progress'` line to the exact row `show` prints for a document, so it cannot match the ticket title.

- [x] **Step 2: Run them, watch them fail.** `go test -count=1 ./internal/config/ ./internal/domain/ ./cmd/diskette/`. Expect the config tests to report the three per-length patterns, the domain test to report the document path without `progress/`, and the `content` script to fail at the `.gitignore` grep.

- [x] **Step 3: One `.gitignore` line per local kind.** Replace the body of `IgnoreKind` in `internal/config/config.go`, and its doc comment, with:

```go
// IgnoreKind adds the line that keeps a local kind's folder out of git to the project's .gitignore, once:
// /<root>/**/<kind>/* ignores everything in a ticket's <kind>/ folder.
func (c *Config) IgnoreKind(kind string) error {
	prefix := "/"
	if root := path.Clean(filepath.ToSlash(c.Root)); root != "." {
		prefix = "/" + root + "/"
	}
	return ensureLine(filepath.Join(c.Dir, ".gitignore"), prefix+"**/"+kind+"/*")
}
```

Remove the `strings` import only if nothing else in the file uses it.

- [x] **Step 4: Write and list local documents in their folder.** In `internal/domain/docs.go`, in `Doc`, build the path in the kind's folder for a local kind and create the folder:

```go
		dir := filepath.Dir(ticketFile)
		if slices.Contains(s.cfg.LocalKinds, kind) {
			dir = filepath.Join(dir, kind)
			if err := os.MkdirAll(dir, 0o755); err != nil {
				return err
			}
		}
		path := filepath.Join(dir, store.DocFileName(code, kind, slug))
```

replacing the current `path := filepath.Join(filepath.Dir(ticketFile), store.DocFileName(code, kind, slug))` line. Update its doc comment to say a local kind's document goes in the `<kind>/` folder of the ticket's folder. In `Docs`, after reading the ticket folder, also read each `s.cfg.LocalKinds` subfolder (skip one that does not exist) and add the entries whose `store.DocKind(code, name)` is that kind; then sort the list by file name (`filepath.Base` of the path) so the order stays file name order. Update its doc comment to say it includes the local kinds' folders.

- [x] **Step 5: Run them, watch them pass.** `go test -count=1 ./internal/config/ ./internal/domain/ ./cmd/diskette/` → `ok` three times.

- [x] **Step 6: This repo's `.gitignore`.** In `/home/user/diskette/.gitignore`, replace the three `/docs/dev/**/DEV-[0-9]...-progress-*.md` lines with the single line `/docs/dev/**/progress/*`. Then `git check-ignore -q docs/dev/review/DEV-0011/progress/notes.md && echo ignored`. Expect `ignored`.

- [x] **Step 7: Commit.** `gofmt -l .` prints nothing, `go vet ./...` exits 0, `go test -count=1 ./...` passes. `git add internal/config internal/domain cmd/diskette/testdata/content.txtar .gitignore && git -c user.name="John Lioneil Dionisio" -c user.email="john.dionisio1@gmail.com" commit -m "feat: keep local documents in a folder of their own"`.

### Testing

- [x] **Unit** · `internal/config/config_test.go`: the `Init` and `IgnoreKind` tests expect `/docs/dev/**/progress/*`. `internal/domain/domain_test.go`: `TestALocalKindDocumentLivesInItsOwnFolder`. `internal/mdlink/mdlink_test.go`: `TestRewrittenLinksAreRelativeForwardSlashPaths` pins the rule that every rewritten link is a relative, forward-slash path that resolves, across the tickets root and `docs/wiki`.
- [x] **Feature** · `cmd/diskette/testdata/content.txtar`: `doc ABC-0001 progress` writes into `progress/`, git ignores that file and `notes.md` beside it, `show` lists the document.
- [x] **Verification** · Spec VP-7. Tick only after Verified when holds (use the verification skill).

##### Manual *(covers VP-7)*

1. Build: `cd /home/user/diskette && go build -o /tmp/diskette-manual/diskette ./cmd/diskette`.
2. Make a project with one ticket: `rm -rf /tmp/progress-manual && mkdir /tmp/progress-manual && cd /tmp/progress-manual && git init -q && git config user.email ada@example.com && git config user.name 'Ada Lovelace' && D=/tmp/diskette-manual/diskette && $D init --key ABC && $D new 'Cache the config'`.
3. `cat .gitignore`. Expect exactly `/docs/dev/**/progress/*`.
4. `$D doc ABC-0001 progress`. Expect `docs/dev/backlog/ABC-0001/progress/ABC-0001-progress-cache-the-config.md`.
5. `echo scratch > docs/dev/backlog/ABC-0001/progress/notes.md && git add -A && git status --short`. Expect only the ticket file and `.gitignore`, `.diskette/` files and the column `.gitkeep` files: nothing under `progress/`.
6. `$D show ABC-0001`. Expect the progress document in its documents.
7. Cleanup: `cd / && rm -rf /tmp/progress-manual /tmp/diskette-manual`.

---

## User Testing Guide

*Rehearsed 2026-10-28: driven end to end twice, 5 steps corrected.*
*Needs you: nothing.*

### Setup

1. Build the binary from the branch (the agent ran this already; re-run it after any change): `cd /home/user/diskette && go build -o /tmp/diskette-try/diskette ./cmd/diskette`.
2. Copy agent-kit's tracker tree into a scratch repo and commit it: `rm -rf /tmp/import-try && mkdir /tmp/import-try && cd /tmp/import-try && git init -q && git config user.email you@example.com && git config user.name You && cp -r /home/user/agent-kit/docs . && git add -A && git commit -qm tracker && D=/tmp/diskette-try/diskette`. Run every step after this one in this same shell, from `/tmp/import-try`, so `$D` stays set.
3. Put back the one artifact the tracker keeps out of git, which a ticket links to: `mkdir -p docs/dev/artifacts/DEV-20260703-095202 && printf '<svg/>\n' > docs/dev/artifacts/DEV-20260703-095202/01-tracker-icon.svg`.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5, VP-7)*

1. Import: `$D import; echo "exit $?"`. Expect `imported 74 tickets into docs/dev`, `no problems` and `exit 0`.
2. Look around: `ls docs docs/dev/review/DEV-0001`. Expect `dev`, `sdd` and `wiki`, then DEV-0001's `-plan-`, `-spec-` and `-ticket-` files in one folder. Open `docs/dev/review/DEV-0001/DEV-0001-ticket-export-the-kit-s-skills-with-tracker-cursor.md` and see `created:` and `updated:` stamped from git.
3. Check: `$D check; echo "exit $?"`. Expect `no problems` and `exit 0`; `grep -o 'resolve via [^ ]*' docs/dev/done/DEV-20260703-141231/*-spec-*.md` prints `resolve via ../DEVELOPMENT.md`, the text of a link to the board file the import deleted. Commit the state: `git add -A && git commit -qm imported`.
4. Make four problems: `cp -rp docs/dev/review/DEV-0001 docs/dev/done/DEV-0001 && echo 'Notes a branch added.' > docs/dev/done/DEV-0001/extra.md && mkdir docs/dev/todo/DEV-0002 && printf -- '---\ntitle: Handmade\ntype: task\npriority: Low\ncreated: 2099-01-01T00:00:00Z\n---\n' > docs/dev/todo/DEV-0002/DEV-0002-ticket-handmade.md && printf '\nSee [the export](../../in-progress/DEV-0001/DEV-0001-ticket-export-the-kit-s-skills-with-tracker-cursor.md).\n' >> docs/dev/review/DEV-0002/DEV-0002-ticket-default-subagents-to-sonnet-via-the-installer.md && echo 1 > .diskette/sequence`.
5. `$D doctor`. It exits 0 whatever it finds. Expect `split  DEV-0001  is in review and done`, `duplicate  DEV-0002  2 tickets share this code`, `sequence  DEV-0002  .diskette/sequence is 1, below DEV-0002` and a `link  docs/dev/review/DEV-0002/...  ../../in-progress/DEV-0001/DEV-0001-ticket-export-the-kit-s-skills-with-tracker-cursor.md does not exist` line. `$D check >/dev/null; echo "exit $?"` prints `exit 1`.
6. `$D doctor --fix`. Expect `fixed split  DEV-0001  merged into docs/dev/review/DEV-0001`, `fixed sequence  DEV-0002  raised to 2`, `fixed duplicate  DEV-0002  renumbered docs/dev/todo/DEV-0002/DEV-0002-ticket-handmade.md to DEV-0003`, a `fixed link` line ending `now points at ../DEV-0001/DEV-0001-ticket-export-the-kit-s-skills-with-tracker-cursor.md`, and `no problems`. `ls docs/dev/review/DEV-0001` now lists `extra.md` too, `cat .diskette/sequence` prints `3`, and `$D check; echo "exit $?"` prints `no problems` and `exit 0`.
7. Link the two review tickets the other way: `printf '\nFollowed by [the subagent default](../DEV-0002/DEV-0002-ticket-default-subagents-to-sonnet-via-the-installer.md).\n' >> docs/dev/review/DEV-0001/DEV-0001-ticket-export-the-kit-s-skills-with-tracker-cursor.md`.
8. Move one: `$D move DEV-0002 done && grep -h 'the export\](\|subagent default\](' docs/dev/*/DEV-000*/DEV-000*-ticket-*.md`. Expect the move's own line, `DEV-0002` and its new path under `docs/dev/done/DEV-0002/`, then `See [the export](../../review/DEV-0001/DEV-0001-ticket-export-the-kit-s-skills-with-tracker-cursor.md).` and `Followed by [the subagent default](../../done/DEV-0002/DEV-0002-ticket-default-subagents-to-sonnet-via-the-installer.md).`
9. Renumber it: `$D renumber DEV-0002`. Expect `renumbered DEV-0002 to DEV-0004`, then three `still mentions DEV-0002:` lines for the plan, spec and ticket of `DEV-20260927-014745`, which name the code in their text.
10. `grep -h 'subagent default\](' docs/dev/review/DEV-0001/*-ticket-*.md && ls docs/dev/done/DEV-0004`. Expect `Followed by [the subagent default](../../done/DEV-0004/DEV-0004-ticket-default-subagents-to-sonnet-via-the-installer.md).` and the `DEV-0004-plan-`, `DEV-0004-spec-` and `DEV-0004-ticket-` files.
11. Reindex without a terminal: `$D reindex </dev/null; echo "exit $?"`. Expect `error: reindex asks before it rebuilds, and stdin is not a terminal`, `hint: run diskette reindex --force`, `exit 2`.
12. Reindex in your terminal: `$D reindex`, answer `y`. Expect `indexed 75 tickets`. Then `$D list --all | grep -c '^DEV-'` prints `75`.
13. A working document goes in its own ignored folder: `$D doc DEV-0001 progress && echo scratch > docs/dev/review/DEV-0001/progress/notes.md && grep progress .gitignore && git status --short docs/dev/review/DEV-0001/progress`. Expect `docs/dev/review/DEV-0001/progress/DEV-0001-progress-export-the-kit-s-skills-with-tracker-cursor.md`, then `/docs/dev/**/progress/*`, and nothing from `git status`, since the whole folder is ignored.
14. This repo: `cd /home/user/diskette && /tmp/diskette-try/diskette check; echo "exit $?"`. Expect `no problems` and `exit 0`, and `ls docs/dev/review/DEV-0011` lists this plan, its spec and its ticket.

### Cleanup

1. `rm -rf /tmp/import-try /tmp/diskette-try`
