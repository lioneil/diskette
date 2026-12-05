// Package importer turns agent-kit's tracker layout into a Diskette project in place: flat ticket files under
// <tracker>/dev/<column>/, with specs, plans, reviews, changes and artifacts in folders of their own.
package importer

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"

	"go.yaml.in/yaml/v3"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/gitseq"
	"github.com/lioneil/diskette/internal/health"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/lock"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
)

// columns are the tracker's columns, in board order. They are also the columns init writes.
var columns = []string{"backlog", "todo", "in-progress", "review", "done", "archived"}

// ticketName splits a tracker file name, <code>-<slug>.md, keeping a legacy code whole.
var ticketName = regexp.MustCompile(`^(` + store.CodePattern + `)-(.+)\.md$`)

// Result is what an import did. Paths are relative to the project folder, with / separators.
type Result struct {
	Root     string        `json:"root"`
	Tickets  int           `json:"tickets"`
	Left     []string      `json:"left"`
	Problems []api.Problem `json:"problems"`
}

type ticket struct {
	code, column string
	from, to     string
	doc          *store.Doc
}

type move struct{ from, to string }

// plan is everything an import will do, worked out before anything is written.
type plan struct {
	key     string
	tickets []*ticket
	moves   []move
	aliases mdlink.Moves // where links to a ticket under another column, left stale by the tracker, now point
	left    []string
}

// Run imports the tracker layout of the project in dir. The tracker folder is .agent-kit.md's tracker_dir, else docs.
// Without .diskette/ it initialises the project with the codes' prefix as its key and <tracker>/dev as its root.
// It holds the lock from the moment .diskette/ exists, and writes nothing when the plan is refused.
func Run(dir string) (Result, error) {
	tracker := trackerDir(dir)
	var cfg *config.Config
	if _, err := os.Stat(filepath.Join(dir, config.File)); err == nil {
		if cfg, err = config.Load(dir); err != nil {
			return Result{}, err
		}
		held, err := lock.Acquire(cfg.StateDir())
		if err != nil {
			return Result{}, err
		}
		defer held.Release()
		if err := checkEmpty(cfg); err != nil {
			return Result{}, err
		}
	}
	ticketsDir, resolved := filepath.Join(tracker, "dev"), []string{"done", "archived"}
	if cfg != nil {
		ticketsDir, resolved = cfg.TicketsDir(), cfg.Workflow.Resolved
	}
	p, err := planImport(dir, tracker, ticketsDir, resolved)
	if err != nil {
		return Result{}, err
	}
	if cfg != nil && !cfg.HasKey(p.key) {
		message := fmt.Sprintf("the project key is %s but the tracker codes start with %s", cfg.Project.Key, p.key)
		if keys := cfg.Keys(); len(keys) > 1 {
			message = fmt.Sprintf("the project keys are %s but the tracker codes start with %s", strings.Join(keys, " and "), p.key)
		}
		return Result{}, fail.New(fail.Validation, message, "")
	}
	if cfg == nil {
		root, err := filepath.Rel(dir, ticketsDir)
		if err != nil {
			return Result{}, err
		}
		if cfg, err = config.InitAt(dir, p.key, "", filepath.ToSlash(root)); err != nil {
			return Result{}, err
		}
		held, err := lock.Acquire(cfg.StateDir())
		if err != nil {
			return Result{}, err
		}
		defer held.Release()
	}
	if err := p.apply(cfg, tracker); err != nil {
		return Result{}, err
	}
	if _, err := health.Rerank(cfg); err != nil {
		return Result{}, err
	}
	ix, err := index.Open(cfg)
	if err != nil {
		return Result{}, err
	}
	defer ix.Close()
	if err := ix.Reset(); err != nil {
		return Result{}, err
	}
	if _, err := ix.Refresh(); err != nil {
		return Result{}, err
	}
	// An import in a git repository sets up the merge driver as init does, so the scan below finds it in place.
	if err := gitseq.InstallDriver(dir); err != nil {
		return Result{}, err
	}
	problems, err := health.Scan(cfg)
	if err != nil {
		return Result{}, err
	}
	out := Result{Root: cfg.Root, Tickets: len(p.tickets), Left: []string{}, Problems: problems}
	for _, path := range p.left {
		out.Left = append(out.Left, rel(dir, path))
	}
	if out.Problems == nil {
		out.Problems = []api.Problem{}
	}
	return out, nil
}

