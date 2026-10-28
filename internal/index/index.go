// Package index keeps .diskette/state.sqlite in line with the ticket files and answers queries from it.
package index

import (
	"database/sql"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"sort"
	"strings"

	_ "modernc.org/sqlite"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/store"
)

const schemaVersion = "1"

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
	ord INTEGER,
	created TEXT NOT NULL,
	updated TEXT NOT NULL,
	resolved TEXT NOT NULL,
	body TEXT NOT NULL
);
CREATE TABLE labels (code TEXT NOT NULL, label TEXT NOT NULL);
CREATE INDEX labels_code ON labels (code);
CREATE VIRTUAL TABLE tickets_fts USING fts5 (code UNINDEXED, title, body);
`

const ticketColumns = `code, column_name, path, hash, title, type, priority, assignee, reporter, points, due, parent, ord, created, updated, resolved, body`

type Index struct {
	db  *sql.DB
	cfg *config.Config
}

// Changes lists the codes a refresh found added, updated, removed or moved, and anything it skipped.
type Changes struct {
	Added, Updated, Removed, Moved []string
	Warnings                       []string
}

// Query filters a listing. Values within one field are ORed, fields are ANDed, and Text is matched
// word by word as prefixes. Hidden columns are left out unless All is set or Columns names them.
type Query struct {
	Columns, Types, Priorities, Assignees, Labels []string
	Text                                          string
	All                                           bool
}

// Open opens the project's index, rebuilding it from scratch when it is unreadable or from another schema.
func Open(cfg *config.Config) (*Index, error) {
	path := filepath.Join(cfg.StateDir(), "state.sqlite")
	ix, err := open(cfg, path)
	if err == nil {
		return ix, nil
	}
	for _, suffix := range []string{"", "-wal", "-shm"} {
		os.Remove(path + suffix)
	}
	return open(cfg, path)
}

func open(cfg *config.Config, path string) (*Index, error) {
	dsn := "file:" + filepath.ToSlash(path) + "?_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)&_txlock=immediate"
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	ix := &Index{db: db, cfg: cfg}
	if err := ix.ensureSchema(); err != nil {
		db.Close()
		return nil, err
	}
	return ix, nil
}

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
		return fmt.Errorf("index schema %s is not %s", version, schemaVersion)
	}
	var tables int
	if err := tx.QueryRow(`SELECT count(*) FROM sqlite_master`).Scan(&tables); err != nil {
		return err
	}
	if tables > 0 {
		return errors.New("index schema is unknown")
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
func (ix *Index) Refresh() (Changes, error) {
	var ch Changes
	found := map[string]fileState{}
	for _, column := range ix.cfg.Workflow.Columns {
		paths, err := filepath.Glob(filepath.Join(ix.cfg.TicketsDir(), column, "*", "*-ticket-*.md"))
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
	}

	tx, err := ix.db.Begin()
	if err != nil {
		return ch, err
	}
	defer tx.Rollback()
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
		if err := upsert(tx, ticket.API(ix.cfg.Dir), state); err != nil {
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

func upsert(tx *sql.Tx, t api.Ticket, state fileState) error {
	if err := remove(tx, t.Code); err != nil {
		return err
	}
	_, err := tx.Exec(`INSERT INTO tickets (code, column_name, path, mtime, size, hash, title, type, priority, assignee, reporter, points, due, parent, ord, created, updated, resolved, body)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		t.Code, t.Column, state.path, state.mtime, state.size, t.Hash, t.Title, t.Type, t.Priority, t.Assignee, t.Reporter, t.Points, t.Due, t.Parent, t.Order, t.Created, t.Updated, t.Resolved, t.Body)
	if err != nil {
		return err
	}
	for _, label := range t.Labels {
		if _, err := tx.Exec(`INSERT INTO labels (code, label) VALUES (?, ?)`, t.Code, label); err != nil {
			return err
		}
	}
	_, err = tx.Exec(`INSERT INTO tickets_fts (code, title, body) VALUES (?, ?, ?)`, t.Code, t.Title, t.Body)
	return err
}

func remove(tx *sql.Tx, code string) error {
	for _, q := range []string{`DELETE FROM tickets WHERE code = ?`, `DELETE FROM labels WHERE code = ?`, `DELETE FROM tickets_fts WHERE code = ?`} {
		if _, err := tx.Exec(q, code); err != nil {
			return err
		}
	}
	return nil
}

// Get returns the indexed ticket with code, and false when there is none.
func (ix *Index) Get(code string) (api.Ticket, bool, error) {
	tickets, err := ix.query(`SELECT `+ticketColumns+` FROM tickets WHERE code = ?`, code)
	if err != nil || len(tickets) == 0 {
		return api.Ticket{}, false, err
	}
	return tickets[0], true, nil
}

// List returns the tickets matching q, in workflow column order, then lane order, then code.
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
	if len(q.Labels) > 0 {
		where = append(where, "code IN (SELECT code FROM labels WHERE label IN ("+strings.TrimSuffix(strings.Repeat("?, ", len(q.Labels)), ", ")+"))")
		for _, l := range q.Labels {
			args = append(args, l)
		}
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
	sort.SliceStable(tickets, func(i, j int) bool { return ix.less(tickets[i], tickets[j]) })
	return tickets, nil
}

func (ix *Index) less(a, b api.Ticket) bool {
	if ca, cb := ix.cfg.ColumnIndex(a.Column), ix.cfg.ColumnIndex(b.Column); ca != cb {
		return ca < cb
	}
	switch {
	case a.Order != nil && b.Order != nil && *a.Order != *b.Order:
		return *a.Order < *b.Order
	case a.Order != nil && b.Order == nil:
		return true
	case a.Order == nil && b.Order != nil:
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
		var points, order sql.NullInt64
		if err := rows.Scan(&t.Code, &t.Column, &path, &t.Hash, &t.Title, &t.Type, &t.Priority, &t.Assignee, &t.Reporter, &points, &t.Due, &t.Parent, &order, &t.Created, &t.Updated, &t.Resolved, &t.Body); err != nil {
			rows.Close()
			return nil, err
		}
		if points.Valid {
			n := int(points.Int64)
			t.Points = &n
		}
		if order.Valid {
			n := int(order.Int64)
			t.Order = &n
		}
		rel, err := filepath.Rel(ix.cfg.Dir, path)
		if err != nil {
			rel = path
		}
		t.Path = filepath.ToSlash(rel)
		t.Labels = []string{}
		out = append(out, t)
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
