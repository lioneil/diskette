package main

import (
	"database/sql"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"

	_ "modernc.org/sqlite"
)

type Ticket struct {
	Code     string `json:"code"`
	Status   string `json:"status"`
	Priority int    `json:"priority"`
	Title    string `json:"title"`
}

var priorities = map[string]int{"Highest": 1, "High": 2, "Medium": 3, "Low": 4, "Lowest": 5}

var frontmatterPattern = regexp.MustCompile(`(?s)\A---\n(.*?)\n---\n`)

func Scan(root string) ([]Ticket, error) {
	files, err := filepath.Glob(filepath.Join(root, "docs", "dev", "*", "*", "*-ticket-*.md"))
	if err != nil {
		return nil, err
	}

	tickets := []Ticket{}
	for _, file := range files {
		text, err := os.ReadFile(file)
		if err != nil {
			return nil, err
		}
		fields := frontmatter(strings.ReplaceAll(string(text), "\r\n", "\n"))
		priority, ok := priorities[fields["priority"]]
		if !ok {
			priority = 3
		}
		dir := filepath.Dir(file)
		tickets = append(tickets, Ticket{Code: filepath.Base(dir), Status: filepath.Base(filepath.Dir(dir)), Priority: priority, Title: fields["title"]})
	}

	sort.Slice(tickets, func(i, j int) bool { return tickets[i].Code < tickets[j].Code })

	return tickets, nil
}

func frontmatter(text string) map[string]string {
	fields := map[string]string{}
	match := frontmatterPattern.FindStringSubmatch(text)
	if match == nil {
		return fields
	}
	for _, line := range strings.Split(match[1], "\n") {
		if key, value, ok := strings.Cut(line, ":"); ok {
			fields[strings.TrimSpace(key)] = strings.TrimSpace(value)
		}
	}
	return fields
}

func WriteIndex(root string, tickets []Ticket) (string, error) {
	dir := filepath.Join(root, ".diskette")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", err
	}
	path := filepath.Join(dir, "state.sqlite")

	db, err := sql.Open("sqlite", path)
	if err != nil {
		return "", err
	}
	defer db.Close()

	for _, statement := range []string{
		"PRAGMA journal_mode=WAL",
		"CREATE TABLE IF NOT EXISTS tickets (code TEXT PRIMARY KEY, status TEXT, priority INTEGER, title TEXT)",
	} {
		if _, err := db.Exec(statement); err != nil {
			return "", err
		}
	}

	tx, err := db.Begin()
	if err != nil {
		return "", err
	}
	defer tx.Rollback()
	if _, err := tx.Exec("DELETE FROM tickets"); err != nil {
		return "", err
	}
	for _, t := range tickets {
		if _, err := tx.Exec("INSERT INTO tickets (code, status, priority, title) VALUES (?, ?, ?, ?)", t.Code, t.Status, t.Priority, t.Title); err != nil {
			return "", err
		}
	}

	return path, tx.Commit()
}
