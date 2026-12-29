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
	Sprint   string   `json:"sprint,omitempty"`
	Rank     *int     `json:"rank,omitempty"`
	Created  string   `json:"created,omitempty"`
	Updated  string   `json:"updated,omitempty"`
	Resolved string   `json:"resolved,omitempty"`
	Path     string   `json:"path"`
	Hash     string   `json:"hash"`
	Body     string   `json:"body,omitempty"`

	// CommentCount and DocCount are the lengths of the comments and docs a show of the ticket lists. Listings and
	// show fill them; the index does not.
	CommentCount int `json:"comment_count,omitempty"`
	DocCount     int `json:"doc_count,omitempty"`

	// Cover is the source of the first image in the body, as written there, relative to the ticket file unless it is
	// a URL. Listings and show fill it; the index does not.
	Cover string `json:"cover,omitempty"`

	// Warning says that a new code was not reserved on the git remote. Only the call that filed or renumbered the
	// ticket sets it; the index never does.
	Warning string `json:"warning,omitempty"`
}

// Error is an error a user can act on. Hash and Content are set on a conflict over a ticket's or a sprint's file in the
// HTTP API: the file's current hash and text.
type Error struct {
	Code    string `json:"code"`
	Message string `json:"message"`
	Hint    string `json:"hint,omitempty"`
	Hash    string `json:"hash,omitempty"`
	Content string `json:"content,omitempty"`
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

// Me is the member this clone acts as. Source is "set" when local.yml names it, "team" when a member's email or name
// matches git's, "git" when the handle is made from git's user.email or user.name, "machine" when it is made from the
// operating system login, and "as" when the process was given the handle to act as, as diskette mcp --as is.
type Me struct {
	Member
	Source string `json:"source"`
}

// Link is one link of a ticket: its own kinds blocks, relates and duplicates, or the inverses blocked-by,
// relates and duplicated-by for a link another ticket holds. Title is empty when the other ticket does not exist.
type Link struct {
	Kind  string `json:"kind"`
	Code  string `json:"code"`
	Title string `json:"title,omitempty"`
}

// Comment is one comment file. ID is the file name after "comment-", without ".md".
type Comment struct {
	ID      string `json:"id"`
	Author  string `json:"author"`
	Created string `json:"created"`
	Path    string `json:"path"`
	Body    string `json:"body"`
	Edited  string `json:"edited,omitempty"` // when the text was last changed, empty until then
	Hash    string `json:"hash"`             // of the comment file's bytes, which an edit sends back
}

// Image is an image file in a ticket's folder. Path is relative to the project folder. Markdown links the file from
// the ticket file, and CommentMarkdown from a comment, which is one folder further down.
type Image struct {
	Name            string `json:"name"`
	Path            string `json:"path"`
	Markdown        string `json:"markdown"`
	CommentMarkdown string `json:"comment_markdown"`
}

// DocFile is a document in a ticket's folder other than the ticket file, such as its spec or plan.
type DocFile struct {
	Kind string `json:"kind"`
	Path string `json:"path"`
}

// Detail is a ticket with its links in both directions, its documents and its comments.
type Detail struct {
	Ticket
	Links    []Link    `json:"links"`
	Docs     []DocFile `json:"docs"`
	Comments []Comment `json:"comments"`
	// History is filled only when it is asked for.
	History []HistoryEntry `json:"history,omitempty"`
}

// HistoryChange is one field a history entry changed: its old and new value, or for the body the names of the sections
// that changed, with an empty name for the text before the first heading.
type HistoryChange struct {
	Field    string   `json:"field"`
	From     any      `json:"from,omitempty"`
	To       any      `json:"to,omitempty"`
	Sections []string `json:"sections,omitempty"`
}

// HistoryEntry is one change of a ticket. By is empty when the author is unknown, and Via is empty for a change made
// outside Diskette.
type HistoryEntry struct {
	At       string          `json:"at"`
	By       string          `json:"by,omitempty"`
	Via      string          `json:"via,omitempty"`
	Action   string          `json:"action"`
	Document string          `json:"document,omitempty"`
	Changes  []HistoryChange `json:"changes"`
}

// Sprint is one sprint. DonePoints and ScopePoints are the done and total points: for a closed sprint from its
// completed and moved lists, otherwise from the tickets in it now. Body and Tickets are filled by show only. Hash is the
// hash of the sprint file, which an edit sends back as its expected hash.
type Sprint struct {
	Code        string        `json:"code"`
	Name        string        `json:"name"`
	State       string        `json:"state"`
	Start       string        `json:"start,omitempty"`
	End         string        `json:"end,omitempty"`
	Closed      string        `json:"closed,omitempty"`
	Goal        string        `json:"goal,omitempty"`
	Committed   []SprintEntry `json:"committed"`
	Added       []SprintEntry `json:"added"`
	Removed     []SprintEntry `json:"removed"`
	Completed   []SprintEntry `json:"completed"`
	Moved       []SprintEntry `json:"moved"`
	DonePoints  int           `json:"done_points"`
	ScopePoints int           `json:"scope_points"`
	Path        string        `json:"path"`
	Hash        string        `json:"hash"`
	Body        string        `json:"body,omitempty"`
	Tickets     []Ticket      `json:"tickets,omitempty"`
}

// SprintEntry is a ticket in one of a sprint's lists. At is set on added and removed entries, and To on a moved
// entry whose ticket went to another sprint.
type SprintEntry struct {
	Code   string `json:"code"`
	Points *int   `json:"points,omitempty"`
	At     string `json:"at,omitempty"`
	To     string `json:"to,omitempty"`
}

// Problem is one thing doctor or check found in the files. Code is empty for a problem that belongs to no ticket, such
// as a broken link. Paths are relative to the project folder, with / separators. Fixed is set on a repair doctor --fix
// made, whose Message says what it did.
type Problem struct {
	Kind    string   `json:"kind"`
	Code    string   `json:"code"`
	Paths   []string `json:"paths"`
	Message string   `json:"message"`
	Fixed   bool     `json:"fixed"`
}

// Column is one workflow column as the web board shows it.
type Column struct {
	Name     string `json:"name"`
	Resolved bool   `json:"resolved"`
	Hidden   bool   `json:"hidden"`
	Started  bool   `json:"started"`
}

// Meta describes the project to the web board. Dir is the project folder's absolute path, which the board
// joins to a ticket's path to copy it. Me is null when this clone has no handle. DocKinds are the kinds of the
// documents the project's tickets have, which the board offers when adding one. CanWrite reports whether the board
// asking may change tickets. Today is the server's date as YYYY-MM-DD, the day StartSprint fills an unset start with.
// Version is the release version `diskette --version` prints, `dev` in a build without one.
// NewerVersion is the latest release when it is known to be newer than Version, and empty otherwise.
type Meta struct {
	Name         string   `json:"name"`
	Key          string   `json:"key"`
	Keys         []string `json:"keys"`
	Dir          string   `json:"dir"`
	Columns      []Column `json:"columns"`
	Team         []Member `json:"team"`
	Me           *Me      `json:"me"`
	DocKinds     []string `json:"doc_kinds"`
	Sprints      bool     `json:"sprints"`
	CanWrite     bool     `json:"can_write"`
	Today        string   `json:"today"`
	Version      string   `json:"version"`
	NewerVersion string   `json:"newer_version"`
}

// Settings is the project settings a client can change.
type Settings struct {
	Sprints bool `json:"sprints"`
}

// Event is one live update of a ticket, a sprint file or a wiki page: Kind is added, updated, removed or moved, and
// Hash is empty for removed, for every sprint and for a page that cannot be read. A page event names its page path in
// Page and has an empty Code, and other events leave page out. To is the new path of a removed page that the server
// renamed.
type Event struct {
	Kind string `json:"kind"`
	Code string `json:"code"`
	Hash string `json:"hash"`
	Page string `json:"page,omitempty"`
	To   string `json:"to,omitempty"`
}

// DocContent is a ticket's document with its text and the hash of its bytes, which a write of it sends back.
type DocContent struct {
	Kind    string `json:"kind"`
	Path    string `json:"path"`
	Hash    string `json:"hash"`
	Content string `json:"content"`
}

// WikiPage is a page of the wiki without its text: its path under docs/wiki without .md, its title, the time its file
// last changed, and whether its name is one kept for the wiki's home page, sidebar or footer.
type WikiPage struct {
	Path     string `json:"path"`
	Title    string `json:"title"`
	Updated  string `json:"updated"`
	Reserved bool   `json:"reserved"`
}

// WikiContent is a wiki page with its text and the hash of its bytes. Links are its double-bracket links, and a page
// that was just written has none listed.
type WikiContent struct {
	WikiPage
	Hash    string     `json:"hash"`
	Content string     `json:"content"`
	Links   []WikiLink `json:"links,omitzero"`
}

// Backlink is a page or a ticket that links to a wiki page: its kind, page or ticket, its title, and the page's path or
// the ticket's code and type.
type Backlink struct {
	Kind       string `json:"kind"`
	Page       string `json:"page,omitempty"`
	Code       string `json:"code,omitempty"`
	TicketType string `json:"ticket_type,omitempty"`
	Title      string `json:"title"`
}

// WikiRename is the result of renaming the page From: the page at its new path, the number of links rewritten, the
// files they are in, the files that could not be rewritten and the double-bracket links that now open something else.
// The paths of files are relative to the project folder.
type WikiRename struct {
	From       string        `json:"from"`
	Page       WikiContent   `json:"page"`
	Links      int           `json:"links"`
	Updated    []string      `json:"updated"`
	Failed     []LinkFailure `json:"failed"`
	Retargeted []Retarget    `json:"retargeted"`
}

// LinkFailure is a file whose links could not be rewritten, and why.
type LinkFailure struct {
	Path  string `json:"path"`
	Error string `json:"error"`
}

// Retarget is a double-bracket link, as written, that now opens another page or a ticket: Opens is its page path or
// code.
type Retarget struct {
	Path  string `json:"path"`
	Link  string `json:"link"`
	Opens string `json:"opens"`
}

// WikiLink is what a double-bracket link opens. Target is its name with the #heading as written, Anchor that heading's
// slug and Label the words shown in the link's place. Page or Ticket is set when something was found.
type WikiLink struct {
	Target string `json:"target"`
	Label  string `json:"label,omitempty"`
	Page   string `json:"page,omitempty"`
	Ticket string `json:"ticket,omitempty"`
	Anchor string `json:"anchor,omitempty"`
	Found  bool   `json:"found"`
}

// Token is the bearer token that acts as Handle on diskette serve's MCP endpoint.
type Token struct {
	Handle string `json:"handle"`
	Token  string `json:"token"`
}
