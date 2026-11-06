---
title: Build the shared molecule components
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 8
parent: DEV-0094
created: 2026-11-04T15:55:34+08:00
updated: 2026-11-06T13:58:18+08:00
links: {blocks: [DEV-0106, DEV-0107, DEV-0118, DEV-0108, DEV-0109, DEV-0110, DEV-0113]}
sprint: SPRINT-0003
resolved: 2026-11-05T21:58:08+08:00
rank: 14336
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the list is the section "Molecule audit: primitives, atoms and repeated markup" in the epic's analysis document, subsection "Repeated markup". Split from DEV-0106: this ticket builds the components that more than one folder uses, and does not convert call sites. Each folder's migration ticket converts its own call sites to them.

### Scope

- Build each component below in its folder. Names use whole words and Vuetify prop vocabulary. Atoms render only the elements the guide allows plus the single native element the control exists for; layout inside them uses `Flex`, `Grid`, `Block` and `List`, and no class repeats what a primitive or an atom does.
- `SheetGrabber`: `controls/`, atom, no props, `aria-hidden` built in. Call sites: `sidebar/Sidebar.vue:37`, `shells/SprintChip.vue:68`, `document/DocumentDrawer.vue:65` and `ticket/ItemDetail.vue:104` (the last two lack `aria-hidden` today), `controls/DropMenu.vue:78`. It replaces the rule at `styles/imago-components.css:483` and the overrides at `Sidebar.vue:105,226`, `DocumentDrawer.vue:177,332`, `ItemDetail.vue:260,359`, `SprintChip.vue:117`, `DropMenu.vue:226`.
- `StatusDot` (`controls/`, atom, prop `color`) and `ColumnStatus` (`board/`, domain molecule, prop `column`, draws the dot and `columnTitle`). Call sites: `sidebar/Sidebar.vue:68`, `planning/PlanningRow.vue:57`, `command/CommandPaletteDialog.vue:114`, `ticket/TicketLinks.vue:82` and `:144`, `board/NewTicketModal.vue:82`, `ticket/TicketMeta.vue:111`, `board/KanbanColumn.vue:45`, `controls/DropMenu.vue:108`.
- `Badge`: `controls/`, atom, prop `variant` (soft), default slot. Call sites: `shells/AppBar.vue:35`, `shells/ReadOnlyBadge.vue:11`, `board/FilterPopover.vue:34`, `shells/SprintDetails.vue:29`, `planning/PlanningMainWindow.vue:103`, `planning/SprintGroup.vue:70` and `:71`, `controls/DropMenu.vue:113` and `:149`, `controls/ConfirmDialog.vue:37`. It absorbs the restyles at `FilterPopover.vue:43` and `PlanningMainWindow.vue:244`.
- `VisuallyHidden`: `controls/`, atom, prop `tag`, default slot. Call sites: `board/KanbanCard.vue:40,44`, `planning/PlanningRow.vue:62`, `planning/SprintGroup.vue:89`, `ticket/TicketTitle.vue:54`, `ticket/FieldChip.vue:30,34`, `shells/LiveRegion.vue:8`.
- `CloseButton`: `controls/`, atom, props `label` and `size`, `Button` attributes pass through. Call sites: `ticket/ItemDetail.vue:130`, `document/DocumentDrawer.vue:93`, `ticket/TicketLinks.vue:86`, `ticket/TicketMeta.vue:242`, `controls/Modal.vue:51`, `controls/SearchInput.vue:50`.
- `OverflowButton`: `controls/`, atom, props `label` and `expanded`, sets `aria-haspopup="menu"`. Call sites: `planning/PlanningRow.vue:72`, `planning/SprintGroup.vue:102`, `ticket/TicketMenu.vue:39`.
- `AvatarLabel`: `controls/`, molecule, props `handle`, `name` and `size`. `Avatar` also gets the nobody fallback when `handle` is empty and a `size` prop. Call sites that draw a label: `sidebar/Sidebar.vue:84` to `:91`, `ticket/TicketMeta.vue:124` and `:175`, `ticket/CommentItem.vue:17`. `planning/PlanningRow.vue:65` and `board/KanbanCard.vue:47` draw the avatar alone and use `Avatar`; `controls/DropMenu.vue:104` takes the nobody fallback.
- `SelectButton`: `controls/`, atom, props `label`, `expanded` and `value`, default slot. Call sites: `board/NewTicketModal.vue:73`, `ticket/TicketLinks.vue:104`. It absorbs the rules at `NewTicketModal.vue:120,137`.
- `EmptyState`: `containers/`, molecule, props `title` and `text`, slots `art` and `actions`. Call sites: `planning/PlanningMainWindow.vue:70` and `:78`, `ticket/ItemDetail.vue:138`.
- `EmptyMessage` (replaces `ticket/SectionEmpty.vue`): `controls/`, molecule, default slot and slot `icon`. Call sites: `command/CommandPaletteDialog.vue:85,118,121`, `board/KanbanColumn.vue:64`, `planning/PlanningRows.vue:37`, `ticket/SectionEmpty.vue:2` (used at `TicketLinks.vue:73` and `ItemDetail.vue:172`), `ticket/TicketLinks.vue:148`, `controls/ConfirmDialog.vue:55`.
- `DrawerHeader` and `DrawerBody`: parts of `DrawerPanel` in `shells/`, molecule, default slots, `DrawerBody` exposes its scroller. Call sites: `ticket/ItemDetail.vue:105` to `:133` and `:136`, `document/DocumentDrawer.vue:66` to `:103` and `:105`. They absorb the rules at `ItemDetail.vue:264,286,290,325,368,371`, so the drawers need no `.drawer-head` or `.drawer-body` restyle.
- `Popover`: `containers/`, molecule, props `open`, `top`, `left`, `above`, `arrow` and `max-height`, default slot, sets one `data-popover` attribute that the composables read (`useFocusTrap.js:25`, `useEscapeClose.js:11`, `useShortcuts.js:75`, `useDrawerShortcuts.js:88`). Call sites: `shells/SprintChip.vue:48` to `:55`, `ticket/TicketMeta.vue:188` to `:197`, `ticket/BodyEditor.vue:155` (`dk-linkpop`).
- `KeyCombo`: `controls/`, molecule, prop `keys` (strings, with `mod`, `then` and `to` tokens). Its token handling is real logic and keeps a unit test; the components in this ticket have no test of their own, since the linters, the type check and the before-and-after screenshots cover their markup. Call sites: `command/CommandPaletteDialog.vue:78` to `:82`, `shortcuts/ShortcutsModal.vue:33` to `:37`.
- `LabelChip`: `ticket/`, domain molecule, prop `label`, `removable`, emits `remove`. Call sites: `board/KanbanCard.vue:33`, `ticket/TicketMeta.vue:146` and `:240`.
- `TicketLine`: `ticket/`, domain molecule, prop `ticket`, slot `end` (type glyph, code, title, `ColumnStatus`). Call sites: `ticket/TicketLinks.vue:77` and `:140`, `command/CommandPaletteDialog.vue:93` to `:114`, `planning/PlanningRow.vue:53` to `:59`.
- `Flex` gets an `inline` boolean prop for the 21 `inline-flex` rules, and `Grid` gets a `template` prop that sets `grid-template-columns` for the grids with unequal columns (`planning/PlanningRow.vue:109,127`, `shells/AppBar.vue:49`, `shortcuts/ShortcutsModal.vue:55`, `ticket/CommentItem.vue:32`, `ticket/TicketLinks.vue:193`) and for the one-cell `inline-grid` at `shells/LiveStatus.vue:25`. Both props are noted for `codrasil/coding` in the analysis.
- `Banner` gets an `inset` variant (`ticket/ConflictNotice.vue:61`) and a `role` prop (it fixes `role="alert"` today, and `ticket/ConflictNotice.vue:25` and `ticket/BodyEditor.vue:172` need `role="status"`). The second banner shape, `info-note` at `document/DocumentDrawer.vue:109` and `ticket/CliHint.vue:6`, becomes a `Banner` variant or one `InfoNote`, decided in this ticket.
- The shared components are the vendored Imago rules' new home: each one carries the rules it replaces, so `styles/imago-components.css` shrinks as they land. The selectors the composables read (`.mi`, `.dk-menu`, `.dk-pop`, `.dk-linkpop`) move to `data-` attributes in the same change, with the file:line list in the analysis section "Classes read from JavaScript and global CSS".
- Any visible change gets a before and after the user approves before it is built. Gaps round to the nearest step of the gap scale (`x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px), and a tie rounds up.
- Add JSDoc to each prop and emit, and prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** every component above exists in its folder with its props and slots, `KeyCombo`'s token handling has a passing test, `Flex` takes `inline`, `Grid` takes `template`, `Banner` takes `inset` and `role`, the new files report nothing under `vue/no-restricted-html-elements`, `local/no-unstyled-class`, `local/class-name-prefix` and `local/no-shared-class` with suppressions ignored, no class rule in them duplicates a primitive or an atom, native elements in them are only the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a` (plus the one element an atom exists for), `npm run lint` and the web tests pass, and the board looks as before apart from the before-and-after changes the user approved. The call sites stay as they are until their folder's ticket converts them.
