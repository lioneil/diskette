# Short flags and examples in the CLI help

**Goal:** one-letter flags on `new` and `edit`, and examples in every command's help.

**Architecture:** the flags are registered with pflag's `P` functions. Each command sets cobra's `Example`. The root defines the help flag once as a persistent flag, and `completionArgs` rewrites an attached short value for the command being completed.

**Tech stack:** Go, `github.com/spf13/cobra` v1.10.2, `github.com/spf13/pflag` v1.0.9.

## Global constraints

- Command output outside help stays as it was.
- Completion prints no error.
- Source, comments and commit messages hold no ticket codes, process words, em dashes or en dashes, and use US spelling. Commits are a Conventional Commits subject only, with no attribution of any kind.

## Code grounding

- Modify: `internal/cli/new.go`, `newCmd`, and `internal/cli/edit.go`, `editCmd`: `StringVarP` and `StringArrayVarP` for the fields that get a letter.
  - Reuse: `--dir` in `root.go` is already registered this way, with `-C`.
  - Tests: none, under Testing effort; VP-1 runs the built binary.
  - Layers: CLI only. The MCP tools and the API take named fields.
- Modify: `internal/cli/root.go`, `Execute`: the root's examples, the help and version flags, and the call to `completionArgs`, after `AddCommand`.
  - Reuse: cobra's `InitDefaultHelpFlag` and `InitDefaultVersionFlag` add a flag only when none exists, so defining them first is enough. Both of cobra's carry `cobra.FlagSetByCobraAnnotation`, which completion reads to stop offering values after `--help`; ours carry it too.
- Modify: `internal/cli/global.go`, `completionArgs`: every short flag with an attached value, beside `-C`.
  - Shared defaults: its one caller is `Execute`.
- Modify: every file in `internal/cli` that builds a visible command: `Example`.
  - Reuse: cobra's usage template prints `Examples:`, and `painter.usage` in `color.go` already paints any heading and leaves the lines of a section it does not know.
- Modify: `README.md`, Usage section.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1, AC-2, AC-3, AC-4, AC-9 | VP-1, VP-4 | Tasks 1 and 3; User Testing Guide |
| US-2 | AC-5 | VP-2 | Task 1; User Testing Guide |
| US-3 | AC-6 | VP-3 | Task 2; User Testing Guide |
| US-4 | AC-7 | VP-3 | Task 2; User Testing Guide |
| US-5 | AC-8 | VP-4 | Task 2; User Testing Guide |

Confidence: high. The failure on an attached value was seen with the current binary; that a persistent help flag behaves as cobra's own is read from its source and is run in Task 2.

## Phase 1: Short flags and examples

### Task 1: Short flags and Tab

**Kind:** core (they write ticket fields)
**Breaking cases:** `edit -a ""` must clear the assignee (targets an empty short value); completing after `-tbug -Cshop` must read the shop's values (targets rewriting only the last or only `-C`).

**Files:**

- Modify: `internal/cli/new.go`, `internal/cli/edit.go`, `internal/cli/global.go`, `internal/cli/root.go`

**Interfaces:**

- Consumes: `func completionArgs(args []string) []string`
- Produces: `func completionArgs(root *cobra.Command, args []string) []string`

- [x] **Step 1: The flags.** On both commands: `type` `t`, `priority` `p`, `assignee` `a`, `label` `l`, `sprint` `s`. On `new` also `column` `c` and `key` `k`. Usage texts stay as they are.
- [x] **Step 2: `completionArgs`.** Find the command the line names with `root.Find` on the arguments after `__complete`, without the word being completed. For each argument before the last, up to `--`: when it is one dash, a letter and more text, and the letter is a short flag of that command or one it inherits, and the flag takes a value (`NoOptDefVal` is empty), write `--<name>=<value>`, with one leading `=` of the value dropped. This covers `-C`, so its special case goes. `Find` gives the root for an unknown command. Update the function's comment.
- [x] **Step 3: Run** `go build -o <scratch>/diskette ./cmd/diskette`, `go vet ./internal/cli`, `gofmt -l internal/cli` and `go test ./internal/cli ./cmd/diskette`, then VP-1 and VP-2.
- [x] **Step 4: Commit** `feat: add short flags to new and edit`.

### Task 2: Examples and wording

**Kind:** peripheral (help text)
**Breaking cases:** `diskette -h new` and `diskette new -h` both print the help of `new`; `diskette --version` still prints the version and the release notice.

