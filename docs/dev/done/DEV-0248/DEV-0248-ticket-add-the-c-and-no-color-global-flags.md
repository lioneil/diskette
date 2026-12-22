---
title: Add the -C and --no-color global flags
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [cli]
points: 3
created: 2026-12-16T10:06:23+08:00
updated: 2026-12-23T01:36:16+08:00
sprint: SPRINT-0010
rank: 227328
resolved: 2026-12-23T01:36:16+08:00
---

### Goal

**As a Diskette user or an agent's shell**, _I want `-C <dir>` to run a command as if started in that folder, and `--no-color` to turn color off_, **so that** _I can run diskette for another project without `cd`, and get plain output without setting an environment variable_.

### Need / Pain / Gain

Every command finds its project from the working directory (`service` in `internal/cli/root.go` calls `os.Getwd`), so a script or an agent has to `cd` first, which `git -C` and `make -C` users never do. Color is turned off only by `NO_COLOR` (`terminal` in `internal/cli/table.go`), and many CLIs also take a flag for it.

### Business Value

Scripts and agents run diskette in one plain command, and the flags match what users know from `git` and `make`.

### Approach

- `-C <dir>` and `--dir <dir>` are persistent flags on the root command. Before any command runs, diskette changes to that folder, so every command, `init` and `serve` included, sees it as the working directory. A missing folder fails with `error: no such folder <dir>` and exit 1. Several `-C` flags apply in order, as in `git`.
- `--no-color` is a persistent flag that has the same effect as `NO_COLOR`: `terminal` in `internal/cli/table.go` and the badges in `internal/cli/badge.go` read one setting that either turns on.
- `--json` already turns color off and stays as it is.

### Acceptance Criteria

1. From any folder, `diskette -C <project> list` prints that project's tickets, and `diskette -C <empty folder> init` makes the project there.
2. `diskette -C <missing> list` fails with an `error:` line naming the folder and exit 1.
3. `diskette --no-color list` on a terminal prints no escape codes, and its text is the same as with `NO_COLOR=1`.

### Feature checklist

#### Settings entry

N/A: flags on each run.

#### Keyboard shortcut

N/A: a CLI feature.

#### Context menu entry

N/A: a CLI feature.

#### Keyboard navigation

N/A: a CLI feature.

#### Accessibility

`--no-color` gives a user whose terminal or reader handles color badly a flag beside `NO_COLOR`.

#### Components and styling

N/A: no board change.

#### Responsive layout

N/A: no board change.

#### Read-only board

N/A: no board change.

#### Empty, loading and error states

A missing or unreadable `-C` folder fails with an `error:` and a `hint:` line, as other CLI errors do.

#### Live updates

N/A: a CLI feature.

#### CLI, MCP and API parity

CLI only: MCP and the API already serve one project.

#### Bulk operations

N/A: a CLI feature.

#### Documentation

`diskette --help` lists both flags; the README's Commands section gains a line for each.

### Out of Scope

- Coloring more output, which is DEV-0091.

### Additional information

- Source: the user's request on 2026-12-16 for flags that make the CLI feel like a standard one.
- Design: N/A, a CLI feature.
- Related: DEV-0091, DEV-0247, DEV-0249.
- Open questions: none.
