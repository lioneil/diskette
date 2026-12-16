# Show running boards in a system tray

**Goal:** `diskette tray` puts one Diskette icon in the Linux panel, the macOS menu bar or the Windows taskbar, whose menu lists the running boards with Open, Copy link and Stop and the folders served before with Start, and `diskette up` starts it unless `--no-tray` is given.

**Architecture:** A fork of `fyne.io/systray` (`github.com/lioneil/systray`, two fixes, each also offered upstream) draws the tray. A `folders` table in the per-user database remembers every folder `serve` registered. The start-and-wait of `up` becomes `startBoard(...)`, which the tray calls for Start. The tray reads the `boards` and `folders` rows every 2 seconds, probes liveness every 15 seconds through `liveBoards`, and rebuilds the menu with `ResetMenu` when the rows changed. One tray per user is held by an exclusive lock on `tray.lock`. Launchers (a Linux desktop file, a macOS app bundle, a Windows Start menu shortcut) are written by `make install` and the install scripts, and the release builds on a Mac runner because the macOS backend needs cgo.

**Tech stack:** Go 1.26, cobra, `fyne.io/systray` v1.12.2 through the fork, `github.com/godbus/dbus/v5`, `github.com/gen2brain/beeep`, `github.com/atotto/clipboard`, `github.com/gofrs/flock`, `golang.org/x/sys/windows`, GoReleaser, GitHub Actions, POSIX `sh` and PowerShell.

## Global constraints

- One tray per user: `diskette tray` holds an exclusive lock on `tray.lock` in the diskette folder of the user config folder (the folder `userdb.Path` names). A second one prints `the tray is already running` with the info badge and exits 0. No process id check.
- The tray refreshes from the `boards` and `folders` rows every 2 seconds, probes liveness through `liveBoards` every 15 seconds, and rebuilds the menu with `ResetMenu` only when the rows changed. It never rebuilds on a menu opening, since `fyne.io/systray` v1.12.2 has no such hook.
- A left click opens the menu on every system: the tray never calls `SetOnTapped`.
- `go.mod` uses `replace fyne.io/systray => github.com/lioneil/systray v1.12.3-diskette.1`. The fork's `go.mod` keeps the module path `fyne.io/systray`, which Go requires of a replacement.
- Every new error is `fail.New(kind, message, hint)` with the wording of the spec's Errors list, and the tray shows each through `notify`.
- No new automated tests: under Testing effort the menu holds no business logic. The existing suite must keep passing, and the proof is the Verification Plan.
- A library claim is proven by running it at the pinned version: `github.com/atotto/clipboard` and `github.com/gen2brain/beeep` must each build with `CGO_ENABLED=0` for linux and windows. When one needs cgo, stop and report.
- `GOOS=windows go vet ./...` works on Linux. `GOOS=darwin go vet` does not: the library's darwin files need cgo, so the macOS build is proven by `ci.yml` on `macos-latest`.
- Commits: Conventional Commits, subject only, no trailers and no attribution of any kind. No ticket codes, phase labels or `docs/` paths in source, scripts, workflows, tests, commit subjects or pull request bodies. No em or en dashes anywhere.
- Servers and trays run in the foreground of a background Bash task and are stopped before an agent finishes; none is left running.

## Code grounding

- Create: `github.com/lioneil/systray` (the fork, outside this repository), branches `fix-windows-small-icon`, `fix-macos-accessory-policy` and `diskette`, tag `v1.12.3-diskette.1`.
  - Reuse: upstream `fyne-io/systray` at tag `v1.12.2`, read in the module cache at `/home/lioneil/go/pkg/mod/fyne.io/systray@v1.12.2/`. The Windows fix changes `loadIconFrom` in `systray_windows.go` (line 800), whose two callers are `setIcon` (line 257, the tray icon) and the menu item icon function (line 1049, which then calls `iconToBitmap`). The macOS fix changes `applicationDidFinishLaunching` in `systray_darwin.m` (line 90), which the external-loop start also calls (line 388). No new file.
  - Tests: none new. The fork has no test for either function; `systray_windows_test.go` and `systray_test.go` must keep passing.
  - Layers: the fork only; diskette's server, API, CLI, MCP tools and web board are unchanged by it.
- Modify: `internal/userdb/userdb.go`: `Open` creates a `folders` table beside `boards`; new type `Folder` and methods `AddFolder`, `Folders`, `RemoveFolder`.
  - Reuse: `AddBoard`, `Boards` and `RemoveBoard` in the same file, which the new methods mirror (the RFC 3339 text column, the sort in Go after the query, the single connection with `busy_timeout(5000)`).
  - Tests: none new; `internal/userdb/userdb_test.go` already covers the mirrored board methods.
  - Layers: storage only. API, MCP and web: N/A, the rows are read by the tray alone.
- Modify: `internal/cli/serve.go`: `serveCmd`'s `RunE` calls `registry.AddFolder` right after `registry.AddBoard`, and a failure is a warning, as the board row's is.
  - Shared defaults: `serve`'s flags, messages and output are unchanged; the serve tests keep passing with the registry pointed at the temp path `TestMain` sets.
  - Layers: CLI only.
- Modify: `internal/cli/up.go`: the start-and-wait in `upCmd`'s `RunE` (log file, `serve` arguments, `startDetached`, `waitForBoard`) moves into `startBoard`; `up` calls it, then `startTray` unless AC-2 applies; new flag `--no-tray`.
  - Reuse: `logPath`, `waitForBoard`, `alreadyServedAt`, `startFailure`, `alreadyUp` and `startDetached` (`detach_unix.go`, `detach_windows.go`) stay as they are; `startTray` starts `os.Executable()` with `tray` through `startDetached` the way `startBoard` starts `serve`.
  - Shared defaults: `startBoard` is the only caller of the code it takes from `up`; the tray is the second caller. `up`'s flags, output, `--json` shape and error text do not change.
  - Layers: CLI only.
- Create: `internal/cli/tray.go`: `trayCmd`, the menu build, the 2 s and 15 s loop, the handlers for Open, Copy link, Stop and Start, `notify`, `trayIcon`, `trayTooltip`.
  - Reuse: `openBrowser` (`serve.go`), `stopBoard` and `liveBoards` and `openBoards` and `sameFolder` and `resolveFolder` (`boards.go`), `startBoard` (`up.go`), `fail.New` and `a.info`; the library's own `example/main.go` for the `ClickedCh` loop. No existing unit draws a tray or sends a notification, so `notify` is new.
  - Tests: none new (Testing effort: native menu, no business logic).
  - Layers: CLI only. MCP: N/A, an agent runs the CLI. API: N/A, the tray is a desktop program. Web: N/A.
- Create: `internal/cli/tray_linux.go`, `internal/cli/tray_other.go` (`//go:build !linux`): `trayHost() bool` and `desktopAvailable() bool`.
  - Reuse: `github.com/godbus/dbus/v5`, already in `go.sum` through the library, and `org.freedesktop.DBus.NameHasOwner`.
  - Tests: none new. Layers: CLI only.
- Create: `internal/cli/tray_windows.go`, `internal/cli/tray_other_windows.go` (`//go:build !windows`): `freeConsole()` and `lightTaskbar() bool`.
  - Reuse: `golang.org/x/sys/windows` and `golang.org/x/sys/windows/registry`; `golang.org/x/sys` is already a dependency (`go.mod`), and `detach_windows.go` is the model for a file per system.
  - Tests: none new. Layers: CLI only.
- Create: `assets/tray/tray.go`: package `tray`, the embedded icons.
  - Reuse: `web/embed.go`, which embeds `dist` with `go:embed` in a small package. The files are DEV-0204's: `tray-22.png`, `trayTemplate@2x.png`, `tray-light.ico`, `tray-dark.ico`.
  - Tests: none new. Layers: CLI only.
- Modify: `internal/lock/lock.go`: new `TryAcquire(path string) (*Lock, bool, error)`.
  - Reuse: `Acquire` and `Lock.Release` in the same file, and `gofrs/flock`.
  - Tests: none new (Testing effort); `internal/lock/lock_test.go`, if it exists, keeps passing.
  - Layers: CLI only.
- Modify: `internal/cli/root.go`: `root.AddCommand` gains `a.trayCmd()` after `a.downCmd()`.
- Modify: `internal/cli/up_test.go`: `TestUpBoardsDown` passes `--no-tray` to `up`, so a test never starts a tray.
  - Shared defaults: the only test caller of `up`.
- Modify: `go.mod`, `go.sum`: the `replace`, the `fyne.io/systray` requirement and the three direct dependencies.
- Modify: `Makefile`: `install` writes the desktop file and the `hicolor` icons on Linux, `uninstall` removes them, and `release` builds with cgo on macOS.
- Modify: `install.sh`, `install.ps1`: write and remove the launchers.
- Modify: `.goreleaser.yaml`: two builds, and the icons in the archives. Modify: `.github/workflows/release.yml`: Mac runner for `build`, `workflow_dispatch`. Modify: `scripts/notices.sh`: cgo for the darwin pass.
  - Reuse: `ci.yml` already builds and tests on the three systems when started by hand, so it does not change.
- Modify: `README.md` (Features, Usage, Commands, Installation). Create: `docs/wiki/tray.md`. Modify: `docs/wiki/work/releases.md`, `docs/wiki/work/install-script.md`.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-17, AC-18, AC-19, AC-20 | VP-1, VP-4, VP-6, VP-7 | Tasks 1 to 3 (AC-18), 6, 7, 8, 13; `TestUpBoardsDown` keeps passing with `--no-tray` |
| US-2 | AC-4, AC-5, AC-6, AC-7 | VP-3, VP-4, VP-5 | Tasks 9, 10, 11 |
| US-3 | AC-8, AC-9, AC-10, AC-11, AC-17 | VP-1 | Task 7 |
| US-4 | AC-12, AC-13 | VP-1 | Tasks 4, 5, 7 |
| US-5 | AC-14 | VP-1 | Task 7 |
| US-6 | AC-15 | VP-1, VP-5 | Task 7 |
| US-7 | AC-16 | VP-2 | Tasks 6, 7 |
| Docs | AC-21 | VP-8 | Tasks 7, 8, 12, 14 |

