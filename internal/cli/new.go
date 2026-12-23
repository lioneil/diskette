package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) newCmd() *cobra.Command {
	var in domain.NewTicket
	var points int
	c := &cobra.Command{
		Use:     `new "Title"`,
		Short:   "Create a ticket under the default key, or the one --key names, in the first column, or the one --column names",
		Example: examples(`diskette new "Fix login"`, `diskette new "Fix login" -t bug -p High -a mara`, `diskette new "Add dark mode" -l web -s current`),
		Args:    args(1, `new "Title" [flags]`),
		RunE: func(c *cobra.Command, argv []string) error {
			in.Title = argv[0]
			if c.Flags().Changed("points") {
				in.Points = &points
			}
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			t, err := s.Create(in)
			if err != nil {
				return err
			}
			if t.Warning != "" {
				a.warn(t.Warning)
			}
			if a.json {
				return a.printJSON(t)
			}
			fmt.Fprintf(a.stdout, "%s\t%s\n", paintFor(a.stdout).paint(bold, t.Code), t.Path)
			return nil
		},
	}
	f := c.Flags()
	f.StringVarP(&in.Type, "type", "t", "", "feature, task, bug or epic (default feature)")
	f.StringVarP(&in.Priority, "priority", "p", "", "Critical, High, Medium, Low or Trivial (default Medium)")
	f.StringVarP(&in.Assignee, "assignee", "a", "", "team handle")
	f.IntVar(&points, "points", 0, "story points")
	f.StringVar(&in.Due, "due", "", "due date, YYYY-MM-DD")
	f.StringVar(&in.Parent, "parent", "", "code of the parent epic")
	f.StringVarP(&in.Sprint, "sprint", "s", "", "sprint code, or current for the active sprint; an epic cannot join one")
	f.StringArrayVarP(&in.Labels, "label", "l", nil, "label (repeatable)")
	f.StringVarP(&in.Key, "key", "k", "", "the key the code starts with, one of project.keys in .diskette/config.yml (default project.key)")
	f.StringVarP(&in.Column, "column", "c", "", "the column to start in, at the bottom of its lane (default the first)")
	completeTicketFields(c)
	completeFlag(c, "key", completeKey)
	completeFlag(c, "column", completeColumn)
	return c
}
