# Roll serve to the next free port when its port is taken

When `diskette serve` runs without `--port` and port 7700 is taken, it tries 7701, 7702 and on, up to 7719, listens on the first free one, prints the address it took and a line saying 7700 was in use. A second board for another project starts with no flag, and an agent or script can start a board without picking a port. An explicit `--port N` keeps today's behaviour: it listens on that port or fails.

## Decisions

- **Only the default port rolls.** With `--port N` given, `serve` listens on N or fails with today's "address already in use" error and hint, as the user asked for that port. Rolling a port the user named would leave a board on a port they did not ask for, and a script that passes `--port` expects that exact port. Rejected: rolling every port, which hides a typo or a clash the user should see. `--port 7700` given explicitly does not roll either. Decided at design, as the ticket's Out of Scope asked, on 2026-11-15.
- **Twenty tries, 7700 to 7719.** The ticket sets the bound. Only an "address already in use" error moves to the next port; any other error ends the search at once.
- **The notice is its own line after the address.** The first line on stdout stays `serving <project> at <url>`, which a test and a script read for the URL. When the port rolled, a second info line on stdout reads `port 7700 is in use, so the board took port 7701`. Rejected: appending the note to the address line, which breaks reading the URL from the text after " at ".
- **When all twenty are taken.** `serve` fails with the error from the 7700 attempt (`listen tcp 127.0.0.1:7700: bind: address already in use`) and the hint `run diskette serve --port N with a free port, as 7700 to 7719 are in use`.

## User Stories

**US-1. As someone with a board already running**, _I want `diskette serve` in another project to start on the next free port_, **so that** _I do not have to find a free port and rerun it with `--port`_. Where: this ticket.

**US-2. As someone who names a port with `--port`**, _I want `serve` to use that port or fail as it does today_, **so that** _a script or a bookmark that expects the port is never pointed at a different board_. Where: this ticket.

## Acceptance Criteria

- AC-1: While port 7700 is taken, when `serve` runs without `--port`, the serve command shall listen on the first free port from 7701 to 7719. (US-1)
- AC-2: When `serve` rolls to a port, the serve command shall print `serving <project> at http://localhost:<port>` with the port it took as its first line on stdout. (US-1)
- AC-3: When `serve` rolls to a port, the serve command shall print `port 7700 is in use, so the board took port <port>` as an info line on stdout after the address line. (US-1)
- AC-4: If ports 7700 to 7719 are all taken and `--port` was not given, then the serve command shall exit with code 2, the error `listen tcp <host>:7700: bind: address already in use` and the hint `run diskette serve --port N with a free port, as 7700 to 7719 are in use`. (US-1)
- AC-5: If listening fails for a reason other than the port being in use, then the serve command shall fail at once with today's error and hint, trying no other port. (US-1)
- AC-6: When `serve --port N` names a port that is taken, the serve command shall exit with code 2 and today's hint `run diskette serve --port N with a free port`, trying no other port. (US-2)
- AC-7: When `serve --port 0` runs, the serve command shall listen on a free port the system picks, as it does today. (US-2)
- AC-8: When `serve --open` rolls to a port, the serve command shall open the browser at the URL with the port it took. (US-1)
- AC-9: The `serve --help` text and the `--port` flag description shall say that the default port 7700 moves to the next free port, up to 7719, when it is taken. (US-1)

## Design

### Listening: `internal/cli/serve.go`

A new function in `serve.go` does the listening:

    // listenFrom listens on host:port, and while the port is in use and tries is above 1, on the ports after it, up
    // to tries ports in all. It returns the listener and the first error when every port was in use.
    func listenFrom(host string, port, tries int) (net.Listener, error)

