# Ticket content and team

**Code:** DEV-0009
**Date:** 2026-10-28

## Problem

[DEV-0008](../DEV-0008/DEV-0008-spec-core-foundation.md) stores, edits and moves tickets, but a ticket is still only its own file. Nothing adds a comment, links two tickets, or adds a spec or plan to a ticket's folder. The list of people and agents in `config.yml` (called the roster so far) has no commands, and nothing knows who is running Diskette, so `reporter` is never set.

## Goal

Comments, links and documents can be added through the CLI and show up as files in the ticket folder and in `diskette show`. The roster becomes the team, managed with `diskette team`, and every handle Diskette is given is checked against it.

## Rename: roster to team

The list of handles is called the team everywhere: the `team:` key in `config.yml`, the `team` command, the `team_list` MCP tool and the error text. No project uses the `roster:` key yet, so there is no migration. The [DEV-0001 spec](../../in-progress/DEV-0001/DEV-0001-spec-diskette.md) and the open tickets are updated to the new word; the DEV-0008 spec and plan stay as written.

## Design

### Identity

Each clone maps its user to one team handle, "me".

- `diskette whoami` prints me as `<handle> (<name>)`. With `--json` it prints the member plus `"source": "set"` or `"source": "git"`.
- `diskette whoami HANDLE` sets me for this clone, writing `handle: HANDLE` to `.diskette/local.yml`. The handle must be on the team.
- Without `local.yml`, me is the team member whose email equals `git config user.email`, compared case-insensitively.
- With neither, `whoami` exits 2 with `no handle for this clone` and the hint `run diskette whoami HANDLE`.
- `local.yml` is per clone and gitignored. `init` writes `local.yml` into `.diskette/.gitignore`, and setting me adds the line when an older project lacks it. The index file is deleted whenever its schema changes, which is why me is kept out of `state.sqlite`.

`new` sets `reporter:` to me. When me cannot be found the ticket is created without a reporter.

### Team

`config.yml` holds the team as a list of members with `handle`, `name`, optional `email` and optional `kind: agent`.

- `diskette team list` prints a borderless table `HANDLE  NAME  EMAIL  KIND` like `list`, with the handle in bold. `--json` prints the array of members.
- `diskette team add HANDLE [--name N] [--email E] [--agent]` appends a member. The name defaults to the handle. The handle must match `^[a-z0-9][a-z0-9-]*$` and not be on the team already. The file is edited through the `yaml.v3` node API under the lock, so field order and comments survive, and the new entry takes the style (block or flow) of the entry before it.

Every handle Diskette is given must be on the team: `assignee`, `reporter`, a comment's author, `whoami HANDLE`, and `@handle` mentions in a comment. An unknown handle exits 2 with `<handle> is not on the team` and the nearest handle as the hint, or `run diskette team list` when none is close.

A mention is `@` followed by a handle, where the `@` starts the text or follows a character that is not a letter, digit, `.`, `_` or `@`, so email addresses are not mentions. Mentions inside inline code spans and fenced code blocks (backtick or tilde fences, where an unclosed fence runs to the end of the text) are ignored.

### Comments

`diskette comment CODE TEXT [--reply-to ID]` writes one file in the ticket's `comments/` folder and never writes the ticket file. `TEXT` of `-` reads the comment from stdin. The author is me; the command exits 2 when me cannot be found. It prints the comment's ID and path, separated by a tab.

- **File.** `comments/<CODE>-comment-<YYYYMMDD-HHMMSS>-<handle>.md`, with the time in local time. Its frontmatter is `author`, `created` (RFC 3339) and, for a reply, `reply_to`. The body is the text with one trailing newline. When that file name is taken, the time moves on one second until it is free, and `created` matches the name, so file names stay unique and sort in order.
- **ID.** A comment's ID is the part of its file name after `comment-`, without `.md`, for example `20261028-151000-lioneil`.
- **Replies.** `--reply-to` must name a comment on the same ticket, else exit 2 naming the ID.
- **Validation.** The text must not be empty, and every mention must be on the team.

