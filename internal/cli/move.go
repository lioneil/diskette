package cli

import (
	"fmt"

	"github.com/spf13/cobra"
)

func (a *app) moveCmd() *cobra.Command {
	var pos int
	c := &cobra.Command{
		Use:     "move CODE COLUMN",
		Short:   "Move a ticket to a column, optionally to a place among its tickets",
		Example: examples("diskette move DEV-0001 in-progress", "diskette move DEV-0001 todo --index 0"),
		Long: `Moves a ticket to a column, optionally to a place among its tickets.

An epic with tickets follows them through the columns: it stays in the first column until one is under way, moves to the first started column while work goes on, and to the first resolved column once every ticket is resolved. Moving it to another column is refused; reordering it in its column, moving it to the column its tickets give, and archiving it with diskette delete still work.`,
		Args:              args(2, "move CODE COLUMN [--index N]"),
		ValidArgsFunction: positional(completeTicket, completeColumn),
		RunE: func(c *cobra.Command, argv []string) error {
			var p *int
			if c.Flags().Changed("index") {
				p = &pos
			}
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			t, err := s.Move(argv[0], argv[1], p)
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(t)
			}
			fmt.Fprintf(a.stdout, "%s\t%s\n", paintFor(a.stdout).paint(bold, t.Code), t.Path)
			return nil
		},
	}
	c.Flags().IntVar(&pos, "index", 0, "0-based place among the column's tickets, in the one order every list follows")
	return c
}
