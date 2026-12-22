package domain

import (
	"fmt"
	"slices"
	"strings"
	"time"

	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/store"
)

// Priorities are the five priorities, highest first.
var Priorities = []string{"Critical", "High", "Medium", "Low", "Trivial"}

func invalid(field, value string, options []string) error {
	return fail.New(fail.Validation, fmt.Sprintf("%s %q is not valid", field, value), fail.Suggest(value, options))
}

func checkTitle(title string) error {
	if strings.TrimSpace(title) == "" {
		return fail.New(fail.Validation, "title is required", "")
	}
	return nil
}

func (s *Service) checkType(value string) error {
	if !s.cfg.HasType(value) {
		return invalid("type", value, s.cfg.Types)
	}
	return nil
}

// checkPriority accepts the five priorities and refuses a renamed old name with a hint naming its new name, because
// the spelling suggestion would point Highest at High.
func checkPriority(value string) error {
	if slices.Contains(Priorities, value) {
		return nil
	}
	if now, renamed := store.RenamedPriorities[value]; renamed {
		return fail.New(fail.Validation, fmt.Sprintf("priority %q is not valid", value), "use "+now)
	}
	return invalid("priority", value, Priorities)
}

func (s *Service) checkColumn(value string) error {
	if !s.cfg.HasColumn(value) {
		return invalid("column", value, s.cfg.Workflow.Columns)
	}
	return nil
}

// checkHandle refuses a handle that is not on the team, suggesting the nearest one.
func (s *Service) checkHandle(value string) error {
	if slices.Contains(s.cfg.Handles(), value) {
		return nil
	}
	hint := fail.Suggest(value, s.cfg.Handles())
	if hint == "" {
		hint = "run diskette team list"
	}
	if len(s.cfg.Team) == 0 {
		hint = "run diskette team add HANDLE"
	}
	return fail.New(fail.Validation, value+" is not on the team", hint)
}

func (s *Service) checkAssignee(value string) error {
	if value == "" {
		return nil
	}
	return s.checkHandle(value)
}

func checkDue(value string) error { return checkDate("due", value) }

func checkDate(field, value string) error {
	if value == "" {
		return nil
	}
	if _, err := time.Parse("2006-01-02", value); err != nil {
		return fail.New(fail.Validation, fmt.Sprintf("%s %q is not a YYYY-MM-DD date", field, value), "")
	}
	return nil
}

func checkPoints(points *int) error {
	if points != nil && *points < 0 {
		return fail.New(fail.Validation, "points must be zero or more", "")
	}
	return nil
}

func checkPosition(pos *int) error {
	if pos != nil && *pos < 0 {
		return fail.New(fail.Validation, "position must be zero or more", "")
	}
	return nil
}

// checkParent allows only an existing epic as the parent, and no parent for an epic.
func (s *Service) checkParent(parent, childType string) error {
	if parent == "" {
		return nil
	}
	if childType == "epic" {
		return fail.New(fail.Validation, "an epic cannot have a parent", "")
	}
	p, getErr := s.Get(parent)
	if getErr != nil && fail.As(getErr).Kind != fail.NotFound {
		return getErr
	}
	if getErr == nil && p.Type == "epic" {
		return nil
	}
	epics, err := s.epicCodes()
	if err != nil {
		return err
	}
	if getErr != nil {
		return fail.New(fail.Validation, fmt.Sprintf("parent %s does not exist", parent), fail.Suggest(parent, epics))
	}
	return fail.New(fail.Validation, fmt.Sprintf("%s is a %s, and only an epic can be a parent", parent, p.Type), fail.Suggest(parent, epics))
}

// epicCodes lists the code of every epic, the candidates for a parent.
func (s *Service) epicCodes() ([]string, error) {
	tickets, err := s.ix.List(index.Query{Types: []string{"epic"}, All: true})
	if err != nil {
		return nil, err
	}
	codes := make([]string, 0, len(tickets))
	for _, t := range tickets {
		codes = append(codes, t.Code)
	}
	return codes, nil
}

// first returns the first non-nil error.
func first(errs ...error) error {
	for _, err := range errs {
		if err != nil {
			return err
		}
	}
	return nil
}
