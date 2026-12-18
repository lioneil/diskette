# Remove a board from the tray and CLI

**Goal:** Remove a remembered project from the tray menu or with `diskette forget`, list remembered projects with `diskette boards --all`, title running boards by name, and replace the tray's 15-second check with a check on each click.

**Architecture:** Every change is in the CLI package. The tray (`internal/cli/tray.go`) gains a `Not running` label and a Start and Remove submenu per stopped folder, checks an entry when it is clicked, and drops its probe ticker. `forgetCmd` and the `--all` flag of `boardsCmd` are added to `internal/cli/boards.go` beside `downCmd`, over the existing `folders` table and `userdb` methods. No server, API, MCP or web change.

**Tech stack:** Go, cobra, `fyne.io/systray` (the `github.com/lioneil/systray v1.12.3-diskette.2` fork), `modernc.org/sqlite` through `internal/userdb`.

## Global constraints

- Source, comments and commit messages never name the ticket, the spec, the plan, a phase, a task or an acceptance criterion; they describe what the code does.
- Commit subjects are Conventional Commits in the imperative voice, lowercase after the type, with no trailer and no attribution of any kind.
- No em dash or en dash anywhere, comments included.
- Testing effort (`CLAUDE.md`): this work adds no test. The tray and these commands are not business-critical logic, and no bug here has regressed twice. Each task runs `go build ./...` and `go vet ./internal/cli/`; the full suite runs after the user signs off, before the push.
- Doc comments follow the file's style: a full sentence that starts with the function's name and says what it does and why.
- Every user-visible string is quoted in the spec's criteria and below; write them exactly.

## Code grounding

- Modify: `internal/cli/tray.go`: `boardTitle`, `rebuild`, `loop`, `start`, a new `remove` and `dropIfGone` on `*trayMenu`, the `trayRefresh`/`trayProbe` constants and the `trayCmd` Long text.
  - Reuse: the disabled `systray.AddMenuItem(...).Disable()` of the empty-menu message in `rebuild`; `item.AddSubMenuItem` as the running boards' submenus in `rebuild`; `probe` and the `gone` state in `internal/cli/boards.go`; `userdb.DB.RemoveBoard` and `RemoveFolder`; `notify` for every message. `t.remove` and `t.dropIfGone` are new because no tray handler removes a row today.
  - Shared defaults: `boardTitle` has one caller, `rebuild`. `trayProbe` is used only in `loop` and its comment. `pruneFolders` keeps its signature and its one-time call in `loop`. `stopBoard` is unchanged, so `downCmd` is unaffected.
  - Tests: none added (Testing effort). `TestTrayLogin` in `internal/cli/tray_login_test.go` must still build.
  - Layers: CLI only. The server, API, MCP and web board are unchanged: the tray reads the user database directly, as `rebuild` does today.
- Modify: `internal/cli/boards.go`: `boardsCmd` gains `--all`; a new `forgetCmd` after `downCmd`.
  - Reuse: `downCmd` for resolving the current project (`config.Find` and the "not a diskette project" prefix test) and an argument (`filepath.Abs`); `liveBoards` for the running boards; `sameFolder` for matching; `openBoards`; `writeRows` and `a.printJSON`; `AddToSprint` in `internal/domain/sprints.go` for checking every argument before any change.
  - Shared defaults: `boardsCmd` without `--all` prints exactly what it prints today; `TestUpBoardsDown` in `internal/cli/up_test.go` asserts `boards --json` gives `[]` after `down`, which must still hold.
  - Tests: none added (Testing effort).
  - Layers: CLI only; the `folders` table and `userdb.Folders`/`RemoveFolder` exist in `internal/userdb/userdb.go`.
- Modify: `internal/cli/root.go`: `root.AddCommand(...)` registers `a.forgetCmd()` after `a.downCmd()`.
  - Layers: CLI only.
- Modify: `README.md`: the tray paragraph after `diskette down` in the boards section, the boards commands before it, and the command table row after `down`.
- Modify: `docs/wiki/tray.md`: the Liveness, The menu, Start and Failures bullets under How it works, and the first paragraph.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-2, AC-3, AC-4 | VP-1 | Task 1; User Testing Guide steps 3 and 4 |
| US-2 | AC-5, AC-6, AC-7, AC-8, AC-9 | VP-2 | Tasks 3 and 4; User Testing Guide steps 5 to 9, 16 and 17 |
| US-3 | AC-1 | VP-1 | Task 1; User Testing Guide step 3 |
| US-4 | AC-10, AC-11, AC-12, AC-13, AC-15 | VP-3 | Task 2; User Testing Guide steps 10 to 15 |
| US-6 | AC-16 | VP-5 | Task 6; User Testing Guide step 15 |
| (all) | AC-14 | VP-4 | Tasks 1 to 5; User Testing Guide steps 18 and 19 |

## Phase 1: Remove, forget, boards --all and checks on a click

The whole feature is one slice: every part reads or writes the same `boards` and `folders` rows, and the guide drives them together.

