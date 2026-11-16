package domain

import (
	"embed"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"strconv"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

//go:embed templates/*.md templates/docs/*.md
var templates embed.FS

// NewTicket is a ticket to create. Body, when not blank, replaces the type's template. Column, when set, is the
// column the ticket starts in instead of the first.
type NewTicket struct {
	Title, Type, Priority, Assignee, Due, Parent, Sprint, Column, Body string
	Points                                                             *int
	Labels                                                             []string
}

// Create mints the next code and writes the ticket at the bottom of its column's lane, with the body from its type's
// template. A ticket that starts in a resolved column is stamped resolved.
func (s *Service) Create(in NewTicket) (api.Ticket, error) {
	if in.Type == "" {
		in.Type = "feature"
	}
	if in.Priority == "" {
		in.Priority = "Medium"
	}
	if in.Column == "" {
		in.Column = s.cfg.Workflow.Columns[0]
	}
	var code string
	err := s.mutate(func() error {
		if err := first(checkTitle(in.Title), s.checkType(in.Type), checkPriority(in.Priority), s.checkAssignee(in.Assignee), checkDue(in.Due), checkPoints(in.Points), s.checkParent(in.Parent, in.Type), s.checkColumn(in.Column)); err != nil {
			return err
		}
		if err := sprintRule("", "", in.Type, "", in.Sprint, false); err != nil {
			return err
		}
		reporter := ""
		if me, err := s.Me(); err == nil {
			reporter = me.Handle
		} else if fail.As(err).Kind != fail.Validation {
			return err
		}
		var err error
		if in.Sprint != "" {
			if in.Sprint, err = s.joinable(in.Sprint); err != nil {
				return err
			}
		}
		if code, err = s.mint(); err != nil {
			return err
		}
		body, err := s.template(in.Type)
		if err != nil {
			return err
		}
		text := "\n" + strings.NewReplacer("{{code}}", code, "{{title}}", in.Title).Replace(body)
		if strings.TrimSpace(in.Body) != "" {
			text = bodyText(in.Body)
		}
		d := store.NewDoc(text)
		now := s.stamp()
		d.Set("title", in.Title)
		d.Set("type", in.Type)
		d.Set("priority", in.Priority)
		d.Set("assignee", in.Assignee)
		d.Set("reporter", reporter)
		d.SetList("labels", nonEmpty(in.Labels))
		if in.Points != nil {
			d.SetInt("points", *in.Points)
		}
		d.SetTime("due", in.Due)
		d.Set("parent", in.Parent)
		d.Set("sprint", in.Sprint)
		d.SetTime("created", now)
		d.SetTime("updated", now)
		if s.cfg.IsResolved(in.Column) {
			d.SetTime("resolved", now)
		}
		data, err := d.Bytes()
		if err != nil {
			return err
		}
		dir := filepath.Join(s.cfg.TicketsDir(), in.Column, code)
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return err
		}
		_, err = store.Write(filepath.Join(dir, store.FileName(code, store.Slug(in.Title))), data, "")
		return err
	})
	if err != nil {
		return api.Ticket{}, err
	}
	return s.Get(code)
}

// mint takes the next number from .diskette/sequence, skipping codes already in use. The caller holds the lock.
func (s *Service) mint() (string, error) {
	path := filepath.Join(s.cfg.StateDir(), "sequence")
	data, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}
	n, err := strconv.Atoi(strings.TrimSpace(string(data)))
	if err != nil {
		return "", fmt.Errorf("%s: %w", path, err)
	}
	for {
		n++
		code := fmt.Sprintf("%s-%04d", s.cfg.Project.Key, n)
		if _, used, err := s.ix.Get(code); err != nil {
			return "", err
		} else if used {
			continue
		}
		if _, err := store.Write(path, []byte(strconv.Itoa(n)+"\n"), ""); err != nil {
			return "", err
		}
		return code, nil
	}
}

// template is .diskette/templates/<type>.md when present, else the built-in one, else an empty body.
func (s *Service) template(typ string) (string, error) {
	return s.readTemplate(typ + ".md")
}

// readTemplate is .diskette/templates/<rel> when that file exists, else the built-in templates/<rel>, else an empty
// string. A read error other than a missing file is returned.
func (s *Service) readTemplate(rel string) (string, error) {
	data, err := os.ReadFile(filepath.Join(s.cfg.StateDir(), "templates", filepath.FromSlash(rel)))
	if err == nil {
		return string(data), nil
	}
	if !errors.Is(err, fs.ErrNotExist) {
		return "", err
	}
	data, err = templates.ReadFile("templates/" + rel)
	if err != nil {
		return "", nil
	}
	return string(data), nil
}
