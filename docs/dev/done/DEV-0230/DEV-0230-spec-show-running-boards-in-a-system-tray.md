# Show running boards in a system tray

`diskette tray` puts one Diskette icon in the system tray (the Linux panel, the macOS menu bar, the Windows taskbar). Its menu lists every running board with Open, Copy link and Stop, lists the folders served before with Start, and follows boards started or stopped from the CLI, an agent or another browser within 2 seconds. `diskette up` starts the tray after its board answers, unless `--no-tray` is given. The app search finds Diskette on all three systems (a Linux menu entry, a macOS app in `~/Applications`, a Windows Start menu shortcut), so the tray opens without a terminal. A failed Start, Stop or Copy link shows a system notification with the reason, and on a Linux desktop with no tray host `diskette tray` says how to get one.

## Decisions

- **One tray per user, held by a lock file.** `diskette tray` holds an exclusive lock on `tray.lock` in the diskette folder of the user config folder, the way `internal/lock`'s `Acquire` locks a project's state folder. A second `diskette tray` prints `the tray is already running` and exits 0. A process id check was rejected for the reason DEV-0158 gave: an id can pass to an unrelated process after a crash or a reboot.
- **The tray reads the registry and probes now and then.** Every 2 seconds it reads the `boards` and `folders` rows and rebuilds the menu with `ResetMenu` when they changed; every 15 seconds it probes liveness through `liveBoards`, which drops dead rows. Rebuilding on every menu opening was rejected: `fyne.io/systray` v1.12.2 has no hook for the menu opening.
- **A left click opens the menu on every system.** The ticket made Open the left click on Windows. With several boards a left click has no single board to open, so the menu opens, as Tailscale's tray does. Recorded in Amendments.
- **`fyne.io/systray` v1.12.2 draws the tray, through a fork for two fixes.** It is pure Go on Linux (StatusNotifierItem over `github.com/godbus/dbus/v5`) and on Windows, and uses cgo on macOS. Its Windows `loadIconFrom` loads the icon with `LR_DEFAULTSIZE`, which takes the 32 px frame, and the shell shrinks it until the stripes merge. Its macOS backend shows a Dock icon unless the bundle's Info.plist sets `LSUIElement`. Both fixes go in `github.com/lioneil/systray`, which `go.mod` uses through `replace fyne.io/systray => github.com/lioneil/systray <version>`. Each fix is offered to `fyne-io/systray` as its own pull request, and the `replace` is removed when upstream releases them. Going without a fork was rejected: the Windows icon would be unreadable and `up` would show a Dock icon on macOS.
- **Notifications use `github.com/gen2brain/beeep`** (D-Bus on Linux, `osascript` on macOS, a toast on Windows; no cgo), and Copy link uses `github.com/atotto/clipboard` (`pbcopy` on macOS, `wl-copy`, `xclip` or `xsel` on Linux, the clipboard API on Windows).
- **The release builds on a Mac runner.** The macOS backend needs cgo, so the `build` job of `release.yml` runs on `macos-latest`, and `.goreleaser.yaml` has two builds: linux and windows with `CGO_ENABLED=0`, and darwin amd64 and arm64 with `CGO_ENABLED=1` (Apple clang builds both). The smoke and install jobs stay as they are.
- **No new automated tests.** The menu holds no business logic, so `CLAUDE.md`'s Testing effort adds none. The proof is a run on each system (see Tests).

## User Stories

**US-1. As someone starting a board**, _I want `diskette up` to start the tray too_, **so that** _I never launch it by hand_. Where: this ticket.

**US-2. As a desktop user**, _I want to find Diskette in the app search (Linux menu, Spotlight, Start menu)_, **so that** _I open the tray without a terminal_. Where: this ticket.

**US-3. As someone with several projects**, _I want the tray menu to list each running board with Open, Copy link and Stop_, **so that** _I reach or stop any of them in two clicks_. Where: this ticket.

**US-4. As someone who stopped a board**, _I want the folders I served before listed with Start_, **so that** _I restart one without a terminal_. Where: this ticket.

