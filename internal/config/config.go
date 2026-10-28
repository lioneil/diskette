// Package config loads and creates a project's .diskette/config.yml.
package config

import (
	"bytes"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"slices"
	"strings"

	"go.yaml.in/yaml/v3"

	"github.com/lioneil/diskette/internal/fail"
)

// File is the config path relative to the project folder.
const File = ".diskette/config.yml"

type Project struct {
	Key  string `yaml:"key"`
	Name string `yaml:"name"`
}

type Workflow struct {
	Columns  []string `yaml:"columns"`
	Resolved []string `yaml:"resolved"`
	Hidden   []string `yaml:"hidden"`
}

type Member struct {
	Handle string `yaml:"handle"`
	Name   string `yaml:"name"`
	Email  string `yaml:"email,omitempty"`
	Kind   string `yaml:"kind,omitempty"`
}

type Config struct {
	Project    Project  `yaml:"project"`
	Root       string   `yaml:"root"`
	Workflow   Workflow `yaml:"workflow"`
	Types      []string `yaml:"types"`
	LocalKinds []string `yaml:"local_kinds"`
	Roster     []Member `yaml:"roster"`

	// Dir is the project folder, the one holding .diskette/.
	Dir string `yaml:"-"`
}

var (
	keyPattern    = regexp.MustCompile(`^[A-Z][A-Z0-9]{1,9}$`)
	handlePattern = regexp.MustCompile(`^[a-z0-9][a-z0-9-]*$`)
	columnPattern = regexp.MustCompile(`^[a-z0-9][a-z0-9-]*$`)
	nonHandle     = regexp.MustCompile(`[^a-z0-9-]+`)
	reserved      = []string{"sprints", "releases"}
)

func (c *Config) StateDir() string            { return filepath.Join(c.Dir, ".diskette") }
func (c *Config) TicketsDir() string          { return filepath.Join(c.Dir, filepath.FromSlash(c.Root)) }
func (c *Config) HasColumn(name string) bool  { return slices.Contains(c.Workflow.Columns, name) }
func (c *Config) IsResolved(name string) bool { return slices.Contains(c.Workflow.Resolved, name) }
func (c *Config) IsHidden(name string) bool   { return slices.Contains(c.Workflow.Hidden, name) }
func (c *Config) HasType(name string) bool    { return slices.Contains(c.Types, name) }

func (c *Config) Handles() []string {
	handles := make([]string, len(c.Roster))
	for i, m := range c.Roster {
		handles[i] = m.Handle
	}
	return handles
}

// ColumnIndex is the column's position in the workflow, or the number of columns when it is not one.
func (c *Config) ColumnIndex(name string) int {
	if i := slices.Index(c.Workflow.Columns, name); i >= 0 {
		return i
	}
	return len(c.Workflow.Columns)
}

// Find loads the config of the project that contains dir, walking up to the filesystem root.
func Find(dir string) (*Config, error) {
	dir, err := filepath.Abs(dir)
	if err != nil {
		return nil, err
	}
	for {
		if _, err := os.Stat(filepath.Join(dir, File)); err == nil {
			return Load(dir)
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			return nil, fail.New(fail.Internal, "not a diskette project (run diskette init)", "")
		}
		dir = parent
	}
}

// Load reads and validates the config of the project in dir.
func Load(dir string) (*Config, error) {
	data, err := os.ReadFile(filepath.Join(dir, File))
	if err != nil {
		return nil, err
	}
	var c Config
	if err := yaml.Unmarshal(data, &c); err != nil {
		return nil, fail.New(fail.Validation, "config.yml: "+err.Error(), "")
	}
	c.Dir = dir
	return &c, c.Validate()
}

