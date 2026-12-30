<div align="center">

<img src="docs/assets/img/logo.png" alt="Diskette" width="560">

<br />
<br />

[![License: GPL-3.0-only](https://img.shields.io/badge/license-GPL--3.0--only-blue)](LICENSE)
![Go 1.26](https://img.shields.io/badge/Go-1.26-00ADD8)
![Vue 3](https://img.shields.io/badge/Vue-3-42B883)
![MCP](https://img.shields.io/badge/MCP-server-705393)
[![Latest release](https://img.shields.io/github/v/release/lioneil/diskette?include_prereleases)](https://github.com/lioneil/diskette/releases)

<p><strong>A local-first issue tracker that keeps its tickets as markdown files in your git repo.</strong> Diskette gives developers who manage their work in Git a kanban board, sprints and a backlog. AI agents work on the same tickets through its CLI and MCP server.</p>

</div>

<div align="center">

[Features](#features) · [Screenshots](#screenshots) · [Installation](#installation) · [Usage](#usage) · [Sharing the board](#sharing-the-board) · [Connect an AI agent](#connect-an-ai-agent) · [How tickets are stored](#how-tickets-are-stored) · [Commands](#commands) · [Configuration](#configuration) · [Working alone](#working-alone) · [Working as a team](#working-as-a-team) · [Planned](#planned) · [Development](#development) · [License](#license) · [Wiki](https://github.com/lioneil/diskette/wiki)

</div>

## Features

- **Tickets are files.** Each ticket is a markdown file in its own folder, together with its specs, plans and documents. A ticket is reviewed, branched and merged with the code it describes.
- **A web board is included.** `diskette serve` opens a kanban Board, a Planning page for sprints and epics, and a Tickets page with filters and sorting. Changes from the CLI, an agent or another browser appear immediately.
- **The wiki is next to the tickets.** The Wiki page shows the markdown files in `docs/wiki/` with a tree of every page. Links between pages and tickets work in both directions, pages also link with `[[Name]]`, and edits on disk appear immediately. You can create, edit, rename and delete pages on the board or with `diskette wiki`, and agents write them over MCP.
- **The CLI covers the whole workflow.** You can create, edit, move, link and comment on tickets from a terminal, and manage sprints. Every command prints JSON with `--json`.
- **AI agents connect over MCP.** Each agent works on the same tickets under its own handle.
- **Sprints and epics are built in.** You can plan, start and complete sprints from the CLI or the Planning page, which also shows the progress of each epic. Sprints are optional.
- **Ticket codes are safe for teams.** Each code is reserved on the git remote, which prevents duplicates between clones.
- **A system tray manages your boards.** Its menu opens, starts and stops them on Linux, macOS and Windows.
- **There are four themes.** The board follows the light or dark setting of your computer by default. Retro Light and Retro Dark use the colors of the Diskette logo.

### Screenshots

<table>
  <tr>
    <td width="50%">
      <a href="docs/assets/img/screenshots/board.png"><img src="docs/assets/img/screenshots/board.png" alt="The Board in the Light theme, with tickets in the Todo, In progress, Review and Done lanes" width="100%"></a>
      <br>
      <sub>The Board shows the tickets of the active sprint in lanes.</sub>
    </td>
    <td width="50%">
      <a href="docs/assets/img/screenshots/ticket.png"><img src="docs/assets/img/screenshots/ticket.png" alt="A ticket open beside the Board, showing its fields and its markdown body" width="100%"></a>
      <br>
      <sub>A ticket opens beside the Board with its fields, description, links and comments.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="docs/assets/img/screenshots/planning.png"><img src="docs/assets/img/screenshots/planning.png" alt="The Planning page with an active sprint, a planned sprint and two epics" width="100%"></a>
      <br>
      <sub>The Planning page shows the progress of each sprint and epic.</sub>
    </td>
    <td width="50%">
      <a href="docs/assets/img/screenshots/tickets.png"><img src="docs/assets/img/screenshots/tickets.png" alt="The Tickets page, a table of every ticket" width="100%"></a>
      <br>
      <sub>The Tickets page lists every ticket in a table with filters and sorting.</sub>
    </td>
  </tr>
</table>

<table>
  <tr>
    <td width="33%">
      <a href="docs/assets/img/screenshots/board-dark.png"><img src="docs/assets/img/screenshots/board-dark.png" alt="The Board in the Dark theme" width="100%"></a>
      <br>
      <sub>The Board in the Dark theme.</sub>
    </td>
    <td width="33%">
      <a href="docs/assets/img/screenshots/board-retro-light.png"><img src="docs/assets/img/screenshots/board-retro-light.png" alt="The Board in the Retro Light theme" width="100%"></a>
      <br>
      <sub>The Board in the Retro Light theme.</sub>
    </td>
    <td width="33%">
      <a href="docs/assets/img/screenshots/board-retro-dark.png"><img src="docs/assets/img/screenshots/board-retro-dark.png" alt="The Board in the Retro Dark theme" width="100%"></a>
      <br>
      <sub>The Board in the Retro Dark theme.</sub>
    </td>
  </tr>
</table>

## Installation

On Linux and macOS:

```bash
curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/main/install.sh | sh
```

On Windows, in PowerShell:

```powershell
irm https://raw.githubusercontent.com/lioneil/diskette/main/install.ps1 | iex
```

The script installs the latest release in `~/.local/bin`, or in `%LOCALAPPDATA%\Programs\diskette` on Windows, after verifying its checksum. It does not change your `PATH`. If the folder is missing from your `PATH`, the script prints the folder to add. You can also download the archives from the [releases page](https://github.com/lioneil/diskette/releases).

To upgrade to the latest release:

```bash
diskette self-update
```

See [Installation](https://github.com/lioneil/diskette/wiki/Installation) in the wiki.

<details>
<summary><strong>Installing another version or in another folder</strong></summary>

<br>

The install script reads two environment variables:

- `DISKETTE_VERSION` is the version to install, such as `0.2.0`.
- `DISKETTE_INSTALL_DIR` is the folder to install in.

On Linux and macOS, set the variable after the pipe:

```bash
curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/main/install.sh | DISKETTE_VERSION=0.2.0 sh
```

On Windows, set the variable before the command:

```powershell
$env:DISKETTE_INSTALL_DIR = "C:\Tools\diskette"
irm https://raw.githubusercontent.com/lioneil/diskette/main/install.ps1 | iex
```

</details>

<details>
<summary><strong>Setting up tab completion</strong></summary>

<br>

Diskette completes commands, flags, ticket codes, columns, handles and sprints with the Tab key. To set it up, add the line for your shell to its startup file. `diskette completion <shell> --help` describes the other options.

For bash, add this to `~/.bashrc`. It requires the `bash-completion` package:

```bash
source <(diskette completion bash)
```

For zsh, add this to `~/.zshrc`, after `compinit`:

```zsh
source <(diskette completion zsh)
```

For fish, add this to `~/.config/fish/config.fish`:

```fish
diskette completion fish | source
```

For PowerShell, add this to your profile:

```powershell
diskette completion powershell | Out-String | Invoke-Expression
```

</details>

<details>
<summary><strong>How updates work</strong></summary>

<br>

`diskette self-update` verifies the checksum of the new release before it replaces the current one. If the update fails, the current version stays installed. To install a specific version, including an older one, use the `--version` flag. If you built Diskette from source, update it with `make install`.

After `diskette self-update`, the tray and the boards in the background restart on the new version. A board started with `diskette serve` and an agent that uses `diskette mcp` keep the old version until you restart them. After an upgrade with `install.sh`, `install.ps1` or `make install`, only the tray restarts. Restart the boards with `diskette down` and `diskette up`.

Diskette checks GitHub for a new release when you run a command in a terminal and while a board is running, at most once every 24 hours for the whole machine. It shows a notice in `diskette --version`, in `diskette serve` and in the About window of the board. The board also shows a dot on the user menu and a New version row in the menu and in Settings, which shows the update command. To turn off the check, set this variable in your shell profile:

```bash
export DISKETTE_NO_UPDATE_CHECK=1
```

On Windows, set it in your PowerShell profile:

```powershell
$env:DISKETTE_NO_UPDATE_CHECK = "1"
```

A tray started at login does not read your shell profile, and neither do the boards it starts. Diskette therefore remembers whether the variable was set for the last command you ran in a terminal, and boards follow that choice. After you change your profile, run a command such as `diskette --version` in a new terminal.

</details>

<details>
<summary><strong>Uninstalling</strong></summary>

<br>

On Linux and macOS:

```bash
curl -fsSL https://raw.githubusercontent.com/lioneil/diskette/main/install.sh | sh -s -- --uninstall
rm ~/.local/bin/diskette
```

On Windows:

```powershell
$env:DISKETTE_UNINSTALL = "1"
irm https://raw.githubusercontent.com/lioneil/diskette/main/install.ps1 | iex
Remove-Item "$env:LOCALAPPDATA\Programs\diskette" -Recurse
```

The script removes the app launcher and the login entry of the tray. The last line removes the binary.

</details>

### Building from source

You need git, make, Go 1.26, and Node.js 22 with npm. Clone the repository and install:

```bash
git clone https://github.com/lioneil/diskette.git
cd diskette
make install
```

This builds the web board and installs the binary in `~/.local/bin`. If the folder is missing from your `PATH`, the command prints how to add it. On Ubuntu, you only need to log in again.

<details>
<summary><strong>Other install options for a source build</strong></summary>

<br>

To install in another folder, set `BINDIR`:

```bash
make install BINDIR="$HOME/.diskette"
```

To uninstall, use the same `BINDIR` if you set one:

```bash
make uninstall
```

To install for every user of the machine:

```bash
make release
sudo install -m 755 diskette /usr/local/bin/diskette
```

To uninstall it for every user:

```bash
sudo rm /usr/local/bin/diskette
```

</details>

## Usage

Set up Diskette in a new or existing project:

```bash
diskette init
```

Every ticket code starts with the key of the project, such as `DEV`. You can choose the key during the setup:

```bash
diskette init --key DEV
```

Create a ticket:

```bash
diskette new "Show the sprint goal on the board"
```

The command prints the code of the ticket and the path of its file:

```
DEV-0001	docs/dev/backlog/DEV-0001/DEV-0001-ticket-show-the-sprint-goal-on-the-board.md
```

You can set the fields of a ticket with flags. Most of them have a short form:

```bash
diskette new "Fix the login form" -t bug -p High -l web
```

List the tickets:

```bash
diskette list
```

The command prints one row per ticket:

```
ID        P  STATUS   ASSIGNEE  TITLE
DEV-0001  3  backlog            Show the sprint goal on the board
DEV-0002  2  backlog            Fix the login form
```

Open the web board:

```bash
diskette serve --open
```

The default address is `http://localhost:7700`. If the port is in use, Diskette takes the next free one and prints the address.

See [Getting started](https://github.com/lioneil/diskette/wiki/Getting-started) in the wiki.

### Running boards in the background

`diskette up` starts the board in the background. It prints the address of the board and the path of its log file:

```bash
diskette up
```

List the boards running on your machine:

```bash
diskette boards
```

The `--all` flag also lists the projects you served before. To remove one from the list, use `diskette forget`.

Start the board of every project on that list, from any folder:

```bash
diskette up --all
```

Stop the board of the current project, or every board with `--all`:

```bash
diskette down
```

`diskette up` also starts the system tray, where you can open, start and stop your boards, one at a time or all together. To start the tray when you log in, select Start at login in its menu. To start a board without the tray:

```bash
diskette up --no-tray
```

GNOME requires the AppIndicator extension to show the tray icon. The [tray page](docs/wiki/tray.md) describes each system in detail.

See [Boards and the system tray](https://github.com/lioneil/diskette/wiki/Boards-and-the-system-tray) in the wiki.

### Sharing the board

> [!WARNING]
> **Do not host the board on the internet.** Diskette has no login. Anyone who can reach the board can read every ticket and wiki page. They may also be able to change tickets under your name, and to edit and delete wiki pages. Share it only on a network you trust, such as your home or office network or a private VPN.

By default, only your machine can open the board. A team does not need a shared board, because each member can run one from their own clone.

To let other devices on your network read the board:

```bash
diskette serve --host 0.0.0.0
```

To let them change tickets and wiki pages as well, use `--http`. Diskette records their ticket changes under your name:

```bash
diskette serve --http
```

## Connect an AI agent

Each agent needs a handle on the team. Add the handle once per project:

```bash
diskette team add claude --agent --name Claude
```

Then register the MCP server with Claude Code, from the project folder:

```bash
claude mcp add diskette -- diskette mcp --as claude
```

Other clients use a similar configuration. This is the `.mcp.json` that Claude Code writes with `--scope project`:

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

An agent on another machine, or one that cannot start `diskette mcp` in the project folder, can connect over HTTP while `diskette serve` is running. Both servers use the same name, so remove the first one if you registered it:

```bash
claude mcp remove diskette
```

Print the token of the agent, then register the HTTP server:

```bash
diskette mcp token claude
claude mcp add --transport http diskette http://localhost:7700/mcp --header "Authorization: Bearer TOKEN"
```

Replace `TOKEN` with the printed token, and change the address if your board uses another port. If you add a handle while the board is running, restart the board.

You can also ask your AI agent to set up Diskette for you.

See [AI agents and MCP](https://github.com/lioneil/diskette/wiki/AI-agents-and-MCP) in the wiki.

## How tickets are stored

Each ticket has its own folder in `docs/dev/`, inside the folder of its column. The folder contains the ticket and its documents. For example, `diskette doc DEV-0001 spec` adds a spec to it. When you move a ticket, its folder moves too.

This is a project with one ticket, its spec and one sprint:

```
.diskette/
  config.yml        shared settings, in git
  sequence          the last code of each key, in git
  team.yml          the people and agents, in git
  history/          a folder for each ticket, with a file for each change, in git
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

<details>
<summary><strong>Files that stay out of git</strong></summary>

<br>

`diskette init` writes `docs/dev/.gitignore`, which keeps the `artifacts/`, `sdd/` and `progress/` folders of every ticket out of git. When you add a document of another kind listed in `local_kinds`, `diskette doc` adds that kind to the file. Avoid these names for your columns, because git would ignore them too.

If your tickets folder is the root of the repository (`root: ./`), Diskette uses the root `.gitignore`. It leaves out `artifacts/` and `sdd/` there, because folders with those names elsewhere in the repository would be ignored too.

Older versions of Diskette wrote these rules to the root `.gitignore`. `diskette check` reports them, and `diskette doctor --fix` moves them.

`diskette init` also writes `.gitattributes`, which sets the merge driver of `.diskette/sequence`.

</details>

A ticket file has front matter and a markdown body:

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

You can also edit the files by hand, and Diskette reads the changes on the next command. `diskette check` reports problems in the files. If the local index is damaged, `diskette reindex` rebuilds it.

See [Ticket files](https://github.com/lioneil/diskette/wiki/Ticket-files) in the wiki.

## Commands

| Command | What it does |
|---|---|
| `init` | Make the current folder a Diskette project |
| `import` | Turn the tracker layout in this folder into a Diskette project |
| `new` | Create a ticket |
| `show` | Print a ticket's fields, links, documents, body and comments |
| `list` | List tickets |
| `find` | Print a ticket's column and path |
| `edit` | Change a ticket's fields or body |
| `move` | Move a ticket to a column, optionally to a place among its tickets |
| `comment` | Add a comment to a ticket, or edit and delete your own |
| `link` | Record that a ticket blocks, relates to or duplicates another |
| `unlink` | Remove a link between two tickets |
| `doc` | Add a document such as a spec or plan to a ticket's folder |
| `wiki` | Read, write, rename, delete and resolve links in the wiki pages under `docs/wiki` |
| `delete` | Archive a ticket, or remove its folder and history with `--hard` |
| `renumber` | Give a ticket the next code |
| `sprint` | Plan, start and complete sprints |
| `team` | List the team or add to it |
| `whoami` | Print the handle this clone acts as, or set it |
| `completion` | Print the script that completes commands with Tab |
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
| `self-update` | Replace Diskette with the latest release, or the release `--version` names |

Every command describes its flags with `--help`:

```bash
diskette --help
diskette new --help
```

To run a command in another folder, use `-C` or `--dir`. Relative paths in the command start from that folder:

```bash
diskette -C ~/projects/shop list
```

The output is colored in a terminal and plain in a pipe or a file. To turn off the color, use `--no-color` or set `NO_COLOR`:

```bash
diskette --no-color list
NO_COLOR=1 diskette list
```

See [Commands](https://github.com/lioneil/diskette/wiki/Commands) in the wiki.

## Configuration

The settings of a project are in `.diskette/config.yml`, which the team shares through git.

- `sprints` turns sprints on or off for everyone. It is on by default. You can also change it with `diskette sprint on` and `diskette sprint off`, or on the board, in the Project category of Settings.
- `serve.port` is the first port that `diskette serve` tries. The default is 7700, and the `--port` flag overrides it.
- `sequence.remote` is the git remote that reserves the ticket codes. Set it to `off` to turn off the reservation.

When sprints are off, the board hides the Planning page and everything related to sprints. The sprint files are kept.

During an active sprint, the Board shows only the tickets of that sprint. Otherwise it shows every ticket, and the Done column shows the last 14 days. To see the older ones, select Show all done.

See [Configuration](https://github.com/lioneil/diskette/wiki/Configuration) and [Sprints](https://github.com/lioneil/diskette/wiki/Sprints) in the wiki.

## Working alone

The only setup is `diskette init`, and a git remote is optional. If the repository has a remote, Diskette reserves each ticket code on it. To turn that off, set `sequence.remote` to `off` in `.diskette/config.yml`.

Diskette identifies you from your git user, and `diskette init` adds you to the team if git has your email. `diskette whoami` prints your handle and its source. To use another handle, add it to the team and select it:

```bash
diskette team add ada --name "Ada Lovelace"
diskette whoami ada
```

## Working as a team

Diskette reserves each ticket code on the git remote before it creates the ticket. This prevents duplicates, even between branches. By default it uses the remote of the current branch, then `origin`. To use another remote, set `sequence.remote` in `.diskette/config.yml`.

If the remote is unreachable, Diskette still creates the ticket and warns that its code is not reserved. A teammate may then get the same code. After the merge, `diskette doctor` reports the duplicate, and `diskette doctor --fix` gives one of the tickets a new code.

Each member should run this once in their clone. It sets up the merge driver that resolves conflicts in `.diskette/sequence`:

```bash
diskette doctor --fix
```

There are a few limitations:

- GitHub does not run the merge driver, so a pull request can still show a conflict in `.diskette/sequence`. To resolve it, merge the base branch locally.
- A git client or an IDE needs `diskette` on its `PATH` to run the merge driver.
- Everyone needs a version of Diskette that reserves codes, because older ones do not.
- The counter is a hidden git ref, `refs/diskette/sequence`. Its commits appear in `git log --all`.

See [Teams](https://github.com/lioneil/diskette/wiki/Teams) in the wiki.

## Planned

These features are not available yet. The [roadmap](docs/wiki/work/roadmap.md) says which release each one is planned for.

Before version 1.0.0:

- A history and a search for wiki pages.
- An Epics page that lists each epic with its tickets and progress, and an epic filter for `diskette list`.
- A burndown chart for the active sprint, and a report of committed and completed points.
- Help with git conflicts when two branches change the same ticket.
- Keyboard navigation for the whole board.

After version 1.0.0:

- The commits and pull requests of a ticket.
- Filters saved as named views.
- Import from GitHub Issues, Jira or CSV.
- An AI chat on the board that uses your own API key.

## Development

Diskette is written in Go. The web board is a Vue 3 app in `web/`, built with Vite and embedded in the binary.

Run the Go tests:

```bash
go test ./...
```

Run the Go checks. `gofmt` prints nothing when every file is formatted:

```bash
go vet ./...
gofmt -l $(go list -f '{{.Dir}}' ./...)
```

Start a demo project with hot reload at <http://localhost:5173>:

```bash
make dev
```

To use another project, set `DIR`:

```bash
make dev DIR=/path/to/project
```

Install the web dependencies:

```bash
npm --prefix web ci
```

Run the web tests and linters:

```bash
npm --prefix web test
```

```bash
npm --prefix web run lint
```

Run the tests of the lint rules:

```bash
npm --prefix web run lint:rules
```

Build the binary:

```bash
make build
```

Run `make hooks` once per clone. Each commit then includes the new files in `.diskette/history/`. Before each push, a hook checks that none of them is uncommitted, checks the ticket files and lints the web board. It allows a direct push to `main` only for `docs/`, `.diskette/` and the Markdown files at the root. Everything else needs a pull request.

Dependabot opens its updates weekly, with the minor and patch updates of the web packages in one pull request and those of the Go modules in another. Both merge automatically once the checks pass. A pull request must be up to date with `main`, so one that has fallen behind needs this comment:

```
@dependabot rebase
```

The Update branch button turns automatic merging off, because it adds a commit that is not Dependabot's. Dependabot pull requests open for more than two days are listed in one GitHub issue, with what each waits for.

Pull requests follow the template in `.github/pull_request_template.md`, and commit messages follow Conventional Commits.

## License

Diskette is licensed under the [GNU General Public License v3.0](LICENSE) only.
