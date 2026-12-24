// Package config loads and creates a project's .diskette/config.yml.
package config

import (
	"bytes"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"os/exec"
	"os/user"
	"path"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"unicode"

	"go.yaml.in/yaml/v3"

	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

// File is the config path relative to the project folder.
const File = ".diskette/config.yml"

// TeamFile is the team path relative to the project folder.
const TeamFile = ".diskette/team.yml"

type Project struct {
	Key  string   `yaml:"key"`
	Keys []string `yaml:"keys,omitempty"`
	Name string   `yaml:"name"`
}

type Workflow struct {
	Columns  []string `yaml:"columns"`
	Started  []string `yaml:"started,omitempty"`
	Resolved []string `yaml:"resolved"`
	Hidden   []string `yaml:"hidden"`
}

type Member struct {
	Handle string `yaml:"handle"`
	Name   string `yaml:"name"`
	Email  string `yaml:"email,omitempty"`
	Kind   string `yaml:"kind,omitempty"`
}

// Sequence holds how new codes are minted.
type Sequence struct {
	// Remote is the git remote that reserves codes, "off", or empty to detect one.
	Remote string `yaml:"remote,omitempty"`
}

// Serve holds how diskette serve runs.
type Serve struct {
	// Port is where serve starts listening without --port, nil for the default.
	Port *int `yaml:"port,omitempty"`
}

type Config struct {
	Project    Project  `yaml:"project"`
	Root       string   `yaml:"root"`
	Workflow   Workflow `yaml:"workflow"`
	Sequence   Sequence `yaml:"sequence,omitempty"`
	Serve      Serve    `yaml:"serve,omitempty"`
	Types      []string `yaml:"types"`
	LocalKinds []string `yaml:"local_kinds"`
	// Team is read from team.yml, not config.yml.
	Team []Member `yaml:"-"`

	// Dir is the project folder, the one holding .diskette/.
	Dir string `yaml:"-"`
}

var (
	keyPattern    = regexp.MustCompile(`^[A-Z][A-Z0-9]{1,9}$`)
	handlePattern = regexp.MustCompile(`^[a-z0-9][a-z0-9-]*$`)
	columnPattern = regexp.MustCompile(`^[a-z0-9][a-z0-9-]*$`)
	nonHandle     = regexp.MustCompile(`[^a-z0-9-]+`)
	remotePattern = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9._-]*$`)
	reserved      = []string{"sprints", "releases"}
)

// sprintKey is the key of sprint codes, so no project key may take it.
var sprintKey = strings.TrimSuffix(store.SprintPrefix, "-")

func (c *Config) StateDir() string            { return filepath.Join(c.Dir, ".diskette") }
func (c *Config) TicketsDir() string          { return filepath.Join(c.Dir, filepath.FromSlash(c.Root)) }
func (c *Config) WikiDir() string             { return filepath.Join(c.Dir, "docs", "wiki") }
func (c *Config) HasColumn(name string) bool  { return slices.Contains(c.Workflow.Columns, name) }
func (c *Config) IsResolved(name string) bool { return slices.Contains(c.Workflow.Resolved, name) }
func (c *Config) IsHidden(name string) bool   { return slices.Contains(c.Workflow.Hidden, name) }
func (c *Config) IsStarted(name string) bool  { return slices.Contains(c.StartedColumns(), name) }
func (c *Config) HasType(name string) bool    { return slices.Contains(c.Types, name) }

// TicketsAtRoot reports whether the tickets folder is the project folder, as with root: ./.
func (c *Config) TicketsAtRoot() bool { return path.Clean(filepath.ToSlash(c.Root)) == "." }

// Keys returns project.keys when it is set, else project.key alone.
func (c *Config) Keys() []string {
	if len(c.Project.Keys) > 0 {
		return c.Project.Keys
	}
	return []string{c.Project.Key}
}

// HasKey reports whether key is one of the project's keys.
func (c *Config) HasKey(key string) bool { return slices.Contains(c.Keys(), key) }

// StartedColumns are the columns where a ticket counts as work under way: the key when it is set, otherwise the
// columns from the third on that come before the first resolved column.
func (c *Config) StartedColumns() []string {
	if c.Workflow.Started != nil {
		return c.Workflow.Started
	}
	var started []string
	for i, name := range c.Workflow.Columns {
		if c.IsResolved(name) {
			break
		}
		if i >= 2 {
			started = append(started, name)
		}
	}
	return started
}

// LinkRoots are the folders whose Markdown files have their relative links kept working: the tickets root, which
// holds the sprint files, and docs/wiki.
func (c *Config) LinkRoots() []string {
	return []string{c.TicketsDir(), c.WikiDir()}
}

func (c *Config) Handles() []string {
	handles := make([]string, len(c.Team))
	for i, m := range c.Team {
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
	var keys map[string]yaml.Node
	if err := yaml.Unmarshal(data, &keys); err != nil {
		return nil, fail.New(fail.Validation, "config.yml: "+err.Error(), "")
	}
	if _, ok := keys["team"]; ok {
		return nil, fail.New(fail.Validation, "config.yml team: the team lives in "+TeamFile, "move the team: list to "+TeamFile)
	}
	if n, ok := keys["sprints"]; ok {
		if err := checkSprints(&n); err != nil {
			return nil, err
		}
	}
	c.Dir = dir
	_, team, err := readTeam(dir)
	if err != nil {
		return nil, err
	}
	if err := team.Decode(&c.Team); err != nil {
		return nil, fail.New(fail.Validation, "team.yml: "+err.Error(), "")
	}
	return &c, c.Validate()
}

// readTeam parses team.yml in dir and returns its document and its root list. A missing or empty file gives an
// empty list, so a project need not have a team.
func readTeam(dir string) (doc, list *yaml.Node, err error) {
	data, err := os.ReadFile(filepath.Join(dir, TeamFile))
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return nil, nil, err
	}
	doc = &yaml.Node{}
	if err := yaml.Unmarshal(data, doc); err != nil {
		return nil, nil, fail.New(fail.Validation, "team.yml: "+err.Error(), "")
	}
	if len(doc.Content) == 0 {
		list = &yaml.Node{Kind: yaml.SequenceNode}
		return &yaml.Node{Kind: yaml.DocumentNode, Content: []*yaml.Node{list}}, list, nil
	}
	if list = doc.Content[0]; list.Kind != yaml.SequenceNode {
		return nil, nil, fail.New(fail.Validation, "team.yml is not a YAML list", "")
	}
	return doc, list, nil
}

func (c *Config) Validate() error {
	bad := func(field, message string) error {
		return fail.New(fail.Validation, fmt.Sprintf("config.yml %s: %s", field, message), "")
	}
	if !keyPattern.MatchString(c.Project.Key) {
		return bad("project.key", "must be 2 to 10 capital letters or digits, starting with a letter")
	}
	if c.Project.Key == sprintKey {
		return bad("project.key", sprintKey+" is reserved for sprint codes")
	}
	if len(c.Project.Keys) > 0 {
		listed := map[string]bool{}
		for _, key := range c.Project.Keys {
			if !keyPattern.MatchString(key) {
				return bad("project.keys", key+" must be 2 to 10 capital letters or digits, starting with a letter")
			}
			if listed[key] {
				return bad("project.keys", key+" appears twice")
			}
			if key == sprintKey {
				return bad("project.keys", sprintKey+" is reserved for sprint codes")
			}
			listed[key] = true
		}
		if !listed[c.Project.Key] {
			return bad("project.keys", "must include project.key "+c.Project.Key)
		}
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
	for _, column := range c.Workflow.Started {
		if !c.HasColumn(column) {
			return bad("workflow.started", column+" is not a column")
		}
		if c.IsResolved(column) {
			return bad("workflow.started", column+" is resolved")
		}
	}
	if !c.HasColumn("archived") {
		return bad("workflow.columns", "must include archived")
	}
	if c.Sequence.Remote != "" && c.Sequence.Remote != "off" && !remotePattern.MatchString(c.Sequence.Remote) {
		return bad("sequence.remote", "must be a git remote name or off")
	}
	if p := c.Serve.Port; p != nil && (*p < 1 || *p > 65535) {
		return bad("serve.port", "must be a port from 1 to 65535")
	}
	teamError := func(message string) error { return fail.New(fail.Validation, "team.yml: "+message, "") }
	seen := map[string]bool{}
	for _, m := range c.Team {
		if !handlePattern.MatchString(m.Handle) {
			return teamError(m.Handle + " is not a valid handle")
		}
		if seen[m.Handle] {
			return teamError(m.Handle + " appears twice")
		}
		seen[m.Handle] = true
	}
	return nil
}

// Init makes dir a project: the config, the code sequence, the state .gitignore and one folder per column.
func Init(dir, key, name string) (*Config, error) { return InitAt(dir, key, name, "docs/dev") }

// InitAt makes dir a project whose tickets are under root, a path relative to dir with / separators.
func InitAt(dir, key, name, root string) (*Config, error) {
	if !keyPattern.MatchString(key) {
		return nil, fail.New(fail.Validation, fmt.Sprintf("invalid key %q", key), "use 2 to 10 capital letters or digits, starting with a letter, such as DEV")
	}
	if key == sprintKey {
		return nil, fail.New(fail.Validation, sprintKey+" is reserved for sprint codes", "pick another key, such as DEV")
	}
	if _, err := os.Stat(filepath.Join(dir, File)); err == nil {
		return nil, fail.New(fail.Validation, "this folder is already a diskette project", "")
	}
	if name == "" {
		name = filepath.Base(dir)
	}
	c := &Config{
		Project: Project{Key: key, Name: name},
		Root:    root,
		Workflow: Workflow{
			Columns:  []string{"backlog", "todo", "in-progress", "review", "done", "archived"},
			Started:  []string{"in-progress", "review"},
			Resolved: []string{"done", "archived"},
			Hidden:   []string{"archived"},
		},
		Types:      []string{"feature", "task", "bug", "epic"},
		LocalKinds: []string{"progress"},
		Team:       gitUser(dir),
		Dir:        dir,
	}
	if err := c.Validate(); err != nil {
		return nil, err
	}
	if err := c.IgnoreLocal(); err != nil {
		return nil, err
	}
	data, err := encode(c)
	if err != nil {
		return nil, err
	}
	if err := os.MkdirAll(c.StateDir(), 0o755); err != nil {
		return nil, err
	}
	files := map[string]string{"config.yml": string(data), "sequence": "0\n", ".gitignore": "lock\n*.sqlite*\nlocal.yml\n"}
	if len(c.Team) > 0 {
		team, err := encode(c.Team)
		if err != nil {
			return nil, err
		}
		files["team.yml"] = string(team)
	}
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

// HandleFrom turns text into a handle: lowercased, each run of other characters than a to z, 0 to 9 and - made
// one hyphen, and hyphens trimmed from both ends. It returns "" when nothing is left.
func HandleFrom(text string) string {
	return strings.Trim(nonHandle.ReplaceAllString(strings.ToLower(text), "-"), "-")
}

// DefaultKey turns a folder name into a project key: its words are the runs of letters and digits, split at any other
// character and where a lowercase letter meets an uppercase one. A combining mark stays with the letter before it.
// Two or more words give their initials, at most 10, and one word gives its first three characters, all uppercased.
// It returns DEV when that is not a valid key or is the reserved sprint key.
func DefaultKey(folder string) string {
	var words [][]rune
	var word []rune
	flush := func() {
		if len(word) > 0 {
			words = append(words, word)
			word = nil
		}
	}
	var prev rune
	for _, r := range folder {
		if !unicode.IsLetter(r) && !unicode.IsDigit(r) && !unicode.Is(unicode.Mn, r) {
			flush()
		} else {
			if unicode.IsLower(prev) && unicode.IsUpper(r) {
				flush()
			}
			word = append(word, r)
		}
		prev = r
	}
	flush()
	var key []rune
	switch {
	case len(words) == 1:
		key = words[0][:min(3, len(words[0]))]
	case len(words) > 1:
		for _, w := range words[:min(10, len(words))] {
			key = append(key, w[0])
		}
	}
	if upper := strings.ToUpper(string(key)); keyPattern.MatchString(upper) && upper != sprintKey {
		return upper
	}
	return "DEV"
}

// gitUser is the team entry for the git user configured in dir, or an empty team. It holds no email: a member's
// email is written only when the member is added with one.
func gitUser(dir string) []Member {
	email := gitConfig(dir, "user.email")
	local, _, _ := strings.Cut(email, "@")
	handle := HandleFrom(local)
	if handle == "" {
		return []Member{}
	}
	name := gitConfig(dir, "user.name")
	if name == "" {
		name = handle
	}
	return []Member{{Handle: handle, Name: name}}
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

// LocalFile holds this clone's own settings. .diskette/.gitignore keeps it out of git.
const LocalFile = ".diskette/local.yml"

// Local is this clone's settings: the team handle this clone acts as.
type Local struct {
	Handle string `yaml:"handle,omitempty"`
}

// ReadLocal returns this clone's settings, empty when local.yml does not exist.
func (c *Config) ReadLocal() (Local, error) {
	var l Local
	data, err := os.ReadFile(filepath.Join(c.Dir, LocalFile))
	if errors.Is(err, fs.ErrNotExist) {
		return l, nil
	}
	if err != nil {
		return l, err
	}
	if err := yaml.Unmarshal(data, &l); err != nil {
		return l, fail.New(fail.Validation, "local.yml: "+err.Error(), "")
	}
	return l, nil
}

// WriteLocal saves this clone's settings, first making sure .diskette/.gitignore lists local.yml.
func (c *Config) WriteLocal(l Local) error {
	if err := ensureLine(filepath.Join(c.StateDir(), ".gitignore"), "local.yml"); err != nil {
		return err
	}
	data, err := encode(l)
	if err != nil {
		return err
	}
	_, err = store.Write(filepath.Join(c.Dir, LocalFile), data, "")
	return err
}

// ignoreFile is the .gitignore in the tickets folder.
func (c *Config) ignoreFile() string { return filepath.Join(c.TicketsDir(), ".gitignore") }

// IgnoreKind adds the line that keeps every ticket's KIND folder out of git to the tickets folder's .gitignore, once.
// When the tickets folder has no .gitignore yet, it first writes the whole set, as init does.
func (c *Config) IgnoreKind(kind string) error {
	if err := os.MkdirAll(c.TicketsDir(), 0o755); err != nil {
		return err
	}
	if _, err := os.Stat(c.ignoreFile()); errors.Is(err, fs.ErrNotExist) {
		if err := c.IgnoreLocal(); err != nil {
			return err
		}
	} else if err != nil {
		return err
	}
	return ensureLine(c.ignoreFile(), "**/"+kind+"/")
}

// IgnoreLocal keeps every ticket's artifacts, sdd and local-kind folders out of git through the tickets folder's
// .gitignore. When the tickets folder is the project folder that file is the root .gitignore, which would reach every
// folder in the repository, so it gets only the local-kind lines.
func (c *Config) IgnoreLocal() error {
	if err := os.MkdirAll(c.TicketsDir(), 0o755); err != nil {
		return err
	}
	var lines []string
	if !c.TicketsAtRoot() {
		lines = append(lines, "**/artifacts/", "**/sdd/")
	}
	for _, kind := range c.LocalKinds {
		lines = append(lines, "**/"+kind+"/")
	}
	for _, line := range lines {
		if err := ensureLine(c.ignoreFile(), line); err != nil {
			return err
		}
	}
	return nil
}

// oldIgnorePattern matches the line older versions wrote to the project's root .gitignore for a kind, and captures the
// kind.
func (c *Config) oldIgnorePattern() *regexp.Regexp {
	prefix := "/"
	if root := path.Clean(filepath.ToSlash(c.Root)); root != "." {
		prefix = "/" + root + "/"
	}
	return regexp.MustCompile(`^` + regexp.QuoteMeta(prefix) + `\*\*/([a-z][a-z0-9]*)/\*$`)
}

// OldIgnoreKinds returns the kind of each line in the project's root .gitignore that an older version wrote to keep a
// kind's folders out of git, in file order.
func (c *Config) OldIgnoreKinds() ([]string, error) {
	data, err := os.ReadFile(filepath.Join(c.Dir, ".gitignore"))
	if errors.Is(err, fs.ErrNotExist) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	pattern := c.oldIgnorePattern()
	var kinds []string
	for _, line := range strings.Split(string(data), "\n") {
		if m := pattern.FindStringSubmatch(strings.TrimRight(line, "\r")); m != nil {
			kinds = append(kinds, m[1])
		}
	}
	return kinds, nil
}

// MoveOldIgnores adds the old lines' kinds to the tickets folder's .gitignore, then removes the old lines from the
// project's root .gitignore, deleting the file when nothing else is left in it.
func (c *Config) MoveOldIgnores() error {
	kinds, err := c.OldIgnoreKinds()
	if err != nil || len(kinds) == 0 {
		return err
	}
	if err := c.IgnoreLocal(); err != nil {
		return err
	}
	for _, kind := range kinds {
		if err := c.IgnoreKind(kind); err != nil {
			return err
		}
	}
	file := filepath.Join(c.Dir, ".gitignore")
	data, err := os.ReadFile(file)
	if err != nil {
		return err
	}
	pattern := c.oldIgnorePattern()
	var kept []string
	text := false
	for _, line := range strings.Split(string(data), "\n") {
		trimmed := strings.TrimRight(line, "\r")
		if pattern.MatchString(trimmed) {
			continue
		}
		if strings.TrimSpace(trimmed) != "" {
			text = true
		}
		kept = append(kept, line)
	}
	if !text {
		return os.Remove(file)
	}
	_, err = store.Write(file, []byte(strings.TrimSuffix(strings.Join(kept, "\n"), "\r")), "")
	return err
}

// ensureLine appends line to the file at path unless the file already has it, creating the file when missing.
func ensureLine(path, line string) error {
	data, err := os.ReadFile(path)
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	for _, l := range strings.Split(string(data), "\n") {
		if strings.TrimRight(l, "\r") == line {
			return nil
		}
	}
	if len(data) > 0 && data[len(data)-1] != '\n' {
		data = append(data, '\n')
	}
	_, err = store.Write(path, append(data, line+"\n"...), "")
	var pe *fs.PathError
	if errors.As(err, &pe) {
		return &fs.PathError{Op: pe.Op, Path: path, Err: pe.Err}
	}
	return err
}

// encode renders v as YAML with two-space indentation, the style config.yml is written in.
func encode(v any) ([]byte, error) {
	var buf bytes.Buffer
	enc := yaml.NewEncoder(&buf)
	enc.SetIndent(2)
	if err := enc.Encode(v); err != nil {
		return nil, err
	}
	if err := enc.Close(); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// AddMember appends m to the team in team.yml, creating the file when it is missing. It edits the YAML tree, so
// the file keeps its comments, and the new entry copies the style of the entry before it, so a list of
// {handle: ...} stays one.
func (c *Config) AddMember(m Member) error {
	if !handlePattern.MatchString(m.Handle) {
		return fail.New(fail.Validation, fmt.Sprintf("%q is not a valid handle", m.Handle), "use lowercase letters, digits and hyphens, starting with a letter or digit")
	}
	doc, team, err := readTeam(c.Dir)
	if err != nil {
		return err
	}
	var current []Member
	if err := team.Decode(&current); err != nil {
		return fail.New(fail.Validation, "team.yml: "+err.Error(), "")
	}
	for _, member := range current {
		if member.Handle == m.Handle {
			return fail.New(fail.Validation, m.Handle+" is already on the team", "")
		}
	}
	if len(team.Content) == 0 {
		team.Style = 0
	}
	var entry yaml.Node
	if err := entry.Encode(m); err != nil {
		return err
	}
	if n := len(team.Content); n > 0 {
		entry.Style = team.Content[n-1].Style
	}
	team.Content = append(team.Content, &entry)
	out, err := encode(doc)
	if err != nil {
		return err
	}
	if _, err := store.Write(filepath.Join(c.Dir, TeamFile), out, ""); err != nil {
		return err
	}
	c.Team = append(current, m)
	return nil
}

// GitEmail is git's user.email in dir, or "" when it is not set.
func GitEmail(dir string) string { return gitConfig(dir, "user.email") }

// GitName is git's user.name in dir, or "" when it is not set.
func GitName(dir string) string { return gitConfig(dir, "user.name") }

// MachineUser is the operating system login and the account's full name, either of which is "" when unknown. When
// the account lookup fails it reads $USER, else $USERNAME, and gives no name. A Windows DOMAIN\user login is cut to
// user.
func MachineUser() (login, name string) {
	if u, err := user.Current(); err == nil {
		login, name = u.Username, u.Name
	} else if login = os.Getenv("USER"); login == "" {
		login = os.Getenv("USERNAME")
	}
	if i := strings.LastIndex(login, `\`); i >= 0 {
		login = login[i+1:]
	}
	return login, name
}

// sprintsValue returns the sprints node of config.yml's data, nil when the key is missing. The node must be a
// boolean, so yes, a quoted string, a null and a list are refused.
func sprintsValue(data []byte) (*yaml.Node, error) {
	var keys map[string]yaml.Node
	if err := yaml.Unmarshal(data, &keys); err != nil {
		return nil, fail.New(fail.Validation, "config.yml: "+err.Error(), "")
	}
	n, ok := keys["sprints"]
	if !ok {
		return nil, nil
	}
	if err := checkSprints(&n); err != nil {
		return nil, err
	}
	return &n, nil
}

// checkSprints refuses a sprints node that is not a boolean.
func checkSprints(n *yaml.Node) error {
	if n.Kind != yaml.ScalarNode || n.ShortTag() != "!!bool" {
		return fail.New(fail.Validation, "config.yml sprints: must be true or false", "")
	}
	return nil
}

// sprintsOf reads the sprints node, true when the key is missing. A node from sprintsValue is a boolean scalar.
func sprintsOf(n *yaml.Node) bool {
	return n == nil || strings.EqualFold(n.Value, "true")
}

// ReadSprints returns the sprints setting in dir's config.yml, true when the key is missing.
func ReadSprints(dir string) (bool, error) {
	data, err := os.ReadFile(filepath.Join(dir, File))
	if err != nil {
		return false, err
	}
	n, err := sprintsValue(data)
	if err != nil {
		return false, err
	}
	return sprintsOf(n), nil
}

// SetSprints sets the sprints key in dir's config.yml by editing the bytes of that one value, or by appending the
// key when it is missing, so every other byte of the file stays as it was. A file that already holds the value is
// not written.
func SetSprints(dir string, on bool) error {
	file := filepath.Join(dir, File)
	data, err := os.ReadFile(file)
	if err != nil {
		return err
	}
	n, err := sprintsValue(data)
	if err != nil {
		return err
	}
	value := strconv.FormatBool(on)
	var out []byte
	if n == nil {
		if on {
			return nil
		}
		eol := "\n"
		if i := bytes.LastIndexByte(data, '\n'); i > 0 && data[i-1] == '\r' {
			eol = "\r\n"
		}
		if len(data) > 0 && data[len(data)-1] != '\n' {
			data = append(data, eol...)
		}
		out = slices.Concat(data, []byte("sprints: "+value+eol))
	} else {
		if sprintsOf(n) == on {
			return nil
		}
		// Column counts characters; the text before a top-level value is the ASCII key, and the check below refuses
		// anything else.
		at := lineStart(data, n.Line) + n.Column - 1
		if at < 0 || at+len(n.Value) > len(data) || string(data[at:at+len(n.Value)]) != n.Value {
			return fail.New(fail.Validation, "config.yml sprints: cannot be changed in place", "set sprints: "+value+" in "+File+" by hand")
		}
		out = slices.Concat(data[:at], []byte(value), data[at+len(n.Value):])
	}
	check, err := sprintsValue(out)
	if err != nil {
		return err
	}
	if sprintsOf(check) != on {
		return fail.New(fail.Validation, "config.yml sprints: cannot be added to this file", "set sprints: "+value+" in "+File+" by hand")
	}
	_, err = store.Write(file, out, "")
	return err
}

// lineStart is the byte offset of the start of the 1-based line in data.
func lineStart(data []byte, line int) int {
	at := 0
	for ; line > 1; line-- {
		i := bytes.IndexByte(data[at:], '\n')
		if i < 0 {
			return len(data)
		}
		at += i + 1
	}
	return at
}
