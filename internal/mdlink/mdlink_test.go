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

func TestFindReadsDefinitionsTitlesAndBrokenLines(t *testing.T) {
	text := "[one]: a.md\n   [two]: <b c.md> \"Title\"\n[three]: d.md\n  'On the next line'\n[four]:\n  e.md (title)\n" +
		"\n[web]: https://example.com\n[here]: #anchor\n\n" +
		"[t](f.md (title)) [n](\n  g.md\n) [m](h.md\n  \"title\")\n" +
		"\n[^1]: footnote.md\n\n`[code]: i.md`\n\n```\n[fenced]: j.md\n```\n[five]: k.md\n" +
		"A paragraph\n[not]: l.md\n\n[words]: more than a target.md\n\n    [indented]: m.md\n"
	want := []string{"a.md", "b c.md", "d.md", "e.md", "https://example.com", "#anchor", "f.md", "g.md", "h.md", "k.md"}
	for _, text := range []string{text, strings.ReplaceAll(text, "\n", "\r\n")} {
		if got := targets(text); !slices.Equal(got, want) {
			t.Errorf("got %q", got)
		}
	}
	// A backtick alone in one paragraph pairs with none of the next, with either line ending.
	stray := "A ` alone.\n\n[a](b.md)\n\nAnother ` alone.\n"
	for _, text := range []string{stray, strings.ReplaceAll(stray, "\n", "\r\n")} {
		if got := targets(text); !slices.Equal(got, []string{"b.md"}) {
			t.Errorf("%q: got %q", text, got)
		}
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

func TestRewriteKeepsSpacedTargetsAsLinks(t *testing.T) {
	dir := filepath.FromSlash("/w")
	moves := Moves{
		filepath.Join(dir, "onboarding.md"): filepath.Join(dir, "first week.md"),
		filepath.Join(dir, "day one.md"):    filepath.Join(dir, "day two.md"),
	}
	for text, want := range map[string]string{
		"[a](onboarding.md)":                     "[a](<first week.md>)",
		"[b](<onboarding.md>)":                   "[b](<first week.md>)",
		"[c](onboarding.md#setup \"The start\")": "[c](<first week.md#setup> \"The start\")",
		"[d](day%20one.md#setup 'The start')":    "[d](day%20two.md#setup 'The start')",
		"[e](<day%20one.md>)":                    "[e](<day%20two.md>)",
		"[f](<day one.md>)":                      "[f](<day two.md>)",
		// A target that is not mapped is left as it is encoded.
		"[g](caf%C3%A9%23.md)": "[g](caf%C3%A9%23.md)",
	} {
		if got, _ := Rewrite(text, dir, dir, moves.Map); got != want {
			t.Errorf("%s: got %s", text, got)
		}
	}
	if got, _ := Rewrite("[g](caf%C3%A9%23.md)", dir, filepath.Join(dir, "team"), moves.Map); got != "[g](../caf%C3%A9%23.md)" {
		t.Errorf("from another folder: got %s", got)
	}
}

func TestRewriteEncodesNamesThatWouldCutALink(t *testing.T) {
	root := filepath.FromSlash("/w")
	for _, folder := range []string{"C#", "what?", "50%25", "a(b", "a<b>c"} {
		from, to := filepath.Join(root, folder), filepath.Join(root, "team")
		encoded := escapes.Replace(folder)
		// The page's own link, and then a link to a page that moved into the folder.
		if got, _ := Rewrite("[p](plan.md#goal)", from, to, Moves{}.Map); got != "[p](../"+encoded+"/plan.md#goal)" {
			t.Errorf("%s: its own link: %s", folder, got)
		}
		moves := Moves{filepath.Join(root, "on.md"): filepath.Join(from, "on.md")}
		got, _ := Rewrite("[o](on.md)", root, root, moves.Map)
		if got != "[o]("+encoded+"/on.md)" {
			t.Errorf("%s: a link into it: %s", folder, got)
		}
		// The encoded link is followed when the page moves again.
		back := Moves{filepath.Join(from, "on.md"): filepath.Join(root, "on.md")}
		if got, _ := Rewrite(got, root, root, back.Map); got != "[o](on.md)" {
			t.Errorf("%s: moved back: %s", folder, got)
		}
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

func TestFenceOpenerWithBacktickInInfoIsInlineCode(t *testing.T) {
	text := "```code``` see [a](b.md)\n[c](d.md)\n"
	want := []string{"b.md", "d.md"}
	if got := targets(text); !slices.Equal(got, want) {
		t.Errorf("got %q", got)
	}
}

func TestRewriteSkipsLinkOverlappingAnEarlierOne(t *testing.T) {
	dir := filepath.FromSlash("/p/docs")
	moves := Moves{
		filepath.Join(dir, "x](y.md)"): filepath.Join(dir, "new", "x.md"),
		filepath.Join(dir, "y.md"):     filepath.Join(dir, "new", "y.md"),
	}
	got, changed := Rewrite("[a](x](y.md))", dir, dir, moves.Map)
	if !changed || got != "[a](new/x.md)" {
		t.Errorf("got %q", got)
	}
}

func TestFindSkipsLinksInsideHTMLComments(t *testing.T) {
	text := "<!-- [one](a.md) -->\n\n<!--\nhint: [two](b.md)\n-->\n\n[three](c.md) <!-- [four](d.md) --> [five](e.md)\n"
	if got := targets(text); !slices.Equal(got, []string{"c.md", "e.md"}) {
		t.Errorf("targets %v", got)
	}
}

func TestRewrittenLinksAreRelativeForwardSlashPaths(t *testing.T) {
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
	write("docs/dev/done/ABC-0001/ABC-0001-ticket-a.md", "[b](../ABC-0002/ABC-0002-ticket-b.md) [w](../../../wiki/home.md)\n")
	write("docs/dev/done/ABC-0002/ABC-0002-ticket-b.md", "[a](../ABC-0001/ABC-0001-ticket-a.md#plan)\n")
	write("docs/wiki/home.md", "[a](../dev/done/ABC-0001/ABC-0001-ticket-a.md) ![shot](../dev/done/ABC-0001/artifacts/)\n")
	moves := Moves{filepath.Join(root, "docs", "dev", "done", "ABC-0001"): filepath.Join(root, "docs", "dev", "review", "ABC-0001")}
	if err := os.MkdirAll(filepath.Join(root, "docs", "dev", "review"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.Rename(filepath.Join(root, "docs", "dev", "done", "ABC-0001"), filepath.Join(root, "docs", "dev", "review", "ABC-0001")); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(filepath.Join(root, "docs", "dev", "review", "ABC-0001", "artifacts"), 0o755); err != nil {
		t.Fatal(err)
	}
	files, err := Files(filepath.Join(root, "docs"))
	if err != nil {
		t.Fatal(err)
	}
	if _, failed := RewriteFiles(files, moves, nil); len(failed) != 0 {
		t.Fatalf("failed %v", failed)
	}
	for _, file := range files {
		data, _ := os.ReadFile(file)
		for _, l := range Find(string(data)) {
			if !IsRelative(l.Target) || strings.Contains(l.Target, `\`) {
				t.Errorf("%s: %q is not a relative forward-slash path", file, l.Target)
			}
			p, _ := Split(l.Target)
			if _, err := os.Stat(filepath.Join(filepath.Dir(file), filepath.FromSlash(p))); err != nil {
				t.Errorf("%s: %q does not resolve: %v", file, l.Target, err)
			}
		}
	}
}
