package cli

import (
	"bytes"
	"slices"
	"strings"
	"testing"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
)

func TestTableIsBorderlessAndAligned(t *testing.T) {
	var out bytes.Buffer
	err := writeTable(&out, []api.Ticket{
		{Code: "ABC-0001", Priority: "High", Column: "backlog", Assignee: "ada", Title: "Cache the config"},
		{Code: "ABC-0002", Column: "todo", Title: "Ship it"},
	})
	if err != nil {
		t.Fatal(err)
	}
	want := "ID        P  STATUS   ASSIGNEE  TITLE\n" +
		"ABC-0001  2  backlog  ada       Cache the config\n" +
		"ABC-0002  3  todo" + strings.Repeat(" ", 15) + "Ship it\n"
	if out.String() != want {
		t.Errorf("got:\n%q\nwant:\n%q", out.String(), want)
	}
}

func TestParseQuery(t *testing.T) {
	q, err := parseQuery([]string{"status=todo", "label=perf", "label=parser", "cache", "config"}, false)
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(q.Columns, []string{"todo"}) || !slices.Equal(q.Labels, []string{"perf", "parser"}) || q.Text != "cache config" {
		t.Errorf("got %+v", q)
	}
	if _, err := parseQuery([]string{"staus=todo"}, false); fail.As(err).Hint != "did you mean status?" {
		t.Errorf("unknown key: %v", err)
	}
}
