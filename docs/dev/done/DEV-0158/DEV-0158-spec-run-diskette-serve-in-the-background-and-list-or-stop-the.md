# Start boards in the background with diskette up

`diskette up` starts the current project's board as a background process and gives the terminal back once the board answers, printing its URL and the path of its log. Every running board, started by `up` or by `serve`, is recorded in a registry of running boards kept per user on this machine. `diskette boards` lists them from any folder, and `diskette down` stops one or all of them the way Ctrl+C stops `serve`. Running `up` or `serve` in a folder whose board is already running prints that board's URL and starts no second one.

## Decisions

- **The registry is a `boards` table in the per-user database**, `diskette.sqlite` in `internal/userdb`, which is already readable by the user alone (0600 in a 0700 folder), takes concurrent writers through SQLite's lock with a 5 second busy timeout, and is opened by `serve` for MCP tokens. One JSON file per board was rejected: it needs its own locking and its own permission handling, and gives nothing the table does not.
- **A board is alive when it answers.** A row counts only when `GET /api/v1/meta` on its URL answers within 300 ms and names the row's folder in `dir`. A process id check was rejected: after a crash or a reboot the system can give the same id to an unrelated process, and Windows has no cheap signal-0 check.
- **A board is stopped over HTTP.** `down` sends `POST /api/v1/shutdown` with the board's stop secret, and the board shuts down through the same path as Ctrl+C, on Linux, macOS and Windows alike. Signals were rejected: Windows has no SIGTERM, and killing the process is abrupt. A board that has not stopped 5 seconds after the request is killed by its process id.
- **A board detaches by starting the binary again.** `up` runs its own executable as `serve` with the same flags, in a new session (`Setsid` on Linux and macOS, `DETACHED_PROCESS` and `CREATE_NEW_PROCESS_GROUP` on Windows), with no stdin and its stdout and stderr going to a log file. A fork without exec does not exist in Go, and a service manager is the tray's concern (DEV-0230, DEV-0231).
- **Logs** are `logs/<key>-<id>.log` in the user database's folder, where `<id>` is the first 8 hex digits of the SHA-256 of the project folder, so two projects with the same key keep apart. Each `up` truncates the file.
- **The API route that lists the registry**, `GET /api/v1/servers`, moves to DEV-0159, the app bar menu, its only caller, which is not in this sprint. The tray reads the registry directly.

## User Stories

**US-1. As a developer in a project folder**, _I want `diskette up` to start the board in the background and print its URL_, **so that** _my terminal stays free_. Where: this ticket.

**US-2. As a developer**, _I want `up` to take `serve`'s `--host`, `--http`, `--allow-writes`, `--port` and `--open`_, **so that** _a background board behaves as a foreground one does_. Where: this ticket.

**US-3. As a developer**, _I want `up` or `serve` in a folder whose board already runs to print that board's URL_, **so that** _I never get a second board on the next port_. Where: this ticket.

**US-4. As a developer in any folder**, _I want `diskette boards` and `boards --json` to list each running board's project, folder, URL, process id and start time in under 200 ms_, **so that** _I know which port each board is on_. Where: this ticket.

**US-5. As a developer**, _I want `diskette down`, `down <port or folder>` and `down --all` to stop boards as Ctrl+C does and say what stopped_, **so that** _I can stop a board without finding its process_. Where: this ticket.

**US-6. As a developer after a crash or a reboot**, _I want stale entries dropped without a word_, **so that** _`boards` never lists a board that is gone_. Where: this ticket.

**US-7. As a developer whose background board misbehaves**, _I want its output in a log file whose path `up` prints_, **so that** _I can read its warnings and errors_. Where: this ticket.

**US-8. As a board's app bar**, _I want `GET /api/v1/servers` to list the registry_, **so that** _I can show every board_. Where: sibling: DEV-0159.

**US-9. As the tray**, _I want the folders served before_, **so that** _I can offer Start for them_. Where: sibling: DEV-0230.

## Acceptance Criteria

