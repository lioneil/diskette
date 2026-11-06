package cli

import (
	"fmt"

	"github.com/spf13/cobra"
)

func (a *app) moveCmd() *cobra.Command {
	var pos int
	c := &cobra.Command{
		Use:   "move CODE COLUMN",
		Short: "Move a ticket to a column, optionally to a place among its tickets",
		Args:  args(2, "move CODE COLUMN [--index N]"),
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
			fmt.Fprintf(a.stdout, "%s\t%s\n", t.Code, t.Path)
			return nil
		},
	}
	c.Flags().IntVar(&pos, "index", 0, "0-based place among the column's tickets, in the one order every list follows")
	return c
}
