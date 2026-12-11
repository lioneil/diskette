---
title: Archive, delete or retag several selected cards on the board
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
created: 2026-11-17T21:34:35+08:00
updated: 2026-12-11T21:10:10+08:00
links: {relates: [DEV-0090]}
sprint: SPRINT-0008
rank: 21376
assignee: lioneil
resolved: 2026-12-11T21:10:10+08:00
---

### Goal

**As someone grooming the board**, _I want to archive, delete, or set the priority or assignee of every selected card at once_, **so that** _a grooming pass ends in a few actions_.

### Need / Pain / Gain

With DEV-0171 the board can select cards and move them together, but each card is still archived, deleted, reprioritized or assigned on its own, from its drawer or DEV-0037's menu, and each archive and delete asks its own confirm. DEV-0090 does this for a selection of Planning rows. Requested by the user on 2026-11-17 as part of bulk commands on the board.

### Business Value

Grooming ends in a few actions: select the stale cards and archive them, select the urgent ones and raise their priority, select a person's share and assign it.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

None new. No key archives or deletes a selection, to keep removals deliberate; the actions are reached from the toolbar and the context menu.

#### Context menu entry

DEV-0037's menu opened on a selected card adds, after Move to and a separator, Priority and Assign to as submenus with the drawer's choices, then a separator, Archive, and Delete permanently in the danger color, all acting on the selection.

#### Keyboard navigation

The toolbar gains the new buttons after Move to, reached with Left and Right. Each picker and dialog takes focus when it opens, and Escape or Cancel returns focus to the button that opened it. After a removal, focus goes to the card below the last removed card in its lane, else the card above, else the lane's header.

#### Accessibility

The items are `menuitem`s named as labeled. The dialogs reuse the drawer's confirm dialogs, named "Archive 3 tickets?" and "Delete 3 tickets permanently?". Results are announced through the toast's live region. The danger item's contrast is the drawer's, in both themes.

#### Components and styling

The selection toolbar from DEV-0171 adds Priority, Assign to and a More actions menu holding Archive and Delete permanently, as DEV-0090 adds them to the Planning page's bar. The pickers are the drawer's; the dialogs are DEV-0090's. The mockup of the added buttons and the dialogs was approved on 2026-12-11.

#### Responsive layout

At 760 px and narrower the toolbar keeps Move to, Priority, More actions and Clear selection, and More actions holds Assign to, Archive and Delete permanently, as the Planning page's bar folds. No sideways scroll.

#### Read-only board

None of these actions show, since a viewer cannot select.

#### Empty, loading and error states

Toasts: "Set priority High on 3 tickets", "Assigned 3 tickets to lioneil", "Archived 3 tickets", "Deleted 3 tickets". Archive asks "Archive 3 tickets?" listing their codes; Delete permanently asks "Delete 3 tickets permanently?" and needs the count typed before Delete is enabled. A partly refused batch applies the rest, keeps the refused cards selected and toasts "Archived 2 of 3 tickets. DEV-0042 changed elsewhere."

#### Live updates

Lane counts update at once. A selected card changed elsewhere shows its new values; a removed card leaves the selection.

#### CLI, MCP and API parity

Browser only: one existing call per ticket (`edit --priority`, `edit --assignee`, `delete`, `delete --hard` and their `/api/v1` routes); the CLI and MCP keep acting on one ticket at a time.

#### Bulk operations

This ticket is the bulk action set for a board selection, after DEV-0171's Move to.

#### Documentation

None: no help text, README or wiki page changes.

### Out of Scope

- Moving a selection: DEV-0171.
- Adding or removing labels on a selection.

### Additional information

- Source: the user's request in chat on 2026-11-17.
- Design: the mockup in `mockup/index.html` beside this ticket, approved on 2026-12-11 with the Planning bar's fold at phone width.
- Related: DEV-0171 (blocks this ticket: it adds the selection and the toolbar), DEV-0090 (the same actions on the Planning page), DEV-0037 (the card's context menu).
- Where: the selection toolbar from DEV-0171, `web/src/composables/useTicketActions.js` (Archive, Delete), `web/src/composables/useTicketWrites.js`.
- Open questions: none.
