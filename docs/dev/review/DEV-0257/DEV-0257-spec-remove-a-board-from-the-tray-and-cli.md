# Remove a board from the tray and CLI

The tray remembers every folder a board was served from and offers Start for it, and today nothing removes one but deleting the project. With this feature, a folder that is not running has Remove beside Start in the tray, `diskette forget` removes folders from a terminal, and `diskette boards --all` lists them. The tray also stops checking its entries every 15 seconds: it checks an entry when the user clicks it, and an entry found gone is removed then, with a notification. A running board's entry is titled with its project name alone.

## Decisions

- **The tray takes its rows as valid between clicks.** Today `loop` in `internal/cli/tray.go` calls `liveBoards` and `pruneFolders` every 15 seconds; `liveBoards` sends each board `GET /api/v1/meta`, and `read` in `internal/httpserver/server.go` runs `Index.Refresh` first, which stats every ticket file of the project. The menu needs the answer only on a click, so the timer goes and each click checks its own entry. The check once at tray start stays, since a tray started after a reboot finds every board row stale. Trade-off: a board that dies while the tray runs stays in the menu until it is clicked.
- **A running board has no Remove.** Remove is offered under `Not running` only; Stop moves a board there. A Remove on a running board would leave the board running with no entry, or stop it as a side effect.
- **`diskette forget` checks every folder before it removes any**, as `AddToSprint` in `internal/domain/sprints.go` checks every code before it changes a ticket (`diskette sprint add`). A typo in one of three paths leaves all three in the list. This changes the ticket's Bulk operations, which removed each folder it could.
- **`diskette forget` asks the boards whether they run**, through `liveBoards`, as `diskette down` and `diskette boards` do: a command runs once on request, so its one probe per board costs nothing between runs, and a stale board row cannot refuse a folder.
- **`diskette boards --all` adds rows to the same list.** A folder with no running board is a row whose STARTED cell reads `not running`, the column where `boards` already shows `not answering`; in JSON it is a `userdb.Folder` with `"status": "not running"`. A separate `--folders` flag or a second table was rejected: one list answers "what does the tray show".
- **The `Not running` label is a disabled menu item.** With running boards titled by name alone, the label is what tells a running board from a stopped one. It is built as the empty-menu message is built in `rebuild`: `systray.AddMenuItem(...).Disable()`.

## User Stories

**US-1. As someone who runs boards from the tray**, _I want to remove a project that is not running from the tray menu_, **so that** _the menu lists only the projects I use_. Where: this ticket.

**US-2. As someone working in a terminal**, _I want to list the projects the tray remembers and remove them with a command_, **so that** _I can clean up the tray without opening it_. Where: this ticket.

**US-3. As someone reading the tray menu**, _I want each running board titled with its project name alone_, **so that** _the menu is short and its names are easy to scan_. Where: this ticket.

**US-4. As someone who leaves the tray running all day**, _I want the tray to check an entry only when I click it, and to remove an entry it finds gone_, **so that** _an idle tray does no work and the menu still corrects itself_. Where: this ticket.

**US-6. As someone who reads the tray's notifications**, _I want each one to show the Diskette icon_, **so that** _I can tell at a glance which app sent it_. Where: this ticket.

**US-5. As someone who runs boards from the tray**, _I want to stop a running board from its submenu_, **so that** _it moves under Not running, where I can remove it_. Where: exists: `rebuild` and `stopBoard` in `internal/cli/tray.go` and `internal/cli/boards.go`.

## Acceptance Criteria

