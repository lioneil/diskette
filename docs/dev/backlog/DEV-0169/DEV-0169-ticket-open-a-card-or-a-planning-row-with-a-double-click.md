---
title: Open a card or a Planning row with a double-click
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 3
created: 2026-11-17T21:34:35+08:00
updated: 2026-11-17T21:37:27+08:00
links: {relates: [DEV-0171]}
rank: 162816
---

### Goal

**As a writer working the board or the Planning page**, _I want a single click on a kanban card or a Planning row to leave the drawer closed and a double-click to open it_, **so that** _I can focus, select and drag tickets without the drawer covering the lanes each time_.

### Need / Pain / Gain

A single click opens the drawer today. `web/src/components/board/KanbanCard.vue` draws the card as a link to the ticket's route (its root `Sheet` with `tag="router-link"`), and `web/src/components/planning/PlanningRow.vue` opens the ticket from the row button's `@click="open(ticket.code)"`. A click meant to focus a card, to start a selection (DEV-0171 on the board, DEV-0088 on the Planning page) or to reach the context menu (DEV-0037) pulls the drawer over the board. Requested by the user on 2026-11-17, blocked by DEV-0037: once a click no longer opens a ticket, the context menu's Open is the pointer's other way to it.

### Business Value

A single click becomes free for focus and selection, which bulk work on both surfaces needs, and the drawer opens only when it is asked for.

### Feature checklist

#### Settings entry

N/A: one behaviour on both surfaces, with no option.

#### Keyboard shortcut

Unchanged: Enter on a focused card or row opens the drawer, as today.

#### Context menu entry

Unchanged: Open stays the first item of the card's menu (DEV-0037) and of the row's menu.

#### Keyboard navigation

Unchanged: Tab, the arrow keys and Enter work as today. A single click puts focus on the card or row, and the arrow keys continue from there.

#### Accessibility

The card and the row keep their roles and accessible names. A double-click is a pointer shortcut: Enter and the context menu's Open reach the drawer without it. Focus stays visible after a single click, in both themes.

#### Components and styling

No new component and no change at rest. `KanbanCard.vue` stops its link from navigating on a single click and opens the ticket on `dblclick`; `PlanningRow.vue` moves `open(ticket.code)` from `@click` to `@dblclick`. Dragging a card or a row works as today.

#### Responsive layout

At 1440 px a double-click opens the drawer. At 390 px, where a double tap is slow and zooms in some browsers, a single tap still opens it, as today.

#### Read-only board

Same as a writer: a double-click opens the drawer, read-only.

#### Empty, loading and error states

N/A: no new state, copy or toast.

#### Live updates

Unchanged.

#### CLI, MCP and API parity

N/A: opening a ticket in the drawer is browser only.

#### Bulk operations

A single click stops opening the drawer, so DEV-0171 (cards) and DEV-0088 (rows) can give clicks to selection: Ctrl+click toggles a ticket and Shift+click selects a range, and a plain click focuses.

#### Documentation

None: no help text, README or wiki page says a click opens a ticket.

### Out of Scope

- The drawer's epic ticket rows (`EpicTicketRow.vue`) and the Epics card's epics (`PlanningEpic.vue`), which keep opening on a single click.
- Selecting a ticket with a click: DEV-0171 and DEV-0088.

### Additional information

- Source: the user's request in chat on 2026-11-17.
- Design: no mockup, since nothing changes at rest.
- Related: DEV-0037 (blocks this ticket: its context menu holds Open), DEV-0171 and DEV-0088 (selection by click).
- Where: `web/src/components/board/KanbanCard.vue` (the root `Sheet` with `tag="router-link"`), `web/src/components/planning/PlanningRow.vue` (the row `Button`'s `@click="open(ticket.code)"`).
- Open questions: whether a phone keeps a single tap to open; this ticket assumes it does.
