---
title: Keys in the ticket drawer, the Read the spec button and copy items in the ⋯ menu
type: feature
priority: Medium
reporter: lioneil
labels: [Quality of Life]
points: 5
sprint: SPRINT-0001
created: 2026-11-01T12:57:34+08:00
updated: 2026-11-01T14:50:08+08:00
resolved: 2026-11-01T14:50:08+08:00
rank: 126976
---

Read every keyboard shortcut from one shared table, add keys that work while the ticket drawer is open, put a "Read the spec" button in the ticket drawer header in place of the Copy file path button, and move Copy link and Copy file path into the ⋯ menu for every viewer. This builds on DEV-0049's document drawer: the keys and the header button open and close documents there.

### Need / Pain / Gain

Working through tickets on the board takes the mouse for every step: opening the next ticket in a column, opening the spec, changing the status or the assignee, copying the link. The Keyboard shortcuts modal lists its keys by hand (`web/src/components/shortcuts/ShortcutsModal.vue`), apart from the handlers in `useShortcuts`, so the two can drift. The header's Copy file path button is used less than reading the spec, and read-only viewers get no ⋯ menu at all. A set of keys inside the ticket drawer, listed from the same table the handlers use, and a header button for the spec make reviewing a column of tickets a keyboard task.

### Business Value

Reviewing specs and plans is the board's most repeated reading task. Stepping through a column and opening each ticket's spec from the keyboard makes review faster, and one shared key table keeps the shortcuts list correct as keys are added.

### User Story

As someone reviewing tickets on the board, I want keys that open the next ticket, its spec and its field editors from the ticket drawer, and a header button for the spec, so that I can review a column without reaching for the mouse.

### Acceptance Criteria

1. [x] Every keyboard shortcut, the board's included, is in one shared table that the board's key handler, the drawer's key handler and the Keyboard shortcuts modal read. The board keys work as before: Mod+P, Mod+Shift+P, Mod+,, `?`, `[`, and `c` with write access.
2. [x] **When** the user opens the Keyboard shortcuts modal, **then** it lists "On the board" and "In the ticket drawer" from that table. **Given** a viewer without write access, **then** neither `c`, the Alt+arrow moves, nor `e`, `m`, `a`, `p`, `l` is listed.
3. [x] **Given** the ticket drawer is open, **when** the user presses `j` or `k`, **then** the next or previous ticket in the same column opens, in the order the board shows them, stopping at the ends of the column.
4. [x] **Given** the ticket drawer is open, **when** the user presses `r`, **then** the spec opens in the document drawer, or closes with focus back on its row; `1` to `9` do the same for the document at that place in the list.
5. [x] **Given** the ticket drawer is open and the board can write, **when** the user presses `e`, `m`, `a`, `p` or `l`, **then** the description editor, the Status, Assignee or Priority menu, or the labels popover opens. **Given** a document covers the ticket, **then** the document closes first.
6. [x] **Given** the ticket drawer is open, **when** the user presses `y`, `Shift+Y` or `.`, **then** the link is copied, the file path is copied, or the ⋯ menu opens.
7. [x] No drawer key runs while the user types in a field, with Ctrl, Cmd or Alt held, or while a dialog, the palette, a menu or a popover is open.
8. [x] **Given** a ticket with a spec, **then** the ticket drawer header shows a "Read the spec" button (notebook-pen icon) in place of the Copy file path button, pressed while the spec is open; a ticket without a spec shows none. Copy link and Copy file path are in the ⋯ menu, which a viewer without write access also gets with only those two items.
9. [x] The header tooltips name their key ("Read the spec (R)", "More actions (.)"), and each document row shows its number key on hover or focus, never on a touch screen.

### Feature checklist

#### Settings entry

N/A: the keys are fixed, like the board's existing shortcuts, and nothing new is stored.

#### Keyboard shortcut

Keys that work only while the ticket drawer is open, never while typing in a field, while a dialog, the palette or a menu is open, or with Ctrl, Cmd or Alt held. None clash with the board's keys or the browser's. `j` and `k` open the next and previous ticket in the same column; `r` reads the spec (toggles it in the document drawer); `1` to `9` open the document at that position; `e` edits the description; `m` opens the Status menu to move the ticket; `a`, `p` and `l` open the Assignee, Priority and Labels menus (`l` opens the labels popover); `y` copies the link and `Shift+Y` the file path; `.` opens the ⋯ menu; `Esc` closes the document drawer first, then the ticket. `e`, `m`, `a`, `p` and `l` need write access and are left out for a viewer without it.

