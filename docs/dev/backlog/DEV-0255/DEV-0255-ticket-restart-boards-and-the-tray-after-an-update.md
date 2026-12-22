---
title: Restart boards and the tray after an update
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 3
sprint: SPRINT-0010
created: 2026-12-16T21:51:25+08:00
updated: 2026-12-16T21:51:25+08:00
links: {relates: [DEV-0245]}
rank: 230400
---

### Goal

**As a Diskette user with boards and the tray running**, _I want them to restart on the new version after an update_, **so that** _I do not have to stop and start each one to get the release I just installed_.

### Need / Pain / Gain

After `diskette self-update` (DEV-0245) replaces the binary, every board started with `diskette up` or the tray's Start, and the tray itself, keep running the old version until they restart. The user then has to pick Quit in the tray, run `diskette down --all` and `diskette up` in each project. On Windows the old `diskette.exe.old` also stays on disk until those processes exit.

### Business Value

An update takes effect at once for everything the user has running, so fixes reach the board and the tray the moment they are installed.

### Approach

- A board's row in the user database records the serve flags it was started with, `--http` and `--allow-writes`, beside the host and port it already records.
- After `diskette self-update` replaces the binary, it restarts each background board, a board whose row has a log path (only `up` and the tray's Start set one), with the existing `stopBoard` and `startBoard` in `internal/cli/up.go`, at the recorded host, port and flags. It prints `restarted <name> at <url>` for each. A board that does not come back is a `warning:` line naming `diskette up` in its folder, and the update stays.
- The tray checks on each 2-second refresh whether its binary file was replaced, with `os.SameFile` against the file it saw at startup. On Linux and macOS it runs the new binary in place with `syscall.Exec`, so its process stays the same and launchd keeps a login tray alive; on Windows it starts a new tray as `startTray` does and exits. This also covers upgrades by `install.sh`, `install.ps1` and `make install`.
- A board run in a terminal with `diskette serve` and an agent's `diskette mcp` are left running: self-update's restart hint names them.

### Acceptance Criteria

1. With two boards started by `diskette up`, one on a chosen port and one with `--host` and `--allow-writes`, `diskette self-update` restarts both on the new version at the same addresses, ports and write access.
2. A board that fails to restart is reported with a `warning:` line and a hint to run `diskette up` in its folder; the update and the other boards are unaffected.
3. A running tray restarts on the new version within 4 seconds of its binary being replaced, by `self-update` or by an install script, on Linux, macOS and Windows, including a tray started at login.
4. A `diskette serve` in a terminal and a `diskette mcp` keep running, and the success output says they still run the old version.

### Feature checklist

#### Settings entry

N/A: restarting is what an update does, with nothing to configure.

#### Keyboard shortcut

N/A: a CLI command and the tray's own behavior.

#### Context menu entry

N/A: no menu changes.

#### Keyboard navigation

N/A: no new control.

#### Accessibility

N/A: plain CLI lines; the tray's menu is unchanged.

#### Components and styling

N/A: no board change.

#### Responsive layout

N/A: no board change.

#### Read-only board

A board restarted with `--allow-writes` keeps it, and one without stays read-only for viewers on the network.

#### Empty, loading and error states

No background board and no tray: nothing restarts and nothing extra is printed. A board that fails to restart: a `warning:` and a `hint:` line. A tray that cannot start its replacement on Windows: it writes the error to `logs/tray.log` and keeps running the old version.

#### Live updates

An open board tab loses its connection while its board restarts and reconnects, as it does after `diskette down` and `diskette up`.

#### CLI, MCP and API parity

CLI only, as part of `diskette self-update`.

#### Bulk operations

N/A: every background board restarts in one run.

#### Documentation

`diskette self-update --help`, the README's Installation section on upgrading, and `docs/wiki/tray.md` (the tray restarts itself after an upgrade).

### Out of Scope

- Restarting a `diskette serve` run in a terminal, or an agent's `diskette mcp`.
- Restarting boards after an upgrade by an install script; the tray restarts itself either way.

### Additional information

- Source: the user's choice in the DEV-0245 design session of 2026-12-16 to restart running boards and the tray, split out of DEV-0245 at the 8-point mark.
- Design: N/A, a CLI command and tray behavior.
- Related: DEV-0245 (self-update), DEV-0251 (the Windows install script with a running tray), DEV-0254 (the tray runs in the background by default).
- Open questions: whether `os.SameFile` tells the renamed `.exe` from its replacement on Windows; the plan proves it on a Windows runner before relying on it.
