package health

import (
	"fmt"
	"maps"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/mdlink"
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
	write(t, cfg, "docs/dev/backlog/ABC-0002/ABC-0002-ticket-split.md", "---\ntitle: Split\nparent: ABC-0009\npriority: Highest\norder: 1\n---\n\n[gone](../ABC-0009/ABC-0009-ticket-gone.md)\n")
	write(t, cfg, "docs/dev/done/ABC-0002/notes.md", "Added on a branch.\n")
	write(t, cfg, "docs/dev/backlog/ABC-0003/ABC-0003-ticket-one.md", "---\ntitle: One\n---\n")
	write(t, cfg, "docs/dev/todo/ABC-0003/ABC-0003-ticket-two.md", "---\ntitle: Two\n---\n")
	write(t, cfg, "docs/dev/todo/ABC-0004/notes.txt", "left behind\n")
	write(t, cfg, "docs/dev/sprints/SPRINT-0001-first.md", "---\nname: First\nstate: active\n---\n")
	write(t, cfg, "docs/dev/sprints/SPRINT-0002-second.md", "---\nname: Second\nstate: active\n---\n")
	write(t, cfg, ".gitignore", "/docs/dev/**/progress/*\n")

	problems, err := Scan(cfg)
	if err != nil {
		t.Fatal(err)
	}
	// The project is outside git, so the merge driver kinds are not reported.
	inProject := slices.DeleteFunc(slices.Clone(Kinds), func(k string) bool { return k == "gitattributes" || k == "merge-driver" })
	if got := kinds(problems); !slices.Equal(got, inProject) {
		t.Fatalf("kinds %v", got)
	}
	want := []api.Problem{
		{Kind: "parse", Code: "ABC-0001", Paths: []string{"docs/dev/backlog/ABC-0001/ABC-0001-ticket-broken.md"}, Message: "docs/dev/backlog/ABC-0001/ABC-0001-ticket-broken.md has no frontmatter block"},
		{Kind: "split", Code: "ABC-0002", Paths: []string{"docs/dev/backlog/ABC-0002", "docs/dev/done/ABC-0002"}, Message: "is in backlog and done"},
		{Kind: "duplicate", Code: "ABC-0003", Paths: []string{"docs/dev/backlog/ABC-0003/ABC-0003-ticket-one.md", "docs/dev/todo/ABC-0003/ABC-0003-ticket-two.md"}, Message: "2 tickets share this code"},
		{Kind: "orphan", Code: "ABC-0004", Paths: []string{"docs/dev/todo/ABC-0004"}, Message: "docs/dev/todo/ABC-0004 holds no ticket file"},
		{Kind: "sprint", Paths: []string{"docs/dev/sprints/SPRINT-0001-first.md", "docs/dev/sprints/SPRINT-0002-second.md"}, Message: "SPRINT-0001 and SPRINT-0002 are active at once"},
		{Kind: "sequence", Code: "ABC-0004", Paths: []string{".diskette/sequence"}, Message: ".diskette/sequence is 0, below ABC-0004"},
		{Kind: "gitignore", Paths: []string{".gitignore"}, Message: ".gitignore has the old lines for local ticket folders; diskette doctor --fix moves them to docs/dev/.gitignore"},
		{Kind: "link", Paths: []string{"docs/dev/backlog/ABC-0002/ABC-0002-ticket-split.md"}, Message: "../ABC-0009/ABC-0009-ticket-gone.md does not exist"},
		{Kind: "reference", Code: "ABC-0002", Paths: []string{"docs/dev/backlog/ABC-0002/ABC-0002-ticket-split.md"}, Message: "parent ABC-0009 has no ticket"},
		{Kind: "priority", Code: "ABC-0002", Paths: []string{"docs/dev/backlog/ABC-0002/ABC-0002-ticket-split.md"}, Message: "Highest is now Critical"},
		{Kind: "order", Paths: []string{"docs/dev/backlog/ABC-0002/ABC-0002-ticket-split.md"}, Message: "1 ticket holds order:, which is retired; run diskette doctor --fix"},
	}
	for i := range want {
		if !slices.Equal(problems[i].Paths, want[i].Paths) || problems[i].Code != want[i].Code || problems[i].Message != want[i].Message {
			t.Errorf("%s:\n got %+v\nwant %+v", want[i].Kind, problems[i], want[i])
		}
	}
}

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

