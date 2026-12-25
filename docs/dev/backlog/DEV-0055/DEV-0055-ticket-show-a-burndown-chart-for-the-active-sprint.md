---
title: Show a burndown chart for the active sprint
type: feature
priority: Medium
reporter: lioneil
points: 8
parent: DEV-0017
created: 2026-11-01T15:07:49+08:00
updated: 2026-12-26T02:09:43+08:00
rank: 24576
labels: [v1]
links: {blocks: [DEV-0056]}
---

Show a burndown chart for the active sprint: the points remaining at the end of each day from its start to today, against an ideal line from the committed points to zero on its last day. The chart is on the Planning page's active sprint and, smaller, in the sprint details, which the app bar's timer button and the Board header's sprint chip both open. It is computed from the sprint file's scope lists and each ticket's `resolved` time.

### Need / Pain / Gain

The sprint chip's details show done over scope points and a tick for how much of the sprint's time has gone (`SprintDetails.vue`), which says where the sprint stands today and nothing about how it got there. Scope added mid-sprint is invisible: SPRINT-0001 (`docs/dev/sprints/SPRINT-0001-board-editing.md`) committed 16 points and closed with 47 done, after twelve tickets were added between 29 October and 1 November. A burndown shows the pace and the moments scope grew, which is what a team checks during the sprint.

### Business Value

A team sees early whether the sprint will finish, and sees scope growth on the day it happens. The data is already in the files, so the chart costs no new bookkeeping.

### User Story

As someone in a running sprint, I want a burndown of the remaining points per day, so that I can see whether we are on pace and when scope was added.

### Acceptance Criteria

1. [ ] **Given** an active sprint, **then** its card on the Planning page shows a burndown with one point per day from the sprint's `start` to today, and the x axis runs to its `end`.
2. [ ] The remaining points at the end of a day are the points in scope at that moment minus the points of the in-scope tickets resolved by then. Scope is the `committed` list at the start, plus each `added` entry and minus each `removed` entry from its `at` time on. A ticket counts as done from its `resolved` time.
3. [ ] An ideal line runs from the committed points on the first day to zero on the last day. The actual line is solid and the ideal line dashed, so the two differ by more than color.
4. [ ] A day on which scope was added or removed is marked on the line, and its tooltip lists the tickets with their points.
5. [ ] Hovering or focusing a day shows a tooltip: the date, the remaining points, the ideal points and that day's changes.
6. [ ] The sprint details (`SprintDetails.vue`), opened from the app bar's timer button or from the Board header's sprint chip, show a small version of the same chart under the points bar, which opens the Planning page when picked.
7. [ ] A "Show as table" toggle under the chart lists the same days and numbers as a table.
8. [ ] **Given** the chart is shown, **when** a ticket in the sprint is resolved, added, removed or re-estimated from the CLI, an agent or another browser, **then** the chart updates without a reload.
9. [ ] Each day is the viewer's local calendar day, as the chip counts the days left (`useSprintDays`).

### Feature checklist

#### Settings entry

N/A: the chart has no option to keep. Whether the table is shown is not remembered.

#### Keyboard shortcut

N/A: the chart is part of the Planning page and the chip's details, which have their own keys (`G` then `P` from DEV-0052, and the chip's button). No new row in `web/src/composables/useShortcutTable.js`.

#### Context menu entry

N/A: the chart has no actions. The sprint card's context menu from DEV-0052 is unchanged.

#### Keyboard navigation

The chart is one Tab stop after the sprint card's points. Left and Right move between days and show each day's tooltip, Home and End go to the first day and today, and Escape hides the tooltip and keeps focus on the chart. The "Show as table" toggle follows it in Tab order and Enter or Space flips it. In the chip's popover the small chart is a link to the Planning page, reached by Tab like the popover's other controls.

#### Accessibility

The SVG has `role="img"` and an accessible name that states the result: "Burndown: 21 of 34 points remain with 6 days left, 4 points above the ideal line". The focused day is announced through `aria-live` on the tooltip. The table is the full alternative. Lines and markers meet 3:1 contrast against the background in both themes, the actual and ideal lines differ in dash pattern, and scope markers differ in shape. Under `prefers-reduced-motion` the lines draw without animation.

#### Components and styling

Inline SVG drawn by a new `BurndownChart` component from a pure `useBurndown` composable that turns a sprint and its tickets into days, which gets Vitest tests in `web/tests/`. The web app has no chart library (`web/package.json`), and two charts this sprint do not justify one. Styled with Gesso's `viz`, `viz-card`, `viz-head`, `viz-legend`, `viz-tip` and `viz-table` classes and the board's color tokens. The mockup at `progress/mockup/` is approved before the UI is built.

#### Responsive layout

The chart scales to its card's width at 1440 px. At 390 px it keeps its height, labels every second or third day so the axis does not crowd, and the tooltip stays inside the window as the popovers do. In the chip's bottom sheet on a phone the small chart takes the sheet's width. No sideways scroll.

#### Read-only board

The chart only reads, so a viewer without write access (`can_write` false) sees the same chart. Nothing is written.

#### Empty, loading and error states

- No active sprint: no chart; the Planning page shows its own empty state.
- An active sprint with no points: "No points in this sprint yet. Estimate its tickets to see the burndown."
- The first day: the chart shows the starting point and the ideal line.
- Loading: the card's skeleton covers the chart. A failed load shows the Planning page's error with Retry.
- No toasts, since nothing changes.

#### Live updates

The chart is computed from `GET /api/v1/sprints/{code}` (DEV-0051) and the board's tickets, both reloaded by `useLiveUpdates` on every event, so a ticket resolved or added from the CLI, an agent or another browser moves the line within the debounce. A ticket reopened elsewhere loses its `resolved` time (`internal/domain/move.go` clears it), so the line climbs back for every day since it was resolved. Nothing is saved, so there is no conflicting save.

#### CLI, MCP and API parity

Browser only for the chart. The data it uses is readable as `diskette sprint show --json`, `sprint_get` and `GET /api/v1/sprints/{code}`, which carry the scope lists and the tickets with their `resolved` times.

#### Documentation

The Sprints page of the wiki guide (`docs/wiki/guide/sprints.md`), which says what the sprint details show. It is published on the GitHub wiki.

### Out of Scope

- Burndowns of closed sprints and an epic burndown.
- A burnup chart or a choice between points and ticket counts.
- A `diskette sprint burndown` command.

### Additional Information

- Parent: DEV-0017. Needs DEV-0051 (`GET /api/v1/sprints/{code}`) and DEV-0052 (the Planning page).
- Related: DEV-0033 (the sprint chip), DEV-0275 (the chip in the Board header), DEV-0270 (the progress bar, now `SprintProgress.vue`), DEV-0056 (velocity).
- Open question: re-estimates during a sprint are not logged. The sprint file records points only when a ticket is committed or added, so a later change is lost: SPRINT-0001 added DEV-0042 at 2 points and DEV-0049 at 5, and completed them at 3 and 8. Proposed: the chart uses each entry's logged points for scope and the ticket's current points once resolved, so a re-estimate shows on the day the ticket is done. Logging point changes in the active sprint file would make it exact, as a separate domain ticket.
- Open question: committed entries have no time, so the chart takes the sprint's `start` date as their moment. `StartSprint` can run after the start date, and tickets added between the start date and the start command count as committed.
