// Package userdb is this user's own database, diskette.sqlite in the diskette folder of the user's config folder,
// closed to the machine's other users. It holds the bearer tokens agents send to diskette serve's MCP endpoint, one per
// project folder and team handle. The database also holds the boards running on this machine, and remembers the folders
// that were served, when diskette last looked for a newer release and what it found, and whether the user turned that
// check off.
package userdb

import (
	"crypto/rand"
	"database/sql"
	"errors"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"time"

	_ "modernc.org/sqlite"
)

type DB struct{ db *sql.DB }

// Path is where the database is kept.
func Path() (string, error) {
	dir, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(dir, "diskette", "diskette.sqlite"), nil
}

// Open opens the database at path, creating it, and its folder, then tightens both to be readable by this user alone,
// even when they already existed with wider modes. Windows ignores the modes: there a new folder and database inherit
// the access list of the folder above. At the path Path returns that is %AppData%, which by default grants access only
// to the user, SYSTEM and Administrators. Open leaves a list someone widened by hand as it is.
func Open(path string) (*DB, error) { return openWaiting(path, 5*time.Second) }

// OpenBriefly is Open for work a command can do without: a call that finds the database locked by another process fails
// within a twentieth of a second, where one of Open's waits up to 5 seconds.
func OpenBriefly(path string) (*DB, error) { return openWaiting(path, 50*time.Millisecond) }

// openWaiting is Open with busy as the longest a call waits for another process's lock.
func openWaiting(path string, busy time.Duration) (*DB, error) {
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return nil, err
	}
	f, err := os.OpenFile(path, os.O_RDWR|os.O_CREATE, 0o600)
	if err != nil {
		return nil, err
	}
	f.Close()
	if err := os.Chmod(path, 0o600); err != nil {
		return nil, err
	}
	if err := os.Chmod(filepath.Dir(path), 0o700); err != nil {
		return nil, err
	}
	db, err := sql.Open("sqlite", "file:"+filepath.ToSlash(path)+"?_pragma=busy_timeout("+strconv.FormatInt(busy.Milliseconds(), 10)+")&_txlock=immediate")
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	if _, err := db.Exec(`CREATE TABLE IF NOT EXISTS mcp_tokens (project TEXT NOT NULL, handle TEXT NOT NULL, token TEXT NOT NULL UNIQUE, created TEXT NOT NULL, PRIMARY KEY (project, handle))`); err != nil {
		db.Close()
		return nil, err
	}
	if _, err := db.Exec(`CREATE TABLE IF NOT EXISTS boards (folder TEXT PRIMARY KEY, name TEXT NOT NULL, key TEXT NOT NULL, url TEXT NOT NULL, host TEXT NOT NULL, port INTEGER NOT NULL, pid INTEGER NOT NULL, started TEXT NOT NULL, secret TEXT NOT NULL, log TEXT NOT NULL, allow_writes INTEGER NOT NULL DEFAULT 0)`); err != nil {
		db.Close()
		return nil, err
	}
	if err := addAllowWrites(db); err != nil {
		db.Close()
		return nil, err
	}
	if _, err := db.Exec(`CREATE TABLE IF NOT EXISTS folders (folder TEXT PRIMARY KEY, name TEXT NOT NULL, key TEXT NOT NULL, served TEXT NOT NULL)`); err != nil {
		db.Close()
		return nil, err
	}
	if _, err := db.Exec(`CREATE TABLE IF NOT EXISTS release_check (id INTEGER PRIMARY KEY CHECK (id = 1), started INTEGER NOT NULL, latest TEXT NOT NULL)`); err != nil {
		db.Close()
		return nil, err
	}
	// The table holds one row while the user has the check turned off, and none otherwise.
	if _, err := db.Exec(`CREATE TABLE IF NOT EXISTS release_check_off (id INTEGER PRIMARY KEY CHECK (id = 1))`); err != nil {
		db.Close()
		return nil, err
	}
	return &DB{db: db}, nil
}

// addAllowWrites adds the column allow_writes to a boards table made without it. Several diskette processes can open the
// database at once, so it looks again inside a transaction that holds the write lock before it alters the table. The
// first look takes no lock, so that an open of an up-to-date database never waits for a writer.
func addAllowWrites(db *sql.DB) error {
	const count = `SELECT COUNT(*) FROM pragma_table_info('boards') WHERE name = 'allow_writes'`
	var n int
	if err := db.QueryRow(count).Scan(&n); err != nil || n > 0 {
		return err
	}
	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if err := tx.QueryRow(count).Scan(&n); err != nil || n > 0 {
		return err
	}
	if _, err := tx.Exec(`ALTER TABLE boards ADD COLUMN allow_writes INTEGER NOT NULL DEFAULT 0`); err != nil {
		return err
	}
	return tx.Commit()
}