- AC-1: When the user runs `diskette up` in a project folder whose board is not running, the CLI shall start the board as a detached process, wait until it answers, print its URL and its log path, and exit 0; the board shall keep serving after the terminal closes. (US-1, US-7)
- AC-2: `up` shall take `--host`, `--http`, `--allow-writes`, `--port` and `--open` with `serve`'s meaning and checks, and `--open` shall open the browser once the board answers. (US-2)
- AC-3: When a board starts or stops, through `serve` or `up`, it shall add its row to the registry after it binds its port and remove the row when it shuts down. (US-4)
- AC-4: When the user runs `up` or `serve` in a folder whose board is alive, the CLI shall print that board's URL, start nothing and exit 0. (US-3)
- AC-5: When the user runs `diskette boards` in any folder, the CLI shall print one line per alive board (project name and key, folder, URL, process id, start time), or `No boards are being served`; `--json` shall print the list as JSON. (US-4)
- AC-6: When a row's board refuses the connection, or answers for another folder, `boards`, `up`, `serve` and `down` shall treat it as gone and delete the row, printing nothing about it; when it does not answer within 300 ms, they shall keep the row and `boards` shall list it as not answering. (US-6)
- AC-7: When the user runs `diskette down` in a project folder, `down <port>`, `down <folder>` or `down --all`, the CLI shall ask each matching board to shut down, wait until it has, print `stopped <name> at <url>` for each, and exit 0; when nothing matches it shall print `No board is being served for <folder or port>` and exit 1. (US-5)
- AC-8: When a board has not stopped 5 seconds after the shutdown request, `down` shall kill its process and still report it stopped. When one board of `--all` cannot be stopped, `down` shall name it, stop the others and exit 1. (US-5)
- AC-9: When the background board fails to start (the port range taken, a bad host) or does not answer within 10 seconds, `up` shall print the board's error and hint, as `serve` prints them, and exit 1. (US-2, US-7)
- AC-10: `POST /api/v1/shutdown` shall shut the board down only for a request that carries its stop secret, and answer 403 for any other. (US-5)

## Design

### Registry (`internal/userdb`)

A `boards` table in the user database: `folder TEXT PRIMARY KEY, name, key, url, host, port INTEGER, pid INTEGER, started TEXT (RFC 3339), secret TEXT, log TEXT`. The folder is the project's absolute folder, `cfg.Dir`, so one row per project. Methods on `*DB`:

- `AddBoard(b Board) error` inserts the row; a row already there for the folder is replaced, since the caller checks liveness first and a live board is never replaced.
- `Boards() ([]Board, error)` lists every row, ordered by start time.
- `RemoveBoard(folder string, pid int) error` deletes the row only when it still holds that process id, so a board shutting down never removes the row of a board that replaced it.

The table is created in `Open` beside `mcp_tokens`. Tested in `userdb_test.go`: add, list, replace and the pid guard of remove.

### Liveness (`internal/cli`, new `boards.go`)

`alive(b userdb.Board) bool` sends `GET <url>/api/v1/meta` with a 300 ms timeout and compares `dir` with `b.Folder`. A board bound to every interface (`0.0.0.0` or `::`) is probed on `127.0.0.1` or `::1`. `liveBoards()` probes every row at once, deletes the dead rows with `RemoveBoard`, and returns the alive ones; with ten boards it stays under the 200 ms budget because the probes run concurrently and a refused connection returns at once.

### `serve` registers itself (`internal/cli/serve.go`)

Before it binds, `serve` looks up its folder in `liveBoards()`; an alive board makes it print `<name> is already served at <url>` with the info badge and return nil (AC-4). After `listenFrom` succeeds it generates a stop secret (`rand.Text()`), calls `srv.EnableShutdown(secret, stop)`, and adds its row with `os.Getpid()`, the shown URL and the log path from the `DISKETTE_LOG` environment variable that `up` sets (empty for a foreground `serve`). It removes the row in the same deferred block that stops the watcher. A failure to open the user database is a warning, and the board still serves unregistered, as the MCP token lookup already tolerates it.

### Shutdown route (`internal/httpserver`)

`EnableShutdown(secret string, stop func())` registers `POST /api/v1/shutdown`. The handler compares the `Authorization: Bearer <secret>` header with `subtle.ConstantTimeCompare`, answers 403 with the API's error shape on a mismatch, otherwise answers 202 and calls `stop`, the cancel function of `serveContext`, so shutdown runs exactly as it does on Ctrl+C. It passes the existing Host and Origin guards like any route. Tested in `server_test.go`: 403 without or with a wrong secret, 202 and `stop` called with the right one.

### `up` (`internal/cli`, new `up.go`)

