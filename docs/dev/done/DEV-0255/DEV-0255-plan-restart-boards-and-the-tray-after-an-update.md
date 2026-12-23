# Restart boards and the tray after an update

**Goal:** after an update, background boards and the tray run the new version without the user stopping and starting them.

**Architecture:** `self-update` stops and starts each background board with the functions `down` and `up` already use, from the values recorded in the user database. The tray compares its program file with the one it started from on each refresh, and starts a new tray in its place. One helper tries a new binary before either stops anything.

**Tech stack:** Go, cobra, modernc SQLite, `fyne.io/systray`, `gofrs/flock`.

## Global constraints

- `tdd: off`. Two tests are added, both approved with the design; no others.
- An update creates neither the board registry nor `tray.lock` when they do not exist.
- A board that `self-update` cannot restart never fails the update: the exit code stays 0.
- No ticket codes or process words in source, tests or commit messages. No em or en dashes. US spelling. Commit subjects only, with no trailers.
- Never stop a process the work did not start. The user's own boards and tray run from `/home/lioneil/.local/bin/diskette` with the default config folder, so every manual run sets `XDG_CONFIG_HOME` and `HOME` to a scratch folder.

## Code grounding

- Modify: `internal/userdb/userdb.go`: `Board` gets `AllowWrites bool` with the tag `json:"-"`; `openWaiting` adds the column; `AddBoard` and `Boards` write and read it.
  - Reuse: the tables are created with `CREATE TABLE IF NOT EXISTS` in `openWaiting`, and no column has been added to one before, so the step is new.
  - Shared defaults: `userdb.Board{}` literals in `internal/cli/serve.go`, `internal/cli/up.go` and the tests keep compiling, with the field false.
- Modify: `internal/cli/serve.go`: `AddBoard` in `serveCmd` records `AllowWrites: network || allowWrites`.
- Modify: `internal/cli/up.go`: `startBoard` runs the program at `selfPath()`; `startTray` hands its second half to a new `startTrayProcess(dir string) error`, which the running tray calls too.
  - Shared defaults: `startBoard` is called by `upCmd` and `trayMenu.start`; `selfPath` is `os.Executable` with links resolved, so both run the same file as before.
- Create: `internal/cli/restart.go`: `hasCommand`, `restartBoards`, and `programFile` with `replaced` and `refuse`.
  - Reuse: `startDetached` (it opens no console window on Windows), `liveBoards`, `stopBoard`, `startBoard`, `config.Load`, and the concurrent stop in `downCmd`, whose shape `restartBoards` mirrors.
- Modify: `internal/cli/selfupdate.go`: the end of `selfUpdate` calls `restartBoards` and prints the last line; `oldVersionRuns` goes, and its check that the registry exists moves to `restartBoards`; the `Long` help changes.
- Modify: `internal/cli/tray.go`: `trayCmd` keeps the lock in `trayMenu`; `loop` checks the program file on each refresh.
- Modify: `README.md` (Installation, the paragraph under `diskette self-update`, and the system tray paragraph), `docs/wiki/tray.md` (a section on restarting).
- Test: `internal/cli/restart_test.go`: `TestProgramFileSeesAReplacement` and `TestSelfUpdateRestartsBoards`.
  - Tests: the first is the only proof on Windows and macOS that a replacement is noticed. The second covers a board coming back open to the network, or not coming back.
- Layers: the CLI and the user database change. The API, the MCP tools and the web board do not.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-8 | VP-1, VP-4 | Task 2, `TestSelfUpdateRestartsBoards` |
| US-2 | AC-2 | VP-1 | Tasks 1 and 2, `TestSelfUpdateRestartsBoards` |
| US-3 | AC-3, AC-4 | VP-2 | Task 2, guide steps 10 to 14 |
| US-4 | AC-5, AC-6, AC-8 | VP-3, VP-4 | Task 3, `TestProgramFileSeesAReplacement` |
| US-5 | AC-7 | VP-1 | Task 2, guide step 7 |

## Phase 1: Everything running restarts

