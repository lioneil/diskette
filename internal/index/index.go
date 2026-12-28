// Package index keeps .diskette/state.sqlite in line with the ticket files and answers queries from it.
package index

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"sort"
	"strings"
	"time"

	"modernc.org/sqlite"
	sqlitelib "modernc.org/sqlite/lib"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/lock"
	"github.com/lioneil/diskette/internal/store"
)

const schemaVersion = "8"

const schema = `
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE tickets (
	code TEXT PRIMARY KEY,
	column_name TEXT NOT NULL,
	path TEXT NOT NULL,
	mtime INTEGER NOT NULL,
	size INTEGER NOT NULL,
	hash TEXT NOT NULL,
	title TEXT NOT NULL,
	type TEXT NOT NULL,
	priority TEXT NOT NULL,
	assignee TEXT NOT NULL,
	reporter TEXT NOT NULL,
	points INTEGER,
	due TEXT NOT NULL,
	parent TEXT NOT NULL,
	sprint TEXT NOT NULL,
	plan_rank INTEGER,
	created TEXT NOT NULL,
	updated TEXT NOT NULL,
	resolved TEXT NOT NULL,
	body TEXT NOT NULL
);
CREATE TABLE labels (code TEXT NOT NULL, label TEXT NOT NULL);
CREATE INDEX labels_code ON labels (code);
CREATE TABLE links (code TEXT NOT NULL, kind TEXT NOT NULL, target TEXT NOT NULL);
CREATE INDEX links_code ON links (code);
CREATE INDEX links_target ON links (target);
CREATE VIRTUAL TABLE tickets_fts USING fts5 (code UNINDEXED, title, body);
CREATE TABLE pending (code TEXT PRIMARY KEY, before TEXT, created INTEGER NOT NULL DEFAULT 0);
`

const ticketColumns = `code, column_name, path, hash, title, type, priority, assignee, reporter, points, due, parent, sprint, plan_rank, created, updated, resolved, body`

// errSchema marks a database that was written by another schema version or is not an index at all.
var errSchema = errors.New("index schema is not this version's")

// Index is the SQLite cache of the ticket files, kept current by Refresh and read by Get and List.
type Index struct {
	db  *sql.DB
	cfg *config.Config
	// busy is how long a call waits for another process to release the database. A reopen keeps it.
	busy time.Duration
	// file is the database file this index opened, which tells Refresh whether another process has replaced it since.
	file os.FileInfo
}

// Changes lists the codes a refresh found added, updated, removed or moved, and anything it skipped.
type Changes struct {
	Added, Updated, Removed, Moved []string
	Warnings                       []string
}

// Query filters a listing. Values within one field are ORed, fields are ANDed, and Text is matched
// word by word as prefixes. Hidden columns are left out unless All is set or Columns names them.
type Query struct {
	Columns, Types, Priorities, Assignees, Labels, Sprints []string
	Text                                                   string
	All                                                    bool
	// Dues are due values: a YYYY-MM-DD date, DueOverdue, or an empty string for no due date.
	Dues []string
	// Today is the YYYY-MM-DD day DueOverdue compares with.
	Today string
}

// Open opens the project's index. A database from another schema, or a corrupt one, is deleted and
// rebuilt from the ticket files; any other error (a busy database, say) is returned and the files are kept.
func Open(cfg *config.Config) (*Index, error) { return openWaiting(cfg, lock.Timeout) }

// OpenBriefly opens the index as Open does, but waits only briefly for another process to release it, for work that
// can do without the index.
func OpenBriefly(cfg *config.Config) (*Index, error) { return openWaiting(cfg, 50*time.Millisecond) }

func openWaiting(cfg *config.Config, busy time.Duration) (*Index, error) {
	l, err := lockFiles(cfg, busy)
	if err != nil {
		return nil, err
	}
	defer l.Release()
	return openLocked(cfg, busy)
}

// openLocked opens the database, and deletes and rebuilds one of another schema or a corrupt one. The caller holds the
// lock lockFiles takes.
func openLocked(cfg *config.Config, busy time.Duration) (*Index, error) {
	ix, err := open(cfg, statePath(cfg), busy)
	if err == nil || !isRebuildable(err) {
		return ix, err
	}
	removeState(statePath(cfg))
	return open(cfg, statePath(cfg), busy)
}

