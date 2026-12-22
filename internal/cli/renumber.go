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
		Use:   "renumber CODE|PATH",
		Short: "Give a ticket the next code",
		Long:  "PATH is the path of a ticket file, which picks one of two tickets that share a code.",
		Args:  args(1, "renumber CODE|PATH"),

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
				fmt.Fprintf(a.stdout, "renumbered %s to %s\n", r.Old, r.Ticket.Code)
				for _, path := range r.Left {
					fmt.Fprintf(a.stdout, "left in the old folder: %s\n", path)
				}
				for _, path := range r.Mentions {
					fmt.Fprintf(a.stdout, "still mentions %s: %s\n", r.Old, path)
				}
				return nil
			})
		},
	}
}