One slice: the boards and the tray share the check of the new binary.

### Task 1: Record the write access

**Kind:** core (it decides whether a restarted board is open to the network)
**Breaking cases:** a database made by an older build, with a row in it, opens and reads that row with write access false (a missing column); two processes open such a database at once and neither fails (the race to add the column).

**Files:**

- Modify: `internal/userdb/userdb.go`, `internal/cli/serve.go`

**Interfaces:**

- Produces: `userdb.Board.AllowWrites bool`

- [x] **Step 1: Add the column.** The `CREATE TABLE` of `boards` ends with `allow_writes INTEGER NOT NULL DEFAULT 0`. For a table made without it, look in `pragma_table_info('boards')`, and only when it is missing begin a transaction (`_txlock=immediate` makes it take the write lock), look again, run `ALTER TABLE boards ADD COLUMN allow_writes INTEGER NOT NULL DEFAULT 0`, and commit.
- [x] **Step 2: Write and read it** in `AddBoard`, the `ON CONFLICT` list included, and in `Boards`.
- [x] **Step 3: Record it in `serve`** as `network || allowWrites`.
- [x] **Step 4: Run** `go test ./internal/userdb ./internal/cli`.
- [x] **Step 5: Commit.** `feat: record whether a board lets other devices change tickets`

### Task 2: Restart the boards

**Kind:** core
**Breaking cases:** a board started with `--host 0.0.0.0` and no `--allow-writes` comes back still read-only for other devices (a flag passed for every open host); a project whose `config.yml` is broken keeps its running board (stopping before checking).

**Files:**

- Create: `internal/cli/restart.go`, `internal/cli/restart_test.go`
- Modify: `internal/cli/up.go`, `internal/cli/selfupdate.go`, `internal/cli/selfupdate_test.go`

**Interfaces:**

- Consumes: `selfPath func() (string, error)`; `liveBoards(db *userdb.DB) ([]runningBoard, error)`; `stopBoard(db *userdb.DB, b userdb.Board) error`; `startBoard(db *userdb.DB, dbPath string, cfg *config.Config, o startOptions) (userdb.Board, bool, error)`; `startDetached(newCmd func() *exec.Cmd) (*exec.Cmd, error)`
- Produces: `hasCommand(exe, name string) bool`; `(a *app) restartBoards(exe, version string)`

- [x] **Step 1: `hasCommand`.** It runs `exe name --help` through `startDetached`, with the output in a buffer and a wait of 5 seconds before it kills the process, and reports whether it exited 0 with `diskette <name>` in its output. Release 0.1.0 prints its general help and exits 0 for a command it does not have, which is why the output is read; say so in the comment.
- [x] **Step 2: `startBoard` uses `selfPath()`** in place of `os.Executable()`.
- [x] **Step 3: `restartBoards(exe, version)`.** It returns at once when the registry file does not exist, as `oldVersionRuns` does. It takes the live boards with a non-empty `Log`; with none it returns. When `hasCommand(exe, "up")` is false it warns `diskette <version> cannot start boards in the background, so the running ones keep diskette <Version>` and returns. Then for each board at once: `config.Load(b.Folder)`, `stopBoard`, `startBoard` with `startOptions{host: b.Host, port: b.Port, portSet: true, allowWrites: b.AllowWrites}`. Results print in order once all are done: `restarted <name> at <url>` as an info line, or a warning `could not restart <name>: <reason>` with the hint `run diskette up in <folder>`, through `a.badge(a.stderr, badgeWarn, …)`. A registry that cannot be read is a warning too, `could not restart the running boards: <reason>`, with the hint `run diskette down and diskette up in each project`.
- [x] **Step 4: `selfUpdate` ends with** the info line `Updated diskette <old> to <new>`, `a.restartBoards(path, rel.version)`, and the info line `boards run with diskette serve and agents using diskette mcp keep diskette <old> until you restart them`. Remove `oldVersionRuns`.
- [x] **Step 5: `TestSelfUpdateRestartsBoards`.** `setupUpdate` names its file `diskette.exe` on Windows, so it can be run. With `serveRelease` serving the bytes of `testBinary`, `boardsDBPath` set to `userdb.Path` and the environment `setupUpdate` sets, start two projects with `testBinary up --no-tray --port 0`, one of them with `--host 0.0.0.0 --allow-writes` and one with `--host 0.0.0.0`. Run `self-update` in the test process. Assert for each board: a new pid, the same port, the same host, the same `AllowWrites`, and an answer at its address. Stop both boards in a cleanup and wait for their processes to exit, as `TestUpBoardsDown` does, so Windows can remove the folders. Break the `allowWrites` argument and then the `port` argument, watch the test fail each time, and restore the line.
- [x] **Step 6: Run** `go test ./internal/cli`.
- [x] **Step 7: Commit.** `feat: restart background boards after self-update`

