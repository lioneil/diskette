# Draw the logo on diskette init and serve

**Goal:** `diskette init` and `diskette serve` draw a striped block-letter logo above their output on a wide color terminal.

**Architecture:** One new file, `internal/cli/logo.go`, holds the drawing, the colors and `func (a *app) logo()`. `initCmd` and `announce` call it. It mirrors `writeBadge` and `info` in `internal/cli/badge.go` in its use of `terminal` and `a.badged`.

**Tech stack:** Go, the `terminal` helper in `internal/cli/table.go`, ANSI escape codes.

## Global constraints

- The logo draws only when `terminal(a.stdout)` reports color, never with `--json`, and never when the reported width is under 48 and not 0.
- No test is added; the CLI tests write to buffers, which `terminal` reports as no color.
- No change to the server, the API, MCP or the web board.

## Code grounding

- Create: `internal/cli/logo.go`: the rows, the stripe colors and `func (a *app) logo()`.
  - Reuse: `terminal` in `internal/cli/table.go` gives color and width and already honors `NO_COLOR` and a pipe; `reset` in `internal/cli/table.go` is the reset code; `a.badged` in `internal/cli/root.go` suppresses the blank line above the next badged block, as `badge` in `internal/cli/badge.go` sets it. No existing unit draws art, so the file is new.
  - Events and docs: a doc comment on `logo`, `logoWidth` and the 256-color helper.
  - Shared defaults: none change.
  - Tests: none, per Testing effort: the logo is decoration, not logic critical to the business.
  - Layers: the CLI only. The server, API, MCP and web board are untouched; none greets the user.
- Modify: `internal/cli/init.go`: `initCmd`'s `RunE` calls `a.logo()` after the `a.json` branch and before the `fmt.Fprintf` that prints "initialised".
  - Layers: the CLI only.
- Modify: `internal/cli/serve.go`: `announce` calls `a.logo()` before its first `a.info`.
  - Layers: the CLI only.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3 | VP-1 | Task 1, User Testing Guide |
| US-2 | AC-4, AC-5, AC-6, AC-7 | VP-2 | Task 1, User Testing Guide |

## Phase 1: The logo

One slice: the drawing and its two call sites. It is tested by running the commands in a terminal.

### Task 1: Draw the logo

**Kind:** peripheral: terminal decoration with no business logic.
**Breaking cases:** a terminal width of 0 (unknown) must still draw the logo; a second block after the logo in `serve` must follow it with exactly one blank line, not two.

**Files:**

- Create: `internal/cli/logo.go`
- Modify: `internal/cli/init.go`
- Modify: `internal/cli/serve.go`

**Interfaces:**

- Consumes: `terminal(w io.Writer) (bool, int)`, the constant `reset`, and the field `a.badged bool`
- Produces: `func (a *app) logo()`

The whole logo as it appears: 48 columns by 6 rows, with the floppy at the left, two blank columns, then the word `diskette` with one blank column between letters. The letters are 5 columns wide except `i` (1) and `t` (3), every letter is 6 rows tall, and the lowercase body is 4 rows. Each row below is exactly 48 columns once its trailing spaces are counted:

```
┌─▄▄──┐      █ █       █            █   █
│ ▀▀  │      █         █            █   █
│▀▀▀▀▀│   ████ █  ████ █  █   ███  ███ ███  ███
│▀▀▀▀▀│  █   █ █ █     ███   █████  █   █  █████
│▀▀▀▀▀│  █   █ █     █ █ █   █      █   █  █
└─────┘   ████ █ ████  █  █   ████   █   █  ████
```

The floppy is 7 columns: row 0 is `┌─▄▄──┐`, row 1 is `│ ▀▀  │`, rows 2 to 4 are `│`, five `▀`, `│`, and row 5 is `└─────┘`. Its outline takes the terminal's own color. On rows 2 to 4 the five `▀` take the foreground of stripe 2i and the background of stripe 2i+1 (rows 2, 3 and 4 use stripe pairs 0 and 1, 2 and 3, 4 and 5), so the label shows all six stripes. The word on row r takes the foreground of stripe r.

The stripes, top to bottom: `4c994f`, `f9c327`, `e07b29`, `c5424d`, `824983`, `705393`.