**US-5. As someone using the CLI or an agent**, _I want the menu to follow boards started or stopped elsewhere within 2 seconds_, **so that** _it never lies_. Where: this ticket.

**US-6. As a user**, _I want a failed Start, Stop or Copy link to show a system notification with the reason_, **so that** _I know what went wrong_. Where: this ticket.

**US-7. As a GNOME user with no tray host**, _I want `diskette tray` to say how to get one_, **so that** _a missing icon is explained_. Where: this ticket.

**US-8. As a daily user**, _I want the tray to start at login_. Where: sibling: DEV-0231.

## Acceptance Criteria

- AC-1: When `diskette up` has started its board and the board answers, and the tray is not running and `--no-tray` is not given, the CLI shall start `diskette tray` detached through `startDetached`, writing its output to `logs/tray.log` in the diskette folder of the user config folder, and `up` shall exit 0 without waiting for the tray. (US-1)
- AC-2: When `--no-tray` is given, when the tray is already running, or on Linux when neither `DISPLAY` nor `WAYLAND_DISPLAY` is set (amended 2026-12-16), `up` shall start no tray and print nothing about it. (US-1)
- AC-3: When the user runs `diskette tray`, the CLI shall run the tray in the foreground until Quit, holding an exclusive lock on `tray.lock`; when another tray holds the lock, it shall print `the tray is already running` and exit 0. (US-1)
- AC-4: When the user runs `make install` or `install.sh` on Linux, the install shall write `$(PREFIX)/share/applications/diskette.desktop`, which runs `diskette tray`, and DEV-0204's app icons under `$(PREFIX)/share/icons/hicolor/`, so the app search finds Diskette. (US-2)
- AC-5: When the user runs `install.sh` on macOS, the install shall write `~/Applications/Diskette.app` with an Info.plist that sets `LSUIElement` and `NSHighResolutionCapable`, a launcher in `Contents/MacOS` that runs `diskette tray`, and an `.icns` built from DEV-0204's icons. (US-2)
- AC-6: When the user runs `install.ps1` on Windows, the install shall add a Start menu shortcut that runs `diskette.exe tray`, and a tray started from it shall release the console it was given. (US-2)
- AC-7: When the user runs `make uninstall` or the uninstall step of an install script, the CLI shall remove the files AC-4 to AC-6 write on that system. (US-2)
- AC-8: While boards are running, the tray menu shall list, top to bottom: one submenu per running board, titled with the project name, key and URL, holding Open, Copy link and Stop; a separator; one item per folder served before and not running, with Start; a separator; Quit. (US-3, US-4)
- AC-9: When the user picks Open, the tray shall open the board's URL through `openBrowser`; when the user picks Copy link, it shall put the URL on the clipboard; when the user picks Stop, it shall stop the board through `stopBoard`, the way `diskette down` does. (US-3)
- AC-10: The tray tooltip shall read `Diskette: <n> boards running` with the count (`Diskette: 1 board running` for one, `Diskette: 0 boards running` for none); when no board is running and no folder was served before, the menu shall read `No boards yet: run diskette up in a project folder` above Quit. (US-3)
- AC-11: When the user clicks the tray icon with the primary button, the menu shall open on every system. (US-3)
- AC-12: When `serve` registers a board, it shall also write the folder, project name, key and the time it was served to a `folders` table in the user database, and the menu shall offer Start for the 10 most recently served folders that are not running; a folder that no longer holds a diskette project shall be dropped from the table. (US-4)
- AC-13: When the user picks Start for a folder, the tray shall start that folder's board through `startBoard(folder)`, the start-and-wait `up` also calls, and the board shall appear in the menu as running. (US-4)
- AC-14: When a board is started or stopped by the CLI, an agent or another browser, the menu shall show the change within 2 seconds, and a board that died without removing its row shall leave the menu within 15 seconds. (US-5)
- AC-15: When Start, Stop or Copy link fails, the tray shall show a system notification with the error and its hint, and keep running. (US-6)
- AC-16: When no `org.kde.StatusNotifierWatcher` owns its D-Bus name on Linux, `diskette tray` shall print `no system tray is available` with the hint `on GNOME, install the AppIndicator extension`, keep waiting, and show the icon when a tray host appears. (US-7)
- AC-17: The tray shall draw `trayTemplate.png` and `trayTemplate@2x.png` as template images on macOS; `tray-light.ico` or `tray-dark.ico` on Windows by the taskbar theme, loaded at the frame size `GetSystemMetrics(SM_CXSMICON)` and `SM_CYSMICON` give; and on Linux, `tray-16.png`, `tray-22.png`, `tray-24.png`, `tray-32.png` and `tray-48.png` together, for the panel to pick the size it shows. (US-1, US-3)
- AC-18: When a tray started by `up` runs outside an app bundle on macOS, it shall show no Dock icon. (US-1)
- AC-19: When `ci.yml` runs on the branch, it shall build and test the change on `ubuntu-latest`, `macos-latest` and `windows-latest`. (US-1, US-3)
- AC-20: When the release workflow runs, it shall build with GoReleaser on a Mac runner and produce the six archives (linux, darwin and windows, each for amd64 and arm64) that its smoke jobs run. (US-1, US-3)
- AC-21: The help of `tray` and of `up --no-tray`, the README's serve section, and a wiki page on the tray per system shall describe the feature as shipped. (US-1, US-2, US-3, US-7)