func (c *Config) Validate() error {
	bad := func(field, message string) error {
		return fail.New(fail.Validation, fmt.Sprintf("config.yml %s: %s", field, message), "")
	}
	if !keyPattern.MatchString(c.Project.Key) {
		return bad("project.key", "must be 2 to 10 capital letters or digits, starting with a letter")
	}
	if c.Root == "" {
		return bad("root", "is empty")
	}
	if strings.HasPrefix(c.Root, "/") || strings.HasPrefix(c.Root, `\`) || filepath.IsAbs(c.Root) || filepath.VolumeName(c.Root) != "" {
		return bad("root", "must be relative to the project folder")
	}
	if slices.Contains(strings.FieldsFunc(c.Root, func(r rune) bool { return r == '/' || r == '\\' }), "..") {
		return bad("root", "must stay inside the project folder, so it cannot contain ..")
	}
	if len(c.Workflow.Columns) == 0 {
		return bad("workflow.columns", "is empty")
	}
	for _, column := range c.Workflow.Columns {
		if !columnPattern.MatchString(column) {
			return bad("workflow.columns", column+" is not a valid column name")
		}
		if slices.Contains(reserved, column) {
			return bad("workflow.columns", column+" is a reserved name")
		}
	}
	for _, column := range append(slices.Clone(c.Workflow.Resolved), c.Workflow.Hidden...) {
		if !c.HasColumn(column) {
			return bad("workflow", column+" is not a column")
		}
	}
	if !c.HasColumn("archived") {
		return bad("workflow.columns", "must include archived")
	}
	seen := map[string]bool{}
	for _, m := range c.Roster {
		if !handlePattern.MatchString(m.Handle) {
			return bad("roster", m.Handle+" is not a valid handle")
		}
		if seen[m.Handle] {
			return bad("roster", m.Handle+" appears twice")
		}
		seen[m.Handle] = true
	}
	return nil
}

// Init makes dir a project: the config, the code sequence, the state .gitignore and one folder per column.
func Init(dir, key, name string) (*Config, error) {
	if !keyPattern.MatchString(key) {
		return nil, fail.New(fail.Validation, fmt.Sprintf("invalid key %q", key), "use 2 to 10 capital letters or digits, starting with a letter, such as DEV")
	}
	if _, err := os.Stat(filepath.Join(dir, File)); err == nil {
		return nil, fail.New(fail.Validation, "this folder is already a diskette project", "")
	}
	if name == "" {
		name = filepath.Base(dir)
	}
	c := &Config{
		Project: Project{Key: key, Name: name},
		Root:    "docs/dev",
		Workflow: Workflow{
			Columns:  []string{"backlog", "todo", "in-progress", "review", "done", "archived"},
			Resolved: []string{"done", "archived"},
			Hidden:   []string{"archived"},
		},
		Types:      []string{"feature", "task", "bug", "epic"},
		LocalKinds: []string{"progress"},
		Roster:     gitUser(dir),
		Dir:        dir,
	}
	data, err := yaml.Marshal(c)
	if err != nil {
		return nil, err
	}
	if err := os.MkdirAll(c.StateDir(), 0o755); err != nil {
		return nil, err
	}
	files := map[string]string{"config.yml": string(data), "sequence": "0\n", ".gitignore": "lock\n*.sqlite*\n"}
	for file, content := range files {
		if err := os.WriteFile(filepath.Join(c.StateDir(), file), []byte(content), 0o644); err != nil {
			return nil, err
		}
	}
	for _, column := range c.Workflow.Columns {
		columnDir := filepath.Join(c.TicketsDir(), column)
		if err := os.MkdirAll(columnDir, 0o755); err != nil {
			return nil, err
		}
		if err := os.WriteFile(filepath.Join(columnDir, ".gitkeep"), nil, 0o644); err != nil {
			return nil, err
		}
	}
	return c, nil
}

// gitUser is the roster entry for the git user configured in dir, or an empty roster.
func gitUser(dir string) []Member {
	email := gitConfig(dir, "user.email")
	local, _, _ := strings.Cut(email, "@")
	handle := strings.Trim(nonHandle.ReplaceAllString(strings.ToLower(local), "-"), "-")
	if handle == "" {
		return []Member{}
	}
	name := gitConfig(dir, "user.name")
	if name == "" {
		name = handle
	}
	return []Member{{Handle: handle, Name: name, Email: email}}
}

func gitConfig(dir, key string) string {
	cmd := exec.Command("git", "config", key)
	cmd.Dir = dir
	out, err := cmd.Output()
	if err != nil {
		return ""
	}
	return string(bytes.TrimSpace(out))
}
