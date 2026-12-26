# Add a Comment Sorter to the drawer

The Comments section of the ticket drawer gets a button that switches the threads between newest first and oldest first. The choice is kept in this browser and applies to every ticket. The ticket's Feature checklist holds the details; this spec states the bar.

## Decisions

- **`SortControl` draws the button.** It gains two props: `persistentText`, since the board's sort shows the icon alone on a phone and this one keeps its label; and `size`, so the button is as tall as the Add buttons of the other sections. It passes other attributes to its button, so an `aria-label` can name it. The board, the Planning page and the drawer now use it, so it moves from `components/board/` to `components/controls/`.
- **No static mockup came before the build.** The user asked for the ticket to be built and reviews the result in the pull request.
- **Both choices sort by the date of the top comment.** Threads of the same second keep file order.

## User Stories

**US-1. As a reader of a ticket's comments**, _I want to switch between newest first and oldest first_, **so that** _I can read the latest update, or follow a discussion from its start_. Where: this ticket.

## Acceptance Criteria

- AC-1: The Comments section shall list threads newest first until the viewer picks another order, with replies oldest first inside their thread. (US-1)
- AC-2: When the viewer picks an order from the menu, or steps it with Up or Down on the closed button, the threads shall take that order at once, and focus shall stay on the button. (US-1)
- AC-3: The choice shall apply to every ticket and stay after a reload; a stored value that cannot be read shall mean newest first. (US-1)
- AC-4: While a ticket has fewer than two threads, the button shall be hidden. (US-1)
- AC-5: When a comment arrives while the drawer is open, it shall take its place in the chosen order. (US-1)
- AC-6: The button's accessible name shall give the current order, and a step from the closed button shall be announced. (US-1)
- AC-7: At 390 px the button shall keep its icon and label, its menu shall open as a bottom sheet, and nothing shall scroll sideways. (US-1)

## Verification Plan

### VP-1: The sorter in the drawer (covers AC-1 to AC-7)

- **Preconditions:** a board with a ticket of three threads, one of one thread and one with no comment.
- **Expectations:** each criterion holds in the browser, in the four themes and at 390 px.
- **Verified when:** the order of the comments, the focused element, the stored value and the announcement match.

## Amendments
