---
title: Run diskette serve in the background and list or stop the boards it serves
type: feature
priority: Medium
reporter: lioneil
labels: [cli]
points: 5
created: 2026-11-14T23:23:20+08:00
updated: 2026-12-08T09:19:45+08:00
parent: DEV-0157
links: {blocks: [DEV-0159]}
rank: 152576
sprint: SPRINT-0008
---

`diskette serve --background` starts a project's board and gives the terminal back, printing the address it took; `diskette serve list` shows every board running on this machine with its project, folder, address and port; `diskette serve stop` stops one or all of them. Requested by the user on 2026-11-14. Blocked by DEV-0126: a board started in the background cannot be asked for another port, so it rolls to the next free one.

### Need / Pain / Gain

`serve` runs in the foreground until it is interrupted (`RunE` of the serve command in `internal/cli/serve.go`), so every project's board holds a terminal open, and nothing tells which projects are being served or on which port short of `ps` and `ss`. With several projects open that is a terminal per board and a guess at each port. With this, a board starts and the terminal stays free, and one command lists them all.

### Business Value

Boards for several projects can run side by side as a matter of course, and agents and scripts can start a board without tying up a shell.

### User Story

As someone working across several projects, I want to start each project's board in the background and list or stop them all with one command, so that I keep my terminals and always know which port each board is on.

### Acceptance Criteria

1. [ ] `diskette serve --background` starts the board as a detached process, prints its URL with the port it took, and exits 0 once the board answers; the board keeps serving after the terminal closes.
2. [ ] Every running board, in the foreground or the background, is recorded in a registry of running boards kept per user on this machine (project name and key, folder, URL, host, port, process id, start time), and its entry is removed when it stops.
3. [ ] `diskette serve list` prints one line per running board on this machine, from any folder, and `--json` prints the list; an entry whose process is gone is dropped and not printed.
4. [ ] `diskette serve stop` stops the current project's board, `diskette serve stop <port or folder>` stops that board, and `--all` stops every board; each stops as Ctrl+C stops it and the command prints what it stopped.
5. [ ] `serve` in a folder whose board is already running prints that board's URL and starts no second one.
6. [ ] `--background` keeps the meaning of `--host`, `--http`, `--allow-writes`, `--port` and `--open`; `--open` opens the browser once the board answers.
7. [ ] A background start that fails (the port range taken, a bad host) prints the same error and hint as a foreground start and exits 1.

### Feature checklist

#### Settings entry

N/A: flags and subcommands only.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

N/A

#### Accessibility

N/A

#### Components and styling

N/A

#### Responsive layout

N/A

#### Read-only board

Unchanged: a background board serves read-only viewers on the network as a foreground one does.

#### Empty, loading and error states

`serve list` with nothing running prints `No boards are being served`. `serve stop` with nothing to stop prints `No board is being served for <folder>` and exits 1. Errors read as the foreground `serve` errors do.

#### Live updates

Unchanged: a background board watches the ticket files as a foreground one does.

#### CLI, MCP and API parity

CLI: `serve --background`, `serve list`, `serve stop`. API: `GET /api/v1/servers` lists the registry for the app bar menu (DEV-0159), answered to requests from this machine only. MCP: N/A, the MCP tools run inside one board and an agent runs the CLI.

#### Bulk operations

`serve stop --all` stops every board; `serve list` shows them all. A stop that fails for one board names it and goes on with the others.

#### Documentation

The `serve --help` text, the help of `serve list` and `serve stop`, and the README's serve section.

### Out of Scope

- Starting boards at login or as a system service.
- The app bar menu, which DEV-0159 adds.

### Additional Information

- Where: `internal/cli/serve.go` (`RunE` of the serve command), a new registry package, and `internal/httpserver` for `GET /api/v1/servers`.
- To decide at design: where the registry and a background board's log live (such as the user's state directory, one file per board), and how a board detaches (the binary started again without `--background`, in its own session).
- Blocked by DEV-0126 (rolling ports). Part of DEV-0157.
