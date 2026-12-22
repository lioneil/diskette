package domain

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/store"
)

// SprintInput is a new sprint. Start and End are YYYY-MM-DD dates and may be empty.
type SprintInput struct {
	Name, Goal, Start, End string
}

// SprintEdit names the sprint fields to change. A nil field is left as it is; an empty Goal, Start or End clears the
// field.
type SprintEdit struct {
	Name, Goal, Start, End *string
	// ExpectedHash, when set, must match the sprint file's current hash or the edit is refused as a conflict.
	ExpectedHash string
}

func (s *Service) sprintsDir() string { return filepath.Join(s.cfg.TicketsDir(), "sprints") }

// sprints loads every sprint file, in code order.
func (s *Service) sprints() ([]*store.Sprint, error) {
	entries, err := os.ReadDir(s.sprintsDir())
	if errors.Is(err, fs.ErrNotExist) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var out []*store.Sprint
	for _, e := range entries {
		if _, ok := store.SprintCode(e.Name()); !ok || e.IsDir() {
			continue
		}
		path := filepath.Join(s.sprintsDir(), e.Name())
		sp, err := store.LoadSprint(path)
		if err != nil {
			return nil, fail.New(fail.Validation, fmt.Sprintf("cannot read %s: %v", s.rel(path), err), "fix its frontmatter by hand")
		}
		out = append(out, sp)
	}
	sort.Slice(out, func(i, j int) bool { return store.CodeLess(out[i].Code, out[j].Code) })
	return out, nil
}

// sprint finds a sprint by its code, or the active sprint for "current".
func (s *Service) sprint(ref string) (*store.Sprint, error) {
	all, err := s.sprints()
	if err != nil {
		return nil, err
	}
	codes := make([]string, 0, len(all))
	for _, sp := range all {
		if sp.Code == ref || (ref == "current" && sp.Doc.Get("state") == "active") {
			return sp, nil
		}
		codes = append(codes, sp.Code)
	}
	if ref == "current" {
		return nil, fail.New(fail.Validation, "no active sprint", "run diskette sprint start SPRINT")
	}
	hint := fail.Suggest(ref, codes)
	if hint == "" {
		hint = "run diskette sprint list"
	}
	return nil, fail.New(fail.NotFound, "no sprint "+ref, hint)
}

// active returns the active sprint, or nil when no sprint is active.
func (s *Service) active() (*store.Sprint, error) {
	all, err := s.sprints()
	if err != nil {
		return nil, err
	}
	for _, sp := range all {
		if sp.Doc.Get("state") == "active" {
			return sp, nil
		}
	}
	return nil, nil
}

// checkActiveWritable fails when the active sprint file cannot be loaded or rewritten. It runs before a write
// because a change made first could not be logged in that file afterwards.
func (s *Service) checkActiveWritable() error {
	sp, err := s.active()
	if err != nil || sp == nil {
		return err
	}
	if _, err := sp.Doc.Bytes(); err != nil {
		f := fail.As(err)
		return fail.New(fail.Validation, s.rel(sp.Path)+": "+f.Message, f.Hint)
	}
	return nil
}

// SprintCode resolves a sprint reference, a code or "current", to the sprint's code.
func (s *Service) SprintCode(ref string) (string, error) {
	sp, err := s.sprint(ref)
	if err != nil {
		return "", err
	}
	return sp.Code, nil
}

// members lists the tickets whose sprint field names code, in every column, by code.
func (s *Service) members(code string) ([]api.Ticket, error) {
	tickets, err := s.ix.List(index.Query{Sprints: []string{code}, All: true})
	if err != nil {
		return nil, err
	}
	sort.Slice(tickets, func(i, j int) bool { return store.CodeLess(tickets[i].Code, tickets[j].Code) })
	return tickets, nil
}

func pointsOf(p *int) int {
	if p == nil {
		return 0
	}
	return *p
}

func sumPoints(entries []api.SprintEntry) int {
	n := 0
	for _, e := range entries {
		n += pointsOf(e.Points)
	}
	return n
}