**Files:**

- Modify: `internal/cli/root.go` and every file that builds a visible command

- [x] **Step 1: The help and version flags.** Define `help`, short `h`, as a persistent flag of the root with the text `show help`, and `version`, short `v`, as a flag of the root with the text `print the version`, both with cobra's annotation.
- [x] **Step 2: The examples.** Set `Example` on each command to exactly these lines, each with two spaces before it and no newline after the last. `link` and `unlink` share a builder, so theirs are made from `name`.

  ```
  (root)
  diskette init
  diskette new "First ticket"
  diskette serve --open

  init
  diskette init
  diskette init --key DEV --name "My shop"

  import
  diskette import

  new
  diskette new "Fix login"
  diskette new "Fix login" -t bug -p High -a mara
  diskette new "Add dark mode" -l web -s current

  show
  diskette show DEV-0001
  diskette show DEV-0001 --json

  find
  diskette find DEV-0001

  edit
  diskette edit DEV-0001 -p High
  diskette edit DEV-0001 -a mara -s current
  diskette edit DEV-0001 --title "Fix the login form" --points 3

  move
  diskette move DEV-0001 in-progress
  diskette move DEV-0001 todo --index 0

  delete
  diskette delete DEV-0001
  diskette delete DEV-0001 --hard

  list
  diskette list
  diskette list status=in-progress assignee=me
  diskette list sprint=current type=bug

  comment
  diskette comment DEV-0001 "Fixed the login form"
  git log -1 --format=%B | diskette comment DEV-0001 -

  link, unlink
  diskette link DEV-0001 blocks DEV-0002
  diskette link DEV-0001 relates DEV-0003

  doc
  diskette doc DEV-0001 spec
  diskette doc DEV-0001 plan

  renumber
  diskette renumber DEV-0002
  diskette renumber docs/dev/backlog/DEV-0002/DEV-0002-ticket-add-dark-mode.md

  whoami
  diskette whoami
  diskette whoami mara

  team
  diskette team list
  diskette team add mara --name "Mara Silva"

  team list
  diskette team list

  team add
  diskette team add mara --name "Mara Silva"
  diskette team add claude --agent --name Claude

  sprint
  diskette sprint new "Login week"
  diskette sprint add SPRINT-0001 DEV-0001 DEV-0002
  diskette sprint start SPRINT-0001

  sprint new
  diskette sprint new "Login week"
  diskette sprint new "Login week" --goal "Everyone can log in"

  sprint edit
  diskette sprint edit SPRINT-0001 --name "Login week"
  diskette sprint edit current --goal "Everyone can log in"

  sprint start
  diskette sprint start SPRINT-0001

  sprint add
  diskette sprint add SPRINT-0001 DEV-0001
  diskette sprint add current DEV-0001 DEV-0002

  sprint remove
  diskette sprint remove DEV-0001
  diskette sprint remove DEV-0001 DEV-0002

  sprint complete
  diskette sprint complete current

  sprint on
  diskette sprint on

  sprint off
  diskette sprint off

  sprint list
  diskette sprint list

  sprint show
  diskette sprint show current
  diskette sprint show SPRINT-0001

  reindex
  diskette reindex
  diskette reindex --force

  doctor
  diskette doctor
  diskette doctor --fix

  check
  diskette check

  serve
  diskette serve
  diskette serve --open
  diskette serve --port 8080

  up
  diskette up
  diskette up --open
  diskette up --no-tray

  boards
  diskette boards
  diskette boards --all

  down
  diskette down
  diskette down 7700
  diskette down --all

  forget
  diskette forget
  diskette forget ~/projects/shop

  tray
  diskette tray
  diskette tray --login on

  mcp
  diskette mcp --as claude
  claude mcp add diskette -- diskette mcp --as claude

  mcp token
  diskette mcp token claude
  diskette mcp token claude --rotate

  self-update
  diskette self-update
  diskette self-update --version 0.2.0
  ```

  The first line of each block above names the command and is not part of its text. The hidden commands get none.
- [x] **Step 3: Run** the checks of Task 1, then VP-3 and the wording part of VP-4. An example that fails is reported with its error and a proposed replacement.
- [x] **Step 4: Commit** `feat: show examples in every command's help`.

### Task 3: The README

**Kind:** peripheral (docs)
**Breaking cases:** N/A: text only.

