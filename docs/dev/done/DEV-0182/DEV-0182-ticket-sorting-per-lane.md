---
title: Sorting per lane
type: feature
priority: Medium
reporter: lioneil
points: 5
created: 2026-11-20T22:53:36+08:00
updated: 2026-12-22T14:25:34+08:00
links: {relates: [DEV-0037]}
rank: 21425
sprint: SPRINT-0010
resolved: 2026-12-22T14:25:34+08:00
---

### Goal

**As someone working the board**, _I want to give a lane its own sort, such as To Do by priority, while the other lanes follow the board's sort_, **so that** _each lane shows its cards in the order that suits its stage, with the newest finished tickets at the top of Done_.

### Need / Pain / Gain

The board has one sort for every lane: the toolbar's sort control (`useBoardSort.js`) sets `sort.field` in `useBoardView.js`, and `sortTickets` orders every lane by it. A lane that reads best by priority and one that reads best by recent change cannot both show that way. Reordering by hand (a drag in `useLaneSortable.js`, Alt and an arrow in `useCardMoveKeys.js`) only works while that one sort is planning order. Asked for by the user on 2026-11-20.

### Business Value

Each lane shows its cards in the order its stage needs, without changing the board's sort back and forth.

### Feature checklist

#### Settings entry

None in the Settings modal: the choice is made on the lane. A resolved lane (Done) starts at Recently done, and every other lane follows the board's sort. A lane's own sort is kept in this browser per project folder, in `PREFERENCES.laneSorts` (`diskette.board.lane-sorts`); a value that cannot be read restores the lane's default.

#### Keyboard shortcut

None: the sort changes rarely, and the lane's context menu opens with the Menu key or Shift+F10.

#### Context menu entry

The lane context menu of DEV-0092 gains Sort by (`IconArrowUpDown`), a submenu of radio rows: "Same as the board", a separator, then the board's sorts from `useBoardSort.js` (Planning order, Priority, Code, Recently updated), and Recently done on a resolved lane, with the lane's choice ticked. It comes before the menu's separator and New ticket.

#### Keyboard navigation

The Sort by submenu is reached as any submenu: Right or Enter opens it with focus on the ticked row, Enter picks, Escape closes. A lane with its own sort shows a button in its head after the count, reached with Tab, which opens the same Sort by menu under it; after a pick, focus returns to the button, or to the lane's actions button when the lane goes back to the board's sort and the button goes away.

#### Accessibility

The head button is named "Sorted by Priority" (the lane's sort label) and has that as its tooltip. A pick is announced through `useAnnounce`, such as "To Do sorted by Priority" or "To Do follows the board's sort". The button's focus ring shows in both themes.

#### Components and styling

The submenu is a `DropMenu` submenu in the lane menu. The head button is an icon `Button` with `IconArrowUpDown`, named by its tooltip, placed in `KanbanColumn.vue`'s head (`kanban-column-head`). A mockup of the head with and without its own sort, and the open Sort by submenu, at 1440 px and 390 px in both themes, is approved before the build.

#### Responsive layout

The head button shows the icon alone at every width, since the label does not fit in a 272 px lane. At 390 px the menu is a bottom sheet with the submenu as a second level. No sideways page scroll.

#### Read-only board

A viewer (`can_write` false) can sort lanes, since sorting changes only what this browser shows. Reordering by hand stays writer only.

#### Empty, loading and error states

An empty lane keeps its sort and shows the empty lane as today. No toast: the change shows on the lane at once and is announced. Storage that cannot be written keeps the sort for this visit.

#### Live updates

A ticket that changes or joins a lane from the CLI, an agent or another browser takes its place by that lane's sort, as the board orders cards today.

#### CLI, MCP and API parity

Browser only: a lane's sort is a view of the board in this browser, as the board's sort is.

#### Bulk operations

N/A: sorting acts on a lane, and a selection of cards has no sort.

#### Documentation

None: the menu's labels and the head button's name say what each does.

### Out of Scope

- Sorting a lane in descending order.
- Sharing a lane's sort through `.diskette/config.yml`.
- A sort for the Planning page's groups.

### Additional information

- Source: the user's request on 2026-11-20: "Sorting per lane".
- Design: a mockup, approved before the build.
- Related: DEV-0092 creates the lane context menu this adds to; DEV-0037's Move to the top and bottom of its lane, the drag in `useLaneSortable.js` and Alt and an arrow in `useCardMoveKeys.js` (`moveWithin`) check the sort before reordering, and each moves to checking the sort of the lane the card is in.
- Open questions: none. The choice goes in the lane menu so lane heads stay plain until a lane has its own sort.
- DEV-0140, an older ticket for the same feature, is archived as a duplicate; its Recently done default for resolved lanes joined this ticket on 2026-12-22.
