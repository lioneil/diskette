package domain

import (
	"context"
	"embed"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/gitseq"
	"github.com/lioneil/diskette/internal/store"
)

//go:embed templates/*.md templates/docs/*.md
var templates embed.FS

// NewTicket is a ticket to create. Body, when not blank, replaces the type's template. Column, when set, is the
// column the ticket starts in instead of the first.
type NewTicket struct {
	Title, Type, Priority, Assignee, Due, Parent, Sprint, Column, Body, Key string
	Points                                                                  *int
	Labels                                                                  []string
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
	if in.Key == "" {
		in.Key = s.cfg.Project.Key
	}
	var code, warning string
	err := s.mutate(func() error {
		if err := first(checkTitle(in.Title), s.checkType(in.Type), checkPriority(in.Priority), s.checkAssignee(in.Assignee), checkDue(in.Due), checkPoints(in.Points), s.checkParent(in.Parent, in.Type), s.checkColumn(in.Column), s.checkKey(in.Key)); err != nil {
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
		if code, warning, err = s.mint(in.Key); err != nil {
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
	t, err := s.Get(code)
	t.Warning = warning
	return t, err
}

// checkKey refuses a key the project does not list, naming the keys it has.
func (s *Service) checkKey(key string) error {
	if s.cfg.HasKey(key) {
		return nil
	}
	keys := s.cfg.Keys()
	hint := "this project's key is " + keys[0] + "; list " + keys[0] + " and " + key + " under project.keys in .diskette/config.yml"
	if len(keys) > 1 {
		hint = "this project's keys are " + strings.Join(keys, " and ") + "; add " + key + " to project.keys in .diskette/config.yml"
	}
	return fail.New(fail.Validation, key+" is not a key of this project", hint)
}

// mint takes the next number of key and returns its code. With a git remote it reserves the number there, so no other
// clone takes it, and asks again when the index already uses it. When the reservation fails, it takes the next unused
// number of .diskette/sequence and the warning says the code is not reserved. Either way the counter of key is written
// to .diskette/sequence. The caller holds the lock.
func (s *Service) mint(key string) (code, warning string, err error) {
	path := filepath.Join(s.cfg.StateDir(), "sequence")
	counters, err := store.ReadSequence(path, s.cfg.Project.Key)
	if err != nil {
		return "", "", err
	}
	n := counters[key]
	var reserveErr error
	reserved := false
	if remote, ok := s.gitRemote(); ok {
		c := gitseq.Counters{DefaultKey: s.cfg.Project.Key, Order: s.cfg.Keys()}
		seed := func(ctx context.Context) (int, error) { return s.seedRemote(ctx, remote, key) }
		for reserveErr == nil {
			var got int
			if got, reserveErr = remote.Reserve(key, n, c, seed); reserveErr != nil {
				break
			}
			n = got
			if _, used, err := s.ix.Get(fmt.Sprintf("%s-%04d", key, n)); err != nil {
				return "", "", err
			} else if !used {
				reserved = true
				break
			}
		}
	}
	if !reserved {
		for {
			n++
			if _, used, err := s.ix.Get(fmt.Sprintf("%s-%04d", key, n)); err != nil {
				return "", "", err
			} else if !used {
				break
			}
		}
	}
	code = fmt.Sprintf("%s-%04d", key, n)
	counters[key] = n
	if err := store.WriteSequence(path, s.cfg.Project.Key, s.cfg.Keys(), counters); err != nil {
		return "", "", err
	}
	if reserveErr != nil {
		reason := reserveErr.Error()
		var e *gitseq.Error
		if errors.As(reserveErr, &e) {
			reason = e.Reason
		}
		remote, _ := s.gitRemote()
		warning = fmt.Sprintf("%s is not reserved on %s (%s); diskette doctor finds a clash after a merge", code, remote.Name, reason)
	}
	return code, warning, nil
}

// gitRemote returns the remote that reserves codes. It looks once, on the first call, so a command that mints nothing
// runs no git.
func (s *Service) gitRemote() (gitseq.Remote, bool) {
	s.remote.once.Do(func() {
		s.remote.Remote, s.remote.found = gitseq.Detect(s.cfg.Dir, s.cfg.Sequence.Remote)
	})
	return s.remote.Remote, s.remote.found
}

// seedRemote returns the highest number of key on the branches of the remote. The ticket root is passed relative to
// the repository's top level, with both paths resolved through symlinks, as git prints them.
func (s *Service) seedRemote(ctx context.Context, remote gitseq.Remote, key string) (int, error) {
	top, err := gitseq.TopLevel(s.cfg.Dir)
	if err != nil {
		return 0, err
	}
	tickets, err := filepath.EvalSymlinks(s.cfg.TicketsDir())
	if err != nil {
		return 0, err
	}
	root, err := filepath.Rel(top, tickets)
	if err != nil {
		return 0, err
	}
	return remote.Seed(ctx, key, filepath.ToSlash(root))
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
