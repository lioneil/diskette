---
title: Rename a file when its title changes
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [cli, web]
points: 5
created: 2026-12-27T02:03:38+08:00
updated: 2026-12-27T02:03:38+08:00
---

### Goal

**As someone who plans in Diskette**, _I want a sprint's or a ticket's file to take a new name when I change its title_, **so that** _the file name says what the file is about_.

### Need / Pain / Gain

A file is named from the title it was created with and keeps that name. A sprint planned for ABC can become a sprint about XYZ when priorities change, and its file is still named ABC. `EditSprint` in `internal/domain/sprints.go` and `Update` in `internal/domain/update.go` write the new title and leave the file where it is.

This repository has examples: `SPRINT-0003-a-tidier-ticket-drawer.md` holds "Style guide migration", and DEV-0035's file still says "write reply to edit and delete" although replies left that ticket.

### Business Value

People and agents read file names in the editor, in git and in pull requests. A name that matches the title can be trusted.

### Acceptance Criteria

1. [ ] **Given** a sprint, **when** its name is changed from the CLI, MCP, the API or the board, **then** its file is renamed to `<code>-<slug of the new name>.md`.
2. [ ] **Given** a ticket, **when** its title is changed the same ways, **then** its file takes the new slug, and so does each document in its folder that has the old one, such as its spec and plan. The ticket's folder keeps its name, which is the code.
3. [ ] Every relative Markdown link to a renamed file, in the tickets and the wiki, points at the new name, as links do after `diskette move`.
4. [ ] **Given** a title whose slug is the one the file has, **when** it is saved, **then** no file is renamed.
5. [ ] **Given** a file whose name went out of date before this feature, **when** its title is saved again, even unchanged, **then** the file is renamed.
6. [ ] **Given** another file has the new name, **when** the title is saved, **then** the edit is refused with an error that names that file, and nothing is changed.
7. [ ] A closed sprint's file is renamed like any other, because its name can still be edited.

### Feature checklist

#### Settings entry

N/A: the file name follows the title for everyone, so a project's names stay consistent.

#### Keyboard shortcut

N/A: it happens on saving a title.

#### Context menu entry

N/A: it happens on saving a title.

#### Keyboard navigation

Unchanged.

#### Accessibility

Unchanged.

#### Components and styling

No new component. A document open beside its ticket is named by its path in the address, so the drawer follows it to the new path.

#### Responsive layout

Unchanged.

#### Read-only board

Unchanged: a viewer cannot change a title.

#### Empty, loading and error states

A refused rename shows its reason in the toast a refused title shows today. A title with no usable character gives the slug `untitled`, as in a new file.

#### Live updates

A rename from the CLI or an agent shows on an open board as an edit of the ticket or the sprint. An open edit of the same ticket keeps its text.

#### CLI, MCP and API parity

`diskette edit --title`, `diskette sprint edit --name`, `ticket_update`, `sprint_edit` and the two `PATCH` routes all rename, because the domain does it. The answer has the new `path`.

#### Bulk operations

N/A: a title belongs to one ticket or sprint.

#### Documentation

The Ticket files page of the wiki guide says today that a file keeps its name when the title changes. That sentence, the Sprints page and the `--help` of both edit commands change.

### Out of Scope

- Renaming a file whose title was changed by hand in an editor. Saving the title again with a command renames it.
- Links from outside the repository, such as a GitHub URL to the old file.
- A folder for each sprint (DEV-0121).
- Wiki pages (DEV-0196).

### Additional information

- Source: the user, on 2026-12-27.
- Design: N/A, because the board has nothing new to show.
- Where: `prepareRelocate` in `internal/domain/move.go` and `RewriteFiles` in `internal/mdlink/mdlink.go` already move files and rewrite links. `internal/domain/docs.go` names a new document with the ticket file's slug.
- Related: DEV-0121, DEV-0196, DEV-0051. DEV-0051 decided that a renamed sprint keeps its file name, and this ticket replaces that decision.
- Open questions: none.
