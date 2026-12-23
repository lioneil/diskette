package cli

import (
	"fmt"
	"strconv"
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
)

func (a *app) sprintCmd() *cobra.Command {
	sprint := &cobra.Command{
		Use:     "sprint",
		Short:   "Plan, start and complete sprints",
		Example: examples(`diskette sprint new "Login week"`, "diskette sprint add SPRINT-0001 DEV-0001 DEV-0002", "diskette sprint start SPRINT-0001"),
		Long:    "Wherever a command takes SPRINT, current names the active sprint.",
		Args:    args(0, "sprint new|edit|start|add|remove|complete|on|off|list|show"),
		RunE:    func(c *cobra.Command, _ []string) error { return c.Help() },
	}
	sprint.AddCommand(a.sprintNewCmd(), a.sprintEditCmd(), a.sprintStartCmd(), a.sprintAddCmd(), a.sprintRemoveCmd(), a.sprintCompleteCmd(), a.sprintUseCmd(true), a.sprintUseCmd(false), a.sprintListCmd(), a.sprintShowCmd())
	return sprint
}

// with opens the project, runs fn and closes the project.
func (a *app) with(fn func(*domain.Service) error) error {
	s, err := a.service()
	if err != nil {
		return err
	}
	defer s.Close()
	return fn(s)
}

// count is "1 ticket" or "3 tickets".
func count(n int, noun string) string {
	if n == 1 {
		return "1 " + noun
	}
	return strconv.Itoa(n) + " " + noun + "s"
}

// tally is "<N> tickets, <P> points" for one of a sprint's lists, or "" when it is empty.
func tally(entries []api.SprintEntry) string {
	if len(entries) == 0 {
		return ""
	}
	points := 0
	for _, e := range entries {
		if e.Points != nil {
			points += *e.Points
		}
	}
	return count(len(entries), "ticket") + ", " + count(points, "point")
}

func (a *app) sprintNewCmd() *cobra.Command {
	var in domain.SprintInput
	c := &cobra.Command{
		Use:     `new "Name"`,
		Short:   "Plan a sprint",
		Example: examples(`diskette sprint new "Login week"`, `diskette sprint new "Login week" --goal "Everyone can log in"`),
		Args:    args(1, `sprint new "Name" [--goal TEXT] [--start YYYY-MM-DD] [--end YYYY-MM-DD]`),
		RunE: func(_ *cobra.Command, argv []string) error {
			in.Name = argv[0]
			return a.with(func(s *domain.Service) error {
				sp, err := s.NewSprint(in)
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(sp)
				}
				fmt.Fprintf(a.stdout, "%s\t%s\n", paintFor(a.stdout).paint(bold, sp.Code), sp.Path)
				return nil
			})
		},
	}
	f := c.Flags()
	f.StringVar(&in.Goal, "goal", "", "what the sprint is for")
	f.StringVar(&in.Start, "start", "", "first day, YYYY-MM-DD (default: the day it starts)")
	f.StringVar(&in.End, "end", "", "last day, YYYY-MM-DD (default: two weeks from the start)")
	return c
}

