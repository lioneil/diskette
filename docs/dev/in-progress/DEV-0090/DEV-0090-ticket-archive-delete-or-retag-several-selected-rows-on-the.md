---
title: Archive, delete or retag several selected rows on the Planning page
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 3
parent: DEV-0017
created: 2026-11-02T22:09:01+08:00
updated: 2026-12-10T15:53:13+08:00
links: {relates: [DEV-0087, DEV-0082]}
rank: 20799
sprint: SPRINT-0008
---

A writer archives, deletes, or sets the priority or assignee of every selected row on the Planning page at once. Follows DEV-0088, which adds the selection, and DEV-0087, which adds Archive and Delete permanently for one row.

### Need / Pain / Gain

Grooming the Backlog turns up runs of stale tickets and tickets that all need the same priority or assignee. With DEV-0087 each one is archived from its own menu and confirmed in its own dialog, and a priority or assignee is still set in each ticket's drawer.

### Business Value

A grooming pass ends in a few actions: select the stale tickets and archive them, select the urgent ones and raise their priority, select a person's share and assign it.

### User Story

As a writer grooming the Backlog, I want to archive, delete or retag several selected tickets in one action so I can tidy the Backlog quickly.

### Acceptance Criteria

1. [ ] **Given** selected rows, **then** the selection bar adds Priority, Assignee and a More actions menu with Archive and Delete permanently, the latter in the danger color; the row menu of a selected row adds the same items.
2. [ ] Priority and Assignee open the drawer's pickers; a pick sets every selected ticket and toasts "Set priority High on 3 tickets" or "Assigned 3 tickets to lioneil".
3. [ ] Archive asks "Archive 3 tickets?", listing their codes, and once confirmed archives them, removes their rows, clears the selection and toasts "Archived 3 tickets".
4. [ ] Delete permanently asks "Delete 3 tickets permanently?", listing their codes, and needs the count typed before Delete is enabled; once confirmed it deletes them, removes their rows, clears the selection and toasts "Deleted 3 tickets".
5. [ ] A partly refused batch applies the rest, keeps the refused tickets selected and toasts "Archived 2 of 3 tickets. DEV-0042 changed elsewhere."
6. [ ] Group tallies update at once, and after a removal focus goes to the row below the last removed row, else the row above the first, else the group's chevron.
7. [ ] **Given** no write access, **then** none of these items show.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

None new on the page. With a selection, the drawer's letters do not apply; the actions are reached from the selection bar and the row menu. No key archives or deletes directly, to keep removals deliberate.

#### Context menu entry

The row menu of a selected row, after the moves and a separator: Priority and Assignee as submenus with the drawer's choices, then another separator, Archive with the archive icon and Delete permanently with the trash icon in the danger color.

#### Keyboard navigation

The selection bar's toolbar gains the new buttons in the order of AC 1, reached with Left and Right. Each picker and dialog takes focus when it opens; Escape or Cancel returns focus to the button that opened it. After a removal focus moves as in AC 6.

#### Accessibility

The items are `menuitem`s named as labeled. The dialogs reuse the drawer's confirm dialogs, named "Archive 3 tickets?" and "Delete 3 tickets permanently?". Results are announced through the toast's live region. Contrast of the danger item is the drawer's, in both themes.

#### Components and styling

No new component: the bar is DEV-0088's `PlanningSelectionBar.vue`, the pickers are the drawer's priority and assignee `DropMenu`s, and the dialogs are `useTicketActions.js`'s confirmations given a list of codes. A mockup of the bar with its new buttons and of the two dialogs for several tickets is approved before the UI is built.

#### Responsive layout

At 390 px the bar keeps Move to sprint and Priority and folds the rest into its More actions menu, which opens as a bottom sheet. No sideways scroll.

#### Read-only board

A viewer sees no selection and no items; the server refuses the writes with 403 as today.

#### Empty, loading and error states

While the writes wait the bar's buttons are disabled and read "Archiving 3 tickets" or "Updating 3 tickets". A partly refused batch reports as in AC 5. A group emptied by a removal shows its existing empty state.

#### Live updates

A selected ticket that another writer changes before the action is refused with the conflict and stays selected, as in AC 5. A live reload waits until the batch is answered.

#### CLI, MCP and API parity

`diskette delete` and `diskette edit` take one code today. The design decides whether they take several codes (`diskette delete CODE... [--hard]`, `diskette edit CODE... --priority High`) with matching MCP tools, following what DEV-0088 settles for the API.

#### Bulk operations

This ticket is the bulk form of archive, delete, priority and assignee.

#### Documentation

`--help` text for any command that gains several codes.

### Out of Scope

- Setting labels, points, type or parent on several tickets.
- Restoring several archived tickets.
- These actions on the board's lanes and on the Tickets page (DEV-0086).

### Additional Information

- Where: `web/src/components/planning/PlanningSelectionBar.vue` (from DEV-0088), `web/src/composables/usePlanningRowMenu.js`, `web/src/composables/useTicketActions.js` (confirmations for several codes), `web/src/composables/useTicketWrites.js`.
- Related: DEV-0087 (one row's archive and delete), DEV-0088 (selection), DEV-0082 (editing from the row).
