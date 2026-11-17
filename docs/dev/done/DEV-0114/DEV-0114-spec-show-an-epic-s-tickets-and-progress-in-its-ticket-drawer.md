# Show an epic's tickets and progress in its ticket drawer

The ticket drawer of an epic gets a Tickets section after Links: a heading with the count, a progress line and bar, and one row per ticket of the epic, the open ones first and the done ones after them. A writer adds a ticket to the epic from an Add button, from Shift+C or from the drawer's more actions menu, in the New ticket modal with its Epic field fixed to the epic, and the drawer stays on the epic. The New ticket modal gains an Epic field for every other way of filing a ticket, and `POST /api/v1/tickets` accepts `parent`, as `diskette new --parent` and the MCP `ticket_create` tool do. Every section of the drawer (Links, Tickets, Documents and Comments) collapses from its heading and stays collapsed in every ticket of the project, and an epic's drawer header shows only its code, since an epic has no epic and no sprint.

## Decisions

- **The rows and the progress come from the board's loaded tickets.** `useEpicProgress().progressOf(code)` (`web/src/composables/useEpicProgress.js`, function `progressOf`) returns the tickets whose `parent` is the epic's code, in the board's order (`ordered` of `useBoard`), with the tickets in hidden columns left out (`isHidden`), and counts a ticket as done when its column is resolved (`isResolved`). The section makes no request and has no loading state beyond the drawer's. Rejected: fetching the children from the API, since the `parent=` query belongs to DEV-0054 and it would add a request and a loading state.
- **The section is in `ItemDetail.vue` between Links and Documents, for an epic only.** The Links section is the `Block` holding `TicketLinks` and the Documents section is the next `Block` in the `#footer` slot of `ItemDetail.vue`. The heading is `SectionHeader` titled "Tickets" with the count, and its `#actions` slot holds the Add button, as the Documents section does. The type rule is that the shown ticket's `type` is `epic`.
- **The progress line and bar are the Epics card's.** "4 of 7 tickets done, 13 of 29 points" with "ticket" and "point" in the singular for 1, and a success `ProgressBar` hidden from assistive technology, as `PlanningEpics.vue` shows them.
- **Done tickets stay in the same list.** Open tickets first in planning order, then the done ones in planning order, in one `ul`. Asked of the user on 2026-11-17 with a collapsed Done fold as the alternative; the user chose the same list.
- **The rows are one Tab stop.** A roving `tabindex` across the rows, each row one button, as the Epics card's epic list does.
- **New ticket from the epic is one call with a preset.** The Add button, Shift+C and the menu item call `useNewTicketModal().open('', { parent: code })`. `open(name, preset)` starts the form from the preset and fixes the fields the preset names until the next open (`fixed`, `isDisabled` in `web/src/composables/useNewTicketModal.js`), so the Epic field shows the epic and is disabled. The modal's title stays "New ticket".
- **The Epic item of the Type menu is disabled while the Epic field is fixed.** The `menus.type` computed in `useNewTicketModal.js` already disables the `epic` item while `sprint` is fixed; the same rule is extended to `parent`. The server refuses the combination too: `checkParent` in `internal/domain/validate.go` returns "an epic cannot have a parent" when the type is `epic`, and `Create` calls it (`internal/domain/create.go`). So the design's open point is settled by the code, and the disabled item keeps the modal from offering a choice the server would refuse.
- **Create from the epic keeps the drawer on the epic.** Today `submit` opens the new ticket in the drawer (`openTicket` from `useTicketRoute` in `useNewTicketModal.js`). When the modal was opened from the epic's drawer, the drawer stays on the epic instead, the new ticket joins the list, a toast reads "ABC-0101 added to ABC-0094" with the real codes and is announced through `useAnnounce`, and focus returns to the control that opened the modal. Every other open of the modal keeps today's behaviour.
- **The Epic field of the modal is a select like Sprint.** Its items are "No epic" and the board's epics, the items the drawer's Epic crumb menu builds in `web/src/composables/useTicketBreadcrumbs.js` (the `epic` entry of `menus`: every ticket of type `epic`, then "No epic"), which is also what Shift+E opens. The design names `useFieldMenus` for this, but `web/src/composables/useFieldMenus.js` has no epic menu (it holds the type, priority, lane, assignee and sprint items), so the epic items are built there or in a shared helper that the crumb and the modal both use; the plan decides which. The default is "No epic". The field is disabled while the Type is Epic, as the Sprint field is (`isDisabled`), and the form's `parent` is empty then.
- **`POST /api/v1/tickets` gains `parent`.** `createRequest` in `internal/httpserver/writes.go` has no `parent` field and the `create` handler builds `domain.NewTicket` without it, although `NewTicket` has `Parent` (`internal/domain/create.go`). The field is added and passed through, and `checkParent` gives the refusals that the CLI and the MCP tool already give: "an epic cannot have a parent", "parent X does not exist" and "X is a <type>, and only an epic can be a parent".
- **A viewer without write access sees the section with no controls.** The Add button, Shift+C and the menu item need `can_write`; the server refuses the write for a reader as it does today.
- **The Keyboard shortcuts modal lists Shift+C.** A row in the drawer group of `useShortcutTable.js`, marked `write: true`, with the label "New ticket in this epic". Plain `c` (`action: 'newTicket'`) is unchanged. The table matches a lettered row with Shift by case (`key: 'C'`), as the `Shift+E` and `Shift+N` rows do.
- **Every drawer section collapses, and the choice is remembered.** `SectionHeader.vue` makes its title a button with a chevron, the title and the count, with `aria-expanded` and `aria-controls`. A new `useDrawerCollapse.js` keeps the collapsed sections in browser storage per project folder and per section, as `usePlanningCollapse.js` keeps the Planning groups, so the choice holds for every ticket's drawer. Every section starts expanded. The collapsing has no keyboard shortcut and no Settings modal entry, as the user decided on 2026-11-17.
- **A collapsed section keeps its content in the page, hidden.** The content region is hidden with `v-show`, so the outline still lists the headings of a collapsed Comments or Documents section and a pick can expand the section first, as a pick in a closed document opens the document (`go` in `web/src/composables/useOutline.js`). Rejected: removing the content with `v-if`, since the outline would lose the headings and the documents would reload on every expand.
- **An epic's header shows no crumbs.** `TicketBreadcrumbs.vue` leaves out the epic crumb and the sprint crumb for an epic, because the server refuses an epic in a sprint (`sprintRule` in `internal/domain/sprints.go`) and an epic with a parent (`checkParent` in `internal/domain/validate.go`). A sprint that a hand edit left on an epic is not shown. A ticket's header keeps both crumbs.
- **The mockup is approved before the UI is built:** `docs/dev/in-progress/DEV-0114/progress/mockup/index.html`.
- **The branch starts from `feature/DEV-0146-epics-card`** (PR #79), because it needs `useEpicProgress.js` and the New ticket modal's presets. It is rebased onto `main` once #79 merges.

## User Stories

**US-1. As someone working through an epic**, _I want to open the epic in the ticket drawer from the Planning page's Epics card, the board or search_, **so that** _I can see what is in it_. Where: exists: `web/src/components/planning/PlanningEpics.vue`, `web/src/components/ticket/ItemDetail.vue`.

**US-2. As someone working through an epic**, _I want its drawer to show a Tickets section with the count and "4 of 7 tickets done, 13 of 29 points" with a bar_, **so that** _I can see how far along it is_. Where: this ticket.

**US-3. As someone working through an epic**, _I want each of its tickets as a row with the type glyph, code, title, column dot and name, and points, the open ones first in planning order and the done ones after them in the same list_, **so that** _I can see what is left and what is finished_. Where: this ticket.

**US-4. As someone working through an epic**, _I want to pick a row to open that ticket in the drawer, and its Epic breadcrumb to lead back_, **so that** _I can move between the epic and its tickets_. Where: this ticket; exists: `web/src/components/ticket/TicketBreadcrumbs.vue` for the breadcrumb.

**US-5. As a keyboard user**, _I want Tab to reach the Add button and then the rows as one stop, Up, Down, Home and End to move among the rows and Enter to open one_, **so that** _I can work the list without a mouse_. Where: this ticket.

**US-6. As someone growing an epic**, _I want an Add button in the section's heading, Shift+C in the drawer and "New ticket in this epic" first in the drawer's more actions menu to open New ticket with the Epic field fixed to this epic, the drawer to stay on the epic after Create with the new ticket in the list, a toast "ABC-0101 added to ABC-0094" and focus back where it was_, **so that** _I can add several tickets to the epic in a row_. Where: this ticket.

**US-7. As someone filing a ticket anywhere**, _I want an Epic field in the New ticket modal, "No epic" by default and disabled while the Type is Epic as the Sprint field is_, **so that** _I can file a ticket under an epic from the board too_. Where: this ticket.

**US-8. As a client of the API**, _I want `POST /api/v1/tickets` to accept `parent` and to refuse a parent that is not an epic with the error the CLI and the MCP tool give_, **so that** _the board's create matches the CLI and the MCP_. Where: this ticket.

**US-9. As a viewer without write access**, _I want to see the section and its rows with no Add button, no Shift+C and no menu item_, **so that** _I can follow the epic_. Where: this ticket.

**US-10. As someone working with agents**, _I want a ticket added to the epic, moved, re-pointed or re-parented from the CLI, an agent or another browser to update the list and the progress without a reload_, **so that** _the drawer is never stale_. Where: this ticket; exists: `web/src/composables/useBoard.js` holds the tickets that `useLiveUpdates` reloads.

**US-11. As a phone user**, _I want each row at 390 px to wrap to two lines, code and title and then column and points, with no sideways scroll_, **so that** _the list reads on a phone_. Where: this ticket.

**US-12. As someone reading a ticket**, _I want to collapse and expand the drawer's Links, Tickets, Documents and Comments sections from their headings, and have a collapsed section stay collapsed in every ticket of the project_, **so that** _the drawer shows what I read and folds what I skip_. Where: this ticket; exists: `web/src/components/ticket/SectionHeader.vue`, `web/src/composables/usePlanningCollapse.js` for the remembering.

**US-13. As someone working through an epic**, _I want the epic's drawer header to show only its code, with no "No epic" and "No sprint" crumbs_, **so that** _the header shows nothing that can never apply to an epic_. Where: this ticket; exists: `web/src/components/ticket/TicketBreadcrumbs.vue`.

## Acceptance Criteria

- AC-1: While the drawer shows a ticket whose type is `epic`, the drawer shall show a Tickets section between its Links and Documents sections, and for any other type it shall show none. (US-2)
- AC-2: The Tickets section's heading shall read "Tickets" with a count of the epic's tickets, in the drawer's section heading style. (US-2)
- AC-3: The Tickets section shall count as the epic's tickets those whose `parent` is the epic's code and that are in no hidden column, taken from `useEpicProgress().progressOf` with no request of its own. (US-2, US-3)
- AC-4: The Tickets section shall show a progress line reading "4 of 7 tickets done, 13 of 29 points" with the epic's own numbers, "ticket" and "point" in the singular for 1, where a ticket is done when its column is in `workflow.resolved`. (US-2)
- AC-5: The Tickets section shall show a success progress bar of the tickets done over the tickets, hidden from assistive technology, beside the progress line that gives the same numbers in text. (US-2)
- AC-6: The Tickets section shall list the epic's tickets as rows in one list named by its heading, the open tickets first and the done tickets after them, each group in planning order. (US-3)
- AC-7: Each row shall show the ticket's type glyph, code, title, the column's dot and name, and points. (US-3)
- AC-8: When a row is picked, the drawer shall open that ticket, whose Epic breadcrumb leads back to the epic. (US-1, US-4)
- AC-9: When focus moves into the Tickets section by Tab, the section shall put the heading's toggle button first, then the Add button, then the rows as one Tab stop, and Tab from the rows shall reach the next control. (US-5)
- AC-10: When Up, Down, Home or End is pressed on a row, the section shall move focus to the previous row, the next row, the first row or the last row, stopping at the ends of the list. (US-5)
- AC-11: When Enter or Space is pressed on a row, the drawer shall open that ticket. (US-5)
- AC-12: When a row opens a ticket, the drawer shall place focus where J and K leave it. (US-5)
- AC-13: While the board may write and the drawer shows an epic, the Tickets heading shall show an Add button with the + icon, named "Add a ticket to ABC-0094" with the epic's code and titled "Add". (US-6)
- AC-14: When the Add button is pressed, the app shall open the New ticket modal titled "New ticket" with the Epic field fixed to the epic. (US-6)
- AC-15: While the board may write and the drawer shows an epic, when Shift+C is pressed with no menu, dialog or typing field active, the app shall open the New ticket modal with the Epic field fixed to the epic, and plain C shall keep opening the modal with no epic. (US-6)
- AC-16: While the board may write and the drawer shows an epic, the drawer's more actions menu shall list "New ticket in this epic" with the + icon first, and when it is chosen the app shall open the New ticket modal with the Epic field fixed to the epic. (US-6)
- AC-17: While the modal's Epic field is fixed, the modal shall show the epic in that field, disabled, at full contrast and skipped by Tab, and the Epic item of the Type menu shall be disabled. (US-6, US-7)
- AC-18: When the modal opened from the epic's drawer creates its ticket, the app shall keep the drawer on the epic with the new ticket in the list. (US-6)
- AC-19: When the modal opened from the epic's drawer creates its ticket, the app shall show the toast "ABC-0101 added to ABC-0094" with the real codes and announce it through `useAnnounce`. (US-6)
- AC-20: When the modal opened from the epic's drawer closes after a create or a cancel, the app shall return focus to the control that opened it, the Add button when it was pressed. (US-6)
- AC-21: When the modal opened from anywhere else creates its ticket, the app shall open the new ticket in the drawer as it does today. (US-6, US-7)
- AC-22: The New ticket modal shall show an Epic field after its Sprint field, a select listing "No epic" and the board's epics, the items of the drawer's Epic crumb menu. (US-7)
- AC-23: When the modal opens with no epic preset, the Epic field shall read "No epic". (US-7)
- AC-24: While the Type is Epic, the modal shall disable the Epic field, and its `parent` shall be empty. (US-7)
- AC-25: When the modal creates a ticket with an epic chosen, the new ticket's `parent` shall be that epic's code. (US-7)
- AC-26: The `POST /api/v1/tickets` route shall accept a `parent` code and create the ticket with it. (US-8)
- AC-27: If the `parent` of `POST /api/v1/tickets` is not an existing epic, then the route shall refuse the request with the error `diskette new --parent` gives: "parent X does not exist" for an unknown code and "X is a feature, and only an epic can be a parent" for another type, with the type named. (US-8)
- AC-28: If the request's `type` is `epic` and its `parent` is set, then the route shall refuse it with "an epic cannot have a parent". (US-8)
- AC-29: The create route's documentation, which is the doc comment of `createRequest` and `create` in `internal/httpserver/writes.go` and the `createTicket` JSDoc in `web/src/api/tickets.js`, shall name `parent`. (US-8)
- AC-30: While the board is read-only, the drawer shall show the Tickets section and its rows, and shall show no Add button, no menu item and no Shift+C action. (US-9)
- AC-31: If the epic has no ticket, then the section shall read "No tickets in this epic yet." under the heading, the progress line "0 of 0 tickets done, 0 of 0 points" and an empty bar. (US-2)
- AC-32: When a ticket is added to the epic, moved, re-pointed or re-parented from the CLI, an agent or another browser, the open drawer's list, count and progress shall update without a reload. (US-10)
- AC-33: While the viewport is 390 px wide, each row shall wrap with the code and title on top (the title taking as many lines as it needs) and the column and points on the line under them, the progress line shall wrap under the heading, and the page shall not scroll sideways. (US-11)
- AC-34: The drawer's group of the Keyboard shortcuts modal shall list a "New ticket in this epic" row with Shift+C as a write row, which the modal leaves out for a viewer without write access as it leaves out the other write rows. (US-6, US-9)
- AC-35: The Tickets section shall draw with the drawer from the tickets already loaded, within 50 ms and with no request of its own. (US-2)
- AC-36: The Tickets section and the collapsible section headings shall use the board's color tokens and focus rings in both themes, and shall match the approved mockup in the states default, empty, read-only, 390 px and collapsed. (US-2, US-3, US-11, US-12)
- AC-37: While the drawer shows a ticket, the heading of each of its Links, Tickets (an epic only), Documents and Comments sections shall hold one button with a chevron, the title and the count, having `aria-expanded` that reads whether the section is expanded and `aria-controls` that names the section's content, with the heading level unchanged at `h5`. (US-12)
- AC-38: When the heading's button is clicked, or Enter or Space is pressed while it has focus, the section shall collapse if it is expanded and expand if it is collapsed, with focus staying on the button. (US-12)
- AC-39: While a section is collapsed, the section shall show its heading only: the chevron turned -90 degrees, the title, the count, which keeps following the section's items, and the Add button where the section has one, with the content folded away, which for Tickets is the progress line, the bar and the rows and for Comments is the comments and the CLI hint. (US-12)
- AC-40: When Add link, Add document, the Tickets Add button, Shift+C or "New ticket in this epic" is used while its section is collapsed, the app shall expand the section first, so that the link form, the new document or the new ticket shows. (US-6, US-12)
- AC-41: When a section is collapsed or expanded, the app shall remember the choice in browser storage per project folder and per section, and apply it to the drawer of every ticket of that project, after a switch of ticket and after a reload, and a section with no remembered choice shall start expanded. (US-12)
- AC-42: If the remembered choices of a project folder cannot be read, or hold a section the drawer does not have or a value that is not a boolean, then the app shall start the affected sections expanded. (US-12)
- AC-43: When a heading of the outline (`OutlineRail.vue`) that lies inside a collapsed section is picked, the drawer shall expand the section first and then scroll to the heading. (US-12)
- AC-44: While the board is read-only, the section toggles shall work as they do for a writer, the Add buttons shall be absent, and an empty Links or Documents section shall stay left out as it is for a viewer today. (US-9, US-12)
- AC-45: While the drawer shows an epic, the drawer header shall show the type glyph, the code and the copy button and shall show no epic crumb, no sprint crumb and no separator, also when the epic's file holds a `sprint`. (US-13)
- AC-46: While the drawer shows a ticket that is not an epic, the drawer header shall keep its epic crumb and its sprint crumb. (US-13)
- AC-47: While the viewport is 1440 px or 390 px wide, the chevron shall hang in the drawer body's left padding with the title in line with the rows and the description, and the page shall not scroll sideways. (US-11, US-12)

## Design

### The Tickets section

`web/src/components/ticket/EpicTickets.vue` is new and is rendered by `ItemDetail.vue` in a `Block` between the Links and Documents blocks with `v-if` on the shown ticket's type being `epic`. It takes the epic's ticket and `writes`, calls `useEpicProgress().progressOf(ticket.code)` in a computed, so a board reload updates it, and splits `tickets` into the open ones and the done ones with `isResolved` from `useBoard`, which keeps each group in the board's order. It renders `SectionHeader` ("Tickets", the count, the Add button in `#actions`), the progress line, a `ProgressBar` with `aria-hidden`, and a `ul` labelled by the heading with one `li` per ticket. A row is one button built from `TypeGlyph`, the code, the title, `StatusDot` with the column's name as visible text, and the points. The empty state is `EmptyMessage`. Picking a row calls the route's `open` from `useTicketRoute`. Roving `tabindex`, Up, Down, Home and End follow the Epics card's list in `PlanningEpics.vue`. Errors: none of its own; it reads loaded state.

### New ticket from the epic

The Add button, the drawer's Shift+C action and the `TicketMenu.vue` item call `useNewTicketModal().open('', { parent: code })`. The shortcut is a `useShortcutTable.js` row (`key: 'C'`, `shift` by case, `action` for the epic's new ticket, `write: true`) that applies only when the drawer shows an epic. `TicketMenu.vue` gets "New ticket in this epic" with `IconPlus` first, shown when the ticket is an epic and the board may write. The composable records which control opened the modal and the epic's code, so `submit` can leave the drawer on the epic, show the toast and announce it, and the modal's close returns focus to that control. When the modal was opened any other way, `submit` opens the new ticket as it does today.

