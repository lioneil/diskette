# Start the tray at login

**Goal:** a `Start at login` check item in the tray menu and `diskette tray --login on|off` write or remove a login entry that runs `diskette tray` at login, on Linux, macOS and Windows, and the uninstall steps remove it.

**Architecture:** each system gets one file of four small functions (`loginPath`, `loginOn`, `loginOff`, `loginEnabled`) that write, remove and read its entry: an autostart desktop file, a LaunchAgent plist, or a `Run` registry value. `trayCmd` gains `--login`, which calls them and exits; the tray menu gains a check item that calls them on click, and the loop's 2 second refresh tick reads the entry and moves the check mark. The uninstall steps of `install.sh`, `install.ps1` and the `Makefile` remove the entry with the launchers.

**Tech stack:** Go, cobra, `fyne.io/systray` (the `github.com/lioneil/systray` fork: `AddMenuItemCheckbox`, `Checked`, `Check`, `Uncheck`), `golang.org/x/sys/windows/registry`, POSIX sh, PowerShell.

## Global constraints

- The entry is the only state: nothing else stores whether Start at login is on.
- Every entry runs the absolute path `os.Executable` returns for the process that wrote it, with the one argument `tray`.
- Linux: `$XDG_CONFIG_HOME/autostart/diskette.desktop` (`os.UserConfigDir()` gives `$XDG_CONFIG_HOME` or `~/.config`), holding `Type=Application`, `Name=Diskette`, `Exec="<binary>" tray`, `Icon=diskette`, `Terminal=false`, `NoDisplay=true`, `X-GNOME-Autostart-enabled=true`.
- macOS: `~/Library/LaunchAgents/io.github.lioneil.diskette.tray.plist`, label `io.github.lioneil.diskette.tray`, `ProgramArguments` of the binary and `tray`, `RunAtLoad` true, `LimitLoadToSessionType` `Aqua`, `StandardOutPath` and `StandardErrorPath` set to `logs/tray.log` in the folder of the user database (`filepath.Dir` of `boardsDBPath()`).
- Windows: the string value `Diskette` under `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`, holding `"<binary>" tray`.
- A toggle starts no tray and loads nothing (no `launchctl`).
- Output: `Start at login is on: <path or key>` and `Start at login is off`; with `--json`, `{"login": true|false, "path": "<path or key>"}`; a bad value fails with `invalid --login "<value>"` and the hint `use --login on or --login off`.
- Notification titles: `Could not turn on Start at login` and `Could not turn off Start at login`. Hint: `check that <folder of the entry> can be written`, or on Windows `check that the Run key of HKEY_CURRENT_USER can be written`.
- No ticket codes, phase or task words in source, tests or commit messages. Conventional Commits, subject only, no attribution of any kind.

## Code grounding

- Create: `internal/cli/login_linux.go`: the Linux entry functions and `desktopExec`, the quoting of the binary path for `Exec`.
  - Reuse: mirrors `tray_linux.go` (one file per system with a `//go:build linux` line). The desktop entry text mirrors `launcher_linux` in `install.sh`, which writes the app-search entry. `os.UserConfigDir` gives the config folder, as `userdb.Path` uses it for the user database.
  - Shared defaults: none.
  - Tests: `internal/cli/login_linux_test.go` (`TestDesktopExec`), core.
  - Layers: CLI only. The server, API, MCP and web board do not change: the login entry belongs to the desktop session, and no board reads it.
- Create: `internal/cli/login_darwin.go`: the macOS entry functions, writing the plist with `encoding/xml`'s `EscapeText` for the binary and log paths.
  - Reuse: the plist shape mirrors the `Info.plist` heredoc in `launcher_darwin` in `install.sh`; the log path mirrors `startTray` in `internal/cli/up.go` (`filepath.Join(dir, "logs", "tray.log")`, `os.MkdirAll(..., 0o700)`).
  - Tests: covered by `internal/cli/tray_login_test.go` on the macOS CI job.
- Create: `internal/cli/login_windows.go`: the Windows entry functions with `registry.CreateKey`, `SetStringValue`, `GetStringValue` and `DeleteValue`.
  - Reuse: `lightTaskbar` in `internal/cli/tray_windows.go` reads `HKCU` through the same package.
  - Tests: none automated (the test would write to the real registry); User Testing Guide step 27.
- Create: `internal/cli/login_other.go` (`//go:build !linux && !darwin && !windows`): the functions return `errors.New("start at login is not supported on " + runtime.GOOS)` and `loginEnabled` returns false.
  - Reuse: mirrors `tray_other.go`.
