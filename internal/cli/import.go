package cli

import (
	"fmt"
	"os"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/importer"
)

func (a *app) importCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "import",
		Short:   "Turn the tracker layout in this folder into a diskette project",
		Example: examples("diskette import"),
		Long:    "The tracker folder is .agent-kit.md's tracker_dir, else docs. Import moves the files and rewrites their links but stages nothing. In a git repository it also sets up the merge driver that resolves .diskette/sequence to the larger counter of each key.",
		Args:    args(0, "import"),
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
			a.info(fmt.Sprintf("imported %s into %s", count(r.Tickets, "ticket"), r.Root))
			var lines [][2]string
			for _, path := range r.Left {
				lines = append(lines, [2]string{"left in place", path})
			}
			a.details(lines)
			return a.writeProblems(r.Problems)
		},
	}
}