Editing and deleting comments come with the web board's comment actions (DEV-0004).

### Links

`diskette link A KIND B` prints `<A> <KIND> <B>` and records that A blocks, relates to or duplicates B. `diskette unlink A KIND B` removes it. `KIND` is `blocks`, `relates` or `duplicates`; another word exits 2 with the nearest kind as the hint.

- **On disk.** A link is written on A only, as `links: {blocks: [B], ...}` in A's frontmatter, kinds in the order blocks, relates, duplicates, codes in the order added. A kind with no codes is left out, and `links` is removed when every kind is empty. Writing a link stamps A's `updated`. The `links` field is edited in place, so comments inside it survive, and a kind written as a single code is read as a one-item list.
- **Rules.** A and B must both exist, and A cannot link to itself. Adding a link that already exists changes nothing. `relates` goes both ways, so `link A relates B` changes nothing when B already relates to A, and `unlink A relates B` removes the link from whichever ticket holds it. Unlinking a link that does not exist exits 2 with `<A> does not block <B>` (or `relate to`, `duplicate`). Unlinking does not require B to exist, so a link to a deleted ticket can be removed.
- **Index.** A `links(code, kind, target)` table holds every written link. The index schema version goes to 3, so existing indexes are rebuilt on the next open. Links whose target no longer exists are kept and shown; DEV-0011's `doctor` reports them.
- **Inverses.** Reading a ticket's links returns its own links plus the inverse of every link naming it: `blocked-by` for `blocks`, `relates` for `relates`, `duplicated-by` for `duplicates`.

### Documents

`diskette doc CODE KIND` adds a document to the ticket folder and prints its path.

- The file is `<CODE>-<KIND>-<slug>.md`, where the slug is the ticket file's slug, with the body `# <ticket title>` and a trailing newline. When a document of that kind already exists, its path is printed and nothing is written.
- `KIND` must match `^[a-z][a-z0-9]*$` (no hyphen, so the file name splits back into code, kind and slug) and must not be `ticket` or `comment`.
- When the kind is in `local_kinds`, Diskette first makes sure the project's `.gitignore` (beside `.diskette/`) has the lines `/<root>/**/<KEY>-[0-9][0-9][0-9][0-9]-<KIND>-*.md` and the same with five and six digits, creating the file or appending the lines as needed. Anchoring the kind to the code means a ticket, document or comment whose name only contains the word (a ticket titled "Show a progress bar") is never ignored. With `root: .` the prefix is `/`. `init` does the same for each of its `local_kinds`.

### show

`diskette show CODE` adds rows to its field table, after `hash` and before the body:

- one row per link, named by the kind in words (`blocks`, `blocked by`, `relates`, `duplicates`, `duplicated by`), with the value `<code> <title>`, or the code alone when that ticket does not exist;
- one row per document, named by its kind, with its path as the value;

and after the body a `Comments` section with each comment as `<author>  <created>  <id>` followed by its text, replies indented two spaces under the comment they answer, in file name order.

`show --json` adds three arrays to the ticket object: `links` (`{kind, code, title}`, with `title` left out when the other ticket does not exist), `docs` (`{kind, path}`) and `comments` (`{id, author, created, reply_to, path, body}`, with `reply_to` only on a reply). A comment file that does not parse is listed with its raw text as the body and no author. Docs and comments are read from the ticket folder on each call and are not indexed.

### Domain and packages

- `config`: `Member` and `Config.Team` replace the roster names; `AddMember` edits `config.yml` through the node API; `Local` reads and writes `local.yml`.
- `store`: `Doc` gains `GetLinks` and `SetLinks` for the `links` map. Comment and document file names and parsing are in a new `content.go`.
- `index`: the `links` table, filled on each upsert, and `Links(code)` returning both directions.
- `domain`: `Me`, `SetMe`, `Team`, `AddMember`, `Comment`, `Comments`, `Link`, `Unlink`, `Doc`, `Docs`, and `Show` returning the detail shape. Every write goes through `mutate`.
- `api`: `Member`, `Link`, `DocFile`, `Comment` and `Detail` (a `Ticket` plus the three arrays).
- `cli`: `whoami`, `team` (with `list` and `add`), `comment`, `link`, `unlink` and `doc`, and the new `show` output.

