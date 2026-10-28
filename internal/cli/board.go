package cli

import (
	"fmt"
	"path"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/fail"
)

func (a *app) buildCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "build",
		Short: "Write the board file, DEVELOPMENT.md",
		Args:  args(0, "build"),
		RunE: func(*cobra.Command, []string) error {
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			if err := s.Build(); err != nil {
				return err
			}
			rel := path.Join(s.Config().Root, "DEVELOPMENT.md")
			if a.json {
				return a.printJSON(map[string]string{"path": rel})
			}
			fmt.Fprintf(a.stdout, "wrote %s\n", rel)
			return nil
		},
	}
}

func (a *app) checkCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "check",
		Short: "Exit 1 when the board file is stale",
		Args:  args(0, "check"),
		RunE: func(*cobra.Command, []string) error {
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			stale, err := s.Stale()
			if err != nil {
				return err
			}
			if stale {
				return fail.New(fail.Stale, "DEVELOPMENT.md is stale (run diskette build)", "")
			}
			if a.json {
				return a.printJSON(map[string]bool{"stale": false})
			}
			fmt.Fprintln(a.stdout, "board is up to date")
			return nil
		},
	}
}