### Task 3: The tray restarts itself

**Kind:** core
**Breaking cases:** `install -m 755` writes the new file in place over about a second, so a refresh sees it half written, and the finished file is tried again (a refusal remembered by identity alone); on Windows the replaced file is noticed although the first look at the old file's identity happens after the swap (`os.Stat` reads it late).

**Files:**

- Modify: `internal/cli/restart.go`, `internal/cli/restart_test.go`, `internal/cli/tray.go`, `internal/cli/up.go`

**Interfaces:**

- Consumes: `hasCommand(exe, name string) bool`
- Produces: `newProgramFile(path string) (*programFile, error)`; `(p *programFile) replaced() bool`; `(p *programFile) refuse()`; `startTrayProcess(dir string) error`

- [x] **Step 1: `programFile`** holds the path, the `os.FileInfo` of the file at startup, and the one last refused. `newProgramFile` calls `os.SameFile(info, info)` to make Windows read the identity then; the comment gives the reason. Two infos are the same file when `os.SameFile` says so and their sizes and modification times are equal. `replaced` is false when the file is missing, is the one at startup or is the one refused. `refuse` remembers the file `replaced` last looked at, so a file that changed while it was tried is tried again.
- [x] **Step 2: `startTrayProcess(dir)`** is the part of `startTray` from the program's path to `child.Process.Release()`, with errors returned. `startTray` keeps the display check, the lock check and the warning, and calls it.
- [x] **Step 3: The tray.** `trayMenu` holds the lock and the `programFile` (nil when the path was not found, and then nothing is checked). On each refresh tick, when no Start is running and the file was replaced: `hasCommand` false means `refuse`; otherwise release the lock, `startTrayProcess`, then `systray.Quit()` and leave the loop. When the start fails, take the lock back, print the error to stderr, which is the tray's log, and `refuse`; when the lock is no longer free, another tray runs, so quit.
- [x] **Step 4: `TestProgramFileSeesAReplacement`.** In a temporary folder, with the real `swapBinary` of the system: a new `programFile` is not replaced; after `swapBinary` it is; after `refuse` it is not; after the file's content changes it is again; with the file removed it is not. Remove the startup `os.SameFile` call only on a Windows runner to see it matter; on Linux break the comparison, watch the test fail, and restore it.
- [x] **Step 5: Run** `go test ./internal/cli` and `GOOS=windows go vet ./internal/cli`.
- [x] **Step 6: Commit.** `feat: restart the tray when its program is replaced`

### Task 4: Help and documentation

**Kind:** peripheral. Covered by: the whole-ticket review.
**Breaking cases:** N/A: text only.

**Files:**

- Modify: `internal/cli/selfupdate.go` (`Long`), `internal/cli/tray.go` (`Long`), `README.md`, `docs/wiki/tray.md`

- [x] **Step 1: The help and the README** say that boards started with `diskette up` or from the tray restart at the same address, that the tray restarts itself after any upgrade, and that a board in a terminal and an agent's `diskette mcp` keep the old version until they restart. The README adds that an upgrade with the install script or `make install` restarts only the tray.
- [x] **Step 2: `docs/wiki/tray.md`** gets the section `## Restarting after an upgrade` after `## How it works`: the file check, why the identity is read at startup, the trial run and why its output is read, the release of the lock, and why the tray starts a new process. One paragraph is one line.
- [x] **Step 3: Commit.** `docs: say what restarts after an upgrade`

