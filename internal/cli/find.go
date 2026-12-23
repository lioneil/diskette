package cli

import (
	"fmt"

	"github.com/spf13/cobra"
)

func (a *app) findCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "find CODE",
		Short:   "Print a ticket's column and path",
		Example: examples("diskette find DEV-0001"),
		Args:    args(1, "find CODE"),

		ValidArgsFunction: positional(completeTicket),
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
				return a.printJSON(map[string]string{"code": t.Code, "column": t.Column, "path": t.Path})
			}
			fmt.Fprintf(a.stdout, "%s\t%s\n", paintFor(a.stdout).paint(columnStyle(s.Config(), t.Column), t.Column), t.Path)
			return nil
		},
	}
}
