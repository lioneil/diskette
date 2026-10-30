# New ticket modal: lane field and the c shortcut: Implementation Plan

**Code:** DEV-0036 · **Date:** 2026-10-30 · **Ticket:** [DEV-0036-ticket-new-ticket-modal-lane-field-and-the-c-shortcut.md](DEV-0036-ticket-new-ticket-modal-lane-field-and-the-c-shortcut.md)

**Goal:** The New ticket modal gets a Lane field after Priority, and `c` opens it from anywhere on the board, with Lane on the focused card's column or the first visible column.

**Design:** Approved by the user on 2026-10-30 in DEV-0016's mockup (`progress/mockup/`, gitignored): heading `New ticket`; rows Type | Priority, Lane | Assignee, Points | Sprint; the Lane trigger and its menu items show the column's status dot; at 390 px the fields stack one per row, as the modal already does.

**Architecture:** No server change: `POST /api/v1/tickets` already takes `column`. `useFieldMenus` gains a `laneItems(columns, current)` builder. `useNewTicket` keeps `column` as the chosen lane, exposes it through `menus.lane`, `chosen` and `pick`, and its `title` becomes `New ticket`. `NewTicketModal.vue` adds the Lane field to its `rows`, with the dot in the trigger. `useShortcuts` opens the modal on `c` when the board is writable, has a visible column, no dialog is open and no text field has focus.

## Tasks

### Task 1: Lane menu and modal

- [x] `laneItems(columns, current)` in `web/src/composables/useFieldMenus.js`, keyed by column name, labelled by the column's title, carrying what the trigger and menu need for the dot; Vitest in `web/tests/useFieldMenus.test.js`.
- [x] `useNewTicket.js`: `menus.lane`, `pick('lane', name)` sets `column`, `title` is `New ticket`, `open(name)` falls back to the first visible column when `name` is not visible.
- [x] `NewTicketModal.vue`: rows `[type, priority]`, `[lane, assignee]`, `[points, sprint]`; the Lane trigger shows the status dot and reads `Lane <title>`.

### Task 2: The c shortcut

- [x] `useShortcuts.js`: plain `c` (no modifier, no Alt, no Shift), under the existing overlay and typing guards, opens the modal when `canWrite` and a visible column exists, on the column of the card `document.activeElement` is inside, else the first visible column.
- [x] `ShortcutsModal.vue`: a `New ticket` row with `c`.

## Verification

- [x] `npm --prefix web run lint` exits 0.
- [x] `npm --prefix web test` passes, including the `laneItems` tests.
- [x] `npm --prefix web run build` exits 0 within the 150 KB budget.
- [x] The visual and keyboard walkthrough in the browser, done by the user on 2026-10-30.
