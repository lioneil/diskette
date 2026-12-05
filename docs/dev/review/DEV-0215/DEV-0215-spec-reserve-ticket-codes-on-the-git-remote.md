# Reserve ticket codes on the git remote

When a project is in a git repository with a remote, every new ticket code is reserved on that remote before the ticket is written, through a hidden ref, `refs/diskette/sequence`, that holds the counters. Two clones can no longer mint the same code, whichever branch each is on, and nobody switches branches for it. When the remote cannot be reached, filing works as today from the local counter and tells the person the code is unreserved. A merge driver resolves `.diskette/sequence` to the larger counter of each key, so the file never conflicts.

## Decisions

- **The counter is a commit on `refs/diskette/sequence`, and the push is the compare-and-swap.** The commit's tree holds one `sequence` file in the format of `.diskette/sequence`. A reservation builds a child of the commit it fetched and pushes it; the server refuses a push that is not a fast-forward, so only one of two racing clones wins and the other tries again. Chosen by the user on 2026-12-05. Rejected: a separate `docs` branch holding diskette's files, which moves the race without removing it and splits ticket state from the code; one ref per code, which needs no fetch but leaves a ref per ticket forever; counter commits on `main`, which branch protection blocks.
- **Each reservation commit holds a nonce.** Proven with git 2.54.0 on 2026-12-05: two clones that build the same tree on the same parent with the same author in the same second get the same commit, and the second push reports `=` (up to date) and exits 0, so both would believe they reserved the number. The commit message holds a random 16-hex nonce, and a push whose porcelain status is not `*` (new) or a space (fast-forward) counts as a refusal.
- **Only a `[rejected]` status is retried.** In the porcelain output a refused fast-forward reads `!` with `[rejected]` (`(fetch first)` or `(non-fast-forward)`); a hook's refusal reads `[remote rejected]`, which is an error and falls back. Proven with git 2.54.0 on 2026-12-05 for `(fetch first)`.
- **The fetch uses the glob refspec `+refs/diskette/*:refs/diskette/*`.** Proven with git 2.54.0 on 2026-12-05: it exits 0 when the remote has no such ref, so a fresh remote needs no error parsing. A plain `git fetch` leaves `refs/diskette/*` alone (proven the same day), so the ref stays out of every other workflow.
- **Remote minting is on by default and detected.** Chosen by the user: with `sequence.remote` unset, diskette uses the current branch's upstream remote, then `origin`, then the only remote. `off` turns it off.
- **Offline filing falls back to the local counter with a warning on every surface.** Chosen by the user: CLI, MCP, API and the web board.
- **`diskette init` and `diskette doctor --fix` set up the merge driver; nothing changes `.git/config` on its own.** Chosen by the user.
- **The merge driver is the hidden command `diskette sequence`.** Chosen by the user, for a single word.
- **`diskette check` ignores the clone's driver entry.** `check` exits 1 on any problem and runs in fresh clones such as CI, which never have the entry. The committed `.gitattributes` line is a file problem and `check` reports it; the `.git/config` entry is the clone's own state, which only `doctor` reports.
- **The local `.diskette/sequence` stays committed and is kept as a mirror.** It is the offline floor and the start point after a fresh clone; dropping it would let an offline clone reuse the code of a deleted ticket.
- **Commits on the ref use a fixed author, `diskette <diskette@invalid>`.** A clone with no `user.name` still reserves, and no person's address is written to the ref.
- **Sprint codes are out of scope.** They are minted from their files and can clash the same way, but one person usually plans a sprint.

## User Stories

**US-1. As a teammate filing a ticket on a feature branch**, _I want filing (CLI, MCP, API, board) to reserve the code on the shared remote_, **so that** _no other clone can get the same code_. Where: this ticket.

**US-2. As the first person to file after the upgrade**, _I want the remote counter to start above every code in use on any pushed branch_, **so that** _the switch cannot reissue a code_. Where: this ticket.

**US-3. As someone filing offline**, _I want the ticket filed from the local counter with an unreserved-code warning on the surface I used_, **so that** _I keep working and know it may clash_. Where: this ticket.

