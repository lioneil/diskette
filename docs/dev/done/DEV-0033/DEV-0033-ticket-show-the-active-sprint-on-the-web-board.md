---
title: Show the active sprint on the web board
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
points: 2
created: 2026-10-29T23:08:51+08:00
updated: 2026-10-31T16:09:52+08:00
sprint: SPRINT-0001
resolved: 2026-10-31T16:09:52+08:00
rank: 116736
---

Show the active sprint on the web board: its name, the days left and its done over scope points, with a click that filters the board to its tickets.

### Need / Pain / Gain

With SPRINT-0001 running, the board only shows the code `SPRINT-0001` as a badge on each card and as a row in the drawer. Nothing says a sprint is active, what it is called, when it ends or how far along it is, and the SPA never calls `/api/sprints`.

### Business Value

The people working a sprint see where it stands each time they open the board, without going to the CLI for `diskette sprint show current`.

### User Story

As someone working in a sprint, I want the board to show the active sprint and its progress, so that I know what I am working towards and how much time is left.

### Acceptance Criteria

1. [x] **Given** a sprint is active, **when** the board loads, **then** the app bar shows a chip with the sprint's name, its points as done over scope and its days left, from `/api/v1/sprints`.
2. [x] **When** the user clicks the chip, **then** the sprint's details open: a popover on desktop that stays inside the window with its arrow on the chip, and a bottom sheet at 760 px and under. The details show the name, code, dates, goal, the points bar with its pace tick, and the days text.
3. [x] **When** the user clicks "Show only its tickets", **then** the board's Sprint filter is set to the sprint, the board shows only its tickets, the chip takes the accent style, the button reads "Show every ticket", and the details stay open. Clicking that clears the Sprint filter.
4. [x] **Given** a ticket in the sprint is resolved, a ticket joins or leaves it, or the sprint is started, completed or edited from the CLI, **when** the live update arrives, **then** the chip and the open details change without a reload.
5. [x] **Given** no sprint is active, or the sprints fail to load, **then** no chip is shown, and the board has no error.
6. [x] A sprint past its end date reads "N days over" in the warning color, on the chip and in the details.
7. [x] The chip and the details work from the keyboard and a screen reader: focus moves into the details and back to the chip, Escape closes them, and the filter change is announced.

### Feature checklist

#### Settings entry

N/A. The chip shows whenever a sprint is active, and there is nothing to configure.

#### Keyboard shortcut

N/A. The chip is one Tab stop in the app bar, and the Sprint filter menu in the board toolbar already filters by sprint from the keyboard.

#### Context menu entry

N/A. The chip is not a card, a lane or the drawer, and its one action is in its details.

#### Keyboard navigation

The chip sits in the app bar's Tab order between the read-only badge and Live status. Enter or Space opens the details and moves focus to the action button; Enter or Space on the button toggles the filter and keeps focus there. Escape closes the details and returns focus to the chip. On desktop, Tab moving focus out of the popover closes it; on a phone the sheet keeps focus inside until it closes.

#### Accessibility

The chip is a button named with the sprint, its points and its days ("Sprint Board editing, 23 of 30 points, 11 days left"), with `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`. The details are a `dialog` named after the sprint. The bar is hidden from screen readers, since the points and days are read as text. The filter change is announced ("Showing only the tickets in Board editing", "Showing every ticket"). Focus rings follow Gesso. The warning color for a sprint past its end and the accent style meet contrast in both themes with Gesso's tokens. The popover and sheet animations stop under reduced motion.

#### Components and styling

Reuses the Gesso `.chip`, `.popover` with `.arrow`, `.bar`, `.badge`, the `Button` component (`primary` and `outline`), the timer icon, the sidebar's bottom sheet animation, `useFocusTrap`, `useAnnounce` and `useMediaQuery`. New: `SprintChip.vue` for the chip and its placement, and `SprintDetails.vue` for the content the popover and the sheet share. The user approved the mockup at `progress/mockup/index.html` on 2026-10-31.

#### Responsive layout

At 1440 px the chip reads "Board editing 23/30 11d" and the popover opens under it, slid left at the window's edge. At 390 px the chip reads "23/30 11d" and the details open as a bottom sheet. Neither causes sideways page scroll.

#### Read-only board

A viewer without write access sees the same chip and details and can filter, since filtering is local to the browser. Nothing is written, so the server has nothing to refuse.

#### Empty, loading and error states

No active sprint, a load still under way, or a failed load: no chip, no error and no toast. A failed load is tried again with the next live event. The filter writes nothing, so there is no toast.

#### Live updates

Every live event reloads the sprints with the board, so ticket moves, sprint membership changes and points from the CLI, an agent or another browser show without a reload. The server also announces a change to a sprint's file, so starting, completing or editing a sprint from the CLI shows as well. There is no save, so no conflict.

#### CLI, MCP and API parity

Reading the active sprint already exists: `diskette sprint show current`, the MCP tool `sprint_current` and `GET /api/v1/sprints`. Filtering the board is browser only.

#### Documentation

None. The README does not list the board's controls, and no `--help` text changes.

### Out of Scope

- The Sprints and Reports views, sprint planning, burndown and velocity (DEV-0017).
- Starting, completing or editing a sprint from the browser.

### Additional Information

- Related: DEV-0017, DEV-0004
- Spec: [DEV-0033-spec-show-the-active-sprint-on-the-web-board.md](DEV-0033-spec-show-the-active-sprint-on-the-web-board.md)
- Plan: [DEV-0033-plan-show-the-active-sprint-on-the-web-board.md](DEV-0033-plan-show-the-active-sprint-on-the-web-board.md)