## Design

### Registry (`internal/userdb`)

A `folders` table beside `boards` in `Open`: `folder TEXT PRIMARY KEY, name, key, served TEXT (RFC 3339)`. Methods on `*DB`, mirroring `AddBoard`, `Boards` and `RemoveBoard`: `AddFolder(f Folder) error` inserts or replaces the row and sets `served` to now; `Folders() ([]Folder, error)` lists rows by `served`, newest first; `RemoveFolder(folder string) error`. `serve` calls `AddFolder` right after its `registry.AddBoard` call (`internal/cli/serve.go`), and a failure is a warning, as the board row's is. The tray drops a folder whose `.diskette` project `config.Find` no longer finds, and offers Start for the first 10 rows that have no running board.

### Starting a board (`internal/cli/up.go`)

The start-and-wait in `upCmd`'s `RunE` (the log file, the `serve` arguments, `startDetached`, `waitForBoard`) moves into `startBoard(folder string, opts) (userdb.Board, error)`, and `up` calls it with the flags it was given. The tray calls it with the folder and no flags, so a board the tray starts takes `serve`'s defaults. `up` keeps its already-running check, its `--json` and `--open` output and its error handling. After the board answers, `up` runs `startTray` unless AC-2 applies: it checks `--no-tray`, the lock and, on Linux, the display and session bus, then starts `os.Executable()` with `tray` through `startDetached` (`internal/cli/detach_unix.go`, `detach_windows.go`), with stdout and stderr going to `logs/tray.log`. `--no-tray` is a flag of `up` only.

### The tray command (`internal/cli`, new `tray.go`)

`diskette tray` takes the lock first. The lock is a new function mirroring `internal/lock`'s `Acquire` on `<user config folder>/diskette/tray.lock`, since `Acquire` locks a project's state folder; when it is held, the command prints `the tray is already running` with the info badge and returns nil. It then runs `systray.Run` from the fork. In `onReady` it sets the icon and the tooltip, and starts one goroutine with two tickers: the 2 second ticker reads `db.Boards()` and `db.Folders()` and calls `ResetMenu` and rebuilds when either differs from the last read; the 15 second ticker calls `liveBoards(db)`. The menu holds one `AddSubMenuItem` group per board (Open, Copy link, Stop), a separator, one item per folder served before (Start), a separator and Quit. Handlers run off the UI thread and report errors through `notify`. `SetOnTapped` is left unset where the library's default opens the menu, so a left click opens the menu everywhere. The tooltip is set from the count after each rebuild.

Actions: Open calls `openBrowser(b.URL)` (`internal/cli/serve.go`); Stop calls `stopBoard(db, b)` (`internal/cli/boards.go`); Start calls `startBoard(folder)`; Copy link calls `clipboard.WriteAll(b.URL)`.

### Notifications

`notify(title, message string)` wraps `beeep.Notify` with the title `Diskette`. A `fail` error prints as its message, then its hint on a new line.

