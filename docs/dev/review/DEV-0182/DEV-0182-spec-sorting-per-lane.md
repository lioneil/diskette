# Sorting per lane

**Code:** DEV-0182 · **Date:** 2026-12-22 · **Mockup:** [mockup/index.html](mockup/index.html), approved with choice (a)

Each lane of the board can have its own sort, picked from the lane's menu, while the other lanes follow the board's sort. Done starts at a new Recently done sort, so the newest finished ticket is at the top. A lane's sort is a view kept in the browser: it changes no ticket file. The server, the API, the CLI and MCP are unchanged.

## Decisions

Settled at the design review on 2026-12-22:

- **The choice is in the lane menu.** Sort by is a submenu of the menu DEV-0092 adds. Rejected: a permanent sort button on every lane, which adds a second button to heads that mostly follow the board.
- **An icon marks a lane with its own sort.** The icon button in the head is named by its tooltip, such as "Sorted by Priority". The ticket asked for the sort's name beside the icon, but "Recently updated" does not fit in a 272 px lane beside the title, the count and two buttons. Rejected: a line under the head, which moves that lane's cards down.
- **Resolved lanes default to Recently done.** This comes from DEV-0140, an older ticket for the same feature. The icon shows for the default too, since the lane differs from the board.
- **Kept per project folder.** The ticket put lane sorts in `PREFERENCES.boardView`, which every project in the browser shares, so two projects with a "Done" lane would share its sort. They are saved by folder under their own key, as collapsed lanes are.
- **A refused reorder stays refused.** DEV-0205 will let a drag switch a sorted lane to the rank order. Until then a lane that is not in the rank order refuses a reorder, as the board does today.

## User Stories

**US-1. As someone working the board**, _I want to pick a sort for one lane from its menu_, **so that** _it shows its cards in the order its stage needs_. Where: this ticket.

**US-2. As someone reading the board**, _I want Done to show the most recently finished tickets first_, **so that** _I see what was just completed_. Where: this ticket.

**US-3. As someone reading the board**, _I want to see which lanes have their own sort_, **so that** _I am not misled about their order_. Where: this ticket.

**US-4. As someone working the board**, _I want to return a lane to the board's sort_, **so that** _I can undo my choice_. Where: this ticket.

**US-5. As a returning user**, _I want each project to remember its lane sorts_, **so that** _I set them once_. Where: this ticket.

**US-6. As a writer**, _I want hand ordering to follow the sort of the lane the card is in_, **so that** _I can order Todo by hand while Done is sorted_. Where: this ticket.

**US-7. As a keyboard or screen reader user**, _I want to reach, hear and change a lane's sort_, **so that** _I can use it without a mouse_. Where: this ticket.

**US-8. As a writer**, _I want a drag in a sorted lane to switch it to the rank order_, **so that** _the sort is a starting point_. Where: sibling: DEV-0205, Reordering a sorted lane switches to Board order.

## Acceptance Criteria

- AC-1: The lane menu shall hold Sort by, after Collapse lane, as a submenu of radio rows: "Same as the board", a separator, then the board's sorts. (US-1)
- AC-2: Where the lane's column is resolved, the submenu shall end with Recently done. (US-2)
- AC-3: When the user picks a sort in a lane's submenu, the board shall sort that lane alone by it. (US-1)
- AC-4: While a lane has no sort of its own, the board shall sort it by the board's sort. (US-1)
- AC-5: While the user has picked nothing for a resolved lane, the board shall sort it by Recently done. (US-2)
- AC-6: While a lane is sorted by Recently done, the board shall list its tickets by done time, newest first, with ties in rank order and tickets with no readable done time last, in rank order. (US-2)
- AC-7: When the user picks "Same as the board", the lane shall follow the board's sort, a resolved lane included. (US-4)
- AC-8: While an open lane has its own sort, its head shall show, after the count, an icon button named "Sorted by <sort>" with the same tooltip. (US-3)
- AC-9: When the user presses that button, the board shall open the Sort by choices under it. (US-3)
- AC-10: When the board loads, each lane shall take the sort last picked for it in this browser and project folder. (US-5)
- AC-11: If the saved sorts cannot be read, or name a sort the lane does not offer, then the lane shall take its default. (US-5)
- AC-12: While a lane is not in the rank order, a drag within it, Alt with Up or Down, and the card menu's moves to its top and bottom shall change nothing. (US-6)
- AC-13: While a lane is in the rank order, those moves shall work whatever the other lanes' sorts. (US-6)
- AC-14: If the user drags a card within a lane, or presses Alt with Up or Down on it, while that lane has its own sort other than the rank order, then the board shall say "Sort <Lane> by <rank order's name> to reorder". (US-6)
- AC-15: When a card is dropped into another lane that is not in the rank order, the board shall put it at the end of that lane's rank and show it where the lane's sort places it. (US-6)
- AC-16: When the user picks a lane's sort, the board shall announce "<Lane> sorted by <sort>" or "<Lane> follows the board's sort". (US-7)
- AC-17: When a pick removes the lane's sort button, focus shall go to the lane's actions button. (US-7)
- AC-18: While the board has no write access, a viewer shall still be able to sort lanes. (US-1)
- AC-19: The board shall write no ticket file when a sort changes. (US-1)
- AC-20: The lane's head shall show the ticket count as a badge right after the lane's title, with the buttons at the end of the head. (US-3)

