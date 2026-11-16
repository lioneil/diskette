# Roll serve to the next free port when its port is taken

**Goal:** `diskette serve` without `--port` moves from a taken 7700 to the first free port up to 7719, and says so.

**Architecture:** A new `listenFrom(host, port, tries)` in `internal/cli/serve.go` replaces the single `net.Listen` call in the serve command's `RunE`. `RunE` passes one try when `--port` was given and twenty from `defaultPort` otherwise, and hands `announce` a notice line when the bound port is not the default.

**Tech stack:** Go, cobra, the standard `net` and `syscall` packages.

## Global constraints

- Conventional Commits subject only, no trailer of any kind; no ticket code, task number or spec reference in source, tests or commit messages.
- No em dash or en dash in code comments or strings.
- `gofmt -l` prints nothing; `go vet ./...` and `go test ./...` pass.
- Tests never depend on whether 7700 is free on the machine: they set `defaultPort` and `portTries`.

## Code grounding

- Modify: `internal/cli/serve.go`: the serve command's `RunE` (the `net.Listen` call and its two `fail.New` errors), `announce`, the `Long` text and the `--port` flag description; add `listenFrom` and the package variables `defaultPort` and `portTries`.
  - Reuse: the in-use test `errors.Is(err, syscall.EADDRINUSE)` already in `RunE`; `a.info` in `internal/cli/badge.go` for the notice line; `serveContext` and `openBrowser` in `serve.go` are the package-variable pattern `defaultPort` and `portTries` follow, replaced by tests.
  - Shared defaults: the flag default `7700` becomes `defaultPort`; `announce` gains a parameter, and its one caller is `RunE` in `serve.go` (`grep -n "announce(" internal/cli/*.go`).
  - Tests: extends `internal/cli/serve_test.go`; core (the port choice decides where the board runs).
  - Layers: CLI only. The server (`internal/httpserver`), `/api/v1` and `/mcp` run on whatever listener `RunE` hands `http.Server.Serve`, and the web board reads its own origin; none changes.
- Test: `internal/cli/serve_test.go`: rolling, every port taken, an explicit port, `--port 0`, `--open` with a rolled port, and a non-in-use error.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-4, AC-5, AC-8, AC-9 | VP-1, VP-2, VP-4 | Task 1, `internal/cli/serve_test.go` |
| US-2 | AC-6, AC-7 | VP-3 | Task 1, `internal/cli/serve_test.go` (`TestServeAnswersUntilInterrupted` keeps its explicit-port case) |

## Phase 1: Roll the default port

One slice: the listener, the notice and the help text, testable with `go test ./internal/cli/`.

### Task 1: `listenFrom` and the serve command

**Kind:** core (it decides the port the board runs on)
**Breaking cases:** the default held and the next port held too, so the board must land two ports up (targets a loop that stops after one retry); a host that is not on this machine with no `--port` must fail at once with the host hint (targets a loop that retries every error)

**Files:**

- Modify: `internal/cli/serve.go`
- Test: `internal/cli/serve_test.go`

**Interfaces:**

- Consumes: `fail.New(kind fail.Kind, message, hint string) error` from `internal/fail`; `(a *app) info(message string)` from `internal/cli/badge.go`; `openBrowser func(url string) error` and `serveContext func() (context.Context, context.CancelFunc)` in `serve.go`, replaced by tests.
- Produces:

      // defaultPort is where serve listens without --port, and portTries how many ports from it serve tries while
      // each is in use. Tests replace them.
      var defaultPort = 7700
      var portTries = 20

      // listenFrom listens on host:port, and while the port is in use and tries is above 1, on the ports after it, up
      // to tries ports in all. When every port is in use it returns the first port's error.
      func listenFrom(host string, port, tries int) (net.Listener, error)

The loop, since the order of the checks is the decision:

    func listenFrom(host string, port, tries int) (net.Listener, error) {
        var first error
        for i := 0; i < tries; i++ {
            ln, err := net.Listen("tcp", net.JoinHostPort(host, strconv.Itoa(port+i)))
            if err == nil {
                return ln, nil
            }
            if first == nil {
                first = err
            }
            if !errors.Is(err, syscall.EADDRINUSE) {
                return nil, err
            }
        }
        return nil, first
    }

