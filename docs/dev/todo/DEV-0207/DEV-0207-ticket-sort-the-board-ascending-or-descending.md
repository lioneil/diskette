---
title: Sort direction rows in the shared Sort menu
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 3
created: 2026-12-05T21:17:17+09:00
updated: 2026-12-05T21:19:13+09:00
links: {relates: [DEV-0140]}
rank: 189440
---

### Goal

**As someone sorting the Board or the Planning page**, _I want the Sort menu itself to offer Ascending and Descending on every page that uses it_, **so that** _I can read the tickets the other way round, such as the oldest update first, and every Sort menu works the same_.

### Need / Pain / Gain

`SortControl` (`web/src/components/board/SortControl.vue`) draws the sort menu on the Board and Planning headers. Planning's menu ends its fields with a separator, then Ascending and Descending radio rows (`sortItems` in `web/src/composables/usePlanningView.js`), and its button shows the direction arrow through `SortControl`'s `direction` prop. The Board's menu offers its four fields only (`SORTS` and `sortItems` in `web/src/composables/useBoardSort.js`), its sort holds a field with no direction (`sort` in `web/src/composables/useBoardView.js`), and `sortTickets` orders each field one way. The direction rows are written by hand in each page's composable: `sortItems` in `usePlanningView.js` and `sortItems` in `web/src/composables/useTicketsView.js` (the Tickets page's phone sort submenu), so a page that leaves them out, as the Board does, drifts from the others. Asked for by the user on 2026-12-05.

### Business Value

The direction is defined once, in the component that draws every Sort menu, so the Board gains it and no page can drift again.

### Feature checklist

#### Settings entry

N/A: the direction is saved with the Board's view under `diskette.board.view` (`PREFERENCES.boardView`). A saved view without a direction, or with an unreadable one, restores the field's natural direction: ascending for Board order, Priority and Code, descending for Recently updated.

#### Keyboard shortcut

N/A: the Sort menu has no key of its own today, and Planning's direction rows have none.

#### Context menu entry

N/A: sorting belongs to the header's Sort menu.

#### Keyboard navigation

The Board's menu matches Planning's: Ascending and Descending are radio rows after a separator, reached with the arrows; Enter or Space picks one and the menu closes. Picking a field resets the direction to that field's natural one, as `pickSort` in `usePlanningView.js` does. Up and Down on the closed Sort button step through the fields only, since the direction rows carry `skipStep`, as Planning's do.

#### Accessibility

The direction rows are `menuitemradio` with `aria-checked`, as Planning's are. The Sort button passes `direction` to `SortControl`, so its name reads "Sort by Priority, descending" and the arrow follows the label, as on Planning.

#### Components and styling

No new component. `SortControl` draws the direction rows itself: when a page binds `v-model:direction`, the menu ends its fields with a separator and the Ascending and Descending radio rows, the button shows the arrow it shows today, and a pick emits `update:direction`. `BoardToolbar.vue` and `PlanningToolbar.vue` bind it, and the hand-written rows leave `usePlanningView.js`'s `sortItems`. One shared helper gives the two rows to the phone Filter and sort menus of Planning and Tickets (`useFilterSortMenu`'s Sort submenu, fed by each view's `sortItems`), so the rows have one definition. `useBoardView.js` gains `direction` in the sort and `sortTickets` reverses the compare for descending, with ties keeping the board order; Board order descending reverses each lane's rank order. Planning's menu looks and works as today.

#### Responsive layout

Unchanged: the Sort menu opens as a bottom sheet at 390 px, with the two rows at its end. No sideways page scroll at 1440 px or 390 px.

#### Read-only board

A viewer (`can_write` false) can change the direction, as they can change the field today. The server is unchanged.

#### Empty, loading and error states

N/A: the menu's rows are fixed. No toast, as for a field pick today.

#### Live updates

A ticket moved or edited from the CLI, an agent or another browser is placed by the current field and direction on the next reload, as today.

#### CLI, MCP and API parity

Browser only: `diskette list` has its own order, and the Board's sort is a view of this browser.

#### Bulk operations

N/A: sorting acts on no ticket.

#### Documentation

None.

### Out of Scope

- A sort per lane, which DEV-0140 covers.
- Dragging or moving a card by keys while the Board is sorted descending: it follows the rule for any sort other than Board order (`useCardMoveKeys.js` and `useTicketContextMenu.js` check `sort.field !== 'manual'`), and Board order descending joins that rule.

### Additional information

- Source: the user's request on 2026-12-05: "The SortControl (used in board and planning pages, I think), should have a way to toggle ASC/DESC. You're choice if you want it as separate menu item entry with horizontal separator, or a clickable button inside the menu item."
- Design: separate Ascending and Descending rows after a separator, the layout Planning's menu has today, drawn by `SortControl` itself so every page that uses it gets the same rows. Amended on 2026-12-05 after the user asked why the Board was not at parity: the rows move into the component, and Planning's hand-written copy is removed.
- Related: DEV-0140 (sort each lane on its own), DEV-0205 (reordering a sorted lane).
- Open questions: none.
