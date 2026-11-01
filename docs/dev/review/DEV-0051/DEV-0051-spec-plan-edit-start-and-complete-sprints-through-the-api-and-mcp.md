# Plan, edit, start and complete sprints through the API and MCP

**Code:** DEV-0051 · **Date:** 2026-11-02 · **Ticket:** [DEV-0051-ticket-plan-edit-start-and-complete-sprints-through-the-api-and-mcp.md](DEV-0051-ticket-plan-edit-start-and-complete-sprints-through-the-api-and-mcp.md)

## Summary

Sprints gain the write side of the JSON API and the MCP server, and the CLI gains `diskette sprint edit`. Every route and tool calls the `domain.Service` method the CLI calls (`NewSprint`, `StartSprint`, `CompleteSprint`, and a new `EditSprint`), so a sprint file comes out the same whoever made the change. Every sprint answer gains `hash`, the hash of the sprint file, so an edit can refuse to overwrite a file that changed since it was read, as a ticket edit does. The Sprints page (DEV-0052) and the Backlog page (DEV-0053) are built on these routes.

## Decisions

From the ticket, decided with the user on 2026-11-02:

- Name and goal may change on a sprint in any state. Start and end may change on a planned sprint. Only the end may change on an active sprint, because the burndown (DEV-0055) counts from the start. Neither date may change on a closed sprint. Any other change answers 422 with a hint.
- No route adds or removes tickets: `PATCH /api/v1/tickets/{code}` already sets the `sprint` field.
- The scope lists (`committed`, `added`, `removed`, `completed`, `moved`) have no edit path. Only the domain writes them.

Choices this spec makes where the code leaves room:

- `EditSprint` is in `internal/domain/sprints.go` next to `NewSprint`, takes the same lock (`mutate`) and reads the file through `Service.sprint`, so `current` names the active sprint in every route, tool and command that takes a sprint.
- The hash is `Doc.Hash` of the sprint file as read, the value `store.HashBytes` gives for the file's bytes. It goes into `store.Sprint.API`, so list, show and every write answer include it without further code.
- A field sent with the value it already has is no change. A client that sends the whole form back is accepted on a closed or active sprint as long as the locked fields hold their current values. A request that changes nothing writes nothing and answers the sprint as it is.
- An empty `goal`, `start` or `end` clears the field on a sprint that may change it. An empty `name` is refused with the message `sprint new` uses. An empty `end` on an active sprint is refused, since starting a sprint always sets one.
- The goal rewrite is `store.Sprint.SetGoal`, next to `Goal()`. It replaces the text under `## Goal` up to the next `## ` heading, and leaves the heading line, `## Retro` and every other line of the body as they were. A body with no Goal heading gets one ahead of its other text.
- Renaming changes the `name` field only. The file name keeps the slug it was created with, as retitling a ticket keeps its folder name.
- Routes accept `current` wherever they take a sprint code. A conflict answer reads the sprint file by the same reference.
- The HTTP 428 answer is the one ticket edits use, with the same message and hint. A new `needHash` helper in `internal/httpserver/writes.go` serves both routes.
- `start` and `complete` take no request body.
- The sprint's live event needs no new code: `Server.write` already refreshes after a write, and the refresh announces the changed sprint file and every ticket file that changed. The tests prove it.
- `Server.write` reads a ticket file for a conflict. It gains a second lookup for a sprint file when no ticket has the code, through a new `Service.SprintFile`.

## Design

### Edit rules per sprint state

`EditSprint(ref, edit)` runs under the project lock and checks in this order:

