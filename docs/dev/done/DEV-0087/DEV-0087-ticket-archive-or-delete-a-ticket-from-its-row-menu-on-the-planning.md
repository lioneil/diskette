---
title: Archive or delete a ticket from its row menu on the Planning page
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 2
parent: DEV-0017
created: 2026-11-02T21:52:34+08:00
updated: 2026-11-02T23:57:23+08:00
links: {relates: [DEV-0053, DEV-0082]}
sprint: SPRINT-0002
resolved: 2026-11-02T23:57:23+08:00
rank: 97280
---

The Planning page's row menu gains Archive and Delete permanently, the same actions the ticket drawer's More actions menu has, so a writer can clear out a ticket while planning without opening it. Requested by the user on 2026-11-02, who asked why the Planning page cannot delete a ticket.

### Need / Pain / Gain

Today a ticket can be archived or deleted only from the drawer: its header's More actions menu (`web/src/components/ticket/TicketMenu.vue`, items from `web/src/composables/useTicketActions.js`) holds Archive and Delete permanently, each behind a confirm dialog. The Planning row menu (`web/src/composables/usePlanningRowMenu.js`) has Open, Move to sprint, Move to the top of its group, Move to the bottom of its group and Copy link, because DEV-0053 scoped it to moves. Planning is where stale and duplicate tickets turn up, and removing one takes opening the drawer and finding the menu there.

### Business Value

Grooming the Backlog becomes one pass on the Planning page: move, reorder, archive or delete each row from the same menu.

### User Story

As a writer grooming the Backlog, I want to archive or delete a ticket from its row's menu so I can clear out stale tickets without opening each one.

### Acceptance Criteria

1. [ ] **Given** write access and a row outside a closed sprint, **when** the user opens a row's menu (the ⋯ button, a right click, the Menu key or Shift+F10), **then** it ends with a separator, Archive and Delete permanently, the latter in the danger color.
2. [ ] Archive asks "Archive DEV-0042?" with "It moves to the archived column, hidden from the board." and, once confirmed, archives the ticket, removes its row and toasts "Archived DEV-0042".
3. [ ] Delete permanently asks "Delete DEV-0042 permanently?" with "This removes the ticket's folder with its documents and comments." and needs the code typed before Delete is enabled; once confirmed it deletes the ticket, removes its row and toasts "Deleted DEV-0042".
4. [ ] The group's ticket and point tallies update at once, and focus goes to the row below, else the row above, else the group's chevron, as a done ticket sent to the Backlog does.
5. [ ] A refused write keeps the row, returns focus to it and shows the server's reason, such as a ticket that another writer already archived or deleted.
6. [ ] **Given** no write access, or a row of a closed sprint, **then** the menu shows neither item.

### Feature checklist

#### Settings entry

N/A: no option.

#### Keyboard shortcut

None new. The items are reached through the row menu, which the Menu key and Shift+F10 open. No key deletes a ticket directly, to keep a deletion deliberate.

#### Context menu entry

The Planning row menu, after Copy link and a separator: Archive with the archive icon, then Delete permanently with the trash icon in the danger color. Their labels, icons and dialogs are the drawer's.

#### Keyboard navigation

The arrows reach both items in the menu, Enter picks, and the dialog opens with focus in it (on the typed-code field for Delete). Escape or Cancel closes the dialog and returns focus to the row. After a confirmed action focus moves as in AC 4.

#### Accessibility

The items are `menuitem`s named "Archive" and "Delete permanently". The dialogs are the drawer's, with their accessible names. The removal is announced ("Archived DEV-0042", "Deleted DEV-0042") through the toast's live region. Contrast of the danger item is the drawer's, in both themes. No motion beyond the existing dialog.

#### Components and styling

No new component: the items reuse `useTicketActions.js`'s archive and delete confirmations and `useTicketWrites.js`'s `archive` and `remove`, and the row menu's `DropMenu`. No mockup: the two items and the dialogs look as they do in the drawer.

#### Responsive layout

At 390 px the items are rows of the row menu's bottom sheet, 44 px tall like the others. No sideways scroll.

#### Read-only board

A viewer without write access gets no Archive or Delete permanently item; the server refuses the archive and delete routes with 403 as today.

#### Empty, loading and error states

While the write waits the row stays; a refused write shows a warning toast with the server's reason. A group left empty shows its existing empty state.

#### Live updates

A ticket archived or deleted by the CLI, an agent or another browser already leaves the page on the live update. Archive and delete send no file hash, as in the drawer, so another writer's edit does not refuse them; a ticket already archived or deleted elsewhere is refused as not found, and the toast gives that reason.

#### CLI, MCP and API parity

Unchanged: `diskette delete CODE` archives and `diskette delete CODE --hard` removes the folder; the MCP tools and the `/api/v1` delete route already do the same.

#### Bulk operations

Archiving or deleting several selected rows is DEV-0090, built on DEV-0088's selection. This ticket acts on one row.

#### Documentation

N/A: no help text, README or wiki page describes the row menu yet.

### Out of Scope

- Restoring an archived ticket from the Planning page.
- Archiving or deleting several rows at once.

### Additional Information

- Where: `web/src/composables/usePlanningRowMenu.js` (the items), `web/src/components/planning/PlanningRowMenu.vue`, `web/src/composables/useTicketActions.js` (the confirmations to share), `web/src/composables/useBacklogMoves.js` (focus after a row leaves).
- Related: DEV-0053 (the row menu), DEV-0082 (editing from the row), DEV-0037 (the kanban card's context menu).
