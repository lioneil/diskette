# Start the tray at login

A **Start at login** check item in the tray menu writes a login entry that runs `diskette tray` when the user logs in, and removes it when unticked: an autostart desktop file on Linux, a LaunchAgent on macOS, a `Run` registry value on Windows. The entry is the only state, so the check mark follows a removal by hand within 2 seconds. `diskette tray --login on` and `--login off` write and remove the same entry from a terminal, and the uninstall steps of `install.sh`, `install.ps1` and `make uninstall` remove it with the launchers.

## Decisions

- **One small writer per system, in Go.** `loginOn`, `loginOff` and `loginEnabled` live in `tray_linux.go`, `tray_darwin.go` and `tray_windows.go`, with Windows using `golang.org/x/sys/windows/registry` (already in `go.mod`), which needs no cgo. `github.com/emersion/go-autostart` was rejected: on Windows it makes a Startup folder shortcut through cgo, and the Windows release builds with `CGO_ENABLED=0`. An install-time question in the install scripts was rejected: it drops the menu item and the CLI flag the ticket asks for.
- **The entry runs the binary that wrote it.** Each entry holds the absolute path `os.Executable` gives for the running process, with `tray`. Relying on `PATH` was rejected: a login session's `PATH` may lack `~/.local/bin`. A binary moved after the entry was written leaves the entry pointing at the old path; unticking and ticking the item again rewrites it. Rewriting the entry on each tray start was rejected: running a development build once would take the entry over.
- **The entry is the state; the tray reads it on each refresh.** `fyne.io/systray` tells the program nothing when the menu opens, so the tray reads the entry on its existing 2 second refresh tick and calls `Check` or `Uncheck` on the item when the state changed, without rebuilding the menu. No setting is stored anywhere else.
- **Turning it on starts nothing now.** The tray that writes the entry is already running, so neither the menu nor `--login on` starts a tray or loads the LaunchAgent; the entry takes effect at the next login.
- **macOS runs the binary directly.** The LaunchAgent runs `diskette tray`, which works for a binary installed by `make install` with no app bundle, and shows no Dock icon through the fork's accessory activation policy. Running `open -a Diskette` was rejected: it fails when `install.sh` did not write the bundle.
- **One round-trip test.** `tray --login on` then `--login off` with `HOME` and `XDG_CONFIG_HOME` in a temporary folder, on Linux and macOS. On Windows the test would write to the real registry of the machine running it, so Windows is checked by hand.

## User Stories

**US-1. As a daily user**, _I want to tick Start at login in the tray menu_, **so that** _the tray is there the next time I log in_. Where: this ticket.

**US-2. As a daily user**, _I want the check mark to show whether it is on, even after I remove the entry by hand_, **so that** _I can trust what the menu says_. Where: this ticket.

**US-3. As a daily user**, _I want the tray to appear at login with no terminal and no Dock icon, even when the panel's tray host starts a moment later_. Where: exists: `internal/cli/tray.go` (`trayCmd` waits for a late host) and the fork's accessory policy; the login entry is this ticket.

**US-4. As a daily user**, _I want to untick the same item_, **so that** _the next login starts no tray_. Where: this ticket.

**US-5. As someone who sets up machines from a script**, _I want `diskette tray --login on` and `--login off`_, **so that** _I set it without the menu_. Where: this ticket.

**US-6. As someone removing Diskette**, _I want the uninstall steps to remove the login entry too_, **so that** _no login runs a binary that is gone_. Where: this ticket.

**US-7. As a daily user whose entry cannot be written**, _I want a notification that says why, with the item left as the entry is_. Where: this ticket.

## Acceptance Criteria

