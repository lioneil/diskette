---
title: Record each ticket's history
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
created: 2026-10-29T23:14:38+08:00
updated: 2026-12-28T13:35:27+08:00
rank: 21752
labels: [v1]
points: 8
links: {blocks: [DEV-0287]}
sprint: SPRINT-0012
resolved: 2026-12-28T13:35:27+08:00
---

### Goal

**As someone reading a ticket**, _I want every edit and move of it recorded with who made it and when_, **so that** _I can follow what happened to the ticket during its development_.

### Need / Pain / Gain

Nothing records who changed a ticket, what changed or when. The ticket file holds only `created`, `updated` and `reporter`. A move renames the ticket's folder, and git sees it only once committed, under the committer's name and folded together with whatever else went into that commit. The sprint file's `added` and `removed` log is the one who-and-when record, and it covers sprint membership only. Changes come from the CLI, agents over MCP and the browser, and there is no way to tell them apart afterwards.

### Business Value

The record shows who moved a ticket, who reassigned it, when its priority changed, and whether a person or an agent did it, as Jira's per-ticket history does. A team relies on that trail in review and when a ticket goes wrong.

### Acceptance Criteria

1. [ ] **Given** a ticket is created, edited, moved, linked or unlinked, added to or removed from a sprint, archived or given a document, **when** the change is written through the CLI, MCP or the browser, **then** one entry is written with the acting handle, the time and the kind of change. A field change has its old and new value, and a move its old and new column.
2. [ ] Each entry is its own file in `.diskette/history/<code>/`, committed with the project, so a fresh clone has the full history and a renumber or move keeps it.
3. [ ] **Given** a ticket file is edited by hand, **when** the next diskette command or the server's refresh sees the change, **then** one entry records the changed fields with no known author, and seeing the same file again adds nothing.
4. [ ] A git merge of two clones that both changed the same ticket keeps both clones' entries, with no conflict in the history files.

### Feature checklist

#### Settings entry

N/A: every project records its history.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

N/A: this ticket draws nothing.

#### Accessibility

N/A: this ticket draws nothing.

#### Components and styling

N/A: the History tab is its own ticket, DEV-0287.

#### Responsive layout

N/A

#### Read-only board

Unchanged: a refused write records nothing.

#### Empty, loading and error states

An entry that cannot be written fails the command with the reason. The change stays in the ticket's file, and the next command records it with no author, so the history never misses a change that was saved.

#### Live updates

A new entry reaches an open board through the existing event stream.

#### CLI, MCP and API parity

The entries are written in `internal/domain`, so the CLI, MCP and the API all record them. Reading them is DEV-0287.

#### Bulk operations

Each ticket in a bulk change gets its own entry.

#### Documentation

The Ticket files page of the wiki guide describes the history files.

### Out of Scope

- Showing the history, which is DEV-0287.
- Comments, which stay in the ticket's comments.
- Reverting a ticket to an earlier state from its history.
- History for sprints, the team or wiki pages (DEV-0197 has the wiki's).
- Backfilling entries for changes made before the log exists, beyond the ticket's creation.

### Additional information

- Source: the user, who on 2026-12-26 described it as edit and move history like Jira's.
- Design: N/A, nothing is drawn.
- Related: DEV-0287, DEV-0282 (git conflicts in tickets), DEV-0016, DEV-0010, DEV-0003
- Decided by the user on 2026-12-28: one file per change, and a description edit records the names of the changed sections. The files are in `.diskette/history/<code>/`, outside the ticket's folder, so that a move on one branch merges with an edit on another.
