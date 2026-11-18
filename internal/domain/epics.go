package domain

import (
	"fmt"
	"slices"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/store"
)

// epicColumn is the column an epic follows its tickets into, given the columns its tickets are in: the first resolved
// column when every ticket is resolved, the first started column once any ticket is started or resolved, and the
// first column otherwise. It is false when there are no tickets.
func epicColumn(cfg *config.Config, columns []string) (string, bool) {
	if len(columns) == 0 {
		return "", false
	}
	resolved, underWay := true, false
	for _, c := range columns {
		resolved = resolved && cfg.IsResolved(c)
		underWay = underWay || cfg.IsResolved(c) || cfg.IsStarted(c)
	}
	first := func(match func(string) bool) string {
		for _, c := range cfg.Workflow.Columns {
			if match(c) {
				return c
			}
		}
		return ""
	}
	switch started := first(cfg.IsStarted); {
	case resolved:
		return first(cfg.IsResolved), true
	case underWay && started != "":
		return started, true
	}
	return cfg.Workflow.Columns[0], true
}

// childColumns are the columns of the tickets in list whose parent is epic, leaving out the hidden columns.
func childColumns(cfg *config.Config, list []api.Ticket, epic string) []string {
	var columns []string
	for _, t := range list {
		if t.Parent == epic && !cfg.IsHidden(t.Column) {
			columns = append(columns, t.Column)
		}
	}
	return columns
}

// ticketState is what the follow pass compares before and after a write.
type ticketState struct{ column, parent, typ string }

// snapshot records every ticket's column, parent and type.
func (s *Service) snapshot() (map[string]ticketState, error) {
	list, err := s.ix.List(index.Query{All: true})
	if err != nil {
		return nil, err
	}
	states := make(map[string]ticketState, len(list))
	for _, t := range list {
		states[t.Code] = ticketState{t.Column, t.Parent, t.Type}
	}
	return states, nil
}

// follow moves each epic that a write affected to the column its tickets give: the epics named as a parent by a ticket
// that changed, appeared or went, and an epic whose own column changed. An epic that cannot be moved is reported
// through Warn and the write stands.
func (s *Service) follow(before map[string]ticketState) error {
	list, err := s.ix.List(index.Query{All: true})
	if err != nil {
		return err
	}
	after := make(map[string]ticketState, len(list))
	for _, t := range list {
		after[t.Code] = ticketState{t.Column, t.Parent, t.Type}
	}
	affected := map[string]bool{}
	add := func(code string) {
		if code != "" {
			affected[code] = true
		}
	}
	for code, was := range before {
		now, ok := after[code]
		if !ok || now != was {
			add(was.parent)
			add(now.parent)
		}
	}
	for code, now := range after {
		was, ok := before[code]
		if !ok {
			add(now.parent)
		} else if now.typ == "epic" && now.column != was.column {
			add(code)
		}
	}
	codes := make([]string, 0, len(affected))
	for code := range affected {
		codes = append(codes, code)
	}
	slices.SortFunc(codes, func(a, b string) int {
		switch {
		case store.CodeLess(a, b):
			return -1
		case store.CodeLess(b, a):
			return 1
		}
		return 0
	})
	moved := false
	for _, code := range codes {
		epic, ok := after[code]
		if !ok || epic.typ != "epic" || s.cfg.IsHidden(epic.column) {
			continue
		}
		target, ok := epicColumn(s.cfg, childColumns(s.cfg, list, code))
		if !ok || target == epic.column {
			continue
		}
		if err := s.move(code, target, nil); err != nil {
			s.Warn(fmt.Sprintf("%s was not moved to %s: %v", code, target, err))
			continue
		}
		moved = true
	}
	if moved {
		_, err = s.ix.Refresh()
		return err
	}
	return nil
}
