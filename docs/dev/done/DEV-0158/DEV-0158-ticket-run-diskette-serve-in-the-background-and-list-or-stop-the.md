---
title: Start boards in the background with diskette up
type: feature
priority: Medium
reporter: lioneil
labels: [cli]
points: 5
created: 2026-11-14T23:23:20+08:00
updated: 2026-12-16T11:46:05+08:00
parent: DEV-0157
links: {blocks: [DEV-0159, DEV-0230]}
rank: 152576
sprint: SPRINT-0010
assignee: lioneil
resolved: 2026-12-16T11:46:05+08:00
---

`diskette up` starts a project's board in the background and gives the terminal back, printing the address it took; `diskette boards` shows every board running on this machine with its project, folder, address and port; `diskette down` stops one or all of them. Requested by the user on 2026-11-14 as `serve --background`, `serve list` and `serve stop`, and renamed on 2026-12-11 after Tailscale's `up` and `down`. Blocked by DEV-0126 (done): a board started in the background cannot be asked for another port, so it rolls to the next free one.

### Need / Pain / Gain

`serve` runs in the foreground until it is interrupted (`RunE` of the serve command in `internal/cli/serve.go`), so every project's board holds a terminal open, and nothing tells which projects are being served or on which port short of `ps` and `ss`. With several projects open that is a terminal per board and a guess at each port. With this, a board starts and the terminal stays free, and one command lists them all.

### Business Value

Boards for several projects can run side by side as a matter of course, and agents and scripts can start a board without tying up a shell.

### User Story

As someone working across several projects, I want to start each project's board in the background and list or stop them all with one command, so that I keep my terminals and always know which port each board is on.

### Acceptance Criteria

1. [ ] `diskette up` starts the current project's board as a detached process, prints its URL with the port it took, and exits 0 once the board answers; the board keeps serving after the terminal closes.
2. [ ] Every running board, started by `up` or by `serve`, is recorded in a registry of running boards kept per user on this machine (project name and key, folder, URL, host, port, process id, start time), and its entry is removed when it stops.
3. [ ] `diskette boards` prints one line per running board on this machine, from any folder, and `--json` prints the list; an entry whose process is gone is dropped and not printed.
4. [ ] `diskette down` stops the current project's board, `diskette down <port or folder>` stops that board, and `--all` stops every board; each stops as Ctrl+C stops it and the command prints what it stopped.
5. [ ] `up` or `serve` in a folder whose board is already running prints that board's URL and starts no second one.
6. [ ] `up` takes `serve`'s `--host`, `--http`, `--allow-writes`, `--port` and `--open` with the same meaning; `--open` opens the browser once the board answers.
7. [ ] An `up` that fails (the port range taken, a bad host) prints the same error and hint as `serve` and exits 1.

### Feature checklist

#### Settings entry

N/A: flags and commands only.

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

`boards` with nothing running prints `No boards are being served`. `down` with nothing to stop prints `No board is being served for <folder>` and exits 2, as other not-found errors do. Errors read as the `serve` errors do.

#### Live updates

Unchanged: a background board watches the ticket files as a foreground one does.

#### CLI, MCP and API parity

CLI: `up`, `boards` and `down`; `serve` stays the foreground command. API: `POST /api/v1/shutdown`, with the board's stop secret, which `down` sends; `GET /api/v1/servers`, which lists the registry for the app bar menu, moved to DEV-0159 on 2026-12-16, since that menu is its only caller. MCP: N/A, the MCP tools run inside one board and an agent runs the CLI.

#### Bulk operations

`down --all` stops every board; `boards` shows them all. A stop that fails for one board names it and goes on with the others.

#### Documentation

The help of `up`, `boards` and `down`, and the README's serve section.

### Out of Scope

- The system tray and its launcher entry, and `up` starting the tray, which DEV-0230 adds.
- Starting the tray at login, which DEV-0231 adds.
- The app bar menu, which DEV-0159 adds.

### Additional Information

- Where: `internal/cli/serve.go` (`RunE` of the serve command), the new `up`, `boards` and `down` commands beside it, a new registry package, and `internal/httpserver` for `GET /api/v1/servers`.
- To decide at design: where the registry and a background board's log live (such as the user's state directory, one file per board), and how a board detaches (the binary started again as `serve`, in its own session).
- Part of DEV-0157.
