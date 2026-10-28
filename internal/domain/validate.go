package domain

import (
	"fmt"
	"slices"
	"strings"
	"time"

	"github.com/lioneil/diskette/internal/fail"
)

var priorities = []string{"Highest", "High", "Medium", "Low", "Lowest"}

func invalid(field, value string, options []string) error {
	return fail.New(fail.Validation, fmt.Sprintf("%s %q is not valid", field, value), fail.Suggest(value, options))
}

func checkTitle(title string) error {
	if strings.TrimSpace(title) == "" {
		return fail.New(fail.Validation, "a ticket needs a title", "")
	}
	return nil
}

func (s *Service) checkType(value string) error {
	if !s.cfg.HasType(value) {
		return invalid("type", value, s.cfg.Types)
	}
	return nil
}

func checkPriority(value string) error {
	if !slices.Contains(priorities, value) {
		return invalid("priority", value, priorities)
	}
	return nil
}

func (s *Service) checkColumn(value string) error {
	if !s.cfg.HasColumn(value) {
		return invalid("column", value, s.cfg.Workflow.Columns)
	}
	return nil
}

func (s *Service) checkAssignee(value string) error {
	if value != "" && !slices.Contains(s.cfg.Handles(), value) {
		return invalid("assignee", value, s.cfg.Handles())
	}
	return nil
}

func checkDue(value string) error {
	if value == "" {
		return nil
	}
	if _, err := time.Parse("2006-01-02", value); err != nil {
		return fail.New(fail.Validation, fmt.Sprintf("due %q is not a YYYY-MM-DD date", value), "")
	}
	return nil
}

func checkPoints(points *int) error {
	if points != nil && *points < 0 {
		return fail.New(fail.Validation, "points must be zero or more", "")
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
	p, err := s.Get(parent)
	if err != nil {
		return err
	}
	if p.Type != "epic" {
		return fail.New(fail.Validation, fmt.Sprintf("%s is a %s, and only an epic can be a parent", parent, p.Type), "")
	}
	return nil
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