func (a *app) sprintEditCmd() *cobra.Command {
	var name, goal, start, end string
	var e domain.SprintEdit
	c := &cobra.Command{
		Use:     "edit SPRINT",
		Short:   "Change a sprint's name, goal or dates",
		Example: examples(`diskette sprint edit SPRINT-0001 --name "Login week"`, `diskette sprint edit current --goal "Everyone can log in"`),
		Long:    "Name and goal change in any state. Start and end change while the sprint is planned or active, and a closed sprint keeps its dates. An active sprint's start and end stay set, and its start stays on or before today. An empty --goal, --start or --end clears the field.",
		Args:    args(1, "sprint edit SPRINT [--name TEXT] [--goal TEXT] [--start YYYY-MM-DD] [--end YYYY-MM-DD] [--expected-hash HASH]"),

		ValidArgsFunction: positional(completeAnySprint),
		RunE: func(c *cobra.Command, argv []string) error {
			f := c.Flags()
			for _, field := range []struct {
				name string
				from *string
				to   **string
			}{
				{"name", &name, &e.Name}, {"goal", &goal, &e.Goal}, {"start", &start, &e.Start}, {"end", &end, &e.End},
			} {
				if f.Changed(field.name) {
					*field.to = field.from
				}
			}
			return a.with(func(s *domain.Service) error {
				sp, err := s.EditSprint(argv[0], e)
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(sp)
				}
				fmt.Fprintf(a.stdout, "%s\t%s\n", paintFor(a.stdout).paint(bold, sp.Code), sp.Path)
				return nil
			})
		},
	}
	f := c.Flags()
	f.StringVar(&name, "name", "", "new name")
	f.StringVar(&goal, "goal", "", "what the sprint is for, or empty to clear")
	f.StringVar(&start, "start", "", "first day, YYYY-MM-DD, or empty to clear; not on a closed sprint")
	f.StringVar(&end, "end", "", "last day, YYYY-MM-DD; not on a closed sprint")
	f.StringVar(&e.ExpectedHash, "expected-hash", "", "refuse the edit unless the file still has this hash")
	return c
}

func (a *app) sprintStartCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "start SPRINT",
		Short:   "Start a planned sprint and record the tickets it commits to",
		Example: examples("diskette sprint start SPRINT-0001"),
		Args:    args(1, "sprint start SPRINT"),

		ValidArgsFunction: positional(completePlannedSprint),
		RunE: func(_ *cobra.Command, argv []string) error {
			return a.with(func(s *domain.Service) error {
				sp, err := s.StartSprint(argv[0])
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(sp)
				}
				a.info(fmt.Sprintf("started %s, %s committed", paintFor(a.stdout).paint(bold, sp.Code), count(sp.ScopePoints, "point")))
				return nil
			})
		},
	}
}

func (a *app) sprintAddCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "add SPRINT CODE...",
		Short:   "Put tickets in a sprint",
		Example: examples("diskette sprint add SPRINT-0001 DEV-0001", "diskette sprint add current DEV-0001 DEV-0002"),
		Long:    "Put tickets in a sprint. Every code is checked before any ticket changes, and an epic cannot join a sprint: put its tickets in it instead.",
		Args:    minArgs(2, "sprint add SPRINT CODE..."),

		ValidArgsFunction: completeSprintAdd,
		RunE: func(_ *cobra.Command, argv []string) error {
			return a.with(func(s *domain.Service) error {
				sp, err := s.AddToSprint(argv[0], argv[1:])
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(sp)
				}
				p := paintFor(a.stdout)
				a.info(fmt.Sprintf("added %s to %s", p.paint(bold, strings.Join(argv[1:], ", ")), p.paint(bold, sp.Code)))
				return nil
			})
		},
	}
}

func (a *app) sprintRemoveCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "remove CODE...",
		Short:   "Take tickets out of their sprint",
		Example: examples("diskette sprint remove DEV-0001", "diskette sprint remove DEV-0001 DEV-0002"),
		Args:    minArgs(1, "sprint remove CODE..."),

		ValidArgsFunction: completeSprintRemove,
		RunE: func(_ *cobra.Command, argv []string) error {
			return a.with(func(s *domain.Service) error {
				tickets, err := s.RemoveFromSprint(argv)
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(tickets)
				}
				a.info("removed " + paintFor(a.stdout).paint(bold, strings.Join(argv, ", ")) + " from their sprint")
				return nil
			})
		},
	}
}

