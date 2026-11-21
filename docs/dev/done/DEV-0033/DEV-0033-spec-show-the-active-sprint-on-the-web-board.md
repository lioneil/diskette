# Show the active sprint on the web board

**Code:** DEV-0033 · **Date:** 2026-10-31 · **Ticket:** [DEV-0033-ticket-show-the-active-sprint-on-the-web-board.md](DEV-0033-ticket-show-the-active-sprint-on-the-web-board.md) · **Mockup:** `progress/mockup/index.html`

## Summary

A chip in the app bar shows the active sprint: its name, its points as done over scope and the days left. Clicking the chip opens a popover with the sprint's details and a button that filters the board to the sprint's tickets. On a phone the details open as a bottom sheet. The numbers follow live updates, including a sprint started or completed from the CLI.

## Decisions

The user approved these on 2026-10-31, against the mockup.

- The indicator is a chip in the app bar, before Live status. The sidebar is unchanged.
- A click on the chip opens a popover with the sprint's details. The popover places itself: under the chip and centred on it, slid sideways to stay 8 px inside the window with its arrow kept on the chip, and above the chip when the room below is too short and the room above is taller.
- At phone width (760 px and under) the details open as a bottom sheet over a scrim.
- The details hold a button, "Show only its tickets", that sets the board's Sprint filter to the sprint. While the filter is on, the button reads "Show every ticket" and clears the Sprint filter. The popover or sheet stays open after the button is clicked.
- The progress bar carries a pace tick: a mark at the share of the sprint's days that have gone, so a bar short of its tick is behind pace.

## Design

### Data

`/api/v1/sprints` already returns every sprint with `state`, `name`, `start`, `end`, `goal`, `done_points` and `scope_points`. The active sprint is the one whose `state` is `active`; diskette allows one at a time. No new route is needed.

`useSprints` gains a reload that fetches the list again even after a successful load, so the shared list the drawer's Sprint menu and the New ticket modal read also stays current. A computed `active` returns the active sprint or null.

### Live updates

Every live event already reloads the board. The same debounced handler in `useLiveUpdates` also reloads the sprints, and so does the full reload after a reconnect or a return to the tab. This keeps the points current when a ticket in the sprint is resolved, or a ticket joins or leaves it.

Starting, completing or editing a sprint from the CLI changes only the sprint's file, which the server does not watch today. The server's refresh also fingerprints the files in `<root>/sprints/` and publishes an event for each sprint file that was added, changed or removed, with the sprint's code as `code` and `added`, `updated` or `removed` as `kind`. The browser treats it like any other event: it reloads the board and the sprints. The code never matches an open ticket, so the drawer is not refetched.

### Days and pace

Dates are calendar days in the browser's time zone, compared as `YYYY-MM-DD`.

- Days left is `end` minus today, where today is the server's date, the meta endpoint's `today`. The chip reads the meta again when its details open, and the board reads it again when it reconnects or comes back to the foreground after a while away, so a board left open overnight counts from the new day. More than one reads "N days left", one reads "1 day left", zero reads "Ends today", and below zero reads "N days over" (or "1 day over") in the warning color. The chip uses the short forms "11d", "today" and "2d over".
- The pace tick is at days gone over the sprint's length: days gone is today minus `start`, clamped to 0 and the length, and the length is `end` minus `start` plus one. On 2026-10-31, SPRINT-0001 (2026-10-29 to 2026-11-11) has 2 of 14 days gone, so the tick is at 14.3%. Past the end it is at 100%.
- A sprint without `start` or `end` has no days text and no tick, and shows its points only.
- The bar's fill is `done_points` over `scope_points`, and is empty when the scope is 0.

These live in one plain function that takes the sprint and today's date, so they are unit tested without a clock.

### Components

- `SprintChip.vue` in `components/shells/`, placed in `AppBar.vue` between `ReadOnlyBadge` and `LiveStatus`. It is a Gesso `.chip` button with the timer icon, the name, `done/scope` and the short days text. Below 760 px it drops the name. It carries the accent style while the board's Sprint filter is exactly this sprint, and it renders nothing when no sprint is active.
- `SprintDetails.vue` holds the details: the timer icon, the name as a serif heading, the code as a badge, the dates ("Oct 29 to Nov 11"), the goal in full, the Gesso `.bar` with the pace tick, "23 of 30 points done" with the days text, and the action button. The button is `primary` when it would filter and `outline` when it would show every ticket.
- On desktop the details sit in a Gesso `.popover` with its `.arrow`, positioned by the chip as described above, with `overflow: visible` so the arrow is not clipped. On a phone they sit in a bottom sheet with a grabber over the app's scrim, using the sheet animation the sidebar uses.

