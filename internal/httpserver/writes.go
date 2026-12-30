package httpserver

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

// maxBody is the largest request body the API reads, 1 MiB.
const maxBody = 1 << 20

// createRequest is the body of a create: the title, type, priority, assignee, parent epic, points, sprint, column and
// body of the new ticket.
type createRequest struct {
	Title    string `json:"title"`
	Type     string `json:"type"`
	Priority string `json:"priority"`
	Assignee string `json:"assignee"`
	Parent   string `json:"parent"`
	Points   *int   `json:"points"`
	Sprint   string `json:"sprint"`
	Column   string `json:"column"`
	Body     string `json:"body"`
	Key      string `json:"key"`
}

// nullableInt is a JSON number that records whether it was sent and whether it was null.
type nullableInt struct {
	value   *int
	present bool
}

func (n *nullableInt) UnmarshalJSON(data []byte) error {
	n.present = true
	if string(data) == "null" {
		return nil
	}
	n.value = new(int)
	return json.Unmarshal(data, n.value)
}

// editRequest names the fields to change; a field left out is kept.
type editRequest struct {
	Title        *string     `json:"title"`
	Type         *string     `json:"type"`
	Priority     *string     `json:"priority"`
	Assignee     *string     `json:"assignee"`
	Due          *string     `json:"due"`
	Parent       *string     `json:"parent"`
	Sprint       *string     `json:"sprint"`
	Points       nullableInt `json:"points"`
	Labels       *[]string   `json:"labels"`
	Body         *string     `json:"body"`
	Position     *int        `json:"position"`
	ExpectedHash string      `json:"expected_hash"`
}

// decodeBody reads r's body, one JSON value, into v. A body over maxBody, a field v does not have, or anything but
// one JSON value is answered here with 400, and decodeBody reports false.
func decodeBody(w http.ResponseWriter, r *http.Request, v any) bool {
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBody))
	dec.DisallowUnknownFields()
	err := dec.Decode(v)
	if err == nil && dec.More() {
		err = errors.New("more than one JSON value")
	}
	if err == nil {
		return true
	}
	message := "the request body is not valid JSON: " + err.Error()
	var tooBig *http.MaxBytesError
	switch {
	case errors.As(err, &tooBig):
		message = "the request body is over 1 MiB"
	case errors.Is(err, io.EOF):
		message = "request body is required"
	case strings.HasPrefix(err.Error(), "json: unknown field "):
		message = strings.TrimPrefix(err.Error(), "json: ")
	}
	writeJSON(w, http.StatusBadRequest, api.ErrorEnvelope{Error: api.Error{Code: string(fail.Validation), Message: message}})
	return false
}

// write refreshes the index, runs fn holding the lock and answers with the status and value fn returns, or with no
// body for a nil value. It then refreshes again, which announces the change to every open board before this answer
// is written. A conflict over the ticket or sprint code includes that file's current hash and text.
func (s *Server) write(w http.ResponseWriter, code string, fn func() (int, any, error)) {
	s.writeOver(w, func() []byte {
		if code == "" {
			return nil
		}
		if data := s.ticketFile(code); data != nil {
			return data
		}
		return s.sprintFile(code)
	}, fn)
}

// writeOver is write for a change to any file: on a conflict it calls file, holding mu, and includes the hash and
// text of the bytes it returns.
func (s *Server) writeOver(w http.ResponseWriter, file func() []byte, fn func() (int, any, error)) {
	if err := s.refresh(); err != nil {
		writeError(w, err)
		return
	}
	s.mu.Lock()
	done, v, err := fn()
	var current []byte
	if err != nil && fail.As(err).Kind == fail.Conflict {
		current = file()
	}
	s.mu.Unlock()
	if err != nil {
		f := fail.As(err)
		e := api.Error{Code: string(f.Kind), Message: f.Message, Hint: f.Hint}
		if current != nil {
			e.Hash, e.Content = store.HashBytes(current), string(current)
		}
		writeJSON(w, status(f), api.ErrorEnvelope{Error: e})
		return
	}
	// A refresh that fails here is reported by the next read; the change itself was made.
	_ = s.refresh()
	if v == nil {
		w.WriteHeader(done)
		return
	}
	writeJSON(w, done, v)
}

