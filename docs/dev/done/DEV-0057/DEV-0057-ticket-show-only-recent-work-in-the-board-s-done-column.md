---
title: Show only recent work in the board's Done column
type: feature
priority: Medium
reporter: lioneil
points: 3
parent: DEV-0017
sprint: SPRINT-0002
created: 2026-11-01T15:12:59+08:00
updated: 2026-11-03T10:40:29+08:00
resolved: 2026-11-03T10:40:29+08:00
rank: 90112
---

Keep the board's Done column to the current work: while a sprint is active it shows only the tickets resolved since that sprint started, and a setting switches it to the tickets resolved in the last 14 days. A control at the foot of the column shows every done ticket on demand. No file moves or changes: only what the board shows.

### Need / Pain / Gain

The Done column shows every resolved ticket the project has ever had (28 today), so it grows without end and pushes the current sprint's finished work out of view. Sprint trackers clear it for each sprint: Jira's Scrum board shows only the active sprint's issues, and its Kanban board hides completed issues older than two weeks. Diskette can do the same without touching the files, because each ticket records when it was resolved (`resolved` in its frontmatter) and each sprint its start date.

### Business Value

The board reads as the state of the current sprint, which is what the team looks at it for. Finished work stays one click away, and the history stays in git and in the sprint files.

### User Story

As someone working a sprint on the board, I want the Done column to show what was finished in this sprint, so that the column tells me about the current work and does not grow forever.

### Acceptance Criteria

1. [ ] **Given** a sprint is active, **then** the Done column shows only the tickets whose `resolved` time is on or after the sprint's start date, and its count reads the shown number "of" the total done (for example "8 of 28").
2. [ ] **Given** the setting is "Last 14 days", **then** the Done column shows only the tickets resolved in the last 14 days, counted back from now.
3. [ ] **Given** no sprint is active and the setting is "Active sprint", **then** the Done column falls back to the last 14 days.
4. [ ] **When** the user clicks "Show all done" at the foot of the Done column, **then** every done ticket shows, and the control reads "Show recent only" to go back. The choice lasts until the page reloads.
5. [ ] The rule applies to every visible column listed under `workflow.resolved` in `.diskette/config.yml` (today Done), and hidden resolved columns (Archived) stay hidden as now.
6. [ ] Search, the board filters and the Sprint filter still find older done tickets: a ticket that matches the search or a filter shows in Done whatever its age.
7. [ ] Tickets without a `resolved` time in a resolved column (older files) count as old: they show only under "Show all done".
8. [ ] When a ticket is moved to Done, it shows at once, since its `resolved` time is now; when a ticket leaves Done, it disappears from the column as today.

### Feature checklist

#### Settings entry

A "Done column" row in a new "Board" section of the Settings modal, after Appearance: a radio group, "Active sprint" (the default, with the hint "Falls back to the last 14 days when no sprint is active.") or "Last 14 days". It is a per-viewer view preference, stored in browser storage under a new key `diskette.board.done` in `web/src/preferences.js`, next to `diskette.board.view` and `diskette.board.lanes`. With storage blocked, the default applies.

#### Keyboard shortcut

N/A: the setting is changed rarely, and "Show all done" is a button reached with Tab. No key is added to the shortcut table.

#### Context menu entry

N/A: the lane headers have no context menu yet (the card menu is DEV-0037). When a lane menu exists, "Show all done" belongs in the Done lane's menu.

#### Keyboard navigation

"Show all done" is a native button at the foot of the Done column, above New ticket, reached with Tab after the column's last card, and operated with Enter or Space. Focus stays on the button after it toggles, and its label changes. The Settings choice is a native radio group: Tab reaches the checked radio and the arrow keys change the choice.

#### Accessibility

The button's name is its visible text. The column count's accessible text reads "8 of 28 done tickets shown". Toggling announces "Showing all 28 done tickets" or "Showing 8 recent done tickets" through the board's polite live region. Contrast uses `--text-dim` for the count and the existing ghost button colors in both themes. Nothing animates.

#### Components and styling

Reuses `KanbanColumn.vue` (the count and the foot), the `Button` control (ghost, small, with new `IconEye` and `IconEyeOff` icons aligned with New ticket's `plus`), the shared `.radio` style and the Settings modal's existing choice control. The filter logic lives in a composable next to the board view (`web/src/composables/useBoard.js` or a new `useDoneWindow.js`), so it is unit tested with Vitest. Mockup under `progress/mockup/`, approved by the user before the Vue work starts: the Done column with "8 of 28" and the foot control, and the Settings row.

#### Responsive layout

At 1440 px and at 390 px the foot control sits under the column's last card, full column width at 390 px, with no sideways page scroll.

#### Read-only board

The same for a viewer without write access: the setting and the control only change the view, and nothing is sent to the server.

#### Empty, loading and error states

With no recent done tickets the Done column reads "Nothing done this sprint yet." (or "Nothing done in the last 14 days.") above the "Show all done" control. With no done tickets at all, the column shows its usual empty state and no control. No toast: the column itself changes.

#### Live updates

A ticket moved to Done from the CLI, an agent or another browser appears in the column at once with its new `resolved` time. Starting or completing a sprint from anywhere changes the window on the next live update, since the active sprint comes from `/api/v1/sprints`.

#### CLI, MCP and API parity

Browser only: it is a view of the board. The CLI and MCP already filter with `resolved` and sprint in their queries, and the files do not change.

#### Bulk operations

N/A: the window changes what the board shows and acts on no ticket.

#### Documentation

The README's description of the board gains a sentence on the Done column. No `--help` text changes.

### Out of Scope

- Moving or archiving done tickets.
- A configurable number of days: the window is 14 days.
- A Done view per closed sprint (the Planning page, DEV-0052, lists each sprint's tickets).

### Additional Information

- Related: DEV-0017 (parent epic), DEV-0033 (the active sprint chip and its "Show only its tickets" filter), DEV-0052 (Planning page), DEV-0037 (card context menu).
- Decided with the user on 2026-11-01: "Active sprint" is the default, "Last 14 days" is the alternative setting.
- Open question: should the Done column count tickets resolved during the sprint that are not in the sprint? This ticket counts them (it uses the resolved time against the sprint's start), which matches "work finished during this sprint".