### Icons (`assets/tray`)

The files DEV-0204 made are embedded with `go:embed` in a small package, and the tray picks the file per system as AC-17 says. Linux hands the library the five Linux PNGs, `tray-16.png` to `tray-48.png`, through `SetIcons`: a StatusNotifierItem host reports no size to the item, so the item sends one pixmap per size in `IconPixmap` and the panel picks the size it shows. Windows picks the `.ico` by the taskbar theme read from `SystemUsesLightTheme` in the registry (the value that sets the taskbar's theme; `AppsUseLightTheme` sets the apps').

### Linux tray host

Before `systray.Run`, `diskette tray` asks the session bus whether `org.kde.StatusNotifierWatcher` has an owner. With none, it prints the AC-16 message and hint and carries on, since the library logs `systray error: failed to register` and registers again when the watcher's name appears.

### Windows console

A tray started from the Start menu calls `FreeConsole` (`golang.org/x/sys/windows`) at startup, in a `tray_windows.go` build. The console window shows for a moment. A tray started by `up` is already detached.

### The fork (`github.com/lioneil/systray`)

Two commits, one per fix, on branches of their own so each becomes an upstream pull request. First, `loadIconFrom` in `systray_windows.go` calls `LoadImageW` with cx and cy from `GetSystemMetrics(SM_CXSMICON)` and `SM_CYSMICON` in place of 0 and `LR_DEFAULTSIZE`, so Windows picks the frame drawn for 100%, 125% or 150% scaling. Second, the macOS backend sets `NSApplicationActivationPolicyAccessory` at start, so a tray outside a bundle shows no Dock icon. `go.mod` gets the `replace` line; the plan names the version. The two upstream pull requests are filed to `fyne-io/systray` when the fork builds.

### Launchers

- Linux: `make install` and `install.sh` write `diskette.desktop` (Name `Diskette`, Exec `diskette tray`, Icon `diskette`, Categories `Development`) and copy DEV-0204's app icons into `hicolor`; `make uninstall` removes them.
- macOS: `install.sh` writes `~/Applications/Diskette.app` with the Info.plist, the launcher script in `Contents/MacOS` and the `.icns` in `Contents/Resources`, built from DEV-0204's icons with `iconutil`.
- Windows: `install.ps1` creates `Diskette.lnk` in the Start menu programs folder, targeting `diskette.exe` with the argument `tray`.
- Each uninstall step removes what its install wrote.

### Release (`.github/workflows/release.yml`, `.goreleaser.yaml`)

The `build` job moves from `ubuntu-latest` to `macos-latest`, which has Apple clang for both darwin architectures, and installs what the Linux runner had (`sha256sum` becomes `shasum -a 256` there, or `coreutils`). `.goreleaser.yaml` splits its single build into two: linux and windows with `CGO_ENABLED=0`, and darwin amd64 and arm64 with `CGO_ENABLED=1`. The archive names, the checksums and the smoke and install jobs stay as they are. The release workflow runs on a `v*` tag only; the plan decides whether to add a `workflow_dispatch` trigger for a rehearsal or to push a candidate tag such as `v0.0.0-rc.1`.

### Errors

Every new error uses `fail.New` with a hint, as `serve`'s do, and the tray shows each through `notify`.

- Second tray: `the tray is already running` (info badge, exit 0, no hint).
- No tray host on Linux: `no system tray is available`, hint `on GNOME, install the AppIndicator extension`.
- The user database cannot be opened: `could not open the board registry: <reason>`, hint `check that <folder> can be written`.
- The lock cannot be taken for another reason: `could not start the tray: <reason>`, hint `check that <folder> can be written`.
- Start fails: `could not start <name>: <serve's error>`, with `serve`'s hint.
- Stop fails: `could not stop <name>: <reason>`, hint `run diskette down <folder> in a terminal`.
- Copy link fails: `could not copy the link: <reason>`, hint `on Linux, install wl-copy, xclip or xsel`.
- A browser that cannot open: `could not open a browser: <reason>`, as `serve` warns.

### Tests

