package main

import (
	"context"
	"encoding/json"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

type searchInput struct {
	Status string `json:"status,omitempty" jsonschema:"Only return tickets in this column, for example todo."`
}

func newServer(root string) *mcp.Server {
	server := mcp.NewServer(&mcp.Implementation{Name: "Diskette", Version: "0.0.1"}, nil)

	mcp.AddTool(server, &mcp.Tool{
		Name:        "ticket_search",
		Description: "Lists the tickets under docs/dev in the current directory, optionally only those in one column.",
		Annotations: &mcp.ToolAnnotations{ReadOnlyHint: true},
	}, func(ctx context.Context, req *mcp.CallToolRequest, in searchInput) (*mcp.CallToolResult, any, error) {
		tickets, err := Scan(root)
		if err != nil {
			return nil, nil, err
		}
		matches := []Ticket{}
		for _, t := range tickets {
			if in.Status == "" || t.Status == in.Status {
				matches = append(matches, t)
			}
		}
		text, err := json.MarshalIndent(matches, "", "    ")
		if err != nil {
			return nil, nil, err
		}
		return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: string(text)}}}, nil, nil
	})

	return server
}
