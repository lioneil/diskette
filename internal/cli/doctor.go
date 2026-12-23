package cli

import (
	"fmt"
	"slices"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) doctorCmd() *cobra.Command {
	var fix bool
	c := &cobra.Command{
		Use:     "doctor",
		Short:   "Find problems in the ticket files, and repair the ones with one right answer with --fix",
		Example: examples("diskette doctor", "diskette doctor --fix"),
		Long:    "Find problems in the ticket files, and repair the ones with one right answer with --fix. --fix also migrates a repository to the one rank order, and separates tickets that share a rank. --fix also sets up the merge driver for .diskette/sequence in this clone. --fix also moves the old lines for local ticket folders from the root .gitignore to the tickets folder's .gitignore.",
		Args:    args(0, "doctor [--fix]"),
		RunE: func(*cobra.Command, []string) error {
			return a.with(func(s *domain.Service) error {
				problems, err := s.Doctor(fix)
				if err != nil {
					return err
				}
				return a.writeProblems(problems)
			})
		},
	}
	c.Flags().BoolVar(&fix, "fix", false, "repair what has one right answer, then report what is left")
	return c
}

func (a *app) checkCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "check",
		Short:   "Find problems in the ticket files and exit 1 when there is any",
		Example: examples("diskette check"),
		Args:    args(0, "check"),
		RunE: func(*cobra.Command, []string) error {
			return a.with(func(s *domain.Service) error {
				problems, err := s.Doctor(false)
				if err != nil {
					return err
				}
				// The driver entry is kept in one clone's .git/config, so a fresh clone such as CI never has it.
				problems = slices.DeleteFunc(problems, func(p api.Problem) bool { return p.Kind == "merge-driver" })
				if len(problems) > 0 {
					a.exit = 1
				}
				return a.writeProblems(problems)
			})
		},
	}
}

// writeProblems prints one line per problem, "<kind>  <code or first path>  <message>", with "fixed " before a repair,
// then "no problems" when none is left unfixed. With --json it prints the array.
func (a *app) writeProblems(problems []api.Problem) error {
	if a.json {
		if problems == nil {
			problems = []api.Problem{}
		}
		return a.printJSON(problems)
	}
	paint := paintFor(a.stdout).paint
	left := 0
	for _, p := range problems {
		where := p.Code
		if where == "" && len(p.Paths) > 0 {
			where = p.Paths[0]
		}
		line := paint(yellow, p.Kind) + "  " + paint(bold, where) + "  " + p.Message
		if p.Fixed {
			line = paint(green, "fixed") + " " + line
		} else {
			left++
		}
		fmt.Fprintln(a.stdout, line)
	}
	if left == 0 {
		fmt.Fprintln(a.stdout, paint(green, "no problems"))
	}
	return nil
}