### The modal's Epic field

`blank()` in `useNewTicketModal.js` gains `parent: ''`, `menus` gains an `epic` list built from the board's epics with "No epic", and `isDisabled` returns true for `parent` while `form.type` is `epic`, or while `parent` is in `fixed`. `menus.type` disables the `epic` item while `sprint` or `parent` is fixed. Choosing the Epic type clears `parent`, as it clears `sprint` today. `submit` sends `parent` with the ticket (`createTicket` in `web/src/api/tickets.js`). The modal's template gets the field after Sprint with the same control the Sprint field uses.

### The API

`createRequest` in `internal/httpserver/writes.go` gains `Parent string` with the JSON key `parent`, and the `create` handler passes it as `domain.NewTicket.Parent`. `Create` already calls `checkParent` (`internal/domain/create.go`, `internal/domain/validate.go`), so the refusals need no new code. Tests: a Go test in `internal/httpserver` for a create with a valid parent, an unknown parent, a parent that is not an epic and an epic with a parent, extending the existing create tests there. The route's documentation names `parent`.

### Collapsible sections

`web/src/components/ticket/SectionHeader.vue` gains the props `collapsed` and `controls` and the event `toggle`, as `PlanningGroupHeader.vue` has them. Its title, the chevron (`IconChevronDown`) and the count are one unstyled `Button` with `aria-expanded` and `aria-controls`, and the `#actions` slot stays beside it, so the Add button is outside the toggle. The chevron turns -90 degrees while collapsed, as `PlanningGroupHeader.vue` turns its chevron, and hangs in the drawer body's left padding (`--drawer-body-padding-inline` in `DrawerBody.vue`) as the mockup's `.section-toggle` draws it. Each section's content is one region with the id `drawer-section-<key>`, the attribute `data-section="<key>"` and `v-show`, for the keys `links`, `tickets`, `documents` and `comments`. `web/src/composables/useDrawerCollapse.js` is new: `isCollapsed(section)`, `toggle(section)` and `expand(section)` over module-level state, saved under the `drawerCollapsed` key that joins `PREFERENCES` in `web/src/preferences.js`, per project folder, restored once the folder is known and keeping the default for any part it cannot read. Add link (`TicketLinks.vue`), Add document (`ItemDetail.vue`), the Tickets Add button (`EpicTickets.vue`), Shift+C (`useDrawerShortcuts.js`) and the menu item (`useTicketActions.js`) call `expand` first. `useOutline.js` treats a heading inside a collapsed `[data-section]` as not in view, and `go` expands that section before it scrolls. The toggles need no write access. Errors: none of its own; storage that cannot be read or written leaves the section expanded for that visit.

