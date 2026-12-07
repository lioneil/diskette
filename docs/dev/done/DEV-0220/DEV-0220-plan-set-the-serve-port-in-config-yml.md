# Set the serve port in config.yml

**Goal:** `serve.port` in `.diskette/config.yml` sets the port `diskette serve` starts from when `--port` is not given, rolling to the next free port as 7700 does today.

**Architecture:** `config.Config` gains a `Serve` section with `Port *int`, which `Validate` checks against 1 to 65535. The serve command's `RunE` starts from that port when it is set, caps the roll at 65535, and names the starting port in its notice and hint. The help text and README name the key.

**Tech stack:** Go, cobra, `go.yaml.in/yaml/v3` v3.0.6.

## Global constraints

- Conventional Commits subject only, no trailer of any kind; no ticket code, task number, criterion or spec reference in source, tests or commit messages.
- No em dash or en dash in code comments, strings or docs.
- `gofmt -l .` prints nothing; `go vet ./...` and `go test ./...` pass; `npm --prefix web run lint` (Prettier and CSpell over the repository, the check the pre-push hook runs) passes.
- Serve tests never depend on whether 7700 or any fixed port is free: they hold ports with `holdPorts` or replace `listen`.
- No server is left running when a task or the walkthrough ends.

## Code grounding

- Modify: `internal/config/config.go`: add a `Serve` struct, a `Serve` field on `Config` after `Sequence`, and a `serve.port` check in `Validate` after the `sequence.remote` check.
  - Reuse: the `Sequence` struct and `Sequence Sequence yaml:"sequence,omitempty"` field are the shape to mirror; `bad(field, message)` inside `Validate` builds the error, as the `sequence.remote` check does. Proven with v3.0.6: a zero `Serve` with `omitempty` encodes to nothing, a missing key or an empty `serve:` decodes `Port` as nil, `port: 0` decodes as a non-nil 0, and `port: abc` fails with `cannot unmarshal !!str` into int.
  - Shared defaults: `Init` builds `Config` with named fields, so the new zero `Serve` changes nothing it writes; `encode` in `config.go` omits the empty section.
  - Tests: extends `internal/config/config_test.go`; core (the config decides where the board runs and what every command refuses).
  - Layers: the config package only. `domain.Service.Config()` in `internal/domain/service.go` already hands the loaded config to the CLI.
- Modify: `internal/cli/serve.go`: in the serve command's `RunE`, the `start, tries := defaultPort, portTries` line and the two places that print `defaultPort` (the range hint and the roll notice); the `Long` text and the `--port` flag description.
  - Reuse: `listenFrom`, `addressInUse` and `announce` in `serve.go` stay as they are; `s.Config()` inside `a.with` gives the loaded config.
  - Shared defaults: `defaultPort` stays the flag's default value and the fallback start; its other readers are the tests in `serve_test.go` (`holdPorts`, `TestServeRollsPastATakenDefaultPort`, `TestServeOpenUsesTheRolledPort`), which keep working because a project with no `serve.port` starts from `defaultPort`.
  - Tests: extends `internal/cli/serve_test.go`; core.
  - Layers: CLI only. `internal/httpserver`, `/api/v1` and `/mcp` run on whatever listener `RunE` passes to `http.Server.Serve`, and the web board reads its own origin, so none changes. No MCP tool or API route writes config.yml's `serve` key, as the ticket's Out of Scope says.
- Modify: `README.md`: the paragraph on `.diskette/config.yml` (the one that starts "A project's shared settings are in `.diskette/config.yml`") gains one sentence.
  - Layers: docs only.
