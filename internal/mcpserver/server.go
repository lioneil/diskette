// Package mcpserver serves the domain services to AI agents as MCP tools and resources. A result is the JSON the CLI
// prints with --json, and an error is the CLI's error shape, marked as a tool error so the model can read it.
package mcpserver

import (
	"bytes"
	"context"
	"encoding/json"
	"strings"
	"sync"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
	"github.com/lioneil/diskette/internal/index"
)

const instructions = "Diskette keeps this project's tickets as Markdown files in the repository. Read a ticket with ticket_get before you change it and send the hash it returns as expected_hash; a conflict means the file changed since you read it, so read it again. Nothing here removes a ticket's file: archive a ticket by moving it to archived. You may edit and delete your own comments. Read a sprint with sprint_get and send the hash it returns as expected_hash to sprint_edit. The project's wiki pages are listed by wiki_list, read by wiki_get and written by wiki_write, which needs the hash wiki_get returns to replace a page. wiki_rename moves a page and rewrites the links to it; report the files it lists as failed or retargeted. Nothing here deletes a page. A page links with [[Name]] or [[ABC-0001]]; wiki_get lists a page's links and wiki_resolve resolves one name. wiki_backlinks lists what links to a page."

// New builds the MCP server for svc, which acts as the agent's handle. Every call holds mu, the lock that guards svc,
// so a server that shares svc with the web board shares its lock too. version is the diskette version the server
// reports to its client. localFiles lets ticket_attach read a file of this machine by its path, which only a client
// that already runs on this machine may ask for.
func New(svc *domain.Service, mu sync.Locker, version string, localFiles bool) *mcp.Server {
	text := instructions
	if me, err := svc.Me(); err == nil {
		text += " You act as " + me.Handle + ", and assignee=me in ticket_search means you."
	}
	s := mcp.NewServer(&mcp.Implementation{Name: "diskette", Version: version}, &mcp.ServerOptions{Instructions: text})
	h := &handlers{svc: svc, mu: mu, localFiles: localFiles}
	read := &mcp.ToolAnnotations{ReadOnlyHint: true}
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_search", Description: "List the tickets matching a query, without their bodies.", Annotations: read}, h.ticketSearch)
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_get", Description: "Read a ticket with its body, links, documents and comments, and the hash ticket_update needs. Ask for its history with history.", Annotations: read}, h.ticketGet)
	mcp.AddTool(s, &mcp.Tool{Name: "doc_get", Description: "Read one of a ticket's documents, such as its spec or plan, with the hash doc_write needs.", Annotations: read}, h.docGet)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_current", Description: "Read the active sprint with its goal, points and tickets.", Annotations: read}, h.sprintCurrent)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_list", Description: "List the sprints with their state, dates and points.", Annotations: read}, h.sprintList)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_get", Description: "Read a sprint, or current for the active one, with its goal, points, tickets and the hash sprint_edit needs.", Annotations: read}, h.sprintGet)
	mcp.AddTool(s, &mcp.Tool{Name: "team_list", Description: "List the people and agents on the team, whose handles assignees and @mentions take.", Annotations: read}, h.teamList)
	mcp.AddTool(s, &mcp.Tool{Name: "wiki_list", Description: "List the project's wiki pages with their titles, without their text.", Annotations: read}, h.wikiList)
	mcp.AddTool(s, &mcp.Tool{Name: "wiki_get", Description: "Read a wiki page with its text and the hash of its bytes, which wiki_write needs.", Annotations: read}, h.wikiGet)
	mcp.AddTool(s, &mcp.Tool{Name: "wiki_resolve", Description: "Show what a double-bracket link such as [[Components]] or [[ABC-0001]] opens.", Annotations: read}, h.wikiResolve)
	mcp.AddTool(s, &mcp.Tool{Name: "wiki_backlinks", Description: "List the pages and tickets that link to a wiki page.", Annotations: read}, h.wikiBacklinks)
	mcp.AddTool(s, &mcp.Tool{Name: "wiki_write", Description: "Write a wiki page. Replacing one needs the hash wiki_get returned; a new one needs none."}, h.wikiWrite)
	mcp.AddTool(s, &mcp.Tool{Name: "wiki_rename", Description: "Rename or move a wiki page and rewrite the links to it."}, h.wikiRename)
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_create", Description: "Create a ticket under the default key, or the one key names, in the first column, or the one column names, with you as its reporter."}, h.ticketCreate)
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_update", Description: "Change a ticket's fields or body; a field left out is kept. Send the hash ticket_get returned as expected_hash. Send position to place the ticket at a 0-based place in its sprint, or in the backlog when it has none."}, h.ticketUpdate)
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_move", Description: "Move a ticket to a column, optionally to a 0-based place among the column's tickets. Moving it to archived is how a ticket is deleted."}, h.ticketMove)
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_comment", Description: "Add a comment by you to a ticket. Each @handle it mentions must be on the team."}, h.ticketComment)
	mcp.AddTool(s, &mcp.Tool{Name: "comment_edit", Description: "Replace the text of a comment you wrote. Send the hash ticket_get returned for the comment as expected_hash."}, h.commentEdit)
	mcp.AddTool(s, &mcp.Tool{Name: "comment_delete", Description: "Remove a comment you wrote."}, h.commentDelete)
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_link", Description: "Record that a ticket blocks, relates to or duplicates another, or remove that link, and return the ticket's links."}, h.ticketLink)
	mcp.AddTool(s, &mcp.Tool{Name: "doc_write", Description: "Write one of a ticket's documents, such as its spec or plan. Replacing one needs the hash doc_get returned; a new one needs none."}, h.docWrite)
	mcp.AddTool(s, &mcp.Tool{Name: "ticket_attach", Description: "Add an image to a ticket's folder. Send its bytes in base64 as data with a name, or, when this server runs over stdio, its path as file. Put the markdown it returns in a ticket and the comment_markdown in a comment. The words between the brackets describe the image, which the board shows under it, and a new image has none."}, h.ticketAttach)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_add", Description: "Put tickets in a sprint. An epic cannot join a sprint: put its tickets in it instead."}, h.sprintAdd)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_remove", Description: "Take tickets out of their sprint."}, h.sprintRemove)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_new", Description: "Plan a sprint, numbered after the highest one."}, h.sprintNew)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_edit", Description: "Change a sprint's name, goal, start or end; a field left out is kept. Name and goal change in any state, and start and end while the sprint is planned or active; an active sprint's start stays on or before today. Send the hash sprint_get returned as expected_hash."}, h.sprintEdit)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_start", Description: "Start a planned sprint and record the tickets it commits to."}, h.sprintStart)
	mcp.AddTool(s, &mcp.Tool{Name: "sprint_complete", Description: "Close the active sprint and move its open tickets to the next planned sprint, or to the backlog when none is planned."}, h.sprintComplete)
	mcp.AddTool(s, &mcp.Tool{Name: "settings_update", Description: "Turn sprints on or off for the whole project, saved in .diskette/config.yml; a field left out is kept. Returns the project's settings."}, h.settingsUpdate)
	s.AddResource(&mcp.Resource{URI: "diskette://board", Name: "board", Description: "Every ticket in the visible columns, without bodies.", MIMEType: "application/json"}, h.board)
	s.AddResourceTemplate(&mcp.ResourceTemplate{URITemplate: "diskette://ticket/{code}", Name: "ticket", Description: "A ticket with its body, links, documents and comments.", MIMEType: "application/json"}, h.ticket)
	return s
}