### The epic's header

`TicketBreadcrumbs.vue` renders the epic crumb, the sprint crumb and their separators only while `isEpic` from `useTicketBreadcrumbs` is false, so an epic's header is the glyph, the code and the copy button, and a ticket's header is unchanged. Shift+E and S on an epic already do nothing, since `open` in `useTicketBreadcrumbs.js` returns when the chip is not mounted.

### Layers

The server (`internal/httpserver`) changes by `parent` in the create request. The domain, the CLI (`diskette new --parent`) and the MCP `ticket_create` tool already accept `parent` and do not change. The web board changes by the section, the shortcut, the menu item, the modal's field, the collapsible section headings and the epic's header.

### Tests

Unit tests for the business logic only: the modal's Epic field and its disabled states in the existing `useNewTicketModal` test, the open and done ordering of the section, the remembered collapsed sections in a new `useDrawerCollapse` test, the outline's expand in the existing `useOutline` test, and the Go tests above. The heading button's state and the epic's header have small feature tests. The layout, the focus return, the gutter chevron and 390 px are checked in a real browser (VP-4, VP-6, VP-8, VP-10).

## Verification Plan

### VP-1: The section and its type rule (covers AC-1, AC-2, AC-35, AC-36)

- **Preconditions:** A board with an epic that has tickets and a ticket of each other type, in both themes.
- **Expectations:** The epic's drawer shows Tickets between Links and Documents with the count in the section heading style, drawn with the drawer, and no other type shows it. Colors and focus rings are the board's tokens and the section matches the approved mockup, collapsed states included.
- **Verified when:** The section appears for the epic only, in its place, in both themes, with no network request of its own in the browser's network log, and the mockup states match.

