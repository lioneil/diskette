package mcpserver

import (
	"context"
	"encoding/base64"
	"path/filepath"
	"strings"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
)

// none is the input of a tool that takes no arguments.
type none struct{}

type searchInput struct {
	Query string `json:"query,omitempty" jsonschema:"the list query language: key=value terms for status, type, priority, assignee, label, sprint and due, and free text; assignee=me is you and sprint=current the active sprint and sprint=none the tickets in no sprint; due=overdue the tickets past their due date and due=none the ones with no due date, or due takes a YYYY-MM-DD date"`
	All   bool   `json:"all,omitempty" jsonschema:"also search hidden columns such as archived"`
}

type codeInput struct {
	Code string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
}

type pageInput struct {
	Page string `json:"page" jsonschema:"the page's path as wiki_list gives it, such as coding/home"`
}

type resolveInput struct {
	Name string `json:"name" jsonschema:"the text between the brackets"`
	From string `json:"from,omitempty" jsonschema:"the path of the page the link is on"`
}

type docInput struct {
	Code string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
	Kind string `json:"kind" jsonschema:"the document's kind, one lowercase word such as spec or plan"`
}

func (h *handlers) ticketSearch(_ context.Context, _ *mcp.CallToolRequest, in searchInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		q, err := index.ParseQuery(strings.Fields(in.Query), in.All)
		if err != nil {
			return nil, err
		}
		return h.svc.Tickets(q)
	})
}

func (h *handlers) ticketGet(_ context.Context, _ *mcp.CallToolRequest, in ticketGetInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		d, err := h.svc.Show(in.Code)
		if err == nil && in.History {
			d.History, err = h.svc.History(in.Code)
		}
		return d, err
	})
}

func (h *handlers) docGet(_ context.Context, _ *mcp.CallToolRequest, in docInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.ReadDoc(in.Code, in.Kind) })
}

func (h *handlers) sprintCurrent(_ context.Context, _ *mcp.CallToolRequest, _ none) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.Sprint("current") })
}

func (h *handlers) teamList(_ context.Context, _ *mcp.CallToolRequest, _ none) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.Team(), nil })
}

type ticketGetInput struct {
	Code    string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
	History bool   `json:"history,omitempty" jsonschema:"add the ticket's history, every edit and move with who made it, oldest first"`
}

type createInput struct {
	Title    string   `json:"title" jsonschema:"the ticket's title"`
	Type     string   `json:"type,omitempty" jsonschema:"feature, task, bug or epic; feature when left out"`
	Priority string   `json:"priority,omitempty" jsonschema:"Critical, High, Medium, Low or Trivial; Medium when left out"`
	Assignee string   `json:"assignee,omitempty" jsonschema:"a team handle"`
	Points   *int     `json:"points,omitempty" jsonschema:"story points"`
	Due      string   `json:"due,omitempty" jsonschema:"the due date, YYYY-MM-DD"`
	Parent   string   `json:"parent,omitempty" jsonschema:"the code of the parent epic"`
	Sprint   string   `json:"sprint,omitempty" jsonschema:"a sprint code, or current for the active sprint; an epic cannot join a sprint"`
	Labels   []string `json:"labels,omitempty" jsonschema:"the ticket's labels"`
	Body     string   `json:"body,omitempty" jsonschema:"the Markdown body; the type's template when left out"`
	Column   string   `json:"column,omitempty" jsonschema:"the workflow column to start in, at the bottom of its lane; the first when left out"`
	Key      string   `json:"key,omitempty" jsonschema:"the key the code starts with, one of the project's keys; the default key when left out"`
}

