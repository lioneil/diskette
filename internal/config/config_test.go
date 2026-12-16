package config

import (
	"errors"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"testing"
	"time"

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
	git("config", "user.email", "ada@example.com")
	git("config", "user.name", "Ada Lovelace")

	cfg, err := Init(dir, "ABC", "")
	if err != nil {
		t.Fatal(err)
	}
	for path, want := range map[string]string{".diskette/.gitignore": "local.yml\n"} {
		data, err := os.ReadFile(filepath.Join(dir, path))
		if err != nil || !strings.Contains(string(data), want) {
			t.Errorf("%s: %q %v", path, data, err)
		}
	}
	if data, err := os.ReadFile(filepath.Join(dir, "docs/dev/.gitignore")); err != nil || string(data) != "**/artifacts/\n**/sdd/\n**/progress/\n" {
		t.Errorf("docs/dev/.gitignore %q %v", data, err)
	}
	if _, err := os.Stat(filepath.Join(dir, ".gitignore")); !errors.Is(err, fs.ErrNotExist) {
		t.Errorf("root .gitignore: %v", err)
	}
	for _, path := range []string{".diskette/config.yml", ".diskette/sequence", ".diskette/.gitignore", "docs/dev/backlog/.gitkeep", "docs/dev/archived/.gitkeep"} {
		if _, err := os.Stat(filepath.Join(dir, path)); err != nil {
			t.Errorf("missing %s", path)
		}
	}
	if cfg.Project.Name != filepath.Base(dir) {
		t.Errorf("name %q", cfg.Project.Name)
	}
	if len(cfg.Team) != 1 || cfg.Team[0] != (Member{Handle: "ada", Name: "Ada Lovelace"}) {
		t.Errorf("team %+v", cfg.Team)
	}
	data, err := os.ReadFile(filepath.Join(dir, File))
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(data), "team") {
		t.Errorf("config.yml has a team key:\n%s", data)
	}
	if strings.Contains(string(data), "serve") {
		t.Errorf("config.yml has a serve key:\n%s", data)
	}
	team, err := os.ReadFile(filepath.Join(dir, TeamFile))
	if err != nil || string(team) != "- handle: ada\n  name: Ada Lovelace\n" {
		t.Errorf("team.yml %q %v", team, err)
	}
	if loaded, err := Load(dir); err != nil || len(loaded.Team) != 1 || loaded.Team[0].Handle != "ada" {
		t.Errorf("loaded %+v %v", loaded, err)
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
	root := filepath.Join(cfg.Dir, ".gitignore")
	if err := os.WriteFile(root, []byte("/dist"), 0o644); err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(cfg.Dir, "docs", "dev", ".gitignore")
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte("*.tmp"), 0o644); err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if err := cfg.IgnoreKind("progress"); err != nil {
			t.Fatal(err)
		}
	}
	data, _ := os.ReadFile(path)
	if string(data) != "*.tmp\n**/progress/\n" {
		t.Errorf("got %q", data)
	}
	if data, _ := os.ReadFile(root); string(data) != "/dist" {
		t.Errorf("root .gitignore %q", data)
	}
}

func TestIgnoreKindWithNoTicketsFolderIgnoreFile(t *testing.T) {
	cfg := &Config{Dir: t.TempDir(), Root: "docs/dev", LocalKinds: []string{"progress", "notes"}, Project: Project{Key: "ABC"}}
	if err := cfg.IgnoreKind("notes"); err != nil {
		t.Fatal(err)
	}
	data, _ := os.ReadFile(filepath.Join(cfg.Dir, "docs", "dev", ".gitignore"))
	if string(data) != "**/artifacts/\n**/sdd/\n**/progress/\n**/notes/\n" {
		t.Errorf("got %q", data)
	}
}

