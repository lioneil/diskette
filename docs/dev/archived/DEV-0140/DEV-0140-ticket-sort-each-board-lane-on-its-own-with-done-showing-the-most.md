---
title: Sort each board lane on its own, with Done showing the most recently done first
type: feature
priority: Medium
reporter: lioneil
labels: [web]
points: 3
created: 2026-11-07T21:38:09+08:00
updated: 2026-12-22T11:28:25+08:00
rank: 142336
links: {duplicates: [DEV-0182]}
resolved: 2026-12-22T11:28:25+08:00
---

Give each board lane its own sort, chosen from the lane's header, while the tickets keep the one `rank:` order the files hold. The Done lane sorts by most recently done by default, so the newest finished work is at the top. Requested by the user on 2026-11-07.

### Need / Pain / Gain

The board has one sort for every lane: the toolbar's Sort menu (`SortControl.vue`, choices in `SORTS` in `web/src/composables/useBoardSort.js`), applied by `sortTickets` in `web/src/composables/useBoardView.js`. A user who wants To Do in Manual order and In Progress by Priority cannot have both. The Done lane follows the same choice, and in Manual order it lists done tickets by rank, so a ticket finished a minute ago can sit under weeks-old ones. Each ticket already records when it was done (`resolved` in its frontmatter, set by `internal/domain/move.go` when a ticket enters a resolved column), so the board can order Done by it without touching any file.

### Business Value

Each lane reads the way its work is used: the queue in planned order, the work in progress by urgency, and Done as a log of what was just finished, which is what standups and sprint reviews read first.

### User Story

As a team member reading the board, I want to sort each lane on its own, with Done showing the most recently finished tickets first, so that every lane answers its own question without changing the order everyone shares.

### Acceptance Criteria

- Every visible lane's header has a sort control that offers Manual order, Priority, Code and Recently updated; a resolved lane (today Done) also offers Recently done.
- A lane's choice sorts only that lane; the other lanes keep theirs.
- The Done lane, and any visible column listed under `workflow.resolved`, defaults to Recently done: newest `resolved` time first, ties broken by rank, and tickets with no `resolved` time last, in rank order.
- Every other lane defaults to Manual order.
- No sort writes a file: `rank:` stays one order across the project, `diskette list` prints the same order before and after any lane sort, and switching a lane back to Manual order shows the rank order again.
- Dragging a card within a lane, or moving it with the card move keys, reorders it only while that lane is in Manual order; in any other sort the existing "Switch to Manual order to reorder" toast and announcement name that lane's control. Dropping a card on a lane sorted otherwise places it at the end of that lane's rank, as a drop does today, and the card shows where the lane's sort puts it.
- A ticket moved to Done appears at the top of a Done lane in Recently done, since its `resolved` time is now.
- Each lane's choice is kept in this browser per project folder, like the collapsed lanes, and a lane whose column is removed and added again starts at its default.
- The Done window (recent work only, "Show all done") applies as now, and the lane's sort orders whatever the window shows.
- Filtering the board keeps each lane's sort.

### Feature checklist

#### Settings entry

N/A. The sort is chosen on each lane, and the choices are stored in browser storage per project folder, beside the collapsed lanes in `PREFERENCES.lanes` or under a new `PREFERENCES` key; the Settings modal has no sort setting.

#### Keyboard shortcut

N/A. The lane's sort control is reached with Tab like the lane's other header buttons; a key per lane would need a lane to be selected first, which the board does not have.

#### Context menu entry

When the lane context menu from DEV-0092 exists, it carries a "Sort by" submenu with the same choices, the current one checked, reached with the Menu key or Shift+F10 on the lane header. Whichever of the two tickets is merged second adds the submenu.

#### Keyboard navigation

The sort control sits in the lane header after the count and before the collapse button in Tab order. Enter or Space opens the menu; the arrow keys move between choices and change the value without opening the menu, as the toolbar Sort does today (`DropMenu`'s `@step`); Enter picks; Escape closes and returns focus to the control. A collapsed lane hides the control.

#### Accessibility

The control's accessible name reads "Sort <lane title>: <choice>", for example "Sort Done: Recently done". The menu items are `menuitemradio` with the current one checked. A change of sort is announced through the existing live region ("Done sorted by Recently done"). Focus visibility, contrast in both themes and reduced motion follow the toolbar Sort control it reuses.

#### Components and styling

The lane header reuses `DropMenu` and `Button` (icon, `x-small`, like `kanban-column-toggle`) with `IconArrowUpDown`. The toolbar's `SortControl.vue` and `useBoardSort.js` either move to the lane or are removed (see Open questions). The mockup of a lane header with the control, the open menu, and the Done lane in Recently done, at 1440 px and 390 px in both themes, is approved by the user before the UI is built.

#### Responsive layout

At 1440 px the control fits in the lane header beside the count and the collapse button without truncating the lane title. At 390 px the menu opens as a bottom sheet, as popovers do on a phone, and the page has no sideways scroll.

#### Read-only board

A viewer with `can_write` false can sort lanes, since sorting is a view kept in their own browser; dragging and the card move keys stay off for them as today. Nothing reaches the server.

#### Empty, loading and error states

An empty lane shows its existing empty text whatever its sort. Browser storage that throws or holds an unknown choice leaves each lane at its default. No toast for a sort change; the live region announces it.

#### Live updates

A ticket changed from the CLI, an agent or another browser takes its place under each lane's sort on the next update: a ticket another user moves to Done appears at the top of a Done lane in Recently done. Sorting writes nothing, so it cannot conflict with a save.

#### CLI, MCP and API parity

Browser only: a lane's sort is a per-browser view of the one rank order, which the CLI, MCP and `/api/v1` keep serving unchanged. `diskette list` prints rank order.

#### Bulk operations

N/A. Sorting orders a lane; it acts on no ticket.

#### Documentation

The README's board section and the wiki page on the board, if one exists, describe the lane sort, the Done default, and that Manual order is the only sort a drag reorders.

### Out of Scope

- A `--sort` flag on `diskette list`, or a sort argument on the MCP list tool and `GET /api/v1/tickets`.
- Sorting the Planning page's groups.
- Reverse direction (oldest first) for any sort.
- A rank per lane or any change to how `rank:` is stored.

### Open questions

- What happens to the toolbar's Sort menu. Proposed: remove it, since every lane has its own, and on the first load after the change a saved toolbar sort (`sort.field` in `PREFERENCES.boardView`) seeds every lane except resolved ones, which take Recently done. Alternative: keep it as "Sort all lanes", which sets every lane at once.
- Whether a resolved lane's default should follow the Done window setting. Proposed: no, Recently done in both window settings.

### Additional Information

The grouping is `groupByColumn` and the sort `sortTickets` in `web/src/composables/useBoardView.js`, which sorts the whole list once before grouping; a per-lane sort moves the sort into the grouping. The drag rule is `drop` in `web/src/composables/useLaneSortable.js` and the key rule in `web/src/composables/useCardMoveKeys.js`, both reading the one `sort.field` today. The `resolved` time reaches the board on each ticket, as the Done window (`useDoneWindow.js`, `isRecent`) already reads it.
