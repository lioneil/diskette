---
title: Show a ticket's history in a History tab
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [v1, web]
points: 5
created: 2026-12-26T14:45:51+08:00
updated: 2026-12-28T16:15:15+08:00
sprint: SPRINT-0012
rank: 21833
resolved: 2026-12-28T16:15:15+08:00
---

### Goal

**As someone reading a ticket**, _I want a History tab that lists every edit and move with who made it and when_, **so that** _I can see how the ticket reached its current state_.

### Need / Pain / Gain

DEV-0034 records each change to a ticket as a file in its folder. Without a view, reading the history means opening those files one at a time.

### Business Value

A person in review, or an agent picking up the work, reads what happened to a ticket in one place, as in Jira's History tab.

### Acceptance Criteria

1. [ ] **Given** a ticket is open in the drawer, **when** the user opens the History tab, **then** the entries show newest first, each with the person's avatar or the agent's handle, the time and a one-line description with the old and new value or column.
2. [ ] **Given** the History tab is open, **when** the ticket changes from the CLI, an agent or another browser, **then** the new entry appears without a reload.
3. [ ] An entry from a hand edit says that its author is not known.
4. [ ] `diskette show CODE` and its `--json`, the API and MCP return the history.

### Feature checklist

#### Settings entry

N/A: there is nothing to configure.

#### Keyboard shortcut

None new.

#### Context menu entry

Unchanged.

#### Keyboard navigation

Tab reaches the tab list, the arrow keys move between Comments and History, and Tab moves on into the chosen panel.

#### Accessibility

The tabs use the `tablist`, `tab` and `tabpanel` roles. The entries are a list, and each reads as one sentence with its full date and time. Contrast holds in every theme.

#### Components and styling

New: the tabs beside the drawer's comments, and a history row. The row reuses the avatar, the priority mark and the status styling the drawer has. A mockup is approved before the UI is built.

#### Responsive layout

At 1440 px and 390 px a long value wraps inside its row, with no sideways page scroll.

#### Read-only board

Shown the same: it is reading only.

#### Empty, loading and error states

A ticket from before the history was recorded shows its creation only, with a line that says earlier changes were not recorded. A failed load shows the reason and a Retry button.

#### Live updates

The tab updates through the existing event stream and keeps its scroll position.

#### CLI, MCP and API parity

`diskette show` and its `--json`, the API's ticket route, and `ticket_get` with the ticket resource. The spec decides whether a long history is returned whole or on request.

#### Bulk operations

N/A: a history belongs to one ticket.

#### Documentation

`diskette show --help`, and the Commands and AI agents pages of the wiki guide.

### Out of Scope

- Recording the entries, which is DEV-0034.
- Comments in the History tab.
- Reverting a ticket from its history, and filtering the entries.

### Additional information

- Source: split from DEV-0034 on 2026-12-26, which was 13 points as one ticket.
- Design: a mockup is approved before the UI is built.
- Related: DEV-0034 (blocks this ticket)
- Open questions: none.
