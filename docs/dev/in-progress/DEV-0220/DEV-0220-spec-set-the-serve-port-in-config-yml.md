# Set the serve port in config.yml

A project's `.diskette/config.yml` can name the port its board listens on, as `serve.port`. `diskette serve` without `--port` starts from that port and, while it is taken, rolls to the next free one, exactly as it rolls from 7700 today. `--port N` still wins over the key, and listens on N or fails. Without the key, `serve` behaves as it does today.

## Decisions

- **The key is `serve.port`.** A `serve:` section holds the port, as `sequence:` holds `remote`, so later serve settings can join it. Rejected: a top-level `port:`, which does not say what the port is for. Decided at design on 2026-12-07.
- **A configured port rolls.** The key sets the project's default port, so it behaves as 7700 does: while it is taken, `serve` tries the next 19 ports and prints the port it took. `--port N` stays the way to demand one port. Rejected: failing as `--port N` does, which gives a teammate whose port is taken a failed start for a value they never typed. Decided at design on 2026-12-07.
- **The roll stops at 65535.** A configured port near the top of the range tries only the ports up to 65535, so the search never asks for a port that does not exist, which would fail with an "invalid port" error and the `--host` hint.
- **The range is 1 to 65535, checked when config.yml loads.** `Validate` refuses 0 and any value outside the range, as it refuses a bad `sequence.remote`, so every command names the problem. Rejected: 0 as "any free port", which `--port 0` already offers for one run and which gives a board no stable address. A value that is not an integer fails with YAML's decode error, as a key of the wrong type does today.
- **`init` writes no `serve` section.** A new project starts from 7700 until someone adds the key, and the config.yml `init` writes is unchanged.

## User Stories

**US-1. As someone running boards for several projects**, _I want to set `serve.port` in a project's config.yml_, **so that** _its board starts on that port every time, with no flag_. Where: this ticket.

**US-2. As a teammate whose machine has the configured port taken**, _I want `serve` to roll to the next free port and say which one it took_, **so that** _the board still starts_. Where: this ticket.

**US-3. As someone who needs a different port for one run**, _I want `--port N` to win over `serve.port`_, **so that** _the flag still overrides the project's port_. Where: this ticket.

**US-4. As someone editing config.yml by hand**, _I want a port outside 1 to 65535 refused with a message that names the key_, **so that** _I can fix the value at once_. Where: this ticket.

**US-5. As someone reading `serve --help` or the README**, _I want them to say where the port comes from_, **so that** _I know how to set it_. Where: this ticket.

## Acceptance Criteria

- AC-1: Where config.yml sets `serve.port` to P, when `serve` runs without `--port` and P is free, the serve command shall listen on port P. (US-1)
- AC-2: Where config.yml sets `serve.port` to P, while P is taken, when `serve` runs without `--port`, the serve command shall listen on the first free port from P+1 to P+19. (US-2)
- AC-3: When `serve` rolls from a configured port P, the serve command shall print `port P is in use, so the board took port <port>` as an info line on stdout after the address line. (US-2)
- AC-4: If `--port` was not given, more than one port was tried and every port from P to the last port tried is taken, then the serve command shall exit with code 2, the error `listen tcp <host>:P: bind: address already in use` and the hint `run diskette serve --port N with a free port, as P to <last> are in use`. (US-2)
- AC-5: Where `serve.port` is P and P+19 is above 65535, while P is taken, the serve command shall try only the ports from P to 65535. (US-2)
- AC-6: Where config.yml sets `serve.port`, when `serve --port N` runs, the serve command shall listen on N, or fail when N is taken, as it does without the key. (US-3)
- AC-7: While config.yml has no `serve.port`, the serve command shall start from 7700 and roll up to 7719, as it does today. (US-1)
- AC-8: If `serve.port` is below 1 or above 65535, then every command that loads config.yml shall exit with code 2 and the error `config.yml serve.port: must be a port from 1 to 65535`. (US-4)
- AC-9: The `serve --help` text and the `--port` flag description shall say that without `--port` the board starts from `serve.port` in `.diskette/config.yml`, else 7700, and rolls to the next free port up to 19 above it. (US-5)
- AC-10: The README's paragraph on `.diskette/config.yml` shall say that `serve.port` sets the port `diskette serve` starts from. (US-5)
- AC-11: When `diskette init` makes a project, the config.yml it writes shall have no `serve` key. (US-1)
- AC-12: The `--port` line of `serve --help` shall name no default port. (US-5)

## Design

### Config

`internal/config/config.go` gains a `Serve` struct holding `Port *int` (`yaml:"port,omitempty"`), and `Config` gains `Serve Serve` (`yaml:"serve,omitempty"`) after `Sequence`. The pointer tells a missing key (nil) from a written 0, so `Validate` can refuse 0. `Validate` adds, after the `sequence.remote` check:

