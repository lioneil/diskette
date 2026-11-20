# Create tickets under several keys in one project

A project can list several keys, such as DEV and ABC, with one of them the default. Whoever files a ticket picks its key from the CLI, an MCP tool, the API or the board's New ticket modal, and the ticket takes that key's next code, so DEV-0177 and ABC-0001 can follow each other on one board and one sprint plan. Each key keeps its own counter in `.diskette/sequence`, `diskette check` and `diskette doctor --fix` keep every counter right, `diskette renumber` keeps a ticket's key, and `diskette import` accepts a tracker whose codes use any of the project's keys. A project with one key sees no change.

## Decisions

- **The key is picked per ticket, for any purpose.** Whoever files the ticket picks its key; diskette does not ask what a key stands for. Rejected: a key that follows the ticket's type through a type-to-key map, which ties every key to one use.
- **`project.key` stays the default, and `project.keys` lists every key.** When `project.keys` is absent, the keys are `[project.key]`, so every existing config stays valid. Rejected: a list of the extra keys only, which reads as if those were all the keys.
- **One counter per key, in the one `.diskette/sequence` file.** A bare number, today's format, is the counter of `project.key`. Once the project lists a second key, the file holds one `KEY N` line per key from its next write, so changing the default later points no counter at the wrong key. Rejected: one file per key (`.diskette/sequence-ABC`), where changing the default makes `.diskette/sequence` count a different key; and one shared counter (DEV-0176, then ABC-0177), which leaves gaps in every key and clashes with imported codes.
- **SPRINT is refused as a key.** Sprint codes use the `SPRINT-` prefix (`SprintPrefix` in `internal/store/sprint.go`), so a ticket key of SPRINT would make codes such as SPRINT-0005 name a ticket and a sprint at once.
- **No key filter.** The board and the Planning page search match the code (`matchesText` in `web/src/composables/useTicketMatch.js`), so searching `ABC-` narrows either to one key. `diskette list` gains no key term.
- **The modal starts at the default key on each open.** It remembers no last key, as it remembers no last type.
- **Renumber keeps a project key.** A ticket under one of the project's keys takes that key's next code; moving a ticket to another key stays out of scope.
- **Settings shows the keys read-only.** The Settings modal's This board section shows what `diskette serve` read at start, and the board edits no config.
- **Documentation is the help and the tool text.** The README has no config or usage section (its headings are Diskette, Building and Why Go), so `project.keys` is documented in `diskette init --help`, `diskette new --help`, the MCP `ticket_create` field text and the refusal's hint.

## User Stories

**US-1. As a project maintainer**, _I want to list several keys in `.diskette/config.yml` with one as the default_, **so that** _new tickets keep the default and the other keys are allowed_. Where: this ticket.

**US-2. As a CLI user**, _I want a `--key` flag on `diskette new`, such as ABC_, **so that** _the ticket gets ABC's next code_. Where: this ticket.

**US-3. As an agent**, _I want a `key` field on the MCP `ticket_create` tool and on `POST /api/v1/tickets`_, **so that** _I can file under any of the project's keys_. Where: this ticket.

**US-4. As someone filing from the board**, _I want a Key field in the New ticket modal when the project has more than one key, starting at the default_, **so that** _I pick the key as I pick the type_. Where: this ticket.

**US-5. As anyone filing**, _I want a key that is not one of the project's keys refused, with a hint naming `project.keys`_, **so that** _a typo never mints a stray code_. Where: this ticket.

**US-6. As someone importing a tracker**, _I want `diskette import` to accept codes under any of the project's keys_, **so that** _the tickets keep their codes_. Where: this ticket.

**US-7. As a maintainer**, _I want `diskette check` and `diskette doctor --fix` to keep each key's counter right, and `diskette renumber` to keep a ticket's key_, **so that** _a duplicate ABC-0005 becomes ABC-0013, never DEV-0177_. Where: this ticket.

**US-8. As a board user**, _I want the Settings modal to show the project's keys and the default_, **so that** _I know which keys I can file under_. Where: this ticket.

**US-9. As a board user**, _I want to narrow the board to one key_, **so that** _I see one area's tickets_. Where: exists: `matchesText` in `web/src/composables/useTicketMatch.js` matches the code, for the board and the Planning page.

## Acceptance Criteria

