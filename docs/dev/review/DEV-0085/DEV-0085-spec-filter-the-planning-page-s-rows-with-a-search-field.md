# Filter the Planning page's rows with a search field

Ticket: DEV-0085. Mockup approved 2026-11-03: `progress/mockup/index.html` beside this file.

## Summary

The Planning page gets a filter field in a header bar shared with the board. Typing narrows every group's rows to the tickets whose code or title contain the text. Totals, Complete sprint and planning order keep working on whole groups; a move made while filtered places the row next to the shown row it was dropped beside, and the rows the filter hides keep their order.

## Decisions

- The filter narrows what the page draws and nothing else. `rowsFor(group)` keeps returning the whole group, so the heading tallies, `tallyAfter`, Complete sprint and the rank previews are unchanged. Filtering inside `rowsFor` was rejected because every one of those would then count matching rows only. Hiding rows with CSS was rejected because SortableJS would count hidden rows when it works out a drop's place.
- A move made while filtered turns its place among the shown rows into a place in the whole group, then calls the existing `reorder` or `moveToGroup`. No server change: `position` keeps its meaning.
- The filter text is module state, like the board's search text and separate from it: it survives a visit to the board and back and is gone after a reload.
- The board's header bar becomes `PageHeader.vue`, used by both pages. The board's header looks and behaves as it does today.
- The field is 32 px tall beside the title at 1440 px, the same as Plan a sprint at the small button size; at 390 px it is 36 px tall on its own line, with 16 px text so a phone does not zoom into it.
- The announcement counts the matching rows of every open group, collapsed or not, and of the closed sprints while their list is open.

## Design

### Match rule

`matchesText(ticket, query)` moves out of `web/src/composables/useBoardView.js` into a new module `web/src/ticketText.js`, exported, and `useBoardView.js` imports it. The rule is unchanged: the query is trimmed and lowercased by the caller; an empty query matches; otherwise the ticket matches when `title + "\n" + code`, lowercased, contains it.

### `usePlanningFilter`

A new composable, `web/src/composables/usePlanningFilter.js`, with the text in a module-level ref:

- `text`: the ref the field binds.
- `isFiltering`: computed, true when the trimmed text is not empty.
- `shownRowsFor(group)`: `rowsFor(group)` filtered with `matchesText`, the same array when not filtering.
- `matchText(group)`: "3 of 10 match", from the shown and whole row counts.
- `placeAmongShown(code, group, shownIndex)`: the whole-group position for a row that ends at `shownIndex` among the group's shown rows, or `null` when the group shows no other row. The rule, with `others` the shown rows without `code` and `whole` the group's rows without `code`: when `others` is empty, `null`; when `shownIndex > 0`, the index in `whole` of `others[shownIndex - 1]`, plus one; at `0`, the index in `whole` of `others[0]`. When not filtering it returns `shownIndex` unchanged, so today's behaviour is untouched.
- An announcement through `useAnnounce`, 500 ms after the text last changed and only while filtering: "N tickets match", "1 ticket matches" or "No tickets match", counting the shown rows of the active and planned sprints and the Backlog, collapsed or not, and of the closed sprints while their list is open.

### Where the shown rows are used

- `SprintGroup.vue` and `BacklogGroup.vue` pass `shownRowsFor(group)` to `PlanningRows`, and while filtering pass the empty text "No tickets match". Their heading line adds the match text after the tally while filtering: "10 tickets, 44 points · 3 of 10 match". The middle dot shows at 1440 px; at 390 px the count wraps onto its own line and the dot is hidden. The tally itself stays the whole group's.
- `usePlanningRows` builds its row lists from `shownRowsFor`, so Up, Down, Home, End and the roving Tab stop skip hidden rows.
- `useBacklogMoves`: `onMoveKey` steps over the shown rows of the group and converts the target with `placeAmongShown`. At the first or last shown row it goes into the neighbouring shown group as today: to the end of the group above or the top of the group below, in the whole group. `selectorAfterLeaving` picks the next or previous shown row, so focus never goes to a hidden row. `toEdge` keeps using the whole group.
- `usePlanningSortable`: the drop's index among the list's rows is a shown index. A drop within the group converts it with `placeAmongShown` and makes no write when the result equals the row's current whole-group index. A drop into another group converts it the same way and passes `null` when the group shows no other row, which is what a drop into an empty group does today.

### `PageHeader.vue`

A new component, `web/src/components/shells/PageHeader.vue`, holding the bar's look from `BoardToolbar.vue`'s `.dk-head`: `var(--surface)` background, 1px `var(--border)` bottom border, 55px minimum height, 8px 22px padding, an `h1` at 22px, items centered in a row, and at 760 px and below 10px 14px padding with the `h1` at `var(--fs-title-sm)`.

