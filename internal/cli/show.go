package cli

import (
	"fmt"
	"strconv"
	"strings"
	"text/tabwriter"

	"github.com/spf13/cobra"
)

func (a *app) showCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "show CODE",
		Short: "Print a ticket's fields, hash and body",
		Args:  args(1, "show CODE"),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			t, err := s.Get(argv[0])
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(t)
			}
			points := ""
			if t.Points != nil {
				points = strconv.Itoa(*t.Points)
			}
			w := tabwriter.NewWriter(a.stdout, 0, 0, 2, ' ', 0)
			for _, field := range [][2]string{
				{"code", t.Code}, {"title", t.Title}, {"status", t.Column}, {"type", t.Type}, {"priority", t.Priority},
				{"assignee", t.Assignee}, {"reporter", t.Reporter}, {"labels", strings.Join(t.Labels, ", ")}, {"points", points},
				{"due", t.Due}, {"parent", t.Parent}, {"created", t.Created}, {"updated", t.Updated}, {"resolved", t.Resolved},
				{"path", t.Path}, {"hash", t.Hash},
			} {
				if field[1] != "" {
					fmt.Fprintf(w, "%s\t%s\n", field[0], field[1])
				}
			}
			if err := w.Flush(); err != nil {
				return err
			}
			fmt.Fprintf(a.stdout, "\n%s", t.Body)
			return nil
		},
	}
}
