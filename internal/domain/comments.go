package domain

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/store"
)

type NewComment struct {
	Text    string
	ReplyTo string // the ID of the comment this answers
}

type CommentEdit struct {
	Text         string
	ExpectedHash string // empty skips the check
}

var (
	commentIDPattern = regexp.MustCompile(`^\d{8}-\d{6}-[a-z0-9][a-z0-9-]*$`)
	mentionPattern   = regexp.MustCompile(`(?:^|[^\p{L}\p{N}._@])@([a-z0-9][a-z0-9-]*)`)
)

// Comment writes a comment by me into the ticket's comments folder. The ticket file is not written, so a
// comment never conflicts with an edit to the ticket.
func (s *Service) Comment(code string, in NewComment) (api.Comment, error) {
	var out api.Comment
	// Me runs git twice when local.yml names no handle, which is slow on Windows, so it runs before the lock that
	// every other writer waits on.
	me, meErr := s.Me()
	err := s.mutate(func() error {
		t, err := s.Get(code)
		if err != nil {
			return err
		}
		if meErr != nil {
			return meErr
		}
		if err := s.checkCommentText(in.Text); err != nil {
			return err
		}
		dir := filepath.Join(filepath.Dir(s.abs(t.Path)), "comments")
		if in.ReplyTo != "" {
			exists := false
			if commentIDPattern.MatchString(in.ReplyTo) {
				_, err := os.Stat(filepath.Join(dir, store.CommentFileName(code, in.ReplyTo)))
				exists = err == nil
			}
			if !exists {
				return fail.New(fail.Validation, fmt.Sprintf("%s has no comment %s", code, in.ReplyTo), "run diskette show "+code+" to see its comment IDs")
			}
		}
		// Two comments by one author in the same second would share a name, so the later one takes the next free second.
		when := s.Now().Truncate(time.Second)
		var path string
		for {
			path = filepath.Join(dir, store.CommentFileName(code, store.CommentID(when, me.Handle)))
			if _, err := os.Stat(path); errors.Is(err, fs.ErrNotExist) {
				break
			} else if err != nil {
				return err
			}
			when = when.Add(time.Second)
		}
		d := store.NewDoc(bodyText(in.Text))
		d.Set("author", me.Handle)
		d.SetTime("created", when.Format(time.RFC3339))
		d.Set("reply_to", in.ReplyTo)
		data, err := d.Bytes()
		if err != nil {
			return err
		}
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return err
		}
		if d.Hash, err = store.Write(path, data, ""); err != nil {
			return err
		}
		out = s.commentAPI(code, path, d)
		return nil
	})
	return out, err
}

// EditComment replaces the text of my comment and records when. A text equal to the file's writes nothing.
func (s *Service) EditComment(code, id string, in CommentEdit) (api.Comment, error) {
	var out api.Comment
	// Before the lock for the reason Comment gives.
	me, meErr := s.Me()
	err := s.mutate(func() error {
		t, path, d, err := s.ownComment(code, id, me, meErr)
		if err != nil {
			return err
		}
		if err := s.checkCommentText(in.Text); err != nil {
			return err
		}
		if in.ExpectedHash != "" && in.ExpectedHash != d.Hash {
			return fail.New(fail.Conflict, filepath.Base(path)+" changed since it was read", "its current hash is "+d.Hash)
		}
		if body := bodyText(in.Text); body != bodyText(d.Body) {
			d.Body = body
			d.SetTime("edited", s.Now().Truncate(time.Second).Format(time.RFC3339))
			data, err := d.Bytes()
			if err != nil {
				return err
			}
			if d.Hash, err = store.Write(path, data, ""); err != nil {
				return err
			}
		}
		out = s.commentAPI(t.Code, path, d)
		return nil
	})
	return out, err
}

// CheckOwnComment refuses a comment that does not exist or that someone else wrote, for a caller that asks before it
// changes one. The change makes the same check again under the lock.
func (s *Service) CheckOwnComment(code, id string) error {
	me, meErr := s.Me()
	_, _, _, err := s.ownComment(code, id, me, meErr)
	return err
}

// DeleteComment removes my comment's file, and the comments folder when that was the last file in it.
func (s *Service) DeleteComment(code, id string) error {
	// Before the lock for the reason Comment gives.
	me, meErr := s.Me()
	return s.mutate(func() error {
		_, path, _, err := s.ownComment(code, id, me, meErr)
		if err != nil {
			return err
		}
		if err := os.Remove(path); err != nil {
			return err
		}
		// Removing a folder that still holds a file fails, which is what keeps it.
		_ = os.Remove(filepath.Dir(path))
		return nil
	})
}

// ownComment finds the comment id of the ticket and refuses it unless me wrote it. It returns the ticket, the
// comment file's path and its document. meErr is the error of resolving me, reported only once the ticket is found.
func (s *Service) ownComment(code, id string, me api.Me, meErr error) (api.Ticket, string, *store.Doc, error) {
	t, err := s.Get(code)
	if err != nil {
		return t, "", nil, err
	}
	if meErr != nil {
		return t, "", nil, meErr
	}
	path, d, err := s.findComment(t, id)
	if err != nil {
		return t, "", nil, err
	}
	author := d.Get("author")
	if author == "" {
		return t, "", nil, noAuthor(id)
	}
	if author != me.Handle {
		return t, "", nil, fail.New(fail.Validation, fmt.Sprintf("comment %s was written by %s", id, author), "only its author can change it")
	}
	return t, path, d, nil
}

