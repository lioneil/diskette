package domain

import (
	"crypto/sha256"
	"encoding/binary"
	"encoding/hex"
	"errors"
	"fmt"
	"io/fs"
	"iter"
	"maps"
	"os"
	"path/filepath"
	"reflect"
	"slices"
	"strings"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/lock"
	"github.com/lioneil/diskette/internal/mdlink"
	"github.com/lioneil/diskette/internal/store"
)

// A ticket's history explains its current values: replaying the entries gives the values the ticket should have. The
// index only says which tickets to look at, and comparing the replay with the file is what says whether a change is
// unrecorded. A branch switch or a pull brings a ticket and its history together, so the two still agree.

// actor is who the changes being recorded belong to. The zero actor records what was found, with no author. The other
// fields hold what a command did that the ticket files alone do not show.
type actor struct {
	// command is set for the changes a command made, and handle is empty when the clone has none.
	command     bool
	handle, via string
	created     map[string]bool
	renumbered  map[string]renumbering // by the new code
	// shared holds the codes whose folder another ticket left, so what the index held for them may be that ticket.
	shared    map[string]bool
	documents []addedDoc
}

type renumbering struct {
	old    string
	before map[string]any
}

type addedDoc struct{ code, kind string }

// actorOf is the actor of a command run as me. meErr is the error of resolving me, which leaves the changes with no
// author.
func (s *Service) actorOf(me api.Me, meErr error) actor {
	by := actor{command: true, via: s.Via, created: map[string]bool{}, renumbered: map[string]renumbering{}, shared: map[string]bool{}}
	if meErr == nil {
		by.handle = me.Handle
	}
	return by
}

// acting is the actor of a command. Resolving it can run git, so it is called before the lock is taken.
func (s *Service) acting() actor {
	me, err := s.Me()
	return s.actorOf(me, err)
}

// warnOnce reports message unless it was reported before, since a running board looks again every second.
func (s *Service) warnOnce(message string) {
	if !s.warned[message] {
		s.warned[message] = true
		s.Warn(message)
	}
}

// recordFound records, with no author, the changes a refresh found outside a command. A failure is a warning, so
// reading never fails for a history, and the ticket stays pending.
func (s *Service) recordFound() {
	waiting, err := s.ix.Pending()
	if err == nil && len(waiting) == 0 {
		return
	}
	// A running board looks every second, so it takes no lock for tickets that can still not be recorded.
	if err == nil && s.stillLeft(waiting) {
		return
	}
	// While git is writing, a ticket can be on disk before its history is.
	if err == nil && store.GitWriting(s.cfg.Dir) {
		return
	}
	if err == nil {
		err = s.lockedRecord()
	}
	if err != nil {
		s.warnOnce(fail.As(err).Message)
	}
}

// stillLeft reports whether every pending ticket was left waiting before and its file is as it was then.
func (s *Service) stillLeft(waiting []index.Pending) bool {
	for _, p := range waiting {
		was, left := s.left.Load(p.Code)
		t, found, err := s.ix.Get(p.Code)
		if !left || err != nil || !found || was != fileStamp(s.abs(t.Path)) {
			return false
		}
	}
	return true
}

// fileStamp tells one version of a file from another without reading it, and is empty when there is no file.
func fileStamp(path string) string {
	info, err := os.Stat(path)
	if err != nil {
		return ""
	}
	return fmt.Sprint(path, info.ModTime().UnixNano(), info.Size())
}

// lockedRecord takes the lock and refreshes again before it reads the pending tickets, so a change whose command held
// the lock is recorded by that command and not here.
func (s *Service) lockedRecord() error {
	l, err := lock.Acquire(s.cfg.StateDir())
	if err != nil {
		return err
	}
	defer l.Release()
	if _, err := s.ix.Refresh(); err != nil {
		return err
	}
	_, err = s.record(actor{}, nil)
	return err
}

