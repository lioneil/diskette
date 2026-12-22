# Color the CLI's help and output on a terminal

**Goal:** diskette's help and every command's output are colored on a terminal, and unchanged everywhere else.

**Architecture:** `internal/cli/color.go` holds the palette and a painter made for one stream, which returns text unchanged when the stream takes no color. Results print through the existing INFO badge, fields and tables through helpers that measure before they paint, and help is cobra's own usage text painted line by line.

**Tech stack:** Go, `github.com/spf13/cobra` v1.10.2, `golang.org/x/term`.

## Global constraints

- A stream that is not a terminal, or any stream while `NO_COLOR` is non-empty, gets text byte for byte identical to the build before this work.
- `--json`, `completion <shell>` and `__complete` output carries no color code.
- Only the terminal's 16 colors, bold and dim. The logo's colors stay as they are.
- The WARN and ERROR blocks do not change.
- No wording changes in help, results, warnings or errors.
- Source, comments and commit messages hold no ticket codes, process words, em dashes or en dashes, and use US spelling. Commits are a Conventional Commits subject only, with no attribution of any kind.

## Code grounding

- Create: `internal/cli/color.go`: the color codes, `terminal`, `isTerminal`, the painter, the status, priority and sprint state styles, and the help painter.
  - Reuse: `terminal` and `isTerminal` move here from `internal/cli/table.go`; `bold`, `dim`, `reset` from the same file, `yellow` from `serve.go` and the three badge codes from `badge.go`. `Config.IsHidden` and `Config.IsResolved` in `internal/config/config.go` decide a column's style. `store.CanonicalPriority`, through `domain.Rank`, decides a priority's.
  - Tests: `internal/cli/color_test.go`, core: plain output is what scripts and agents parse.
  - Layers: CLI only. The API and the MCP tools return JSON, and the board has its own styles.
- Modify: `internal/cli/table.go`, `writeTable`, `writeRows`: paint through the painter; add `writeFields`.
  - Reuse: `writeFields` holds the `tabwriter` block that `show.go` and `sprint.go` each had. Every name has the same color codes, so their width in `tabwriter` moves no value.
  - Shared defaults: `writeTable` gains the config, so its callers in `list.go`, `sprint.go` and `table_test.go` change; `writeRows` gains a cell style, so its callers in `boards.go`, `team.go` and `sprint.go` change.
- Modify: `internal/cli/badge.go`: its codes move out; add `details` for the lines under an INFO block.
- Modify: `internal/cli/root.go`, `Execute`: the help function and the version template.
- Modify: `internal/cli/serve.go`, `announce`: its closing line uses the painter.
- Modify: `internal/cli/show.go`, `sprint.go`, `find.go`, `new.go`, `move.go`, `edit.go`, `comment.go`, `whoami.go`, `doctor.go`, `delete.go`, `reindex.go`, `renumber.go`, `import.go`, `link.go`, `team.go`, `init.go`, `list.go`, `boards.go`: their printing.
- Modify: `README.md`, Commands section: one paragraph on color.
- Test: `internal/cli/color_test.go`: output that does not go to a terminal has no color code.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-7 | VP-1, VP-4 | Task 1; User Testing Guide steps 2 to 4 |
| US-2 | AC-2, AC-6 | VP-2 | Task 2; User Testing Guide steps 5 to 7 |
| US-3 | AC-3, AC-8 | VP-2 | Task 2; User Testing Guide steps 8 to 12 |
| US-4 | AC-4, AC-5 | VP-3 | Tasks 1 and 2; `internal/cli/color_test.go`; User Testing Guide steps 13 to 14 |

Confidence: high. Cobra's `UsageString`, default help function and pflag's flag layout were read in the pinned versions' source and are not yet run with the painter; Task 1 runs them.

## Phase 1: Color on a terminal

One slice: help and output share the painter, and a half-colored CLI is not worth shipping.

### Task 1: The painter and the help

