---
title: Epic menu says No epics while epics load
type: bug
priority: Low
reporter: lioneil
labels: [web]
points: 2
created: 2026-12-09T04:11:27+08:00
updated: 2026-12-09T04:11:43+08:00
rank: 203776
---

### Description

The Epic filter button on the Board, Tickets and Planning pages can be opened before the board's tickets have loaded. The menu then says "No epics", which reads as a fact about the project, and a moment later the epics appear in the open menu. The epics come from `ordered` in `web/src/composables/useBoard.js`, read through `useEpics` in `web/src/composables/useEpics.js`. While `ordered` is still empty, `useEpicFilter` in `web/src/composables/useEpicFilter.js` builds no options, and `DropMenu.vue` draws the single `noDataText` row, "No epics". The Board toolbar never disables the Epic button. The Tickets and Planning toolbars disable it until their own list has loaded (`canFilter` in `TicketsToolbar.vue`, the `disabled` prop in `PlanningToolbar.vue`), but that list can finish before the board's tickets do.

Found on 2026-12-09 while reproducing DEV-0216.

### Steps to reproduce

1. Serve this repository's own board, and open the Board, Tickets or Planning page.
2. Open the Epic filter menu as soon as its button is enabled, before the page has finished loading.

### Current result

The menu opens as a single "No epics" row, measured at 226 px wide on all three pages. The epics then arrive and the menu grows to 580 px with the project's epics listed. With DEV-0216's fix the menu stays inside the window while it grows.

### Expected result

While the epics are still loading, the menu never says the project has no epics. Either the Epic button stays disabled until the board's tickets have loaded, or the open menu shows that it is loading. "No epics" appears only once the tickets have loaded and none is an epic.

### Additional information

- Feature: DEV-0206 (Filter Board, Tickets and Planning by epic)
- Environment: `main` at 2fbec77d, Chromium, 1440 by 900, Vite dev server proxying to `diskette serve`.
- Severity: Low. It shows only in the first moment after a page load, and it corrects itself once the tickets arrive. Not yet checked: whether the Assignee and Label menus, which also build their options from the tickets, show "No labels" the same way.
- Logs / screenshots: N/A
