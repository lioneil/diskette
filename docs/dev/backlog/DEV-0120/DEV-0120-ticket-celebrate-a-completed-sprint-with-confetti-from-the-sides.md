---
title: Celebrate a completed sprint with confetti from the sides
type: feature
priority: Low
assignee: lioneil
reporter: lioneil
labels: [web]
points: 2
created: 2026-11-05T02:18:33+08:00
updated: 2026-11-05T02:18:33+08:00
rank: 71680
---

Completing a sprint on the Planning page fires a burst of confetti from the left and right edges of the window. Requested by the user on 2026-11-05, on closing SPRINT-0002 with every ticket done.

### Need / Pain / Gain

Completing a sprint today ends with the confirm dialog closing and focus moving to the next group (`web/src/composables/useSprintActions.js`, `complete`). The moment a sprint ends is the team's milestone, and the board marks it with nothing.

### Business Value

A small reward at the end of a sprint makes closing it on the board, with its retro, something the team looks forward to.

### User Story

As a writer completing a sprint, I want a short burst of confetti so the end of the sprint feels like an event.

### Acceptance Criteria

1. [ ] **Given** write access, **when** the user confirms Complete sprint and the server accepts the write, **then** confetti bursts from the left and right edges of the window, aimed inward and up, and clears by itself within about three seconds.
2. [ ] Confetti fires only after the write succeeds; a refused write shows the server's reason and no confetti.
3. [ ] The confetti never takes focus or pointer events: the page stays usable under it, and focus goes where it goes today.
4. [ ] **Given** `prefers-reduced-motion: reduce`, **then** no confetti fires.
5. [ ] A sprint completed from the CLI, MCP or another browser fires no confetti in this one.

### Feature checklist

#### Settings entry

N/A: reduced motion turns it off, and the burst is short.

#### Keyboard shortcut

N/A: it follows Complete sprint, which has no key of its own.

#### Context menu entry

N/A.

#### Keyboard navigation

Unchanged: the confetti layer is `pointer-events: none`, holds no focusable element, and focus moves to the next group as it does today.

#### Accessibility

The confetti layer is `aria-hidden`. Reduced motion skips it. The existing focus move and the sprint's new state carry the change for a screen reader.

#### Components and styling

The library is `@hiseb/confetti` (https://confettijs.org/, ISC, 2.2.0 on npm), called from a small composable, `useCelebration`, that `useSprintActions` calls after a successful complete. Two bursts, one at each side edge (its `position` option at the left and right edges, partway up), with the board's accent and priority colors. A mockup is approved before it is built.

#### Responsive layout

At 390 px the two bursts start at the screen's edges and stay inside the window; no sideways page scroll.

#### Read-only board

N/A: a viewer without write access has no Complete sprint button.

#### Empty, loading and error states

None new; a refused write keeps today's message and fires nothing.

#### Live updates

Only the browser that completed the sprint celebrates; a live update from elsewhere refreshes the page as it does today.

#### CLI, MCP and API parity

Browser only: confetti is a visual effect of the board.

#### Bulk operations

N/A: a sprint is completed one at a time.

#### Documentation

None.

### Out of Scope

- A setting to turn the confetti off.
- Confetti for other events, such as starting a sprint or moving a ticket to Done.

### Additional Information

- Library: https://confettijs.org/, source https://github.com/swetzel/confetti.js.
