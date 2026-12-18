---
title: Remove a board from the tray and CLI
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [cli]
points: 5
parent: DEV-0157
created: 2026-12-19T02:14:36+08:00
updated: 2026-12-19T02:17:40+08:00
sprint: SPRINT-0010
---

### Goal

**As someone who runs boards from the tray**, _I want to remove a project I no longer serve from the tray menu, from the menu itself or from the CLI_, **so that** _the menu lists only the projects I use_. Requested by the user on 2026-12-19.

### Need / Pain / Gain

The tray remembers every folder a board was served from and offers Start for it. Scratch projects stay in the menu until their `.diskette/config.yml` is gone, and nothing in the tray or the CLI removes one: on 2026-12-19, three rehearsal folders in `/tmp` (Alpha, Beta and Up demo) had to be deleted from the user database by hand.

The tray also keeps its list correct by checking it every 15 seconds, for as long as it runs: it asks each running board for `/api/v1/meta`, which stats every ticket file of that project first, and reads the configuration of every remembered folder. The menu needs the answer only when the user clicks an entry. With this ticket, the tray takes its rows as valid and checks an entry when it is clicked: an entry found gone is removed then, with a notification.

### Business Value

The tray stays a short list of the user's real projects, and an idle tray does no work beyond reading two small tables every 2 seconds.

### Feature checklist

#### Settings entry

N/A: removing a project is an action, and the tray has no settings of its own.

#### Keyboard shortcut

N/A: the operating system's tray sets the keyboard path to its icons and menus.

#### Context menu entry

The tray icon's menu, top to bottom:

```
Arcadium        (submenu: Open, Copy link, Stop)
Diskette        (submenu: Open, Copy link, Stop)
separator
Not running     (disabled label)
Alpha           (submenu: Start, Remove)
separator
Start at login
Quit
```

A running board's title is its project name alone, with no key and no URL; Copy link still gives the URL. A folder served before and not running becomes a submenu titled with its project name, holding Start and Remove, under a disabled `Not running` label that tells the two lists apart. Remove deletes the folder's row from the user database, and the entry leaves the menu at once. A running board has no Remove: Stop moves it under `Not running`, where Remove is offered.

#### Keyboard navigation

The menu is a native tray menu, so arrows, Enter and Escape work as the system's menus do.

#### Accessibility

Each entry reads its project name as text, and the `Not running` label reads as text above the folders that are not running. The icon's tooltip is unchanged: `Diskette: 2 boards running`.

#### Components and styling

No web UI. The menu is built with the tray library's items: `AddSubMenuItem` for Start and Remove, and a disabled `AddMenuItem` for the `Not running` label, as the empty-menu message is built in `rebuild` in `internal/cli/tray.go`. Design: no mockup, since the menu is native; the layout above is the design.

#### Responsive layout

N/A: no web page.

#### Read-only board

N/A: the tray and the list of folders served before are this user's own state on this machine.

#### Empty, loading and error states

With nothing running and nothing served before, the menu still reads `No boards yet: run diskette up in a project folder`. When the last folder is removed and no board runs, that message returns.

Errors found on a click, each a system notification:

```
Start on a folder that no longer holds a project:
  Could not start Alpha
  /tmp/tray-demo/alpha no longer holds a diskette project, so it was removed from the menu.

Open or Copy link on a board that is no longer running:
  Arcadium is not running
  It was removed from the running boards. Start it again from the menu.
```

Stop on a board that is no longer running removes its row and shows nothing, since the board is stopped as the user asked. A Remove that cannot write the user database shows `Could not remove Alpha` with the error.

CLI:

```
diskette forget /tmp/tray-demo/alpha
removed Alpha (/tmp/tray-demo/alpha) from the tray

diskette forget /storage/development/lioneil/arcadium
error: Arcadium is running at http://localhost:7700
hint: stop it first: diskette down /storage/development/lioneil/arcadium

diskette forget /tmp/nothing
error: /tmp/nothing is not in the list of folders served before
hint: run diskette boards --all to list them
```

#### Live updates

The tray reads its rows every 2 seconds, as today, so a folder removed with `diskette forget` leaves the menu within 2 seconds. A Remove in the tray rebuilds the menu at once. A board stopped or started from the CLI, an agent or a board's app bar appears or leaves within 2 seconds, as today.

The tray drops its 15-second check of the boards and folders. It still checks every row once when it starts, since a tray started after a reboot finds rows of boards that are gone. A board that dies while the tray runs stays in the menu until it is clicked, and the click removes it with the notification above.

#### CLI, MCP and API parity

`diskette forget [folder...]` removes folders from the list of folders served before, the current folder's project when none is named; it refuses a folder whose board is running. `diskette boards --all` also lists the folders served before that are not running, with their project name, key and folder, and `--json` gives them as rows with `status: "not running"`. MCP and API: N/A, the list of folders is this user's machine state, which no board's API serves; DEV-0159 adds a route if its app bar menu needs one.

#### Bulk operations

`diskette forget` takes several folders and checks every one before it removes any, as `diskette sprint add` checks every code: one refused folder exits 2 and leaves all of them in the list. The tray removes one entry at a time, as it starts and stops one board at a time.

#### Documentation

The `--help` of `tray`, `boards` (`--all`) and the new `forget`, the README's tray section, and the wiki page on the tray.

### Out of Scope

- Removing a running board in one step: Stop it, then Remove it.
- The list of boards in a board's app bar, which DEV-0159 adds.
- The probe in `diskette boards`, which runs once per listing and stays.

### Additional information

- Source: the user's request on 2026-12-19, after the tray kept three scratch folders from the Dec 16 rehearsals.
- Design: the menu layout under Context menu entry; native menu, so no mockup.
- Related: DEV-0230 (this amends its AC-8, the running board's title, AC-12, which drops a gone folder on a timer, and AC-14, which drops a dead board within 15 seconds), DEV-0157 (parent), DEV-0159.
- The 15-second check today: `loop` in `internal/cli/tray.go` calls `liveBoards` (`internal/cli/boards.go`), which sends each board a request to `/api/v1/meta`; `read` in `internal/httpserver/server.go` runs `Index.Refresh` first, which stats every ticket file. The same tick calls `pruneFolders`, which runs `config.Load` on every remembered folder.
- The name-only title is already in the working tree: `boardTitle` in `internal/cli/tray.go` returns the project name.
- Checking a board on a click is one `probe` (`internal/cli/boards.go`) before Open or Copy link acts; a board found gone has its row removed with `RemoveBoard`. Start already runs `config.Load` and notifies on failure; a missing `config.yml` also removes the row with `RemoveFolder`.
- Open questions: none.
