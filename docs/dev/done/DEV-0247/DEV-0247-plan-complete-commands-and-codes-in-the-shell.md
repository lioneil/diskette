# Complete commands and codes in the shell

**Goal:** Tab completes diskette's commands, flags and project values in bash, zsh, fish and PowerShell.

**Architecture:** Cobra's default `completion` command prints the scripts, which call the binary's hidden `__complete` command on each Tab. `internal/cli/complete.go` holds one function per kind of value, and each command's constructor names the ones it uses. Values come from the config and from the index opened with a short wait and no refresh.

**Tech stack:** Go, `github.com/spf13/cobra` v1.10.2, SQLite through `internal/index`.

## Global constraints

- Completion prints nothing the user sees on an error: a failure returns no values with `cobra.ShellCompDirectiveNoFileComp`.
- Completion never refreshes an index that lists a ticket, takes no repo lock and writes no ticket, sprint or config file.
- A locked index makes completion give up within 200 milliseconds.
- No automated test is added: the work meets none of the cases under Testing effort in `CLAUDE.md`. An existing assertion that the work makes false is corrected.
- Source, comments and commit messages hold no ticket codes, process words, em dashes or en dashes, and use US spelling. Commits are a Conventional Commits subject only, with no attribution of any kind.

## Code grounding

- Create: `internal/cli/complete.go`: the completion functions and the helpers that pick one by argument position.
  - Reuse: `config.Find` for the project, `Service.List` for tickets with labels, `Config.Keys`, `Config.StartedColumns`' neighbors `IsResolved` and `IsHidden` for open columns, `Service.DocKinds` for document kinds, `store.LinkKinds`, `index.QueryKeys`. `app.service` in `internal/cli/root.go` is not used, because it opens the index with a 5-second wait.
  - Tests: none; covered by the User Testing Guide.
  - Layers: CLI only. The API, MCP tools and web board do not change: completion exists for a shell.
- Modify: `internal/cli/root.go`, `Execute`: remove `root.CompletionOptions.DisableDefaultCmd = true`, set the inherited default directive.
- Modify: `internal/cli/move.go`, `new.go`, `edit.go`, `show.go`, `find.go`, `comment.go`, `link.go`, `delete.go`, `renumber.go`, `doc.go`, `list.go`, `whoami.go`, `mcp.go`, `sprint.go`, `boards.go`: name the completion function of each argument and flag.
- Modify: `internal/index/index.go`, `Open`, `open`, `enableWAL`, `Refresh`: take the busy wait as a value kept on `Index`; add `OpenBriefly`.
  - Reuse: mirrors `Open`, `OpenBriefly` and `openWaiting` in `internal/userdb/userdb.go`.
  - Shared defaults: `Open` keeps its signature and its 5-second wait, so its callers, `domain.Open` and `internal/importer/importer.go`, do not change.
- Modify: `internal/domain/service.go`, `Open`: share its body with a new `OpenBriefly`.
- Modify: `internal/domain/sprints.go`: add `SprintList`, over the existing private `sprints`. `Service.Sprints` does not fit: it calls `mutate`, which takes the lock and can write the active sprint's file.
- Modify: `internal/domain/validate.go`: export `priorities` as `Priorities`, with its uses in the package.
- Modify: `internal/cli/errors_test.go:54`: the assertion `completion command should not exist` becomes false; delete those three lines.
- Modify: `README.md`, Installation section: one setup line per shell.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 | VP-1 | Tasks 2 and 3; User Testing Guide steps 1 to 2 |
| US-2 | AC-1 | VP-1 | Task 2; User Testing Guide steps 2 to 3 |
| US-3 | AC-2, AC-3, AC-10 | VP-2 | Tasks 1 and 2; User Testing Guide steps 4 to 5 |
| US-4 | AC-4 to AC-8 | VP-3 | Task 2; User Testing Guide steps 6 to 11 |
| US-5 | AC-9 to AC-12 | VP-4 | Tasks 1 and 2; User Testing Guide steps 12 to 13 |

Confidence: high on the approach. The cobra functions and the `=` handling in its bash script were read in v1.10.2's source and are not yet run; the first run is in Task 2.

## Phase 1: Completion in four shells

One slice: the scripts are of little use without the values, and both are checked in the same shells.

### Task 1: Read the project without waiting or writing

