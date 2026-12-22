# Complete commands and codes in the shell

`diskette completion bash|zsh|fish|powershell` prints a script that makes Tab complete diskette in that shell: its commands and flags anywhere, and, inside a project, the ticket codes, columns, handles, sprints and other values each command takes. Tab prints no error and changes no ticket file.

## Decisions

- **Cobra's own `completion` command is turned on.** It has the four shells and a help page for each that says where the script goes. A command written by hand was rejected: it would repeat the same help text and generators.
- **The values come from Go functions that every shell shares,** in one file, `internal/cli/complete.go`. A hand-written script for each shell was rejected: four scripts would need every later change.
- **Open tickets come first, and the others only when no open code matches.** The offer is the tickets in columns that are neither resolved nor hidden, in board order. When none of them starts with the typed text, the resolved and hidden ones that do are offered. Offering every ticket each time was rejected: this repository has over 200, and a bare Tab would list them all.
- **A command offers only the sprints it accepts,** and `current` only while a sprint is active.
- **Tab reads the index without refreshing it, except when the index lists no ticket.** A fresh clone has no index, so the first Tab builds it. Refreshing on every Tab was rejected: a refresh takes the index's write lock and reads the state of every ticket file.
- **Tab waits at most 50 milliseconds for a locked index,** as `userdb.OpenBriefly` does for the user database, where a command waits up to 5 seconds.

## User Stories

**US-1. As a user at a terminal**, _I want `diskette completion <shell>` and help on where its script goes_, **so that** _I can turn completion on_. Where: this ticket.

**US-2. As a user at a terminal**, _I want Tab to complete commands and flags_, **so that** _I read `--help` less often_. Where: this ticket.

**US-3. As a user at a terminal**, _I want Tab to list ticket codes with their titles_, **so that** _I never look a code up_. Where: this ticket.

**US-4. As a user at a terminal**, _I want Tab to complete every other value the project defines_, **so that** _I make no typos in columns, handles, sprints, types, priorities, labels and keys_. Where: this ticket.

**US-5. As a user at a terminal**, _I want Tab to be quick and silent, outside a project too_, **so that** _it never interrupts my typing_. Where: this ticket.

**US-6. As a user at a terminal**, _I want to turn completion off_, **so that** _Tab does what it did before_. Where: N/A: the user removes the script or the profile line they added.

## Acceptance Criteria

- AC-1: When `diskette completion bash`, `zsh`, `fish` or `powershell` runs, diskette shall print a script that, loaded in that shell, completes `diskette mo<Tab>` to `diskette move`. (US-1, US-2)
- AC-2: When Tab is pressed where a command takes a ticket code, diskette shall offer the open tickets whose codes start with the typed text, in board order, each with its title as the description. (US-3)
- AC-3: If no open ticket's code starts with the typed text, then diskette shall offer the resolved and hidden tickets whose codes do. (US-3)
- AC-4: When Tab is pressed for `move`'s second argument or `--column`, diskette shall offer the project's columns in workflow order. (US-4)
- AC-5: When Tab is pressed for `--assignee`, `whoami`, `mcp --as` or `mcp token`, diskette shall offer the team's handles with their names. (US-4)
- AC-6: When Tab is pressed where a command takes a sprint, diskette shall offer the sprints that command accepts, with their names: the active and planned ones for `--sprint` and `sprint add`, the planned ones for `sprint start`, the active one for `sprint complete`, and every one for `sprint show` and `sprint edit`. It shall offer `current` as well while a sprint is active, except for `sprint start`. (US-4)
- AC-7: When Tab is pressed for `--type`, `--priority`, `--key`, `--label`, `--parent`, a link kind or `doc`'s kind, diskette shall offer the project's types, the five priorities, the project's keys, the labels in use, the epics, the three link kinds, or `spec`, `plan` and the document kinds in use. (US-4)
- AC-8: When Tab is pressed for a `list` term, diskette shall offer the query keys followed by `=`, with no space after them, and after a key and `=` the values of that key. (US-4)
- AC-9: While the working directory is in no project, or a project file cannot be read, diskette shall offer commands and flags, offer nothing for a value, and print nothing on the terminal. (US-5)
- AC-10: When the index lists no ticket, diskette shall build it before it offers codes. While the index lists tickets, a Tab shall not refresh it. (US-3, US-5)
- AC-11: If another process has the index locked, then diskette shall offer nothing that needs the index, within 200 milliseconds. (US-5)
- AC-12: Diskette shall offer file names only for `edit --body-file` and for `renumber` when no code matches, and folder names only for `down` and `forget`. (US-5)