### VP-2: Counting, progress and rows (covers AC-3, AC-4, AC-5, AC-6, AC-7)

- **Preconditions:** An epic with open tickets, done tickets, a ticket with no points, a ticket in a hidden column and a ticket in another epic; a second epic with one ticket of one point.
- **Expectations:** The count and the progress line use the epic's own tickets, leave out the hidden ticket and count a ticket with no points as 0, with the singular forms for 1. The bar is decorative. Open rows come first and done rows after them, each in planning order, each row showing glyph, code, title, column dot and name, and points.
- **Verified when:** The numbers equal a hand count from `diskette list` for the epic, the singular text matches, and the row order and contents are as stated.

### VP-3: Opening a row and the way back (covers AC-8)

- **Preconditions:** An epic with tickets open in the drawer.
- **Expectations:** Picking a row opens that ticket in the drawer, and the ticket's Epic breadcrumb opens the epic again.
- **Verified when:** Both opens happen and the drawer's content matches the ticket.

### VP-4: Keyboard (covers AC-9, AC-10, AC-11, AC-12)

- **Preconditions:** An epic with at least three rows, a writer.
- **Expectations:** Tab reaches the heading's toggle button, then the Add button and then one row, Up, Down, Home and End move among the rows and stop at the ends, Enter and Space open the focused row, and focus goes where J and K leave it. Tab from the rows reaches the next control.
- **Verified when:** Every key does what the criteria say with no mouse.