type updateInput struct {
	Code         string    `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
	ExpectedHash string    `json:"expected_hash,omitempty" jsonschema:"the hash ticket_get returned; the update is refused when the ticket changed since"`
	Title        *string   `json:"title,omitempty" jsonschema:"the new title"`
	Type         *string   `json:"type,omitempty" jsonschema:"feature, task, bug or epic"`
	Priority     *string   `json:"priority,omitempty" jsonschema:"Critical, High, Medium, Low or Trivial"`
	Assignee     *string   `json:"assignee,omitempty" jsonschema:"a team handle, or empty to clear"`
	Due          *string   `json:"due,omitempty" jsonschema:"the due date, YYYY-MM-DD, or empty to clear"`
	Parent       *string   `json:"parent,omitempty" jsonschema:"the code of the parent epic, or empty to clear"`
	Sprint       *string   `json:"sprint,omitempty" jsonschema:"a sprint code, current for the active sprint, or empty to clear; an epic cannot join a sprint"`
	Body         *string   `json:"body,omitempty" jsonschema:"the new Markdown body"`
	Points       *int      `json:"points,omitempty" jsonschema:"story points"`
	ClearPoints  bool      `json:"clear_points,omitempty" jsonschema:"remove the story points"`
	Labels       *[]string `json:"labels,omitempty" jsonschema:"the labels, replacing the current ones; an empty list clears them"`
	Position     *int      `json:"position,omitempty" jsonschema:"the 0-based place in the ticket's sprint, or in the backlog when it has none; with sprint, the place in the new sprint; epics are not counted"`
}

type moveInput struct {
	Code     string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
	Column   string `json:"column" jsonschema:"a workflow column; archived archives the ticket"`
	Position *int   `json:"position,omitempty" jsonschema:"the 0-based place among the column's tickets"`
}

type commentInput struct {
	Code string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
	Text string `json:"text" jsonschema:"the comment in Markdown"`
}

type commentEditInput struct {
	Code         string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
	ID           string `json:"id" jsonschema:"the comment's ID, as ticket_get returns it"`
	Text         string `json:"text" jsonschema:"the new text in Markdown"`
	ExpectedHash string `json:"expected_hash,omitempty" jsonschema:"the hash ticket_get returned for the comment; the edit is refused when the comment changed since"`
}

type commentDeleteInput struct {
	Code string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
	ID   string `json:"id" jsonschema:"the comment's ID, as ticket_get returns it"`
}

type linkInput struct {
	Code   string `json:"code" jsonschema:"the code of the ticket the link is written on"`
	Kind   string `json:"kind" jsonschema:"blocks, relates or duplicates"`
	Target string `json:"target" jsonschema:"the other ticket's code"`
	Remove bool   `json:"remove,omitempty" jsonschema:"remove the link instead of adding it"`
}

type docWriteInput struct {
	Code         string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
	Kind         string `json:"kind" jsonschema:"the document's kind, one lowercase word such as spec or plan"`
	Content      string `json:"content" jsonschema:"the whole document in Markdown"`
	ExpectedHash string `json:"expected_hash,omitempty" jsonschema:"the hash doc_get returned, needed to replace a document and left out to write a new one"`
}

type wikiWriteInput struct {
	Page         string `json:"page" jsonschema:"the page's path under docs/wiki without .md, such as coding/home"`
	Content      string `json:"content" jsonschema:"the whole page in Markdown"`
	ExpectedHash string `json:"expected_hash,omitempty" jsonschema:"the hash wiki_get returned, needed to replace a page and left out to write a new one"`
}

type wikiRenameInput struct {
	From string `json:"from" jsonschema:"the page's path as wiki_list gives it, such as coding/home"`
	To   string `json:"to" jsonschema:"the page's new path under docs/wiki without .md, such as team/home-page"`
}

type attachInput struct {
	Code string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
	Name string `json:"name,omitempty" jsonschema:"the image's file name, such as login.png, which names the file; the name of file when left out"`
	Data string `json:"data,omitempty" jsonschema:"the image's bytes in base64; send this or file"`
	File string `json:"file,omitempty" jsonschema:"the path of an image file on this machine, read only when this server runs over stdio; send this or data"`
}

type sprintAddInput struct {
	Sprint string   `json:"sprint" jsonschema:"a sprint code, or current for the active sprint"`
	Codes  []string `json:"codes" jsonschema:"the codes of the tickets to add"`
}

type codesInput struct {
	Codes []string `json:"codes" jsonschema:"the codes of the tickets"`
}

type sprintInput struct {
	Sprint string `json:"sprint" jsonschema:"a sprint code, or current for the active sprint"`
}

type settingsInput struct {
	Sprints *bool `json:"sprints,omitempty" jsonschema:"true to use sprints, false to stop; left out to keep the setting"`
}

type sprintNewInput struct {
	Name  string `json:"name" jsonschema:"the sprint's name"`
	Goal  string `json:"goal,omitempty" jsonschema:"what the sprint is for"`
	Start string `json:"start,omitempty" jsonschema:"the first day, YYYY-MM-DD; the day it starts when left out"`
	End   string `json:"end,omitempty" jsonschema:"the last day, YYYY-MM-DD; two weeks from the start when left out"`
}

type sprintEditInput struct {
	Sprint       string  `json:"sprint" jsonschema:"a sprint code, or current for the active sprint"`
	ExpectedHash string  `json:"expected_hash,omitempty" jsonschema:"the hash sprint_get returned; the edit is refused when the sprint changed since"`
	Name         *string `json:"name,omitempty" jsonschema:"the new name"`
	Goal         *string `json:"goal,omitempty" jsonschema:"what the sprint is for, or empty to clear"`
	Start        *string `json:"start,omitempty" jsonschema:"the first day, YYYY-MM-DD, or empty to clear; not on a closed sprint"`
	End          *string `json:"end,omitempty" jsonschema:"the last day, YYYY-MM-DD; not on a closed sprint"`
}

func (h *handlers) ticketCreate(_ context.Context, _ *mcp.CallToolRequest, in createInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		return h.svc.Create(domain.NewTicket{Title: in.Title, Type: in.Type, Priority: in.Priority, Assignee: in.Assignee, Due: in.Due, Parent: in.Parent, Sprint: in.Sprint, Column: in.Column, Body: in.Body, Key: in.Key, Points: in.Points, Labels: in.Labels})
	})
}

// ticketUpdate refuses a blank hash, which the CLI allows, so an agent always changes the ticket it read.
func (h *handlers) ticketUpdate(_ context.Context, _ *mcp.CallToolRequest, in updateInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		if strings.TrimSpace(in.ExpectedHash) == "" {
			return nil, fail.New(fail.Validation, "ticket_update needs expected_hash", "call ticket_get "+in.Code+" and send the hash it returns")
		}
		return h.svc.Update(in.Code, domain.Edit{Title: in.Title, Type: in.Type, Priority: in.Priority, Assignee: in.Assignee, Due: in.Due, Parent: in.Parent, Sprint: in.Sprint, Body: in.Body, Points: in.Points, ClearPoints: in.ClearPoints, Labels: in.Labels, Position: in.Position, ExpectedHash: in.ExpectedHash})
	})
}

func (h *handlers) ticketMove(_ context.Context, _ *mcp.CallToolRequest, in moveInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.Move(in.Code, in.Column, in.Position) })
}

func (h *handlers) ticketComment(_ context.Context, _ *mcp.CallToolRequest, in commentInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		return h.svc.Comment(in.Code, in.Text)
	})
}

// commentEdit refuses a blank hash, which the CLI allows, so an agent always changes the comment it read.
func (h *handlers) commentEdit(_ context.Context, _ *mcp.CallToolRequest, in commentEditInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		if strings.TrimSpace(in.ExpectedHash) == "" {
			return nil, fail.New(fail.Validation, "comment_edit needs expected_hash", "call ticket_get "+in.Code+" and send the hash of the comment")
		}
		return h.svc.EditComment(in.Code, in.ID, domain.CommentEdit{Text: in.Text, ExpectedHash: in.ExpectedHash})
	})
}

func (h *handlers) commentDelete(_ context.Context, _ *mcp.CallToolRequest, in commentDeleteInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		if err := h.svc.DeleteComment(in.Code, in.ID); err != nil {
			return nil, err
		}
		return map[string]string{"deleted": in.ID}, nil
	})
}

// ticketLink returns the ticket's links, as diskette link --json prints them.
func (h *handlers) ticketLink(_ context.Context, _ *mcp.CallToolRequest, in linkInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		do := h.svc.Link
		if in.Remove {
			do = h.svc.Unlink
		}
		if _, err := do(in.Code, in.Kind, in.Target); err != nil {
			return nil, err
		}
		d, err := h.svc.Show(in.Code)
		if err != nil {
			return nil, err
		}
		return d.Links, nil
	})
}

func (h *handlers) docWrite(_ context.Context, _ *mcp.CallToolRequest, in docWriteInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.WriteDoc(in.Code, in.Kind, in.Content, in.ExpectedHash) })
}

// ticketAttach reads the file or decodes the data before call takes the lock, so a large image holds nobody up.
func (h *handlers) ticketAttach(_ context.Context, _ *mcp.CallToolRequest, in attachInput) (*mcp.CallToolResult, any, error) {
	name, data, err := h.image(in)
	if err != nil {
		return toolError(err), nil, nil
	}
	return h.call(func() (any, error) { return h.svc.Attach(in.Code, name, data) })
}

// image returns the name and the bytes of the image in holds.
func (h *handlers) image(in attachInput) (string, []byte, error) {
	// A token for a board must not read the files of the machine that serves it, so this comes before anything else.
	if in.File != "" && !h.localFiles {
		return "", nil, fail.New(fail.Validation, "ticket_attach cannot read a file on this address", "send its bytes in base64 as data, with a name")
	}
	// A client that may not send a file is not told about file.
	if !h.localFiles && in.Data == "" {
		return "", nil, fail.New(fail.Validation, "ticket_attach needs data", "data is the image's bytes in base64")
	}
	if (in.Data == "") == (in.File == "") {
		return "", nil, fail.New(fail.Validation, "ticket_attach needs either data or file", "data is the image's bytes in base64, and file is the path of an image file")
	}
	if in.File == "" {
		data, err := base64.StdEncoding.DecodeString(in.Data)
		if err != nil {
			return "", nil, fail.New(fail.Validation, "data is not valid base64", "encode the image's bytes in standard base64, without a data: prefix")
		}
		return in.Name, data, nil
	}
	data, err := domain.ReadImage(in.File)
	if in.Name != "" {
		return in.Name, data, err
	}
	return filepath.Base(in.File), data, err
}

func (h *handlers) sprintAdd(_ context.Context, _ *mcp.CallToolRequest, in sprintAddInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.AddToSprint(in.Sprint, in.Codes) })
}

func (h *handlers) sprintRemove(_ context.Context, _ *mcp.CallToolRequest, in codesInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.RemoveFromSprint(in.Codes) })
}

func (h *handlers) wikiList(_ context.Context, _ *mcp.CallToolRequest, _ none) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.WikiPages() })
}

func (h *handlers) wikiGet(_ context.Context, _ *mcp.CallToolRequest, in pageInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.WikiPage(in.Page) })
}

func (h *handlers) wikiBacklinks(_ context.Context, _ *mcp.CallToolRequest, in pageInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.Backlinks(in.Page) })
}

func (h *handlers) wikiResolve(_ context.Context, _ *mcp.CallToolRequest, in resolveInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.ResolveWikiLink(in.Name, in.From) })
}

func (h *handlers) wikiWrite(_ context.Context, _ *mcp.CallToolRequest, in wikiWriteInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.WritePage(in.Page, in.Content, in.ExpectedHash) })
}

func (h *handlers) wikiRename(_ context.Context, _ *mcp.CallToolRequest, in wikiRenameInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.RenamePage(in.From, in.To) })
}

func (h *handlers) sprintList(_ context.Context, _ *mcp.CallToolRequest, _ none) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.Sprints() })
}

func (h *handlers) sprintGet(_ context.Context, _ *mcp.CallToolRequest, in sprintInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.Sprint(in.Sprint) })
}

func (h *handlers) sprintNew(_ context.Context, _ *mcp.CallToolRequest, in sprintNewInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		return h.svc.NewSprint(domain.SprintInput{Name: in.Name, Goal: in.Goal, Start: in.Start, End: in.End})
	})
}

// sprintEdit refuses a blank hash, which the CLI allows, so an agent always changes the sprint it read.
func (h *handlers) sprintEdit(_ context.Context, _ *mcp.CallToolRequest, in sprintEditInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) {
		if strings.TrimSpace(in.ExpectedHash) == "" {
			return nil, fail.New(fail.Validation, "sprint_edit needs expected_hash", "call sprint_get "+in.Sprint+" and send the hash it returns")
		}
		return h.svc.EditSprint(in.Sprint, domain.SprintEdit{Name: in.Name, Goal: in.Goal, Start: in.Start, End: in.End, ExpectedHash: in.ExpectedHash})
	})
}

func (h *handlers) sprintStart(_ context.Context, _ *mcp.CallToolRequest, in sprintInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.StartSprint(in.Sprint) })
}

func (h *handlers) sprintComplete(_ context.Context, _ *mcp.CallToolRequest, in sprintInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.CompleteSprint(in.Sprint) })
}

func (h *handlers) settingsUpdate(_ context.Context, _ *mcp.CallToolRequest, in settingsInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.SetSettings(domain.SettingsEdit{Sprints: in.Sprints}) })
}
