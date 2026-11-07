---
title: Migrate the ticket drawer and field components to the class and layout rules
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 8
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-07T16:38:20+08:00
links: {blocks: [DEV-0113, DEV-0118]}
sprint: SPRINT-0003
rank: 2048
resolved: 2026-11-07T16:38:20+08:00
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document, section "Molecule audit: primitives, atoms and repeated markup", subsection "Per ticket". Split with DEV-0118: this ticket migrates the drawer and field components, DEV-0118 the rest of `components/ticket/`. The shared components used here are built in DEV-0117, which blocks this ticket.

### Scope

- Files (8 in `components/ticket/`): `ItemDetail.vue`, `TicketMeta.vue`, `FieldChip.vue`, `TicketTitle.vue`, `TicketMenu.vue`, `TicketOffline.vue`, `TypeGlyph.vue`, `PriorityMark.vue`.
- Raw elements by rule: `vue/no-restricted-html-elements` 52 (`TicketMeta` 27, `ItemDetail` 15, `FieldChip` 4, `TicketTitle` 2, `PriorityMark` 2, `TicketOffline` 1, `TypeGlyph` 1, `TicketMenu` 0; layout kind). 12 elements the lint does not report: `p` 3 (`ItemDetail` 2, `TicketMeta` 1), `h5` 2, `em` 2, `h2` 1, `time` 2 (`TicketMeta.vue:176,179`), `p` 2 in `TicketOffline`. The text elements stay as decision 2 allows, `time` becomes `RelativeTime`, and the three `h5` with their `em` become `SectionHeader`.
- Lint counts: `local/no-unstyled-class` 20, `local/class-name-prefix` 243, `local/no-shared-class` 4 (all in `TicketMeta.vue`).
- Classes that duplicate a primitive, to drop for `Flex`, `Grid`, `Block` or `List` props: 19 rules (`FieldChip.vue:82,124`, `ItemDetail.vue:264,271,290,300,319`, `PriorityMark.vue:26`, `TicketMeta.vue:268,277,325,334,355,375,381,387,392`, `TicketOffline.vue:16`, `TypeGlyph.vue:17`), 11 with off-scale or two-value gaps to round, 6 that use `Flex` `inline`. The full table is in the analysis section "Classes that duplicate a primitive".
- Classes that restyle an atom, to drop: 19 (`.drawer-head`, `.drawer-body` and `.dock-panel` 10 in `ItemDetail.vue:209,223,264,286,290,325,335,355,368,371`, `.avatar` 4 in `TicketMeta.vue:310,316,339,345`, `.input` 3 in `TicketMeta.vue:372` and `TicketTitle.vue:92,103`, `.field*` 2 in `TicketTitle.vue:87,97`). Use `DrawerHeader` and `DrawerBody`, `Avatar` `size`, `TextField` `size` and the field atoms from DEV-0104. `TicketTitle.vue:92` also sets `height: auto` and `padding-block: 9px`, so the title field takes the heading's font, and `TextField` `size` covers it.
- Shared components used: `ColumnStatus` (`TicketMeta.vue:111`), `LabelChip` (`TicketMeta.vue:146,240`), `CloseButton` (`ItemDetail.vue:130`, `TicketMeta.vue:242`), `OverflowButton` (`TicketMenu.vue:39`), `AvatarLabel` (`TicketMeta.vue:124,175`), `Popover` (`TicketMeta.vue:188`), `EmptyState` (`ItemDetail.vue:138`), `EmptyMessage` (`ItemDetail.vue:172`), `Banner` (`ItemDetail.vue:144`), `SheetGrabber` (`ItemDetail.vue:104`), `DrawerHeader` and `DrawerBody` (`ItemDetail.vue:105` to `:136`), `VisuallyHidden` (`TicketTitle.vue:54`, `FieldChip.vue:30,34`). `Flex` `inline` for `FieldChip`, `PriorityMark`, `TypeGlyph` and the `TicketMeta` slots.
- Components built here: `SectionHeader` (`ticket/`, props `title` and `count`, slot `actions`; `ItemDetail.vue:157,175`, `TicketLinks.vue:57`) and `RelativeTime` (`controls/`, prop `iso`, draws `time`, `datetime` and a formatted `title`; `TicketMeta.vue:176,179`, `ticket/CommentItem.vue:21`).
- References a rename must update, with file:line: `composables/useTicketFields.js:190,193` (classes `dk-overdue` and `dk-labs` on the field chips), `useCoverFocus.js:16` (`.dk-ticket-view`; `:20` `h2.dk-document-title` is DEV-0108's, so both change together), `useBoardScroll.js:27` (`.dk-drawer`), and the tests that query these classes (`useCoverFocus`).
- Before and after for the user's approval: every visible change from rounding an off-scale gap in `FieldChip`, `ItemDetail`, `PriorityMark` and `TicketMeta` to the nearest step of the gap scale (`x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px; a tie rounds up; a two-value gap becomes nested `Flex` elements), shown as screenshots of the drawer and its field chips before it is built.
- Document props and emits with JSDoc.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** in the files above, `vue/no-restricted-html-elements`, `local/no-unstyled-class`, `local/class-name-prefix` and `local/no-shared-class` report nothing with suppressions ignored, no class rule duplicates a primitive or an atom, native elements are only the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a`, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks as before apart from the before-and-after changes the user approved.
