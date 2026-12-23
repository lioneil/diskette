package cli

import (
	"bufio"
	"fmt"
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
)

func (a *app) reindexCmd() *cobra.Command {
	var force bool
	c := &cobra.Command{
		Use:     "reindex",
		Short:   "Rebuild the index from the ticket files",
		Example: examples("diskette reindex", "diskette reindex --force"),
		Args:    args(0, "reindex [--force]"),
		RunE: func(*cobra.Command, []string) error {
			if !force {
				if a.json {
					return fail.New(fail.Validation, "reindex --json needs --force", "run diskette reindex --force")
				}
				if !isTerminal(a.stdin) {
					return fail.New(fail.Validation, "reindex asks before it rebuilds, and stdin is not a terminal", "run diskette reindex --force")
				}
				p := paintFor(a.stdout)
				fmt.Fprintf(a.stdout, "%s %s ", p.paint(green, "Rebuild the index from the files?"), p.paint(yellow, "[y/N]"))
				line, _ := bufio.NewReader(a.stdin).ReadString('\n')
				// The question is not a block, so the next block needs a blank line above it.
				a.badged = false
				if answer := strings.ToLower(strings.TrimSpace(line)); answer != "y" && answer != "yes" {
					a.info("kept the index")
					return nil
				}
			}
			return a.with(func(s *domain.Service) error {
				n, err := s.Reindex()
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(map[string]int{"indexed": n})
				}
				a.info("indexed " + count(n, "ticket"))
				return nil
			})
		},
	}
	c.Flags().BoolVar(&force, "force", false, "rebuild without asking")
	return c
}
