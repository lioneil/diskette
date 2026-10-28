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

var (
	commentIDPattern = regexp.MustCompile(`^\d{8}-\d{6}-[a-z0-9][a-z0-9-]*$`)
	fencedCode       = regexp.MustCompile("(?s)```.*?```")
	inlineCode       = regexp.MustCompile("`[^`\n]*`")
	mentionPattern   = regexp.MustCompile(`(?:^|[^\p{L}\p{N}._@])@([a-z0-9][a-z0-9-]*)`)
)

// Comment writes a comment by me into the ticket's comments folder. The ticket file is not written, so a
// comment never conflicts with an edit to the ticket.
func (s *Service) Comment(code string, in NewComment) (api.Comment, error) {
	var out api.Comment
	err := s.mutate(func() error {
		t, err := s.Get(code)
		if err != nil {
			return err
		}
		me, err := s.Me()
		if err != nil {
			return err
		}
		if strings.TrimSpace(in.Text) == "" {
			return fail.New(fail.Validation, "a comment needs text", "")
		}
		for _, handle := range mentions(in.Text) {
			if err := s.checkHandle(handle); err != nil {
				return err
			}
		}
		dir := filepath.Join(filepath.Dir(s.abs(t.Path)), "comments")
		if in.ReplyTo != "" {
			_, err := os.Stat(filepath.Join(dir, store.CommentFileName(code, in.ReplyTo)))
			if !commentIDPattern.MatchString(in.ReplyTo) || err != nil {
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
		if _, err := store.Write(path, data, ""); err != nil {
			return err
		}
		out = s.commentAPI(code, path, d)
		return nil
	})
	return out, err
}

// Comments reads a ticket's comments in file name order, which is the order they were written.
func (s *Service) Comments(code string) ([]api.Comment, error) {
	t, err := s.Get(code)
	if err != nil {
		return nil, err
	}
	dir := filepath.Join(filepath.Dir(s.abs(t.Path)), "comments")
	entries, err := os.ReadDir(dir)
	if errors.Is(err, fs.ErrNotExist) {
		return []api.Comment{}, nil
	}
	if err != nil {
		return nil, err
	}
	out := []api.Comment{}
	for _, e := range entries {
		if e.IsDir() || !strings.HasPrefix(e.Name(), code+"-comment-") || !strings.HasSuffix(e.Name(), ".md") {
			continue
		}
		path := filepath.Join(dir, e.Name())
		d, err := store.Read(path)
		if err != nil {
			return nil, err
		}
		out = append(out, s.commentAPI(code, path, d))
	}
	return out, nil
}

func (s *Service) commentAPI(code, path string, d *store.Doc) api.Comment {
	id := strings.TrimSuffix(strings.TrimPrefix(filepath.Base(path), code+"-comment-"), ".md")
	return api.Comment{ID: id, Author: d.Get("author"), Created: d.Get("created"), ReplyTo: d.Get("reply_to"), Path: s.rel(path), Body: strings.TrimPrefix(d.Body, "\n")}
}

// mentions lists the handles a text names as @handle, leaving out code spans and fenced code. An @ right after
// a letter, digit, '.', '_' or '@' is part of something else, such as an email address.
func mentions(text string) []string {
	text = inlineCode.ReplaceAllString(fencedCode.ReplaceAllString(text, ""), "")
	var out []string
	for _, m := range mentionPattern.FindAllStringSubmatch(text, -1) {
		if handle := strings.TrimRight(m[1], "-"); !slices.Contains(out, handle) {
			out = append(out, handle)
		}
	}
	return out
}
