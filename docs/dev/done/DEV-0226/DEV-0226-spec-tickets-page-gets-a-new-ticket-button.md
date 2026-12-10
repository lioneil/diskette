# Tickets page gets a New ticket button

**Code:** DEV-0226 · **Date:** 2026-12-10 · **Ticket:** [DEV-0226-ticket-tickets-page-gets-a-new-ticket-button.md](DEV-0226-ticket-tickets-page-gets-a-new-ticket-button.md)

A writer on the Tickets page sees a primary New ticket button at the right end of the page header once tickets are listed. It opens the New ticket modal in the first shown lane, the way the empty state's button does. Under 760 px it is an icon button with the same name. A viewer without write access, and a page that is loading, failed or empty, shows no header button. The `c` key, the server, the API, the CLI and MCP are unchanged.

## Decisions

Settled in the session on 2026-12-10, with no mockup:

- **One button in the page header, after the filter toolbar.** Chosen over a button in the table footer or a floating action button: the board's lanes and the Planning groups put their New ticket buttons in the header of what they belong to, and the Tickets page header is the one place every width keeps in view.
- **Hidden in the empty state.** The empty state already offers its own New ticket button, so a second one in the header would repeat it. Chosen over showing both.
- **First shown lane, no lane choice.** The button calls `open('')`, as the empty state's button does; the modal's Lane field changes it. Chosen over a split button with a lane menu, which is out of scope.
- **Icon-only under 760 px, the same name.** The header is one line there with the Filter and sort button, and a text button does not fit beside it at 390 px. Chosen over wrapping the header onto a second line.
- **Focus returns through the overlay.** The modal's `close` gives focus back to the element that was focused when it opened (`useOverlay`), which is the button after a click or the Enter key. No new focus code. Chosen over a ref and a focus call of its own.

## User Stories

**US-1. As a writer on the Tickets page**, _I want a New ticket button in the page header_, **so that** _I file a ticket without going back to the board or knowing the `c` shortcut_. Where: this ticket.

**US-2. As a keyboard user**, _I want to reach the button after the filter menus, press Enter or Space, and land back on it when the modal closes_, **so that** _I file a ticket without a mouse and keep my place_. Where: this ticket.

**US-3. As a writer on a phone**, _I want the button to be an icon that keeps its name and leaves the header on one line_, **so that** _the page header still fits at 390 px_. Where: this ticket.

**US-4. As a viewer without write access**, _I want no New ticket button_, **so that** _I am not offered an action the server refuses_. Where: this ticket.

**US-5. As a user on the Tickets page**, _I want the `c` key to open New ticket_, **so that** _I file a ticket from the keyboard on every page_. Where: exists: `newTicket` in `web/src/composables/useShortcuts.js`, row `c` in `web/src/composables/useShortcutTable.js`.

**US-6. As a CLI or agent user**, _I want to create a ticket from a terminal or a tool_, **so that** _I file tickets without the browser_. Where: exists: `diskette new` in `internal/cli`, the `ticket_create` tool in `internal/mcpserver/server.go`, and the create route the modal already calls through `create` in `web/src/composables/useTicketWrites.js`.

## Acceptance Criteria

- AC-1: While the board has write access and the Tickets page lists tickets, the page header shall show a primary, solid New ticket button with a plus icon, after the filter toolbar, as the last stop of the header's Tab order. (US-1, US-2)
- AC-2: When the user presses the button, the page shall open the New ticket modal in the first shown lane. (US-1, US-2)
- AC-3: While the board has no write access, the page header shall show no New ticket button. (US-4)
- AC-4: While the page is loading, shows its error, or lists no ticket, the page header shall show no New ticket button, and the empty state shall keep its own. (US-1)
- AC-5: At 760 px and narrower, the button shall show its icon only and keep the accessible name "New ticket"; at every width its tooltip shall read "New ticket (c)". (US-1, US-3)
- AC-6: At 1440 px the button shall be at the right end of the header row; at 390 px the header shall stay on one line with the title, the search button, the Filter and sort button and the New ticket button, and the page shall not scroll sideways. (US-3)
- AC-7: When the modal closes from its Cancel button, its Escape key, or a created ticket, and the button opened it, focus shall return to the button; after a created ticket the drawer then opens over the page as it does today. (US-2)
- AC-8: When the user presses `c` on the Tickets page with no dialog open and nothing taking keys, the page shall open the New ticket modal in the first shown lane, with no row focus choosing another. (US-5)

## Design

### The header button

