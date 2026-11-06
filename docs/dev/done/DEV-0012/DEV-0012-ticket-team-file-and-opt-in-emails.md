---
title: Team file and opt-in emails
type: feature
priority: High
reporter: lioneil
created: 2026-10-28T09:16:54Z
updated: 2026-11-01T15:06:06+08:00
resolved: 2026-10-28T09:32:01Z
parent: DEV-0001
rank: 136192
---

Move the team out of `.diskette/config.yml` into `.diskette/team.yml` and stop writing emails unless asked, so a project can keep its team out of git while its config stays shared. This repo keeps its `team.yml` out of git and uses the handle `lioneil`. Spec: [DEV-0012-spec-team-file-and-opt-in-emails.md](DEV-0012-spec-team-file-and-opt-in-emails.md).

### Need / Pain / Gain

`init` and `import` write the git user's email into the committed `config.yml`, so this repo carries its owner's email, and it goes public as codrasil/diskette.

### Business Value

A public repo built with Diskette, this one first, holds no personal email unless a member opts in.

### User Story

As the owner of a public repo tracked with Diskette, I want the team kept apart from the committed config and emails written only when I ask, so that publishing the repo does not publish my email.

### Acceptance Criteria

1. [ ] **Given** a new project, **when** `init` or `import` runs, **then** `.diskette/team.yml` holds the git user's handle and name, no email, and `config.yml` has no `team:`.
2. [ ] **Given** no `team.yml`, **when** a command needs a handle, **then** it is refused with the hint `run diskette team add HANDLE`, and reading tickets still works.
3. [ ] `whoami` finds the member by `local.yml`, then by git email when the member has one, then by git name.
4. [ ] This repo's `config.yml` has no team, its `team.yml` holds `lioneil` with no email and is not tracked, and no current file holds the owner's email.

### Out of Scope

- Rewriting git history to drop the email from earlier commits.

### Additional Information

- Related: DEV-0011 (same pull request), DEV-0006 (going public).
- Open questions: none.
