---
title: Color the CLI's help and output on a terminal
type: feature
priority: Medium
reporter: lioneil
points: 5
created: 2026-11-03T08:38:48+08:00
updated: 2026-12-23T00:01:22+08:00
rank: 189952
sprint: SPRINT-0010
resolved: 2026-12-23T00:01:22+08:00
---

Color every human-readable thing the `diskette` CLI prints on a terminal: `diskette --help`, each `diskette <command> --help`, and the output of every command. Today only `list`'s table (bold header and codes, dim status) and the INFO, WARN and ERROR badges are colored; the help text and the other commands print plain text.

### Need / Pain / Gain

The help screens are walls of plain text, so the command names, flags and their arguments take a slow read to pick out. `show`, `sprint show`, `doctor`, `team` and the other commands print fields and values in one weight, and reading them is slower than it is in `list`, which already uses bold and dim. Coloring the CLI the same way everywhere makes the output faster to scan and makes the tool look finished.

### Business Value

A CLI that reads well in a terminal is the first thing a new user meets, before the web board. Consistent color makes Diskette feel like one product across the CLI and the board, and it costs nothing for scripts, agents and pipes, which keep getting plain text.

### User Story

As someone using Diskette from a terminal, I want its help and its output in color, so that I can find a command, a flag or a field at a glance.

### Acceptance Criteria

1. [x] **Given** a terminal without `NO_COLOR`, **when** the user runs `diskette --help` or `diskette <command> --help` (including `diskette sprint <command> --help`), **then** the section headings (Usage, Available Commands, Flags, Global Flags) are yellow and command names and flag names are green, as Laravel Artisan colors them, and flag value types and defaults are dimmed.
2. [x] **Given** a terminal without `NO_COLOR`, **then** every command's human-readable output is colored with one shared palette: codes bold, field names in `show` and `sprint show` dimmed, priorities and sprint states each in a fixed color, statuses colored by their column's position, results in INFO blocks, and the existing badges unchanged.
3. [x] **Given** stdout or stderr is not a terminal (a pipe, a file, an agent's shell), or `NO_COLOR` is set to any non-empty value, **then** that stream gets no escape codes at all and its text is byte for byte what it is today.
4. [x] `--json` output never carries escape codes, on a terminal or not.
5. [x] A wrong flag or a missing argument prints the ERROR block with its hint, as it does today. No usage text follows it, so there is none to color.
6. [x] The palette reads on both a dark and a light terminal background: it uses the terminal's own 16 colors, bold and dim, never a fixed 256-color or true-color value.
7. [x] One package-level helper decides whether a stream takes color and holds the palette; `table.go`, `badge.go` and the help all use it, so a later command gets color by calling it.

### Feature checklist

#### Settings entry

N/A: color follows the terminal and the `NO_COLOR` convention (no-color.org); there is no Diskette setting for it.

#### Keyboard shortcut

N/A: the CLI has no keys.

#### Context menu entry

N/A: the CLI has no menus.

#### Keyboard navigation

N/A: the CLI has no interactive controls.

#### Accessibility

Color is never the only carrier of meaning: every colored value is also its text (a status reads `in-progress` in any color). The palette is the terminal's 16 named colors, so a user's terminal theme, including a high-contrast one, decides the actual shades. `NO_COLOR` turns every escape code off.

#### Components and styling

Reuses the terminal check in `internal/cli/table.go` (`terminal`) and the escape codes there and in `badge.go`, moved into one color helper in `internal/cli`. Help is cobra's own usage text, painted line by line by the helper. No web board change.

#### Responsive layout

N/A for the web board. In a terminal, coloring adds no visible width: column alignment in tables and help is measured on the text without its escape codes, so narrow terminals wrap and cut as they do today.

#### Read-only board

N/A: the CLI writes through the files and the lock, and color does not change what it may do.

#### Empty, loading and error states

Errors keep their ERROR badge and wording. An empty list or a command with nothing to report prints its current message, colored with the palette's dim tone where it is a hint.

#### Live updates

N/A: the CLI prints once per run.

#### CLI, MCP and API parity

CLI only. MCP and `/api/v1` return JSON, which stays uncolored.

#### Bulk operations

N/A: this changes how output looks, and no command gains or loses an action.

#### Documentation

The README's CLI section gains a sentence: output is colored on a terminal, and `NO_COLOR=1` turns it off. No `--help` wording changes; only its styling does.

### Out of Scope

- A `--color=always|never|auto` flag or a config setting.
- Themes or 256-color and true-color palettes.
- Coloring the MCP server's or `diskette serve`'s log lines beyond what already uses the badges.

### Additional Information

- Asked for by the user on 2026-11-03: "diskette CLI output should be colored (diskette --help, diskette <command> --help, all)".
- Asked for again by the user on 2026-12-22, with a screenshot of the plain white `diskette` help: Laravel Artisan is the primary inspiration for everything in the CLI.
- The CLI uses cobra (`github.com/spf13/cobra`), whose `SetUsageTemplate`, `SetHelpTemplate` and `cobra.AddTemplateFunc` take the colored template.
- Existing color: `internal/cli/table.go` (`bold`, `dim`, `terminal`) and `internal/cli/badge.go` (INFO, WARN, ERROR badges).
