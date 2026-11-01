# Render the CLI's badged output through one shared helper

**Code:** DEV-0031 · **Date:** 2026-11-01 · **Ticket:** [DEV-0031-ticket-render-the-cli-s-badged-output-through-one-shared-helper.md](DEV-0031-ticket-render-the-cli-s-badged-output-through-one-shared-helper.md)

## Summary

Every INFO, WARN and ERROR line the CLI prints goes through one helper on `app`. On a terminal the helper writes a badged block with one spacing rule; anywhere else it writes the plain lines scripts read today, byte for byte. The domain's warnings get the WARN badge on a terminal, and the browser warning of `diskette serve --open` joins the other serve warnings above the Ctrl+C line.

## Decisions

The user approved these on 2026-11-01.

- The helper is three methods on `app`, `info`, `warn` and `fail`, over one pure function that writes a block. Methods, because the spacing rule needs state shared by stdout and stderr, which both reach the same terminal, and `app` already holds both writers. `announce` becomes a method of `app`.
- Spacing on a terminal: a blank line above a block only when it is the command's first badge, and a blank line after every block. A run of badges is then one blank line apart, and the run ends with one blank line before ordinary output or the prompt.
- An INFO block is capitalised and gets no full stop, since it ends with an address. Its URL is no longer bold. WARN and ERROR messages go through `sentence()`, as today.
- The helper does not wrap long lines; the terminal soft-wraps them.
- `diskette serve --open` opens the browser before it prints the address, and a failure to open it is the last entry of the warnings `announce` prints.

## Design

### The block writer

A new file, `internal/cli/badge.go`, holds the three badge colors (moved from `root.go` and `serve.go`), `sentence()` (moved from `root.go`), and:

```go
type badgeKind int // badgeInfo, badgeWarn, badgeError

func writeBadge(w io.Writer, color, first bool, kind badgeKind, message, hint string)
```

With `color` set it writes, in order: `"\n"` when `first`; `"  <badge> <LABEL> <reset> <text>\n"`; when `hint` is not empty, `"\n  <dim><Hint><reset>\n"` with the hint's first letter capitalised; then `"\n"`. The text is `sentence(message)` for WARN and ERROR, and `message` with its first letter capitalised for INFO. The badge escapes are today's: INFO `\x1b[97;44;1m`, WARN `\x1b[30;43;1m`, ERROR `\x1b[97;41;1m`, each followed by ` INFO `, ` WARN ` or ` ERROR ` and the reset.

Without `color` it writes today's plain lines: INFO prints `message` alone, WARN prints `warning: <message>`, ERROR prints `error: <message>` and then `hint: <hint>` when the hint is not empty.

### The methods

`app` gains a field, `badged bool`, that is true once a block has been written in color. Each method decides color with `terminal()` on its own writer, calls `writeBadge` with `first` set to `!a.badged`, and sets `a.badged` when it wrote in color:

- `a.info(message string)` writes to stdout.
- `a.warn(message string)` writes to stderr.
- `a.fail(message, hint string)` writes to stderr.

A method name does not shadow the `fail` package, so `fail.As` and friends keep working inside `root.go`.

### The call sites

- `report`: the `--json` branch is unchanged; otherwise it calls `a.fail(f.Message, f.Hint)`. The extra `fmt.Fprintln` after the error goes away, since every block ends with a blank line.
- `service`: `s.Warn` calls `a.warn`.
- `fresh`: the refresh warnings loop calls `a.warn` for each warning.
- `announce(name, url string, warnings []string)` becomes a method. It calls `a.info("serving " + name + " at " + url)`, then `a.warn` for each warning, then, on a terminal stdout, prints the Ctrl+C line without its leading `"\n"` (the INFO block already ends with a blank line). Piped stdout gets no Ctrl+C line, as today.
- `serve`: builds the warnings: the open-network warning when the board is open, the edit warning when other devices can write, and `"could not open a browser: " + err.Error()` when `--open` failed. It calls `openBrowser` before `announce`. The inline WARN branch after `announce` goes away.

`yellow` stays in `serve.go`, since the Ctrl+C line is its only use.

### Known edge

A WARN that follows ordinary output partway through a command gets no blank line above it. No call site does that today: domain warnings arrive while an operation runs, before the command prints its result.

## Acceptance Criteria

1. Every `error:`, `hint:`, `warning:` and INFO line the CLI prints is written by `writeBadge`, through `a.info`, `a.warn` or `a.fail`; no other code in `internal/cli` writes those prefixes or the badge escapes.
2. Piped output is unchanged byte for byte: `error: …` and `hint: …` lines, `warning: …` lines, and `serving <name> at <url>` on stdout.
3. On a terminal the domain's warnings (`s.Warn` and the refresh warnings) print as WARN blocks.
4. On a terminal every block follows the spacing rule: a blank line above only the command's first block, a blank line after each block.
5. `diskette serve --open` reports a browser failure among the serve warnings, above the Ctrl+C line on a terminal and last of the `warning:` lines when piped.
6. `go test ./...` passes.

## Verification Plan

### VP-1: The block writer (AC2, AC4)

- **Preconditions:** Go unit tests on `writeBadge` writing to a buffer.
- **Expectations:** a table covers each kind with color on and off, `first` on and off, and a hint present and absent. The plain cases equal today's strings exactly. The color cases equal the exact escape sequences and blank lines above, with INFO capitalised and unpunctuated and WARN and ERROR through `sentence()`.
- **Verified when:** the tests pass.

### VP-2: Every site uses the helper (AC1, AC3)

- **Preconditions:** the changed `internal/cli` package.
- **Expectations:** a search of `internal/cli` outside tests finds `warning: `, `error: `, `hint: `, `INFO`, `WARN`, `ERROR` and the badge escapes only in `badge.go`. `s.Warn` and the `fresh` loop call `a.warn`.
- **Verified when:** the search shows no other hit and the diff shows the calls.

### VP-3: The serve warnings (AC2, AC5)

- **Preconditions:** the existing serve tests, with `openBrowser` replaced by a stub that fails.
- **Expectations:** stderr holds the `warning:` lines for the open board, the edit warning and the browser failure, in that order; stdout starts with `serving Shop at http://`.
- **Verified when:** the serve tests pass, including an assertion on the order.

### VP-4: The whole suite and a real terminal (AC4, AC6)

- **Preconditions:** a built binary; a terminal.
- **Expectations:** `go test ./...` passes. On a terminal, `diskette move DEV-9999 todo` prints the ERROR block with its hint and one blank line before the prompt, and `diskette serve --http --open` with no browser available prints INFO, the WARN blocks one blank line apart, then the Ctrl+C line.
- **Verified when:** the suite reports no failure and the Manual walkthrough in the plan passes.