// view loads a sprint with its points, and with full set its body and tickets too.
func (s *Service) view(ref string, full bool) (api.Sprint, error) {
	sp, err := s.sprint(ref)
	if err != nil {
		return api.Sprint{}, err
	}
	out := sp.API(s.cfg.Dir)
	members, err := s.members(sp.Code)
	if err != nil {
		return api.Sprint{}, err
	}
	if out.State == "closed" {
		out.DonePoints = sumPoints(out.Completed)
		out.ScopePoints = out.DonePoints + sumPoints(out.Moved)
	} else {
		for _, t := range members {
			out.ScopePoints += pointsOf(t.Points)
			if s.cfg.IsResolved(t.Column) {
				out.DonePoints += pointsOf(t.Points)
			}
		}
	}
	if full {
		out.Body = strings.TrimPrefix(sp.Doc.Body, "\n")
		for i := range members {
			members[i].Body = ""
		}
		out.Tickets = members
	}
	return out, nil
}

func (s *Service) writeSprint(sp *store.Sprint) error {
	data, err := sp.Doc.Bytes()
	if err != nil {
		return err
	}
	_, err = store.Write(sp.Path, data, sp.Doc.Hash)
	return err
}

// SprintList lists every sprint as its file holds it, in code order, with no points or tickets filled in. It writes
// nothing, where Sprints first logs scope changes.
func (s *Service) SprintList() ([]api.Sprint, error) {
	all, err := s.sprints()
	if err != nil {
		return nil, err
	}
	out := make([]api.Sprint, 0, len(all))
	for _, sp := range all {
		out = append(out, sp.API(s.cfg.Dir))
	}
	return out, nil
}

// Sprints lists every sprint with its points. Like every sprint command it first logs any scope change of the
// active sprint that its file does not record yet.
func (s *Service) Sprints() ([]api.Sprint, error) {
	if err := s.mutate(func() error { return nil }); err != nil {
		return nil, err
	}
	all, err := s.sprints()
	if err != nil {
		return nil, err
	}
	out := make([]api.Sprint, 0, len(all))
	for _, sp := range all {
		v, err := s.view(sp.Code, false)
		if err != nil {
			return nil, err
		}
		out = append(out, v)
	}
	return out, nil
}

// Sprint returns one sprint with its body and tickets, after logging any unlogged scope change.
func (s *Service) Sprint(ref string) (api.Sprint, error) {
	if err := s.mutate(func() error { return nil }); err != nil {
		return api.Sprint{}, err
	}
	return s.view(ref, true)
}

// NewSprint writes a planned sprint numbered one past the highest sprint number in use.
func (s *Service) NewSprint(in SprintInput) (api.Sprint, error) {
	if strings.TrimSpace(in.Name) == "" {
		return api.Sprint{}, fail.New(fail.Validation, "sprint name is required", "")
	}
	if err := first(checkDate("start", in.Start), checkDate("end", in.End)); err != nil {
		return api.Sprint{}, err
	}
	if in.Start != "" && in.End != "" && in.End < in.Start {
		return api.Sprint{}, fail.New(fail.Validation, "end "+in.End+" is before start "+in.Start, "")
	}
	var code string
	err := s.mutate(func() error {
		all, err := s.sprints()
		if err != nil {
			return err
		}
		n := 0
		for _, sp := range all {
			number, _ := strconv.Atoi(strings.TrimPrefix(sp.Code, store.SprintPrefix))
			n = max(n, number)
		}
		code = fmt.Sprintf("%s%04d", store.SprintPrefix, n+1)
		d := store.NewDoc(store.SprintBody(in.Goal))
		d.Set("name", in.Name)
		d.Set("state", "planned")
		d.SetTime("start", in.Start)
		d.SetTime("end", in.End)
		data, err := d.Bytes()
		if err != nil {
			return err
		}
		if err := os.MkdirAll(s.sprintsDir(), 0o755); err != nil {
			return err
		}
		_, err = store.Write(filepath.Join(s.sprintsDir(), store.SprintFileName(code, store.Slug(in.Name))), data, "")
		return err
	})
	if err != nil {
		return api.Sprint{}, err
	}
	return s.view(code, false)
}