func TestAddMemberKeepsCommentsAndStyle(t *testing.T) {
	dir := t.TempDir()
	if err := os.MkdirAll(filepath.Join(dir, ".diskette"), 0o755); err != nil {
		t.Fatal(err)
	}
	original := "project: {key: ABC, name: demo}\nroot: docs/dev\nworkflow:\n  columns: [backlog, archived] # the lanes\ntypes: [task]\n"
	if err := os.WriteFile(filepath.Join(dir, File), []byte(original), 0o644); err != nil {
		t.Fatal(err)
	}
	team := "# the people\n- {handle: ada, name: Ada Lovelace}\n"
	if err := os.WriteFile(filepath.Join(dir, TeamFile), []byte(team), 0o644); err != nil {
		t.Fatal(err)
	}
	cfg, err := Load(dir)
	if err != nil {
		t.Fatal(err)
	}
	if err := cfg.AddMember(Member{Handle: "claude", Name: "Claude", Kind: "agent"}); err != nil {
		t.Fatal(err)
	}
	data, _ := os.ReadFile(filepath.Join(dir, TeamFile))
	for _, want := range []string{"# the people", "- {handle: ada, name: Ada Lovelace}\n", "- {handle: claude, name: Claude, kind: agent}\n"} {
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
	cfg := &Config{Dir: t.TempDir(), Root: "./", LocalKinds: []string{"progress"}, Project: Project{Key: "ABC"}}
	if err := cfg.IgnoreKind("progress"); err != nil {
		t.Fatal(err)
	}
	data, _ := os.ReadFile(filepath.Join(cfg.Dir, ".gitignore"))
	if string(data) != "**/progress/\n" {
		t.Errorf("got %q", data)
	}
}

func TestAddMemberChecksTheFileNotTheLoadedTeam(t *testing.T) {
	dir := t.TempDir()
	if err := os.MkdirAll(filepath.Join(dir, ".diskette"), 0o755); err != nil {
		t.Fatal(err)
	}
	original := "project: {key: ABC, name: demo}\nroot: docs/dev\nworkflow:\n  columns: [backlog, archived]\ntypes: [task]\n"
	if err := os.WriteFile(filepath.Join(dir, File), []byte(original), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, TeamFile), []byte("- {handle: ada, name: Ada Lovelace}\n"), 0o644); err != nil {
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

const minimalConfig = "project: {key: ABC, name: demo}\nroot: docs/dev\nworkflow:\n  columns: [backlog, archived]\ntypes: [task]\n"

func writeProject(t *testing.T, configYML, teamYML string) string {
	t.Helper()
	dir := t.TempDir()
	if err := os.MkdirAll(filepath.Join(dir, ".diskette"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, File), []byte(configYML), 0o644); err != nil {
		t.Fatal(err)
	}
	if teamYML != "" {
		if err := os.WriteFile(filepath.Join(dir, TeamFile), []byte(teamYML), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	return dir
}

func TestLoadWithoutATeamFileHasAnEmptyTeam(t *testing.T) {
	cfg, err := Load(writeProject(t, minimalConfig, ""))
	if err != nil || len(cfg.Team) != 0 {
		t.Fatalf("got %+v %v", cfg, err)
	}
}

func TestLoadRefusesATeamInConfig(t *testing.T) {
	_, err := Load(writeProject(t, minimalConfig+"team:\n  - {handle: ada, name: Ada}\n", ""))
	if f := fail.As(err); f.Kind != fail.Validation || !strings.Contains(f.Message, "team.yml") || !strings.Contains(f.Hint, "team.yml") {
		t.Errorf("got %v", err)
	}
}

func TestLoadRefusesATeamFileThatIsNotAList(t *testing.T) {
	_, err := Load(writeProject(t, minimalConfig, "handle: ada\n"))
	if f := fail.As(err); f.Kind != fail.Validation || !strings.Contains(f.Message, "team.yml") {
		t.Errorf("got %v", err)
	}
}

func TestLoadRefusesABadOrRepeatedHandleInTheTeamFile(t *testing.T) {
	for _, team := range []string{"- {handle: Ada, name: Ada}\n", "- {handle: ada, name: Ada}\n- {handle: ada, name: Ada}\n"} {
		_, err := Load(writeProject(t, minimalConfig, team))
		if f := fail.As(err); f.Kind != fail.Validation || !strings.HasPrefix(f.Message, "team.yml:") {
			t.Errorf("%q: got %v", team, err)
		}
	}
}

func TestAddMemberCreatesTheTeamFile(t *testing.T) {
	dir := writeProject(t, minimalConfig, "")
	cfg, err := Load(dir)
	if err != nil {
		t.Fatal(err)
	}
	if err := cfg.AddMember(Member{Handle: "ada", Name: "Ada Lovelace", Email: "ada@example.com"}); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(filepath.Join(dir, TeamFile))
	if err != nil || string(data) != "- handle: ada\n  name: Ada Lovelace\n  email: ada@example.com\n" {
		t.Errorf("team.yml %q %v", data, err)
	}
	if config, _ := os.ReadFile(filepath.Join(dir, File)); string(config) != minimalConfig {
		t.Errorf("config.yml changed: %q", config)
	}
	if reloaded, err := Load(dir); err != nil || !slices.Equal(reloaded.Handles(), []string{"ada"}) {
		t.Errorf("reloaded %v %v", reloaded, err)
	}
}

func TestStartedDefaultsToTheColumnsBetweenTheSecondAndTheFirstResolved(t *testing.T) {
	cfg := &Config{Workflow: Workflow{
		Columns:  []string{"backlog", "todo", "in-progress", "review", "done", "archived"},
		Resolved: []string{"done", "archived"},
	}}
	if got := cfg.StartedColumns(); !slices.Equal(got, []string{"in-progress", "review"}) {
		t.Errorf("default: got %v", got)
	}
	if !cfg.IsStarted("review") || cfg.IsStarted("todo") {
		t.Errorf("IsStarted: review %v, todo %v", cfg.IsStarted("review"), cfg.IsStarted("todo"))
	}
	short := &Config{Workflow: Workflow{
		Columns:  []string{"todo", "doing", "done", "archived"},
		Resolved: []string{"done", "archived"},
	}}
	if got := short.StartedColumns(); len(got) != 0 {
		t.Errorf("short board: got %v", got)
	}
	cfg.Workflow.Started = []string{"review"}
	if got := cfg.StartedColumns(); !slices.Equal(got, []string{"review"}) || cfg.IsStarted("in-progress") {
		t.Errorf("set: got %v", got)
	}
}

func TestValidateRejectsABadStartedColumn(t *testing.T) {
	build := func(started ...string) *Config {
		return &Config{Project: Project{Key: "ABC"}, Root: "docs/dev", Workflow: Workflow{
			Columns:  []string{"backlog", "in-progress", "done", "archived"},
			Resolved: []string{"done", "archived"},
			Started:  started,
		}}
	}
	for started, message := range map[string]string{
		"shipped": "config.yml workflow.started: shipped is not a column",
		"done":    "config.yml workflow.started: done is resolved",
	} {
		err := build(started).Validate()
		if err == nil || fail.As(err).Kind != fail.Validation || fail.As(err).Message != message {
			t.Errorf("%s: got %v", started, err)
		}
	}
	if err := build("in-progress").Validate(); err != nil {
		t.Errorf("valid started: %v", err)
	}
}

func TestInitWritesTheStartedColumns(t *testing.T) {
	dir := t.TempDir()
	if _, err := Init(dir, "ABC", ""); err != nil {
		t.Fatal(err)
	}
	cfg, err := Load(dir)
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(cfg.Workflow.Started, []string{"in-progress", "review"}) {
		t.Errorf("got %v", cfg.Workflow.Started)
	}
}

func TestKeysDefaultToTheProjectKey(t *testing.T) {
	cfg, err := Init(t.TempDir(), "DEV", "")
	if err != nil {
		t.Fatal(err)
	}
	if got := cfg.Keys(); !slices.Equal(got, []string{"DEV"}) {
		t.Errorf("Keys = %v, want [DEV]", got)
	}
	if !cfg.HasKey("DEV") || cfg.HasKey("ABC") {
		t.Errorf("HasKey(DEV) = %v, HasKey(ABC) = %v", cfg.HasKey("DEV"), cfg.HasKey("ABC"))
	}
}

func TestKeysListEveryKeyInItsOrder(t *testing.T) {
	config := "project: {key: DEV, keys: [ABC, DEV], name: demo}\nroot: docs/dev\nworkflow:\n  columns: [backlog, archived]\ntypes: [task]\n"
	cfg, err := Load(writeProject(t, config, ""))
	if err != nil {
		t.Fatal(err)
	}
	if got := cfg.Keys(); !slices.Equal(got, []string{"ABC", "DEV"}) {
		t.Errorf("Keys = %v, want [ABC DEV]", got)
	}
	if !cfg.HasKey("ABC") || !cfg.HasKey("DEV") || cfg.HasKey("XYZ") {
		t.Error("HasKey does not follow project.keys")
	}
}

func TestValidateRejectsBadKeys(t *testing.T) {
	cases := []struct {
		name string
		key  string
		keys []string
		want string
	}{
		{"key SPRINT", "SPRINT", nil, "config.yml project.key: SPRINT is reserved for sprint codes"},
		{"keys [DEV, abc]", "DEV", []string{"DEV", "abc"}, "config.yml project.keys: abc must be 2 to 10 capital letters or digits, starting with a letter"},
		{"keys [DEV, ABC, ABC]", "DEV", []string{"DEV", "ABC", "ABC"}, "config.yml project.keys: ABC appears twice"},
		{"key DEV, keys [ABC]", "DEV", []string{"ABC"}, "config.yml project.keys: must include project.key DEV"},
		{"keys [DEV, SPRINT]", "DEV", []string{"DEV", "SPRINT"}, "config.yml project.keys: SPRINT is reserved for sprint codes"},
	}
	for _, c := range cases {
		cfg := &Config{Project: Project{Key: c.key, Keys: c.keys}, Root: "docs/dev", Workflow: Workflow{Columns: []string{"backlog", "archived"}}}
		err := cfg.Validate()
		if err == nil || fail.As(err).Kind != fail.Validation || fail.As(err).Message != c.want {
			t.Errorf("%s: got %v, want %q", c.name, err, c.want)
		}
	}
}

func TestInitRefusesSprintAsAKeyBeforeWriting(t *testing.T) {
	dir := filepath.Join(t.TempDir(), "project")
	if err := os.Mkdir(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	_, err := Init(dir, "SPRINT", "")
	var e *fail.Error
	if !errors.As(err, &e) || e.Kind != fail.Validation || e.Message != "SPRINT is reserved for sprint codes" || e.Hint != "pick another key, such as DEV" {
		t.Fatalf("err = %v, want the reserved-key validation error with its hint", err)
	}
	if _, err := os.Stat(filepath.Join(dir, ".diskette")); !os.IsNotExist(err) {
		t.Error(".diskette exists after a refused init")
	}
}

func TestASprintsKeyThatIsMissingReadsOn(t *testing.T) {
	dir := t.TempDir()
	if _, err := Init(dir, "ABC", "demo"); err != nil {
		t.Fatal(err)
	}
	if _, err := Load(dir); err != nil {
		t.Fatalf("Load: %v", err)
	}
	if on, err := ReadSprints(dir); err != nil || !on {
		t.Errorf("ReadSprints: got %v, %v", on, err)
	}
}

func TestASprintsValueThatIsNotABooleanRefusesToLoad(t *testing.T) {
	for _, line := range []string{"sprints: yes", `sprints: "false"`, "sprints:", "sprints: [true]"} {
		dir := writeProject(t, minimalConfig+line+"\n", "")
		_, err := Load(dir)
		if !refusesWith(err, "config.yml sprints: must be true or false") {
			t.Errorf("Load %q: got %v", line, err)
		}
		_, err = ReadSprints(dir)
		if !refusesWith(err, "config.yml sprints: must be true or false") {
			t.Errorf("ReadSprints %q: got %v", line, err)
		}
	}
}

func TestLoadReadsASprintsValue(t *testing.T) {
	for line, want := range map[string]bool{"sprints: false": false, "sprints: true": true} {
		dir := writeProject(t, minimalConfig+line+"\n", "")
		if _, err := Load(dir); err != nil {
			t.Errorf("Load %q: %v", line, err)
		}
		if on, err := ReadSprints(dir); err != nil || on != want {
			t.Errorf("ReadSprints %q: got %v, %v", line, on, err)
		}
	}
}

func TestSetSprintsAppendsTheKey(t *testing.T) {
	dir := t.TempDir()
	if _, err := Init(dir, "ABC", "demo"); err != nil {
		t.Fatal(err)
	}
	file := filepath.Join(dir, File)
	old, err := os.ReadFile(file)
	if err != nil {
		t.Fatal(err)
	}
	if err := SetSprints(dir, false); err != nil {
		t.Fatal(err)
	}
	got, _ := os.ReadFile(file)
	if want := string(old) + "sprints: false\n"; string(got) != want {
		t.Errorf("got %q, want %q", got, want)
	}

	trimmed := strings.TrimSuffix(string(old), "\n")
	if err := os.WriteFile(file, []byte(trimmed), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := SetSprints(dir, false); err != nil {
		t.Fatal(err)
	}
	got, _ = os.ReadFile(file)
	if want := trimmed + "\nsprints: false\n"; string(got) != want {
		t.Errorf("without a trailing newline: got %q, want %q", got, want)
	}
}

func TestSetSprintsChangesOnlyTheValue(t *testing.T) {
	const handWritten = "# my project\n" +
		"project: {key: ABC, name: demo}\n" +
		"root: docs/dev\n" +
		"workflow:\n" +
		"    columns:\n" +
		"        - backlog\n" +
		"        - archived\n" +
		"    resolved: [archived]\n" +
		"types:   [task]\n" +
		"name: \"quoted\"\n" +
		"sprints: true   # off for kanban\n" +
		"local_kinds:\n" +
		"    - progress   # kept\n" +
		"last: end"
	dir := writeProject(t, handWritten, "")
	if err := SetSprints(dir, false); err != nil {
		t.Fatal(err)
	}
	got, _ := os.ReadFile(filepath.Join(dir, File))
	want := strings.Replace(handWritten, "sprints: true ", "sprints: false ", 1)
	if string(got) != want {
		t.Errorf("got %q, want %q", got, want)
	}
	if on, err := ReadSprints(dir); err != nil || on {
		t.Errorf("ReadSprints: got %v, %v", on, err)
	}
	if err := SetSprints(dir, true); err != nil {
		t.Fatal(err)
	}
	got, _ = os.ReadFile(filepath.Join(dir, File))
	if string(got) != handWritten {
		t.Errorf("turned back on: got %q, want %q", got, handWritten)
	}
}

func TestSetSprintsLeavesAMatchingValueUnwritten(t *testing.T) {
	dir := writeProject(t, minimalConfig+"sprints: false\n", "")
	file := filepath.Join(dir, File)
	past := time.Date(2020, 1, 2, 3, 4, 5, 0, time.UTC)
	if err := os.Chtimes(file, past, past); err != nil {
		t.Fatal(err)
	}
	if err := SetSprints(dir, false); err != nil {
		t.Fatal(err)
	}
	info, _ := os.Stat(file)
	got, _ := os.ReadFile(file)
	if string(got) != minimalConfig+"sprints: false\n" || !info.ModTime().Equal(past) {
		t.Errorf("file was written: %q, mtime %v", got, info.ModTime())
	}
}

func TestSetSprintsOnLeavesAFileWithNoKeyUnwritten(t *testing.T) {
	dir := t.TempDir()
	if _, err := Init(dir, "DEV", "Dev"); err != nil {
		t.Fatal(err)
	}
	file := filepath.Join(dir, File)
	before, _ := os.ReadFile(file)
	past := time.Date(2020, 1, 2, 3, 4, 5, 0, time.UTC)
	if err := os.Chtimes(file, past, past); err != nil {
		t.Fatal(err)
	}
	if err := SetSprints(dir, true); err != nil {
		t.Fatal(err)
	}
	info, _ := os.Stat(file)
	got, _ := os.ReadFile(file)
	if string(got) != string(before) || !info.ModTime().Equal(past) {
		t.Errorf("file was written: %q, mtime %v", got, info.ModTime())
	}
}

func TestSetSprintsRefusesAValueItCannotFindInPlace(t *testing.T) {
	src := minimalConfig + "sprints: !!bool true\n"
	dir := writeProject(t, src, "")
	err := SetSprints(dir, false)
	if !refusesWith(err, "config.yml sprints: cannot be changed in place") || !strings.Contains(fail.As(err).Hint, "sprints: false") {
		t.Errorf("got %v", err)
	}
	if got, _ := os.ReadFile(filepath.Join(dir, File)); string(got) != src {
		t.Errorf("file changed: %q", got)
	}
}

func TestSetSprintsRefusesANonBooleanValueWithoutWriting(t *testing.T) {
	src := minimalConfig + "sprints: yes\n"
	dir := writeProject(t, src, "")
	if err := SetSprints(dir, false); err == nil {
		t.Error("got nil")
	}
	if got, _ := os.ReadFile(filepath.Join(dir, File)); string(got) != src {
		t.Errorf("file changed: %q", got)
	}
}

func TestSetSprintsRefusesAFileItCannotAppendTo(t *testing.T) {
	src := minimalConfig + "...\n"
	dir := writeProject(t, src, "")
	err := SetSprints(dir, false)
	if !refusesWith(err, "config.yml sprints: cannot be added to this file") || !strings.Contains(fail.As(err).Hint, "set sprints: false in .diskette/config.yml by hand") {
		t.Errorf("got %v", err)
	}
	if got, _ := os.ReadFile(filepath.Join(dir, File)); string(got) != src {
		t.Errorf("file changed: %q", got)
	}
}

func TestSetSprintsAppendsWithTheFilesLineEndings(t *testing.T) {
	crlf := strings.ReplaceAll(minimalConfig, "\n", "\r\n")
	for name, src := range map[string]string{"ends in a line ending": crlf, "lacks the last line ending": strings.TrimSuffix(crlf, "\r\n")} {
		dir := writeProject(t, src, "")
		if err := SetSprints(dir, false); err != nil {
			t.Fatalf("%s: %v", name, err)
		}
		want := crlf + "sprints: false\r\n"
		if got, _ := os.ReadFile(filepath.Join(dir, File)); string(got) != want {
			t.Errorf("%s: got %q, want %q", name, got, want)
		}
	}
}

// refusesWith reports whether err is a validation failure with message.
func refusesWith(err error, message string) bool {
	if err == nil {
		return false
	}
	f := fail.As(err)
	return f.Kind == fail.Validation && f.Message == message
}

func TestValidateSequenceRemote(t *testing.T) {
	for _, remote := range []string{"", "off", "origin", "my.remote_2-x"} {
		if _, err := Load(writeProject(t, minimalConfig+"sequence:\n  remote: \""+remote+"\"\n", "")); err != nil {
			t.Errorf("remote %q: unexpected error %v", remote, err)
		}
	}
	for _, remote := range []string{"origin; rm", "-x", "a/b"} {
		_, err := Load(writeProject(t, minimalConfig+"sequence:\n  remote: \""+remote+"\"\n", ""))
		if err == nil || !strings.Contains(err.Error(), "config.yml sequence.remote") {
			t.Errorf("remote %q: error %v does not name config.yml sequence.remote", remote, err)
		}
	}
}

func TestValidateServePort(t *testing.T) {
	for _, v := range []int{1, 7741, 65535} {
		cfg, err := Load(writeProject(t, minimalConfig+"serve:\n  port: "+strconv.Itoa(v)+"\n", ""))
		if err != nil {
			t.Errorf("port %d: unexpected error %v", v, err)
			continue
		}
		if cfg.Serve.Port == nil || *cfg.Serve.Port != v {
			t.Errorf("port %d: Serve.Port is %v", v, cfg.Serve.Port)
		}
	}
	for _, v := range []int{0, -1, 65536, 70000} {
		_, err := Load(writeProject(t, minimalConfig+"serve:\n  port: "+strconv.Itoa(v)+"\n", ""))
		if err == nil {
			t.Errorf("port %d: no error", v)
			continue
		}
		if f := fail.As(err); f.Kind != fail.Validation || f.Message != "config.yml serve.port: must be a port from 1 to 65535" {
			t.Errorf("port %d: error %v is not the serve.port validation error", v, err)
		}
	}
}

func TestLoadWithoutServe(t *testing.T) {
	cfg, err := Load(writeProject(t, minimalConfig, ""))
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	if cfg.Serve.Port != nil {
		t.Errorf("Serve.Port is %d, want nil", *cfg.Serve.Port)
	}
	data, err := encode(cfg)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(data), "serve") {
		t.Errorf("written config has a serve key:\n%s", data)
	}
}

func TestLoadWithoutSequence(t *testing.T) {
	cfg, err := Load(writeProject(t, minimalConfig, ""))
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	if cfg.Sequence.Remote != "" {
		t.Errorf("Sequence.Remote is %q, want empty", cfg.Sequence.Remote)
	}
	data, err := encode(cfg)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(data), "sequence") {
		t.Errorf("written config has a sequence key:\n%s", data)
	}
}

func TestHandleFrom(t *testing.T) {
	for text, want := range map[string]string{
		"John.Dionisio1": "john-dionisio1",
		"J.O'Brien+dsk":  "j-o-brien-dsk",
		"Grace Hopper":   "grace-hopper",
		"--Ada--":        "ada",
		"..":             "",
		"":               "",
	} {
		if got := HandleFrom(text); got != want {
			t.Errorf("HandleFrom(%q) = %q, want %q", text, got, want)
		}
	}
}

func TestDefaultKey(t *testing.T) {
	for folder, want := range map[string]string{
		"my-project":                        "MP",
		"my_project":                        "MP",
		"MyProject":                         "MP",
		"my project":                        "MP",
		"big-red-note-app":                  "BRNA",
		"diskette":                          "DIS",
		"go":                                "GO",
		"v2":                                "V2",
		"web2-app":                          "WA",
		"myAPI":                             "MA",
		"my--project":                       "MP",
		"-my-project-":                      "MP",
		"a-b-c-d-e-f-g-h-i-j-k-l":           "ABCDEFGHIJ",
		"café-app":                          "CA",
		"x":                                 "DEV",
		"2026-notes":                        "DEV",
		".":                                 "DEV",
		"/":                                 "DEV",
		"":                                  "DEV",
		"über":                              "DEV",
		"u\xcc\x88ber":                      "DEV",
		"super-pretty-red-indigo-neon-tool": "DEV",
	} {
		if got := DefaultKey(folder); got != want {
			t.Errorf("DefaultKey(%q) = %q, want %q", folder, got, want)
		}
	}
}

func TestMachineUserGivesALogin(t *testing.T) {
	login, _ := MachineUser()
	if login == "" && os.Getenv("USER") == "" && os.Getenv("USERNAME") == "" {
		t.Skip("no login on this machine")
	}
	if login == "" || strings.Contains(login, `\`) {
		t.Errorf("login %q is empty or holds a backslash", login)
	}
}

func TestMoveOldIgnores(t *testing.T) {
	read := func(t *testing.T, path string) string {
		t.Helper()
		data, err := os.ReadFile(path)
		if err != nil {
			t.Fatal(err)
		}
		return string(data)
	}
	t.Run("keeps the other lines and their line endings", func(t *testing.T) {
		dir := t.TempDir()
		c := &Config{Dir: dir, Root: "docs/dev", LocalKinds: []string{"progress"}}
		root := filepath.Join(dir, ".gitignore")
		if err := os.WriteFile(root, []byte("/dist\r\n/docs/dev/**/progress/*\r\n*.log\r\n/docs/dev/**/notes/*\r\n"), 0o644); err != nil {
			t.Fatal(err)
		}
		kinds, err := c.OldIgnoreKinds()
		if err != nil || !slices.Equal(kinds, []string{"progress", "notes"}) {
			t.Fatalf("OldIgnoreKinds() = %v, %v", kinds, err)
		}
		if err := c.MoveOldIgnores(); err != nil {
			t.Fatal(err)
		}
		if got := read(t, root); got != "/dist\r\n*.log\r\n" {
			t.Errorf("root .gitignore = %q", got)
		}
		if got := read(t, filepath.Join(dir, "docs", "dev", ".gitignore")); got != "**/artifacts/\n**/sdd/\n**/progress/\n**/notes/\n" {
			t.Errorf("tickets .gitignore = %q", got)
		}
		if kinds, err := c.OldIgnoreKinds(); err != nil || len(kinds) != 0 {
			t.Errorf("OldIgnoreKinds() after the move = %v, %v", kinds, err)
		}
	})
	t.Run("removes a file with nothing else in it", func(t *testing.T) {
		dir := t.TempDir()
		c := &Config{Dir: dir, Root: "docs/dev", LocalKinds: []string{"progress"}}
		root := filepath.Join(dir, ".gitignore")
		if err := os.WriteFile(root, []byte("/docs/dev/**/progress/*\n"), 0o644); err != nil {
			t.Fatal(err)
		}
		if err := c.MoveOldIgnores(); err != nil {
			t.Fatal(err)
		}
		if _, err := os.Stat(root); !errors.Is(err, fs.ErrNotExist) {
			t.Errorf("root .gitignore still exists: %v", err)
		}
	})
	t.Run("rewrites the root file when it is the tickets folder", func(t *testing.T) {
		dir := t.TempDir()
		c := &Config{Dir: dir, Root: "./", LocalKinds: []string{"progress"}}
		root := filepath.Join(dir, ".gitignore")
		if err := os.WriteFile(root, []byte("/**/progress/*\n"), 0o644); err != nil {
			t.Fatal(err)
		}
		if err := c.MoveOldIgnores(); err != nil {
			t.Fatal(err)
		}
		if got := read(t, root); got != "**/progress/\n" {
			t.Errorf("root .gitignore = %q", got)
		}
	})
	t.Run("drops a carriage return left at the end", func(t *testing.T) {
		dir := t.TempDir()
		c := &Config{Dir: dir, Root: "docs/dev", LocalKinds: []string{"progress"}}
		root := filepath.Join(dir, ".gitignore")
		if err := os.WriteFile(root, []byte("/dist\r\n/docs/dev/**/progress/*"), 0o644); err != nil {
			t.Fatal(err)
		}
		if err := c.MoveOldIgnores(); err != nil {
			t.Fatal(err)
		}
		if got := read(t, root); got != "/dist" {
			t.Errorf("root .gitignore = %q", got)
		}
	})
}
