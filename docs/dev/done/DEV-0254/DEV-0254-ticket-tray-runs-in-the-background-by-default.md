---
title: Tray runs in the background by default
type: feature
priority: Medium
reporter: lioneil
points: 2
created: 2026-12-16T19:40:15+08:00
updated: 2026-12-26T10:56:02+08:00
sprint: SPRINT-0011
rank: 19564
assignee: lioneil
resolved: 2026-12-26T10:56:02+08:00
---

### Goal

**As a developer who starts the tray from a terminal**, _I want `diskette tray` to start the tray in the background and return my prompt_, **so that** _I can keep using the terminal, and closing it does not stop the tray, as with `diskette up`_.

### Need / Pain / Gain

`diskette tray` runs the tray in the foreground until Quit (`trayCmd` in `internal/cli/tray.go` calls `systray.Run` in its own process), so it holds the terminal, and closing the terminal stops the tray. `diskette up` already starts the tray detached, with its output in `logs/tray.log` (`startTray` in `internal/cli/up.go`, through `startDetached`). Today the user has to remember `setsid diskette tray >/dev/null 2>&1 &`.

### Business Value

The tray command behaves like `up`, the command users meet first, and needs no shell knowledge to leave running.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

Unchanged: the tray menu stays as it is.

#### Keyboard navigation

N/A

#### Accessibility

N/A

#### Components and styling

N/A

#### Responsive layout

N/A

#### Read-only board

N/A: the tray runs as the machine's user.

#### Empty, loading and error states

- `diskette tray` starts the tray detached, as `startTray` does, and prints one line naming the log, such as `The tray is running in the background (log: <path to logs/tray.log>)`, then exits 0.
- A tray already running: `the tray is already running`, exit 0, as today.
- A session with no desktop (`desktopAvailable` false): an error that says no display is available, with a nonzero exit, since the user asked for the tray. `up` skips the tray there without a word.
- A tray that fails to start in the background (it exits before it takes `tray.lock`, or the detach fails): an error with the log's path as the hint.
- `--foreground` keeps today's behavior: the tray runs in this process until Quit, with its messages on the terminal.

#### Live updates

Unchanged.

#### CLI, MCP and API parity

CLI only: `diskette tray` detaches; `diskette tray --foreground` runs in the current process. `--login on|off` is unchanged and starts no tray. MCP and API: N/A, the tray is a desktop process.

Every caller that starts the tray as a long-running process passes `--foreground`, so it starts one process and the supervisor keeps track of it:

- `startTray` in `internal/cli/up.go`, which already detaches the process itself.
- The macOS LaunchAgent written by `loginOn` in `login_darwin.go`.
- The Linux autostart file (`login_linux.go`) and the Windows `Run` value (`login_windows.go`).

The app launchers that `make install`, `install.sh` and `install.ps1` write keep plain `diskette tray`: the install scripts also install 0.2.0, which has no `--foreground`.

A login entry written before this change runs `"<binary>" tray` with no flag and keeps working with no rewrite: launchd stops only the processes in the job's process group, and the tray has a session of its own. The spec gives the reason for each system.

#### Bulk operations

N/A

#### Documentation

The `Long` help of `tray` (now "in the foreground until Quit"), the `--foreground` flag text, the README's "Start the tray by hand" paragraph, and `docs/wiki/tray.md` (the first paragraph of How it works, and Start at login).

### Out of Scope

- A command to stop the tray from a terminal; Quit in the menu stays the way to stop it.
- Changes to `diskette up --no-tray`.

### Additional information

- Source: the user, after `make install` on 2026-12-16: "diskette tray hangs the terminal, can it go in the background like diskette up?"
- Design: N/A, no UI change.
- Related: DEV-0230 (the tray and `startTray`), DEV-0231 (the login entries whose command gains `--foreground`).
- Open questions: none.
