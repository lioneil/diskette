---
title: Default the acting identity to the git user, then the machine user
type: feature
priority: Medium
reporter: lioneil
labels: [Quality of Life, v1]
created: 2026-10-29T09:38:56+08:00
updated: 2026-11-26T19:25:10+08:00
rank: 24569
parent: DEV-0173
points: 3
sprint: SPRINT-0007
---

Make `diskette whoami` and `diskette serve` always resolve an identity: the handle set for the clone, else git's user (repository config, then global config), else the operating system user, so a fresh clone never runs without one.

### Need / Pain / Gain

Today the chain is: the handle in `.diskette/local.yml`, else the team member whose email is git's `user.email`, else the one whose name is git's `user.name`. When no team member matches, for example in a clone whose `.diskette/team.yml` is empty or excluded from git, `diskette whoami` fails with `no handle for this clone`, the board's `meta.me` is null, and new tickets get no reporter (see DEV-0015). Every fresh clone needs a manual `team add` plus `whoami` before it records who did what.

### Business Value

Every ticket, comment and move gets attributed from the first command, without a setup step that is easy to forget. Having an identity does not force an assignee, since a ticket can still be left unassigned.

### User Story

As someone who just cloned a diskette project, I want diskette to know who I am from git or my machine login, so that my tickets and comments are attributed without setting up the team first.

### Acceptance Criteria

1. [ ] **Given** no handle is set and a team member matches git's `user.email` or `user.name`, **when** I run `diskette whoami`, **then** it prints that member, as today.
2. [ ] **Given** no handle is set and no team member matches, **when** I run `diskette whoami`, **then** it resolves an identity from git's `user.name` (the repository's config before the global one), else from the operating system user, instead of failing.
3. [ ] `diskette serve` uses the same resolution, so the board's `meta.me` is never null.
4. [ ] `diskette whoami` says where the identity came from (set handle, team match, git or the machine), so a surprising result can be traced.
5. [ ] A ticket can still be created or edited with no assignee. The resolved identity sets the reporter and comment author only.
6. [ ] An identity from git or the machine user that names no team member is reported by `diskette check` or `doctor` as a warning, with the `team add` command that fixes it.

### Out of Scope

- Authentication or any check that the person is who git says they are.
- Changing how the MCP server's bearer token maps to an identity (DEV-0003).

### Additional Information

- Design: none.
- Related: DEV-0015 (warn when a new ticket gets no reporter), DEV-0012 (team file), DEV-0003 (MCP identity), `internal/cli/whoami.go`.
- Open questions: how a git name becomes a handle (a slug of `user.name`, the local part of `user.email`, or the machine login), and whether the fallback identity is added to `team.yml` automatically or used in memory only. Writing it to the file is simpler for later commands but creates a file the user did not ask for.