```
if p := c.Serve.Port; p != nil && (*p < 1 || *p > 65535) {
    return bad("serve.port", "must be a port from 1 to 65535")
}
```

`bad` builds `config.yml serve.port: must be a port from 1 to 65535` with `fail.Validation`, which exits with code 2, as every other config.yml error does. `Init` leaves `Serve` zero, and `omitempty` keeps the section out of the file it writes.

### Serve

`RunE` in `internal/cli/serve.go` picks the first port and the number of tries in this order:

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

The in-use hint and the roll notice name `start` in place of `defaultPort`: the hint reads `run diskette serve --port N with a free port, as <start> to <start+tries-1> are in use` when `tries > 1`, and the notice reads `port <start> is in use, so the board took port <bound>`. A configured 65535 gives one try, so its in-use failure gives the plain `--port N` hint, as `--port` does. `listenFrom`, `addressInUse` and `announce` stay as they are.

The `Long` text's port sentence becomes "Without --port it listens on serve.port from .diskette/config.yml, else 7700, or on the next free port up to 19 above it when that port is taken." The `--port` flag description becomes "the port to listen on, 0 for any free one; without it, serve.port from .diskette/config.yml or 7700, or the next free port up to 19 above it". The flag's default value is 0, so `--help` prints no `(default 7700)` that a project with `serve.port` would contradict; pflag prints no default for an int flag whose default is 0. `RunE` reads the flag only in the range check, which 0 passes, and when `--port` was given.

### README

The paragraph on `.diskette/config.yml` (the one on `sprints: false`) gains a sentence: `serve.port` sets the port `diskette serve` starts from, 7700 without the key, and `--port` overrides it for one run.

### Tests

`internal/config/config_test.go` gains a table test of `Validate` on `serve.port` (0, -1 and 65536 refused with the `config.yml serve.port` error; 1 and 65535 accepted; a missing key leaves `Serve.Port` nil) and checks that `Init` writes no `serve:` line. `internal/cli/serve_test.go` writes `serve.port` into the scratch project's config.yml and holds ports with `holdPorts`: the board listens on a free configured port; it rolls past a taken configured port and the notice names it; the all-taken hint names the configured range; `--port` beats the key; and a configured port whose roll would pass 65535 tries only up to 65535, checked by replacing `listen` to record the ports asked for.

## Verification Plan

### VP-1: The configured port is used (covers AC-1, AC-6, AC-7, AC-11)

- **Preconditions:** a scratch project made with `diskette init`, the binary built from the branch, ports 7741 and 7742 free.
- **Expectations:** with `serve.port: 7741`, `serve` listens on 7741; `serve --port 7742` listens on 7742; with the key removed, `serve` starts from 7700 as today; the fresh config.yml has no `serve` key.
- **Verified when:** the `config_test.go` and `serve_test.go` tests for these cases pass, and in the scratch project `diskette serve` prints `serving <project> at http://localhost:7741`, `diskette serve --port 7742` prints the 7742 address, and `curl -s -o /dev/null -w '%{http_code}' http://localhost:7741/api/v1/meta` prints `200` while the first board runs.

### VP-2: A taken configured port rolls (covers AC-2, AC-3, AC-4, AC-5)

- **Preconditions:** the scratch project with `serve.port: 7741`; another process listens on 127.0.0.1:7741.
- **Expectations:** `serve` takes the first free port above 7741 and prints the notice naming 7741; with 7741 to 7760 all held, it exits 2 with the hint naming 7741 to 7760; a configured port near 65535 asks for no port above 65535.
- **Verified when:** the `serve_test.go` tests for rolling, the all-taken hint and the 65535 cap pass, and in the scratch project the printed lines read `serving <project> at http://localhost:7742` then `port 7741 is in use, so the board took port 7742`.

### VP-3: A bad port is refused (covers AC-8)

- **Preconditions:** the scratch project.
- **Expectations:** `serve.port: 0` and `serve.port: 70000` each make `diskette list` and `diskette serve` fail.
- **Verified when:** the `config_test.go` table test passes, and each command exits with code 2 and prints `error: config.yml serve.port: must be a port from 1 to 65535`.

### VP-4: The help and README say where the port comes from (covers AC-9, AC-10, AC-12)

- **Preconditions:** the binary built from the branch.
- **Expectations:** the help and the README name `serve.port`.
- **Verified when:** `diskette serve --help` shows the `serve.port` sentence in its description and in the `--port` line, the `--port` line has no `(default`, and README's config.yml paragraph names `serve.port`.

## Amendments

- 2026-12-07, review: AC-12 added. The `--port` flag defaulted to 7700, so `serve --help` ended its line with `(default 7700)`, which names the wrong port in a project with `serve.port`; the flag now defaults to 0, and the Design's flag default changed with it.
