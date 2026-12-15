---
title: Show shortcuts in the sidebar rows' tooltips
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 1
sprint: SPRINT-0006
created: 2026-11-23T18:49:29+08:00
updated: 2026-11-23T23:05:01+08:00
resolved: 2026-11-23T23:05:01+08:00
rank: 173056
---

### Goal

**As a keyboard user learning the board**, _I want each sidebar row's tooltip to name its page and its shortcut_, **so that** _I learn G then B, G then P and G then T from the rows I already click_.

### Need / Pain / Gain

The sidebar's Board, Planning and Tickets rows open the pages the G sequences open, and nothing on the rows says so: the sequences are listed only in the Keyboard shortcuts modal and the command palette. Other controls already name their key in a tooltip, such as "Toggle sidebar ([)" and "Keyboard shortcuts (?)".

### Business Value

People who hover a row learn its key and switch pages faster from then on. Requested by the user on 2026-11-23.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

Unchanged. The tooltips name the existing sequences: the Board row reads "Board (G then B)", the Planning row "Planning (G then P)" and the Tickets row "Tickets (G then T)". The Coming Soon rows keep their hints, since they have no shortcut.

#### Context menu entry

N/A

#### Keyboard navigation

Unchanged.

#### Accessibility

Each row's accessible name stays its label; the `title` gives it the shortcut as its description, which a screen reader reads after the name.

#### Components and styling

The `title` attribute on each `NavRow` in `Sidebar.vue`, which `NavRow` passes to the row, in the board's "Label (key)" form that `SidebarToggle.vue` and `ShortcutsTrigger.vue` use. No new component or class.

#### Responsive layout

Unchanged. A phone shows no hover tooltip.

#### Read-only board

Unchanged: the rows and the sequences are the same for a viewer.

#### Empty, loading and error states

N/A

#### Live updates

N/A

#### CLI, MCP and API parity

N/A: the sidebar is browser only.

#### Bulk operations

N/A

#### Documentation

N/A: the Keyboard shortcuts modal already lists the sequences.

### Out of Scope

- The settings button in the sidebar's footer, whose shortcut is Ctrl+, (Command+, on a Mac).

### Additional information

- Source: the user's request on 2026-11-23, during the Tickets page work.
- Design: N/A: a native tooltip with the copy above.
- Related: DEV-0086, which adds the Tickets row and G then T; this ticket's change is made on its branch.
- Open questions: none.
