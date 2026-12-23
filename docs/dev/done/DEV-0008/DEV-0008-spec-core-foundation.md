# Core foundation

**Code:** DEV-0008
**Date:** 2026-10-27

## Problem

Diskette is now a Go project (see [DEV-0001's spec](../DEV-0001/DEV-0001-spec-diskette.md) and [the Go spike](../../../wiki/go-static-binary-spike.md)), but the repo still holds the Laravel spike app, and the Go code is a two-command spike in `go/`. Nothing yet stores, edits or moves tickets in the layout the DEV-0001 spec defines. DEV-0002 (Core) was split into four tickets; this is the first, and DEV-0009 (content and roster), DEV-0010 (sprints) and DEV-0011 (health and import) build on it.

## Goal

A `diskette` binary that can initialise a project, create, show, edit, move, find, list and delete tickets, and generate the board file, with every change written as markdown under `docs/dev/` behind the repo-wide lock and reflected in the SQLite index. The package boundaries are the ones the later tickets, the MCP server and the web board call into.

## Repo changes

- Delete the Laravel app and its tooling: `app/`, `artisan`, `bootstrap/`, `composer.json`, `composer.lock`, `config/`, `database/`, `package.json`, `phpunit.xml`, `public/`, `resources/`, `routes/`, `storage/`, `tests/`, `vendor/`, `vite.config.js`, `static-build.Dockerfile`, `.dockerignore`, `.env.example`, `.npmrc`, both spike workflows and `scripts/spike-measure.py`. The spike results stay in the wiki and in git history.
- Delete `go/`; its scan, index and MCP code is rewritten into the packages below.
- The Go module is `github.com/lioneil/diskette` at the repo root, with the layout from DEV-0001's Code layout section. This ticket creates `cmd/diskette/` and `internal/{config,store,lock,index,domain,api,cli}`.
- `.github/workflows/ci.yml` runs on every push and pull request: `gofmt -l` must print nothing, then `go vet ./...`, `go test ./...` and `go build ./cmd/diskette` on `ubuntu-latest`, `macos-14` and `windows-latest`.
- `.gitignore` drops the Laravel entries and the spike's `/.diskette` entry (a project commits `.diskette/config.yml` and `sequence`, and `.diskette/.gitignore` already leaves out the lock and the index), and keeps `/dist`. `.gitattributes` keeps only `* text=auto eol=lf`, so checkouts on Windows keep LF test fixtures. `.editorconfig` drops the Docker Compose section and sets tabs for `*.go`.
- The README's build section points at `go build ./cmd/diskette`.

## Design

### Project discovery and config

Every command except `init` finds the project by walking up from the working directory to the first folder holding `.diskette/config.yml`. Without one it exits 1 with `not a diskette project (run diskette init)`.

`diskette init --key DEV [--name NAME]` writes:

- `.diskette/config.yml` with the defaults from DEV-0001's On-disk model: the key, the name (default: the folder name), `root: docs/dev`, the six columns with `done` and `archived` resolved and `archived` hidden, the four types, `local_kinds: [progress]`, and a roster seeded with the git user when `git config user.email` is set (handle: the email's local part, lowercased, with characters other than `a-z0-9-` replaced by `-`; name and email from git).
- `.diskette/sequence` containing `0`.
- `.diskette/.gitignore` containing `lock` and `*.sqlite*`.
- An empty folder per column under the root, each holding a `.gitkeep`.

`init` exits 2 when `.diskette/config.yml` already exists. `--key` is required and must match `^[A-Z][A-Z0-9]{1,9}$`.

Config loading validates: at least one column; `resolved` and `hidden` name existing columns; `archived` is a column (delete needs it); no column is named `sprints` or `releases`; roster handles are unique and match `^[a-z0-9][a-z0-9-]*$`. A failure exits 2 naming the field.

### On disk

A ticket is the folder `<root>/<column>/<CODE>/` holding `<CODE>-ticket-<slug>.md`. The code is `<KEY>-` plus the number, zero-padded to four digits and longer past 9999. The slug is the title lowercased, every run of characters outside `a-z0-9` replaced by one `-`, trimmed of `-`, and cut at the last `-` at or before 60 characters (`untitled` when empty). The slug is fixed at creation; a title edit never renames the file.

Frontmatter fields and their order on creation: `title`, `type`, `priority`, `assignee`, `reporter`, `labels`, `points`, `due`, `parent`, `order`, `created`, `updated`, `resolved`. Empty optional fields are left out. `created`, `updated` and `resolved` are RFC 3339 timestamps with the local offset, to the second. `links` and `sprint` are read and preserved but not set by this ticket's commands (DEV-0009 and DEV-0010 set them).

### store

`store` reads and writes ticket files and knows nothing about SQLite or the lock.

- **Parsing.** CRLF is normalised to LF before parsing. The frontmatter is the block between a leading `---` line and the next `---` line. It is parsed into a `yaml.v3` node tree so a rewrite keeps field order, comments and fields Diskette does not know (for example tracker's `size`). When YAML parsing fails, Diskette first repairs top-level `key: value` lines whose value contains `: ` by quoting the value, and parses again, so block lists, nested maps and comments survive. If that still fails, a lenient parser reads each `key: value` line, taking everything after the first `: ` as a plain string, so the ticket still lists and shows; such a ticket is never rewritten, and an edit, move or reorder that would write it fails with a validation error asking for the frontmatter to be fixed by hand. A move writes nothing unless every file it would change can be written. A file with no frontmatter block is a parse failure. A leading UTF-8 byte order mark is ignored.
- **Writing.** A field change edits the node tree and re-encodes it; a lenient ticket is re-encoded from its fields as valid YAML, quoting values that need it. Files are written with LF endings to a temp file in the same folder, synced, then renamed over the target.
- **Hash.** The hash is the hex sha256 of the file's bytes on disk. Every read returns it; every write takes the hash it started from and refuses with a conflict when the file's current hash differs.
- **Moving.** A move renames the ticket folder into the target column. On Windows a rename that fails with a sharing or access error is retried every 100 ms for up to 2 s, then fails naming the folder.

### lock

`lock.Acquire(project)` takes an exclusive `gofrs/flock` lock on `.diskette/lock`, retrying for 30 s before failing with the lock-busy error. Every mutation holds it from validation to the index update. Reads never take it.

### index

`index` manages `.diskette/state.sqlite`, opened with `modernc.org/sqlite` in WAL mode with a 30 s busy timeout.

- **Schema.** `meta(key, value)` holds the schema version. `tickets` has one row per code with every frontmatter field, the column, the path, the file's mtime in nanoseconds, its size and its hash. `labels(code, label)`. `tickets_fts` is an FTS5 table over title and body, keyed by the ticket row.
- **Refresh.** `Refresh()` globs `<root>/*/*/*-ticket-*.md`, compares each file's path, mtime and size with the index, re-parses changed files, deletes rows whose file is gone, and returns the changes as `Changes{Added, Updated, Removed, Moved []string}` (codes). Every read command calls it first, so edits made in an editor or by an agent appear in the next read. The web board's live updates (DEV-0004) poll the same call. A file that fails to parse is skipped with a warning on stderr naming it. A code found in two folders keeps the newest file in the index and prints a warning naming both paths; DEV-0011's `doctor` resolves it.
- **Rebuild.** A schema version mismatch, or an error opening or querying the database, deletes `state.sqlite` and its WAL files and rebuilds from the files.

### domain

`domain.Tickets` is the only API the CLI (and later the MCP server and HTTP API) calls. Each mutation takes the lock, refreshes the index, validates, writes through `store`, updates the index and releases the lock.

- **Create** mints the next code: read `.diskette/sequence`, add one, write it back atomically, all under the lock. It fills the body from the type's template, renders `{{code}}` and `{{title}}` in it, and stamps `created` and `updated`.
- **Validation:** `type` is a configured type; `priority` is one of Highest, High, Medium, Low, Lowest; `column` is a configured column; `assignee` is a roster handle (empty clears it); `points` is a non-negative integer; `due` is `YYYY-MM-DD`; `parent` names an existing epic and the ticket is not itself an epic. Each failure carries a hint with the nearest valid value by edit distance when one is within distance 3.
- **Move** renames the folder, stamps `resolved` when entering a resolved column from an unresolved one, clears it when leaving, and stamps `updated`. With an index, it places the ticket at that 0-based position in the target lane and rewrites `order:` as 1 to n for every ticket in that lane whose value changed. A lane sorts by `order`, tickets without one after those with one, then by code.
- **Delete** is a move to `archived`. Hard delete removes the folder.

### Body templates

Built-in templates per type are embedded in the binary. `feature` and `bug` are agent-kit's current tracker templates (sections Need / Pain / Gain, Business Value, User Story, Acceptance Criteria, Out of Scope, Additional Information; and Steps to Reproduce, Expected Result, Actual Result, Environment, Severity / Impact, Additional Information). `task` has a one-line summary comment and a `**Done when:**` line. `epic` has Goal and Scope sections. A file `.diskette/templates/<type>.md` overrides the built-in one.

### CLI

`cobra` commands. `--json` on any command prints the `api` shapes on stdout.

| Command | Behaviour |
|---|---|
| `init --key KEY [--name N]` | As above. |
| `new "Title" [--type T] [--priority P] [--assignee H] [--points N] [--due D] [--parent CODE] [--label L]...` | Creates the ticket in the first column, prints its code and path. Type defaults to `feature`, priority to `Medium`. |
| `show CODE` | Prints the frontmatter fields, the hash and the body. |
| `edit CODE [--title] [--type] [--priority] [--assignee] [--points] [--due] [--parent] [--label L]... [--body -\|--body-file F] [--expected-hash H]` | Sets only the given fields; `--label` replaces the label list; `--body -` reads stdin. Stamps `updated`. |
| `move CODE COLUMN [--index N]` | As in domain. |
| `find CODE` | Prints `<column>\t<path>`. |
| `list [QUERY...] [--all]` | Lists tickets; see below. |
| `delete CODE [--hard] [--yes]` | Archives, or with `--hard` asks `Delete <CODE> and its folder? [y/N]` unless `--yes`, then removes it. With `--json`, `--hard` requires `--yes`. |
| `build` | Writes `<root>/DEVELOPMENT.md`. |
| `check` | Exits 1 with `DEVELOPMENT.md is stale (run diskette build)` when the file differs from what `build` would write, else 0. |

**List query.** Each argument is either `key=value` or free text. Keys: `status` (alias `column`), `type`, `priority`, `assignee`, `label`; repeating a key ORs its values, different keys AND. Free-text words are matched through FTS5 as prefix terms. An unknown key exits 2 with the nearest key as the hint. Hidden columns are left out unless `--all` is given or `status=` names one. Rows sort by column order, then lane order.

**Table output.** Borderless: a bold uppercase header row `ID  P  STATUS  ASSIGNEE  TITLE`, columns separated by two spaces, the code in bold, the status dimmed, `P` the priority as a number (Highest 1 to Lowest 5), the title last. On a terminal the title is cut to the terminal width with `…`. Colour and truncation are off when stdout is not a terminal or `NO_COLOR` is set.

**Board file.** `DEVELOPMENT.md` opens with a line saying it is generated by `diskette build`, then one section per column in workflow order with a table of `ID`, `P`, `Title` and `Assignee`, the ID linking to the ticket file by relative path. Hidden columns are included under their own headings.

### api

`api.Ticket` is the JSON shape: `code`, `column`, `title`, `type`, `priority`, `assignee`, `reporter`, `labels`, `points`, `due`, `parent`, `order`, `created`, `updated`, `resolved`, `path` (relative to the project root, with `/` separators), `hash`, and `body`. `list --json` returns an array of the same shape without `body`. Errors are `{"error": {"code", "message", "hint"}}`.

### Errors

| Error code | Exit | Cases |
|---|---|---|
| `validation` | 2 | Bad field value, unknown column, type, handle or query key, reserved name, unknown ticket code (`not_found` is reported with this exit too), `init` in a project. |
| `conflict` | 3 | `--expected-hash` or the hash read at the start of the command differs from the file's current hash. |
| `lock_busy` | 4 | The lock was not acquired within 30 s; message `another diskette process is writing`. |
| `stale` | 1 | `check` found `DEVELOPMENT.md` out of date. |
| `internal` | 1 | Anything else, including running outside a project. |

Without `--json` the CLI prints `error: <message>` and, when present, `hint: <hint>` to stderr. With `--json` it prints the error shape on stdout. Exit codes are the same either way.

## Testing

`go test`, happy paths plus a test only where it guards a real invariant. Package tests run against real temp directories and real SQLite; the filesystem is never mocked.

- `store`: round-trip keeps field order, comments and unknown fields; a lenient title containing `: ` reads and is rewritten as valid YAML; CRLF files parse; a stale hash is refused.
- `index`: an external edit, an added file and a deleted file are each reported by `Refresh()`; a schema version mismatch rebuilds.
- `domain`: create, edit, move with `resolved` stamping and lane reordering, archive and hard delete; validation hints.
- `cli`: `testscript` scripts in `cmd/diskette/testdata/` drive the built binary through `init`, `new`, `show`, `edit`, `move`, `find`, `list` (filters, free text, `--all`, `--json`), `delete`, `build` and `check`.
- Concurrency: a test builds the binary and runs twenty `diskette new` processes in parallel, then asserts twenty distinct codes and `sequence` at 20.

CI runs the suite on Linux, macOS and Windows.

## Out of scope

Comments, links, `doc`, roster commands, `whoami` and `reporter` defaulting (DEV-0009); sprints and the `--sprint` flag and `sprint=` filter (DEV-0010); `doctor`, `reindex`, `renumber` and `import` (DEV-0011); the MCP server (DEV-0003); `serve` (DEV-0004). This repo stays tracked by `tracker` until DEV-0011 imports it.

## Acceptance Criteria

1. The repo has no Laravel or PHP files, the Go module builds from the root, and CI passes on Linux, macOS and Windows.
2. `diskette init --key ABC` in an empty git repo creates `.diskette/` and the column folders, and a second `init` exits 2.
3. `diskette new`, `edit`, `move` and `delete` each show as the expected markdown file change under `docs/dev/` and in `diskette list`, and `delete --hard` removes the folder only after confirmation.
4. Twenty parallel `diskette new` calls yield twenty distinct codes.
5. An edit made outside Diskette appears in the next `diskette list` and `diskette show`.
6. Editing a ticket keeps its field order, comments and unknown fields; a ticket whose title contains `: ` unquoted lists correctly and is valid YAML after an edit.
7. `list` filters by status, type, priority, assignee and label, matches free text, hides hidden columns unless asked, and prints the borderless table or JSON.
8. `diskette build` writes the board, and `diskette check` exits 1 when it is stale and 0 after a build.
9. A validation error exits 2 with a nearest-match hint, a stale `--expected-hash` exits 3, a held lock exits 4 after 30 s, and `--json` prints the error shape.

## Verification Plan

**VP-1: The Go project replaces Laravel (AC 1)**
- Preconditions: the branch pushed to GitHub.
- Expectations: the tree has no PHP sources or Composer files, and the `ci` workflow runs on all three operating systems.
- Verified when: `git ls-files | grep -E '\.php$|composer\.(json|lock)$'` prints nothing, and the `ci` run on the branch head is green on `ubuntu-latest`, `macos-14` and `windows-latest`.

**VP-2: Init and the ticket lifecycle (AC 2, AC 3, AC 6)**
- Preconditions: a built binary and a fresh temp git repo with `user.email` set.
- Expectations: `init` creates the layout and seeds the roster; `new`, `edit`, `move` (with `--index`) and `delete` produce the file changes described in this spec; a hand-written ticket with `title: Fix: the parser` and an unknown `size: M` field survives an edit with both intact and valid YAML.
- Verified when: `git status --porcelain` after each command shows exactly the expected adds, modifications and renames, `diskette list --all --json` reflects each change, and the `cli` testscript suite passes.

**VP-3: Concurrency and the lock (AC 4, AC 9)**
- Preconditions: a built binary and an initialised temp project.
- Expectations: parallel creates never collide; a writer waiting on a held lock gives up after 30 s.
- Verified when: the concurrency test reports twenty distinct codes and `sequence` at 20, and a `new` run while another process holds `.diskette/lock` exits 4 after about 30 s.

**VP-4: External edits and the index (AC 5)**
- Preconditions: an initialised project with three tickets.
- Expectations: editing a ticket's title in a text editor, adding a ticket folder by hand and deleting one by hand are all picked up without any Diskette write.
- Verified when: the next `diskette list --json` shows the new title, the added code and no deleted code, and `diskette show` on the edited ticket prints the new hash.

**VP-5: List, board and errors (AC 7, AC 8, AC 9)**
- Preconditions: an initialised project with tickets across columns, types, priorities, assignees and labels, one of them archived.
- Expectations: each filter and free-text query returns the matching set; the archived ticket appears only with `--all` or `status=archived`; `build` and `check` agree; errors use the documented codes and shape.
- Verified when: the `list`, `build`, `check` and error testscript cases pass, `diskette check` exits 1 after a `new` and 0 after `diskette build`, and `diskette edit ABC-0001 --priority Hihg --json` exits 2 with `{"error":{"code":"validation",...,"hint":...}}` on stdout.

## Amendments

- 2026-12-24, DEV-0267: the wait for `.diskette/lock` and the index's busy timeout are 30 s, where they were 5 s. Twenty commands started at once on a busy Windows machine need more than 5 s.
