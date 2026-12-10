# Draw the logo on diskette init and serve

`diskette init` and `diskette serve` draw the Diskette logo in the terminal before their first line: the word "diskette" in FIGlet's standard font, colored from the logo's palette. The logo shows only on a terminal with color and room for it, so pipes, scripts, `NO_COLOR` and `--json` read the same output as before.

## Decisions

- **The word in FIGlet's standard font, 5 rows tall and 34 columns wide, with no floppy.** The user first picked block letters with a floppy on 2026-12-10, then found them rough in review, because a terminal's line spacing breaks each block stroke into stripes, and chose the `standard` font from a terminal preview of FIGlet fonts. The word is rendered once with FIGlet and pasted into `internal/cli/logo.go`, so there is no runtime dependency, and it is ASCII only. Half-block pixels from `docs/assets/img/logo.png` were rejected as larger and noisier in a terminal.
- **One color per row, taken from the logo's six colors.** The six colors, top to bottom, are `4c994f`, `f9c327`, `e07b29`, `c5424d`, `824983` and `705393`, sampled from the logo. Row r takes color index r*(6-1)/(5-1), so the five rows are green, yellow, orange, red and violet: the first and last colors always open and close the word, and `824983` is left out at five rows.
- **24-bit color when `COLORTERM` is `truecolor` or `24bit`, else the nearest xterm 256 color.** A terminal with fewer colors still gets the colors, at the cost of a slight shift in hue.
- **The existing `terminal` check decides.** `terminal` in `internal/cli/table.go` already honors `NO_COLOR` and a pipe, so the logo adds no flag and no setting. A reported width under 34 hides the logo, and an unknown width (0) shows it.
- **No test.** The logo is decoration, and the project adds no test for it. The existing CLI tests write to buffers, which `terminal` reports as no color, so their output is unchanged.

## User Stories

**US-1. As someone who starts a board from a terminal**, _I want `diskette init` and `diskette serve` to draw the Diskette logo above their output_, **so that** _the tool greets me with its own mark and I know it at a glance_. Where: this ticket.

**US-2. As someone who pipes Diskette's output or reads it in a script**, _I want the logo left out whenever the output is not a color terminal that is wide enough_, **so that** _the text I parse and the screen I read are unchanged_. Where: this ticket.

## Acceptance Criteria

- AC-1: When `diskette init` succeeds on a terminal with color, the CLI shall draw the logo and a blank line above the "initialised" line. (US-1)
- AC-2: When `diskette serve` has opened its listener on a terminal with color, the CLI shall draw the logo and a blank line above the first INFO line, with no second blank line between them. (US-1)
- AC-3: While `COLORTERM` is `truecolor` or `24bit`, the logo shall use 24-bit color codes, and otherwise 256-color codes, with each row ending in the reset code. (US-1)
- AC-4: If the output is a pipe, a file, or a terminal with `NO_COLOR` set, then the CLI shall draw no logo. (US-2)
- AC-5: If `--json` is given, then the CLI shall draw no logo. (US-2)
- AC-6: If the terminal reports a width under 34 columns, then the CLI shall draw no logo, and a width of 0 shall draw it. (US-2)
- AC-7: If `init` or `serve` fails, then the CLI shall draw no logo. (US-2)

## Design

### The logo

`internal/cli/logo.go` holds the five rows of the word, the six colors and `func (a *app) logo()`. The method returns at once when `a.json` is set, or when `terminal(a.stdout)` reports no color or a width between 1 and 33. Otherwise it writes the five rows, each colored by its row's color and ended with the reset code, then one blank line, and sets `a.badged` so the first badged block adds no blank line of its own.

### The call sites

`initCmd` in `internal/cli/init.go` calls `a.logo()` after the `--json` branch and before the "initialised" line. `announce` in `internal/cli/serve.go` calls it first, before the first `a.info`. Nothing changes in the server, the API, MCP or the web board.

### Errors and tests

Both call sites run after the command has succeeded, so a failure draws no logo. The logo adds no test; the existing `go test ./internal/cli/` run proves the buffer-backed output is unchanged.

## Verification Plan

### VP-1: The logo on a color terminal (covers AC-1, AC-2, AC-3)

- **Preconditions:** a terminal at least 34 columns wide with color, a built `diskette` binary and an empty scratch folder.
- **Expectations:** `init` and `serve` each draw the logo above their first line, and `COLORTERM=truecolor` and `COLORTERM=` unset give the two color modes.
- **Verified when:** the five colored rows and a blank line appear above "initialised" and above the INFO line, with one blank line between the logo and the INFO line.

### VP-2: No logo off a color terminal (covers AC-4, AC-5, AC-6, AC-7)

- **Preconditions:** the same binary and scratch folder.
- **Expectations:** `NO_COLOR=1`, a pipe, `--json`, a terminal under 34 columns, and a failing command each print their usual output without the logo.
- **Verified when:** each case's output equals the output before this change.

## Amendments

- 2026-12-10, review: AC-6 changed from "If the terminal reports a width under 48 columns, then the CLI shall draw no logo, and a width of 0 shall draw it." to "If the terminal reports a width under 34 columns, then the CLI shall draw no logo, and a width of 0 shall draw it." The user found the block letters rough in review and picked FIGlet's standard font, text only, which is 34 columns wide.
