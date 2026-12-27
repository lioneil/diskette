package domain

import (
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
)

// Tickets lists the indexed tickets matching q without their bodies, and an empty list when none match. Each column
// in q must be a workflow column, each sprint is a code, current, or empty for no sprint, and an assignee of me is
// the handle Me returns. Callers refresh first. Each ticket carries its comment and document counts, read from its folder, since a new
// comment or document does not change the ticket file the index is keyed on.
func (s *Service) Tickets(q index.Query) ([]api.Ticket, error) {
	for _, column := range q.Columns {
		if !s.cfg.HasColumn(column) {
			return nil, fail.New(fail.Validation, "unknown column "+column, fail.Suggest(column, s.cfg.Workflow.Columns))
		}
	}
	for i, ref := range q.Sprints {
		if ref == "" {
			continue
		}
		code, err := s.SprintCode(ref)
		if err != nil {
			return nil, err
		}
		q.Sprints[i] = code
	}
	for i, handle := range q.Assignees {
		if handle == "me" {
			me, err := s.Me()
			if err != nil {
				return nil, err
			}
			q.Assignees[i] = me.Handle
		}
	}
	q.Today = s.Now().Format(time.DateOnly)
	tickets, err := s.List(q)
	if err != nil {
		return nil, err
	}
	if tickets == nil {
		tickets = []api.Ticket{}
	}
	for i := range tickets {
		tickets[i].Cover = cover(tickets[i].Body)
		tickets[i].Body = ""
		docs, err := s.docsOf(tickets[i])
		if err != nil {
			return nil, err
		}
		_, comments, err := s.commentFiles(tickets[i])
		if err != nil {
			return nil, err
		}
		tickets[i].DocCount, tickets[i].CommentCount = len(docs), len(comments)
	}
	return tickets, nil
}