// ticketRecord is what record read of one ticket.
type ticketRecord struct {
	code, path, folder, hash string
	now                      map[string]any
	created                  string
	entries                  []store.HistoryEntry
	// before holds the values a ticket with no history had until now, nil when there are none, and beforeCreated its
	// created time then.
	before        map[string]any
	beforeCreated string
}

// record brings the history of every pending ticket, and of every ticket by names, up to date. The caller holds the
// lock and has refreshed the index. It returns the file hash of each ticket whose history could not be written, and the
// first such reason. A ticket in stuck that has not changed since is only warned about, so one history that cannot be
// written does not fail the commands of other tickets.
func (s *Service) record(by actor, stuck map[string]string) (map[string]string, error) {
	pending, err := s.ix.Pending()
	if err != nil {
		return nil, err
	}
	rows := map[string]index.Pending{}
	for _, p := range pending {
		rows[p.Code] = p
	}
	codes := map[string]bool{}
	for _, names := range []iter.Seq[string]{maps.Keys(rows), maps.Keys(by.created), maps.Keys(by.renumbered)} {
		for code := range names {
			codes[code] = true
		}
	}
	for _, d := range by.documents {
		codes[d.code] = true
	}

	failed := map[string]string{}
	var firstErr error
	// unstarted keeps a new ticket whose history has no entry yet, so a later command still starts it.
	unstarted := func(code string) error {
		if !by.created[code] {
			return nil
		}
		return s.ix.MarkCreated(code)
	}
	report := func(code, hash string, err error) {
		failed[code] = hash
		reason := fail.New(fail.Internal, fmt.Sprintf("the history of %s was not written: %v", code, err), "the change is in the ticket's file, and a later command records it")
		if was, ok := stuck[code]; ok && was == hash {
			s.warnOnce(reason.Error())
		} else if firstErr == nil {
			firstErr = reason
		}
	}
	var read []ticketRecord
	var unsure []string
	cleared := map[string]string{}
	for _, code := range slices.SortedFunc(maps.Keys(codes), compareCodes) {
		r, keep, err := s.readRecord(code, rows[code], by)
		switch {
		case err != nil:
			report(code, r.hash, err)
			if err := unstarted(code); err != nil {
				return failed, err
			}
		case r.now == nil:
			if !keep {
				cleared[code] = r.hash
			}
		default:
			read = append(read, r)
			if !by.command && len(r.entries) == 0 && r.before != nil && len(difference(r.before, r.now)) > 0 {
				unsure = append(unsure, r.path)
			}
		}
	}
	var copies map[string][]byte
	if len(unsure) > 0 {
		copies = store.GitCopies(s.cfg.Dir, unsure)
	}
	for _, r := range read {
		if data, ok := copies[r.path]; ok {
			s.takeGitValues(&r, data)
		}
		started, err := s.writeRecord(r, rows[r.code], by)
		if err != nil {
			report(r.code, r.hash, err)
			if !started {
				if err := unstarted(r.code); err != nil {
					return failed, err
				}
			}
			continue
		}
		cleared[r.code] = r.hash
	}
	if err := s.ix.ClearPending(cleared); err != nil {
		return failed, err
	}
	return failed, firstErr
}