### VP-5: Add, Shift+C and the menu item (covers AC-13, AC-14, AC-15, AC-16, AC-17, AC-34)

- **Preconditions:** A writer with an epic open in the drawer, and a ticket that is not an epic open in the drawer.
- **Expectations:** The Add button, Shift+C and the menu item each open New ticket with the Epic field showing the epic, disabled, and the Epic item of the Type menu disabled. Plain C opens the modal with no epic. The menu item is first in the menu and the Add button has its name and title. The Keyboard shortcuts modal lists the Shift+C row with the write-access mark. A ticket that is not an epic shows none of the three.
- **Verified when:** All three paths give the same modal state, plain C gives a blank epic field, and the other type shows no Add button, no menu item and no Shift+C action.

### VP-6: Create from the epic (covers AC-18, AC-19, AC-20, AC-21)

- **Preconditions:** A writer, an epic open in the drawer, and a second run from the board's lane button.
- **Expectations:** After Create from the epic by each of the three paths, the drawer stays on the epic, the new ticket is in the list, the toast reads with the real codes and is announced, and focus returns to the control that opened the modal (the Add button when it was pressed, also after Cancel). A Create from the lane button opens the new ticket in the drawer.
- **Verified when:** Each path shows the stated result, and the toast text and the announcement match.