- AC-1: The tray menu shall title each running board's submenu with its project name alone, holding Open, Copy link and Stop. (US-3)
- AC-2: While a folder served before has no running board, the tray menu shall list it below a disabled `Not running` item, as a submenu titled with its project name that holds Start and Remove; the menu shall list at most 10 such folders, the most recently served first. (US-1)
- AC-3: When the user clicks Remove, the tray shall delete that folder's row from the user database and rebuild the menu without it. (US-1)
- AC-4: If Remove cannot delete the row, the tray shall show the notification `Could not remove <name>`, whose body is the error and then `Run diskette forget <folder> in a terminal.` (US-1)
- AC-5: When `diskette forget` names folders and none is refused, it shall remove from the list of folders served before every row that names each folder, through a symbolic link or not, and print `removed <name> (<folder>) from the tray` for each, or with `--json` print the removed folders as a JSON array of `{folder, name, key, served}`. (US-2)
- AC-6: When `diskette forget` names no folder, it shall act on the project the current folder is in; if the current folder is in no project, it shall exit 2 with `this folder is not in a diskette project` and the hint `name a folder, or run diskette boards --all to list them`. (US-2)
- AC-7: If a named folder's board is running, `diskette forget` shall exit 2 with `<name> is running at <url>` and the hint `stop it first: diskette down <folder>`, and remove no folder. (US-2)
- AC-8: If a named folder is not in the list of folders served before, `diskette forget` shall exit 2 with `<folder> is not in the list of folders served before` and the hint `run diskette boards --all to list them`, and remove no folder. (US-2)
- AC-9: When `diskette boards --all` runs, it shall list the running boards and then each folder served before that has no running board, the latter with its name, key and folder, `-` for URL and PID, and `not running` in the STARTED column; with `--json`, each such folder shall be an object `{folder, name, key, served, status: "not running"}` after the running boards. Without `--all`, `diskette boards` shall print what it prints today. (US-2)
- AC-10: The tray shall check its boards and folders once when it starts and on no timer after that, and shall keep reading the `boards` and `folders` rows every 2 seconds. (US-4)
- AC-11: When the user clicks Open or Copy link on a board whose probe finds it gone, the tray shall delete the board's row, skip the action, and show the notification `<name> is not running` with the body `It was removed from the running boards. Start it again from the menu.` (US-4)
- AC-12: When the user clicks Stop on a board whose probe finds it gone, the tray shall delete the board's row and show no notification. (US-4)
- AC-13: When the user clicks Start on a folder whose `.diskette/config.yml` is gone, the tray shall delete the folder's row and show the notification `Could not start <name>` with the body `The Diskette project is not found.` (US-4)
- AC-14: The `--help` of `tray`, `boards` and `forget`, the README and `docs/wiki/tray.md` shall describe the menu, the checks on a click, `forget` and `boards --all` as built. (US-1, US-2, US-3, US-4)
- AC-15: If the tray cannot delete the row of an entry it found gone, it shall show the notification `Could not remove <name>`, whose body is the error and then `Run diskette forget <folder> in a terminal.` for a folder or `Run diskette boards in a terminal.` for a board, in place of the notification that says the entry was removed. (US-4)
- AC-16: Every desktop notification the tray shows shall carry the Linux tray icon, taken from the binary itself, so a tray started from any build shows it; if the icon cannot be written where the notification server can read it, the notification shall be shown without an icon, as before. (US-6)

## Design

### Tray menu (`rebuild` in `internal/cli/tray.go`)

`boardTitle` returns `menuLabel(b.Name)`. After the running boards and the separator that already follows them when both lists have entries, `rebuild` adds `systray.AddMenuItem("Not running", "").Disable()` when at least one folder is offered, then one `systray.AddMenuItem(menuLabel(f.Name), "")` per offered folder with two submenu items: `Start`, which calls `t.start(f)` as today, and `Remove`, which calls a new `t.remove(f)`. The empty-menu message, the login item and Quit are unchanged. `t.remove(f)` calls `t.db.RemoveFolder(f.Folder)` and, on an error, `notify("Could not remove "+f.Name, err.Error(), "run diskette forget "+f.Folder+" in a terminal")`; `listen` pokes the loop after the handler, so the menu is rebuilt at once.

### Checks on a click (`loop`, the handlers and `start` in `internal/cli/tray.go`)

`loop` keeps its first `liveBoards(t.db)` and `pruneFolders(t.db)` and the 2-second `refresh` ticker, and loses the `probe` ticker and the `trayProbe` constant. The Open and Copy link handlers call a new `t.dropIfGone(b)` first: it returns true after `probe(b) == gone`, in which case it calls `t.db.RemoveBoard(b.Folder, b.PID)` and `notify(b.Name+" is not running", "it was removed from the running boards", "start it again from the menu")`, and the handler returns. A `silent` probe counts as running, as in `liveBoards`. The Stop handler checks `probe(b) == gone` first and then only removes the row; otherwise it calls `stopBoard` as today. `t.start(f)` checks `errors.Is(err, fs.ErrNotExist)` on the `config.Load` error, and then calls `t.db.RemoveFolder(f.Folder)` and `notify("Could not start "+f.Name, "The Diskette project is not found.", "")`. Any other error notifies as today.

### `diskette forget` (`forgetCmd` in `internal/cli/boards.go`)

`Use: "forget [FOLDER...]"`. With no argument it resolves the project with `config.Find(os.Getwd())` and the same "not a diskette project" test `downCmd` makes; each argument goes through `filepath.Abs`. It opens the user database with `openBoards`, reads `db.Folders()` and `liveBoards(db)`, and checks every folder in order before it removes any: a folder with no row matched by `sameFolder` is refused with `fail.NotFound`, and a folder whose running board `sameFolder` matches is refused with `fail.Validation`. With no refusal, it calls `db.RemoveFolder` with each matched row's stored folder, so a symbolic link or a Windows case difference removes the right row, and prints each line or the JSON array. The command is registered in `root.go` after `downCmd`.

### `diskette boards --all` (`boardsCmd` in `internal/cli/boards.go`)

A `--all` flag. With it, after `liveBoards`, the command reads `db.Folders()` and appends each folder that no running board matches by `sameFolder`, in the order `Folders` returns (the most recently served first). The table row is `{name, key, "-", "-", "not running", folder}`. The JSON output becomes an array whose running entries are `runningBoard` as today and whose folder entries are a struct embedding `userdb.Folder` with `Status string \`json:"status"\`` set to `not running`. With nothing to list, the command prints `No boards are being served` as today, or `[]` in JSON.