**US-4. As anyone filing a ticket**, _I want it to take under 3 s with the remote reachable and to fall back within 10 s when it is not_, **so that** _the board never hangs_. Where: this ticket.

**US-5. As a teammate merging or rebasing a branch**, _I want `.diskette/sequence` to resolve to the larger counter of each key_, **so that** _I never hand-merge it_. Where: this ticket.

**US-6. As a teammate in a fresh clone**, _I want `diskette doctor` to report a missing merge driver and its fix to add it, and `diskette init` and `diskette import` to set it up_, **so that** _the driver is one command away_. Where: this ticket.

**US-7. As someone whose offline code did clash**, _I want the doctor's fix to renumber one of the pair_, **so that** _the clash is repaired in one command_. Where: exists: `internal/health/fix.go`, the `duplicate` kind, which calls `renumberLater`.

**US-8. As a project with no git or no remote**, _I want diskette to work exactly as today_, **so that** _a solo or local project needs nothing new_. Where: this ticket.

**US-9. As a maintainer**, _I want to turn remote minting off or name the remote in `.diskette/config.yml`_, **so that** _a project with an unusual remote setup keeps control_. Where: this ticket.

## Acceptance Criteria

- AC-1: When a ticket is created through the CLI, MCP, the API or the web board in a project with a detected remote, diskette shall reserve the code on `refs/diskette/sequence` of that remote before writing the ticket file. (US-1)
- AC-2: When two clones reserve a code of the same key at the same time, diskette shall give them different numbers. (US-1)
- AC-3: When the remote's push is refused because another clone updated the ref first, diskette shall fetch again and retry, up to 10 attempts in all, within the deadline. (US-1)
- AC-4: When a code is reserved, diskette shall write the same counter to `.diskette/sequence`. (US-1)
- AC-5: When the reserved number is already used by a ticket in the local index, diskette shall reserve the next number on the remote. (US-1)
- AC-6: When `diskette renumber` or the doctor's duplicate fix gives a ticket a new code, diskette shall reserve that code as in AC-1. (US-1, US-7)
- AC-7: When the remote has no `refs/diskette/sequence`, the first reservation shall take a number above the local counter, every code in the local index, and every code of the key in the ticket files on every branch of the remote. (US-2)
- AC-8: If the remote cannot be reached, refuses for another reason, refuses 10 times, holds a counter that cannot be read, or does not exist, then diskette shall mint from the local counter as today and return a warning that names the code, the remote and the reason. (US-3)
- AC-9: When a create or renumber returns a warning, the CLI shall print it on stderr, the MCP tool result and the API response shall hold it in a `warning` field, and the web board shall show a warning toast in place of the success toast. (US-3)
- AC-10: While the remote is reachable, a reservation shall finish within 3 s against GitHub; while it is not, filing shall fall back within 10 s of the first git call. (US-4)
- AC-11: When git merges, rebases or cherry-picks two versions of `.diskette/sequence` in a clone with the merge driver, the result shall hold the larger counter of each key, with no conflict. (US-5)
- AC-12: If the merge driver cannot read either version, then it shall exit 1 and git shall leave the usual conflict. (US-5)
- AC-13: When `diskette init` or `diskette import` runs in a git repository, it shall add the `.gitattributes` line and the clone's driver entry. (US-6)
- AC-14: While a project in a git repository lacks the `.gitattributes` line or the clone lacks the driver entry, `diskette doctor` shall report each, and `diskette doctor --fix` shall add each. (US-6)
- AC-15: While the clone lacks only the driver entry, `diskette check` shall report no problem for it. (US-6)
- AC-16: Where the project is outside a git repository, has no remote, or sets `sequence.remote: off`, diskette shall mint from the local counter with no fetch, no push and no warning. (US-8, US-9)
- AC-17: Where `sequence.remote` names a remote, diskette shall reserve on that remote, and a name the repository does not have shall fall back as in AC-8. (US-9)
- AC-18: If `sequence.remote` is not a valid remote name or `off`, then loading the config shall fail naming the key. (US-9)