// lockFiles takes the lock every open holds, waiting up to wait. Without it, two processes that both find a database
// to rebuild delete it in turn, and the second deletes the new one while the first is using it.
func lockFiles(cfg *config.Config, wait time.Duration) (*lock.Lock, error) {
	deadline := time.Now().Add(wait)
	for {
		l, ok, err := lock.TryAcquire(statePath(cfg) + ".lock")
		if err != nil || ok {
			return l, err
		}
		if time.Now().After(deadline) {
			return nil, fail.New(fail.LockBusy, "another diskette process is opening the index", "try again in a moment")
		}
		time.Sleep(5 * time.Millisecond)
	}
}

func statePath(cfg *config.Config) string { return filepath.Join(cfg.StateDir(), "state.sqlite") }

func removeState(path string) {
	for _, suffix := range []string{"", "-wal", "-shm"} {
		os.Remove(path + suffix)
	}
}

// isCorrupt reports whether err says the database file is damaged or not a database.
func isCorrupt(err error) bool {
	var se *sqlite.Error
	if !errors.As(err, &se) {
		return false
	}
	switch se.Code() & 0xff {
	case sqlitelib.SQLITE_CORRUPT, sqlitelib.SQLITE_NOTADB:
		return true
	}
	return false
}

func isRebuildable(err error) bool { return errors.Is(err, errSchema) || isCorrupt(err) }

func open(cfg *config.Config, path string, busy time.Duration) (*Index, error) {
	dsn := fmt.Sprintf("file:%s?_pragma=busy_timeout(%d)&_txlock=immediate", filepath.ToSlash(path), busy.Milliseconds())
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	if err := enableWAL(db, busy); err != nil {
		db.Close()
		return nil, err
	}
	ix := &Index{db: db, cfg: cfg, busy: busy}
	if err := ix.ensureSchema(); err != nil {
		db.Close()
		return nil, err
	}
	if ix.file, err = os.Stat(path); err != nil {
		db.Close()
		return nil, err
	}
	return ix, nil
}

// enableWAL switches the database to write-ahead logging. SQLite needs an exclusive lock for the
// switch and fails with SQLITE_BUSY at once, without calling the busy handler, when another process
// holds the file, so processes opening a brand-new index together retry until the switch succeeds or wait has passed.
func enableWAL(db *sql.DB, wait time.Duration) error {
	deadline := time.Now().Add(wait)
	for {
		_, err := db.Exec(`PRAGMA journal_mode = WAL`)
		var se *sqlite.Error
		if err == nil || !errors.As(err, &se) || se.Code()&0xff != sqlitelib.SQLITE_BUSY || time.Now().After(deadline) {
			return err
		}
		time.Sleep(10 * time.Millisecond)
	}
}

// Close releases the database connection.
func (ix *Index) Close() error { return ix.db.Close() }

// ensureSchema creates the tables in an empty database and refuses any other schema version.
func (ix *Index) ensureSchema() error {
	tx, err := ix.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var version string
	err = tx.QueryRow(`SELECT value FROM meta WHERE key = 'schema_version'`).Scan(&version)
	switch {
	case err == nil && version == schemaVersion:
		return tx.Commit()
	case err == nil:
		return fmt.Errorf("%w: version %s, want %s", errSchema, version, schemaVersion)
	}
	var tables int
	if err := tx.QueryRow(`SELECT count(*) FROM sqlite_master`).Scan(&tables); err != nil {
		return err
	}
	if tables > 0 {
		return fmt.Errorf("%w: unknown tables", errSchema)
	}
	if _, err := tx.Exec(schema); err != nil {
		return err
	}
	if _, err := tx.Exec(`INSERT INTO meta (key, value) VALUES ('schema_version', ?)`, schemaVersion); err != nil {
		return err
	}
	return tx.Commit()
}

type fileState struct {
	path        string
	mtime, size int64
}