## Phase 1: the fork

Two fixes to `fyne.io/systray` v1.12.2 in `github.com/lioneil/systray`, each on a branch of its own from the `v1.12.2` tag so each becomes an upstream pull request, and a `diskette` branch that merges both and has the tag diskette's `go.mod` uses. It is testable on its own: the fork builds and vets for Linux and Windows here.

### Task 1: the Windows tray icon at the small-icon size

**Kind:** peripheral (a size argument in a platform call; no business logic)
**Breaking cases:** a menu item icon must still load with `LR_DEFAULTSIZE` as before (targets the fix shrinking menu icons, which `iconToBitmap` then draws); the same file loaded once for the tray and once for a menu item must give two handles (targets the `loadedImages` cache returning the first size for the second caller).

**Files:**

- Modify (in the fork): `systray_windows.go`

**Interfaces:**

- Consumes: `func (t *winTray) loadIconFrom(src string) (windows.Handle, error)`; `pGetSystemMetrics.Call(index)`, declared at line 53 of `systray_windows.go`.
- Produces: `func (t *winTray) loadIconFrom(src string, small bool) (windows.Handle, error)`

- [x] **Step 1: Fork and clone.** Fork the library to the account, without cloning, and clone the fork into the scratchpad:

  ```
  gh repo fork fyne-io/systray --clone=false
  ```

  ```
  git clone https://github.com/lioneil/systray /tmp/claude-1000/s/755205061312/scratchpad/systray
  ```

  ```
  git -C /tmp/claude-1000/s/755205061312/scratchpad/systray fetch https://github.com/fyne-io/systray --tags
  ```

  ```
  git -C /tmp/claude-1000/s/755205061312/scratchpad/systray switch -c fix-windows-small-icon v1.12.2
  ```