- Modify: `internal/cli/tray.go`: `trayCmd` gains `--login`; `trayMenu` gains `exe`, `login`, `loginItem` and `loginMu`; `ready`, `loop` and `rebuild` read and draw the item; a new `toggleLogin` handles a click; a new `loginHint` builds the hint.
  - Reuse: the click goes through `listen`, and failures through `notify`, both in this file. The flag mirrors `--no-tray` in `upCmd` (`c.Flags()`), and JSON goes through `a.printJSON` (`internal/cli/root.go`), as `upCmd` prints a board.
  - Shared defaults: `rebuild` adds a separator after the empty-state item, which the empty menu lacked; nothing else calls `rebuild`.
  - Tests: `internal/cli/tray_login_test.go` covers the flag; the menu has no automated test (Testing effort: the menu holds no business logic), and the phase Manual and the User Testing Guide cover it.
- Modify: `install.sh`: `uninstall_launchers` removes the Linux autostart file and the macOS LaunchAgent; a `config_home` helper mirrors `data_home`; the usage comment for `--uninstall` names the login entry.
  - Tests: `shellcheck` in `ci.yml`; the phase Manual.
- Modify: `install.ps1`: the `DISKETTE_UNINSTALL` branch removes the `Diskette` value under `Run`; the usage comment names it.
  - Tests: PSScriptAnalyzer in `ci.yml`; User Testing Guide step 28.
- Modify: `Makefile`: `uninstall` removes the Linux autostart file when `DESTDIR` is empty.
- Modify: `README.md` (the tray paragraph near the line that starts `` `diskette up` also starts a system tray``, and the uninstall sentence near "To remove only the launcher"), `docs/wiki/tray.md` (a `## Start at login` section after `## How it works`).
- Test: `internal/cli/tray_login_test.go` (`//go:build linux || darwin`): `tray --login on`, `--json --login off`, a second `off`, and `--login maybe` against the built binary.
- Test: `internal/cli/login_linux_test.go`: `desktopExec` quotes a path with a space, a `$` and a `%`.

Confidence: high for the files and their shapes. Untested at plan time: the exact dbusmenu properties the fork sends for a check item (`toggle-type` and `toggle-state`), which Task 2's Manual reads.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-4, AC-5 | VP-1, VP-3 | Tasks 1 and 2; `tray_login_test.go` |
| US-2 | AC-1, AC-6 | VP-1 | Task 2; Phase 1 Manual steps 8 to 10 |
| US-3 | AC-3, AC-4, AC-5 | VP-3 | Task 1; User Testing Guide steps 9, 24, 27 |
| US-4 | AC-2 | VP-1 | Task 2 |
| US-5 | AC-7 | VP-2 | Task 1; `tray_login_test.go` |
| US-6 | AC-9 | VP-4 | Task 3 |
| US-7 | AC-8 | VP-1 | Task 2; Phase 1 Manual step 11 |

## Phase 1: The login entry, the flag and the menu item

The entry functions on three systems, `--login`, and the check item. It ships on its own: the flag and the item work without the uninstall changes.

### Task 1: Login entry and the --login flag

