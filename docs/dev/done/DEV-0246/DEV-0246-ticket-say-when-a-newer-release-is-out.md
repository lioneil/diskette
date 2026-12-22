---
title: Say when a newer release is out
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1]
points: 3
created: 2026-12-16T10:00:09+08:00
updated: 2026-12-22T16:42:15+08:00
links: {relates: [DEV-0245]}
sprint: SPRINT-0010
rank: 225280
resolved: 2026-12-22T16:42:15+08:00
---

### Goal

**As a Diskette user**, _I want Diskette to tell me when a newer release is out_, **so that** _I know to run `diskette self-update` without watching the releases page_.

### Need / Pain / Gain

Nothing tells a user that a new version exists, so an install stays on the version it started with. A short notice, checked at most once a day, closes that gap, and it is the only time Diskette would contact anything on the network, so it must be cheap, quiet in scripts and easy to turn off.

### Business Value

Users learn about fixes within a day of a release, and the notice points them to the one command that installs it.

### Approach

- At most once every 24 hours, Diskette asks GitHub for the latest release of `lioneil/diskette` and stores the answer and the time it asked in the per-user folder `internal/userdb` already uses (`os.UserConfigDir`). Every other run reads the stored answer and makes no request.
- The request has a short timeout (2 seconds) and never delays a command: it runs while the command runs, and a failure is ignored and retried after the next 24 hours.
- When the stored latest release is newer than the running version, `diskette --version` prints a second line, `diskette 0.2.0 is out: run diskette self-update`, and `diskette serve` prints the same line once at startup. Both go to stderr.
- The board's About modal shows the same notice under the version, from a new field on `/api/v1/meta` beside `version`.
- No request and no notice when the version is `dev`, when stderr is not a terminal (the About modal still shows a stored answer), when `CI` is set, or when `DISKETTE_NO_UPDATE_CHECK` is set to any value.
- A release candidate is compared as semver: `0.2.0-rc.1` is older than `0.2.0`, and GitHub's latest release skips pre-releases, so a user on a candidate hears about the final release.

### Acceptance Criteria

1. With a stored latest release newer than the running version, `diskette --version` and `diskette serve` print the notice line on stderr, and the About modal shows it.
2. A second run within 24 hours makes no network request.
3. With `DISKETTE_NO_UPDATE_CHECK=1`, with `CI` set, or with a `dev` build, no request is made and no notice is printed.
4. With the network down, every command runs as it does today, with no delay and no notice.
5. `diskette mcp` never prints the notice, since its stdout and stderr are the agent's.

### Feature checklist

#### Settings entry

No entry in the Settings modal: the check is turned off with the `DISKETTE_NO_UPDATE_CHECK` environment variable, which the README documents. The stored answer is in the per-user folder, and nothing goes into `.diskette/`.

#### Keyboard shortcut

N/A: a notice with no action.

#### Context menu entry

N/A: a notice with no action.

#### Keyboard navigation

The About modal's notice is text inside the modal, read in its order, with no new control.

#### Accessibility

The About modal's notice is plain text with the modal's text color, in both themes; it is not a live region, since it is there when the modal opens.

#### Components and styling

The About modal (`components/about/AboutModal`) gains one line of text under the version, with the modal's existing text styles. No new component.

#### Responsive layout

The line wraps inside the modal at 390 px.

#### Read-only board

A viewer sees the same notice: it describes the server's binary and changes nothing.

#### Empty, loading and error states

No stored answer, or a failed check, shows nothing: the modal and the commands look as they do today.

#### Live updates

N/A: the stored answer changes at most once a day, and the modal reads it each time it opens.

#### CLI, MCP and API parity

The CLI prints it on `--version` and at `serve` startup; `/api/v1/meta` carries it for the board. MCP never shows it, since an agent cannot act on it.

#### Bulk operations

N/A: one notice per binary.

#### Documentation

The README's Installation section (the notice and `DISKETTE_NO_UPDATE_CHECK`) and `docs/wiki/work/releases.md`.

### Out of Scope

- Installing the update, which `diskette self-update` does (DEV-0245).
- Any automatic update.
- A notice in the app bar or a toast.

### Additional information

- Source: the user's request in the session of 2026-12-16, after `v0.1.0` shipped.
- Design: N/A, one line of text in the existing About modal.
- Related: DEV-0245, DEV-0233 (the About modal and `/api/v1/meta` version).
- Open questions: none.
