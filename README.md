<div align="center">

<img src="docs/assets/img/logo.png" alt="Diskette" width="560">

<br />
<br />

[![License: GPL-3.0-only](https://img.shields.io/badge/license-GPL--3.0--only-blue)](LICENSE)
![Go 1.26](https://img.shields.io/badge/Go-1.26-00ADD8)
![Vue 3](https://img.shields.io/badge/Vue-3-42B883)
![MCP](https://img.shields.io/badge/MCP-server-705393)
[![Latest release](https://img.shields.io/github/v/release/lioneil/diskette?include_prereleases)](https://github.com/lioneil/diskette/releases)

<p><strong>A local-first issue tracker that keeps its tickets as markdown files in your git repo.</strong> It gives developers who manage their work in Git a kanban board, sprints, and a backlog, while its CLI and MCP server let AI agents work alongside them using the same tickets.</p>

</div>

<div align="center">

[Features](#features) · [Screenshots](#screenshots) · [Installation](#installation) · [Usage](#usage) · [Connect an AI agent](#connect-an-ai-agent) · [How tickets are stored](#how-tickets-are-stored) · [Commands](#commands) · [Configuration](#configuration) · [For Single Developer](#for-single-developer) · [For Teams](#for-teams) · [Planned](#planned) · [Development](#development) · [License](#license)

</div>

## Features

- **Tickets are files.** Each ticket is a markdown file with its specs, plans and documents in its own folder, so a ticket is reviewed, branched and merged with the code it describes.
- **A web board in the binary.** `diskette serve` opens a kanban Board, a Planning page for sprints and the backlog, and a Tickets page with filters and sorting. The Planning page's Epics card shows each epic's progress, and an Epic filter narrows the Board, Tickets and Planning pages to one epic. Changes from the CLI, an agent or another browser appear live.
- **A system tray.** `diskette up` also starts a tray icon in the Linux panel, the macOS menu bar or the Windows taskbar, whose menu opens, copies the link of, stops and starts boards.
- **Themes.** The board follows your computer's light or dark setting, or you pick Light or Dark, or Retro Light or Retro Dark, whose colors come from the diskette logo.
- **Sprints.** Plan, start and complete sprints from the CLI or the Planning page, and select several tickets to move them together. Projects that do not use sprints turn them off.
- **A CLI for everything.** `new`, `edit`, `move`, `link`, `comment`, `list`, `show` and `sprint` cover the board from a terminal, and `--json` gives every command a machine-readable answer.
- **An MCP server for AI agents.** `diskette mcp` serves the tickets to an agent on stdin and stdout, and `diskette serve` offers the same tools over HTTP.
- **Built for teams.** Ticket codes are reserved on the git remote, so two clones never give out the same code, and `diskette doctor --fix` repairs what a merge leaves behind.

### Screenshots

<table>
  <tr>
    <td width="50%">
      <a href="docs/assets/img/screenshots/board.png"><img src="docs/assets/img/screenshots/board.png" alt="The board with tickets in lanes" width="100%"></a>
      <br>
      <sub>The board: tickets in lanes, filtered by type, priority, assignee and label.</sub>
    </td>
    <td width="50%">
      <a href="docs/assets/img/screenshots/ticket.png"><img src="docs/assets/img/screenshots/ticket.png" alt="A ticket open beside the board" width="100%"></a>
      <br>
      <sub>A ticket opens beside the board with its fields, its markdown body and its comments.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="docs/assets/img/screenshots/planning.png"><img src="docs/assets/img/screenshots/planning.png" alt="The Planning page with sprints and epics" width="100%"></a>
      <br>
      <sub>Planning: the active and planned sprints with their progress, and the epics beside them.</sub>
    </td>
    <td width="50%">
      <a href="docs/assets/img/screenshots/tickets.png"><img src="docs/assets/img/screenshots/tickets.png" alt="The Tickets page, a sortable table" width="100%"></a>
      <br>
      <sub>Tickets: every ticket in one table, with filters and sortable columns.</sub>
    </td>
  </tr>
</table>

<table>
  <tr>
    <td width="33%">
      <a href="docs/assets/img/screenshots/board-light.png"><img src="docs/assets/img/screenshots/board-light.png" alt="The board in the Light theme" width="100%"></a>
      <br>
      <sub>The board in the Light theme.</sub>
    </td>
    <td width="33%">
      <a href="docs/assets/img/screenshots/board-dark.png"><img src="docs/assets/img/screenshots/board-dark.png" alt="The board in the Dark theme" width="100%"></a>
      <br>
      <sub>The board in the Dark theme.</sub>
    </td>
    <td width="33%">
      <a href="docs/assets/img/screenshots/board-retro-dark.png"><img src="docs/assets/img/screenshots/board-retro-dark.png" alt="The board in the Retro Dark theme" width="100%"></a>
      <br>
      <sub>The board in the Retro Dark theme.</sub>
    </td>
  </tr>
</table>

## Installation

On Linux and macOS, run:

```bash
curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/main/install.sh | sh
```

On Windows, run in PowerShell:

```powershell
irm https://raw.githubusercontent.com/lioneil/diskette/main/install.ps1 | iex
```

The script downloads the latest release for your system, checks it against the release's `checksums.txt` and installs `diskette` in `~/.local/bin`, or in `%LOCALAPPDATA%\Programs\diskette` on Windows. It changes no shell profile and no `PATH`, and when the folder is not on your `PATH`, it prints the folder to add. Run it again to upgrade.

Once diskette is installed, it upgrades itself:

```bash
diskette self-update
```

It installs the latest release at the path you run it from, after checking the archive against the release's `checksums.txt`, and leaves the old diskette in place when anything fails. The `--version` flag installs a named release, such as `0.3.0-rc.1`, an older one included. After an update, boards started with `diskette up` or from the tray restart at the same address with the same write access, and the tray restarts itself, as it does after an upgrade with `install.sh` or `make install`. A board run with `diskette serve` in a terminal and an agent's `diskette mcp` keep the old version until you restart them. An upgrade with `install.sh` or `make install` restarts no boards: they take the new version when stopped with `diskette down` and started with `diskette up`.

Diskette tells you when a newer release is out, in `diskette --version`, when `diskette serve` starts and in the web board's About window. To find out, a command you run in a terminal asks GitHub for the latest release at most once every 24 hours, in the background. CI jobs, `diskette mcp` and commands whose error output goes to a file or a pipe never ask. To turn the check and the notice off, set `DISKETTE_NO_UPDATE_CHECK` in your shell profile:

```bash
export DISKETTE_NO_UPDATE_CHECK=1
```

On Windows, set it in your PowerShell profile:

```powershell
$env:DISKETTE_NO_UPDATE_CHECK = "1"
```

Tab completes commands, flags, ticket codes, columns, handles and sprints once your shell loads diskette's completion script. Add the line for your shell to its startup file; `diskette completion <shell> --help` describes other ways to load the script.

For bash, in `~/.bashrc`, which needs the `bash-completion` package:

```bash
source <(diskette completion bash)
```

For zsh, in `~/.zshrc`, after `compinit`:

```zsh
source <(diskette completion zsh)
```

For fish, in `~/.config/fish/config.fish`:

```fish
diskette completion fish | source
```

For PowerShell, in your PowerShell profile:

```powershell
diskette completion powershell | Out-String | Invoke-Expression
```

Two environment variables change what the install script does:

- `DISKETTE_VERSION` installs that version, such as `0.1.0`, in place of the latest one.
- `DISKETTE_INSTALL_DIR` installs in that folder.

On Linux and macOS, set them on the `sh` side of the pipe:

```bash
curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/main/install.sh | DISKETTE_VERSION=0.1.0 sh
```

On Windows, set them before the command:

```powershell
$env:DISKETTE_INSTALL_DIR = "C:\Tools\diskette"
irm https://raw.githubusercontent.com/lioneil/diskette/main/install.ps1 | iex
```

To remove Diskette, delete what the script installed:

```bash
diskette tray --login off
rm ~/.local/bin/diskette
```

```powershell
Remove-Item "$env:LOCALAPPDATA\Programs\diskette" -Recurse
```

The script also writes a launcher for the tray, so a search of your apps finds Diskette: a desktop file and icons under `~/.local/share` on Linux, `~/Applications/Diskette.app` on macOS, and a Diskette shortcut in the Start menu on Windows. To remove only the launcher and the login entry, and keep the binary, run:

```bash
curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/main/install.sh | sh -s -- --uninstall
```

```powershell
$env:DISKETTE_UNINSTALL = "1"
irm https://raw.githubusercontent.com/lioneil/diskette/main/install.ps1 | iex
```

Each release's archives and its `checksums.txt` are also on the [releases page](https://github.com/lioneil/diskette/releases).

### Building from Source

Building needs git, make, Go 1.26 and Node.js 22 (the version in `.nvmrc`) with npm. Clone the repository and install:

```bash
git clone https://github.com/lioneil/diskette.git
cd diskette
make install
```

That builds the web board, embeds it in the binary and installs it in `~/.local/bin`. On Linux it also writes the desktop file and the icons under `~/.local/share`, which `make uninstall` removes. Ubuntu adds that folder to your `PATH` at login once it exists, so after the first install a new login finds `diskette`. On other systems, and until that login, the command prints how to add the folder when it is not on your `PATH`. To install in another folder, set `BINDIR`:

```bash
make install BINDIR="$HOME/.diskette"
```

To install for every user of the machine, build the release binary and copy it as root:

```bash
make release
sudo install -m 755 diskette /usr/local/bin/diskette
```

To remove the binary, run this, with the same `BINDIR` when you gave one:

```bash
make uninstall
```

When the folder holds no `diskette`, the command says so.

To remove the copy for every user of the machine:

```bash
sudo rm /usr/local/bin/diskette
```

## Usage

On a new or existing project:

```bash
diskette init
```

You may specify the default key for the project:

```bash
diskette init --key DEV
```

File a ticket:

```bash
diskette new "Show the sprint goal on the board"
```

It prints the new code and the path of the ticket's file:

```
DEV-0001	docs/dev/backlog/DEV-0001/DEV-0001-ticket-show-the-sprint-goal-on-the-board.md
```

In a repository with a remote, `new` reserves the code on the remote first, as [For Teams](#for-teams) describes.

`new` and `edit` take a ticket's fields as flags, many with a one-letter form:

```bash
diskette new "Fix the login form" -t bug -p High -l web
```

List the tickets:

```bash
diskette list
```

It prints one row per ticket:

```
ID        P  STATUS   ASSIGNEE  TITLE
DEV-0001  3  backlog            Show the sprint goal on the board
DEV-0002  2  backlog            Fix the login form
```

Open the web board in your browser:

```bash
diskette serve --open
```

The board opens at the address `serve` prints, `http://localhost:7700` unless that port is taken.

To keep the terminal, start the board in the background with `diskette up`. It prints the same address and the path of its log. `diskette boards` lists every board running on this machine, and `diskette boards --all` adds the folders served before. `diskette down` stops this project's board, and `diskette down --all` stops every one. `diskette forget` removes a folder from the list of folders served before.

```bash
diskette up
```

```bash
diskette boards
```

```bash
diskette down
```

`diskette up` also starts a system tray, once the board answers: one Diskette icon in the Linux panel, the macOS menu bar or the Windows taskbar. A left click opens its menu, which lists each running board with Open, Copy link and Stop, and under Not running the folders you served before with Start and Remove. The menu follows a board that starts or stops from a terminal within a few seconds. The tray checks an entry when you click it, and removes one whose board or folder is gone. Tick Start at login in the menu, or run `diskette tray --login on`, and the tray starts when you log in; untick it, or run `diskette tray --login off`, to turn it off. One tray runs per user, and a second one says so and exits. After `self-update`, `install.sh` or `make install` replaces diskette, the tray restarts itself on the new version. A Linux session with no display, such as an SSH login, gets no tray.

Start the tray by hand:

```bash
diskette tray
```

Skip it for one run:

```bash
diskette up --no-tray
```

On GNOME, the panel has no tray, so install the AppIndicator extension to see the icon. The [tray page](docs/wiki/tray.md) has the details for each system.

## Connect an AI agent

An agent acts as a team handle, and `diskette mcp` refuses a handle that is not on the team. Add the handle once per project:

```bash
diskette team add claude --agent --name Claude
```

Register the server with Claude Code, run in the project folder:

```bash
claude mcp add diskette -- diskette mcp --as claude
```

Many clients that start the server in the project folder read the same `mcpServers` shape. Running the same `claude mcp add` with the `--scope project` flag writes this `.mcp.json`:

```json
{
  "mcpServers": {
    "diskette": {
      "type": "stdio",
      "command": "diskette",
      "args": [
        "mcp",
        "--as",
        "claude"
      ],
      "env": {}
    }
  }
}
```

An agent that cannot start `diskette mcp` in the project folder, or one on another machine, connects over HTTP to a running `diskette serve`, whose `/mcp` serves the same tools to an agent that sends the handle's token. If you registered the stdio server in this project, remove it first, since the two share the name:

```bash
claude mcp remove diskette
```

Print the token, then register the HTTP server with Claude Code in its place:

```bash
diskette mcp token claude
claude mcp add --transport http diskette http://localhost:7700/mcp --header "Authorization: Bearer TOKEN"
```

Replace TOKEN with the printed token, and use the address `serve` prints when it is not port 7700. `serve` reads the team when it starts, so restart it after a `team add`.

**Or simply ask your AI agent!** Tell it to set diskette up, and start using it today!

## How tickets are stored

Each ticket is a folder named by its code, inside the folder of its column in `docs/dev/`. The folder holds the ticket's markdown file and its documents: `diskette doc DEV-0001 spec` adds a spec beside it. Moving a ticket moves its folder, so git shows the move in the same commit as the code.

This is a project after `init`, `whoami`, one ticket with a spec, and one sprint:

```
.diskette/
  config.yml        shared settings, in git
  sequence          the last code of each key, in git
  team.yml          the people and agents, in git
  local.yml         this clone's handle, written by diskette whoami, ignored by git
  state.sqlite      a local index, ignored by git
docs/dev/
  .gitignore              keeps each ticket's artifacts, sdd and progress folders out of git
  backlog/                a folder for each column
    DEV-0001/             one folder for each ticket
      DEV-0001-ticket-show-the-sprint-goal-on-the-board.md    the ticket
      DEV-0001-spec-show-the-sprint-goal-on-the-board.md      its spec
  todo/
  in-progress/
  review/
  done/
  archived/
  sprints/
    SPRINT-0001-first-sprint.md    written by diskette sprint new
```

`init` also writes `.gitattributes` at the repository root, for the merge driver of `.diskette/sequence`, and `docs/dev/.gitignore`, which keeps every ticket's `artifacts/`, `sdd/` and `progress/` folders out of git. `diskette doc` adds the line for any other kind listed in `local_kinds` when it adds the first document of that kind. A column folder with one of those names would be ignored too. When the tickets folder is the repository root (`root: ./`), that file is the root `.gitignore`, and it gets only the lines for `progress/` and the other local kinds, so an `artifacts/` or `sdd/` folder elsewhere in the repository stays in git. A project made by an older diskette has a `/docs/dev/**/KIND/*` line in the root `.gitignore` for each local kind; `diskette check` reports it, and `diskette doctor --fix` moves it.

A ticket file starts with front matter, followed by a markdown body:

```markdown
---
title: Show the sprint goal on the board
type: feature
priority: Medium
created: 2026-12-15T06:02:48+08:00
updated: 2026-12-15T06:02:48+08:00
---

### Goal
```

You can edit the files by hand. Every command picks up a hand edit. `diskette check` reports a problem in the files, and `diskette reindex` rebuilds the local index if it is ever damaged.

## Commands

| Command | What it does |
|---|---|
| `init` | Make the current folder a diskette project |
| `import` | Turn the tracker layout in this folder into a diskette project |
| `new` | Create a ticket |
| `show` | Print a ticket's fields, links, documents, body and comments |
| `list` | List tickets |
| `find` | Print a ticket's column and path |
| `edit` | Change a ticket's fields or body |
| `move` | Move a ticket to a column, optionally to a place among its tickets |
| `comment` | Add a comment to a ticket |
| `link` | Record that a ticket blocks, relates to or duplicates another |
| `unlink` | Remove a link between two tickets |
| `doc` | Add a document such as a spec or plan to a ticket's folder |
| `delete` | Archive a ticket, or remove its folder with `--hard` |
| `renumber` | Give a ticket the next code |
| `sprint` | Plan, start and complete sprints |
| `team` | List the team or add to it |
| `whoami` | Print the handle this clone acts as, or set it |
| `serve` | Serve the web board on this machine |
| `up` | Start the board in the background |
| `boards` | List the boards running on this machine |
| `down` | Stop boards started by `up` or `serve` |
| `forget` | Remove folders from the list the tray offers to start |
| `tray` | Show the running boards in the system tray |
| `mcp` | Serve the tickets to an AI agent over MCP on stdin and stdout |
| `check` | Find problems in the ticket files and exit 1 when there is any |
| `doctor` | Find problems in the ticket files, and repair the ones with one right answer with `--fix` |
| `reindex` | Rebuild the index from the ticket files |
| `self-update` | Replace diskette with the latest release, or the release `--version` names |

Every command lists its flags with `--help`:

```bash
diskette --help
diskette new --help
```

`-C <dir>`, or `--dir <dir>`, runs any command as if it started in that folder, and relative paths such as the file for `--body-file` are read from there:

```bash
diskette -C ~/projects/shop list
```

On a terminal, the help and the output of the commands are colored. A pipe or a file gets plain text. `--no-color` turns color off for one run, and so does `NO_COLOR` set to any non-empty value:

```bash
diskette --no-color list
NO_COLOR=1 diskette list
```

## Configuration

A project's shared settings are in `.diskette/config.yml`, which git shares with the team. `sprints: false` turns sprints off for everyone: `diskette sprint off` and `diskette sprint on` change it, as do the Use sprints switch in the board's Settings and the MCP tool `settings_update`. Without the key, sprints are on. `serve.port` sets the port `diskette serve` starts from, 7700 without the key, and `--port` overrides it for one run.

While sprints are off, the web board hides its sprint UI: the Planning page with its sidebar row, G then P and the command palette's Go to Planning, the app bar's sprint chip, the Tickets page's Sprint filter, column and sort, the sprint code on cards, and the ticket's Sprint field. The Done column then shows the last 14 days. A `/planning` address opens the board. Sprints, their files and the sprint commands are unchanged, and turning sprints back on shows every part again.

On the web board, with a sprint active, the board shows only that sprint's tickets and its Done column shows every ticket done in the sprint. With no active sprint, the board shows every ticket, its Done column shows the last 14 days, and Show all done at its foot shows the rest.

## For Single Developer

Working alone, `diskette init` is all the setup a project needs. Without a git remote, diskette numbers tickets from `.diskette/sequence` alone. With a remote, each new ticket reserves its code there first, and setting `sequence.remote` to `off` in `.diskette/config.yml` skips that.

Diskette acts as you from the first command: the handle set with `diskette whoami HANDLE`, else the team member matching your git user, else a handle made from your git email or name, else your machine login. `diskette whoami` prints the handle and where it came from. `diskette init` puts your git user on the team when git has your email. To act as another handle, add it to the team and set it:

```bash
diskette team add ada --name "Ada Lovelace"
diskette whoami ada
```

## For Teams

In a git repository with a remote, diskette reserves each new ticket code on the remote before it writes the ticket, so two clones never give out the same code, whichever branch each is on. The counter is a hidden ref, `refs/diskette/sequence`, which a plain `git fetch` leaves alone. Diskette picks the current branch's upstream remote, then `origin`, then the only remote. `sequence.remote` in `.diskette/config.yml` names another remote, or `off` turns reservation off.

When the remote cannot be reached, diskette files the ticket from the local counter in `.diskette/sequence` and warns that the code is not reserved. If a teammate took the same code in the meantime, `diskette doctor` reports the duplicate after the merge, and `diskette doctor --fix` gives one of the two tickets a new code.

Run `diskette doctor --fix` once in each clone. It sets up the merge driver that resolves `.diskette/sequence` to the larger counter of each key, so a merge or a rebase in a clone resolves the file. `diskette init` and `diskette import` set it up in a new project.

A merge done on the server, such as GitHub's merge button, runs no merge driver, so a pull request can still show a conflict on `.diskette/sequence`. Merging the base branch into the branch locally resolves it.

Every teammate needs a diskette with this feature, since an older one mints codes without reserving them. The merge driver runs `diskette` from the PATH of the program that runs git, so a GUI client or an IDE without `diskette` on its PATH still shows the conflict. The commits of the hidden ref show in `git log --all` and in clients that list every ref.

## Planned

These features are planned and are not in the binary yet:

- Writing and editing comments from the board (today the board shows them, and `diskette comment` and the MCP tools write them).
- A wiki of linked pages beside the tickets, with history and search.
- A burndown chart for the active sprint and a report of committed and completed points.
- An Epics page that lists each epic with its tickets, and a `parent=` term for `diskette list`.
- Later: an AI chat on the board with your own API key.

## Development

Diskette is written in Go. The web board is a Vue 3 single-page app in `web/`, built with Vite and embedded in the binary. Run the Go tests:

```bash
go test ./...
```

Run the two Go checks CI runs:

```bash
go vet ./...
gofmt -l $(go list -f '{{.Dir}}' ./...)
```

`gofmt` prints nothing when every file is formatted.

Serve a demo project and the web board with hot reload at <http://localhost:5173>. The demo project is `.dev/demo`, seeded on the first run, and its API answers on port 7710, so a board you serve on 7700 keeps running. Pass `DIR=` to serve another project:

```bash
make dev
```

```bash
make dev DIR=/path/to/project
```

Install the web dependencies, which the web tests and the pre-push hook need (`make install` already did):

```bash
npm --prefix web ci
```

Run the web board's tests and linters:

```bash
npm --prefix web test
```

```bash
npm --prefix web run lint
```

Run the lint rules' own tests:

```bash
npm --prefix web run lint:rules
```

Build the binary with the web board embedded:

```bash
make build
```

Run `make hooks` once per clone. Before every push the hook checks the ticket files and lints the web board, and it refuses a direct push to `main` that changes anything outside `docs/`, `.diskette/` and the Markdown files at the root. Every other change goes through a pull request, which CI checks on Linux. A release is checked on Linux, macOS and Windows before it is built.

Dependabot opens its weekly updates as pull requests, and a patch or minor update merges by itself once the checks pass. `main` takes a pull request only when it is up to date, so when several updates arrive together, each one left behind after the first merge needs the Update branch button on its pull request, or this comment:

```
@dependabot rebase
```

Pull requests follow `.github/pull_request_template.md`, and commit subjects follow Conventional Commits.

## License

Diskette is licensed under the GNU General Public License v3.0 only ([`LICENSE`](LICENSE)).
