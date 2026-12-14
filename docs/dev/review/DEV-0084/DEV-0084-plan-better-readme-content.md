# Better README content

**Goal:** Fill the gaps between today's README and the ticket's list, so a newcomer can go from a fresh clone to a running board with their first ticket, and an agent connected over MCP, with every command running as written.

**Architecture:** The README was rewritten piecemeal after the ticket was filed (the logo, badges, features, four screenshots, `make install`, Configuration and Teams are in), so this is an audit and a fill. One file changes, `README.md`. The existing sections stay as written except where a row of the audit table below changes them.

**Tech stack:** GitHub-flavored Markdown, the `diskette` CLI built from this branch, Claude Code 2.1.347 for the MCP commands.

## Global constraints

- Only `README.md` changes. No Go, web, Makefile or workflow change.
- No test is added (CLAUDE.md, Testing effort: documentation).
- Features that ship today are described as working; planned ones appear only under the new Planned section, named as planned.
- Every command the README shows runs as written in the rehearsal, and every output block is copied from the running build, never predicted.
- Code, commands and output go in fenced blocks, one command per line; inline backticks hold a single name only (a file, a command name, a flag, a key). A `&&` chain is split into lines.
- No em dash or en dash. No negative parallelism ("X, not Y", "rather than", "not just"). No dead spatial metaphor (a section does not "live", "sit" or "land"). US spelling. Never hard-wrap: one paragraph per line.
- No reference to this repository's own tickets, sprints, phases or tasks in `README.md` or in the commit message. Example codes in a scratch project (`DEV-0001`, `SPRINT-0001`) are product examples and stay. The commit is a Conventional Commits subject only, with no trailer and no attribution of any kind.

## Audit

What the ticket asks for, and what today's `README.md` has:

| Ticket item | Today | Change |
|---|---|---|
| What Diskette is and who it is for | The bold tagline says what it is; nothing says who it is for | Add one sentence to the header paragraph: developers and teams who keep their work in git, and the AI agents working in the same repository |
| Screenshot and logo | Logo and four screenshots | Unchanged |
| Install from source, release binaries once published | `make install`, `BINDIR`, the `sudo install` route and `make uninstall`; no `git clone` step | Add the clone and `cd` before `make install`, and name git, make, Go 1.26 and Node.js 22 with npm as prerequisites. Keep "no published release yet" |
| Quick start: init, new, list, serve | init, new, serve; no `list` | Add `diskette list` after `diskette new`, and show the output of `new` and `list` copied from the build |
| How tickets are stored | One feature bullet | New section, How tickets are stored |
| A tour of the main commands | One feature bullet and "Every command lists its flags with `--help`" | New section, Commands, a table |
| Connecting an AI agent, with a client configuration example | `claude mcp add diskette -- diskette mcp --as claude`, which fails as written in a new project: `error: claude is not on the team` | New section, Connect an AI agent |
| Contributing: tests, linters, `make hooks` | A Development section with the Go and web tests, `make dev`, the web lint, `make build` and `make hooks` | Rename to Contributing and add the checks CI runs that it lacks |
| Only shipped features, planned ones named as planned | No planned feature is named | New section, Planned |
| Keep Why Go and its spike link | Dropped in commit `6db671d3` | Restore the section |

## Code grounding

- Modify: `README.md`: the header paragraph, the nav line, Getting started, Development (renamed Contributing); new sections Connect an AI agent, How tickets are stored, Commands, Planned and Why Go.
  - Reuse: the Why Go paragraph of `git show cd39dbd1:README.md`, its numbers checked against `docs/wiki/go-static-binary-spike.md`; the command list and one-line descriptions of `./diskette --help`, `./diskette sprint --help` and `./diskette team --help`; the CI checks in `.github/workflows/ci.yml` (`gofmt`, `go vet ./...`, `npm run lint:rules`); the pre-push hook `.githooks/pre-push`, which needs `web/node_modules`.
  - Tests: none, under Testing effort.
  - Layers: none change. The facts come from `internal/cli` (`diskette mcp` refuses a handle missing from the team through `checkHandle` in `internal/domain/validate.go`; `diskette init` writes the layout through `config.InitAt` in `internal/config/config.go`).

## Phase 1: A README a newcomer can follow

One slice: the README edit and its fresh-clone rehearsal, which proves the ticket's Done when.

### Task 1: Write the missing sections