// readRecord reads a ticket and its history. A ticket with a nil now has nothing to record: keep says it stays pending,
// because its file cannot be read in full yet.
func (s *Service) readRecord(code string, row index.Pending, by actor) (r ticketRecord, keep bool, err error) {
	t, ok, err := s.ix.Get(code)
	if err != nil || !ok {
		return r, false, err
	}
	r.hash = t.Hash
	// Two ticket files under one code belong to two tickets, which diskette doctor tells apart.
	files, err := store.CodeFiles(s.cfg.TicketsDir(), s.cfg.Workflow.Columns, code)
	if err != nil || len(files) > 1 {
		return r, false, err
	}
	r.code, r.path = code, s.abs(t.Path)
	r.folder = filepath.Dir(r.path)
	// A ticket with no history, new to the index and left alone by the command, has nothing to record. That is every
	// ticket of a new index, so its file is not read again.
	documented := slices.ContainsFunc(by.documents, func(d addedDoc) bool { return d.code == code })
	if _, renumbered := by.renumbered[code]; row.Before == nil && !row.Created && !by.created[code] && !renumbered && !documented {
		if _, err := os.Stat(store.HistoryDir(r.folder)); errors.Is(err, fs.ErrNotExist) {
			return r, false, nil
		}
	}
	// Taken before the read, so an edit that follows the read gives another stamp.
	stamp := fileStamp(r.path)
	ticket, err := store.LoadTicket(r.path)
	// A file that cannot be read in full is nobody's change yet, and neither is one in a merge conflict.
	unreadable := ""
	switch {
	case err != nil:
		unreadable = "its file cannot be read: " + err.Error()
	case ticket.Doc.Partial():
		unreadable = "its front matter cannot be read in full"
	case mdlink.Conflicted(ticket.Doc.Body):
		unreadable = "its description holds merge conflict markers"
	}
	if unreadable != "" {
		s.left.Store(code, stamp)
		if by.command {
			s.warnOnce(fmt.Sprintf("the history of %s was not recorded: %s", code, unreadable))
		}
		return r, true, nil
	}
	r.hash = ticket.Doc.Hash
	entries, bad, err := store.ReadHistory(r.folder, code)
	if err != nil {
		return r, true, err
	}
	for _, reason := range bad {
		s.warnOnce("skipped " + reason.Error())
	}
	current := ticket.API(s.cfg.Dir)
	r.now, r.created, r.entries = recorded(current, ticket.Doc.GetLinks()), current.Created, entries
	if row.Before != nil && !by.shared[code] {
		r.before, r.beforeCreated = recorded(row.Before.Ticket, row.Before.Links), row.Before.Ticket.Created
	}
	return r, false, nil
}

// takeGitValues makes git's copy of a ticket the values it had before a change that no command made. The index can
// hold those of another branch. A copy that cannot be read in full leaves the index's values.
func (s *Service) takeGitValues(r *ticketRecord, data []byte) {
	ticket, err := store.ParseTicket(r.path, data)
	if err != nil || ticket.Doc.Partial() || mdlink.Conflicted(ticket.Doc.Body) {
		return
	}
	current := ticket.API(s.cfg.Dir)
	r.before, r.beforeCreated = recorded(current, ticket.Doc.GetLinks()), current.Created
}