### Task 1: Tray menu with Remove and name-only titles

**Kind:** peripheral (menu wiring over an existing table; the project's Testing effort adds no test for it)
**Breaking cases:** a project name with an underscore, `Up_demo`, must show as written in the `Not running` submenu title (targets a submenu title that skips `menuLabel`); Remove on the last stopped folder while no board runs must bring back `No boards yet: run diskette up in a project folder` (targets a stale `Not running` label).

**Files:**

- Modify: `internal/cli/tray.go`

**Interfaces:**

- Consumes: `func (d *userdb.DB) RemoveFolder(folder string) error`; `func notify(title, reason, hint string)`; `func menuLabel(s string) string`; `func (t *trayMenu) listen(item *systray.MenuItem, done <-chan struct{}, handle func())`.
- Produces: `func (t *trayMenu) remove(f userdb.Folder)`.

- [x] **Step 1: Title boards by name.** `boardTitle` returns `menuLabel(b.Name)`, with the comment `// boardTitle is the menu title of a running board: its project name.` This change is already in the working tree on the branch; keep it.
- [x] **Step 2: Build the stopped folders as submenus.** In `rebuild`, after the separator that follows the running boards, add `systray.AddMenuItem("Not running", "").Disable()` when `len(offered) > 0`. Replace the loop that adds `menuLabel("Start "+f.Name)` with one that adds `item := systray.AddMenuItem(menuLabel(f.Name), "")` and listens on `item.AddSubMenuItem("Start", "")` calling `t.start(f)` and on `item.AddSubMenuItem("Remove", "")` calling `t.remove(f)`. Update the `rebuild` doc comment to describe the new layout: running boards with Open, Copy link and Stop; a `Not running` label and the first folders served before that no board runs, each with Start and Remove; a separator; Start at login; Quit.
- [x] **Step 3: Add `remove`.** On `*trayMenu`, after `start`:

  ```go
  // remove deletes the row of folder f, so the tray no longer offers it. listen asks the loop to read the rows again
  // when this returns, which rebuilds the menu without it.
  func (t *trayMenu) remove(f userdb.Folder) {
  	if err := t.db.RemoveFolder(f.Folder); err != nil {
  		notify("Could not remove "+f.Name, err.Error(), "run diskette forget "+f.Folder+" in a terminal")
  	}
  }
  ```

- [x] **Step 4: Update the `tray` help.** In `trayCmd`, the Long text's second sentence becomes: `Its menu lists each running board with Open, Copy link and Stop, and under Not running the folders served before with Start and Remove, and it refreshes within 2 seconds of a board starting or stopping.`
- [x] **Step 5: Build.** Run:

  ```
  go build ./...
  go vet ./internal/cli/
  ```

  Expect no output and exit 0.
- [x] **Step 6: Commit.**

  ```
  git add internal/cli/tray.go
  git commit -m "feat: remove stopped folders from the tray and title boards by name"
  ```

### Task 2: Tray checks an entry on a click

**Kind:** peripheral (tray handlers; the rows they delete are the ones `liveBoards` and `pruneFolders` already delete, and the Testing effort adds no test)
**Breaking cases:** a board killed with `kill -9` must stay in the menu 20 seconds later and leave it on the first Open (targets a timer left running, and a probe skipped on the click); a board that answers slowly (`silent`) must still open (targets treating `silent` as gone).

**Files:**

- Modify: `internal/cli/tray.go`

**Interfaces:**

- Consumes: `func probe(b userdb.Board) boardState` and the constant `gone` from `internal/cli/boards.go`; `func (d *userdb.DB) RemoveBoard(folder string, pid int) error`; `func (d *userdb.DB) RemoveFolder(folder string) error`; `func stopBoard(db *userdb.DB, b userdb.Board) error`; `func notify(title, reason, hint string)`.
- Produces: `func (t *trayMenu) dropIfGone(b userdb.Board) bool`.

- [x] **Step 1: Drop the timer.** In the constants block, remove `trayProbe` and rewrite the comment to say that `trayRefresh` is how often the tray reads the board and folder rows, that a board stopped from a terminal leaves its row at once and so leaves the menu within `trayRefresh`, and that an entry whose board or folder is gone is removed when it is clicked. In `loop`, remove `probe := time.NewTicker(trayProbe)`, its `defer probe.Stop()` and the `case <-probe.C:` branch. The local `probe` variable shadowed the `probe` function, so removing it also frees that name in `loop`. Keep the first `liveBoards(t.db)`, `pruneFolders(t.db)` and `t.refresh(false)` before the `for`, and update the `loop` doc comment: `// loop refreshes the menu every trayRefresh and on a poke. It checks the boards and folders once, when it starts, and after that each click checks its own entry.`
- [x] **Step 2: Add `dropIfGone`.** On `*trayMenu`:

  ```go
  // dropIfGone reports whether b no longer answers at its address, and then removes its row and says so. A board that did
  // not answer in time counts as running, as in liveBoards, since a busy board is still there.
  func (t *trayMenu) dropIfGone(b userdb.Board) bool {
  	if probe(b) != gone {
  		return false
  	}
  	t.db.RemoveBoard(b.Folder, b.PID)
  	notify(b.Name+" is not running", "it was removed from the running boards", "start it again from the menu")
  	return true
  }
  ```

  The name keeps clear of the `gone` constant in `internal/cli/boards.go`, which the body compares against.
- [x] **Step 3: Check on Open and Copy link.** In `rebuild`, the Open handler and the Copy link handler each start with `if t.dropIfGone(b) { return }`.
- [x] **Step 4: Check on Stop.** The Stop handler starts with `if probe(b) == gone { t.db.RemoveBoard(b.Folder, b.PID); return }`, with a comment that a board already gone has nothing to stop, so its row is removed with no notification. The rest is `stopBoard` as today.
- [x] **Step 5: Remove a gone folder on Start.** In `start`, after `cfg, err := config.Load(f.Folder)`, when `errors.Is(err, fs.ErrNotExist)`, call `t.db.RemoveFolder(f.Folder)`, then `notify("Could not start "+f.Name, f.Folder+" no longer holds a diskette project, so it was removed from the menu", "")` and return. Any other error keeps today's path. `errors` and `io/fs` are already imported for `pruneFolders`.
- [x] **Step 6: Build.** Run:

  ```
  go build ./...
  go vet ./internal/cli/
  ```

  Expect no output and exit 0.
- [x] **Step 7: Commit.**

  ```
  git add internal/cli/tray.go
  git commit -m "perf: check tray entries on a click and drop the 15-second check"
  ```

### Task 3: `diskette forget`

**Kind:** peripheral (a CLI command over an existing table; the Testing effort adds no test)
**Breaking cases:** `forget /tmp/dev0257/gamma /tmp/nothing` must leave Gamma in the list (targets removing before checking every argument); `forget` given a path through a symbolic link to a remembered folder must remove the stored row (targets deleting by the typed path instead of the matched row's `Folder`).

**Files:**

- Modify: `internal/cli/boards.go`
- Modify: `internal/cli/root.go`

**Interfaces:**

- Consumes: `func openBoards() (*userdb.DB, string, error)`; `func liveBoards(db *userdb.DB) ([]runningBoard, error)`; `func sameFolder(a, b string) bool`; `func config.Find(dir string) (*config.Config, error)`; `func (d *userdb.DB) Folders() ([]userdb.Folder, error)`; `func (d *userdb.DB) RemoveFolder(folder string) error`; `func fail.New(kind fail.Kind, message, hint string) error`; `func (a *app) info(message string)`; `func (a *app) printJSON(v any) error`.
- Produces: `func (a *app) forgetCmd() *cobra.Command`.

- [x] **Step 1: Add the command.** After `downCmd` in `internal/cli/boards.go`, add `forgetCmd` with:

  ```
  Use:   "forget [FOLDER...]"
  Short: "Remove folders from the list the tray offers to start"
  Long:  "Removes folders from the list of folders served before, which the tray offers to start, or this project's folder when none is named. Every folder is checked before any is removed: a folder whose board is running, or that is not in the list, is refused and nothing is removed. diskette boards --all lists the folders."
  Args:  args are free (zero or more)
  ```

  Mirror `downCmd` for resolving folders: no argument runs `config.Find(os.Getwd())`; an error whose text starts with `not a diskette project` becomes `fail.New(fail.Validation, "this folder is not in a diskette project", "name a folder, or run diskette boards --all to list them")`, and any other error is returned as is; the project's folder is `cfg.Dir`. Each argument goes through `filepath.Abs`. Open the database with `openBoards` and `defer db.Close()`. Read `db.Folders()` and `liveBoards(db)`. Then, for each folder in argument order, before any removal:

  - a running board whose `Folder` matches by `sameFolder` refuses with `fail.New(fail.Validation, b.Name+" is running at "+b.URL, "stop it first: diskette down "+folder)`;
  - no row of `Folders()` matching by `sameFolder` refuses with `fail.New(fail.NotFound, folder+" is not in the list of folders served before", "run diskette boards --all to list them")`;
  - otherwise keep the matched `userdb.Folder` row.

  The running check comes first, since a running board's folder is also in the list. With every folder kept, call `db.RemoveFolder(row.Folder)` for each kept row (the stored path, so a symbolic link or a Windows case difference removes the right row), and print `a.info("removed " + row.Name + " (" + row.Folder + ") from the tray")` for each, or with `a.json` print the kept rows as one JSON array. In the `folder` of the messages above, use the path as resolved (`filepath.Clean` of the absolute path), as `downCmd` uses `target`.
- [x] **Step 2: Register it.** In `internal/cli/root.go`, add `a.forgetCmd()` right after `a.downCmd()` in `root.AddCommand(...)`.
- [x] **Step 3: Build.** Run:

  ```
  go build ./...
  go vet ./internal/cli/
  ```

  Expect no output and exit 0.
- [x] **Step 4: Commit.**

  ```
  git add internal/cli/boards.go internal/cli/root.go
  git commit -m "feat: add diskette forget to remove folders from the tray"
  ```

### Task 4: `diskette boards --all`

**Kind:** peripheral (a listing flag; the Testing effort adds no test)
**Breaking cases:** a folder whose board runs must appear once, as the running board, and never again as `not running` (targets a missing `sameFolder` filter); `boards --json` without `--all` after `down` must still print `[]` (targets the folder rows leaking into the default output, which `TestUpBoardsDown` asserts).

**Files:**

- Modify: `internal/cli/boards.go`

**Interfaces:**

- Consumes: `func liveBoards(db *userdb.DB) ([]runningBoard, error)`; `func (d *userdb.DB) Folders() ([]userdb.Folder, error)`; `func sameFolder(a, b string) bool`; `func writeRows(w io.Writer, rows [][]string) error`; the type `runningBoard struct { userdb.Board; Status string }`.
- Produces: the type `servedFolder struct { userdb.Folder; Status string \`json:"status"\` }`, and the `--all` flag on `boardsCmd`.

- [x] **Step 1: Add the flag and the rows.** `boardsCmd` declares `var all bool` and `c.Flags().BoolVar(&all, "all", false, "also list the folders served before that no board runs")`, so it now builds `c` and returns it as `downCmd` does. With `all`, after `liveBoards`, read `db.Folders()` and keep each folder that no running board matches by `sameFolder`, in the order `Folders` returns, as `servedFolder{f, "not running"}`. JSON: print one `[]any` holding the running boards and then the kept folders, or `[]` when both are empty. Table: after the running rows, add `{f.Name, f.Key, "-", "-", "not running", f.Folder}` per kept folder. With no running board and no kept folder, print `No boards are being served` as today.
- [x] **Step 2: Update the help.** The Long text gains a last sentence: `With --all it also lists the folders served before that no board runs, the ones the tray offers to start, with not running where the start time would be.`
- [x] **Step 3: Build.** Run:

  ```
  go build ./...
  go vet ./internal/cli/
  ```

  Expect no output and exit 0.
- [x] **Step 4: Commit.**

  ```
  git add internal/cli/boards.go
  git commit -m "feat: list folders served before with diskette boards --all"
  ```

### Task 5: README and the tray wiki page

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: text only; the guide's steps 18 and 19 read it against the build.

**Files:**

- Modify: `README.md`
- Modify: `docs/wiki/tray.md`

- [x] **Step 1: README.** In the boards section, the sentence that introduces `diskette boards` and `diskette down` also says that `diskette boards --all` adds the folders served before and that `diskette forget` removes one from that list. The tray paragraph after it says that the menu lists the folders served before under Not running with Start and Remove. Add the row `| \`forget\` | Remove folders from the list the tray offers to start |` to the command table after `down`.
- [x] **Step 2: Wiki.** In `docs/wiki/tray.md`: the first paragraph names Start and Remove under Not running. Replace the Liveness bullet: the tray checks the boards and folders once when it starts, so a tray started after a reboot lists no dead board, and on no timer after that; a board stopped from a terminal removes its own row and leaves the menu within 2 seconds; Open, Copy link and Stop probe their board first, and a board found gone is removed (Open and Copy link say so in a notification, Stop says nothing); Start on a folder whose `config.yml` is gone removes the folder and says so. The menu bullet: each running board is a submenu titled with its project name; below a separator, a disabled `Not running` item and up to 10 folders served before, each a submenu with Start and Remove. The Start bullet: Remove deletes the folder's row, and `diskette forget` does the same from a terminal. The Failures bullet adds `Could not remove <name>`.
- [x] **Step 3: Commit.**

  ```
  git add README.md docs/wiki/tray.md
  git commit -m "docs: describe the tray's Remove, diskette forget and boards --all"
  ```

### Task 6: Notification icon

**Kind:** peripheral (a desktop notification's icon; the Testing effort adds no test)
**Breaking cases:** a tray started from a binary built to `/tmp`, with no `make install`, must still show the icon (targets an icon looked up by theme name); a second tray start with the icon file already written must reuse it (targets a write that fails when the file exists).

**Files:**

- Create: `assets/app/app.go`
- Modify: `internal/cli/tray.go`

**Interfaces:**

- Consumes: `func beeep.Notify(title, message string, icon any) error` from `github.com/gen2brain/beeep` v0.12.0. A `string` icon is sent as the D-Bus `app_icon`, made absolute when the file exists (`notify1` in `notify_unix.go`); a `[]byte` icon is sent only as the `image-data` hint, which GNOME shows in the body, so the header needs a path.
- Produces: `var app.Icon []byte` in package `github.com/lioneil/diskette/assets/app`; `func notifyIcon() string` in `internal/cli/tray.go`.

- [x] **Step 1: Embed the app icon.** Create `assets/app/app.go`, mirroring `assets/tray/tray.go`: package `app`, a package comment `// Package app holds the app icon the tray's notifications show.`, and `//go:embed diskette-48.png` into `var Icon []byte` with the comment `// Icon is the Diskette app icon, 48 px.`
- [x] **Step 2: Write it once where the notification server can read it.** In `internal/cli/tray.go`, add `notifyIcon`, called once from `trayCmd` before `systray.Run` and stored in a package variable that `notify` reads. It writes `app.Icon` to `filepath.Join(os.UserCacheDir(), "diskette", "notify-icon.png")`, creating the folder with mode 0o700, unless a file with the same bytes is already there, and returns the absolute path; on any error it returns the empty string. `notify` passes that string to `beeep.Notify` in place of `""`.
- [x] **Step 3: Prove the header shows it.** Build to the scratchpad, start a scratch tray with `XDG_CONFIG_HOME` under the scratchpad, make a folder served before whose `.diskette/config.yml` is then deleted, click its Start over D-Bus, and take a screenshot of the open notification with `python3 -c "from PIL import ImageGrab; ImageGrab.grab(xdisplay=':1').save('<scratchpad>/notify.png')"`. Expect the Diskette icon in the header next to Diskette. If GNOME shows it only in the body, report it with the screenshot and stop: the header icon then needs the `desktop-entry` hint, which beeep does not send.
- [x] **Step 4: Build.** Run:

  ```
  go build ./...
  go vet ./internal/cli/
  ```

- [x] **Step 5: Commit.**

  ```
  git add assets/app/app.go internal/cli/tray.go
  git commit -m "feat: show the Diskette icon on the tray's notifications"
  ```

### Testing

- [x] **Unit** · N/A: the project's Testing effort adds no test for this work; the existing `go test ./...` runs after sign-off.
- [x] **Feature** · N/A: same reason; `TestUpBoardsDown` keeps covering `boards --json` without `--all`.
- [ ] **Verification** · Spec VP-1, VP-2, VP-3, VP-4 and VP-5, driven by the Manual below (use the `verification` skill).

  Driven 2026-12-19 against a scratch tray over D-Bus; the Manual was corrected in 9 steps.

  - AC-1: pass (VP-1)
  - AC-2: pass (VP-1)
  - AC-3: pass (VP-1)
  - AC-4: pass (code read, VP-1)
  - AC-5: pass (VP-2)
  - AC-6: pass (VP-2)
  - AC-7: pass (VP-2)
  - AC-8: pass (VP-2)
  - AC-9: pass (VP-2)
  - AC-10: pass (VP-3)
  - AC-11: pass (VP-3)
  - AC-12: pass (VP-3)
  - AC-13: pass (VP-3)
  - AC-14: pass (VP-4)
  - AC-15: pass (code read, VP-3)
  - AC-16: not yet verified (VP-5)

##### Manual *(covers VP-1, VP-2, VP-3, VP-4)*

The agent drives the tray over D-Bus, with a scratch config folder so the user's own tray and boards are untouched. A second Diskette icon shows in the panel while the scratch tray runs. Each step runs in a fresh shell, so each block sets `XDG_CONFIG_HOME` again and reads the tray's and the monitor's PIDs from `/tmp/dev0257/tray.pid` and `/tmp/dev0257/monitor.pid`. Step 4 writes `/tmp/dev0257/tray.sh`, which lists the menu labels and clicks an item by its label, since the item ids change on every rebuild.

1. Build the branch:

   ```
   mkdir -p /tmp/dev0257
   cd /storage/development/lioneil/diskette
   go build -o /tmp/dev0257/diskette ./cmd/diskette
   ```

2. Make the four scratch projects:

   ```
   export XDG_CONFIG_HOME=/tmp/dev0257/config
   for p in alpha:AL:Alpha beta:BE:Beta gamma:GA:Gamma delta:DE:Delta; do
     IFS=: read dir key name <<< "$p"
     mkdir -p /tmp/dev0257/$dir
     cd /tmp/dev0257/$dir
     /tmp/dev0257/diskette init --key $key --name $name
   done
   ```

3. Serve each once so the list remembers it, then leave Alpha running:

   ```
   export XDG_CONFIG_HOME=/tmp/dev0257/config
   for d in delta gamma beta alpha; do
     cd /tmp/dev0257/$d
     /tmp/dev0257/diskette up --no-tray
   done
   for d in delta gamma beta; do
     cd /tmp/dev0257/$d
     /tmp/dev0257/diskette down
   done
   ```

4. Write the tray helper, start the scratch tray in the background, and read its menu labels:

   ```
   cat > /tmp/dev0257/tray.sh <<'EOF'
   #!/bin/bash
   # usage: tray.sh labels | tray.sh click LABEL [N]   (the N-th item with that label in menu order, 1-based)
   pid=$(cat /tmp/dev0257/tray.pid)
   name=$(busctl --user list | awk -v pid=$pid '$2==pid {print $1}' | head -1)
   call() { busctl --user call $name /StatusNotifierItem/menu com.canonical.dbusmenu "$@"; }
   items() { call GetLayout iias 0 -- -1 1 label | python3 -c '
   import re,sys
   s=sys.stdin.read()
   for m in re.finditer(r"\(ia\{sv\}av\) (\d+) \d+ (.*?)(?=\(ia\{sv\}av\) \d+ \d+ |$)",s):
       l=re.search(r"\"label\" s \"((?:[^\"\\\\]|\\\\.)*)\"",m.group(2))
       print(m.group(1), l.group(1) if l else ("-" if "separator" in m.group(2) else ""))
   '; }
   case $1 in
    labels) items | awk '{ $1=""; print substr($0,2)}' | tr '\n' '|'; echo ;;
    click) id=$(items | awk -v l="$2" -v n="${3:-1}" '{id=$1; $1=""; if (substr($0,2)==l && ++c==n) print id}')
           echo "clicking $2 #${3:-1} id=$id"; call Event isvu $id clicked s "" 0 ;;
   esac
   EOF
   chmod +x /tmp/dev0257/tray.sh
   export XDG_CONFIG_HOME=/tmp/dev0257/config
   nohup /tmp/dev0257/diskette tray > /tmp/dev0257/tray.log 2>&1 & echo $! > /tmp/dev0257/tray.pid
   sleep 3
   /tmp/dev0257/tray.sh labels
   ```

   Expect these labels, in order, with a leading empty one for the menu root and `-` for each separator: `Alpha`, `Open`, `Copy link`, `Stop`, `-`, `Not running`, `Beta`, `Start`, `Remove`, `Gamma`, `Start`, `Remove`, `Delta`, `Start`, `Remove`, `-`, `Start at login`, `Quit`. Read the raw layout with `1 enabled` in place of `1 label` (`busctl --user call NAME /StatusNotifierItem/menu com.canonical.dbusmenu GetLayout iias 0 -- -1 1 enabled`, NAME being the tray's bus name from `busctl --user list`), and expect `Not running` to carry `"enabled" b false`. A read taken a few seconds after a click can list a submenu's title without its children; read again when that shows.

5. Click Beta's Remove, the first `Remove` item:

   ```
   export XDG_CONFIG_HOME=/tmp/dev0257/config
   /tmp/dev0257/tray.sh click Remove 1
   sleep 3
   /tmp/dev0257/tray.sh labels
   sqlite3 /tmp/dev0257/config/diskette/diskette.sqlite "select name from folders"
   ```

   Expect `Beta` gone from the labels and from the `folders` query.

6. List the folders:

   ```
   export XDG_CONFIG_HOME=/tmp/dev0257/config
   /tmp/dev0257/diskette boards --all
   /tmp/dev0257/diskette boards --all --json
   ```

   Expect the Alpha row with its URL, PID and start time, then these two rows:

   ```
   Gamma  GA  -  -  not running  /tmp/dev0257/gamma
   Delta  DE  -  -  not running  /tmp/dev0257/delta
   ```

   Expect the two folder objects of the JSON to carry `"status": "not running"` and a `served` time.

7. Forget a running folder:

   ```
   export XDG_CONFIG_HOME=/tmp/dev0257/config
   /tmp/dev0257/diskette forget /tmp/dev0257/alpha
   ```

   Expect exit 2 and:

   ```
   error: Alpha is running at http://localhost:PORT
   hint: stop it first: diskette down /tmp/dev0257/alpha
   ```

8. Forget a folder and one that is not in the list:

   ```
   export XDG_CONFIG_HOME=/tmp/dev0257/config
   /tmp/dev0257/diskette forget /tmp/dev0257/gamma /tmp/nothing
   /tmp/dev0257/diskette boards --all
   ```

   Expect exit 2 from `forget` and:

   ```
   error: /tmp/nothing is not in the list of folders served before
   hint: run diskette boards --all to list them
   ```

   Expect Gamma still in `boards --all`.

9. Forget a folder:

   ```
   export XDG_CONFIG_HOME=/tmp/dev0257/config
   /tmp/dev0257/diskette forget /tmp/dev0257/gamma
   sleep 3
   /tmp/dev0257/tray.sh labels
   ```

   Expect `removed Gamma (/tmp/dev0257/gamma) from the tray`, and `Gamma` gone from the tray labels.

10. Forget with no folder, outside a project:

    ```
    export XDG_CONFIG_HOME=/tmp/dev0257/config
    cd /tmp
    /tmp/dev0257/diskette forget
    ```

    Expect exit 2 and:

    ```
    error: this folder is not in a diskette project
    hint: name a folder, or run diskette boards --all to list them
    ```

11. Record notifications, kill Alpha's board, and wait:

    ```
    export XDG_CONFIG_HOME=/tmp/dev0257/config
    nohup dbus-monitor "interface='org.freedesktop.Notifications'" > /tmp/dev0257/notes.log 2>&1 & echo $! > /tmp/dev0257/monitor.pid
    kill -9 $(/tmp/dev0257/diskette boards --json | grep -o '"pid": *[0-9]*' | grep -o '[0-9]*$')
    sleep 20
    /tmp/dev0257/tray.sh labels
    ```

    Expect `Alpha` still listed with `Open`, `Copy link` and `Stop`.

12. Click Alpha's Open:

    ```
    export XDG_CONFIG_HOME=/tmp/dev0257/config
    /tmp/dev0257/tray.sh click Open 1
    sleep 3
    grep -A6 Notify /tmp/dev0257/notes.log
    sleep 3
    /tmp/dev0257/tray.sh labels
    ```

    Expect a notification titled `Alpha is not running` in `notes.log` (it shows twice: the tray's call and the notification daemon's), with this body, no browser window, and `Alpha` listed under `Not running`:

    ```
    It was removed from the running boards. Start it again from the menu.
    ```

13. Click Alpha's Start under `Not running`, the first `Start` item:

    ```
    export XDG_CONFIG_HOME=/tmp/dev0257/config
    /tmp/dev0257/tray.sh click Start 1
    sleep 8
    /tmp/dev0257/tray.sh labels
    ```

    Expect Alpha back above the separator with `Open`, `Copy link` and `Stop`.

14. Kill Alpha again and click its Stop:

    ```
    export XDG_CONFIG_HOME=/tmp/dev0257/config
    grep -c 'member=Notify' /tmp/dev0257/notes.log
    kill -9 $(/tmp/dev0257/diskette boards --json | grep -o '"pid": *[0-9]*' | grep -o '[0-9]*$')
    /tmp/dev0257/tray.sh click Stop 1
    sleep 3
    grep -c 'member=Notify' /tmp/dev0257/notes.log
    sleep 3
    /tmp/dev0257/tray.sh labels
    ```

    Expect the two counts equal (no new notification), and `Alpha` under `Not running`.

15. Delete Delta's configuration and wait:

    ```
    export XDG_CONFIG_HOME=/tmp/dev0257/config
    rm /tmp/dev0257/delta/.diskette/config.yml
    sleep 20
    /tmp/dev0257/tray.sh labels
    ```

    Expect `Delta` still listed.

16. Click Delta's Start, the second `Start` item (Alpha's is the first):

    ```
    export XDG_CONFIG_HOME=/tmp/dev0257/config
    /tmp/dev0257/tray.sh click Start 2
    sleep 3
    grep -A2 'Could not start' /tmp/dev0257/notes.log
    sleep 2
    /tmp/dev0257/tray.sh labels
    ```

    Expect the notification `Could not start Delta` with this body, and `Delta` gone from the labels:

    ```
    /tmp/dev0257/delta no longer holds a diskette project, so it was removed from the menu.
    ```

17. Stop the tray and the monitor by their PID files:

    ```
    kill $(cat /tmp/dev0257/tray.pid)
    kill $(cat /tmp/dev0257/monitor.pid)
    ```

18. Forget Alpha from its folder:

    ```
    export XDG_CONFIG_HOME=/tmp/dev0257/config
    cd /tmp/dev0257/alpha
    /tmp/dev0257/diskette forget
    ```

    Expect:

    ```
    removed Alpha (/tmp/dev0257/alpha) from the tray
    ```

19. Read the help texts and the docs:

    ```
    /tmp/dev0257/diskette tray --help
    /tmp/dev0257/diskette boards --help
    /tmp/dev0257/diskette forget --help
    cat /storage/development/lioneil/diskette/README.md /storage/development/lioneil/diskette/docs/wiki/tray.md
    ```

    Expect no 15-second check, and Remove, `forget`, `boards --all` and the name-only title described as built.

20. Cleanup:

    ```
    export XDG_CONFIG_HOME=/tmp/dev0257/config
    kill $(cat /tmp/dev0257/tray.pid) 2>/dev/null
    kill $(cat /tmp/dev0257/monitor.pid) 2>/dev/null
    /tmp/dev0257/diskette down --all
    rm -rf /tmp/dev0257
    ```

## User Testing Guide

*Rehearsed 2026-12-19: driven once, 2 steps corrected and re-driven.*

*Needs you: Walkthrough steps 1 and 2 start a board and a tray in your terminals; nothing else.*

The guide uses a scratch config folder, so your own tray and boards stay as they are. A second Diskette icon shows in your panel while the scratch tray runs: it is the one whose menu lists Alpha, Beta, Gamma and Delta.

### Setup

1. The branch is built to `/tmp/dev0257/diskette`. To build it again:

   ```
   cd /storage/development/lioneil/diskette
   go build -o /tmp/dev0257/diskette ./cmd/diskette
   ```

2. Four scratch projects exist under `/tmp/dev0257` (Alpha, Beta, Gamma, Delta), and each was served once and stopped, so the scratch list remembers them. To make them again:

   ```
   export XDG_CONFIG_HOME=/tmp/dev0257/config
   for p in alpha:AL:Alpha beta:BE:Beta gamma:GA:Gamma delta:DE:Delta; do
     IFS=: read dir key name <<< "$p"
     mkdir -p /tmp/dev0257/$dir
     cd /tmp/dev0257/$dir
     /tmp/dev0257/diskette init --key $key --name $name
   done
   for d in delta gamma beta alpha; do
     cd /tmp/dev0257/$d
     /tmp/dev0257/diskette up --no-tray
   done
   /tmp/dev0257/diskette down --all
   ```

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4)*

1. In a first terminal, start Alpha's board:

   ```
   export XDG_CONFIG_HOME=/tmp/dev0257/config
   cd /tmp/dev0257/alpha
   /tmp/dev0257/diskette up --no-tray
   ```

2. In a second terminal, start the scratch tray in the foreground (Ctrl+C stops it in Cleanup):

   ```
   export XDG_CONFIG_HOME=/tmp/dev0257/config
   /tmp/dev0257/diskette tray
   ```

3. Open the menu of the new Diskette icon. Expect `Alpha` with the submenu Open, Copy link and Stop; a separator; a grayed-out `Not running`; then `Beta`, `Gamma` and `Delta` (the order they were served, newest first), each with the submenu Start and Remove.
4. Choose Beta, then Remove. Expect Beta gone from the menu the next time you open it.
5. In the first terminal, list the folders:

   ```
   /tmp/dev0257/diskette boards --all
   ```

   Expect Alpha's row with its address, then Gamma and Delta with `-` for URL and PID and `not running` for STARTED.

6. Forget a running folder:

   ```
   /tmp/dev0257/diskette forget /tmp/dev0257/alpha
   ```

   Expect:

   ```
   error: Alpha is running at http://localhost:PORT
   hint: stop it first: diskette down /tmp/dev0257/alpha
   ```

7. Forget a folder and one that is not in the list:

   ```
   /tmp/dev0257/diskette forget /tmp/dev0257/gamma /tmp/nothing
   ```

   Expect this error, and Gamma still in `boards --all`:

   ```
   error: /tmp/nothing is not in the list of folders served before
   hint: run diskette boards --all to list them
   ```

8. Forget Gamma:

   ```
   /tmp/dev0257/diskette forget /tmp/dev0257/gamma
   ```

   Expect this line, and Gamma gone from the tray menu within 2 seconds:

   ```
   removed Gamma (/tmp/dev0257/gamma) from the tray
   ```

9. Forget with no folder, outside a project:

   ```
   cd /tmp
   /tmp/dev0257/diskette forget
   ```

   Expect:

   ```
   error: this folder is not in a diskette project
   hint: name a folder, or run diskette boards --all to list them
   ```

10. Kill Alpha's board without letting it clean up:

    ```
    kill -9 $(/tmp/dev0257/diskette boards --json | grep -o '"pid": *[0-9]*' | grep -o '[0-9]*$')
    ```

11. Wait 20 seconds and open the tray menu. Expect Alpha still listed as running: the tray no longer checks on a timer.
12. Choose Alpha, then Open. Expect no browser, a notification `Alpha is not running` saying it was removed from the running boards and can be started again from the menu, and Alpha under `Not running`.
13. Choose Alpha under `Not running`, then Start. Expect Alpha back at the top with Open, Copy link and Stop. Kill it again with the command in step 10, then choose Alpha, then Stop. Expect Alpha under `Not running` and no notification.
14. Delete Delta's configuration:

    ```
    rm /tmp/dev0257/delta/.diskette/config.yml
    ```

    Expect Delta still in the menu.

15. Choose Delta, then Start. Expect the notification `Could not start Delta`, with the Diskette icon in its header next to the name Diskette, saying that `/tmp/dev0257/delta` no longer holds a diskette project, so it was removed from the menu, and Delta gone from the menu.
16. Forget Alpha from its folder:

    ```
    cd /tmp/dev0257/alpha
    /tmp/dev0257/diskette forget
    ```

    Expect this line, and the menu down to `No boards yet: run diskette up in a project folder`:

    ```
    removed Alpha (/tmp/dev0257/alpha) from the tray
    ```

17. List the folders again:

    ```
    /tmp/dev0257/diskette boards --all
    ```

    Expect:

    ```
    No boards are being served
    ```

18. Read the help texts:

    ```
    /tmp/dev0257/diskette forget --help
    /tmp/dev0257/diskette boards --help
    ```

    Expect `forget` described as removing folders from the list the tray offers to start, and `--all` listed on `boards`.

19. Read the tray's help:

    ```
    /tmp/dev0257/diskette tray --help
    ```

    Expect Remove under Not running, the check on a click, and no 15-second check.

### Cleanup

1. Stop the scratch tray with Ctrl+C in the second terminal.
2. In the first terminal:

   ```
   /tmp/dev0257/diskette down --all
   unset XDG_CONFIG_HOME
   rm -rf /tmp/dev0257
   ```
