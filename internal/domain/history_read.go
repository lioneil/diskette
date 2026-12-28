package domain

import (
	"maps"
	"slices"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/store"
)

// historyTime is the layout of an entry's time in an answer, as the history files write it.
const historyTime = "2006-01-02T15:04:05.000Z07:00"

// History is the history of a ticket, oldest first. A ticket with no history yet answers with the entry that creating it
// would have left, so there is always something to show. Callers refresh first when the files may have changed.
func (s *Service) History(code string) ([]api.HistoryEntry, error) {
	t, err := s.Get(code)
	if err != nil {
		return nil, err
	}
	entries, bad, err := store.ReadHistory(s.cfg.StateDir(), code)
	if err != nil {
		return nil, err
	}
	for _, reason := range bad {
		s.warnOnce("skipped " + reason.Error())
	}
	if len(entries) == 0 {
		at := t.Created
		if created, err := time.Parse(time.RFC3339, t.Created); err == nil {
			at = created.Format(historyTime)
		}
		return []api.HistoryEntry{{At: at, By: t.Reporter, Action: "create", Changes: []api.HistoryChange{}}}, nil
	}
	out := make([]api.HistoryEntry, len(entries))
	for i, e := range entries {
		out[i] = api.HistoryEntry{At: e.At.Format(historyTime), By: e.By, Via: e.Via, Action: e.Action, Document: e.Document, Changes: historyChanges(e.Changes)}
	}
	return out, nil
}

// historyChanges lists an entry's changes in the order of the recorded fields. The body's fingerprints only say which
// sections changed, so their names are all that is returned.
func historyChanges(changes map[string]any) []api.HistoryChange {
	out := []api.HistoryChange{}
	for _, field := range store.HistoryFields {
		switch v := changes[field].(type) {
		case store.Change:
			out = append(out, api.HistoryChange{Field: field, From: v.From, To: v.To})
		case map[string]string:
			out = append(out, api.HistoryChange{Field: field, Sections: slices.Sorted(maps.Keys(v))})
		}
	}
	return out
}
