# Color the CLI's help and output on a terminal

On a terminal, diskette's help and the output of every command are colored the way Laravel Artisan colors its own: yellow headings, green commands and flags, and an INFO block for a result. Pipes, files, `NO_COLOR` and `--json` get exactly the text they get today.

## Decisions

- **The terminal's own 16 colors, bold and dim.** The user's theme sets the shades, so the palette reads on dark and light backgrounds. The logo keeps its own colors.
- **A result prints as an INFO block on a terminal,** as Artisan prints it and as `serve`, `up` and `self-update` already do. Keeping results on one line with only the code in bold was rejected.
- **`new`, `move`, `edit`, `comment`, `find`, `sprint new` and `sprint edit` keep their one line** of code or column and path, so it stays easy to copy.
- **A status takes its color from its column's position,** because each project names its own columns. A fixed color per name was rejected: it would leave a renamed column plain.
- **Help is painted after cobra writes it.** The usage text is cobra's own, and a function colors its lines when stdout takes color. A copy of cobra's template with color functions was rejected: it could drift from cobra's text, and plain output has to stay identical.
- **Ticket and sprint bodies print as written,** with no Markdown coloring.

## User Stories

**US-1. As a new user**, _I want headings, commands and flags colored in every help screen_, **so that** _I find a command at a glance_. Where: this ticket.

**US-2. As a daily user**, _I want codes, statuses and priorities colored in `list`, `show` and the sprint commands_, **so that** _I can scan them_. Where: this ticket.

**US-3. As a daily user**, _I want a command's result to stand out_, **so that** _I know it worked_. Where: this ticket.

**US-4. As a script or an agent**, _I want plain output that is identical to today's_, **so that** _nothing I parse breaks_. Where: this ticket.

**US-5. As a user who wants no color**, _I want to turn it off_, **so that** _I read plain text_. Where: exists: `terminal` in `internal/cli/table.go` reads `NO_COLOR`; the `--no-color` flag is DEV-0248.

## Acceptance Criteria

- AC-1: While stdout takes color, diskette shall print every help screen with its headings yellow, its command names and flag names green, and its flags' value types and defaults dim. (US-1)
- AC-2: While stdout takes color, diskette shall print ticket and sprint codes and table headers bold, the field names of `show` and `sprint show` dim, and each status, priority and sprint state in the color the Design section gives it. (US-2)
- AC-3: While stdout takes color, diskette shall print the result of a command that changes something as an INFO block, except the commands that print a path and `whoami`, `mcp token` and `doctor`. (US-3)
- AC-4: If a stream is not a terminal, or `NO_COLOR` is set to a non-empty value, then diskette shall write no color code to that stream, and its text shall be byte for byte what it was before this work. (US-4)
- AC-5: Diskette shall write no color code in `--json` output, in a completion script or in the values Tab reads. (US-4)
- AC-6: Colored text shall line up in the same columns as plain text. (US-2)
- AC-7: One file in `internal/cli` shall hold the palette and decide whether a stream takes color, and every command shall color its output through it. (US-1, US-2, US-3)
- AC-8: The WARN and ERROR blocks, the one after a wrong flag included, shall look as they did before this work. (US-3)

## Design

### The palette

| Part | Color |
|---|---|
| Help headings and the `Comments` heading | yellow |
| Command names, flag names, the version number | green |
| Flag value types and defaults, field names, where `whoami` found the handle, a comment's date and ID | dim |
| Codes, handles in results, a comment's author, table headers and first columns | bold |
| Priority | Critical red, High yellow, Medium plain, Low and Trivial dim |
| Sprint state | active green, planned yellow, closed dim |
| `check` and `doctor` | the problem's kind yellow, `fixed` and `no problems` green |
| Questions | the question green, `[y/N]` yellow |

The status rule, in order: a hidden column is dim, a resolved one green, the first column dim, and the others take yellow, cyan and magenta in turn, starting again after magenta. With the default columns, `backlog` is dim, `todo` yellow, `in-progress` cyan, `review` magenta, `done` green and `archived` dim.

### The painter

`internal/cli/color.go` holds the codes, the terminal check, and a painter made for one stream. The painter returns text unchanged when its stream takes no color, so a command paints without asking first. The badges, tables, `serve`'s closing line and help use it.

### Help

When stdout takes color, `Execute` sets a help function on the root command, which every command inherits. It prints the command's long or short text, then cobra's usage text with its lines painted. Without color, cobra's own help function runs.

### Results

A result goes through `app.info`, which prints an INFO block on a terminal and the plain line elsewhere. The further lines of `renumber` and `import` print indented under the block, with a dim label.

### Fields

`show` and `sprint show` print their fields through one function that measures the text before it paints it.

## Verification Plan

### VP-1: Help (covers AC-1)

- **Preconditions:** the built binary on a pseudo-terminal.
- **Expectations:** every help screen is colored by the palette.
- **Verified when:** for the root and every command under it, the terminal output holds the palette's codes, and with the codes removed it equals the piped output.

### VP-2: Output (covers AC-2, AC-3, AC-6, AC-8)

- **Preconditions:** a scratch project with a ticket in each column and of each priority, links, comments, an active, a planned and a closed sprint, and a problem for `check` to find.
- **Expectations:** every command's output is colored by the palette.
- **Verified when:** each command's terminal output matches the Design section, its columns line up, and the ERROR block after a wrong flag matches the one the previous build prints.

### VP-3: Plain output (covers AC-4, AC-5)

- **Preconditions:** two copies of one scratch project, and the binary built before this work.
- **Expectations:** nothing changes for a pipe.
- **Verified when:** the same commands run by the old and the new binary give identical stdout and stderr when piped, `NO_COLOR=1` on a terminal gives no color code, and `--json`, `completion bash` and `__complete` give none on a terminal.

### VP-4: One palette (covers AC-7)

- **Preconditions:** the finished branch.
- **Expectations:** no command writes its own color code.
- **Verified when:** a search of `internal/cli` for escape codes outside tests finds only `color.go` and the logo's own colors in `logo.go`.

## Amendments

- 2026-12-22, review: AC-3 names `whoami`, `mcp token` and `doctor` as exceptions. `whoami` prints who the clone acts as with or without a handle, `mcp token` prints a token to copy, and `doctor` prints a report.