// Refresh re-reads every ticket file whose path, mtime or size changed since the last refresh,
// drops rows whose file is gone, and reports the changes.
// A database that turns out corrupt is deleted and rebuilt once before the error is given up on.
func (ix *Index) Refresh() (Changes, error) {
	ch, err := ix.refresh()
	if err == nil || !isCorrupt(err) {
		return ch, err
	}
	l, err := lockFiles(ix.cfg, ix.busy)
	if err != nil {
		return Changes{}, err
	}
	defer l.Release()
	// The files are compared before the close, because the system can give a deleted file's identity to a new one once
	// nothing holds the old file open.
	now, err := os.Stat(statePath(ix.cfg))
	same := err == nil && os.SameFile(now, ix.file)
	ix.db.Close()
	if same {
		removeState(statePath(ix.cfg))
	}
	fresh, err := openLocked(ix.cfg, ix.busy)
	if err != nil {
		return Changes{}, err
	}
	*ix = *fresh
	return ix.refresh()
}

func (ix *Index) refresh() (Changes, error) {
	var ch Changes
	// The transaction is immediate, so it holds the write lock from here. The folders are listed only
	// after that, so a refresh that read them cannot commit over the rows of a writer that came later.
	tx, err := ix.db.Begin()
	if err != nil {
		return ch, err
	}
	defer tx.Rollback()
	found := map[string]fileState{}
	paths, err := store.TicketFiles(ix.cfg.TicketsDir(), ix.cfg.Workflow.Columns)
	if err != nil {
		return ch, err
	}
	for _, path := range paths {
		info, err := os.Stat(path)
		if err != nil {
			continue
		}
		code := filepath.Base(filepath.Dir(path))
		state := fileState{path, info.ModTime().UnixNano(), info.Size()}
		if prev, dup := found[code]; dup {
			ch.Warnings = append(ch.Warnings, fmt.Sprintf("%s is in two folders: %s and %s", code, prev.path, path))
			if prev.mtime >= state.mtime {
				continue
			}
		}
		found[code] = state
	}

	known := map[string]fileState{}
	rows, err := tx.Query(`SELECT code, path, mtime, size FROM tickets`)
	if err != nil {
		return ch, err
	}
	for rows.Next() {
		var code string
		var state fileState
		if err := rows.Scan(&code, &state.path, &state.mtime, &state.size); err != nil {
			rows.Close()
			return ch, err
		}
		known[code] = state
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return ch, err
	}
	if err := rows.Close(); err != nil {
		return ch, err
	}

	for code, state := range found {
		old, ok := known[code]
		if ok && old == state {
			continue
		}
		ticket, err := store.LoadTicket(state.path)
		if err != nil {
			ch.Warnings = append(ch.Warnings, "skipped "+err.Error())
			continue
		}
		if err := notePending(tx, code); err != nil {
			return ch, err
		}
		if err := upsert(tx, ticket.API(ix.cfg.Dir), ticket.Doc.GetLinks(), state); err != nil {
			return ch, err
		}
		switch {
		case !ok:
			ch.Added = append(ch.Added, code)
		case filepath.Dir(filepath.Dir(old.path)) != filepath.Dir(filepath.Dir(state.path)):
			ch.Moved = append(ch.Moved, code)
		default:
			ch.Updated = append(ch.Updated, code)
		}
	}
	for code := range known {
		if _, ok := found[code]; !ok {
			// A ticket a move is renaming can be missed once, so its values are kept until the table is drained.
			if err := notePending(tx, code); err != nil {
				return ch, err
			}
			if err := remove(tx, code); err != nil {
				return ch, err
			}
			ch.Removed = append(ch.Removed, code)
		}
	}
	for _, list := range [][]string{ch.Added, ch.Updated, ch.Removed, ch.Moved} {
		sort.Slice(list, func(i, j int) bool { return store.CodeLess(list[i], list[j]) })
	}
	return ch, tx.Commit()
}