### VP-7: The modal's Epic field and the API (covers AC-22, AC-23, AC-24, AC-25, AC-26, AC-27, AC-28, AC-29)

- **Preconditions:** A scratch board with two epics and a feature, and the server running.
- **Expectations:** The modal's Epic field lists "No epic" and the epics, reads "No epic" by default, is disabled while the Type is Epic, and creates a ticket whose `parent` is the choice. A request to `POST /api/v1/tickets` with a valid parent creates it, with an unknown code or a non-epic code is refused with the CLI's text, and with the type `epic` and a parent is refused. The route's documentation names `parent`.
- **Verified when:** The new tickets' files hold the chosen `parent`, the three refusals match `diskette new --parent` for the same inputs, and the Go tests pass.

### VP-8: Read-only, empty and 390 px (covers AC-30, AC-31, AC-33)

- **Preconditions:** A read-only board, an epic with no ticket, and a window of 390 px.
- **Expectations:** The read-only drawer shows the section and its rows with no Add button, no menu item and no Shift+C action. The empty epic shows the empty message, "0 of 0 tickets done, 0 of 0 points" and an empty bar. At 390 px each row is two lines, the progress line wraps under the heading and the page does not scroll sideways.
- **Verified when:** Each state shows as stated.

### VP-9: Live updates (covers AC-32)

