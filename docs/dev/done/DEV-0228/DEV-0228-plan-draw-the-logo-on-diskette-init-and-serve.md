# Draw the logo on diskette init and serve

**Goal:** `diskette init` and `diskette serve` draw the word "diskette" in FIGlet's standard font, colored row by row, above their output on a wide color terminal.

**Architecture:** One new file, `internal/cli/logo.go`, holds the drawing, the colors and `func (a *app) logo()`. `initCmd` and `announce` call it. It mirrors `writeBadge` and `info` in `internal/cli/badge.go` in its use of `terminal` and `a.badged`.

**Tech stack:** Go, the `terminal` helper in `internal/cli/table.go`, ANSI escape codes.

## Global constraints

- The logo draws only when `terminal(a.stdout)` reports color, never with `--json`, and never when the reported width is under 34 and not 0.
- No test is added; the CLI tests write to buffers, which `terminal` reports as no color.
- No change to the server, the API, MCP or the web board.

## Code grounding

- Create: `internal/cli/logo.go`: the five rows of the word, the six colors and `func (a *app) logo()`.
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

The whole logo as it appears: the word `diskette` in FIGlet's standard font, 5 rows by 34 columns, ASCII only, with no floppy. FIGlet rendered it once and the rows are pasted into `internal/cli/logo.go`, so there is no runtime dependency. The third row holds a backtick, which a Go raw string cannot hold, so that row splices it in as a quoted string. The rows:

```
     _ _     _        _   _
  __| (_)___| | _____| |_| |_ ___
 / _` | / __| |/ / _ \ __| __/ _ \
| (_| | \__ \   <  __/ |_| ||  __/
 \__,_|_|___/_|\_\___|\__|\__\___|
```

The colors, top to bottom: `4c994f`, `f9c327`, `e07b29`, `c5424d`, `824983`, `705393`. Row r of the word takes the foreground of color index r*(6-1)/(5-1), so the five rows are green `4c994f`, yellow `f9c327`, orange `e07b29`, red `c5424d` and violet `705393`. The first and last colors always open and close the word, and `824983` is left out at five rows.

- [x] **Step 1: Create `internal/cli/logo.go`.** Declare `logoWidth = 34`, the six colors as `[3]int` values in `logoColors`, and the five rows of the word in `logoWord`, with the third row splicing in its backtick as a quoted string. Write `func (a *app) logo()`: return when `a.json`; call `terminal(a.stdout)` and return when it reports no color or a width above 0 and below `logoWidth`; pick 24-bit codes (`\x1b[38;2;R;G;Bm`) when `COLORTERM` is `truecolor` or `24bit` and 256-color codes (`\x1b[38;5;Nm`) otherwise; write the five rows, each colored by the rule above and ending in `reset`, then one blank line, and set `a.badged = true`. The 256-color helper picks the nearest of the 6x6x6 cube (levels 0, 95, 135, 175, 215, 255, index 16 + 36r + 6g + b) and the 24 grays (8 + 10i, index 232 + i) by squared distance.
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
  - AC-6: pass (VP-2), evidence from a pseudo terminal with the built binary: `stty cols 33` with `COLORTERM` unset draws no logo; `stty cols 34` draws 5 rows in 256-color codes (`38;5;N`); `stty cols 0` draws 5 rows in 256-color codes; `COLORTERM=truecolor` draws rows in `38;2;R;G;B` codes (76;153;79, 249;195;39, 224;123;41, 197;66;77, 112;83;147), then a blank line, then "initialised LG in docs/dev"
  - AC-7: pass (VP-2)

##### Manual *(covers VP-1, VP-2)*

1. Run the User Testing Guide's Walkthrough in a terminal at least 34 columns wide and read each expected result.

## User Testing Guide

*Rehearsed 2026-12-10: driven once, 3 steps corrected and re-driven.*

*Needs you: a real terminal with color, and resizing it to 30 columns for step 9 and back afterward, or nothing else.*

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

1. Run init and expect five colored rows spelling "diskette", 34 columns wide, a blank line, then "initialised LG in docs/dev":

   ```
   /tmp/diskette init --key LG
   ```

2. Run serve in the foreground and expect the logo, one blank line, then the INFO line, with no second blank line between them. Stop it with Ctrl+C:

   ```
   /tmp/diskette serve
   ```

3. Run serve in 24-bit color and expect the same drawing in smooth colors, then stop it:

   ```
   COLORTERM=truecolor /tmp/diskette serve
   ```

4. Run serve with the variable unset and expect the same drawing in 256 colors, with colors close to the first run, then stop it:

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

9. Narrow the terminal to 30 columns, run serve and expect no logo, then stop it. Widen it again afterward:

   ```
   /tmp/diskette serve
   ```

### Cleanup

1. Remove the scratch folder and the binary:

   ```
   rm -r /tmp/logo-scratch
   rm /tmp/diskette
   ```