### Filtering

The button writes `filters.sprint` in `useBoardView`. "Show only its tickets" sets it to `[code]` and leaves the other filters as they are. "Show every ticket" sets it to `[]`. The address and the saved view follow, as they do for the Sprint filter menu. A screen reader hears "Showing only the tickets in Board editing" or "Showing every ticket" through `useAnnounce`.

### Opening and closing

The chip has `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`. Opening the details moves focus to the action button. Escape or a tap on the scrim closes them and returns focus to the chip. A click outside closes them and leaves focus where the click put it, as the board's other menus do. On desktop the popover is not modal: Tab or Shift+Tab from inside it closes it and focus moves on from the chip. On a phone the sheet is modal (`aria-modal`) and keeps focus inside with `useFocusTrap`. A window resize closes the desktop popover and returns focus to the chip; the phone sheet stays open, since rotating the phone or the browser's toolbar resizes the window.

### Errors and empty states

When no sprint is active, or `/api/v1/sprints` fails, the chip is absent and the board shows no error and no toast. A failed load is tried again with the next live event. Nothing is saved, so there is no toast and no conflict.

## Acceptance Criteria

1. Given a sprint is active, when the board loads, then the app bar shows a chip with the sprint's name, its points as done over scope and its days left, from `/api/v1/sprints`.
2. When the user clicks the chip, then the sprint's details open: a popover on desktop that stays inside the window with its arrow on the chip, and a bottom sheet at 760 px and under. The details show the name, code, dates, goal, the points bar with its pace tick, and the days text.
3. When the user clicks "Show only its tickets", then the board's Sprint filter is set to the sprint, the board shows only its tickets, the chip takes the accent style, the button reads "Show every ticket", and the details stay open. Clicking that clears the Sprint filter.
4. Given a ticket in the sprint is resolved, a ticket joins or leaves it, or the sprint is started, completed or edited from the CLI, when the live update arrives, then the chip and the open details change without a reload.
5. Given no sprint is active, or the sprints fail to load, then no chip is shown, and the board has no error.
6. A sprint past its end date reads "N days over" in the warning color, on the chip and in the details.
7. The chip and the details work from the keyboard and a screen reader: focus moves into the details and back to the chip on Escape, Escape closes them, and the filter change is announced.

## Verification Plan

### VP-1: The days text and the pace tick (AC1, AC6)

- **Preconditions:** Vitest with the days function.
- **Expectations:** for a 14-day sprint, today before the start, on the start, mid-sprint, on the end date, and two days past it give the right days text, short form and tick position. A sprint with no dates gives no days text and no tick; a scope of 0 gives an empty bar.
- **Verified when:** the unit tests pass.

### VP-2: Sprints reload with live events (AC4)

- **Preconditions:** Vitest for `useSprints` and `useLiveUpdates`; the Go test suite for the server's events.
- **Expectations:** a reload fetches the list again after a successful load and updates `active`. A live event reloads the sprints with the board. The server publishes `added`, `updated` and `removed` events with the sprint's code when a sprint file is written, changed or deleted, and nothing on the first refresh.
- **Verified when:** the unit tests and `go test ./...` pass.

### VP-3: Chip, details and filter in the browser (AC1, AC2, AC3, AC5, AC7)

- **Preconditions:** `diskette serve` on this repo, with SPRINT-0001 active, at 1440 px and at 390 px, in both themes.
- **Expectations:** the chip and details match the approved mockup. The popover stays inside the window with its arrow on the chip; the sheet rises at 390 px. The button filters and unfilters the board, the details stay open, and the chip's accent follows the filter. Escape and a click outside close the details and return focus to the chip. With no active sprint, the chip is absent and the console has no error.
- **Verified when:** the Manual walkthrough in the plan passes.

### VP-4: A sprint changed from the CLI reaches the open board (AC4)

- **Preconditions:** the board open on a scratch project with a planned sprint.
- **Expectations:** `diskette sprint start` makes the chip appear without a reload; moving one of its tickets to `done` from the CLI raises the done points; `diskette sprint complete` removes the chip.
- **Verified when:** the Manual walkthrough in the plan passes.

## Amendments

- 2026-11-21, bug DEV-0079: the Decisions' days left changed from "`end` minus today" counted from the browser's date to counting from the server's date, the meta endpoint's `today`, read again when the details open and when the board reconnects or comes back to the foreground; the chip used to read the browser's date again on each sprints reload, and a review found a meta read on each reload costs a request per live event. With the server a day ahead of the browser, a sprint the server had just started showed one day more than it has.
