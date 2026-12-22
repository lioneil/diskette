---
title: Complete commands and codes in the shell
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [cli]
points: 8
created: 2026-12-16T10:06:17+08:00
updated: 2026-12-22T20:54:08+08:00
sprint: SPRINT-0010
rank: 226304
resolved: 2026-12-22T20:54:08+08:00
---

### Goal

**As a Diskette user at a terminal**, _I want Tab to complete commands, flags, ticket codes, columns, handles and sprints_, **so that** _I type `diskette move DEV-02<Tab> rev<Tab>` and never look a code up_.

### Need / Pain / Gain

Every command takes a ticket code, a column, a handle or a sprint, and today each one is typed in full from memory or copied from `diskette list`. Shell completion is what users expect of a CLI like `gh`, `git` or `kubectl`, and `internal/cli/root.go` turns off cobra's completion command (`root.CompletionOptions.DisableDefaultCmd = true`).

### Business Value

Fewer typos and lookups on the commands people run most, and a CLI that installs like the tools it sits beside.

### Approach

- `diskette completion bash|zsh|fish|powershell` prints the script for that shell, from cobra's generator, with `--help` saying where to put it for each shell.
- Commands and flags complete from cobra. Arguments complete from the project in the working directory, through each command's `ValidArgsFunction` and `RegisterFlagCompletionFunc`:
  - a ticket code (`show`, `find`, `move`, `edit`, `comment`, `link`, `unlink`, `delete`, `renumber`, `doc`), with its title as the description where the shell shows one;
  - a column (`move`'s second argument, `--column`), from `.diskette/config.yml`;
  - a team handle (`--assignee`, `whoami`, `mcp --as`, `mcp token`), from the team;
  - the sprints the command accepts, and `current` while a sprint is active (`--sprint`, `sprint` subcommands);
  - a link kind (`blocks`, `relates`, `duplicates`), a type and a priority from their fixed lists;
  - an epic (`--parent`), a label (`--label`), a project key (`--key`), a document kind (`doc`) and the `list` terms, such as `status=todo`.
- Open tickets are offered first, and done or archived ones only when no open code matches the typed text.
- Outside a project, completion offers commands and flags only, and prints no error.
- Completion reads the index without refreshing it, so Tab stays fast in a large project. When the index lists no ticket, as in a fresh clone, Tab builds it once.
- The install scripts change nothing: completion is set up by the user.

### Acceptance Criteria

1. `diskette completion bash` (and `zsh`, `fish`, `powershell`) prints a script that, sourced in that shell, completes `diskette mo<Tab>` to `move`.
2. In a project, `diskette move <Tab>` lists the open tickets' codes, and `diskette move DEV-0001 <Tab>` lists the columns.
3. `--assignee <Tab>` lists the team's handles, and `--sprint <Tab>` lists `current` while a sprint is active and the codes of the sprints that are not closed.
4. Outside a project, `diskette move <Tab>` offers nothing and prints nothing on the terminal.
5. Several diskette commands started together on an index another version wrote, or a corrupt one, all succeed. Before, some failed with `disk I/O error (5898)`; the user added this bug to the ticket on 2026-12-22, because each Tab opens the index and makes it easier to meet.

### Feature checklist

#### Settings entry

N/A: the user adds the script to their shell's startup file.

#### Keyboard shortcut

N/A: Tab belongs to the shell.

#### Context menu entry

N/A: a CLI feature.

#### Keyboard navigation

N/A: a CLI feature.

#### Accessibility

N/A: the shell draws the completions.

#### Components and styling

N/A: no board change.

#### Responsive layout

N/A: no board change.

#### Read-only board

N/A: no board change.

#### Empty, loading and error states

A project with no tickets, no team or no sprints offers nothing for that argument. A broken project file offers nothing and prints nothing, since completion runs on every Tab.

#### Live updates

N/A: each Tab reads the index anew.

#### CLI, MCP and API parity

CLI only: completion exists for a shell.

#### Bulk operations

N/A: a CLI feature.

#### Documentation

`diskette completion --help` and one line per shell in the README's Installation section.

### Out of Scope

- Installing the completion script from the install scripts.
- Man pages.

### Additional information

- Source: the user's request on 2026-12-16 for flags that make the CLI feel like a standard one.
- Design: N/A, a CLI feature.
- Related: DEV-0248, DEV-0249.
- Open questions: none.
