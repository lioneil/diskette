---
title: Context menu for kanban cards
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
created: 2026-10-30T15:45:23+08:00
updated: 2026-10-30T15:45:23+08:00
rank: 52224
---

Open a context menu on a kanban card with a right click or from the keyboard, holding the actions people take on a card without opening its drawer.

### Need / Pain / Gain

Every change to a card today starts by opening its drawer, or by dragging it. Moving a card to another lane, raising its priority or copying its link takes two or three steps and pulls the drawer over the board, which hides the lanes being worked on.

### Business Value

The common card actions become one right click or one key away, so triaging a lane stays fast and the board stays in view.

### User Story

As someone triaging the board, I want to right-click a card and act on it from a menu, so that I can move, reprioritize or copy it without opening it.

### Acceptance Criteria

1. [ ] **Given** a card, **when** the user right-clicks it, or focuses it and presses the Menu key or Shift+F10, **then** a menu opens at the pointer or under the card, with focus on its first item.
2. [ ] The menu holds, in this order: Open, Move to (a submenu of the visible lanes, the current one ticked), Priority (a submenu, the current one ticked), Assign to (a submenu of the team and Unassigned), Copy link, Copy file path, Archive, and Delete permanently in the danger color.
3. [ ] Each item does what the drawer's control of the same name does, with the same toast, the same optimistic update and the same confirms for Archive and Delete permanently.
4. [ ] **Given** the board is read-only, **then** the menu shows only Open, Copy link and Copy file path.
5. [ ] Escape closes the menu, or the open submenu first, and returns focus to the card.

### Feature checklist

#### Settings entry

N/A: the menu has no preference to keep.

#### Context menu entry

This ticket creates the card context menu. Items, labels, Lucide icons and order: Open (`panel-right-open`), Move to (`columns-3`), Priority (`signal`), Assign to (`user`), a separator, Copy link (`link`), Copy file path (`copy`), a separator, Archive (`archive`), Delete permanently (`trash-2`). Later features add to this menu through the same item list.

#### Keyboard shortcut

The Menu key and Shift+F10 on a focused card open the menu, the platform convention for a context menu. Both get a `Card actions` row in the Keyboard shortcuts modal. No other new key.

#### Keyboard navigation

Up and Down move between items, Home and End to the first and last, Right or Enter opens a submenu with focus on its current value, Left or Escape closes the submenu, Enter runs an item, and Escape closes the menu and returns focus to the card. Typing a letter jumps to the next item starting with it.

#### Accessibility

The menu is a `role="menu"` with `menuitem` rows, submenus are `menuitem` with `aria-haspopup="menu"` and `aria-expanded`, and their rows are `menuitemradio` with `aria-checked`. Each action that changes the board is announced through the live region as the drawer's controls are. Focus is visible on every row in both themes.

#### Components and styling

Builds on `DropMenu.vue` and `useDropMenu.js` (rows, icons, the check slot, Escape, roving focus), extended to open at a point and to hold a submenu. The actions reuse `useTicketWrites`, `useTicketActions` (Archive, Delete), `useCopy` and the drawer's menu items. The menu gets a mockup in the board mockup for the user to approve before it is built.

#### Responsive layout

At 1440 px the menu opens at the pointer and flips to stay on screen; submenus open to the right, or to the left near the edge. At 390 px a long press on a card opens the same items as a bottom sheet, with submenus as a second sheet level.

#### Read-only board

Only Open, Copy link and Copy file path show; the server refuses any write from another device with 403 as today.

#### Empty, loading and error states

A failed change returns the card to its old value and shows the error toast, as the drawer does. The Move to submenu lists every visible lane, so it is never empty.

#### Live updates

If the card changes on disk while the menu is open, the ticks in the submenus follow the new values; if the card is removed, the menu closes.

#### CLI, MCP and API parity

Already in place: every item maps to an existing command, MCP tool and `/api/v1` route (`move`, `edit --priority`, `edit --assignee`, `delete`, `delete --hard`).

#### Documentation

N/A: the Keyboard shortcuts modal documents the keys; no help text or README changes.

### Out of Scope

- Context menus on lanes, the drawer or the sidebar.
- Acting on several selected cards at once.

### Additional Information

- Related: DEV-0016, DEV-0026, DEV-0036
- Open questions: whether Move to should also offer Top of lane and Bottom of lane
