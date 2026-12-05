package gitseq

import (
	"os"
	"path/filepath"
	"strings"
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

// newRepo makes an empty git repository in a temporary directory and returns its path.
func newRepo(t *testing.T) string {
	t.Helper()
	dir := t.TempDir()
	gitIn(t, dir, "", "init", "-q", "-b", "main")
	return dir
}

func TestInstallDriverIsIdempotent(t *testing.T) {
	identity(t)
	dir := newRepo(t)
	for range 2 {
		if err := InstallDriver(dir); err != nil {
			t.Fatalf("InstallDriver: %v", err)
		}
	}
	if got, want := readFile(t, filepath.Join(dir, ".gitattributes")), Attribute+"\n"; got != want {
		t.Errorf(".gitattributes = %q, want %q", got, want)
	}
	got := strings.TrimSpace(gitIn(t, dir, "", "config", "--local", "--get", "merge.diskette-sequence.driver"))
	if want := "diskette sequence %O %A %B %P"; got != want {
		t.Errorf("driver = %q, want %q", got, want)
	}
}

func TestInstallDriverKeepsExistingAttributes(t *testing.T) {
	dir := newRepo(t)
	path := filepath.Join(dir, ".gitattributes")
	if err := os.WriteFile(path, []byte("*.png binary"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := InstallDriver(dir); err != nil {
		t.Fatalf("InstallDriver: %v", err)
	}
	if got, want := readFile(t, path), "*.png binary\n"+Attribute+"\n"; got != want {
		t.Errorf(".gitattributes = %q, want %q", got, want)
	}
}

func TestInstallDriverOutsideGit(t *testing.T) {
	dir := t.TempDir()
	if err := InstallDriver(dir); err != nil {
		t.Fatalf("InstallDriver: %v", err)
	}
	if _, err := os.Stat(filepath.Join(dir, ".gitattributes")); err == nil {
		t.Error("InstallDriver wrote .gitattributes outside a git repository")
	}
}

func TestDriverProblems(t *testing.T) {
	check := func(dir string, wantAttributes, wantEntry bool) {
		t.Helper()
		attributes, entry, err := DriverProblems(dir)
		if err != nil {
			t.Fatalf("DriverProblems: %v", err)
		}
		if attributes != wantAttributes || entry != wantEntry {
			t.Errorf("DriverProblems = %v, %v, want %v, %v", attributes, entry, wantAttributes, wantEntry)
		}
	}
	dir := newRepo(t)
	check(dir, true, true)
	if err := InstallDriver(dir); err != nil {
		t.Fatal(err)
	}
	check(dir, false, false)
	if err := os.Remove(filepath.Join(dir, ".gitattributes")); err != nil {
		t.Fatal(err)
	}
	check(dir, true, false)
	check(t.TempDir(), false, false)
}

func TestAttributeInAnotherFileCounts(t *testing.T) {
	dir := newRepo(t)
	info := filepath.Join(dir, ".git", "info", "attributes")
	if err := os.MkdirAll(filepath.Dir(info), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(info, []byte(Attribute+"\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if attributes, _, err := DriverProblems(dir); err != nil || attributes {
		t.Errorf("DriverProblems attributes = %v, %v, want false for an attribute in .git/info/attributes", attributes, err)
	}
	if err := InstallDriver(dir); err != nil {
		t.Fatalf("InstallDriver: %v", err)
	}
	if _, err := os.Stat(filepath.Join(dir, ".gitattributes")); err == nil {
		t.Error("InstallDriver wrote .gitattributes although git already sends the file to the driver")
	}
}

func TestConfigPath(t *testing.T) {
	dir := newRepo(t)
	if got, err := ConfigPath(dir); err != nil || got != filepath.Join(".git", "config") {
		t.Errorf("at the top level: %q, %v, want .git/config", got, err)
	}
	sub := filepath.Join(dir, "sub")
	if err := os.Mkdir(sub, 0o755); err != nil {
		t.Fatal(err)
	}
	got, err := ConfigPath(sub)
	if err != nil || !filepath.IsAbs(got) || filepath.Base(got) != "config" {
		t.Errorf("in a subfolder: %q, %v, want the absolute path of the config", got, err)
	}
	if _, err := os.Stat(got); err != nil {
		t.Errorf("in a subfolder: %v", err)
	}
}
