package cli

import (
	"bytes"
	"strings"
	"testing"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
)

func TestTableIsBorderlessAndAligned(t *testing.T) {
	var out bytes.Buffer
	err := writeTable(&out, &config.Config{}, []api.Ticket{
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