// writeRecord writes the entries a ticket's history is missing. started reports that the history has an entry.
func (s *Service) writeRecord(r ticketRecord, row index.Pending, by actor) (started bool, err error) {
	var latest time.Time
	for _, e := range r.entries {
		if e.At.After(latest) {
			latest = e.At
		}
	}
	started = len(r.entries) > 0
	put := func(e store.HistoryEntry) error {
		at, err := store.WriteHistory(r.folder, r.code, e)
		if err != nil {
			return err
		}
		started = true
		if at.After(latest) {
			latest = at
		}
		return nil
	}
	// add dates an entry now, or just after the latest one when that is not earlier, as when another clone's clock is
	// ahead. Two clones can then start from the same latest entry, so how far after comes from the change itself, which
	// gives two different changes two file names.
	add := func(e store.HistoryEntry) error {
		e.By, e.Via = by.handle, by.via
		e.At = s.Now().Truncate(time.Millisecond)
		if !latest.IsZero() && !e.At.After(latest) {
			e.At = latest.Add(time.Millisecond + spread(e.Action, e.Document, e.State, e.Changes))
		}
		return put(e)
	}
	change := func(changes map[string]any) error {
		return add(store.HistoryEntry{Action: action(changes), Changes: changes})
	}
	// begin starts a history with the values the ticket had before the change at hand, dated when it was created. The
	// milliseconds come from the values, so two clones that start from the same ticket write the same file, and two
	// that start from different ones write two.
	begin := func(state map[string]any, created string) error {
		at, err := time.Parse(time.RFC3339, created)
		if err != nil {
			at = s.Now()
		}
		reporter, _ := state["reporter"].(string)
		return put(store.HistoryEntry{At: at.Truncate(time.Second).Add(spread(state)), By: reporter, Action: "create", State: state})
	}

	renumbered, isRenumbered := by.renumbered[r.code]
	switch {
	case isRenumbered:
		was := replay(r.entries)
		if len(r.entries) == 0 {
			was = renumbered.before
			if was == nil {
				was = r.now
			}
			if err := begin(was, r.created); err != nil {
				return started, err
			}
		}
		changes := difference(was, r.now)
		changes["code"] = store.Change{From: renumbered.old, To: r.code}
		if err := change(changes); err != nil {
			return started, err
		}
	case len(r.entries) > 0:
		if changes := difference(replay(r.entries), r.now); len(changes) > 0 {
			if err := change(changes); err != nil {
				return started, err
			}
		}
	case by.created[r.code] || row.Created:
		if err := add(store.HistoryEntry{Action: "create", State: r.now}); err != nil {
			return started, err
		}
	case r.before != nil:
		if changes := difference(r.before, r.now); len(changes) > 0 {
			if err := begin(r.before, r.beforeCreated); err != nil {
				return started, err
			}
			if err := change(changes); err != nil {
				return started, err
			}
		}
	}
	for _, d := range by.documents {
		if d.code != r.code {
			continue
		}
		if !started {
			if err := begin(r.now, r.created); err != nil {
				return started, err
			}
		}
		if err := add(store.HistoryEntry{Action: "document", Document: d.kind}); err != nil {
			return started, err
		}
	}
	return started, nil
}

// compareCodes orders codes by number, as store.CodeLess does.
func compareCodes(a, b string) int {
	switch {
	case store.CodeLess(a, b):
		return -1
	case store.CodeLess(b, a):
		return 1
	}
	return 0
}

// spread is a time under a second that is the same for the same values and, almost always, another for others.
func spread(values ...any) time.Duration {
	// Sprint writes a map's keys in order, so equal values give equal text.
	sum := sha256.Sum256([]byte(fmt.Sprint(values...)))
	return time.Duration(binary.BigEndian.Uint16(sum[:])%1000) * time.Millisecond
}

// action names a change by the fields it holds.
func action(changes map[string]any) string {
	if _, ok := changes["code"]; ok {
		return "renumber"
	}
	if _, ok := changes["column"]; ok && len(changes) == 1 {
		return "move"
	}
	return "edit"
}

// recorded is the values of a ticket that its history follows. An empty value is left out.
func recorded(t api.Ticket, links map[string][]string) map[string]any {
	state := map[string]any{}
	for field, value := range map[string]string{"column": t.Column, "title": t.Title, "type": t.Type, "priority": t.Priority, "assignee": t.Assignee, "reporter": t.Reporter, "due": t.Due, "parent": t.Parent, "sprint": t.Sprint} {
		if value != "" {
			state[field] = value
		}
	}
	if len(t.Labels) > 0 {
		state["labels"] = slices.Clone(t.Labels)
	}
	if t.Points != nil {
		state["points"] = *t.Points
	}
	for _, kind := range store.LinkKinds {
		if len(links[kind]) > 0 {
			state[kind] = slices.Clone(links[kind])
		}
	}
	if body := fingerprints(t.Body); len(body) > 0 {
		state["body"] = body
	}
	return state
}

