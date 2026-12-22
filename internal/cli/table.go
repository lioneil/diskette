package cli

import (
	"io"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
)

// writeTable prints tickets borderless: ID  P  STATUS  ASSIGNEE  TITLE. On a terminal without NO_COLOR,
// the header and codes are bold, the status dimmed and the title cut to the terminal width.
func writeTable(w io.Writer, tickets []api.Ticket) error {
	color, width := terminal(w)
	rows := [][]string{{"ID", "P", "STATUS", "ASSIGNEE", "TITLE"}}
	for _, t := range tickets {
		rows = append(rows, []string{t.Code, strconv.Itoa(domain.Rank(t.Priority)), t.Column, t.Assignee, t.Title})
	}
	widths := make([]int, 4)
	for _, r := range rows {
		for i := range widths {
			widths[i] = max(widths[i], utf8.RuneCountInString(r[i]))
		}
	}
	room := 0
	if width > 0 {
		room = max(width-(widths[0]+widths[1]+widths[2]+widths[3]+8), 10)
	}
	var b strings.Builder
	for n, r := range rows {
		for i := range widths {
			text, gap := r[i], strings.Repeat(" ", widths[i]-utf8.RuneCountInString(r[i])+2)
			if color && (n == 0 || i == 0) {
				text = bold + text + reset
			} else if color && i == 2 {
				text = dim + text + reset
			}
			b.WriteString(text + gap)
		}
		title := r[4]
		if room > 0 && utf8.RuneCountInString(title) > room {
			title = string([]rune(title)[:room-1]) + "…"
		}
		if color && n == 0 {
			title = bold + title + reset
		}
		b.WriteString(title + "\n")
	}
	_, err := io.WriteString(w, b.String())
	return err
}

// writeRows prints rows borderless with two spaces between columns, the first row as the header. On a terminal
// without NO_COLOR the header and the first column are bold.
func writeRows(w io.Writer, rows [][]string) error {
	color, _ := terminal(w)
	widths := make([]int, len(rows[0]))
	for _, r := range rows {
		for i, cell := range r {
			widths[i] = max(widths[i], utf8.RuneCountInString(cell))
		}
	}
	var b strings.Builder
	for n, r := range rows {
		for i, cell := range r {
			text := cell
			if color && (n == 0 || i == 0) {
				text = bold + text + reset
			}
			b.WriteString(text)
			if i < len(r)-1 {
				b.WriteString(strings.Repeat(" ", widths[i]-utf8.RuneCountInString(cell)+2))
			}
		}
		b.WriteString("\n")
	}
	_, err := io.WriteString(w, b.String())
	return err
}
