---
title: Filter Board, Tickets and Planning by epic
type: feature
priority: Medium
reporter: lioneil
labels: [web, components]
points: 5
created: 2026-12-05T21:14:58+09:00
updated: 2026-12-05T23:41:33+09:00
links: {relates: [DEV-0054]}
assignee: lioneil
resolved: 2026-12-05T23:41:33+09:00
rank: 188416
---

### Goal

**As someone working through an epic on the Board, Tickets or Planning page**, _I want one Epic menu among each page header's filters, with a No epic row and a search field_, **so that** _I narrow any page to one epic's tickets, or to the tickets with no epic, the same way on every page_.

### Need / Pain / Gain

Only the Planning page filters by epic, and it builds its Epic menu inline in `usePlanningView.js` (the `menus` computed, `epicMenu`). The Board's filters are Type, Priority, Assignee and Label (`keys` in `useBoardFilters.js`), and the Tickets page's are Type, Priority, Assignee, Label, Sprint and Column (`MENU_KEYS` in `useTicketsView.js`), so neither can show one epic's tickets. No page can show the tickets that belong to no epic. Asked for by the user on 2026-12-05.

### Business Value

An epic's tickets are one pick away on every page that lists tickets, and the menu looks and works the same wherever it appears, since one component draws it.

### Feature checklist

#### Settings entry

N/A: the Epic choice is part of each page's saved view: `diskette.board.view`, `diskette.tickets.view` and `diskette.planning.view` (`PREFERENCES` in `web/src/preferences.js`). No new key.

#### Keyboard shortcut

N/A: the Epic menu is reached with Tab like the other filter menus, and no filter menu has a key of its own.

#### Context menu entry

N/A: a filter menu belongs to the page header and has no context menu.

#### Keyboard navigation

The Epic menu works as the other filter menus do (`FilterPopover`): Enter or Space opens it, the search field takes focus, typing narrows the epics, Down moves to the first match, Space or Enter toggles an epic, and Escape closes the menu with focus back on its button. It is the last filter menu in each toolbar's Tab order, before Clear.

#### Accessibility

The button reads "Epic", with the count badge when a value is chosen, as the other filter menus do. Each row is a `menuitemcheckbox` named by the epic's code and title, with the epic glyph `aria-hidden`. The search field is named "Search epics". The Board's existing filter announcement (`useBoardFilterAnnouncement`) counts the Epic filter with the others. Focus and contrast use the toolbar's tokens in both themes.

#### Components and styling

New: `EpicFilter.vue` in `web/src/components/epics/`, built on `FilterPopover`, with `v-model` (the chosen codes) and `disabled`, drawing the epic glyph (`TypeGlyph` `epic`) before each epic's code and title and turning on the `DropMenu` search field DEV-0174 adds. New: a `useEpicFilter` composable that gives the menu's options: the open epics, then the resolved ones, then any chosen code no epic has any more, then No epic. `BoardToolbar.vue`, `TicketsToolbar.vue` and `PlanningToolbar.vue` each render `EpicFilter` after their filter loop, and Planning's inline Epic menu is removed. The phone's Filter and sort menu (`useFilterSortMenu`) reads its Epic submenu from the same composable. The mockup of the menu is approved before the UI is built.

#### Responsive layout

The Epic menu joins each toolbar's filter row, which scrolls sideways when short of room. At 390 px Planning and Tickets list Epic in the Filter and sort menu's submenus, and the Board's filter row keeps its menus as today, with Epic opening as a bottom sheet. No sideways page scroll at either width.

#### Read-only board

A viewer (`can_write` false) gets the Epic menu as a writer does, since filtering writes nothing. The server is unchanged.

#### Empty, loading and error states

With no epics the menu shows "No epics" alone as a dim row, since No epic would match every ticket. A chosen epic that was deleted stays listed by its code, as Planning's menu does today. While a page has nothing to filter the Epic menu is disabled with the page's other menus. Filtering toasts nothing.

#### Live updates

The menu's epics come from the board's tickets (`useBoard`), which `useLiveUpdates` reloads on every event, so an epic filed, renamed or archived from the CLI, an agent or another browser shows in the menu without a reload.

#### CLI, MCP and API parity

Browser only: `diskette list` and the MCP `ticket_list` tool list tickets by their fields, and a `parent=` query term is DEV-0054's.

#### Bulk operations

N/A: the menu filters the page and acts on no ticket.

#### Documentation

None: no README or wiki page lists the pages' filter menus.

### Out of Scope

- The search field in `DropMenu` itself, which DEV-0174 builds.
- The Epics page, epic progress and the card epic badge, which DEV-0054 covers.
- Epic progress inside the Epic menu's rows, which DEV-0163 covers.
- A `parent=` term in the list query language.

### Additional information

- Source: the user's request on 2026-12-05: "Epic dropdown menu in Board, Tickets, Planning PageHeader. Reused everywhere there's filter. Componentize."
- Design: approved by the user on 2026-12-05: one `EpicFilter` component on `FilterPopover`, with a No epic row. The menu mockup is shared with DEV-0174.
- Related: blocked by DEV-0174 (the search field). DEV-0054's board Epic filter criterion moves here. DEV-0146 built Planning's Epic menu.
- Open questions: none.