- Props: `title` (String, required), `width` (`'full'` or `'container'`, default `'full'`), `sticky` (Boolean, default `false`).
- Slot: the default slot follows the `h1` in the same row; each page lays out its own controls there.
- `width="container"`: the bar keeps its full-width background and border, and its content is held in a centered column of 880px maximum width with the same side padding as the Planning page's column (22px, 16px at 760 px and below), so the title lines up with the cards' left edge and the last control with their right edge.
- `sticky`: `position: sticky; top: 0` with a z-index above the rows and below menus, dialogs and the drawer.
- `BoardToolbar.vue` renders `PageHeader title="Board"` at full width, not sticky, with its count and tools in the slot. Its narrow-width rules (the wrap at the `dk-main` container's 940 px, the menus' row) keep working.

### Planning header

`PlanningMainWindow.vue` replaces its `.page-head` block with `PageHeader title="Planning" width="container" sticky` as the first child of the `.dk-planning` scroller, outside `.dk-planning-page`, so the bar spans the main area. In the slot: `SearchInput` (`v-model="text"`, `clearable`, label "Filter tickets", placeholder "Filter by code or title") pushed to the right, then Plan a sprint for a writer, at the small size with its N kbd. Both are 32 px tall. The field shows while the page loads (disabled) and when it is loaded; the no-sprints and error states show no field. At 760 px and below the field wraps onto its own full-width line under the title and Plan a sprint, 36 px tall with 16 px text. The scroller gets a `scroll-padding-top` equal to the bar's height at each width, so a row scrolled into view stops below the bar. Escape in a field that is already empty takes focus out of it.

### Shortcuts modal

`useShortcutTable.js`'s "/" row reads "Filter the board or the Planning page".

## Error handling

The filter makes no request. A move made while filtered keeps today's preview, refusal and conflict behaviour, since it calls the same `reorder` and `moveToGroup`.

## Testing

Vitest: `matchesText` from its new module; `shownRowsFor`, `matchText` and `isFiltering`; `placeAmongShown` with hidden rows above, between and below, at the top, after the last shown row, the group showing no other row, and not filtering; the announcement wording and its 500 ms pause; `usePlanningRows` stepping over shown rows only; `onMoveKey` under a filter within a group and across groups; a drop under a filter in `usePlanningSortable`; `PageHeader` rendering its title, slot, width and sticky classes; `BoardToolbar` still rendering its tools. A headless browser run against a scratch project covers the rest.

## Verification Plan

### VP-1: The field filters the groups (covers AC 1, 2, 6)

- **Preconditions:** a scratch project served by the rebuilt binary, with an active sprint, a planned sprint, Backlog rows and a closed sprint, and titles that share a word across two groups.
- **Expectations:** typing narrows each group to its matching rows, ignoring case, by code or title; headings keep their full tally and add "N of M match"; a group with no match shows "No tickets match"; a collapsed group stays collapsed; the text survives going to the board and back and is gone after a reload; the board's own search text is unaffected.
- **Verified when:** for a chosen query, every group's shown codes equal the matching codes from `diskette list` for that group, each heading's counts agree, and the board and reload checks hold, at 1440 and 390 px.

### VP-2: Keys, clearing and the announcement (covers AC 3)

- **Preconditions:** the VP-1 project, the Planning page open, focus on the page body.
- **Expectations:** "/" focuses the field; the clear button and Escape empty it and every row returns; a second Escape leaves the field; Tab from the field reaches its clear button while it holds text, then Plan a sprint; Up and Down skip hidden rows; the live region reads the match count after typing pauses.
- **Verified when:** each of those is observed in the browser run, and the live region's text reads "N tickets match" with N the number of matching rows.

### VP-3: Moves under a filter (covers AC 4)

- **Preconditions:** the VP-1 project with a group holding hidden rows between and around its shown rows, as a writer.
- **Expectations:** a drag or Alt+Up or Alt+Down puts the row directly after the shown row above its new place (or before the shown row below at the top); the hidden rows keep their order; Move to top and Move to bottom use the whole group; a drop into a group that shows no row behaves as a drop into an empty group.
- **Verified when:** after each move, clearing the filter shows the whole group in the expected order, and `diskette list sprint=<code>` lists the same order.

### VP-4: Live updates (covers AC 5)

- **Preconditions:** the VP-1 project with a filter applied in the browser.
- **Expectations:** a ticket retitled through the CLI to match joins the shown rows, and one retitled to stop matching leaves them, without a reload.
- **Verified when:** both changes are seen in the page within a few seconds of the CLI command.

### VP-5: The shared header (covers AC 7)

- **Preconditions:** the VP-1 project, as a writer and as a reader, at 1440 and 390 px, light and dark.
- **Expectations:** the Planning header spans the main area with its content in the groups' column and stays at the top while the page scrolls; at 1440 px the field and Plan a sprint are both 32 px tall; at 390 px the field is on its own line at 36 px; the field is disabled while loading and absent in the no-sprints and error states; a reader gets the field without Plan a sprint; the board's header looks as it did before the change; no sideways scroll.
- **Verified when:** measured element boxes match those numbers and edges (title left equals card left, Plan a sprint right equals card right at 1440 px), the bar's top stays at the scroller's top after scrolling, and screenshots of the board header before and after the change match.
