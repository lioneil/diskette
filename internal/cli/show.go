package cli

import (
	"fmt"
	"io"
	"strconv"
	"strings"
	"text/tabwriter"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
)

func (a *app) showCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "show CODE",
		Short: "Print a ticket's fields, links, documents, body and comments",
		Args:  args(1, "show CODE"),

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
			w := tabwriter.NewWriter(a.stdout, 0, 0, 2, ' ', 0)
			for _, field := range [][2]string{
				{"code", t.Code}, {"title", t.Title}, {"status", t.Column}, {"type", t.Type}, {"priority", t.Priority},
				{"assignee", t.Assignee}, {"reporter", t.Reporter}, {"labels", strings.Join(t.Labels, ", ")}, {"points", points},
				{"due", t.Due}, {"parent", t.Parent}, {"sprint", t.Sprint}, {"created", t.Created}, {"updated", t.Updated}, {"resolved", t.Resolved},
				{"path", t.Path}, {"hash", t.Hash},
			} {
				if field[1] != "" {
					fmt.Fprintf(w, "%s\t%s\n", field[0], field[1])
				}
			}
			for _, l := range d.Links {
				fmt.Fprintf(w, "%s\t%s\n", strings.ReplaceAll(l.Kind, "-", " "), strings.TrimSpace(l.Code+" "+l.Title))
			}
			for _, doc := range d.Docs {
				fmt.Fprintf(w, "%s\t%s\n", doc.Kind, doc.Path)
			}
			if err := w.Flush(); err != nil {
				return err
			}
			fmt.Fprintf(a.stdout, "\n%s", t.Body)
			if len(d.Comments) > 0 {
				fmt.Fprint(a.stdout, "\nComments\n")
				writeComments(a.stdout, d.Comments)
			}
			return nil
		},
	}
}

// writeComments prints each comment as "author  created  id" and its text, with replies indented two spaces
// under the comment they answer. A reply to a comment that is not there prints at the top level.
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
	var print func(cs []api.Comment, depth int)
	print = func(cs []api.Comment, depth int) {
		pad := strings.Repeat("  ", depth)
		for _, c := range cs {
			fmt.Fprintf(w, "\n%s%s  %s  %s\n", pad, c.Author, c.Created, c.ID)
			for _, line := range strings.Split(strings.TrimRight(c.Body, "\n"), "\n") {
				fmt.Fprintf(w, "%s%s\n", pad, line)
			}
			print(replies[c.ID], depth+1)
		}
	}
	print(top, 0)
}
