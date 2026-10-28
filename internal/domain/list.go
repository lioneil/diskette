package domain

import (
	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
)

// Tickets lists the indexed tickets matching q without their bodies, and an empty list when none match. Each column
// in q must be a workflow column, and each sprint is a code or current. Callers refresh first.
func (s *Service) Tickets(q index.Query) ([]api.Ticket, error) {
	for _, column := range q.Columns {
		if !s.cfg.HasColumn(column) {
			return nil, fail.New(fail.Validation, "unknown column "+column, fail.Suggest(column, s.cfg.Workflow.Columns))
		}
	}
	for i, ref := range q.Sprints {
		code, err := s.SprintCode(ref)
		if err != nil {
			return nil, err
		}
		q.Sprints[i] = code
	}
	tickets, err := s.List(q)
	if err != nil {
		return nil, err
	}
	if tickets == nil {
		tickets = []api.Ticket{}
	}
	for i := range tickets {
		tickets[i].Body = ""
	}
	return tickets, nil
}
