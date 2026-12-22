// Package health finds the problems doctor and check report by reading the files directly, never the index, and
// repairs the ones that have one right answer. It takes no lock: the caller holds it.
package health

import (
	"errors"
	"fmt"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"slices"
	"sort"
	"strconv"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/gitseq"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
)

// Kinds are the kinds of problem, in the order they are reported and fixed.
var Kinds = []string{"parse", "split", "duplicate", "orphan", "sprint", "sequence", "gitattributes", "merge-driver", "gitignore", "link", "reference", "priority", "order"}

// finding is a problem with what a fix needs: the absolute paths behind Paths and, for a link, its target.
type finding struct {
	api.Problem
	abs     []string
	target  string
	ignored []string // folders whose files a link must not be pointed at
}

// Scan reads the files and returns every problem, in the order of Kinds.
func Scan(cfg *config.Config) ([]api.Problem, error) {
	found, err := scan(cfg)
	out := make([]api.Problem, len(found))
	for i, f := range found {
		out[i] = f.Problem
	}
	return out, err
}

type scanner struct {
	cfg     *config.Config
	folders map[string][]string   // code to its folders, in column order
	files   map[string][]string   // code to its ticket files
	tickets map[string]*store.Doc // ticket file to its doc, for the files that parse
	ignored []string              // folders beside a ticket's own folder that hold only files git ignores
	found   []finding
}

func scan(cfg *config.Config) ([]finding, error) {
	s := &scanner{cfg: cfg, folders: map[string][]string{}, files: map[string][]string{}, tickets: map[string]*store.Doc{}}
	for _, step := range []func() error{s.read, s.sprints, s.sequence, s.mergeDriver, s.gitignore, s.links} {
		if err := step(); err != nil {
			return nil, err
		}
	}
	s.copies()
	s.references()
	s.priorities()
	s.orders()
	sort.SliceStable(s.found, func(i, j int) bool {
		return slices.Index(Kinds, s.found[i].Kind) < slices.Index(Kinds, s.found[j].Kind)
	})
	return s.found, nil
}

func (s *scanner) rel(path string) string {
	r, err := filepath.Rel(s.cfg.Dir, path)
	if err != nil {
		return path
	}
	return filepath.ToSlash(r)
}

func (s *scanner) add(kind, code, message string, paths ...string) *finding {
	f := finding{Problem: api.Problem{Kind: kind, Code: code, Message: message}, abs: paths}
	for _, p := range paths {
		f.Paths = append(f.Paths, s.rel(p))
	}
	s.found = append(s.found, f)
	return &s.found[len(s.found)-1]
}

// parseProblem records a file that fails to parse, or that was read line by line and cannot be written back.
func (s *scanner) parseProblem(code, path string, err error) {
	why := "has frontmatter that is not valid YAML"
	if errors.Is(err, store.ErrNoFrontmatter) {
		why = "has no frontmatter block"
	}
	s.add("parse", code, s.rel(path)+" "+why, path)
}

// readDoc reads a file, and returns nil after recording a parse problem when it fails to parse or cannot be rewritten.
func (s *scanner) readDoc(code, path string) *store.Doc {
	d, err := store.Read(path)
	if err == nil {
		_, err = d.Bytes()
	}
	if err != nil {
		s.parseProblem(code, path, err)
		return nil
	}
	return d
}

// read lists the ticket folders and files and reads every ticket and comment file.
func (s *scanner) read() error {
	folders, err := store.TicketFolders(s.cfg.TicketsDir(), s.cfg.Workflow.Columns)
	if err != nil {
		return err
	}
	for _, folder := range folders {
		code := filepath.Base(folder)
		s.folders[code] = append(s.folders[code], folder)
	}
	files, err := store.TicketFiles(s.cfg.TicketsDir(), s.cfg.Workflow.Columns)
	if err != nil {
		return err
	}
	for _, path := range files {
		code := filepath.Base(filepath.Dir(path))
		s.files[code] = append(s.files[code], path)
	}
	s.skipIgnored()
	for _, folder := range folders {
		if slices.Contains(s.ignored, folder) {
			continue
		}
		code := filepath.Base(folder)
		comments, err := os.ReadDir(filepath.Join(folder, "comments"))
		if err != nil && !errors.Is(err, os.ErrNotExist) {
			return err
		}
		for _, c := range comments {
			if !c.IsDir() && strings.HasSuffix(c.Name(), ".md") {
				s.readDoc(code, filepath.Join(folder, "comments", c.Name()))
			}
		}
	}
	for _, path := range files {
		if d := s.readDoc(filepath.Base(filepath.Dir(path)), path); d != nil {
			s.tickets[path] = d
		}
	}
	return nil
}

