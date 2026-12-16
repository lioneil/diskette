# Start boards in the background with diskette up

**Goal:** `diskette up` starts a project's board in the background, `diskette boards` lists every running board on this machine, and `diskette down` stops one or all of them.

**Architecture:** A `boards` table in the per-user database (`internal/userdb`) is the registry; every `serve` adds its row after binding and removes it on shutdown. A row counts only when its board answers `GET /api/v1/meta` for the same folder within 300 ms. `up` starts the binary again as a detached `serve` with its output in a log file and waits for its row; `down` sends `POST /api/v1/shutdown` with the board's stop secret, and kills the process after 5 seconds.

**Tech stack:** Go, cobra, `modernc.org/sqlite`, `net/http`, `os/exec` with `syscall.SysProcAttr` per system.

## Global constraints

- A row is alive only when `GET <probe>/api/v1/meta` answers within 300 ms and its `dir` equals the row's folder. Dead rows are deleted by whoever finds them, without output.
- The probe address is `127.0.0.1:<port>` for a board bound to loopback or to `0.0.0.0`, `[::1]:<port>` for one bound to `::`, and `<host>:<port>` otherwise.
- The stop secret never leaves the user database and the request that carries it: `boards --json`, `up` and `down` never print it.
- `down` waits 5 seconds after the shutdown request, then kills the process by its id. `up` waits 10 seconds for the board, polling every 100 ms.
- Log files are `<user config folder>/diskette/logs/<key>-<id>.log`, `<id>` being the first 8 hex digits of the SHA-256 of the project folder; `up` truncates the file each time.
- Every error is a `fail.New(kind, message, hint)` as `serve`'s are. Exit codes: 0 on success, 1 on any error or when `down` has nothing to stop.
- No test touches the real user database: tests in `internal/cli` use the temp path `TestMain` sets.
- Commits: Conventional Commits, subject only, no trailers and no attribution. No ticket codes in source, tests or commit subjects. No em or en dashes anywhere.

## Code grounding

- Modify: `internal/userdb/userdb.go`: `Open` creates a `boards` table beside `mcp_tokens`; new type `Board` and methods `AddBoard`, `Boards`, `RemoveBoard`.
  - Reuse: the existing `DB` and its single connection with `busy_timeout(5000)` and `_txlock=immediate` (`Open`), which already serialize concurrent writers.
  - Tests: core, extends `internal/userdb/userdb_test.go`, beside its token and file mode tests.
  - Layers: storage only.
- Modify: `internal/httpserver/server.go`: new method `EnableShutdown(secret string, stop func())` registering `POST /api/v1/shutdown`, mirroring how `EnableMCP` (in `mcp.go`) adds a route after `New`.
  - Reuse: `writeJSON` and `api.ErrorEnvelope` for the 403, as `ServeHTTP` writes its forbidden write.
  - Tests: core, extends `internal/httpserver/server_test.go`.
  - Layers: API gains the shutdown route; the web board does not change.
- Create: `internal/cli/boards.go`: the `boards` and `down` commands, `liveBoards`, `alive`, `probeURL`, `since`, `boardsDBPath`.
  - Reuse: `writeRows` in `internal/cli/table.go` for the table; `a.info` and `a.fail` in `badge.go` for output; `fail.New` for errors; `userdb.Path` and `userdb.Open` as `mcpTokenCmd` in `mcp.go` opens them.
  - Tests: covered by `TestUpBoardsDown`.
  - Layers: CLI only; MCP: N/A, an agent runs the CLI.
- Create: `internal/cli/up.go`: the `up` command.
  - Reuse: `serve`'s flag checks, moved into a function both commands call; `openBrowser` in `serve.go` for `--open`.
- Create: `internal/cli/detach_unix.go` (`//go:build !windows`) and `internal/cli/detach_windows.go`: `detach(cmd *exec.Cmd)` sets `SysProcAttr`.
- Modify: `internal/cli/serve.go`: `RunE` checks for an alive board for its folder before binding, registers its row after binding with a stop secret and `srv.EnableShutdown`, and removes the row in the deferred shutdown block.
  - Shared defaults: `serve`'s flags and messages are unchanged; the existing serve tests keep passing with the registry pointed at a temp file.
