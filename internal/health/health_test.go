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
