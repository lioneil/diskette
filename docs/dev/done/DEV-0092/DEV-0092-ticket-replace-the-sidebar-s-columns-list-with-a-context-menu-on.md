---
title: Replace the sidebar's Columns list with a context menu on each lane
type: feature
priority: Medium
reporter: lioneil
points: 3
created: 2026-11-03T08:38:48+08:00
updated: 2026-12-22T13:33:26+08:00
links: {blocks: [DEV-0182], relates: [DEV-0037, DEV-0057]}
rank: 22075
sprint: SPRINT-0010
resolved: 2026-12-22T13:33:26+08:00
---

Remove the sidebar's Columns section and give each board lane a context menu instead, holding the lane's actions: Collapse other lanes (Show every lane when the lane already stands alone), Collapse or Expand the lane, and New ticket in the lane.

### Need / Pain / Gain

The sidebar's Columns list repeats the lanes the board already shows, with their counts, and its one action (click a column to collapse every other lane) is hidden behind a hover title. It takes room in the sidebar that the views need, and it acts on the board from outside it. A menu on the lane itself puts the action where the user is looking, and makes room for more lane actions later (DEV-0057's Show all done belongs there).

### Business Value

The sidebar is left with navigation between views, and the board's lane actions are found on the lane, with a right click, the Menu key or a button, which is how people expect a board to work.

### User Story

As someone working the board, I want to right-click a lane and collapse the others or add a ticket to it, so that I can focus on one lane without going to the sidebar.

### Acceptance Criteria

1. [x] The sidebar no longer has a Columns section; its Views list (Board with its count, Planning), Later and the identity button are unchanged. Done by DEV-0184 on 2026-11-21, so this ticket dropped from 5 to 3 points on 2026-11-26.
2. [ ] **Given** a lane, **when** the user right-clicks its head or its empty body, or clicks the lane's "Lane actions" button in its head, or focuses a control in the lane head and presses the Menu key or Shift+F10, **then** the lane's menu opens with focus on its first item: at the pointer for a right click, under the button otherwise.
3. [ ] The menu holds, in this order: Collapse other lanes, Collapse lane, a separator, New ticket. When the lane is the only one open, the first item reads "Show every lane"; when the lane is collapsed, the second reads "Expand lane".
4. [ ] Collapse other lanes does what the sidebar's column link did: every other lane collapses, and the lane scrolls as near to the left edge of the board as the board can scroll. Show every lane expands them all. Both are remembered per project folder as collapsed lanes are today.
5. [ ] New ticket opens the New ticket modal with the lane as its column, as the lane's foot button does. It shows only for a writer.
6. [ ] A right click on a card opens the card's own menu (DEV-0037); the lane menu opens only from the lane head, its button and the lane's empty space.
7. [ ] Escape closes the menu and returns focus to where it was.

### Feature checklist

#### Settings entry

N/A: the menu has no preference to keep; the collapsed lanes are remembered as today in browser storage under `diskette.board.lanes`.

#### Keyboard shortcut

The Menu key and Shift+F10 on a focused control in a lane head open that lane's menu, the platform convention. The Keyboard shortcuts modal's row for these keys reads "Open the focused card's or lane's menu". No new letter key.

#### Context menu entry

This ticket creates the lane context menu. Items and their Lucide icons: Collapse other lanes / Show every lane (`fold-horizontal` / `unfold-horizontal`), Collapse lane / Expand lane (`chevrons-left-right`, as the head's collapse button), a separator, New ticket (`plus`). Later lane actions (Show all done from DEV-0057) join the same item list.

#### Keyboard navigation

The "Lane actions" button follows the collapse button in the lane head's Tab order and opens the menu with Enter or Space. In the menu, Up and Down move between items, Home and End go to the first and last, Enter runs an item, and Escape closes the menu and returns focus to the control that opened it. After Collapse other lanes, focus stays on the lane's actions button.

#### Accessibility

The button is named "Lane actions for <Lane>" and carries `aria-haspopup="menu"` and `aria-expanded`. The menu is `DropMenu`'s `role="menu"` with `menuitem` rows. Collapsing the other lanes announces "Showing only <Lane>" and Show every lane announces "Showing every lane" through the board's polite live region. Focus is visible on every row in both themes; nothing animates beyond the lanes' existing collapse transition, which reduced motion already turns off.

#### Components and styling

Reuses `DropMenu.vue` and `useContextMenu.js` (as the Planning page's rows and sprint groups do), the `Button` control (icon only, `xs`, as the collapse button) and `isolated` and `isolateColumn` from `useBoardView.js`. `useColumnNavigation.js` keeps only what the sidebar's Board count needs, or the count moves into `useBoard`. The lane head and the menu get a mockup for the user to approve before the Vue work starts.

#### Responsive layout

At 1440 px the menu opens at the pointer or under the button and flips to stay inside the window. At 390 px the "Lane actions" button opens the menu as a bottom sheet, as other menus do on a phone, with no sideways page scroll. The sidebar sheet loses the Columns section on a phone too.

#### Read-only board

A viewer without write access sees Collapse other lanes and Collapse lane; New ticket and the separator are left out. Nothing in the menu writes to the server except New ticket, which the server refuses for a read-only viewer as today.

#### Empty, loading and error states

The menu works on an empty lane. Before the board has loaded there are no lanes and so no menu. No toast: collapsing lanes changes the board in view, and New ticket keeps its modal's own messages.

#### Live updates

A lane added or removed in `.diskette/config.yml` appears or disappears on the next live reload with its menu; an open menu on a removed lane closes.

#### CLI, MCP and API parity

Browser only: collapsing lanes is a view of the board, and New ticket already maps to `diskette new --column`, the MCP create tool and `POST /api/v1/tickets`.

#### Bulk operations

N/A: the menu acts on one lane, and lanes are never selected together.

#### Documentation

The Keyboard shortcuts modal's Menu key row names the lane's menu. The README does not describe the sidebar's column list, so it needs no change.

### Out of Scope

- The card context menu (DEV-0037).
- Moving, renaming, adding or hiding lanes from the menu.
- Show all done in the menu: DEV-0057 adds it once both exist.

### Additional Information

- Asked for by the user on 2026-11-03: "Remove Columns section in sidebar and replace it with Context Menu in the board, per-lane (e.g. Collapse other lanes)."
- Related: DEV-0037 (card context menu), DEV-0057 (Done column window and its Show all done control), DEV-0076 (the isolated lane when returning from the Planning page).
- The sidebar's column link also took the user from the Planning page to the board; that path goes away with the section, and the Board view link remains.
