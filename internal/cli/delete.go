package cli

import (
	"bufio"
	"fmt"
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/fail"
)

func (a *app) deleteCmd() *cobra.Command {
	var hard, yes bool
	c := &cobra.Command{
		Use:     "delete CODE",
		Short:   "Archive a ticket, or remove its folder and history with --hard",
		Example: examples("diskette delete DEV-0001", "diskette delete DEV-0001 --hard"),
		Args:    args(1, "delete CODE [--hard [--yes]]"),

		ValidArgsFunction: positional(completeTicket),
		RunE: func(_ *cobra.Command, argv []string) error {
			code := argv[0]
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			if !hard {
				t, err := s.Archive(code)
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(t)
				}
				a.info("archived " + paintFor(a.stdout).paint(bold, t.Code))
				return nil
			}
			if _, err := s.Get(code); err != nil {
				return err
			}
			p := paintFor(a.stdout)
			if !yes {
				if a.json {
					return fail.New(fail.Validation, "delete --hard with --json needs --yes", "")
				}
				fmt.Fprintf(a.stdout, "%s %s ", p.paint(green, "Delete "+code+", its folder and its history?"), p.paint(yellow, "[y/N]"))
				line, _ := bufio.NewReader(a.stdin).ReadString('\n')
				// The question is not a block, so the next block needs a blank line above it.
				a.badged = false
				if answer := strings.ToLower(strings.TrimSpace(line)); answer != "y" && answer != "yes" {
					a.info("kept " + p.paint(bold, code))
					return nil
				}
			}
			if err := s.Remove(code); err != nil {
				return err
			}
			if a.json {
				return a.printJSON(map[string]string{"deleted": code})
			}
			a.info("deleted " + p.paint(bold, code))
			return nil
		},
	}
	c.Flags().BoolVar(&hard, "hard", false, "remove the ticket folder and its history instead of archiving")
	c.Flags().BoolVar(&yes, "yes", false, "skip the confirmation")
	return c
}
