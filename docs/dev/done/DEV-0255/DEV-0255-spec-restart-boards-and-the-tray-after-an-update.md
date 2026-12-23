# Restart boards and the tray after an update

`diskette self-update` restarts every background board on the version it installed, at the same address and with the same write access. The tray notices that its program file was replaced, by `self-update` or by an install script, and restarts itself.

## Decisions

- **The tray starts a new tray and exits, on every system.** Running the new binary in place with `syscall.Exec` was rejected: the process would keep the boards it started as children that nothing waits for, so each would stay as a dead entry after it stops. A new tray started through `startDetached` leads its own session, so launchd and a desktop session leave it running when the old one exits.
- **The new binary is tried before anything stops.** `self-update` runs `diskette up --help` with it before it stops a board, and the tray runs `diskette tray --help` before it exits. The check passes when the command exits 0 and its output names `diskette up` or `diskette tray`. The exit code is not enough: release 0.1.0 has neither command, and prints its general help with exit code 0. A half-copied file and a broken one fail it too.
- **One recorded value, write access.** `--http` is `--host 0.0.0.0 --allow-writes` in `serve`, and the host is recorded already.
- **The identity of the tray's file is read at startup.** On Windows `os.Stat` keeps only the path and `os.SameFile` reads the identity on its first call, which would be after the replacement.
- **The line about agents always prints.** diskette records no running `mcp`, so it cannot tell whether one runs.
- **Boards restart at the same time,** as `down --all` stops them.

## User Stories

**US-1. As a user with background boards**, _I want `self-update` to restart them_, **so that** _they run the new version at once_. Where: this ticket.

**US-2. As a user sharing a board on my network**, _I want it back at the same address, port and write access_, **so that** _links keep working_. Where: this ticket.

**US-3. As a user whose board cannot restart**, _I want to know which one and what to run_, **so that** _I can fix it_. Where: this ticket.

**US-4. As a tray user**, _I want the tray to restart itself however I upgraded_, **so that** _I never have to quit it_. Where: this ticket.

**US-5. As a user with a board in a terminal or an agent on `diskette mcp`**, _I want those left alone and named_, **so that** _I know what is still old_. Where: this ticket.

**US-6. As a Windows user**, _I want `install.ps1` to upgrade while the tray runs_, **so that** _I need not stop everything first_. Where: sibling: Windows upgrade fails while the tray runs (DEV-0251).

## Acceptance Criteria

- AC-1: When `self-update` has replaced the binary, diskette shall restart each background board on the new version and print `restarted <name> at <url>` for each. (US-1)
- AC-2: A restarted board shall listen on the same host and port and give other devices the same write access as before. (US-2)
- AC-3: If a board does not restart, then diskette shall print a warning with the reason and the hint `run diskette up in <folder>`, restart the others, and exit 0. (US-3)
- AC-4: If a board's project cannot be read, or the new version has no `up`, then diskette shall leave the board running and warn. (US-3)
- AC-5: When the tray's program file is replaced by one that has `tray`, the tray shall be running the new version within 4 seconds, as the only tray. (US-4)
- AC-6: If the new file does not run `diskette tray --help`, then the tray shall keep running the old version, and try again only when the file changes. (US-4)
- AC-7: When `self-update` has replaced the binary, diskette shall leave a `diskette serve` in a terminal and a `diskette mcp` running, and its last line shall say that they keep the old version until they restart. (US-5)
- AC-8: `self-update --help`, the README and `docs/wiki/tray.md` shall describe the restarts. (US-1, US-4)

## Design

### The recorded write access

The `boards` table gets the column `allow_writes`, 0 by default. `userdb.Open` adds it to a table made without it, inside a transaction that checks for the column again, since several diskette processes can open the database at once. `serve` records true when `--http` or `--allow-writes` was given. The value stays out of `boards --json`.

### Restarting the boards

After the swap, `self-update` lists the live boards that have a log path. With none it goes on to the last line. Otherwise it tries the new binary once, then for each board, all at once: load the project's configuration, stop the board, start it with the recorded host, port and write access. Results print in the order the boards were started. `startBoard` runs the program at `selfPath`, so a test can point it at a copy.

```
Updated diskette 0.2.0 to 0.3.0
restarted Shop at http://localhost:7700
restarted Cafe at http://192.168.1.20:8080
warning: could not restart Blog: <reason>
hint: run diskette up in /home/you/blog
Boards run with diskette serve and agents using diskette mcp keep diskette 0.2.0 until you restart them
```

An update still creates neither the board registry nor `tray.lock`.

### Restarting the tray

At startup the tray keeps the identity, size and modification time of its program file. Each 2-second refresh compares them with the file at that path. A missing file means a replacement is under way, so the tray looks again later. A changed file is tried, and one that fails is remembered so that it is tried again only after it changes. While a Start from the menu is still running, the tray waits for it, so its failure notification is not lost.

To restart, the tray releases `tray.lock`, starts the new tray, and quits. When the start fails it takes the lock back and goes on.

## Verification Plan

### VP-1: Boards restart (covers AC-1, AC-2, AC-7)

- **Preconditions:** two builds with different versions, a local server in place of GitHub's releases, a scratch config folder, two background boards (one on a chosen port, one with `--host` and `--allow-writes`) and a third in a terminal.
- **Expectations:** the background boards change version and nothing else.
- **Verified when:** both answer at their old addresses with the new version, the write access of each is unchanged, the terminal board keeps its process, and the output ends with the line about terminal boards and agents.

### VP-2: Boards that cannot restart (covers AC-3, AC-4)

- **Preconditions:** the same, with one project's configuration made unreadable; and separately an update to 0.1.0.
- **Expectations:** a warning, and no board lost.
- **Verified when:** the unreadable project's board still answers and is named in a warning with its hint, the other board restarted, and the update to 0.1.0 leaves every board running with a warning.

### VP-3: The tray restarts (covers AC-5, AC-6)

- **Preconditions:** a tray running from a copy of the binary on a real desktop, in a scratch config folder.
- **Expectations:** one tray, on the new version.
- **Verified when:** within 4 seconds of `install -m 755` and of `self-update` replacing the file a new tray process runs and the old one is gone; a truncated file, and release 0.1.0, leave the old tray running; and the file check's test passes on Linux, macOS and Windows.

### VP-4: Documentation (covers AC-8)

- **Preconditions:** none.
- **Expectations:** the three texts describe the restarts.
- **Verified when:** no text says that boards or the tray keep the old version after `self-update`, apart from terminal boards and agents.

## Amendments

- 2026-12-23, plan: the approved sketch showed the last line as a `hint:`. A hint belongs to the message above it, which could be a board's warning, so it prints as a line of its own.
- 2026-12-23, build: the tray's file check also compares the file mode. `install` makes the file executable after it writes it, which changes neither the size nor the modification time.
- 2026-12-23, review: an update run with `sudo` restarts no board and says so. A board restarted by root would write the project's files as root.
- 2026-12-23, review, replaces the hint of AC-3: a stopped board's hint is the full `diskette up` command with its host, port and write access, and a board that still runs gets `diskette down` before it.
- 2026-12-23, review, narrows AC-6: a new file that could not be started, or did not finish in time, is tried again at the next refresh. A file that ran and has no `tray` is tried again only when it changes.
- 2026-12-23, review: the tray waits for every menu action that is still running before it restarts, so a Stop keeps its notification too.
