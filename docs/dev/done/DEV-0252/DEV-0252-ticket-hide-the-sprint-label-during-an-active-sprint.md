---
title: Hide the sprint label during an active sprint
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 1
sprint: SPRINT-0010
created: 2026-12-16T18:06:56+08:00
updated: 2026-12-16T18:57:08+08:00
resolved: 2026-12-16T18:57:08+08:00
rank: 233472
---

### Goal

**As someone working through an active sprint on the board**, _I want the cards to leave out the sprint label_, **so that** _each card shows only what tells it apart from the others_.

### Need / Pain / Gain

While a sprint is active, the board lists only that sprint's tickets (`isInScope` in `web/src/composables/useBoardSprint.js`), so every card's sprint label (`kanban-card-sprint` in `web/src/components/board/KanbanCard.vue`) repeats the same code, such as `SPRINT-0001`. The user asked on 2026-12-16 to remove it then; the board header already names the sprint.

### Business Value

Cards carry less repeated text, so the priority and counts beside the label read at a glance.

### Acceptance Criteria

1. [ ] **Given** sprints are on and a sprint is active, **when** the board shows its cards, **then** no card shows the sprint label.
2. [ ] **Given** sprints are on and no sprint is active, **when** a card's ticket belongs to a sprint, **then** the card shows the sprint label as today.
3. [ ] **Given** sprints are off, **then** no card shows the sprint label, as today.
4. [ ] **When** a sprint starts or completes while the board is open, **then** the labels hide or show without a reload.

### Feature checklist

#### Settings entry

Unchanged: the sprints setting already turns the label off with sprints.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

Unchanged: the label is not focusable.

#### Accessibility

Unchanged: the card's accessible name never included the label, and the drawer still shows the sprint.

#### Components and styling

No new component or class. The existing `v-if` on the label gains the board's sprint scope from `useBoardSprint`. Mockup: N/A, the change removes one existing element.

#### Responsive layout

Unchanged at 1440 px and 390 px; the meta row has one item fewer.

#### Read-only board

The same for a viewer without write access.

#### Empty, loading and error states

N/A: until the meta loads, `useBoardSprint` reports no scope, so the label shows as today until then.

#### Live updates

A sprint started or completed from the CLI, an agent or another browser updates the shared sprints, and the labels follow (criterion 4).

#### CLI, MCP and API parity

N/A: the CLI and MCP show no cards.

#### Bulk operations

N/A

#### Documentation

None: no page documents the label.

### Out of Scope

- The planning view and the ticket drawer, which keep showing the sprint.

### Additional information

- Source: the user's request in the session of 2026-12-16, with a screenshot of the card `DEV-0162` showing `SPRINT-0001`.
- Design: N/A, removes one element in one state.
- Related: DEV-0231, built after this.
- Open questions: none.
