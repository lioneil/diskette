package store

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"runtime"
	"slices"
	"strings"
	"testing"
	"time"

	"go.yaml.in/yaml/v3"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
)

func TestRewriteKeepsOrderCommentsAndUnknownFields(t *testing.T) {
	input := "---\ntitle: Cache the config\n# sizing from the old tracker\nsize: M\npriority: High # bumped after the outage\n---\n\nBody.\n"
	d, err := Parse([]byte(input))
	if err != nil {
		t.Fatal(err)
	}
	d.Set("priority", "Low")
	d.SetList("labels", []string{"perf", "cache"})
	out, err := d.Bytes()
	if err != nil {
		t.Fatal(err)
	}
	want := "---\ntitle: Cache the config\n# sizing from the old tracker\nsize: M\npriority: Low # bumped after the outage\nlabels: [perf, cache]\n---\n\nBody.\n"
	if string(out) != want {
		t.Errorf("got:\n%s\nwant:\n%s", out, want)
	}
}

func TestLenientTitleReadsAndIsRewrittenAsValidYAML(t *testing.T) {
	d, err := Parse([]byte("---\ntitle: Fix: the parser\npriority: High\nsize: M\n---\n\nBody.\n"))
	if err != nil {
		t.Fatal(err)
	}
	if !d.Lenient || d.Get("title") != "Fix: the parser" || d.Get("size") != "M" {
		t.Fatalf("lenient=%v title=%q size=%q", d.Lenient, d.Get("title"), d.Get("size"))
	}
	out, err := d.Bytes()
	if err != nil {
		t.Fatal(err)
	}
	again, err := Parse(out)
	if err != nil {
		t.Fatal(err)
	}
	if again.Lenient || again.Get("title") != "Fix: the parser" {
		t.Errorf("rewrite is not valid YAML:\n%s", out)
	}
	var check map[string]any
	front := strings.Split(string(out), "---\n")[1]
	if err := yaml.Unmarshal([]byte(front), &check); err != nil {
		t.Errorf("frontmatter does not parse: %v", err)
	}
}

func TestWindowsLineEndings(t *testing.T) {
	d, err := Parse([]byte("---\r\ntitle: Cache the config\r\npriority: High\r\n---\r\n\r\nBody.\r\n"))
	if err != nil {
		t.Fatal(err)
	}
	if d.Get("title") != "Cache the config" || d.Get("priority") != "High" || d.Body != "\nBody.\n" {
		t.Errorf("title=%q priority=%q body=%q", d.Get("title"), d.Get("priority"), d.Body)
	}
}

func TestLeadingByteOrderMark(t *testing.T) {
	d, err := Parse([]byte("\ufeff---\ntitle: Cache the config\n---\n\nBody.\n"))
	if err != nil {
		t.Fatal(err)
	}
	if d.Get("title") != "Cache the config" || d.Body != "\nBody.\n" {
		t.Errorf("title=%q body=%q", d.Get("title"), d.Body)
	}
}

func TestWriteRefusesAStaleHash(t *testing.T) {
	path := filepath.Join(t.TempDir(), "ABC-0001-ticket-x.md")
	first, err := Write(path, []byte("one\n"), "")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := Write(path, []byte("two\n"), "not-the-hash"); fail.As(err).Kind != fail.Conflict {
		t.Fatalf("stale hash: %v", err)
	}
	if _, err := Write(path, []byte("two\n"), first); err != nil {
		t.Fatal(err)
	}
	if data, _ := os.ReadFile(path); string(data) != "two\n" {
		t.Errorf("file holds %q", data)
	}
}

func TestWriteKeepsTheFileMode(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("file modes are not meaningful on Windows")
	}
	path := filepath.Join(t.TempDir(), "ABC-0001-ticket-x.md")
	if _, err := Write(path, []byte("one\n"), ""); err != nil {
		t.Fatal(err)
	}
	mode := func() os.FileMode {
		info, err := os.Stat(path)
		if err != nil {
			t.Fatal(err)
		}
		return info.Mode().Perm()
	}
	if got := mode(); got != 0o644 {
		t.Errorf("new file mode %o, want 644", got)
	}
	if err := os.Chmod(path, 0o640); err != nil {
		t.Fatal(err)
	}
	if _, err := Write(path, []byte("two\n"), ""); err != nil {
		t.Fatal(err)
	}
	if got := mode(); got != 0o640 {
		t.Errorf("rewritten file mode %o, want 640", got)
	}
}