- AC-1: Where `project.keys` is absent, `GET /api/v1/meta` shall return `project.key` as both `key` and the one item of `keys`. (US-1)
- AC-2: Where `project.keys` is set, `GET /api/v1/meta` shall return the listed keys in their listed order as `keys`, and `project.key` as `key`. (US-1, US-8)
- AC-3: If `project.keys` leaves out `project.key`, repeats a key, or holds a key that is not 2 to 10 capital letters or digits starting with a letter, then loading the config shall fail with a message that starts "config.yml project.keys:" and names the problem. (US-1)
- AC-4: If `project.key` or a key in `project.keys` is SPRINT, then loading the config shall fail with the message "SPRINT is reserved for sprint codes". (US-1)
- AC-5: If `diskette init` runs with the key SPRINT, then it shall refuse it with the message "SPRINT is reserved for sprint codes" before writing any file. (US-1)
- AC-6: When `diskette new` runs with the `--key` flag set to ABC and ABC is one of the project's keys, the CLI shall create the ticket with ABC's next code. (US-2)
- AC-7: When `diskette new` runs without `--key`, the CLI shall create the ticket with the default key's next code. (US-2)
- AC-8: When the MCP `ticket_create` tool gets a `key` that is one of the project's keys, the tool shall create the ticket with that key's next code. (US-3)
- AC-9: When `POST /api/v1/tickets` gets a `key` that is one of the project's keys, the API shall create the ticket with that key's next code. (US-3)
- AC-10: When the MCP `ticket_create` tool or `POST /api/v1/tickets` gets no `key`, it shall create the ticket with the default key's next code. (US-3)
- AC-11: If a create names a key that is not one of the project's keys, then the CLI, the MCP tool and the API shall refuse it with the message "ABC is not a key of this project" and a hint that names the project's keys and `project.keys` in `.diskette/config.yml`. (US-5)
- AC-12: When a ticket is created under a key, diskette shall give it the first code above that key's counter that no ticket uses, and store that number as the key's counter. (US-2, US-3, US-4)
- AC-13: Diskette shall read a bare number in `.diskette/sequence` as the counter of `project.key`. (US-1)
- AC-14: While the project has one key and `.diskette/sequence` holds a counter for that key only, diskette shall write it as a bare number followed by a newline, as today. (US-1)
- AC-15: While the project has more than one key, or `.diskette/sequence` holds a counter for a key other than `project.key`, diskette shall write `.diskette/sequence` as one `KEY N` line per key, the project's keys first in their listed order. (US-1)
- AC-16: When `diskette check` runs, it shall report a `sequence` problem for each key whose counter is below that key's highest `KEY-<digits>` code. (US-7)
- AC-17: When `diskette doctor --fix` repairs a `sequence` problem, it shall raise only that key's counter, to the number of the code the problem names. (US-7)
- AC-18: When `diskette renumber` gives a new code to a ticket whose key is one of the project's keys, it shall take that key's next code. (US-7)
- AC-19: When `diskette renumber` gives a new code to a ticket whose key is not one of the project's keys, it shall take the default key's next code, as today. (US-7)
- AC-20: When `diskette import` runs in an empty project whose keys include the tracker's code prefix, it shall import the tickets with their codes. (US-6)
- AC-21: If `diskette import` runs in a project whose keys do not include the tracker's code prefix, then it shall refuse before writing any file, with a message that names the project's keys and the tracker's prefix. (US-6)
- AC-22: Where the project has more than one key, the New ticket modal shall show a Key field labelled Key that lists every key and is set to the default key each time the modal opens. (US-4)
- AC-23: Where the project has one key, the New ticket modal shall show no Key field. (US-4)
- AC-24: When the user creates a ticket from the New ticket modal with the Key field set to ABC, the board shall create the ticket with ABC's next code. (US-4)
- AC-25: While the closed Key field has focus, when the user presses Up or Down, the field shall change to the previous or next key without opening its menu. (US-4)
- AC-26: While the window is 390 px wide, the New ticket modal with the Key field shall stack its fields in one column with no sideways page scroll. (US-4)
- AC-27: Where the project has more than one key, the Settings modal's This board section shall list every key and name the default one. (US-8)
- AC-28: When a ticket is created under a key other than the default from the CLI, the board shall show its card without a reload. (US-2)
- AC-29: If a create is refused for its key, then diskette shall leave the ticket files and `.diskette/sequence` as they were. (US-5)
- AC-30: When `diskette import` imports tickets under one of the project's keys, it shall raise that key's counter to the highest of its imported codes and the tracker's `_sequence`. (US-6)
- AC-31: If `.diskette/sequence` holds a line that is neither a bare number nor a `KEY N` line, then `diskette check` shall read every counter as 0 and report a `sequence` problem for each key with codes, as it did before keys. (US-7)

