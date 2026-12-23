# Diskette

**Code:** DEV-0001
**Date:** 2026-10-27

## Problem

The file-based `tracker` CLI is a single 1,700-line Python script (`tools/tracker/tracker.py`) shipped inside agent-kit (`/home/lioneil/Code/lioneil/agent-kit`), a Claude Code config kit. It tracks one status per ticket and nothing else of a Jira workflow: no sprints, no assignees, no story points, no comments, no links. Agents can use it only through shell commands. Every feature added to it grows a file that agent-kit has to ship, and repos that do not use agent-kit cannot use the tracker.

## Goal

Diskette is a standalone, local-first issue tracker with near parity to Jira's core: sprints, a kanban board, a backlog and full ticket CRUD. Tickets stay markdown files in the repo that open in any editor. Humans use it through a CLI and a web board; AI agents use it through an MCP server; a BYOK chat in the web UI uses the same tools. It ships as one binary per platform.

The name comes from the idea that a diskette holds one project: each ticket folder (`DEV-0001/`) holds the ticket, its spec, its plan, its comments and its artifacts.

## Decisions

| Topic | Decision |
|---|---|
| Name | Diskette. CLI binary `diskette`, alias `dsk`. |
| Stack | Go, built with `CGO_ENABLED=0` into one static binary per platform. SQLite through `modernc.org/sqlite` (pure Go, with FTS5), MCP through the official `modelcontextprotocol/go-sdk`, the CLI through `cobra`, HTTP through the standard library's `net/http`. BYOK chat through `anthropic-sdk-go` and `openai-go`. The front end is the Vue 3 SPA from agent-kit's docs viewer, built with Vite and embedded with `go:embed`, against a JSON API. The spike measured Go against Laravel on FrankenPHP; see [the Go spike](../../../wiki/go-static-binary-spike.md). |
| Source of truth | Markdown files in git hold everything a teammate needs: tickets, status, sprints, the team, the code counter. SQLite is a gitignored index plus local state, and `diskette reindex` rebuilds the index from the files. |
| Team model | A small team collaborating over git. A committed team list names every person and agent that can be named on a ticket. No accounts and no server auth. |
| Status | The status folder is the status: `docs/dev/<column>/DEV-0001/`. A move renames the ticket folder. |
| Issue types | epic, feature, task, bug. No subtasks. Hierarchy is two levels: an epic is the `parent:` of features, tasks and bugs. |
| Delete | `delete` moves a ticket to `archived`. Removing the folder needs `delete --hard` with a confirmation, or the web UI's confirm dialog. MCP cannot hard-delete. |
| Concurrency | One repo-wide `flock` for every mutation, content-hash checks on writes, atomic writes through temp file and rename. |
| Wiki | GitHub-style features in Diskette's own format under `docs/wiki/`. |

## Architecture

One Go program with a domain layer (tickets, comments, links, sprints, team, workflow, wiki) and three interfaces that call the same domain services. Only the domain layer reads or writes files. AI chat passes the MCP tool set to the model as tool definitions and runs each tool call in-process, so the chat can do exactly what an agent can.

```mermaid
flowchart LR
  cli["CLI (cobra commands)"] --> svc["Domain services"]
  http["HTTP JSON API + Vue SPA"] --> svc
  mcp["MCP server (stdio and HTTP)"] --> svc
  chat["BYOK chat (Anthropic and OpenAI SDKs)"] --> mcp
  svc --> lock["flock on .diskette/lock"]
  svc --> store["TicketStore: markdown files"]
  svc --> index["Index: state.sqlite"]
  svc --> events["Events: notifications and hooks"]
```

**Code layout**

```
cmd/diskette/      main: wires the CLI
internal/
  domain/          tickets, comments, links, sprints, team, workflow, wiki services
  store/           markdown and frontmatter, atomic writes, content hashes
  index/           state.sqlite: embedded migrations, FTS5, mtime rescan
  lock/            the repo-wide file lock (gofrs/flock, Windows included)
  api/             the JSON shapes shared by CLI --json, MCP and HTTP
  cli/             cobra commands and table output
  mcpserver/       MCP tools and resources over stdio and streamable HTTP
  httpserver/      /api, the embedded SPA, Host/Origin checks, bearer token
  chat/            BYOK providers and the tool-call loop
  events/          notifiers and hooks
web/               Vue 3 + Vite SPA, built before `go build` and embedded
```

