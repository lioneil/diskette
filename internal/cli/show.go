package cli

import (
	"fmt"
	"io"
	"strconv"
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
)

func (a *app) showCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "show CODE",
		Short:   "Print a ticket's fields, links, documents, body and comments",
		Example: examples("diskette show DEV-0001", "diskette show DEV-0001 --json"),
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
			return nil
		},
	}
}

// writeComments prints each comment as "author  created  id" and its text, with "edited" after the time of an
// edited one and replies indented two spaces under the comment they answer. A reply to a comment that is not there prints at the top level.
func writeComments(w io.Writer, comments []api.Comment) {
	ids := map[string]bool{}
	for _, c := range comments {
		ids[c.ID] = true
	}
	replies := map[string][]api.Comment{}
	var top []api.Comment
	for _, c := range comments {
		if c.ReplyTo != "" && ids[c.ReplyTo] {
			replies[c.ReplyTo] = append(replies[c.ReplyTo], c)
		} else {
			top = append(top, c)
		}
	}
	p := paintFor(w)
	var print func(cs []api.Comment, depth int)
	print = func(cs []api.Comment, depth int) {
		pad := strings.Repeat("  ", depth)
		for _, c := range cs {
			when := p.paint(dim, c.Created)
			if c.Edited != "" {
				when += "  " + p.paint(dim, "edited")
			}
			fmt.Fprintf(w, "\n%s%s  %s  %s\n", pad, p.paint(bold, c.Author), when, p.paint(dim, c.ID))
			for _, line := range strings.Split(strings.TrimRight(c.Body, "\n"), "\n") {
				fmt.Fprintf(w, "%s%s\n", pad, line)
			}
			print(replies[c.ID], depth+1)
		}
	}
	print(top, 0)
}
