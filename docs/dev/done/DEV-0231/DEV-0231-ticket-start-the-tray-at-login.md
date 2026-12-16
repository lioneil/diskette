---
title: Start the tray at login
type: feature
priority: Medium
reporter: lioneil
labels: [cli]
points: 3
parent: DEV-0157
created: 2026-12-11T21:39:46+08:00
updated: 2026-12-16T19:40:39+08:00
rank: 210944
sprint: SPRINT-0010
assignee: lioneil
resolved: 2026-12-16T19:40:39+08:00
---

### Goal

**As someone who runs Diskette every day**, _I want the tray to start when I log in_, **so that** _my boards are one click away without launching anything_. Requested by the user on 2026-12-11.

### Need / Pain / Gain

The tray starts with `diskette up` or from the app search. Tailscale's tray starts at login (a systemd user service, `WantedBy=default.target`), so it is always there. With this, Diskette's tray is too.

### Business Value

The tray becomes a resident part of the desktop for daily users.

### Feature checklist

#### Settings entry

A `Start at login` check item in the tray menu, above Quit, off by default. Its state is the login entry itself: on Linux `~/.config/autostart/diskette.desktop` running `diskette tray`, on macOS a LaunchAgent in `~/Library/LaunchAgents`, on Windows a value under the user's `Run` registry key.

#### Keyboard shortcut

N/A

#### Context menu entry

The `Start at login` check item in the tray menu.

#### Keyboard navigation

The tray menu is native, so the system's menu keys toggle it.

#### Accessibility

The item is a native check item, so assistive tools read its state.

#### Components and styling

N/A: one menu item.

#### Responsive layout

N/A

#### Read-only board

N/A: the tray runs as the machine's user.

#### Empty, loading and error states

A login entry that cannot be written shows the error in a system notification and leaves the item off.

#### Live updates

The item reads the login entry every 2 seconds, since the tray library has no hook for a menu opening, so an entry written or removed by hand or by `--login` shows within 2 seconds.

#### CLI, MCP and API parity

`diskette tray --login on` and `--login off` write and remove the same entry. MCP and API: N/A.

#### Bulk operations

N/A

#### Documentation

The help of `tray`, and the wiki page on the tray.

### Out of Scope

- Starting boards at login; the tray starts, and boards start from its menu.

### Additional information

- Source: the user's request on 2026-12-11, after Tailscale's tray.
- Design: N/A, one native menu item.
- Related: DEV-0230, the tray it builds on; DEV-0157.
- Open questions: none.