`RunE` uses it as follows: `tries := 1` and `start := port` when `c.Flags().Changed("port")`, else `tries := portTries` and `start := defaultPort`. An `EADDRINUSE` error keeps today's hint `run diskette serve --port N with a free port` when `tries` is 1, and otherwise uses `fmt.Sprintf("run diskette serve --port N with a free port, as %d to %d are in use", defaultPort, defaultPort+portTries-1)`. When the bound port differs from `start` and `tries` is above 1, `announce` gets the notice `fmt.Sprintf("port %d is in use, so the board took port %d", defaultPort, bound.Port)` and prints it with `a.info` right after the address line, before the warnings. With `--port 0`, `Changed` is true, so it is one try as today.

- [x] **Step 1: Write the failing tests.** In `serve_test.go`, with a helper that holds a listener on 127.0.0.1:0 and returns its port, and that sets `defaultPort` and `portTries` with `t.Cleanup` restoring them:
  - `TestServeRollsPastATakenDefaultPort`: hold P and P+1, set `defaultPort = P`, `portTries = 5`; run `serve` with no `--port` the way `TestServeAnswersUntilInterrupted` does (replaced `serveContext`, an `io.Pipe` for stdout); the first line is `serving Shop at http://localhost:<P+2>`, the second contains `port <P> is in use, so the board took port <P+2>`, and `GET <url>/api/v1/meta` answers 200. When P+2 happens to be taken by another process, the test picks a new P and retries.
  - `TestServeFailsWhenEveryPortIsTaken`: hold P to P+2, set `defaultPort = P`, `portTries = 3`; `serve` exits 2, stderr contains `bind: address already in use` and `hint: run diskette serve --port N with a free port, as <P> to <P+2> are in use`.
  - `TestServeExplicitPortDoesNotRoll`: hold P, set `defaultPort = P`; `serve --port <P>` exits 2 with stderr containing `hint: run diskette serve --port N with a free port` and not `are in use`.
  - `TestServeOpenUsesTheRolledPort`: hold P, set `defaultPort = P`, replace `openBrowser` to record its URL; `serve --open` records `http://localhost:<P+1>` (mirror `TestServeOpenOpensTheBrowserAtTheAddress`).
  - `TestServeDoesNotRollOnOtherErrors`: `serve --host 192.0.2.1` (TEST-NET, not on the machine) with no `--port` and `defaultPort` set to a free port exits 2 with the hint `run diskette serve --host with an address this machine has`. If `usableHost` refuses that host before listening, use an address `usableHost` accepts that the machine does not have; when no such address can be built, test `listenFrom` directly with a fake: listening on `192.0.2.1` returns `EADDRNOTAVAIL`, and `listenFrom("192.0.2.1", P, 5)` returns that error, not after five tries.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/cli/ -run 'TestServe' -v`: the rolling, every-port and `--open` tests fail on the printed port or the exit code, since `serve` listens on `defaultPort` once.
- [x] **Step 3: Implement.** In `serve.go`: add `defaultPort`, `portTries` and `listenFrom` with the loop above; in `RunE` replace the `net.Listen` call with `listenFrom` and the start and tries rule above; build the two hints; pass the notice to `announce`, which prints it with `a.info` after the address line. Change the flag to `c.Flags().IntVar(&port, "port", defaultPort, "the port to listen on, 0 for any free one; without it, 7700 or the next free port up to 7719")`, and add to `Long`, after "--port 0 takes a free port.": "Without --port it listens on 7700, or on the next free port up to 7719 when 7700 is taken."
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/cli/ -v -run 'TestServe'`, then `gofmt -l . && go vet ./... && go test ./...`.
- [x] **Step 5: Commit.** `feat(cli): roll serve to the next free port when 7700 is taken`

### Testing

- [x] **Unit** · `internal/cli/serve_test.go`: the five tests above, and `TestServeAnswersUntilInterrupted` still passing with its explicit taken port.
- [x] **Feature** · N/A: the unit tests run the real `serve` command through `Execute` on real sockets.
- [x] **Verification** · Spec VP-1, VP-2, VP-3 and VP-4, run in a scratch project with the branch's binary.

##### Manual *(covers VP-1, VP-2, VP-3, VP-4)*

