---
title: Short flags and examples in the CLI help
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [cli]
points: 3
created: 2026-12-16T10:06:30+08:00
updated: 2026-12-23T08:53:34+08:00
sprint: SPRINT-0010
rank: 228352
resolved: 2026-12-23T08:53:34+08:00
---

### Goal

**As a Diskette user at a terminal**, _I want one-letter forms of the flags I type most, and examples in each command's help_, **so that** _`diskette new "Fix login" -t bug -p High -a mara` is quick to type, and `--help` shows me a working command to copy_.

### Need / Pain / Gain

No flag has a short form today (no `BoolVarP` or `StringVarP` in `internal/cli`), and no command's help has an `Examples` section, so a user reads the flag list and builds the command from it. CLIs such as `gh` give the common flags one letter and show examples in every help page.

### Business Value

Faster everyday use, and help pages a newcomer can learn from by copying.

### Approach

- Short forms on `new` and `edit`, where the flags are the ticket's fields: `-t` `--type`, `-p` `--priority`, `-a` `--assignee`, `-l` `--label` and `-s` `--sprint` on both, and `-c` `--column` and `-k` `--key` on `new`, the only one with those flags. On `delete`, none, so a deletion is never one stray letter. Before adding one, check that no flag of the same command already uses the letter, and leave `-h` and `-v` as they are.
- Every command gets cobra's `Example` field: up to three real commands with the flags it is used with most, the first one the simplest. `diskette --help` shows three that walk the first run: `diskette init`, `diskette new "First ticket"`, `diskette serve --open`.
- The root's version flag reads `print the version` and the help flag `show help`, in place of cobra's `version for diskette` and `help for diskette`.

### Acceptance Criteria

1. `diskette new "Fix login" -t bug -p High -a <handle> -l web -s current` makes the same ticket as the long flags.
2. `diskette edit <code> -p Low -a <handle>` changes those fields.
3. Every command's `--help`, apart from `help` and `completion`, which cobra generates, has an `Examples:` section whose commands run in a project that has the sample tickets, sprint and handles they name.
4. `diskette --help` describes `-v, --version` as `print the version` and `-h, --help` as `show help`.

### Feature checklist

#### Settings entry

N/A: a CLI feature.

#### Keyboard shortcut

N/A: a CLI feature.

#### Context menu entry

N/A: a CLI feature.

#### Keyboard navigation

N/A: a CLI feature.

#### Accessibility

N/A: plain help text.

#### Components and styling

N/A: no board change.

#### Responsive layout

N/A: no board change.

#### Read-only board

N/A: no board change.

#### Empty, loading and error states

An unknown short flag fails as an unknown long flag does today, with `error: unknown shorthand flag` and the hint to run `--help`.

#### Live updates

N/A: a CLI feature.

#### CLI, MCP and API parity

CLI only: MCP tools and API routes take named fields.

#### Bulk operations

N/A: a CLI feature.

#### Documentation

Each command's `--help`, and the README's Usage examples where a short form reads better.

### Out of Scope

- Short forms on commands other than `new` and `edit`.
- Coloring the help, which is DEV-0091.

### Additional information

- Source: the user's request on 2026-12-16 for flags that make the CLI feel like a standard one.
- Design: N/A, a CLI feature.
- Related: DEV-0247, DEV-0248, DEV-0091.
- Open questions: none.