// EditSprint changes a sprint's name, goal, start or end and keeps the rest of its file, including the scope lists and
// the Retro section. Name and goal change in any state, start and end while the sprint is planned or active. An
// active sprint keeps both dates set and its start on or before today. A closed sprint keeps its dates. A field sent
// with the value it already has is no change, and an edit that changes nothing writes nothing. The file keeps its name.
func (s *Service) EditSprint(ref string, e SprintEdit) (api.Sprint, error) {
	var code string
	err := s.mutate(func() error {
		sp, err := s.sprint(ref)
		if err != nil {
			return err
		}
		code = sp.Code
		d := sp.Doc
		if e.ExpectedHash != "" && e.ExpectedHash != d.Hash {
			return fail.New(fail.Conflict, code+" changed since it was read", "its current hash is "+d.Hash)
		}
		if e.Name != nil && strings.TrimSpace(*e.Name) == "" {
			return fail.New(fail.Validation, "sprint name is required", "")
		}
		var checks []error
		if e.Start != nil {
			checks = append(checks, checkDate("start", *e.Start))
		}
		if e.End != nil {
			checks = append(checks, checkDate("end", *e.End))
		}
		if err := first(checks...); err != nil {
			return err
		}
		start, end := pick(e.Start, d.Get("start")), pick(e.End, d.Get("end"))
		if (e.Start != nil || e.End != nil) && start != "" && end != "" && end < start {
			return fail.New(fail.Validation, "end "+end+" is before start "+start, "")
		}
		startChanges := e.Start != nil && *e.Start != d.Get("start")
		endChanges := e.End != nil && *e.End != d.Get("end")
		switch d.Get("state") {
		case "closed":
			if startChanges || endChanges {
				return fail.New(fail.Validation, code+" is closed", "a closed sprint keeps its dates")
			}
		case "active":
			if startChanges && *e.Start == "" {
				return fail.New(fail.Validation, "start date is required for an active sprint", "")
			}
			if startChanges && *e.Start > s.Now().Format("2006-01-02") {
				return fail.New(fail.Validation, "start "+*e.Start+" is after today", "an active sprint has already started")
			}
			if endChanges && *e.End == "" {
				return fail.New(fail.Validation, "end date is required for an active sprint", "")
			}
		}
		changed := false
		if e.Name != nil && *e.Name != d.Get("name") {
			d.Set("name", *e.Name)
			changed = true
		}
		if startChanges {
			d.SetTime("start", *e.Start)
			changed = true
		}
		if endChanges {
			d.SetTime("end", *e.End)
			changed = true
		}
		if e.Goal != nil && strings.TrimSpace(*e.Goal) != sp.Goal() {
			sp.SetGoal(*e.Goal)
			changed = true
		}
		if !changed {
			return nil
		}
		return s.writeSprint(sp)
	})
	if err != nil {
		return api.Sprint{}, err
	}
	return s.view(code, false)
}

// SprintFile reads a sprint's file, the bytes its hash covers. ref is a code or current.
func (s *Service) SprintFile(ref string) ([]byte, error) {
	sp, err := s.sprint(ref)
	if err != nil {
		return nil, err
	}
	return os.ReadFile(sp.Path)
}

// StartSprint makes a planned sprint active. It fills in an unset start (today) and end (two weeks on, both ends
// counted) and records the tickets in the sprint as committed.
func (s *Service) StartSprint(ref string) (api.Sprint, error) {
	var code string
	err := s.mutate(func() error {
		sp, err := s.sprint(ref)
		if err != nil {
			return err
		}
		code = sp.Code
		if state := sp.Doc.Get("state"); state != "planned" {
			return fail.New(fail.Validation, code+" is "+state, "only a planned sprint can start")
		}
		current, err := s.active()
		if err != nil {
			return err
		}
		if current != nil {
			return fail.New(fail.Validation, current.Code+" is active", "run diskette sprint complete "+current.Code)
		}
		members, err := s.members(code)
		if err != nil {
			return err
		}
		committed := make([]api.SprintEntry, 0, len(members))
		for _, t := range members {
			committed = append(committed, api.SprintEntry{Code: t.Code, Points: t.Points})
		}
		d := sp.Doc
		start := d.Get("start")
		if start == "" {
			start = s.Now().Format("2006-01-02")
			d.SetTime("start", start)
		}
		if err := checkDate("start", start); err != nil {
			return err
		}
		if d.Get("end") == "" {
			day, _ := time.Parse("2006-01-02", start)
			d.SetTime("end", day.AddDate(0, 0, 13).Format("2006-01-02"))
		}
		if end := d.Get("end"); end < start {
			return fail.New(fail.Validation, "end "+end+" is before start "+start, "")
		}
		d.Set("state", "active")
		d.SetEntries("committed", committed)
		return s.writeSprint(sp)
	})
	if err != nil {
		return api.Sprint{}, err
	}
	return s.view(code, false)
}