- Test: `internal/config/config_test.go`: the range check and the missing key.
- Test: `internal/cli/serve_test.go`: the configured port, its roll, the all-taken hint, `--port` over the key, and the 65535 cap.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-7, AC-11 | VP-1 | Task 1 (`TestLoadWithoutServe`), Task 2 (`TestServeListensOnTheConfiguredPort`), `internal/cli/serve_test.go` existing roll tests |
| US-2 | AC-2, AC-3, AC-4, AC-5 | VP-2 | Task 2 (`TestServeRollsPastATakenConfiguredPort`, `TestServeFailsWhenEveryPortFromTheConfiguredOneIsTaken`, `TestServeStopsRollingAtTheLastPort`) |
| US-3 | AC-6 | VP-1 | Task 2 (`TestServePortFlagBeatsTheConfiguredPort`) |
| US-4 | AC-8 | VP-3 | Task 1 (`TestValidateServePort`), User Testing Guide step 9 |
| US-5 | AC-9, AC-10, AC-12 | VP-4 | Task 2 Step 5, `TestServeHelpNamesNoDefaultPort`, User Testing Guide step 11 |

## Phase 1: Serve from the configured port

One slice: the key, its check, the serve command's use of it and the docs, testable with `go test ./internal/config/ ./internal/cli/` and a scratch project.

### Task 1: The `serve.port` key

**Kind:** core (every command loads and validates config.yml)
**Breaking cases:** `serve:\n  port: 0\n` must be refused, though 0 is the int zero value (targets a plain `int` field that reads 0 as a missing key); `serve:\n  port: 65535\n` must load (targets an off-by-one upper bound)

**Files:**

- Modify: `internal/config/config.go`
- Test: `internal/config/config_test.go`

**Interfaces:**

- Consumes: `bad := func(field, message string) error` inside `func (c *Config) Validate() error`, which returns `fail.New(fail.Validation, fmt.Sprintf("config.yml %s: %s", field, message), "")`; `writeProject(t, config, team string) string` and `minimalConfig` in `config_test.go`.
- Produces:

  ```
  // Serve holds how diskette serve runs.
  type Serve struct {
      // Port is where serve starts listening without --port, nil for the default.
      Port *int `yaml:"port,omitempty"`
  }

  type Config struct {
      ...
      Sequence   Sequence `yaml:"sequence,omitempty"`
      Serve      Serve    `yaml:"serve,omitempty"`
      ...
  }
  ```

