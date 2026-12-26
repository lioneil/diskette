---
title: Open a board by clicking its name in the tray
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
points: 1
created: 2026-12-24T00:23:40+08:00
updated: 2026-12-26T08:03:00+08:00
sprint: SPRINT-0011
rank: 19461
resolved: 2026-12-26T08:03:00+08:00
---

### Goal

**As a** person with boards running, _I want to click a board's name in the tray menu_, **so that** _its board opens in my browser without a trip through the submenu_.

### Need / Pain / Gain

On macOS, a click on a running board's name closes the menu and does nothing. The user clicked it twice in a row on 2026-12-24, expecting the board to open.

### Business Value

Opening a board is one click shorter, and a click that looks like it should work does.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

On macOS, Return on a highlighted board name does the same as a click, if the system sends it. The right arrow opens the submenu, as now.

#### Accessibility

Unchanged. The name keeps its submenu, and Open stays the first item in it.

#### Components and styling

No new item or icon. `rebuild` in `internal/cli/tray.go` listens to the board's own item and runs what its Open item runs: `dropIfGone`, then `openBrowser`, with the notification "Could not open a browser" when that fails.

#### Responsive layout

N/A

#### Read-only board

Unchanged

#### Empty, loading and error states

The same as Open: a board found gone leaves the menu, with a notification titled "<name> is not running".

#### Live updates

Unchanged

#### CLI, MCP and API parity

N/A: the feature is a click in the tray, and `diskette up --open` or the board's address opens one from elsewhere.

#### Bulk operations

N/A

#### Documentation

The menu paragraph of `docs/wiki/tray.md`, and the README where it describes the tray's menu.

### Out of Scope

- A click on the name of a board under Not running, which keeps doing nothing.

### Additional information

- Source: the user's request on 2026-12-24, after a session with the tray on a MacBook Pro with macOS 27.3. The tray's log shows the click reaching the board's own item (`item 1 chosen`), which nothing listens to.
- Design: N/A, since the menu looks the same.
- Related: DEV-0230 (the tray)
- Open questions: whether Linux panels and Windows report a click on an item that has a submenu. Many menus only open the submenu there. Check both first; where the system sends no click, the behaviour stays as it is and the wiki page says so.
