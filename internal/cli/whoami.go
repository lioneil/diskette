package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
)

func (a *app) whoamiCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "whoami [HANDLE]",
		Short: "Print the team handle this clone acts as, or set it",
		Long:  "Without HANDLE, prints the handle set for this clone, else the team member whose email is git's user.email, else the one whose name is git's user.name. With HANDLE, sets it in .diskette/local.yml, which git ignores.",
		Args:  maxArgs(1, "whoami [HANDLE]"),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			var me api.Me
			if len(argv) == 1 {
				me, err = s.SetMe(argv[0])
			} else {
				me, err = s.Me()
			}
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(me)
			}
			fmt.Fprintf(a.stdout, "%s (%s)\n", me.Handle, me.Name)
			return nil
		},
	}
}