- [x] **Step 2: Implement.** In `loadIconFrom`, add the parameter `small bool`. The cache key is `src` when `small` is false and `src + "|small"` when it is true, so one file loaded at both sizes gives two handles. When `small` is true, read `cx` and `cy` from `pGetSystemMetrics.Call(49)` and `pGetSystemMetrics.Call(50)` (`SM_CXSMICON`, `SM_CYSMICON`, declared as local constants as `iconToBitmap` declares them at line 838) and pass them to `pLoadImage.Call` with the flag `LR_LOADFROMFILE` alone; when it is false, keep `0, 0` and `LR_LOADFROMFILE|LR_DEFAULTSIZE`. `setIcon` (line 257) calls `t.loadIconFrom(src, true)`; the menu item icon function (line 1049) calls `wt.loadIconFrom(iconFilePath, false)`. Windows then picks the frame drawn for 100%, 125% or 150% scaling from a multi-frame `.ico`.
- [x] **Step 3: Check it builds.** In the fork folder: `GOOS=windows go build ./...` and `go vet ./...`, both exit 0. (`GOOS=windows go vet ./...` fails at upstream's `systray_windows_test.go:47`, a stale call that fails at `v1.12.2` too.)
- [x] **Step 4: Commit and push.** Subject `fix: load the tray icon at the small icon size on Windows`, then `git push origin fix-windows-small-icon`.

### Task 2: the macOS tray without a Dock icon

**Kind:** peripheral (one Objective-C call; no business logic)
**Breaking cases:** N/A: a one-line change to a native call that only a Mac can run; the Guide's macOS section checks it (`diskette up` shows no Dock icon).

**Files:**

- Modify (in the fork): `systray_darwin.m`

**Interfaces:**

- Consumes: `- (void)applicationDidFinishLaunching:(NSNotification *)aNotification` in `SystrayAppDelegate` (line 90), called by AppKit and by `nativeStart` (line 388).
- Produces: the same method, which also sets the activation policy.

- [x] **Step 1: Branch.** `git -C /tmp/claude-1000/s/755205061312/scratchpad/systray switch -c fix-macos-accessory-policy v1.12.2`
- [x] **Step 2: Implement.** As the first statement of `applicationDidFinishLaunching`, add the call below with a comment saying a tray program outside an app bundle has no `LSUIElement` key, so without it macOS shows a Dock icon:

  ```objc
  [[NSApplication sharedApplication] setActivationPolicy:NSApplicationActivationPolicyAccessory];
  ```

- [x] **Step 3: Commit and push.** Subject `fix: show no Dock icon for a tray outside an app bundle on macOS`, then `git push origin fix-macos-accessory-policy`. This file cannot be built on Linux; Task 13 proves it through `ci.yml` on `macos-latest`.

### Task 3: the diskette branch and tag

**Kind:** peripheral (release plumbing of a fork)
**Breaking cases:** N/A: a merge of two branches that change different files.

**Files:**

- None in this repository.

**Interfaces:**

- Produces: the tag `v1.12.3-diskette.1` on `github.com/lioneil/systray`, which Task 7 puts in `go.mod`.

- [x] **Step 1: Merge.** In the fork folder, branch from the tag and merge both fixes:

  ```
  git -C /tmp/claude-1000/s/755205061312/scratchpad/systray switch -c diskette v1.12.2
  ```

  ```
  git -C /tmp/claude-1000/s/755205061312/scratchpad/systray merge --no-ff fix-windows-small-icon -m "merge: the small icon fix for Windows"
  ```

  ```
  git -C /tmp/claude-1000/s/755205061312/scratchpad/systray merge --no-ff fix-macos-accessory-policy -m "merge: the accessory policy fix for macOS"
  ```

- [x] **Step 2: Tag and push.**

  ```
  git -C /tmp/claude-1000/s/755205061312/scratchpad/systray tag v1.12.3-diskette.1
  ```

  ```
  git -C /tmp/claude-1000/s/755205061312/scratchpad/systray push origin diskette v1.12.3-diskette.1
  ```

- [x] **Step 3: Check the merge builds.** In the fork folder, `GOOS=windows go build ./...`, `go vet ./...` and `go test ./...` exit 0 on the `diskette` branch.

### Testing

- [x] **Unit** · N/A: the fork's own tests (`systray_test.go`, `systray_windows_test.go`) run in Task 3, and neither fix has a test of its own; the spec adds none.
- [x] **Feature** · N/A: the fork has no feature test. The tray built on it is proven in Phases 2 and 3.
- [x] **Verification** · Spec VP-8, the fork half only: the fork branches and the tag exist. The two upstream pull requests are filed in Task 13, after `ci.yml` has built the fork on macOS and Windows, so VP-8 is ticked in Phase 3.

##### Manual *(covers VP-8, the fork half)*

1. Run `git -C /tmp/claude-1000/s/755205061312/scratchpad/systray status --short` and expect no output.
2. Run `git ls-remote --tags https://github.com/lioneil/systray v1.12.3-diskette.1` and expect one line.
3. Run `git ls-remote --heads https://github.com/lioneil/systray` and expect the heads `diskette`, `fix-windows-small-icon` and `fix-macos-accessory-policy`.
4. In the fork folder, run `GOOS=windows go build ./...` and expect exit 0.
5. In the fork folder, run `git diff v1.12.2 diskette --stat` and expect two files, `systray_windows.go` and `systray_darwin.m`.

## Phase 2: the registry, the tray and `up`

The `folders` table, `startBoard`, `diskette tray` with its lock, menu, notifications and icons, and `up` starting the tray. It is testable on this Linux machine with a scratch config folder. The launchers and the release are Phase 3.

### Task 4: the folders table and serve recording folders

**Kind:** core (the data the Start list reads)
**Breaking cases:** a second `AddFolder` for the same folder must leave one row with a later `served` (targets a duplicate row listing a folder twice); `Folders` must return a folder served an hour ago after one served a minute ago, newest first, whatever the time zone each was written in (targets sorting text that carries different UTC offsets).

**Files:**

- Modify: `internal/userdb/userdb.go`, `internal/cli/serve.go`

**Interfaces:**

- Consumes: `func Open(path string) (*DB, error)`; `func (d *DB) AddBoard(b Board) error`; `serveCmd`'s `registry *userdb.DB`, `folder`, `name` and `s.Config().Project.Key`.
- Produces:

```go
type Folder struct {
	Folder string    `json:"folder"`
	Name   string    `json:"name"`
	Key    string    `json:"key"`
	Served time.Time `json:"served"`
}
func (d *DB) AddFolder(f Folder) error          // inserts or replaces the row, and sets Served to now
func (d *DB) Folders() ([]Folder, error)        // newest Served first
func (d *DB) RemoveFolder(folder string) error
```

- [x] **Step 1: The table.** In `Open`, after the `boards` table: `CREATE TABLE IF NOT EXISTS folders (folder TEXT PRIMARY KEY, name TEXT NOT NULL, key TEXT NOT NULL, served TEXT NOT NULL)`. Update the package comment to say the database also remembers the folders that were served.
- [x] **Step 2: The methods.** `AddFolder` is `INSERT ... ON CONFLICT (folder) DO UPDATE SET name, key, served`, with `served` written as `time.Now().UTC().Format(time.RFC3339Nano)`. `Folders` reads every row, parses `served`, and sorts newest first in Go with `sort.SliceStable`, as `Boards` sorts. `RemoveFolder` is `DELETE FROM folders WHERE folder = ?`.
- [x] **Step 3: serve records the folder.** In `serveCmd`'s `RunE`, in the `if registry != nil` block right after `registry.AddBoard`, call `registry.AddFolder(userdb.Folder{Folder: folder, Name: name, Key: s.Config().Project.Key})`; on an error, `a.warn("could not record this folder in the list of served folders: " + err.Error())`.
- [x] **Step 4: Run the packages.** `go test ./internal/userdb/ ./internal/cli/ -count=1` exits 0.
- [x] **Step 5: Commit.** `feat: remember the folders a board was served from`

### Task 5: startBoard comes out of up

**Kind:** core (starting a process and waiting for its row, which `up` and the tray both depend on)
**Breaking cases:** `up --port <taken>` must still fail with `serve`'s error and leave no row (targets a child that dies before registering, now reached through the extracted function); a board started between `up`'s check and `serve`'s own must still print `<name> is already served at <url>` and exit 0 (targets the `boardExited` branch losing its `alreadyServedAt` handling in the move).

**Files:**

- Modify: `internal/cli/up.go`

**Interfaces:**

- Consumes: `func startDetached(newCmd func() *exec.Cmd) (*exec.Cmd, error)`; `func waitForBoard(db *userdb.DB, pid int, exited <-chan struct{}) (userdb.Board, outcome)`; `func logPath(dir, key, folder string) string`; `func alreadyServedAt(path string) (string, bool)`; `func startFailure(path, reason string) error`; `func (d *DB) Boards() ([]Board, error)`.
- Produces:

```go
// startOptions are the serve flags a board is started with. host is the address checkServeFlags returned.
type startOptions struct {
	host        string
	network     bool
	port        int
	portSet     bool
	allowWrites bool
}

// startBoard starts the board of the project cfg describes as a detached serve, with its log in the folder of dbPath,
// and waits until it answers. It returns the board and true; or, when another board took the folder between the
// caller's check and serve's own, that board and false; or an error.
func startBoard(db *userdb.DB, dbPath string, cfg *config.Config, o startOptions) (userdb.Board, bool, error)
```

- [x] **Step 1: Extract.** Move everything in `upCmd`'s `RunE` from `os.Executable()` through the `switch outcome` into `startBoard`, unchanged in behavior: the `serve` arguments (`--http` or `--host`, `--port` only when `o.portSet`, `--allow-writes`), `child.Dir`, the `PWD` and `DISKETTE_LOG` environment, the log file, `startDetached`, the `exited` channel, `waitForBoard`, and the three outcomes. `boardUp` returns `(board, true, nil)`; `boardExited` with an `alreadyServedAt` line returns the recorded board for the folder (the loop over `db.Boards()` that builds `other` today) and `false`; the other cases return `startFailure(...)`. The log path comes from `logPath(filepath.Dir(dbPath), cfg.Project.Key, cfg.Dir)`.
- [x] **Step 2: up calls it.** `RunE` keeps `checkServeFlags`, `config.Find`, `openBoards`, the already-running check, and the output: it builds `startOptions{host: host, network: f.network, port: f.port, portSet: c.Flags().Changed("port"), allowWrites: f.allowWrites}`, calls `startBoard`, sends a `false` result to `a.alreadyUp(name, runningBoard{Board: b, Status: "answering"}, f.browse)`, and prints `serving ... at ...`, `log: ...` and `--json` as before, the log path being `logPath(filepath.Dir(dbPath), cfg.Project.Key, folder)`.
- [x] **Step 3: Run the package.** `go test ./internal/cli/ -count=1` and `go vet ./...` exit 0.
- [x] **Step 4: Commit.** `refactor: move starting a board out of the up command`

### Task 6: the tray's building blocks

**Kind:** core for the lock (it decides whether a second tray starts), peripheral for the rest
**Breaking cases:** `TryAcquire` on a path whose lock is held must return `false` and no error at once, without waiting 5 seconds (targets copying `Acquire`'s timeout); a path in a folder that does not exist yet must still give the lock (targets a first run before the diskette folder exists).

**Files:**

- Modify: `internal/lock/lock.go`
- Create: `assets/tray/tray.go`, `internal/cli/tray_linux.go`, `internal/cli/tray_other.go`, `internal/cli/tray_windows.go`, `internal/cli/tray_other_windows.go`

**Interfaces:**

- Consumes: `func Acquire(stateDir string) (*Lock, error)`; `func (l *Lock) Release() error`; `flock.New(path)`, `(*Flock).TryLock() (bool, error)`.
- Produces:

```go
func TryAcquire(path string) (*Lock, bool, error)   // internal/lock: the exclusive lock on the file path, without waiting

package tray                                         // assets/tray
var Linux []byte         // tray-22.png
var MacTemplate []byte   // trayTemplate@2x.png
var WindowsLight []byte  // tray-light.ico
var WindowsDark []byte   // tray-dark.ico

func trayHost() bool           // tray_linux.go: org.kde.StatusNotifierWatcher has an owner on the session bus; tray_other.go: true
func desktopAvailable() bool   // tray_linux.go: DISPLAY, WAYLAND_DISPLAY, DBUS_SESSION_BUS_ADDRESS or $XDG_RUNTIME_DIR/bus; tray_other.go: true
func freeConsole()             // tray_windows.go: FreeConsole, error ignored; tray_other_windows.go: nothing
func lightTaskbar() bool       // tray_windows.go: SystemUsesLightTheme; tray_other_windows.go: true
```

- [x] **Step 1: The lock.** `TryAcquire` makes the folder of `path` (`os.MkdirAll`, 0700), calls `flock.New(path).TryLock()`, and returns `(&Lock{f: f}, true, nil)` when it got the lock, `(nil, false, nil)` when another process holds it, and `(nil, false, err)` on any other error. It mirrors `Acquire` and skips its retry loop.
- [x] **Step 2: The icons.** `assets/tray/tray.go` is package `tray` with four `//go:embed` variables, as `web/embed.go` embeds `dist`. The file name `trayTemplate@2x.png` must be accepted by `go:embed`; if the compiler refuses the `@`, embed through a `//go:embed *.png *.ico` pattern into an `embed.FS` and read the four names from it. macOS gets the 32 px `@2x` file only: the library's darwin `SetTemplateIcon` takes one image and sets it to 16 points (`systray_darwin.m` line 402), which is sharp on a Retina screen and scaled down on a standard one.
- [x] **Step 3: The Linux host and display checks.** `tray_linux.go` (`//go:build linux`): `trayHost` connects with `dbus.ConnectSessionBus()`, calls `conn.BusObject().Call("org.freedesktop.DBus.NameHasOwner", 0, "org.kde.StatusNotifierWatcher")` and returns the boolean; a connection error returns `false`. `desktopAvailable` returns true when `DISPLAY`, `WAYLAND_DISPLAY` or `DBUS_SESSION_BUS_ADDRESS` is non-empty, or `os.Stat(filepath.Join(os.Getenv("XDG_RUNTIME_DIR"), "bus"))` succeeds. `tray_other.go` (`//go:build !linux`) returns true from both.
- [x] **Step 4: The Windows files.** `tray_windows.go` (`//go:build windows`): `freeConsole` calls `windows.NewLazySystemDLL("kernel32.dll").NewProc("FreeConsole").Call()` and ignores the result, since a tray started by `up` has no console; `lightTaskbar` reads the DWORD `SystemUsesLightTheme` from `HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize` with `registry.OpenKey(registry.CURRENT_USER, ..., registry.QUERY_VALUE)` and returns true for 1, and true when the key cannot be read. The spec names `AppsUseLightTheme`; the taskbar follows `SystemUsesLightTheme`, which is the value that sets whether the taskbar is light or dark, so this file reads that one. `tray_notwindows.go` (`//go:build !windows`) has the two no-op versions; the name `tray_other_windows.go` cannot be used, because Go reads a `_windows` suffix as a build constraint.
- [x] **Step 5: Run the package.** `go vet ./...` and `GOOS=windows go vet ./...` exit 0 (the new files compile; nothing calls them yet).
- [x] **Step 6: Commit.** `feat: add the building blocks of the system tray`

### Task 7: the tray command

**Kind:** core for the loop (which boards the menu shows and when), peripheral for the menu wiring
**Breaking cases:** a board stopped from a terminal while the menu is closed must leave the menu within 2 seconds and its folder must appear under Start (targets a menu rebuilt only on the 15 second probe); a board whose process died with `kill -9` must leave within 15 seconds (targets trusting the `boards` rows alone); a handler of a menu item removed by `ResetMenu` must not fire for the new menu (targets a leaked `ClickedCh` goroutine that stops or starts the wrong board).

**Files:**

- Create: `internal/cli/tray.go`
- Modify: `internal/cli/root.go`, `go.mod`, `go.sum`

**Interfaces:**

- Consumes: `func openBoards() (*userdb.DB, string, error)`; `func liveBoards(db *userdb.DB) ([]runningBoard, error)`; `func stopBoard(db *userdb.DB, b userdb.Board) error`; `func startBoard(db *userdb.DB, dbPath string, cfg *config.Config, o startOptions) (userdb.Board, bool, error)`; `var openBrowser func(url string) error`; `func sameFolder(a, b string) bool`; `func lock.TryAcquire(path string) (*lock.Lock, bool, error)`; `func config.Load(dir string) (*Config, error)`; `trayHost() bool`; `freeConsole()`; `lightTaskbar() bool`; the variables `tray.Linux`, `tray.MacTemplate`, `tray.WindowsLight` and `tray.WindowsDark` (all `[]byte`) of `assets/tray`; from the library `systray.Run(onReady, onExit func())`, `SetIcon([]byte)`, `SetTemplateIcon(template, regular []byte)`, `SetTooltip(string)`, `AddMenuItem(title, tooltip string) *MenuItem`, `(*MenuItem).AddSubMenuItem(title, tooltip string) *MenuItem`, `AddSeparator()`, `ResetMenu()`, `Quit()`, `(*MenuItem).ClickedCh`, `(*MenuItem).Disable()`.
- Produces:

```go
func (a *app) trayCmd() *cobra.Command
func notify(title, reason, hint string)           // beeep.Notify(title, reason then hint as sentences); beeep.AppName is "Diskette"; a failure to notify is ignored
func fullStop(s string) string                    // s with a full stop added when it has none, or "" when s is empty
func trayTooltip(n int) string                    // "Diskette: 1 board running", "Diskette: 0 boards running", "Diskette: 3 boards running"
func boardTitle(b userdb.Board) string            // "<name> (<key>) <url>"
func setTrayIcon()                                // darwin: SetTemplateIcon(tray.MacTemplate, tray.MacTemplate); windows: SetIcon(tray.WindowsLight) or WindowsDark by lightTaskbar(); otherwise SetIcon(tray.Linux)
func pruneFolders(db *userdb.DB)                  // removes the folders whose config.yml no longer exists
```

- [x] **Step 1: Dependencies.** In the repository folder, add the library through the fork and the three modules, and resolve their versions with `go get`:

  ```
  go mod edit -require=fyne.io/systray@v1.12.2
  ```

  ```
  go mod edit -replace=fyne.io/systray=github.com/lioneil/systray@v1.12.3-diskette.1
  ```

  ```
  go get github.com/atotto/clipboard github.com/gen2brain/beeep github.com/godbus/dbus/v5
  ```

  Run `go mod tidy` after `tray.go` exists (step 2), since it drops requirements nothing imports. Then prove each new library at the version `go.mod` pins: `CGO_ENABLED=0 GOOS=linux go build ./...` and `CGO_ENABLED=0 GOOS=windows go build ./...` exit 0. When either fails because a library needs cgo, stop and report which.
- [x] **Step 2: The command.** `trayCmd`: `Use: "tray"`, `Short: "Show the running boards in the system tray"`, `Args: args(0, "tray")`, and a `Long` that says it runs in the foreground until Quit, lists each running board with Open, Copy link and Stop and the folders served before with Start, refreshes within 2 seconds, that one tray runs per user, and on Linux needs a tray host (on GNOME, the AppIndicator extension). `RunE`:
  1. `freeConsole()`.
  2. `dir` is the folder of `boardsDBPath()`. `lock.TryAcquire(filepath.Join(dir, "tray.lock"))`; `false` prints `a.info("the tray is already running")` and returns nil; an error returns `fail.New(fail.Internal, "could not start the tray: "+err.Error(), "check that "+dir+" can be written")`. Release the lock when `RunE` returns.
  3. `openBoards()` (its error text is the spec's `could not open the board registry`: build it here with `fail.New(fail.Internal, "could not open the board registry: "+err.Error(), "check that "+dir+" can be written")`).
  4. When `!trayHost()`, `a.fail("no system tray is available", "on GNOME, install the AppIndicator extension")` and go on, since the library logs `systray error: failed to register` and registers again when `org.kde.StatusNotifierWatcher` appears.
  5. `systray.Run(onReady, onExit)`; `onExit` closes the database.
- [x] **Step 3: onReady.** Call `setTrayIcon()` (on `darwin`, `systray.SetTemplateIcon(tray.MacTemplate, tray.MacTemplate)`; on `windows`, `systray.SetIcon(tray.WindowsLight)` or `WindowsDark` by `lightTaskbar()`; otherwise `systray.SetIcon(tray.Linux)`). Never call `SetOnTapped`. Then build the menu once, then start one goroutine with two `time.Ticker`s and a `poke` channel (capacity 1):
  - every 2 seconds, and on a `poke`: read `db.Boards()` and `db.Folders()`; build a signature string from each board's folder, name, key, url and each folder's folder, name and key, in order; when it differs from the last one, rebuild. On Windows the same tick re-reads `lightTaskbar()` and calls `setTrayIcon()` when it changed.
  - every 15 seconds: `liveBoards(db)`, which probes each row and deletes the dead ones, then `pruneFolders(db)`: for each `db.Folders()` row, `config.Load(row.Folder)`, and `db.RemoveFolder` only when the error satisfies `errors.Is(err, fs.ErrNotExist)` (any other config error keeps the row).
- [x] **Step 4: The menu.** `rebuild(boards, folders)` calls `systray.ResetMenu()`, closes the previous generation's `done` channel and makes a new one, then adds, top to bottom: for each board, `sub := systray.AddMenuItem(boardTitle(b), "")` with `AddSubMenuItem("Open", "")`, `"Copy link"` and `"Stop"`; when there is at least one board and one folder to offer, `systray.AddSeparator()`; for each of the first 10 folders (newest first) that no running board has (`sameFolder`), `systray.AddMenuItem("Start "+f.Name, "")`; `systray.AddSeparator()` when the section above it holds anything; and `quit := systray.AddMenuItem("Quit", "")`. With no board and no folder, add `systray.AddMenuItem("No boards yet: run diskette up in a project folder", "")` and `Disable()` it, above Quit. After the rebuild, `systray.SetTooltip(trayTooltip(len(boards)))`. Each item gets a goroutine `for { select { case <-item.ClickedCh: handle(); case <-done: return } }`, so an item removed by `ResetMenu` stops listening. *Amended after the Phase 2 Manual:* the library's `Remove` closes `ClickedCh`, and a closed channel is always ready, so the receive also returns when the channel is closed (`case _, ok := <-item.ClickedCh: if !ok { return }`); without it each rebuild ran the removed items' Open, Stop and Quit.
- [x] **Step 5: The handlers.** Each runs off the UI thread (its own goroutine) and sends on `poke` when it finishes. Open: `openBrowser(b.URL)`; an error is `fail.New(fail.Internal, "could not open a browser: "+err.Error(), "open "+b.URL+" yourself")`. Copy link: `clipboard.WriteAll(b.URL)`; an error is `fail.New(fail.Internal, "could not copy the link: "+err.Error(), "on Linux, install wl-copy, xclip or xsel")`. Stop: `stopBoard(db, b)`; an error is `fail.New(fail.Internal, "could not stop "+b.Name+": "+err.Error(), "run diskette down "+b.Folder+" in a terminal")`. Start: `cfg, err := config.Load(f.Folder)`, then `startBoard(db, dbPath, cfg, startOptions{host: "127.0.0.1"})` (serve's defaults, no flags); an error is `fail.New(fail.Validation, "could not start "+f.Name+": "+<the startBoard error's message>, <its hint>)`. Every error goes to `notify(failText(err))`; the tray keeps running. Quit calls `systray.Quit()`.
- [x] **Step 6: notify and its helpers.** `notify(message)` calls `beeep.Notify("Diskette", message, "")` at the signature the pinned version has (read it from the module cache), and ignores its error. `failText` is `fail.As(err)`'s message, then `"\n"` and the hint when it is not empty. *Amended after the Phase 2 Manual:* GNOME showed the app name `DefaultAppName` and ran message and hint together, and Copy link repeated the clipboard library's error. `trayCmd` sets `beeep.AppName = "Diskette"`; `notify(title, reason, hint)` replaces `notify` and `failText`, with the failure as the title (`Could not start <name>`, `Could not stop <name>`, `Could not copy the link`, `Could not open a browser`) and reason then hint as sentences in the body; Copy link drops the reason when `clipboard.Unsupported` is true. `trayTooltip` and `boardTitle` are as in Interfaces.
- [x] **Step 7: Register.** In `root.go`, add `a.trayCmd()` after `a.downCmd()` in `root.AddCommand`.
- [x] **Step 8: Tidy and check.** `go mod tidy`, then `go vet ./...`, `GOOS=windows go vet ./...` and `CGO_ENABLED=0 GOOS=windows go build ./...` exit 0, and `go build -o diskette ./cmd/diskette` builds. `GOOS=darwin go vet` is not run: the library's darwin files need cgo, and `ci.yml` on `macos-latest` proves that build in Task 13.
- [x] **Step 9: Commit.** `feat: show the running boards in a system tray`

### Task 8: up starts the tray

**Kind:** core (what `up` starts, and when it must not)
**Breaking cases:** `up --no-tray` must start no tray (targets the flag read after the start); `up` run twice must start one tray (targets the already-running check missing, which would print `the tray is already running` into `tray.log` and leave a second process for a moment); on Linux with `DISPLAY`, `WAYLAND_DISPLAY` and `DBUS_SESSION_BUS_ADDRESS` all empty and no `$XDG_RUNTIME_DIR/bus`, `up` must start none and print nothing about it (targets a headless run, such as CI and an SSH session, getting a tray that cannot show).

**Files:**

- Modify: `internal/cli/up.go`, `internal/cli/up_test.go`

**Interfaces:**

- Consumes: `func startDetached(newCmd func() *exec.Cmd) (*exec.Cmd, error)`; `func desktopAvailable() bool`; `func lock.TryAcquire(path string) (*lock.Lock, bool, error)`; `var boardsDBPath func() (string, error)`.
- Produces: `func (a *app) startTray(dbPath string)`, and the flag `--no-tray` of `up`.

- [x] **Step 1: The flag.** In `upCmd`, add `var noTray bool` and `c.Flags().BoolVar(&noTray, "no-tray", false, "do not start the system tray")`. It belongs to `up` only. Add to `Long`: after the board answers, `up` starts `diskette tray` in the background unless `--no-tray` is given, the tray is already running, or this is a Linux session with no display and no session bus.
- [x] **Step 2: startTray.** After the output and `openIfAsked` in the success path of `RunE` (not in the already-up path), call `a.startTray(dbPath)` unless `noTray`. `startTray` returns without output when `!desktopAvailable()`, or when `lock.TryAcquire(filepath.Join(filepath.Dir(dbPath), "tray.lock"))` returns `false` (release the lock it got at once, so the tray can take it). Otherwise it makes `logs/` (0700), truncates and opens `logs/tray.log` (0600) in the folder of `dbPath`, and starts `os.Executable()` with the argument `tray` through `startDetached`, with stdout and stderr the log file, `cmd.Process.Release()` after a successful start, and no wait. A failure to start is `a.warn("could not start the tray: " + err.Error())`; `up` still exits 0.
- [x] **Step 3: The test.** In `up_test.go`, `TestUpBoardsDown` runs `step("up", "up", "--no-tray", "--port", "0")`.
- [x] **Step 4: Run the package.** `go test ./internal/cli/ -count=1` and `go vet ./...` exit 0.
- [x] **Step 5: Commit.** `feat: start the system tray with diskette up`

### Testing

- [x] **Unit** · N/A: no new unit test, under Testing effort. `AddFolder`, `Folders` and `RemoveFolder` mirror the board methods `internal/userdb/userdb_test.go` already covers; the existing suite runs at this boundary: `go test ./... -count=1` exits 0.
- [x] **Feature** · N/A: no new feature test (a native menu holds no business logic). `TestUpBoardsDown` in `internal/cli/up_test.go` keeps passing with `--no-tray`.
- [x] **Verification** · Spec VP-1 and VP-2: the Manual below, on Linux here. The expectations that need eyes on the panel (Open reaching the browser, the left click, the icon at the panel size) are in the User Testing Guide, and are ticked there by the user.

##### Manual *(covers VP-1, VP-2)*

This machine runs `XDG_CURRENT_DESKTOP=ubuntu:GNOME` with the extension `ubuntu-appindicators@ubuntu.com` enabled, and `org.kde.StatusNotifierWatcher` has an owner. Re-read `echo $XDG_CURRENT_DESKTOP` and `gnome-extensions list --enabled` first; step 22 runs on a private session bus on any desktop; the D-Bus reads of the menu in step 8 work on KDE too.

1. Build the branch; the binary is `/storage/development/lioneil/diskette/diskette`:

   ```
   make -C /storage/development/lioneil/diskette build
   ```

2. Make the scratch folders:

   ```
   mkdir -p /tmp/claude-1000/s/755205061312/scratchpad/tray/config /tmp/claude-1000/s/755205061312/scratchpad/tray/bin /tmp/claude-1000/s/755205061312/scratchpad/tray/nobin /tmp/claude-1000/s/755205061312/scratchpad/tray/a /tmp/claude-1000/s/755205061312/scratchpad/tray/b /tmp/claude-1000/s/755205061312/scratchpad/tray/c
   ```

3. Write the fake browser `/tmp/claude-1000/s/755205061312/scratchpad/tray/bin/xdg-open` with the Write tool and make it executable: a `#!/bin/sh` script that appends `"$1"` and a newline to `/tmp/claude-1000/s/755205061312/scratchpad/tray/opened.log`. Every Open in this Manual is read from that file, and no step may open the user's real browser. Then write the wrapper `/tmp/claude-1000/s/755205061312/scratchpad/tray/d` and make it executable. It runs the binary in the folder named by its first argument, with a scratch user config folder, so the real database is untouched, and with the fake browser first on `PATH`:

   ```sh
   #!/bin/sh
   cd "$1" || exit 1
   shift
   exec /usr/bin/env XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/tray/config PATH="/tmp/claude-1000/s/755205061312/scratchpad/tray/bin:${TRAY_PATH:-/usr/bin:/bin}" /storage/development/lioneil/diskette/diskette "$@"
   ```

   ```
   chmod 755 /tmp/claude-1000/s/755205061312/scratchpad/tray/d
   chmod 755 /tmp/claude-1000/s/755205061312/scratchpad/tray/bin/xdg-open
   ```

4. Make three projects (run each as its own command):

   ```
   /tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/a init --key TA --name "Tray A"
   ```

   ```
   /tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/b init --key TB --name "Tray B"
   ```

   ```
   /tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/c init --key TC --name "Tray C"
   ```

5. In the background of the Bash tool, watch notifications; its output file is read in steps 17 to 20:

   ```
   dbus-monitor "interface='org.freedesktop.Notifications',member='Notify'"
   ```

6. Start the first board and the tray (AC-1):

   ```
   /tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/a up --port 7790
   ```

   Expect exit 0, `serving Tray A at http://localhost:7790` and a `log:` line, with no word about a tray. Then run `pgrep -af "diskette tray"` and expect exactly one process. The file `/tmp/claude-1000/s/755205061312/scratchpad/tray/config/diskette/logs/tray.log` must hold no `error` line. (VP-1)
7. Start the second board, and try a second tray (AC-3):

   ```
   /tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/b up --port 7791
   ```

   ```
   /tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/a tray
   ```

   Expect the second command to print `the tray is already running` and exit 0, and `pgrep -af "diskette tray"` still to show one process. (VP-1)
8. Read the menu through D-Bus. Find the item's bus name:

   ```
   gdbus call --session --dest org.kde.StatusNotifierWatcher --object-path /StatusNotifierWatcher --method org.freedesktop.DBus.Properties.Get org.kde.StatusNotifierWatcher RegisteredStatusNotifierItems
   ```

   Take the entry that holds the tray's pid from `pgrep` (a name such as `:1.512/StatusNotifierItem` or `org.kde.StatusNotifierItem-<pid>-1`); call it `ITEM`, and read its menu:

   ```
   gdbus call --session --dest ITEM --object-path /StatusNotifierItem/menu --method com.canonical.dbusmenu.GetLayout -- 0 -1 "[]"
   ```

   Expect, in order: a submenu `Tray A (TA) http://localhost:7790` holding `Open`, `Copy link`, `Stop`; a submenu `Tray B (TB) http://localhost:7791` with the same three; a separator; `Quit`. No Start item, since both folders are running. (VP-1: AC-8)
9. Read the tooltip:

   ```
   gdbus call --session --dest ITEM --object-path /StatusNotifierItem --method org.freedesktop.DBus.Properties.Get org.kde.StatusNotifierItem ToolTip
   ```

   Expect `Diskette: 2 boards running`. (VP-1: AC-10)
10. Click Copy link of Tray A. With the ids from step 8 (`ID` is the id of that `Copy link` entry), send the click, then read the clipboard:

    ```
    gdbus call --session --dest ITEM --object-path /StatusNotifierItem/menu --method com.canonical.dbusmenu.Event ID "clicked" "<0>" 0
    ```

    ```
    wl-paste
    ```

    On an X11 session, read it with `xclip -selection clipboard -o`. Expect `http://localhost:7790`. (VP-1: AC-9)
11. Click Stop of Tray A the same way. Within 2 seconds, run `/tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/a boards` and expect only Tray B, then read the layout again and expect `Tray A (TA) http://localhost:7790` gone, a separator, and an item `Start Tray A` above `Quit`. (VP-1: AC-9, AC-14)
12. Click `Start Tray A`. Expect, within the 10 seconds `startBoard` waits, `boards` to list Tray A again on a port from 7700 up (serve's default range), and the layout to show it as a submenu and no Start item. (VP-1: AC-13)
13. Stop a board from a terminal: `/tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/b down`. Within 2 seconds the layout must lack Tray B's submenu and hold `Start Tray B`; the tooltip reads `Diskette: 1 board running`. Start it again from a terminal with `up --port 7791` in folder `b` and expect the submenu back within 2 seconds. (VP-1: AC-14)
14. Kill a board without letting it clean up: read its pid with `/tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/a boards --json`, run `kill -9 <pid of Tray B>`, and read the layout every 3 seconds. Expect Tray B's submenu gone within 15 seconds and `Start Tray B` listed. Restart it with `up` in folder `b`. (VP-1: AC-14)
15. Click `Quit` and expect `pgrep -af "diskette tray"` to show nothing in 3 seconds, and both boards still running (`boards`). (VP-1)
16. Prove `--no-tray` and the empty menu. Stop every board and start `c` without a tray:

    ```
    /tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/c down --all
    ```

    ```
    /tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/c up --no-tray --port 7792
    ```

    Expect `pgrep -af "diskette tray"` to show nothing. (VP-1: AC-2)
17. Fail a Start. Edit `/tmp/claude-1000/s/755205061312/scratchpad/tray/c/.diskette/config.yml` with the Edit tool to add the two lines `serve:` and `  port: 65535`. Stop its board (`down` in folder `c`). In the background of the Bash tool hold the port:

    ```
    python3 -m http.server 65535 --bind 127.0.0.1
    ```

    Start the tray in the foreground of another background task, so its output is readable:

    ```
    /tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/c tray
    ```

    Click `Start Tray C` through D-Bus (re-read the layout for its id). Read the `dbus-monitor` output: expect a `Notify` from the app `Diskette` titled `Could not start Tray C`, whose body is the port-in-use reason as a sentence followed by `Run diskette up --port N with a free port.`, and the tray still running. Stop the python task. (VP-1: AC-15)
18. Click `Start Tray C` again after removing the two lines from `config.yml`: it must start (a board on 7700 or higher). Click Quit.
19. Fail a Copy link. Start the board of `a` with `up --no-tray --port 7790`, then start the tray with no clipboard tool on its path, as a background task:

    ```
    /usr/bin/env TRAY_PATH=/tmp/claude-1000/s/755205061312/scratchpad/tray/nobin /tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/a tray
    ```

    Click Copy link of Tray A through D-Bus. Expect a `Notify` from the app `Diskette` titled `Could not copy the link`, whose body reads `On Linux, install wl-copy, xclip or xsel.` and nothing more. Click Quit. (VP-1: AC-15)
20. Read `tray.log` and expect no `error` line from a tray that ran normally; `dbus-monitor` shows no other `Diskette` notification. (VP-1)
21. Prove the folder pruning: with no tray running, run `up --no-tray` in folder `b`, then `down`, then `rm -rf /tmp/claude-1000/s/755205061312/scratchpad/tray/b/.diskette`. Start the tray in the background, wait 20 seconds, read the layout, and expect no `Start Tray B`. Click Quit. (AC-12)
22. VP-2, on a private session bus that has no tray host, so the user's desktop is untouched. Start this as a background task:

    ```
    dbus-run-session -- /tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/a tray
    ```

    Expect its output to hold `no system tray is available` and `on GNOME, install the AppIndicator extension`, and the library's `systray error: failed to register` line. After 60 seconds `pgrep -af "diskette tray"` must still show it. (VP-2: AC-16)
23. Stop that task with `TaskStop`. The icon appearing once a host starts is the library's `stayRegistered` (`systray_unix.go`, which registers again when `org.kde.StatusNotifierWatcher` gets an owner); the User Testing Guide's GNOME step shows it on a real desktop. (VP-2)
24. Cleanup: click Quit, then stop everything:

    ```
    /tmp/claude-1000/s/755205061312/scratchpad/tray/d /tmp/claude-1000/s/755205061312/scratchpad/tray/a down --all
    ```

    Stop the `dbus-monitor` and python tasks with `TaskStop`, run `pgrep -af "diskette|http.server"` and expect nothing left, then remove the scratch folder:

    ```
    rm -rf /tmp/claude-1000/s/755205061312/scratchpad/tray
    ```

## Phase 3: launchers, release and docs

The Linux desktop entry, the macOS app bundle, the Windows shortcut, their removal, the Mac-runner release build, and the documentation. It is testable on its own through `make install` with a scratch prefix and through the workflow runs.

### Task 9: the Linux launcher in the Makefile

**Kind:** peripheral (install plumbing)
**Breaking cases:** `make install PREFIX=<scratch with a space>` must write a desktop file whose `Exec` still runs (targets an unquoted path in `Exec`); `make uninstall` run twice must not fail (targets `rm` on a missing file).

**Files:**

- Modify: `Makefile`

**Interfaces:**

- Consumes: the `install` and `uninstall` targets, `PREFIX`, `BINDIR`, `DESTDIR`; DEV-0204's `assets/app/diskette-48.png`, `diskette-128.png`, `diskette-256.png`, `diskette.svg`.
- Produces: `DATADIR ?= $(PREFIX)/share`; the files `$(DATADIR)/applications/diskette.desktop` and `$(DATADIR)/icons/hicolor/{48x48,128x128,256x256}/apps/diskette.png` and `$(DATADIR)/icons/hicolor/scalable/apps/diskette.svg`.

- [x] **Step 1: Install.** After the binary is installed, and only when `uname -s` is `Linux`, write the desktop file with `printf` (never a heredoc inside the recipe): `[Desktop Entry]`, `Type=Application`, `Name=Diskette`, `Comment=Show the running boards in the system tray`, `Exec="<BINDIR>/diskette" tray` (the path in double quotes, as the Desktop Entry specification quotes a path with spaces), `Icon=diskette`, `Terminal=false`, `Categories=Development;`. Copy the four icons with `install -D -m 644`. Then run `update-desktop-database` and `gtk-update-icon-cache` on their folders when the commands exist, and ignore their failure. Print `Installed <desktop file>`.
- [x] **Step 2: Uninstall.** Remove the desktop file and the four icons with `rm -f`, and print `Removed <desktop file>` when it existed. Add `DATADIR` to the comment block at the top of the file beside `PREFIX`.
- [x] **Step 3: Release on macOS.** The `release` target sets `CGO_ENABLED` to `1` on Darwin and `0` elsewhere: `CGO ?= $(if $(filter Darwin,$(shell uname -s)),1,0)` and `CGO_ENABLED=$(CGO) go build ...`. The macOS tray needs cgo, and a `CGO_ENABLED=0` darwin build has no tray code.
- [x] **Step 4: Check.** With a scratch prefix, `make install PREFIX=/tmp/claude-1000/s/755205061312/scratchpad/prefix` then `desktop-file-validate /tmp/claude-1000/s/755205061312/scratchpad/prefix/share/applications/diskette.desktop` exits 0; `make uninstall PREFIX=...` twice exits 0 both times and leaves no file under `share`.
- [x] **Step 5: Commit.** `feat: add a desktop entry and icons to make install`

### Task 10: install.sh writes and removes the launchers

**Kind:** peripheral (install plumbing; the install jobs of the release workflow run it twice on six systems)
**Breaking cases:** a second run must leave one app bundle with no copy nested inside it (targets `cp -r` into an existing `Diskette.app`); a release archive from before the tray has no `icons` folder, so `install.sh` for that version must install the binary and write no launcher (targets `tar` failing on a missing member and aborting the install); `sh install.sh --uninstall` with no launcher installed must exit 0.

**Files:**

- Modify: `install.sh`

**Interfaces:**

- Consumes: the archive's `icons/` folder (`diskette-48.png`, `diskette-128.png`, `diskette-256.png`, `diskette.svg`), which the `files` entry that Task 12 adds to `.goreleaser.yaml` puts there; the existing `main`, `die`, `$dir` (the install folder), `$tmp`, `$os`.
- Produces: `--uninstall` (removes the launchers and prints what it removed); a Linux desktop file and icons under `${XDG_DATA_HOME:-$HOME/.local/share}`; `~/Applications/Diskette.app` on macOS.

- [x] **Step 1: Unpack the icons.** After `tar -xzf "$tmp/$archive" -C "$tmp" diskette`, run `tar -xzf "$tmp/$archive" -C "$tmp" icons >/dev/null 2>&1` and ignore its status; a launcher is written only when `$tmp/icons` exists.
- [x] **Step 2: Linux.** A function `launcher_linux` writes `$data/applications/diskette.desktop` with the same eight lines as Task 9 (`Exec="$dir/diskette" tray`) and copies the four icons into `$data/icons/hicolor/<size>/apps/diskette.png` and `scalable/apps/diskette.svg`, with `mkdir -p`; then runs `update-desktop-database` and `gtk-update-icon-cache` when present. Print `Installed <desktop file>`.
- [x] **Step 3: macOS.** `launcher_darwin` removes `$HOME/Applications/Diskette.app` first (`rm -rf`), then writes `Contents/Info.plist` with `CFBundleName` and `CFBundleDisplayName` `Diskette`, `CFBundleIdentifier` `io.github.lioneil.diskette`, `CFBundleExecutable` `diskette-tray`, `CFBundleIconFile` `diskette`, `CFBundlePackageType` `APPL`, `CFBundleShortVersionString` the version the script resolved, `LSUIElement` true, `NSHighResolutionCapable` true; writes `Contents/MacOS/diskette-tray` as `#!/bin/sh` and `exec "$dir/diskette" tray` with mode 755; and builds `Contents/Resources/diskette.icns` with `iconutil -c icns` from an iconset in `$tmp` whose `icon_16x16.png` and `icon_32x32.png` come from `sips -z` on `diskette-256.png`, `icon_128x128.png` from `diskette-128.png` and `icon_256x256.png` from `diskette-256.png`. Print `Installed <bundle>`.
- [x] **Step 4: Call them** after the version line is printed and before the PATH notice: `launcher_linux` on `linux`, `launcher_darwin` on `darwin`, each only when `$tmp/icons` exists.
- [x] **Step 5: Uninstall.** In the argument loop, `--uninstall` sets a flag; `main` then (before any download) removes the desktop file and the four icons on Linux, or `~/Applications/Diskette.app` on macOS, prints `Removed <path>` for each that existed and `No launcher is installed` when none did, and exits 0. It removes the launchers and leaves the binary. Add `--uninstall` to the comment block that `--help` prints.
- [x] **Step 6: Check.** `shellcheck install.sh` exits 0 (CI runs the same). On Linux, with the local-server method in the install script's wiki page and a scratch `XDG_DATA_HOME`, run the script twice and expect one desktop file, then `sh install.sh --uninstall` removes it.
- [x] **Step 7: Commit.** `feat: install a desktop launcher for the tray with install.sh`

### Task 11: install.ps1 writes and removes the Start menu shortcut

**Kind:** peripheral (install plumbing)
**Breaking cases:** the install run's fourth output line must stay `diskette <version>`, which the release workflow's install job checks (targets a new `Write-Output` before the version line shifting it); a second run must end with one shortcut and exit 0 (targets `CreateShortcut` on an existing file).

**Files:**

- Modify: `install.ps1`

**Interfaces:**

- Consumes: `$exe` (the installed `diskette.exe`), `$dir`, the existing output order `Downloading`, `Checksum OK`, `Installed`, the version line.
- Produces: `Diskette.lnk` in `[Environment]::GetFolderPath('Programs')`; the environment option `DISKETTE_UNINSTALL=1`.

- [x] **Step 1: The shortcut.** After the version is printed, create the shortcut with `New-Object -ComObject WScript.Shell`: `TargetPath` `$exe`, `Arguments` `tray`, `WorkingDirectory` `$dir`, `WindowStyle` 7 (minimized, so the console a Start menu launch gives the tray shows only briefly; the tray calls `FreeConsole` itself), `Description` `Show the running boards in the system tray`. Saving over an existing file replaces it. Print `Installed <shortcut path>` after the version line.
- [x] **Step 2: Uninstall.** When `$env:DISKETTE_UNINSTALL` is `1`, before any download, remove the shortcut if it exists, print `Removed <path>` or `No launcher is installed`, and return. Document the variable in the comment-based help beside `DISKETTE_VERSION`.
- [x] **Step 3: Check.** PSScriptAnalyzer, as CI runs it on Linux, exits 0 for `install.ps1`:

  ```
  pwsh -Command "Invoke-ScriptAnalyzer -Path install.ps1 -EnableExit"
  ```

  The shortcut itself runs only on Windows: the Guide's Windows section and the release workflow's `install (windows_*)` jobs check it.
- [x] **Step 4: Commit.** `feat: install a Start menu shortcut for the tray with install.ps1`

### Task 12: the release builds on a Mac runner

**Kind:** core (a broken release workflow ships no archive)
**Breaking cases:** a run started by hand with `workflow_dispatch` must build and smoke the six archives and must not run `publish` or `install` (targets a rehearsal that publishes a release from a branch); the tag path must behave as before: `v0.1.0` gives `diskette 0.1.0` from `--version` and archives named `diskette_0.1.0_<os>_<arch>` (targets the version taken from `GITHUB_REF_NAME` on a branch).

**Files:**

- Modify: `.goreleaser.yaml`, `.github/workflows/release.yml`, `scripts/notices.sh`

**Interfaces:**

- Consumes: the current `builds`, `archives`, `checksum` blocks; the jobs `checks`, `build`, `smoke`, `publish`, `install`.
- Produces: two GoReleaser builds; the env variable `RELEASE_TAG` in the workflow.

- [x] **Step 1: GoReleaser.** Replace the single build with two, both `main: ./cmd/diskette`, `binary: diskette`, the same `flags` and `ldflags`: `id: diskette-pure`, `CGO_ENABLED=0`, `goos: [linux, windows]`, `goarch: [amd64, arm64]`; and `id: diskette-darwin`, `CGO_ENABLED=1`, `goos: [darwin]`, `goarch: [amd64, arm64]`. Apple clang on the Mac runner builds both architectures. The archive keeps `ids` unset, so it takes both builds, and adds `- src: assets/app/*`, `dst: icons`, `strip_parent: true` to `files`, so each archive holds `icons/`. Add `snapshot: version_template: "0.0.0-rehearsal"` so a snapshot run names its archives and its `--version` the same way.
- [x] **Step 2: The workflow triggers and version.** Add `workflow_dispatch:` under `on`, and a workflow-level `env: RELEASE_TAG: ${{ startsWith(github.ref, 'refs/tags/v') && github.ref_name || 'v0.0.0-rehearsal' }}`. Replace every `GITHUB_REF_NAME` in `build` and `smoke` with `RELEASE_TAG` (`GORELEASER_CURRENT_TAG`, the smoke unpack lines, the Windows `Substring(1)` lines and the `--version` check). In `publish` and `install`, keep `GITHUB_REF_NAME`, and add `if: startsWith(github.ref, 'refs/tags/v')` to both jobs. Update the comment at the top of the file to say a run started by hand builds and smoke-tests without publishing.
- [x] **Step 3: The Mac runner.** `build` runs on `macos-latest`. In the goreleaser step add `--snapshot` to `args` when the ref is not a tag: `args: release --clean --skip=publish${{ startsWith(github.ref, 'refs/tags/v') && '' || ' --snapshot' }}`. In the `Checksums` step, `sha256sum -c checksums.txt` becomes `shasum -a 256 -c checksums.txt`. `defaults.run.shell: bash` stays; the `before` hooks need `make`, Node and Go, which the job sets up and the runner has.
- [x] **Step 4: The notices script.** In `scripts/notices.sh`, both loops over `linux darwin windows` run with `CGO_ENABLED=0`; the macOS backend of the library has no Go files without cgo, so `go-licenses save` and `go list -deps` for darwin would fail. Set `CGO_ENABLED=1` for the darwin pass in both loops (`cgo=0; [ "$os" = darwin ] && cgo=1`, then `CGO_ENABLED=$cgo`), which `go list` and `go-licenses` accept for a cross target because they compile nothing. When the Linux run of the script still fails for darwin, run it as the Mac runner does.
- [x] **Step 5: Run the checks that run here.** `goreleaser check` (when installed; otherwise skip) and a YAML parse of both files with `python3 -c "import yaml,sys; yaml.safe_load(open(sys.argv[1]))" <file>` exit 0, and `scripts/notices.sh /tmp/claude-1000/s/755205061312/scratchpad/notices.txt` exits 0 here. The workflow run itself is Task 13.
- [x] **Step 6: Commit.** `build: release on a Mac runner so the macOS tray builds with cgo`

### Task 13: CI and the release rehearsal, then the upstream pull requests

**Kind:** peripheral (runs workflows and files two pull requests)
**Breaking cases:** N/A: no code; the proof is the three-system run and the six-archive run.

**Files:**

- None.

- [x] **Step 1: Push the branch.** `git push -u origin feature/DEV-0230-system-tray`.
- [x] **Step 2: ci.yml on three systems (VP-6).** *Run 49724872108 at ea25f74e: web, ubuntu (with shellcheck and PSScriptAnalyzer), macos and windows pass.*

  ```
  gh workflow run ci.yml --repo lioneil/diskette --ref feature/DEV-0230-system-tray
  ```

  Watch with `gh run watch` and expect `test (ubuntu-latest)`, `test (macos-latest)` and `test (windows-latest)` to pass. A failure on macOS or Windows is a defect in the fork or in a platform file: fix it on the right branch and re-run. `ci.yml` needs no edit: it already runs the three systems when started by hand.
- [x] **Step 3: The release rehearsal (VP-7).** *Run 49724877232 at ea25f74e: checks, `build` (on `macos-latest`), six `smoke` jobs pass; `publish` and `install` skipped.*

  ```
  gh workflow run release.yml --repo lioneil/diskette --ref feature/DEV-0230-system-tray
  ```

  Expect `build` on `macos-latest`, six archives and `checksums.txt` verified, six passing `smoke` jobs, and `publish` and `install` skipped. A snapshot run that GoReleaser refuses (a dirty tree or a missing tag) is fixed in `release.yml` or `.goreleaser.yaml` and run again.
- [ ] **Step 4: The upstream pull requests.** *Held on 2026-12-16 by the user: no upstream pull request goes out without the user's review and go-ahead. The bodies are drafted; the branches are not rebased yet.* Only after step 2 passed. Upstream `master` is 11 commits ahead of `v1.12.2` (checked 2026-12-16), so first move each fix branch onto it; the `diskette` branch and its tag keep the commits made from `v1.12.2`. In the fork folder:

  ```
  git -C /tmp/claude-1000/s/755205061312/scratchpad/systray remote add upstream https://github.com/fyne-io/systray.git
  git -C /tmp/claude-1000/s/755205061312/scratchpad/systray fetch upstream master
  git -C /tmp/claude-1000/s/755205061312/scratchpad/systray rebase upstream/master fix-windows-small-icon
  git -C /tmp/claude-1000/s/755205061312/scratchpad/systray rebase upstream/master fix-macos-accessory-policy
  git -C /tmp/claude-1000/s/755205061312/scratchpad/systray push --force-with-lease origin fix-windows-small-icon fix-macos-accessory-policy
  ```

  A rebase conflict is resolved by hand against upstream's code; then on the Windows branch `GOOS=windows go vet ./...` exits 0. Each body states the bug and the fix plainly, with no attribution of any kind:

  ```
  gh pr create --repo fyne-io/systray --head lioneil:fix-windows-small-icon --base master --title "fix: load the tray icon at the small icon size on Windows" --body-file /tmp/claude-1000/s/755205061312/scratchpad/pr-windows.md
  ```

  ```
  gh pr create --repo fyne-io/systray --head lioneil:fix-macos-accessory-policy --base master --title "fix: show no Dock icon for a tray outside an app bundle on macOS" --body-file /tmp/claude-1000/s/755205061312/scratchpad/pr-macos.md
  ```

  Write the two body files with the Write tool first. The Windows body says that `loadIconFrom` loads the tray icon with `LR_DEFAULTSIZE`, which takes the 32 px frame of an `.ico`, so the shell shrinks it until a thin-stroke icon turns to mush, and that the fix loads it at `GetSystemMetrics(SM_CXSMICON)` by `SM_CYSMICON`, leaving menu item icons as they were. The macOS body says that a program outside an app bundle has no `LSUIElement` key, so it shows a Dock icon, and that the fix sets `NSApplicationActivationPolicyAccessory` when the app finishes launching. Confirm the default branch name with `gh repo view fyne-io/systray --json defaultBranchRef` and use it for `--base`.
- [ ] **Step 5: Record the links.** *Held with step 4.* Add the two pull request URLs to the ticket's notes:

  ```
  diskette comment DEV-0230 "Upstream pull requests: <the two URLs>"
  ```

### Task 14: docs

**Kind:** peripheral (docs)
**Breaking cases:** N/A: documentation.

**Files:**

- Modify: `README.md`, `docs/wiki/work/releases.md`, `docs/wiki/work/install-script.md`
- Create: `docs/wiki/tray.md`

- [x] **Step 1: README.** Features: one bullet saying `diskette up` also starts a system tray whose menu opens, copies the link of, stops and starts boards. Usage, after the paragraph on `diskette up` and `diskette boards`: how the tray appears, what its menu lists, `diskette tray` to start it by hand, `diskette up --no-tray` to skip it, and that on GNOME it needs the AppIndicator extension; each command in its own fenced `bash` block. Commands table: a `tray` row after `down` (`Show the running boards in the system tray`). Installation: the launchers each install writes and `--uninstall` (`DISKETTE_UNINSTALL=1` on Windows). Only shipped behavior; no emojis; no mention of DEV-0231.
- [x] **Step 2: The tray page.** `docs/wiki/tray.md`: how the tray works (the lock, the 2 s and 15 s loop, `startBoard`, the `folders` table), then one section each for Linux (a tray host is required, the desktop file, `tray-22.png` at every panel size), macOS (the app bundle, `LSUIElement`, the accessory policy for a tray `up` starts, the cgo build, template images) and Windows (the Start menu shortcut, `FreeConsole`, the light and dark `.ico` by `SystemUsesLightTheme`, the small-icon size), and the fork: why it exists, the two branches, the tag, and that `replace` goes when upstream releases the two pull requests.
- [x] **Step 3: Releases and install pages.** `releases.md`: `build` runs on a Mac runner, the darwin binaries link Cocoa dynamically (the page says "statically linked" today), a run started by hand through `workflow_dispatch` builds and smoke-tests the six archives without publishing, and `make release` uses cgo on macOS. `install-script.md`: the launchers, the `icons` folder in the archives, `--uninstall` and `DISKETTE_UNINSTALL`.
- [x] **Step 4: Check the help.** `diskette tray --help` and `diskette up --help` read as shipped behavior (they were written in Tasks 7 and 8), and no file written here holds an em dash, an en dash or a ticket code outside `docs/`.
- [x] **Step 5: Commit.** `docs: describe the system tray and its launchers`

### Testing

- [x] **Unit** · N/A: no new unit test (Testing effort). The launchers and workflows have no unit tests; `shellcheck` and PSScriptAnalyzer run in CI.
- [x] **Feature** · N/A: no new feature test. `ci.yml` started by hand builds and tests on the three systems (Task 13 step 2).
- [x] **Verification** · Spec VP-3, VP-6, VP-7 and VP-8 by the Manual below. *VP-3, VP-6, VP-7 and VP-8's help and docs hold (Manual steps 1 to 4, 6 and 7; ci.yml run 49728982508 at 227e3f9a); VP-8's upstream pull requests are held by the user (spec Amendments, 2026-12-16), so Manual step 8 is not run.* VP-4 (macOS) and VP-5 (Windows) are in the User Testing Guide and need the user.

##### Manual *(covers VP-3, VP-6, VP-7, VP-8)*

1. Build the branch binary: `make -C /storage/development/lioneil/diskette build`.
2. Install into a scratch prefix (VP-3):

   ```
   make -C /storage/development/lioneil/diskette install PREFIX=/tmp/claude-1000/s/755205061312/scratchpad/prefix
   ```

   Expect `Installed .../prefix/bin/diskette` and `Installed .../prefix/share/applications/diskette.desktop`.
3. Check the files:

   ```
   desktop-file-validate /tmp/claude-1000/s/755205061312/scratchpad/prefix/share/applications/diskette.desktop
   ```

   Expect exit 0. Read the file and expect `Exec="/tmp/claude-1000/s/755205061312/scratchpad/prefix/bin/diskette" tray`, `Icon=diskette`. List `/tmp/claude-1000/s/755205061312/scratchpad/prefix/share/icons/hicolor` and expect `48x48`, `128x128`, `256x256` and `scalable`, each with `apps/diskette.png` (`diskette.svg` in `scalable`).
4. Uninstall, twice:

   ```
   make -C /storage/development/lioneil/diskette uninstall PREFIX=/tmp/claude-1000/s/755205061312/scratchpad/prefix
   ```

   Expect `Removed .../diskette.desktop` the first time, exit 0 the second, and no diskette file left under `.../prefix/share`. The two caches the update tools write (`applications/mimeinfo.cache`, `icons/hicolor/icon-theme.cache`) stay, since other applications in the same folder share them. (VP-3)
5. That the app search lists Diskette and opens the tray is the Guide's step 2: the shell reads `~/.local/share`, and the scratch prefix is not on its search path.
6. Read the three workflow runs of Task 13: `gh run list --repo lioneil/diskette --branch feature/DEV-0230-system-tray --limit 6`. Expect the `ci` run green on `ubuntu-latest`, `macos-latest` and `windows-latest` (VP-6), and the `release` run with `build` on `macos-latest`, six archives (`gh run view <id> --log` shows `dist` listing them), six passing `smoke` jobs, and `publish` and `install` skipped (VP-7).
7. Run `/storage/development/lioneil/diskette/diskette tray --help` and `/storage/development/lioneil/diskette/diskette up --help`, and read the README's Usage and Commands sections and `docs/wiki/tray.md`: each describes shipped behavior (VP-8).
8. Run `gh pr list --repo fyne-io/systray --author lioneil` and expect the two pull requests from Task 13; their links are in the ticket's notes (VP-8).

## User Testing Guide

*Rehearsed 2026-12-16: driven once (Linux steps 1, 2, 3, 7, 8, 10 to 15 and Cleanup), 5 steps corrected from the observed output (1, 3, 7, 11, Cleanup 2); no product failure.*
*Needs you: Setup step 3; on Linux, Walkthrough steps 4 (opening Diskette from the app search), 5 (a left click opening the menu), 6 (the icon at your panel's size), 9 (Open reaching your browser), 16 and 17 (the AppIndicator extension off and on); the macOS section and the Windows section (a Mac and a Windows machine).*

The Linux part runs against your own diskette user folder, so the tray also lists any board of yours that a diskette with `up` started (boards started by an older diskette are not in its list); every step names its own boards by port, and nothing here stops or replaces yours. The launcher installs into `~/.local/share` with the binary in `/tmp/tray-demo/prefix`, so your installed `diskette` stays as it is.

### Setup

1. The branch binary is built at `/storage/development/lioneil/diskette/diskette` (done). To build it again, run this in `/storage/development/lioneil/diskette`:

   ```bash
   make build
   ```

2. The scratch projects Alpha (`AL`) in `/tmp/tray-demo/alpha` and Beta (`BE`) in `/tmp/tray-demo/beta` exist (done). To make them again, run each of these in `/tmp`:

   ```bash
   mkdir -p /tmp/tray-demo/alpha /tmp/tray-demo/beta
   ```

   ```bash
   env -C /tmp/tray-demo/alpha /storage/development/lioneil/diskette/diskette init --key AL --name Alpha
   ```

   ```bash
   env -C /tmp/tray-demo/beta /storage/development/lioneil/diskette/diskette init --key BE --name Beta
   ```

3. Use a desktop with a tray host: KDE, or GNOME with the AppIndicator extension (Ubuntu ships it). Quit any Diskette tray you already run. Needs you.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

Linux:

1. US-1: start Alpha. In `/tmp/tray-demo/alpha`, run:

   ```bash
   /storage/development/lioneil/diskette/diskette up --port 7795
   ```

   Expect the terminal back at once with `serving Alpha at http://localhost:7795` and a `log:` line naming the board's log file, and a Diskette icon in the panel a moment later.
2. Run the same command again, in the same folder. Expect `Alpha is already served at http://localhost:7795` and no second icon.
3. US-2: install the launcher. In `/storage/development/lioneil/diskette`, run:

   ```bash
   make install PREFIX=/tmp/tray-demo/prefix DATADIR=$HOME/.local/share
   ```

   It first builds the web assets with `npm ci` and rebuilds the binary, which takes a minute. Expect `Installed /tmp/tray-demo/prefix/bin/diskette`, a notice that `/tmp/tray-demo/prefix/bin` is not on your PATH (ignore it), and `Installed /home/lioneil/.local/share/applications/diskette.desktop`.
4. Pick Quit in the tray menu and expect the icon gone. Press the Super key, type `Diskette`, and expect an entry with the Diskette icon. Press Enter and expect the icon back in the panel with no terminal window. Needs you.
5. Left click: click the icon with the primary button and expect the menu to open. Needs you.
6. Icon size: look at the icon in the panel and expect a clear mark at your panel's size. Needs you.
7. US-3: start Beta. In `/tmp/tray-demo/beta`, run:

   ```bash
   /storage/development/lioneil/diskette/diskette up --port 7796
   ```

   Open the tray menu and expect `Alpha (AL) http://localhost:7795` and `Beta (BE) http://localhost:7796`, each opening a submenu of Open, Copy link and Stop. Hover the icon and expect the tooltip `Diskette: N boards running`, where N counts your boards too.
8. US-5: without touching the tray, in `/tmp/tray-demo/beta`, run:

   ```bash
   /storage/development/lioneil/diskette/diskette down 7796
   ```

   Expect the Beta entry to leave the menu within 2 seconds, and `Start Beta` to appear below the boards.
9. Open: pick Open under Alpha and expect the board in your browser. Needs you.
10. Copy link: pick Copy link under Alpha, paste into the browser's address bar, and expect `http://localhost:7795`.
11. US-4: pick Stop under Alpha. Expect Alpha to leave the menu and `Start Beta` and `Start Alpha` to be listed, the folder served most recently first. Pick `Start Beta` and expect `Beta (BE) http://localhost:...` back as a running board within a few seconds (on 7700 or the next free port, since the tray starts a board with its folder's settings).
12. US-6: make Start fail. Open `/tmp/tray-demo/alpha/.diskette/config.yml` and add these two lines at the end:

    ```yaml
    serve:
      port: 65535
    ```

13. Hold that port. In a new terminal, in `/tmp`, run:

    ```bash
    python3 -m http.server 65535 --bind 127.0.0.1
    ```

14. Pick `Start Alpha`. Expect a notification from Diskette titled `Could not start Alpha`, whose text reads `Listen tcp 127.0.0.1:65535: bind: address already in use. Run diskette up --port N with a free port.`, and the tray still running.
15. Stop the python server with Ctrl+C, and remove the two lines from `config.yml`.
16. US-7: your other tray icons vanish for a minute during this step. Pick Quit in the tray menu. In any folder, run:

    ```bash
    gnome-extensions disable ubuntu-appindicators@ubuntu.com
    ```

    Then run:

    ```bash
    /storage/development/lioneil/diskette/diskette tray
    ```

    Expect the warning `no system tray is available` with the hint `on GNOME, install the AppIndicator extension`, and the command still running. Needs you.
17. In another terminal, run:

    ```bash
    gnome-extensions enable ubuntu-appindicators@ubuntu.com
    ```

    Expect the Diskette icon within 30 seconds. On KDE skip steps 16 and 17: the tray host is always there. Needs you.
18. US-8: not testable yet. Starting the tray at login is DEV-0231's.

macOS (needs you; a Mac, from a release archive or `VERSION=0.0.0 make release` on the Mac, then `install.sh` from this branch):

19. Install and open (US-2, VP-4): run `install.sh` with `DISKETTE_INSTALL_DIR=$HOME/.local/bin` and, for a local build, the local-server method of `docs/wiki/work/install-script.md`:

    ```bash
    sh install.sh
    ```

    Expect `Installed /Users/<you>/Applications/Diskette.app`. Press Command-Space, type `Diskette`, press Return, and expect the icon in the menu bar and no Dock icon.
20. Run `diskette up` in a project and expect a board and no Dock icon (AC-18).
21. Look at the menu bar icon in light and dark appearance, and on a Retina and a standard screen: expect a template image that follows the appearance and stays sharp.
22. Use Open, Copy link, Stop and Start from the menu (US-3, US-4). Make one Start fail as in steps 12 to 14 and expect a notification titled `Could not start <name>` (US-6). Quit the tray with Quit.
23. Remove the launcher:

    ```bash
    sh install.sh --uninstall
    ```

    Expect `Removed /Users/<you>/Applications/Diskette.app` and the app gone from search.

Windows (needs you; a Windows machine, from a release archive or a local build, then `install.ps1` from this branch):

24. Install and open (US-2, VP-5): run `install.ps1` in PowerShell. Expect `Installed` with a `Diskette.lnk` path. Open the Start menu, type `Diskette` and press Enter. Expect the tray icon and a console window for under a second.
25. With the tray running, run this in PowerShell and expect `the tray is already running` printed in the terminal:

    ```powershell
    diskette tray
    ```

26. Look at the icon at 100%, 125% and 150% display scaling and with a light and a dark taskbar: expect it sharp at each, and following the taskbar.
27. Use Open, Copy link, Stop and Start (US-3, US-4). Make one Start fail as in steps 12 to 14 and expect a Windows notification from Diskette titled `Could not start <name>` with the reason (US-6).
28. Remove the launcher. In PowerShell, run:

    ```powershell
    $env:DISKETTE_UNINSTALL = '1'
    ```

    Then run `install.ps1` again, and expect `Removed` lines for the shortcut and the notification registration, and the shortcut gone from search.

### Cleanup

1. Pick Quit in the tray menu.
2. Stop the two scratch boards. Each prints `stopped <name> at <url>`; a board already stopped prints `error: No board is being served for <folder>` with a hint and exits 2, which is expected here. In any folder, run each:

   ```bash
   /storage/development/lioneil/diskette/diskette down /tmp/tray-demo/alpha
   ```

   ```bash
   /storage/development/lioneil/diskette/diskette down /tmp/tray-demo/beta
   ```

3. Remove the launcher and the scratch binary. In `/storage/development/lioneil/diskette`, run:

   ```bash
   make uninstall PREFIX=/tmp/tray-demo/prefix DATADIR=$HOME/.local/share
   ```

4. Remove the scratch projects:

   ```bash
   rm -rf /tmp/tray-demo
   ```
