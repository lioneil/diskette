package fail

import (
	"errors"
	"testing"
)

func TestExitCodes(t *testing.T) {
	cases := map[Kind]int{Validation: 2, NotFound: 2, Conflict: 3, LockBusy: 4, Stale: 1, Internal: 1}
	for kind, want := range cases {
		if got := ExitCode(New(kind, "x", "")); got != want {
			t.Errorf("%s: got %d, want %d", kind, got, want)
		}
	}
	if got := ExitCode(errors.New("disk full")); got != 1 {
		t.Errorf("plain error: got %d, want 1", got)
	}
}

func TestSuggestNearest(t *testing.T) {
	options := []string{"Highest", "High", "Medium", "Low", "Lowest"}
	if got := Suggest("Hihg", options); got != "did you mean High?" {
		t.Errorf("got %q", got)
	}
	if got := Suggest("medium", options); got != "did you mean Medium?" {
		t.Errorf("got %q", got)
	}
	if got := Suggest("Catastrophic", options); got != "" {
		t.Errorf("got %q, want no suggestion", got)
	}
}