1. The sprint exists (404 with the CLI's hint otherwise).
2. `expected_hash`, when given, equals the file's current hash (409 otherwise).
3. A given `name` is not blank, a given `start` or `end` is a `YYYY-MM-DD` date or empty, and when either date is given and both end up set, the end is not before the start (422).
4. The state rules below.

| Field | planned | active | closed |
|---|---|---|---|
| `name` | changes | changes | changes |
| `goal` | changes | changes | changes |
| `start` | changes, empty clears | refused unless it equals the current start | refused unless it equals the current start |
| `end` | changes, empty clears | changes, empty refused | refused unless it equals the current end |

A sprint whose `state` is none of the three is treated as planned.

### Errors

Every error uses the CLI's envelope (`{"error":{"code","message","hint"}}`) and the status `status()` in `internal/httpserver/server.go` gives its kind.

| Situation | Kind | Status | Message | Hint |
|---|---|---|---|---|
| blank name | validation | 422 | `a sprint needs a name` | none |
| malformed date | validation | 422 | `start "soon" is not a YYYY-MM-DD date` | none |
| end before start | validation | 422 | `end 2026-11-01 is before start 2026-11-16` | none |
| unknown sprint | not_found | 404 | `no sprint SPRINT-0099` | `did you mean SPRINT-0001?` or `run diskette sprint list` |
| `current` with no active sprint | validation | 422 | `no active sprint` | `run diskette sprint start SPRINT` |
| start a sprint that is not planned | validation | 422 | `SPRINT-0001 is active` | `only a planned sprint can start` |
| start while another sprint is active | validation | 422 | `SPRINT-0001 is active` | `run diskette sprint complete SPRINT-0001` |
| complete a sprint that is not active | validation | 422 | `SPRINT-0002 is not active` | `only the active sprint can be completed` |
| change start on an active sprint | validation | 422 | `SPRINT-0001 is active` | `only its end can change once it has started` |
| clear the end of an active sprint | validation | 422 | `an active sprint needs an end date` | none |
| change a date on a closed sprint | validation | 422 | `SPRINT-0001 is closed` | `a closed sprint keeps its dates` |
| stale `expected_hash` | conflict | 409 | `SPRINT-0001 changed since it was read` | `its current hash is <hash>` |
| `PATCH` without `expected_hash` | validation | 428 | `an edit needs expected_hash` | `send the hash the edit started from` |
| lock busy | lock_busy | 503 | the existing message | the existing hint |
| unknown JSON field, bad JSON, body over 1 MiB | validation | 400 | the existing messages | none |
| write from another device without `--allow-writes` | forbidden | 403 | `only the machine serving this board can change its tickets` | `restart diskette serve with --allow-writes` |

The 409 answer on `PATCH /api/v1/sprints/{code}` also holds `hash` and `content`, the sprint file's current hash and text, as the ticket conflict does.

### Routes

| Route | Calls | Success | Body |
|---|---|---|---|
| `GET /api/v1/sprints` | `Sprints()` | 200, a JSON list | none |
| `GET /api/v1/sprints/{code}` | `Sprint(code)` | 200, the sprint with `body` and `tickets` | none |
| `POST /api/v1/sprints` | `NewSprint` | 201, the sprint | `name`, optional `goal`, `start`, `end` |
| `PATCH /api/v1/sprints/{code}` | `EditSprint` | 200, the sprint | any of `name`, `goal`, `start`, `end`, and `expected_hash` |
| `POST /api/v1/sprints/{code}/start` | `StartSprint` | 200, the sprint | none |
| `POST /api/v1/sprints/{code}/complete` | `CompleteSprint` | 200, the sprint | none |

The four write routes pass through the guard in `Server.ServeHTTP` (`writing(r) && !s.canWrite(r)`) like the ticket routes. The two GET routes answer every allowed host.

### JSON shapes

The sprint is `api.Sprint` with one new field, `hash`, after `path`:

```json
{
  "code": "SPRINT-0001",
  "name": "Checkout polish",
  "state": "planned",
  "start": "2026-11-02",
  "end": "2026-11-13",
  "goal": "Ship checkout.",
  "committed": [], "added": [], "removed": [], "completed": [], "moved": [],
  "done_points": 0,
  "scope_points": 0,
  "path": "docs/dev/sprints/SPRINT-0001-checkout-polish.md",
  "hash": "3f2a...e9"
}
```

`GET /api/v1/sprints/{code}` adds `body` and `tickets`, as `diskette sprint show --json` prints them. A closed sprint also has `closed`. `start`, `end`, `closed`, `goal`, `body` and `tickets` are left out when empty.

`POST /api/v1/sprints` body: `{"name":"Checkout polish","goal":"Ship checkout.","start":"2026-11-02","end":"2026-11-13"}`; only `name` is required.

`PATCH /api/v1/sprints/{code}` body: `{"name":"Checkout and cart","goal":"Ship both.","end":"2026-11-16","expected_hash":"3f2a...e9"}`. A field left out is kept.

`POST .../complete` answers the closed sprint. Its `completed` list holds the resolved tickets, and its `moved` list holds the others, each entry with `code`, `points` and, when the ticket went to another sprint, `to`. An entry for a ticket that went to the backlog has no `to`, as `diskette sprint complete --json` prints it.

### The goal rewrite

`SetGoal(goal)` trims the goal. The new section is the line `## Goal`, then, for a non-empty goal, a blank line, the goal and a newline. It replaces everything from the `## Goal` line up to the newline that starts the next `## ` heading, or to the end of the body when none follows. A body `\n## Goal\n\nShip it.\n\n## Retro\n\nWent well.\n` with the goal `Ship it twice.` becomes `\n## Goal\n\nShip it twice.\n\n## Retro\n\nWent well.\n`, and with an empty goal becomes `\n## Goal\n\n## Retro\n\nWent well.\n`, the shape `sprint new` writes for a sprint with no goal.

### CLI

`diskette sprint edit SPRINT [--name TEXT] [--goal TEXT] [--start YYYY-MM-DD] [--end YYYY-MM-DD] [--expected-hash HASH]` changes the fields whose flag was given, using `Flags().Changed` as `diskette edit` does. It prints `<code>\t<path>` as `sprint new` does, or the sprint JSON with `--json`. `--expected-hash` may be left out, as on `diskette edit`. The `sprint` command's usage line becomes `sprint new|edit|start|add|remove|complete|list|show`.

### MCP

Six tools join the thirteen already there. Each returns the JSON the matching CLI command prints with `--json`, and an error in the CLI's envelope marked as a tool error.

| Tool | Input | Calls | Read only |
|---|---|---|---|
| `sprint_list` | none | `Sprints()` | yes |
| `sprint_get` | `sprint` | `Sprint(sprint)` | yes |
| `sprint_new` | `name`, optional `goal`, `start`, `end` | `NewSprint` | no |
| `sprint_edit` | `sprint`, `expected_hash`, optional `name`, `goal`, `start`, `end` | `EditSprint` | no |
| `sprint_start` | `sprint` | `StartSprint` | no |
| `sprint_complete` | `sprint` | `CompleteSprint` | no |

`sprint_edit` refuses a blank or missing `expected_hash` with a validation error (`sprint_edit needs expected_hash`, hint `call sprint_get SPRINT-0001 and send the hash it returns`), as `ticket_update` does. `sprint_current` stays. The server's `instructions` text gains a sentence saying `sprint_edit` needs the hash `sprint_get` returns.

### Live updates

A write route calls `Server.write`, whose second `refresh` fingerprints the sprint files (`sprintFiles`) and publishes `{"kind":"updated","code":"SPRINT-0001","hash":""}` (or `added`) to every open stream before the answer is written. `complete` moves each unresolved ticket by rewriting its file, and `start` rewrites no ticket, so a completion announces each moved ticket as `updated` with its new hash, and a start announces only the sprint.

## Acceptance Criteria

1. Given a request allowed to write, when it sends `POST /api/v1/sprints` with `name` and optional `goal`, `start` and `end`, then a planned sprint is written as `diskette sprint new` writes it and the answer is 201 with the sprint JSON. A blank name, a malformed date or an end before the start answers 422 with the CLI's message.
2. `GET /api/v1/sprints/{code}` answers what `diskette sprint show --json` prints, with the body and the tickets, and `current` names the active sprint. An unknown code answers 404 with the CLI's hint.
3. Every sprint in the list, show and write answers includes `hash`, the sprint file's hash.
4. Given a sprint, when a request sends `PATCH /api/v1/sprints/{code}` with any of `name`, `goal`, `start`, `end` and the `expected_hash` it read, then only those fields change and the answer is the updated sprint. Without `expected_hash` the answer is 428, as a ticket edit's is; with a stale hash it is 409 with the sprint file's current hash and text.
5. Changing the goal rewrites only the text under `## Goal`, keeping `## Retro` and every scope list. Renaming a sprint keeps its file name, as retitling a ticket keeps its folder name.
6. `diskette sprint edit SPRINT [--name] [--goal] [--start] [--end] [--expected-hash]` makes the same change from the CLI and prints the code and path, as `sprint new` does.
7. `POST /api/v1/sprints/{code}/start` starts a planned sprint as `diskette sprint start` does, filling an unset start and end and recording the committed tickets. Starting while another sprint is active, or starting a sprint that is not planned, answers 422 with the CLI's message and hint.
8. `POST /api/v1/sprints/{code}/complete` closes the active sprint as `diskette sprint complete` does and answers with its `completed` and `moved` lists, each moved entry naming its target sprint in `to` (empty for the backlog).
9. The MCP server gains `sprint_list`, `sprint_get`, `sprint_new`, `sprint_edit`, `sprint_start` and `sprint_complete`, returning the same JSON. `sprint_edit` refuses a blank `expected_hash`, as `ticket_update` does.
10. Given a request from another device and a server started without `--allow-writes`, then every new write route answers 403 with the existing message, and both GET routes still answer.
11. Given an open board, when any of these writes succeeds, then the board receives the sprint's live event before the write is answered, and start and complete also announce each ticket whose sprint field changed.

## Verification Plan

### VP-1: The sprint hash and the goal rewrite (AC3, AC5)

- **Preconditions:** Go tests for the `store` and `domain` packages.
- **Expectations:** `store.Sprint.SetGoal` replaces only the text under `## Goal` and leaves `## Retro` and every other body line as it was, for a body with a goal, an empty goal, no following heading, no Goal heading and an empty body. The list, show, start and complete answers of `domain.Service` each have a `hash` equal to the hash of the sprint file's bytes, and the hash changes when the file changes. An edited sprint keeps its file name.
- **Verified when:** `go test ./internal/store ./internal/domain` passes.

### VP-2: Edit rules by state, and the command (AC4, AC5, AC6)

- **Preconditions:** Go tests for `domain` and the `cmd/diskette` testscript `sprints.txtar`; a scratch project from `diskette init`.
- **Expectations:** `EditSprint` changes name, goal, start and end of a planned sprint, name, goal and end of an active one, and name and goal of a closed one; refuses a changed start on an active sprint and a changed date on a closed one with the messages and hints in the Errors table; accepts a locked field sent with its current value; refuses a blank name, a malformed date, an end before the start, and an empty end on an active sprint; answers a stale `expected_hash` as a conflict with the current hash in its hint; writes nothing for a request that changes nothing. `diskette sprint edit` makes the same changes, prints `<code>\t<path>`, and fails with the same messages.
- **Verified when:** `go test ./internal/domain ./cmd/diskette` passes and the Manual steps print the expected lines.

### VP-3: The read routes (AC2, AC3)

- **Preconditions:** Go tests for `httpserver`; a project with one planned and one active sprint.
- **Expectations:** `GET /api/v1/sprints/SPRINT-0001` answers the JSON `diskette sprint show SPRINT-0001 --json` prints, with `body` and `tickets`; `GET /api/v1/sprints/current` names the active sprint, and answers 422 `no active sprint` when none is; an unknown code answers 404 with the CLI's hint; the list and the show answers have a `hash` equal to the hash of the file.
- **Verified when:** `go test ./internal/httpserver` passes and the Manual steps show the same JSON from the CLI and from curl.

### VP-4: The write routes (AC1, AC4, AC7, AC8)

- **Preconditions:** Go tests for `httpserver`, using two twin projects, one served and one driven by the CLI; the Manual project.
- **Expectations:** `POST /api/v1/sprints`, `PATCH /api/v1/sprints/{code}`, `POST .../start` and `POST .../complete` each leave the same files, and answer the same JSON apart from the time stamps and the hash, as the matching CLI command does. The status is 201 for the create and 200 for the others. Every row of the Errors table answers its status with its message and hint. A stale hash answers 409 with `hash` and `content` equal to the file's current hash and text, and sending that hash again saves the edit. A `PATCH` without `expected_hash` answers 428. A completed sprint's `moved` entries have `to` set to the next planned sprint, and no `to` when the ticket went to the backlog.
- **Verified when:** `go test ./internal/httpserver` passes and the Manual steps show the statuses and bodies above.

### VP-5: The MCP tools (AC9)

- **Preconditions:** Go tests for `mcpserver`.
- **Expectations:** the server lists nineteen tools, including the six new ones. `sprint_list` and `sprint_get` return what `diskette sprint list` and `sprint show` print with `--json`, including `current`. `sprint_new`, `sprint_edit`, `sprint_start` and `sprint_complete` change the sprint as their commands do. `sprint_edit` with a blank or missing `expected_hash` is a validation error, and with a stale one a conflict error. The `instructions` text mentions `sprint_edit` and `sprint_get`.
- **Verified when:** `go test ./internal/mcpserver` passes.

### VP-6: The write guard (AC10)

- **Preconditions:** a Go test for `httpserver` with `AllowHosts` set and writes not allowed.
- **Expectations:** a request from another device to each of the four write routes answers 403 with the message and hint in the Errors table and changes no file; `GET /api/v1/sprints` and `GET /api/v1/sprints/{code}` from that device answer 200; after `AllowWrites` the same writes succeed.
- **Verified when:** `go test ./internal/httpserver` passes.

### VP-7: Live events (AC11)

- **Preconditions:** a Go test for `httpserver` with an open event stream and no watcher running.
- **Expectations:** a create answers after the stream has the sprint's `added` event; an edit and a start each answer after the sprint's `updated` event; a complete answers after the sprint's `updated` event and an `updated` event for each ticket it moved; each sprint event has an empty `hash`.
- **Verified when:** `go test ./internal/httpserver` passes and the Manual steps show the events arriving in a second terminal.
