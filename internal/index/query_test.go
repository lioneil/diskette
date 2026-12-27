package index

import (
	"slices"
	"testing"

	"github.com/lioneil/diskette/internal/fail"
)

func TestParseQuery(t *testing.T) {
	q, err := ParseQuery([]string{"status=todo", "label=perf", "label=parser", "cache", "config"}, false)
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(q.Columns, []string{"todo"}) || !slices.Equal(q.Labels, []string{"perf", "parser"}) || q.Text != "cache config" {
		t.Errorf("got %+v", q)
	}
	if _, err := ParseQuery([]string{"staus=todo"}, false); fail.As(err).Hint != "did you mean status?" {
		t.Errorf("unknown key: %v", err)
	}
}

func TestParseQueryReadsSprintNoneAsTheEmptySprint(t *testing.T) {
	for _, c := range []struct {
		argv []string
		want []string
	}{
		{[]string{"sprint=none"}, []string{""}},
		{[]string{"sprint=none", "sprint=SPRINT-0002"}, []string{"", "SPRINT-0002"}},
		{[]string{"sprint=SPRINT-0002"}, []string{"SPRINT-0002"}},
		{[]string{"sprint=current"}, []string{"current"}},
	} {
		q, err := ParseQuery(c.argv, false)
		if err != nil || !slices.Equal(q.Sprints, c.want) {
			t.Errorf("%v: got %q, %v", c.argv, q.Sprints, err)
		}
	}
}

func TestParseQueryReadsAnOldPriorityNameAsTheNewOne(t *testing.T) {
	q, err := ParseQuery([]string{"priority=Highest", "priority=Low", "priority=Lowest"}, false)
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(q.Priorities, []string{"Critical", "Low", "Trivial"}) {
		t.Errorf("got %v", q.Priorities)
	}
}

func TestParseQueryReadsDue(t *testing.T) {
	q, err := ParseQuery([]string{"due=overdue", "due=none", "due=2026-12-24"}, false)
	if err != nil || !slices.Equal(q.Dues, []string{DueOverdue, "", "2026-12-24"}) {
		t.Errorf("got %q, %v", q.Dues, err)
	}
	for _, value := range []string{"late", "", "2026-1-5", "2026-02-30"} {
		if _, err := ParseQuery([]string{"due=" + value}, false); err == nil || fail.As(err).Kind != fail.Validation {
			t.Errorf("due=%s: %v", value, err)
		}
	}
}

func TestListOverdue(t *testing.T) {
	cfg, ix := setup(t)
	write(t, cfg, "todo", "ABC-0001", "title: Past\ndue: 2026-12-26\n", "Body.")
	write(t, cfg, "todo", "ABC-0002", "title: Today\ndue: 2026-12-27\n", "Body.")
	write(t, cfg, "done", "ABC-0003", "title: Moved to done by hand\ndue: 2026-12-26\n", "Body.")
	write(t, cfg, "todo", "ABC-0004", "title: Resolved\ndue: 2026-12-26\nresolved: 2026-12-26T10:00:00Z\n", "Body.")
	write(t, cfg, "todo", "ABC-0005", "title: No such day\ndue: 2026-02-30\n", "Body.")
	write(t, cfg, "todo", "ABC-0006", "title: Words\ndue: 1 Jan\n", "Body.")
	write(t, cfg, "todo", "ABC-0007", "title: No date\n", "Body.")
	if _, err := ix.Refresh(); err != nil {
		t.Fatal(err)
	}
	list, err := ix.List(Query{Dues: []string{DueOverdue}, Today: "2026-12-27"})
	if err != nil {
		t.Fatal(err)
	}
	var codes []string
	for _, ticket := range list {
		codes = append(codes, ticket.Code)
	}
	if !slices.Equal(codes, []string{"ABC-0001"}) {
		t.Errorf("got %v", codes)
	}
}
