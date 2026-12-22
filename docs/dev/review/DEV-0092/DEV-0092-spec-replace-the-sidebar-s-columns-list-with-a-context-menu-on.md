# Give each board lane a context menu

**Code:** DEV-0092 · **Date:** 2026-12-22 · **Mockup:** the lane heads and menus of DEV-0182's mockup, in that ticket's `mockup/` folder

Each lane of the board gets a menu with the lane's own actions: collapse the other lanes, collapse the lane and add a ticket to it. The menu opens from a button in the lane's head, from a right click on the lane and from the keyboard. DEV-0182 adds a Sort by submenu to it. The server, the API, the CLI and MCP are unchanged.

## Decisions

Settled at the design review on 2026-12-22:

- **One button at the end of the head.** An `OverflowButton` follows the collapse button in every open lane. Rejected: opening the menu by right click only, which a touch screen and most users would never find.
- **No button on a collapsed lane.** The collapsed lane is 46 px wide and keeps its one Expand button. A right click on it, or the Menu key on that button, still opens the menu.
- **The unmounted sidebar list is deleted.** `SidebarColumns.vue` has been mounted nowhere since DEV-0184, which kept it until this menu took over its action. It goes with its test and the parts of `useColumnNavigation.js` that only it reads.
- **Built before DEV-0182.** Both change the same lane head, and one mockup covers both.

## User Stories

**US-1. As someone working the board**, _I want a Lane actions button on each lane_, **so that** _I can find what a lane can do_. Where: this ticket.

**US-2. As a mouse user**, _I want to right-click a lane's head or empty space for the same menu_, **so that** _I reach it where I am pointing_. Where: this ticket.

**US-3. As a keyboard user**, _I want the Menu key or Shift+F10 on a lane head's control to open the menu_, **so that** _I do not need a mouse_. Where: this ticket.

**US-4. As someone working the board**, _I want to collapse every other lane, and to show them all again_, **so that** _I can focus on one lane_. Where: this ticket.

**US-5. As a writer**, _I want New ticket in the menu_, **so that** _I can add to a lane from its top_. Where: this ticket.

**US-6. As a viewer without write access**, _I want only the actions I can run_, **so that** _the server refuses nothing I was offered_. Where: this ticket.

**US-7. As a phone user**, _I want the menu as a bottom sheet_, **so that** _its rows are easy to press_. Where: this ticket.

**US-8. As someone working the board**, _I want to sort one lane from its menu_, **so that** _it reads in the order its stage needs_. Where: sibling: DEV-0182, Sorting per lane.

## Acceptance Criteria

- AC-1: While a lane is open, its head shall show, after the collapse button, a button named "Lane actions for <Lane>" that opens the lane's menu under it. (US-1)
- AC-2: When the user right-clicks a lane outside its cards, the board shall open that lane's menu at the pointer. (US-2)
- AC-3: When the user right-clicks a card, the board shall open the card's menu alone. (US-2)
- AC-4: When the user presses the Menu key or Shift+F10 on a control in a lane's head or foot, the board shall open that lane's menu. (US-3)
- AC-5: The menu shall list Collapse other lanes, Collapse lane, a separator and New ticket, in that order. (US-1)
- AC-6: While the lane is the only one open, the first item shall read "Show every lane". (US-4)
- AC-7: While the lane is collapsed, the second item shall read "Expand lane". (US-4)
- AC-8: When the user picks Collapse other lanes, the board shall leave only that lane open and scroll it as near to the board's left edge as the board can scroll. (US-4)
- AC-9: When the user picks Show every lane, the board shall open every lane. (US-4)
- AC-10: When the user picks New ticket, the board shall open the New ticket modal with that lane as its column. (US-5)
- AC-11: While the board has no write access, the menu shall leave out the separator and New ticket. (US-6)
- AC-12: When the user presses Escape in the menu, the board shall close it and return focus to the control the menu was opened from, or to the lane's own button after a right click. (US-3)
- AC-13: When a pick opens or collapses lanes, focus shall go to the lane's actions button, or to its Expand button when the lane is now collapsed. (US-3)
- AC-14: When the user picks Collapse other lanes or Show every lane, the board shall announce "Showing only <Lane>" or "Showing every lane". (US-4)
- AC-15: While the window is 760 px wide or less, the menu shall open as a bottom sheet. (US-7)
- AC-16: The Keyboard shortcuts modal shall say in its board group that Menu or Shift+F10 opens the focused lane's menu as well as the focused card's. (US-3)
- AC-17: While the board shows a single lane, the menu shall leave out the first item. (US-4)
- AC-18: While the system asks for reduced motion, the board shall scroll to the lane with no animation. (US-4)

