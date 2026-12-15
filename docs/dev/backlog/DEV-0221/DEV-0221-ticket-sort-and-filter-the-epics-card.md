---
title: Sort and filter the Epics card
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
parent: DEV-0017
created: 2026-12-08T09:21:28+08:00
updated: 2026-12-08T09:21:31+08:00
rank: 202752
---

### Goal

**As someone planning on the Planning page**, _I want Sort and Filter buttons in the Epics card's header_, **so that** _I can order the epics and narrow them to the ones I am after, as the board, the Planning page and the Tickets page already let me do with tickets_.

### Need / Pain / Gain

The Epics card lists its epics in board order, the open ones first and the done ones under the Done heading, and the search field is its only way to narrow them. As the number of epics grows, finding the high-priority ones, or the ones assigned to someone, means scrolling the whole list. Requested by the user on 2026-12-08.

### Business Value

Larger projects can plan from the Epics card without scrolling it end to end, and the card works like every other list in the app.

### Feature checklist

#### Settings entry

N/A in the Settings modal. The chosen sort and filters are kept in browser storage under a new `PREFERENCES` key in `web/src/preferences.js`, `epicsView` (`diskette.planning.epicsView`), as `planningView` keeps the Planning page's. Restoring it keeps the default for any part it cannot read. The default is Board order with no filter, which is the card's order today.

#### Keyboard shortcut

None. Shift+F keeps opening the card's search, and the new buttons are reached with Tab.

#### Context menu entry

N/A: the card's header has no context menu, and an epic's actions menu acts on that one epic.

#### Keyboard navigation

- Tab order in the header: the search button, Filter, Sort, then New epic.
- Sort works as `SortControl` does on the Planning page: Enter or Space opens its menu, the arrow keys move, Enter picks, and Escape closes it.
- Filter works as `FilterPopover` does: each filter opens its own menu of values, and Escape closes back to the button that opened it.
- After a pick or Escape, focus returns to the button that opened the menu.
- When the search field opens over the header, the buttons follow what the New epic button does.

#### Accessibility

- Names: "Sort epics", with the current sort in its text or `title` as `SortControl` shows it, and "Filter epics", whose badge of active filters is part of its name ("Filter epics, 2 active").
- A filter change announces the number of epics that match, in the card's live region.
- Focus rings show on both buttons and every menu row, and the badge and icons meet contrast in both themes.
- The bottom sheet at phone width respects reduced motion, as `DropMenu` does.

#### Components and styling

- Reuse `SortControl` and `FilterPopover` (`web/src/components/board/`) on wide screens, and `FilterSortMenu` with `useFilterSortMenu` at phone width, as `PlanningToolbar.vue` combines them.
- `DropMenu` (`web/src/components/containers/DropMenu.vue`) already rises as a bottom sheet over a scrim at phone width, with a submenu replacing its list.
- A new `useEpicsView` composable holds the sort and the filters, mirroring `usePlanningView`, and `useEpics` reads it to order and narrow `open` and `done`.
- Sort options: Board order (the default), Title, Priority, Progress (the share of the epic's tickets that are done), Updated and Created, each ascending or descending, using DEV-0207's direction rows if that ticket is done first.
- Filters: Priority, Assignee and Label. Done epics keep their Done heading under any filter.
- The header is narrow in the Planning page's side column, so both buttons are icon buttons with a `title`, beside the count badge.
- The user approves a mockup of the header, its menus and the phone sheet before the UI is built.

#### Responsive layout

- At 1440 px: the Filter and Sort icon buttons appear in the header between the count badge and New epic.
- At 390 px, where the card is the body of `EpicsSheet`: one Filter and sort button opens `FilterSortMenu`, whose menu rises as a bottom sheet over the epics sheet. Filters list their values in a submenu, then the sort, then Clear filters while any filter has a choice.
- No sideways page scroll at either width, and the title and count keep their place when the badge appears.

#### Read-only board

The same as for a writer: sorting and filtering change only this browser's view, so the server has nothing to refuse.

#### Empty, loading and error states

- Loading, error, and a project with no epics: both buttons are hidden, as the search button is through `canSearch` in `EpicsCard.vue`.
- No epic matches the filters: the existing "No epics match" message, with a Clear filters button under it.
- No toast for any change: nothing is saved to the server.

#### Live updates

An epic added, edited or moved from the CLI, an agent or another browser is sorted and filtered at once, and the chosen sort and filters stay. There is no save, so there is no conflict.

#### CLI, MCP and API parity

Browser only: the sort and filters are a view choice kept in this browser. `diskette list type=epic` already narrows epics by priority, assignee and label on the CLI.

#### Bulk operations

N/A: sorting and filtering are view choices, with nothing to apply to a selection.

#### Documentation

No `--help` changes. No wiki page or README section describes the Epics card today, so none changes.

### Out of Scope

- Sorting or filtering the epics on the board's lanes, or the epic picker in `EpicFilter`.
- Saved or named views.
- A sort or filter for the tickets listed inside an epic's drawer.

### Additional information

- Source: chat request on 2026-12-08: "Epics card to have a sort and filter button in their header (dropdown menu, bottomsheet on mobile, the usual)."
- Design: a mockup is needed before the build, following the Planning toolbar's controls.
- Related: DEV-0207 (sort direction rows in the shared Sort menu), DEV-0182 (sorting per lane), DEV-0017 (sprint planning on the web board).
- Open questions: whether the sort and filters should apply to the Done list as well as the open one; whether Status (the epic's column) belongs among the filters.
