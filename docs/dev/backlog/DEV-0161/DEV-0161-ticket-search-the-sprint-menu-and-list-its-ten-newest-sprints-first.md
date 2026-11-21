---
title: Search the sprint menu and list its ten newest sprints first
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 5
created: 2026-11-16T09:18:23+08:00
updated: 2026-11-16T09:18:23+08:00
rank: 154624
---

### Goal

**As someone putting a ticket in a sprint from the board**, _I want the sprint menu to have a search field, list the newest sprints first with at most 10 shown, and set No sprint apart with a separator_, **so that** _I find the sprint I want in a few keystrokes however many sprints are planned_.

### Need / Pain / Gain

The sprint menu of the drawer header's sprint crumb and of the New ticket modal's Sprint field lists every planned and active sprint in the order the server returns them, then No sprint with no separator (`sprintItems` in `web/src/composables/useFieldMenus.js`). As planned sprints add up, the menu grows with no way to narrow it, the newest sprint is not first, and No sprint reads as one more sprint. Asked for by the user on 2026-11-16.

### Business Value

Putting a ticket in a sprint stays a few keystrokes as a project's sprints add up, and clearing a ticket's sprint is a choice of its own.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

Unchanged: `S` opens the drawer's sprint menu, and the search field takes focus when the menu opens, so typing filters at once.

#### Context menu entry

N/A: the Planning row's Move to sprint submenu lists the page's groups and already has a separator before Backlog (`usePlanningRowMenu.js`, `menuFor`).

#### Keyboard navigation

Typing in the search field filters the sprints by code and name. Down arrow moves from the field to the first item, Enter picks the highlighted item, and Escape closes the menu and returns focus to its trigger, as the menu does today. The New ticket modal's closed Sprint field still changes its value with the arrows without opening, like a native select.

#### Accessibility

The search field's accessible name is "Search sprints". The number of sprints that match is announced when typing pauses. The separator has `role="separator"`, as `DropMenu`'s separators have today. Focus stays visible on the field and on each item in both themes.

#### Components and styling

`DropMenu` (`web/src/components/containers/DropMenu.vue`) gains an optional search field at the top of the menu, made from `SearchInput` (`web/src/components/controls/SearchInput.vue`). The separator is the `{ separator: true }` item `DropMenu` already draws. A mockup of the menu with no query, with a query, and with a query that matches nothing, at 1440 px and 390 px and in both themes, is approved before the build.

#### Responsive layout

At 390 px the menu opens as a bottom sheet with the search field at its top, and the field and the first results stay visible above the on-screen keyboard. No sideways page scroll at either width.

#### Read-only board

Unchanged: a viewer's sprint crumb is a link to the board filtered by the sprint, with no menu.

#### Empty, loading and error states

A query that matches no sprint shows "No sprints match", then the separator and No sprint. With no planned or active sprint the menu shows No sprint alone. Picking a sprint keeps today's toasts.

#### Live updates

A sprint planned, started or closed from the CLI, an agent or another browser is listed or dropped the next time the menu opens, as the sprint list reloads today (`loadSprints` in `useTicketBreadcrumbs` and in `useNewTicketModal`'s `open`).

#### CLI, MCP and API parity

Browser only: `diskette sprint list` and the MCP `sprint_list` tool already list every sprint, and the CLI, MCP and API set a ticket's sprint by its code.

#### Bulk operations

N/A: the menu sets one ticket's sprint, and the board has no selection of several tickets that sets a sprint.

#### Documentation

None.

### Out of Scope

- The Planning row menu's Move to sprint submenu, which lists the page's groups.
- Closed sprints in the menu: a closed sprint takes no tickets (`joinable` in `internal/domain/sprints.go`).

### Additional information

- Source: the user's request on 2026-11-16: "Sprint Dropdown should add a search field, and sort by latest sprint (max of 10 shown). No sprint menu item should have a separator."
- Design: the mockup is approved before the build (Components and styling).
- Related: DEV-0145 disables the New ticket modal's Sprint field for an epic and gives an epic's sprint crumb no menu.
- Open questions: whether "latest" orders by sprint code or by start date, newest first; and whether the drawer's "Show SPRINT-XXXX on the board" item stays above the search field.
