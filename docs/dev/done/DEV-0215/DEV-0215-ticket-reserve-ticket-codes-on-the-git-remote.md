---
title: Reserve ticket codes on the git remote
type: feature
priority: Medium
reporter: lioneil
labels: [cli, web]
points: 8
created: 2026-12-05T23:18:06+09:00
updated: 2026-12-06T04:12:37+09:00
assignee: lioneil
resolved: 2026-12-06T04:12:37+09:00
rank: 197632
---

### Goal

**As a teammate filing tickets on a feature branch of a shared repository**, _I want diskette to reserve each new code on the git remote and to merge `.diskette/sequence` without a conflict_, **so that** _two clones never mint the same code and nobody hand-merges the counter_.

### Need / Pain / Gain

`mint` in `internal/domain/create.go` takes the next number from the local `.diskette/sequence`. Two people who branch at 214 both mint `DEV-0215`: the counter conflicts on merge, both ticket folders merge because their slugs differ, and the clash shows up only when `diskette doctor` reports the duplicate (the duplicate kind in `internal/health/health.go`) and its fix renumbers one (`internal/health/fix.go`). By then the old code is in branch names, commits and pull request titles. Asked for by the user on 2026-12-05, after weighing a separate `docs` branch for diskette's files and rejecting it: a branch moves the race without removing it and splits ticket state from the code.

### Business Value

A team shares one repository without code clashes, with no branch switching and no setup beyond one `diskette doctor --fix` per clone.

### User stories

| | Story | Today | Where |
|---|---|---|---|
| US-1 | As a teammate filing a ticket on a feature branch, I want filing (CLI, MCP, API, board) to reserve the code on the shared remote, so that no other clone can get the same code. | Local counter only (`mint`, `internal/domain/create.go`) | this ticket |
| US-2 | As the first person to file after the upgrade, I want the remote counter to start above every code in use on any pushed branch, so that the switch cannot reissue a code. | Nothing | this ticket |
| US-3 | As someone filing offline, I want the ticket filed from the local counter with an unreserved-code warning on the surface I used, so that I keep working and know it may clash. | Files silently | this ticket |
| US-4 | As anyone filing a ticket, I want it to take under 3 s with the remote reachable and fall back within 10 s when it is not, so that the board never hangs. | Instant | this ticket |
| US-5 | As a teammate merging or rebasing a branch, I want `.diskette/sequence` to resolve to the larger counter per key, so that I never hand-merge it. | Conflicts | this ticket |
| US-6 | As a teammate in a fresh clone, I want `diskette doctor` to report a missing merge driver and its fix to add it, and `diskette init` to set it up, so that the driver is one command away. | Nothing | this ticket |
| US-7 | As someone whose offline code did clash, I want the doctor's fix to renumber one of the pair. | `internal/health/fix.go`, the duplicate kind | exists |
| US-8 | As a project with no git or no remote, I want diskette to work exactly as today. | n/a | this ticket |
| US-9 | As a maintainer, I want to turn remote minting off or name the remote in `.diskette/config.yml`. | Nothing | this ticket |

### Design

Approved in chat on 2026-12-05.

#### Config and detection

A new optional block in `.diskette/config.yml`:

```
sequence:
  remote: origin    # a remote name, or off
```

With the key missing, diskette uses the current branch's upstream remote, then `origin`, then the only remote. With no remote or no git it uses the local counter as today. `off` always uses the local counter. A named remote that does not exist is treated as unreachable: local counter and a warning.

#### Reserving a code

A new package, `internal/gitseq`, holds the git plumbing and knows nothing about tickets:

```
Detect(dir, configured) -> Remote, ok
Remote.Reserve(key, floor) -> number, error
```

`Reserve` makes up to 5 attempts, each:

```
git fetch --no-tags <remote> +refs/diskette/*:refs/diskette/*
git cat-file -p refs/diskette/sequence:sequence     (an absent ref reads as no counters)
n = max(remote counter of key, floor) + 1
git hash-object -w --stdin                          (the new sequence file)
git mktree
git commit-tree <tree> -p <old> -m "reserve DEV-0215"
git push --porcelain <remote> <commit>:refs/diskette/sequence
    refused as non-fast-forward: next attempt
    any other failure: return the error
```

The ref is a commit whose tree holds one `sequence` file in today's format. The server refuses a push that is not a fast-forward, so the push is the compare-and-swap. A plain `git fetch` never fetches `refs/diskette/*`, and branch protection does not apply to it. The glob refspec matches nothing on a fresh remote, so no "couldn't find remote ref" message is parsed. Commits use a fixed `diskette` author, so a clone with no `user.name` works. Every git call shares one 10 s deadline and runs with `GIT_TERMINAL_PROMPT=0`.

