---
title: Show an epic's tickets and progress in its ticket drawer
type: feature
priority: Medium
assignee: lioneil
reporter: lioneil
labels: [web, v1]
points: 13
created: 2026-11-03T21:54:06+08:00
updated: 2026-11-18T17:27:17+08:00
links: {blocks: [DEV-0147], relates: [DEV-0054]}
rank: 18552
sprint: SPRINT-0005
resolved: 2026-11-17T13:27:13+08:00
---

When the ticket drawer shows an epic, a Tickets section lists the epic's tickets with its progress, and an Add button creates a new ticket already parented to the epic.

### Need / Pain / Gain

A child ticket names its epic in its `parent` field, and the drawer's Epic breadcrumb opens it (`TicketBreadcrumbs.vue`), but nothing leads the other way: an epic's drawer shows its description, links, documents and comments (`ItemDetail.vue`) and none of its tickets. Adding a ticket to an epic from the board takes two steps, since the New ticket modal has no Epic field (`useNewTicketModal.js`) and `POST /api/v1/tickets` takes no `parent` (`createRequest` in `internal/httpserver/writes.go`), so the parent is set afterwards in the drawer. DEV-0094, with its 19 children, is the case that prompted this.

### Business Value

Opening an epic answers what is in it and how far along it is, in the place a user already looks, and tickets are added to it in one step.

### User Story

As someone working through an epic, I want its drawer to list its tickets and their progress and to add a ticket to it, so that I can see and grow the epic without leaving it.

### Acceptance Criteria

1. [ ] **Given** the drawer shows a ticket of type epic, **then** a Tickets section appears after Links and before Documents; for any other type it is absent.
2. [ ] The section's heading reads "Tickets" with the count, and under it "4 of 7 tickets done, 13 of 29 points" with a bar ("ticket" and "point" in the singular for 1). A ticket of the epic is one whose `parent` is the epic's code; done means its column is in `workflow.resolved`; tickets in the hidden columns (`archived`) are left out, and the epic is not counted in its own progress. The counting is `useEpicProgress.js`'s `progressOf`, the one the Epics card and DEV-0054's Epics page use, read from the board's loaded tickets with no request of its own.
3. [ ] Each ticket is a row with its type glyph, code, title, column dot and name, and points, the open ones first in planning order and the done ones after them in the same list. Picking a row opens that ticket in the drawer, and its Epic breadcrumb leads back.
4. [ ] **Given** the board may write, the heading has an Add button, Shift+C opens the same on an epic's drawer, and the drawer's more actions menu lists "New ticket in this epic" first; each opens the New ticket modal with its Epic field fixed to the epic and the Epic item of the Type menu disabled. Creating the ticket keeps the drawer on the epic, adds the ticket to the list, shows the toast "DEV-0101 added to DEV-0094" and returns focus to the control that opened the modal. From anywhere else, Create opens the new ticket in the drawer as it does today.
5. [ ] The New ticket modal gains an Epic field listing "No epic" and the board's epics, default "No epic", disabled while the Type is Epic as the Sprint field is.
6. [ ] `POST /api/v1/tickets` accepts `parent`, as `diskette new --parent` and the MCP `ticket_create` tool already do, and refuses a code that is not an epic, and an epic with a parent, with the same errors they give.
7. [ ] **When** a ticket's parent, column or points change, or a ticket is added to the epic, from the CLI, an agent or another browser, **then** the open drawer's list and progress update without a reload.
8. [ ] A viewer without write access sees the section and its rows with no Add button, no Shift+C and no menu item. An epic with no ticket reads "No tickets in this epic yet." with "0 of 0 tickets done, 0 of 0 points" and an empty bar. At 390 px each row wraps to two lines with no sideways scroll.
9. [ ] Every drawer section collapses: the heading of Links, Tickets, Documents and Comments holds one button with a chevron, the title and the count, with `aria-expanded` and `aria-controls`, and a click, Enter or Space toggles it with focus staying on it. A collapsed section shows its heading only (chevron, title, live count and Add button), so Tickets folds its progress line, bar and rows and Comments folds its CLI hint. Add link, Add document, the Tickets Add button, Shift+C and "New ticket in this epic" expand a collapsed section first. Sections start expanded, a collapse is remembered in browser storage per project folder and per section for every ticket's drawer, and a stored value that cannot be read leaves the section expanded. Picking an outline heading inside a collapsed section expands it first. A viewer without write access toggles the same, and the chevron hangs in the drawer body's left padding at 1440 px and 390 px with no sideways scroll.
10. [ ] An epic's drawer header shows its glyph, code and copy button with no epic crumb and no sprint crumb, since the server refuses an epic in a sprint and an epic with a parent; a ticket's header keeps its crumbs.


### Feature checklist

#### Settings entry

N/A: no Settings modal entry. The collapsed sections are remembered in browser storage under the `drawerCollapsed` key of `PREFERENCES` (`web/src/preferences.js`), per project folder and per section, with every section expanded by default, as the Planning page's collapsed groups are remembered (`usePlanningCollapse.js`).

#### Keyboard shortcut

`Shift+C` with the drawer open on an epic opens New ticket with the Epic field fixed to that epic; plain `C` keeps opening New ticket with no epic. The collapsing has no shortcut. Checked against `web/src/composables/useShortcutTable.js`, where the drawer's keys are `E`, `M`, `A`, `P`, `L`, `Y`, `Shift+Y`, `.`, `J`, `K`, `R` and `1` to `9`, and no browser reserves `Shift+C` without a modifier. The drawer group of the Keyboard shortcuts modal gains the row "New ticket in this epic", listed as a write row, which a viewer without write access does not see.