Frontmatter is read and written with the `yaml.v3` node API, so an edit keeps the user's field order and comments. Wiki history and diffs come from the local `git` binary. Releases are built by GoReleaser for Linux, macOS and Windows on amd64 and arm64.

A mutation takes the lock, validates (team handles, allowed columns, reserved names, the expected hash), writes atomically, updates the index, then fires events. A read answers from the index after a cheap mtime scan of the status folders re-parses any file changed outside Diskette, so edits made in an editor appear without a file watcher.

## Sub-projects and build order

Each sub-project gets its own spec, plan and build cycle. Sub-project specs are written in this repo; once core can import a `tracker` layout, Diskette tracks itself.

0. **Spike (done).** A ticket listing into SQLite and one MCP tool, built as a single binary and measured against a gate of 150 MB and a 300 ms median listing start. Laravel on FrankenPHP passed at 124 to 144 MB and 156 to 210 ms ([results](../../../wiki/frankenphp-static-binary-spike.md)). The same spike in Go measured about 12 MB and single-digit milliseconds on Linux and macOS, and built on Windows too ([results](../../../wiki/go-static-binary-spike.md)), so Diskette is written in Go.
1. **Core.** Storage, index, lock, `doctor`; ticket CRUD, comments and links; sprint and team domain; CLI parity with `tracker`; the importer.
2. **MCP server.**
3. **Web board.** Kanban, backlog, sprint planning, burndown, velocity, epic views, CRUD in the browser, the settings screen.
4. **Wiki.**
5. **Distribution and agent-kit cutover.** Releases per platform, install script, self-update with stable and nightly channels; rewrite agent-kit's `track` skill and guidance against Diskette; agent-kit's `install.sh` stops shipping `tracker.py`.
6. **AI chat (BYOK).**

## On-disk model

```
.diskette/
  config.yml        committed: project key, tickets root, workflow, types
  team.yml          the team; committed, or kept out of git by a project that wants its team private
  sequence          committed: last number minted
  templates/        committed, optional: overrides of the built-in type templates
  .gitignore        written by Diskette: lock, *.sqlite*, local.yml
  local.yml         gitignored: this clone's handle
  lock              gitignored
  state.sqlite      gitignored
docs/dev/
  sprints/SPRINT-0003-checkout-polish.md
  backlog/ todo/ in-progress/ review/ done/ archived/
    DEV-0001/
      DEV-0001-ticket-cache-the-config.md
      DEV-0001-spec-cache-the-config.md
      DEV-0001-plan-cache-the-config.md
      comments/DEV-0001-comment-20261027-151000-claude.md
      artifacts/
docs/wiki/
  home.md  sidebar.md  footer.md  any other pages, folders allowed
```

**File names** follow `{CODE}-{kind}-{subject}.md`. `kind` is the document kind (`ticket`, `spec`, `plan`, `comment`, `progress`, or any other word); every ticket folder has exactly one `ticket` file. The subject slug is fixed when the file is created. Codes are at least four digits and grow past 9999. Legacy `DEV-<date>-<time>` codes import unchanged.

**Reserved names.** Column names may not be `sprints` or `releases` (held for v2 versions), and config load fails with an error naming the clash. In the wiki, `home`, `sidebar` and `footer` are reserved page names.

**config.yml**

```yaml
project: { key: DEV, name: agent-kit }
root: docs/dev
workflow:
  columns: [backlog, todo, in-progress, review, done, archived]
  resolved: [done, archived]
  hidden: [archived]
types: [feature, task, bug, epic]
local_kinds: [progress]
```

**team.yml**

```yaml
- { handle: lioneil, name: John Lioneil Dionisio }
- { handle: claude, name: Claude, kind: agent }
```

Entering a `resolved` column stamps `resolved:` on the ticket. `hidden` columns are left off the board by default. Each `local_kinds` entry makes Diskette add a matching pattern to the repo's `.gitignore`, so progress ledgers stay out of git.

**Ticket frontmatter**

```yaml
title: Cache the resolved config
type: feature
priority: Medium          # Highest, High, Medium, Low, Lowest
assignee: claude
reporter: lioneil
labels: [perf]
points: 3
due: 2026-11-14
parent: DEV-0012
sprint: SPRINT-0003
links: { blocks: [DEV-0007], relates: [DEV-0003], duplicates: [] }
order: 3
created: 2026-10-27T14:02:00+08:00
updated: 2026-10-27T15:10:00+08:00
resolved:
```

