package index

import (
	"fmt"
	"strings"
	"time"

	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

// QueryKeys are the keys the query language takes, status and column being one key.
var QueryKeys = []string{"status", "column", "type", "priority", "assignee", "label", "sprint", "due"}

// DueOverdue is the due value that names the tickets past their due date.
const DueOverdue = "overdue"

// ParseQuery reads the list query language: each term is key=value or a word of free text. all sets Query.All.
func ParseQuery(argv []string, all bool) (Query, error) {
	q := Query{All: all}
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
			q.Priorities = append(q.Priorities, store.CanonicalPriority(value))
		case "assignee":
			q.Assignees = append(q.Assignees, value)
		case "label":
			q.Labels = append(q.Labels, value)
		case "sprint":
			// An empty value means a ticket in no sprint, which the index stores as an empty string.
			if value == "none" {
				value = ""
			}
			q.Sprints = append(q.Sprints, value)
		case "due":
			// An empty value means a ticket with no due date, which the index stores as an empty string.
			switch value {
			case "none":
				value = ""
			case DueOverdue:
			default:
				if _, err := time.Parse(time.DateOnly, value); err != nil {
					return q, fail.New(fail.Validation, fmt.Sprintf("due %q is not overdue, none or a YYYY-MM-DD date", value), "")
				}
			}
			q.Dues = append(q.Dues, value)
		default:
			return q, fail.New(fail.Validation, "unknown query key "+key, fail.Suggest(key, QueryKeys))
		}
	}
	q.Text = strings.Join(words, " ")
	return q, nil
}
