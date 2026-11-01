---
title: Plan, edit, start and complete sprints through the API and MCP
type: feature
priority: Medium
reporter: lioneil
points: 5
parent: DEV-0017
sprint: SPRINT-0002
created: 2026-11-01T15:07:49+08:00
updated: 2026-11-01T15:11:56+08:00
links: {blocks: [DEV-0052, DEV-0053]}
---

Add `/api/v1` routes and MCP tools that plan a sprint, change its name, dates and goal, start it and complete it, doing what `diskette sprint new`, `start` and `complete` do today, and add `diskette sprint edit` so the CLI can make every change the API can. The Sprints page (DEV-0052) and the Backlog page (DEV-0053) are built on these routes.

### Need / Pain / Gain

Sprints change only from the CLI. The server has one sprint route, `GET /api/v1/sprints` (`internal/httpserver/server.go`), and the MCP server reads the active sprint (`sprint_current`) and moves tickets in and out (`sprint_add`, `sprint_remove`) but cannot plan, start or complete one (`internal/mcpserver/server.go`). Nothing edits a sprint's name, dates or goal after `sprint new`: `internal/cli/sprint.go` has no `edit` command, so a typo in a goal means editing the sprint file by hand. The sprint JSON (`api.Sprint` in `internal/api/api.go`) carries no hash, so a client cannot tell whether the file changed since it read it.

### Business Value

The board and agents can run a sprint from planning to close, which the Sprints page, the Backlog page and an agent planning the next sprint all need. Every route calls the same `domain.Service` methods as the CLI (`NewSprint`, `StartSprint`, `CompleteSprint` in `internal/domain/sprints.go`), so the sprint files come out the same whoever made the change.

### User Story

As someone planning work from the board or through an agent, I want to plan, edit, start and complete sprints through the API and MCP, so that no sprint change needs a terminal.

### Acceptance Criteria

1. [ ] **Given** a request allowed to write, **when** it sends `POST /api/v1/sprints` with `name` and optional `goal`, `start` and `end`, **then** a planned sprint is written as `diskette sprint new` writes it and the answer is 201 with the sprint JSON. A blank name, a malformed date or an end before the start answers 422 with the CLI's message.
2. [ ] `GET /api/v1/sprints/{code}` answers what `diskette sprint show --json` prints, with the body and the tickets, and `current` names the active sprint. An unknown code answers 404 with the CLI's hint.
3. [ ] Every sprint in the list, show and write answers carries `hash`, the sprint file's hash.
4. [ ] **Given** a sprint, **when** a request sends `PATCH /api/v1/sprints/{code}` with any of `name`, `goal`, `start`, `end` and the `expected_hash` it read, **then** only those fields change and the answer is the updated sprint. Without `expected_hash` the answer is 428, as a ticket edit's is; with a stale hash it is 409 carrying the sprint file's current hash and text.
5. [ ] Changing the goal rewrites only the text under `## Goal`, keeping `## Retro` and every scope list. Renaming a sprint keeps its file name, as retitling a ticket keeps its folder name.
6. [ ] `diskette sprint edit SPRINT [--name] [--goal] [--start] [--end] [--expected-hash]` makes the same change from the CLI and prints the code and path, as `sprint new` does.
7. [ ] `POST /api/v1/sprints/{code}/start` starts a planned sprint as `diskette sprint start` does, filling an unset start and end and recording the committed tickets. Starting while another sprint is active, or starting a sprint that is not planned, answers 422 with the CLI's message and hint.
8. [ ] `POST /api/v1/sprints/{code}/complete` closes the active sprint as `diskette sprint complete` does and answers with its `completed` and `moved` lists, each moved entry naming its target sprint in `to` (empty for the backlog).
9. [ ] The MCP server gains `sprint_list`, `sprint_get`, `sprint_new`, `sprint_edit`, `sprint_start` and `sprint_complete`, returning the same JSON. `sprint_edit` refuses a blank `expected_hash`, as `ticket_update` does.
10. [ ] **Given** a request from another device and a server started without `--allow-writes`, **then** every new write route answers 403 with the existing message, and both GET routes still answer.
11. [ ] **Given** an open board, **when** any of these writes succeeds, **then** the board receives the sprint's live event before the write is answered, and start and complete also announce each ticket whose sprint field changed.

### Feature checklist

#### Settings entry

