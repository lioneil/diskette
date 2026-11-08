---
title: Migrate the board components and animations to the class and layout rules
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 5
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-08T14:32:42+08:00
links: {blocks: [DEV-0113]}
sprint: SPRINT-0003
rank: 5120
resolved: 2026-11-08T14:32:42+08:00
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document, section "Molecule audit: primitives, atoms and repeated markup", subsection "Per ticket". The shared components used here are built in DEV-0117, which blocks this ticket.

### Scope

- Files: `components/board/` (7 files: `BoardToolbar.vue`, `FilterPopover.vue`, `KanbanBoard.vue`, `KanbanCard.vue`, `KanbanColumn.vue`, `NewTicketModal.vue`, `SortControl.vue`) and `components/animations/FadeTransition.vue`.
- Raw elements by rule: `vue/no-restricted-html-elements` 39 (`span` 21, `div` 16, `section` 1, `form` 1; `board/KanbanCard.vue` 16, `KanbanColumn.vue` 7, `NewTicketModal.vue` 6, `BoardToolbar.vue` 5, `KanbanBoard.vue` 3, `FilterPopover.vue` 1, `SortControl.vue` 1). 2 elements the lint does not report (`p` in `KanbanCard.vue`, `h4` in `KanbanColumn.vue`), which stay as decision 2 allows. `local/no-unstyled-class` 25 (`KanbanCard.vue` 10, `KanbanColumn.vue` 6, `NewTicketModal.vue` 4, `FilterPopover.vue` 2, `SortControl.vue` 2, `BoardToolbar.vue` 1). `local/class-name-prefix` 146 (`board/` 144, `animations/FadeTransition.vue` 2). `local/no-shared-class` 0.
- Classes that duplicate a primitive, to drop for `Flex`, `Grid`, `Block` or `List` props: 8 rules (`board/BoardToolbar.vue:46,55,66`, `KanbanBoard.vue:57`, `KanbanColumn.vue:102`, `NewTicketModal.vue:107,115,120`), 4 with off-scale gaps to round (`BoardToolbar.vue:55,66`, `KanbanColumn.vue:102`, `NewTicketModal.vue:107`). `NewTicketModal.vue:115` is `Grid columns="2"`. The full table is in the analysis section "Classes that duplicate a primitive".
- Classes that restyle an atom, to drop: 7 (`.btn` 4 at `BoardToolbar.vue:76,101` and `KanbanColumn.vue:123,126`, `.badge` at `FilterPopover.vue:43`, `.select` and `.input` at `NewTicketModal.vue:120,137`). They go with `Button` `size` (DEV-0103, already built: the filter menus, sort button and Clear are `size="small"`), `Badge` and `SelectButton` (DEV-0117) and `TextField` `size` (DEV-0104).
- Component built here: `CountStat` (`board/`, props `count` and `label`, slot `icon`; draws icon, count and hidden text; `KanbanCard.vue:38` to `:41` and `:42` to `:45`).
- Shared components used: `ColumnStatus` (`KanbanColumn.vue:45`, `NewTicketModal.vue:82`), `LabelChip` (`KanbanCard.vue:33`), `Avatar` (`KanbanCard.vue:47`), `Badge` (`FilterPopover.vue:34`), `EmptyMessage` (`KanbanColumn.vue:64`), `SelectButton` (`NewTicketModal.vue:73`), `VisuallyHidden` (`KanbanCard.vue:40,44`), `ModalBody tag="form"` (`NewTicketModal.vue:34`), `Flex tag="section"` for `KanbanColumn.vue:43`.
- References a rename must update, with file:line: `composables/useBoardScroll.js:19,54,71,75,76,82,85` (`.kcard`, `.kcol`, `.kcol:not(.collapsed)`; `:27` reads `.dk-drawer` and is DEV-0107's), `useCardMoveKeys.js:54,65`, `useLaneSortable.js:60,61,62` (classes `dk-ghost`, `dk-chosen`, `dk-drag`) with `styles/app.css:117,123,126,131,135`. `kcard` and `kcol` are vendored Imago rules, so the rename and the script selectors move in one change (`data-code` and `data-column` already exist). Tests that query these classes: `KanbanColumn`.
- Before and after for the user's approval: every visible change from rounding an off-scale gap in `BoardToolbar`, `KanbanColumn` and `NewTicketModal` to the nearest step of the gap scale (`x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px; a tie rounds up; a two-value gap becomes nested `Flex` elements), shown as screenshots of the board toolbar, a column footer and the new ticket modal before it is built.
- Document props and emits with JSDoc.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** in the files above, `vue/no-restricted-html-elements`, `local/no-unstyled-class`, `local/class-name-prefix` and `local/no-shared-class` report nothing with suppressions ignored, no class rule duplicates a primitive or an atom, native elements are only the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a`, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks as before apart from the before-and-after changes the user approved.
