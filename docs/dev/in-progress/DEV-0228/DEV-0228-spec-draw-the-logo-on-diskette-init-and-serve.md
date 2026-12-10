# Draw the logo on diskette init and serve

`diskette init` and `diskette serve` draw the Diskette logo in the terminal before their first line: a small floppy and the word "diskette" in block letters, striped in the logo's six colors. The logo shows only on a terminal with color and room for it, so pipes, scripts, `NO_COLOR` and `--json` read the same output as before.

## Decisions

- **Block letters with a floppy, 6 rows tall and 48 columns wide.** The user picked candidate (b) from a terminal preview on 2026-12-10, asking for simple ASCII lettering with the rainbow colors. Half-block pixels from `docs/assets/img/logo.png` were rejected as larger and noisier in a terminal.
- **One stripe color per row.** Green, yellow, orange, red, purple and blue from top to bottom, sampled from the logo. The PNG's lighter green band is dropped to keep six stripes for six rows.
- **24-bit color when `COLORTERM` is `truecolor` or `24bit`, else the nearest xterm 256 color.** A terminal with fewer colors still gets stripes, at the cost of a slight shift in hue.
- **The existing `terminal` check decides.** `terminal` in `internal/cli/table.go` already honors `NO_COLOR` and a pipe, so the logo adds no flag and no setting. A reported width under 48 hides the logo, and an unknown width (0) shows it.
- **No test.** The logo is decoration, and the project adds no test for it. The existing CLI tests write to buffers, which `terminal` reports as no color, so their output is unchanged.
- **Ambiguous width is a known limit.** The box and block characters are East Asian Ambiguous width, so a terminal that draws them double width shows the logo at about 90 columns. There is no fix.

## User Stories

**US-1. As someone who starts a board from a terminal**, _I want `diskette init` and `diskette serve` to draw the Diskette logo above their output_, **so that** _the tool greets me with its own mark and I know it at a glance_. Where: this ticket.

**US-2. As someone who pipes Diskette's output or reads it in a script**, _I want the logo left out whenever the output is not a color terminal that is wide enough_, **so that** _the text I parse and the screen I read are unchanged_. Where: this ticket.

## Acceptance Criteria

- AC-1: When `diskette init` succeeds on a terminal with color, the CLI shall draw the logo and a blank line above the "initialised" line. (US-1)
- AC-2: When `diskette serve` has opened its listener on a terminal with color, the CLI shall draw the logo and a blank line above the first INFO line, with no second blank line between them. (US-1)
- AC-3: While `COLORTERM` is `truecolor` or `24bit`, the logo shall use 24-bit color codes, and otherwise 256-color codes, with each row ending in the reset code. (US-1)
- AC-4: If the output is a pipe, a file, or a terminal with `NO_COLOR` set, then the CLI shall draw no logo. (US-2)
- AC-5: If `--json` is given, then the CLI shall draw no logo. (US-2)
- AC-6: If the terminal reports a width under 48 columns, then the CLI shall draw no logo, and a width of 0 shall draw it. (US-2)
- AC-7: If `init` or `serve` fails, then the CLI shall draw no logo. (US-2)

## Design

### The logo

`internal/cli/logo.go` holds the rows, the six stripe colors and `func (a *app) logo()`. The method returns at once when `a.json` is set, or when `terminal(a.stdout)` reports no color or a width between 1 and 47. Otherwise it writes the six rows, each colored by its stripe and ended with the reset code, then one blank line, and sets `a.badged` so the first badged block adds no blank line of its own.

### The call sites

`initCmd` in `internal/cli/init.go` calls `a.logo()` after the `--json` branch and before the "initialised" line. `announce` in `internal/cli/serve.go` calls it first, before the first `a.info`. Nothing changes in the server, the API, MCP or the web board.

### Errors and tests

Both call sites run after the command has succeeded, so a failure draws no logo. The logo adds no test; the existing `go test ./internal/cli/` run proves the buffer-backed output is unchanged.

## Verification Plan

### VP-1: The logo on a color terminal (covers AC-1, AC-2, AC-3)

- **Preconditions:** a terminal at least 48 columns wide with color, a built `diskette` binary and an empty scratch folder.
- **Expectations:** `init` and `serve` each draw the logo above their first line, and `COLORTERM=truecolor` and `COLORTERM=` unset give the two color modes.
- **Verified when:** the six striped rows and a blank line appear above "initialised" and above the INFO line, with one blank line between the logo and the INFO line.

### VP-2: No logo off a color terminal (covers AC-4, AC-5, AC-6, AC-7)

- **Preconditions:** the same binary and scratch folder.
- **Expectations:** `NO_COLOR=1`, a pipe, `--json`, a terminal under 48 columns, and a failing command each print their usual output without the logo.
- **Verified when:** each case's output equals the output before this change.

## Amendments

None yet.