- Modify: `internal/cli/root.go`: `root.AddCommand` gains `a.upCmd()`, `a.boardsCmd()`, `a.downCmd()`.
- Modify: `internal/cli/sequence_test.go`: `TestMain` builds the binary as `diskette.exe` on Windows, keeps its path in `testBinary`, and points `boardsDBPath` at a temp file.
- Create: `internal/cli/up_test.go`: `TestUpBoardsDown`, the end-to-end test.
- Modify: `README.md`: Usage (after `diskette serve --open`) and the Commands table gain `up`, `boards` and `down`.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 | VP-1, VP-6 | Task 4, `TestUpBoardsDown` |
| US-2 | AC-2, AC-9 | VP-1, VP-5 | Task 4 |
| US-3 | AC-4 | VP-2 | Task 3 |
| US-4 | AC-3, AC-5 | VP-1, VP-3 | Tasks 1 and 3, `TestBoards*` in `userdb_test.go` |
| US-5 | AC-7, AC-8, AC-10 | VP-4 | Tasks 2 and 4, `TestShutdown*` in `server_test.go` |
| US-6 | AC-6 | VP-3 | Task 3 |
| US-7 | AC-1, AC-9 | VP-1, VP-5 | Task 4 |

## Phase 1: background boards

The whole ticket: the registry, the shutdown route, `serve` registering itself, and the `up`, `boards` and `down` commands. They only make sense together, so they ship and are tested as one.

### Task 1: the registry table

**Kind:** core (the data every command reads)
**Breaking cases:** a second `AddBoard` for the same folder with another pid must replace the row (targets a stale row blocking a new board); `RemoveBoard(folder, oldPid)` after a new board took the folder must leave the new row (targets a shutting-down board deleting its successor).

**Files:**

- Modify: `internal/userdb/userdb.go`
- Test: `internal/userdb/userdb_test.go`

**Interfaces:**

- Consumes: `func Open(path string) (*DB, error)`
- Produces:

```go
type Board struct {
	Folder  string    `json:"folder"`
	Name    string    `json:"name"`
	Key     string    `json:"key"`
	URL     string    `json:"url"`
	Host    string    `json:"host"`
	Port    int       `json:"port"`
	PID     int       `json:"pid"`
	Started time.Time `json:"started"`
	Log     string    `json:"log,omitempty"`
	Secret  string    `json:"-"`
}
func (d *DB) AddBoard(b Board) error
func (d *DB) Boards() ([]Board, error)          // ordered by Started, oldest first
func (d *DB) RemoveBoard(folder string, pid int) error
```

- [x] **Step 1: Write the tests.** In a new `internal/userdb/userdb_test.go`, opening a database in `t.TempDir()`: `TestBoardsListsWhatWasAdded` (two boards added, `Boards` returns both in start order with every field, `Secret` included); `TestAddBoardReplacesTheFolder` (a second add for the folder with pid 2 leaves one row, pid 2); `TestRemoveBoardKeepsAnotherPID` (`RemoveBoard(folder, 1)` after the pid 2 add leaves the row, `RemoveBoard(folder, 2)` deletes it).
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/userdb/ -run Board -count=1` fails on the missing methods; then stub each method to return nil and see the assertions fail.
- [x] **Step 3: Implement.** In `Open`, after the `mcp_tokens` table: `CREATE TABLE IF NOT EXISTS boards (folder TEXT PRIMARY KEY, name TEXT NOT NULL, key TEXT NOT NULL, url TEXT NOT NULL, host TEXT NOT NULL, port INTEGER NOT NULL, pid INTEGER NOT NULL, started TEXT NOT NULL, secret TEXT NOT NULL, log TEXT NOT NULL)`. `AddBoard` is `INSERT ... ON CONFLICT (folder) DO UPDATE SET` every column; `started` is stored as RFC 3339 with nanoseconds (`time.RFC3339Nano`). `RemoveBoard` is `DELETE FROM boards WHERE folder = ? AND pid = ?`. Update the package comment to say the database also holds the running boards.
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/userdb/ -count=1`
- [x] **Step 5: Commit.** `feat: keep a registry of running boards in the user database`

### Task 2: the shutdown route

**Kind:** core (an open route would let any page stop a board)
**Breaking cases:** a request with the right secret in another header, or `Bearer ` with an empty secret, must get 403 (targets a loose comparison); the right secret sent twice must call `stop` without a panic (targets a second shutdown request while the first runs).

**Files:**

- Modify: `internal/httpserver/server.go`
- Test: `internal/httpserver/server_test.go`

**Interfaces:**

- Consumes: `func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request)` (its Host, Origin and write guards stay in front of the route).
- Produces: `func (s *Server) EnableShutdown(secret string, stop func())`