#### Context menu entry

The drawer's more actions menu (`TicketMenu.vue`, opened with `.`) gains "New ticket in this epic" with `IconPlus`, first in the menu, on an epic only and with write access. Its keyboard path is the menu's own: `.` opens it, the arrows reach the item, Enter runs it.

#### Keyboard navigation

The Tickets section is in the drawer's Tab order after Links: the heading's toggle button, the Add button, then the rows as one Tab stop (roving `tabindex`) where Up and Down move, Home and End go to the first and last, and Enter or Space opens the ticket. After a row opens a ticket, focus goes where `J` and `K` leave it. After a ticket is created from the epic, by the Add button, Shift+C or the menu, the modal closes, the drawer stays on the epic and focus returns to the control that opened the modal, the Add button when it was pressed. In the modal the Epic field is skipped by Tab while it is fixed. Each section's heading is one button in the Tab order, ahead of the section's Add button: Enter and Space toggle it, and focus stays on it. Add link, Add document, the Tickets Add button, Shift+C and the menu item expand a collapsed section first, and the focus rules above hold after the expand. Picking an outline heading inside a collapsed section expands the section, then scrolls to the heading.

#### Accessibility

The heading is an `h5` like the other sections, and the list is a `ul` labelled by it. The bar is decorative (`aria-hidden`) beside the numbers in text, and each row's column shows its name beside the dot. Creating a ticket from the epic announces "DEV-0101 added to DEV-0094" through `useAnnounce`. The Add button is named "Add a ticket to DEV-0094". Focus rings and contrast use the board's tokens in both themes, and the fixed Epic field keeps its text at full contrast. Each section heading's button carries `aria-expanded` and `aria-controls` naming the section's content region, the heading stays an `h5`, the chevron is decorative, and the turn of the chevron uses the board's `--dur` transition token, as `PlanningGroupHeader.vue`'s does.

#### Components and styling

Reuses the drawer's section pattern (`SectionHeader` with an Add `Button` in its `#actions`, `EmptyMessage`), `TypeGlyph`, `StatusDot`, `ProgressBar` as the Epics card shows it, `IconPlus`, and the epic items of the drawer's Epic crumb menu (`useTicketBreadcrumbs.js`) for the modal's Epic field. New: an `EpicTickets` component in `components/ticket/`, the `useDrawerCollapse` composable, and the collapsible `SectionHeader` (a button with `IconChevronDown`, as `PlanningGroupHeader.vue` draws its chevron). The epic's header (`TicketBreadcrumbs.vue`) leaves out its two crumbs. Built to the Coding Style Guide in `docs/wiki/coding/vue/`. The mockup of the section, the modal's Epic field, the collapsible headings and the epic's header is approved before the UI is built (`progress/mockup/index.html`).

#### Responsive layout

At 1440 px the rows are one line each in the drawer's width. At 390 px the drawer is full width, each row wraps to two lines with the code and title on the first and the column and points on the second, and the progress numbers wrap under the heading. The collapsible headings' chevron hangs in the drawer body's left padding at both widths (`--drawer-body-padding-inline` in `DrawerBody.vue`) with the titles in line with the rows and the description. No sideways scroll at either width.

#### Read-only board

A viewer without write access (`can_write` false) sees the section and its rows, with no Add button, no `Shift+C` and no menu item, and toggles every section's heading as a writer does. The server refuses `POST /api/v1/tickets` for a reader as it does today.

#### Empty, loading and error states

- Loading: the drawer's existing skeleton covers the section; the section reads the board's loaded tickets and has no loading state of its own.
- No tickets: "No tickets in this epic yet." under the heading, with the progress line "0 of 0 tickets done, 0 of 0 points" and an empty bar.
- Create failure: the New ticket modal's existing error handling, and the error toast it shows today.
- Created from the epic: the toast "DEV-0101 added to DEV-0094".

#### Live updates

The rows and progress derive from the board's tickets (`useBoard`), which `useLiveUpdates` reloads on every event, so a ticket added, moved, re-pointed or re-parented elsewhere appears within the debounce. The section writes nothing, so there is no conflicting save. A collapsed section's count keeps following its items, so a link, ticket, document or comment added elsewhere changes the count at once. The collapsed state is the viewer's own in this browser, so a change from the CLI, an agent or another browser never expands or collapses a section.

#### CLI, MCP and API parity

Creating with a parent exists in `diskette new --parent` and MCP `ticket_create`; this ticket adds `parent` to `POST /api/v1/tickets` (`createRequest` in `internal/httpserver/writes.go`), whose refusals come from `checkParent` in `internal/domain/validate.go`. Listing an epic's tickets is `diskette list parent=DEV-0094`, which DEV-0054 adds to the query language for the CLI, `ticket_search` and `GET /api/v1/tickets?q=`.

#### Bulk operations

N/A: the section lists children, and moving or re-parenting several tickets at once belongs to the Planning page's selection (DEV-0088 to DEV-0090).

#### Documentation

The Keyboard shortcuts modal lists `Shift+C`. The API's create route documents `parent`. No README or wiki page changes.

### Out of Scope

- Removing a child from the epic or re-parenting it from this section; the ticket's Epic breadcrumb menu does that.
- Reordering children within the epic.
- Showing an epic's children on its board card.

### Additional Information

- Related: DEV-0054 (Epics page and the shared child counting), DEV-0094 (the epic that prompted this).
- Decided 2026-11-17: done tickets are shown in the same list after the open ones, with no Done fold.