Each link is written on one ticket only; the index derives the inverse ("is blocked by"), so the two sides cannot disagree. The body follows the type's template; `feature` and `bug` keep agent-kit's current templates, `task` and `epic` get lighter ones.

**Comments** are one file each in the ticket's `comments/` folder. Frontmatter holds `author`, `created`, `edited` and an optional `reply_to`; the body is the comment. Sorting by file name is chronological order. Adding a comment never writes the ticket file, so a comment from an agent cannot conflict with an edit to the description.

**Sprints** are files in `docs/dev/sprints/`. Frontmatter holds `name`, `state` (planned, active, closed), `start`, `end`, a `committed:` snapshot of codes and points taken when the sprint starts, and an `added:`/`removed:` log of scope changes. The body holds the goal and the retro notes. Sprint membership is the ticket's `sprint:` field. When a ticket's `sprint:` is hand-edited, the reindex logs the scope change with the file's mtime. At most one sprint is active per project. Completing a sprint moves every unresolved ticket to the next planned sprint (or the backlog when none exists) and records the moved tickets and the completed points in the closed sprint's file. Burndown is computed from the committed snapshot, the scope log and each ticket's `resolved` time; velocity is the completed points per closed sprint.

**The team** is the list of handles in `team.yml`. Assignee, reporter, comment author and `@mentions` must name a team handle; an unknown handle is refused with a suggestion. An email is written only when a member is added with `--email`, and gives a Gravatar avatar. Each clone maps its user to a handle in the gitignored `.diskette/local.yml`, defaulting to the member whose email matches `git config user.email`, then the one whose name matches `git config user.name`. The team is a directory of names, with no accounts behind it; git history is the audit trail.

**SQLite.** Two gitignored files:

- `.diskette/state.sqlite`, per repo: the index of tickets, links, comments and sprints with an FTS5 full-text index, plus board filters, UI state and chat history. `diskette reindex` empties and rebuilds the index tables only.
- `~/.config/diskette/diskette.sqlite`, per user, mode 600: BYOK API keys, the MCP bearer token and global preferences. Keys are never stored in a repo folder.

Both run in WAL mode with a busy timeout, so the web server and CLI processes share them.

## Concurrency

| Situation | Handling |
|---|---|
| Two processes create a ticket at once | Exclusive `flock` on `.diskette/lock` around reading, incrementing and writing `sequence`. Every mutation holds the same lock for its few milliseconds. |
| An agent writes while the user edits the same file in an editor | Every read returns a content hash; every write sends the hash it started from. A mismatch refuses the write with a conflict carrying the current hash and content. |
| A reader sees a half-written file | Writes go to a temp file in the same folder, then rename into place. |
| A move while the ticket file is open in an editor, then the editor saves | The editor recreates the file in the old column. The reindex and `doctor` detect the code in two folders and ask which copy wins; the board shows a conflict badge. |
| A merge splits a ticket folder (one branch moved it, another added an artifact under the old column) | `doctor` detects the code in two folders and offers to merge them into the newer column. |
| Two branches mint the same code | Detected on reindex after the merge; `diskette renumber <code>` gives one of them the next free code and rewrites references to it. |
| A move on Windows while a file in the folder is open | The rename retries briefly, then fails naming the open file. |

`flock` is advisory and unreliable on network filesystems; the docs say not to keep a repo on NFS.

## Interfaces

The CLI with `--json`, the MCP tools and the HTTP API return identical JSON shapes, built from one set of Go structs in `internal/api`.

**CLI**

| Area | Commands |
|---|---|
| Setup | `init`, `import`, `whoami`, `team add`, `team list` |
| Tickets | `new "Title" --type --priority --assignee --points --sprint --parent --label`, `show`, `edit CODE --field=value`, `move CODE column [--index N]`, `find`, `list [query]`, `delete [--hard]` |
| Ticket content | `comment CODE "text" [--reply-to]`, `link CODE blocks CODE`, `unlink CODE blocks CODE`, `doc CODE <kind>` |
| Sprints | `sprint new`, `start`, `add`, `remove`, `complete`, `list`, `show` |
| Health | `check`, `doctor [--fix]`, `reindex`, `renumber` |
| Runtime | `serve`, `mcp`, `notify`, `self-update`, `channel` |

`list` takes a small query language: `assignee=claude status=review sprint=current type=bug label=perf`, with free text matched through FTS5. Table output is borderless: a bold uppercase header row, columns separated by spaces, the code in bold, the status dimmed, the title last and cut to the terminal width. Default columns are `ID  P  STATUS  ASSIGNEE  TITLE`, where `P` is the priority as a number (Highest 1 to Lowest 5). Colour is off when stdout is not a terminal or `NO_COLOR` is set. The same style applies to every list-shaped command.

