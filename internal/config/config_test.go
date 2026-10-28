package config

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"github.com/lioneil/diskette/internal/fail"
)

func TestInitWritesTheProject(t *testing.T) {
	dir := t.TempDir()
	git := func(args ...string) {
		cmd := exec.Command("git", args...)
		cmd.Dir = dir
		if out, err := cmd.CombinedOutput(); err != nil {
			t.Fatalf("git %v: %v\n%s", args, err, out)
		}
	}
	git("init", "-q")
	git("config", "user.email", "Ada.Lovelace@example.com")
	git("config", "user.name", "Ada Lovelace")

	cfg, err := Init(dir, "ABC", "")
	if err != nil {
		t.Fatal(err)
	}
	for path, want := range map[string]string{".diskette/.gitignore": "local.yml\n", ".gitignore": "/docs/dev/**/ABC-[0-9][0-9][0-9][0-9]-progress-*.md\n/docs/dev/**/ABC-[0-9][0-9][0-9][0-9][0-9]-progress-*.md\n/docs/dev/**/ABC-[0-9][0-9][0-9][0-9][0-9][0-9]-progress-*.md\n"} {
		data, err := os.ReadFile(filepath.Join(dir, path))
		if err != nil || !strings.Contains(string(data), want) {
			t.Errorf("%s: %q %v", path, data, err)
		}
	}
	for _, path := range []string{".diskette/config.yml", ".diskette/sequence", ".diskette/.gitignore", "docs/dev/backlog/.gitkeep", "docs/dev/archived/.gitkeep"} {
		if _, err := os.Stat(filepath.Join(dir, path)); err != nil {
			t.Errorf("missing %s", path)
		}
	}
	if cfg.Project.Name != filepath.Base(dir) {
		t.Errorf("name %q", cfg.Project.Name)
	}
	if len(cfg.Team) != 1 || cfg.Team[0].Handle != "ada-lovelace" || cfg.Team[0].Name != "Ada Lovelace" {
		t.Errorf("team %+v", cfg.Team)
	}
	data, err := os.ReadFile(filepath.Join(dir, File))
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(data), "\nteam:\n") {
		t.Errorf("config.yml has no team key:\n%s", data)
	}

	sub := filepath.Join(dir, "docs", "dev")
	found, err := Find(sub)
	if err != nil {
		t.Fatal(err)
	}
	if found.Dir != dir || found.Project.Key != "ABC" || !found.IsResolved("done") || !found.IsHidden("archived") {
		t.Errorf("found %+v", found)
	}

	if _, err := Init(dir, "ABC", ""); fail.As(err).Kind != fail.Validation {
		t.Errorf("second init: %v", err)
	}
}

func TestValidateRejectsReservedColumns(t *testing.T) {
	cfg := &Config{Project: Project{Key: "ABC"}, Root: "docs/dev", Workflow: Workflow{Columns: []string{"backlog", "sprints", "archived"}}}
	var e *fail.Error
	if err := cfg.Validate(); !errors.As(err, &e) || e.Kind != fail.Validation {
		t.Errorf("got %v", err)
	}
}

func TestValidateRejectsUnsafeColumnsAndRoots(t *testing.T) {
	cases := map[string]func(*Config){
		"column ../x":      func(c *Config) { c.Workflow.Columns = []string{"backlog", "../x", "archived"} },
		"column Bad":       func(c *Config) { c.Workflow.Columns = []string{"backlog", "Bad", "archived"} },
		"root /abs":        func(c *Config) { c.Root = "/abs" },
		"root ../out":      func(c *Config) { c.Root = "../out" },
		"root a/../../out": func(c *Config) { c.Root = "a/../../out" },
	}
	for name, mutate := range cases {
		cfg := &Config{Project: Project{Key: "ABC"}, Root: "docs/dev", Workflow: Workflow{Columns: []string{"backlog", "archived"}}}
		mutate(cfg)
		if err := cfg.Validate(); err == nil || fail.As(err).Kind != fail.Validation {
			t.Errorf("%s: got %v", name, err)
		}
	}
	ok := &Config{Project: Project{Key: "ABC"}, Root: "docs/dev", Workflow: Workflow{Columns: []string{"backlog", "in-progress", "archived"}}}
	if err := ok.Validate(); err != nil {
		t.Errorf("valid config: %v", err)
	}
}

func TestFindOutsideAProject(t *testing.T) {
	if _, err := Find(t.TempDir()); err == nil || fail.As(err).Message != "not a diskette project (run diskette init)" {
		t.Errorf("got %v", err)
	}
}

func TestLocalSettingsRoundTripAndStayIgnored(t *testing.T) {
	cfg := &Config{Dir: t.TempDir()}
	if err := os.MkdirAll(cfg.StateDir(), 0o755); err != nil {
		t.Fatal(err)
	}
	if l, err := cfg.ReadLocal(); err != nil || l.Handle != "" {
		t.Fatalf("empty: %+v %v", l, err)
	}
	for range 2 {
		if err := cfg.WriteLocal(Local{Handle: "ada"}); err != nil {
			t.Fatal(err)
		}
	}
	if l, err := cfg.ReadLocal(); err != nil || l.Handle != "ada" {
		t.Fatalf("read back: %+v %v", l, err)
	}
	ignore, err := os.ReadFile(filepath.Join(cfg.StateDir(), ".gitignore"))
	if err != nil || string(ignore) != "local.yml\n" {
		t.Errorf(".diskette/.gitignore %q %v", ignore, err)
	}
}

