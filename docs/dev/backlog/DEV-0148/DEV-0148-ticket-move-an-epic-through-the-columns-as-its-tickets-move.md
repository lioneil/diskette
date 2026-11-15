---
title: Move an epic through the columns as its tickets move
type: feature
priority: Medium
reporter: lioneil
labels: [web, cli]
points: 5
sprint: SPRINT-0005
created: 2026-11-08T23:52:05+08:00
updated: 2026-11-15T16:29:21+08:00
links: {relates: [DEV-0062, DEV-0146]}
rank: 18584
---

An epic's column follows its tickets: it stays in the first column until one of its tickets is under way, moves to the first started column while work goes on, and moves to the first resolved column once every ticket is done. Nobody moves an epic by hand while it has tickets. Decided by the user on 2026-11-08.

### Need / Pain / Gain

An epic's column is set by hand today and drifts from its tickets: DEV-0094 is in `backlog` with 25 of its 26 tickets done, and DEV-0017 is in `in-progress` whatever its tickets do. Anyone reading the board or the Epics card has to count the tickets to know where an epic really is.

### Business Value

An epic's column is always true, with no upkeep: the board, the Epics card and `diskette list type=epic` say where each larger piece of work stands.

### User Story

As someone tracking epics, I want an epic to move through the columns by itself as its tickets move, so that its column always says where the work is.

### Acceptance Criteria

1. [ ] `.diskette/config.yml` gains `workflow.started`, the columns that mean work is under way, defaulting to every column between the second and the first resolved one (`in-progress` and `review` in this repo). `diskette check` reports a `started` column that is not in `columns` or is resolved.
2. [ ] An epic with tickets takes its column from them, counting the tickets outside the hidden columns: every ticket resolved means the first resolved column (`done`); any ticket in a started or resolved column means the first started column (`in-progress`); otherwise the first column (`backlog`).
3. [ ] The epic moves in the same write as the change that calls for it: a ticket moved, created, deleted or archived, a ticket's `parent` set or cleared (both the old and the new epic), and a ticket's type changed.
4. [ ] Moving an epic that has tickets, from the CLI, MCP, the API or the board, is refused with "DEV-0094 follows its tickets" and the hint "move its tickets instead". Archiving it is allowed, and an archived epic keeps its column.
5. [ ] An epic with no tickets keeps the column it has and moves by hand as any ticket does.
6. [ ] `diskette check` reports an epic whose column does not match its tickets, and `diskette doctor --fix` moves it. In this repo that moves DEV-0094 and DEV-0017 to the columns the rule gives.
7. [ ] In the drawer of an epic with tickets, the status menu is disabled with the reason "Follows its tickets", and on the board an epic card with tickets cannot be dragged to another lane.

### Feature checklist

#### Settings entry

The `workflow.started` key in `.diskette/config.yml`, with the default in criterion 1. No Settings modal entry.

#### Keyboard shortcut

Unchanged: `M` in the drawer of an epic with tickets opens the status menu disabled, with its reason.

#### Context menu entry

Unchanged: a card's or the drawer's Move items are disabled on an epic with tickets, with the reason "Follows its tickets".

#### Keyboard navigation

Alt+arrows on a focused epic card with tickets does not move it across lanes and announces "DEV-0094 follows its tickets".

#### Accessibility

Each disabled control keeps its reason as a tooltip and in its accessible description. The board's live region announces an epic that moves because a ticket moved: "DEV-0094 moved to Done".

#### Components and styling

No new component: the status menu and the card drag take a disabled state with a reason.

#### Responsive layout

Unchanged.

#### Read-only board

Unchanged: a viewer cannot move anything, and sees epics move as their tickets do.

#### Empty, loading and error states

The refusal in criterion 4 toasts the server's message on the board.

#### Live updates

An epic moved by a ticket's change from the CLI, an agent or another browser moves on the board, in the drawer and in the Epics card without a reload.

#### CLI, MCP and API parity

All through the domain, so `diskette move`, `ticket_move` and `PATCH /api/v1/tickets/{code}` follow the same rule and give the same refusal.

#### Bulk operations

A batch that moves several tickets of one epic moves the epic once, after the batch.

#### Documentation

The `diskette move` help text, the config reference for `workflow.started`, and the wiki page on epics if one exists.

### Out of Scope

- Hiding epics on the board: DEV-0149.
- Rolling up points or dates onto the epic.

### Additional Information

- Related: DEV-0062 moves the status menu into the drawer header; whichever ships second keeps the disabled state.
