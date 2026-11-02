---
title: Write a .gitignore in the tickets folder that keeps local notes out of git
type: feature
priority: Low
reporter: lioneil
points: 2
created: 2026-11-02T08:58:56+08:00
updated: 2026-11-02T08:59:30+08:00
---

`diskette init` writes a `.gitignore` inside the tickets folder (`docs/dev/.gitignore` by default) that keeps each ticket's local working folders, `progress/` and `sdd/`, out of git, so a new project needs no change to its own root `.gitignore`. Requested by the user on 2026-11-02.

### Need / Pain / Gain

`config.InitAt` in `internal/config/config.go` ignores each local document kind by appending a line such as `/docs/dev/**/progress/*` to the repository's root `.gitignore` (`IgnoreKind`, line 345). That edits a file that belongs to the project, the rule breaks when the tickets folder is moved or renamed, and subagent notes in an `sdd/` folder are not covered at all: this repo keeps them in `docs/sdd/` behind its own hand-written `.gitignore`.

### Business Value

A new project keeps local notes out of its history from the first commit, without anyone editing `.gitignore` by hand, and the rule moves with the tickets folder.

### User Story

As someone starting a diskette project, I want `diskette init` to keep the local working notes out of git on its own, so that drafts and agent notes are never committed by accident.

### Acceptance Criteria

1. [ ] **Given** a folder that is not a diskette project, **when** the user runs `diskette init`, **then** `<root>/.gitignore` exists under the tickets folder and holds `**/progress/` and `**/sdd/`, and `git status` shows no file under any ticket's `progress/` or `sdd/` folder.
2. [ ] **Given** `diskette init`, **then** the repository's root `.gitignore` is left as it was.
3. [ ] **Given** a project whose `config.yml` names more local kinds in `local_kinds`, **then** the tickets folder's `.gitignore` lists each of them, and adding a kind later adds its line there.
4. [ ] **Given** an existing project that ignores its local kinds through the root `.gitignore`, **when** the user runs `diskette doctor --fix`, **then** the rules move into the tickets folder's `.gitignore` and the old lines are removed from the root file; `diskette doctor` without `--fix` reports them.
5. [ ] **Given** a tickets folder that already has a `.gitignore` with other lines, **then** init and doctor add only the missing lines and keep the rest.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

N/A

#### Accessibility

N/A

#### Components and styling

N/A

#### Responsive layout

N/A

#### Read-only board

N/A

#### Empty, loading and error states

A `.gitignore` that cannot be written fails `diskette init` with the path and the operating system's message, before the column folders are created.

#### Live updates

N/A

#### CLI, MCP and API parity

CLI only: `diskette init` and `diskette doctor --fix`. The MCP tools and `/api/v1` do not create projects.

#### Documentation

The README's getting-started section says what `diskette init` writes, including the new `.gitignore`.

### Out of Scope

- Ignoring anything outside the tickets folder, such as the project's `docs/sdd/`.
- Changing which document kinds are local.

### Additional Information

- Where: `internal/config/config.go`, `InitAt` and `IgnoreKind`; `internal/cli/doctor.go` for the migration.
- Related: DEV-0004's ticket folder keeps its subagent notes in `progress/sdd/`, which `**/progress/` already covers.
- Open question: whether this repo's own `docs/sdd/` should move under the ticket folders once the rule exists.