**Kind:** core (it decides what scripts receive)
**Breaking cases:** a flag with a shorthand, a value type and a default on one line, such as `serve`'s `--host` (targets a pattern that drops or repaints text); a command whose long text has a line ending in a colon (targets painting the description as a heading).

**Files:**

- Create: `internal/cli/color.go`
- Modify: `internal/cli/table.go`, `internal/cli/badge.go`, `internal/cli/serve.go`, `internal/cli/root.go`
- Test: `internal/cli/color_test.go`

**Interfaces:**

- Consumes: `func (c *Config) IsHidden(name string) bool`, `func (c *Config) IsResolved(name string) bool`, `func domain.Rank(priority string) int`, `func (c *cobra.Command) UsageString() string`
- Produces:

  ```go
  // painter colors text for one stream, or returns it unchanged when the stream takes no color.
  type painter bool

  func paintFor(w io.Writer) painter
  func (p painter) paint(style, s string) string // s unchanged when p is false, or style or s is empty
  func columnStyle(cfg *config.Config, column string) string
  func priorityStyle(priority string) string
  func sprintStyle(state string) string
  func (p painter) usage(text string) string
  ```

- [x] **Step 1: The palette.** Move the codes, `terminal` and `isTerminal` into `color.go`, and add red `31`, green `32`, magenta `35` and cyan `36` beside yellow `33`. A style function returns the code, or `""` for plain.
- [x] **Step 2: The status rule.** `columnStyle` walks the config's columns so that the turn counts only the columns that take one:

  ```go
  func columnStyle(cfg *config.Config, column string) string {
  	turns := []string{yellow, cyan, magenta}
  	turn := 0
  	for i, name := range cfg.Workflow.Columns {
  		style := ""
  		switch {
  		case cfg.IsHidden(name):
  			style = dim
  		case cfg.IsResolved(name):
  			style = green
  		case i == 0:
  			style = dim
  		default:
  			style = turns[turn%len(turns)]
  			turn++
  		}
  		if name == column {
  			return style
  		}
  	}
  	return ""
  }
  ```

- [x] **Step 3: The usage painter.** `usage` goes line by line over cobra's usage text. A line that starts in the first column and ends with a colon, or is `Usage:`, is a heading, painted yellow. Under `Available Commands:`, the name after two spaces is green. Under `Flags:` and `Global Flags:`, the shorthand and the long name are green, a value type (one space after the name, then a word) is dim, and `(default ...)` or `(default: ...)` is dim. Every other line, and the closing `Use "..."` line, is unchanged. It changes no character of the text.
- [x] **Step 4: The help function.** In `Execute`, when stdout takes color, `root.SetHelpFunc` prints the trimmed long text, or the short one when there is no long one, and a blank line, then `usage(c.UsageString())` for a command that is runnable or has subcommands, as cobra's `defaultHelpFunc` in `command.go` does. When stdout takes no color, nothing is set. The version template paints the version green.
- [x] **Step 5: The existing users.** `badge.go` and `serve.go`'s `announce` use the painter and look as they do today.
- [x] **Step 6: The test.** `TestOutputOffATerminalHasNoColorCodes` in `color_test.go` uses `run` from `errors_test.go`. In a new project with a ticket, it runs `--help`, `serve --help`, `--version`, `list`, `show`, `check`, a `delete` and a wrong flag, and fails when stdout or stderr holds `\x1b`. Show it can fail: make `paintFor` return true, run it, quote the failure, and restore the line.
- [x] **Step 7: Run** `go build ./...`, `go vet ./internal/cli` and `go test ./internal/cli`. Expect no failures.
- [x] **Step 8: Commit** `feat: color the help on a terminal`.

### Task 2: The output of every command

**Kind:** peripheral (display only)
**Breaking cases:** a ticket with an accented title and an empty assignee (targets width counted in bytes or with color codes); `renumber` with several mentions (targets lines that lose their place under the block).

Covered by: User Testing Guide steps 5 to 14.

**Files:**