`mint` passes the local counter as the floor and reserves. When the number is already used in the local index, it raises the floor and reserves again. On success it also writes the number to `.diskette/sequence`, which stays the local mirror. `ReadSequence` gains a `ParseSequence` sibling that reads bytes, so the file and the ref share one parser. `Renumber` calls `mint`, so it reserves too.

#### Seeding

When the remote has no ref, the floor also covers the highest code on every remote branch: the first reservation fetches the remote's heads once and reads each with `git ls-tree`, limited to the project's ticket root. When two clones seed at once, the second push is refused and its next attempt builds on the first.

#### Warnings

`api.Ticket` gains `warning` (omitempty), set only by `Create` and `Renumber`.

- CLI, `diskette new` and `diskette renumber`, on stderr:

  ```
  warning: DEV-0215 is not reserved on origin (<reason>); diskette doctor finds a clash after a merge
  ```

- MCP: the field is part of the `ticket_create` result.
- API: the field is part of the 201 body of the create route.
- Web board: `create` in `web/src/composables/useTicketWrites.js` shows a warning toast in place of the success toast: "Created DEV-0215 offline. Its code may clash until diskette doctor checks it."

#### Merge driver

- The project's `.gitattributes` gets the line:

  ```
  .diskette/sequence merge=diskette-sequence
  ```

- The clone's `.git/config` gets, through `git config --local`:

  ```
  merge.diskette-sequence.name   diskette sequence counters
  merge.diskette-sequence.driver diskette sequence %O %A %B %P
  ```

- A new hidden command, `diskette sequence`, takes exactly those four arguments, loads the project from `%P`, and writes the larger counter of each key into `%A`. When it cannot parse a side it exits 1, and git leaves the usual conflict.
- `diskette init` writes both when the project is in a git repository. A new health kind, `merge-driver`, reports either part missing, and the doctor's fix adds it.

#### Error handling

| Case | Result |
|---|---|
| Remote unreachable, no credentials, deadline passed, unknown remote | Local counter and a warning |
| 5 refusals in a row | Local counter and a warning naming the contention |
| Unreadable counter on the ref | Local counter and a warning; the ref is left as it is |
| ssh asks for a passphrase with no agent | Waits for the 10 s deadline, then falls back; the one slow path |

#### Testing

Real git against a temporary bare repository as the remote, with no mocks:

- `gitseq`: seeding from a remote branch, two clones reserving at once get distinct numbers, a refusal and its retry, an unreachable remote, and a remote that hangs (a `GIT_SSH_COMMAND` that sleeps).
- `mint`: the fallback, and the local mirror kept in step.
- `diskette sequence`: a real `git merge` of two branches that both raised the counter.
- Doctor: the `merge-driver` report and its fix.
- The `warning` field over the API and MCP, and the web toast.
- Manual: GitHub accepts a push to `refs/diskette/sequence`.

### Feature checklist

#### Settings entry

The `sequence.remote` key in `.diskette/config.yml`: a remote name or `off`, defaulting to the detected remote. It is a project setting, shared through git, and has no row in the Settings modal.

#### Keyboard shortcut

N/A: filing a ticket keeps its existing paths.

#### Context menu entry

N/A: no new action.

#### Keyboard navigation

Unchanged. The warning toast is reached and dismissed as other toasts are.

#### Accessibility

The warning toast uses the existing warning variant of `useToast`, announced as other toasts are.

#### Components and styling

No new component. The board reuses the warning toast.

#### Responsive layout

Unchanged.

#### Read-only board

Unchanged: a viewer without write access cannot create tickets, so no reservation is attempted.

#### Empty, loading and error states

Filing waits up to 10 s for the remote. The fallback warning copy is in the Design section. No new empty state.

#### Live updates

A ticket filed from another clone appears once its branch is merged or checked out, as today. The reservation itself changes no ticket file.

#### CLI, MCP and API parity

Every surface files through `Create`, so each reserves the same way and returns the same `warning`. The merge driver is CLI only, since git calls it.

#### Bulk operations

N/A: each ticket reserves its own code; no selection applies.

#### Documentation

`diskette init --help` and `diskette doctor --help` name the merge driver. The README gains a short section on teams: the hidden ref, the fallback, and running the doctor's fix once per clone.

### Out of Scope

- Sprint codes (`SPRINT-NNNN`), which are minted from their files and can clash the same way; one person usually plans a sprint.
- A board that shows ticket state from every branch.
- Reserving codes for tickets filed offline once the remote is back; the doctor's duplicate fix covers a clash.

### Additional information

- Source: chat with the user on 2026-12-05.
- Design: N/A, no UI beyond the existing warning toast.
- Related: none
- Open questions: none