- [x] **Step 1: Write the tests.** In `server_test.go`, with a server built as the file's other tests build one: `TestShutdownRefusesAMissingOrWrongSecret` (no header, `Bearer wrong`, `Bearer ` each answer 403 with an `error.code` of `forbidden`, and `stop` is not called); `TestShutdownStopsWithTheSecret` (`Authorization: Bearer s3cret` answers 202 and `stop` was called; a second identical request also answers 202); `TestShutdownIsMissingUntilEnabled` (without `EnableShutdown`, the route answers 404 through `noRoute`).
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/httpserver/ -run Shutdown -count=1`
- [x] **Step 3: Implement.** `EnableShutdown` registers `POST /api/v1/shutdown` on `s.mux`. The handler reads `strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")`, and answers 403 with `api.ErrorEnvelope{Error: api.Error{Code: "forbidden", Message: "this request may not stop the board", Hint: "run diskette down"}}` unless the prefix was there, the rest is non-empty, and `subtle.ConstantTimeCompare` with the secret is 1. Otherwise it writes 202 and calls `stop` (a `context.CancelFunc`, which is safe to call twice).
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/httpserver/ -count=1`
- [x] **Step 5: Commit.** `feat: let a board be stopped over HTTP with its secret`

### Task 3: serve registers itself, liveness and the boards command

**Kind:** core (which boards count as running)
**Breaking cases:** a row whose port now serves another project's board must be dropped (targets a pid or port reused after a crash); `serve` in a folder whose board runs must print its URL and bind nothing (targets the second board on the next port).

**Files:**

- Create: `internal/cli/boards.go`
- Modify: `internal/cli/serve.go`, `internal/cli/root.go`, `internal/cli/sequence_test.go`

**Interfaces:**

- Consumes: `userdb.Board` (fields `Folder, Name, Key, URL, Host string; Port, PID int; Started time.Time; Log, Secret string`); `func (d *DB) AddBoard(b Board) error`; `func (d *DB) Boards() ([]Board, error)`; `func (d *DB) RemoveBoard(folder string, pid int) error`; `func (s *Server) EnableShutdown(secret string, stop func())`; `func writeRows(w io.Writer, rows [][]string) error`.
- Produces:

```go
var boardsDBPath = userdb.Path                    // TestMain replaces it
func probeURL(b userdb.Board) string              // http://<probe address>:<port>, per the probe rule
func alive(b userdb.Board) bool                    // GET probeURL/api/v1/meta, 300 ms, dir == b.Folder
func liveBoards(db *userdb.DB) ([]userdb.Board, error) // probes every row concurrently, removes the dead ones
func since(t, now time.Time) string               // "just now", "1 minute ago", "5 minutes ago", "2 hours ago", "3 days ago"
func (a *app) boardsCmd() *cobra.Command
```

- [x] **Step 1: TestMain.** In `internal/cli/sequence_test.go`, name the built binary `diskette.exe` when `runtime.GOOS == "windows"`, keep its full path in a package variable `testBinary`, and set `boardsDBPath` to a function returning `filepath.Join(dir, "config", "diskette", "diskette.sqlite")`.
- [x] **Step 2: Liveness.** In `boards.go`, `alive` uses an `http.Client` with a 300 ms timeout, decodes only `{"dir": ...}` from the meta response, and compares it with `b.Folder` after `filepath.Clean` on both. `probeURL` follows the probe rule: host `0.0.0.0` or any loopback address gives `127.0.0.1`, host `::` gives `[::1]`, any other host is used as it is, joined with the port by `net.JoinHostPort`. `liveBoards` runs `alive` for each row in its own goroutine, waits for all, calls `RemoveBoard(b.Folder, b.PID)` for each dead row, and returns the alive ones in start order.
- [x] **Step 3: serve registers.** In `serve.go`'s `RunE`, inside `a.with`: before `listenFrom`, open the registry (`boardsDBPath`, `userdb.Open`); on an open error, warn `could not open the list of running boards: <err>` and go on without registering. When `liveBoards` holds a board whose folder is `s.Config().Dir`, print `a.info(name + " is already served at " + url)` and return nil. After the server is built, make `secret := rand.Text()`, and after `ctx, stop := serveContext()`, call `srv.EnableShutdown(secret, stop)` and `AddBoard` with the folder, project name and key, `"http://" + shown`, the bind host, the bound port, `os.Getpid()`, `time.Now()`, `os.Getenv("DISKETTE_LOG")` and the secret. In the deferred block that stops the watcher, call `RemoveBoard(folder, os.Getpid())` and close the database. Move `EnableShutdown` before `hs.Serve` so no request reaches the mux before the route exists.
- [x] **Step 4: The boards command.** `diskette boards` needs no project and takes no arguments (`args(0, "boards")`). It opens the registry and prints `liveBoards` through `writeRows` with the header `NAME KEY URL PID STARTED FOLDER`, `STARTED` from `since(b.Started, time.Now())`; with no boards, `a.info("No boards are being served")`. With `--json` it prints the list with `a.printJSON` (an empty list as `[]`); `Secret` has the `json:"-"` tag, so it is never printed. Short: `List the boards running on this machine`.
- [x] **Step 5: Register the command** in `root.go`'s `root.AddCommand`, after `a.serveCmd()`.
- [x] **Step 6: Run the package.** `go test ./internal/cli/ -count=1`: every existing serve test passes with the registry in the temp folder.
- [x] **Step 7: Commit.** `feat: register running boards and list them with diskette boards`

### Task 4: up and down

**Kind:** core (starting and stopping processes)
**Breaking cases:** `down 7700` when the board on 7700 belongs to another folder must stop that board (targets a port argument matched against the current folder); `up --port <taken>` must fail with `serve`'s error and leave no row (targets a child that dies before registering).

**Files:**

- Create: `internal/cli/up.go`, `internal/cli/detach_unix.go`, `internal/cli/detach_windows.go`
- Modify: `internal/cli/boards.go`, `internal/cli/serve.go`, `internal/cli/root.go`

**Interfaces:**

- Consumes: `func liveBoards(db *userdb.DB) ([]userdb.Board, error)`; `func alive(b userdb.Board) bool`; `func probeURL(b userdb.Board) string`; `var boardsDBPath func() (string, error)`; `var openBrowser func(url string) error`.
- Produces: `func (a *app) upCmd() *cobra.Command`, `func (a *app) downCmd() *cobra.Command`, `func detach(cmd *exec.Cmd)`, `func logPath(dir, key, folder string) string`.

- [x] **Step 1: Share serve's checks.** Move the `--http` and `--host` conflict, the port range and `usableHost` checks out of `serve`'s `RunE` into `func checkServeFlags(c *cobra.Command, network bool, host string, port int) (string, error)` returning the host to use, and call it from `serve` and `up`. The messages and hints stay word for word.
- [x] **Step 2: Detach.** `detach_unix.go` (`//go:build !windows`) sets `cmd.SysProcAttr = &syscall.SysProcAttr{Setsid: true}`. `detach_windows.go` sets `&syscall.SysProcAttr{CreationFlags: 0x00000008 | syscall.CREATE_NEW_PROCESS_GROUP, HideWindow: true}` (`0x00000008` is `DETACHED_PROCESS`, which `syscall` does not name).
- [x] **Step 3: up.** `diskette up` takes `serve`'s five flags with the same help texts. After `checkServeFlags`, it opens the project and the registry; an alive board for the folder prints `a.info(name + " is already served at " + url)` and returns nil. Otherwise: `logPath` gives `<dir of boardsDBPath>/logs/<key>-<first 8 hex of sha256(folder)>.log`; create its folder (0700) and truncate the file (0600). Start `os.Executable()` with `serve` plus `--host <host>` and, only when given, `--port N`, `--http` and `--allow-writes` (never `--open`), `cmd.Dir` the project folder, `cmd.Env` the environment plus `DISKETTE_LOG=<log path>`, stdin nil, stdout and stderr the log file, `detach(cmd)`, then `cmd.Start()` and a goroutine `cmd.Wait()` that closes a channel. Poll every 100 ms for up to 10 seconds: a row in `liveBoards` with the child's pid ends the wait with success; the channel closing ends it with failure. On success: `a.info("serving " + name + " at " + url)`, `a.info("log: " + path)`, `openBrowser(url)` when `--open` (a failure is a warning, as `serve` does), return nil. On failure, kill a child still running, read the log, and return `fail.New(fail.Validation, <text after the last "error: ">, <text after the last "hint: ">)`; with no `error:` line, the message is `the board did not answer within 10 seconds` and the hint `read <log path>`. Short: `Start the board in the background`.
- [x] **Step 4: down.** `diskette down [PORT|FOLDER] [--all]`. With `--all`, every alive board; with an argument of digits only, the alive board on that port; with any other argument, the alive board whose folder is `filepath.Abs(arg)`; with none, the board of the project the working directory is in (no project fails with the hint `run diskette down --all, or diskette down with a port or folder`). For each, `POST probeURL(b)/api/v1/shutdown` with `Authorization: Bearer <secret>` and a 2 second timeout, then poll `alive` every 100 ms; after 5 seconds, `os.FindProcess(b.PID)` and `Kill`, and `RemoveBoard`. Print `a.info("stopped " + name + " at " + url)` per board, or with `--json` the stopped boards as a list. Nothing matched: `fail.New(fail.NotFound, "No board is being served for " + <folder or port>, "run diskette boards")`, exit 1. A board that could not be killed is named in an error after the others are stopped, exit 1. Short: `Stop boards started by up or serve`.
- [x] **Step 5: Register** `a.upCmd()` and `a.downCmd()` in `root.go` around `a.boardsCmd()`: `serve`, `up`, `boards`, `down`.
- [x] **Step 6: Run the package.** `go test ./internal/cli/ -count=1` and `go vet ./...`
- [x] **Step 7: Commit.** `feat: start boards in the background with up and stop them with down`