Covered by: VP-4.

**Files:**

- Modify: `README.md`, Usage section

- [x] **Step 1: Write it.** After the paragraph on reserving codes and before `List the tickets:`, one sentence that `new` and `edit` take a ticket's fields as flags, many with a one-letter form, and this block:

  ```bash
  diskette new "Fix the login form" -t bug -p High -l web
  ```

  The list shown after `diskette list` holds one ticket, so check that it still follows from the commands above it, and add the second row, copied from a real run, if it does not.
- [x] **Step 2: Commit** `docs: show the short flags in the README`.

### Testing

- [x] **Unit** · N/A: Testing effort adds no test here. The existing suite covers the commands and the painted help.
- [x] **Feature** · N/A: the built binary is run by hand.
- [x] **Verification** · Spec VP-1 to VP-4.

##### Manual *(covers VP-1, VP-2, VP-3, VP-4)*

1. Build the branch as a binary in a scratch folder.
2. Set `XDG_STATE_HOME`, `XDG_DATA_HOME`, `XDG_CONFIG_HOME` and `XDG_CACHE_HOME` to scratch folders for every run, so the real boards and settings are left alone.
3. Run VP-1's commands in a scratch git project with the keys DEV and WEB, the handles `mara` and `claude`, and an active sprint. Compare the fields of the two tickets.
4. Run `__complete` with VP-2's lines, short and long, and compare.
5. Run VP-3's walk: a script reads each command's help, fails on one with no `Examples:`, and runs each example in a fresh copy of the project prepared for it. `serve`, `up --no-tray`, `boards` and `down` run on free ports with only the script's own boards; `--open`, `tray`, `self-update`, plain `up` and `claude mcp add` are read only.
6. Search every help screen for `help for` and `version for`.
7. Stop every board the script started and delete the scratch folders.

## User Testing Guide

*Rehearsed 2026-12-23: driven once, every step matched; steps 3 and 8 reworded to the output the drive showed.*
*Needs you: nothing.*

### Setup

Everything is ready: this branch's build is installed as `diskette`, and the demo project has two people, an active sprint and three tickets. To make the demo afresh, from any folder:

```bash
python3 /tmp/claude-1000/s/514520887544/scratchpad/short-demo-setup.py
```

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4)*

1. Open a terminal and go to the demo project. Every later step runs there:

   ```bash
   cd /tmp/claude-1000/s/514520887544/scratchpad/short-demo
   ```

2. Print the help. Expect an `Examples:` section with `diskette init`, `diskette new "First ticket"` and `diskette serve --open`, `show help` beside `-h`, and `print the version` beside `-v`:

   ```bash
   diskette --help
   ```

3. Print the help of `new`. Expect three examples, and under `Flags:` a letter beside seven of the ten:

   ```bash
   diskette new --help
   ```

4. File a bug with short flags. Expect `DEV-0004` and the path of its file:

   ```bash
   diskette new "Fix the logout link" -t bug -p High -a mara -l web -s current
   ```

5. Show it. Expect type `bug`, priority `High`, assignee `mara`, label `web` and sprint `SPRINT-0001`:

   ```bash
   diskette show DEV-0004
   ```

6. Change two fields. Expect one line with the code and the path:

   ```bash
   diskette edit DEV-0004 -p Low -a claude
   ```

7. Show it again. Expect priority `Low` and assignee `claude`:

   ```bash
   diskette show DEV-0004
   ```

8. Type this line without pressing Enter, with a space at its end, then press Tab twice. Expect `Critical`, `High`, `Medium`, `Low` and `Trivial`. Press Ctrl+C after it:

   ```bash
   diskette edit DEV-0004 -tbug -p 
   ```

9. Give a folder to `-c`, the column flag, as if it were `-C`. Expect an ERROR block about the column:

   ```bash
   diskette new "Slip" -c ../other
   ```

10. List the tickets. Expect four, with no `Slip`:

    ```bash
    diskette list
    ```

11. Use a letter that `edit` does not have. Expect an ERROR block that names the unknown shorthand flag, and the hint to run `diskette edit --help`:

    ```bash
    diskette edit DEV-0004 -k WEB
    ```

### Cleanup

Nothing to undo: the demo project is separate from every real one. To remove it, from any folder:

```bash
rm -r /tmp/claude-1000/s/514520887544/scratchpad/short-demo
```
