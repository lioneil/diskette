# Show only recent work in the board's Done column

Ticket: DEV-0057. Design approved 2026-11-03. Mockup approved 2026-11-03: `progress/mockup/index.html` beside this file.

## Summary

The board's resolved lanes (Done today) show only recent tickets: those resolved since the active sprint started, or, by a setting, in the last 14 days. The lane's count reads "8 of 28" while older tickets are hidden, and a button at the lane's foot shows every done ticket until the page reloads. Search and the board's filters still find every ticket, whatever its age. The board makes no new request and no file changes.

## Decisions

- The window is applied in the browser, in `useBoardView`'s `viewColumns`. The API already sends `resolved` on each ticket and `resolved: true` on each resolved column in `/api/v1/meta`, and the board already loads the sprints for its sprint chip. A server query was rejected because search and the filters must still see every ticket. Hiding old cards with CSS was rejected because the lane counts and the card keys would have to step over cards that are in the page but not seen.
- A ticket counts as recent when its `resolved` time is on or after the window's start. The window's start is local midnight of the active sprint's `start` date when the setting is "Active sprint" and a sprint is active, and 14 days before now otherwise. A ticket resolved during the sprint shows even when it is not in the sprint, which matches "work finished during this sprint". A ticket with no `resolved` time, or one that does not parse, counts as old.
- While the board is filtering (search text, or any Type, Priority, Assignee, Label or Sprint filter, including the sprint chip's "Show only its tickets"), the window is off and every matching ticket shows.
- "Now" is read whenever `viewColumns` is worked out again: on each ticket load, live update, filter change or setting change. There is no timer.
- "Show all done" is one flag for the whole board, kept in module state, so it lasts across a visit to the Planning page and is gone after a reload.
- The setting is a native radio group in a new "Board" section after Appearance, operated with the arrow keys. The fallback to 14 days is the Active sprint option's hint, under its label.
- The control is in the lane's foot, above New ticket. Inside the lane's body it would be a child of a `role="list"` that is not a list item.
- The toolbar's "N tickets" count is unchanged: it counts the board's tickets, and the lane's own count tells what the window hides.

## Design

### `useDoneWindow`

A new composable, `web/src/composables/useDoneWindow.js`, with module-level state:

- `setting`: a ref, `'sprint'` (the default) or `'days'`, read once from browser storage under `PREFERENCES.done` (`'diskette.board.done'`, a new key in `web/src/preferences.js` with its comment) and written back on change. Storage that throws or holds any other value leaves `'sprint'`; a failed write is ignored.
- `showAll`: a ref, `false` at load.
- `DAYS`: 14.
- `windowStart(now)`: the start as a millisecond time. With `setting` `'sprint'` and `useSprints().active` set, local midnight of its `start` (`YYYY-MM-DD`, built with `new Date(year, month - 1, day)`); otherwise `now - DAYS * 86400000`.
- `source`: computed, `'sprint'` when the window comes from the active sprint, `'days'` otherwise. The empty copy reads it.
- `isRecent(ticket, start)`: true when `Date.parse(ticket.resolved)` is a number and is at least `start`.

### `useBoardView`

- `filtering`: a new computed, true when the trimmed search text is not empty or any filter list is not empty. `useBoardFilters` uses it in place of its own copy, so the two cannot disagree.
- `groupByColumn` keeps the visible columns and, for each, returns `{ name, tickets, total, hidden }`:
  - `total`: the column's tickets after search and filters, before the window.
  - `hidden`: how many of them the window leaves out. It is 0 for a column that is not resolved and whenever the board is filtering. For a resolved column it is the count of tickets that are not recent, worked out whether or not `showAll` is on.
  - `tickets`: the shown cards, in the sorted order. For a resolved column, while not filtering and with `showAll` off, only the recent ones.
- Hidden resolved columns (Archived) are still dropped before any of this, as today.
- The drop position is unchanged: `useLaneSortable` already places a drop between the shown cards around it with `dropPosition`, so hidden cards keep their order. A card moved into Done is stamped `resolved` now by the server and so is recent at once; the board shows it from its optimistic move.

### `KanbanColumn.vue`

- Count: while `hidden > 0` and `showAll` is off, the head's count reads `8 of 28` (shown of total), with an accessible name "8 of 28 done tickets shown" (the column title lowercased in place of "done"). Otherwise it reads the shown number as today.
- Foot: while `hidden > 0`, a ghost small `Button` reads "Show all done" with the Lucide `eye` icon or, with `showAll` on, "Show recent only" with `eye-off`, above the New ticket button and with the same foot padding. The words use the column title lowercased ("Show all done"). Its 16 px icon starts at the same left edge as the New ticket button's `plus` icon. At 390 px it is the full width of the lane. Clicking it toggles `showAll`, keeps focus on the button and announces "Showing all 28 done tickets" or "Showing 8 recent done tickets" through `useAnnounce`.
- Empty copy: when the window leaves no card in a resolved column that has done tickets, the body reads "Nothing done this sprint yet." (`source` `'sprint'`) or "Nothing done in the last 14 days." (`'days'`). With no done tickets at all it reads "Nothing here." and has no control; while filtering it reads "No tickets match the filters." as today.
- The control and the count only change the view, so a reader without write access gets them as a writer does.

### Settings

`SettingsModal.vue` gains a "Board" section after Appearance: the description "Which tickets the Done column shows. Remembered in this browser. The button at the foot of the column shows the rest." and a card holding `<RadioGroup v-model="setting" label="Done column" :options="windows" />`. `RadioGroup` (`web/src/components/controls/`) draws the `fieldset.radio-group`, its legend at the row title's size and weight, and one `RadioOption` per option under one generated input name; the options are "Active sprint", with the hint "Falls back to the last 14 days when no sprint is active.", and "Last 14 days". `RadioOption` draws its hint with `ControlHint` (a `.field-hint` paragraph), ties it to its radio by `aria-describedby`, and indents it 24 px (the 16 px radio and its 8 px gap) in its own scoped style, whose attribute selector outranks the shared `.dialog-body p { margin: 0 0 12px }` rule (`web/src/styles/imago-components.css:336`). SettingsModal holds no radio markup or radio styles. The change applies at once.

### Live updates

A ticket moved into or out of Done from the CLI, an agent or another browser arrives with the next live reload, with its `resolved` time set or cleared. A sprint started or completed anywhere reaches the board through `useLiveUpdates`' sprint reload, which changes `useSprints().active` and with it the window. The board calls `loadSprints()` when it mounts, so the window has the active sprint without waiting for the sprint chip.

### README

The board's description gains one sentence: the Done column shows the tickets done in the active sprint (or the last 14 days, a setting), and "Show all done" at its foot shows the rest.

## Error handling

The window makes no request. A failed sprint load leaves `active` empty, so the window falls back to the last 14 days, as with no active sprint. Blocked storage leaves the default setting and the choice is not remembered.

## Testing

Vitest:

- `useDoneWindow`: the default and a restored setting, an unreadable or unknown stored value, a throwing storage; `windowStart` for an active sprint (local midnight of its start), for `'days'`, and for `'sprint'` with no active sprint; `isRecent` on the boundary, before it, with no `resolved` and with an unparseable one.
- `useBoardView`: a resolved column keeps only recent tickets and reports `total` and `hidden`; a column that is not resolved is untouched; any search text or filter turns the window off; `showAll` shows every ticket and keeps `hidden`; a hidden resolved column stays hidden; `useBoardFilters`' `filtering` follows the shared computed.
- `KanbanColumn`: the "8 of 28" count and its accessible name; the control's two labels, the toggle, focus staying on it, and the announcement; the empty copy for each `source`; no control with no done tickets or while filtering.
- `SettingsModal`: the Board section, the two radios' `checked` state, the hint tied to Active sprint by `aria-describedby`, and choosing Last 14 days changing the setting.

A headless browser run against a scratch project covers the Verification Plan.

## Verification Plan

### VP-1: The sprint window and the count (covers AC 1, 7, 8)

- **Preconditions:** a scratch project served by the rebuilt binary with an active sprint that started a few days ago, done tickets resolved before and after its start (some outside the sprint), one done ticket with no `resolved` line, and the default setting.
- **Expectations:** the Done lane shows exactly the tickets resolved on or after the sprint's start, in or out of the sprint; the ticket with no `resolved` is hidden; the count reads "shown of total"; a ticket moved to Done appears at once and one moved out disappears.
- **Verified when:** the lane's codes equal the codes from `diskette list status=done` whose `resolved` is on or after the start, the count's two numbers match, and both moves are seen in the browser.

### VP-2: The 14-day setting and the fallback (covers AC 2, 3)

- **Preconditions:** the VP-1 project, then the same project after `diskette sprint complete` leaves no active sprint.
- **Expectations:** choosing "Last 14 days" in Settings changes the lane at once to the tickets resolved in the last 14 days and survives a reload; with no active sprint and "Active sprint" chosen, the lane shows the last 14 days and its empty copy reads "Nothing done in the last 14 days." when there are none.
- **Verified when:** the lane's codes equal those with `resolved` within 14 days of now in both cases, and the setting reads back after a reload.

### VP-3: Show all done (covers AC 4)

- **Preconditions:** the VP-1 project with hidden done tickets.
- **Expectations:** Tab after the lane's last card reaches "Show all done"; Enter or Space shows every done ticket, the label becomes "Show recent only", focus stays on the button and the live region reads "Showing all N done tickets"; pressing it again returns to the window and reads "Showing M recent done tickets"; the choice survives a visit to the Planning page and is gone after a reload.
- **Verified when:** each of those is observed, and the lane's card count equals N and then M.

### VP-4: Which lanes the window applies to (covers AC 5)

- **Preconditions:** the VP-1 project with archived tickets, and a second project whose `workflow.resolved` lists two visible columns.
- **Expectations:** Archived stays hidden; in the second project both resolved lanes show only recent tickets, each with its own count and control; lanes that are not resolved show every ticket.
- **Verified when:** every lane's codes match `diskette list` for its column filtered by the window, or unfiltered for lanes that are not resolved.

### VP-5: Search and filters find old done tickets (covers AC 6)

- **Preconditions:** the VP-1 project, with a done ticket resolved before the sprint started.
- **Expectations:** searching its code or title, or a Type, Priority, Assignee, Label or Sprint filter that matches it, shows it in Done; while filtering the lane has no "of" count and no control; clearing the filter hides it again.
- **Verified when:** the old ticket's card is present under each filter and absent after clearing.

### VP-6: Live sprint changes (covers the Live updates entry)

- **Preconditions:** the VP-1 project open in the browser.
- **Expectations:** `diskette sprint complete` from the CLI switches the window to the last 14 days, and `diskette sprint start` of a planned sprint switches it to that sprint's start, without a reload.
- **Verified when:** the lane's codes change to the expected set within a few seconds of each command.

### VP-7: Layout, themes and the read-only board (covers the Feature checklist)

- **Preconditions:** the VP-1 project at 1440 and 390 px, light and dark, as a writer and as a reader without write access.
- **Expectations:** the control is under the last card and above New ticket, full lane width at 390 px; no sideways page scroll; the count uses `--text-dim` and the control the ghost button colors, readable in both themes; a reader gets the count and the control and no New ticket; in the Settings Board row the hint's left edge equals the Active sprint label text's left edge and its top margin is 2 px.
- **Verified when:** screenshots at each size and theme show those, the page's scroll width equals its client width, and a reader's session sends no write request when the control or the setting is used.