`RunE` calls `listenFrom(host, port, 1)` when the `--port` flag was given (`c.Flags().Changed("port")`), and `listenFrom(host, defaultPort, portTries)` otherwise, where `defaultPort = 7700` and `portTries = 20` are package variables a test replaces. The flag's default value stays `7700` and reads `defaultPort`. A helper `addressInUse(err error) bool` decides whether to try the next port, and `RunE` uses it for the in-use hint too. It matches `syscall.EADDRINUSE` and Winsock's `WSAEADDRINUSE` (`syscall.Errno(10048)`), since Go's `syscall.EADDRINUSE` on Windows is a value of Go's own that a socket error never equals. Tests replace the package variable `listen` (`net.Listen` by default) to see how many ports `listenFrom` tries. The out-of-range check on `--port` and the `usableHost` check stay before listening, unchanged.

After listening, `RunE` compares the bound port with the default: when it rolled, `announce` receives the notice and prints it as an info line (`a.info`) right after the address line, before the warnings. The `--open` call already builds its URL from the bound port, so AC-8 needs no change beyond a test.

Errors: an `EADDRINUSE` error from a rolled search becomes `fail.New(fail.Validation, err.Error(), "run diskette serve --port N with a free port, as 7700 to 7719 are in use")`, where `err` is the 7700 attempt's error and the range is built from `defaultPort` and `portTries`. With `--port`, the error and hint are today's. Any other error keeps today's `fail.New(fail.Validation, err.Error(), "run diskette serve --host with an address this machine has")`.

Tests extend `internal/cli/serve_test.go`. They set `defaultPort` to a port the test holds and `portTries` to a small count, so a board the user runs on 7700 does not change the result.

### Help text

The `Long` text gains a sentence: "Without --port it listens on 7700, or on the next free port up to 7719 when 7700 is taken." The `--port` flag's description becomes "the port to listen on, 0 for any free one; without it, 7700 or the next free port up to 7719". README has no `serve` port text to change.

### Feature checklist

The ticket's checklist holds: CLI only, the startup notice, and the help text. Nothing changes in the web board, the API or the MCP tools, which follow the server to whichever port it took.

## Verification Plan

### VP-1: Rolling past a taken default (covers AC-1, AC-2, AC-3, AC-8)

- **Preconditions:** a scratch project made with `diskette init`; another process listens on 127.0.0.1:7700.
- **Expectations:** `diskette serve` with no `--port` starts on 7701, prints the address line with 7701 first and the notice second, and answers `/api/v1/meta` on 7701. With `--open`, the browser opener receives the 7701 URL.
- **Verified when:** the printed lines read `serving <project> at http://localhost:7701` then `port 7700 is in use, so the board took port 7701`, and `curl -s -o /dev/null -w '%{http_code}' http://localhost:7701/api/v1/meta` prints `200`; the `--open` test in `serve_test.go` passes.

### VP-2: Every port taken, and other errors (covers AC-4, AC-5)

- **Preconditions:** a scratch project; in the unit test, `defaultPort` and `portTries` set over a range the test holds in full.
- **Expectations:** with every port in the range taken, `serve` exits 2 with the 7700-style error and the range hint; a listen error other than "in use" fails at once without trying another port.
- **Verified when:** the `serve_test.go` tests for both cases pass, and in the scratch project, holding 7700 to 7719, `diskette serve` exits with code 2 and prints the hint naming 7700 to 7719.

### VP-3: An explicit port does not roll (covers AC-6, AC-7)

- **Preconditions:** a scratch project; another process listens on 127.0.0.1:7700.
- **Expectations:** `diskette serve --port 7700` fails as today, and `diskette serve --port 0` takes a free port.
- **Verified when:** `diskette serve --port 7700` exits with code 2 and the hint `run diskette serve --port N with a free port`, and `diskette serve --port 0` prints an address with a port other than 7700 that answers `/api/v1/meta`.

### VP-4: Help text (covers AC-9)

- **Preconditions:** the branch's binary.
- **Expectations:** the help names the rolling.
- **Verified when:** `diskette serve --help` shows the sentence about 7700 and 7719 in its description and in the `--port` flag line.

## Amendments

- 2026-11-15, review: Design changed from "The check `errors.Is(err, syscall.EADDRINUSE)` that `RunE` uses today decides whether to try the next port" to the `addressInUse` helper that also matches Winsock's `WSAEADDRINUSE`. On Windows the old check never matched, so `serve` would never roll there and showed the `--host` hint for a taken port.
