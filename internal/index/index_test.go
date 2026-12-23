package index

import (
	"database/sql"
	"encoding/json"
	"os"
	"path/filepath"
	"runtime"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/lock"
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

func TestDuplicateCodeKeepsNewerFileAndWarns(t *testing.T) {
	cfg, ix := setup(t)
	older := write(t, cfg, "backlog", "ABC-0001", "title: Stale copy\n", "Body.")
	newer := write(t, cfg, "todo", "ABC-0001", "title: Fresh copy\n", "Body.")
	now := time.Now()
	if err := os.Chtimes(older, now.Add(-time.Hour), now.Add(-time.Hour)); err != nil {
		t.Fatal(err)
	}
	if err := os.Chtimes(newer, now, now); err != nil {
		t.Fatal(err)
	}

	ch, err := ix.Refresh()
	if err != nil {
		t.Fatal(err)
	}
	if len(ch.Warnings) != 1 || !strings.Contains(ch.Warnings[0], older) || !strings.Contains(ch.Warnings[0], newer) {
		t.Fatalf("warnings %v", ch.Warnings)
	}
	got, ok, err := ix.Get("ABC-0001")
	if err != nil || !ok || got.Title != "Fresh copy" || got.Column != "todo" {
		t.Fatalf("get: %+v %v %v", got, ok, err)
	}
}

func TestTicketWithoutFrontmatterIsSkipped(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "backlog", "ABC-0001", "title: Fine\n", "Body.")
	bad := filepath.Join(cfg.TicketsDir(), "backlog", "ABC-0002", "ABC-0002-ticket-x.md")
	if err := os.MkdirAll(filepath.Dir(bad), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(bad, []byte("just prose, no frontmatter\n"), 0o644); err != nil {
		t.Fatal(err)
	}

	ch, err := ix.Refresh()
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(ch.Added, []string{"ABC-0001"}) {
		t.Errorf("added %v", ch.Added)
	}
	if len(ch.Warnings) != 1 || !strings.Contains(ch.Warnings[0], bad) {
		t.Errorf("warnings %v", ch.Warnings)
	}
}

func corrupt(t *testing.T, cfg *config.Config) {
	t.Helper()
	path := filepath.Join(cfg.StateDir(), "state.sqlite")
	for _, suffix := range []string{"-wal", "-shm"} {
		os.Remove(path + suffix)
	}
	if err := os.WriteFile(path, []byte(strings.Repeat("this is not a database ", 400)), 0o644); err != nil {
		t.Fatal(err)
	}
}

func TestOpenRebuildsACorruptDatabase(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\n", "Body.")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	ix.Close()
	corrupt(t, cfg)

	again, err := Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer again.Close()
	ch, err := again.Refresh()
	if err != nil || !slices.Equal(ch.Added, []string{"ABC-0001"}) {
		t.Fatalf("refresh: %v %v", ch, err)
	}
}

func TestOpenKeepsADatabaseThatIsBusy(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\n", "Body.")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	// Another process holds the write lock, so a second Open cannot create or check the schema.
	tx, err := ix.db.Begin()
	if err != nil {
		t.Fatal(err)
	}
	defer tx.Rollback()
	if _, err := tx.Exec(`UPDATE meta SET value = value`); err != nil {
		t.Fatal(err)
	}
	was := lock.Timeout
	lock.Timeout = 200 * time.Millisecond
	t.Cleanup(func() { lock.Timeout = was })
	other, err := Open(cfg)
	if err == nil {
		other.Close()
		t.Fatal("Open succeeded while another connection held the write lock")
	}
	if _, statErr := os.Stat(filepath.Join(cfg.StateDir(), "state.sqlite")); statErr != nil {
		t.Fatalf("database was deleted: %v", statErr)
	}
	var version string
	if err := tx.QueryRow(`SELECT value FROM meta WHERE key = 'schema_version'`).Scan(&version); err != nil {
		t.Fatalf("database content was lost: %v", err)
	}
}

func TestRefreshHealsADatabaseThatTurnsCorrupt(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\n", "Body.")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	ix.Close()
	corrupt(t, cfg)
	// Reopen without the schema check, as if the file went bad after Open succeeded.
	db, err := sql.Open("sqlite", "file:"+filepath.ToSlash(filepath.Join(cfg.StateDir(), "state.sqlite")))
	if err != nil {
		t.Fatal(err)
	}
	healed := &Index{db: db, cfg: cfg}
	defer func() { healed.Close() }()

	ch, err := healed.Refresh()
	if err != nil || !slices.Equal(ch.Added, []string{"ABC-0001"}) {
		t.Fatalf("refresh: %v %v", ch, err)
	}
}

func TestRemovingTicketsClearsTheirSearchRows(t *testing.T) {
	cfg, ix := setup(t)
	gone := write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\n", "uniqueword")
	write(t, cfg, "backlog", "ABC-0002", "title: Fix the parser\n", "Body.")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	if err := os.RemoveAll(filepath.Dir(gone)); err != nil {
		t.Fatal(err)
	}
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	found, err := ix.List(Query{Text: "uniqueword"})
	if err != nil || len(found) != 0 {
		t.Fatalf("search after removal: %v %v", found, err)
	}
	var rows int
	if err := ix.db.QueryRow(`SELECT count(*) FROM tickets_fts`).Scan(&rows); err != nil || rows != 1 {
		t.Fatalf("fts rows %d %v", rows, err)
	}
}

func TestRefreshFindsTicketsInAProjectFolderWithGlobCharacters(t *testing.T) {
	dir := filepath.Join(t.TempDir(), "p[1]")
	if err := os.Mkdir(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	cfg, err := config.Init(dir, "ABC", "")
	if err != nil {
		t.Fatal(err)
	}
	ix, err := Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer ix.Close()
	write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\n", "Body.")
	ch, err := ix.Refresh()
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(ch.Added, []string{"ABC-0001"}) {
		t.Fatalf("added %v", ch.Added)
	}
}

func TestRefreshFollowsASymlinkedTicketFolder(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("symlinks need privileges on Windows")
	}
	cfg, ix := setup(t)
	target := t.TempDir()
	if err := os.WriteFile(filepath.Join(target, "ABC-0001-ticket-x.md"), []byte("---\ntitle: Cache the config\n---\n\nBody.\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	linked := filepath.Join(cfg.TicketsDir(), "todo", "ABC-0001")
	if err := os.MkdirAll(filepath.Dir(linked), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(target, linked); err != nil {
		t.Skipf("cannot create a symlink: %v", err)
	}
	ch, err := ix.Refresh()
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(ch.Added, []string{"ABC-0001"}) {
		t.Errorf("added %v", ch.Added)
	}
}

func TestALinkShowsOnBothTickets(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\nlinks: {blocks: [ABC-0002, ABC-0009], relates: [ABC-0003]}\n", "Body.")
	write(t, cfg, "backlog", "ABC-0002", "title: Fix the parser\n", "Body.")
	write(t, cfg, "backlog", "ABC-0003", "title: Docs\nlinks: {duplicates: [ABC-0002]}\n", "Body.")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	own, err := ix.Links("ABC-0001")
	if err != nil {
		t.Fatal(err)
	}
	wantOwn := []api.Link{{Kind: "blocks", Code: "ABC-0002", Title: "Fix the parser"}, {Kind: "blocks", Code: "ABC-0009"}, {Kind: "relates", Code: "ABC-0003", Title: "Docs"}}
	if !slices.Equal(own, wantOwn) {
		t.Errorf("ABC-0001 %+v", own)
	}
	in, err := ix.Links("ABC-0002")
	if err != nil {
		t.Fatal(err)
	}
	wantIn := []api.Link{{Kind: "blocked-by", Code: "ABC-0001", Title: "Cache the config"}, {Kind: "duplicated-by", Code: "ABC-0003", Title: "Docs"}}
	if !slices.Equal(in, wantIn) {
		t.Errorf("ABC-0002 %+v", in)
	}
	write(t, cfg, "backlog", "ABC-0001", "title: Cache the config\n", "Body.")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	if in, _ := ix.Links("ABC-0002"); len(in) != 1 || in[0].Kind != "duplicated-by" {
		t.Errorf("after the link was removed: %+v", in)
	}
}

func TestListFiltersBySprint(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "backlog", "ABC-0001", "title: A\nsprint: SPRINT-0001\n", "")
	write(t, cfg, "archived", "ABC-0002", "title: B\nsprint: SPRINT-0001\n", "")
	write(t, cfg, "backlog", "ABC-0003", "title: C\n", "")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	got, err := ix.List(Query{Sprints: []string{"SPRINT-0001"}, All: true})
	if err != nil {
		t.Fatal(err)
	}
	if len(got) != 2 || got[0].Code != "ABC-0001" || got[1].Code != "ABC-0002" || got[0].Sprint != "SPRINT-0001" {
		t.Errorf("%+v", got)
	}
}

func TestListFiltersByNoSprint(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "backlog", "ABC-0001", "title: A\nsprint: SPRINT-0001\n", "")
	write(t, cfg, "backlog", "ABC-0002", "title: B\n", "")
	write(t, cfg, "todo", "ABC-0003", "title: C\n", "")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	got, err := ix.List(Query{Sprints: []string{""}})
	if err != nil || len(got) != 2 || got[0].Code != "ABC-0002" || got[1].Code != "ABC-0003" {
		t.Errorf("%+v %v", got, err)
	}
}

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

func codes(list []api.Ticket) []string {
	out := make([]string, len(list))
	for i, t := range list {
		out[i] = t.Code
	}
	return out
}

func TestListReadsTheRank(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "todo", "ABC-0001", "title: A\nrank: 2048\n", "")
	write(t, cfg, "todo", "ABC-0002", "title: B\n", "")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	got, err := ix.List(Query{})
	if err != nil || len(got) != 2 {
		t.Fatalf("%+v %v", got, err)
	}
	if got[0].Rank == nil || *got[0].Rank != 2048 || got[1].Rank != nil {
		t.Errorf("ranks %v %v", got[0].Rank, got[1].Rank)
	}
}

func writeRanked(t *testing.T, cfg *config.Config, sprint string) {
	t.Helper()
	extra := ""
	if sprint != "" {
		extra = "sprint: " + sprint + "\n"
	}
	write(t, cfg, "todo", "ABC-0001", "title: A\n"+extra, "")
	write(t, cfg, "in-progress", "ABC-0002", "title: B\nrank: 2048\n"+extra, "")
	write(t, cfg, "todo", "ABC-0003", "title: C\nrank: 1024\n"+extra, "")
	write(t, cfg, "todo", "ABC-0004", "title: D\nrank: 2048\n"+extra, "")
	write(t, cfg, "backlog", "ABC-0005", "title: E\n"+extra, "")
	write(t, cfg, "done", "ABC-0010", "title: F\nrank: 1024\n"+extra, "")
}

func TestEveryQueryListsInRankOrder(t *testing.T) {
	cfg, ix := setup(t)
	writeRanked(t, cfg, "SPRINT-0001")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	for name, c := range map[string]struct {
		q    Query
		want []string
	}{
		"all":      {Query{All: true}, []string{"ABC-0003", "ABC-0010", "ABC-0002", "ABC-0004", "ABC-0001", "ABC-0005"}},
		"a sprint": {Query{Sprints: []string{"SPRINT-0001"}}, []string{"ABC-0003", "ABC-0010", "ABC-0002", "ABC-0004", "ABC-0001", "ABC-0005"}},
		"a column": {Query{Columns: []string{"todo"}}, []string{"ABC-0003", "ABC-0004", "ABC-0001"}},
	} {
		got, err := ix.List(c.q)
		if err != nil {
			t.Fatal(err)
		}
		if !slices.Equal(codes(got), c.want) {
			t.Errorf("%s listed %v, want %v", name, codes(got), c.want)
		}
	}
}

func TestListReadsNoOrderField(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "todo", "ABC-0001", "title: A\norder: 3\nrank: 1024\n", "")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	got, err := ix.List(Query{})
	if err != nil || len(got) != 1 {
		t.Fatalf("%+v %v", got, err)
	}
	if got[0].Rank == nil || *got[0].Rank != 1024 {
		t.Errorf("rank %v", got[0].Rank)
	}
	data, err := json.Marshal(got[0])
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(data), `"order"`) {
		t.Errorf("ticket JSON has an order key: %s", data)
	}
}

func TestAnEarlierSchemaIsRebuilt(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "todo", "ABC-0001", "title: A\nrank: 1024\n", "")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	if _, err := ix.db.Exec(`UPDATE meta SET value = '6' WHERE key = 'schema_version'`); err != nil {
		t.Fatal(err)
	}
	ix.Close()
	again, err := Open(cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer again.Close()
	if _, err := again.Refresh(); err != nil {
		t.Fatal(err)
	}
	got, err := again.List(Query{})
	if err != nil || len(got) != 1 || got[0].Rank == nil || *got[0].Rank != 1024 {
		t.Errorf("%+v %v", got, err)
	}
}