## Design

### `internal/gitseq`

A new package that holds the git plumbing and knows nothing of tickets. It runs `git` through `os/exec`, as `GitDates` in `internal/store/git.go` does.

```
Detect(dir, configured string) (Remote, bool)
    configured "off": false
    configured name: that remote, whether or not the repository has it
    unset: the current branch's upstream remote, then origin, then the only remote
    not a git repository or no remote: false
Remote.Reserve(key string, floor int, seed func() (int, error)) (int, error)
```

`Remote` holds the repository directory, the remote name and a `Deadline` (10 s; tests shorten it). Every git call takes a context that ends at the deadline, runs with `GIT_TERMINAL_PROMPT=0` and no stdin, and sets `GIT_AUTHOR_*` and `GIT_COMMITTER_*` to `diskette <diskette@invalid>`. `Reserve` makes up to 10 attempts:

```
git fetch --no-tags <remote> +refs/diskette/*:refs/diskette/*
git rev-parse --verify --quiet refs/diskette/sequence     (absent: no parent, call seed for its floor)
git cat-file -p refs/diskette/sequence:sequence
n = max(counter of key, floor, seed) + 1
git hash-object -w --stdin                                 (the counters with key at n)
git mktree
git commit-tree <tree> [-p <parent>] -m "reserve KEY-NNNN <nonce>"
git push --porcelain <remote> <commit>:refs/diskette/sequence
    status * or space: return n
    ! [rejected]: next attempt
    anything else, or a git error: return the error
```

It parses and writes the file with `store.ParseSequence` and a new `store.FormatSequence`, split out of `ReadSequence` and `WriteSequence` in `internal/store/sequence.go`, which keep their behaviour. The errors name the reason in a few words ("could not reach origin", "origin refused the push 10 times", "the counter on origin is unreadable").

The `seed` function is the domain's: it fetches the remote's heads once (`git fetch --no-tags <remote>`), then lists the ticket files under the project's root on each `refs/remotes/<remote>/*` with `git ls-tree -r --name-only`, and returns the highest number of the key found in their codes.

Tests: real git against a bare repository in a temp folder, with two clones. Seeding from a remote branch, two clones reserving at once from goroutines, a refusal and its retry, the same-second identical commit, an unreachable remote, a remote that hangs (a `GIT_SSH_COMMAND` that sleeps past a 1 s deadline), and detection of upstream, `origin`, the only remote, `off` and no git.

### `mint`

`mint` in `internal/domain/create.go` detects the remote once per `Service` (from `sequence.remote`) and, when there is one, calls `Reserve` with the local counter as the floor. When the number is already used in the local index, it reserves again with that number as the floor. It then writes the counter to `.diskette/sequence` as today. On an error from `Reserve` it mints from the local counter as today and keeps the warning. `mint` returns the code and the warning; `Create` and `renumber` put the warning on the ticket they return.

### Config

`Config` in `internal/config/config.go` gains `Sequence Sequence` with `yaml:"sequence,omitempty"`, holding `Remote string` with `yaml:"remote,omitempty"`. Validation accepts an empty value, `off`, or a name made of letters, digits, `.`, `_` and `-`, and fails with the key `sequence.remote` otherwise.

### The warning

`api.Ticket` in `internal/api` gains `Warning string` with `json:"warning,omitempty"`, set only on the ticket that `Create` and `Renumber` return. The CLI's `new` and `renumber` print it on stderr as:

```
warning: DEV-0215 is not reserved on origin (could not reach origin); diskette doctor finds a clash after a merge
```

The MCP `ticket_create` result and the API's create response hold the field with no handler change. The web board's `create` in `web/src/composables/useTicketWrites.js` shows `toast(message, 'warning')` in place of the success toast when `saved.warning` is set, with the copy "Created DEV-0215, but its code isn't reserved on the remote, so a teammate's ticket may share it." The `Ticket` typedef in `web/src/api/tickets.js` gains `warning`.

### The merge driver

