---
title: Compare committed and completed points on a Reports page
type: feature
priority: Medium
reporter: lioneil
points: 3
parent: DEV-0017
created: 2026-11-01T15:07:49+08:00
updated: 2026-11-26T19:25:05+08:00
rank: 25600
labels: [v1]
sprint: SPRINT-0007
---

### Goal

**As someone planning a sprint**, _I want a Reports page whose velocity chart compares the committed and completed points of past sprints_, **so that** _I can size the next sprint from what we have finished before_.

### Need / Pain / Gain

`web/src/components/sidebar/Sidebar.vue` lists Reports in its `later` array, under the "Coming Soon™" label, disabled with the hint "Comes with sprint planning". How much a team finishes per sprint is readable only sprint by sprint, from `diskette sprint list` (its POINTS column is done over scope) or from each sprint file's `committed` and `completed` lists. Planning the next sprint without that history means guessing its size.

### Business Value

The team plans each sprint against what it has actually finished, and sees whether its commitments are getting closer to what it delivers. The numbers are already recorded when a sprint closes (`CompleteSprint` writes `completed` and `moved`), so the chart needs no new data.

### Feature checklist

#### Settings entry

N/A: the chart has no option to keep, and the number of sprints shown is fixed at eight.

#### Keyboard shortcut

`G` then `R` opens the Reports page from any page. Checked against `web/src/composables/useShortcutTable.js`: `r` reads the spec only while the ticket drawer is open, where the `G` sequence takes the key first, and no browser reserves a plain letter. The table's "Go to" group gains the row, which the Keyboard shortcuts modal lists. The command palette gains "Go to Reports".

#### Context menu entry

N/A: the bars have one action, opening the sprint, which a click or Enter does.

#### Keyboard navigation

The chart is one Tab stop. Left and Right move between sprints and show each one's tooltip, Home and End go to the oldest and newest, Enter opens the sprint on the Planning page, and Escape hides the tooltip with focus kept on the chart. The "Show as table" toggle follows it in Tab order and Enter or Space flips it. Rows of the table are reached by Tab through their sprint links.

#### Accessibility

The page has one `h1`, "Reports", and the chart a heading, "Velocity". The sidebar's Reports entry carries `aria-current="page"` on this page. The SVG has `role="img"` and an accessible name that states the result: "Velocity: 47 points completed in SPRINT-0001; average 47 over 1 sprint". Committed and completed bars differ by fill pattern as well as color (committed outlined, completed filled), with a legend. The focused sprint is announced through `aria-live` on the tooltip, and the table is the full alternative. Contrast meets 3:1 for the bars in both themes. Under `prefers-reduced-motion` the bars draw without animation.

#### Components and styling

Picking Reports in the sidebar opens `/reports`, and the entry moves from "Coming Soon™" into the Views navigation with its `IllustrationReports` glyph. The page shows a velocity chart with one pair of bars for each of the last eight closed sprints, oldest on the left: committed points (the sum of its `committed` list) and completed points (the sum of its `completed` list). A line or label shows the average completed points of the last three closed sprints, or of all of them when there are fewer. Hovering or focusing a sprint shows its name, code, dates, committed, added (the sum of `added` minus `removed`), completed and moved points. A "Show as table" toggle lists every closed sprint with the same numbers. Picking a sprint's bars opens the Planning page with the Closed sprints open and that sprint expanded.

Inline SVG drawn by a new `VelocityChart` component from a pure `useVelocity` composable with Vitest tests in `web/tests/`, styled with Gesso's `viz`, `viz-card`, `viz-head`, `viz-legend`, `viz-tip` and `viz-table` classes, as the burndown (DEV-0055) is. New: `web/src/pages/reports/index.vue` and its route. The mockup at `progress/mockup/` is approved before the UI is built.

#### Responsive layout

At 1440 px the chart fills the page's content width up to about 880 px. At 390 px it keeps its height, the bars narrow, and sprint codes on the axis shorten to their number (`0001`). The table scrolls inside its own frame if it is wider than the screen. No sideways page scroll.

#### Read-only board

The page only reads, so a viewer without write access (`can_write` false) sees the same chart.

#### Empty, loading and error states

- No closed sprint: "No closed sprints yet. Velocity appears after the first sprint is completed."
- Loading: a skeleton in the chart's place.
- Load error: "Cannot load the sprints." with a Retry button.
- No toasts, since nothing changes.

#### Live updates

The chart reads `useSprints()`, which `useLiveUpdates` reloads on every event, so a sprint completed from the CLI, an agent or another browser joins the chart within the debounce, without a reload. Nothing is saved, so there is no conflicting save.

#### CLI, MCP and API parity

Browser only for the chart. The numbers are readable as `diskette sprint list --json`, the MCP `sprint_list` tool and `GET /api/v1/sprints`, which carry each sprint's `committed`, `added`, `removed`, `completed` and `moved` lists.

#### Bulk operations

N/A: the page only reads; there is nothing to select or change.

#### Documentation

N/A: no `--help`, README or wiki page describes the board's reports.

### Out of Scope

- Other reports, such as cycle time, a cumulative flow diagram or burndowns of closed sprints.
- Filtering velocity by assignee, label or epic.

### Additional information

- Source: filed on 2026-11-01 when DEV-0017 was split into its tickets for SPRINT-0002; rewritten to the feature template on 2026-11-20, with its acceptance criteria folded into the checklist above for the spec to take up.
- Design: a mockup of the page at 1440 px and 390 px in both themes, in this ticket's `progress/mockup/` folder, approved before the UI is built.
- Related: parent DEV-0017; DEV-0055 (burndown, the same chart styles); DEV-0052 (Planning page). Reads `GET /api/v1/sprints` and the MCP `sprint_list` tool, which exist today.
- Open questions:
  - SPRINT-0001, the first closed sprint, committed 16 points and completed 47, because 27 points were added during it and two tickets grew by 4 points, so committed against completed alone reads as 290 percent delivery. Proposed: the tooltip and table show the added points, and the mockup review decides whether added scope is a third bar.
  - The completed list records points at close, after re-estimates (DEV-0042 and DEV-0049 grew during SPRINT-0001), while committed records them at the start, so the two bars can differ for reasons other than delivery. See DEV-0055's question on logging re-estimates.
