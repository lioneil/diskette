---
title: Narrow a dropdown menu's items with a search field
type: feature
priority: Medium
reporter: lioneil
labels: [web, components]
points: 5
created: 2026-11-18T17:38:02+08:00
updated: 2026-11-20T19:20:00+08:00
links: {blocks: [DEV-0161]}
---

### Goal

**As someone picking a person, an epic, a label or a sprint from a dropdown menu**, _I want a search field at the top of the menu that narrows its items as I type_, **so that** _I find the item in a few keystrokes however long the list grows_.

### Need / Pain / Gain

`DropMenu` (`web/src/components/containers/DropMenu.vue`) lists every item it is given, and its keys (`keydown` in `web/src/composables/useDropMenu.js`) handle the arrows, Home, End and Tab, with no way to narrow the list by typing. The menus whose lists grow with the project show everything: the assignee menu lists the whole team (`assigneeItems` in `web/src/composables/useFieldMenus.js`), the epic menu every epic (`epicItems`), and the board's and Planning page's Assignee, Label and Sprint filters every person, label and sprint (`useBoardFilters.js`). Finding one item means scrolling and reading the list. Asked for by the user on 2026-11-18.

### Business Value

Setting a ticket's assignee or epic, and filtering the board by person, label or sprint, stay a few keystrokes as a project's team, epics, labels and sprints add up. DEV-0161's sprint menu search is built on the same field.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

No new key. A menu with the search field focuses the field when it opens, so a key that opens a menu today goes straight to typing. The field does not bind "/" (`SearchInput`'s `shortcut` is off), since "/" focuses the board's search.

#### Context menu entry

N/A: context menus (`TicketMenu`, the Planning row and epic menus) are short lists of actions and get no search field.

#### Keyboard navigation

Typing in the field narrows the items to those whose label (`itemTitle`) holds the query, ignoring case. Down moves from the field to the first matching item, and Up on the first item returns to the field. Enter in the field picks the first matching item. Escape closes the menu and returns focus to its trigger, as it does today. Tab closes the menu, as it does today. A checkbox menu keeps its query after each pick, so several matches can be ticked in turn. The query is cleared when the menu closes. A radio menu's closed trigger still steps its choice with the arrows without opening, like a native select.

#### Accessibility

The field's accessible name names the list: "Search assignees", "Search epics", "Search labels" and "Search sprints". The field is placed above the element with `role="menu"`, since a menu's children are menu items, groups and separators only. The number of matching items is announced through `useAnnounce` when typing pauses, as `useDropMenu` announces a stepped choice today. Focus stays visible on the field and on each item in both themes.

#### Components and styling

`DropMenu` gains an opt-in prop that shows a search field at the top of the panel, made from `SearchInput` (`web/src/components/controls/SearchInput.vue`) at `size="small"`, `clearable`, with `shortcut` off. Filtering is done in `useDropMenu`: a heading stays while an item under it matches, a separator is dropped where it would lead, end or double up, and the row that clears the value (Unassigned, No epic, No sprint) stays listed under any query. The prop is turned on for the assignee and epic menus of the ticket drawer and the New ticket modal, and for the Assignee, Label and Sprint filter menus of the board and Planning toolbars (`FilterPopover`). The short fixed menus (Type, Priority, the status lane, Sort) keep no field. A mockup of a menu with no query, with a query, and with a query that matches nothing, at 1440 px and 390 px and in both themes, is approved before the build.

#### Responsive layout

At 390 px the menu opens as a bottom sheet with the field at its top, under the grabber. The field stays in view while the items scroll under it, and the field and the first matches stay visible above the on-screen keyboard. No sideways page scroll at either width.

#### Read-only board

A viewer (`can_write` false) gets the field in the board and Planning filter menus, which a viewer can open today. The drawer's field chips are read-only for a viewer (`:read-only="!canWrite"` in `TicketMeta.vue`, and the `epicItems` computed in `TicketBreadcrumbs.vue` is null without `canWrite`) and the New ticket button is hidden (`v-if="canWrite"` in `KanbanColumn.vue`), so nothing changes there. The server is unchanged.

#### Empty, loading and error states

A query that matches no item shows "No matches" as a dim row the arrows skip, followed by the row that clears the value when the menu has one. Loading and error: N/A, since a menu's items are loaded before it opens. Picks keep today's toasts.

#### Live updates

The query narrows whatever items the menu holds, so a list that changes while the menu is open (a team member added from the CLI, an epic filed by an agent) is narrowed again with the same query.

#### CLI, MCP and API parity

Browser only: the CLI, MCP and `/api/v1` set an assignee, an epic or a sprint by handle or code, and `diskette list` filters with its own query terms.

#### Bulk operations

N/A: the field narrows one menu's list. The filter menus already take several picks, and the query stays between them.

#### Documentation

None.

### Out of Scope

- Searching inside a submenu.
- Fuzzy matching, and matching on anything but the item's label.
- The sprint menu's order and its ten newest sprints, which DEV-0161 covers.
- A search field in context menus and in the short fixed menus.

### Additional information

- Source: the user's request on 2026-11-18: "add support for searchbox on dropdown menu".
- Design: the mockup is approved before the build (Components and styling).
- Related: DEV-0161 builds its sprint menu search on this field, so this ticket blocks it. DEV-0085 added the Planning page's search field. DEV-0178 adds `DropMenu`'s `noDataText` prop, a dimmed row for a menu with no items; the "No matches" row is that row.
- Open questions: the name of `DropMenu`'s opt-in prop, since Vuetify has no menu search to copy; whether the field appears on its own once a menu holds more than some number of items; and whether DEV-0161's "No sprints match" becomes "No matches" to match this ticket.
