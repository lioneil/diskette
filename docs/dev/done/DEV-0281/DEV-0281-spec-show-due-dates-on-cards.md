# Show due dates on cards

A ticket's due date shows wherever the ticket is listed on the board, and a late one stands out. The ticket's Feature checklist holds the details, and this spec states the bar.

## Decisions

- **The date is on the card's top row, beside the points.** The bottom row was the first idea, but it is full and already cuts off sprint names. A line of its own would make every dated card taller. The user approved it on 2026-12-27.
- **It is colored text with a calendar icon.** The option rejected is a tinted badge. The user approved it on 2026-12-27.
- **The words carry the state,** so color is never the only sign: "Overdue, Dec 24", "Due today", "Due tomorrow" and, for any other date, "Jan 15". The tooltip gives the full date.
- **A ticket is late when its date is before today and it is not done.** Done means it has a resolved time or is in a column the project marks resolved. The board, `diskette list`, the API and MCP use this one rule.
- **Today is the reader's own day.** The board uses the browser's date, and the command line and the server use their machine's date.
- **The Due menu offers Overdue, each date in use, and No due date.** Ranges such as "next 7 days" are left out, because the command line would need new terms for them.
- **The Due column is always in the Tickets table.** The other columns get narrower to leave the title room.

## User Stories

**US-1. As someone who plans work with due dates**, _I want a card to show its date_, **so that** _I see it without opening the ticket_. Where: this ticket.

**US-2. As someone who looks after a board**, _I want a late ticket and one due by tomorrow to stand out_, **so that** _I notice them in time_. Where: this ticket.

**US-3. As someone on the Planning page or the Tickets page**, _I want the same dates there_, **so that** _every list tells me the same_. Where: this ticket.

**US-4. As someone with many tickets**, _I want to filter by due date_, **so that** _I see only the late ones_. Where: this ticket.

**US-5. As an agent or a script**, _I want the same filter in the list query_, **so that** _I can find late work_. Where: this ticket.

**US-6. As someone who leaves the board open overnight**, _I want the state to change at midnight_, **so that** _it is right in the morning_. Where: this ticket.

**US-7. As someone who sets a date**, _I want to edit it_, **so that** _the plan stays true_. Where: exists: `web/src/components/ticket/TicketMeta.vue`.

## Acceptance Criteria

### The date

- AC-1: When a ticket has a due date, the board shall show it with a calendar icon on the card's top row, before the points. (US-1)
- AC-2: When a ticket is late, the board shall read "Overdue, Dec 24" in the error color. (US-2)
- AC-3: When a ticket that is not done is due today or tomorrow, the board shall read "Due today" or "Due tomorrow" in the warning color. (US-2)
- AC-4: When a ticket is done or has a later date, the board shall read the short date in the dim text color. (US-1)
- AC-5: When a ticket has no due date, the board shall show nothing in its place. (US-1)
- AC-6: When a due date cannot be read as a day, the board shall show it as it was typed, without a color. (US-1)
- AC-7: A screen reader shall hear the state, and "Due" before a plain date. (US-1, US-2)
- AC-8: The Planning row shall show the date after the labels and before the column, and at the narrow layout on the row's last line, after the column and before the labels. (US-3)
- AC-9: The Tickets table shall have a sortable Due column after Sprint, and its two-line phone layout shall show the date after the priority. (US-3)
- AC-10: When the day changes while the board is open, the dates and an Overdue filter shall follow without a reload, also after the computer slept. (US-6)
- AC-11: The drawer's Due date field shall turn red by the same rule. (US-2)

### The filter

- AC-12: The board, the Planning page and the Tickets page shall have a Due menu after Label, with Overdue, each date in use in date order, and No due date. (US-4)
- AC-13: The chosen values shall filter as the other menus do, a ticket passing when it matches any of them, and shall be kept in the address on the board and in this browser. (US-4)
- AC-14: `diskette list`, the API's `q` and MCP's `ticket_search` shall take `due=overdue`, `due=none` and `due=YYYY-MM-DD`, repeated values matching any of them. (US-5)
- AC-15: When a `due` term has another value, the command shall refuse it and name the values it takes. (US-5)
- AC-16: Shell completion shall offer `due=` with `overdue`, `none` and the dates in use. (US-5)

### Fit

- AC-17: The pages shall have no sideways page scroll at 1440 px and at 390 px, and the Planning toolbar shall stay on one line at 1440 px. (US-1, US-3)
- AC-18: The text shall meet a contrast of 4.5:1 in the four themes. (US-2)

## Design

The parts are in the plan. No ticket file changes, and no setting is added.

## Verification Plan

### VP-1: Dates in the lists (covers AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-11)
- **Preconditions:** a served scratch board with tickets due in the past, today, tomorrow and later, one done with a past date, one with no date and one with a date typed by hand as "soon".
- **Expectations:** each ticket reads the same on the board, the Planning page and the Tickets page.
- **Verified when:** the words, the color and the text for a screen reader match the criteria on the three pages at 1440 px and at 390 px.

### VP-2: Midnight (covers AC-10)
- **Preconditions:** an open board with the browser's clock set just before midnight.
- **Expectations:** a ticket due today becomes late when the day changes.
- **Verified when:** its card changes from "Due today" to "Overdue" with no reload.

### VP-3: The filter (covers AC-12, AC-13, AC-14, AC-15, AC-16)
- **Preconditions:** the same board and the command line in its project.
- **Expectations:** the menu and the query term find the same tickets.
- **Verified when:** Overdue in the menu, `due=overdue` in the CLI, the API and MCP give the same codes, a reload keeps the choice, and `due=late` is refused.

### VP-4: Fit (covers AC-17, AC-18)
- **Preconditions:** the same board in the four themes.
- **Expectations:** nothing overflows and the text is readable.
- **Verified when:** the page does not scroll sideways at either width, the Planning toolbar is one line at 1440 px, and the measured contrast is at least 4.5:1.

## Amendments

- 2026-12-27, review: AC-8 is more exact about a crowded row. The labels give way before the title does, and a dated row takes its three-line layout earlier when the title would have less than about 120 px. A row with five labels left the title 23 px.
- 2026-12-27, review: AC-12 is more exact about the menu. It has Select all and dividers, as the approved mockup shows, and no search field.