**Kind:** peripheral (documentation)
**Breaking cases:** a reader in a new project registers the agent before adding it to the team (targets the `claude is not on the team` refusal the current command hits); a client that starts the stdio server outside the project folder, such as Claude Desktop, finds no `.diskette/config.yml` (targets the missing project; the HTTP route with a token covers it)

**Files:**

- Modify: `README.md`

- [x] **Step 1: Header.** Keep the logo, badges and bold tagline. After the tagline's second sentence, add one sentence saying who Diskette is for: developers and teams who keep their work in git, and the AI agents working in the same repository.

- [x] **Step 2: Nav line.** List the sections in their new order: Features · Screenshots · Getting started · AI agents · How tickets are stored · Commands · Configuration · Teams · Planned · Contributing · Why Go · License. Each link's anchor matches GitHub's slug of its heading (`#connect-an-ai-agent`, `#how-tickets-are-stored`).

- [x] **Step 3: Getting started.** Order: prerequisites, install, first project, uninstall.
  - Prerequisites sentence: git, make, Go 1.26 and Node.js 22 (the version in `.nvmrc`) with npm. Keep "Diskette has no published release yet, so build it from source."
  - Install block, before the existing `make install` paragraph:

    ```bash
    git clone https://github.com/lioneil/diskette.git
    cd diskette
    make install
    ```

  - Keep the `make install` paragraph, the `BINDIR` example and the `make release` with `sudo install` example as written.
  - First project, in the folder of the repository that will hold the tickets: `diskette init --key DEV`, then `diskette new "Show the sprint goal on the board"`, then the new `diskette list`, then `diskette serve --open`. After `new` and after `list`, a fenced block with the output, copied from the build. Today's build prints, for `new`:

    ```
    DEV-0001	docs/dev/backlog/DEV-0001/DEV-0001-ticket-show-the-sprint-goal-on-the-board.md
    ```

    and for `list`:

    ```
    ID        P  STATUS   ASSIGNEE  TITLE
    DEV-0001  3  backlog            Show the sprint goal on the board
    ```

  - After `serve --open`, one sentence: the board opens at the address `serve` prints, `http://127.0.0.1:7700` unless that port is taken, and Ctrl+C stops it.
  - Move the `claude mcp add` line and the "Or simply ask your AI agent!" paragraph out of Getting started into Connect an AI agent (Step 4), keeping that paragraph's words.
  - Replace "Every command lists its flags with `--help`." with nothing here; the Commands section (Step 6) says it.
  - Keep the uninstall paragraph and both uninstall blocks at the end of the section.

- [x] **Step 4: Connect an AI agent**, a new section after Getting started.
  - The agent acts as a team handle, and `diskette mcp` refuses a handle missing from the team. Add it once per project:

    ```bash
    diskette team add claude --agent --name Claude
    ```

  - Claude Code, run in the project folder:

    ```bash
    claude mcp add diskette -- diskette mcp --as claude
    ```

  - Other clients that start the server in the project folder read the same `mcpServers` shape. Give the JSON that `claude mcp add --scope project diskette -- diskette mcp --as claude` writes to the project's `.mcp.json`, copied from the file the command writes:

    ```json
    {
      "mcpServers": {
        "diskette": {
          "command": "diskette",
          "args": ["mcp", "--as", "claude"]
        }
      }
    }
    ```

  - One sentence on why the folder matters: `diskette mcp` finds the project from the folder it starts in, so a client that starts servers elsewhere, such as Claude Desktop, connects over HTTP.
  - Over HTTP: while `diskette serve` runs, `/mcp` serves the same tools to an agent that sends the handle's token. Print the token, then register the server:

    ```bash
    diskette mcp token claude
    claude mcp add --transport http diskette http://127.0.0.1:7700/mcp --header "Authorization: Bearer TOKEN"
    ```

    with one sentence saying TOKEN is the printed token, and that `serve` reads the team when it starts, so it is restarted after a `team add`.
  - Then the "Or simply ask your AI agent!" paragraph, as written today.

