---
title: Show running boards in a system tray
type: feature
priority: Medium
reporter: lioneil
labels: [cli]
points: 8
parent: DEV-0157
created: 2026-12-11T21:39:40+08:00
updated: 2026-12-16T14:54:28+08:00
links: {blocks: [DEV-0231]}
rank: 209920
sprint: SPRINT-0010
assignee: lioneil
resolved: 2026-12-16T14:54:28+08:00
---

### Goal

**As someone working across several projects**, _I want a tray icon whose menu lists my boards and starts, opens or stops them, and that I can launch from the app search_, **so that** _I reach any project's board without a terminal, as Tailscale's tray reaches its network_. Requested by the user on 2026-12-11.

### Need / Pain / Gain

After DEV-0158, `diskette up` frees the terminal, but finding, opening or stopping a board still takes a terminal or a board's app bar. Tailscale shows the pattern: `tailscale up` returns at once, and a tray program (`tailscale systray`, run as a user service on Linux) shows and changes the state, launched from the app search. With this, `diskette up` starts the board and the tray, and the tray stays as the one place to open, start and stop boards.

### Business Value

Diskette feels like a desktop app on the machines of people who run it every day, with no terminal kept open for it.

### Feature checklist

#### Settings entry

N/A: the tray has no settings of its own. DEV-0231 adds starting it at login.

#### Keyboard shortcut

N/A: the operating system's tray sets the keyboard path to its icons.

#### Context menu entry

The tray icon's menu, top to bottom: one entry per running board (project name and key, and its URL), each with Open, Copy link and Stop; a separator; one entry per folder served before and not running, with Start; a separator; Quit. Open is the default action where the system has one (a left click on Windows).

#### Keyboard navigation

The menu is a native tray menu, so arrows, Enter and Escape work as the system's menus do.

#### Accessibility

Each entry reads its project name, key and URL as text; the tray icon's tooltip reads `Diskette: 2 boards running`, with the count.

#### Components and styling

`diskette tray`, a command in the same binary, draws the icon from DEV-0204's `assets/tray/` files: template images on macOS, the light or dark `.ico` for the taskbar theme on Windows, and `tray.svg` or the PNGs on Linux.

#### Responsive layout

N/A: no web page.

#### Read-only board

N/A: the tray runs on the machine that serves the boards, as its user.

#### Empty, loading and error states

With nothing running and nothing served before, the menu reads `No boards yet: run diskette up in a project folder` above Quit. A Start that fails shows the `serve` error in a system notification. A second `diskette tray` finds the first one running and exits 0.

#### Live updates

The menu is rebuilt from the registry of running boards (DEV-0158) when it opens and when the registry changes, so a board started or stopped from the CLI, an agent or another board's app bar appears or leaves.

#### CLI, MCP and API parity

`diskette up` starts the tray when it is not running, after its board answers; `--no-tray` leaves it out. `diskette tray` starts the tray alone. Open, Start and Stop match `up` and `down`. MCP and API: N/A, the tray reads the registry directly.

#### Bulk operations

N/A: `diskette down --all` stops every board, and the tray acts on one board at a time.

#### Documentation

The help of `tray` and of `up`'s `--no-tray`, the README's serve section, and a wiki page on the tray per system.

### Out of Scope

- Starting the tray at login, which DEV-0231 adds.
- A per-user service hosting every board in one process, as `tailscaled` does: each board stays its own process (DEV-0158).

### Additional information

- Source: the user's request on 2026-12-11, after `tailscale up` and Tailscale's tray.
- Design: the menu is native, so the check is a run on each system; the icons are DEV-0204's.
- Related: DEV-0158 (the registry and `up`), DEV-0204 (the icons and `make install`), DEV-0159 (the same list in a board's app bar).
- Launcher entry: `make install` also writes `$(PREFIX)/share/applications/diskette.desktop`, which runs `diskette tray`, and copies DEV-0204's app icons to `$(PREFIX)/share/icons/hicolor/`, so the app search finds Diskette on Linux. `make uninstall` removes them.
- Folders served before: the registry keeps each folder a board was served from, so the tray can offer Start after the board stops.
- Windows icon size: load the frame for the small icon size from `tray-light.ico` or `tray-dark.ico` (`LoadIconMetric` with `LIM_SMALL`, or the size `GetSystemMetrics(SM_CXSMICON)` gives). `LoadImage` with `LR_DEFAULTSIZE` takes the 32 px frame and the shell shrinks it until the stripes merge. Check which call the chosen library makes. Found in DEV-0204's review.
- Linux icon size: hand the panel the PNG drawn at its size (`tray-22.png`, `tray-24.png`, `tray-48.png`). `tray.svg` is drawn on a 16 px grid, so a 22 px panel scales it unevenly.
- Open questions: which Go tray library, checked with the pinned version: on Linux the tray speaks D-Bus (StatusNotifierItem), which Ubuntu and KDE show and stock GNOME shows only with the AppIndicator extension; on macOS the libraries need cgo, so the macOS release is built on a Mac.
