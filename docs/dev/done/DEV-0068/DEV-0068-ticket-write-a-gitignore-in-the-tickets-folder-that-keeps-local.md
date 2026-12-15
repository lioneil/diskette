---
title: Keep local ticket folders out of git with a .gitignore in the tickets folder
type: feature
priority: Low
reporter: lioneil
points: 3
created: 2026-11-02T08:58:56+08:00
updated: 2026-12-15T17:31:38+08:00
rank: 24562
parent: DEV-0173
labels: [v1]
sprint: SPRINT-0009
resolved: 2026-12-15T17:31:38+08:00
---

`diskette init` writes a `.gitignore` inside the tickets folder (`docs/dev/.gitignore` by default) that ignores every ticket's `artifacts/`, `sdd/` and `progress/` folders at any depth, and diskette stops writing to the repository's root `.gitignore`. Requested by the user on 2026-11-02, and widened on 2026-11-05 after `diskette doc <CODE> progress` added its line back to the root `.gitignore` once the user had removed it.

### Need / Pain / Gain

`config.InitAt` in `internal/config/config.go` ignores each local document kind by appending a line such as `/docs/dev/**/progress/*` to the repository's root `.gitignore`, through `Config.IgnoreKind`. `Service.docSlot` in `internal/domain/docs.go` does the same through its `s.cfg.IgnoreKind(kind)` call on every `diskette doc <CODE> <kind>` for a local kind, so a line the user removes from the root file comes back the next time anyone adds a progress document. That edits a file that belongs to the project, the rule breaks when the tickets folder is moved or renamed, and a ticket's `artifacts/` and `sdd/` folders are not covered at all: `docs/dev/done/DEV-0004/progress/sdd/` is ignored only because it is inside `progress/`.

### Business Value

A new project keeps local notes and artifacts out of its history from the first commit, without anyone editing `.gitignore` by hand, the rule moves with the tickets folder, and the root `.gitignore` stays as the project wrote it.

### User Story

As someone working in a diskette project, I want diskette to keep local working notes and artifacts out of git through a `.gitignore` in the tickets folder, so that drafts, agent notes and artifacts are never committed by accident and my root `.gitignore` is left alone.

### Acceptance Criteria

1. [ ] **Given** a folder that is not a diskette project, **when** the user runs `diskette init`, **then** `<root>/.gitignore` exists in the tickets folder and holds `**/artifacts/`, `**/sdd/` and `**/<kind>/` for each kind in `local_kinds` (`**/progress/` by default), and `git status` shows no file under any ticket's `artifacts/`, `sdd/` or `progress/` folder, at any depth. When the tickets folder is the project folder (`root: ./`), that file is the root `.gitignore`, and it holds only the local-kind lines, since `**/artifacts/` and `**/sdd/` there would ignore those folders anywhere in the repository.
2. [ ] **Given** `diskette init`, **then** the repository's root `.gitignore` is left as it was, or is not created when the folder has none, unless it is the tickets folder's own `.gitignore` (`root: ./`).
3. [ ] **Given** a project whose root `.gitignore` has no `/docs/dev/**/progress/*` line, **when** the user runs `diskette doc <CODE> progress`, **then** the root `.gitignore` is unchanged and the progress document is still ignored by git.
4. [ ] **Given** a project whose `config.yml` names more local kinds in `local_kinds`, **then** the tickets folder's `.gitignore` lists `**/<kind>/` for each of them, and adding a document of a kind missing from the file adds its line there. When the tickets folder has no `.gitignore`, adding a document of a local kind writes the whole set: `**/artifacts/`, `**/sdd/` (left out for `root: ./`) and every local kind.
5. [ ] **Given** an existing project whose root `.gitignore` holds diskette's old `/<root>/**/<kind>/*` lines, **then** `diskette doctor` and `diskette check` report a `gitignore` problem, and **when** the user runs `diskette doctor --fix`, **then** the tickets folder's `.gitignore` gets `**/artifacts/`, `**/sdd/` (left out for `root: ./`) and a `**/<kind>/` line for each old line, and the old lines are removed from the root file. A tickets folder's `.gitignore` that lacks a line is never reported, since that can be the user's own edit.
6. [ ] **Given** a tickets folder that already has a `.gitignore` with other lines, **then** init, doc and doctor add only the missing lines and keep the rest.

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

A `.gitignore` that cannot be written fails `diskette init` with the path and the operating system's message, before the column folders are created, and fails `diskette doc` before the document is written. The `gitignore` problem reads `.gitignore has the old lines for local ticket folders; diskette doctor --fix moves them to docs/dev/.gitignore`, with the tickets folder's path in place of `docs/dev`. When the tickets folder is the project folder, the problem reads `.gitignore has the old lines for local ticket folders; diskette doctor --fix rewrites them`, and the fix reports `rewrote the local ticket folder lines in .gitignore`. A failed write names the `.gitignore`, and `diskette init` writes it before `.diskette/`, so a failed init can be run again.

#### Live updates

Unchanged

#### CLI, MCP and API parity

`diskette init` and `diskette doctor --fix` are CLI only: the MCP tools and `/api/v1` do not create or repair projects. Adding a local-kind document through the CLI, the MCP tool or the API writes to the tickets folder's `.gitignore` the same way, since all three go through `Service.Doc`.

#### Bulk operations

N/A

#### Documentation

The README's "How tickets are stored" section shows the tickets folder's `.gitignore` in its project tree and says what it ignores, including that a column folder named `artifacts`, `sdd` or a local kind would be ignored too, and that a project with `root: ./` gets only the local-kind lines.

### Out of Scope

- Ignoring anything outside the tickets folder, such as the project's `docs/sdd/`.
- Changing which document kinds are local.

### Additional Information

- Where: `internal/config/config.go`, `InitAt` and `Config.IgnoreKind`; `internal/domain/docs.go`, `Service.docSlot`; `internal/cli/doctor.go` for the migration.
- This repo's root `.gitignore` has the `/docs/dev/**/progress/*` line; `diskette doctor --fix` moves it once this ships.
- Open questions: none. This repo's own `docs/sdd/` stays as it is: it has its own `.gitignore`, and folders outside the tickets folder are out of scope.

### Amendments

- 2026-12-15, design: criterion 5 changed from "the tickets folder's `.gitignore` gets the lines it is missing ... `diskette doctor` without `--fix` reports them" to a `gitignore` problem that `doctor` and `check` report only while the root `.gitignore` holds diskette's old lines, which `doctor --fix` moves. A tickets folder's `.gitignore` that lacks a line can be the user's own edit, and `check` and `doctor` report no state only a hand edit makes. Like the merge driver problem, the report fails `check`, and so a pre-push hook that runs it, until `doctor --fix` runs once after an upgrade. Criterion 1 names the local kinds from `local_kinds`. The open question is settled, and the Documentation item names the README section and the column-name caveat.
- 2026-12-15, review: criteria 1, 2 and 5 changed for a tickets folder that is the project folder (`root: ./`): its `.gitignore` is the root one, and it gets only the local-kind lines, since `**/artifacts/` and `**/sdd/` there would ignore those folders anywhere in the repository, against the Out of Scope line on the project's `docs/sdd/`; the user chose this over anchoring the lines to each column. Criterion 4 added the whole set when the tickets folder has no `.gitignore`, so a project whose root line was removed by hand still gets the artifacts and sdd lines; a file that does not exist holds no hand edit. The error states item adds the `root: ./` messages, and a failed init that can be run again.