Every shortcut, the board's existing ones included, is in one shared table (`shortcuts.js`) that `useShortcuts`, a new `useDrawerShortcuts` and the Keyboard shortcuts modal all read, so the modal lists the keys from the same source the handlers use. The modal gains a second group, "In the ticket drawer". Header button tooltips name their key ("Read the spec (R)", "More actions (.)"), and each document row shows its number key on hover or focus.

#### Context menu entry

N/A: decided at the mockup review, no context menu entry. The rows, the header button and the keys cover opening a document.

#### Keyboard navigation

The keys above are the feature. The Read the spec button is a Tab stop in the header between the code's copy button and the ⋯ menu; Enter or Space toggles the spec. The ⋯ menu keeps its menu keys (arrows, Home, End, Escape back to its button). Focus after a key: `r` and `1` to `9` move focus to the document's heading on open and back to its row on close; `m`, `a`, `p` and `.` put focus in the menu they open and return it to the chip or button on Escape; `l` puts focus in the labels popover's field; `e` puts the cursor in the description.

#### Accessibility

The Read the spec button is a toggle with `aria-pressed` and `aria-keyshortcuts="R"`; the ⋯ button has `aria-keyshortcuts="."`; each row's toggle has `aria-keyshortcuts` with its number, and its visible number is hidden from screen readers. Opening and closing a document from a key is announced as DEV-0049's drawer does. Focus rings and contrast follow the board's tokens in both themes.

#### Components and styling

Reuses `Button`, `Kbd`, `DropMenu`, `Modal` and the Lucide notebook-pen, link and copy icons. New: a `useShortcutTable` holding the table, `useDrawerShortcuts` for the drawer keys, and `dk-keys-group`, `dk-keys-to` and `dk-document-number` classes. Mockup: DEV-0049's mockup at `../../in-progress/DEV-0049/progress/mockup/` (its `shortcuts.js`, `drawer-shortcuts.js` and `styles/shortcuts.css`), approved on 2026-11-01.

#### Responsive layout

The keys are for a keyboard and change nothing at 390 px. The header button and the ⋯ menu fit the header at 1440 px and at 390 px, and the number hint on rows is hidden on touch screens. No sideways scroll.

#### Read-only board

A viewer without write access gets the ⋯ menu with Copy link and Copy file path only, the Read the spec button, and the keys `j`, `k`, `r`, `1` to `9`, `y`, `Shift+Y`, `.` and `Esc`. `e`, `m`, `a`, `p` and `l` do nothing for them and are left out of the modal, as are `c` and the Alt+arrow moves.

#### Empty, loading and error states

A ticket without a spec has no Read the spec button, and `r` does nothing; a number key past the last document does nothing. While the ticket loads, no drawer key runs. The copies show the board's existing toasts ("Link copied", "Copied <file name>", or the clipboard warning).

#### Live updates

The keys and the button read the ticket on screen, so a spec added or removed from the CLI shows or hides the button with the ticket's live refresh, and `j`/`k` follow the column as the board shows it after a move.

#### CLI, MCP and API parity

Browser only: keys and header buttons have no CLI or MCP equivalent.

#### Documentation

N/A: the Keyboard shortcuts modal is the documentation for the keys; no `--help`, README or wiki page lists them.

### Out of Scope

- Rebinding keys or a setting to turn them off.
- Keys for fields other than Status, Assignee, Priority and Labels.
- An "Add a spec" button.

### Additional Information

- Amended on 2026-11-01 after review: the Keyboard shortcuts modal's group headings use a shared `SectionLabel` component (sans, the style of the sidebar's and Settings' section labels), which the sidebar and Settings now use too.
- Related: DEV-0049 (blocks this): the document drawer, its rows and the open-document state these keys and the header button use.
- Design: DEV-0049's mockup, `../../in-progress/DEV-0049/progress/mockup/` (it moves to done with DEV-0049 later).
- Decided at the mockup review on 2026-11-01: a "Read the spec" button (the spec's notebook-pen icon) replaces the copy file path button; Copy link and Copy file path move into the ⋯ menu, which read-only viewers also get, with Archive and Delete only for writers; tooltips name their key in plain text; in cover mode the field keys close the covering document first; `c` and Alt+arrows count as write keys, so a viewer without write access does not see them in the modal; `l` opens the labels popover; the number hint on rows is hidden on touch screens.
- No context menu entry.
