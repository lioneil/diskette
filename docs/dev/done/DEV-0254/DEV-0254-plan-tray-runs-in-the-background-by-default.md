# Tray runs in the background by default

**Goal:** `diskette tray` starts the tray in the background and returns the prompt.

**Architecture:** the command without a flag starts `diskette tray --foreground` through `startTrayProcess`, which `up` already uses, and waits for the tray's log to say it runs.

**Tech stack:** Go, cobra, `fyne.io/systray`.

## Global constraints

- Output on a pipe stays plain lines: the message, `warning: `, `error: ` and `hint: `.
- `diskette up` still says nothing about the tray in a session with no display.

## Code grounding

- Modify: `internal/cli/tray.go`: `trayCmd` gets `--foreground` and runs `trayBackground` without it; `restart` picks the arguments the new program knows.
  - Reuse: `startTrayProcess`, `startFailure`, `upWait` and `upPoll` in `internal/cli/up.go`, `trayHost` and `desktopAvailable` in `tray_linux.go`. The wait mirrors `startBoard`.
  - Tests: none. No bug has regressed here, and the drive covers the processes.
  - Layers: CLI only.
- Modify: `internal/cli/up.go`: `startTrayProcess` takes the tray's arguments and returns the process; `startTray` passes `--foreground`.
- Modify: `internal/cli/restart.go`: `hasCommand` becomes `commandHelp`, which returns the help, so one trial run also tells whether the program has `--foreground`.
- Modify: `internal/cli/tray_linux.go`, `tray_other.go`: `trayHost` also returns the error of a session bus it cannot reach.
- Modify: `internal/cli/login_linux.go`, `login_darwin.go`, `login_windows.go`: `loginOn` writes `--foreground`.
- Modify: `docs/wiki/tray.md`, `docs/wiki/guide/boards-and-tray.md`, and `docs/wiki/guide/commands.md` through `go run ./scripts/commandpage`.
- Unchanged: what `install.sh`, `install.ps1` and the `Makefile` write, as the spec decides. One comment in `install.ps1` changes. The README has no text that says the tray holds the terminal.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-9, AC-10, AC-12 | VP-1, VP-2 | Task 1, Manual steps 1, 2, 7, 10, 11, 13 |
| US-2 | AC-3, AC-4, AC-5, AC-11 | VP-1 | Task 1, Manual steps 1, 3, 4, 12 |
| US-3 | AC-6, AC-7 | VP-1, VP-2 | Task 1, Manual steps 5, 8 |
| US-4 | AC-8 | VP-2 | Task 1, Manual step 9 |

## Phase 1: Start in the background

### Task 1: The command and its callers

**Kind:** peripheral (process wiring)
**Breaking cases:** two `diskette tray` commands at the same moment (targets a second tray, or a false error); a restart into 0.2.0 (targets an unknown flag that leaves no tray)

- [x] **Step 1: Add `--foreground` and the background start.**
- [x] **Step 2: Pass the flag from `up`, the login entries and the restart.**
- [x] **Step 3: Update the help and the wiki pages.**
- [x] **Step 4: Commit.** `Covered by: Manual steps 1 to 14.`

### Testing

- [x] **Unit** · N/A: see Tests under Code grounding.
- [x] **Feature** · N/A: the Manual runs the built program.
- [x] **Verification** · VP-1, VP-2. Driven 2026-12-26 on a private D-Bus session: steps 1 to 14 hold after the review fixes, and a tray of 0.2.0 restarts into this change. Step 9 was driven before those fixes, which do not change it. For step 14, 120 rounds of three starts at once left one tray each and none took over 1.5 seconds; the build before the fix did in 27 of 44. The macOS and Windows builds compile; their login entries were read, not run.

##### Manual *(covers VP-1, VP-2)*

All steps run in a private D-Bus session with a scratch `XDG_CONFIG_HOME` and `DISPLAY=:0`, which has no tray host unless a step says so.

1. Run `diskette tray`. Expect the background line with the log's path, the warning about the tray host, exit 0, and one tray that leads its own session.
2. Run it again. Expect `the tray is already running` and exit 0.
3. Stop the tray, unset `DISPLAY` and `WAYLAND_DISPLAY`, and run it. Expect the display error and exit 1.
4. Put a file that is no database at the registry's path and run it. Expect the tray's own error and a nonzero exit code.
5. Run `diskette tray --foreground`. Expect the running line, and the process to stay until it is stopped.
6. Run `diskette tray` twice at the same moment. Expect one tray and two exits with code 0.
7. Run `diskette up` in a scratch project. Expect one tray process.
8. Run `diskette tray --login on`. Expect the entry to run `tray --foreground`, and its command to start one tray.
9. Run the command of an old entry, `"PATH" tray`, under a systemd user unit with `ExitType=cgroup`. Expect the tray to stay.
10. Replace the program of a running tray with another build of this change. Expect one new tray.
11. Replace it with 0.2.0. Expect one new tray.
12. Point `DBUS_SESSION_BUS_ADDRESS` at a socket that does not exist and run `diskette tray`. Expect the session bus error, a nonzero exit code and no tray.
13. Run `diskette tray --json` twice. Expect a JSON object each time, the first with `log`.
14. With a tray host on the bus, run `diskette tray` three times at the same moment. Expect one tray, three exits with code 0, and none that takes seconds.

## User Testing Guide

*Unrehearsed on a desktop: the commands were driven in a private session, and the icon, the Quit item and closing the terminal need yours.*
*Needs you: the whole guide, on your desktop.*

### Setup

`./diskette` in the clone's folder is already built from this branch.

1. Choose Quit in the running tray's menu, since one tray runs per user.

### Walkthrough *(covers VP-1)*

1. In a terminal in the clone's folder, start the tray:

   ```
   ./diskette tray
   ```

2. Expect one line that names the log, your prompt back, and the Diskette icon in the panel.
3. Run the same command again, and expect `The tray is already running`.
4. Close the terminal, and expect the icon to stay.
5. Choose Quit in the tray's menu, open a new terminal in the clone's folder, and run:

   ```
   ./diskette tray --foreground
   ```

6. Expect a line that says the tray runs until you choose Quit, and no prompt.
7. Choose Quit in the tray's menu, and expect the prompt back.

### Cleanup

1. Start your installed tray again:

   ```
   setsid diskette tray >/dev/null 2>&1 &
   ```
