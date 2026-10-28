# Team file and opt-in emails

**Code:** DEV-0012
**Date:** 2026-10-28

## Problem

The team lives in `.diskette/config.yml`, which every project commits, and `init` and `import` seed it with the git user's handle, name and email. So any repo tracked with Diskette publishes its members' emails, this one included: its `config.yml` holds its owner's email, and the repo goes public as codrasil/diskette. A project cannot keep its team out of git without also losing the key, root and workflow that every clone needs.

## Goal

The team is its own file, `.diskette/team.yml`, which a project commits or keeps out of git as it chooses, while `config.yml` stays shared. Emails are written only when a member is added with `--email`. This repo keeps its `team.yml` out of git, uses the handle `lioneil`, and holds no copy of its owner's email in its current files.

## Design

### `.diskette/team.yml`

The file is a YAML list of members, each `{handle, name, email, kind}` with `email` and `kind` optional, in the same shape `config.yml`'s `team:` had:

```yaml
- handle: lioneil
  name: John Lioneil Dionisio
- handle: claude
  name: Claude
  kind: agent
```

- Loading a project reads `config.yml`, then `team.yml` beside it. A missing `team.yml` is an empty team. A `team.yml` that is not a list, or has an invalid or repeated handle, fails to load with an error naming `team.yml`, as `config.yml`'s team errors do today.
- A `config.yml` that still has a `team:` key fails to load with `config.yml team: the team lives in .diskette/team.yml` and the hint `move the team: list to .diskette/team.yml`, so a team is never dropped without notice.
- `team add` writes `team.yml`, creating it when missing, through the same node editing that keeps comments; `team list` reads it.

### Emails are opt-in

- `init`, and `import` through it, write `team.yml` with the git user's handle (from the part of `user.email` before the `@`, as today) and `user.name`, and no email. With no git user, no `team.yml` is written.
- `team add --email EMAIL` is the only way an email is written.

### Who am I

`whoami`, and every command that needs the clone's handle, picks it in this order:

1. the handle in `.diskette/local.yml`;
2. the member whose email equals git's `user.email`, ignoring case, among members that have one;
3. the member whose name equals git's `user.name`, ignoring case.

With no match the command fails as it does today, with the hint `run diskette whoami HANDLE`. When the team is empty, that failure and every refused handle (an assignee, a comment author, a mention, `whoami HANDLE`) get the hint `run diskette team add HANDLE` instead.

### This repo

- `config.yml` loses its `team:`; `team.yml` holds `lioneil` with the name `John Lioneil Dionisio` and no email.
- `.git/info/exclude` lists `.diskette/team.yml`, so the file is never committed here while other projects commit theirs.
- `CLAUDE.md` gets a short section for a fresh clone: add `.diskette/team.yml` to `.git/info/exclude`, run `diskette team add lioneil --name "John Lioneil Dionisio"`, then `diskette whoami lioneil`.
- The DEV-0012 ticket's `reporter` is `lioneil`.
- The owner's email is removed from the current files: the DEV-0001 spec's config example and its team paragraph describe `team.yml` without an email, and the plan docs' commit commands read `-c user.email=<your email>`. Git history is left as it is.

### Packages

- `config`: `Team` loaded from `team.yml`; `AddMember` writes `team.yml`; `Load` refuses `team:` in `config.yml`; `InitAt` writes `team.yml` without an email.
- `domain`: `Me` matches by name after email; the empty-team hint in `checkHandle`.

## Testing

TDD, happy paths plus a test where one guards an invariant. Real temp directories and git.

- `config`: `init` writes `team.yml` with handle and name and no email, and `config.yml` has no `team:`; a missing `team.yml` loads as an empty team; `team:` in `config.yml` is refused; `AddMember` creates `team.yml` and keeps a hand-written comment on a second add.
- `domain`: `Me` matches by git name when no member has an email; an empty team refuses an assignee with the `team add` hint.
- `cli`: the existing team testscripts read and write `team.yml`.

## Out of scope

Rewriting git history to drop the email from earlier commits; a migration command for `team:` in an existing `config.yml` (the refusal names the move).

## Acceptance Criteria

1. `init` and `import` write `.diskette/team.yml` with the git user's handle and name and no email, and `config.yml` has no `team:`.
2. With no `team.yml`, reading and listing tickets works, and a command that needs a handle is refused with the hint `run diskette team add HANDLE`.
3. `whoami` finds the member from `local.yml`, then by git email when the member has one, then by git name.
4. A `config.yml` with a `team:` key is refused with a message naming `team.yml`.
5. In this repo, `config.yml` has no team, `team.yml` holds `lioneil` with no email and is not tracked by git, and `git grep` finds the owner's email in no tracked file.
6. The suite passes on Linux.

## Verification Plan

**VP-1: New project (AC 1, AC 3)**
- Preconditions: a built binary and an empty temp git repo with `user.email` and `user.name` set.
- Expectations: `init` writes the team to `team.yml` without an email, and `whoami` still finds the user.
- Verified when: `.diskette/team.yml` holds the handle and name and no `email`, `config.yml` has no `team:`, and `whoami` prints the handle with source `git`.

**VP-2: No team file (AC 2, AC 4)**
- Preconditions: the same project with `team.yml` deleted, then a `config.yml` with a `team:` key added by hand.
- Expectations: tickets are still readable without a team; an assignee is refused with the `team add` hint; the old layout is refused.
- Verified when: `list` exits 0, `new --assignee ada` exits 2 with `run diskette team add HANDLE`, and with `team:` in `config.yml` any command exits 2 naming `team.yml`.

**VP-3: This repo (AC 5)**
- Preconditions: the branch checked out.
- Expectations: the team is out of git and the email is gone from the tracked files.
- Verified when: `git ls-files .diskette` lists no `team.yml`, `git check-ignore -q .diskette/team.yml` succeeds, `diskette whoami` prints `lioneil`, and `git grep -c '@gmail\.com'` finds nothing.

**VP-4: Suite (AC 6)**
- Preconditions: the branch checked out.
- Expectations: the local checks the `ci` workflow runs.
- Verified when: `gofmt -l .` prints nothing, and `go vet ./...` and `go test -count=1 ./...` exit 0.