// skipIgnored takes out of folders each one that holds only files git ignores while another folder of its code holds
// the ticket. A branch switch leaves such a folder behind, and its files belong to the ticket on the other branch.
func (s *scanner) skipIgnored() {
	for code, folders := range s.folders {
		if len(folders) < 2 || len(s.files[code]) == 0 {
			continue
		}
		s.folders[code] = slices.DeleteFunc(folders, func(folder string) bool {
			skip := !store.HoldsTicket(folder) && store.OnlyIgnored(s.cfg.Dir, folder)
			if skip {
				s.ignored = append(s.ignored, folder)
			}
			return skip
		})
	}
}

// codes lists the codes of every ticket folder, in code order.
func (s *scanner) codes() []string {
	out := make([]string, 0, len(s.folders))
	for code := range s.folders {
		out = append(out, code)
	}
	sort.Slice(out, func(i, j int) bool { return store.CodeLess(out[i], out[j]) })
	return out
}

func subject(code, path string) string {
	return strings.TrimSuffix(strings.TrimPrefix(filepath.Base(path), code+"-ticket-"), ".md")
}

// copies finds codes held by two ticket files with different subjects, codes whose folder is in two columns as copies
// of one ticket, and folders that hold no ticket file of a code with no ticket anywhere.
func (s *scanner) copies() {
	for _, code := range s.codes() {
		folders, files := s.folders[code], s.files[code]
		subjects := map[string]bool{}
		for _, f := range files {
			subjects[subject(code, f)] = true
		}
		switch {
		case len(subjects) > 1:
			s.add("duplicate", code, fmt.Sprintf("%d tickets share this code", len(files)), files...)
		case len(folders) > 1 && len(files) > 0:
			columns := make([]string, len(folders))
			for i, f := range folders {
				columns[i] = filepath.Base(filepath.Dir(f))
			}
			s.add("split", code, "is in "+strings.Join(columns, " and "), folders...)
		case len(files) == 0:
			for _, f := range folders {
				s.add("orphan", code, s.rel(f)+" holds no ticket file", f)
			}
		}
	}
}

// sprints reads every sprint file and finds more than one active sprint.
func (s *scanner) sprints() error {
	dir := filepath.Join(s.cfg.TicketsDir(), "sprints")
	entries, err := os.ReadDir(dir)
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	var codes, paths []string
	for _, e := range entries {
		code, ok := store.SprintCode(e.Name())
		if !ok || e.IsDir() {
			continue
		}
		path := filepath.Join(dir, e.Name())
		if d := s.readDoc(code, path); d != nil && d.Get("state") == "active" {
			codes, paths = append(codes, code), append(paths, path)
		}
	}
	if len(codes) > 1 {
		s.add("sprint", "", strings.Join(codes, " and ")+" are active at once", paths...)
	}
	return nil
}

// sequence finds a counter in .diskette/sequence that is lower than the highest KEY-<digits> code of its key.
func (s *scanner) sequence() error {
	path := filepath.Join(s.cfg.StateDir(), "sequence")
	counters, err := store.ReadSequence(path, s.cfg.Project.Key)
	if errors.Is(err, store.ErrBadSequence) {
		counters = map[string]int{}
	} else if err != nil {
		return err
	}
	codes, keys := s.codes(), s.cfg.Keys()
	for _, key := range keys {
		n := counters[key]
		top, code := highest(key, codes)
		if top <= n {
			continue
		}
		if len(keys) == 1 {
			s.add("sequence", code, fmt.Sprintf(".diskette/sequence is %d, below %s", n, code), path)
		} else {
			s.add("sequence", code, fmt.Sprintf(".diskette/sequence has %s at %d, below %s", key, n, code), path)
		}
	}
	return nil
}

// mergeDriver finds a project in a git repository whose .gitattributes has no line for the sequence file, or whose
// clone has no merge driver entry. It finds nothing outside a git repository.
func (s *scanner) mergeDriver() error {
	attributes, entry, err := gitseq.DriverProblems(s.cfg.Dir)
	if err != nil {
		return err
	}
	if attributes {
		s.add("gitattributes", "", ".gitattributes has no merge driver line for .diskette/sequence", filepath.Join(s.cfg.Dir, ".gitattributes"))
	}
	if entry {
		config, err := gitseq.ConfigPath(s.cfg.Dir)
		if err != nil {
			return err
		}
		if !filepath.IsAbs(config) {
			config = filepath.Join(s.cfg.Dir, config)
		}
		s.add("merge-driver", "", "this clone has no diskette-sequence merge driver; diskette doctor --fix adds it", config)
	}
	return nil
}

// gitignore finds the root .gitignore lines older diskette wrote for local ticket folders, which now belong in the
// tickets folder's .gitignore.
func (s *scanner) gitignore() error {
	kinds, err := s.cfg.OldIgnoreKinds()
	if err != nil || len(kinds) == 0 {
		return err
	}
	message := ".gitignore has the old lines for local ticket folders; diskette doctor --fix rewrites them"
	if !s.cfg.TicketsAtRoot() {
		message = ".gitignore has the old lines for local ticket folders; diskette doctor --fix moves them to " +
			path.Join(s.rel(s.cfg.TicketsDir()), ".gitignore")
	}
	s.add("gitignore", "", message, filepath.Join(s.cfg.Dir, ".gitignore"))
	return nil
}