## Design

### Config keys

`Project` in `internal/config/config.go` gains a `Keys` list, read from `project.keys` and left out of the file when empty. Two helpers read it: `Keys` returns that list when it is set, else `project.key` alone; `HasKey` reports whether a key is one of them. `Validate` checks every key against `keyPattern`, refuses a repeated key, refuses `project.keys` without `project.key`, and refuses SPRINT in either field (AC-3, AC-4). `InitAt` refuses the key SPRINT before it writes anything (AC-5) and writes no `keys`, so a new project has one key as today.

Tests extend `internal/config/config_test.go`: a config without `keys`, one with two keys, and one per refusal.

### Sequence file

One helper reads and writes `.diskette/sequence` for every caller, so the format is parsed in one place. Reading returns a counter per key: a bare number counts for `project.key` (AC-13), and a `KEY N` line counts for that key. A missing file or a missing key reads as 0, since minting already skips codes in use. A line that is neither form is an error naming the file, as `mint` reports an unreadable number today. Writing keeps the bare number while the project has one key and the only counter is its own (AC-14), and otherwise writes one `KEY N` line per key (AC-15): the project's keys in their listed order, then any other key the file held, in alphabetical order, so a key taken out of the config keeps its counter for when it returns. A bare number is read as the counter of `project.key`, so a default changed in the same edit that adds the second key takes over the old default's count; once the file has been written with several keys, every counter names its key.

The callers are `mint` in `internal/domain/create.go`, `sequence` and `highest` in `internal/health/health.go`, `raise` in `internal/health/fix.go`, the importer's `sequence` in `internal/importer/importer.go`, and `InitAt`, which keeps writing `0`.

Tests cover both formats on read, the bare and keyed forms on write, the order of the lines, a missing file, and an unreadable line.

### Create and mint

`NewTicket` in `internal/domain/create.go` gains `Key`. `Create` sets an empty key to `project.key`, and refuses a key `HasKey` rejects with a `fail.Validation` error (AC-11):

```
error: ABC is not a key of this project
hint: this project's keys are DEV and XYZ; add ABC to project.keys in .diskette/config.yml
```

With one key, the hint reads:

```
hint: this project's key is DEV; list DEV and ABC under project.keys in .diskette/config.yml
```

The check runs inside `mutate` with the other field checks, before the counter is read, so a refusal writes nothing (AC-29). `mint` takes the key, reads the counters, steps the key's counter until a code is free, and writes the counters back (AC-12). Creating a ticket costs one more small file parse than today.

Tests extend the existing create tests in `internal/domain`: a create under each key, the default, a refusal that leaves `.diskette/sequence` unchanged, and two keys counting apart.

### Renumber

`freeCode` in `internal/domain/renumber.go` calls `mint` today. It passes the old code's key when `HasKey` accepts it (AC-18), and `project.key` otherwise (AC-19). A legacy code such as ABC-20260703-024622a counts as key ABC. `diskette doctor --fix` reaches the same function for a duplicate, so it keeps the key too.

Tests extend the renumber tests: a duplicate under a second key, and a foreign key.

### Check and fix

The `sequence` check in `internal/health/health.go` runs `highest` once per key in `Keys` and reports each key whose counter is below its highest code (AC-16). A file with an unreadable line reads as no counters, so every key with codes is reported and the fix rewrites the file from its readable lines (AC-31); any other read error is returned, as before. With one key the message stays as today, and with several it names the key:

```
.diskette/sequence is 170, below DEV-0176
.diskette/sequence has ABC at 3, below ABC-0012
```

 `raise` in `internal/health/fix.go` takes the key from the code the problem names and sets only that key's counter (AC-17); its message names the key when the project has several.

Tests extend `internal/health`: a low counter under a second key, a fix that leaves the other key's counter, and the one-key messages unchanged.

### Import

`Run` in `internal/importer/importer.go` accepts the tracker's prefix when `HasKey` does (AC-20), in place of the equality check with `project.key`. Its refusal names the keys; with one key it stays as today, and with several it names them all (AC-21):

```
the project key is DEV but the tracker codes start with XYZ
the project keys are DEV and ABC but the tracker codes start with XYZ
```

 The plan's `sequence` raises the prefix's counter through the sequence helper (AC-30). Without a config, import initialises the project with the tracker's prefix as today, and `checkEmpty` still allows one import, into a project with no tickets.