### Testing

- [x] **Unit** · `internal/cli/restart_test.go`: `TestProgramFileSeesAReplacement`, on Linux, macOS and Windows.
- [x] **Feature** · `internal/cli/restart_test.go`: `TestSelfUpdateRestartsBoards`, on Linux, macOS and Windows.
- [x] **Verification** · VP-1, VP-2, VP-3, VP-4. On Linux all of it was driven in the demo. The sudo warning and the failed start were forced with altered builds. On macOS and Windows the two tests are the proof, and no real tray was watched there.

##### Manual *(covers VP-1, VP-2, VP-3)*

The User Testing Guide below is the procedure, driven with the demo it names.

## User Testing Guide

*Rehearsed 2026-12-23: driven once, every step matched; steps 7, 10, 11 and 12 reworded to the output the drive showed.*
*Needs you: nothing.*

### Setup

Everything is ready. The demo is an install of its own, with its own list of boards, so your real boards are not in it. It has diskette 0.2.0, a local stand-in for GitHub's releases that offers 0.3.0, and the projects Shop, Cafe and Blog, of which the steps use the first two. To make it afresh, also after a restart of the machine, from the repository's folder:

```bash
python3 docs/sdd/restart-demo.py
```

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4)*

1. Open a terminal and go to the demo's first project. Every later step runs in this terminal:

   ```bash
   cd /storage/development/lioneil/diskette/docs/sdd/restart-demo/shop
   ```

2. Point this terminal at the demo's diskette:

   ```bash
   source ../env.sh
   ```

3. Print the version. Expect `diskette 0.2.0`:

   ```bash
   diskette --version
   ```

4. Start the first board. Expect it at `http://localhost:7811`, and a second Diskette icon in the panel if your own tray runs:

   ```bash
   diskette up --port 7811
   ```

5. Start the second board, open to your network with write access. Expect an address that ends in `:7812`:

   ```bash
   diskette -C ../cafe up --host 0.0.0.0 --port 7812 --allow-writes
   ```

6. Print the demo tray's process number, and remember it:

   ```bash
   pgrep -f "restart-demo/bin/diskette tray"
   ```

7. Update. Expect `Updated diskette 0.2.0 to 0.3.0`, a `Restarted` line for Shop and for Cafe at the addresses of steps 4 and 5, and a last line about `diskette serve` and `diskette mcp`:

   ```bash
   diskette self-update
   ```

8. Wait 4 seconds and print the tray's process number again. Expect one number, different from step 6. The icon is back in the panel and its menu lists both boards:

   ```bash
   pgrep -f "restart-demo/bin/diskette tray"
   ```

9. Open http://localhost:7811 in the browser, then the user menu, then About. Expect version `0.3.0`.

10. Hide Cafe's configuration, so its board cannot be restarted. It prints nothing:

    ```bash
    mv ../cafe/.diskette/config.yml ../cafe/.diskette/config.off
    ```

11. Go back to 0.2.0. Expect `Restarted Shop`, and a WARN block that says Cafe keeps 0.3.0, with a hint that ends in `diskette up --host 0.0.0.0 --port 7812 --allow-writes`:

    ```bash
    diskette self-update --version 0.2.0
    ```

12. Put the configuration back. It prints nothing:

    ```bash
    mv ../cafe/.diskette/config.off ../cafe/.diskette/config.yml
    ```

13. Follow the hint, first half. Expect `Stopped Cafe`:

    ```bash
    diskette -C ../cafe down
    ```

14. Follow the hint, second half. Expect Cafe at the address of step 5:

    ```bash
    diskette -C ../cafe up --host 0.0.0.0 --port 7812 --allow-writes
    ```

### Cleanup

Stop the demo's boards, tray and server, and delete its folder. From the repository's folder:

```bash
python3 docs/sdd/restart-demo.py stop
```
