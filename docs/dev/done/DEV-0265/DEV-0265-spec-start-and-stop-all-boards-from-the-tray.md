# Start and stop all boards from the tray

The tray menu gains Stop all under the running boards and Start all under Not running, and `diskette up --all` starts every project served before from a terminal, to match `diskette down --all`.

## Decisions

- **Boards start one at a time, in name order.** A board with no `serve.port` takes the first free port from 7700, and the browser keeps each board's theme and settings by address, so a fixed order gives each project the same address on most days. Starting them all at once was rejected: it is faster, but the addresses would depend on which process listens first. The trade-off is that a board that never answers delays the ones after it by 10 seconds.
- **Start all takes the projects the menu lists, and `up --all` takes every one `boards --all` lists.** The menu shows at most 10, and an item that starts projects the menu does not show would surprise.
- **Each item shows only with two or more entries in its list.** With one entry, its own Start or Stop does the same.
- **No confirmation.** Stop asks for none today, and a stopped board is one click from running again.
- **`up --all` refuses `--port`, `--host`, `--http`, `--allow-writes` and `--open`.** One command must not open every project to the network, and one port cannot serve several boards.

## User Stories

**US-1. As a tray user**, _I want to start every project under Not running with one click_, **so that** _my boards are back after a reboot_. Where: this ticket.

**US-2. As a tray user**, _I want to stop every running board with one click_, **so that** _I can end the day at once_. Where: this ticket.

**US-3. As a terminal user**, _I want `diskette up --all`_, **so that** _I can start what `diskette down --all` stopped_. Where: this ticket.

**US-4. As a user whose board cannot start**, _I want the others to start and the failed one named_, **so that** _I can fix that one_. Where: this ticket.

**US-5. As a user with bookmarks**, _I want each project at its usual address_, **so that** _my links and board settings still match_. Where: this ticket.

## Acceptance Criteria

- AC-1: While two or more projects are listed under Not running, the tray shall show Start all after the last of them; when it is clicked, the tray shall start each listed project, one at a time in name order. (US-1, US-5)
- AC-2: While Start all is still running, a second click on it shall do nothing. (US-1)
- AC-3: While two or more boards run, the tray shall show Stop all after the last of them; when it is clicked, the tray shall stop them all at the same time. (US-2)
- AC-4: If a board does not start or stop from either item, then the tray shall show the notification that the board's own Start or Stop shows, and go on with the others. (US-4)
- AC-5: When `diskette up --all` runs in any folder, it shall start each folder served before that no board runs, one at a time in name order, print `serving <name> at <url>` for each, and start the tray unless `--no-tray` is given. With `--json` it shall print an array of the started boards. (US-3, US-5)
- AC-6: If a board does not start, then `up --all` shall print a warning with its reason and hint, start the others, and exit with an error that says how many did not start. (US-4)
- AC-7: If a folder no longer holds a project, then `up --all` shall remove it from the list with a warning and go on. (US-4)
- AC-8: If every folder served before is already running, `up --all` shall say so and exit 0; if none was served before, it shall exit with an error and a hint. (US-3)
- AC-9: If `up --all` is given `--port`, `--host`, `--http`, `--allow-writes` or `--open`, then it shall refuse and start nothing. (US-3)
- AC-10: The `--help` of `up` and `tray`, the README and `docs/wiki/tray.md` shall describe Start all, Stop all and `up --all`. (US-1, US-2, US-3)

## Design

### The folders to start

`idleFolders` in `internal/cli/boards.go` returns the folders served before that no recorded board runs. The tray and `boards --all` each compute this today, and `up --all` is the third user, so the three share it. `sortFolders` orders folders by name, letter case ignored, then by path, since two projects can share a name.

### `diskette up --all`

It drops the rows of dead boards first, as `up` does, so a project whose board died in a reboot counts as not running. Each project starts through `startBoard`, the function `up` and the tray use, with no flags beyond the default host.

```
serving Alpha at http://localhost:7700
serving Beta at http://localhost:7701
warning: could not start Gamma: <reason>
hint: <hint>
error: 1 board did not start
```

Other messages:

```
every board is already running

error: no board has been served on this machine yet
hint: run diskette up in a project folder

warning: Delta is no longer at /home/you/delta, so it was removed from the list

error: --all and --port cannot be used together
hint: run diskette up --port in the project's folder
```

### The tray

Start all calls the handler of each project's own Start in turn, and Stop all calls the handler of each board's own Stop at the same time, so the notifications and the removal of gone entries stay the same. The menu refreshes every 2 seconds while they run, as today.

## Verification Plan

### VP-1: The tray items (covers AC-1, AC-2, AC-3, AC-4)

- **Preconditions:** a scratch config folder that remembers four projects, one of them with a broken `config.yml`, and a tray on it.
- **Expectations:** the items show and act as described.
- **Verified when:** Start all is absent with one stopped project and present with two; two quick clicks start each project once, at ports that rise in name order; the broken project gives a notification and the others run; Stop all is absent with one running board, and with several leaves none running.

### VP-2: `up --all` (covers AC-5, AC-6, AC-7, AC-8, AC-9)

- **Preconditions:** the same config folder, with one more project whose folder is gone, and an empty config folder.
- **Expectations:** the output and exit codes under Design.
- **Verified when:** each message prints as written, the boards answer at ports that rise in name order, the gone folder leaves `boards --all`, `--json` prints an array, and a refused flag starts nothing.

### VP-3: Documentation (covers AC-10)

- **Preconditions:** none.
- **Expectations:** the four texts name the new items and the flag.
- **Verified when:** a read of them finds each one described as built.

## Amendments

- 2026-12-23, review, changes the order of AC-1 and AC-5: the projects that set `serve.port` start first, then the others, each in name order. In plain name order, a project with no port of its own could take the port another one sets.
- 2026-12-23, review: Start all and `up --all` skip a project that was removed or started on its own since they began, and Stop all ends a Start all that still runs, after the board it is starting, and stops that board too.
- 2026-12-23, review, narrows AC-6: with `--json`, `up --all` prints the array of the boards it started and exits 1, with the reasons on stderr, so that stdout holds one JSON document.
- 2026-12-23, review: the hints of AC-9 name the value a flag takes, as in `run diskette up --port N in the project's folder`.
