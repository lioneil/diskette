---
title: Show the Planning page's header controls disabled while it has no sprints
type: bug
priority: Low
reporter: lioneil
created: 2026-11-17T09:24:52+08:00
updated: 2026-11-17T13:27:13+08:00
assignee: lioneil
points: 2
labels: [web]
resolved: 2026-11-17T13:27:13+08:00
rank: 157696
---

### Description

On the Planning page, the filter field, the filter menus and the sort button disappear from the header while the project has no sprints ("No sprints yet."), and the Epics button and those controls disappear while the page cannot load ("Cannot load the sprints."). The header changes shape between states, and a control the user looks for is gone with nothing saying why. Reported by the user on 2026-11-17: "They should not be hidden but disabled."

### Steps to reproduce

1. In a scratch project with tickets and no sprint (`git init`, `diskette init --key ABC`, `diskette new "One"`), run `diskette serve` and open http://127.0.0.1:7777/planning in Chrome at 1440 px.
2. Look at the page header: it holds the title, the Epics button and Plan a sprint only.
3. At 390 px the Filter and sort button is gone the same way.

### Current result

The header has no filter field, no filter menus and no sort button while the page reads "No sprints yet."; while it reads "Cannot load the sprints." the Epics button is gone too. `PlanningMainWindow.vue` draws `SearchInput` and `PlanningToolbar` only when `state !== 'error' && state !== 'empty'`, and `PlanningEpicsButton` only when `state !== 'error'`.

### Expected result

DEV-0130 AC-43: while the Planning page has no sprints or cannot load, its header shall show the search field (with its Clear search button), the filter menus (the Filter and sort button on a phone), Clear while a kept filter has a choice, and the sort button in their usual places, disabled, and the Epics button in its place, enabled while the page has no sprints (the Epics card still lists the epics) and disabled while the page cannot load.

### Additional information

- Feature: DEV-0130 (search, filter, sort and paginate the Planning page's rows), whose spec is silent on the header in the empty and error states; DEV-0085 added the filter field with the same condition; DEV-0146 added the Epics button.
- Environment: main at `9c44d86`, Chrome, web board.
- Severity: Low. Every viewer of a project with no sprint, or of a page that failed to load, sees a header missing its controls; nothing is lost, since there are no rows to filter or sort.
- Logs / screenshots: N/A.
- Cause: the `v-if` conditions on `SearchInput`, `PlanningToolbar` and `PlanningEpicsButton` in `web/src/components/planning/PlanningMainWindow.vue` (the `PageHeader` slot). `SortControl.vue`, `FilterPopover.vue`, `PlanningFilterMenu.vue` and `PlanningEpicsButton.vue` take no `disabled` prop today; `SearchInput.vue` does.