func upsert(tx *sql.Tx, t api.Ticket, links map[string][]string, state fileState) error {
	if err := remove(tx, t.Code); err != nil {
		return err
	}
	res, err := tx.Exec(`INSERT INTO tickets (code, column_name, path, mtime, size, hash, title, type, priority, assignee, reporter, points, due, parent, sprint, plan_rank, created, updated, resolved, body)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		t.Code, t.Column, state.path, state.mtime, state.size, t.Hash, t.Title, t.Type, t.Priority, t.Assignee, t.Reporter, t.Points, t.Due, t.Parent, t.Sprint, t.Rank, t.Created, t.Updated, t.Resolved, t.Body)
	if err != nil {
		return err
	}
	for _, label := range t.Labels {
		if _, err := tx.Exec(`INSERT INTO labels (code, label) VALUES (?, ?)`, t.Code, label); err != nil {
			return err
		}
	}
	for _, kind := range store.LinkKinds {
		for _, target := range links[kind] {
			if _, err := tx.Exec(`INSERT INTO links (code, kind, target) VALUES (?, ?, ?)`, t.Code, kind, target); err != nil {
				return err
			}
		}
	}
	rowid, err := res.LastInsertId()
	if err != nil {
		return err
	}
	_, err = tx.Exec(`INSERT INTO tickets_fts (rowid, code, title, body) VALUES (?, ?, ?, ?)`, rowid, t.Code, t.Title, t.Body)
	return err
}

// remove deletes a ticket's rows. The search row shares the ticket row's rowid, so it is deleted by key.
func remove(tx *sql.Tx, code string) error {
	var rowid int64
	switch err := tx.QueryRow(`SELECT rowid FROM tickets WHERE code = ?`, code).Scan(&rowid); {
	case errors.Is(err, sql.ErrNoRows):
	case err != nil:
		return err
	default:
		if _, err := tx.Exec(`DELETE FROM tickets_fts WHERE rowid = ?`, rowid); err != nil {
			return err
		}
	}
	for _, q := range []string{`DELETE FROM tickets WHERE code = ?`, `DELETE FROM labels WHERE code = ?`, `DELETE FROM links WHERE code = ?`} {
		if _, err := tx.Exec(q, code); err != nil {
			return err
		}
	}
	return nil
}

// Snapshot is a ticket as the index held it: its fields, column, body and links.
type Snapshot struct {
	Ticket api.Ticket          `json:"ticket"`
	Links  map[string][]string `json:"links"`
}

// Pending is a ticket whose file changed since its history was last brought up to date. Before is what the index held
// then, and nil for a ticket that was new to the index. Created marks a new ticket whose history could not be started.
type Pending struct {
	Code    string
	Before  *Snapshot
	Created bool
}

// notePending records code as pending with the values its row holds now, none when it has no row. A code that is
// pending already keeps its older values.
func notePending(tx *sql.Tx, code string) error {
	var waiting int
	if err := tx.QueryRow(`SELECT count(*) FROM pending WHERE code = ?`, code).Scan(&waiting); err != nil || waiting > 0 {
		return err
	}
	before, err := snapshot(tx, code)
	if err != nil {
		return err
	}
	var data any
	if before != nil {
		encoded, err := json.Marshal(before)
		if err != nil {
			return err
		}
		data = string(encoded)
	}
	_, err = tx.Exec(`INSERT INTO pending (code, before) VALUES (?, ?)`, code, data)
	return err
}

// snapshot reads code's row with its labels and links, and returns nil when there is no row.
func snapshot(tx *sql.Tx, code string) (*Snapshot, error) {
	s := &Snapshot{Links: map[string][]string{}}
	t := &s.Ticket
	err := tx.QueryRow(`SELECT code, column_name, title, type, priority, assignee, reporter, points, due, parent, sprint, created, body FROM tickets WHERE code = ?`, code).
		Scan(&t.Code, &t.Column, &t.Title, &t.Type, &t.Priority, &t.Assignee, &t.Reporter, &t.Points, &t.Due, &t.Parent, &t.Sprint, &t.Created, &t.Body)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	rows, err := tx.Query(`SELECT '', label FROM labels WHERE code = ? UNION ALL SELECT kind, target FROM links WHERE code = ?`, code, code)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var kind, value string
		if err := rows.Scan(&kind, &value); err != nil {
			return nil, err
		}
		if kind == "" {
			t.Labels = append(t.Labels, value)
		} else {
			s.Links[kind] = append(s.Links[kind], value)
		}
	}
	return s, rows.Err()
}

// Pending lists the pending tickets in code order.
func (ix *Index) Pending() ([]Pending, error) {
	rows, err := ix.db.Query(`SELECT code, before, created FROM pending`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []Pending
	for rows.Next() {
		var p Pending
		var before sql.NullString
		if err := rows.Scan(&p.Code, &before, &p.Created); err != nil {
			return nil, err
		}
		if before.Valid {
			if err := json.Unmarshal([]byte(before.String), &p.Before); err != nil {
				return nil, err
			}
		}
		out = append(out, p)
	}
	sort.Slice(out, func(i, j int) bool { return store.CodeLess(out[i].Code, out[j].Code) })
	return out, rows.Err()
}

// MarkCreated keeps code pending as a new ticket whose history is still to be started.
func (ix *Index) MarkCreated(code string) error {
	_, err := ix.db.Exec(`INSERT INTO pending (code, created) VALUES (?, 1) ON CONFLICT (code) DO UPDATE SET created = 1`, code)
	return err
}

// ClearPending drops the pending row of each code in read while the index holds the file hash given for it, an empty one
// for a ticket the index does not hold. A ticket whose file is no longer the one that was read keeps its row.
func (ix *Index) ClearPending(read map[string]string) error {
	if len(read) == 0 {
		return nil
	}
	tx, err := ix.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	for code, hash := range read {
		if _, err := tx.Exec(`DELETE FROM pending WHERE code = ? AND coalesce((SELECT hash FROM tickets WHERE code = ?), '') = ?`, code, code, hash); err != nil {
			return err
		}
	}
	return tx.Commit()
}

// Reset empties the index tables, so the next refresh reads every ticket file again. The pending tickets stay, so a
// change that is not in a history yet is not forgotten.
func (ix *Index) Reset() error {
	tx, err := ix.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	for _, table := range []string{"tickets", "labels", "links", "tickets_fts"} {
		if _, err := tx.Exec(`DELETE FROM ` + table); err != nil {
			return err
		}
	}
	return tx.Commit()
}

// Get returns the indexed ticket with code, and false when there is none.
func (ix *Index) Get(code string) (api.Ticket, bool, error) {
	tickets, err := ix.query(`SELECT `+ticketColumns+` FROM tickets WHERE code = ?`, code)
	if err != nil || len(tickets) == 0 {
		return api.Ticket{}, false, err
	}
	return tickets[0], true, nil
}

// List returns the tickets matching q, in workflow column order, then lane order, then code, or in planning order when
// the query names one sprint (or none).
func (ix *Index) List(q Query) ([]api.Ticket, error) {
	var where []string
	var args []any
	in := func(expr string, values []string) {
		if len(values) == 0 {
			return
		}
		where = append(where, expr+" IN ("+strings.TrimSuffix(strings.Repeat("?, ", len(values)), ", ")+")")
		for _, v := range values {
			args = append(args, v)
		}
	}
	in("column_name", q.Columns)
	in("type", q.Types)
	in("priority", q.Priorities)
	in("assignee", q.Assignees)
	in("sprint", q.Sprints)
	if len(q.Labels) > 0 {
		where = append(where, "code IN (SELECT code FROM labels WHERE label IN ("+strings.TrimSuffix(strings.Repeat("?, ", len(q.Labels)), ", ")+"))")
		for _, l := range q.Labels {
			args = append(args, l)
		}
	}
	if len(q.Dues) > 0 {
		var either []string
		for _, due := range q.Dues {
			if due != DueOverdue {
				either = append(either, "due = ?")
				args = append(args, due)
				continue
			}
			// date() gives a value back unchanged only when it is a real YYYY-MM-DD day, so any other text is never
			// late. A resolved column counts as done on its own, since a ticket moved by hand has no resolved time.
			late := "date(due) = due AND due < ? AND resolved = ''"
			args = append(args, q.Today)
			for _, column := range ix.cfg.Workflow.Resolved {
				late += " AND column_name != ?"
				args = append(args, column)
			}
			either = append(either, "("+late+")")
		}
		where = append(where, "("+strings.Join(either, " OR ")+")")
	}
	if match := ftsQuery(q.Text); match != "" {
		where = append(where, "code IN (SELECT code FROM tickets_fts WHERE tickets_fts MATCH ?)")
		args = append(args, match)
	}
	if !q.All {
		for _, hidden := range ix.cfg.Workflow.Hidden {
			if !slices.Contains(q.Columns, hidden) {
				where = append(where, "column_name != ?")
				args = append(args, hidden)
			}
		}
	}
	text := `SELECT ` + ticketColumns + ` FROM tickets`
	if len(where) > 0 {
		text += " WHERE " + strings.Join(where, " AND ")
	}
	tickets, err := ix.query(text, args...)
	if err != nil {
		return nil, err
	}
	sort.SliceStable(tickets, func(i, j int) bool { return less(tickets[i], tickets[j]) })
	return tickets, nil
}

// less is the one order of every list: tickets with a rank come first, by rank and then code, then tickets with no
// rank, by code. Hidden columns are part of it.
func less(a, b api.Ticket) bool {
	switch {
	case a.Rank != nil && b.Rank != nil && *a.Rank != *b.Rank:
		return *a.Rank < *b.Rank
	case a.Rank != nil && b.Rank == nil:
		return true
	case a.Rank == nil && b.Rank != nil:
		return false
	}
	return store.CodeLess(a.Code, b.Code)
}

// ftsQuery turns free text into an FTS5 query that matches every word as a prefix.
func ftsQuery(text string) string {
	var terms []string
	for _, word := range strings.Fields(text) {
		if word = strings.ReplaceAll(word, `"`, ""); word != "" {
			terms = append(terms, `"`+word+`"*`)
		}
	}
	return strings.Join(terms, " ")
}