// ticketFile reads the indexed ticket code's file, or returns nil when it cannot. The caller holds mu.
func (s *Server) ticketFile(code string) []byte {
	t, err := s.svc.Get(code)
	if err != nil {
		return nil
	}
	data, err := os.ReadFile(filepath.Join(s.svc.Config().Dir, filepath.FromSlash(t.Path)))
	if err != nil {
		return nil
	}
	return data
}

// sprintFile reads the sprint's file, a code or current, or returns nil when it cannot. The caller holds mu.
func (s *Server) sprintFile(ref string) []byte {
	data, err := s.svc.SprintFile(ref)
	if err != nil {
		return nil
	}
	return data
}

// commentFile reads the file of the ticket's comment id, or returns nil when it cannot. The caller holds mu.
func (s *Server) commentFile(code, id string) []byte {
	comments, err := s.svc.Comments(code)
	if err != nil {
		return nil
	}
	for _, c := range comments {
		if c.ID != id {
			continue
		}
		data, err := os.ReadFile(filepath.Join(s.svc.Config().Dir, filepath.FromSlash(c.Path)))
		if err != nil {
			return nil
		}
		return data
	}
	return nil
}

// pageFile reads the wiki page's file, or returns nil when it cannot. The caller holds mu.
func (s *Server) pageFile(page string) []byte {
	p, err := s.svc.WikiPage(page)
	if err != nil {
		return nil
	}
	return []byte(p.Content)
}

// needHash answers 428 and reports false when an edit sent no expected_hash.
func needHash(w http.ResponseWriter, hash string) bool {
	if hash != "" {
		return true
	}
	writeJSON(w, http.StatusPreconditionRequired, api.ErrorEnvelope{Error: api.Error{Code: string(fail.Validation), Message: "an edit needs expected_hash", Hint: "send the hash the edit started from"}})
	return false
}

// create makes a ticket, as diskette new does, with the parent epic the request names, in the column the request names
// or the first one.
func (s *Server) create(w http.ResponseWriter, r *http.Request) {
	var in createRequest
	if !decodeBody(w, r, &in) {
		return
	}
	s.write(w, "", func() (int, any, error) {
		t, err := s.svc.Create(domain.NewTicket{Title: in.Title, Type: in.Type, Priority: in.Priority, Assignee: in.Assignee, Parent: in.Parent, Points: in.Points, Sprint: in.Sprint, Column: in.Column, Body: in.Body, Key: in.Key})
		return http.StatusCreated, t, err
	})
}

// edit changes the fields the request names, as diskette edit does. It needs the hash the edit started from, so the
// board never overwrites a ticket it has not read.
func (s *Server) edit(w http.ResponseWriter, r *http.Request) {
	var in editRequest
	if !decodeBody(w, r, &in) {
		return
	}
	if !needHash(w, in.ExpectedHash) {
		return
	}
	code := r.PathValue("code")
	s.write(w, code, func() (int, any, error) {
		t, err := s.svc.Update(code, domain.Edit{Title: in.Title, Type: in.Type, Priority: in.Priority, Assignee: in.Assignee, Due: in.Due, Parent: in.Parent, Sprint: in.Sprint, Points: in.Points.value, ClearPoints: in.Points.present && in.Points.value == nil, Labels: in.Labels, Body: in.Body, Position: in.Position, ExpectedHash: in.ExpectedHash})
		return http.StatusOK, t, err
	})
}

type commentRequest struct {
	Text string `json:"text"`
}

type commentEditRequest struct {
	Text         string `json:"text"`
	ExpectedHash string `json:"expected_hash"`
}

// comment adds a comment to a ticket, as diskette comment does.
func (s *Server) comment(w http.ResponseWriter, r *http.Request) {
	var in commentRequest
	if !decodeBody(w, r, &in) {
		return
	}
	code := r.PathValue("code")
	s.write(w, code, func() (int, any, error) {
		c, err := s.svc.Comment(code, in.Text)
		return http.StatusCreated, c, err
	})
}