type handlers struct {
	svc        *domain.Service
	mu         sync.Locker
	localFiles bool
}

// call runs fn holding the lock, after refreshing the index so a change made in an editor or by the CLI is seen. The
// value fn returns is the tool's result, and its error is reported to the agent in the CLI's error shape.
func (h *handlers) call(fn func() (any, error)) (*mcp.CallToolResult, any, error) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if _, err := h.svc.Refresh(); err != nil {
		return toolError(err), nil, nil
	}
	v, err := fn()
	if err != nil {
		return toolError(err), nil, nil
	}
	return nil, v, nil
}

// toolError is err as the CLI's error shape, in both the structured and the text content, with isError set.
func toolError(err error) *mcp.CallToolResult {
	f := fail.As(err)
	e := api.ErrorEnvelope{Error: api.Error{Code: string(f.Kind), Message: f.Message, Hint: f.Hint}}
	data, _ := json.Marshal(e)
	return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: string(data)}}, StructuredContent: e, IsError: true}
}

func (h *handlers) board(_ context.Context, req *mcp.ReadResourceRequest) (*mcp.ReadResourceResult, error) {
	return h.resource(req.Params.URI, func() (any, error) { return h.svc.Tickets(index.Query{}) })
}

func (h *handlers) ticket(_ context.Context, req *mcp.ReadResourceRequest) (*mcp.ReadResourceResult, error) {
	code := strings.TrimPrefix(req.Params.URI, "diskette://ticket/")
	return h.resource(req.Params.URI, func() (any, error) { return h.svc.Show(code) })
}

// resource reads uri as the JSON of fn's value, written as the CLI writes it, holding the lock after a refresh. A
// missing ticket is the protocol's resource-not-found error.
func (h *handlers) resource(uri string, fn func() (any, error)) (*mcp.ReadResourceResult, error) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if _, err := h.svc.Refresh(); err != nil {
		return nil, err
	}
	v, err := fn()
	if err != nil {
		if fail.As(err).Kind == fail.NotFound {
			return nil, mcp.ResourceNotFoundError(uri)
		}
		return nil, err
	}
	var buf bytes.Buffer
	enc := json.NewEncoder(&buf)
	enc.SetEscapeHTML(false)
	if err := enc.Encode(v); err != nil {
		return nil, err
	}
	return &mcp.ReadResourceResult{Contents: []*mcp.ResourceContents{{URI: uri, MIMEType: "application/json", Text: buf.String()}}}, nil
}