- Modify: `internal/cli/table.go`, `internal/cli/table_test.go`, `internal/cli/badge.go` and the command files in this task's table

**Interfaces:**

- Consumes: `func paintFor(w io.Writer) painter`, `func (p painter) paint(style, s string) string`, `func columnStyle(cfg *config.Config, column string) string`, `func priorityStyle(priority string) string`, `func sprintStyle(state string) string`, `func (a *app) info(message string)`, `func (s *Service) Config() *config.Config`
- Produces:

  ```go
  func writeTable(w io.Writer, cfg *config.Config, tickets []api.Ticket) error
  // style gives a cell below the header its style by column number; nil styles only the first column, bold.
  func writeRows(w io.Writer, rows [][]string, style func(col int, cell string) string) error
  // field is one line of show: its name, its value and the value's style.
  type field struct{ name, value, style string }
  func writeFields(w io.Writer, fields []field) error // leaves out a field with an empty value
  func (a *app) details(lines [][2]string) // the lines under an INFO block, label and text
  ```

- [x] **Step 1: The helpers.** `writeFields` prints through `tabwriter`, as `show` does today. `details` prints `label: text` as today without color, and with color prints each line indented two spaces with the label dim, then one blank line; it prints nothing for no lines.
- [x] **Step 2: Wire the commands.**

  | Command | On a terminal |
  |---|---|
  | `list`, `sprint show`'s tickets | header and code bold, P by `priorityStyle`, STATUS by `columnStyle` |
  | `sprint list` | header and code bold, STATE by `sprintStyle` |
  | `boards`, `team list` | header and first column bold, as today |
  | `show` | field names dim; code, parent and sprint bold; status and priority by their styles; a link's kind dim and its code bold; document kinds dim; `Comments` yellow; a comment's author bold, its date and ID dim |
  | `sprint show` | field names dim, code bold, state by `sprintStyle` |
  | `find` | the column by `columnStyle`, then the path |
  | `new`, `move`, `edit`, `sprint new`, `sprint edit` | the code bold, then the path |
  | `comment` | the ID bold, then the path |
  | `doc`, `mcp token` | unchanged |
  | `whoami` | the handle bold, the phrase after the name dim |
  | `check`, `doctor` | the kind yellow, `fixed` green, the code or path bold; `no problems` green, on its own line |
  | `delete`, `link`, `unlink`, `team add`, `init`, `reindex`, `sprint start`, `add`, `remove`, `complete`, `on`, `off` | the result through `info`, with codes, the handle and `init`'s key bold |
  | `renumber` | the result through `info`, codes bold; `left in the old folder` and `still mentions CODE` through `details` |
  | `import` | the result through `info`; `left in place` through `details`; then the problems as `check` prints them |
  | `delete --hard`, `reindex` questions | the question green, `[y/N]` yellow; `kept ...` through `info` |

- [x] **Step 3: Run** `go build ./...`, `go vet ./internal/cli`, `gofmt -l internal/cli` and `go test ./internal/cli`. Expect no failures and no listed file.
- [x] **Step 4: Commit** `feat: color the output of every command on a terminal`.

### Task 3: The README

**Kind:** peripheral (docs)
**Breaking cases:** N/A: text only.

Covered by: User Testing Guide step 13.

**Files:**

- Modify: `README.md`, Commands section, after the `--help` block

- [x] **Step 1: Write it.** One paragraph: on a terminal the help and the output are colored, a pipe or a file gets plain text, and `NO_COLOR=1` turns color off, with the command in a fenced block.
- [x] **Step 2: Commit** `docs: say how to turn color off`.

### Testing

- [x] **Unit** · `internal/cli/color_test.go`: output off a terminal has no color code; `table_test.go` and `badge_test.go` keep their expected text.
- [x] **Feature** · N/A: color is checked on a pseudo-terminal.
- [x] **Verification** · Spec VP-1 to VP-4, on Linux. Colors on macOS and in Windows consoles were not checked.