### Task 5: the end-to-end test

**Kind:** core (the only proof of the detach on macOS and Windows)
**Breaking cases:** the board must still answer after `up` has exited (targets a child killed with its parent); after `down`, `boards --json` must print `[]` (targets a row left behind).

**Files:**

- Create: `internal/cli/up_test.go`

**Interfaces:**

- Consumes: `testBinary string` (the binary `TestMain` built).

- [x] **Step 1: Write `TestUpBoardsDown`.** In a `t.TempDir()` project folder, with an environment whose `XDG_CONFIG_HOME`, `AppData` and `HOME` point into another temp folder, run `testBinary` as separate processes: `init --key UP --name Up`, then `up --port 0` (exit 0, stdout holds `serving Up at http://localhost:`), then `boards --json` (one board, `folder` equal to the project folder, `key` `UP`, no `secret` key in the JSON), then `GET <url>/api/v1/meta` answers 200, then `down` (exit 0, stdout holds `stopped Up`), then `boards --json` prints `[]` and the URL refuses connections. `t.Cleanup` runs `down --all` with the same environment so a failed test leaves no board running.
- [x] **Step 2: Run it.** `go test ./internal/cli/ -run TestUpBoardsDown -count=1 -v` passes. Show it can fail: comment out the `RemoveBoard` call in `serve`'s deferred block and make `liveBoards` return every row without probing it, run the test, watch the final `[]` assertion fail on the stopped board's row, and restore both lines.
- [x] **Step 3: Commit.** `test: start, list and stop a background board end to end`

