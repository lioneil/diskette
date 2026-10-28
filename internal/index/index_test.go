package index

import (
	"os"
	"path/filepath"
	"slices"
	"testing"

	"github.com/lioneil/diskette/internal/config"
)

func setup(t *testing.T) (*config.Config, *Index) {
	t.Helper()
	cfg, err := config.Init(t.TempDir(), "ABC", "")
	if err != nil {
		t.Fatal(err)
	}
	ix, err := Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { ix.Close() })
	return cfg, ix
}

func write(t *testing.T, cfg *config.Config, column, code, front, body string) string {
	t.Helper()
	path := filepath.Join(cfg.TicketsDir(), column, code, code+"-ticket-x.md")
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte("---\n"+front+"---\n\n"+body+"\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	return path
}

func TestRefreshReportsEachKindOfChange(t *testing.T) {
	cfg, ix := setup(t)
	first := write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\n", "Body.")
	write(t, cfg, "backlog", "ABC-0002", "title: Fix the parser\n", "Body.")

	ch, err := ix.Refresh()
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(ch.Added, []string{"ABC-0001", "ABC-0002"}) {
		t.Fatalf("added %v", ch.Added)
	}

	write(t, cfg, "backlog", "ABC-0001", "title: Cache the resolved config\n", "Edited in an editor.")
	if err := os.Rename(filepath.Join(cfg.TicketsDir(), "backlog", "ABC-0002"), filepath.Join(cfg.TicketsDir(), "done", "ABC-0002")); err != nil {
		t.Fatal(err)
	}
	ch, err = ix.Refresh()
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(ch.Updated, []string{"ABC-0001"}) || !slices.Equal(ch.Moved, []string{"ABC-0002"}) {
		t.Fatalf("updated %v moved %v", ch.Updated, ch.Moved)
	}
	got, ok, err := ix.Get("ABC-0001")
	if err != nil || !ok || got.Title != "Cache the resolved config" {
		t.Fatalf("get: %+v %v %v", got, ok, err)
	}

	if err := os.RemoveAll(filepath.Dir(first)); err != nil {
		t.Fatal(err)
	}
	ch, err = ix.Refresh()
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(ch.Removed, []string{"ABC-0001"}) {
		t.Fatalf("removed %v", ch.Removed)
	}
}

func TestListFiltersSearchesAndHidesArchived(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\ntype: feature\npriority: High\nassignee: ada\nlabels: [perf]\n", "Read it once per request.")
	write(t, cfg, "todo", "ABC-0002", "title: Fix the parser\ntype: bug\nlabels: [parser]\n", "Titles with colons break.")
	write(t, cfg, "archived", "ABC-0003", "title: Old idea\ntype: feature\n", "Parked.")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	codes := func(q Query) []string {
		t.Helper()
		tickets, err := ix.List(q)
		if err != nil {
			t.Fatal(err)
		}
		var out []string
		for _, ticket := range tickets {
			out = append(out, ticket.Code)
		}
		return out
	}
	cases := []struct {
		name string
		q    Query
		want []string
	}{
		{"default hides archived", Query{}, []string{"ABC-0001", "ABC-0002"}},
		{"all", Query{All: true}, []string{"ABC-0001", "ABC-0002", "ABC-0003"}},
		{"naming a hidden column shows it", Query{Columns: []string{"archived"}}, []string{"ABC-0003"}},
		{"type", Query{Types: []string{"bug"}}, []string{"ABC-0002"}},
		{"labels OR", Query{Labels: []string{"perf", "parser"}}, []string{"ABC-0001", "ABC-0002"}},
		{"keys AND", Query{Assignees: []string{"ada"}, Priorities: []string{"High"}}, []string{"ABC-0001"}},
		{"free text prefix", Query{Text: "colo"}, []string{"ABC-0002"}},
	}
	for _, c := range cases {
		if got := codes(c.q); !slices.Equal(got, c.want) {
			t.Errorf("%s: got %v, want %v", c.name, got, c.want)
		}
	}
}

func TestSchemaMismatchRebuilds(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\n", "Body.")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	if _, err := ix.db.Exec(`UPDATE meta SET value = '0' WHERE key = 'schema_version'`); err != nil {
		t.Fatal(err)
	}
	ix.Close()

	again, err := Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer again.Close()
	ch, err := again.Refresh()
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(ch.Added, []string{"ABC-0001"}) {
		t.Errorf("rebuilt index added %v", ch.Added)
	}
}
