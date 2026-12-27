package cli

import (
	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/index"
)

func (a *app) listCmd() *cobra.Command {
	var all bool
	c := &cobra.Command{
		Use:     "list [QUERY...]",
		Short:   "List tickets",
		Example: examples("diskette list", "diskette list status=in-progress assignee=me", "diskette list sprint=current type=bug"),
		Long:    "Each QUERY term is key=value (status, column, type, priority, assignee, label, sprint, due) or free text. sprint=current names the active sprint, sprint=none the tickets in no sprint, assignee=me the handle diskette whoami prints, due=overdue the tickets past their due date and due=none the ones with no due date. due also takes a YYYY-MM-DD date. Repeating a key matches any of its values; different keys must all match. Tickets list in one order: by rank, then by code, with unranked tickets last.",

		ValidArgsFunction: completeQuery,
		RunE: func(_ *cobra.Command, argv []string) error {
			q, err := index.ParseQuery(argv, all)
			if err != nil {
				return err
			}
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			tickets, err := s.Tickets(q)
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(tickets)
			}
			return writeTable(a.stdout, s.Config(), tickets)
		},
	}
	c.Flags().BoolVar(&all, "all", false, "include hidden columns such as archived")
	return c
}