Tests extend the importer tests: an import whose prefix is a second key, and the refusal with several keys.

### CLI, MCP and API

- The short description of `diskette new` reads "Create a ticket under the default key, or the one --key names, in the first column, or the one --column names".
- `diskette new` gains `--key`, and `diskette init`'s `--key` help changes; the help lines read, in that order:

  ```
  the key the code starts with, one of project.keys in .diskette/config.yml (default project.key)
  the default key that new codes start with, such as DEV; list more under project.keys in .diskette/config.yml
  ```

- The MCP `ticket_create` arguments in `internal/mcpserver/tools.go` gain `key`, with this field text:

  ```
  the key the code starts with, one of the project's keys; the default key when left out
  ```

- `createRequest` in `internal/httpserver/writes.go` gains `key`, passed to `Create`.
- `api.Meta` gains `Keys`, sent as `keys` and filled from the config's `Keys` in `internal/httpserver/api.go`; `Key` stays `project.key` (AC-1, AC-2).

The read-only board is unchanged: a viewer without write access opens no New ticket modal, and the server refuses a create with `forbidden` as today.

Tests extend the MCP and HTTP create tests with a key, no key and an unknown key, and the meta test with `keys`.

### New ticket modal

`useNewTicketModal` in `web/src/composables/useNewTicketModal.js` gains a `key` field set to `meta.key` on each `open` (AC-22), a `key` menu built from `meta.keys` with the chosen key checked, and sends `key` in the create fields when the project has more than one key (AC-24). `NewTicketModal.vue` builds its `rows` from the keys: with more than one key, the Key `SelectField` joins the Epic row, so Epic and Key share the last row and Key is the last field in the Tab order; with one key the Epic row stays alone and no Key field renders (AC-23). The field reuses `SelectField`, whose closed button steps the choice with Up and Down and announces the new value (AC-25), and the modal's `Grid` already stacks its rows at the phone width (AC-26). No new component, class or icon.

Tests extend the `useNewTicketModal` tests: the key resets on open, the menu lists `meta.keys`, and the create fields include `key` only with several keys.

### Settings modal

The This board section of `SettingsModal.vue` reads "Diskette, key DEV" today. With more than one key it reads "Diskette, keys DEV (default) and ABC" (AC-27); with one key it is unchanged. The Brand badge keeps showing `meta.key`.

### Mockup

A static mockup of the New ticket modal with the Key field, at 1440 px and 390 px in both themes, and of the Settings line, is built first under the ticket's `progress/mockup/`, and the user reviews it before the Vue work starts. The Go, CLI, MCP and API work proceeds alongside it.

## Verification Plan

### VP-1: Config keys (covers AC-1, AC-2, AC-3, AC-4, AC-5)

- **Preconditions:** a scratch project made with `diskette init` and the key DEV, and a copy whose `project.keys` lists DEV and ABC.
- **Expectations:** the meta route reports the keys; each bad `project.keys` and each SPRINT key is refused with its message; `diskette init` with the key SPRINT makes nothing.
- **Verified when:** the meta route returns key DEV and keys holding DEV alone for the first project, and keys DEV then ABC for the second; every refusal prints the message the criterion names and exits 2.

### VP-2: Create from the CLI (covers AC-6, AC-7, AC-11, AC-12, AC-29)

- **Preconditions:** the scratch project with keys DEV and ABC, a DEV ticket already filed, and a sequence of 1.
- **Expectations:** `diskette new` with the key ABC files ABC-0001, a plain `diskette new` files DEV-0002, and the key XYZ is refused with nothing written.
- **Verified when:** the printed codes are ABC-0001 and DEV-0002, the sequence holds "DEV 2" and "ABC 1" on two lines, and after the refusal the ticket count and the sequence are unchanged.

### VP-3: Create from MCP and the API (covers AC-8, AC-9, AC-10, AC-11, AC-29)

- **Preconditions:** the two-key scratch project served with `diskette serve`, and its MCP server.
- **Expectations:** a create with the key ABC, one with no key and one with the key XYZ behave on both paths as on the CLI.
- **Verified when:** each path returns an ABC code, a DEV code, and a validation error whose message is "XYZ is not a key of this project", and the Go tests for both paths pass.

### VP-4: Sequence file (covers AC-12, AC-13, AC-14, AC-15)

