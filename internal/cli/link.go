package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) linkCmd() *cobra.Command {
	return a.linkCommand("link", "Record that a ticket blocks, relates to or duplicates another", "%s %s %s", (*domain.Service).Link)
}

func (a *app) unlinkCmd() *cobra.Command {
	return a.linkCommand("unlink", "Remove a link between two tickets", "removed %s %s %s", (*domain.Service).Unlink)
}

// linkCommand builds link and unlink, which take the same arguments and print the first ticket's links with --json.
func (a *app) linkCommand(name, short, done string, do func(*domain.Service, string, string, string) (api.Ticket, error)) *cobra.Command {
	return &cobra.Command{
		Use:     name + " CODE KIND CODE",
		Short:   short,
		Example: examples("diskette "+name+" DEV-0001 blocks DEV-0002", "diskette "+name+" DEV-0001 relates DEV-0003"),
		Long:    "KIND is blocks, relates or duplicates. The link is written on the first ticket only.",
		Args:    args(3, name+" CODE blocks|relates|duplicates CODE"),

		ValidArgsFunction: positional(completeTicket, completeLinkKind, completeTicket),
		RunE: func(_ *cobra.Command, argv []string) error {
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			if _, err := do(s, argv[0], argv[1], argv[2]); err != nil {
				return err
			}
			if a.json {
				d, err := s.Show(argv[0])
				if err != nil {
					return err
				}
				return a.printJSON(d.Links)
			}
			p := paintFor(a.stdout)
			a.info(fmt.Sprintf(done, p.paint(bold, argv[0]), argv[1], p.paint(bold, argv[2])))
			return nil
		},
	}
}
