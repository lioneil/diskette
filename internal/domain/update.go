package domain

import (
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

// Edit names the fields to change. A nil field is left as it is; an empty Assignee, Due, Parent or Sprint clears the field.
type Edit struct {
	Title, Type, Priority, Assignee, Due, Parent, Sprint, Body *string
	Points                                                     *int
	Labels                                                     *[]string
	// ExpectedHash, when set, must match the ticket file's current hash or the edit is refused as a conflict.
	ExpectedHash string
}

// Update changes the given fields of a ticket, keeping every other field, comment and unknown key in its file.
func (s *Service) Update(code string, e Edit) (api.Ticket, error) {
	err := s.mutate(func() error {
		t, err := s.load(code)
		if err != nil {
			return err
		}
		d := t.Doc
		if e.ExpectedHash != "" && e.ExpectedHash != d.Hash {
			return fail.New(fail.Conflict, code+" changed since it was read", "its current hash is "+d.Hash)
		}
		typ := pick(e.Type, d.Get("type"))
		parent := pick(e.Parent, d.Get("parent"))
		checks := []error{}
		if e.Title != nil {
			checks = append(checks, checkTitle(*e.Title))
		}
		if e.Type != nil {
			checks = append(checks, s.checkType(*e.Type))
		}
		if e.Priority != nil {
			checks = append(checks, checkPriority(*e.Priority))
		}
		if e.Assignee != nil {
			checks = append(checks, s.checkAssignee(*e.Assignee))
		}
		if e.Due != nil {
			checks = append(checks, checkDue(*e.Due))
		}
		checks = append(checks, checkPoints(e.Points))
		if e.Type != nil || e.Parent != nil {
			checks = append(checks, s.checkParent(parent, typ))
		}
		if err := first(checks...); err != nil {
			return err
		}
		if e.Sprint != nil && *e.Sprint != "" && *e.Sprint != d.Get("sprint") {
			joined, err := s.joinable(*e.Sprint)
			if err != nil {
				return err
			}
			e.Sprint = &joined
		}
		if e.Sprint != nil && *e.Sprint != d.Get("sprint") {
			if err := s.leavable(code, d.Get("sprint")); err != nil {
				return err
			}
		}

		set := func(key string, value *string) {
			if value != nil {
				d.Set(key, *value)
			}
		}
		set("title", e.Title)
		set("type", e.Type)
		set("priority", e.Priority)
		set("assignee", e.Assignee)
		set("parent", e.Parent)
		set("sprint", e.Sprint)
		if e.Due != nil {
			d.SetTime("due", *e.Due)
		}
		if e.Points != nil {
			d.SetInt("points", *e.Points)
		}
		if e.Labels != nil {
			d.SetList("labels", nonEmpty(*e.Labels))
		}
		if e.Body != nil {
			d.Body = bodyText(*e.Body)
		}
		d.SetTime("updated", s.stamp())
		data, err := d.Bytes()
		if err != nil {
			return err
		}
		_, err = store.Write(t.Path, data, d.Hash)
		return err
	})
	if err != nil {
		return api.Ticket{}, err
	}
	return s.Get(code)
}

func pick(given *string, current string) string {
	if given != nil {
		return *given
	}
	return current
}

// bodyText stores a body after one blank line and ends it with a newline, the shape Create writes.
func bodyText(body string) string {
	if strings.TrimSpace(body) == "" {
		return ""
	}
	return "\n" + strings.TrimLeft(strings.TrimRight(body, "\n"), "\n") + "\n"
}

// nonEmpty returns values without the empty strings, which a blank --label would otherwise write as "".
func nonEmpty(values []string) []string {
	kept := make([]string, 0, len(values))
	for _, v := range values {
		if v != "" {
			kept = append(kept, v)
		}
	}
	return kept
}
