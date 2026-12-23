# Short flags and examples in the CLI help

`diskette new "Fix login" -t bug -p High -a mara` files a ticket with one-letter flags, `edit` takes the same letters, and every command's `--help` shows commands to copy.

## Decisions

- **Letters only on `new` and `edit`,** where the flags are the ticket's fields. `delete` gets none, so a deletion is never one stray letter.
- **Examples are written beside each command's other help text,** in cobra's `Example` field. One central table was rejected: it is easier to forget when a command changes.
- **Examples use sample values:** the codes `DEV-0001` to `DEV-0003`, the sprint `SPRINT-0001` and the handles `mara` and `claude`. They run in a project that has them.
- **A command with one sensible use gets one example,** such as `import` and `sprint on`.
- **`help` and `completion` get no examples.** cobra generates both, and each shell's `completion` help already shows the commands to copy.
- **`-h` is defined once, on the root, as a global flag,** so every command describes it as `show help`. It is listed under `Global Flags:` in a command's help.
- **Example commands are not painted.** The `Examples:` heading is yellow, as every heading is.

## User Stories

**US-1. As a terminal user**, _I want one-letter flags on `new` and `edit`_, **so that** _filing and changing a ticket is quick to type_. Where: this ticket.

**US-2. As a terminal user**, _I want Tab to complete values after a short flag_, **so that** _short forms lose nothing_. Where: this ticket.

**US-3. As a newcomer**, _I want examples in every command's help_, **so that** _I can copy a working command_. Where: this ticket.

**US-4. As a newcomer**, _I want `diskette --help` to show the first three commands to run_, **so that** _I know where to start_. Where: this ticket.

**US-5. As a reader**, _I want plain wording for `-h` and `-v`_, **so that** _the help reads as one voice_. Where: this ticket.

## Acceptance Criteria

- AC-1: When `new` is run with `-t`, `-p`, `-a`, `-l`, `-s`, `-c` or `-k`, diskette shall do what `--type`, `--priority`, `--assignee`, `--label`, `--sprint`, `--column` and `--key` do. (US-1)
- AC-2: When `edit` is run with `-t`, `-p`, `-a`, `-l` or `-s`, diskette shall do what the long form does, an empty value included. (US-1)
- AC-3: If a command does not take a short flag, then diskette shall print `error: unknown shorthand flag` with the hint to run `--help`, and change nothing. (US-1)
- AC-4: If `-c` is given a folder or `-C` a column, then diskette shall refuse the command and write no ticket. (US-1)
- AC-5: When Tab completes a value after a short flag, or a later word after a short flag with its value attached, as in `-tbug`, diskette shall offer what it offers for the long form. (US-2)
- AC-6: Every command except `help` and `completion` and its shells shall show an `Examples:` section in its `--help`, and each example shall run in a project that has the sample values it names. (US-3)
- AC-7: `diskette --help` shall show `diskette init`, `diskette new "First ticket"` and `diskette serve --open`, in that order. (US-4)
- AC-8: Help shall describe `-h, --help` as `show help` on every command and `-v, --version` as `print the version`. (US-5)
- AC-9: The README's Usage section shall show the short flags. (US-1)

## Design

### Short flags

Each is the second name of the existing flag, so both forms fill the same field and `Changed` sees either. `edit` has no `--column` and no `--key`, so it has no `-c` and no `-k`.

### Examples

An `Example` is one command per line with two spaces before it, as cobra's own usage lines are. The simplest comes first.

```
Examples:
  diskette new "Fix login"
  diskette new "Fix login" -t bug -p High -a mara
  diskette new "Add dark mode" -l web -s current
```

### Tab

cobra completes `-t <Tab>` by itself. With the value attached and a space after it, `-tbug <Tab>`, it reads the last letter as the name of a flag and fails. `completionArgs` already rewrites `-C<dir>` to `--dir=<dir>` for this reason, and now does the same for every short flag of the command that takes a value.

## Verification Plan

### VP-1: Short flags (covers AC-1, AC-2, AC-3, AC-4)

- **Preconditions:** a scratch project with a team, an active sprint and two keys.
- **Expectations:** the short and the long form do the same.
- **Verified when:** two tickets, one made with each form, have the same fields; `edit` with each letter changes its field and an empty value clears it; an unknown letter, `-c ../other` and `-C backlog` each fail with an error and leave no new ticket.

### VP-2: Tab (covers AC-5)

- **Preconditions:** the same project.
- **Expectations:** short and long forms offer the same values.
- **Verified when:** `__complete` prints the same for each letter as for its long form, and `-tbug`, `-Cfolder` and both together before the completed word leave the offered values unchanged.

### VP-3: Examples (covers AC-6, AC-7)

- **Preconditions:** a scratch project with the sample values, and scratch folders for the user's config and state.
- **Expectations:** every example is a real command.
- **Verified when:** a walk over every command finds an `Examples:` section, and each example exits 0, apart from the ones that would open a browser, start a tray or replace the binary, which are read against their flags.

### VP-4: Wording and README (covers AC-8, AC-9)

- **Preconditions:** none.
- **Expectations:** one wording everywhere.
- **Verified when:** no help screen holds `help for` or `version for`, `-h` and `--help` work before and after a command name, and the README shows the short flags.

## Amendments

- 2026-12-23, build: `sprint off` shows `diskette sprint off`, its own use.
- 2026-12-23, build: cobra's own sentences in the help of `help` and `completion` still hold `help for`. VP-4 covers the flag descriptions.
- 2026-12-23, review: the `self-update` example names 0.2.0. Release 0.1.0 has no `self-update`, so installing it would leave a diskette that cannot update itself. Until 0.2.0 is released the line fails and replaces nothing.
- 2026-12-23, review: `diskette --version <command>` and `diskette -v <command>` printed the version and now fail with an unknown flag, since cobra finds the command first. `--version` and `-v` alone are unchanged.
- 2026-12-23, review: `edit -l=` writes a label named `=`, since pflag takes a lone `=` after a letter as the value. `-l ""` clears the labels.
- 2026-12-23, review: the help of `mcp` names its second example in place of repeating the command.
- 2026-12-23, user review: `diskette --version` and `-v` draw the rainbow logo of `serve` above the version, on a terminal that takes color and is wide enough. A pipe, a narrow terminal and `--no-color` get the version line alone, as before.