func (a *app) sprintCompleteCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "complete SPRINT",
		Short:   "Close the active sprint and move its open tickets to the next planned sprint",
		Example: examples("diskette sprint complete current"),
		Args:    args(1, "sprint complete SPRINT"),

		ValidArgsFunction: positional(completeActiveSprint),
		RunE: func(_ *cobra.Command, argv []string) error {
			return a.with(func(s *domain.Service) error {
				sp, err := s.CompleteSprint(argv[0])
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(sp)
				}
				p := paintFor(a.stdout)
				if len(sp.Moved) == 0 {
					a.info(fmt.Sprintf("completed %s: %s done, no tickets moved", p.paint(bold, sp.Code), count(sp.DonePoints, "point")))
					return nil
				}
				to := p.paint(bold, sp.Moved[0].To)
				if to == "" {
					to = "the backlog"
				}
				a.info(fmt.Sprintf("completed %s: %s done, %s moved to %s", p.paint(bold, sp.Code), count(sp.DonePoints, "point"), count(len(sp.Moved), "ticket"), to))
				return nil
			})
		},
	}
}

func (a *app) sprintUseCmd(on bool) *cobra.Command {
	state, long := "off", "Turn sprints off for the whole project, saved as sprints: false in .diskette/config.yml. Existing sprints and the sprint commands are left as they are."
	if on {
		state, long = "on", "Turn sprints on for the whole project, saved as sprints: true in .diskette/config.yml."
	}
	return &cobra.Command{
		Use:     state,
		Short:   "Turn sprints " + state + " for the whole project",
		Example: examples("diskette sprint " + state),
		Long:    long,
		Args:    args(0, "sprint "+state),
		RunE: func(*cobra.Command, []string) error {
			return a.with(func(s *domain.Service) error {
				settings, err := s.SetSettings(domain.SettingsEdit{Sprints: &on})
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(settings)
				}
				a.info("sprints are " + state)
				return nil
			})
		},
	}
}

func (a *app) sprintListCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "list",
		Short:   "List the sprints",
		Example: examples("diskette sprint list"),
		Args:    args(0, "sprint list"),
		RunE: func(*cobra.Command, []string) error {
			return a.with(func(s *domain.Service) error {
				sprints, err := s.Sprints()
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(sprints)
				}
				rows := [][]string{{"CODE", "STATE", "START", "END", "POINTS", "NAME"}}
				for _, sp := range sprints {
					rows = append(rows, []string{sp.Code, sp.State, sp.Start, sp.End, fmt.Sprintf("%d/%d", sp.DonePoints, sp.ScopePoints), sp.Name})
				}
				return writeRows(a.stdout, rows, func(col int, cell string) string {
					switch col {
					case 0:
						return bold
					case 1:
						return sprintStyle(cell)
					}
					return ""
				})
			})
		},
	}
}

func (a *app) sprintShowCmd() *cobra.Command {
	return &cobra.Command{
		Use:     "show SPRINT",
		Short:   "Print a sprint's fields, goal and tickets",
		Example: examples("diskette sprint show current", "diskette sprint show SPRINT-0001"),
		Args:    args(1, "sprint show SPRINT"),

		ValidArgsFunction: positional(completeAnySprint),
		RunE: func(_ *cobra.Command, argv []string) error {
			return a.with(func(s *domain.Service) error {
				sp, err := s.Sprint(argv[0])
				if err != nil {
					return err
				}
				if a.json {
					return a.printJSON(sp)
				}
				if err := writeFields(a.stdout, []field{
					{"code", sp.Code, bold}, {"name", sp.Name, ""}, {"state", sp.State, sprintStyle(sp.State)}, {"start", sp.Start, ""},
					{"end", sp.End, ""}, {"closed", sp.Closed, ""}, {"points", fmt.Sprintf("%d/%d", sp.DonePoints, sp.ScopePoints), ""},
					{"committed", tally(sp.Committed), ""}, {"added", tally(sp.Added), ""}, {"removed", tally(sp.Removed), ""},
					{"completed", tally(sp.Completed), ""}, {"moved", tally(sp.Moved), ""}, {"path", sp.Path, ""},
				}); err != nil {
					return err
				}
				fmt.Fprintf(a.stdout, "\n%s", sp.Body)
				if len(sp.Tickets) == 0 {
					return nil
				}
				fmt.Fprintln(a.stdout)
				return writeTable(a.stdout, s.Config(), sp.Tickets)
			})
		},
	}
}