**Kind:** core (it writes files and registry values outside the project that run a program at every login)
**Breaking cases:** a binary path with a space, a `$` and a `%`, such as `/tmp/my $dir%/diskette`, must give `Exec="/tmp/my \\$dir%%/diskette" tray` (targets the desktop entry's quoting rules); `--login off` run twice must exit 0 both times (reused state, targets an error on a missing entry).

**Files:**

- Create: `internal/cli/login_linux.go`, `internal/cli/login_darwin.go`, `internal/cli/login_windows.go`, `internal/cli/login_other.go`
- Modify: `internal/cli/tray.go` (`trayCmd`)
- Test: `internal/cli/tray_login_test.go`, `internal/cli/login_linux_test.go`

**Interfaces:**

- Consumes: `var boardsDBPath = userdb.Path` with `func() (string, error)` (`internal/cli/boards.go`); `func (a *app) info(message string)`; `func (a *app) printJSON(v any) error`; `fail.New(kind fail.Kind, message, hint string) *fail.Error` with `fail.Validation` and `fail.Internal`; `testBinary string`, the binary `TestMain` in `internal/cli/sequence_test.go` builds.
- Produces, in each `login_<system>.go`:

  ```go
  // loginPath is the login entry's file, or on Windows its registry value as HKCU\...\Run\Diskette.
  func loginPath() (string, error)
  // loginOn writes the entry that runs exe with tray at login, replacing any entry there.
  func loginOn(exe string) error
  // loginOff removes the entry; an entry that is not there is no error.
  func loginOff() error
  // loginEnabled reports whether the entry is there and switched on.
  func loginEnabled() bool
  ```

  and in `login_linux.go`:

  ```go
  // desktopExec is exe quoted for the Exec key of a desktop entry.
  func desktopExec(exe string) string
  ```

  and in `tray.go`:

  ```go
  // loginHint is the hint for an entry at path that could not be written or removed.
  func loginHint(path string) string
  ```

- [x] **Step 1: Write the tests.**
  - `TestDesktopExec` in `internal/cli/login_linux_test.go` (`//go:build linux`): `desktopExec("/tmp/my $dir%/diskette")` returns `"/tmp/my \\$dir%%/diskette"` (the result is a Go string holding two backslashes before `$`), and `desktopExec("/home/a/.local/bin/diskette")` returns `"/home/a/.local/bin/diskette"` with the quotes.
  - `TestTrayLogin` in `internal/cli/tray_login_test.go` (`//go:build linux || darwin`), mirroring `TestUpBoardsDown`'s `run` helper in `internal/cli/up_test.go`: `config := t.TempDir()`, env `XDG_CONFIG_HOME=config` and `HOME=config`. The entry is `filepath.Join(config, "autostart", "diskette.desktop")` on Linux and `filepath.Join(config, "Library", "LaunchAgents", "io.github.lioneil.diskette.tray.plist")` on macOS.
    1. `tray --login on` exits 0, prints `Start at login is on: ` and the entry path; the entry exists and contains `filepath.Base(testBinary)` and `tray`.
    2. `--json tray --login off` exits 0 and prints JSON that decodes to `login` false and `path` equal to the entry path; the entry is gone.
    3. `tray --login off` again exits 0 and prints `Start at login is off`.
    4. `tray --login maybe` exits non-zero and prints `invalid --login "maybe"` and `use --login on or --login off`.
- [x] **Step 2: Implement the Linux entry** in `login_linux.go`. `loginPath` is `filepath.Join(os.UserConfigDir(), "autostart", "diskette.desktop")`. `loginOn` runs `os.MkdirAll` on the folder with `0o755` and writes, with `os.WriteFile` and `0o644`, the lines `[Desktop Entry]`, `Type=Application`, `Name=Diskette`, `Comment=Show the running boards in the system tray`, `Exec=` + `desktopExec(exe)` + ` tray`, `Icon=diskette`, `Terminal=false`, `NoDisplay=true`, `X-GNOME-Autostart-enabled=true`, each ending in `\n`. `loginOff` removes the file and treats `fs.ErrNotExist` as success. `loginEnabled` reads the file: false when it cannot be read, or when a line, trimmed, is `Hidden=true` or `X-GNOME-Autostart-enabled=false` (GNOME's Startup Applications switches an entry off that way); true otherwise. `desktopExec` follows the Desktop Entry Specification: inside the quotes, each `"`, `` ` `` and `$` gets a backslash before it, and a `\` becomes `\\`; the string escape rule applies before quoting, so each of those backslashes is doubled in the file; and each `%` becomes `%%`:

  ```go
  func desktopExec(exe string) string {
  	var b strings.Builder
  	b.WriteByte('"')
  	for _, r := range exe {
  		switch r {
  		case '"', '`', '$':
  			b.WriteString(`\\`)
  			b.WriteRune(r)
  		case '\\':
  			b.WriteString(`\\\\`)
  		case '%':
  			b.WriteString("%%")
  		default:
  			b.WriteRune(r)
  		}
  	}
  	b.WriteByte('"')
  	return b.String()
  }
  ```

  So `$` is written as two backslashes and `$`, and `\` as four backslashes, which the spec's example for a literal backslash gives.
- [x] **Step 3: Implement the macOS entry** in `login_darwin.go`. `loginPath` is `filepath.Join(os.UserHomeDir(), "Library", "LaunchAgents", "io.github.lioneil.diskette.tray.plist")`. `loginOn` gets the database path from `boardsDBPath()`, makes `filepath.Join(filepath.Dir(dbPath), "logs")` with `0o700` and the LaunchAgents folder with `0o755`, and writes this plist with `0o644`, with `<exe>` and `<log>` passed through `xml.EscapeText`:

  ```xml
  <?xml version="1.0" encoding="UTF-8"?>
  <!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
  <plist version="1.0">
  <dict>
  	<key>Label</key>
  	<string>io.github.lioneil.diskette.tray</string>
  	<key>ProgramArguments</key>
  	<array>
  		<string><exe></string>
  		<string>tray</string>
  	</array>
  	<key>RunAtLoad</key>
  	<true/>
  	<key>LimitLoadToSessionType</key>
  	<string>Aqua</string>
  	<key>StandardOutPath</key>
  	<string><log></string>
  	<key>StandardErrorPath</key>
  	<string><log></string>
  </dict>
  </plist>
  ```

  `loginOff` removes the file, treating `fs.ErrNotExist` as success. `loginEnabled` is whether `os.Stat` of the path succeeds.
- [x] **Step 4: Implement the Windows entry** in `login_windows.go`. The key is `Software\Microsoft\Windows\CurrentVersion\Run` under `registry.CURRENT_USER`, and the value name `Diskette`. `loginPath` returns `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\Diskette`. `loginOn` opens the key with `registry.CreateKey(..., registry.SET_VALUE)` and sets `"` + exe + `" tray` with `SetStringValue`. `loginOff` opens it with `registry.OpenKey(..., registry.SET_VALUE)`, calls `DeleteValue("Diskette")`, and treats `registry.ErrNotExist` from either call as success. `loginEnabled` opens it with `registry.QUERY_VALUE` and is true when `GetStringValue("Diskette")` succeeds. Close each key with `defer k.Close()`, as `lightTaskbar` in `tray_windows.go` does.
- [x] **Step 5: Implement the other systems** in `login_other.go` (`//go:build !linux && !darwin && !windows`): `loginPath` returns `""` and the error, `loginOn` and `loginOff` return `errors.New("start at login is not supported on " + runtime.GOOS)`, `loginEnabled` returns false.
- [x] **Step 6: Add the flag** in `trayCmd`. Change `RunE` to take the command (`func(c *cobra.Command, _ []string) error`), declare `var login string` and register `c.Flags().StringVar(&login, "login", "", "on writes the entry that starts the tray at login, off removes it")`. Change `Args` to `args(0, "tray [--login on|off]")`. At the top of `RunE`, when `c.Flags().Changed("login")`, call `a.setLogin(login)` and return its result, before `boardsDBPath` and the lock:

  ```go
  // setLogin writes the login entry for value on, or removes it for off, and prints the result.
  func (a *app) setLogin(value string) error {
  	if value != "on" && value != "off" {
  		return fail.New(fail.Validation, `invalid --login "`+value+`"`, "use --login on or --login off")
  	}
  	path, err := loginPath()
  	if err != nil {
  		return fail.New(fail.Internal, "could not find the login entry: "+err.Error(), "")
  	}
  	on := value == "on"
  	if on {
  		exe, err := os.Executable()
  		if err == nil {
  			err = loginOn(exe)
  		}
  		if err != nil {
  			return fail.New(fail.Internal, "could not turn on Start at login: "+err.Error(), loginHint(path))
  		}
  	} else if err := loginOff(); err != nil {
  		return fail.New(fail.Internal, "could not turn off Start at login: "+err.Error(), loginHint(path))
  	}
  	if a.json {
  		return a.printJSON(struct {
  			Login bool   `json:"login"`
  			Path  string `json:"path"`
  		}{on, path})
  	}
  	if on {
  		a.info("Start at login is on: " + path)
  	} else {
  		a.info("Start at login is off")
  	}
  	return nil
  }
  ```

  `loginHint(path)` returns `check that the Run key of HKEY_CURRENT_USER can be written` on Windows (`runtime.GOOS == "windows"`) and `check that ` + `filepath.Dir(path)` + ` can be written` elsewhere. Add to the end of `Long`: ` With --login on it writes an entry that starts the tray when you log in, and with --login off it removes it; the menu's Start at login item does the same.` Check how other commands' messages start: keep `could not ...` lower case as `trayCmd`'s other errors do.