`TicketsHeader.vue` renders a new `TicketsNewTicketButton.vue` in `SearchHeader`'s `append` slot, after `TicketsToolbar`. The component takes no props and reads its own composables. It is a `Button` (`color="primary"`, `variant="solid"`, `size="small"`, and `default` at 760 px and narrower) with `IconPlus`. It shows when `canWrite` is true and the page's `state` is `ready`. At 760 px and narrower (`useMediaQuery('(max-width: 760px)')`, the query `TicketsToolbar.vue` and `PlanningHeader.vue` use) it takes the `icon` prop and drops its text. The `aria-label` is "New ticket" at every width, the `title` is "New ticket (c)" and `aria-keyshortcuts` is "C". A click calls `open('')` from `useNewTicketModal`. While the search field is open the header's closed face, button included, is hidden by `SearchHeader`, as the other tools are.

### The shortcut and the lane

The `c` key reaches `useShortcuts`'s `newTicket` action on every page: the listener is global and the `c` row has no page condition. The action opens the lane of the focused card, else the first shown lane; a Tickets row has no `data-code`, so it is the first shown lane, the lane `open('')` picks. The key already worked, so it has no test of its own.

### Focus

`open` in `useNewTicketModal` calls `overlay.open('new-ticket')`, which records the focused element; `close` focuses it again on the next tick. A click and the Enter key both focus the button first in Chrome and Firefox, so Cancel, Escape and a created ticket return focus to it. A test pins this.

### Files and layers

Web only. `TicketsNewTicketButton.vue` is new, `TicketsHeader.vue` renders it, and `TicketsToolbar.vue` and `TicketsMainWindow.vue` change their container threshold; the tests are in `web/tests/TicketsMainWindow.test.js`. The server, API, CLI and MCP tools are unchanged.

## Verification Plan

### VP-1: The header button opens the modal (covers AC-1, AC-2, AC-5, AC-6)

- **Preconditions:** A project with tickets served with write access, the Tickets page open at 1440 px.
- **Expectations:** The page header ends with a primary New ticket button with a plus icon, after Show archived. Pressing it opens the New ticket modal with the Lane field on the first shown lane. Its tooltip reads "New ticket (c)".
- **Verified when:** The button is the last element of the header row, the modal's title is "New ticket" and its Lane shows the first lane the board shows, and the tooltip text matches.

### VP-2: No button where it cannot work (covers AC-3, AC-4)

- **Preconditions:** One served board with write access and no ticket, one with tickets opened from a read-only address, and the Tickets page while it loads or fails.
- **Expectations:** The empty board shows its own New ticket button in the empty state and none in the header. The read-only board shows none. The loading and error states show none in the header.
- **Verified when:** Each state has no header button, and the empty board has exactly one New ticket button.

### VP-3: Phone width (covers AC-5, AC-6)

- **Preconditions:** The Tickets page of a project with tickets, a window 390 px wide, with write access.
- **Expectations:** The header is one line holding the title, the search button, the Filter and sort button and an icon button named "New ticket". The page has no sideways scroll. The button opens the modal.
- **Verified when:** The header's height equals one line of the 61 px header, the document's scroll width equals its client width, and the button's accessible name is "New ticket" with no visible text.

### VP-4: Keyboard and focus (covers AC-1, AC-2, AC-7, AC-8)

- **Preconditions:** The Tickets page with tickets at 1440 px, focus on Show archived.
- **Expectations:** One Tab reaches the New ticket button, Enter opens the modal, Escape closes it with focus back on the button, and Space opens it again. With focus on the page body, `c` opens the modal in the first shown lane. Cancel returns focus to the button.
- **Verified when:** Each close leaves the button as the active element, and the lane matches the button's.

## Amendments

- **Size.** The button is `small` and `default` at 760 px and narrower, so it matches the magnifier's height at every width; the 2 to 4 px difference with the Filter and sort button was already there for the magnifier.
- **Header threshold.** The Tickets header takes two lines below a main area of 1100 px (it was 1060 px), for readers too, because the button needs the room: a measured wrap at 1060 to 1091 px. Decided by the user on 2026-12-10. `TicketsToolbar.vue` and `TicketsMainWindow.vue` hold the same rule.
- **Tab order.** Between 761 and 1099 px the button follows the toolbar in the DOM while the toolbar sits on the second line, the same Tab order as `PlanningHeader.vue`. Accepted.
- **Extracted component.** The button is its own component, `TicketsNewTicketButton.vue`, after the whole-ticket review.
- **No shortcut test.** The `c` key already worked on the Tickets page, so its tests were dropped under the Testing effort rule.
