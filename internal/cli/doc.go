package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
)

func (a *app) docCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "doc CODE KIND",
		Short: "Add a document such as a spec or plan to a ticket's folder",
		Long:  "Writes <CODE>-<KIND>-<slug>.md beside the ticket file and prints its path, or prints the path of the ticket's existing document of that kind.",
		Args:  args(2, "doc CODE KIND"),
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