func TestFixMergeKeepsEveryLinkResolving(t *testing.T) {
	cfg := setup(t)
	stale := time.Now().Add(-time.Hour)
	losing := []string{
		write(t, cfg, "docs/dev/backlog/ABC-0001/ABC-0001-ticket-a.md", "---\ntitle: A\n---\n\nOld.\n"),
		write(t, cfg, "docs/dev/backlog/ABC-0001/notes.md", "[s](shared.md)\n"),
		write(t, cfg, "docs/dev/backlog/ABC-0001/shared.md", "Old.\n"),
	}
	for _, path := range losing {
		if err := os.Chtimes(path, stale, stale); err != nil {
			t.Fatal(err)
		}
	}
	write(t, cfg, "docs/dev/done/ABC-0001/ABC-0001-ticket-a.md", "---\ntitle: A\n---\n\n[own](comments/c.md) [n](../../backlog/ABC-0001/notes.md)\n")
	write(t, cfg, "docs/dev/done/ABC-0001/comments/c.md", "Only in the kept copy.\n")
	write(t, cfg, "docs/dev/done/ABC-0001/shared.md", "Newer.\n")
	// A second file of the same name keeps the link repair from guessing the way back to comments/c.md.
	write(t, cfg, "docs/wiki/c.md", "Unrelated.\n")
	write(t, cfg, "docs/wiki/folder.md", "[f](../dev/backlog/ABC-0001/) [g](../dev/backlog/ABC-0001) [s](../dev/backlog/ABC-0001/shared.md)\n")

	if _, err := Fix(cfg, func(string) (string, error) { return "", nil }); err != nil {
		t.Fatal(err)
	}

	for _, rel := range []string{
		"docs/dev/done/ABC-0001/ABC-0001-ticket-a.md",
		"docs/dev/done/ABC-0001/notes.md",
		"docs/wiki/folder.md",
	} {
		file := filepath.Join(cfg.Dir, filepath.FromSlash(rel))
		data, err := os.ReadFile(file)
		if err != nil {
			t.Fatal(err)
		}
		links := mdlink.Find(string(data))
		if len(links) == 0 {
			t.Errorf("%s: no links", rel)
		}
		for _, l := range links {
			p, _ := mdlink.Split(l.Target)
			if _, err := os.Stat(filepath.Join(filepath.Dir(file), filepath.FromSlash(p))); err != nil {
				t.Errorf("%s: %s: %v", rel, l.Target, err)
			}
		}
	}
	ticket, _ := os.ReadFile(filepath.Join(cfg.TicketsDir(), "done", "ABC-0001", "ABC-0001-ticket-a.md"))
	if !strings.Contains(string(ticket), "[own](comments/c.md) [n](notes.md)") {
		t.Errorf("ticket %q", ticket)
	}
	left, err := Scan(cfg)
	if err != nil {
		t.Fatal(err)
	}
	for _, p := range left {
		if p.Kind == "link" {
			t.Errorf("link problem after Fix: %+v", p)
		}
	}
}

func TestScanReadsPercentEncodedLinkTargets(t *testing.T) {
	cfg := setup(t)
	write(t, cfg, "docs/dev/backlog/ABC-0001/ABC-0001-ticket-a.md", "---\ntitle: A\n---\n\n[d](my%20diagram.png)\n")
	write(t, cfg, "docs/dev/backlog/ABC-0001/my diagram.png", "png\n")

	problems, err := Scan(cfg)
	if err != nil {
		t.Fatal(err)
	}
	for _, p := range problems {
		if p.Kind == "link" {
			t.Errorf("link problem %+v", p)
		}
	}
}