## Design

### `useLaneMenu`

A new `web/src/composables/useLaneMenu.js` takes the lane's name and title and returns `items`, `pick` and `isCollapsed`, with the first two as `useSprintMenu.js` returns them for a sprint. It reads `viewColumns`, `collapsed`, `isolated`, `isolateColumn` and `toggleColumn` from `useBoardView`, `canWrite` from `useMeta` and `open` from `useNewTicketModal`. `isolateColumn` already does both halves of the first item: it opens every lane when the lane stands alone. `DropMenu` closes and returns focus right after a pick, so a pick runs on the next tick. The collapsed lanes stay saved per project folder by `saveLanes` in `useBoardView.js`. A new `web/src/composables/useLaneScroll.js` scrolls to the lane once the other lanes have collapsed.

### `LaneMenu.vue`

A new `web/src/components/board/LaneMenu.vue` holds the `DropMenu` (`role="menuitem"`) and its `OverflowButton` trigger, as `SprintGroup.vue` composes them. It exposes the menu's `show`, so `KanbanColumn.vue` can open it through `useContextMenu`. The button is not shown while the lane is collapsed, and the anchor is then the fold button.

### `KanbanColumn.vue`

The lane's root takes the `contextmenu` handler and ignores an event from inside a `[data-card]`, through a selector `useContextMenu` takes as its optional third argument, because the card's handler in `KanbanCard.vue` does not stop the event. The root takes the `keydown` handler too, with the same exclusion, so the lane's head and foot both open the menu and return focus to the control that had it. New icons: `IconFoldHorizontal` and `IconUnfoldHorizontal`, both Lucide.

### Removal

`SidebarColumns.vue` and `web/tests/SidebarColumns.test.js` are deleted. `useColumnNavigation.js` keeps only the total that `Sidebar.vue` reads for the Board row's count, so it becomes `useBoardCount.js`, and its test keeps the cases for the total. `NavRow.vue` loses its `href` anchor row, which only the deleted list used.

### Tests

No new test file. The existing tests for the lane and for `useColumnNavigation` change where the markup and exports do.

## Verification Plan

### VP-1: Opening the menu (covers AC-1, AC-2, AC-3, AC-4, AC-12)
- **Preconditions:** a writer on a board with several lanes and cards.
- **Expectations:** the button, a right click and the keys open the lane's menu; a right click on a card opens only the card's menu.
- **Verified when:** each way opens one menu in a real browser, and Escape returns focus to the control that had it.

### VP-2: Items and lanes (covers AC-5, AC-6, AC-7, AC-8, AC-9, AC-13, AC-14, AC-17, AC-18)
- **Preconditions:** every lane open.
- **Expectations:** the items collapse and open lanes, and their labels follow the lanes' state.
- **Verified when:** the labels, the open lanes, the focus and the announcement match the criteria, and a reload keeps the collapsed lanes.

### VP-3: Writers and viewers (covers AC-10, AC-11)
- **Preconditions:** one board with write access and one without.
- **Expectations:** a writer can add a ticket from the menu; a viewer is not offered it.
- **Verified when:** the modal opens with the lane chosen, and the viewer's menu has two items.

### VP-4: Phone, themes and shortcuts (covers AC-15, AC-16)
- **Preconditions:** a 390 px window, and both themes.
- **Expectations:** the menu is a bottom sheet with no sideways page scroll, and the shortcut row names the lane.
- **Verified when:** screenshots at 390 px and 1440 px in both themes match the mockup.

## Amendments

- 2026-12-22, implementation: AC-8 changed from "scroll it to the board's left edge" to "scroll it as near to the board's left edge as the board can scroll". On a wide window the collapsed lanes and the open one fit, so there is nothing to scroll and the lane stays after the collapsed ones.
- 2026-12-22, review: AC-4 changed from "in a lane's head" to "in a lane's head or foot". The browser opens the menu from the foot's buttons as well, and focus did not return to them.
- 2026-12-22, review: AC-17 added. With one lane shown there are no other lanes to collapse, and the item only announced.
- 2026-12-22, review: AC-18 added. The ticket asks for reduced motion, and a smooth scroll set in script ignores the stylesheet's rule.
- 2026-12-22, review: AC-12 changed from "return focus to the control that had it" to "return focus to the control the menu was opened from, or to the lane's own button after a right click". The board's other context menus do the same after a right click.