- [x] **Step 1: Create `internal/cli/logo.go`.** Declare `logoWidth = 48`, the six stripe colors as `[3]int` values, the six rows of the word as strings with the floppy's outline rows, and the label rows built from the stripe pairs. Write `func (a *app) logo()`: return when `a.json`; call `terminal(a.stdout)` and return when it reports no color or a width above 0 and below `logoWidth`; pick 24-bit codes (`\x1b[38;2;R;G;Bm`, `\x1b[48;2;R;G;Bm`) when `COLORTERM` is `truecolor` or `24bit` and 256-color codes (`\x1b[38;5;Nm`, `\x1b[48;5;Nm`) otherwise; write the six rows, each ending in `reset`, then one blank line, and set `a.badged = true`. The 256-color helper picks the nearest of the 6x6x6 cube (levels 0, 95, 135, 175, 215, 255, index 16 + 36r + 6g + b) and the 24 grays (8 + 10i, index 232 + i) by squared distance.
- [x] **Step 2: Call it from `initCmd`.** In `internal/cli/init.go`, add `a.logo()` between the `a.json` branch and the "initialised" `fmt.Fprintf`.
- [x] **Step 3: Call it from `announce`.** In `internal/cli/serve.go`, add `a.logo()` as the first line of `announce`, before `a.info("serving " ...)`.
- [x] **Step 4: Check the build and the CLI tests.** `go build ./...` and `go test ./internal/cli/` both pass, which also shows the buffer-backed output is unchanged.
- [x] **Step 5: Commit.** `feat(cli): draw the logo on init and serve`

### Testing

- [x] **Unit** · N/A: the logo is decoration, and the CLI tests write to buffers that `terminal` reports as no color.
- [x] **Feature** · `go test ./internal/cli/` passes with no edit to any test, showing the output without a terminal is unchanged (2026-12-10: `go test -count=1 ./internal/cli/` ok after the review fixes).
- [x] **Verification** · VP-1 and VP-2, by the User Testing Guide below, driven on a pseudo-terminal on 2026-12-10:
  - AC-1: pass (VP-1)
  - AC-2: pass (VP-1)
  - AC-3: pass (VP-1)
  - AC-4: pass (VP-2)
  - AC-5: pass (VP-2)
  - AC-6: pass (VP-2), widths 40 and 47 draw no logo, 48 and an unknown width of 0 draw it
  - AC-7: pass (VP-2)

##### Manual *(covers VP-1, VP-2)*

1. Run the User Testing Guide's Walkthrough in a terminal at least 48 columns wide and read each expected result.

## User Testing Guide

*Rehearsed 2026-12-10: driven once, 3 steps corrected and re-driven.*

*Needs you: a real terminal with color, and resizing it to 40 columns for step 9 and back afterward, or nothing else.*

### Setup

1. Already run for you. Build the binary. Run in /tmp/claude-1000/s/800057509092/scratchpad/diskette-DEV-0228:

   ```
   go build -o /tmp/diskette ./cmd/diskette
   ```

2. Already run for you. Make a scratch folder:

   ```
   mkdir /tmp/logo-scratch
   cd /tmp/logo-scratch
   ```

### Walkthrough *(covers VP-1, VP-2)*

1. Run init and expect six striped rows with a floppy at the left, a blank line, then "initialised LG in docs/dev":

   ```
   /tmp/diskette init --key LG
   ```

2. Run serve in the foreground and expect the logo, one blank line, then the INFO line, with no second blank line between them. Stop it with Ctrl+C:

   ```
   /tmp/diskette serve
   ```

3. Run serve in 24-bit color and expect the same drawing with smooth stripes, then stop it:

   ```
   COLORTERM=truecolor /tmp/diskette serve
   ```

4. Run serve with the variable unset and expect the same drawing in 256 colors, with stripes close to the first run, then stop it:

   ```
   env -u COLORTERM /tmp/diskette serve
   ```

5. Run serve with color off and expect the plain "serving" lines with no INFO badge and no logo, then stop it:

   ```
   NO_COLOR=1 /tmp/diskette serve
   ```

6. Pipe the output and expect no logo and no escape codes. Stop it with Ctrl+C:

   ```
   /tmp/diskette serve | cat
   ```

7. Remove the scratch folder's `.diskette` folder and run init with `--json`, expecting a single JSON line and no logo:

   ```
   rm -r /tmp/logo-scratch/.diskette
   /tmp/diskette init --key LG --json
   ```

8. Run init again in the same folder and expect the error and no logo:

   ```
   /tmp/diskette init --key LG
   ```

9. Narrow the terminal to 40 columns, run serve and expect no logo, then stop it. Widen it again afterward:

   ```
   /tmp/diskette serve
   ```

### Cleanup

1. Remove the scratch folder and the binary:

   ```
   rm -r /tmp/logo-scratch
   rm /tmp/diskette
   ```