**MCP**, about fifteen tools: `ticket_search`, `ticket_get` (returns the content hash), `ticket_create`, `ticket_update` (requires `expected_hash`), `ticket_move`, `ticket_comment`, `ticket_link`, `doc_get`, `doc_write`, `sprint_current`, `sprint_add`, `sprint_remove`, `team_list`, `wiki_search`, `wiki_get`, `wiki_write`. Resources: `diskette://ticket/<code>` and `diskette://board`. `diskette mcp --as <handle>` sets the identity used for reporter, comment author and "me"; the handle must be on the team. Deleting through MCP archives only.

**HTTP.** `diskette serve` exposes `/api/...` (a REST mirror of the domain services), the SPA and the MCP HTTP endpoint. It listens on 127.0.0.1 by default, rejects requests whose `Host` or `Origin` is not localhost, and requires a bearer token on the MCP endpoint. The token is printed at startup and stored in the per-user SQLite.

**Live updates.** Agents and editors change ticket files from other processes, so `serve` runs the index refresh once a second and pushes each change (added, updated, removed or moved code, with its new hash) to browsers as Server-Sent Events on `/api/events`. The SPA keeps one `EventSource` open, refetches a changed ticket in place, and reloads the board after a reconnect. A ticket open for editing in the browser shows a changed-on-disk notice, and its save sends the hash it started from, so a concurrent change returns a 409 instead of being overwritten.

**Front-end build.** The SPA is built with Vite for production and embedded in the binary. The release build minifies JavaScript and CSS, tree-shakes unused code, splits code per route with lazy-loaded views, and ships no source maps. Fonts are subset WOFF2, SVGs are optimised, and raster images are AVIF or WebP. Every asset is precompressed to Brotli and gzip at build time; `serve` picks the variant from `Accept-Encoding`, gives hashed filenames `Cache-Control: immutable` with a one-year max age, and serves `index.html` with `no-cache`. `index.html` preloads the entry chunk and the fonts. CI fails the build when the gzipped initial JavaScript passes a size budget set in the board's plan.

## Wiki

Pages are markdown files under `docs/wiki/`, committed with the code. `[[Page Name]]`, `[[label|Page Name]]` and `[[DEV-0001]]` resolve to wiki pages and tickets; a link to a missing page renders red and opens the page editor. `home.md` is the landing page, `sidebar.md` and `footer.md` render on every page. Pages support create, edit, rename (rewriting links to the page) and delete in the browser, per-page history and diffs from `git log`, full-text search, and a backlinks panel listing the pages and tickets that link to the page.

## Errors

Every interface reports errors as `{error: {code, message, hint}}`.

| Case | CLI exit | HTTP | Behaviour |
|---|---|---|---|
| Validation: unknown handle, bad column, reserved name | 2 | 422 | The hint suggests the nearest valid value. |
| Hash conflict on write | 3 | 409 | Returns the current hash and content. |
| Lock busy after 30 s | 4 | 503 | Message: another diskette process is writing. |
| Anything else | 1 | 500 | |

A file that fails to parse, or a code found in two folders, flags that ticket and leaves the rest of the board working; `doctor` lists it and `check` fails on it. A schema mismatch or SQLite error in `state.sqlite` triggers an index rebuild. A failing notifier or hook never fails the move that fired it.

## Testing

`go test`, happy paths plus a test only where it guards a real invariant. CLI end-to-end tests are `testscript` scripts run against the built binary. Domain tests run against a real temp directory and real SQLite; the filesystem is never mocked. One contract test asserts that the CLI `--json`, MCP and HTTP return identical shapes for the same operation. One concurrency test runs parallel processes minting codes and asserts every code is unique. One importer test imports a fixture copy of a `tracker` layout and asserts the resulting board. CI builds the binary per platform and runs `init`, `new`, `move` and `list` with it. The web board sub-project defines its own Vitest and Playwright tests.

## Out of scope

- v2: custom fields, dashboards, automations, schedules, email notifications, code reviews as a doc kind, versions and releases.
- Time tracking and subtasks.
- A hosted server, accounts, roles and permissions.
- `tracker cursor`, which stays in agent-kit.
- Publishing `docs/wiki/` to a GitHub wiki repository.
- The BYOK AI chat (sub-project 6, AC 6, VP-6, DEV-0007) ships after v1.0.0, decided on 2026-11-05. The wiki (sub-project 4, DEV-0005) stays in v1.0.0.

