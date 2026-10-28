package cli

import (
	"strings"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
)

var queryKeys = []string{"status", "column", "type", "priority", "assignee", "label", "sprint"}

func (a *app) listCmd() *cobra.Command {
	var all bool
	c := &cobra.Command{
		Use:   "list [QUERY...]",
		Short: "List tickets",
		Long:  "Each QUERY term is key=value (status, column, type, priority, assignee, label, sprint) or free text. sprint=current names the active sprint. Repeating a key matches any of its values; different keys must all match.",
		RunE: func(_ *cobra.Command, argv []string) error {
			q, err := parseQuery(argv, all)
			if err != nil {
				return err
			}
			s, err := a.fresh()
			if err != nil {
				return err
			}
			defer s.Close()
			for _, column := range q.Columns {
				if !s.Config().HasColumn(column) {
					return fail.New(fail.Validation, "unknown column "+column, fail.Suggest(column, s.Config().Workflow.Columns))
				}
			}
			for i, ref := range q.Sprints {
				if q.Sprints[i], err = s.SprintCode(ref); err != nil {
					return err
				}
			}
			tickets, err := s.List(q)
			if err != nil {
				return err
			}
			if a.json {
				if tickets == nil {
					tickets = []api.Ticket{}
				}
				for i := range tickets {
					tickets[i].Body = ""
				}
				return a.printJSON(tickets)
			}
			return writeTable(a.stdout, tickets)
		},
	}
	c.Flags().BoolVar(&all, "all", false, "include hidden columns such as archived")
	return c
}

func parseQuery(argv []string, all bool) (index.Query, error) {
	q := index.Query{All: all}
	var words []string
	for _, arg := range argv {
		key, value, ok := strings.Cut(arg, "=")
		if !ok {
			words = append(words, arg)
			continue
		}
		switch key {
		case "status", "column":
			q.Columns = append(q.Columns, value)
		case "type":
			q.Types = append(q.Types, value)
		case "priority":
			q.Priorities = append(q.Priorities, value)
		case "assignee":
			q.Assignees = append(q.Assignees, value)
		case "label":
			q.Labels = append(q.Labels, value)
		case "sprint":
			q.Sprints = append(q.Sprints, value)
		default:
			return q, fail.New(fail.Validation, "unknown query key "+key, fail.Suggest(key, queryKeys))
		}
	}
	q.Text = strings.Join(words, " ")
	return q, nil
}