## Design

### Lane sorts

A new `web/src/composables/useLaneSorts.js` holds the picked sorts by lane name and their storage, and exports `laneSort(name)`, the lane's own sort or null, and `setLaneSort(name, field)`. `useBoardView.js` exports `sortOf(name)`, the sort in effect. A pick is a sort field or `board`, which a resolved lane needs so that following the board differs from having no pick. With no pick, a column with `resolved` gives `resolved` and any other follows `sort.field`.

`viewColumns` in `useBoardView.js` filters once, groups, then sorts each lane by `sortOf`. The Done window and the sprint scope choose the tickets as they do now, and the sort orders what they leave. `resolved` joins the compared fields; it reads the done time through one parser shared with `isRecent` in `useDoneWindow.js`, which counts a bare date from local midnight. `SORT_FIELDS`, the board's own choices, does not gain it.

### Storage

A new key, `PREFERENCES.laneSorts` (`diskette.board.lane-sorts`), holds a map from project folder to a map from lane name to pick. It is restored and saved the way the collapsed lanes are, drops lanes the project no longer has, and leaves other folders' entries alone. Storage that cannot be written keeps the picks for the visit.

### `useLaneSort`

A new `web/src/composables/useLaneSort.js` takes the lane's name and returns the submenu's rows, the label of the lane's own sort and the pick, with its announcement. The labels come from `useLaneOrder.js`, a new composable the reorder moves share, which reads them from `useBoardSort.js`, so the rank order reads Planning order, or Board order while sprints are off. `useLaneMenu` adds the rows as Sort by with `IconArrowUpDown`, and the head's button opens the same rows.

### `LaneSortButton.vue`

A new `web/src/components/board/LaneSortButton.vue` holds a `DropMenu` (`role="menuitemradio"`) and an icon `Button` with `IconArrowUpDown` in the accent color. `SortControl.vue` does not fit: it draws its text and a chevron, and steps its choice from the closed button. `KanbanColumn.vue` places it after the count while the lane is open and has its own sort.

### Reordering

`useLaneSortable.js`, `useCardMoveKeys.js` and `useTicketContextMenu.js` read `sortOf` for the card's lane where they read `sort.field` today, and a drop into another lane reads the target lane's. A lane that follows the board keeps today's message, "Switch to Planning order to reorder". The card menu's hint names the lane's sort in its present wording.

### Tests

No new test file. Existing tests change where a shared signature does. The sort is a view that writes nothing, so it is outside the cases that call for a test.

## Verification Plan

### VP-1: Sorting lanes (covers AC-1, AC-2, AC-3, AC-4, AC-7, AC-19)
- **Preconditions:** a board whose lanes hold tickets with different priorities, codes and times.
- **Expectations:** each pick reorders one lane, and the board's sort moves only the lanes that follow it.
- **Verified when:** the shown codes match the expected order for each sort, and `git status` in the project shows no change.

### VP-2: Recently done (covers AC-5, AC-6)
- **Preconditions:** a fresh browser profile; done tickets with different done times, two equal times and one with none.
- **Expectations:** Done opens newest first, with the ticket that has no done time last.
- **Verified when:** the order matches, and a ticket moved to Done from the CLI appears at the top.

### VP-3: The head's button (covers AC-8, AC-9, AC-16, AC-17, AC-20)
- **Preconditions:** one lane with its own sort and one without.
- **Expectations:** only the first shows the button, which opens its choices.
- **Verified when:** the name, tooltip, announcement and focus match, at 1440 px and 390 px in both themes.

### VP-4: Remembering (covers AC-10, AC-11)
- **Preconditions:** a sort picked, then a reload; then a broken value in storage.
- **Expectations:** the pick survives the reload, and the broken value gives the default with no error.
- **Verified when:** both hold, and another folder's saved entry is unchanged.

### VP-5: Reordering (covers AC-12, AC-13, AC-14, AC-15, AC-18)
- **Preconditions:** Todo in the rank order, Done in Recently done; a writer, then a viewer.
- **Expectations:** Todo can be ordered by hand, Done refuses and says why, and a viewer can sort but not move.
- **Verified when:** the drag, the keys and the card menu each behave so in both lanes, and a card dropped into Done appears at the top.

## Amendments

- 2026-12-22, review: no criterion changed. The lane sorts and their storage are in their own composable, because `useBoardView` already holds the board's filters and collapsed lanes.
- 2026-12-22, review: no criterion changed. The head keeps its 8 px gap, as today, where the mockup draws 6 px.
- 2026-12-22, review: no criterion changed. The sort icon is 14 px, since at the 18 px of the buttons beside it, it looked larger than they do.
- 2026-12-22, review: AC-20 added. The user asked for the count beside the title. A collapsed lane shows it with no pill, because "14 of 40" in one does not fit the rail.
