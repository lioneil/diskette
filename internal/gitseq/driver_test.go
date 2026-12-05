package gitseq

import (
	"os"
	"path/filepath"
	"testing"
)

// sequenceFiles writes ours and theirs into a temporary directory and returns their paths.
func sequenceFiles(t *testing.T, ours, theirs string) (string, string) {
	t.Helper()
	dir := t.TempDir()
	oursPath := filepath.Join(dir, "ours")
	theirsPath := filepath.Join(dir, "theirs")
	if err := os.WriteFile(oursPath, []byte(ours), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(theirsPath, []byte(theirs), 0o644); err != nil {
		t.Fatal(err)
	}
	return oursPath, theirsPath
}

// readFile returns the text of path.
func readFile(t *testing.T, path string) string {
	t.Helper()
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	return string(data)
}

func TestMergeSequenceTakesTheLarger(t *testing.T) {
	ours, theirs := sequenceFiles(t, "214\n", "ABC 210\nXYZ 4\n")
	if err := MergeSequence(ours, theirs, "ABC", []string{"ABC", "XYZ"}); err != nil {
		t.Fatalf("MergeSequence: %v", err)
	}
	if got, want := readFile(t, ours), "ABC 214\nXYZ 4\n"; got != want {
		t.Errorf("merged file = %q, want %q", got, want)
	}
}

func TestMergeSequenceBothBare(t *testing.T) {
	ours, theirs := sequenceFiles(t, "215\n", "216\n")
	if err := MergeSequence(ours, theirs, "ABC", []string{"ABC"}); err != nil {
		t.Fatalf("MergeSequence: %v", err)
	}
	if got, want := readFile(t, ours), "216\n"; got != want {
		t.Errorf("merged file = %q, want %q", got, want)
	}
}

func TestMergeSequenceUnreadable(t *testing.T) {
	ours, theirs := sequenceFiles(t, "214\n", "nope")
	if err := MergeSequence(ours, theirs, "ABC", []string{"ABC"}); err == nil {
		t.Fatal("MergeSequence returned nil for an unreadable theirs, want an error")
	}
	if got, want := readFile(t, ours), "214\n"; got != want {
		t.Errorf("ours = %q after a failed merge, want it untouched as %q", got, want)
	}
}
