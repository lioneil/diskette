package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
)

func (a *app) docCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "doc CODE KIND",
		Short:   "Add a document such as a spec or plan to a ticket's folder",
		Example: examples("diskette doc DEV-0001 spec", "diskette doc DEV-0001 plan"),
		Long:    "Writes <CODE>-<KIND>-<slug>.md beside the ticket file and prints its path, or prints the path of the ticket's existing document of that kind.\n\nA spec or a plan is written from a skeleton (a bug's plan from the bugfix one) under the ticket's title; any other kind is written with its title only. A project overrides a skeleton with .diskette/templates/docs/spec.md, plan.md or plan-bug.md.",
		Args:    args(2, "doc CODE KIND"),

		ValidArgsFunction: positional(completeTicket, completeDocKind),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			d, created, err := s.Doc(argv[0], argv[1])
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(struct {
					api.DocFile
					Created bool `json:"created"`
				}{d, created})
			}
			fmt.Fprintln(a.stdout, d.Path)
			return nil
		},
	}
}