func rel(dir, path string) string {
	r, err := filepath.Rel(dir, path)
	if err != nil {
		return path
	}
	return filepath.ToSlash(r)
}

// trackerDir is .agent-kit.md's tracker_dir, or docs when it names none.
func trackerDir(dir string) string {
	if d, err := store.Read(filepath.Join(dir, ".agent-kit.md")); err == nil && d.Get("tracker_dir") != "" {
		return filepath.Join(dir, filepath.FromSlash(d.Get("tracker_dir")))
	}
	return filepath.Join(dir, "docs")
}

// checkEmpty refuses a project that already holds a Diskette ticket.
func checkEmpty(cfg *config.Config) error {
	files, err := store.TicketFiles(cfg.TicketsDir(), cfg.Workflow.Columns)
	if err != nil {
		return err
	}
	if len(files) > 0 {
		return fail.New(fail.Validation, "this project already has diskette tickets", "import runs once, into a project with no tickets")
	}
	return nil
}

// planImport reads the tracker layout and works out every move and frontmatter change, refusing a ticket that fails
// to parse, codes with more than one prefix, and a move onto a path that exists.
func planImport(dir, tracker, ticketsDir string, resolved []string) (*plan, error) {
	dev := filepath.Join(tracker, "dev")
	p := &plan{aliases: mdlink.Moves{}}
	for _, column := range columns {
		entries, err := os.ReadDir(filepath.Join(dev, column))
		if err != nil && !errors.Is(err, fs.ErrNotExist) {
			return nil, err
		}
		for _, e := range entries {
			from := filepath.Join(dev, column, e.Name())
			m := ticketName.FindStringSubmatch(e.Name())
			if e.IsDir() || m == nil {
				if strings.HasSuffix(e.Name(), ".md") {
					p.left = append(p.left, from)
				}
				continue
			}
			to := filepath.Join(ticketsDir, column, m[1], store.FileName(m[1], m[2]))
			p.tickets = append(p.tickets, &ticket{code: m[1], column: column, from: from, to: to})
			p.moves = append(p.moves, move{from, to})
		}
	}
	if len(p.tickets) == 0 {
		return nil, fail.New(fail.Validation, "no tracker tickets under "+rel(dir, dev), "run diskette import in the folder that holds the tracker layout")
	}
	if err := p.checkPrefix(); err != nil {
		return nil, err
	}
	others, err := os.ReadDir(dev)
	if err != nil {
		return nil, err
	}
	for _, e := range others {
		if !e.IsDir() || e.Name() == "artifacts" || slices.Contains(columns, e.Name()) {
			continue
		}
		err := filepath.WalkDir(filepath.Join(dev, e.Name()), func(path string, d fs.DirEntry, err error) error {
			if err == nil && !d.IsDir() {
				p.left = append(p.left, path)
			}
			return err
		})
		if err != nil {
			return nil, err
		}
	}
	byCode := map[string]*ticket{}
	for _, t := range p.tickets {
		if byCode[t.code] == nil {
			byCode[t.code] = t
		}
		for _, column := range columns {
			if alias := filepath.Join(dev, column, filepath.Base(t.from)); column != t.column {
				p.aliases[alias] = t.to
			}
		}
		if err := frontmatter(dir, t, slices.Contains(resolved, t.column)); err != nil {
			return nil, err
		}
	}
	for _, folder := range []struct{ name, kind string }{{"specs", "spec"}, {"plan", "plan"}, {"reviews", ""}, {"changes", ""}} {
		if err := p.planDocs(filepath.Join(tracker, folder.name), folder.kind, byCode); err != nil {
			return nil, err
		}
	}
	if err := p.planArtifacts(filepath.Join(dev, "artifacts"), byCode); err != nil {
		return nil, err
	}
	return p, p.checkTargets(dir)
}