- AC-1: The tray menu shall end with a separator, a `Start at login` check item, and Quit, in that order; the item shall be checked when the login entry exists and unchecked when it does not. (US-1, US-2)
- AC-2: When the user picks `Start at login` while it is unchecked, the tray shall write the login entry for the running binary and check the item; when the user picks it while it is checked, the tray shall remove the entry and uncheck the item. A toggle shall start no tray and load nothing. (US-1, US-4)
- AC-3: On Linux the login entry shall be `$XDG_CONFIG_HOME/autostart/diskette.desktop` (`~/.config/autostart` when `XDG_CONFIG_HOME` is unset), a desktop entry with `Type=Application`, `Name=Diskette`, `Exec="<binary>" tray`, `Icon=diskette`, `Terminal=false`, `NoDisplay=true` and `X-GNOME-Autostart-enabled=true`. (US-1, US-3)
- AC-4: On macOS the login entry shall be `~/Library/LaunchAgents/io.github.lioneil.diskette.tray.plist` with the label `io.github.lioneil.diskette.tray`, `ProgramArguments` of the binary and `tray`, `RunAtLoad` true, `LimitLoadToSessionType` `Aqua`, and `StandardOutPath` and `StandardErrorPath` set to `logs/tray.log` in the diskette folder of the user config folder. (US-1, US-3)
- AC-5: On Windows the login entry shall be the string value `Diskette` under `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`, holding `"<binary>" tray`. (US-1, US-3)
- AC-6: While the tray runs, when the login entry is written or removed by anything else (a file manager, `--login`, the registry editor), the check mark shall follow within 2 seconds, without a menu rebuild. (US-2)
- AC-7: When the user runs `diskette tray --login on`, the CLI shall write the login entry, print `Start at login is on: <path or key>`, and exit 0 without starting a tray; `--login off` shall remove it and print `Start at login is off`, and exit 0 when there was no entry. With `--json` each prints `{"login": true|false, "path": "<path or key>"}`. Any other value shall fail with `invalid --login "<value>"` and the hint `use --login on or --login off`. (US-5)
- AC-8: When the entry cannot be written or removed from the menu, the tray shall show a notification titled `Could not turn on Start at login` or `Could not turn off Start at login`, with the reason and a hint, keep the item as the entry is, and keep running; from `--login`, the CLI shall fail with the same reason and hint. (US-7)
- AC-9: `install.sh --uninstall` shall remove the Linux autostart file or the macOS LaunchAgent and print each path it removed; `DISKETTE_UNINSTALL=1` with `install.ps1` shall remove the `Run` value and print it; `make uninstall` shall remove the Linux autostart file. (US-6)
- AC-10: The help of `tray`, `docs/wiki/tray.md` and the README's tray paragraph shall describe the item and the flag as shipped, and the wiki shall say that a moved binary needs the item ticked again. (US-1, US-5)

## Design

### Login entry (`internal/cli/tray_linux.go`, `tray_darwin.go`, `tray_windows.go`)

Three functions per system, each in the system's own file, with no shared state:

```go
// loginOn writes the entry that runs exe with tray at login and returns its path or registry key.
func loginOn(exe string) (string, error)
// loginOff removes the entry, and returns its path or key whether or not it existed.
func loginOff() (string, error)
// loginEnabled reports whether the entry exists.
func loginEnabled() bool
```

Linux writes the desktop file with `os.WriteFile` after `os.MkdirAll` on the autostart folder, and removes it with `os.Remove`, treating `fs.ErrNotExist` as success. macOS does the same with the plist, written from a template with the binary and log paths XML-escaped, and creates `~/Library/LaunchAgents` when it is missing. Windows opens `Run` with `registry.CreateKey` and `SetStringValue`, and `DeleteValue` treats `registry.ErrNotExist` as success. Other systems (the `tray_other.go` build) return an error that the system is not supported. The binary path comes from `os.Executable` in the caller.

### Menu item (`internal/cli/tray.go`)

`rebuild` adds `systray.AddMenuItemCheckbox("Start at login", "", t.login)` between the last separator and Quit, and listens to it with `listen`: a click calls `loginOn(exe)` or `loginOff()` by the item's `Checked()`, then sets `t.login` from `loginEnabled()` and calls `Check` or `Uncheck`. `trayMenu` gains `login bool` and `loginItem *systray.MenuItem`. On each refresh tick the loop reads `loginEnabled()`, and when it differs from `t.login` it updates `t.login` and the item. A failure calls `notify` with the title in AC-8, the error and the hint `check that <folder> can be written` (or, on Windows, `check that the Run key of HKEY_CURRENT_USER can be written`).

### Flag (`trayCmd`)

`--login` takes `on` or `off`. When it is set, `RunE` resolves `os.Executable`, calls `loginOn` or `loginOff`, prints as AC-7 says through `a.info` or `a.printJSON`, and returns before taking the tray lock. An unknown value returns `fail.New(fail.Validation, "invalid --login \"<value>\"", "use --login on or --login off")`, the kind other invalid flag values use. A write or remove that fails returns a `fail.Internal` error with the reason and hint of AC-8.

### Uninstall (`install.sh`, `install.ps1`, `Makefile`)

`uninstall_launchers` in `install.sh` adds `$XDG_CONFIG_HOME/autostart/diskette.desktop` (default `$HOME/.config/autostart`) to the Linux paths and `$HOME/Library/LaunchAgents/io.github.lioneil.diskette.tray.plist` to the macOS one. The `DISKETTE_UNINSTALL` branch of `install.ps1` removes the `Diskette` value under `HKCU:\Software\Microsoft\Windows\CurrentVersion\Run` with `Remove-ItemProperty` when it exists and prints `Removed`. `make uninstall` removes the autostart file.

