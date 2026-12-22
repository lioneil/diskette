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
		Use:   "delete CODE",
		Short: "Archive a ticket, or remove its folder with --hard",
		Args:  args(1, "delete CODE [--hard [--yes]]"),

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
				fmt.Fprintf(a.stdout, "archived %s\n", t.Code)
				return nil
			}
			if _, err := s.Get(code); err != nil {
				return err
			}
			if !yes {
				if a.json {
					return fail.New(fail.Validation, "delete --hard with --json needs --yes", "")
				}
				fmt.Fprintf(a.stdout, "Delete %s and its folder? [y/N] ", code)
				line, _ := bufio.NewReader(a.stdin).ReadString('\n')
				if answer := strings.ToLower(strings.TrimSpace(line)); answer != "y" && answer != "yes" {
					fmt.Fprintf(a.stdout, "kept %s\n", code)
					return nil
				}
			}
			if err := s.Remove(code); err != nil {
				return err
			}
			if a.json {
				return a.printJSON(map[string]string{"deleted": code})
			}
			fmt.Fprintf(a.stdout, "deleted %s\n", code)
			return nil
		},
	}
	c.Flags().BoolVar(&hard, "hard", false, "remove the ticket folder instead of archiving")
	c.Flags().BoolVar(&yes, "yes", false, "skip the confirmation")
	return c
}