func TestFixRewritesARenamedPriorityAndKeepsTheRestOfTheFile(t *testing.T) {
	cfg := setup(t)
	top := write(t, cfg, "docs/dev/todo/ABC-0001/ABC-0001-ticket-top.md", "---\ntitle: Top\npriority: Highest # agreed in planning\nlabels: [perf]\nupdated: 2026-10-20T09:00:00+08:00\n---\n\nBody.\n")
	bottom := write(t, cfg, "docs/dev/todo/ABC-0002/ABC-0002-ticket-bottom.md", "---\ntitle: Bottom\npriority: Lowest\n---\n")
	write(t, cfg, "docs/dev/todo/ABC-0003/ABC-0003-ticket-fine.md", "---\ntitle: Fine\npriority: High\n---\n")
	if err := os.WriteFile(filepath.Join(cfg.StateDir(), "sequence"), []byte("3\n"), 0o644); err != nil {
		t.Fatal(err)
	}

	fixed, err := Fix(cfg, func(string) (string, error) {
		t.Fatal("nothing to renumber")
		return "", nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if got := kinds(fixed); !slices.Equal(got, []string{"priority", "priority"}) {
		t.Fatalf("fixed %+v", fixed)
	}
	if fixed[0].Message != "Highest rewritten to Critical" || fixed[1].Message != "Lowest rewritten to Trivial" || !fixed[0].Fixed {
		t.Errorf("messages %q %q", fixed[0].Message, fixed[1].Message)
	}
	data, _ := os.ReadFile(top)
	if want := "---\ntitle: Top\npriority: Critical # agreed in planning\nlabels: [perf]\nupdated: 2026-10-20T09:00:00+08:00\n---\n\nBody.\n"; string(data) != want {
		t.Errorf("top:\n%s", data)
	}
	if data, _ := os.ReadFile(bottom); !strings.Contains(string(data), "priority: Trivial\n") {
		t.Errorf("bottom:\n%s", data)
	}
	if left, err := Scan(cfg); err != nil || len(left) != 0 {
		t.Errorf("left %+v %v", left, err)
	}
}

// orderProblems returns the order problems of a scan.
func orderProblems(t *testing.T, cfg *config.Config) []api.Problem {
	t.Helper()
	problems, err := Scan(cfg)
	if err != nil {
		t.Fatal(err)
	}
	var out []api.Problem
	for _, p := range problems {
		if p.Kind == "order" {
			out = append(out, p)
		}
	}
	return out
}

func TestScanFindsATicketThatStillHoldsOrder(t *testing.T) {
	cfg := setup(t)
	write(t, cfg, "docs/dev/todo/ABC-0001/ABC-0001-ticket-one.md", "---\ntitle: One\norder: 2\n---\n")
	write(t, cfg, "docs/dev/todo/ABC-0002/ABC-0002-ticket-two.md", "---\ntitle: Two\nrank: 1024\n---\n")
	got := orderProblems(t, cfg)
	if len(got) != 1 || got[0].Message != "1 ticket holds order:, which is retired; run diskette doctor --fix" || got[0].Code != "" {
		t.Fatalf("problems %+v", got)
	}
}

func TestScanFindsTicketsThatShareARank(t *testing.T) {
	cfg := setup(t)
	write(t, cfg, "docs/dev/todo/ABC-0001/ABC-0001-ticket-one.md", "---\ntitle: One\nrank: 1024\n---\n")
	write(t, cfg, "docs/dev/todo/ABC-0002/ABC-0002-ticket-two.md", "---\ntitle: Two\nrank: 1024\n---\n")
	write(t, cfg, "docs/dev/todo/ABC-0003/ABC-0003-ticket-three.md", "---\ntitle: Three\nrank: 2048\n---\n")
	got := orderProblems(t, cfg)
	if len(got) != 1 || got[0].Message != "2 tickets share a rank with another ticket; run diskette doctor --fix" {
		t.Fatalf("problems %+v", got)
	}
}

func TestScanFindsNothingInAMigratedRepository(t *testing.T) {
	cfg := setup(t)
	for i, rank := range []int{1024, 2048, 3072} {
		code := fmt.Sprintf("ABC-%04d", i+1)
		write(t, cfg, "docs/dev/todo/"+code+"/"+code+"-ticket-t.md", fmt.Sprintf("---\ntitle: T\nrank: %d\n---\n", rank))
	}
	if got := orderProblems(t, cfg); len(got) != 0 {
		t.Fatalf("problems %+v", got)
	}
}

func intp(n int) *int { return &n }

func TestMigrationOrderFollowsTheSequence(t *testing.T) {
	cfg := setup(t)
	tickets := []migrating{
		{code: "ABC-0007", column: "todo", sprint: "SPRINT-0003", rank: intp(512)},
		{code: "ABC-0001", column: "todo", sprint: "SPRINT-0003", rank: intp(128)},
		{code: "ABC-0009", column: "todo", sprint: "SPRINT-0004"},
		{code: "ABC-0004", column: "backlog", rank: intp(512)},
		{code: "ABC-0002", column: "done", sprint: "SPRINT-0001"},
		{code: "ABC-0003", column: "done", sprint: "SPRINT-0002"},
		{code: "ABC-0005", column: "done", order: intp(1)},
		{code: "ABC-0006", column: "done", sprint: "SPRINT-0099"},
	}
	sprints := []migratingSprint{
		{"SPRINT-0001", "closed"}, {"SPRINT-0002", "closed"}, {"SPRINT-0003", "active"}, {"SPRINT-0004", "planned"},
	}
	got := migrationOrder(tickets, sprints, cfg)
	want := []string{"ABC-0001", "ABC-0007", "ABC-0009", "ABC-0004", "ABC-0003", "ABC-0002", "ABC-0005", "ABC-0006"}
	if !slices.Equal(got, want) {
		t.Errorf("got %v\nwant %v", got, want)
	}
}

func TestMigrationOrdersUnrankedByColumnThenOrderThenCode(t *testing.T) {
	cfg := setup(t)
	tickets := []migrating{
		{code: "ABC-0001", column: "in-progress", sprint: "SPRINT-0001"},
		{code: "ABC-0002", column: "todo", sprint: "SPRINT-0001", order: intp(5)},
		{code: "ABC-0003", column: "todo", sprint: "SPRINT-0001", order: intp(1)},
	}
	got := migrationOrder(tickets, []migratingSprint{{"SPRINT-0001", "active"}}, cfg)
	if want := []string{"ABC-0003", "ABC-0002", "ABC-0001"}; !slices.Equal(got, want) {
		t.Errorf("got %v want %v", got, want)
	}
}

// ticketFile is the path of a ticket file in a column.
func ticketFile(column, code string) string {
	return "docs/dev/" + column + "/" + code + "/" + code + "-ticket-t.md"
}

// rankLines reads the rank of every ticket file given as column and code pairs.
func rankLines(t *testing.T, cfg *config.Config, files map[string]string) map[string]string {
	t.Helper()
	out := map[string]string{}
	for code, column := range files {
		data, err := os.ReadFile(filepath.Join(cfg.Dir, ticketFile(column, code)))
		if err != nil {
			t.Fatal(err)
		}
		out[code] = string(data)
	}
	return out
}

func TestFixMigratesAnOldRepository(t *testing.T) {
	cfg := setup(t)
	write(t, cfg, "docs/dev/sprints/SPRINT-0001-first.md", "---\nname: First\nstate: closed\n---\n")
	write(t, cfg, "docs/dev/sprints/SPRINT-0002-second.md", "---\nname: Second\nstate: active\n---\n")
	write(t, cfg, "docs/dev/sprints/SPRINT-0003-third.md", "---\nname: Third\nstate: planned\n---\n")
	stamp := "updated: 2026-10-20T09:00:00+08:00\n"
	write(t, cfg, ticketFile("todo", "ABC-0001"), "---\ntitle: A\nsprint: SPRINT-0002\norder: 2\nrank: 512\n"+stamp+"---\n")
	write(t, cfg, ticketFile("todo", "ABC-0002"), "---\ntitle: B\nsprint: SPRINT-0002\norder: 1\n"+stamp+"---\n")
	write(t, cfg, ticketFile("backlog", "ABC-0003"), "---\ntitle: C\nrank: 512\norder: 1\n"+stamp+"---\n")
	write(t, cfg, ticketFile("todo", "ABC-0004"), "---\ntitle: D\nsprint: SPRINT-0003\nrank: 512\n"+stamp+"---\n")
	write(t, cfg, ticketFile("done", "ABC-0005"), "---\ntitle: E\nsprint: SPRINT-0001\norder: 1\n"+stamp+"---\n")
	write(t, cfg, ticketFile("done", "ABC-0006"), "---\ntitle: F\norder: 4\n"+stamp+"---\n")
	if err := os.WriteFile(filepath.Join(cfg.StateDir(), "sequence"), []byte("6\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	fixed, err := Fix(cfg, func(string) (string, error) { return "", nil })
	if err != nil {
		t.Fatal(err)
	}
	if got := kinds(fixed); !slices.Equal(got, []string{"order"}) || fixed[0].Message != "re-ranked 6 tickets and removed order from 5 files" {
		t.Fatalf("fixed %+v", fixed)
	}
	files := map[string]string{"ABC-0001": "todo", "ABC-0002": "todo", "ABC-0003": "backlog", "ABC-0004": "todo", "ABC-0005": "done", "ABC-0006": "done"}
	want := map[string]int{"ABC-0001": 1, "ABC-0002": 2, "ABC-0004": 3, "ABC-0003": 4, "ABC-0005": 5, "ABC-0006": 6}
	for code, text := range rankLines(t, cfg, files) {
		if strings.Contains(text, "order:") || !strings.Contains(text, "rank: "+strconv.Itoa(want[code]*1024)+"\n") || !strings.Contains(text, "updated: 2026-10-20T09:00:00+08:00\n") {
			t.Errorf("%s:\n%s", code, text)
		}
	}
	if left := orderProblems(t, cfg); len(left) != 0 {
		t.Errorf("left %+v", left)
	}
}

func TestSeparateTiesKeepsTheOrderAndWritesOnlyTheTies(t *testing.T) {
	rows := func(ranks ...int) []migrating {
		out := make([]migrating, len(ranks))
		for i, r := range ranks {
			out[i] = migrating{code: fmt.Sprintf("ABC-%04d", i+1), rank: intp(r)}
		}
		return out
	}
	for name, c := range map[string]struct {
		ranks []int
		want  map[string]int
	}{
		"tie of three":    {[]int{1024, 1024, 1024, 4096}, map[string]int{"ABC-0002": 2048, "ABC-0003": 3072}},
		"gap of one":      {[]int{5, 5, 6}, map[string]int{"ABC-0001": 1024, "ABC-0002": 2048, "ABC-0003": 3072}},
		"tie in the last": {[]int{7, 7}, map[string]int{"ABC-0002": 1031}},
	} {
		if got := separateTies(rows(c.ranks...)); !maps.Equal(got, c.want) {
			t.Errorf("%s: got %v want %v", name, got, c.want)
		}
	}
}

func TestFixSeparatesATieInAMigratedRepository(t *testing.T) {
	cfg := setup(t)
	files := map[string]string{"ABC-0001": "todo", "ABC-0002": "todo", "ABC-0003": "todo"}
	for i, rank := range []int{1024, 1024, 2048} {
		code := fmt.Sprintf("ABC-%04d", i+1)
		write(t, cfg, ticketFile("todo", code), fmt.Sprintf("---\ntitle: T\nrank: %d\n---\n", rank))
	}
	before := rankLines(t, cfg, files)
	if _, err := Fix(cfg, func(string) (string, error) { return "", nil }); err != nil {
		t.Fatal(err)
	}
	after := rankLines(t, cfg, files)
	if after["ABC-0001"] != before["ABC-0001"] || after["ABC-0003"] != before["ABC-0003"] || !strings.Contains(after["ABC-0002"], "rank: 1536\n") {
		t.Errorf("after %v", after)
	}
	if left := orderProblems(t, cfg); len(left) != 0 {
		t.Errorf("left %+v", left)
	}
}

func TestFixOrderIsIdempotent(t *testing.T) {
	cfg := setup(t)
	write(t, cfg, ticketFile("todo", "ABC-0001"), "---\ntitle: A\norder: 2\nrank: 512\n---\n")
	write(t, cfg, ticketFile("todo", "ABC-0002"), "---\ntitle: B\norder: 1\nrank: 512\n---\n")
	if err := os.WriteFile(filepath.Join(cfg.StateDir(), "sequence"), []byte("2\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	files := map[string]string{"ABC-0001": "todo", "ABC-0002": "todo"}
	noRenumber := func(string) (string, error) { return "", nil }
	if first, err := Fix(cfg, noRenumber); err != nil || len(first) != 1 {
		t.Fatalf("first %+v %v", first, err)
	}
	before := rankLines(t, cfg, files)
	second, err := Fix(cfg, noRenumber)
	if err != nil || len(second) != 0 {
		t.Fatalf("second %+v %v", second, err)
	}
	if after := rankLines(t, cfg, files); !maps.Equal(before, after) {
		t.Errorf("before %v after %v", before, after)
	}
}

func TestFixOrderSkipsAFileThatDoesNotParse(t *testing.T) {
	cfg := setup(t)
	write(t, cfg, ticketFile("todo", "ABC-0001"), "---\ntitle: A\norder: 1\n---\n")
	broken := write(t, cfg, ticketFile("todo", "ABC-0002"), "no frontmatter\norder: 1\n")
	if _, err := Fix(cfg, func(string) (string, error) { return "", nil }); err != nil {
		t.Fatal(err)
	}
	if data, _ := os.ReadFile(broken); string(data) != "no frontmatter\norder: 1\n" {
		t.Errorf("broken:\n%s", data)
	}
	problems, _ := Scan(cfg)
	if got := kinds(problems); !slices.Equal(got, []string{"parse"}) {
		t.Errorf("kinds %v", got)
	}
}

func TestCountedUsesTheSingularForOne(t *testing.T) {
	for n, want := range map[int]string{1: "1 ticket", 2: "2 tickets", 0: "0 tickets"} {
		if got := counted(n, "ticket"); got != want {
			t.Errorf("counted(%d) = %q, want %q", n, got, want)
		}
	}
}

func TestSequenceIsCheckedAndRaisedPerKey(t *testing.T) {
	cfg := setup(t)
	cfg.Project.Keys = []string{"ABC", "DEV"}
	write(t, cfg, "docs/dev/todo/ABC-0002/ABC-0002-ticket-a.md", "---\ntitle: A\n---\n")
	write(t, cfg, "docs/dev/todo/ABC-0009/ABC-0009-ticket-b.md", "---\ntitle: B\n---\n")
	write(t, cfg, "docs/dev/todo/DEV-0012/DEV-0012-ticket-c.md", "---\ntitle: C\n---\n")
	write(t, cfg, ".diskette/sequence", "ABC 2\nDEV 3\n")

	found, err := Scan(cfg)
	if err != nil {
		t.Fatal(err)
	}
	var messages []string
	for _, p := range found {
		if p.Kind == "sequence" {
			messages = append(messages, p.Message)
		}
	}
	want := []string{".diskette/sequence has ABC at 2, below ABC-0009", ".diskette/sequence has DEV at 3, below DEV-0012"}
	if !slices.Equal(messages, want) {
		t.Fatalf("messages %q, want %q", messages, want)
	}

	fixed, err := Fix(cfg, func(string) (string, error) { return "", nil })
	if err != nil {
		t.Fatal(err)
	}
	messages = nil
	for _, p := range fixed {
		messages = append(messages, p.Message)
	}
	if !slices.Contains(messages, "raised ABC to 9") || !slices.Contains(messages, "raised DEV to 12") {
		t.Errorf("messages %q", messages)
	}
	if data, _ := os.ReadFile(filepath.Join(cfg.StateDir(), "sequence")); string(data) != "ABC 9\nDEV 12\n" {
		t.Errorf("sequence %q", data)
	}
	left, err := Scan(cfg)
	if err != nil {
		t.Fatal(err)
	}
	for _, p := range left {
		if p.Kind == "sequence" {
			t.Errorf("still reported: %+v", p)
		}
	}
}

const conflictedSequence = "<<<<<<< HEAD\n3\n=======\n4\n>>>>>>> other\n"

func sequenceMessages(t *testing.T, cfg *config.Config) []string {
	t.Helper()
	found, err := Scan(cfg)
	if err != nil {
		t.Fatal(err)
	}
	var messages []string
	for _, p := range found {
		if p.Kind == "sequence" {
			messages = append(messages, p.Message)
		}
	}
	return messages
}

func TestSequenceWithAConflictIsReportedAndRewritten(t *testing.T) {
	cfg, err := config.Init(t.TempDir(), "DEV", "")
	if err != nil {
		t.Fatal(err)
	}
	write(t, cfg, "docs/dev/todo/DEV-0003/DEV-0003-ticket-a.md", "---\ntitle: A\n---\n")
	write(t, cfg, ".diskette/sequence", conflictedSequence)

	if got, want := sequenceMessages(t, cfg), []string{".diskette/sequence is 0, below DEV-0003"}; !slices.Equal(got, want) {
		t.Fatalf("messages %q, want %q", got, want)
	}
	if _, err := Fix(cfg, func(string) (string, error) { return "", nil }); err != nil {
		t.Fatal(err)
	}
	if data, _ := os.ReadFile(filepath.Join(cfg.StateDir(), "sequence")); string(data) != "3\n" {
		t.Errorf("sequence %q", data)
	}
	if got := sequenceMessages(t, cfg); len(got) != 0 {
		t.Errorf("still reported: %q", got)
	}
}

func TestSequenceWithAConflictIsReportedForEveryKey(t *testing.T) {
	cfg := setup(t)
	cfg.Project.Keys = []string{"ABC", "DEV"}
	write(t, cfg, "docs/dev/todo/ABC-0002/ABC-0002-ticket-a.md", "---\ntitle: A\n---\n")
	write(t, cfg, "docs/dev/todo/DEV-0003/DEV-0003-ticket-b.md", "---\ntitle: B\n---\n")
	write(t, cfg, ".diskette/sequence", conflictedSequence)

	want := []string{".diskette/sequence has ABC at 0, below ABC-0002", ".diskette/sequence has DEV at 0, below DEV-0003"}
	if got := sequenceMessages(t, cfg); !slices.Equal(got, want) {
		t.Fatalf("messages %q, want %q", got, want)
	}
	if _, err := Fix(cfg, func(string) (string, error) { return "", nil }); err != nil {
		t.Fatal(err)
	}
	if data, _ := os.ReadFile(filepath.Join(cfg.StateDir(), "sequence")); string(data) != "ABC 2\nDEV 3\n" {
		t.Errorf("sequence %q", data)
	}
	if got := sequenceMessages(t, cfg); len(got) != 0 {
		t.Errorf("still reported: %q", got)
	}
}

// driverProblems returns the messages of the gitattributes and merge-driver problems a scan finds, by kind.
func driverProblems(t *testing.T, cfg *config.Config) map[string]string {
	t.Helper()
	problems, err := Scan(cfg)
	if err != nil {
		t.Fatal(err)
	}
	out := map[string]string{}
	for _, p := range problems {
		if p.Kind == "gitattributes" || p.Kind == "merge-driver" {
			out[p.Kind] = p.Message
		}
	}
	return out
}

func TestScanReportsTheMergeDriver(t *testing.T) {
	cfg := setup(t)
	if got := driverProblems(t, cfg); len(got) != 0 {
		t.Errorf("outside git: %v, want none", got)
	}
	if out, err := exec.Command("git", "-C", cfg.Dir, "init", "-q").CombinedOutput(); err != nil {
		t.Fatalf("git init: %v: %s", err, out)
	}
	got := driverProblems(t, cfg)
	if want := ".gitattributes has no merge driver line for .diskette/sequence"; got["gitattributes"] != want {
		t.Errorf("gitattributes = %q, want %q", got["gitattributes"], want)
	}
	if want := "this clone has no diskette-sequence merge driver; diskette doctor --fix adds it"; got["merge-driver"] != want {
		t.Errorf("merge-driver = %q, want %q", got["merge-driver"], want)
	}
}

func TestFixInstallsTheMergeDriver(t *testing.T) {
	cfg := setup(t)
	if out, err := exec.Command("git", "-C", cfg.Dir, "init", "-q").CombinedOutput(); err != nil {
		t.Fatalf("git init: %v: %s", err, out)
	}
	fixed, err := Fix(cfg, nil)
	if err != nil {
		t.Fatal(err)
	}
	// One install sets up both, so the rescan before the second kind finds nothing left to fix.
	if len(fixed) != 1 || fixed[0].Kind != "gitattributes" || fixed[0].Message != "set up the sequence merge driver" {
		t.Errorf("fixed = %+v, want one gitattributes repair", fixed)
	}
	if left := driverProblems(t, cfg); len(left) != 0 {
		t.Errorf("after the fix: %v, want none", left)
	}
}

func TestMergeDriverProblemNamesTheRealConfig(t *testing.T) {
	top, err := filepath.EvalSymlinks(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	if out, err := exec.Command("git", "-C", top, "init", "-q").CombinedOutput(); err != nil {
		t.Fatalf("git init: %v: %s", err, out)
	}
	sub := filepath.Join(top, "sub")
	if err := os.Mkdir(sub, 0o755); err != nil {
		t.Fatal(err)
	}
	cfg, err := config.Init(sub, "ABC", "")
	if err != nil {
		t.Fatal(err)
	}
	problems, err := Scan(cfg)
	if err != nil {
		t.Fatal(err)
	}
	for _, p := range problems {
		if p.Kind != "merge-driver" {
			continue
		}
		if len(p.Paths) != 1 {
			t.Fatalf("paths = %v, want one", p.Paths)
		}
		if _, err := os.Stat(filepath.Join(cfg.Dir, filepath.FromSlash(p.Paths[0]))); err != nil {
			t.Errorf("the problem names %q, which is no file: %v", p.Paths[0], err)
		}
		return
	}
	t.Fatalf("no merge-driver problem in %v", problems)
}

func TestOldIgnoreLinesAreReportedAndMoved(t *testing.T) {
	cfg := setup(t)
	write(t, cfg, "docs/dev/.gitignore", "**/progress/\n")
	gitignoreProblems := func() []api.Problem {
		t.Helper()
		found, err := Scan(cfg)
		if err != nil {
			t.Fatal(err)
		}
		var out []api.Problem
		for _, p := range found {
			if p.Kind == "gitignore" {
				out = append(out, p)
			}
		}
		return out
	}
	if got := gitignoreProblems(); len(got) != 0 {
		t.Fatalf("a tickets .gitignore with a line missing was reported: %v", got)
	}
	write(t, cfg, ".gitignore", "/docs/dev/**/progress/*\n")
	got := gitignoreProblems()
	want := ".gitignore has the old lines for local ticket folders; diskette doctor --fix moves them to docs/dev/.gitignore"
	if len(got) != 1 || got[0].Message != want || !slices.Equal(got[0].Paths, []string{".gitignore"}) {
		t.Fatalf("problems = %+v", got)
	}
	fixed, err := Fix(cfg, nil)
	if err != nil {
		t.Fatal(err)
	}
	if len(fixed) != 1 || fixed[0].Kind != "gitignore" || fixed[0].Message != "moved the local ticket folder lines to docs/dev/.gitignore" {
		t.Fatalf("fixed = %+v", fixed)
	}
	if got := gitignoreProblems(); len(got) != 0 {
		t.Errorf("a second scan found %v", got)
	}
}