// Board is a board running on this machine. Secret stops it and never leaves the database and the request that carries it.
// AllowWrites records that serve was told to let other devices change tickets, so a restarted board keeps the same access.
type Board struct {
	Folder  string    `json:"folder"`
	Name    string    `json:"name"`
	Key     string    `json:"key"`
	URL     string    `json:"url"`
	Host    string    `json:"host"`
	Port    int       `json:"port"`
	PID     int       `json:"pid"`
	Started time.Time `json:"started"`
	Log     string    `json:"log,omitempty"`
	Secret  string    `json:"-"`

	AllowWrites bool `json:"-"`
}

// AddBoard records b, replacing the row of its folder.
func (d *DB) AddBoard(b Board) error {
	_, err := d.db.Exec(`INSERT INTO boards (folder, name, key, url, host, port, pid, started, secret, log, allow_writes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT (folder) DO UPDATE SET name = excluded.name, key = excluded.key, url = excluded.url, host = excluded.host, port = excluded.port, pid = excluded.pid, started = excluded.started, secret = excluded.secret, log = excluded.log, allow_writes = excluded.allow_writes`,
		b.Folder, b.Name, b.Key, b.URL, b.Host, b.Port, b.PID, b.Started.Format(time.RFC3339Nano), b.Secret, b.Log, b.AllowWrites)
	return err
}