// fingerprints maps each section of a body to the first 8 hex digits of the SHA-256 of its text, with trailing space
// evened out and each relative link reduced to its file name, so a link that only follows a moved file is no change.
// Sections of one name count as one.
func fingerprints(body string) map[string]string {
	var reduced strings.Builder
	last := 0
	for _, l := range mdlink.Find(body) {
		path, suffix := mdlink.Split(l.Target)
		if !mdlink.IsRelative(l.Target) || path == "" {
			continue
		}
		path = strings.TrimRight(path, "/")
		reduced.WriteString(body[last:l.Start])
		reduced.WriteString(path[strings.LastIndex(path, "/")+1:] + suffix)
		last = l.End
	}
	reduced.WriteString(body[last:])
	texts := map[string]string{}
	for _, section := range mdlink.Sections(reduced.String()) {
		lines := strings.Split(section.Text, "\n")
		for i := range lines {
			lines[i] = strings.TrimRight(lines[i], " \t\r")
		}
		// An entry names its sections in YAML, which cannot give invalid UTF-8 back as text.
		texts[strings.ToValidUTF8(section.Name, "\uFFFD")] += strings.TrimRight(strings.Join(lines, "\n"), "\n") + "\n"
	}
	out := make(map[string]string, len(texts))
	for name, text := range texts {
		sum := sha256.Sum256([]byte(text))
		out[name] = hex.EncodeToString(sum[:4])
	}
	return out
}

// replay gives the values a history says its ticket has: the state of its first create entry with every later change
// applied.
func replay(entries []store.HistoryEntry) map[string]any {
	state := map[string]any{}
	if i := slices.IndexFunc(entries, func(e store.HistoryEntry) bool { return e.Action == "create" }); i >= 0 {
		maps.Copy(state, entries[i].State)
		entries = entries[i+1:]
	}
	for _, e := range entries {
		for field, value := range e.Changes {
			switch v := value.(type) {
			case store.Change:
				if field != "code" {
					state[field] = v.To
				}
			case map[string]string:
				body, _ := state[field].(map[string]string)
				body = maps.Clone(body)
				if body == nil {
					body = map[string]string{}
				}
				maps.Copy(body, v)
				state[field] = body
			}
		}
	}
	// An empty value is the same as none.
	for field, value := range state {
		switch v := value.(type) {
		case string:
			if v == "" {
				delete(state, field)
			}
		case []string:
			if len(v) == 0 {
				delete(state, field)
			}
		case map[string]string:
			maps.DeleteFunc(v, func(_, print string) bool { return print == "" })
			if len(v) == 0 {
				delete(state, field)
			}
		}
	}
	return state
}

// difference lists what turns was into now, as the changes of an entry.
func difference(was, now map[string]any) map[string]any {
	changes := map[string]any{}
	for _, field := range store.HistoryFields {
		if field == "body" {
			before, _ := was[field].(map[string]string)
			after, _ := now[field].(map[string]string)
			sections := map[string]string{}
			for name, print := range after {
				if before[name] != print {
					sections[name] = print
				}
			}
			for name := range before {
				if _, ok := after[name]; !ok {
					sections[name] = ""
				}
			}
			if len(sections) > 0 {
				changes[field] = sections
			}
			continue
		}
		from, to := was[field], now[field]
		if reflect.DeepEqual(from, to) {
			continue
		}
		var empty any = ""
		if field == "labels" || slices.Contains(store.LinkKinds, field) {
			empty = []string{}
		}
		if from == nil {
			from = empty
		}
		if to == nil {
			to = empty
		}
		changes[field] = store.Change{From: from, To: to}
	}
	return changes
}

// moveHistory gives the ticket leaving a shared folder the create entry that is its own: the one with its title, when
// no ticket that stays has that title too. The other entries cannot be told apart and stay.
func moveHistory(folder, target, old, code, title string, staying []string) error {
	if slices.Contains(staying, title) {
		return nil
	}
	entries, _, err := store.ReadHistory(folder, old)
	if err != nil {
		return err
	}
	for _, e := range entries {
		if e.Action != "create" || e.State["title"] != title {
			continue
		}
		if _, err := store.WriteHistory(target, code, e); err != nil {
			return err
		}
		if err := store.RemoveHistory(folder, old, e); err != nil && !errors.Is(err, fs.ErrNotExist) {
			return err
		}
	}
	return nil
}
