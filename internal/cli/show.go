package cli

import (
	"cmp"
	"fmt"
	"io"
	"strconv"
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
)

func (a *app) showCmd() *cobra.Command {
	var history bool
	cmd := &cobra.Command{
		Use:     "show CODE",
		Short:   "Print a ticket's fields, links, documents, body and comments",
		Example: examples("diskette show DEV-0001", "diskette show DEV-0001 --json", "diskette show DEV-0001 --history"),
		Args:    args(1, "show CODE"),

		ValidArgsFunction: positional(completeTicket),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			d, err := s.Show(argv[0])
			if err != nil {
				return err
			}
			if history {
				if d.History, err = s.History(argv[0]); err != nil {
					return err
				}
			}
			if a.json {
				return a.printJSON(d)
			}
			t := d.Ticket
			points := ""
			if t.Points != nil {
				points = strconv.Itoa(*t.Points)
			}
			p := paintFor(a.stdout)
			fields := []field{
				{"code", t.Code, bold}, {"title", t.Title, ""}, {"status", t.Column, columnStyle(s.Config(), t.Column)}, {"type", t.Type, ""},
				{"priority", t.Priority, priorityStyle(t.Priority)}, {"assignee", t.Assignee, ""}, {"reporter", t.Reporter, ""},
				{"labels", strings.Join(t.Labels, ", "), ""}, {"points", points, ""}, {"due", t.Due, ""}, {"parent", t.Parent, bold},
				{"sprint", t.Sprint, bold}, {"created", t.Created, ""}, {"updated", t.Updated, ""}, {"resolved", t.Resolved, ""},
				{"path", t.Path, ""}, {"hash", t.Hash, ""},
			}
			for _, l := range d.Links {
				// Only the code of a link is bold, so it is painted here and the title stays plain.
				value := p.paint(bold, l.Code) + strings.TrimPrefix(strings.TrimSpace(l.Code+" "+l.Title), l.Code)
				fields = append(fields, field{strings.ReplaceAll(l.Kind, "-", " "), value, ""})
			}
			for _, doc := range d.Docs {
				fields = append(fields, field{doc.Kind, doc.Path, ""})
			}
			if err := writeFields(a.stdout, fields); err != nil {
				return err
			}
			fmt.Fprintf(a.stdout, "\n%s", t.Body)
			if len(d.Comments) > 0 {
				fmt.Fprintf(a.stdout, "\n%s\n", p.paint(yellow, "Comments"))
				writeComments(a.stdout, d.Comments)
			}
			if history {
				fmt.Fprintf(a.stdout, "\n%s\n", p.paint(yellow, "History"))
				writeHistory(a.stdout, d.History)
			}
			return nil
		},
	}
	cmd.Flags().BoolVar(&history, "history", false, "add the ticket's history, oldest first")
	return cmd
}

// writeComments prints each comment as "author  created  id" and its text, with "edited" after the time of an
// edited one.
func writeComments(w io.Writer, comments []api.Comment) {
	p := paintFor(w)
	for _, c := range comments {
		when := p.paint(dim, c.Created)
		if c.Edited != "" {
			when += "  " + p.paint(dim, "edited")
		}
		fmt.Fprintf(w, "\n%s  %s  %s\n%s\n", p.paint(bold, c.Author), when, p.paint(dim, c.ID), strings.TrimRight(c.Body, "\n"))
	}
}

// writeHistory prints each entry as "author  time  via" and its action, then a line for each changed field.
func writeHistory(w io.Writer, entries []api.HistoryEntry) {
	p := paintFor(w)
	for _, e := range entries {
		by := cmp.Or(e.By, "unknown")
		head := p.paint(bold, by)
		// A ticket whose created time is missing has none to print, and the separator goes with it.
		for _, part := range []string{e.At, e.Via} {
			if part != "" {
				head += "  " + p.paint(dim, part)
			}
		}
		fmt.Fprintf(w, "\n%s\n%s\n", head, strings.TrimSpace(e.Action+" "+e.Document))
		for _, c := range e.Changes {
			if c.Sections == nil {
				fmt.Fprintf(w, "  %s: %s -> %s\n", c.Field, historyText(c.From), historyText(c.To))
				continue
			}
			names := make([]string, len(c.Sections))
			for i, name := range c.Sections {
				names[i] = cmp.Or(name, "text before the first heading")
			}
			fmt.Fprintf(w, "  %s: %s\n", c.Field, strings.Join(names, ", "))
		}
	}
}

// historyText is a value of a history change as one line, with "none" for a missing one.
func historyText(v any) string {
	text := ""
	switch v := v.(type) {
	case []string:
		text = strings.Join(v, ", ")
	case nil:
	default:
		text = fmt.Sprint(v)
	}
	return cmp.Or(text, "none")
}
