# Default the acting identity to the git user, then the machine user

**Goal:** Make `Me` in `internal/domain/team.go` always resolve an identity: the handle set for the clone, else the team member matching git's user, else a handle made from git's user, else one made from the operating system login; make `diskette whoami` say where it came from and warn with the `team add` command when it is not on the team; and make the board's Settings "You are" row say the same.

**Architecture:** One phase. The handle rule `diskette init` already uses to seed `team.yml` (`gitUser` in `internal/config/config.go`) becomes an exported helper, `config.HandleFrom`, and a new `config.MachineUser` reads the login with Go's `os/user`. `Me` gains two steps after the team match, and its `source` values become `set`, `team`, `git` and `machine` (`as` stays). `diskette serve`, `GET /api/v1/meta` and the MCP instructions already call `Me`, so they change with it. The CLI's `whoami` prints the source and a warning, and a warning's hint now prints on a `hint:` line when stderr is piped. `SettingsModal.vue` picks its row text from `meta.me.source`. The README's For Single Developer section and the `whoami` help text describe the chain.

**Tech stack:** Go (`os/user`, `os/exec` running `git config`), cobra; Vue 3 for one template row; the release build is `CGO_ENABLED=0` (`Makefile` target `release`, `.goreleaser.yaml`), so `os/user` runs its pure Go code.

## Global constraints

- The ticket body is the spec: `/storage/development/lioneil/diskette/docs/dev/in-progress/DEV-0024/DEV-0024-ticket-default-the-acting-identity-to-the-git-user-then-the-machine.md`, criteria 1 to 10 and the Amendments of 2026-12-15.
- The handle rule, from `gitUser` in `internal/config/config.go`: lowercase the text, turn each run of characters other than `a` to `z`, `0` to `9` and `-` into one hyphen (the existing `nonHandle` pattern, `[^a-z0-9-]+`), and trim hyphens from both ends. An empty result means no handle.
- The resolution order in `Me`, unchanged in its first three steps: the `As` handle (source `as`); the handle in `.diskette/local.yml`, which must be on the team, else the error `HANDLE is not on the team` (source `set`); the team member whose email equals git's `user.email`, case ignored, then the one whose name equals git's `user.name`, case ignored (source `team`, which was `git`); then the new steps: a handle from the part of `user.email` before the `@`, else from `user.name`, with the name `user.name`, else the handle (source `git`); a handle from the machine login, with the name the account's full name, else the handle (source `machine`); in both steps, a handle already on the team is that member, with the team's name, and keeps its source; else today's error `no handle for this clone` with today's hints.
- An identity from git or the machine login is never written: no change to `team.yml` or `local.yml`.
- The exact `whoami` lines on stdout, by source:

  ```
  lioneil (John Lioneil Dionisio), set with diskette whoami
  lioneil (John Lioneil Dionisio), the team member matching your git user
  john-dionisio1 (John Lioneil Dionisio), from your git user
  ada (ada), from your machine login
  ```

- The exact warning for sources `git` and `machine` when the handle is not on the team, on stderr, exit 0, with `--name` left out when the name equals the handle and the name's `\`, `"`, `$` and backtick escaped with a backslash:

  ```
  warning: you are not on the team, so no ticket can be assigned to you
  hint: run diskette team add john-dionisio1 --name "John Lioneil Dionisio"
  ```

- The exact Settings "You are" row text, by source:

  ```
  lioneil, set with diskette whoami
  lioneil, the team member matching your git user
  john-dionisio1, from your git user, not on the team
  grace, from your git user
  ada, from your machine login, not on the team
  Nobody yet, set with diskette whoami
  ```

  `not on the team` is added only when the handle is not in `meta.team`.

- `diskette check` and `diskette doctor` gain no rule.
- No ticket code, plan, phase or task label in source, tests or commit messages. Commit subjects are imperative Conventional Commits, with no trailer of any kind: attribution is off and binds every subagent.
- Prose rules in every string and comment: no em or en dashes, no negative parallelisms.
- The release build is cgo-free; `config.MachineUser` must work without cgo on Linux, macOS and Windows.