- [x] **Step 5: How tickets are stored**, a new section after Connect an AI agent.
  - One paragraph: each ticket is a folder named by its code under its column's folder in `docs/dev/`, holding the ticket's markdown file and its documents (`diskette doc DEV-0001 spec` adds a spec beside it). Moving a ticket moves its folder, so git shows the move in the same commit as the code.
  - A tree, from a project after `init`, `new` and a sprint, one entry per line with a short comment:

    ```
    .diskette/
      config.yml        shared settings, in git
      sequence          the last code of each key, in git
      team.yml          the people and agents, in git
      local.yml         this clone's handle, ignored by git
      state.sqlite      a local index, ignored by git
    docs/dev/
      backlog/
        DEV-0001/
          DEV-0001-ticket-show-the-sprint-goal-on-the-board.md
      todo/
      in-progress/
      review/
      done/
      archived/
      sprints/
        SPRINT-0001-first-sprint.md      (written by diskette sprint new "First sprint")
    ```

    Check each entry against the scratch project (`.diskette/.gitignore` today ignores `lock`, `*.sqlite*` and `local.yml`) and drop or rename any that the build does not write.
  - The ticket file's front matter, copied from the file `diskette new` wrote, with its body cut to its first heading:

    ```markdown
    ---
    title: Show the sprint goal on the board
    type: feature
    priority: Medium
    created: 2026-12-15T05:58:44+08:00
    updated: 2026-12-15T05:58:44+08:00
    ---

    ### Goal
    ```

  - One sentence: the files can be edited by hand, `diskette check` reports a problem in them, and `diskette reindex` rebuilds the local index from them.

- [x] **Step 6: Commands**, a new section after How tickets are stored. A two-column table, Command and What it does, one row per command of `./diskette --help`, grouped in this order: `init`, `import`; `new`, `show`, `list`, `find`, `edit`, `move`, `comment`, `link`, `unlink`, `doc`, `delete`, `renumber`; `sprint`, `team`, `whoami`; `serve`, `mcp`; `check`, `doctor`, `reindex`. Each description is the command's help line, shortened where it runs long. After the table, the two lines that find the rest:

  ```bash
  diskette --help
  diskette new --help
  ```

  with one sentence: every command lists its flags with `--help`, and `--json` prints any command's answer as JSON.

- [x] **Step 7: Planned**, a new section after Teams. One sentence that these are planned and not in the binary yet, then a list:
  - Release builds for Linux, macOS and Windows, and a one-line install script.
  - Writing and editing comments from the board (today the board shows them, and `diskette comment` and the MCP tools write them).
  - A wiki of linked pages beside the tickets, with history and search.
  - A burndown chart for the active sprint and a report of committed and completed points.
  - Each epic's progress on the board, with a filter to one epic.
  - `diskette update`, which updates the binary in place.
  - Later: an AI chat on the board with your own API key.

- [x] **Step 8: Contributing.** Rename the Development heading to Contributing and keep its content. Add, in this order with the existing blocks:
  - before the web tests, the install of the web dependencies, which the web tests and the pre-push hook need (`make install` already ran it):

    ```bash
    npm --prefix web ci
    ```

  - after `go test ./...`, the two Go checks CI runs:

    ```bash
    go vet ./...
    gofmt -l $(go list -f '{{.Dir}}' ./...)
    ```

    with one sentence that `gofmt` prints nothing when every file is formatted.
  - after the web lint, the lint rules' own tests:

    ```bash
    npm --prefix web run lint:rules
    ```

  - a closing paragraph: pull requests follow `.github/pull_request_template.md`, and commit subjects follow Conventional Commits.

- [x] **Step 9: Why Go**, a new section after Contributing, before License. Restore the paragraph from `git show cd39dbd1:README.md`, its numbers checked against `docs/wiki/go-static-binary-spike.md` and corrected where they differ, with its link to `docs/wiki/go-static-binary-spike.md`.

