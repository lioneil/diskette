---
title: Keep each row on the Planning page to one line, with at most three labels
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
created: 2026-11-17T18:17:43+08:00
updated: 2026-11-17T20:59:07+08:00
links: {relates: [DEV-0160]}
resolved: 2026-11-17T20:59:07+08:00
rank: 161792
---

### Goal

**As a writer planning a sprint**, _I want every row on the Planning page to take one line, its title cut with an ellipsis and its labels capped at three with a "+N" chip for the rest_, **so that** _a sprint and the backlog read as an even list I can scan and drag without rows jumping in height_.

### Need / Pain / Gain

`web/src/components/planning/PlanningRow.vue` lets a long title wrap (`.planning-row-title`, `overflow-wrap: anywhere`) and lets the labels wrap under it (`.planning-row-summary`, a wrapping `Flex`), so a row on desktop is 40 px, 52 px or 76 px tall depending on its title and labels (measured in the DEV-0160 mockup). A ticket with four or five labels draws every one. Requested by the user on 2026-11-17.

### Business Value

Rows of one height make the Planning page denser and steadier: more tickets fit on screen while a sprint is balanced, and a drag shows where a row lands without the list reflowing around tall rows.

### Feature checklist

#### Settings entry

N/A: every row takes one line. No option.

#### Keyboard shortcut

N/A: the change is to how a row is drawn.

#### Context menu entry

Unchanged: the row menu keeps its items.

#### Keyboard navigation

Unchanged: the chips and the "+N" chip are text inside the row button and take no Tab stop. Up and Down between rows, Enter to open the drawer, and the Menu key or Shift+F10 for the row menu work as today.

#### Accessibility

The row's accessible name keeps the whole title and every label, the hidden ones included ("labels web, cli, server, and docs"), so a screen reader hears what the ellipsis and the "+N" chip cut. The "+N" chip is `aria-hidden`. A pointer user reads the full title in the title's native tooltip and the hidden labels in the "+N" chip's tooltip. The "+N" chip uses the default soft tint, checked for contrast on the row's hover fill in both themes. No motion.

#### Components and styling

Reuses `LabelChip` at `size="small"` for the first three labels and `Chip` with the default color at `size="small"` for "+N". The title ends in an ellipsis as `TicketLine.vue` cuts its title (`.ticket-line-title`: `overflow: hidden`, `text-overflow: ellipsis`, `white-space: nowrap`). A new composable, `useChipFit`, counts how many of the first three labels fit whole in the room the row leaves them; the rest go into "+N", so no chip is ever cut. No new component. A mockup of rows with no label, one, three and five labels and a long title, at 1440 px and 390 px, in both themes and on hover, is approved before the UI is built.

#### Responsive layout

At 1440 px a row is one 40 px line: the title takes the title cell and ends in an ellipsis when it is long, the chips are right-aligned at the end of the title cell on the same line, so they line up from row to row, and the column, priority, assignee and points cells keep their places. When the title cell is narrow, the title keeps at least 40% of it and the row shows fewer labels whole, counting the rest in "+N". A row narrower than 560 px, at 390 px or in a window from 761 px to about 900 px, keeps the three short lines a phone row has today (meta, title, column), each one line: the title ends in an ellipsis and the chips join the column on line 3, capped at three with "+N". When the chips do not fit line 3, the row shows fewer of them whole and counts the rest in "+N". No sideways scroll.

#### Read-only board

Same as a writer: the row is drawn the same way.

#### Empty, loading and error states

A ticket with no labels shows no chip. A ticket with three labels or fewer shows them all and no "+N" chip. Loading and errors are the page's own, unchanged. No toast, since nothing changes.

#### Live updates

A title or label changed from the CLI, an agent, the drawer or another browser redraws the row without a reload, as today, and the ellipsis and the "+N" count follow the new values.

#### CLI, MCP and API parity

Unchanged: browser only. The API already sends each ticket's whole title and labels.

#### Bulk operations

N/A: drawing a row is not an action.

#### Documentation

None: no help text, README or wiki page describes the row's layout.

### Out of Scope

- Expanding a row to show its whole title or every label in place; the drawer shows both.
- Filtering by pressing a chip or the "+N" chip; the Label filter menu does that.
- Changing how the board's cards draw labels.

### Additional information

- Source: the user's request in chat on 2026-11-17, filed outside the active sprint.
- Design: mockup at `progress/mockup/index.html` in this ticket's folder, approved on 2026-11-17 with the chips at the end of the title cell ("At the cell's end").
- Related: DEV-0160 (labels on the row), DEV-0071 (the row's accessible name).
- Where: `web/src/components/planning/PlanningRow.vue` (`.planning-row-summary`, `.planning-row-title`, the `LabelChip` loop and the 760 px query), `web/src/components/ticket/TicketLine.vue` (`.ticket-line-title`, the ellipsis to mirror), `web/src/components/containers/Chip.vue`.
- Open questions: none.
