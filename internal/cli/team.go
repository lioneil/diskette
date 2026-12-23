package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
)

func (a *app) teamCmd() *cobra.Command {
	team := &cobra.Command{
		Use:     "team",
		Short:   "List the team or add to it",
		Example: examples("diskette team list", `diskette team add mara --name "Mara Silva"`),
		Args:    args(0, "team list | team add HANDLE"),
		RunE:    func(c *cobra.Command, _ []string) error { return c.Help() },
	}
	team.AddCommand(&cobra.Command{
		Use:     "list",
		Short:   "List the people and agents on the team",
		Example: examples("diskette team list"),
		Args:    args(0, "team list"),
		RunE: func(*cobra.Command, []string) error {
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			members := s.Team()
			if a.json {
				return a.printJSON(members)
			}
			rows := [][]string{{"HANDLE", "NAME", "EMAIL", "KIND"}}
			for _, m := range members {
				rows = append(rows, []string{m.Handle, m.Name, m.Email, m.Kind})
			}
			return writeRows(a.stdout, rows, nil)
		},
	})
	var m api.Member
	var agent bool
	add := &cobra.Command{
		Use:     "add HANDLE",
		Short:   "Add a person or agent to the team",
		Example: examples(`diskette team add mara --name "Mara Silva"`, "diskette team add claude --agent --name Claude"),
		Args:    args(1, `team add HANDLE [--name "Name"] [--email EMAIL] [--agent]`),
		RunE: func(_ *cobra.Command, argv []string) error {
			m.Handle = argv[0]
			if agent {
				m.Kind = "agent"
			}
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			added, err := s.AddMember(m)
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(added)
			}
			a.info(fmt.Sprintf("added %s (%s)", paintFor(a.stdout).paint(bold, added.Handle), added.Name))
			return nil
		},
	}
	f := add.Flags()
	f.StringVar(&m.Name, "name", "", "display name (default: the handle)")
	f.StringVar(&m.Email, "email", "", "email address")
	f.BoolVar(&agent, "agent", false, "the member is an agent")
	team.AddCommand(add)
	return team
}