`up` validates its flags as `serve` does (it shares `serve`'s flag set and checks through one function both call), opens the project, and returns the alive board's URL when there is one (AC-4). Otherwise it truncates the log file, starts `os.Executable()` with `serve` and the flags it was given (with `--open` removed: `up` opens the browser itself), sets `DISKETTE_LOG`, and detaches it through `detach(cmd)`, which has a `_unix.go` and a `_windows.go` build. It then polls the registry every 100 ms for a row with the child's process id whose board is alive, for up to 10 seconds. On success it prints `serving <name> at <url>` and `log: <path>` with the info badge, opens the browser for `--open`, and exits 0. When the child exits first, or the 10 seconds pass, it kills a child still running, prints the log's `error:` and `hint:` lines as its own error (or `the board did not answer within 10 seconds` with a hint naming the log), and exits 1 (AC-9).

### `boards` and `down` (`internal/cli`, new `boards.go`)

`boards` prints `liveBoards()` as a borderless table (`NAME KEY URL PID STARTED FOLDER`, the start time relative, as `2 minutes ago`) through the table helpers in `table.go`, or the list as JSON with `--json`. It needs no project.

`down` picks the boards to stop: with no argument the current project's folder; an argument made only of digits is a port; any other argument is a folder, made absolute; `--all` takes every alive board. For each it sends the shutdown request with the secret, then polls `alive` every 100 ms; after 5 seconds it kills the process by its id and removes the row (AC-8). It prints `stopped <name> at <url>` per board. `--json` prints the stopped boards as a list.

### Errors

Every new error uses `fail.New` with a hint, as `serve`'s do: no project for `up` or a bare `down`, nothing to stop, a board that could not be stopped, and the user database that cannot be opened (for `boards`, `up` and `down`, which need it).

### Tests

Under the project's testing effort, the registry and the shutdown route get tests, since a wrong row or an open shutdown route would stop or hide the wrong board. Detaching differs per system and this machine runs Linux only, so one end-to-end test, `TestUpBoardsDown` in `internal/cli`, builds the binary into a temporary folder, points the user config folder at another (`XDG_CONFIG_HOME`, `HOME` or `AppData` by system), and runs `init`, `up --port 0`, `boards --json` and `down` against it, checking the board answers between `up` and `down` and is gone after. `ci.yml`, started by hand on the branch, runs it on Linux, macOS and Windows.

## Verification Plan

### VP-1: up starts a background board (covers AC-1, AC-2, AC-3)

- **Preconditions:** a scratch project folder, the repo binary from `make build`, no board running for it.
- **Expectations:** `up` returns, the board keeps serving after the shell that ran it exits, and `boards` lists it; `up --port 7790 --open` takes that port and opens the browser.
- **Verified when:** `up` exits 0 printing the URL and log path, `curl <url>/api/v1/meta` answers from a new shell, and `boards` lists the board with the pid `ps` shows.

### VP-2: one board per folder (covers AC-4)

- **Preconditions:** the board from VP-1 running.
- **Expectations:** `up` and `serve` in the same folder print the running board's URL.
- **Verified when:** both exit 0 at once with that URL, and `boards` still lists one board for the folder.

### VP-3: boards from anywhere, stale rows dropped (covers AC-5, AC-6)

- **Preconditions:** two scratch projects served, one by `up` and one by a foreground `serve`; a third board killed with `kill -9`.
- **Expectations:** `boards` lists the two live boards from another folder, `--json` lists them as JSON, and the killed board is not listed.
- **Verified when:** the output names exactly the two boards, and the killed board's row is gone from the user database.

### VP-4: down stops boards (covers AC-7, AC-8, AC-10)

- **Preconditions:** the boards from VP-3.
- **Expectations:** `down` in one project stops its board, `down <port>` stops the other, `down` again reports nothing to stop, and a shutdown request without the secret is refused.
- **Verified when:** each `down` prints `stopped ...` and exits 0, the last exits 1 with `No board is being served for <folder>`, `boards` prints `No boards are being served`, and `curl -X POST <url>/api/v1/shutdown` answers 403 while the board keeps serving.

### VP-5: a failed start reports the error (covers AC-9)

- **Preconditions:** a scratch project and a foreground process holding the port `up --port` asks for.
- **Expectations:** `up --port <taken>` fails as `serve --port <taken>` does.
- **Verified when:** `up` exits 1 with the same error and hint as `serve`, and no row is left for the folder.

### VP-6: the three systems (covers AC-1, AC-7)

- **Preconditions:** the branch pushed.
- **Expectations:** `TestUpBoardsDown` starts, lists and stops a background board on each system.
- **Verified when:** `ci.yml`, started by hand on the branch, passes on `ubuntu-latest`, `macos-latest` and `windows-latest`.

## Amendments

- 2026-12-16: exit codes follow `fail.ExitCode` in `internal/fail/fail.go`, as every other command's do: `down` with nothing to stop (a `NotFound` error) and a failed `up` (a `Validation` error, the same kind `serve` reports) exit 2, where AC-7 and AC-9 said 1.
- 2026-12-16, after the whole-ticket review and a Windows CI failure: a probe that times out keeps the row, since a board can be slow to answer its first meta request (it refreshes the index) and a deleted row is never written back, which left a live board that `boards` and `down` could not see. A row is deleted only on a definite answer: a refused connection, or a meta answer naming another folder. A board that times out is listed as not answering. `up` waits for its child's row by process id and probes it directly. AC-6 reads accordingly.
- 2026-12-16: the probe address is the bound address for a loopback bind (`::1` stays `[::1]`, `127.0.0.2` stays itself); only `0.0.0.0` maps to `127.0.0.1` and `::` to `[::1]`.
- 2026-12-16, after a Windows CI failure: the meta answer took 400 to 620 ms on the Windows runner, since it refreshes the index first, so `up` waits up to 3 seconds for each answer from the board it started; listings keep 300 ms, so a slow board lists as not answering and keeps its row.
- 2026-12-16: folders are compared after resolving symbolic links, and without regard to case on Windows, in `alive`, the already-served checks and `down`; `up` starts its child with `PWD` set to the folder, so both resolve it the same way.