### Task 6: README

**Kind:** peripheral (docs)
**Breaking cases:** N/A: documentation.

**Files:**

- Modify: `README.md`

- [x] **Step 1: Usage.** After the paragraph that follows `diskette serve --open` ("The board opens at the address `serve` prints..."), add: to keep the terminal, start the board in the background with `diskette up`, which prints the same address and the path of its log; `diskette boards` lists every board running on this machine, and `diskette down` stops this project's board (`diskette down --all` stops every one). Each command goes in its own fenced `bash` block.
- [x] **Step 2: Commands table.** After the `serve` row: `up` (Start the board in the background), `boards` (List the boards running on this machine), `down` (Stop boards started by `up` or `serve`).
- [x] **Step 3: Commit.** `docs: describe up, boards and down in the README`

### Testing

- [x] **Unit** · `internal/userdb/userdb_test.go`: replace by folder, remove guarded by pid. `internal/httpserver/server_test.go`: shutdown refused without the secret, accepted with it. (The add-and-list and missing-until-enabled tests were dropped after the whole-ticket review: they meet no Testing effort case.)
- [x] **Feature** · `internal/cli/up_test.go`: `TestUpBoardsDown` on Linux here, and on Linux, macOS and Windows through `ci.yml` started by hand on the branch: `gh workflow run ci.yml --repo lioneil/diskette --ref feature/DEV-0158-up-boards-down`.
- [x] **Verification** · Spec VP-1 to VP-6. VP-1 to VP-5: the Manual, 12 of 12 steps, on Linux at `8aa1df46`. VP-6: `ci.yml` run 49707356221 at `eb3f0c24`, ubuntu, macos and windows pass.

##### Manual *(covers VP-1 to VP-5)*