None new, under `CLAUDE.md` Testing effort: frontend and backend tests are added only for tricky UI or business-critical logic, and the menu is native, holds no business logic and lays nothing out for a unit test to check. `AddFolder`, `Folders` and `RemoveFolder` mirror the board methods that `userdb_test.go` already covers, and the existing suite must keep passing after `startBoard` moves out of `up`. The proof is the Verification Plan: a run on Linux here, on a desktop with a tray host, runs by the agent; macOS and Windows need the user, since the menu is native and the agent cannot drive it. `ci.yml` builds and tests on all three systems.

## Verification Plan

### VP-1: the tray on Linux (covers AC-1, AC-2, AC-3, AC-8, AC-9, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-17)

- **Preconditions:** a Linux desktop with a tray host (KDE, or GNOME with the AppIndicator extension), the repo binary from `make build`, two scratch projects, no board and no tray running.
- **Expectations:** `up` in the first project starts its board and the tray, and a second `up` or `tray` starts no second tray; the menu lists the running board with Open, Copy link and Stop, the tooltip counts boards, and the empty menu reads the no-boards line; Open opens the browser, Copy link fills the clipboard, Stop stops the board and moves its folder to the Start list; Start brings it back; a board started or stopped from a terminal appears or leaves within 2 seconds, and a `kill -9` board leaves within 15 seconds; `up --no-tray` starts no tray; a left click opens the menu; a failed Start (the port range taken) and a failed Copy link (no clipboard tool) show notifications; the icon is drawn at the panel size.
- **Verified when:** each expectation was observed in the running tray, `ps` shows one `diskette tray` process, `tray.log` holds no error, and the menu changes follow the CLI within the stated times.

### VP-2: no tray host on Linux (covers AC-16)

- **Preconditions:** a Linux session with no StatusNotifierWatcher (stock GNOME, or `dbus-send` showing the name unowned).
- **Expectations:** `diskette tray` prints the message and hint and keeps waiting; starting a tray host afterwards makes the icon appear.
- **Verified when:** the output reads `no system tray is available` and the hint, the process is still running after a minute, and the icon shows once a host starts.

### VP-3: the Linux launcher (covers AC-4, AC-7)

- **Preconditions:** the branch built, `make install` run with a scratch `PREFIX`.
- **Expectations:** the desktop file and the icons are written, the app search lists Diskette, and opening it starts the tray; `make uninstall` removes them.
- **Verified when:** `diskette.desktop` and the `hicolor` icons exist after install and are gone after uninstall, and `desktop-file-validate` accepts the desktop file.

### VP-4: the tray on macOS (covers AC-5, AC-7, AC-17, AC-18; needs the user)

- **Preconditions:** a Mac, a release archive or a local build from the branch, `install.sh` run.
- **Expectations:** Spotlight finds Diskette and opens the tray with no Dock icon; `diskette up` shows no Dock icon either; the menu bar icon is a template image in light and dark appearance, on a standard and a Retina screen; the menu lists boards, and Open, Copy link, Stop and Start work; the uninstall step removes `~/Applications/Diskette.app`.
- **Verified when:** the user confirms each expectation on the Mac.

### VP-5: the tray on Windows (covers AC-6, AC-7, AC-17; needs the user)

- **Preconditions:** a Windows machine, a release archive or a local build from the branch, `install.ps1` run.
- **Expectations:** the Start menu search finds Diskette and opens the tray with only a brief console window; the icon is readable at 100%, 125% and 150% scaling and follows a light or dark taskbar; the menu lists boards, and Open, Copy link, Stop and Start work, and a failed action shows a toast; the uninstall step removes the shortcut.
- **Verified when:** the user confirms each expectation on the Windows machine.

### VP-6: CI on the three systems (covers AC-19)

- **Preconditions:** the branch pushed.
- **Expectations:** `ci.yml`, started by hand on the branch, builds and tests the change with the fork in `go.mod` on every system.
- **Verified when:** the run passes on `ubuntu-latest`, `macos-latest` and `windows-latest`.

### VP-7: the release build (covers AC-20)

