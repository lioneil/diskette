---
title: Show only the active sprint's tickets on the board
type: feature
priority: High
reporter: lioneil
labels: [web]
points: 8
created: 2026-11-16T10:01:11+08:00
updated: 2026-11-25T01:50:08+08:00
links: {relates: [DEV-0086]}
sprint: SPRINT-0006
rank: 155648
---

### Goal

**As someone working the current sprint on the board**, _I want the board to show only the active sprint's tickets, and every ticket with a nudge to plan a sprint or turn sprints off when none is active_, **so that** _the board is the sprint's working surface and I never have to filter it down to the sprint first_.

### Need / Pain / Gain

Today the board shows every ticket, and the sprint is one filter among others: the board's Sprint filter menu (`useBoardFilters.js`, key `sprint`) and the app bar sprint popover's "Show only its tickets" / "Show every ticket" button (`SprintDetails.vue`, `useSprintFilter`'s `toggleFilter`). Working the sprint means turning that filter on, and the board falls back to every ticket whenever the filter is cleared. Asked for by the user on 2026-11-16.

### Business Value

The board answers one question, what the active sprint holds and where each ticket is, with no setup; the whole backlog is reached on its own page.

### Feature checklist

#### Settings entry

The board follows the project's sprints setting, the "Use sprints" switch in Settings that DEV-0185 adds and stores in `.diskette/config.yml`. With sprints on and a sprint active, the board shows that sprint's tickets. With no sprint active, or with sprints off, it shows every ticket, as it does today. Decided by the user on 2026-11-21. The Settings modal's Done column choice (`useDoneWindow.js`, "sprint or days", `PREFERENCES.done` in `web/src/preferences.js`) is removed: inside a sprint the Done lane shows every done ticket of the sprint, and while the board shows every ticket it shows the last 14 days with Show all. Decided by the user on 2026-11-25. With sprints on, the Epics switch's hint says that epics show while no sprint is active, since an epic cannot join a sprint. Decided by the user on 2026-11-25.

#### Keyboard shortcut

Unchanged. The Plan a sprint nudge runs the existing Plan a sprint command (`useCommands.js`, key `N`).

#### Context menu entry

The drawer header's sprint menu loses its "Show SPRINT-XXXX on the board" item for any sprint but the active one, since the board shows no other (`useTicketBreadcrumbs.js`, `menus`, the `BOARD` key), and the item opens `/board`. The Planning page's sprint card menu shows "Show its tickets on the board" only on the active sprint's card (`useSprintMenu.js`, `items`, the `filter` key).

#### Keyboard navigation

While no sprint is active, the banner's Plan a sprint and Turn off sprints buttons are the Tab stops after the toolbar, before the lanes; Enter or Space runs them. Plan a sprint opens the Plan a sprint dialog, and focus returns to the button when the dialog closes without planning. After Turn off sprints the banner leaves and focus goes to the board's first card.

#### Accessibility

The banner is a `status` region, read once when it appears, and its buttons are named by their labels, "Plan a sprint" and "Turn off sprints". Contrast holds in both themes.

#### Components and styling

The banner reuses `Banner` with its actions slot, as the board's error banner in `KanbanBoard.vue` does. The sprint filter menu and the popover's Show button are removed. The app bar sprint popover's one button becomes "Open Planning", which opens the Planning page, and the chip loses its accented state. The app bar's connection light (`LiveStatus.vue`) becomes the same rounded square as the app bar's icon buttons: 24 px with a 7 px corner, in place of a 28 px circle. Both asked for by the user on 2026-11-25. A mockup of the board with no active sprint, at 1440 px and 390 px in both themes, is approved before the build.

#### Responsive layout

At 390 px the banner's text and its two buttons wrap within the width, with no sideways page scroll; the lanes keep today's phone layout.

#### Read-only board

A viewer sees the active sprint's tickets, or every ticket under the banner with neither button: a viewer can neither plan a sprint nor change the setting.

#### Empty, loading and error states

No active sprint, with sprints on: every ticket, under a banner "No active sprint" with "The board shows every ticket until a sprint starts." and two buttons. Plan a sprint opens the Plan a sprint dialog. Turn off sprints turns DEV-0185's setting off, so the Settings switch reads off and the banner leaves, with the toast "Sprints turned off. Turn them on again in Settings." Sprints off: every ticket and no banner. An active sprint with no tickets: the lanes show their own empty copy, as today. A board URL that still carries `?sprint[0]=...` loads the board for the current state and drops the parameter.

#### Live updates

A sprint started, completed or edited from the CLI, an agent or another browser changes the board without a reload: starting one narrows the board to its tickets, completing it returns to every ticket under the banner, and a ticket added to or taken out of the active sprint appears or leaves. A sprints setting changed elsewhere reaches the board when it next reads the meta.

#### CLI, MCP and API parity

Browser only: `diskette list sprint=current` and the MCP `ticket_search` query `sprint=current` already list the active sprint's tickets.

#### Bulk operations

N/A: the change is to what the board shows.

#### Documentation

The README's board section, and the keyboard shortcuts modal if a filter shortcut named the sprint.

### Out of Scope

- The Tickets page, the only view of every ticket while a sprint is active: DEV-0086.
- The Planning page, which keeps every sprint and the Backlog.

### Additional information

- Source: the user's request on 2026-11-16: "The board page will exclusively show current sprint only. If no current sprint is active, we show an EmptyState on the board and a nudge to Plan a Sprint. Removing any filtering related to sprints and the appbar's sprint button will no longer have the "Show all/Show sprint only" button. The only way to view all tickets, regardless of sprint association is a new page called "Tickets"."
- Design: the mockup is approved before the build (Components and styling).
- Related: DEV-0086 (the Tickets page) should ship first or with this ticket, since this one removes the board's view of every ticket. Code that reads the board's sprint filter today: `useBoardFilters.js`, `useSprintFilter.js`, `SprintDetails.vue`, `useTicketView.js`, `useTicketBreadcrumbs.js`, `useDoneLane.js`, `useDoneWindow.js`, `useDrawerShortcuts.js`, `useShortcutTable.js`, `useSprintDialog.js`.
- Settled on 2026-11-25: the Done lane's window loses its setting (Settings entry), and a ticket outside the active sprint shows only on the Tickets page, as the 2026-11-16 request says.
- Decided on 2026-11-21: with no sprint active the board shows every ticket under a banner with Plan a sprint and Turn off sprints, which turns DEV-0185's setting off. This replaces the empty state of the 2026-11-16 request, so a project without sprints keeps its Kanban board. DEV-0185 blocks this ticket.