// Boards returns the recorded boards, the oldest start first.
func (d *DB) Boards() ([]Board, error) {
	rows, err := d.db.Query(`SELECT folder, name, key, url, host, port, pid, started, secret, log, allow_writes FROM boards`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var boards []Board
	for rows.Next() {
		var b Board
		var started string
		if err := rows.Scan(&b.Folder, &b.Name, &b.Key, &b.URL, &b.Host, &b.Port, &b.PID, &started, &b.Secret, &b.Log, &b.AllowWrites); err != nil {
			return nil, err
		}
		if b.Started, err = time.Parse(time.RFC3339Nano, started); err != nil {
			return nil, err
		}
		boards = append(boards, b)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	sort.SliceStable(boards, func(i, j int) bool { return boards[i].Started.Before(boards[j].Started) })
	return boards, nil
}

// RemoveBoard deletes the row of folder when it still belongs to pid, so a board shutting down never removes the row of
// the board that took its folder.
func (d *DB) RemoveBoard(folder string, pid int) error {
	_, err := d.db.Exec(`DELETE FROM boards WHERE folder = ? AND pid = ?`, folder, pid)
	return err
}

// Folder is a folder a board was once served from.
type Folder struct {
	Folder string    `json:"folder"`
	Name   string    `json:"name"`
	Key    string    `json:"key"`
	Served time.Time `json:"served"`
}

// AddFolder records f, replacing the row of its folder, and sets Served to now. The time is written in UTC so that
// rows compare the same whatever time zone each was written in.
func (d *DB) AddFolder(f Folder) error {
	_, err := d.db.Exec(`INSERT INTO folders (folder, name, key, served) VALUES (?, ?, ?, ?)
		ON CONFLICT (folder) DO UPDATE SET name = excluded.name, key = excluded.key, served = excluded.served`,
		f.Folder, f.Name, f.Key, time.Now().UTC().Format(time.RFC3339Nano))
	return err
}

// Folders returns the recorded folders, the most recently served first.
func (d *DB) Folders() ([]Folder, error) {
	rows, err := d.db.Query(`SELECT folder, name, key, served FROM folders`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var folders []Folder
	for rows.Next() {
		var f Folder
		var served string
		if err := rows.Scan(&f.Folder, &f.Name, &f.Key, &served); err != nil {
			return nil, err
		}
		if f.Served, err = time.Parse(time.RFC3339Nano, served); err != nil {
			return nil, err
		}
		folders = append(folders, f)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	sort.SliceStable(folders, func(i, j int) bool { return folders[i].Served.After(folders[j].Served) })
	return folders, nil
}

// RemoveFolder deletes the row of folder.
func (d *DB) RemoveFolder(folder string) error {
	_, err := d.db.Exec(`DELETE FROM folders WHERE folder = ?`, folder)
	return err
}

// ClaimReleaseCheck reports whether a check for a newer release is due, and records now as its start when it is. It is
// due when none was recorded, when the last one started every or longer before now, and when the recorded start is after
// now, as it is once a wrong clock was set right. Of two calls at the same time, one gets true.
func (d *DB) ClaimReleaseCheck(now time.Time, every time.Duration) (bool, error) {
	at, before := now.Unix(), now.Add(-every).Unix()
	var started int64
	err := d.db.QueryRow(`SELECT started FROM release_check`).Scan(&started)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return false, err
	}
	// Most calls end here, with no write.
	if err == nil && started > before && started <= at {
		return false, nil
	}
	res, err := d.db.Exec(`INSERT INTO release_check (id, started, latest) VALUES (1, ?, '')
		ON CONFLICT (id) DO UPDATE SET started = excluded.started WHERE release_check.started <= ? OR release_check.started > ?`, at, before, at)
	if err != nil {
		return false, err
	}
	n, err := res.RowsAffected()
	return n == 1, err
}

// SetLatestRelease records version as the latest release, which the claimed check found.
func (d *DB) SetLatestRelease(version string) error {
	_, err := d.db.Exec(`UPDATE release_check SET latest = ?`, version)
	return err
}

// LatestRelease is the version the last check that got an answer found, and empty when none did.
func (d *DB) LatestRelease() (string, error) {
	var latest string
	err := d.db.QueryRow(`SELECT latest FROM release_check`).Scan(&latest)
	if errors.Is(err, sql.ErrNoRows) {
		return "", nil
	}
	return latest, err
}

// ReleaseCheckOff reports whether the user turned the check for a newer release off.
func (d *DB) ReleaseCheckOff() (bool, error) {
	var n int
	err := d.db.QueryRow(`SELECT COUNT(*) FROM release_check_off`).Scan(&n)
	return n > 0, err
}

// SetReleaseCheckOff records whether the user turned the check for a newer release off. It writes only a change.
func (d *DB) SetReleaseCheckOff(off bool) error {
	was, err := d.ReleaseCheckOff()
	if err != nil || was == off {
		return err
	}
	query := `DELETE FROM release_check_off`
	if off {
		query = `INSERT OR IGNORE INTO release_check_off (id) VALUES (1)`
	}
	_, err = d.db.Exec(query)
	return err
}

func (d *DB) Close() error { return d.db.Close() }

// Token returns the token that acts as handle in the project folder project, minting one the first time, and a new
// one in its place when rotate is set.
func (d *DB) Token(project, handle string, rotate bool) (string, error) {
	if !rotate {
		var token string
		err := d.db.QueryRow(`SELECT token FROM mcp_tokens WHERE project = ? AND handle = ?`, project, handle).Scan(&token)
		if err == nil {
			return token, nil
		}
		if !errors.Is(err, sql.ErrNoRows) {
			return "", err
		}
	}
	token := "dsk_" + rand.Text()
	created := time.Now().Format(time.RFC3339)
	if !rotate {
		// A concurrent caller may have minted a token since the lookup above, so return whichever token is stored.
		if _, err := d.db.Exec(`INSERT INTO mcp_tokens (project, handle, token, created) VALUES (?, ?, ?, ?) ON CONFLICT (project, handle) DO NOTHING`, project, handle, token, created); err != nil {
			return "", err
		}
		var kept string
		if err := d.db.QueryRow(`SELECT token FROM mcp_tokens WHERE project = ? AND handle = ?`, project, handle).Scan(&kept); err != nil {
			return "", err
		}
		return kept, nil
	}
	_, err := d.db.Exec(`INSERT INTO mcp_tokens (project, handle, token, created) VALUES (?, ?, ?, ?) ON CONFLICT (project, handle) DO UPDATE SET token = excluded.token, created = excluded.created`, project, handle, token, created)
	if err != nil {
		return "", err
	}
	return token, nil
}

// Handle returns the handle token acts as in the project folder project, and false for a token it does not know there.
func (d *DB) Handle(project, token string) (string, bool, error) {
	var handle string
	err := d.db.QueryRow(`SELECT handle FROM mcp_tokens WHERE project = ? AND token = ?`, project, token).Scan(&handle)
	if errors.Is(err, sql.ErrNoRows) {
		return "", false, nil
	}
	if err != nil {
		return "", false, err
	}
	return handle, true, nil
}
