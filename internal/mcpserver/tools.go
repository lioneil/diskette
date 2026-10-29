package mcpserver

import (
	"context"
	"strings"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/lioneil/diskette/internal/index"
)

// none is the input of a tool that takes no arguments.
type none struct{}

type searchInput struct {
	Query string `json:"query,omitempty" jsonschema:"the list query language: key=value terms for status, type, priority, assignee, label and sprint, and free text; assignee=me is you and sprint=current the active sprint"`
	All   bool   `json:"all,omitempty" jsonschema:"also search hidden columns such as archived"`
}

type codeInput struct {
	Code string `json:"code" jsonschema:"the ticket's code, such as ABC-0001"`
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

func (h *handlers) ticketGet(_ context.Context, _ *mcp.CallToolRequest, in codeInput) (*mcp.CallToolResult, any, error) {
	return h.call(func() (any, error) { return h.svc.Show(in.Code) })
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