## Acceptance Criteria

1. Importing a repo with a `tracker` layout places every ticket in the same column under the new layout with its code unchanged, and `diskette check` exits 0.
2. Creating, editing, commenting on, linking, moving and archiving a ticket through the CLI shows each change as a markdown file change under `docs/dev/` and in `diskette list`.
3. A sprint can be planned, started and completed; the board shows its scope and burndown, unresolved tickets move to the next sprint, and velocity is recorded.
4. An agent using `diskette mcp --as claude` can create, update, comment on and move a ticket with `claude` recorded as reporter or author, and a stale `expected_hash` is refused with a conflict.
5. Every ticket and sprint operation is available in the browser through `diskette serve`, and the wiki supports `[[links]]`, editing, history, backlinks and search.
6. With a saved BYOK key, the chat files a ticket through the MCP tool set.
7. Each release is a single binary per platform (Linux, macOS, Windows) that runs with no runtime or library installed.
8. Two processes minting tickets at the same moment never produce the same code.
9. agent-kit no longer ships `tracker.py`, and its `track` skill uses Diskette's commands.

## Verification Plan

**VP-1: Import (AC 1)**
- Preconditions: a copy of agent-kit's `docs/dev/` tree with tickets in every column, including legacy codes and artifacts.
- Expectations: `diskette import` creates one folder per ticket in the matching column with the ticket file, spec, plan and artifacts moved into it.
- Verified when: every code from the source tree appears in `diskette list --json` in its original column, and `diskette check` exits 0.

**VP-2: Ticket lifecycle on the CLI (AC 2, AC 8)**
- Preconditions: an initialised repo with a two-person team.
- Expectations: `new`, `edit`, `comment`, `link`, `move` and `delete` each produce the file change described in the on-disk model; parallel `new` calls produce distinct codes.
- Verified when: `git status` after each command shows the expected file change, `diskette list` reflects it, and twenty parallel `new` calls yield twenty unique codes.

**VP-3: Sprint cycle (AC 3)**
- Preconditions: a repo with pointed tickets and two planned sprints.
- Expectations: starting the first sprint records the committed snapshot; resolving some tickets and completing the sprint moves the rest to the second sprint and records completed points.
- Verified when: the closed sprint file lists the moved tickets and completed points, the moved tickets carry `sprint:` of the second sprint, and the board's burndown and velocity match the points.

**VP-4: MCP (AC 4)**
- Preconditions: `diskette mcp --as claude` registered with a Claude Code session, `claude` on the team.
- Expectations: the agent creates, updates, comments on and moves a ticket; an update with an old hash is refused.
- Verified when: the ticket file shows `reporter: claude`, the comment file shows `author: claude`, and the stale update returns a conflict error with the current hash.

**VP-5: Web board and wiki (AC 5)**
- Preconditions: `diskette serve` on an imported repo with an active sprint and a few wiki pages.
- Expectations: every CLI ticket and sprint operation is possible in the browser; wiki links resolve, missing pages render red, history and backlinks list real commits and referrers, search finds page text.
- Verified when: each browser operation shows the matching file change in `git status`, and each wiki feature behaves as described on the fixture pages.

**VP-6: BYOK chat (AC 6)**
- Preconditions: an API key saved in settings.
- Expectations: asking the chat to file a bug creates it through the MCP tools.
- Verified when: a new bug ticket exists on disk with the chat user's handle as reporter, and the chat transcript shows the `ticket_create` tool call.

**VP-7: Binary distribution (AC 7)**
- Preconditions: release artifacts built in CI for Linux, macOS and Windows.
- Expectations: each binary runs on a machine with no Go, PHP or other runtime installed.
- Verified when: the CI smoke job runs `init`, `new`, `move` and `list` with each binary and exits 0.

**VP-8: agent-kit cutover (AC 9)**
- Preconditions: agent-kit after the cutover sub-project.
- Expectations: `install.sh` installs no tracker runtime; the `track` skill and guidance name Diskette's commands.
- Verified when: a fresh agent-kit install has no `tracker` launcher, and a session following the `track` skill files and moves a ticket with Diskette.

## Amendments

- 2026-12-24, DEV-0267: the wait for a busy lock is 30 s, where it was 5 s. Twenty commands started at once on a busy Windows machine need more than 5 s.
