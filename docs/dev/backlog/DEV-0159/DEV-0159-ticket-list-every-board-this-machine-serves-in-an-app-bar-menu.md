---
title: List every board this machine serves in an app bar menu
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
created: 2026-11-14T23:23:20+08:00
updated: 2026-12-13T23:24:39+08:00
parent: DEV-0157
rank: 153600
---

A button in the app bar opens a menu of every board this machine serves: each project's name and key, its folder, its address with the port, and whether it is open to the network, with Open, Copy link and Stop. Requested by the user on 2026-11-14. Blocked by DEV-0158, whose registry of running boards the menu reads.

### Need / Pain / Gain

The app bar's live light (`LiveStatus.vue`) speaks for the board you are on only. With boards for several projects running, reaching another one means a terminal and its port. With this, any board lists the others and opens one in a click.

### Business Value

Moving between projects' boards takes one click, and a forgotten board can be found and stopped from the browser.

### User Story

As someone with boards for several projects running, I want to see them all from the app bar of any board and open or stop one, so that I move between projects without a terminal.

### Acceptance Criteria

1. [ ] An app bar button beside the live light opens a menu listing every running board on this machine, the current one marked, each with its project name and key, folder, URL with port, and a Network badge when it listens beyond this machine.
2. [ ] Choosing a board opens its URL in a new tab; Copy link copies the URL.
3. [ ] Stop, offered for every board but the current one, stops that board after a confirm and removes it from the menu.
4. [ ] The list is read when the menu opens and refreshed while it stays open, so a board started or stopped elsewhere appears or leaves.
5. [ ] A viewer without write access, or on another device, sees no button, and `GET /api/v1/servers` refuses requests that do not come from this machine.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

None: the button is reached by Tab in the app bar. Checked against the board's and the browser's keys: nothing new is bound.

#### Context menu entry

N/A: the menu is the button's own.

#### Keyboard navigation

The button is in the app bar's Tab order after the live light; Enter, Space or Down opens the menu; the arrows move between boards, Enter opens one, and Escape closes the menu and returns focus to the button.

#### Accessibility

The button is named `Boards on this machine, N running`; each row names its project, port and network state; a stop is announced. Focus rings and contrast use the board's tokens in both themes.

#### Components and styling

Reuses `DropMenu`, `Badge` and the app bar's button style; a Lucide `server` icon is added. A mockup at 1440 px and 390 px in both themes is approved before the UI is built.

#### Responsive layout

At 390 px the menu rises as a bottom sheet, as every `DropMenu` does there; no sideways scroll.

#### Read-only board

A viewer without write access sees no button; the server refuses the list and the stop to any request that is not from this machine.

#### Empty, loading and error states

With only the current board running, the menu lists it with the hint `Start another with diskette serve --background in its folder`. While the list loads, the menu shows a loading row; when it cannot be read, `Cannot list the boards.` with Retry. A stop shows the toast `Stopped <project> on port <port>`.

#### Live updates

The list refreshes while the menu is open; a board started or stopped from the CLI or another browser appears or leaves.

#### CLI, MCP and API parity

CLI: `diskette boards` and `diskette down` (DEV-0158). API: `GET /api/v1/servers`, which this ticket adds over DEV-0158's registry (moved here from DEV-0158 on 2026-12-16), and a stop that sends DEV-0158's `POST /api/v1/shutdown` to the chosen board, local requests only. MCP: N/A, the tools run inside one board.

#### Bulk operations

N/A: stopping every board is `diskette serve stop --all` in the CLI.

#### Documentation

The README's serve section and its tour of the app bar.

### Out of Scope

- Starting a board for another project from the browser.

### Additional Information

- Where: `web/src/components/shells/AppBar.vue` (beside `LiveStatus`), a new composable over `GET /api/v1/servers`, and `internal/httpserver` for the routes.
- Blocked by DEV-0158 (the registry). Part of DEV-0157.