N/A: the routes and tools add no preference. The two-week default length stays fixed in `StartSprint`.

#### Keyboard shortcut

N/A: server and CLI only. The Sprints page (DEV-0052) adds the keys.

#### Context menu entry

N/A: no UI.

#### Keyboard navigation

N/A: no UI.

#### Accessibility

N/A: no UI. Error messages stay the CLI's plain sentences, which the pages show in toasts that the live region reads.

#### Components and styling

N/A: server and CLI only, so there is no mockup.

#### Responsive layout

N/A: no UI.

#### Read-only board

The new write routes pass through the guard in `Server.ServeHTTP` (`writing(r) && !s.canWrite(r)`), like the ticket routes: a viewer on another device of a board served without `--allow-writes` gets 403 "only the machine serving this board can change its tickets" with the `--allow-writes` hint. `GET /api/v1/sprints` and `GET /api/v1/sprints/{code}` answer every allowed host. The pages read `can_write` from `/api/v1/meta` to hide their controls; the server's refusal is what enforces it.

#### Empty, loading and error states

With no sprints, `GET /api/v1/sprints` answers `[]`, since a missing sprints folder is no error (`sprints()` in `internal/domain/sprints.go`). Errors use the CLI's error envelope with the status `status()` gives each kind: 404 for an unknown sprint, 422 for validation ("SPRINT-0002 is not active", hint "only the active sprint can be completed"), 409 for a stale hash with the current hash and text, 428 for a missing hash and 503 while the lock is busy. The pages choose the toast wording.

#### Live updates

The writes run through `Server.write` (`internal/httpserver/writes.go`), whose second refresh fingerprints the sprints folder (`sprintFiles` and `announceSprints` in `internal/httpserver/events.go`) and publishes a sprint event, its code with an empty hash, before the answer is written. `useLiveUpdates` already reloads the sprint list on every event. On a conflict `Server.write` reads only a ticket file (`ticketFile`), so the sprint routes need it to read the sprint file for the 409's hash and text.

#### CLI, MCP and API parity

- Plan: `diskette sprint new`, `sprint_new`, `POST /api/v1/sprints`.
- Edit: `diskette sprint edit` (new), `sprint_edit`, `PATCH /api/v1/sprints/{code}`.
- Start: `diskette sprint start`, `sprint_start`, `POST /api/v1/sprints/{code}/start`.
- Complete: `diskette sprint complete`, `sprint_complete`, `POST /api/v1/sprints/{code}/complete`.
- Read: `diskette sprint list` and `sprint show`, `sprint_list` and `sprint_get`, `GET /api/v1/sprints` and `GET /api/v1/sprints/{code}`.
- Membership already has `diskette sprint add` and `remove` and `sprint_add` and `sprint_remove`; the API changes it through the `sprint` field of `PATCH /api/v1/tickets/{code}`.

#### Documentation

`diskette sprint edit --help` is new, and the `sprint` command's usage line (`sprint new|start|add|remove|complete|list|show`) gains `edit`. The MCP server's `instructions` in `internal/mcpserver/server.go` say that `sprint_edit` needs the hash `sprint_get` returns. No README or wiki page lists the API routes (the README covers building), so none changes.

### Out of Scope

- Sprint routes for adding and removing tickets (`POST /api/v1/sprints/{code}/tickets`); the ticket PATCH already sets `sprint`.
- Deleting or reopening a sprint.
- A configurable default sprint length.
- Editing a sprint's scope lists (`committed`, `added`, `removed`, `completed`, `moved`), which only the domain writes.

### Additional Information

- Parent: DEV-0017. Blocks DEV-0052 (Sprints page) and DEV-0053 (Backlog page).
- Related: DEV-0010 (sprints in the CLI), DEV-0003 (MCP with hash-checked writes), DEV-0004 (the JSON API and live updates).
- Open question: which fields may change on an active or a closed sprint? Proposed: name and goal on any sprint; start and end on a planned sprint, and only the end on an active one, because the burndown (DEV-0055) counts from the start.
- Open question: should the API get sprint add and remove routes after all, so the Backlog page can move several selected tickets in one request? Multi-select is out of scope for DEV-0053, so this ticket leaves them out.
- Estimate: 5 holds because the routes and tools are thin over the domain; `EditSprint` with the goal rewrite and the hash is the only new domain logic.