// checkPrefix refuses codes that do not all share the first code's prefix, the text before its first -.
func (p *plan) checkPrefix() error {
	key, _, _ := strings.Cut(p.tickets[0].code, "-")
	var differ []string
	for _, t := range p.tickets {
		if prefix, _, _ := strings.Cut(t.code, "-"); prefix != key {
			differ = append(differ, t.code)
		}
	}
	if len(differ) > 0 {
		return fail.New(fail.Validation, fmt.Sprintf("every code must start with %s-, and these do not: %s", key, strings.Join(differ, ", ")), "")
	}
	p.key = key
	return nil
}

// frontmatter defaults a ticket's type to feature and stamps created, updated and, in a resolved column, resolved,
// from the file's first and last git commits, or its modification time. A key already set is kept as written.
func frontmatter(dir string, t *ticket, resolved bool) error {
	d, err := readTicket(t.from)
	if errors.Is(err, store.ErrNoFrontmatter) {
		return fail.New(fail.Validation, rel(dir, t.from)+" has no frontmatter block", "fix it, then import again")
	}
	if err != nil {
		return err
	}
	first, last, ok := store.GitDates(t.from)
	if !ok {
		info, err := os.Stat(t.from)
		if err != nil {
			return err
		}
		first, last = info.ModTime(), info.ModTime()
	}
	if d.Get("type") == "" {
		d.Set("type", "feature")
	}
	stamps := []struct {
		key  string
		when time.Time
		set  bool
	}{{"created", first, true}, {"updated", last, true}, {"resolved", last, resolved}}
	for _, s := range stamps {
		if s.set && d.Get(s.key) == "" {
			d.SetTime(s.key, s.when.Format(time.RFC3339))
		}
	}
	if _, err := d.Bytes(); err != nil {
		return fail.New(fail.Validation, rel(dir, t.from)+": "+fail.As(err).Message, fail.As(err).Hint)
	}
	t.doc = d
	return nil
}

// frontmatterLine is a top-level key: value line of a tracker ticket's frontmatter.
var frontmatterLine = regexp.MustCompile(`^([A-Za-z0-9_.-]+):(.*)$`)

// readTicket reads a tracker ticket file. The tracker reads each frontmatter line as key: value with the value the plain
// text after the first colon, so a line whose value YAML reads as anything else, such as "title: [Branding] Add icons"
// or "title: Fix bug #42", is single-quoted first and reads back as written.
func readTicket(path string) (*store.Doc, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	text := strings.ReplaceAll(string(data), "\r\n", "\n")
	front, rest, ok := strings.Cut(strings.TrimPrefix(text, "---\n"), "\n---")
	if ok && strings.HasPrefix(text, "---\n") {
		lines := strings.Split(front, "\n")
		for i, line := range lines {
			m := frontmatterLine.FindStringSubmatch(line)
			if m == nil {
				continue
			}
			if value := strings.TrimSpace(m[2]); value != "" && !readsAsWritten(line, value) {
				lines[i] = m[1] + ": '" + strings.ReplaceAll(value, "'", "''") + "'"
			}
		}
		text = "---\n" + strings.Join(lines, "\n") + "\n---" + rest
	}
	return store.Parse([]byte(text))
}

// readsAsWritten reports whether YAML reads the line as a single scalar whose text is value.
func readsAsWritten(line, value string) bool {
	var node yaml.Node
	if yaml.Unmarshal([]byte(line), &node) != nil || len(node.Content) != 1 || len(node.Content[0].Content) != 2 {
		return false
	}
	scalar := node.Content[0].Content[1]
	return scalar.Kind == yaml.ScalarNode && scalar.Value == value
}