**Kind:** core (a change to how the index opens)
**Breaking cases:** another process holds the index's write lock (targets the 5-second waits in both `busy_timeout` and `enableWAL`); a corrupt database found during `Refresh` is reopened (targets a reopen that forgets the short wait).

**Files:**

- Modify: `internal/index/index.go`, `internal/domain/service.go`, `internal/domain/sprints.go`, `internal/domain/validate.go`

**Interfaces:**

- Consumes: `func open(cfg *config.Config, path string) (*Index, error)`, `func enableWAL(db *sql.DB) error`, `func (s *Service) sprints() ([]*store.Sprint, error)`, `func (sp *store.Sprint) API(dir string) api.Sprint`
- Produces: `func index.OpenBriefly(cfg *config.Config) (*Index, error)`, `func domain.OpenBriefly(cfg *config.Config) (*Service, error)`, `func (s *Service) SprintList() ([]api.Sprint, error)`, `var domain.Priorities []string`

- [x] **Step 1: The index.** `Index` gains a `busy time.Duration` field. `open` and `enableWAL` take the wait, used for `busy_timeout` in the DSN and for `enableWAL`'s deadline. `Open` passes 5 seconds and `OpenBriefly` 50 milliseconds, both through one function that keeps the delete-and-rebuild of a corrupt or older database. `Refresh` reopens with `ix.busy`. The comment on `OpenBriefly` says it is for work that can do without the index.
- [x] **Step 2: The service.** `domain.Open` and `domain.OpenBriefly` share one constructor that takes the opened index.
- [x] **Step 3: The sprints.** `SprintList` returns every sprint in code order through `API(s.cfg.Dir)`, with no points or tickets filled in, and its comment says it writes nothing, where `Sprints` first logs scope changes.
- [x] **Step 4: The priorities.** Rename `priorities` to `Priorities` in `internal/domain`, with a comment: the five priorities, highest first.
- [x] **Step 5: Run** `go build ./...` and `go test ./internal/index ./internal/domain`. Expect no failures.
- [x] **Step 6: Commit** `refactor: open the index with a short wait`.

### Task 2: The completion functions

**Kind:** peripheral (wiring over existing reads)
**Breaking cases:** a done ticket's full code (targets a filter that hides it); `list status=<Tab>` in bash, which splits words at `=` (targets a doubled `status=status=todo`); a second Tab on `sprint add SPRINT CODE <Tab>` (targets offering the same code again).

Covered by: User Testing Guide steps 2 to 13.

**Files:**

- Create: `internal/cli/complete.go`
- Modify: `internal/cli/root.go`, `internal/cli/errors_test.go`, and the 15 command files listed in this task's table

**Interfaces:**

- Consumes: `func domain.OpenBriefly(cfg *config.Config) (*domain.Service, error)`, `func (s *Service) SprintList() ([]api.Sprint, error)`, `var domain.Priorities []string`, `func (s *Service) List(q index.Query) ([]api.Ticket, error)`, `func (s *Service) Refresh() (index.Changes, error)`, `func (s *Service) DocKinds() ([]string, error)`, `var store.LinkKinds []string`, `var index.QueryKeys []string`
- Produces: functions of cobra's type `cobra.CompletionFunc`, `func(cmd *cobra.Command, args []string, toComplete string) ([]cobra.Completion, cobra.ShellCompDirective)`

- [x] **Step 1: The root.** In `Execute`, replace `root.CompletionOptions.DisableDefaultCmd = true` with `root.CompletionOptions.SetDefaultShellCompDirective(cobra.ShellCompDirectiveNoFileComp)`. Delete the `completion` assertion in `internal/cli/errors_test.go`.
- [x] **Step 2: The helpers in `complete.go`.**
  - One helper opens the config with `os.Getwd` and `config.Find`, and one opens the service with `domain.OpenBriefly` on top of it. Any error returns no values and `ShellCompDirectiveNoFileComp`. The service is closed before returning.
  - One helper keeps the values that start with `toComplete` and pairs each with its description through `cobra.CompletionWithDesc`. Every ordered list returns `ShellCompDirectiveNoFileComp | ShellCompDirectiveKeepOrder`.
  - `positional(fns ...cobra.CompletionFunc) cobra.CompletionFunc` calls the function at `len(args)`, and offers nothing past the last one.
  - One helper registers a flag's function with `RegisterFlagCompletionFunc` and panics on its error, which only a misspelled flag name causes.