- **Preconditions:** An epic open in the drawer, and the CLI on the same board.
- **Expectations:** Adding a ticket to the epic, moving one to a resolved column, changing a ticket's points and re-parenting one from the CLI each update the list, the count and the progress with no reload.
- **Verified when:** Each change shows within the live-update debounce.

### VP-10: Collapsing the sections (covers AC-37, AC-38, AC-39, AC-40, AC-41, AC-42, AC-43, AC-44, AC-47)

- **Preconditions:** A scratch board with an epic that has tickets and a comment holding three headings, a second scratch project at the same address, a writer and a read-only board, windows of 1440 px and 390 px, both themes.
- **Expectations:** Each of the four sections folds and unfolds from its heading button by click, Enter and Space, with focus staying on the button and the state and the controlled region readable from the accessibility tree. A collapsed section shows its chevron, title, live count and Add button only. Add on a collapsed section expands it, for Add link, Add document, the Tickets Add button, Shift+C and the menu item. A collapse holds after opening another ticket and after a reload, belongs to one project folder, and a stored value that cannot be read leaves the sections expanded. Picking an outline heading inside collapsed Comments expands Comments and scrolls to it. The read-only board toggles the same and shows no Add button. The chevron hangs in the left padding at both widths with no sideways scroll.
- **Verified when:** Each behavior shows as stated, the stored value under `diskette.drawer.collapsed` holds the folder's choices, and the headings and rows line up with the mockup.

