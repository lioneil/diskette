---
title: Context menu for kanban cards
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
created: 2026-10-30T15:45:23+08:00
updated: 2026-11-21T00:53:42+08:00
rank: 52224
points: 8
sprint: SPRINT-0005
links: {blocks: [DEV-0169, DEV-0170]}
resolved: 2026-11-21T00:53:42+08:00
---

### Goal

**As someone triaging the board**, _I want to right-click a kanban card, or press the Menu key on it, and act on it from a menu_, **so that** _I can move, reprioritize, assign or copy it without opening its drawer_.

### Need / Pain / Gain

Every change to a card today starts by opening its drawer, or by dragging it. Moving a card to another lane, raising its priority or copying its link takes two or three steps and pulls the drawer over the board, which hides the lanes being worked on. The parts of a context menu exist: `useContextMenu` in `web/src/composables/useContextMenu.js` opens a menu on a right click, the Menu key and Shift+F10, and `DropMenu.vue` with `useDropMenu.js` opens at a point, holds submenus and rises as a bottom sheet on a phone; a Planning row uses both through `PlanningRowMenu.vue`. A kanban card has no menu. DEV-0169 and DEV-0170 wait on this ticket: the first moves opening a card to a double-click, leaving Open in this menu, and the second gives Planning rows and epics this same menu.

### Business Value

The common card actions become one right click or one key away, so triaging a lane stays fast and the board stays in view, and one ticket menu serves the board, the Planning page and the Epics card.

### Feature checklist

#### Settings entry

N/A: the menu has no preference to keep.

#### Keyboard shortcut

The Menu key and Shift+F10 on a focused card open the menu, the platform convention for a context menu, as on a Planning row today. Neither is one of the board's shortcuts in `web/src/composables/useShortcutTable.js`. Both get a row in the Keyboard shortcuts modal, "Open the focused card's menu", after "Move the focused card". No other new key.

#### Context menu entry

This ticket creates the ticket context menu and gives it to the kanban card. Its items come from one composable that takes a ticket and the viewer's access, mirroring `usePlanningRowMenu`, so DEV-0170 can give Planning rows and epics the same menu. Items, in order: Open (`IconExternalLink`, as the row menu has it), Move to (`IconColumns3`, a submenu of the visible lanes with the current one ticked), Move to the top of its lane and Move to the bottom of its lane (`IconArrowUpDown`, disabled with a hint at the lane's ends and while the board is not sorted by planning order), Priority (a new Lucide `signal` icon, a submenu with the current one ticked), Assign to (`IconUser`, a submenu of the team and Unassigned with the current one ticked), a separator, Copy link (`IconLink`), Copy file path (`IconCopy`), a separator, Archive (`IconArchive`) and Delete permanently (`IconTrash2`, in the danger color). Each item does what the drawer's control of the same name does, with the same toast, the same optimistic update and the same confirms for Archive and Delete permanently.

#### Keyboard navigation

A right click opens the menu at the pointer, and the keys open it under the card, with focus on its first item. Up and Down move between items, Home and End to the first and last, Right or Enter opens a submenu with focus on its current value, Left or Escape closes the submenu, Enter runs an item, and Escape closes the menu and returns focus to the card. Typing a letter jumps to the next item starting with it.

#### Accessibility

The menu is a `role="menu"` with `menuitem` rows; submenus are `menuitem`s with `aria-haspopup="menu"` and `aria-expanded`, and their rows are `menuitemradio`s with `aria-checked`. Each action that changes the board is announced through the live region, as the drawer's controls are. Focus is visible on every row in both themes.

#### Components and styling

Builds on `DropMenu.vue` and `useDropMenu.js`, which already open at a point (`show(el, from, at)`), hold submenus and turn into a bottom sheet on a phone, and on `useContextMenu.js` for the gestures. The actions reuse `useTicketWrites.js`, `useTicketActions.js` (Archive and Delete permanently, with their confirms) and the copy items of the drawer's `TicketMenu.vue`. A long press on a card opens the menu on a touch screen; nothing in the app handles a long press yet, so this ticket adds it. A mockup of the menu, its submenus and the phone sheet is approved before the build.

#### Responsive layout

At 1440 px the menu opens at the pointer and flips to stay in the window; submenus open to the right, or to the left near the edge. At 390 px a long press on a card opens the same items as a bottom sheet, with submenus as a second sheet level.

#### Read-only board

Only Open, Copy link and Copy file path show. The server refuses any write from another device with 403, as today.

#### Empty, loading and error states

A failed change returns the card to its old value and shows the error toast, as the drawer does. The Move to submenu lists every visible lane, so it is never empty.

#### Live updates

If the card changes on disk while the menu is open, the ticks in the submenus follow the new values; if the card is removed, the menu closes.

#### CLI, MCP and API parity

Already in place: every item maps to an existing command, MCP tool and `/api/v1` route (`move`, `edit --priority`, `edit --assignee`, `delete`, `delete --hard`).

#### Bulk operations

The menu acts on one card. DEV-0171 adds a selection of cards to the board, and there the menu opened on a selected card acts on the whole selection; DEV-0172 adds the selection's Priority, Assign to, Archive and Delete permanently.

#### Documentation

The Keyboard shortcuts modal's "Open the focused card's menu" row. No help text, README or wiki change.

### Out of Scope

- Context menus on lanes (DEV-0092), the drawer or the sidebar.
- The menu on Planning rows and epics: DEV-0170.
- Opening a card with a double-click: DEV-0169.
- Acting on several selected cards at once: DEV-0171 and DEV-0172.

### Additional information

- Source: the user's request on 2026-10-30; rewritten to the feature template and re-pointed on 2026-11-17.
- Design: a mockup of the menu, approved before the build.
- Related: DEV-0016, DEV-0026, DEV-0036, DEV-0082, DEV-0092; blocks DEV-0169 and DEV-0170; DEV-0171 and DEV-0172 build on it.
- Where: `web/src/components/board/KanbanCard.vue` (the root `Sheet` with `tag="router-link"`), `web/src/composables/useContextMenu.js`, `web/src/composables/usePlanningRowMenu.js` (`items`, the pattern for the item list), `web/src/components/containers/DropMenu.vue`, `web/src/components/ticket/TicketMenu.vue`.
- Open questions: none. Move to the top and bottom of its lane were added at design on 2026-11-20, matching the Planning row menu.
