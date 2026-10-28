// Package api holds the JSON shapes the CLI, the MCP server and the HTTP API all return.
package api

// Ticket is one ticket. Path is relative to the project folder, with / separators.
type Ticket struct {
	Code     string   `json:"code"`
	Column   string   `json:"column"`
	Title    string   `json:"title"`
	Type     string   `json:"type"`
	Priority string   `json:"priority"`
	Assignee string   `json:"assignee,omitempty"`
	Reporter string   `json:"reporter,omitempty"`
	Labels   []string `json:"labels"`
	Points   *int     `json:"points,omitempty"`
	Due      string   `json:"due,omitempty"`
	Parent   string   `json:"parent,omitempty"`
	Order    *int     `json:"order,omitempty"`
	Created  string   `json:"created,omitempty"`
	Updated  string   `json:"updated,omitempty"`
	Resolved string   `json:"resolved,omitempty"`
	Path     string   `json:"path"`
	Hash     string   `json:"hash"`
	Body     string   `json:"body,omitempty"`
}

type Error struct {
	Code    string `json:"code"`
	Message string `json:"message"`
	Hint    string `json:"hint,omitempty"`
}

type ErrorEnvelope struct {
	Error Error `json:"error"`
}

// Member is a person or agent on the team. Kind is "agent" for an agent and empty for a person.
type Member struct {
	Handle string `json:"handle"`
	Name   string `json:"name"`
	Email  string `json:"email,omitempty"`
	Kind   string `json:"kind,omitempty"`
}

// Me is the member this clone acts as. Source is "set" when local.yml names it and "git" when git's email matched.
type Me struct {
	Member
	Source string `json:"source"`
}