// joinable resolves the sprint a ticket is being put in, refusing a closed one.
func (s *Service) joinable(ref string) (string, error) {
	sp, err := s.sprint(ref)
	if err != nil {
		return "", err
	}
	if sp.Doc.Get("state") == "closed" {
		return "", fail.New(fail.Validation, sp.Code+" is closed", "run diskette sprint list")
	}
	return sp.Code, nil
}

// leavable refuses to take a ticket out of a closed sprint, which keeps the tickets it held when it closed.
// A sprint field naming no sprint file can always change.
func (s *Service) leavable(code, current string) error {
	if current == "" {
		return nil
	}
	sp, err := s.sprint(current)
	if err != nil {
		if fail.As(err).Kind == fail.NotFound {
			return nil
		}
		return err
	}
	if sp.Doc.Get("state") == "closed" {
		return fail.New(fail.Validation, sp.Code+" is closed", code+" keeps the closed sprint it was in")
	}
	return nil
}

// sprintRule refuses a write that would leave an epic in a sprint. code is empty for a ticket not yet created.
// Only a write that changes the type or the sprint is checked, so an unrelated edit to an epic that a hand edit
// left in a sprint still saves. closed says the sprint the ticket stays in is closed, which changes the hint.
func sprintRule(code, typeWas, typeNow, sprintWas, sprintNow string, closed bool) error {
	if typeNow != "epic" || sprintNow == "" || (typeNow == typeWas && sprintNow == sprintWas) {
		return nil
	}
	const join = "put its tickets in the sprint instead"
	switch {
	case code == "":
		return fail.New(fail.Validation, "an epic cannot join a sprint", join)
	case sprintNow != sprintWas:
		return fail.New(fail.Validation, code+" is an epic", join)
	case closed:
		return fail.New(fail.Validation, code+" is in "+sprintNow, "a ticket in a closed sprint keeps its type")
	default:
		return fail.New(fail.Validation, code+" is in "+sprintNow, "take it out of the sprint first")
	}
}

