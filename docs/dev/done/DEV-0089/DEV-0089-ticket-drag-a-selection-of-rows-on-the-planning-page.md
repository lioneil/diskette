---
title: Drag a selection of rows on the Planning page
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
parent: DEV-0017
created: 2026-11-02T22:09:01+08:00
updated: 2026-12-10T13:42:10+08:00
rank: 21350
sprint: SPRINT-0008
resolved: 2026-12-10T13:42:10+08:00
---

A writer drags a selection of rows on the Planning page and drops them together into a sprint, the Backlog, or a place in a group. Follows DEV-0088, which adds the selection.

### Need / Pain / Gain

DEV-0088 lets a writer select rows and move them from a bar or a menu. A drag is the Planning page's quickest move for one row, and with a selection it would still lift only the row under the pointer, leaving the rest behind.

### Business Value

The drag a writer already uses for one row works for many, so the selection and the drag agree.

### User Story

As a writer planning a sprint, I want to drag my selected rows together so I can drop them at an exact place in another group.

### Acceptance Criteria

1. [ ] **Given** several selected rows, **when** the user drags the grip of one of them, **then** all selected rows lift together: the dragged row shows a badge with the count, and the other selected rows fade in place.
2. [ ] The drop line follows the pointer as it does for one row, and the headings show the tallies they would have after the drop, counting every selected ticket.
3. [ ] On the drop the selected tickets are placed together at the drop place, in their page order, and the toast reads "Moved 3 tickets to SPRINT-0003" with the target's new total.
4. [ ] Dragging the grip of an unselected row drags that row alone and leaves the selection as it was.
5. [ ] A partly refused drop puts the refused rows back and toasts as a partly refused move from the selection bar does: "Moved 2 of 3 tickets. DEV-0042 changed elsewhere."
6. [ ] **Given** no write access, **then** no grip shows, as today.
7. [ ] **Given** a drag in progress, **when** the user presses Escape, **then** the drag is cancelled: every row stays where it was, nothing is written and the selection is kept.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

Escape cancels a drag in progress, one row or a selection, and puts the rows back with no write; the Keyboard shortcuts modal lists it as "Cancel a drag" under On the Planning page. Added at review on 2026-12-10. Otherwise the keyboard moves a selection through the selection bar and the row menu that DEV-0088 adds.

#### Context menu entry

Unchanged.

#### Keyboard navigation

Unchanged: the drag is a pointer gesture, and its keyboard equivalent is DEV-0088's Move to sprint, top and bottom. Focus stays on the dragged row after the drop.

#### Accessibility

The drop is announced: "3 tickets moved to position 4 of 9 in SPRINT-0003". The count badge is hidden from screen readers, which hear the announcement. Faded rows keep their text contrast in both themes. Under reduced motion the lifted rows show no animation.

#### Components and styling

SortableJS's MultiDrag plugin, or the existing `usePlanningSortable.js` handling several rows itself, decided in the design. The count badge reuses Gesso's badge. A mockup of the lifted selection, its badge and the faded rows is approved before the UI is built.

#### Responsive layout

At 390 px a long press on a selected row's grip lifts the selection. No sideways scroll.

#### Read-only board

Unchanged: no grip, and the server refuses the writes with 403.

#### Empty, loading and error states

The same as one row's drag: the rows show at their new place while the writes wait, and a refused write puts them back with the server's reason.

#### Live updates

Live reloads wait while the selection is dragged and until every write is answered, as they do for one row.

#### CLI, MCP and API parity

Whatever DEV-0088 settles: the drop sends the same writes as the selection bar's moves with a position.

#### Bulk operations

This ticket is the drag form of a bulk move.

#### Documentation

N/A: no help text, README or wiki page describes the drag.

### Out of Scope

- Selecting rows by dragging a box around them.
- Dragging a selection on the board's lanes.

### Additional Information

- Where: `web/src/composables/usePlanningSortable.js`, `web/src/composables/usePlanningDrag.js`, `web/src/composables/useBacklogMoves.js`.
- Related: DEV-0088 (selection), DEV-0083 (positions and the drop line), DEV-0053 (drag between groups).
