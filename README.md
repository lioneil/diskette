<div align="center">

<img src="docs/assets/img/logo.png" alt="Diskette" width="560">

<br />
<br />

[![License: GPL-3.0-only](https://img.shields.io/badge/license-GPL--3.0--only-blue)](LICENSE)
![Go 1.26](https://img.shields.io/badge/Go-1.26-00ADD8)
![Vue 3](https://img.shields.io/badge/Vue-3-42B883)
![MCP](https://img.shields.io/badge/MCP-server-705393)
![Local first](https://img.shields.io/badge/local--first-markdown%20in%20git-4C994F)

<p><strong>A local-first issue tracker that keeps its tickets as markdown files in your git repo.</strong> Sprints, a kanban board, a backlog, a CLI and an MCP server for AI agents, in one binary.</p>

</div>

<div align="center">

[Features](#features) · [Screenshots](#screenshots) · [Getting started](#getting-started) · [Configuration](#configuration) · [Teams](#teams) · [Development](#development) · [License](#license)

</div>

---

## Features

- **Tickets are files.** Each ticket is a markdown file with its specs, plans and documents in its own folder, so a ticket is reviewed, branched and merged with the code it describes.
- **A web board in the binary.** `diskette serve` opens a kanban Board, a Planning page for sprints and the backlog, and a Tickets page with filters and sorting. Changes from the CLI, an agent or another browser appear live.
- **Themes.** The board follows your computer's light or dark setting, or you pick Light or Dark, or Retro Light or Retro Dark, whose colors come from the diskette logo.
- **Sprints.** Plan, start and complete sprints from the CLI or the Planning page, and select several tickets to move them together. Projects that do not use sprints turn them off.
- **A CLI for everything.** `new`, `edit`, `move`, `link`, `comment`, `list`, `show` and `sprint` cover the board from a terminal, and `--json` gives every command a machine-readable answer.
- **An MCP server for AI agents.** `diskette mcp` serves the tickets to an agent on stdin and stdout, and `diskette serve` offers the same tools over HTTP.
- **Built for teams.** Ticket codes are reserved on the git remote, so two clones never give out the same code, and `diskette doctor --fix` repairs what a merge leaves behind.

---

## Screenshots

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
  <tr>
    <td width="50%">
      <a href="docs/assets/img/screenshots/search.png"><img src="docs/assets/img/screenshots/search.png" alt="The search dialog with results for a query" width="100%"></a>
      <br>
      <sub>Search: press Ctrl+P and type to find a ticket by its code or title.</sub>
    </td>
    <td width="50%">
      <a href="docs/assets/img/screenshots/settings.png"><img src="docs/assets/img/screenshots/settings.png" alt="The Settings dialog" width="100%"></a>
      <br>
      <sub>Settings: pick the light, dark or system theme, and switch sprints and epics on the board on or off.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="docs/assets/img/screenshots/board-dark.png"><img src="docs/assets/img/screenshots/board-dark.png" alt="The board in the dark theme" width="100%"></a>
      <br>
      <sub>The board in the dark theme.</sub>
    </td>
    <td width="50%">
      <a href="docs/assets/img/screenshots/board-mobile.png"><img src="docs/assets/img/screenshots/board-mobile.png" alt="The board on a phone" width="40%"></a>
      <br>
      <sub>The board on a phone, with the lanes side by side to swipe through.</sub>
    </td>
  </tr>
</table>

---

## Getting started

Diskette has no published release yet, so build it from source. It needs Go 1.26 and Node.js (the version in `.nvmrc`). Run in the repository folder:

```bash
make build
```

That builds the web board and embeds it in `./diskette`. Put the binary on your `PATH`, then make a project. Run in the folder of the repository that will hold the tickets:

```bash
diskette init --key DEV
```

File a ticket:

```bash
diskette new "Show the sprint goal on the board"
```

Open the web board in your browser:

```bash
diskette serve --open
```

Register the MCP server with an agent, for example Claude Code, acting as a team handle such as `claude`:

```bash
claude mcp add diskette -- diskette mcp --as claude
```

**Or simply ask your AI agent!** Tell it to set diskette up, and start using it today!

Every command lists its flags with `--help`.

---

## Configuration

A project's shared settings are in `.diskette/config.yml`, which git shares with the team. `sprints: false` turns sprints off for everyone: `diskette sprint off` and `diskette sprint on` change it, as do the Use sprints switch in the board's Settings and the MCP tool `settings_update`. Without the key, sprints are on. `serve.port` sets the port `diskette serve` starts from, 7700 without the key, and `--port` overrides it for one run.

While sprints are off, the web board hides its sprint UI: the Planning page with its sidebar row, G then P and the command palette's Go to Planning, the app bar's sprint chip, the Tickets page's Sprint filter, column and sort, the sprint code on cards, and the ticket's Sprint field. The Done column then shows the last 14 days. A `/planning` address opens the board. Sprints, their files and the sprint commands are unchanged, and turning sprints back on shows every part again.

On the web board, with a sprint active, the board shows only that sprint's tickets and its Done column shows every ticket done in the sprint. With no active sprint, the board shows every ticket, its Done column shows the last 14 days, and Show all done at its foot shows the rest.

---

## Teams

In a git repository with a remote, diskette reserves each new ticket code on the remote before it writes the ticket, so two clones never give out the same code, whichever branch each is on. The counter is a hidden ref, `refs/diskette/sequence`, which a plain `git fetch` leaves alone. Diskette picks the current branch's upstream remote, then `origin`, then the only remote. `sequence.remote` in `.diskette/config.yml` names another remote, or `off` turns reservation off.

When the remote cannot be reached, diskette files the ticket from the local counter in `.diskette/sequence` and warns that the code is not reserved. If a teammate took the same code in the meantime, `diskette doctor` reports the duplicate after the merge, and `diskette doctor --fix` gives one of the two tickets a new code.

Run `diskette doctor --fix` once in each clone. It sets up the merge driver that resolves `.diskette/sequence` to the larger counter of each key, so a merge or a rebase in a clone resolves the file. `diskette init` and `diskette import` set it up in a new project.

A merge done on the server, such as GitHub's merge button, runs no merge driver, so a pull request can still show a conflict on `.diskette/sequence`. Merging the base branch into the branch locally resolves it.

Every teammate needs a diskette with this feature, since an older one mints codes without reserving them. The merge driver runs `diskette` from the PATH of the program that runs git, so a GUI client or an IDE without `diskette` on its PATH still shows the conflict. The commits of the hidden ref show in `git log --all` and in clients that list every ref.

---

## Development

Diskette is written in Go. The web board is a Vue 3 single-page app in `web/`, built with Vite and embedded in the binary. Run the Go tests:

```bash
go test ./...
```

Serve a demo project and the web board with hot reload at http://localhost:5173. The demo project is `.dev/demo`, seeded on the first run, and its API answers on port 7710, so a board you serve on 7700 keeps running. Pass `DIR=` to serve another project:

```bash
make dev
```

```bash
make dev DIR=/path/to/project
```

Run the web board's tests and linters:

```bash
npm --prefix web test
```

```bash
npm --prefix web run lint
```

Build the binary with the web board embedded:

```bash
make build
```

Run `make hooks` once per clone to lint before every push.

---

## License

Diskette is licensed under the GNU General Public License v3.0 only ([`LICENSE`](LICENSE)).