// editComment replaces a comment's text, as diskette comment edit does. It needs the hash the edit started from, and
// a conflict is answered with the comment's file, never the ticket's.
func (s *Server) editComment(w http.ResponseWriter, r *http.Request) {
	var in commentEditRequest
	if !decodeBody(w, r, &in) {
		return
	}
	if !needHash(w, in.ExpectedHash) {
		return
	}
	code, id := r.PathValue("code"), r.PathValue("id")
	s.writeOver(w, func() []byte { return s.commentFile(code, id) }, func() (int, any, error) {
		c, err := s.svc.EditComment(code, id, domain.CommentEdit{Text: in.Text, ExpectedHash: in.ExpectedHash})
		return http.StatusOK, c, err
	})
}

// removeComment deletes a comment's file, as diskette comment delete does, and answers 204.
func (s *Server) removeComment(w http.ResponseWriter, r *http.Request) {
	code, id := r.PathValue("code"), r.PathValue("id")
	s.write(w, code, func() (int, any, error) {
		return http.StatusNoContent, nil, s.svc.DeleteComment(code, id)
	})
}

// pageRequest is the body of a page write. Content is a pointer, so a request without it never empties a page. Restore
// says that a request with no hash writes back a removed page, and does not name a new one.
type pageRequest struct {
	Content      *string `json:"content"`
	ExpectedHash string  `json:"expected_hash"`
	Restore      bool    `json:"restore"`
}

// writePage creates a wiki page, or with expected_hash replaces one, as diskette wiki write does, or with restore writes
// back a removed one. A conflict is answered with the page's file.
func (s *Server) writePage(w http.ResponseWriter, r *http.Request) {
	var in pageRequest
	if !decodeBody(w, r, &in) {
		return
	}
	if in.Content == nil {
		writeError(w, fail.New(fail.Validation, "content is required", ""))
		return
	}
	page := r.PathValue("path")
	s.writeOver(w, func() []byte { return s.pageFile(page) }, func() (int, any, error) {
		var p api.WikiContent
		var err error
		if in.ExpectedHash == "" && in.Restore {
			p, err = s.svc.RestorePage(page, *in.Content)
		} else {
			p, err = s.svc.WritePage(page, *in.Content, in.ExpectedHash)
		}
		if err != nil && p.Path != "" {
			page = p.Path
		}
		if in.ExpectedHash == "" {
			return http.StatusCreated, p, err
		}
		return http.StatusOK, p, err
	})
}

// removePage deletes a wiki page's file, as diskette wiki delete does, and answers 204.
func (s *Server) removePage(w http.ResponseWriter, r *http.Request) {
	page := r.PathValue("path")
	s.write(w, "", func() (int, any, error) {
		return http.StatusNoContent, nil, s.svc.DeletePage(page)
	})
}

// renameRequest is the body of a page rename: the page's path and its new one.
type renameRequest struct {
	From string `json:"from"`
	To   string `json:"to"`
}

// renamePage renames or moves a wiki page and rewrites the links to it, as diskette wiki rename does. A conflict is a
// name that another page has, so no file is answered with it.
func (s *Server) renamePage(w http.ResponseWriter, r *http.Request) {
	var in renameRequest
	if !decodeBody(w, r, &in) {
		return
	}
	s.write(w, "", func() (int, any, error) {
		out, err := s.svc.RenamePage(in.From, in.To)
		return http.StatusOK, out, err
	})
}

type sprintRequest struct {
	Name  string `json:"name"`
	Goal  string `json:"goal"`
	Start string `json:"start"`
	End   string `json:"end"`
}

// sprintEditRequest names the sprint fields to change; a field left out is kept.
type sprintEditRequest struct {
	Name         *string `json:"name"`
	Goal         *string `json:"goal"`
	Start        *string `json:"start"`
	End          *string `json:"end"`
	ExpectedHash string  `json:"expected_hash"`
}

type moveRequest struct {
	Column   string `json:"column"`
	Position *int   `json:"position"`
}

type linkRequest struct {
	Kind   string `json:"kind"`
	Target string `json:"target"`
}

type docRequest struct {
	Kind string `json:"kind"`
}

// move puts a ticket in a column and, when the request gives a position, at that 0-based place among the column's tickets.
func (s *Server) move(w http.ResponseWriter, r *http.Request) {
	var in moveRequest
	if !decodeBody(w, r, &in) {
		return
	}
	code := r.PathValue("code")
	s.write(w, code, func() (int, any, error) {
		t, err := s.svc.Move(code, in.Column, in.Position)
		return http.StatusOK, t, err
	})
}