// highest returns the highest number among the KEY-<digits> codes, with its code. Legacy codes do not count.
func highest(key string, codes []string) (int, string) {
	pattern := regexp.MustCompile(`^` + regexp.QuoteMeta(key) + `-([0-9]+)$`)
	top, code := 0, ""
	for _, c := range codes {
		if m := pattern.FindStringSubmatch(c); m != nil {
			if n, _ := strconv.Atoi(m[1]); n > top {
				top, code = n, c
			}
		}
	}
	return top, code
}

// links finds relative links in the scanned files that point at a path that does not exist. It leaves out the files in
// an ignored folder, whose links are right on the branch that has the ticket there.
func (s *scanner) links() error {
	files, err := mdlink.Files(s.cfg.LinkRoots()...)
	if err != nil {
		return err
	}
	for _, file := range files {
		if within(file, s.ignored) {
			continue
		}
		data, err := os.ReadFile(file)
		if err != nil {
			return err
		}
		for _, l := range mdlink.Find(string(data)) {
			p, _ := mdlink.Split(l.Target)
			if !mdlink.IsRelative(l.Target) || p == "" {
				continue
			}
			if _, err := os.Stat(filepath.Join(filepath.Dir(file), filepath.FromSlash(unescape(p)))); errors.Is(err, os.ErrNotExist) {
				f := s.add("link", "", l.Target+" does not exist", file)
				f.target, f.ignored = l.Target, s.ignored
			}
		}
	}
	return nil
}

// within reports whether the file at path is in one of folders.
func within(path string, folders []string) bool {
	return slices.ContainsFunc(folders, func(folder string) bool {
		return strings.HasPrefix(path, folder+string(filepath.Separator))
	})
}

// unescape percent-decodes the path of a link target, and keeps the raw path when it does not decode.
func unescape(p string) string {
	if decoded, err := url.PathUnescape(p); err == nil {
		return decoded
	}
	return p
}

// ticketPaths lists the paths of the ticket files that parsed, sorted.
func (s *scanner) ticketPaths() []string {
	paths := make([]string, 0, len(s.tickets))
	for path := range s.tickets {
		paths = append(paths, path)
	}
	sort.Strings(paths)
	return paths
}

// references finds a parent or a link that names a code with no ticket.
func (s *scanner) references() {
	for _, path := range s.ticketPaths() {
		d, code := s.tickets[path], filepath.Base(filepath.Dir(path))
		if parent := d.Get("parent"); parent != "" && len(s.files[parent]) == 0 {
			s.add("reference", code, "parent "+parent+" has no ticket", path)
		}
		links := d.GetLinks()
		for _, kind := range store.LinkKinds {
			for _, target := range links[kind] {
				if len(s.files[target]) == 0 {
					s.add("reference", code, kind+" "+target+" has no ticket", path)
				}
			}
		}
	}
}

// priorities finds a ticket file that holds a priority name that was renamed, such as Highest for Critical.
func (s *scanner) priorities() {
	for _, path := range s.ticketPaths() {
		old := s.tickets[path].Get("priority")
		if now, renamed := store.RenamedPriorities[old]; renamed {
			s.add("priority", filepath.Base(filepath.Dir(path)), old+" is now "+now, path)
		}
	}
}

// orders finds ticket files that still hold the retired order: key and ticket files that share a rank with another
// file. A code held by more than one file is left out, since it is reported as a duplicate or a split.
func (s *scanner) orders() {
	var held, shared []string
	ranked := map[int][]string{}
	for _, path := range s.ticketPaths() {
		if len(s.files[filepath.Base(filepath.Dir(path))]) > 1 {
			continue
		}
		d := s.tickets[path]
		if d.GetInt("order") != nil {
			held = append(held, path)
		}
		if rank := d.GetInt("rank"); rank != nil {
			ranked[*rank] = append(ranked[*rank], path)
		}
	}
	for _, paths := range ranked {
		if len(paths) > 1 {
			shared = append(shared, paths...)
		}
	}
	sort.Strings(shared)
	if len(held) > 0 {
		verb := "hold"
		if len(held) == 1 {
			verb = "holds"
		}
		s.add("order", "", fmt.Sprintf("%s %s order:, which is retired; run diskette doctor --fix", counted(len(held), "ticket"), verb), held[0])
	}
	if len(shared) > 0 {
		s.add("order", "", fmt.Sprintf("%d tickets share a rank with another ticket; run diskette doctor --fix", len(shared)), shared[0])
	}
}
