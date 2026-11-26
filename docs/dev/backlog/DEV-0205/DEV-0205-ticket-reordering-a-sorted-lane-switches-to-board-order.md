---
title: Reordering a sorted lane switches to Board order
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
sprint: SPRINT-0007
created: 2026-11-27T01:37:09+08:00
updated: 2026-11-27T01:37:35+08:00
links: {relates: [DEV-0182, DEV-0140]}
---

### Goal

**As someone ordering the board by hand**, _I want to drag a card, or move it with Alt and an arrow or the card menu, while the board is sorted by another field, and have the board switch to Board order and keep the order I see with my change applied_, **so that** _I can start from a sort such as Priority and then put a few cards on top without the board refusing the move_.

### Need / Pain / Gain

Reordering by hand only works while the board's sort is the rank order (Board order, or Planning order while sprints are on). In any other sort the board refuses the move:

- a drag within a lane is put back, and `drop` in `web/src/composables/useLaneSortable.js` shows the toast "Switch to Board order to reorder";
- Alt with Up or Down announces the same through `moveWithin` in `web/src/composables/useCardMoveKeys.js`;
- the card menu's "Move to the top of its lane" and "Move to the bottom of its lane" are disabled, with the hint "Sorted by Priority. Sort by board order to reorder.", built by `items` in `web/src/composables/useTicketContextMenu.js`.

A user who sorts by Priority to get a rough order and then wants a few cards at the top has to switch back to Board order, where the priority order is gone, and move every card by hand. Asked for by the user on 2026-11-27.

### Business Value

A sort becomes a starting point for the board's order: one pick of Priority and a few drags give the order the team works from, saved in the files as the one order every list follows.

### Acceptance Criteria

- Dragging a card to a new place in its own lane, Alt with Up or Down on a card, and the card menu's "Move to the top of its lane" and "Move to the bottom of its lane" all work while the board is sorted by Priority, Code or Recently updated.
- Such a move switches the board's sort to the rank order (Board order, or Planning order while sprints are on) and saves a new rank order in which every lane shows its cards as the old sort showed them, with the moved card at the place it was dropped or moved to. After the switch the board looks as it did before it, with only the moved card in a new place.
- Every lane the board shows is rewritten, collapsed lanes included, so each one keeps the order the old sort gave it. A column hidden from the board keeps its order.
- In each lane, the tickets the board lists with its filters cleared (the codes `laneOf` in `useTicketContextMenu.js` returns, which leave out the epics the board hides and the tickets outside the active sprint) are put in the old sort's order into the rank places those tickets held. Every other ticket of the lane keeps its rank place, so the Planning page's backlog order does not change.
- A card hidden by a filter or by the Done window is sorted with the rest. The moved card goes after the visible card it now follows, or before the visible card it now precedes at the top, as `dropPosition` in `web/src/composables/useDropPosition.js` works it out today.
- The server writes the whole new order in one change: one lock, every file checked against the hash the board read, and one live update. When any of those tickets changed in the meantime, nothing is written.
- A drop that leaves the card at its place, or Alt with an arrow on the first or last card, changes nothing and keeps the sort.
- A drop into another lane while sorted works as today: the card goes to the end of that lane's rank, the sort stays, and the card shows where the sort puts it.
- In Board order, every move works as today.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

Unchanged: Alt with Up or Down moves the focused card, and now works in any sort.

#### Context menu entry

The card menu's "Move to the top of its lane" and "Move to the bottom of its lane" are enabled in any sort. While the board is sorted by another field, their hint reads "Switches to Board order" (the rank order's name, so Planning order while sprints are on). "Already first" and "Already last" stay for a card at that end of the shown lane.

#### Keyboard navigation

Alt with Up or Down in a sorted board moves the card one shown place, switches the sort and keeps the focus on the moved card, as it does in Board order today. The toolbar's sort control then shows Board order checked.

#### Accessibility

The move's announcement ends with the switch:

```
DEV-0012 moved to position 1 of 8 in To Do. Sorted by Board order.
```

The "Switch to Board order to reorder" toast and announcement are removed.

#### Components and styling

No new component or class. The copy changes are the toast, the announcement and the menu hint given here.

#### Responsive layout

Unchanged: the drag, the keys and the card menu work at 1440 px and 390 px as they do today.

#### Read-only board

Unchanged: a viewer (`can_write` false) cannot drag or move cards, so the switch never runs, and the server refuses the order change from a viewer as it refuses any write.

#### Empty, loading and error states

The success toast:

```
Moved DEV-0012 within To Do. Sorted by Board order.
```

When the server refuses the change (a ticket changed in the meantime, or a file refused to be written), the card goes back, the sort stays, and the toast gives the server's message, as `fail` in `web/src/composables/useTicketWrites.js` does for a move today.

#### Live updates

Other browsers see the new rank order through the one live update and keep their own sort, since each browser keeps its sort in `PREFERENCES.boardView`. A change from the CLI, an agent or another browser to one of the rewritten tickets between the drag and the save makes the server refuse the whole change, as above.

#### CLI, MCP and API parity

The switch is browser only: the sort it switches from is a view kept per browser, and the CLI and MCP list tickets in rank order with no sort to switch from. The server gains one `/api/v1` route that writes the order of several lanes in one change, which the board calls. `diskette move --index` and the MCP move tool keep reordering one ticket at a time.

#### Bulk operations

N/A: a reorder moves one card. When DEV-0171 or DEV-0172 adds a reorder of several selected cards, it follows the same switch.

#### Documentation

Unchanged: no README or wiki page describes the sort's refusal today.

### Out of Scope

- The Planning page's sort: its row menu keeps "Sorted by Priority. Sort by planning order to reorder." from `usePlanningRowMenu.js`.
- A drop into another lane while sorted, which keeps today's behaviour.
- An undo of the rewrite: git keeps the old ranks.
- A sort for each lane on its own, which is DEV-0182.

### Additional information

- Source: the user's request in chat on 2026-11-27, with the use case: sort by Priority, then put a few cards on top, and have the board accept it and rewrite its order to the new list.
- Design: N/A, nothing new is drawn; the copy changes are listed in the checklist.
- Related: DEV-0182 (sorting per lane, in this sprint) and DEV-0140 (an older lane sort ticket whose criteria keep the "Switch to Manual order to reorder" toast, which this ticket removes). If DEV-0182 is merged first, a move in a lane with its own sort switches that lane alone to the rank order and rewrites that lane alone.
- Open questions: none.
