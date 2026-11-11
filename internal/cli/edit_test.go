package cli

import (
	"strings"
	"testing"
)

func TestMoveIndexPlacesATicketInItsColumn(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatal("init failed")
	}
	for _, title := range []string{"A", "B", "C"} {
		if code, _, _ := run(t, "new", title, "--column", "todo"); code != 0 {
			t.Fatal("new failed")
		}
	}
	if code, _, stderr := run(t, "move", "ABC-0003", "todo", "--index", "0"); code != 0 {
		t.Fatalf("move: %d %s", code, stderr)
	}
	_, stdout, _ := run(t, "list", "column=todo")
	if lines := strings.Split(stdout, "\n"); len(lines) < 2 || !strings.HasPrefix(lines[1], "ABC-0003") {
		t.Errorf("list printed\n%s", stdout)
	}
	_, help, _ := run(t, "move", "--help")
	if !strings.Contains(help, "0-based place among the column's tickets") {
		t.Errorf("help\n%s", help)
	}
}

func TestListFollowsRankForEveryQuery(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatal("init failed")
	}
	for _, title := range []string{"A", "B", "C"} {
		if code, _, _ := run(t, "new", title, "--column", "todo"); code != 0 {
			t.Fatal("new failed")
		}
	}
	if code, _, stderr := run(t, "move", "ABC-0003", "todo", "--index", "0"); code != 0 {
		t.Fatalf("move: %d %s", code, stderr)
	}
	_, stdout, _ := run(t, "list")
	if first, last := strings.Index(stdout, "ABC-0003"), strings.Index(stdout, "ABC-0001"); first < 0 || last < 0 || first > last {
		t.Errorf("list printed\n%s", stdout)
	}
}

func TestEditPositionPlacesATicket(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatal("init failed")
	}
	for _, title := range []string{"A", "B", "C"} {
		if code, _, _ := run(t, "new", title); code != 0 {
			t.Fatal("new failed")
		}
	}
	if code, _, stderr := run(t, "edit", "ABC-0003", "--position", "0"); code != 0 {
		t.Fatalf("edit: %d %s", code, stderr)
	}
	_, stdout, _ := run(t, "list", "sprint=none")
	if lines := strings.Split(stdout, "\n"); len(lines) < 2 || !strings.HasPrefix(lines[1], "ABC-0003") {
		t.Errorf("list printed\n%s", stdout)
	}
	code, stdout, _ := run(t, "edit", "ABC-0003", "--position=-1", "--json")
	if code != 2 || !strings.Contains(stdout, `{"error":{"code":"validation","message":"position must be zero or more"}}`) {
		t.Errorf("negative: %d %s", code, stdout)
	}
	_, help, _ := run(t, "edit", "--help")
	if !strings.Contains(help, "0-based place in the ticket's sprint, or in the backlog when it has no sprint") {
		t.Errorf("help\n%s", help)
	}
}

func TestEditPointsSetsAndClears(t *testing.T) {
	t.Chdir(t.TempDir())
	if code, _, _ := run(t, "init", "--key", "ABC"); code != 0 {
		t.Fatal("init failed")
	}
	if code, _, _ := run(t, "new", "A", "--points", "3"); code != 0 {
		t.Fatal("new failed")
	}
	shown := func() string {
		_, stdout, _ := run(t, "show", "ABC-0001", "--json")
		return stdout
	}
	if code, _, stderr := run(t, "edit", "ABC-0001", "--points", "8"); code != 0 || !strings.Contains(shown(), `"points":8`) {
		t.Errorf("set: %d %s\n%s", code, stderr, shown())
	}
	if code, _, stderr := run(t, "edit", "ABC-0001", "--points", ""); code != 0 || strings.Contains(shown(), `"points"`) {
		t.Errorf("clear: %d %s\n%s", code, stderr, shown())
	}
	if code, _, stderr := run(t, "edit", "ABC-0001", "--points", ""); code != 0 || strings.Contains(shown(), `"points"`) {
		t.Errorf("clear again: %d %s\n%s", code, stderr, shown())
	}
	if code, _, stderr := run(t, "edit", "ABC-0001", "--points", "0"); code != 0 || !strings.Contains(shown(), `"points":0`) {
		t.Errorf("zero: %d %s\n%s", code, stderr, shown())
	}
	code, stdout, _ := run(t, "edit", "ABC-0001", "--points=-1", "--json")
	if code != 2 || !strings.Contains(stdout, "points must be zero or more") {
		t.Errorf("negative: %d %s", code, stdout)
	}
	code, stdout, _ = run(t, "edit", "ABC-0001", "--points", "abc", "--json")
	if code != 2 || !strings.Contains(stdout, "points must be a whole number") {
		t.Errorf("text: %d %s", code, stdout)
	}
}