The hidden command `diskette sequence BASE OURS THEIRS PATH`, in `internal/cli/sequence.go`, loads the project from the folder that holds the `.diskette` folder of `PATH` (relative to the working directory, which git sets to the repository root), reads `OURS` and `THEIRS` with `store.ParseSequence`, writes the larger counter of each key to `OURS` with `store.WriteSequence`, and exits 0. A read error on either side exits 1 with the reason on stderr.

Its setup is two parts, written by a new `internal/gitseq` function, `InstallDriver(dir)`:

- the project's `.gitattributes` gets the line below, once;

  ```
  .diskette/sequence merge=diskette-sequence
  ```

- the clone's `.git/config` gets, through `git config --local`:

  ```
  merge.diskette-sequence.name   diskette sequence counters
  merge.diskette-sequence.driver diskette sequence %O %A %B %P
  ```

`DriverProblems(dir)` reports which part is missing. `diskette init` calls `InstallDriver` after `config.Init` when the folder is in a git repository. `internal/health` gains two kinds after `sequence`: `gitattributes` (the line is missing) and `merge-driver` (the entry is missing), both outside a git repository never reported. The doctor's fix calls `InstallDriver` for either. `diskette check` drops the `merge-driver` kind from what it reports.

Tests: the command's merge as a function, then a real `git merge` and a `git rebase` of two branches that both raised the counter, in a repository set up by `InstallDriver` and with the test's `diskette` binary on `PATH`; doctor reporting and fixing both kinds; `check` ignoring `merge-driver`; `init` in a git repository and outside one.

### Documentation

The README gains a short section on teams: the hidden ref, the offline warning, and running `diskette doctor --fix` once per clone. `diskette init --help` and `diskette doctor --help` name the merge driver.

## Verification Plan

### VP-1: Reserving on the remote (covers AC-1, AC-2, AC-3, AC-5)

- **Preconditions:** the Go suite; a bare repository as the remote and two clones of it.
- **Expectations:** a reservation pushes a commit whose `sequence` holds the new counter; two clones reserving at once get distinct numbers; a refused push is retried; the identical same-second commit is never taken as a success; a number used in the local index is skipped on the remote.
- **Verified when:** the `gitseq` and `mint` tests pass with a case for each, and each fails with its rule broken.

### VP-2: The local mirror and the other callers (covers AC-4, AC-6)

- **Preconditions:** the Go suite.
- **Expectations:** after a reservation `.diskette/sequence` holds the same counter; `Renumber` and the doctor's duplicate fix reserve on the remote.
- **Verified when:** the `domain` and `health` tests pass with those cases.

### VP-3: Seeding (covers AC-7)

- **Preconditions:** a remote with no `refs/diskette/sequence` and a pushed branch holding a ticket numbered above the local counter.
- **Expectations:** the first reservation takes a number above that ticket's.
- **Verified when:** the seeding test passes and fails with the seed ignored.

### VP-4: Fallback and its warning (covers AC-8, AC-9)

- **Preconditions:** the Go suite and the web suite; a scratch project whose remote is unreachable, served with `diskette serve`.
- **Expectations:** filing falls back for each case of AC-8 with the warning naming the code, the remote and the reason; `diskette new` prints it on stderr and its code on stdout; the API and MCP responses hold `warning`; the board shows the warning toast with the copy in the Design.
- **Verified when:** the `gitseq`, `domain`, `httpserver`, `mcpserver` and `useTicketWrites` tests pass with those cases, and the browser shows the warning toast after a create from the board.

### VP-5: Speed (covers AC-10)

- **Preconditions:** a scratch repository with a GitHub remote the user owns and an ssh agent loaded; a remote that hangs.
- **Expectations:** `diskette new` with GitHub reachable finishes within 3 s; with a hanging remote it falls back within the deadline.
- **Verified when:** three timed runs of `diskette new` against GitHub each finish under 3 s, and the hang test passes with its shortened deadline and the default deadline is 10 s in the code.

### VP-6: GitHub accepts the ref (covers AC-1)