func (ix *Index) query(text string, args ...any) ([]api.Ticket, error) {
	rows, err := ix.db.Query(text, args...)
	if err != nil {
		return nil, err
	}
	var out []api.Ticket
	for rows.Next() {
		var t api.Ticket
		var path string
		var points, rank sql.NullInt64
		if err := rows.Scan(&t.Code, &t.Column, &path, &t.Hash, &t.Title, &t.Type, &t.Priority, &t.Assignee, &t.Reporter, &points, &t.Due, &t.Parent, &t.Sprint, &rank, &t.Created, &t.Updated, &t.Resolved, &t.Body); err != nil {
			rows.Close()
			return nil, err
		}
		if points.Valid {
			n := int(points.Int64)
			t.Points = &n
		}
		if rank.Valid {
			n := int(rank.Int64)
			t.Rank = &n
		}
		rel, err := filepath.Rel(ix.cfg.Dir, path)
		if err != nil {
			rel = path
		}
		t.Path = filepath.ToSlash(rel)
		t.Labels = []string{}
		out = append(out, t)
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return nil, err
	}
	if err := rows.Close(); err != nil {
		return nil, err
	}
	if len(out) == 0 {
		return out, nil
	}
	labels := map[string][]string{}
	rows, err = ix.db.Query(`SELECT code, label FROM labels ORDER BY rowid`)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var code, label string
		if err := rows.Scan(&code, &label); err != nil {
			rows.Close()
			return nil, err
		}
		labels[code] = append(labels[code], label)
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return nil, err
	}
	if err := rows.Close(); err != nil {
		return nil, err
	}
	for i := range out {
		if l, ok := labels[out[i].Code]; ok {
			out[i].Labels = l
		}
	}
	return out, nil
}