##### Manual *(covers VP-1, VP-2, VP-3, VP-4)*

1. Build the branch as `./diskette`, and the commit the branch started from as a second binary in a scratch folder.
2. Make a scratch project with tickets in every column and of every priority, one with an accented title and no assignee, links, comments with a reply, three sprint states, and a hand-made problem. Copy it, so each binary has its own.
3. Run every command in Task 2's table with both binaries, piped. Expect identical stdout and stderr, apart from times and hashes.
4. Run the help of the root and of every command on a pseudo-terminal, remove the color codes, and compare with the piped help. Expect no difference.
5. Run every command in the table on a pseudo-terminal. Expect the colors in the table and aligned columns.
6. Repeat `list`, `show` and `--help` on a pseudo-terminal with `NO_COLOR=1`, and `list --json`, `completion bash` and `__complete move ''` without it. Expect no color code.
7. Search `internal/cli` for `\x1b`. Expect only `color.go`, `logo.go` and tests.
8. Delete the scratch folders.

## User Testing Guide

*Rehearsed 2026-12-22: driven once, 0 steps corrected; step 6 gained a hint to scroll up.*
*Needs you: nothing.*

### Setup

The demo project is made and holds a copy of the branch's build as `./diskette`. To make it afresh, from any folder:

```bash
python3 /tmp/claude-1000/s/514520887544/scratchpad/color-demo-setup.py
```

### Walkthrough *(covers VP-1, VP-2, VP-3)*

1. Open a terminal and go to the demo project. Every later step runs there:

   ```bash
   cd /tmp/claude-1000/s/514520887544/scratchpad/color-demo
   ```

2. Print the help. Expect yellow headings, and green command and flag names:

   ```bash
   ./diskette --help
   ```

3. Print one command's help. Expect the word `string` after `--key` and `--name`, and each `(default: ...)`, dim:

   ```bash
   ./diskette init --help
   ```

4. Print the help of a command with commands of its own. Expect the same colors:

   ```bash
   ./diskette sprint --help
   ```

5. List the tickets. Expect bold codes; `backlog` dim, `todo` yellow, `in-progress` cyan, `review` magenta and `done` green; in the P column, 1 red, 2 yellow, 3 plain, 4 and 5 dim; and every column lined up:

   ```bash
   ./diskette list
   ```

6. Show a ticket. Expect dim field names, a bold code, a cyan `in-progress`, a red `Critical`, and a yellow `Comments` heading with the author in bold. The output is about 60 lines, so scroll up to see the fields; the ticket's body between them is plain:

   ```bash
   ./diskette show ABC-0001
   ```

7. List the sprints. Expect `closed` dim, `active` green and `planned` yellow:

   ```bash
   ./diskette sprint list
   ```

8. Add a ticket to a sprint. Expect an INFO block that reads `Added ABC-0003 to SPRINT-0003`, with both codes bold:

   ```bash
   ./diskette sprint add SPRINT-0003 ABC-0003
   ```

9. Move a ticket. Expect one line, the code in bold and then the path:

   ```bash
   ./diskette move ABC-0003 review
   ```

10. Start to delete a ticket, then type `n` and press Enter. Expect a green question with a yellow `[y/N]`, and an INFO block that reads `Kept ABC-0006`:

    ```bash
    ./diskette delete ABC-0006 --hard
    ```

11. Use a flag that does not exist. Expect the ERROR block as it was before, with a dim hint:

    ```bash
    ./diskette list --nope
    ```

12. Check the files. Expect a green `no problems`:

    ```bash
    ./diskette check
    ```

13. Turn color off. Expect the list in plain text:

    ```bash
    NO_COLOR=1 ./diskette list
    ```

14. Send the list through a pipe. Expect plain text again:

    ```bash
    ./diskette list | cat
    ```

### Cleanup

Nothing to undo: the demo project is separate from every real one. To remove it, from any folder:

```bash
rm -r /tmp/claude-1000/s/514520887544/scratchpad/color-demo
```
