---
title: Default the acting identity to the git user, then the machine user
type: feature
priority: Medium
reporter: lioneil
labels: [Quality of Life, v1]
created: 2026-10-29T09:38:56+08:00
updated: 2026-12-15T16:16:57+08:00
rank: 24555
parent: DEV-0173
points: 3
sprint: SPRINT-0009
resolved: 2026-12-15T16:16:57+08:00
---

Make `diskette whoami` and `diskette serve` always resolve an identity: the handle set for the clone, else the team member matching git's user, else an identity made from git's user (repository config, then global config), else one made from the operating system login, so a fresh clone never runs without one.

### Need / Pain / Gain

Today the chain is: the handle in `.diskette/local.yml`, else the team member whose email is git's `user.email`, else the one whose name is git's `user.name`. When no team member matches, for example in a clone whose `.diskette/team.yml` is empty or excluded from git, `diskette whoami` fails with `no handle for this clone`, the board's `meta.me` is null, and new tickets get no reporter (see DEV-0015). Every fresh clone needs a manual `team add` plus `whoami` before it records who did what.

### Business Value

Every ticket, comment and move gets attributed from the first command, without a setup step that is easy to forget. Having an identity does not force an assignee, since a ticket can still be left unassigned.

### User Stories

**US-1. As someone who just cloned a project**, _I want diskette to act as me from my git user_, **so that** _my tickets and comments carry my handle with no setup_. Where: this ticket.

**US-2. As someone with no git user set**, _I want diskette to fall back to my machine login_, **so that** _it still records who did what_. Where: this ticket.

**US-3. As someone surprised by the handle**, _I want `diskette whoami` to say where it came from and how to join the team_, **so that** _I can trace it and fix it_. Where: this ticket.

**US-4. As someone opening the board**, _I want Settings to say who I act as and where that came from_, **so that** _the board matches the CLI_. Where: this ticket.

**US-5. As a teammate already on the team**, _I want my handle set with `whoami`, or my team match, to work as it does today_. Where: exists, `Me` in `internal/domain/team.go`.

### Acceptance Criteria