- [x] **Step 1: Write the failing tests.** In `config_test.go`, next to `TestValidateSequenceRemote`:
  - `TestValidateServePort`: for each of `1`, `7741` and `65535`, `Load(writeProject(t, minimalConfig+"serve:\n  port: "+v+"\n", ""))` returns no error and `*cfg.Serve.Port` equals the number; for each of `0`, `-1`, `65536` and `70000`, `Load` returns an error whose `fail.As(err)` has `Kind == fail.Validation` and `Message == "config.yml serve.port: must be a port from 1 to 65535"`.
  - `TestLoadWithoutServe`, mirroring `TestLoadWithoutSequence`: `Load(writeProject(t, minimalConfig, ""))` gives `cfg.Serve.Port == nil`, and `encode(cfg)` holds no `serve` text.
  Until the field exists the file does not compile, so add the `Serve` struct and field first with no `Validate` check; then the refused values load without error and the test fails on them.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/config/ -run 'TestValidateServePort|TestLoadWithoutServe' -v` → `TestValidateServePort` fails on `0`, `-1`, `65536` and `70000` (no error returned); `TestLoadWithoutServe` passes.
- [x] **Step 3: Implement.** In `Validate`, after the `sequence.remote` check:

  ```
  if p := c.Serve.Port; p != nil && (*p < 1 || *p > 65535) {
      return bad("serve.port", "must be a port from 1 to 65535")
  }
  ```

- [x] **Step 4: Run them, watch them pass.** `go test ./internal/config/ -v -run 'Serve|Sequence|TestInitWritesTheProject'` → PASS; then `go test ./internal/config/` → PASS.
- [x] **Step 5: Commit.** `feat(config): add serve.port to config.yml`

### Task 2: Serve starts from the configured port

**Kind:** core (it decides the port the board runs on)
**Breaking cases:** the configured port and the one after it both held, so the board must take the port two above (targets a start that ignores the config and still finds some free port); `serve.port: 65534` with every port in use must ask for 65534 and 65535 only and name `65534 to 65535` in the hint (targets an uncapped roll that asks for 65536 and fails with the `--host` hint)

**Files:**

- Modify: `internal/cli/serve.go`
- Modify: `README.md`
- Test: `internal/cli/serve_test.go`

**Interfaces:**

- Consumes: `Serve.Port *int` on `config.Config`, nil when the key is missing; `s.Config() *config.Config` on `*domain.Service`; `listenFrom(host string, port, tries int) (net.Listener, error)`; the package variables `defaultPort = 7700`, `portTries = 20` and `listen = net.Listen`; the test helpers `run(t, args...) (code int, stdout, stderr string)` in `errors_test.go`, `holdPorts(t, count, tries, free int) int` and `stopServeAtOnce(t)` in `serve_test.go`.
- Produces: no new function. `RunE` picks its start and tries in this order:

  ```
  start, tries := defaultPort, portTries
  if p := s.Config().Serve.Port; p != nil {
      start = *p
  }
  tries = min(tries, 65536-start)
  if c.Flags().Changed("port") {
      start, tries = port, 1
  }
  ```

  The range hint becomes `fmt.Sprintf("run diskette serve --port N with a free port, as %d to %d are in use", start, start+tries-1)`, still only when `tries > 1`, and the notice becomes `fmt.Sprintf("port %d is in use, so the board took port %d", start, bound.Port)`.

- [x] **Step 1: Write the failing tests.** In `serve_test.go`, add a helper `setServePort(t, port int)` that appends `"serve:\n  port: <port>\n"` to `.diskette/config.yml` in the current folder. Each test makes a project with `run(t, "init", "--key", "ABC", "--name", "Shop")` in `t.Chdir(t.TempDir())`. `holdPorts` sets `defaultPort` to the run it holds, so each test then sets `defaultPort` (and `portTries` where named) so that a serve ignoring the key, or ignoring the flag, gives a different result; restore them in `t.Cleanup`. Every test except the roll test calls `stopServeAtOnce(t)`, so a serve that binds returns at once.
  - `TestServeListensOnTheConfiguredPort`: `port := holdPorts(t, 1, 1, 2)`, which leaves `defaultPort` at `port` (held) and `portTries` at 1, so a serve that ignored the key would fail; set `serve.port` to `port+1`; `run(t, "serve")` exits 0 and stdout's first line is `serving Shop at http://localhost:<port+1>`.
  - `TestServeRollsPastATakenConfiguredPort`, mirroring `TestServeRollsPastATakenDefaultPort`: `port := holdPorts(t, 2, 5, 1)`, set `serve.port` to `port` and `defaultPort` to `port+1` (held too); the first line is `serving Shop at http://localhost:<p>` with `p` from `port+2` to `port+4`, and the second line is `port <port> is in use, so the board took port <p>`.
  - `TestServeFailsWhenEveryPortFromTheConfiguredOneIsTaken`: `port := holdPorts(t, 3, 3, 0)`, set `serve.port` to `port` and `defaultPort` to `port+2`; `run(t, "serve")` exits 2 and stderr holds `hint: run diskette serve --port N with a free port, as <port> to <port+2> are in use`.
  - `TestServePortFlagBeatsTheConfiguredPort`: `port := holdPorts(t, 1, 5, 2)`, set `serve.port` to `port+1` (free); `run(t, "serve", "--port", "<port+2>")` exits 0 and the first line names `<port+2>`; and `run(t, "serve", "--port", "<port>")` (held) exits 2 with `hint: run diskette serve --port N with a free port` and no `are in use` text.
  - `TestServeStopsRollingAtTheLastPort`: set `serve.port` to `65534`; replace `listen` (restore in `t.Cleanup`) with a function that records each address and returns `&net.OpError{Op: "listen", Net: "tcp", Err: os.NewSyscallError("bind", syscall.EADDRINUSE)}`; `run(t, "serve")` exits 2, the recorded addresses are exactly `127.0.0.1:65534` and `127.0.0.1:65535`, and stderr holds `as 65534 to 65535 are in use`.