### Tests

`internal/cli/tray_login_test.go`, built for linux and darwin, runs `tray --login on`, checks the entry file exists and holds the binary path and `tray`, runs `--login off`, checks the file is gone, and runs `--login off` once more to check it exits 0. `HOME` and `XDG_CONFIG_HOME` point at `t.TempDir()`.

## Verification Plan

### VP-1: The menu item writes and removes the entry (covers AC-1, AC-2, AC-3, AC-6, AC-8)

- **Preconditions:** a tray running on a Linux desktop with a tray host, from the branch binary, with `XDG_CONFIG_HOME` pointed at a scratch folder.
- **Expectations:** the menu ends with a separator, `Start at login` and Quit; ticking writes the desktop file and checks the item; unticking removes it; a file written or removed in a terminal moves the check mark; an autostart folder that cannot be written gives the notification and leaves the item unchecked.
- **Verified when:** the dbusmenu layout shows the item with `toggle-type` `checkmark` and the `toggle-state` that matches the file after each step, within 2 seconds of a change made in a terminal, and the file holds the lines AC-3 lists with the branch binary's path.

### VP-2: The flag (covers AC-7)

- **Preconditions:** the branch binary, `HOME` and `XDG_CONFIG_HOME` in a scratch folder.
- **Expectations:** `--login on` writes the entry and prints its path; `--login off` removes it, and a second `off` succeeds; `--json` prints the JSON shape; `--login maybe` fails with the invalid value message; no tray starts.
- **Verified when:** the round-trip test passes on Linux and macOS in `ci.yml`, and a run by hand shows each output line of AC-7 and no `diskette tray` process afterwards.

### VP-3: Login on each system (covers AC-3, AC-4, AC-5)

- **Preconditions:** the entry turned on from the menu on Linux, macOS and Windows.
- **Expectations:** logging out and in starts the tray with no terminal window kept open and no Dock icon; on macOS the plist and on Windows the `Run` value hold the values AC-4 and AC-5 list.
- **Verified when:** the icon is in the panel, menu bar or taskbar after a new login on each system, with the menu item checked. macOS and Windows need the user's machines.

### VP-4: Uninstall (covers AC-9)

- **Preconditions:** the entry turned on, then the uninstall step of each script.
- **Expectations:** each uninstall removes the entry and prints what it removed; the binary stays.
- **Verified when:** `install.sh --uninstall` and `make uninstall PREFIX=<scratch>` leave no autostart file on Linux, and the user's macOS and Windows runs leave no LaunchAgent and no `Run` value.

### VP-5: Docs (covers AC-10)

- **Preconditions:** the branch.
- **Expectations:** `diskette tray --help`, `docs/wiki/tray.md` and the README describe the item and the flag as built.
- **Verified when:** each names `Start at login` and `--login on|off`, and the wiki says a moved binary needs the item ticked again.

## Amendments

- 2026-12-16, plan: the entry functions are in `login_linux.go`, `login_darwin.go`, `login_windows.go` and `login_other.go`, with no `tray_darwin.go`, and take the shape `loginPath() (string, error)`, `loginOn(exe string) error`, `loginOff() error` and `loginEnabled() bool`, so a failure's hint can name the entry's folder. On Linux, `loginEnabled` is false for an entry GNOME's Startup Applications switched off (`Hidden=true` or `X-GNOME-Autostart-enabled=false`). `make uninstall` removes the autostart file only when `DESTDIR` is empty, since a packaging run never touches the user's config folder.
- 2026-12-16, whole-ticket review: AC-9 also covers macOS for `make uninstall`, which removes `~/Library/LaunchAgents/io.github.lioneil.diskette.tray.plist` when `DESTDIR` is empty, since `make install` works on macOS and its uninstall would otherwise leave a LaunchAgent that runs a removed binary (US-6). AC-5 gains the Task Manager case: Windows switches a startup app off with a binary value `Diskette` under `HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run` and keeps the `Run` value, so `loginEnabled` is false when that value's first byte is other than `0x02` or `0x06`, and `loginOn` deletes it (US-1, US-2). macOS 13 and later keeps the plist when Diskette is switched off under System Settings, Login Items, Allow in the Background; the tray does not read that switch, and the wiki says to untick the item as well. A `loginPath` failure in the menu notifies with the toggle's own title.