1. Build the branch: `make -C /storage/development/lioneil/diskette build`. The binary is `/storage/development/lioneil/diskette/diskette`; the steps call it `D`.
2. Make two scratch projects: `mkdir -p /tmp/claude-1000/s/755205061312/scratchpad/up-a /tmp/claude-1000/s/755205061312/scratchpad/up-b`, then in each run `D init --key UPA --name "Up A"` and `D init --key UPB --name "Up B"`.
3. In `up-a`, run `D up --port 7790`. Expect exit 0, `serving Up A at http://localhost:7790` and a `log:` line. (VP-1)
4. From a new shell, run `curl -s http://localhost:7790/api/v1/meta`. Expect JSON whose `dir` is the `up-a` folder. (VP-1)
5. In `up-a`, run `D up` and then `D serve`. Expect each to print `Up A is already served at http://localhost:7790` and exit 0 at once. (VP-2)
6. In `up-b`, run `D serve --port 7791` in the background of the Bash tool. In `/tmp`, run `D boards`. Expect two rows, Up A on 7790 and Up B on 7791, with the pids `pgrep -f "serve"` shows. Run `D boards --json` and expect the same two boards and no `secret` key. (VP-3)
7. Make a third project `up-c`, `D up --port 7792` in it, then `kill -9` its pid from `D boards`. Run `D boards` and expect only Up A and Up B. (VP-3)
8. Run `curl -s -o /dev/null -w "%{http_code}" -X POST http://localhost:7790/api/v1/shutdown`. Expect `403`, and `curl -s http://localhost:7790/api/v1/meta` still answers. (VP-4)
9. In `up-a`, run `D down`. Expect `stopped Up A at http://localhost:7790`, exit 0. Run `D down 7791`. Expect `stopped Up B at http://localhost:7791`. (VP-4)
10. In `up-a`, run `D down` again. Expect exit 1 and `No board is being served for` the `up-a` folder. Run `D boards` and expect `No boards are being served`. (VP-4)
11. Hold port 7793 with `python3 -m http.server 7793` in the background, then in `up-a` run `D up --port 7793` and `D serve --port 7793`. Expect both to exit 1 with the same error and hint, and `D boards` to list nothing. Stop the python server. (VP-5)
12. Cleanup: `D down --all`, then remove the `up-a`, `up-b` and `up-c` folders.

## User Testing Guide

*Rehearsed 2026-12-16: driven once, 1 step corrected and re-driven (step 5's port). The browser opening for `--open` and the offline tab after `down` were not checked, since no browser was available.*
*Needs you: nothing.*

### Setup

Steps 1 and 2 are done already: the repository's `diskette` binary was built at `eb3f0c24`, and `/tmp/up-demo` holds the project `DEMO`. Only the `cd` is left. Run them again for a clean start.

1. In the repository folder, build the branch:

   ```bash
   make build
   ```

2. Make a scratch project and go into it:

   ```bash
   mkdir -p /tmp/up-demo
   ```

   ```bash
   cd /tmp/up-demo
   ```

   ```bash
   /storage/development/lioneil/diskette/diskette init --key DEMO --name "Up demo"
   ```

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4)*

1. Start the board in the background and open it (US-1, US-2):

   ```bash
   /storage/development/lioneil/diskette/diskette up --open
   ```

   Expect the terminal back at once, `serving Up demo at http://localhost:7700` (or the next free port), a `log:` line, and the board in your browser.
2. Close the terminal, open a new one, and reload the board in the browser. Expect it still to answer.
3. In `/tmp/up-demo`, run `up` again (US-3):

   ```bash
   /storage/development/lioneil/diskette/diskette up
   ```

   Expect `Up demo is already served at` the same address, and no second board.
4. From your home folder, list the boards (US-4):

   ```bash
   /storage/development/lioneil/diskette/diskette boards
   ```

   Expect one row for Up demo with its URL, pid, start time and folder.
5. Stop it from anywhere by its port (US-5). The command below uses 7700; if step 1 printed another port, put that port in its place:

   ```bash
   /storage/development/lioneil/diskette/diskette down 7700
   ```

   Expect `stopped Up demo at` the address from step 1, and the browser tab shows the board is offline.
6. List again:

   ```bash
   /storage/development/lioneil/diskette/diskette boards
   ```

   Expect `No boards are being served`.
7. Not testable yet: the app bar menu of boards (DEV-0159) and the tray's Start for folders served before (DEV-0230).

### Cleanup

1. Remove the scratch project:

   ```bash
   rm -rf /tmp/up-demo
   ```