## Code grounding

Confidence notes: the order of `Me`, its callers and the tests that blank git were read in the code on 2026-12-15. Go's `os/user.Current` behaviour without cgo (a pure Go read of `/etc/passwd` on Linux, a fallback to `$USER` and `$HOME` when that lookup fails, as on macOS, and `DOMAIN\user` on Windows) is untested until Task 1's `TestMachineUserGivesALogin` runs. Run with `CGO_ENABLED=0` it proves the cgo-free path on this Linux machine; on the three CI runners `go test` builds with cgo where a C compiler exists, so there it proves the login lookup each system gives, and `MachineUser` falls back to `USER` and `USERNAME` when a lookup fails.

- Modify: `internal/config/config.go`: `gitUser` uses a new exported `HandleFrom(text string) string`, which holds the handle rule; a new `MachineUser() (login, name string)` beside `GitEmail` and `GitName`.
  - Reuse: the rule moves out of `gitUser` unchanged, so `diskette init` seeds the same handle as before. `GitEmail` and `GitName` (`gitConfig`, which runs `git config KEY` in the project folder, so git reads the repository's config before the global one) stay as they are.
  - Shared defaults: `gitUser` is the only caller of the inline rule today.
  - Tests: core. Extends `internal/config/config_test.go` with `TestHandleFrom` and `TestMachineUserGivesALogin`.
  - Layers: config only.
- Modify: `internal/domain/service.go`: `Service` gains `MachineUser func() (login, name string)`, documented like `GitEmail`, and `Open` sets it to `config.MachineUser`.
  - Reuse: the `GitEmail` and `GitName` fields, the seam tests already replace.
  - Shared defaults: every test helper that blanks `GitEmail` and `GitName` also blanks `MachineUser`, so a test never reads the machine it runs on: `setup` in `internal/domain/domain_test.go`, `internal/domain/remote_test.go` (its setup helper, after `s.GitName = ...`), `internal/httpserver/server_test.go` (its setup helper), `internal/httpserver/writes_test.go` (two services, at `svc.GitName = ...` in each), `internal/mcpserver/server_test.go` (its setup helper).
- Modify: `internal/domain/team.go`: `Me` and its doc comment gain the `git` and `machine` steps; a team match returns source `team`.
  - Reuse: `config.HandleFrom` for both new steps; the error and hints at the end of `Me` stay as they are.
  - Shared defaults: callers of `Me` and how each changes: `whoami` (Task 2), `editWarning` in `internal/cli/serve.go` (no change: its no-handle branch stays for a set handle off the team), `GET /api/v1/meta` in `internal/httpserver/api.go` (no change), the MCP instructions in `internal/mcpserver/server.go` (no change), `Create` in `internal/domain/create.go` (reporter, no change), `Comment` in `internal/domain/comments.go` (author, no change), `assignee=me` in `internal/domain/list.go` (no change).
  - Tests: core. Extends `internal/domain/domain_test.go`.
  - Layers: domain; the API, MCP and serve take it through `Me`.
- Modify: `internal/cli/whoami.go`: the output line gains the source phrase, the warning for `git` and `machine`, and the new `Short` and `Long` text.
  - Reuse: `a.badge(a.stderr, badgeWarn, message, hint)` in `internal/cli/badge.go`, the CLI's warning output.
  - Tests: peripheral. Covered by the Phase 1 Manual and User Testing Guide steps 2 to 7.
  - Layers: CLI.
- Modify: `internal/cli/badge.go`: `writeBadge`'s plain branch prints a warning's hint on a `hint:` line, as it does for an error.
  - Shared defaults: `a.warn` passes an empty hint, so every existing warning prints as before.
  - Tests: extends `TestWriteBadge` in `internal/cli/badge_test.go` with one case.
- Modify: `web/src/components/settings/SettingsModal.vue`: the "You are" row picks its text from `me.source`.
  - Reuse: the row's existing `DescriptionDetails` elements and `settings-modal-detail` and `settings-modal-code` classes; no new component, class or prop.
  - Tier and composition: unchanged (container).
  - Tests: peripheral, no test (Testing effort: frontend minimal). Covered by User Testing Guide step 5.
  - Layers: web board.
- Modify: `README.md`: the For Single Developer section's identity paragraph, and the `whoami` row of the commands table.
- Test: `internal/config/config_test.go`, `internal/domain/domain_test.go`, `internal/cli/badge_test.go`.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | 2, 7, 9 | Manual steps 4 to 8 | Task 1, `TestMeMakesAnIdentityFromGitThenTheMachine` |
| US-2 | 3, 7 | Manual step 10 | Task 1, `TestMeMakesAnIdentityFromGitThenTheMachine`, `TestMachineUserGivesALogin` |
| US-3 | 5, 6 | Manual steps 3, 4, 5, 9 and 10 | Task 2, `TestWriteBadge` |
| US-4 | 4, 10 | Manual step 11 | Task 3, User Testing Guide step 5 |

US-5 (criteria 1 and 8) exists today; `TestMeComesFromLocalThenTheGitEmail` and `TestMeMakesAnIdentityFromGitThenTheMachine` keep it covered, and Manual steps 3 and 12 check it.

## Phase 1: the identity chain, whoami, Settings and the docs

Everything that ships, tested on this machine in a scratch project.

### Task 1: the identity chain

**Kind:** core (attribution of every ticket and comment)
**Breaking cases:** a git email with dots, a plus and an apostrophe, `J.O'Brien+dsk@Example.org`, gives `j-o-brien-dsk` (non-round input, targets the handle rule); an email whose part before the `@` has no letter or digit, `..@example.org`, falls through to `user.name` (empty result, targets the fallback order).

**Files:**

- Modify: `internal/config/config.go`
- Modify: `internal/domain/service.go`
- Modify: `internal/domain/team.go`
- Modify: `internal/domain/remote_test.go`, `internal/httpserver/server_test.go`, `internal/httpserver/writes_test.go`, `internal/mcpserver/server_test.go` (blank `MachineUser`)
- Test: `internal/config/config_test.go`, `internal/domain/domain_test.go`

**Interfaces:**

- Consumes: `config.GitEmail(dir string) string`, `config.GitName(dir string) string`, `Service.GitEmail func() string`, `Service.GitName func() string`, `api.Me{Member api.Member; Source string}`.
- Produces: `config.HandleFrom(text string) string`; `config.MachineUser() (login, name string)`; `Service.MachineUser func() (login, name string)`; `Me` sources `as`, `set`, `team`, `git`, `machine`.

- [x] **Step 1: Write the tests.**
  - In `internal/config/config_test.go`, `TestHandleFrom`, a table: `"John.Dionisio1"` gives `"john-dionisio1"`; `"J.O'Brien+dsk"` gives `"j-o-brien-dsk"`; `"Grace Hopper"` gives `"grace-hopper"`; `"--Ada--"` gives `"ada"`; `".."` gives `""`; `""` gives `""`.
  - In `internal/config/config_test.go`, `TestMachineUserGivesALogin`: calls the real `MachineUser()` and asserts the login is not empty and holds no `\`. This proves the cgo-free `os/user` path on each CI runner.
  - In `internal/domain/domain_test.go`, `setup` also sets `s.MachineUser = func() (string, string) { return "", "" }`.
  - In `TestMeComesFromLocalThenTheGitEmail`, the git email match expects `me.Source == "team"`.
  - Replace `TestMeFallsBackToTheGitName` with `TestMeMatchesTheGitNameOnTheTeam`: `s.GitName` returning `"ada lovelace"` gives handle `ada`, source `team`; with a second member `bob`, name `Ada Lovelace`, email `bob@example.com`, and git giving that name and email, the email wins (`bob`).
  - Add `TestMeMakesAnIdentityFromGitThenTheMachine`, in order on one service from `setup`:
    1. `s.GitEmail` returns `"J.O'Brien+dsk@Example.org"`, `s.GitName` returns `"Jo O'Brien"`: `Me` gives handle `j-o-brien-dsk`, name `Jo O'Brien`, source `git`.
    2. `s.Create(NewTicket{Title: "A"})` gives a ticket with reporter `j-o-brien-dsk`, and `s.Comment(code, NewComment{Text: "hi"})` succeeds with author `j-o-brien-dsk` (the comment's `Author` field).
    3. The team is still only `ada` (`len(s.cfg.Team) == 1`) and `filepath.Join(s.cfg.Dir, config.LocalFile)` does not exist.
    4. `s.GitEmail` returns `"..@example.org"`, `s.GitName` returns `"Grace Hopper"`: handle `grace-hopper`, name `Grace Hopper`, source `git`.
    5. `s.GitEmail` returns `"grace@example.org"`, `s.GitName` returns `""`: handle `grace`, name `grace`, source `git`.
    6. Both git values return `""` and `s.MachineUser` returns `"lioneil", "John Lioneil"`: handle `lioneil`, name `John Lioneil`, source `machine`.
    7. `s.MachineUser` returns `"Ada.L", ""`: handle `ada-l`, name `ada-l`, source `machine`.
    8. `s.MachineUser` returns `"", ""`: the error `no handle for this clone` with hint `run diskette whoami HANDLE`.
    9. `s.SetMe("ada")`, then `s.cfg.Team = nil`: `Me` fails with `ada is not on the team` (a set handle off the team still fails).
- [x] **Step 2: Implement.**
  - `config.HandleFrom` holds the line now in `gitUser`, and `gitUser` calls it with the part of `user.email` before the `@`:

    ```go
    // HandleFrom turns text into a handle: lowercased, each run of other characters than a to z, 0 to 9 and - made
    // one hyphen, and hyphens trimmed from both ends. It returns "" when nothing is left.
    func HandleFrom(text string) string {
    	return strings.Trim(nonHandle.ReplaceAllString(strings.ToLower(text), "-"), "-")
    }
    ```

  - `config.MachineUser` calls `user.Current()`. On success it takes `Username` and `Name`; on an error it takes `os.Getenv("USER")`, else `os.Getenv("USERNAME")`, with no name. It keeps the part of the login after the last `\` (Windows gives `DOMAIN\user`). It returns the login and the name as they are; `Me` applies `HandleFrom`.
  - `Service.MachineUser`, beside `GitName`, with the comment `// MachineUser returns the operating system login and the account's full name, used to make me when git gives no handle.`; `Open` sets `MachineUser: config.MachineUser`.
  - In `Me`, the team matches return `Source: "team"`. After them, before the error:

    ```go
    name := s.GitName()
    local, _, _ := strings.Cut(s.GitEmail(), "@")
    handle := config.HandleFrom(local)
    if handle == "" {
    	handle = config.HandleFrom(name)
    }
    if handle != "" {
    	if name == "" {
    		name = handle
    	}
    	return api.Me{Member: api.Member{Handle: handle, Name: name}, Source: "git"}, nil
    }
    login, full := s.MachineUser()
    if handle := config.HandleFrom(login); handle != "" {
    	if full == "" {
    		full = handle
    	}
    	return api.Me{Member: api.Member{Handle: handle, Name: full}, Source: "machine"}, nil
    }
    ```

    The team match reads `s.GitEmail()` and `s.GitName()` as today; calling them again here is fine.
  - `Me`'s doc comment names the whole order and says an identity from git or the login is never written.
  - Each test helper that sets `GitName` to return `""` also sets `MachineUser` to return `"", ""`: `internal/domain/remote_test.go`, `internal/httpserver/server_test.go`, `internal/httpserver/writes_test.go` (both services), `internal/mcpserver/server_test.go`.
- [x] **Step 3: Run the Go suite and watch it pass.**

  ```
  gofmt -l internal/
  go vet ./...
  go test ./...
  ```

- [x] **Step 4: Commit** with the subject `feat: resolve the acting identity from git or the machine login`.

### Task 2: whoami says where the identity came from

**Kind:** peripheral (command output)
**Breaking cases:** a machine login with no full name prints `ada (ada), from your machine login` and a hint with no `--name` (name equal to the handle, targets the hint's form); `diskette whoami --json` prints only the JSON on stdout while the warning goes to stderr (targets a script reading stdout).

**Files:**

- Modify: `internal/cli/whoami.go`
- Modify: `internal/cli/badge.go`
- Test: `internal/cli/badge_test.go`

**Interfaces:**

- Consumes: `s.Me() (api.Me, error)`, `s.SetMe(handle string) (api.Me, error)`, `api.Me.Source` in `set`, `team`, `git`, `machine`, `as`; `a.badge(w io.Writer, kind badgeKind, message, hint string)`.
- Produces: the `whoami` line `HANDLE (NAME), PHRASE` and, for sources `git` and `machine`, the warning `you are not on the team, so no ticket can be assigned to you` with its `team add` hint.

- [x] **Step 1: Add the badge case.** In `TestWriteBadge`, the case `{"plain warning with hint", false, true, badgeWarn, "you are not on the team, so no ticket can be assigned to you", "run diskette team add ada", "warning: you are not on the team, so no ticket can be assigned to you\nhint: run diskette team add ada\n"}`.
- [x] **Step 2: Implement.**
  - In `writeBadge`'s plain branch, the `badgeWarn` case prints `hint: HINT` on its own line after the warning when the hint is not empty, as the `badgeError` case does.
  - In `whoami.go`, a map from source to phrase:

    ```go
    // whoamiSources is the phrase after the handle and name for each place an identity comes from.
    var whoamiSources = map[string]string{
    	"set":     "set with diskette whoami",
    	"team":    "the team member matching your git user",
    	"git":     "from your git user",
    	"machine": "from your machine login",
    }
    ```

  - Without `--json`, the line is `HANDLE (NAME), PHRASE`; a source with no phrase (`as`) prints `HANDLE (NAME)` as today.
  - For sources `git` and `machine`, in both output modes, `a.badge(a.stderr, badgeWarn, "you are not on the team, so no ticket can be assigned to you", hint)`, where `hint` is `run diskette team add HANDLE --name "NAME"`, or `run diskette team add HANDLE` when `NAME == HANDLE`. The exit code stays 0.
  - `Short`: `Print the handle this clone acts as, or set it`.
  - `Long`: `Without HANDLE, prints the handle this clone acts as and where it came from: the handle set for this clone, else the team member whose email is git's user.email or whose name is git's user.name, else a handle made from git's user.email or user.name, else one made from the machine login. A handle made from git or the login is never written to a file, and no ticket can be assigned to it until it is on the team. With HANDLE, which must be on the team, sets it in .diskette/local.yml, which git ignores.`
- [x] **Step 3: Run the CLI tests.**

  ```
  go test ./internal/cli/ -run 'TestWriteBadge'
  go vet ./internal/cli/
  ```

- [x] **Step 4: Commit** with the subject `feat: say where the whoami identity came from`.

Covered by: `TestWriteBadge`; Manual steps 3, 4, 5, 9 and 10; User Testing Guide steps 2, 3 and 7.

### Task 3: the Settings row

**Kind:** peripheral (one row of text)
**Breaking cases:** a handle from git shows `, from your git user, not on the team` after the handle (targets the source lookup); a set handle keeps today's text with its `code` element (targets the unchanged branch).

**Files:**

- Modify: `web/src/components/settings/SettingsModal.vue`

**Interfaces:**

- Consumes: `meta.value.me`, `{handle, name, source}` or `null`, from `useMeta()` (`const me = computed(() => meta.value?.me)` at the top of the script).

- [x] **Step 1: Implement.** Beside `me`, a constant with a JSDoc line:

  ```js
  /** The words after the handle in the You are row, by where the identity came from, as diskette whoami prints them. */
  const sourceText = {
    team: 'the team member matching your git user',
    git: 'from your git user, not on the team',
    machine: 'from your machine login, not on the team',
  };
  ```

  The "You are" row has three `DescriptionDetails` branches, each with `class="settings-modal-detail"`: `v-if="me && sourceText[me.source]"` shows `{{ me.handle }}, {{ sourceText[me.source] }}`; `v-else-if="me"` keeps today's `{{ me.handle }}, set with <code class="settings-modal-code">diskette whoami</code>`; `v-else` keeps today's `Nobody yet, set with <code class="settings-modal-code">diskette whoami</code>`.
- [x] **Step 2: Run the web checks.**

  ```
  cd web
  npm run lint
  npm test
  npm run build
  ```

- [x] **Step 3: Commit** with the subject `feat: say in Settings where the identity came from`.

Covered by: Manual step 11; User Testing Guide step 5.

### Task 4: the docs

**Kind:** peripheral (docs)
**Breaking cases:** N/A: text only.

**Files:**

- Modify: `README.md`

- [x] **Step 1: The For Single Developer section.** Replace the paragraph that starts `To be the reporter of your tickets and the author of your comments` with this paragraph, and keep the `bash` block under it (`diskette team add ada --name "Ada Lovelace"` and `diskette whoami ada`):

  ```
  Diskette acts as you from the first command: the team member matching your git user, else a handle made from your git email or name, else your machine login, and `diskette whoami` prints which. `diskette init` puts your git user on the team when git has your email. Anyone else adds themselves to the team once, so tickets can be assigned to them, and can act as that handle:
  ```

- [x] **Step 2: The commands table.** The `whoami` row reads `| \`whoami\` | Print the handle this clone acts as, or set it |`, matching the new `Short`.
- [x] **Step 3: Run the spelling check** from `web` (CSpell reads the repository's Markdown):

  ```
  cd web
  npm run lint
  ```

- [x] **Step 4: Commit** with the subject `docs: describe the acting identity chain`.

Covered by: User Testing Guide step 8.

### Testing

- [x] **Unit** · `internal/config/config_test.go`: `TestHandleFrom`, `TestMachineUserGivesALogin`; `internal/domain/domain_test.go`: `TestMeComesFromLocalThenTheGitEmail`, `TestMeMatchesTheGitNameOnTheTeam`, `TestMeMakesAnIdentityFromGitThenTheMachine`; `internal/cli/badge_test.go`: `TestWriteBadge`.
- [x] **Feature** · N/A: the CLI and the board are checked by the Manual below and the User Testing Guide (Testing effort adds no CLI or frontend test).
- [x] **Verification** · Criteria 1 to 10 of the ticket, through the Manual below.

  Result 2026-12-15: the review fix pass ran `go test ./...`, `npm test` (2753 passed), lint and build clean; the controller re-ran `go test` for `internal/domain`, `internal/cli` and `cmd/diskette` after the last refactor, all ok. Manual steps 1 to 12 ran on the `CGO_ENABLED=0` release build (`go version -m` shows `CGO_ENABLED=0`), each as expected: the team match, the made handle found on the team with nothing on stderr, `j-o-brien-dsk` with the warning and hint, reporter and comment author `j-o-brien-dsk`, no team change and no `local.yml`, JSON on stdout with the warning on stderr, `lioneil (John Lioneil), from your machine login`, `meta.me` with source `git` from a running board, and the set handle then `error: grace-hopper is not on the team`. Step 13's `make build` waits until after the user's Review, which uses the release build.

##### Manual *(covers criteria 1 to 10)*

1. Build the cgo-free release binary, which prints `diskette dev`:

   ```
   cd /storage/development/lioneil/diskette
   make release
   ./diskette --version
   ```

2. Make a scratch project with a fixed git user, and expect `init` to put `grace-hopper` on the team:

   ```
   mkdir /tmp/claude-1000/s/558495406674/scratchpad/identity
   cd /tmp/claude-1000/s/558495406674/scratchpad/identity
   git init -q
   git config --local user.name "Grace Hopper"
   git config --local user.email grace.hopper@example.com
   /storage/development/lioneil/diskette/diskette init --key ABC --name Shop
   cat .diskette/team.yml
   ```

3. Expect the team match, with no warning:

   ```
   /storage/development/lioneil/diskette/diskette whoami
   grace-hopper (Grace Hopper), the team member matching your git user
   ```

4. Change only the git name, and expect the member `init` added, found by the handle made from the email, with nothing on stderr; then put the name back:

   ```
   git config --local user.name "Grace H"
   /storage/development/lioneil/diskette/diskette whoami
   grace-hopper (Grace Hopper), from your git user
   git config --local user.name "Grace Hopper"
   ```

5. Change the git user and expect the git identity with the warning, exit 0:

   ```
   git config --local user.name "Jo O'Brien"
   git config --local user.email "J.O'Brien+dsk@Example.org"
   /storage/development/lioneil/diskette/diskette whoami
   j-o-brien-dsk (Jo O'Brien), from your git user
   warning: you are not on the team, so no ticket can be assigned to you
   hint: run diskette team add j-o-brien-dsk --name "Jo O'Brien"
   ```

6. File a ticket and expect `reporter  j-o-brien-dsk` in its fields:

   ```
   /storage/development/lioneil/diskette/diskette new "Try the git identity"
   /storage/development/lioneil/diskette/diskette show ABC-0001
   ```

7. Comment on it, and expect the comment by `j-o-brien-dsk` in `show`:

   ```
   /storage/development/lioneil/diskette/diskette comment ABC-0001 "First comment"
   /storage/development/lioneil/diskette/diskette show ABC-0001
   ```

8. Expect the team file unchanged (only `grace-hopper`) and no `local.yml`:

   ```
   cat .diskette/team.yml
   ls .diskette/local.yml
   ```

9. Expect `"source":"git"` in the JSON on stdout and the warning on stderr:

   ```
   /storage/development/lioneil/diskette/diskette whoami --json 2>/dev/null
   /storage/development/lioneil/diskette/diskette whoami --json >/dev/null
   ```

10. Hide every git user and expect the machine login, `lioneil (John Lioneil)`, with the hint:

   ```
   git config --local --unset user.name
   git config --local --unset user.email
   GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 /storage/development/lioneil/diskette/diskette whoami
   lioneil (John Lioneil), from your machine login
   warning: you are not on the team, so no ticket can be assigned to you
   hint: run diskette team add lioneil --name "John Lioneil"
   ```

11. Set the git user from step 5 again and serve the board in the foreground of a second terminal:

    ```
    git config --local user.name "Jo O'Brien"
    git config --local user.email "J.O'Brien+dsk@Example.org"
    /storage/development/lioneil/diskette/diskette serve --port 18024
    ```

    From the first terminal, expect `"me":{"handle":"j-o-brien-dsk","name":"Jo O'Brien","source":"git"}` in the reply, then stop the server with Ctrl+C:

    ```
    curl -s http://localhost:18024/api/v1/meta
    ```

12. Set a handle on the team, and expect the set line with no warning:

    ```
    /storage/development/lioneil/diskette/diskette whoami grace-hopper
    grace-hopper (Grace Hopper), set with diskette whoami
    ```

    Then remove the `grace-hopper` entry from `.diskette/team.yml` in an editor, run `whoami` again, and expect `error: grace-hopper is not on the team`:

    ```
    /storage/development/lioneil/diskette/diskette whoami
    ```

13. Cleanup:

    ```
    rm -rf /tmp/claude-1000/s/558495406674/scratchpad/identity
    cd /storage/development/lioneil/diskette
    make build
    ```

## User Testing Guide

*Rehearsed 2026-12-15: driven once, 4 steps' wording corrected against the run's output; no step failed.*
*Needs you: step 5, which starts the board and looks at it in a browser; the agent checked only its API reply.*

### Setup

1. Claude built the branch's release binary, which `diskette --version` prints as `diskette dev`, and made a scratch project, `$HOME/diskette-identity`, whose local git user is Grace Hopper. To make them again:

   ```
   cd /storage/development/lioneil/diskette
   make release
   mkdir "$HOME/diskette-identity"
   cd "$HOME/diskette-identity"
   git init -q
   git config --local user.name "Grace Hopper"
   git config --local user.email grace.hopper@example.com
   /storage/development/lioneil/diskette/diskette init --key ABC --name Shop
   ```

### Walkthrough

1. Go to the scratch project:

   ```
   cd "$HOME/diskette-identity"
   ```

2. Ask who you are, and expect the team member `init` added from git, with no warning:

   ```
   /storage/development/lioneil/diskette/diskette whoami
   grace-hopper (Grace Hopper), the team member matching your git user
   ```

3. Become someone who is not on the team, and expect a handle made from the git email, with the warning and the command that adds it:

   ```
   git config --local user.name "Jo O'Brien"
   git config --local user.email "J.O'Brien+dsk@Example.org"
   /storage/development/lioneil/diskette/diskette whoami
   ```

   ```
   j-o-brien-dsk (Jo O'Brien), from your git user
   warning: you are not on the team, so no ticket can be assigned to you
   hint: run diskette team add j-o-brien-dsk --name "Jo O'Brien"
   ```

4. File a ticket and comment on it, and expect `j-o-brien-dsk` as the reporter and the comment's author in `show`:

   ```
   /storage/development/lioneil/diskette/diskette new "Try the git identity"
   /storage/development/lioneil/diskette/diskette comment ABC-0001 "First comment"
   /storage/development/lioneil/diskette/diskette show ABC-0001
   ```

5. Start the board in this terminal, open the address it prints, and open Settings from the user row at the bottom of the sidebar. Expect the user row to show `j-o-brien-dsk`, and the "You are" row to read `j-o-brien-dsk, from your git user, not on the team`. Switch to the dark theme in Settings and narrow the window to about 390 px: the row wraps under its label and stays readable. Stop the board with Ctrl+C.

   ```
   /storage/development/lioneil/diskette/diskette serve
   ```

6. Check that nothing was written: the team still holds only `grace-hopper`, and `ls` reports that `local.yml` does not exist:

   ```
   cat .diskette/team.yml
   ls .diskette/local.yml
   ```

   ```
   - handle: grace-hopper
     name: Grace Hopper
   ls: cannot access '.diskette/local.yml': No such file or directory
   ```

7. Hide every git user, and expect your machine login and the full name of your account on this machine, with the warning:

   ```
   git config --local --unset user.name
   git config --local --unset user.email
   GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 /storage/development/lioneil/diskette/diskette whoami
   ```

   ```
   lioneil (John Lioneil), from your machine login
   warning: you are not on the team, so no ticket can be assigned to you
   hint: run diskette team add lioneil --name "John Lioneil"
   ```

8. Read the For Single Developer section of the branch's README, and expect the same order: the handle set with `diskette whoami HANDLE`, the team member matching your git user, a handle made from your git email or name, then your machine login:

   ```
   /storage/development/lioneil/diskette/README.md
   ```

### Cleanup

1. Remove the scratch project and put back the everyday build:

   ```
   rm -rf "$HOME/diskette-identity"
   cd /storage/development/lioneil/diskette
   make build
   ```