### VP-11: The epic's header (covers AC-45, AC-46)

- **Preconditions:** An epic and a ticket of the epic that has a sprint, open in the drawer.
- **Expectations:** The epic's header shows the glyph, the code and the copy button with no crumb and no separator. The ticket's header shows its epic crumb, its sprint crumb and its code.
- **Verified when:** Both headers are as stated, and the feature test of `TicketBreadcrumbs` covers an epic whose file holds a `sprint`.

## Amendments

- 2026-11-17, planning: AC-29 changed from "The API's documentation of the create route shall name `parent`" to name the places. The repo has no API reference page, so the route is documented by the Go doc comments and the `createTicket` JSDoc; the criterion now says which, so it can be checked.
- 2026-11-17, planning: no criterion changes. The design's "the composable records which control opened the modal" is settled by code the plan cites: `useOverlay` records and restores the opener already, and `submit` stays on the epic when the modal's fixed `parent` equals the code the drawer shows. The modal's menu is keyed `parent` (the field's name) instead of `epic`.
- 2026-11-17, design: AC-37 to AC-44 and AC-47 added. In the mockup review the user asked that every drawer section collapse ("all subsections (Links, Documents, Tickets, Comments) should be collapsible"), then approved the chevron in the gutter and the remembering per project folder.
- 2026-11-17, design: AC-45 and AC-46 added. In the mockup review the user asked that an epic's header drop its crumbs ("for epics let's remove breadcrumb and just have the Epic as the title"), since an epic cannot be in a sprint or under an epic.
- 2026-11-17, design: AC-36 changed to name the collapsed state and the collapsible headings. The same mockup review approved the collapsed states.
- 2026-11-17, design: AC-9 changed to put the heading's toggle button ahead of the Add button in the Tab order. The collapsible heading adds the toggle as the section's first focus stop.
- 2026-11-17, implementation: AC-34 changed from "marked as needing write access" to "as a write row, which the modal leaves out for a viewer without write access". The Keyboard shortcuts modal draws no mark; a row with `write: true` in `useShortcutTable.js` is left out for a viewer (`ShortcutsModal.vue`), so the criterion now names what can be checked.
- 2026-11-17, review: AC-33 changed from "each row shall wrap to two lines, the code and title first and the column and points second" to name the title wrapping as long as it needs with the column and points on the line under it. A long title takes two or more lines, as the approved mockup draws it.
- 2026-11-17, review: AC-44 changed from "only the Add buttons shall be absent" to keep today's rule that a viewer does not see an empty Links or Documents section (`ItemDetail.vue`, the `v-if` of each section). The mockup's read-only state draws both; the user confirms or changes this at the mockup check.