// planDocs moves each <code>-<slug>.md in folder to its ticket's folder, as <code>-<kind>-<slug>.md, or under its own
// name when kind is empty. A file whose code has no ticket stays and is listed; a README.md is left for the clean up.
func (p *plan) planDocs(folder, kind string, byCode map[string]*ticket) error {
	entries, err := os.ReadDir(folder)
	if errors.Is(err, fs.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	for _, e := range entries {
		from := filepath.Join(folder, e.Name())
		if e.IsDir() || e.Name() == "README.md" || !strings.HasSuffix(e.Name(), ".md") {
			continue
		}
		m := ticketName.FindStringSubmatch(e.Name())
		if m == nil || byCode[m[1]] == nil {
			p.left = append(p.left, from)
			continue
		}
		name := e.Name()
		if kind != "" {
			name = store.DocFileName(m[1], kind, m[2])
		}
		p.moves = append(p.moves, move{from, filepath.Join(filepath.Dir(byCode[m[1]].to), name)})
	}
	return nil
}

// planArtifacts moves each dev/artifacts/<code>/ folder to <code>/artifacts/ in its ticket's folder.
func (p *plan) planArtifacts(folder string, byCode map[string]*ticket) error {
	entries, err := os.ReadDir(folder)
	if errors.Is(err, fs.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	for _, e := range entries {
		from := filepath.Join(folder, e.Name())
		if !e.IsDir() {
			continue
		}
		if t := byCode[e.Name()]; t != nil {
			p.moves = append(p.moves, move{from, filepath.Join(filepath.Dir(t.to), "artifacts")})
		} else {
			p.left = append(p.left, from)
		}
	}
	return nil
}

// checkTargets refuses a move onto a path that exists or that another move takes.
func (p *plan) checkTargets(dir string) error {
	taken := map[string]bool{}
	for _, m := range p.moves {
		if _, err := os.Stat(m.to); err == nil || taken[m.to] {
			return fail.New(fail.Validation, rel(dir, m.to)+" already exists", "move it out of the way, then import again")
		}
		taken[m.to] = true
	}
	return nil
}

// apply carries out the plan: the renames in order, the ticket frontmatter, the links of the moved files and of every
// Markdown file under the tracker folder and the tickets root that links into a moved path, the links to the files and
// folders the clean up deletes, the sequence, and the clean up of the tracker's own files.
func (p *plan) apply(cfg *config.Config, tracker string) error {
	moves := mdlink.Moves{}
	for _, m := range p.moves {
		if err := os.MkdirAll(filepath.Dir(m.to), 0o755); err != nil {
			return err
		}
		if err := store.Rename(m.from, m.to); err != nil {
			return err
		}
		moves[m.from] = m.to
	}
	for _, t := range p.tickets {
		data, err := t.doc.Bytes()
		if err != nil {
			return err
		}
		if _, err := store.Write(t.to, data, ""); err != nil {
			return err
		}
	}
	files, err := mdlink.Files(tracker, cfg.TicketsDir())
	if err != nil {
		return err
	}
	sources, err := mdlink.Sources(files, append(moves.From(), p.aliases.From()...))
	if err != nil {
		return err
	}
	moved, err := mdlink.Files(moves.To()...)
	if err != nil {
		return err
	}
	if _, failed := mdlink.RewriteFiles(append(sources, moved...), moves, p.aliases); len(failed) > 0 {
		return fmt.Errorf("links in %s were not rewritten: %w", rel(cfg.Dir, failed[0].Path), failed[0].Err)
	}
	removed, folders, err := cleanUpPaths(tracker)
	if err != nil {
		return err
	}
	if err := unlink(files, slices.Concat(removed, emptied(removed, folders))); err != nil {
		return err
	}
	if err := p.sequence(cfg, filepath.Join(tracker, "dev")); err != nil {
		return err
	}
	return cleanUp(removed, folders)
}

// unlink replaces each link to a file or folder the clean up deletes by the link's text, or an image's alt text, so no
// link is left pointing at something that is gone.
func unlink(files, removed []string) error {
	sources, err := mdlink.Sources(files, removed)
	if err != nil {
		return err
	}
	for _, file := range sources {
		data, err := os.ReadFile(file)
		if err != nil {
			return err
		}
		text, changed := mdlink.Unlink(string(data), filepath.Dir(file), func(path string) bool { return slices.Contains(removed, path) })
		if !changed {
			continue
		}
		if _, err := store.Write(file, []byte(text), store.HashBytes(data)); err != nil {
			return err
		}
	}
	return nil
}

// emptied lists the folders that hold nothing but removed files, the ones the clean up deletes.
func emptied(removed, folders []string) []string {
	var out []string
	for _, folder := range folders {
		entries, err := os.ReadDir(folder)
		if err != nil {
			continue
		}
		if !slices.ContainsFunc(entries, func(e fs.DirEntry) bool { return !slices.Contains(removed, filepath.Join(folder, e.Name())) }) {
			out = append(out, folder)
		}
	}
	return out
}

// sequence sets the counter of the tracker's key in .diskette/sequence to the largest of itself, dev/_sequence and the
// highest KEY-<digits> code, and keeps the counters of the other keys.
func (p *plan) sequence(cfg *config.Config, dev string) error {
	pattern := regexp.MustCompile(`^` + regexp.QuoteMeta(p.key) + `-([0-9]+)$`)
	n := 0
	for _, t := range p.tickets {
		if m := pattern.FindStringSubmatch(t.code); m != nil {
			v, _ := strconv.Atoi(m[1])
			n = max(n, v)
		}
	}
	if data, err := os.ReadFile(filepath.Join(dev, "_sequence")); err == nil {
		v, _ := strconv.Atoi(strings.TrimSpace(string(data)))
		n = max(n, v)
	}
	path := filepath.Join(cfg.StateDir(), "sequence")
	counters, _ := store.ReadSequence(path, cfg.Project.Key)
	counters[p.key] = max(n, counters[p.key])
	return store.WriteSequence(path, cfg.Project.Key, cfg.Keys(), counters)
}

// cleanUpPaths lists what the clean up deletes: the tracker's generated board, its sequence, header and column notes,
// and the READMEs and artifacts .gitignore of the folders the import empties; then those folders.
func cleanUpPaths(tracker string) ([]string, []string, error) {
	dev := filepath.Join(tracker, "dev")
	files := []string{filepath.Join(tracker, "DEVELOPMENT.md"), filepath.Join(dev, "_sequence"), filepath.Join(dev, "_index_header.md"), filepath.Join(dev, "artifacts", "README.md"), filepath.Join(dev, "artifacts", ".gitignore")}
	entries, err := os.ReadDir(dev)
	if err != nil {
		return nil, nil, err
	}
	for _, e := range entries {
		if ok, _ := filepath.Match("_*_note.md", e.Name()); ok {
			files = append(files, filepath.Join(dev, e.Name()))
		}
	}
	folders := []string{filepath.Join(dev, "artifacts")}
	for _, name := range []string{"specs", "plan", "reviews", "changes"} {
		files = append(files, filepath.Join(tracker, name, "README.md"))
		folders = append(folders, filepath.Join(tracker, name))
	}
	return files, folders, nil
}

// cleanUp deletes the files, then each of the folders that is left empty.
func cleanUp(files, folders []string) error {
	for _, f := range files {
		if err := os.Remove(f); err != nil && !errors.Is(err, fs.ErrNotExist) {
			return err
		}
	}
	for _, f := range folders {
		if entries, err := os.ReadDir(f); err == nil && len(entries) == 0 {
			if err := os.Remove(f); err != nil {
				return err
			}
		}
	}
	return nil
}