- **Preconditions:** the branch pushed, and a release run started through `workflow_dispatch` or a candidate tag, as the plan decides.
- **Expectations:** the `build` job runs on a Mac runner, produces the six archives and checksums, and each smoke job runs its archive.
- **Verified when:** the run shows `build` on `macos-latest`, `dist` holds six archives that `checksums.txt` verifies, and the six smoke jobs pass.

### VP-8: the docs and the fork (covers AC-21)

- **Preconditions:** the branch built, the fork pushed.
- **Expectations:** `diskette tray --help` and `diskette up --help` describe the tray and `--no-tray`, the README's serve section and the wiki page cover each system, and the upstream pull requests are filed.
- **Verified when:** the help text and pages read as shipped behavior, and the two `fyne-io/systray` pull request links are in the ticket's notes.

## Amendments

- 2026-12-16: a left click opens the menu on every system. The ticket's Context menu entry made Open the default action, a left click on Windows. With several boards a left click has no single board to open, so the menu opens, as Tailscale's tray does. The ticket's "Open is the default action where the system has one (a left click on Windows)" no longer holds.
- 2026-12-16: Linux draws `tray-22.png` at every panel size. The ticket and the approved design said to hand the panel the PNG drawn at its size, but a StatusNotifierItem host reports no size to the item and the library sends one pixmap (`SetIcon` in `systray_unix.go`). A panel at 24 or 48 px scales the 22 px image. Sending every size in `IconPixmap`, for the host to pick, would be a third change to the fork.
- 2026-12-16: a failure notification is titled with what failed (`Could not start <name>`, `Could not stop <name>`, `Could not copy the link`, `Could not open a browser`), and its body is the reason and the hint as sentences; the app name is `Diskette`. The first build titled every notification `Diskette` and joined reason and hint with a new line, which GNOME showed as one run-on line under the app name `DefaultAppName`. Copy link leaves out the clipboard library's own message when no clipboard tool is installed, since the hint already names the tools.
- 2026-12-16: AC-2's Linux test is `DISPLAY` or `WAYLAND_DISPLAY` only. A session bus alone does not mean a desktop: under systemd an SSH login has `DBUS_SESSION_BUS_ADDRESS` and `$XDG_RUNTIME_DIR/bus`, so `up` over SSH started a tray that never found a host. AC-2 now reads: on Linux when neither `DISPLAY` nor `WAYLAND_DISPLAY` is set, `up` shall start no tray.
- 2026-12-16: macOS draws `trayTemplate@2x.png` only. The library's darwin `SetTemplateIcon` takes one image and sets it to 16 points, which is sharp on a Retina screen and scaled down on a standard one, so the 1x file is not embedded.
- 2026-12-16: on macOS, `beeep` v0.12.0 posts through `NSUserNotificationCenter` (through purego), with `osascript` as its fallback.
- 2026-12-16: the two `fyne-io/systray` pull requests are held: the user reviews each and gives the go-ahead before it is sent, which this ticket does not wait for. VP-8's upstream half is out of this ticket; the `replace` of the fork stays until upstream releases both fixes.
- 2026-12-16: on Windows the tray process declares itself DPI aware before the tray starts. Without it, Windows reports `SM_CXSMICON` as 16 at every scale, so the tray icon is the 16 px frame stretched at 125% and 150%.
- 2026-12-19: DEV-0257 changes AC-8, AC-12 and AC-14. A running board's submenu is titled with its project name alone, and the folders served before are submenus with Start and Remove under a disabled Not running item. The tray no longer checks its boards and folders every 15 seconds: it checks them once when it starts, and each click on Open, Copy link, Stop or Start checks its own entry and removes it when it is gone. A board that dies while the tray runs stays in the menu until it is clicked.
- 2026-12-19, bug DEV-0259: AC-17 changed from "`tray-22.png` on Linux" to "on Linux, `tray-16.png`, `tray-22.png`, `tray-24.png`, `tray-32.png` and `tray-48.png` together, for the panel to pick the size it shows". GNOME's AppIndicator extension takes the smallest pixmap at least as large as the panel's icon size, so with one 22 px pixmap a 16 px panel scaled it into a gray smear. The fork's `SetIcons` sends every size.
