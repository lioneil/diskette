// Package userdb is this user's own database, diskette.sqlite in the diskette folder of the user's config folder,
// readable by the user alone. It holds the bearer tokens agents send to diskette serve's MCP endpoint, one per project
// folder and team handle.
package userdb

import (
	"crypto/rand"
	"database/sql"
	"errors"
	"os"
	"path/filepath"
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
// even when they already existed with wider modes.
func Open(path string) (*DB, error) {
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
	db, err := sql.Open("sqlite", "file:"+filepath.ToSlash(path)+"?_pragma=busy_timeout(5000)&_txlock=immediate")
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	if _, err := db.Exec(`CREATE TABLE IF NOT EXISTS mcp_tokens (project TEXT NOT NULL, handle TEXT NOT NULL, token TEXT NOT NULL UNIQUE, created TEXT NOT NULL, PRIMARY KEY (project, handle))`); err != nil {
		db.Close()
		return nil, err
	}
	return &DB{db: db}, nil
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
