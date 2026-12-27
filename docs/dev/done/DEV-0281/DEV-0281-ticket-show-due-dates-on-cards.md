---
title: Show due dates on cards
type: feature
priority: Medium
reporter: lioneil
labels: [v1, web]
points: 3
created: 2026-12-26T11:35:13+08:00
updated: 2026-12-27T20:01:54+08:00
sprint: SPRINT-0012
rank: 21914
resolved: 2026-12-27T20:01:54+08:00
---

### Goal

**As someone who plans work with due dates**, _I want cards and rows to show the date and mark a late ticket_, **so that** _I notice it before I open the ticket_.

### Need / Pain / Gain

A ticket has a due date, set with `diskette new --due`, `diskette edit --due` or in the drawer, and only the drawer shows it. A ticket can pass its date with nothing on the board to say so.

### Business Value

A due date does its job: late work is visible where the work is planned.

### Feature checklist

#### Settings entry

N/A: a ticket with no due date shows nothing, so there is no clutter to turn off.

#### Keyboard shortcut

N/A

#### Context menu entry

N/A: the drawer's Due date field already edits it.

#### Keyboard navigation

Unchanged: the date is text on the card, with no focus of its own.

#### Accessibility

The text says the state, such as "Overdue, Dec 24", so color is never the only sign. Contrast is checked in the four themes.

#### Components and styling

The card's top row beside the points, the Planning row and a Due column in the Tickets table, as colored text with a calendar icon. Overdue uses the error color and due today or tomorrow the warning color, both from the shared color props.

#### Responsive layout

At 390 px the card shows the same words, which fit beside the points. The Tickets table keeps its own sideways scroll.

#### Read-only board

Shown the same: it is reading only.

#### Empty, loading and error states

No date, no text. A date the board cannot read shows as it was typed, without a color.

#### Live updates

The state is worked out from the browser's own date, and changes at midnight without a reload.

#### CLI, MCP and API parity

`diskette list` gets the terms `due=overdue`, `due=none` and a date, in the CLI, the API and the MCP search alike. The board's filter gets a matching Due menu.

#### Bulk operations

N/A: setting one date on several tickets is a separate need.

#### Documentation

The Commands page of the wiki guide and `diskette list --help` name the new terms.

### Out of Scope

- Reminders and notifications.
- Sorting the board by due date.
- Start dates and a calendar or timeline view.

### Additional information

- Source: the user's list for v1.0.0 and after, 2026-12-26.
- Design: a mockup is approved before the UI is built.
- Related: none.
- Decided 2026-12-26: a ticket in the last column shows its date without a warning color.
- Decided 2026-12-27: the date is on the card's top row beside the points, as colored text. The bottom row is full and already cuts off sprint names.
- Open questions: none.