func TestSlug(t *testing.T) {
	cases := map[string]string{
		"Cache the config":     "cache-the-config",
		"Core: storage, index": "core-storage-index",
		"  !!!  ":              "untitled",
		"Core foundation: Go layout, file store, lock, index and ticket CRUD": "core-foundation-go-layout-file-store-lock-index-and-ticket",
	}
	for title, want := range cases {
		if got := Slug(title); got != want {
			t.Errorf("Slug(%q) = %q, want %q", title, got, want)
		}
	}
}

func TestCodeLessComparesNumbers(t *testing.T) {
	if !CodeLess("ABC-9999", "ABC-10000") || CodeLess("ABC-0002", "ABC-0001") {
		t.Error("codes must sort by number")
	}
}

func TestLoadTicketAndAPI(t *testing.T) {
	project := t.TempDir()
	path := filepath.Join(project, "docs", "dev", "todo", "ABC-0001", "ABC-0001-ticket-cache-the-config.md")
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte("---\ntitle: Cache the config\npriority: High\nlabels: [perf]\npoints: 3\n---\n\nBody.\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	ticket, err := LoadTicket(path)
	if err != nil {
		t.Fatal(err)
	}
	a := ticket.API(project)
	if a.Code != "ABC-0001" || a.Column != "todo" || a.Title != "Cache the config" || a.Path != "docs/dev/todo/ABC-0001/ABC-0001-ticket-cache-the-config.md" || len(a.Labels) != 1 || *a.Points != 3 || a.Body != "Body.\n" || len(a.Hash) != 64 {
		t.Errorf("got %+v", a)
	}
}

func TestRepairKeepsBlockListsAndNestedMaps(t *testing.T) {
	input := "---\ntitle: Fix: the parser\nlabels:\n  - perf\n  - cache\nlinks:\n  blocks: [ABC-0002]\n  related:\n    - ABC-0003\n# kept comment\nsize: M\n---\n\nBody.\n"
	d, err := Parse([]byte(input))
	if err != nil {
		t.Fatal(err)
	}
	if !d.Lenient || d.Get("title") != "Fix: the parser" {
		t.Fatalf("lenient=%v title=%q", d.Lenient, d.Get("title"))
	}
	d.Set("priority", "Low")
	out, err := d.Bytes()
	if err != nil {
		t.Fatalf("Bytes: %v", err)
	}
	text := string(out)
	for _, want := range []string{"title: 'Fix: the parser'\n", "# kept comment\n", "priority: Low\n"} {
		if !strings.Contains(text, want) {
			t.Errorf("missing %q in:\n%s", want, text)
		}
	}
	var check struct {
		Labels []string            `yaml:"labels"`
		Links  map[string][]string `yaml:"links"`
	}
	front := strings.Split(text, "---\n")[1]
	if err := yaml.Unmarshal([]byte(front), &check); err != nil {
		t.Fatalf("frontmatter does not parse: %v\n%s", err, text)
	}
	if len(check.Labels) != 2 || check.Labels[0] != "perf" || len(check.Links["blocks"]) != 1 || len(check.Links["related"]) != 1 {
		t.Errorf("labels or links lost:\n%s", text)
	}
}

func TestPartiallyReadFrontmatterReadsButRefusesToWrite(t *testing.T) {
	input := "---\ntitle: Fix: the parser\nnotes: [unclosed\n  - item\npriority: High\n---\n\nBody.\n"
	d, err := Parse([]byte(input))
	if err != nil {
		t.Fatal(err)
	}
	if d.Get("title") != "Fix: the parser" || d.Get("priority") != "High" {
		t.Errorf("title=%q priority=%q", d.Get("title"), d.Get("priority"))
	}
	if _, err := d.Bytes(); err == nil || fail.As(err).Kind != fail.Validation {
		t.Fatalf("Bytes: %v", err)
	}
}

func TestAnythingReadLineByLineRefusesToWrite(t *testing.T) {
	input := "---\ntitle: 'unclosed\nlabels: [perf, cache]\npriority: High\n---\n\nBody.\n"
	d, err := Parse([]byte(input))
	if err != nil {
		t.Fatal(err)
	}
	if got := d.GetList("labels"); len(got) != 2 || got[0] != "perf" || got[1] != "cache" || d.Get("priority") != "High" {
		t.Errorf("labels=%v priority=%q", got, d.Get("priority"))
	}
	if _, err := d.Bytes(); err == nil || fail.As(err).Kind != fail.Validation {
		t.Fatalf("Bytes: %v", err)
	}
}

func TestRepairIgnoresColonsInsideAComment(t *testing.T) {
	d, err := Parse([]byte("---\ntitle: Fix the parser # see: notes\nsummary: Fix: the parser\n---\n\nBody.\n"))
	if err != nil {
		t.Fatal(err)
	}
	if got := d.Get("title"); got != "Fix the parser" {
		t.Errorf("title %q", got)
	}
	if got := d.Get("summary"); got != "Fix: the parser" {
		t.Errorf("summary %q", got)
	}
	if _, err := d.Bytes(); err != nil {
		t.Errorf("Bytes: %v", err)
	}
}

func TestLinksRoundTripInKindOrder(t *testing.T) {
	d, err := Parse([]byte("---\ntitle: A\nlinks: {duplicates: [ABC-0003], causes: [ABC-0009], blocks: []}\n---\n"))
	if err != nil {
		t.Fatal(err)
	}
	links := d.GetLinks()
	if len(links) != 1 || !slices.Equal(links["duplicates"], []string{"ABC-0003"}) {
		t.Fatalf("read %v", links)
	}
	links["blocks"] = []string{"ABC-0002"}
	d.SetLinks(links)
	data, err := d.Bytes()
	if err != nil {
		t.Fatal(err)
	}
	if want := "links: {blocks: [ABC-0002], duplicates: [ABC-0003], causes: [ABC-0009]}\n"; !strings.Contains(string(data), want) {
		t.Errorf("want %q in:\n%s", want, data)
	}

	plain, _ := Parse([]byte("---\ntitle: A\nlinks: {blocks: [ABC-0002]}\n---\n"))
	plain.SetLinks(map[string][]string{})
	data, _ = plain.Bytes()
	if strings.Contains(string(data), "links") {
		t.Errorf("empty links kept:\n%s", data)
	}
}

func TestSetLinksEditsTheExistingMappingInPlace(t *testing.T) {
	input := "---\ntitle: A\nlinks:\n  # waiting on the vendor fix\n  blocks: ABC-0001   # hand-written\n  causes: [ABC-0003]\n---\n"
	d, err := Parse([]byte(input))
	if err != nil {
		t.Fatal(err)
	}
	links := d.GetLinks()
	if !slices.Equal(links["blocks"], []string{"ABC-0001"}) {
		t.Fatalf("read %v", links)
	}
	links["relates"] = []string{"ABC-0003"}
	d.SetLinks(links)
	data, err := d.Bytes()
	if err != nil {
		t.Fatal(err)
	}
	for _, want := range []string{"# waiting on the vendor fix", "# hand-written", "blocks: ABC-0001", "causes: [ABC-0003]", "relates: [ABC-0003]"} {
		if !strings.Contains(string(data), want) {
			t.Errorf("want %q in:\n%s", want, data)
		}
	}
	if strings.Index(string(data), "blocks:") > strings.Index(string(data), "relates:") || strings.Index(string(data), "relates:") > strings.Index(string(data), "causes:") {
		t.Errorf("kinds out of place:\n%s", data)
	}

	links["blocks"] = []string{"ABC-0001", "ABC-0002"}
	d.SetLinks(links)
	data, _ = d.Bytes()
	if !strings.Contains(string(data), "blocks: [ABC-0001, ABC-0002]") || !strings.Contains(string(data), "# hand-written") {
		t.Errorf("scalar not widened:\n%s", data)
	}
}

func TestSprintEntriesRoundTripAndKeepComments(t *testing.T) {
	d, err := Parse([]byte("---\nname: Checkout polish # kept\nstate: active\ncommitted:\n  - {code: ABC-0001, points: 3}\n---\n\n## Goal\n\nShip it.\n\n## Retro\n"))
	if err != nil {
		t.Fatal(err)
	}
	three := 3
	if got := d.GetEntries("committed"); !reflect.DeepEqual(got, []api.SprintEntry{{Code: "ABC-0001", Points: &three}}) {
		t.Fatalf("committed %+v", got)
	}
	d.AppendEntries("committed", []api.SprintEntry{{Code: "ABC-0003", To: "SPRINT-0002"}})
	d.AppendEntries("added", []api.SprintEntry{{Code: "ABC-0002", At: "2026-10-27T14:02:00+08:00"}})
	data, err := d.Bytes()
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(data), "# kept") {
		t.Errorf("comment dropped:\n%s", data)
	}
	back, err := Parse(data)
	if err != nil {
		t.Fatal(err)
	}
	want := []api.SprintEntry{{Code: "ABC-0001", Points: &three}, {Code: "ABC-0003", To: "SPRINT-0002"}}
	if got := back.GetEntries("committed"); !reflect.DeepEqual(got, want) {
		t.Errorf("committed after append %+v", got)
	}
	if got := back.GetEntries("added"); len(got) != 1 || got[0].At != "2026-10-27T14:02:00+08:00" {
		t.Errorf("added %+v", got)
	}
	back.SetEntries("added", nil)
	if got := back.GetEntries("added"); len(got) != 0 {
		t.Errorf("added after clearing %+v", got)
	}
	if goal := (&Sprint{Doc: back}).Goal(); goal != "Ship it." {
		t.Errorf("goal %q", goal)
	}
}

