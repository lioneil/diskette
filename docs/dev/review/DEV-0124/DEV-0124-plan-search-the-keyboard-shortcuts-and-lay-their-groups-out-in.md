# Search the keyboard shortcuts

**Goal:** a search field, a wider dialog and columns for the Keyboard shortcuts list.

## Code grounding

- Modify: `web/src/components/shortcuts/ShortcutsModal.vue`: the dialog alone, at 1080 px, with `ShortcutsList` inside.
- Create: `web/src/components/shortcuts/ShortcutsList.vue`: the field and the groups. The dialog mounts it on each opening, so a search ends with it.
  - Reuse: `SearchInput`, `ModalBody` and `EmptyMessage`.
- Create: `web/src/components/shortcuts/ShortcutGroup.vue`: one titled group, the markup `ShortcutsModal.vue` had.
  - Reuse: `DescriptionList`, `SectionLabel`, `HighlightedText` and `KeyCombo`.
- Create: `web/src/components/containers/Columns.vue`: an atom that spreads `makeLayoutProps`, as `Grid.vue` does, with `count` and `minWidth`. The class `columns` was not in use.
- Create: `web/src/composables/useShortcutsList.js`: the query, the rows and the announcement, which mirrors `useBoardFilterAnnouncement`.
- Create: `web/src/composables/useHeldHeight.js`: the list's height while a search is typed.
- Create: `web/src/composables/useTextMatches.js`: `parts`, moved out of `useTicketSearch.js`, which still returns it.
- Modify: `web/src/composables/useEscapeClose.js` and `web/src/components/controls/SearchInput.vue`: Escape clears a field that holds text. No other dialog has a clearable field outside a menu, which `useEscapeClose` already passes over.
- Modify: `web/src/components/controls/HighlightedText.vue` (`makeColorProps`), `web/src/components/display/KeyCombo.vue` (`marked`, the matched keys) and `Kbd.vue` (`makeColorProps`): each default keeps the present callers as they are.
- Tests: none. No case of Testing effort applies, and `web/tests/ShortcutsModal.test.js` keeps passing.
- Layers: web only. No wiki page describes the board's shortcuts.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-1 to AC-8 | VP-1 | Task 1, Manual steps 1 to 7 |

## Phase 1: The search

### Task 1: The field, the columns and the matches

**Kind:** peripheral (a list of static data)
**Breaking cases:** `ctrl+p` (targets a search that reads the plus sign as text); Escape with text over an open drawer (targets a key that closes more than the field)

- [x] **Step 1: Build the list, the columns and the search.** `Covered by: Manual steps 1 to 7.`

### Testing

- [x] **Unit** · N/A: see Tests under Code grounding.
- [x] **Feature** · N/A: the Manual runs the built board.
- [x] **Verification** · VP-1. Driven 2026-12-26 in headless Chrome on a scratch project: every step holds.

##### Manual *(covers VP-1)*

1. At 1440 by 900 px, press `?`. Expect the focus in the empty field, three columns, no group split and no scroll.
2. Type `sprint`. Expect Plan a sprint and Change the sprint, the word marked in each, the dialog in the same place, and "2 shortcuts match" announced.
3. Type `ctrl+p`, then `shift p`, `g t`, `escape` and `arrow`. Expect the rows with those keys, their caps marked, and only Open Tickets for `g t`.
4. Type `zzz`. Expect `No shortcut matches “zzz”.`, announced too. Press Escape, and expect the full list with the focus in the field. Press Escape again, and expect the dialog to close. Escape on the Clear search button clears the field too.
5. Open a ticket, press `?`, type and press Escape twice. Expect the drawer to stay open.
6. Narrow the window to 900 px. Expect two columns.
7. At 390 px, expect the bottom sheet, one column and no sideways scroll. Repeat step 2 in each theme.

## User Testing Guide

*Rehearsed 2026-12-26: driven once in headless Chrome on a scratch project, 0 steps corrected and re-driven.*
*Needs you: nothing.*

### Walkthrough *(covers VP-1)*

1. On the board, press `?`. Expect the search field focused and every group visible in columns.
2. Type `sprint`. Expect Plan a sprint and Change the sprint, with the word marked.
3. Replace it with `ctrl+p`. Expect Search tickets and Run a command, with the matching keys marked.
4. Replace it with `zzz`. Expect `No shortcut matches “zzz”.`
5. Press Escape. Expect the whole list again. Press Escape again, and expect the dialog to close.
