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

func TestParseQueryReadsAnOldPriorityNameAsTheNewOne(t *testing.T) {
	q, err := ParseQuery([]string{"priority=Highest", "priority=Low", "priority=Lowest"}, false)
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(q.Priorities, []string{"Critical", "Low", "Trivial"}) {
		t.Errorf("got %v", q.Priorities)
	}
}
