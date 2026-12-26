# Tray runs in the background by default

`diskette tray` starts the tray in the background, prints where its log is and returns the prompt, as `diskette up` does for a board. `diskette tray --foreground` keeps the tray in the terminal until Quit.

## Decisions

- **The command waits until the tray runs.** It starts `diskette tray --foreground` through `startTrayProcess` in `internal/cli/up.go` and reads the tray's log until a line says that the tray, or another one, is running, the process exits, or 10 seconds pass. It does not test `tray.lock` while it waits: holding the lock for that moment would make the new tray think another one runs. `alreadyServedAt` reads the log of `serve` in the same way.
- **The foreground tray prints one line when it starts.** `the tray is running until you choose Quit in its menu`. This is the line the command waits for, and it tells a person at a terminal why the prompt does not return.
- **Login entries written before this change keep working, so nothing rewrites them.** They run `diskette tray`, which starts the tray in the background and exits.
  - macOS: launchd kills the processes that share the job's process group (`AbandonProcessGroup` in `launchd.plist(5)`), and `startDetached` puts the tray in a session and a group of its own. The tray's own restart after an upgrade already relies on this.
  - Linux: GNOME starts an autostart entry as a plain process. The units systemd generates from autostart entries set `ExitType=cgroup`, so they last until every process has ended.
  - Windows: a `Run` value starts a process and nothing supervises it.
- **New login entries pass `--foreground`,** so the system starts one process and keeps track of it.
- **The app launchers keep `diskette tray`.** `install.sh` and `install.ps1` are read from `main` and install any release, and 0.2.0 has no `--foreground`, so a launcher with the flag would fail there. A launcher starts the tray once and supervises nothing. The one `make install` writes stays the same as the others.
- **A tray that restarts after an upgrade passes `--foreground` only when the new program has it,** so a return to 0.2.0 still restarts the tray. One trial run answers both whether the program has a tray and whether it has the flag, so no menu click can fall between the check for running actions and the restart.

## User Stories

**US-1. As a developer at a terminal**, _I want `diskette tray` to return my prompt and leave the tray running_, **so that** _I can go on working and close the terminal_. Where: this ticket.

**US-2. As a developer whose tray does not start**, _I want the command to say why_, **so that** _I do not look for an icon that never appears_. Where: this ticket.

**US-3. As a developer who runs the tray under a supervisor or wants its messages**, _I want to keep it in the foreground_, **so that** _one process stays attached until Quit_. Where: this ticket.

**US-4. As a developer who turned on Start at login before this change**, _I want the tray to start at login as before_, **so that** _an upgrade needs no step from me_. Where: this ticket.

## Acceptance Criteria

- AC-1: When `diskette tray` is run and no tray runs, the command shall start the tray in a session of its own, print `the tray is running in the background (log: PATH)` with the path of `logs/tray.log`, and exit 0 while the tray keeps running. (US-1)
- AC-2: When `diskette tray` is run while a tray runs, the command shall print `the tray is already running` and exit 0. (US-1)
- AC-3: If the session has no display, then `diskette tray` shall print an error that says so and exit with a nonzero code. (US-2)
- AC-4: If the tray exits before it is running, then the command shall print the error from the tray's log, or name the log when it holds none, and exit with a nonzero code. (US-2)
- AC-5: When the tray starts and the desktop has no tray host, the command shall print the warning `no system tray is available` with its hint. (US-2)
- AC-6: When `diskette tray --foreground` is run, the tray shall run in that process until Quit, with its messages on the terminal. (US-3)
- AC-7: When Start at login is turned on, the login entry shall run `diskette tray --foreground`. (US-3)
- AC-8: When a login entry written before this change runs `diskette tray`, the tray shall start and keep running. (US-4)
- AC-9: When `diskette up` starts the tray, it shall start one tray process. (US-1)
- AC-10: When the tray restarts after its program is replaced, the new tray shall run whether or not the new program has `--foreground`. (US-1)
- AC-11: If the session bus cannot be reached on Linux, then `diskette tray` shall print an error that says so and exit with a nonzero code, and no tray shall stay running. (US-2)
- AC-12: When `diskette tray --json` starts a tray or finds one running, the command shall print a JSON object with `running` set to true, and with `log` when it started the tray. (US-1)

## Verification Plan

### VP-1: The command on Linux (covers AC-1 to AC-6, AC-11, AC-12)

- **Preconditions:** a private D-Bus session and a scratch `XDG_CONFIG_HOME`.
- **Expectations:** each case gives the output, exit code and processes its criterion names.
- **Verified when:** the output, the exit codes and the process list match.

### VP-2: Everything that starts a tray (covers AC-7 to AC-10)

- **Preconditions:** as VP-1, with builds of this change and of 0.2.0.
- **Expectations:** `up`, both kinds of login entry, and a restart into each build leave exactly one tray running.
- **Verified when:** the process list shows one tray after each. The macOS and Windows entries are checked by their text and by a build for each system.

## Amendments

- 2026-12-26, review: AC-11 added. Without a session bus the library never shows an icon and the tray would stay running with no way to quit it.
- 2026-12-26, review: AC-12 added. `--json` is a global flag, and `diskette up` and `diskette tray --login` follow it.
