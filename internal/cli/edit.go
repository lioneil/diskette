package cli

import (
	"fmt"
	"io"
	"os"
	"strconv"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
)

func (a *app) editCmd() *cobra.Command {
	var title, typ, priority, assignee, due, parent, sprint, body, bodyFile string
	var points string
	var position int
	var labels []string
	var e domain.Edit
	c := &cobra.Command{
		Use:     "edit CODE",
		Short:   "Change a ticket's fields or body",
		Example: examples("diskette edit DEV-0001 -p High", "diskette edit DEV-0001 -a mara -s current", `diskette edit DEV-0001 --title "Fix the login form" --points 3`),
		Args:    args(1, "edit CODE [flags]"),

		ValidArgsFunction: positional(completeTicket),
		RunE: func(c *cobra.Command, argv []string) error {
			f := c.Flags()
			for _, field := range []struct {
				name string
				from *string
				to   **string
			}{
				{"title", &title, &e.Title}, {"type", &typ, &e.Type}, {"priority", &priority, &e.Priority},
				{"assignee", &assignee, &e.Assignee}, {"due", &due, &e.Due}, {"parent", &parent, &e.Parent},
				{"sprint", &sprint, &e.Sprint},
			} {
				if f.Changed(field.name) {
					*field.to = field.from
				}
			}
			if f.Changed("points") {
				if points == "" {
					e.ClearPoints = true
				} else {
					n, err := strconv.Atoi(points)
					if err != nil {
						return fail.New(fail.Validation, "points must be a whole number", "")
					}
					e.Points = &n
				}
			}
			if f.Changed("position") {
				e.Position = &position
			}
			if f.Changed("label") {
				kept := []string{}
				for _, l := range labels {
					if l != "" {
						kept = append(kept, l)
					}
				}
				e.Labels = &kept
			}
			if f.Changed("body") && f.Changed("body-file") {
				return fail.New(fail.Validation, "give --body or --body-file, not both", "")
			}
			switch {
			case f.Changed("body-file"):
				data, err := os.ReadFile(bodyFile)
				if err != nil {
					return fail.New(fail.Validation, fmt.Sprintf("cannot read %s: %v", bodyFile, err), "")
				}
				text := string(data)
				e.Body = &text
			case f.Changed("body") && body == "-":
				data, err := io.ReadAll(a.stdin)
				if err != nil {
					return err
				}
				text := string(data)
				e.Body = &text
			case f.Changed("body"):
				e.Body = &body
			}
			s, err := a.service()
			if err != nil {
				return err
			}
			defer s.Close()
			t, err := s.Update(argv[0], e)
			if err != nil {
				return err
			}
			if a.json {
				return a.printJSON(t)
			}
			fmt.Fprintf(a.stdout, "%s\t%s\n", paintFor(a.stdout).paint(bold, t.Code), t.Path)
			return nil
		},
	}
	f := c.Flags()
	f.StringVar(&title, "title", "", "new title")
	f.StringVarP(&typ, "type", "t", "", "feature, task, bug or epic")
	f.StringVarP(&priority, "priority", "p", "", "Critical, High, Medium, Low or Trivial")
	f.StringVarP(&assignee, "assignee", "a", "", "team handle, or empty to clear")
	f.StringVar(&points, "points", "", "story points, or empty to clear")
	f.IntVar(&position, "position", 0, "0-based place in the ticket's sprint, or in the backlog when it has no sprint; epics are not counted")
	f.StringVar(&due, "due", "", "due date, YYYY-MM-DD, or empty to clear")
	f.StringVar(&parent, "parent", "", "code of the parent epic, or empty to clear")
	f.StringVarP(&sprint, "sprint", "s", "", "sprint code, current for the active sprint, or empty to clear; an epic cannot join one")
	f.StringArrayVarP(&labels, "label", "l", nil, "label (repeatable); replaces the labels, and --label \"\" clears them")
	f.StringVar(&body, "body", "", "new body text, or - to read it from stdin")
	f.StringVar(&bodyFile, "body-file", "", "read the new body from a file")
	f.StringVar(&e.ExpectedHash, "expected-hash", "", "refuse the edit unless the file still has this hash")
	completeTicketFields(c)
	completeFlag(c, "body-file", completeFile)
	return c
}