// loadAll reads each ticket once, in the order given, and fails on the first code that does not exist.
func (s *Service) loadAll(codes []string) ([]*store.Ticket, error) {
	seen := map[string]bool{}
	var out []*store.Ticket
	for _, code := range codes {
		if seen[code] {
			continue
		}
		seen[code] = true
		t, err := s.load(code)
		if err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, nil
}

// setSprint sets each ticket's sprint field, stamping updated, and skips a ticket already in that sprint. Every file
// is rendered before any is written, so a ticket that cannot be rewritten stops the change before it starts.
func (s *Service) setSprint(tickets []*store.Ticket, sprint string) error {
	var writes []pendingWrite
	for _, t := range tickets {
		if t.Doc.Get("sprint") == sprint {
			continue
		}
		t.Doc.Set("sprint", sprint)
		t.Doc.SetTime("updated", s.stamp())
		data, err := t.Doc.Bytes()
		if err != nil {
			return err
		}
		writes = append(writes, pendingWrite{t.Path, data, t.Doc.Hash})
	}
	for _, w := range writes {
		if _, err := store.Write(w.path, w.data, w.hash); err != nil {
			return err
		}
	}
	return nil
}

// AddToSprint puts tickets in a sprint. Every code is checked before any ticket is written.
func (s *Service) AddToSprint(ref string, codes []string) (api.Sprint, error) {
	var sprint string
	err := s.mutate(func() error {
		var err error
		if sprint, err = s.joinable(ref); err != nil {
			return err
		}
		tickets, err := s.loadAll(codes)
		if err != nil {
			return err
		}
		for _, t := range tickets {
			if current := t.Doc.Get("sprint"); current != sprint {
				if err := s.leavable(t.Code, current); err != nil {
					return err
				}
			}
			if err := sprintRule(t.Code, t.Doc.Get("type"), t.Doc.Get("type"), "", sprint, false); err != nil {
				return err
			}
		}
		return s.setSprint(tickets, sprint)
	})
	if err != nil {
		return api.Sprint{}, err
	}
	return s.view(sprint, false)
}

// RemoveFromSprint takes tickets out of their sprint. Every code is checked before any ticket is written.
func (s *Service) RemoveFromSprint(codes []string) ([]api.Ticket, error) {
	err := s.mutate(func() error {
		tickets, err := s.loadAll(codes)
		if err != nil {
			return err
		}
		for _, t := range tickets {
			if err := s.leavable(t.Code, t.Doc.Get("sprint")); err != nil {
				return err
			}
		}
		return s.setSprint(tickets, "")
	})
	if err != nil {
		return nil, err
	}
	out := make([]api.Ticket, 0, len(codes))
	for _, code := range codes {
		t, err := s.Get(code)
		if err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, nil
}

// reconcile appends to the active sprint's added and removed lists each membership change they do not record yet.
// A code is a logged member while it appears more often in committed and added than in removed; the actual members
// are the tickets whose sprint field names the sprint. Comparing the two logs a change made by hand or on another
// clone exactly once, at the ticket file's modification time. The caller holds the lock and has refreshed the index.
func (s *Service) reconcile() error {
	sp, err := s.active()
	if err != nil || sp == nil {
		return err
	}
	d := sp.Doc
	count := map[string]int{}
	points := map[string]*int{}
	for _, key := range []string{"committed", "added"} {
		for _, e := range d.GetEntries(key) {
			count[e.Code]++
			points[e.Code] = e.Points
		}
	}
	for _, e := range d.GetEntries("removed") {
		count[e.Code]--
	}
	members, err := s.members(sp.Code)
	if err != nil {
		return err
	}
	in := map[string]bool{}
	var added, removed []api.SprintEntry
	for _, t := range members {
		in[t.Code] = true
		if count[t.Code] <= 0 {
			added = append(added, api.SprintEntry{Code: t.Code, Points: t.Points, At: s.modified(t.Path)})
		}
	}
	var gone []string
	for code, n := range count {
		if n > 0 && !in[code] {
			gone = append(gone, code)
		}
	}
	sort.Slice(gone, func(i, j int) bool { return store.CodeLess(gone[i], gone[j]) })
	for _, code := range gone {
		e := api.SprintEntry{Code: code, Points: points[code], At: s.stamp()}
		t, ok, err := s.ix.Get(code)
		if err != nil {
			return err
		}
		if ok {
			e.Points, e.At = t.Points, s.modified(t.Path)
		}
		removed = append(removed, e)
	}
	if len(added)+len(removed) == 0 {
		return nil
	}
	d.AppendEntries("added", added)
	d.AppendEntries("removed", removed)
	return s.writeSprint(sp)
}

// modified is the modification time of a file given relative to the project, or now when it cannot be read.
func (s *Service) modified(rel string) string {
	info, err := os.Stat(s.abs(rel))
	if err != nil {
		return s.stamp()
	}
	return info.ModTime().In(s.Now().Location()).Format(time.RFC3339)
}

// CompleteSprint closes the active sprint. It logs any unlogged scope change first, records the resolved tickets as
// completed, and moves every unresolved ticket to the planned sprint with the lowest number, or out of any sprint
// when none is planned. The tickets are written before the sprint file.
func (s *Service) CompleteSprint(ref string) (api.Sprint, error) {
	var code string
	err := s.mutate(func() error {
		sp, err := s.sprint(ref)
		if err != nil {
			return err
		}
		code = sp.Code
		if sp.Doc.Get("state") != "active" {
			return fail.New(fail.Validation, code+" is not active", "only the active sprint can be completed")
		}
		if err := s.reconcile(); err != nil {
			return err
		}
		all, err := s.sprints()
		if err != nil {
			return err
		}
		next := ""
		for _, other := range all {
			if other.Code == code {
				sp = other
			} else if next == "" && other.Doc.Get("state") == "planned" {
				next = other.Code
			}
		}
		members, err := s.members(code)
		if err != nil {
			return err
		}
		var completed, moved []api.SprintEntry
		var unresolved []string
		for _, t := range members {
			if s.cfg.IsResolved(t.Column) {
				completed = append(completed, api.SprintEntry{Code: t.Code, Points: t.Points})
				continue
			}
			moved = append(moved, api.SprintEntry{Code: t.Code, Points: t.Points, To: next})
			unresolved = append(unresolved, t.Code)
		}
		tickets, err := s.loadAll(unresolved)
		if err != nil {
			return err
		}
		if err := s.setSprint(tickets, next); err != nil {
			return err
		}
		d := sp.Doc
		d.Set("state", "closed")
		d.SetTime("closed", s.stamp())
		d.SetEntries("completed", completed)
		d.SetEntries("moved", moved)
		return s.writeSprint(sp)
	})
	if err != nil {
		return api.Sprint{}, err
	}
	return s.view(code, false)
}