- [x] **Step 7: Run the tests.**

  ```
  go -C /storage/development/lioneil/diskette test ./internal/cli -run 'TestTrayLogin|TestDesktopExec' -count=1
  ```

  Then, for the other two systems:

  ```
  env GOOS=windows go -C /storage/development/lioneil/diskette vet ./internal/cli
  env GOOS=darwin CGO_ENABLED=1 go -C /storage/development/lioneil/diskette vet ./internal/cli
  ```

  The darwin vet may fail to find a C compiler for the tray library on Linux; then run `env GOOS=darwin CGO_ENABLED=0 go -C /storage/development/lioneil/diskette vet ./internal/cli` and leave the cgo check to the macOS CI job.
- [x] **Step 8: Commit.** `feat: add a login entry for the tray with tray --login`

### Task 2: Start at login in the tray menu

**Kind:** peripheral (menu wiring over Task 1's functions)
**Breaking cases:** the entry removed by hand while the tray runs must uncheck the item within 2 seconds (state changed elsewhere, targets a check mark read only at build); two clicks in a row must leave the check mark matching the entry (sequence of edits, targets a handler racing the refresh tick). Both are User Testing Guide steps 6 and 8.

**Files:**

- Modify: `internal/cli/tray.go` (`trayMenu`, `ready`, `loop`, `rebuild`, a new `toggleLogin`)

**Interfaces:**

- Consumes: `func loginPath() (string, error)`, `func loginOn(exe string) error`, `func loginOff() error`, `func loginEnabled() bool`, `func loginHint(path string) string`; `func notify(title, reason, hint string)`; `func (t *trayMenu) listen(item *systray.MenuItem, done <-chan struct{}, handle func())`; `systray.AddMenuItemCheckbox(title string, tooltip string, checked bool) *systray.MenuItem`, `(*MenuItem).Check()`, `(*MenuItem).Uncheck()`.
- Produces: `func (t *trayMenu) toggleLogin()`, `func (t *trayMenu) syncLogin()`.

- [x] **Step 1: Hold the state.** Add to `trayMenu`: `exe string` (from `os.Executable()` in `trayCmd`, before `systray.Run`; an error leaves it empty), and, under a new `loginMu sync.Mutex`, `login bool` and `loginItem *systray.MenuItem`. Every read or write of `login` and `loginItem`, and every `Check` or `Uncheck`, happens under `loginMu`. The library re-adds a removed item when its state changes, so only the item of the current menu is ever touched: `rebuild` sets `loginItem` under the lock, and the handlers and the tick use `t.loginItem`, never an item they captured.
- [x] **Step 2: Draw the item.** In `ready`, set `t.login = loginEnabled()` before `t.refresh(true)`. In `rebuild`, after the boards and folders: replace the `if len(boards) == 0 && len(offered) == 0 { ... } else { systray.AddSeparator() }` block with the empty-state item when there is nothing, and one `systray.AddSeparator()` in every case. Then, under `loginMu`, `t.loginItem = systray.AddMenuItemCheckbox("Start at login", "", t.login)`, and listen to it with `t.listen(t.loginItem, done, t.toggleLogin)` (take the item into a local before unlocking). Quit stays last.
- [x] **Step 3: Handle a click** in `toggleLogin`: lock `loginMu`; read `path, _ := loginPath()`; when `t.login` is true call `loginOff()` and on error `notify("Could not turn off Start at login", err.Error(), loginHint(path))`; else, when `t.exe` is empty, notify `Could not turn on Start at login` with the reason `could not find the diskette binary`, otherwise call `loginOn(t.exe)` and on error notify `Could not turn on Start at login`; then set `t.login = loginEnabled()` and call `Check` or `Uncheck` on `t.loginItem` to match; unlock. Notifying under the lock is fine: `notify` does not touch the menu.
- [x] **Step 4: Follow changes made elsewhere** in `syncLogin`: lock; `on := loginEnabled()`; when `on != t.login`, set `t.login = on` and `Check` or `Uncheck` `t.loginItem`; unlock. Call `t.syncLogin()` in `loop` on each `refresh.C` tick, after `t.refresh(false)`.
- [x] **Step 5: Build and vet.**

  ```
  go -C /storage/development/lioneil/diskette build ./...
  go -C /storage/development/lioneil/diskette vet ./internal/cli
  env GOOS=windows go -C /storage/development/lioneil/diskette vet ./internal/cli
  ```

  Covered by: Phase 1 Manual steps 4 to 12, and User Testing Guide steps 3 to 8.
- [x] **Step 6: Commit.** `feat: add Start at login to the tray menu`

### Testing

- [x] **Unit** · `internal/cli/login_linux_test.go` `TestDesktopExec`: a path with a space, `$` and `%` gives `"/tmp/my \\$dir%%/diskette"`; a plain path is quoted as is. *Full `go test ./...` passed at e87beaed.*
- [x] **Feature** · *Passed on Linux at e87beaed; the macOS run waits on `ci.yml` for the branch.* `internal/cli/tray_login_test.go` `TestTrayLogin`: `--login on` writes the entry with the binary and `tray`; `--json --login off` prints `login` false and removes it; a second `off` exits 0. Runs on the Linux and macOS CI jobs. *The `--login maybe` case was dropped after the review (Testing effort); Manual step 11 and guide step 11 cover it.*
- [x] **Verification** · Spec VP-1 and VP-2: tick when the Manual below and the two tests hold. *Manual 13 of 13 on GNOME with a scratch config; `ci.yml` run 49783621053 at d0f34489 passed on Linux, macOS and Windows.*

##### Manual *(covers VP-1, VP-2)*

The tray runs on the desktop session with a scratch config folder, so the autostart file and the user database are in scratch, and with a fake `xdg-open` first on `PATH`, so nothing opens a browser. A Diskette icon shows in the panel during steps 4 to 12.

1. Build the branch binary in `/storage/development/lioneil/diskette`:

   ```
   go -C /storage/development/lioneil/diskette build -o diskette ./cmd/diskette
   ```

2. Write the fake browser `/tmp/claude-1000/s/755205061312/scratchpad/login/bin/xdg-open` with the Write tool, as `#!/bin/sh` and a line that appends `"$1"` to `/tmp/claude-1000/s/755205061312/scratchpad/login/opened.log`, and make it executable:

   ```
   chmod 755 /tmp/claude-1000/s/755205061312/scratchpad/login/bin/xdg-open
   ```

3. Check the flag with no tray running. Expect `Start at login is on: /tmp/claude-1000/s/755205061312/scratchpad/login/config/autostart/diskette.desktop`:

   ```
   env XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/login/config /storage/development/lioneil/diskette/diskette tray --login on
   ```

   Read the file and expect the lines of the Linux entry, with `Exec="/storage/development/lioneil/diskette/diskette" tray`. Run `--login off` the same way, expect `Start at login is off` and the file gone, and `pgrep -af "diskette tray"` to list no tray.
4. Start the tray in the background (Bash `run_in_background`), with `PATH` set to the fake browser folder and then the current `PATH`:

   ```
   env XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/login/config PATH=/tmp/claude-1000/s/755205061312/scratchpad/login/bin:<current PATH> /storage/development/lioneil/diskette/diskette tray
   ```

5. Find the item with `gdbus call --session --dest org.kde.StatusNotifierWatcher --object-path /StatusNotifierWatcher --method org.freedesktop.DBus.Properties.Get org.kde.StatusNotifierWatcher RegisteredStatusNotifierItems`, the entry holding the tray's pid.
6. Read the menu with `gdbus call --session --dest <item> --object-path /StatusNotifierItem/menu --method com.canonical.dbusmenu.GetLayout -- 0 -1 "[]"`. Expect the last three entries to be a separator, `Start at login` with `toggle-type` `checkmark` and `toggle-state` 0, and `Quit`, with `No boards yet: run diskette up in a project folder` before them.
7. Click `Start at login` with `gdbus call --session --dest <item> --object-path /StatusNotifierItem/menu --method com.canonical.dbusmenu.Event <id> "clicked" "<0>" 0`. Expect the autostart file to exist and, on a second read of the menu, `toggle-state` 1.
8. Remove the file by hand: `rm /tmp/claude-1000/s/755205061312/scratchpad/login/config/autostart/diskette.desktop`. Within 2 seconds expect `toggle-state` 0.
9. Write it back with the flag (step 3's `--login on` command). Within 2 seconds expect `toggle-state` 1.
10. Click the item twice in a row. Expect the file and `toggle-state` to agree (both present and 1, or both absent and 0).
11. Make the entry unwritable: remove the autostart folder and write a file named `autostart` in its place with the Write tool. Click the item while it is unchecked. Expect a notification titled `Could not turn on Start at login` (watch with `dbus-monitor "interface='org.freedesktop.Notifications',member='Notify'"` in the background), `toggle-state` still 0, and the tray running.
12. Click Quit.
13. Cleanup: `rm -rf /tmp/claude-1000/s/755205061312/scratchpad/login`, stop the `dbus-monitor` task, and check with `pgrep -af "diskette tray"` that no tray of this run is left. `opened.log` must not exist.

## Phase 2: Uninstall and docs

The uninstall steps remove the entry, and the docs describe the feature.

### Task 3: Remove the login entry on uninstall

**Kind:** peripheral (install scripts)
**Breaking cases:** an uninstall with no entry and no launcher must still print `No launcher is installed` (empty state, targets a script that counts only some removals); `make uninstall DESTDIR=/tmp/pkg` must leave the user's own autostart file alone (packaging run, targets a `$HOME` path written under `DESTDIR`).

**Files:**

- Modify: `install.sh` (`uninstall_launchers`, a new `config_home`, the usage comment)
- Modify: `install.ps1` (the `DISKETTE_UNINSTALL` branch, the usage comment)
- Modify: `Makefile` (`uninstall`)

**Interfaces:**

- Consumes: `data_home()` in `install.sh`, printing `$XDG_DATA_HOME` or `$HOME/.local/share` and failing with neither set.
- Produces: `config_home()` in `install.sh`, printing `$XDG_CONFIG_HOME` or `$HOME/.config` and failing with neither set.

- [x] **Step 1: `install.sh`.** Add `config_home` after `data_home`, in its shape. In `uninstall_launchers`, on Linux add `"$config/autostart/diskette.desktop"` (with `config=$(config_home) || config=`) to the files removed, printing `Removed <path>` and setting `removed=1`; on macOS replace the `elif` so that both `$HOME/Applications/Diskette.app` and `$HOME/Library/LaunchAgents/io.github.lioneil.diskette.tray.plist` are each removed when they exist, with their own `Removed` line. Change the `--uninstall` usage line to `remove the desktop launcher and the login entry (the desktop file, icons and autostart file on Linux, Diskette.app and the LaunchAgent on macOS) and leave the binary`.
- [x] **Step 2: `install.ps1`.** In the `DISKETTE_UNINSTALL` branch, after the AppUserModelId block:

  ```powershell
  # The tray's Start at login item writes this value.
  $run = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
  if (Get-ItemProperty -LiteralPath $run -Name 'Diskette' -ErrorAction SilentlyContinue) {
      Remove-ItemProperty -LiteralPath $run -Name 'Diskette'
      Write-Output "Removed $run\Diskette"
      $removed = $true
  }
  ```

  Change the usage line to `1 removes the Start menu shortcut, the notification registration and the login entry, and leaves diskette.exe (default: install)`.
- [x] **Step 3: `Makefile`.** In `uninstall`, add a line that runs only when `DESTDIR` is empty, since the login entry is in the user's config folder whatever the prefix:

  ```make
  	@if [ -z "$(DESTDIR)" ]; then autostart="$${XDG_CONFIG_HOME:-$$HOME/.config}/autostart/diskette.desktop"; \
  	if [ -e "$$autostart" ]; then rm -f "$$autostart" && echo "Removed $$autostart"; fi; fi
  ```

- [x] **Step 4: Check.**

  ```
  shellcheck /storage/development/lioneil/diskette/install.sh
  ```

  Covered by: Phase 2 Manual, and User Testing Guide steps 12, 25 and 28.
- [x] **Step 5: Commit.** `feat: remove the tray's login entry on uninstall`

### Task 4: Docs

**Kind:** peripheral (docs)
**Breaking cases:** N/A: text only.

**Files:**

- Modify: `README.md`, `docs/wiki/tray.md`

- [x] **Step 1: README.** In the tray paragraph that starts `` `diskette up` also starts a system tray``, add after the sentence on the menu: `Tick Start at login in the menu, or run diskette tray --login on, and the tray starts when you log in; untick it, or run --login off, to stop that.` In the sentence near "To remove only the launcher", say the uninstall also removes the login entry.
- [x] **Step 2: Wiki.** Add `## Start at login` after `## How it works` in `docs/wiki/tray.md`: the item and the flag; the entry on each system (the Linux autostart file, the macOS LaunchAgent with its label, the Windows `Run` value), written for the binary that ticked it; a moved binary needs the item unticked and ticked again; on Linux, switching the entry off in GNOME's Startup Applications unticks the item; uninstall removes the entry.
- [x] **Step 3: Prose pass** over both changes: no em or en dashes, no negative parallelisms, no dead spatial metaphors, no hard wraps.
- [x] **Step 4: Commit.** `docs: describe starting the tray at login`

### Testing

- [x] **Unit** · N/A: the scripts have no unit tests; `shellcheck` and PSScriptAnalyzer run in `ci.yml`. *Passed in run 49783621053.*
- [x] **Feature** · N/A: no new feature test (Testing effort). `ci.yml` runs the Phase 1 tests on Linux, macOS and Windows.
- [x] **Verification** · Spec VP-4 (the Linux part) and VP-5: tick when the Manual below holds; VP-3 and the macOS and Windows parts of VP-4 are the user's (User Testing Guide). *Manual driven with scratch folders: `install.sh --uninstall` and `make uninstall` remove the entry, `DESTDIR` keeps it, `tray --help` names `--login`; the macOS plist removal by `make uninstall` was re-tested with a scratch HOME.*

##### Manual *(covers VP-4, VP-5)*

1. Write an entry into a scratch config folder:

   ```
   env XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/uninst/config /storage/development/lioneil/diskette/diskette tray --login on
   ```

2. Run the install script's uninstall against the same folder, with a scratch data folder so the user's launcher stays:

   ```
   env XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/uninst/config XDG_DATA_HOME=/tmp/claude-1000/s/755205061312/scratchpad/uninst/data sh /storage/development/lioneil/diskette/install.sh --uninstall
   ```

   Expect `Removed /tmp/claude-1000/s/755205061312/scratchpad/uninst/config/autostart/diskette.desktop` and the file gone.
3. Run it again and expect `No launcher is installed`.
4. Write the entry again (step 1), then run the Makefile's uninstall with a scratch prefix and data folder:

   ```
   env XDG_CONFIG_HOME=/tmp/claude-1000/s/755205061312/scratchpad/uninst/config make -C /storage/development/lioneil/diskette uninstall PREFIX=/tmp/claude-1000/s/755205061312/scratchpad/uninst/prefix
   ```

   Expect `Removed .../uninst/config/autostart/diskette.desktop`.
5. Write the entry again, then run `make uninstall` with `DESTDIR=/tmp/claude-1000/s/755205061312/scratchpad/uninst/pkg` as well, and expect the autostart file to stay.
6. Read `diskette tray --help` and expect the `--login` flag and the sentence on Start at login; read the README paragraph and the wiki section.
7. Cleanup: `rm -rf /tmp/claude-1000/s/755205061312/scratchpad/uninst`.

## User Testing Guide

*Rehearsed 2026-12-16: driven once, 0 steps corrected and re-driven. Linux steps 1 to 8, 11 and 12 and Cleanup passed with a scratch `XDG_CONFIG_HOME` in place of your config folder.*
*Needs you: Setup step 2; on Linux, steps 9 and 10 (a new login); the macOS section and the Windows section (a Mac and a Windows machine).*

The Linux part uses your own diskette user folder and your real autostart folder, since a real login is the test; Cleanup turns the entry off again.

### Setup

1. The branch binary is built at `/storage/development/lioneil/diskette/diskette` (done). To build it again, run this in `/storage/development/lioneil/diskette`:

   ```bash
   make build
   ```

2. Quit any Diskette tray you run. Needs you.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4, VP-5)*

Linux:

1. US-1: start the tray. In any folder, run:

   ```bash
   /storage/development/lioneil/diskette/diskette tray
   ```

2. Open the tray menu. Expect a separator, then `Start at login` without a check mark, then `Quit` at the end.
3. Tick `Start at login`. Expect the check mark, and the file `~/.config/autostart/diskette.desktop` with `Exec="/storage/development/lioneil/diskette/diskette" tray`.
4. US-4: untick it. Expect no check mark and the file gone.
5. US-5: in another terminal, run:

   ```bash
   /storage/development/lioneil/diskette/diskette tray --login on
   ```

   Expect `Start at login is on: /home/lioneil/.config/autostart/diskette.desktop`, and the check mark in the open tray's menu within 2 seconds.
6. US-2: remove the file by hand:

   ```bash
   rm /home/lioneil/.config/autostart/diskette.desktop
   ```

   Expect the check mark gone within 2 seconds.
7. Run the `--login on` command of step 5 again, and expect the check mark back.
8. Click `Start at login` twice in a row. Expect the check mark and the file to agree.
9. US-3: leave the item ticked, pick Quit, then log out and log in again. Needs you.
10. Expect the Diskette icon in the panel with no terminal window, and `Start at login` ticked. Needs you.
11. US-7: try a bad value:

    ```bash
    /storage/development/lioneil/diskette/diskette tray --login maybe
    ```

    Expect `invalid --login "maybe"` with the hint `use --login on or --login off`.
12. US-6: in `/storage/development/lioneil/diskette`, run the uninstall with a scratch data folder, so your launcher stays:

    ```bash
    env XDG_DATA_HOME=/tmp/login-demo/data sh install.sh --uninstall
    ```

    Expect `Removed /home/lioneil/.config/autostart/diskette.desktop`.

macOS (needs you; a Mac, with the branch built by `make build` or `VERSION=0.0.0 make release`):

13. In the repository folder, start the tray, then open the menu bar icon's menu and tick `Start at login`:

    ```bash
    ./diskette tray
    ```

14. Expect `~/Library/LaunchAgents/io.github.lioneil.diskette.tray.plist`, holding the binary's path and `tray`. macOS may show a "Background Items Added" notice.
15. Pick Quit, log out and log in. Expect the menu bar icon, no Dock icon, and `Start at login` ticked.
16. Untick it and expect the plist gone.
17. In the repository folder, run this and expect `Start at login is on:` with the plist path:

    ```bash
    ./diskette tray --login on
    ```

18. Remove it with the uninstall, in the same folder:

    ```bash
    sh install.sh --uninstall
    ```

    Expect `Removed /Users/<you>/Library/LaunchAgents/io.github.lioneil.diskette.tray.plist`.
19. Run the command of step 17 again, then remove the entry with the Makefile, with a scratch prefix so no installed binary is touched:

    ```bash
    make uninstall PREFIX=/tmp/login-demo/prefix
    ```

    Expect `No diskette in /tmp/login-demo/prefix/bin` and `Removed /Users/<you>/Library/LaunchAgents/io.github.lioneil.diskette.tray.plist`.

Windows (needs you; a Windows machine, with the branch built or a release archive):

20. In PowerShell, in the folder of `diskette.exe`, start the tray, then open the taskbar icon's menu and tick `Start at login`:

    ```powershell
    .\diskette.exe tray
    ```

21. Run this and expect `"<path to diskette.exe>" tray`:

    ```powershell
    Get-ItemPropertyValue -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name Diskette
    ```

22. Untick it, and run the command of step 21 again: expect an error that the property does not exist.
23. Tick it again, pick Quit, sign out and sign in.
24. Expect the tray icon, a console window for under a second at most, and `Start at login` ticked.
25. Open Task Manager's Startup apps page and expect `Diskette` listed as enabled.
26. US-2: on that page, select `Diskette` and pick Disable. Open the tray menu after a few seconds and expect `Start at login` without a check mark.
27. Tick `Start at login` in the tray menu. Close Task Manager and open its Startup apps page again: expect `Diskette` listed as enabled.
28. Remove it with the uninstall. In PowerShell, set the variable:

    ```powershell
    $env:DISKETTE_UNINSTALL = '1'
    ```

    Then run the script from the folder that holds it:

    ```powershell
    .\install.ps1
    ```

    Expect `Removed HKCU:\Software\Microsoft\Windows\CurrentVersion\Run\Diskette`.

### Cleanup

1. On Linux, turn the entry off (it prints `Start at login is off` whether or not the entry is there). In any folder, run:

   ```bash
   /storage/development/lioneil/diskette/diskette tray --login off
   ```

2. Pick Quit in the tray menu.
3. Remove the scratch folder:

   ```bash
   rm -rf /tmp/login-demo
   ```