### Documentation

The `tray` Long text names Remove and the checks on a click; the `boards` Long text names `--all`; `forget` has its own Short and Long. The README's boards section and its command table gain `forget` and `boards --all`, and its tray paragraph names Remove. `docs/wiki/tray.md` replaces its Liveness bullet and updates The menu, Start and Failures bullets.

## Verification Plan

### VP-1: Tray menu and Remove (covers AC-1, AC-2, AC-3, AC-4)

- **Preconditions:** a scratch config folder (`XDG_CONFIG_HOME`) holding one running scratch board and two scratch folders served before; the new binary; a tray started with that config folder on the user's desktop session.
- **Expectations:** the menu lists the running board by name with Open, Copy link and Stop, then `Not running` disabled, then each stopped folder by name with Start and Remove. Remove on one folder drops it from the menu and from the `folders` table. A Remove whose database write fails shows the `Could not remove` notification.
- **Verified when:** the menu's labels, read over D-Bus from the scratch tray, match the layout in AC-1 and AC-2; after a D-Bus click on Remove, the folder is gone from the labels within 2 seconds and from `sqlite3 ... "select folder from folders"`. The failure notification of AC-4 is checked by reading the code path, since a failing write needs a broken database.

### VP-2: `diskette forget` and `diskette boards --all` (covers AC-5, AC-6, AC-7, AC-8, AC-9)

- **Preconditions:** the same scratch config folder, one running scratch board and two stopped scratch folders.
- **Expectations:** `boards --all` lists the running board and then the stopped folders with `not running`; `forget` on a stopped folder removes it; `forget` on the running board's folder, on an unknown folder, and on a mix of a good and an unknown folder each refuse and remove nothing; `forget` with no argument in a stopped project removes that project; `forget` with no argument outside any project gives the AC-6 error.
- **Verified when:** each command's output, exit code and the `folders` rows after it match AC-5 to AC-9 word for word.

### VP-3: Checks on a click (covers AC-10, AC-11, AC-12, AC-13, AC-15)

- **Preconditions:** the scratch tray from VP-1; a board in its menu whose process is then killed with `kill -9`, so its row stays; a stopped folder whose `.diskette/config.yml` is then deleted.
- **Expectations:** the dead board stays in the menu while nobody clicks it (no 15-second check). A row the tray cannot delete gives the AC-15 notification, checked by reading the code path, since a failing write needs a broken database. Open on it removes it and shows `<name> is not running`; Stop on a second dead board removes it with no notification. Start on the folder with no config removes it and shows `Could not start <name>`.
- **Verified when:** the labels read over D-Bus still list the dead board 20 seconds after the kill; after each click, the labels and the `boards` and `folders` rows lose the entry within 2 seconds, and the notification text matches (read with `dbus-monitor` on `org.freedesktop.Notifications`, or seen on screen).

### VP-5: Notification icon (covers AC-16)

- **Preconditions:** the branch built; a scratch tray as in VP-3, on GNOME 46 with the AppIndicator extension.
- **Expectations:** a notification the scratch tray shows, such as `Could not start <name>`, has the tray icon in its header next to the name Diskette, in place of the generic placeholder.
- **Verified when:** a screenshot of the open notification shows the tray icon in the header, and `dbus-monitor` shows the `Notify` call's `app_icon` argument as the absolute path of a PNG that exists.

### VP-4: Documentation (covers AC-14)

- **Preconditions:** the branch built.
- **Expectations:** `diskette tray --help`, `diskette boards --help` and `diskette forget --help` describe the behavior above; the README and `docs/wiki/tray.md` match it.
- **Verified when:** a read of the texts together finds no mention of the 15-second check; `tray --help`, the README and the wiki page name Remove, the checks on a click and the title as the project name; `forget --help` describes `forget`; `boards --help` names `--all`; the README and the wiki page name `forget` and `boards --all`.

## Amendments

- 2026-12-19, review: AC-5 changed from "it shall remove each from the list of folders served before" to "it shall remove from the list of folders served before every row that names each folder, through a symbolic link or not". `serve` records the folder as given, so one project served through a symbolic link and through its real path has two rows, and removing one left the project in the tray.
- 2026-12-19, review: AC-15 added. The tray ignored a failed row delete and still said the entry was removed.
- 2026-12-19, user: AC-16, US-6 and VP-5 added. The user asked for an icon on the tray's notifications, which showed GNOME's generic placeholder. `notify` in `internal/cli/tray.go` passed beeep an empty icon.
- 2026-12-19, user: AC-13 changed from "with the body `<folder> no longer holds a diskette project, so it was removed from the menu.`" to "with the body `The Diskette project is not found.`". The user asked for a simpler message.
- 2026-12-19, user: AC-16 changed from "the Diskette app icon" to "the Linux tray icon", and VP-5 with it. The user asked the notifications to reuse the tray icon in place of the rainbow app icon, so a new tray icon changes both.
- 2026-12-19, review: VP-4's Verified when changed from "a read of each text" to a read of the texts together, since `boards --help` has no reason to name Remove.
