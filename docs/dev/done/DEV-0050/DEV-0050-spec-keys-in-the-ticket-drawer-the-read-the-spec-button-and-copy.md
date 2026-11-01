# Keys in the ticket drawer, the Read the spec button and copy items in the ⋯ menu

**Code:** DEV-0050 · **Date:** 2026-11-01 · **Ticket:** [DEV-0050-ticket-keys-in-the-ticket-drawer-the-read-the-spec-button-and-copy.md](DEV-0050-ticket-keys-in-the-ticket-drawer-the-read-the-spec-button-and-copy.md) · **Mockup:** DEV-0049's mockup, `../../in-progress/DEV-0049/progress/mockup/index.html`

## Summary

Every keyboard shortcut, the board's included, is listed in one shared table that the key handlers and the Keyboard shortcuts modal both read, and the modal gains a second group, "In the ticket drawer". While the ticket drawer is open, single keys step to the next or previous ticket in the column, read the spec or any document in DEV-0049's document drawer, open the field editors, edit the description, copy the link or file path and open the ⋯ menu. The ticket drawer header gains a "Read the spec" button in place of the Copy file path button, and Copy link and Copy file path move into the ⋯ menu, which read-only viewers now get too. This ticket builds on DEV-0049 (the document drawer, its rows and the open-document state in the address).

## Decisions

The user approved the design against DEV-0049's mockup on 2026-11-01. These are the decisions recorded in the tickets, followed by the choices this spec makes where the mockup and the real code differ.

From the tickets and the mockup review:

- Keys while the ticket drawer is open: `j`/`k` next and previous ticket in the column, `r` toggles the spec, `1` to `9` toggle the document at that place, `e` edits the description, `m` opens the Status menu, `a`, `p` and `l` open the Assignee, Priority and Labels editors (`l` opens the labels popover), `y` copies the link, `Shift+Y` the file path, `.` opens the ⋯ menu, and `Esc` closes the document first, then the ticket. `e`, `m`, `a`, `p` and `l` need write access. None works while typing in a field, while a dialog, the palette or a menu is open, or with Ctrl, Cmd or Alt held.
- In cover mode (DEV-0049's narrow window and phone layout) the field keys close the covering document first, so they act on the ticket the reader can then see.
- Every shortcut is in one shared table that `useShortcuts`, a new `useDrawerShortcuts` and the Keyboard shortcuts modal all read. The modal gains a second group, "In the ticket drawer".
- `c` and the Alt+arrow card moves count as write keys, so a viewer without write access does not see them in the modal.
- The ticket drawer header: a "Read the spec" button with the spec's notebook-pen icon replaces the Copy file path button. Copy link and Copy file path move into the ⋯ menu, which read-only viewers also get; Archive and Delete stay for writers only.
- Tooltips name their key in plain text ("Read the spec (R)", "More actions (.)"). Each document row shows its number key on hover or focus, hidden on touch screens.
- No context menu entry.

Choices made here, grounded in the code:

- The shared key table is `web/src/composables/useShortcutTable.js`, exporting `useShortcutTable()`. The ticket names it `shortcuts.js`, but the repo's `local/folder-structure` lint rule allows only `main.js`, `App.vue`, `router.js` and `preferences.js` at the root of `src/`, and `local/composable-shape` lets a composable file export one `useX` function. The table is a module constant inside that composable.
- The board group follows the real app, which differs from the mockup's base: search is Mod+P (the mockup shows Mod+K), and Mod+, opens settings (missing from the mockup).
- Escape stays in `useTicketPanel`'s handler, which DEV-0049 changed to close the open document first; the drawer group's Esc row is listed for the modal only.
- The `.` key is open to every viewer, since the ⋯ menu now holds the copy items.
- Amended on 2026-11-01 after review: the Keyboard shortcuts modal's group headings use a shared `SectionLabel` component (sans, the style of the sidebar's and Settings' section labels), which the sidebar and Settings now use too.

## Design

### What DEV-0049 provides

- `useDocumentDrawer` keeps the open document in the address (`?doc=<path>`) and returns `{ path, doc, byReader, isOpen(path), open(path), close({ returnFocus }), toggle(path, { returnFocus }), focusRow(path) }`; a close with `returnFocus` puts the focus on the document's row.
- `useTicketPanel` returns that state as `documents`, beside `docs` (the spec first, then the plan, then the others), `copyLink` and `copyPath`.
- `useDrawerStack` returns `cover`, true while an open document covers the ticket drawer (below 940 px and on a phone).
- `DocSection.vue` is one row per document: a toggle with `data-doc-path` and `aria-pressed`, then the copy path button.

### Keys

`useShortcutTable` holds two groups, "On the board" and "In the ticket drawer". Each row has the keys the modal shows, a label, `write` for rows a viewer without write access cannot use, and for rows a handler runs: the `KeyboardEvent.key` (lowercase with Mod), `mod`, `shift` and an action name. A chord with Mod matches Shift exactly; a plain key matches `KeyboardEvent.key` as typed, so `y` and `Shift+Y` are two rows. `useShortcuts` looks up the board group; `useDrawerShortcuts`, mounted by the ticket drawer, looks up the drawer group. A drawer key runs only with no Ctrl, Cmd or Alt held, nothing being typed, no overlay open (`useOverlay`), and no menu or popover open (`.dk-menu`, `.dk-pop`). `j` and `k` follow the column's order on the board, or the board's own order when a filter hides the open ticket, and stop at the ends. The field keys reach the chips through `TicketMeta`'s exposed `openField` (a click on the chip, or for the labels the popover from their chip or from Add), `e` through `BodyEditor`'s exposed `edit`, and `.` through `TicketMenu`'s exposed `open`. `ShortcutsModal` renders both groups from the table, with write rows left out for a viewer without write access.

### Header and ⋯ menu

The header reads: type glyph, code with its copy button, "Read the spec" (when the ticket has a spec; `aria-pressed` while it is open, toggling it in the document drawer), the ⋯ menu, close. `useTicketActions` lists Copy link and Copy file path for every viewer, then Archive and Delete permanently with write access, and exposes `open()` for the `.` key. Each document row shows its number key (`Kbd`, hidden from screen readers, with `aria-keyshortcuts` on the toggle) on hover or focus, and not on a touch screen.

## Acceptance Criteria

1. Every keyboard shortcut, the board's included, is in one shared table that the board's key handler, the drawer's key handler and the Keyboard shortcuts modal read. The board keys work as before: Mod+P, Mod+Shift+P, Mod+,, `?`, `[`, and `c` with write access.
2. When the user opens the Keyboard shortcuts modal, then it lists "On the board" and "In the ticket drawer" from that table. Given a viewer without write access, then neither `c`, the Alt+arrow moves, nor `e`, `m`, `a`, `p`, `l` is listed.
3. Given the ticket drawer is open, when the user presses `j` or `k`, then the next or previous ticket in the same column opens, in the order the board shows them, stopping at the ends of the column.
4. Given the ticket drawer is open, when the user presses `r`, then the spec opens in the document drawer, or closes with focus back on its row; `1` to `9` do the same for the document at that place in the list.
5. Given the ticket drawer is open and the board can write, when the user presses `e`, `m`, `a`, `p` or `l`, then the description editor, the Status, Assignee or Priority menu, or the labels popover opens. Given a document covers the ticket, then the document closes first.
6. Given the ticket drawer is open, when the user presses `y`, `Shift+Y` or `.`, then the link is copied, the file path is copied, or the ⋯ menu opens.
7. No drawer key runs while the user types in a field, with Ctrl, Cmd or Alt held, or while a dialog, the palette, a menu or a popover is open.
8. The ticket drawer header shows a "Read the spec" button (notebook-pen icon) in place of the Copy file path button when the ticket has a spec, pressed while the spec is open, and none when it has no spec. Copy link and Copy file path are in the ⋯ menu, which a viewer without write access also gets with only those two items.
9. The header tooltips name their key ("Read the spec (R)", "More actions (.)"), and each document row shows its number key on hover or focus, never on a touch screen.

## Verification Plan

### VP-1: One shortcut table for the handlers and the modal (AC1, AC2)

- **Preconditions:** Vitest for `useShortcutTable`; `diskette serve` on this repo; a board with `can_write` true, and one with `can_write` false (the meta response overridden in the headless browser, or a second device on the LAN address).
- **Expectations:** the board keys run from the table as before: Mod+P, Mod+Shift+P, Mod+,, `?`, `[`, and `c` with write access. The Keyboard shortcuts modal lists "On the board" and, once the drawer keys ship, "In the ticket drawer", from the same rows. A viewer without write access sees neither `c`, Alt+arrows, nor `e`, `m`, `a`, `p`, `l`.
- **Verified when:** the unit tests pass and the modal shows the rows above for each kind of viewer, in both themes.

### VP-2: The header button and the ⋯ menu (AC8, AC9 for the tooltips)

- **Preconditions:** Vitest for `useTicketActions`; `diskette serve` on this repo; DEV-0033 and DEV-0022 (no documents).
- **Expectations:** the header shows "Read the spec" for DEV-0033 (pressed while the spec is open) and not for DEV-0022; no copy file path or copy link buttons remain in the header. The ⋯ menu offers Copy link and Copy file path, then Archive and Delete permanently for a writer; a viewer without write access gets the menu with the two copy items.
- **Verified when:** the unit tests and the Manual steps pass.

### VP-3: Keys in the ticket drawer (AC3 to AC7, AC9)

- **Preconditions:** Vitest for `useDrawerShortcuts`; `diskette serve` on this repo with Sort set to Manual; DEV-0010 open (the Done column reads DEV-0009, DEV-0010, DEV-0002 in manual order).
- **Expectations:** `j` opens DEV-0002 and `k` DEV-0010 again; `r`, `1` and `2` toggle the spec and the plan; `e`, `m`, `a`, `p`, `l` open the description editor, the Status, Assignee and Priority menus and the labels popover; `y` and `Shift+Y` copy; `.` opens the ⋯ menu; Escape closes the document, then the ticket. With a document covering the ticket at 900 px, a field key closes the document first. Nothing runs while typing, with Ctrl, Cmd or Alt, or with a dialog, menu or popover open. Write keys do nothing without write access. Tooltips name the keys and rows show their number on hover.
- **Verified when:** the unit tests and the Manual steps pass.
