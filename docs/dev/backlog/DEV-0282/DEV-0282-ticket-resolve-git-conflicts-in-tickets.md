---
title: Resolve git conflicts in tickets
type: feature
priority: Medium
reporter: lioneil
labels: [v1, cli]
points: 8
created: 2026-12-26T11:35:19+08:00
updated: 2026-12-26T11:35:19+08:00
---

### Goal

**As a member of a team that keeps its tickets in git**, _I want Diskette to merge two edits of one ticket, and to help me when it cannot_, **so that** _a merge does not leave a ticket broken or make me edit front matter by hand_.

### Need / Pain / Gain

A git merge driver resolves `.diskette/sequence`, and nothing handles a ticket file. When two branches change the same ticket, git writes conflict markers into its front matter, most often for `updated`, which every edit changes. The board and the CLI then cannot read the ticket until someone fixes it by hand.

### Business Value

Keeping tickets in git is the main idea of Diskette, so a team has to be able to change the same ticket on two branches safely.

### Feature checklist

#### Settings entry

N/A: the driver is set up as the one for the sequence is.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

The conflict dialog is a form: Tab reaches each conflicting field's two choices, and the main button saves.

#### Accessibility

Each choice is a radio group named after its field, and says which side a value comes from.

#### Components and styling

A banner on a ticket in conflict and a dialog that shows both sides of each field and of the text.

#### Responsive layout

At 390 px the two sides are one below the other.

#### Read-only board

The banner shows, without the dialog's button. The server refuses the write.

#### Empty, loading and error states

`check` names each ticket in conflict and its file. The board lists such a ticket with a conflict mark, where today it cannot be read.

#### Live updates

A ticket fixed in an editor or in git loses its banner on the next refresh. A save on a file that changed meanwhile is refused as other stale edits are.

#### CLI, MCP and API parity

The merge driver works by field: different fields merge, the newer `updated` wins, labels and links are joined, and the text gets git's own line merge. What is left is resolved with `diskette resolve CODE`, on the board or through MCP.

#### Bulk operations

`diskette resolve` without a code lists every ticket in conflict. Each is resolved on its own, since the choices differ.

#### Documentation

The Teams and Troubleshooting pages of the wiki guide, the README's team section, and the help of `check` and `doctor`.

### Out of Scope

- Conflicts in specs, plans and wiki pages, which are plain text that git merges by line.
- Running git merges from Diskette.

### Additional information

- Source: the user's list for v1.0.0 and after, 2026-12-26.
- Design: a mockup is approved before the UI is built.
- Related: DEV-0034 (ticket history, whose files have to merge too, built first), DEV-0009.
- Open questions: how a ticket that one branch moved and the other edited is merged, since a move renames its folder; and how a clone without the driver, or GitHub's own merge button, is covered. The ticket is split when it is planned if the driver and the board's dialog do not fit in 8 points.
