package cli

import (
	"fmt"
	"os"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/importer"
)

func (a *app) importCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "import",
		Short: "Turn the tracker layout in this folder into a diskette project",
		Long:  "The tracker folder is .agent-kit.md's tracker_dir, else docs. Import moves the files and rewrites their links but stages nothing. In a git repository it also sets up the merge driver that resolves .diskette/sequence to the larger counter of each key.",
		Args:  args(0, "import"),
		RunE: func(*cobra.Command, []string) error {
			wd, err := os.Getwd()
			if err != nil {
				return err
			}
			r, err := importer.Run(wd)
			if err != nil {
				return err
			}
			if len(r.Problems) > 0 {
				a.exit = 1
			}
			if a.json {
				return a.printJSON(r)
			}
			fmt.Fprintf(a.stdout, "imported %s into %s\n", count(r.Tickets, "ticket"), r.Root)
			for _, path := range r.Left {
				fmt.Fprintf(a.stdout, "left in place: %s\n", path)
			}
			return a.writeProblems(r.Problems)
		},
	}
}