- **Preconditions:** the same GitHub scratch repository.
- **Expectations:** a push to `refs/diskette/sequence` succeeds, a second clone fetches it, and a plain `git fetch` leaves it alone.
- **Verified when:** `git ls-remote` shows the ref after a `diskette new` from each of two clones, with distinct codes.

### VP-7: The merge driver (covers AC-11, AC-12)

- **Preconditions:** the Go suite; a repository set up by `InstallDriver` with two branches that each raised `.diskette/sequence`, with several keys.
- **Expectations:** `git merge`, `git rebase` and `git cherry-pick` finish without a conflict and the file holds the larger counter of each key; an unreadable side leaves a conflict.
- **Verified when:** the driver tests pass with those cases, and a manual merge of two such branches in a scratch repository finishes with no conflict.

### VP-8: Setup through init, doctor and check (covers AC-13, AC-14, AC-15)

- **Preconditions:** the Go suite; a fresh clone of a scratch repository.
- **Expectations:** `diskette init` in a git repository writes both parts; `doctor` reports a missing line and a missing entry, `--fix` adds them, a second `doctor` reports neither; `check` reports the missing line and not the missing entry.
- **Verified when:** the `cli` and `health` tests pass with those cases, and the commands give those outputs in the scratch clone.

### VP-9: No remote, off, and a named remote (covers AC-16, AC-17, AC-18)

- **Preconditions:** the Go suite; projects outside git, in git with no remote, with `sequence.remote: off`, with `sequence.remote: upstream`, with a remote name the repository lacks, and with an invalid value.
- **Expectations:** the first three mint locally with no fetch, no push and no warning; `upstream` reserves there; the missing name falls back with a warning; the invalid value fails the config load naming `sequence.remote`.
- **Verified when:** the `gitseq`, `config` and `domain` tests pass with those cases.

## Amendments

- 2026-12-05: The CLI prints the warning through its existing warning badge (`warn` in `internal/cli/badge.go`, which `Service.Warn` already uses), so its first word is the badge's in place of the literal `warning:` the Design shows. The doctor's duplicate fix reports a renumber's warning through `Service.Warn`.
- 2026-12-06: A lost race is retried up to 10 attempts, with a random wait before each retry that grows with the attempt and respects the deadline. Five clones reserving twice each at once failed about one run in eight with 5 attempts. Besides `[rejected]`, a race lost while the server updates the ref reads `[remote rejected]` with `(reference already exists)`, `(failed to update ref)` or `(incorrect old value provided)`, and these are retried too; any other `[remote rejected]`, such as a hook's, is final (`lostRace` in `internal/gitseq/gitseq.go`). AC-3 and AC-8 changed.
- 2026-12-06, from the whole-branch review: `Create` and `Renumber` reserve the code before taking the project lock, so a slow or unreachable remote never holds up another write; inside the lock `mint` takes the reserved number when its code is free, and reserves again under the lock only in the rare case it is not. The doctor's duplicate fix still reserves under its lock, being an explicit maintenance command. The reservation floor is the larger of `.diskette/sequence` and the highest code of the key among the ticket folders.
- 2026-12-06, from the whole-branch review: the reservation push passes `--no-verify`, so the clone's `pre-push` hook never runs for it. A `[remote rejected]` push is judged by fetching the ref again: when the ref moved since the attempt read it, the race was lost and the loop retries; when it did not, the refusal is final. This replaces the wording list of the earlier amendment. An accepted push keeps its number even when updating the local copy of the ref fails.
- 2026-12-06, chosen by the user after the review: `diskette import` installs the merge driver as `diskette init` does (US-6 and AC-13 changed). The offline fallback mints above the larger of `.diskette/sequence` and the key's counter in the clone's own `refs/diskette/sequence` as its last fetch left it, so a branch switch that set the file back cannot reissue a reserved code (AC-8's local counter). The unreserved-code warning toast stays 8 s, the toaster's long duration.
- 2026-12-06, from the whole-branch review: the merge-driver check asks git what it will do: `git check-attr merge` for the attribute, wherever it is set, and `git config --get` in any scope for the driver; the `merge-driver` problem names the path from `git rev-parse --git-path config`.
