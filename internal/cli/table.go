package cli

import (
	"fmt"
	"io"
	"strconv"
	"strings"
	"text/tabwriter"
	"unicode/utf8"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/domain"
)

// writeTable prints tickets borderless: ID  P  STATUS  ASSIGNEE  TITLE. On a terminal without NO_COLOR,
// the header and codes are bold, the priority and status colored and the title cut to the terminal width.
func writeTable(w io.Writer, cfg *config.Config, tickets []api.Ticket) error {
	color, width := terminal(w)
	p := painter(color)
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
		styles := []string{bold, bold, bold, bold}
		if n > 0 {
			styles = []string{bold, priorityStyle(tickets[n-1].Priority), columnStyle(cfg, r[2]), ""}
		}
		for i := range widths {
			gap := strings.Repeat(" ", widths[i]-utf8.RuneCountInString(r[i])+2)
			b.WriteString(p.paint(styles[i], r[i]) + gap)
		}
		title := r[4]
		if room > 0 && utf8.RuneCountInString(title) > room {
			title = string([]rune(title)[:room-1]) + "…"
		}
		if n == 0 {
			title = p.paint(bold, title)
		}
		b.WriteString(title + "\n")
	}
	_, err := io.WriteString(w, b.String())
	return err
}

// writeRows prints rows borderless with two spaces between columns, the first row as the header, which is bold on a
// terminal without NO_COLOR. style gives a cell below the header its style by column number; nil styles only the first
// column, bold.
func writeRows(w io.Writer, rows [][]string, style func(col int, cell string) string) error {
	p := paintFor(w)
	widths := make([]int, len(rows[0]))
	for _, r := range rows {
		for i, cell := range r {
			widths[i] = max(widths[i], utf8.RuneCountInString(cell))
		}
	}
	var b strings.Builder
	for n, r := range rows {
		for i, cell := range r {
			code := ""
			switch {
			case n == 0 || style == nil && i == 0:
				code = bold
			case style != nil:
				code = style(i, cell)
			}
			b.WriteString(p.paint(code, cell))
			if i < len(r)-1 {
				b.WriteString(strings.Repeat(" ", widths[i]-utf8.RuneCountInString(cell)+2))
			}
		}
		b.WriteString("\n")
	}
	_, err := io.WriteString(w, b.String())
	return err
}

// field is one line of show: its name, its value and the value's style.
type field struct{ name, value, style string }

// writeFields prints one line per field with a value, the names padded to line the values up. Plain output goes through
// tabwriter, which gives a tab or a line break in a value its own column or line. tabwriter counts color codes as width,
// so a terminal pads the names here.
func writeFields(w io.Writer, fields []field) error {
	p := paintFor(w)
	if !p {
		tw := tabwriter.NewWriter(w, 0, 0, 2, ' ', 0)
		for _, f := range fields {
			if f.value != "" {
				fmt.Fprintf(tw, "%s\t%s\n", f.name, f.value)
			}
		}
		return tw.Flush()
	}
	width := 0
	for _, f := range fields {
		if f.value != "" {
			width = max(width, utf8.RuneCountInString(f.name))
		}
	}
	var b strings.Builder
	for _, f := range fields {
		if f.value != "" {
			gap := strings.Repeat(" ", width-utf8.RuneCountInString(f.name)+2)
			b.WriteString(p.paint(dim, f.name) + gap + p.paint(f.style, f.value) + "\n")
		}
	}
	_, err := io.WriteString(w, b.String())
	return err
}
