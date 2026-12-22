# Add the -C and --no-color global flags

`diskette -C <dir> <command>` runs any command as if it started in that folder, and `diskette --no-color <command>` prints plain text for that one run. Both work before or after the command name, and Tab follows `-C` to the project it names.

## Decisions

- **`-C` changes the process's working directory.** Every command, `init`, `serve` and `up` included, then finds its project the way it does today. Passing a folder to each command was rejected: eight places read the working directory, and one missed place would act on the wrong project.
- **Every other relative path follows `-C`,** as in `git`: `--body-file notes.md` is read from the `-C` folder.
- **`--no-color` sets `NO_COLOR` for the run.** `terminal` in `internal/cli/color.go` stays the one place that decides color, and a process diskette starts gets the same setting. A second setting beside the variable was rejected: every reader of color would have to check both.
- **The arguments are searched for `--no-color` before cobra parses them.** Help and an error for a mistyped flag are printed before or without a finished parse, and they have to be plain too. A flag value that reads exactly `--no-color` also turns color off, which changes no text.
- **Tab offers file names from the shell's own folder** for `--body-file` after `-C`: the shell lists them itself and does not know the flag.

## User Stories

**US-1. As an agent or a script**, _I want `diskette -C <dir> <command>` to run as if started in that folder_, **so that** _I never need `cd`_. Where: this ticket.

**US-2. As a user at a terminal**, _I want Tab to offer the codes, columns and handles of the project `-C` names_, **so that** _completion stays right_. Where: this ticket.

**US-3. As a user**, _I want a clear error when the folder is wrong_, **so that** _nothing runs in the wrong project_. Where: this ticket.

**US-4. As a user**, _I want `--no-color` for one run_, **so that** _I get plain text without setting a variable_. Where: this ticket.

## Acceptance Criteria

- AC-1: When a command runs with `-C <dir>` or `--dir <dir>`, before or after its name, diskette shall run it with that folder as the working directory. (US-1)
- AC-2: When several `-C` flags are given, diskette shall apply them in order, each relative path from the folder before it. An empty value shall change nothing. (US-1)
- AC-3: If a `-C` folder does not exist, then diskette shall print `error: no such folder <dir>` with a `hint:` line, exit 1, and run nothing. A path to a file shall say `not a folder: <path>`, and a folder that cannot be entered `cannot open folder <dir>`, both with exit 1. (US-3)
- AC-4: When `--help` or `--version` is given, diskette shall print it whatever `-C` names. (US-3)
- AC-5: When Tab completes a command line with `-C`, diskette shall offer the values of the project `-C` names, or nothing and no error when there is none. After `-C` or `--dir` the shell shall offer folders. (US-2)
- AC-6: When `--no-color` is given, diskette shall print the same text as with `NO_COLOR=1`: output, help, version, warnings and errors, the error for a mistyped flag before it included. (US-4)
- AC-7: Every help screen shall list both flags, and the README shall describe them. (US-1, US-4)
- AC-8: Without the two flags, the output of every command shall stay as it was, apart from the flags' lines in help. (US-1, US-4)

## Design

### The folder

`--dir`, short `-C`, is a persistent flag on the root command that can be repeated. The root's `PersistentPreRunE` enters each folder in turn before the command runs. cobra checks flags and argument counts first, and prints help and the version without it.

Entering a folder also sets `PWD`, as a shell's `cd` does. Go's `os.Getwd` uses `PWD` when it names the current folder, so a project reached through a symbolic link is registered under the path the user gave, as it is after `cd`.

### Errors

```
error: no such folder ../shpo
hint: check the path given to -C
```

The three errors share that shape. A folder without permission has the hint `check its permissions`.

### Tab

Completion runs no `PersistentPreRunE`, so the function that finds the project for completion enters the folders itself, and offers nothing when one fails. cobra parses the line twice there, so each `-C` is recorded twice and the function uses the first half of the list.

### The release check

`diskette completion <shell>` starts no release check, because a shell runs it at each start. That stays true with a global flag before `completion`.

## Verification Plan

### VP-1: The folder (covers AC-1, AC-2)

- **Preconditions:** two scratch projects, one reached through a symbolic link, and an empty folder, with the shell in none of them.
- **Expectations:** each command acts on the folder `-C` names.
- **Verified when:** `list`, `edit --body-file`, `init` and `up` with `-C` give the same result as after `cd`, for a flag before and after the command, for two flags in a row, and for an empty value.

### VP-2: Errors (covers AC-3, AC-4)

- **Preconditions:** a missing path, a file, and a folder without permission.
- **Expectations:** the command stops before it does anything.
- **Verified when:** each prints its message and hint with exit 1, `--json` prints the error shape, `init` with a missing folder makes no file, and `--help` and `--version` print with exit 0.

### VP-3: Tab (covers AC-5)

- **Preconditions:** a shell with the completion script loaded, outside any project.
- **Expectations:** Tab reads the project `-C` names.
- **Verified when:** codes and columns of that project are offered with one and with two relative `-C` flags, folders are offered after `-C`, and a missing folder offers nothing and prints nothing.

### VP-4: No color (covers AC-6)

- **Preconditions:** a scratch project on a pseudo-terminal.
- **Expectations:** the flag and the variable give the same bytes.
- **Verified when:** `list`, `show`, `check`, `--help`, `--version`, and `--nope --no-color` print the same with the flag as with `NO_COLOR=1`, and hold no color code.

### VP-5: Help, README and no other change (covers AC-7, AC-8)

- **Preconditions:** the binary built before this work.
- **Expectations:** only the flags' lines are new.
- **Verified when:** the root's and a command's help list both flags, the README describes them, and piped output of the old and the new binary without the flags is the same apart from those help lines.

## Amendments

- 2026-12-23, build: during completion, `-C<dir>` with no space is rewritten to `--dir=<dir>` before cobra reads the line. cobra takes it for a flag still waiting for its value and offered file names.
- 2026-12-23, build: VP-1 uses `edit --body-file`, since `new` has no such flag.
- 2026-12-23, review: a path that is under a file, such as `notes.md/shop`, says `cannot open folder` with the hint `check the path given to -C`.
- 2026-12-23, review: a wrong `-C` folder also stops `diskette help <command>` and `diskette completion <shell>`, since both are commands. Only `--help` and `--version` print anyway.
- 2026-12-23, review: after `-C`, Tab offers folders for `down` and `forget` from the shell's own folder, the same limit as for `--body-file`.
- 2026-12-23, review: `--no-color` is not seen after a flag whose value is exactly `--`, as in `--title -- --no-color`, because the search stops at `--`. AC-6 does not cover that line.
