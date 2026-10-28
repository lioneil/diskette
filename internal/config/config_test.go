package config

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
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