func TestSprintCodeAndBody(t *testing.T) {
	if code, ok := SprintCode("SPRINT-0003-checkout-polish.md"); !ok || code != "SPRINT-0003" {
		t.Errorf("code %q %v", code, ok)
	}
	if _, ok := SprintCode("notes.md"); ok {
		t.Error("notes.md read as a sprint")
	}
	if goal := (&Sprint{Doc: NewDoc(SprintBody(""))}).Goal(); goal != "" {
		t.Errorf("empty goal %q", goal)
	}
}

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
	if err := os.WriteFile(filepath.Join(dir, "c1.md"), []byte("c\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	git("2026-07-03T02:46:22+08:00", "add", "a.md", "c1.md")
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
	if _, _, ok := GitDates(filepath.Join(dir, "c[1].md")); ok {
		t.Error("a file name with glob characters matched another file's history")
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

func TestCanonicalPriorityReadsAnOldNameAsTheNewOne(t *testing.T) {
	for value, want := range map[string]string{"Highest": "Critical", "Lowest": "Trivial", "High": "High", "Critical": "Critical", "": ""} {
		if got := CanonicalPriority(value); got != want {
			t.Errorf("%q: got %q, want %q", value, got, want)
		}
	}
	d, err := Parse([]byte("---\ntitle: A\npriority: Highest\n---\n"))
	if err != nil {
		t.Fatal(err)
	}
	ticket := &Ticket{Code: "ABC-0001", Path: "/p/docs/dev/todo/ABC-0001/ABC-0001-ticket-a.md", Doc: d}
	if got := ticket.API("/p").Priority; got != "Critical" {
		t.Errorf("the API shape says %q, want Critical", got)
	}
	if got := d.Get("priority"); got != "Highest" {
		t.Errorf("the file's own value changed to %q", got)
	}
}

func TestGoalReadsOnlyAWholeLineHeading(t *testing.T) {
	for _, c := range []struct{ name, body, want string }{
		{"deeper heading", "\n## Retro\n\n### Goal\nnot it\n", ""},
		{"trailing spaces", "\n## Goal \t\n\nShip.\n\n## Retro\n", "Ship."},
		{"heading at the end", "\n## Goal", ""},
	} {
		if got := (&Sprint{Doc: NewDoc(c.body)}).Goal(); got != c.want {
			t.Errorf("%s: Goal() is %q, want %q", c.name, got, c.want)
		}
	}
}

func TestSetGoalRewritesOnlyTheGoalSection(t *testing.T) {
	retro := "## Retro\n\nWent well.\n"
	for _, c := range []struct{ name, body, goal, want string }{
		{"replaces the goal", "\n## Goal\n\nShip it.\n\n" + retro, "Ship it twice.", "\n## Goal\n\nShip it twice.\n\n" + retro},
		{"trims the goal", "\n## Goal\n\nShip it.\n\n" + retro, "  Ship it twice.\n", "\n## Goal\n\nShip it twice.\n\n" + retro},
		{"clears the goal", "\n## Goal\n\nShip it.\n\n" + retro, "", "\n## Goal\n\n" + retro},
		{"fills an empty goal", "\n## Goal\n\n" + retro, "Ship it.", "\n## Goal\n\nShip it.\n\n" + retro},
		{"keeps a body that ends with the goal", "\n## Goal\n\nOld.\n", "New.", "\n## Goal\n\nNew.\n"},
		{"adds a goal heading ahead of other text", "\n" + retro, "New.", "\n## Goal\n\nNew.\n\n" + retro},
		{"writes a goal into an empty body", "", "New.", "\n## Goal\n\nNew.\n"},
		{"ignores a deeper Goal heading", "\n## Retro\n\n### Goal\nkeep me\n", "New.", "\n## Goal\n\nNew.\n\n## Retro\n\n### Goal\nkeep me\n"},
		{"ignores a Goal line that ends another line", "\n## Retro\n\nsee ## Goal\nkeep me\n", "New.", "\n## Goal\n\nNew.\n\n## Retro\n\nsee ## Goal\nkeep me\n"},
		{"matches a heading with trailing spaces", "\n## Goal \t\n\nShip.\n\n" + retro, "New.", "\n## Goal\n\nNew.\n\n" + retro},
		{"matches a heading at the end of the body", "\n## Goal", "New.", "\n## Goal\n\nNew.\n"},
	} {
		sp := &Sprint{Doc: NewDoc(c.body)}
		sp.SetGoal(c.goal)
		if sp.Doc.Body != c.want {
			t.Errorf("%s:\ngot  %q\nwant %q", c.name, sp.Doc.Body, c.want)
		}
		if want := strings.TrimSpace(c.goal); sp.Goal() != want {
			t.Errorf("%s: Goal() is %q, want %q", c.name, sp.Goal(), want)
		}
	}
}

func TestReadSequence(t *testing.T) {
	cases := []struct {
		name    string
		text    *string
		key     string
		want    map[string]int
		wantErr string
	}{
		{"a bare number", ptr("176\n"), "DEV", map[string]int{"DEV": 176}, ""},
		{"a line per key", ptr("DEV 176\nABC 3\n"), "DEV", map[string]int{"DEV": 176, "ABC": 3}, ""},
		{"extra spaces and a blank line", ptr("  DEV   176  \n\nABC 3"), "DEV", map[string]int{"DEV": 176, "ABC": 3}, ""},
		{"a bare number for another default", ptr("176\n"), "ABC", map[string]int{"ABC": 176}, ""},
		{"no file", nil, "DEV", map[string]int{}, ""},
		{"a line that is neither", ptr("DEV 176\nnonsense\n"), "DEV", map[string]int{"DEV": 176}, "nonsense"},
	}
	for _, c := range cases {
		path := filepath.Join(t.TempDir(), "sequence")
		if c.text != nil {
			if err := os.WriteFile(path, []byte(*c.text), 0o644); err != nil {
				t.Fatal(err)
			}
		}
		got, err := ReadSequence(path, c.key)
		if c.wantErr == "" && err != nil {
			t.Errorf("%s: unexpected error %v", c.name, err)
		}
		if c.wantErr != "" && (err == nil || !strings.Contains(err.Error(), path) || !strings.Contains(err.Error(), c.wantErr)) {
			t.Errorf("%s: error %v does not name %q and %q", c.name, err, path, c.wantErr)
		}
		if !reflect.DeepEqual(got, c.want) {
			t.Errorf("%s: got %v, want %v", c.name, got, c.want)
		}
	}
}

func TestWriteSequence(t *testing.T) {
	cases := []struct {
		name     string
		order    []string
		counters map[string]int
		want     string
	}{
		{"two keys listed keep the keyed form for the default alone", []string{"DEV", "ABC"}, map[string]int{"DEV": 177}, "DEV 177\n"},
		{"one key is a bare number", []string{"DEV"}, map[string]int{"DEV": 177}, "177\n"},
		{"two keys are a line each", []string{"DEV", "ABC"}, map[string]int{"DEV": 176, "ABC": 1}, "DEV 176\nABC 1\n"},
		{"a counter of another key only", []string{"DEV", "ABC"}, map[string]int{"ABC": 3}, "ABC 3\n"},
		{"unlisted keys follow in alphabetical order", []string{"DEV", "ABC"}, map[string]int{"OLD": 9, "ABC": 1, "DEV": 176}, "DEV 176\nABC 1\nOLD 9\n"},
	}
	for _, c := range cases {
		path := filepath.Join(t.TempDir(), "sequence")
		if err := WriteSequence(path, "DEV", c.order, c.counters); err != nil {
			t.Errorf("%s: %v", c.name, err)
			continue
		}
		got, err := os.ReadFile(path)
		if err != nil || string(got) != c.want {
			t.Errorf("%s: got %q (%v), want %q", c.name, got, err, c.want)
		}
	}
}

func TestParseSequenceMixedForms(t *testing.T) {
	got, err := ParseSequence([]byte("ABC 12\nXYZ 3\n"), "ref", "ABC")
	if err != nil {
		t.Fatalf("unexpected error %v", err)
	}
	if want := map[string]int{"ABC": 12, "XYZ": 3}; !reflect.DeepEqual(got, want) {
		t.Errorf("got %v, want %v", got, want)
	}
	got, err = ParseSequence([]byte("214\nXYZ 7\n"), "ref", "ABC")
	if err != nil {
		t.Fatalf("unexpected error %v", err)
	}
	if want := map[string]int{"ABC": 214, "XYZ": 7}; !reflect.DeepEqual(got, want) {
		t.Errorf("bare number and keyed line: got %v, want %v", got, want)
	}
}

func TestFormatSequenceRoundTrip(t *testing.T) {
	counters := map[string]int{"ABC": 214, "XYZ": 7}
	text := FormatSequence("ABC", []string{"ABC", "XYZ"}, counters)
	if string(text) != "ABC 214\nXYZ 7\n" {
		t.Errorf("FormatSequence: got %q, want %q", text, "ABC 214\nXYZ 7\n")
	}
	back, err := ParseSequence(text, "ref", "ABC")
	if err != nil {
		t.Fatalf("unexpected error %v", err)
	}
	if !reflect.DeepEqual(back, counters) {
		t.Errorf("parsed back %v, want %v", back, counters)
	}
	if got := string(FormatSequence("ABC", []string{"ABC"}, map[string]int{"ABC": 214})); got != "214\n" {
		t.Errorf("bare number: got %q, want %q", got, "214\n")
	}
}

func TestParseSequenceBadLine(t *testing.T) {
	got, err := ParseSequence([]byte("ABC 4\nnope\n"), "ref", "ABC")
	if !errors.Is(err, ErrBadSequence) {
		t.Errorf("error %v does not satisfy ErrBadSequence", err)
	}
	if err != nil && !strings.Contains(err.Error(), "ref") {
		t.Errorf("error %q does not name ref", err)
	}
	if want := map[string]int{"ABC": 4}; !reflect.DeepEqual(got, want) {
		t.Errorf("got %v, want the good lines %v", got, want)
	}
}

func ptr(s string) *string { return &s }