- **Preconditions:** a one-key project with a sequence of 176, and the two-key project.
- **Expectations:** the one-key project keeps a bare number after a create; the first create under ABC rewrites the file in the keyed form, the project's keys in order.
- **Verified when:** the one-key file reads 177 and a newline after one create, and the two-key file reads "DEV 176" then "ABC 1" after an ABC create; the sequence helper's tests pass.

### VP-5: Check and fix (covers AC-16, AC-17, AC-31)

- **Preconditions:** the two-key project with ABC-0012 on disk and a sequence holding "DEV 2" and "ABC 3".
- **Expectations:** the check reports ABC's counter only; the fix raises ABC and keeps DEV.
- **Verified when:** `diskette check` prints one `sequence` problem naming ABC-0012 and exits 1, and after `diskette doctor --fix` the sequence holds "DEV 2" and "ABC 12" and `diskette check` prints "no problems"; and a sequence file holding git conflict markers is reported by `diskette check` and rewritten by `diskette doctor --fix`, after which `diskette new` succeeds.

### VP-6: Renumber keeps the key (covers AC-18, AC-19)

- **Preconditions:** the two-key project with two ticket files sharing the code ABC-0005, and one hand-written XYZ-0001 ticket.
- **Expectations:** the later ABC-0005 takes ABC's next code; XYZ-0001 takes DEV's next code.
- **Verified when:** `diskette doctor --fix` reports the duplicate renumbered to an ABC code, and `diskette renumber` on XYZ-0001 prints a DEV code.

### VP-7: Import (covers AC-20, AC-21, AC-30)

- **Preconditions:** a tracker layout whose codes start with ABC, copied into an empty project with keys DEV and ABC, and into an empty project with keys DEV and XYZ.
- **Expectations:** the first import keeps the ABC codes and raises ABC's counter; the second is refused with nothing written.
- **Verified when:** after the first import, `diskette list` with `--all` shows the ABC codes and the sequence holds ABC's highest number; the second prints "the project keys are DEV and XYZ but the tracker codes start with ABC" and the project has no tickets.

### VP-8: New ticket modal (covers AC-22, AC-23, AC-24, AC-25, AC-26)

- **Preconditions:** the two-key project and a one-key project served with `diskette serve`, in a real browser, after the user approved the mockup.
- **Expectations:** the two-key board's modal shows Key beside Epic, set to DEV on every open; Up and Down step it on the closed field; a create with ABC files an ABC code; at 390 px the fields stack; the one-key board's modal shows no Key field.
- **Verified when:** each expectation is seen in the browser in both themes, with hover, focus and the open menu checked, the page has no sideways scroll at 390 px, and the `useNewTicketModal` tests pass.

### VP-9: Settings (covers AC-27)

- **Preconditions:** the two-key project and the one-key project, served.
- **Expectations:** the This board section names both keys and the default on the first, and is unchanged on the second.
- **Verified when:** the section reads "Diskette, keys DEV (default) and ABC" on the two-key board and "Diskette, key DEV" on the one-key board.

### VP-10: Live update (covers AC-28)

- **Preconditions:** the two-key board open in a browser.
- **Expectations:** a ticket filed with `diskette new` and the key ABC in a terminal appears on the board.
- **Verified when:** the ABC card shows in its lane within a few seconds, with no reload.

## Amendments

- 2026-11-20, planning: VP-3 and VP-8 changed from "served with `diskette serve --allow-writes`" to "served with `diskette serve`". The flag opens writes to other devices only together with `--host`; this machine writes without it.
- 2026-11-20, implementation: VP-1 changed from "exits 1" to "exits 2". `ExitCode` in `internal/fail/fail.go` gives every validation error exit code 2.
- 2026-11-20, review: AC-14 changed from "While `.diskette/sequence` holds a counter for `project.key` only" to "While the project has one key and `.diskette/sequence` holds a counter for that key only", and AC-15 from "When a counter for a key other than `project.key` is stored" to "While the project has more than one key, or `.diskette/sequence` holds a counter for a key other than `project.key`". A bare file read after the default key changed gave the old default's count to the new one; writing the keyed form as soon as a second key is listed narrows that to an edit that adds a key and changes the default at once.
- 2026-11-20, review: AC-31 added, and VP-5 covers it. The check ignored a sequence file it could not parse, such as one with git conflict markers, and reported nothing while `diskette new` refused the file; before keys the check reported it and the fix rewrote it.
