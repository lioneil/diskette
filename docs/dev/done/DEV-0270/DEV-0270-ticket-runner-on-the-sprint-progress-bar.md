---
title: Runner on the sprint progress bar
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
points: 2
created: 2026-12-24T01:51:07+08:00
updated: 2026-12-24T02:32:51+08:00
sprint: SPRINT-0011
resolved: 2026-12-24T02:32:51+08:00
---

### Goal

**As a** person working through a sprint, _I want a runner on the sprint's progress bar who gets closer to a flag as points are done_, **so that** _I see at a glance how far the sprint is from its end_.

### Need / Pain / Gain

The bar shows progress as a plain fill. The user tried a runner and a flag on the Planning page on 2026-12-24, liked it, and asked for it to be polished and added to the sprint popover in the app bar.

### Business Value

The sprint's progress is easier to read and more fun to watch, in both places that show it.

### The approved design

```
                 v
=====(runner)----------- (flag)
```

- The bar keeps its height of 8 px and its colors.
- A round handle marks the end of the fill: 28 px across, a 3 px white ring with a soft shadow, and the bar's own color inside with the runner.
- The handle stays inside the bar at 0% and at 100%, and slides forward as points are done.
- The flag is after the right end of the bar.
- In Retro Light and Retro Dark the runner is a rabbit.
- A small caret above the bar marks today, in place of the line, with the same shadow as the handle. It moves on the handle's scale and rises over the handle as the two meet.

### Acceptance Criteria

1. [x] **Given** a sprint on the Planning page, **then** its bar shows the runner's handle at the end of the fill and the flag after the bar, as in the approved design.
2. [x] **Given** an active sprint, **when** the user opens the sprint popover from the app bar, **then** its bar shows the same handle and flag, and so does the bottom sheet that replaces the popover on a phone.
3. [x] At 0% the handle is at the start of the bar, and at 100% it is at the end, next to the flag. It never leaves the bar.
4. [x] The caret that marks today is centered over the handle when the sprint is on pace, at any point of the bar, and both can be seen.
5. [x] The ring, the runner and the flag are clear in the light, dark, Retro Light and Retro Dark themes.
6. [x] In Retro Light and Retro Dark the handle shows a rabbit, and in the light and dark themes a running person. Changing the theme changes it at once.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

N/A

#### Context menu entry

N/A

#### Keyboard navigation

Unchanged. The handle cannot be dragged and takes no focus.

#### Accessibility

The handle and the flag are decoration, hidden from screen readers. The text under the bar keeps giving the points and the days. With reduced motion on, the handle moves with no slide, through the global rule in `web/src/styles/imago-components.css`.

#### Components and styling

- `SprintProgress.vue` in `web/src/components/shells/` draws the bar in both places: `SprintGroup.vue` on the Planning page, and `SprintDetails.vue`, which `SprintChip.vue` shows in the popover and in the phone's bottom sheet.
- `ProgressBar.vue` is unchanged, so the epics' bars stay plain.
- New icons, all from Lucide: `IconPersonRunning.vue` ("person-running"), `IconRabbit.vue` ("rabbit") and `IconFlag.vue` ("flag").
- New tokens in `web/src/styles/imago-tokens.css`: `--handle-ring`, the ring's white, and `--shadow-handle`, the shadow of the handle and the caret.
- The trial is the approved mockup.

#### Responsive layout

The bar and flag fit at 1440 px and at 390 px on the Planning page, in the popover and in the phone's sheet, with no sideways scroll.

#### Read-only board

Unchanged: a viewer sees the same bar.

#### Empty, loading and error states

A sprint with no points shows the runner at the start.

#### Live updates

The handle moves when a ticket is done from the CLI, an agent or another browser, as the fill does now.

#### CLI, MCP and API parity

N/A: the bar is on the web board only.

#### Bulk operations

N/A

#### Documentation

The README's Planning screenshot, `docs/assets/img/screenshots/planning.png`, shows the bar and is taken again.

### Out of Scope

- A runner on the epics' progress bars.
- Dragging the handle.
- Confetti when a sprint is completed (DEV-0120).

### Additional information

- Source: the user's request on 2026-12-24, after four rounds of the trial. The rabbit for the retro themes and the caret for today are the user's requests of the same day.
- Design: the trial, approved on 2026-12-24, with the caret approved the same day.
- Related: DEV-0120
- Open questions: none.
