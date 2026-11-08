---
title: Show an epic's tickets and progress in its ticket drawer
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web]
points: 5
created: 2026-11-03T21:54:06+08:00
updated: 2026-11-08T23:52:12+08:00
links: {blocks: [DEV-0147], relates: [DEV-0054]}
rank: 18863
sprint: SPRINT-0004
---

When the ticket drawer shows an epic, a Tickets section lists the epic's child tickets with its progress, and an Add button creates a new ticket already parented to the epic.

### Need / Pain / Gain

A child ticket names its epic in its `parent` field, and the drawer's Parent field opens the parent (`useTicketFields.js`), but nothing leads the other way: an epic's drawer shows its description, links, documents and comments (`ItemDetail.vue`) and none of its tickets. Adding a ticket to an epic from the board takes two steps, since the New ticket modal has no parent field (`useNewTicket.js`) and `POST /api/v1/tickets` takes no `parent` (`createRequest` in `internal/httpserver/writes.go`), so the parent is set afterwards in the drawer. DEV-0094, with its 19 children, is the case that prompted this.

### Business Value

Opening an epic answers what is in it and how far along it is, in the place a user already looks, and children are added from the epic in one step.

### User Story

As someone working through an epic, I want its drawer to list its tickets and their progress and to add a ticket to it, so that I can see and grow the epic without leaving it.

### Acceptance Criteria

1. [ ] **Given** the drawer shows a ticket of type epic, **then** a Tickets section appears after Links and before Documents; for any other type it is absent.
2. [ ] The section's heading reads "Tickets" with the count, and under it "4 of 7 tickets done, 13 of 29 points" with a bar. A child is a ticket whose `parent` is the epic's code; done means its column is in `workflow.resolved`; children in the hidden columns (`archived`) are left out, and the epic is not counted in its own progress. The counting is the one DEV-0054's Epics page uses, from one shared composable.
3. [ ] Each child is a row with its type glyph, code, title, column dot and name, and points, open children first in board order and done children after them. Picking a row opens that child in the drawer, and its Parent field leads back.
4. [ ] **Given** the board may write, the heading has an Add button that opens the New ticket modal with a Parent field preset to the epic; creating the ticket makes it a child of the epic, and it appears in the list.
5. [ ] The New ticket modal gains a Parent field listing the board's epics and "No epic", default "No epic" when opened anywhere else.
6. [ ] `POST /api/v1/tickets` accepts `parent`, as `diskette new --parent` and the MCP `ticket_create` tool already do, and refuses a code that is not an epic with the same error they give.
7. [ ] **When** a child's parent, column or points change from the CLI, an agent or another browser, **then** the open drawer's list and progress update without a reload.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

`Shift+C` with the drawer open on an epic opens New ticket with the parent preset; plain `C` keeps opening New ticket with no parent. Checked against `web/src/composables/useShortcutTable.js`, where the drawer's keys are `E`, `M`, `A`, `P`, `L`, `Y`, `Shift+Y`, `.`, `J`, `K`, `R` and `1` to `9`, and no browser reserves `Shift+C` without a modifier. The drawer group of the Keyboard shortcuts modal gains the row, shown only for write access.

#### Context menu entry

The drawer's more actions menu (`TicketMenu.vue`, opened with `.`) gains "New ticket in this epic" with `IconPlus`, first in the menu, on an epic only and with write access. Its keyboard path is the menu's own: `.` opens it, the arrows reach the item, Enter runs it.

#### Keyboard navigation

The Tickets section is in the drawer's Tab order after Links: the Add button, then the rows as one Tab stop (roving `tabindex`) where Up and Down move, Home and End go to the first and last, and Enter opens the child. After the child opens, focus goes to its title, as `J` and `K` leave it. After a ticket is created from Add, the modal closes and focus returns to the Add button.

#### Accessibility

The heading is an `h5` like the other sections, and the list is a `ul` labelled by it. The bar is decorative (`aria-hidden`) beside the numbers in text, and each row's column shows its name beside the dot. Creating a child announces "DEV-0101 added to DEV-0094" through `useAnnounce`. Focus rings and contrast use the board's tokens in both themes.

#### Components and styling

Reuses the drawer's section pattern (`kd-sec`, `h5` with the count and `section-add` button, `SectionEmpty`), `TypeGlyph`, `Button`, `IconPlus`, the bar styles of `SprintDetails.vue`, and the Parent field's menu items from `useFieldMenus`. New: an `EpicTickets` component in `components/ticket/` and the shared child composable with DEV-0054 (whichever ships first builds it). Built to the Coding Style Guide in `docs/wiki/coding/vue/`. The mockup of the section and the modal's Parent field is approved before the UI is built.

#### Responsive layout

At 1440 px the rows are one line each in the drawer's width. At 390 px the drawer is full width, each row wraps to two lines with the code and title on the first and the column and points on the second, and the progress numbers wrap under the heading. No sideways scroll at either width.

#### Read-only board

A viewer without write access (`can_write` false) sees the section and its rows, with no Add button, no `Shift+C` and no menu item. The server refuses `POST /api/v1/tickets` for a reader as it does today.

#### Empty, loading and error states

- Loading: the drawer's existing skeleton covers the section.
- No children: "No tickets in this epic yet." under the heading, with progress "0 tickets".
- Create failure: the New ticket modal's existing error handling, and the error toast it shows today.
- Created: the toast "DEV-0101 added to DEV-0094".

#### Live updates

The rows and progress derive from the board's tickets (`useBoard`), which `useLiveUpdates` reloads on every event, so a child added, moved or re-parented elsewhere appears within the debounce. The section writes nothing, so there is no conflicting save.

#### CLI, MCP and API parity

Creating with a parent exists in `diskette new --parent` and MCP `ticket_create`; this ticket adds `parent` to `POST /api/v1/tickets`. Listing an epic's children is `diskette list parent=DEV-0094`, which DEV-0054 adds to the query language for the CLI, `ticket_search` and `GET /api/v1/tickets?q=`.

#### Bulk operations

N/A: the section lists children, and moving or re-parenting several tickets at once belongs to the Planning page's selection (DEV-0088 to DEV-0090).

#### Documentation

The Keyboard shortcuts modal lists `Shift+C`. The API's create route documents `parent`. No README or wiki page changes.

### Out of Scope

- Removing a child from the epic or re-parenting it from this section; the child's Parent field does that.
- Reordering children within the epic.
- Showing an epic's children on its board card.

### Additional Information

- Related: DEV-0054 (Epics page and the shared child counting), DEV-0094 (the epic that prompted this).
- Open question: should done children be collapsed under a "Done" toggle when there are many? Proposed: shown in full under the open ones, since a drawer list is short enough to scroll.
