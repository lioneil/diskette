package cli

import (
	"fmt"
	"path/filepath"
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) renumberCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "renumber CODE|PATH",
		Short:   "Give a ticket the next code",
		Example: examples("diskette renumber DEV-0002", "diskette renumber docs/dev/backlog/DEV-0002/DEV-0002-ticket-add-dark-mode.md"),
		Long:    "PATH is the path of a ticket file, which picks one of two tickets that share a code.",
		Args:    args(1, "renumber CODE|PATH"),

		ValidArgsFunction: completeRenumber,
		RunE: func(_ *cobra.Command, argv []string) error {
			ref := argv[0]
			if strings.HasSuffix(ref, ".md") {
				abs, err := filepath.Abs(ref)
				if err != nil {
					return err
				}
				ref = abs
			}
			return a.with(func(s *domain.Service) error {
				r, err := s.Renumber(ref)
				if err != nil {
					return err
				}
				if r.Ticket.Warning != "" {
					a.warn(r.Ticket.Warning)
				}
				if a.json {
					return a.printJSON(r.Ticket)
				}
				p := paintFor(a.stdout)
				a.info(fmt.Sprintf("renumbered %s to %s", p.paint(bold, r.Old), p.paint(bold, r.Ticket.Code)))
				var lines [][2]string
				for _, path := range r.Left {
					lines = append(lines, [2]string{"left in the old folder", path})
				}
				for _, path := range r.Mentions {
					lines = append(lines, [2]string{"still mentions " + r.Old, path})
				}
				a.details(lines)
				return nil
			})
		},
	}
}