## Testing

TDD, happy paths plus a test where one guards an invariant. Real temp directories and SQLite, no mocks.

- `config`: `AddMember` keeps comments and order and copies the previous entry's style; me falls back from `local.yml` to the git email.
- `store`: links round-trip through the frontmatter in kind order and drop empty kinds.
- `index`: a link written on A shows on B as its inverse after a refresh.
- `domain`: comment file name, collision and reply validation; mention validation skips email addresses and code; link, duplicate link, `relates` both ways and unlink; doc creation, the existing-doc case and the `.gitignore` line for a local kind; reporter set from me.
- `cli`: a `content.txtar` testscript drives `whoami`, `team`, `comment`, `link`, `unlink`, `doc` and `show` against the built binary.

## Out of scope

Editing and deleting comments (DEV-0004), indexing and searching comments, `@mention` notifications, Gravatar avatars (DEV-0004), `--as` on the CLI, removing or renaming team members, and the MCP tools (DEV-0003).

## Acceptance Criteria

1. A comment, a reply, a link and a spec added through the CLI appear as files in the ticket folder and in `diskette show` and `show --json`, with the inverse link shown on the other ticket.
2. `diskette whoami` reports the handle from `local.yml`, else from the git email; `new` records it as `reporter` and `comment` as `author`.
3. `diskette team add` and `team list` manage the team, and `config.yml` keeps its comments and field order.
4. An unknown handle in `--assignee`, `whoami HANDLE` or a comment mention exits 2 with `not on the team` and a suggestion.
5. `doc CODE progress` adds the gitignore line, so `git status` does not list the progress file.
6. The suite passes on Linux, macOS and Windows.

## Verification Plan

**VP-1: Content as files (AC 1)**
- Preconditions: a built binary and an initialised temp git repo with two tickets and the git user on the team.
- Expectations: `comment`, a reply with `--reply-to`, `link A blocks B` and `doc A spec` each add or change exactly the files described in this spec.
- Verified when: `git status --porcelain` after each command lists exactly those files, `diskette show A` prints the link, the spec and both comments with the reply indented, and `diskette show B --json` has `{"kind":"blocked-by","code":A}` in `links`.

**VP-2: Identity and team (AC 2, AC 3, AC 4)**
- Preconditions: the same repo, with a comment line added by hand to `config.yml`.
- Expectations: `whoami` falls back to the git email, `whoami claude` after `team add claude --agent` switches me, and the next ticket and comment carry `claude`; unknown handles are refused.
- Verified when: `team add` leaves the hand-written comment in `config.yml`, `whoami --json` shows `"source":"git"` then `"source":"set"`, the new ticket has `reporter: claude`, and `diskette new X --assignee adaa`, `diskette whoami cluade` and `diskette comment A 'ping @cluade'` each exit 2 with `not on the team` and `did you mean`.

**VP-3: Local kinds stay out of git (AC 5)**
- Preconditions: the same repo with everything committed.
- Expectations: `doc A progress` writes the progress file, which the `.gitignore` lines leave out of git.
- Verified when: `git status --porcelain` lists nothing, since `init` already wrote the lines for `progress`; `git check-ignore` matches the progress file; and a ticket titled "Show a progress bar" is not ignored.

**VP-4: Cross-platform suite (AC 6)**
- Preconditions: the branch pushed.
- Expectations: the `ci` workflow runs gofmt, vet, test and build.
- Verified when: the `ci` run on the branch head is green on `ubuntu-latest`, `macos-14` and `windows-latest`.