## Design

### The completion command

`Execute` in `internal/cli/root.go` stops disabling cobra's default command, and sets the root's default directive to "no file names", which every command inherits. The flags and arguments that take a path ask for file or folder names themselves.

### The values

`internal/cli/complete.go` holds one function per kind of value, each with the signature cobra calls for arguments and flags, and a helper that picks a function by the position of the argument. Each command's constructor names the functions it uses. A code already typed on the same command line is not offered again. `sprint add` leaves out epics, which cannot join a sprint, and `sprint remove` offers only the tickets in a sprint that is not closed.

Columns, types, keys and handles need only the config, so they work without the index. Sprints are read from their files through a new method on `domain.Service` that writes nothing; `Service.Sprints` cannot be used, because it takes the lock and may log a scope change.

### The index

`internal/index` gains an open with a short wait for a lock, used only by completion. The first read that finds no ticket refreshes the index once.

### Errors

Every failure returns no values and the "no file names" directive. Cobra writes one line about the directive to stderr, which all four generated scripts discard.

### Documentation

The README's Installation section gains one setup line per shell. `diskette completion <shell> --help` is cobra's text.

## Verification Plan

### VP-1: Four shells (covers AC-1)

- **Preconditions:** bash with bash-completion, zsh, fish and PowerShell, each with its script loaded from the built binary. A shell this machine lacks runs in a container.
- **Expectations:** Tab completes a command name in each.
- **Verified when:** `diskette mo<Tab>` becomes `diskette move` in each shell. A shell that could not be run is reported as unchecked.

### VP-2: Codes (covers AC-2, AC-3, AC-10)

- **Preconditions:** a scratch project with open, done and archived tickets, and a copy of it with no index file.
- **Expectations:** open codes with titles in board order, a done or archived code only when no open one matches, and codes on the first Tab without an index.
- **Verified when:** the offered codes match `diskette list` for the open columns, the full code of a done ticket is offered, and the copy offers the same codes. A ticket file added by hand is offered only after a command has refreshed the index.

### VP-3: Values (covers AC-4, AC-5, AC-6, AC-7, AC-8, AC-12)

- **Preconditions:** the scratch project with a team, labels, an epic, two keys, and a closed, an active and a planned sprint.
- **Expectations:** each argument and flag offers its own values in the stated order.
- **Verified when:** the offer for every argument and flag the criteria name matches the project's files, `list status=<Tab>` completes in bash, and `current` is gone once no sprint is active.

### VP-4: Quick and silent (covers AC-9, AC-11)

- **Preconditions:** a folder outside any project, a project with a broken `config.yml`, a project whose index another process holds locked, and this repository.
- **Expectations:** no values, no output on the terminal, and no wait.
- **Verified when:** Tab in the first three offers no value and leaves the command line as typed, the locked one answers within 200 milliseconds, and a code Tab in this repository answers within 100 milliseconds.

## Amendments

- 2026-12-22, review: AC-12 has one exception. After a flag that does not parse, such as `move --index abc`, cobra returns its own directive and the shell offers file names. Changing that would mean replacing cobra's completion command.
- 2026-12-22, review: AC-13 added at the user's request: When several diskette processes start together on an index of another schema version, or a corrupt one, diskette shall rebuild it once and every command shall succeed. Before, each process that found such an index deleted it without a lock, and one could delete the new file another was using, which failed with `disk I/O error (5898)`. Opening and rebuilding now hold a lock on `.diskette/state.sqlite.lock`, which every project's `.gitignore` already covers. The old file is still deleted and not altered in place, so a board running an older version keeps working on its own open copy. Covered by VP-5: with an old-schema index and then a corrupt one, six commands and four Tabs started together 25 times leave no failed command and a complete `diskette list`.
- 2026-12-22, review: `diskette completion` starts no check for a newer release, because a shell runs it each time it starts.
- 2026-12-22, review: `doc`'s kind still offers `spec` and `plan` when the kinds in use cannot be read, as after a ticket folder moved without a refresh of the index.