- [x] **Step 2: Run them, watch them fail.** `go test ./internal/cli/ -run 'Configured|PortFlagBeats|StopsRolling' -v` → each fails on its address, notice or hint assertion, since `RunE` still starts from `defaultPort`; `TestServeStopsRollingAtTheLastPort` fails on the recorded addresses.
- [x] **Step 3: Implement.** In `RunE` of `serveCmd` in `internal/cli/serve.go`, replace the `start, tries := defaultPort, portTries` block with the order shown under Interfaces, and change the range hint and the notice to print `start` where they print `defaultPort`. The out-of-range check on `--port` and the `usableHost` check stay before it, unchanged.
- [x] **Step 4: Run them, watch them pass.** `go test ./internal/cli/ -run 'Serve|ListenFrom|AddressInUse' -v` → PASS, the existing roll tests included.
- [x] **Step 5: Help and README.** In `serve.go`, change the `Long` sentence "Without --port it listens on 7700, or on the next free port up to 7719 when 7700 is taken." to "Without --port it listens on serve.port from .diskette/config.yml, else 7700, or on the next free port up to 19 above it when that port is taken." Change the `--port` flag description to `the port to listen on, 0 for any free one; without it, serve.port from .diskette/config.yml or 7700, or the next free port up to 19 above it`. In `README.md`, append to the paragraph that starts "A project's shared settings are in `.diskette/config.yml`" the sentence: "`serve.port` sets the port `diskette serve` starts from, 7700 without the key, and `--port` overrides it for one run."
- [x] **Step 6: Run the whole suite.** `gofmt -l .` prints nothing; `go vet ./...` and `go test ./...` pass; `npm --prefix web run lint` passes.
- [x] **Step 7: Commit.** `feat(cli): start serve from serve.port in config.yml`

### Testing

- [x] **Unit** · `internal/config/config_test.go`: `TestValidateServePort` (1, 7741 and 65535 load; 0, -1, 65536 and 70000 refused with `config.yml serve.port: must be a port from 1 to 65535`), `TestLoadWithoutServe` (nil port, no `serve` key written).
- [x] **Feature** · `internal/cli/serve_test.go`: `TestServeListensOnTheConfiguredPort`, `TestServeRollsPastATakenConfiguredPort`, `TestServeFailsWhenEveryPortFromTheConfiguredOneIsTaken`, `TestServePortFlagBeatsTheConfiguredPort`, `TestServeStopsRollingAtTheLastPort`, and the existing `TestServeRollsPastATakenDefaultPort` and `TestServeFailsWhenEveryPortIsTaken` for a project with no key.
- [x] **Verification** · Spec VP-1, VP-2, VP-3 and VP-4: tick only after each Verified when holds (use the `verification` skill).
  - Ran 2026-12-07 on 028741df: `go test -count=1 ./...` all ok, `gofmt -l .` empty, `go vet ./...` clean, `npm --prefix web run lint` exit 0; Manual driven in a scratch project.
  - AC-1: pass (VP-1), AC-2: pass (VP-2), AC-3: pass (VP-2), AC-4: pass (VP-2), AC-5: pass (VP-2, `TestServeStopsRollingAtTheLastPort`), AC-6: pass (VP-1), AC-7: pass (VP-1), AC-8: pass (VP-3), AC-9: pass (VP-4), AC-10: pass (VP-4), AC-11: pass (VP-1, `TestInitWritesTheProject`), AC-12: pass (VP-4, `TestServeHelpNamesNoDefaultPort` and the built help on ec37ad85, after review)

##### Manual *(covers VP-1, VP-2, VP-3, VP-4)*

1. Build the branch's binary:

   ```
   go build -o /tmp/diskette-port ./cmd/diskette
   ```

2. Make a scratch project and give it a port:

   ```
   rm -rf /tmp/serve-port
   mkdir /tmp/serve-port
   cd /tmp/serve-port
   /tmp/diskette-port init --key PT --name Ports
   grep -c serve .diskette/config.yml
   printf 'serve:\n  port: 7741\n' >> .diskette/config.yml
   ```

3. Expect `grep` to print `0` before the key is added: `init` writes no `serve` key.
4. Run the board for three seconds:

   ```
   timeout 3 /tmp/diskette-port serve
   ```