func TestIgnoreKindAppendsTheLineOnce(t *testing.T) {
	cfg := &Config{Dir: t.TempDir(), Root: "docs/dev", Project: Project{Key: "ABC"}}
	path := filepath.Join(cfg.Dir, ".gitignore")
	if err := os.WriteFile(path, []byte("/dist"), 0o644); err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if err := cfg.IgnoreKind("progress"); err != nil {
			t.Fatal(err)
		}
	}
	data, _ := os.ReadFile(path)
	if string(data) != "/dist\n/docs/dev/**/ABC-[0-9][0-9][0-9][0-9]-progress-*.md\n/docs/dev/**/ABC-[0-9][0-9][0-9][0-9][0-9]-progress-*.md\n/docs/dev/**/ABC-[0-9][0-9][0-9][0-9][0-9][0-9]-progress-*.md\n" {
		t.Errorf("got %q", data)
	}
}

func TestAddMemberKeepsCommentsAndStyle(t *testing.T) {
	dir := t.TempDir()
	if err := os.MkdirAll(filepath.Join(dir, ".diskette"), 0o755); err != nil {
		t.Fatal(err)
	}
	original := "project: {key: ABC, name: demo}\nroot: docs/dev\nworkflow:\n  columns: [backlog, archived] # the lanes\ntypes: [task]\nteam:\n  - {handle: ada, name: Ada Lovelace}\n"
	if err := os.WriteFile(filepath.Join(dir, File), []byte(original), 0o644); err != nil {
		t.Fatal(err)
	}
	cfg, err := Load(dir)
	if err != nil {
		t.Fatal(err)
	}
	if err := cfg.AddMember(Member{Handle: "claude", Name: "Claude", Kind: "agent"}); err != nil {
		t.Fatal(err)
	}
	data, _ := os.ReadFile(filepath.Join(dir, File))
	for _, want := range []string{"# the lanes", "  - {handle: ada, name: Ada Lovelace}\n", "  - {handle: claude, name: Claude, kind: agent}\n"} {
		if !strings.Contains(string(data), want) {
			t.Errorf("missing %q in:\n%s", want, data)
		}
	}
	reloaded, err := Load(dir)
	if err != nil || !slices.Equal(reloaded.Handles(), []string{"ada", "claude"}) {
		t.Errorf("reloaded %v %v", reloaded, err)
	}
	if err := cfg.AddMember(Member{Handle: "ada", Name: "Ada"}); fail.As(err).Message != "ada is already on the team" {
		t.Errorf("duplicate: %v", err)
	}
	if err := cfg.AddMember(Member{Handle: "Bad Name", Name: "x"}); fail.As(err).Kind != fail.Validation {
		t.Errorf("bad handle: %v", err)
	}
}

func TestIgnoreKindWithTheProjectFolderAsRoot(t *testing.T) {
	cfg := &Config{Dir: t.TempDir(), Root: "./", Project: Project{Key: "ABC"}}
	if err := cfg.IgnoreKind("progress"); err != nil {
		t.Fatal(err)
	}
	data, _ := os.ReadFile(filepath.Join(cfg.Dir, ".gitignore"))
	if !strings.HasPrefix(string(data), "/**/ABC-[0-9][0-9][0-9][0-9]-progress-*.md\n") {
		t.Errorf("got %q", data)
	}
}

func TestAddMemberChecksTheFileNotTheLoadedTeam(t *testing.T) {
	dir := t.TempDir()
	if err := os.MkdirAll(filepath.Join(dir, ".diskette"), 0o755); err != nil {
		t.Fatal(err)
	}
	original := "project: {key: ABC, name: demo}\nroot: docs/dev\nworkflow:\n  columns: [backlog, archived]\ntypes: [task]\nteam:\n  - {handle: ada, name: Ada Lovelace}\n"
	if err := os.WriteFile(filepath.Join(dir, File), []byte(original), 0o644); err != nil {
		t.Fatal(err)
	}
	first, err := Load(dir)
	if err != nil {
		t.Fatal(err)
	}
	second, err := Load(dir)
	if err != nil {
		t.Fatal(err)
	}
	if err := first.AddMember(Member{Handle: "bob", Name: "Bob"}); err != nil {
		t.Fatal(err)
	}
	if err := second.AddMember(Member{Handle: "bob", Name: "Bob"}); fail.As(err).Message != "bob is already on the team" {
		t.Errorf("second add: %v", err)
	}
	if reloaded, err := Load(dir); err != nil || !slices.Equal(reloaded.Handles(), []string{"ada", "bob"}) {
		t.Errorf("reloaded %v %v", reloaded, err)
	}
}

func TestInitAtPutsTheTicketsUnderTheRoot(t *testing.T) {
	cfg, err := InitAt(t.TempDir(), "ABC", "", "notes/dev")
	if err != nil {
		t.Fatal(err)
	}
	loaded, err := Load(cfg.Dir)
	if err != nil || loaded.Root != "notes/dev" {
		t.Fatalf("loaded %+v %v", loaded, err)
	}
	if _, err := os.Stat(filepath.Join(cfg.Dir, "notes", "dev", "backlog", ".gitkeep")); err != nil {
		t.Error(err)
	}
}

func TestInitAtRefusesARootOutsideTheProjectBeforeWriting(t *testing.T) {
	dir := filepath.Join(t.TempDir(), "project")
	if err := os.Mkdir(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	_, err := InitAt(dir, "ABC", "", "../outside")
	var e *fail.Error
	if !errors.As(err, &e) || e.Kind != fail.Validation {
		t.Fatalf("err = %v, want a validation error", err)
	}
	for _, p := range []string{filepath.Join(dir, ".diskette"), filepath.Join(dir, "..", "outside")} {
		if _, err := os.Stat(p); !os.IsNotExist(err) {
			t.Errorf("%s exists after a refused init", p)
		}
	}
}
