---
title: Change an active sprint's start date
type: feature
priority: Medium
reporter: lioneil
labels: [web, cli]
points: 2
created: 2026-11-08T22:48:23+08:00
updated: 2026-11-20T13:27:42+08:00
links: {relates: [DEV-0055, DEV-0075, DEV-0079]}
sprint: SPRINT-0005
rank: 22316
resolved: 2026-11-20T13:27:42+08:00
---

An active sprint's start date can be changed, from the board's Edit sprint dialog, the CLI, MCP and the API, so a sprint that began on another day than planned records the day it really began. Requested by the user on 2026-11-08.

### Need / Pain / Gain

`EditSprint` in `internal/domain/sprints.go` refuses a changed start once a sprint is active ("SPRINT-0001 is active", hint "only its end can change once it has started"), and the Edit sprint dialog disables its Start field for any sprint that is not planned (`startLocked` in `web/src/composables/useSprintDialog.js`). `StartSprint` keeps a start that was already set, even one in the future, so a sprint started early keeps its planned start: SPRINT-0003 was planned for 2026-11-15 to 2026-11-28, ran from 2026-11-05 and closed on 2026-11-08, and its file still says it started on 2026-11-15. Once a sprint is active, nothing can correct its start.

### Business Value

The sprint's dates match the work, so the burndown (DEV-0055), the points report (DEV-0056) and the sprint list read true, and a sprint started a day early or late needs no hand edit of its file.

### User Story

As someone running a sprint, I want to change its start date after it has started, so that the sprint records the day the work really began.

### Acceptance Criteria

1. [ ] **Given** an active sprint, **when** its start is changed to a valid date on or before today and on or before its end, **then** the sprint file records the new start, and its `committed` and `added` lists, their `at` times, its end, name, goal and Retro section are unchanged.
2. [ ] **Given** an active sprint, **when** its start is changed to a date after today, **then** the change is refused with "start 2026-11-20 is after today" and the hint "an active sprint has already started".
3. [ ] **Given** an active sprint, **when** its start is changed to a date after its end, **then** the change is refused with the existing "end 2026-11-15 is before start 2026-11-20".
4. [ ] **Given** an active sprint, **when** its start is cleared, **then** the change is refused with "start date is required for an active sprint", as an active sprint's end already is.
5. [ ] A planned sprint's dates change as they do today, and a closed sprint still keeps its dates ("a closed sprint keeps its dates").
6. [ ] **Given** the board may write, **when** the Edit sprint dialog opens on the active sprint, **then** its Start field is enabled, and a refused start is toasted with the server's message while the dialog keeps the typed values, as other refusals are today.
7. [ ] `diskette sprint edit SPRINT-0004 --start 2026-11-09`, the MCP `sprint_edit` tool and `PATCH /api/v1/sprints/{code}` accept the change under the same rules, and their help and descriptions say that start and end change while a sprint is planned or active.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A: the Edit sprint dialog is opened as it is today, from the sprint's menu on the Planning page.

#### Context menu entry

Unchanged: the sprint menu's Edit item opens the same dialog.

#### Keyboard navigation

The Start field joins the dialog's Tab order between Name and End for an active sprint, as it already is for a planned one. Enter in the field submits; everything else in the dialog is unchanged.

#### Accessibility

The Start field keeps its label. A refusal is announced through the existing toast. No new color or motion.

#### Components and styling

No new component. `useSprintDialog.js` sets `isStartLocked` only for a closed sprint, and `isStartRequired` for an active one, the way `isEndLocked` and `isEndRequired` work (the flags take the naming guide's `is` prefix). No mockup: the active sprint's dialog changes only in its Start field, which is enabled and shows the required mark End already shows.

#### Responsive layout

Unchanged at 1440 px and at 390 px: the dialog's fields keep their layout.

#### Read-only board

A viewer without write access (`can_write` false) cannot open the Edit sprint dialog, as today, and the server refuses the edit.

#### Empty, loading and error states

The refusals in criteria 2 to 4 are toasted with the server's message, as the dialog's refusals are today. A saved edit closes the dialog and focuses the sprint's group, as today.

#### Live updates

A start changed from the CLI, an agent or another browser updates the Planning page's sprint header without a reload, as a changed end does today. An edit made from a sprint read before another change is refused with the existing hash conflict.

#### CLI, MCP and API parity

`diskette sprint edit --start`, MCP `sprint_edit` and `PATCH /api/v1/sprints/{code}`, all through `EditSprint`. The `--start` flag text in `internal/cli/sprint.go` drops "a planned sprint only", and the `sprint_edit` description and its `start` field text in `internal/mcpserver/server.go` and `tools.go` follow.

#### Bulk operations

N/A: one sprint is edited at a time.

#### Documentation

The `diskette sprint edit` long help, the `--start` flag text, the MCP tool description and the `EditSprint` doc comment.

### Out of Scope

- Changing a closed sprint's dates, including correcting SPRINT-0003's.
- Asking at Start whether to move a future start to today; DEV-0079 previews the Start dialog's dates.
- Recomputing the `committed` list from the new start.

### Additional Information

- Related: DEV-0055 (burndown) counts from the start, which is why the start was locked; with this change it counts from the corrected start.
- Related: DEV-0075 shows an error on the End field when an active sprint's end is cleared; whichever ships second gives the Start field the same treatment.
- `StartSprint` fills an unset end as two weeks on (`AddDate(0, 0, 13)`), while sprints are now one week (`CLAUDE.md`, Sprints). That default is a separate change.