5. Expect `serving Ports at http://localhost:7741`.
6. Hold 7741 and run the board inside one foreground command, so the holder ends with it:

   ```
   python3 -c 'import socket, subprocess
   s = socket.socket()
   s.bind(("127.0.0.1", 7741))
   s.listen()
   subprocess.run(["timeout", "3", "/tmp/diskette-port", "serve"])'
   ```

7. Expect `serving Ports at http://localhost:7742`, then `port 7741 is in use, so the board took port 7742`.
8. Run with the flag on the held port, in the same kind of foreground command:

   ```
   python3 -c 'import socket, subprocess
   s = socket.socket()
   s.bind(("127.0.0.1", 7741))
   s.listen()
   print(subprocess.run(["timeout", "3", "/tmp/diskette-port", "serve", "--port", "7741"]).returncode)'
   ```

9. Expect the hint `run diskette serve --port N with a free port` and `2`.
10. Set the port to 0, then to 70000, and run a command each time:

    ```
    sed -i 's/port: 7741/port: 0/' .diskette/config.yml
    /tmp/diskette-port list; echo $?
    sed -i 's/port: 0/port: 70000/' .diskette/config.yml
    /tmp/diskette-port serve; echo $?
    ```

11. Expect `error: config.yml serve.port: must be a port from 1 to 65535` and `2`, both times.
12. Read the help:

    ```
    /tmp/diskette-port serve --help
    ```

13. Expect the `serve.port` sentence in the description and in the `--port` line, and no `(default` at the end of the `--port` line.
14. Cleanup:

    ```
    cd /
    rm -rf /tmp/serve-port /tmp/diskette-port
    ss -ltn 'sport = :7741'
    ```

## User Testing Guide

*Rehearsed 2026-12-07: driven once, 1 step corrected and re-driven.*
*Needs you: Setup step 1 (your own terminal), the browser check in Walkthrough step 4, a second terminal for steps 5 to 8, and the Ctrl+C stops in steps 6 and 8.*

### Setup

1. Open a terminal in the repository on the branch `feature/DEV-0220-serve-port-in-config`.
2. Already run for you: the branch's binary is built and the scratch project made. To start again from a clean slate, run:

   ```
   go build -o /tmp/diskette-port ./cmd/diskette
   rm -rf /tmp/serve-port
   mkdir /tmp/serve-port
   cd /tmp/serve-port
   /tmp/diskette-port init --key PT --name Ports
   ```

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4)*

1. Check that a new project has no port key:

   ```
   cat .diskette/config.yml
   ```

2. Expect no `serve:` section. Add one with port 7743:

   ```
   printf 'serve:\n  port: 7743\n' >> .diskette/config.yml
   ```

3. Start the board:

   ```
   /tmp/diskette-port serve
   ```

4. Expect `serving Ports at http://localhost:7743`. Open http://localhost:7743 in a browser and expect the Ports board. Leave the server running.
5. In a second terminal, start the same project again, in the same folder:

   ```
   cd /tmp/serve-port
   /tmp/diskette-port serve
   ```

6. Expect `serving Ports at http://localhost:7744`, then `port 7743 is in use, so the board took port 7744`. Stop this one with Ctrl+C.
7. In the second terminal, ask for the taken port with the flag:

   ```
   /tmp/diskette-port serve --port 7743
   ```

8. Expect `error: listen tcp 127.0.0.1:7743: bind: address already in use` and `hint: run diskette serve --port N with a free port`. Stop the first board with Ctrl+C.
9. Set a port outside the range and list the tickets:

   ```
   sed -i 's/port: 7743/port: 0/' .diskette/config.yml
   /tmp/diskette-port list
   ```

10. Expect `error: config.yml serve.port: must be a port from 1 to 65535`.
11. Read the help:

    ```
    /tmp/diskette-port serve --help
    ```

12. Expect the description and the `--port` line to name `serve.port from .diskette/config.yml`, and no `(default 7700)` at the end of the `--port` line.

### Cleanup

1. Remove the scratch project and the binary:

   ```
   cd /
   rm -rf /tmp/serve-port /tmp/diskette-port
   ```
