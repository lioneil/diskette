---
title: Search the keyboard shortcuts and lay their groups out in columns
type: feature
priority: Low
assignee: lioneil
reporter: lioneil
labels: [web]
points: 5
created: 2026-11-05T17:13:10+08:00
updated: 2026-12-26T09:54:58+08:00
rank: 19976
sprint: SPRINT-0011
---

The Keyboard shortcuts dialog gets a search field that filters the list as the user types, a wider dialog, and its groups in CSS columns, so the whole list fits on one screen and a shortcut is found by name. Requested by the user on 2026-11-05 during DEV-0105, which gives the dialog its flush header.

### Need / Pain / Gain

`ShortcutsModal.vue` shows four groups (On the board, Go to, On the Planning page, In the ticket drawer) in one 480px column, so the list scrolls and a user who wants one shortcut reads through all of them. A search field and a wider layout in columns show the whole list at once on a desktop and narrow it to the matches.

### Business Value

Users find a shortcut in a second or two, which makes the keyboard the faster way to use the board.

### User Story

As someone who uses the board with the keyboard, I want to search the shortcuts and see every group at once, so that I find the key I need without scrolling.

### Acceptance Criteria

1. [ ] **Given** the board at 1440 px, **when** the user presses `?`, **then** Keyboard shortcuts opens with the search field focused and the groups laid out in columns, with no group split across two columns and no scroll at the default list.
2. [ ] **Given** the dialog is open, **when** the user types `sprint`, **then** only the rows whose label or keys match stay, each group with no match is hidden, and the matched text is marked in each row.
3. [ ] **Given** a search with no match, **then** the dialog shows "No shortcut matches “<text>”." and a screen reader hears it.
4. [ ] **Given** text in the search field, **when** the user presses Escape, **then** the field clears; a second Escape closes the dialog.
5. [ ] **Given** a phone at 390 px, **then** the dialog is the bottom sheet with the search field at the top and one column of groups.
6. [ ] **Given** a viewer without write access, **then** the list and the search show only the shortcuts that viewer can use, as `visibleGroups(canWrite)` does today.

### Feature checklist

#### Settings entry

N/A

#### Keyboard shortcut

Unchanged: `?` opens the dialog, as listed in `useShortcutTable.js` (the `shortcuts` action). The search field takes the focus when the dialog opens, in place of the close button.

#### Context menu entry

N/A

#### Keyboard navigation

The focus starts in the search field. Tab moves to the close button and back, since the list holds no control. Typing filters at once, Escape clears the field when it holds text and closes the dialog when it is empty, and the focus stays in the field while the list changes.

#### Accessibility

The field is `SearchInput` with the label "Search shortcuts" and the placeholder "Search by name or key". A polite live region announces the number of matching shortcuts after typing pauses, and the empty state. Each group keeps its heading and its `aria-labelledby`. The marked text uses `mark` with the accent color, readable in both themes, and nothing animates as rows filter.

#### Components and styling

Reuses the `Modal` family with the flush header, `SearchInput`, `SectionLabel`, `Kbd`, and the `DescriptionList` family that DEV-0109 builds for this dialog. Needs a new layout primitive in `components/containers/` for CSS multi-column flow (working name `Columns`, with a `count` or minimum column width prop), because `Grid` lines the groups up in rows and leaves gaps under the short ones. The primitive goes to `codrasil/coding` first and comes back through `install.sh`. The dialog's width becomes a `max-width` prop value (about 760px, settled in the mockup). The mockup is approved before the UI is built.

#### Responsive layout

At 1440 px, two or three columns at the dialog's width with no scroll for the default list. At 390 px, the bottom sheet with one column and the search field fixed above the list, and no sideways scroll.

#### Read-only board

A viewer without write access sees and searches only the shortcuts marked for every viewer; the rows marked `write: true` stay hidden, as today. The server is not involved.

#### Empty, loading and error states

Empty: "No shortcut matches “<text>”." No loading or error state, since the list is local data. No toast.

#### Live updates

N/A: the list is static data in the web bundle.

#### CLI, MCP and API parity

Browser only: the shortcuts are the web board's keys, and the CLI, MCP and `/api/v1` have no keyboard.

#### Bulk operations

N/A: the dialog lists keys and has nothing to select.

#### Documentation

The wiki page on the board's keyboard shortcuts, if one exists, mentions the search; otherwise none.

### Out of Scope

- Changing a shortcut's key or adding a shortcut.
- Running a shortcut from the dialog: the command palette does that.

### Additional Information

- Where: `web/src/components/shortcuts/ShortcutsModal.vue`; `web/src/composables/useShortcutTable.js` (`visibleGroups`).
- Related: DEV-0109 rebuilds this dialog's markup on `DescriptionList` and must merge first; DEV-0105 gives it the flush header.
- Open question: the column count and the dialog width, settled in the mockup.
