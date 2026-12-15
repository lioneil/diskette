---
title: Open the ticket context menu on Planning rows and epics
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
created: 2026-11-17T21:34:35+08:00
updated: 2026-11-17T21:37:27+08:00
links: {relates: [DEV-0082, DEV-0053, DEV-0087]}
rank: 163840
---

### Goal

**As a writer planning a sprint**, _I want a right click on a Planning row or on an epic in the Epics card to open the same context menu a kanban card has_, **so that** _I can move, reprioritize, assign and copy a ticket the same way wherever it shows_.

### Need / Pain / Gain

A Planning row opens its own menu today, on a right click, the Menu key, Shift+F10 or its ⋯ button: `web/src/components/planning/PlanningRowMenu.vue`, with items from `usePlanningRowMenu` in `web/src/composables/usePlanningRowMenu.js` (Open, Move to sprint, Move to the top or the bottom of its group, Copy link, Archive, Delete permanently). It has no Move to column, Priority, Assign to or Copy file path. DEV-0037 builds the kanban card's context menu with those items. The Epics card's epics (`web/src/components/planning/PlanningEpic.vue`) have their own menu since DEV-0147: `usePlanningEpicMenu` in `web/src/composables/usePlanningEpicMenu.js` gives Open, Show only its tickets, New ticket in this epic, Copy link, Archive and Delete permanently, from an actions button, a right click, the Menu key or Shift+F10; it has no Move to column, Priority, Assign to or Copy file path. Requested by the user on 2026-11-17, blocked by DEV-0037, whose menu this ticket reuses.

### Business Value

One menu, learned once, acts on a ticket wherever it appears, and planning changes need no trip to the drawer.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

The Menu key and Shift+F10 open the menu on a focused row, as today, and on a focused epic, as DEV-0147 built. The Keyboard shortcuts modal's "Card actions" row from DEV-0037 says it also works on Planning rows and epics. No new key.

#### Context menu entry

The row's menu becomes DEV-0037's ticket menu with the row's own moves added: Open, Move to (the visible columns), Priority, Assign to, then Move to sprint, Move to the top of its group and Move to the bottom of its group, a separator, Copy link and Copy file path, a separator, Archive and Delete permanently. The epic's menu is DEV-0037's items for the epic: Open, Move to, Priority, Assign to, Copy link, Copy file path, Archive and Delete permanently. The row's ⋯ button opens the same menu. The order is settled in the mockup.

#### Keyboard navigation

DEV-0037's: Up and Down between items, Home and End, Right or Enter into a submenu, Left or Escape out of it, Enter to run an item, and Escape to close the menu with focus back on the row or the epic.

#### Accessibility

DEV-0037's roles: a `menu` of `menuitem` rows, submenus with `aria-haspopup="menu"` and `aria-expanded`, and `menuitemradio` choices with `aria-checked`. The row and the epic keep their accessible names. Each change is announced as the drawer's controls announce it.

#### Components and styling

Reuses DEV-0037's ticket menu, its items and their actions, in place of `usePlanningRowMenu`'s own list for the items both menus share, and `useContextMenu.js` for the gestures; `PlanningEpic.vue` already binds the gestures through `usePlanningEpicGestures.js` (DEV-0147). A mockup of the row's and the epic's menus is approved before the build.

#### Responsive layout

As DEV-0037's menu: at 1440 px it opens at the pointer and flips to stay in the window; at 390 px it rises as a bottom sheet with submenus as a second level, and a long press opens it.

#### Read-only board

As DEV-0037: Open, Copy link and Copy file path only. The row's moves stay hidden from a viewer, as today.

#### Empty, loading and error states

A failed change puts the row or the epic back to its old value and shows the error toast, as the drawer does. Each item's toast is the drawer's.

#### Live updates

The ticks in the submenus follow a change made elsewhere while the menu is open, and the menu closes if its ticket is removed, as DEV-0037 sets for cards.

#### CLI, MCP and API parity

Already in place: every item maps to an existing command, MCP tool and `/api/v1` route (`move`, `edit --priority`, `edit --assignee`, `edit --sprint`, `delete`, `delete --hard`).

#### Bulk operations

The menu acts on one ticket. On a selected row, DEV-0088 and DEV-0090 turn the menu's actions onto the whole selection; this ticket keeps their rule.

#### Documentation

The Keyboard shortcuts modal's "Card actions" row names rows and epics. No README or wiki change.

### Out of Scope

- Dropdowns on the row's column, priority, assignee and points cells: DEV-0082.
- The drawer's epic ticket rows (`EpicTicketRow.vue`).
- Points in the menu, which DEV-0082 sets from the row.

### Additional information

- Source: the user's request in chat on 2026-11-17.
- Design: a mockup of the row's and the epic's menus, approved before the build.
- Related: DEV-0037 (blocks this ticket: it builds the menu), DEV-0082 (overlaps: it sets the column, priority and assignee from the row's cells, where this ticket sets them from the menu; points are DEV-0082's alone), DEV-0053 and DEV-0087 (the row menu today), DEV-0088 and DEV-0090 (selection).
- Where: `web/src/composables/usePlanningRowMenu.js` (`items`), `web/src/components/planning/PlanningRowMenu.vue`, `web/src/components/planning/PlanningRow.vue` (the `useContextMenu` call), `web/src/components/planning/PlanningEpic.vue` (the epic `Button`).
- Open questions: whether DEV-0082 keeps its column, priority and assignee dropdowns once this menu has those items, or shrinks to points.