var inverse = map[string]string{"blocks": "blocked-by", "relates": "relates", "duplicates": "duplicated-by"}

// Links returns a ticket's own links in the order written, then the inverse of every link another ticket holds
// to it, grouped as blocked-by, relates, duplicated-by. Each link carries the other ticket's title.
func (ix *Index) Links(code string) ([]api.Link, error) {
	own, err := ix.links(`SELECT l.kind, l.target, coalesce(t.title, '') FROM links l LEFT JOIN tickets t ON t.code = l.target WHERE l.code = ? ORDER BY l.rowid`, code)
	if err != nil {
		return nil, err
	}
	in, err := ix.links(`SELECT l.kind, l.code, coalesce(t.title, '') FROM links l LEFT JOIN tickets t ON t.code = l.code WHERE l.target = ? ORDER BY l.rowid`, code)
	if err != nil {
		return nil, err
	}
	sort.SliceStable(in, func(i, j int) bool {
		return slices.Index(store.LinkKinds, in[i].Kind) < slices.Index(store.LinkKinds, in[j].Kind)
	})
	for i := range in {
		in[i].Kind = inverse[in[i].Kind]
	}
	return append(own, in...), nil
}

func (ix *Index) links(query, code string) ([]api.Link, error) {
	rows, err := ix.db.Query(query, code)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []api.Link{}
	for rows.Next() {
		var l api.Link
		if err := rows.Scan(&l.Kind, &l.Code, &l.Title); err != nil {
			return nil, err
		}
		out = append(out, l)
	}
	return out, rows.Err()
}