// findComment reads the comment id of the indexed ticket t. The ID is checked before it becomes part of a path,
// so that it cannot name a file outside the comments folder.
func (s *Service) findComment(t api.Ticket, id string) (string, *store.Doc, error) {
	notFound := fail.New(fail.NotFound, fmt.Sprintf("%s has no comment %s", t.Code, id), "run diskette show "+t.Code+" to see its comment IDs")
	if !commentIDPattern.MatchString(id) {
		return "", nil, notFound
	}
	path := filepath.Join(filepath.Dir(s.abs(t.Path)), "comments", store.CommentFileName(t.Code, id))
	data, err := os.ReadFile(path)
	if errors.Is(err, fs.ErrNotExist) {
		return "", nil, notFound
	}
	if err != nil {
		return "", nil, err
	}
	d, err := store.Parse(data)
	if err != nil {
		return "", nil, noAuthor(id)
	}
	return path, d, nil
}

// noAuthor refuses a change to a comment whose file does not say who wrote it.
func noAuthor(id string) error {
	return fail.New(fail.Validation, fmt.Sprintf("comment %s names no author", id), "")
}

// checkCommentText refuses a text that is blank or that mentions a handle that is not on the team.
func (s *Service) checkCommentText(text string) error {
	if strings.TrimSpace(text) == "" {
		return fail.New(fail.Validation, "a comment needs text", "")
	}
	for _, handle := range mentions(text) {
		if err := s.checkHandle(handle); err != nil {
			return err
		}
	}
	return nil
}

// Comments reads a ticket's comments in file name order, which is the order they were written.
func (s *Service) Comments(code string) ([]api.Comment, error) {
	t, err := s.Get(code)
	if err != nil {
		return nil, err
	}
	dir, names, err := s.commentFiles(t)
	if err != nil {
		return nil, err
	}
	out := []api.Comment{}
	for _, name := range names {
		path := filepath.Join(dir, name)
		d, err := store.Read(path)
		if err != nil {
			raw, readErr := os.ReadFile(path)
			if readErr != nil {
				return nil, readErr
			}
			d = store.NewDoc(string(raw))
			d.Hash = store.HashBytes(raw)
		}
		out = append(out, s.commentAPI(code, path, d))
	}
	return out, nil
}

// commentFiles returns the comments folder of the indexed ticket t and the names of the comment files in it, in file
// name order. A ticket with no comments folder has none.
func (s *Service) commentFiles(t api.Ticket) (string, []string, error) {
	dir := filepath.Join(filepath.Dir(s.abs(t.Path)), "comments")
	entries, err := os.ReadDir(dir)
	if errors.Is(err, fs.ErrNotExist) {
		return dir, nil, nil
	}
	if err != nil {
		return dir, nil, err
	}
	var names []string
	for _, e := range entries {
		if !e.IsDir() && strings.HasPrefix(e.Name(), t.Code+"-comment-") && strings.HasSuffix(e.Name(), ".md") {
			names = append(names, e.Name())
		}
	}
	return dir, names, nil
}

func (s *Service) commentAPI(code, path string, d *store.Doc) api.Comment {
	id := strings.TrimSuffix(strings.TrimPrefix(filepath.Base(path), code+"-comment-"), ".md")
	return api.Comment{ID: id, Author: d.Get("author"), Created: d.Get("created"), ReplyTo: d.Get("reply_to"), Path: s.rel(path), Body: strings.TrimPrefix(d.Body, "\n"), Edited: d.Get("edited"), Hash: d.Hash}
}

// mentions lists the handles a text names as @handle, leaving out code spans and fenced code. An @ right after
// a letter, digit, '.', '_' or '@' is part of something else, such as an email address.
func mentions(text string) []string {
	text = stripCode(text)
	var out []string
	for _, m := range mentionPattern.FindAllStringSubmatch(text, -1) {
		if handle := strings.TrimRight(m[1], "-"); !slices.Contains(out, handle) {
			out = append(out, handle)
		}
	}
	return out
}

// stripCode replaces code with a space: fenced code, which starts at a run of three or more backticks or tildes and
// ends at a run of the same character at least as long (an unclosed fence runs to the end of the text), and inline
// spans, which are enclosed by backtick runs of the same length. A backtick run with no match is plain text.
func stripCode(text string) string {
	var b strings.Builder
	for i := 0; i < len(text); {
		c := text[i]
		if c != '`' && c != '~' {
			b.WriteByte(c)
			i++
			continue
		}
		n := runLength(text[i:], c)
		end := -1
		switch {
		case n >= 3:
			end = len(text)
			for j := i + n; j < len(text); {
				if text[j] != c {
					j++
					continue
				}
				m := runLength(text[j:], c)
				if m >= n {
					end = j + m
					break
				}
				j += m
			}
		case c == '`':
			for j := i + n; j < len(text); {
				if text[j] != c {
					j++
					continue
				}
				m := runLength(text[j:], c)
				if m == n {
					end = j + m
					break
				}
				j += m
			}
		}
		if end < 0 {
			b.WriteString(text[i : i+n])
			i += n
			continue
		}
		b.WriteByte(' ')
		i = end
	}
	return b.String()
}

// runLength is how many times c repeats at the start of s.
func runLength(s string, c byte) int {
	n := 0
	for n < len(s) && s[n] == c {
		n++
	}
	return n
}