- [x] **Step 3: The tickets.** List with `index.Query{All: true}`. When the list is empty, call `Refresh` once and list again. Then apply this rule, with `keep` the command's own condition:

  ```go
  // pick returns the open tickets whose codes start with typed, or, when there are none, the resolved and hidden ones
  // that do. A code already on the command line is left out.
  func pick(cfg *config.Config, tickets []api.Ticket, used []string, typed string, keep func(api.Ticket) bool) []api.Ticket {
  	var open, rest []api.Ticket
  	for _, t := range tickets {
  		if !strings.HasPrefix(t.Code, typed) || slices.Contains(used, t.Code) || !keep(t) {
  			continue
  		}
  		if cfg.IsResolved(t.Column) || cfg.IsHidden(t.Column) {
  			rest = append(rest, t)
  		} else {
  			open = append(open, t)
  		}
  	}
  	if len(open) > 0 {
  		return open
  	}
  	return rest
  }
  ```

- [x] **Step 4: The sprints.** Offer the sprints whose state the command accepts, with the name as the description, and `current`, described as the active sprint's code and name, first when a sprint is active and the command accepts an active one.
- [x] **Step 5: The `list` terms.** Without `=` in the typed text, offer each of `index.QueryKeys` followed by `=`, adding `ShellCompDirectiveNoSpace`. With it, offer `key=value` for the key's values: columns for `status` and `column`; types; priorities; handles and `me` for `assignee`; labels; `current`, `none` and every sprint for `sprint`. An unknown key offers nothing.
- [x] **Step 6: Wire the commands** as this table says. "Tickets" is any ticket under the rule in Step 3.

  | Command | Arguments | Flags |
  |---|---|---|
  | `show`, `find`, `edit`, `delete`, `comment` | tickets, then nothing | `edit` has the ticket field flags and `--body-file` |
  | `move` | tickets, then columns | |
  | `new` | nothing | the ticket field flags, `--key`, `--column` |
  | `link`, `unlink` | tickets, link kinds, tickets | |
  | `renumber` | tickets; when none matches, `ShellCompDirectiveDefault`, so the shell offers files | |
  | `doc` | tickets, then `spec`, `plan` and `DocKinds()` without repeats | |
  | `list` | the `list` terms, for every argument | |
  | `whoami`, `mcp token` | handles | |
  | `mcp` | nothing | `--as`: handles |
  | `sprint start` | planned sprints | |
  | `sprint complete` | the active sprint and `current` | |
  | `sprint show`, `sprint edit` | every sprint and `current` | |
  | `sprint add` | active and planned sprints and `current`, then, for every later argument, tickets that are not epics | |
  | `sprint remove` | for every argument, tickets in an active or planned sprint | |
  | `down` | folders, first argument only | |
  | `forget` | folders, for every argument | |

  The ticket field flags are `--type` (`cfg.Types`), `--priority` (`domain.Priorities`), `--assignee` (the team's handles with names), `--parent` (tickets of type `epic`), `--sprint` (active and planned sprints and `current`) and `--label` (the labels of every ticket, sorted, each once). `--body-file` returns `ShellCompDirectiveDefault`, and folders are `ShellCompDirectiveFilterDirs`.

- [x] **Step 7: Run it.** `go build -o ./diskette ./cmd/diskette`, then from the repository root `./diskette __complete move ''`, `./diskette __complete list status=`, `./diskette __complete new --sprint ''` and the same `move` line from `/`. Expect open codes with titles; `status=` followed by each column; `current` and unclosed sprints; and only the line `:4` on stdout from `/`.
- [x] **Step 8: Run** `go vet ./...` and `go test ./internal/cli`. Expect no failures.
- [x] **Step 9: Commit** `feat: complete commands and project values in the shell`.

### Task 3: The README

**Kind:** peripheral (docs)
**Breaking cases:** N/A: text only; each line it gives is run in its shell.

Covered by: VP-1's run in the four shells.

**Files:**

- Modify: `README.md`, Installation section, after the `DISKETTE_NO_UPDATE_CHECK` paragraphs and before the install script's two variables

- [x] **Step 1: Write it.** One short paragraph says Tab completes commands, flags, ticket codes, columns, handles and sprints once the shell loads diskette's script, and that `diskette completion <shell> --help` describes other ways to load it. Then one fenced block per shell with the line to add to its startup file: `source <(diskette completion bash)` in `~/.bashrc`, with a note that it needs the `bash-completion` package; `source <(diskette completion zsh)` in `~/.zshrc`, after `compinit`; `diskette completion fish | source` in `~/.config/fish/config.fish`; and `diskette completion powershell | Out-String | Invoke-Expression` in the PowerShell profile.
- [x] **Step 2: Commit** `docs: say how to turn on shell completion`.

### Testing

- [x] **Unit** · N/A: no new test under Testing effort; the existing Go suite runs after sign-off and in the pull request's checks.
- [x] **Feature** · N/A: completion is checked in real shells.
- [x] **Verification** · Spec VP-1 to VP-5. Bash, zsh 5.9, fish 3.6.0 and PowerShell on Linux were driven through a pseudo-terminal; PowerShell on Windows and every shell on macOS were not run. The index checks, the timings and Tab in bash were repeated after the index lock was added.

##### Manual *(covers VP-1, VP-2, VP-3, VP-4)*

1. Build `./diskette` from the branch with `make build`.
2. In a scratch folder, make a project with two keys, two team members, labels, an epic, open, done and archived tickets, and a closed, an active and a planned sprint.
3. Run `diskette __complete` for every row of the wiring table and compare each offer with `diskette list --all`, `diskette team list`, `diskette sprint list` and `.diskette/config.yml`.
4. Copy the project without `.diskette/state.sqlite*` and complete `move`. Expect the same codes.
5. Hold a write transaction open on the index from another process and time `diskette __complete move ''`. Expect only `:4` within 200 milliseconds.
6. Break `.diskette/config.yml` in the copy and complete `move`. Expect only `:4`.
7. Time `diskette __complete move ''` in this repository. Expect under 100 milliseconds.
8. In real interactive bash, zsh, fish and PowerShell, driven through a pseudo-terminal and with Docker for the shells this machine lacks, load the script by the README's line, press Tab after `diskette mo`, `diskette move ` and, in bash, `diskette list status=`. Expect `move`, the open codes, and the columns after one `status=`.
9. Delete the scratch folders and stop the containers this run started.

## User Testing Guide

*Rehearsed 2026-12-22: driven once, 1 step corrected and re-driven.*
*Needs you: nothing.*

### Setup

Both parts are done:

1. The branch's build is `./diskette` in the repository and `diskette` in `~/.local/bin`.
2. `~/.bashrc` loads the completion script, so every new bash terminal has it.

A terminal that was open before the setup needs closing. When Tab is pressed on `./diskette` before the script is loaded, bash remembers `./diskette` as a command with nothing to complete, and loading the script later in that terminal does not undo it.

### Walkthrough *(covers VP-1, VP-2, VP-3, VP-4)*

Press Enter only for the `cd` commands. Every other step presses Tab and never Enter, so no ticket changes. Press Ctrl+U to clear the line between steps.

1. Open a new terminal and go to the repository:

   ```bash
   cd /storage/development/lioneil/diskette
   ```

2. Type `./diskette mo` and press Tab. Expect `./diskette move `.
3. Type `./diskette new --pri` and press Tab. Expect `--priority`.
4. Type `./diskette move DEV-024` and press Tab twice. Expect the open codes that start with `DEV-024`, each with its title, and no done ticket.
5. Type `./diskette show DEV-0240` and press Tab. Expect a space after the code: a done ticket completes when no open code matches.
6. Type `./diskette move DEV-0247 rev` and press Tab. Expect `review`.
7. Type `./diskette edit DEV-0247 --assignee ` and press Tab. Expect the team's handles, or the handle itself when the team has one member.
8. Type `./diskette new --sprint ` and press Tab twice. Expect `current` and the sprints that are not closed.
9. Type `./diskette edit DEV-0247 --priority ` and press Tab twice. Expect Critical, High, Medium, Low and Trivial, in that order.
10. Type `./diskette link DEV-0247 ` and press Tab twice. Expect `blocks`, `relates` and `duplicates`.
11. Type `./diskette list status=` and press Tab twice. Expect the columns.
12. Go to a folder outside any project:

    ```bash
    cd /
    ```

13. Type `/storage/development/lioneil/diskette/diskette move ` and press Tab twice. Expect nothing: no codes, no file names and no error.

### Cleanup

Nothing to clean up. To turn completion off, delete the `# Diskette` block at the end of `~/.bashrc`.
