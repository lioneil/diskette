package health

import (
	"fmt"
	"os"
	"path/filepath"
	"slices"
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
		{Kind: "priority", Code: "ABC-0002", Paths: []string{"docs/dev/backlog/ABC-0002/ABC-0002-ticket-split.md"}, Message: "Highest is now Critical"},
		{Kind: "order", Paths: []string{"docs/dev/backlog/ABC-0002/ABC-0002-ticket-split.md"}, Message: "1 tickets hold order:, which is retired; run diskette doctor --fix"},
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
	if len(got) != 1 || got[0].Message != "1 tickets hold order:, which is retired; run diskette doctor --fix" || got[0].Code != "" {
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