1. Build the branch's binary: `go build -o /tmp/diskette-roll ./cmd/diskette`.
2. Make a scratch project: `rm -rf /tmp/serve-roll && mkdir /tmp/serve-roll && cd /tmp/serve-roll && /tmp/diskette-roll init --key ROLL --name Roll`.
3. Hold 7700: `python3 -c 'import socket,time; s=socket.socket(); s.bind(("127.0.0.1",7700)); s.listen(); time.sleep(600)' &` and note its PID. If `ss -ltn 'sport = :7700'` already shows a listener, skip this step and leave that one alone.
4. Run `timeout 3 /tmp/diskette-roll serve`; expect `serving Roll at http://localhost:7701` and then `port 7700 is in use, so the board took port 7701`.
5. Run `/tmp/diskette-roll serve` in the foreground, run `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:7701/api/v1/meta` from another shell, expect `200`, then stop serve with Ctrl+C.
6. Run `timeout 3 /tmp/diskette-roll serve --port 7700; echo $?`; expect the hint `run diskette serve --port N with a free port` and `2`.
7. Run `timeout 3 /tmp/diskette-roll serve --port 0`; expect an address with a port other than 7700.
8. Hold 7700 to 7719 with one Python process binding all twenty, run `timeout 3 /tmp/diskette-roll serve; echo $?`; expect the hint `run diskette serve --port N with a free port, as 7700 to 7719 are in use` and `2`.
9. Run `/tmp/diskette-roll serve --help`; expect the sentence about 7700 and 7719 in the description and in the `--port` line.
10. Cleanup: kill the Python holders by PID, `rm -rf /tmp/serve-roll /tmp/diskette-roll`, and check `ss -ltn` shows nothing this run left on 7700 to 7719.

## User Testing Guide

*Rehearsed 2026-11-15: driven once, 6 steps corrected and re-driven.*
*Needs you: nothing.*

The ports below assume your own board already holds 7700, so the first board in this guide takes 7701. If 7700 is free, every port shifts down by one and the first board prints `serving Roll at http://localhost:7700` with no notice line.

### Setup

1. In the diskette checkout on this branch, build the binary: `go build -o /tmp/diskette-roll ./cmd/diskette`.
2. Make a scratch project: `rm -rf /tmp/serve-roll && mkdir /tmp/serve-roll && cd /tmp/serve-roll && /tmp/diskette-roll init --key ROLL --name Roll`.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4)*

1. In a first terminal, from `/tmp/serve-roll`, run `/tmp/diskette-roll serve`. Expect `serving Roll at http://localhost:7701` and, on the next line, `port 7700 is in use, so the board took port 7701`. Leave it running.
2. In a second terminal, run `cd /tmp/serve-roll && /tmp/diskette-roll serve`. Expect `serving Roll at http://localhost:7702` and, on the next line, `port 7700 is in use, so the board took port 7702`. Leave it running.
3. In a third terminal, run `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:7702/api/v1/meta`. Expect `200`.
4. In the third terminal, run `cd /tmp/serve-roll && /tmp/diskette-roll serve --port 7700; echo "exit $?"`. Expect `error: listen tcp 127.0.0.1:7700: bind: address already in use`, the hint `run diskette serve --port N with a free port`, and `exit 2`.
5. In the third terminal, run `/tmp/diskette-roll serve --port 0`. Expect `serving Roll at http://localhost:<port>` with a port other than 7700, 7701 and 7702. Stop it with Ctrl+C.
6. In the third terminal, run `/tmp/diskette-roll serve --open`. Expect `serving Roll at http://localhost:7703`, the notice `port 7700 is in use, so the board took port 7703`, and the default browser opening `http://localhost:7703`. Stop it with Ctrl+C.
7. In the third terminal, run `/tmp/diskette-roll serve --help`. Expect the description to say "Without --port it listens on 7700, or on the next free port up to 7719 when 7700 is taken." and the `--port` line to read "the port to listen on, 0 for any free one; without it, 7700 or the next free port up to 7719 (default 7700)".

### Cleanup

1. Stop the boards in the first and second terminals with Ctrl+C.
2. Run `rm -rf /tmp/serve-roll /tmp/diskette-roll`.