// link records a link on the ticket's file, as diskette link does.
func (s *Server) link(w http.ResponseWriter, r *http.Request) {
	var in linkRequest
	if !decodeBody(w, r, &in) {
		return
	}
	code := r.PathValue("code")
	s.write(w, code, func() (int, any, error) {
		t, err := s.svc.Link(code, in.Kind, in.Target)
		return http.StatusOK, t, err
	})
}

// unlink removes a link, as diskette unlink does.
func (s *Server) unlink(w http.ResponseWriter, r *http.Request) {
	var in linkRequest
	if !decodeBody(w, r, &in) {
		return
	}
	code := r.PathValue("code")
	s.write(w, code, func() (int, any, error) {
		t, err := s.svc.Unlink(code, in.Kind, in.Target)
		return http.StatusOK, t, err
	})
}

// doc adds a document of a kind to the ticket's folder, as diskette doc does: 201 with the new one, or 200 with the
// one the ticket already has.
func (s *Server) doc(w http.ResponseWriter, r *http.Request) {
	var in docRequest
	if !decodeBody(w, r, &in) {
		return
	}
	code := r.PathValue("code")
	s.write(w, code, func() (int, any, error) {
		d, created, err := s.svc.Doc(code, in.Kind)
		if created {
			return http.StatusCreated, d, err
		}
		return http.StatusOK, d, err
	})
}

// remove archives a ticket, as diskette delete does, or with hard=1 deletes its folder and its history and answers 204.
func (s *Server) remove(w http.ResponseWriter, r *http.Request) {
	code := r.PathValue("code")
	hard := r.URL.Query().Get("hard") == "1"
	s.write(w, code, func() (int, any, error) {
		if hard {
			return http.StatusNoContent, nil, s.svc.Remove(code)
		}
		t, err := s.svc.Archive(code)
		return http.StatusOK, t, err
	})
}

// newSprint plans a sprint, as diskette sprint new does.
func (s *Server) newSprint(w http.ResponseWriter, r *http.Request) {
	var in sprintRequest
	if !decodeBody(w, r, &in) {
		return
	}
	s.write(w, "", func() (int, any, error) {
		sp, err := s.svc.NewSprint(domain.SprintInput{Name: in.Name, Goal: in.Goal, Start: in.Start, End: in.End})
		return http.StatusCreated, sp, err
	})
}

// editSprint changes the sprint fields the request names, as diskette sprint edit does. It needs the hash the edit
// started from, so the board never overwrites a sprint it has not read.
func (s *Server) editSprint(w http.ResponseWriter, r *http.Request) {
	var in sprintEditRequest
	if !decodeBody(w, r, &in) {
		return
	}
	if !needHash(w, in.ExpectedHash) {
		return
	}
	code := r.PathValue("code")
	s.write(w, code, func() (int, any, error) {
		sp, err := s.svc.EditSprint(code, domain.SprintEdit{Name: in.Name, Goal: in.Goal, Start: in.Start, End: in.End, ExpectedHash: in.ExpectedHash})
		return http.StatusOK, sp, err
	})
}

// startSprint makes a planned sprint active, as diskette sprint start does.
func (s *Server) startSprint(w http.ResponseWriter, r *http.Request) {
	code := r.PathValue("code")
	s.write(w, "", func() (int, any, error) {
		sp, err := s.svc.StartSprint(code)
		return http.StatusOK, sp, err
	})
}

// completeSprint closes the active sprint, as diskette sprint complete does.
func (s *Server) completeSprint(w http.ResponseWriter, r *http.Request) {
	code := r.PathValue("code")
	s.write(w, "", func() (int, any, error) {
		sp, err := s.svc.CompleteSprint(code)
		return http.StatusOK, sp, err
	})
}

// settingsRequest is the body of PATCH /api/v1/settings; a field left out is not changed.
type settingsRequest struct {
	Sprints *bool `json:"sprints"`
}

// settings changes the project's settings the request names, as diskette sprint on and off do.
func (s *Server) settings(w http.ResponseWriter, r *http.Request) {
	var in settingsRequest
	if !decodeBody(w, r, &in) {
		return
	}
	s.write(w, "", func() (int, any, error) {
		settings, err := s.svc.SetSettings(domain.SettingsEdit{Sprints: in.Sprints})
		return http.StatusOK, settings, err
	})
}
