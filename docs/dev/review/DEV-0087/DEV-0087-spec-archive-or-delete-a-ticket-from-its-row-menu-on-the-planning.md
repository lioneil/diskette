# Archive or delete a ticket from its row menu on the Planning page

**Code:** DEV-0087 · **Date:** 2026-11-02 · **Ticket:** [DEV-0087-ticket-archive-or-delete-a-ticket-from-its-row-menu-on-the-planning.md](DEV-0087-ticket-archive-or-delete-a-ticket-from-its-row-menu-on-the-planning.md)

## Summary

The Planning page's row menu gains Archive and Delete permanently for a writer, with the drawer's confirm dialogs and toasts. After a ticket leaves, focus goes to the row below it, else the row above, else the group's chevron. The server, the CLI, MCP and the API are unchanged.

## Decisions

Settled at the design review on 2026-11-02:

- **One copy of the confirmations.** The archive and delete confirm dialogs move out of `useTicketActions.js` into a new composable, `useTicketRemoval`, which asks with the drawer's wording, runs the write and resolves whether the ticket is gone. The drawer closes itself on true; the Planning row moves focus. Chosen over copying the wording into the row menu (two copies of the same strings) and over calling `useTicketActions` from the row menu (it needs the drawer's menu parts and closes the drawer).
- **Closed sprints.** A row of a closed sprint keeps Open and Copy link only, as it does for the moves, so a finished sprint's record stays as it closed.
- **No hash on archive or delete.** The archive and delete routes take no expected hash today, in the drawer too, so another writer's edit does not refuse them. This stays. A ticket already archived or deleted elsewhere is refused as not found, and the existing warning toast gives the server's reason.
- **No mockup.** The two items and both dialogs look as they do in the drawer.
- **Estimate.** 2 points.

## Design

### `useTicketRemoval`

A new file `web/src/composables/useTicketRemoval.js` exports `useTicketRemoval(writes)`, where `writes` is a ticket write store from `useTicketWrites` (its `archive(code)` and `remove(code)` resolve true on success and toast "Archived X" or "Deleted X", or toast the server's reason and resolve false). It returns:

- `confirmArchive(code)`: asks "Archive DEV-0042?" with "It moves to the archived column, hidden from the board." and the action "Archive"; on confirm runs `writes.archive(code)`. Resolves true only when the ticket was archived.
- `confirmDelete(code)`: asks "Delete DEV-0042 permanently?" with "This removes the ticket's folder with its documents and comments.", the action "Delete" and the code to type; on confirm runs `writes.remove(code)`. Resolves true only when the ticket was deleted.

A cancel resolves false and writes nothing. `useTicketActions` uses it and closes the drawer on true, so the drawer behaves exactly as today.

### Row menu

`usePlanningRowMenu.items(code)`, for a writer and a row outside a closed sprint, ends after Copy link with a separator, `{ key: 'archive', label: 'Archive', icon: IconArchive }` and `{ key: 'delete', label: 'Delete permanently', icon: IconTrash2, danger: true }`. A reader and a row of a closed sprint get the list as today. `pick('archive')` and `pick('delete')` run on the next tick like the other items, so the menu has closed and returned focus to its opener before the dialog opens.

### Focus after the ticket leaves

`useBacklogMoves` gains `removeRow(code, write)`. Before the write it works out where focus goes with the existing `selectorAfterLeaving(code, groupOf(code))`: the row below in its group, else the row above, else the group's chevron. It awaits `write()`, which resolves a boolean. On true it focuses that target once the page has redrawn; the ticket has already left `tickets`, so the group's ticket and point tallies are current. On false it focuses the row. The row menu calls `removeRow(code, () => confirmArchive(code))` and `removeRow(code, () => confirmDelete(code))`. A cancelled dialog resolves false, so focus returns to the row.

### Error handling

A refused write is reported by `useTicketWrites` with a warning toast with the server's reason, as in the drawer, and the row stays. A viewer without write access never gets the items; the server refuses the routes with 403 as today.

## Testing

- **Vitest** (`web/tests/`, happy-dom): `useTicketRemoval` asks with the exact wording, writes on confirm, writes nothing on cancel and resolves the write's result; `usePlanningRowMenu` lists the two items last for a writer, and neither for a reader or a closed-sprint row; picking them runs the removal; `removeRow` focuses the row below, the row above, or the chevron on success, and the row on a refusal or a cancel. The existing `useTicketActions` tests pass unchanged.
- **Browser**: a headless run against a scratch project at 1440 and 390 px through the menu, both dialogs, a cancel, a refusal and a read-only board.

## Verification Plan

### VP-1: The items and who gets them (covers AC 1, 6)

- **Preconditions:** a scratch project served by the rebuilt binary, with an active sprint, a closed sprint and Backlog rows; a writer at 127.0.0.1 and a reader through the LAN address.
- **Expectations:** a writer's menu on a Backlog or open-sprint row ends with a separator, Archive and Delete permanently in the danger color; a closed-sprint row and every reader row show neither.
- **Verified when:** the menu's items read in that order for the writer, Delete permanently has the danger class, and the other two cases list no Archive or Delete item, at 1440 and at 390 px (bottom sheet).

### VP-2: Archive and delete from the row (covers AC 2, 3, 4)

- **Preconditions:** as VP-1, as the writer.
- **Expectations:** Archive asks the drawer's question and, once confirmed, the row leaves, the toast reads "Archived DEV-…", the group's tallies drop by the ticket and its points, and focus goes to the next row (or the row above, or the chevron for the last row). Delete permanently needs the code typed before Delete enables, then behaves the same with "Deleted DEV-…" and the folder gone.
- **Verified when:** each of the three focus cases is observed, the tallies change by the ticket's points, `git status` in the scratch project shows the archived ticket's move and the deleted ticket's removal.

### VP-3: Cancel and refusal (covers AC 5)

- **Preconditions:** as VP-1, as the writer; one ticket archived through the CLI after the page loaded and before the live update reaches it, or the server stopped.
- **Expectations:** Cancel or Escape writes nothing and focus returns to the row; a refused write keeps the row, focuses it and toasts the server's reason.
- **Verified when:** the file is unchanged after a cancel, and the refusal's warning toast text is the server's message.