- [x] **Step 10: Prose pass.** Reread every string in `README.md`, the kept sections included, against the Global constraints above (the `prose` skill's tells, no em dash, no negative parallelism, no dead spatial metaphor). One sentence shape per role: each command block is introduced by a sentence saying what to do.

- [x] **Step 11: Commit.** `git add README.md`, then:

  ```
  git commit -m "docs: rewrite the README for a newcomer"
  ```

### Testing

- [x] **Unit** · N/A: documentation only, no code changes.
- [x] **Feature** · N/A: documentation only, no code changes.
- [x] **Verification** · The ticket's Done when: a reader who has never seen Diskette follows the README from a fresh clone to a running board with their first ticket, and every command it shows runs as written. Tick only after the Manual below passes.
  - Done when: pass. Manual driven 2026-12-15 from a local clone of the branch: every step passed, then steps 1 to 8 re-driven after the review fixes, all passed (stdio and HTTP MCP connected). The public clone URL answers once the repository is public; until then `git ls-remote` on it asks for credentials.

##### Manual *(covers the ticket's Done when)*

Run in a scratch home so nothing touches the real `~/.local/bin`, the Claude Code config or the source repository. `CLAUDE_CONFIG_DIR` is set in this shell and overrides `HOME` for Claude Code, so both are pointed at the scratch home. `S` is a new empty folder in the scratchpad.

1. Make the scratch home and point the caches at the real ones, so the build downloads nothing twice:

   ```
   mkdir -p "$S/home" "$S/work"
   export GOMODCACHE="$(go env GOMODCACHE)" GOCACHE="$(go env GOCACHE)" npm_config_cache="$(npm config get cache)"
   export HOME="$S/home" CLAUDE_CONFIG_DIR="$S/home/.claude"
   cd "$S/work"
   ```

2. Run the Getting started install block as written. If the clone of `https://github.com/lioneil/diskette.git` is refused because the repository is still private, clone `/storage/development/lioneil/diskette` at this branch in its place and record that the URL step waits for the repository to go public. Expect `make install` to print `Installed <S>/home/.local/bin/diskette` and the PATH hint.
3. Put the scratch bin first on `PATH` (`export PATH="$S/home/.local/bin:$PATH"`), so `diskette` is the build just installed.
4. From the clone, run the README's first-project block (`cd ..`, `mkdir my-project`, `cd my-project`, `git init`, `diskette init --key DEV`), then its `new` command and `diskette list`. Expect the output blocks the README shows, character for character apart from the dates.
5. Run `diskette serve --open` in the foreground, with `BROWSER=true` so no window opens. Expect it to print the address the README names; fetch it with `curl -s` and expect HTML; stop it with Ctrl+C (SIGINT).
6. Run the Connect an AI agent commands in order: `diskette team add claude --agent --name Claude`, the `claude mcp add` stdio line, then `claude mcp add --scope project diskette -- diskette mcp --as claude` in a second project folder and compare its `.mcp.json` with the README's JSON. Expect `claude mcp list` in the first project to report `diskette` connected.
7. Start `diskette serve` in the foreground again. In the first project, run the README's `claude mcp remove diskette`, then `diskette mcp token claude` and the README's HTTP `claude mcp add` with the printed token and the address `serve` printed. Expect `claude mcp list` to report `diskette` connected over HTTP. Stop the server.
8. Compare the How tickets are stored tree and front matter with the project folder's files (`find . -path ./.git -prune -o -print`).
9. Run each Contributing command in the clone from step 2. Expect `go test ./...`, `go vet ./...`, the web tests, the lint and `lint:rules` to pass, and `gofmt -l` to print nothing.
10. Run `make uninstall` in the clone. Expect `Removed <S>/home/.local/bin/diskette`; run it again and expect `No diskette in <S>/home/.local/bin`.
11. Open every link and image path in `README.md` relative to the repository root and expect each file to exist; check each nav anchor against its heading's GitHub slug.
12. Cleanup: `rm -rf "$S"`.

## User Testing Guide

*Rehearsed 2026-12-15: driven once, 0 steps corrected and re-driven.*
*Needs you: Walkthrough steps 1 to 3, opening the private page in a signed-in browser, clicking the nav links and reading Getting started rendered.*

### Setup

1. The branch `chore/DEV-0084-better-readme-content` is pushed, so GitHub renders its README at https://github.com/lioneil/diskette/blob/chore/DEV-0084-better-readme-content/README.md. To push it again after a change, run in the repository:

   ```
   git push origin chore/DEV-0084-better-readme-content
   ```

### Walkthrough *(covers the ticket's Done when)*

1. Open https://github.com/lioneil/diskette/blob/chore/DEV-0084-better-readme-content/README.md.
2. Read the header and the nav line. Expect one sentence saying who Diskette is for, and each nav link to jump to its section.
3. Read Getting started from the top. Expect the clone, `make install`, a new `my-project` repository with `diskette init --key DEV`, `diskette new`, `diskette list` with its output, and `diskette serve --open`, in that order.
4. Read Connect an AI agent. Expect `diskette team add claude --agent --name Claude` before the `claude mcp add` line, the `.mcp.json` example, and the HTTP route with `diskette mcp token claude`, used in place of the stdio server.
5. Read How tickets are stored. Expect the folder tree and the front matter example.
6. Read Commands. Expect one row per command, and `diskette --help` after the table.
7. Read Planned. Expect release builds, the install script, comments from the board, the wiki, the burndown and report, an Epics page with `parent=` in `diskette list`, `diskette update`, and later the AI chat, each named as planned.
8. Read Contributing and Why Go. Expect the test, vet, format and lint commands, `make hooks`, and the Go spike numbers with their link.

### Cleanup

1. Nothing to clean up: the walkthrough only reads the page.
