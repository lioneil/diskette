---
title: Show the active sprint on the web board
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
points: 2
created: 2026-10-29T23:08:51+08:00
updated: 2026-10-29T23:09:01+08:00
sprint: SPRINT-0001
order: 8
---

Show the active sprint on the web board: its name, the days left and its done over scope points, with a click that filters the board to its tickets.

### Need / Pain / Gain

With SPRINT-0001 running, the board only shows the code `SPRINT-0001` as a badge on each card and as a row in the drawer. Nothing says a sprint is active, what it is called, when it ends or how far along it is, and the SPA never calls `/api/sprints`.

### Business Value

The people working a sprint see where it stands each time they open the board, without going to the CLI for `diskette sprint show current`.

### User Story

As someone working in a sprint, I want the board to show the active sprint and its progress, so that I know what I am working towards and how much time is left.

### Acceptance Criteria

1. [ ] **Given** a sprint is active, **when** the board loads, **then** it shows the sprint's name, the days left until its end date and its points as done over scope, from `/api/sprints`.
2. [ ] **When** the user clicks the sprint, **then** the board's Sprint filter is set to that sprint and the board shows only its tickets.
3. [ ] **Given** a ticket in the sprint is resolved or a ticket joins or leaves it, **when** the live update arrives, **then** the points shown change without a reload.
4. [ ] **Given** no sprint is active, **then** nothing is shown for it, and the board has no error.
5. [ ] The sprint's goal is readable from the indicator, for example as its tooltip.

### Out of Scope

- The Sprints and Reports views, sprint planning, burndown and velocity (DEV-0017).
- Starting, completing or editing a sprint from the browser.

### Additional Information

- Related: DEV-0017, DEV-0004
- Open questions: whether the indicator is a sidebar entry or a chip in the app bar; decided in the design.