1. [ ] **Given** no handle is set and a team member matches git's `user.email` or `user.name`, **when** I run `diskette whoami`, **then** it prints that member, as today. (US-5)
2. [ ] **Given** no handle is set and no team member matches, **when** I run `diskette whoami`, **then** it resolves an identity from git's user instead of failing. The handle is the part of `user.email` before the `@`, lowercased, with each run of characters other than `a` to `z`, `0` to `9` and `-` turned into one hyphen and the hyphens at either end removed: the rule `diskette init` uses to seed `team.yml`. With no `user.email`, or one that gives an empty handle, the same rule is applied to `user.name`. The name is `user.name`, else the handle. When that handle is already on the team, the identity is that member, with the team's name. Git reads the repository's config before the global one. (US-1)
3. [ ] **Given** no handle is set, no team member matches and git gives no handle, **when** I run `diskette whoami`, **then** it resolves the operating system login with the same rule (on Windows, the part after the last `\`), and the name is the account's full name, else the handle. When that handle is already on the team, the identity is that member, with the team's name. (US-2)
4. [ ] `diskette serve`, the board's `meta.me` and the MCP server's "You act as" line use the same resolution, so each has a value whenever `diskette whoami` prints one. (US-4)
5. [ ] `diskette whoami` says where the identity came from, in one line on stdout. With `--json`, the `source` field is `set`, `team`, `git` or `machine` (`as` stays for an agent's service), and a team match, which was `git`, becomes `team`. (US-3)

   ```
   lioneil (John Lioneil Dionisio), set with diskette whoami
   lioneil (John Lioneil Dionisio), the team member matching your git user
   john-dionisio1 (John Lioneil Dionisio), from your git user
   ada (ada), from your machine login
   ```

6. [ ] **When** the identity comes from git or the machine login and its handle is not on the team, `diskette whoami` also prints a warning on stderr with the `team add` command that puts it on the team, and exits 0. The command leaves out `--name` when the name is the handle. `diskette check` and `diskette doctor` are unchanged. (US-3)

   ```
   warning: you are not on the team, so no ticket can be assigned to you
   hint: run diskette team add john-dionisio1 --name "John Lioneil Dionisio"
   ```

7. [ ] An identity from git or the machine login is held in memory only: no command writes it to `team.yml` or `local.yml`. (US-1, US-2)
8. [ ] **Given** a handle set with `diskette whoami HANDLE` that is no longer on the team, **when** I run `diskette whoami`, **then** it fails with `HANDLE is not on the team`, as today. (US-5)
9. [ ] A ticket can still be created or edited with no assignee. The resolved identity sets the reporter and the comment author only, and assigning a ticket to a handle that is not on the team is refused, as today. (US-1)
10. [ ] The board's Settings dialog says in its "You are" row where the identity came from, in the words `diskette whoami` uses, and adds `not on the team` when the handle is not on the team. (US-4)

    ```
    lioneil, set with diskette whoami
    lioneil, the team member matching your git user
    john-dionisio1, from your git user, not on the team
    ada, from your machine login, not on the team
    Nobody yet, set with diskette whoami
    ```

### Feature checklist

#### Settings entry

Unchanged: nothing new to configure. A handle is still set with `diskette whoami HANDLE`, in `.diskette/local.yml`.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

Unchanged

#### Accessibility

Unchanged. The "You are" row is plain text in the Settings dialog's description list, and the sidebar user button's accessible name, `You are HANDLE. Open settings`, now has a handle in a fresh clone. The `whoami` warning uses the CLI's existing warning badge, which is plain text when stderr is not a terminal.

#### Components and styling

No new component or class. `SettingsModal.vue` picks the "You are" row's text from `meta.me.source`, with the strings in criterion 10; `diskette whoami` keeps its `code` element.

#### Responsive layout

Unchanged

#### Read-only board

Unchanged: a viewer sees the same "You are" row, which names the serving clone's identity.

#### Empty, loading and error states

- The `whoami` lines and the warning are in criteria 5 and 6.
- A set handle that is not on the team: `lioneil is not on the team`, as today.
- Nothing resolves (no git user and no usable login): `no handle for this clone`, with the hint `run diskette whoami HANDLE`, or `run diskette team add HANDLE` on an empty team, as today.
- `diskette serve --host 0.0.0.0` warns `devices on your network can edit tickets as HANDLE` with the resolved handle.

#### Live updates

Unchanged: the identity is resolved on each request from `local.yml`, the team and git, as today.

#### CLI, MCP and API parity

`diskette whoami` (CLI), `meta.me` in `GET /api/v1/meta` (API) and the MCP server's instructions all call `Me` in `internal/domain/team.go`, so they resolve the same identity.

#### Bulk operations

N/A: one identity per clone.

#### Documentation

The `whoami` command's `--help` text names the whole chain. The README's For Single Developer section says diskette acts as the git user from the start, and that `team add` is needed only to be assigned tickets.

### Out of Scope

- Authentication or any check that the person is who git says they are.
- Changing how the MCP server's bearer token maps to an identity (DEV-0003).
- Writing the resolved identity to `team.yml` or `local.yml`.
- A `diskette check` or `doctor` rule about the identity.

### Additional Information

- Design: approved in the session on 2026-12-15; no mockup, since the board change is the text of one existing row.
- Related: DEV-0015 (warn when a new ticket gets no reporter), DEV-0012 (team file), DEV-0003 (MCP identity), DEV-0202 (sidebar user row), `internal/cli/whoami.go`, `gitUser` in `internal/config/config.go`.
- Open questions: none.

### Amendments

- 2026-12-15, design: the handle from git follows the rule `diskette init` uses to seed `team.yml` (the local part of `user.email`, then `user.name`), so a fresh clone gets the handle `init` would have given the same person, and the machine login uses the same rule (criteria 2 and 3). The identity stays in memory, since `team.yml` is shared in some projects and excluded from git in others (criterion 7). The warning for an identity off the team moved from `diskette check` and `doctor` to `diskette whoami`, because `check` exits 1 on any problem and the pre-push hook runs it, so a check rule would block every fresh clone from pushing (criterion 6). Added: the exact `whoami` lines and `source` values, with a team match renamed from `git` to `team` (criterion 5), a set handle off the team still failing (criterion 8), and the Settings row (criterion 10). The open questions are settled.
- 2026-12-15, planning: criterion 6's warning changed from `john-dionisio1 is not on the team, so no ticket can be assigned to you` with an indented `Run` line to `you are not on the team, so no ticket can be assigned to you` with a `hint:` line. A terminal warning capitalizes its first letter, which would print the handle as `John-dionisio1`, and a piped warning printed no hint at all; a warning's hint now prints on a `hint:` line when piped, as an error's does. The command leaves out `--name` when the name is the handle.
- 2026-12-15, review: a handle made from git or the machine login that is already on the team is that member, with the team's name, and keeps its source (`git` or `machine`); the warning and the Settings row's `not on the team` appear only when the handle is not on the team (criteria 2, 3, 6 and 10). Before, a member that `init` added without an email, whose git name later changed, was told it was off the team and given a `team add` command that failed. The `team add` hint escapes the characters a shell reads inside double quotes.
