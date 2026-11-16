---
title: Show a ticket's labels on its row on the Planning page
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 2
sprint: SPRINT-0005
created: 2026-11-15T16:28:45+08:00
updated: 2026-11-16T08:43:35+08:00
links: {relates: [DEV-0130, DEV-0071, DEV-0082]}
rank: 18412
resolved: 2026-11-16T08:43:35+08:00
---

### Goal

**As a writer planning a sprint**, _I want to see each ticket's labels on its row on the Planning page_, **so that** _I can tell the web, CLI and server work apart while I balance a sprint, without opening each ticket_.

### Need / Pain / Gain

`web/src/components/planning/PlanningRow.vue` draws a row's type, code, title, column, priority, assignee and points, and no labels. The board's card draws them (`KanbanCard.vue`, a `LabelChip` per label under the title), and the Planning page already filters by them: the Label menu in `usePlanningView.js` (`menus`, key `label`) reads `t.labels` from the same rows. So the page can narrow its rows to a label it never shows. Requested by the user on 2026-11-15.

### Business Value

A sprint's mix of work (web, CLI, server, docs) reads at a glance from the Planning page, where sprints are balanced, and a row shows what the Label filter matched.

### Feature checklist

#### Settings entry

N/A: labels show on every row of a ticket that has them, as on the board's cards. No option.

#### Keyboard shortcut

N/A: the chips display labels and take no action.

#### Context menu entry

Unchanged: the row menu keeps its items.

#### Keyboard navigation

Unchanged: the chips are text inside the row button and take no Tab stop. Up and Down between rows, Enter to open the drawer, and the Menu key or Shift+F10 for the row menu work as today.

#### Accessibility

The row's accessible name gains its labels after the title, read as one phrase ("labels web and cli"), so a screen reader hears what a sighted user sees. The chips use `LabelChip`'s tints, which meet contrast in both themes on the board's cards; check them on the row's hover background as well. No motion.

#### Components and styling

Reuses `LabelChip` at `size="small"`, as `KanbanCard.vue` draws it, in a wrapping `Flex`. No new component or class beyond the row's own grid area for the labels. A mockup of a row with no label, one label and several labels, at 1440 px and 390 px, in both themes and on hover, is approved before the UI is built.

#### Responsive layout

At 1440 px the labels follow the title on its line and wrap under it when they do not fit, and the column, priority, assignee and points cells keep their places. At 390 px, where a row takes three short lines, the labels join the line with the column. No sideways scroll.

#### Read-only board

Same as a writer: labels are read-only text on the row.

#### Empty, loading and error states

A ticket with no labels shows nothing and keeps today's row height. Loading and errors are the page's own, unchanged. No toast, since nothing changes.

#### Live updates

A label added or removed from the CLI, an agent, the drawer or another browser updates the row without a reload, as the row's other fields do today.

#### CLI, MCP and API parity

Unchanged: the Planning page's tickets already include `labels` from the API, and `diskette edit --label`, the MCP edit tool and the `/api/v1` ticket routes already change them. Browser only.

#### Bulk operations

N/A: showing labels is not an action.

#### Documentation

None: no help text, README or wiki page describes the row's cells.

### Out of Scope

- Adding or removing labels from the row; DEV-0082 leaves labels out of the row's cells too.
- Filtering by pressing a chip; the Label filter menu does that.
- Changing how the board's cards draw labels.

### Additional information

- Source: the user's request in chat on 2026-11-15.
- Design: a mockup is made and approved before the UI is built (see Components and styling).
- Related: DEV-0130 (the Label filter), DEV-0071 (the row's accessible name), DEV-0082 (editable row cells).
- Where: `web/src/components/planning/PlanningRow.vue` (the row grid and its `grid-template-areas`, desktop and the 760 px query), `web/src/components/board/KanbanCard.vue` (the `LabelChip` loop to mirror), `web/src/components/ticket/LabelChip.vue`.
- Open questions: none.
