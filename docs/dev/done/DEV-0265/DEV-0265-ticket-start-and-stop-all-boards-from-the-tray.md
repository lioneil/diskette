---
title: Start and stop all boards from the tray
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [cli]
points: 3
parent: DEV-0157
sprint: SPRINT-0010
created: 2026-12-23T16:49:51+08:00
updated: 2026-12-23T17:12:50+08:00
resolved: 2026-12-23T17:12:50+08:00
rank: 245760
---

### Goal

**As someone who runs several boards**, _I want to start or stop all of them from the tray menu or with one command_, **so that** _I can begin and end a day's work without opening each project's submenu_. Requested by the user on 2026-12-23, to be built before the v0.2.0 release.

### Need / Pain / Gain

The tray starts and stops one board at a time, two clicks each. With five projects that is ten clicks after every reboot. `diskette down --all` stops every board from a terminal, but nothing starts them all: `diskette up` starts only the current folder's board.

### Business Value

Someone with many projects gets all their boards back in one action after a restart.

### Feature checklist

#### Settings entry

N/A: both are actions, and the tray has no settings of its own.

#### Keyboard shortcut

N/A: the operating system's tray sets the keyboard path to its icons and menus.

#### Context menu entry

The tray icon's menu, top to bottom:

```
Arcadium        (submenu: Open, Copy link, Stop)
Diskette        (submenu: Open, Copy link, Stop)
Stop all
separator
Not running     (disabled label)
Alpha           (submenu: Start, Remove)
Beta            (submenu: Start, Remove)
Start all
separator
Start at login
Quit
```

Each item is at the end of the list it acts on, and shows only when that list has two or more entries. Start all starts the projects the menu lists under Not running, which are at most 10.

#### Keyboard navigation

The menu is a native tray menu, so arrows, Enter and Escape work as the system's menus do.

#### Accessibility

Both items are plain text, read by a screen reader as the other items are.

#### Components and styling

No web UI. The items are built with the tray library's `AddMenuItem`, in `rebuild` in `internal/cli/tray.go`. The menu is native, so the layout above is the design.

#### Responsive layout

N/A: no web page.

#### Read-only board

N/A: the tray and the list of folders served before are this user's own state on this machine.

#### Empty, loading and error states

With fewer than two entries in a list, its item is absent. A board that cannot start or stop shows the notification its own Start or Stop shows today, and the others go on.

#### Live updates

Each board moves between the two lists within 2 seconds of starting or stopping, as today. A second click on Start all while the first still runs does nothing.

#### CLI, MCP and API parity

`diskette up --all` starts every folder `diskette boards --all` shows as not running, to match `diskette down --all`. MCP and API: N/A, the list of boards is this user's machine state, which no board's API serves.

#### Bulk operations

This feature is the bulk form of Start and Stop. A partly failed `up --all` starts the boards it can, names the ones that failed, and exits with an error.

#### Documentation

The `--help` of `up` and `tray`, the README's section on boards, and `docs/wiki/tray.md`.

### Out of Scope

- Starting only the boards that ran before the last Stop all: Remove keeps the list to the projects in use.
- Starting the boards at login. Start at login starts the tray alone, as today.
- Choosing some of the boards to start or stop.

### Additional information

- Source: the user's request on 2026-12-23.
- Design: the menu layout under Context menu entry; native menu, so no mockup.
- Related: DEV-0230 (its Bulk operations left this out), DEV-0257, DEV-0157 (parent), DEV-0250 (the release this goes into).
- A board with no `serve.port` takes the first free port from 7700 (`listenFrom` in `internal/cli/serve.go`), so the order the boards start in decides their addresses. The browser keeps each board's theme and settings by address.
- Open questions: none beyond the design's approval.
