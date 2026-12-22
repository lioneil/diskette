package cli

import (
	"io"
	"os"
	"strconv"
	"strings"
	"unicode/utf8"

	"golang.org/x/term"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
)

const (
	bold  = "\x1b[1m"
	dim   = "\x1b[2m"
	reset = "\x1b[0m"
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

// terminal reports whether w takes colour and its width: false and 0 unless w is a terminal and NO_COLOR is unset.
func terminal(w io.Writer) (bool, int) {
	f, ok := w.(*os.File)
	if !ok || os.Getenv("NO_COLOR") != "" || !term.IsTerminal(int(f.Fd())) {
		return false, 0
	}
	width, _, err := term.GetSize(int(f.Fd()))
	if err != nil {
		return true, 0
	}
	return true, width
}

// isTerminal reports whether stream, a reader or a writer, is a terminal, whatever NO_COLOR says.
func isTerminal(stream any) bool {
	f, ok := stream.(*os.File)
	return ok && term.IsTerminal(int(f.Fd()))
}
