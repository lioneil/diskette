---
title: Migrate the ticket body, links, comments and notices to the class and layout rules
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 8
parent: DEV-0094
created: 2026-11-04T15:55:34+08:00
updated: 2026-11-08T21:04:39+08:00
links: {blocks: [DEV-0113]}
sprint: SPRINT-0003
rank: 7168
resolved: 2026-11-08T21:04:39+08:00
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document, section "Molecule audit: primitives, atoms and repeated markup", subsection "Per ticket". Split from DEV-0107: this ticket migrates the body, links, comments and notices of `components/ticket/`, DEV-0107 the drawer and field components. The shared components used here are built in DEV-0117, which blocks this ticket.

### Scope

- Files (8 in `components/ticket/`): `BodyEditor.vue`, `TicketLinks.vue`, `TicketComments.vue`, `CommentItem.vue`, `ConflictNotice.vue`, `AddDocumentModal.vue`, `CliHint.vue`, `SectionEmpty.vue`.
- Raw elements by rule: `vue/no-restricted-html-elements` 50 (`BodyEditor` 17, `TicketLinks` 14, `ConflictNotice` 9, `AddDocumentModal` 4, `CommentItem` 3, `TicketComments` 2, `CliHint` 1, `SectionEmpty` 0; layout kind). 14 elements the lint does not report: `p` 7 (`AddDocumentModal` 3, `TicketLinks` 2, `CliHint` 1, `SectionEmpty` 1), `code` 2, `h5` 1, `em` 1, `b` 2, `time` 1. The text elements stay as decision 2 allows, `b` becomes `strong` or `AvatarLabel`, `time` becomes `RelativeTime`, and `h5` with `em` becomes `SectionHeader`.
- Lint counts: `local/no-unstyled-class` 19, `local/class-name-prefix` 270, `local/no-shared-class` 1 (`CommentItem.vue`).
- Classes that duplicate a primitive, to drop for `Flex`, `Grid`, `Block` or `List` props: 24 rules (`AddDocumentModal.vue:63,73,97`, `BodyEditor.vue:322,339,343,380,408,513,517,554`, `CommentItem.vue:32,41`, `ConflictNotice.vue:71`, `TicketComments.vue:32,37`, `TicketLinks.vue:156,166,176,193,205,214,239,281`), 12 with off-scale or two-value gaps to round, 3 that use `Flex` `inline`. `CommentItem.vue:32` and `TicketLinks.vue:193` use the `Grid` `template` prop. `BodyEditor.vue:513` styles Tiptap's task list through `:deep()` and stays. The full table is in the analysis section "Classes that duplicate a primitive".
- Classes that restyle an atom, to drop: 11 (`.tab` 4 in `BodyEditor.vue:388,395,399,404`, `.input` 4 in `BodyEditor.vue:426,568`, `AddDocumentModal.vue:107` and `TicketLinks.vue:261`, `.field` 2 in `AddDocumentModal.vue:102` and `BodyEditor.vue:423`, `.avatar` 1 in `CommentItem.vue:37`). Use `Tabs` for the segmented control at `BodyEditor.vue:135`, `TextField` `size`, the field atoms from DEV-0104 and `Avatar` `size`.
- Shared components used: `Banner` (`ConflictNotice.vue:25,44` with `inset` and `role="status"`, `BodyEditor.vue:172`), `Banner` or `InfoNote` (`CliHint.vue:6`), `TicketLine` (`TicketLinks.vue:77,140`), `ColumnStatus` (`TicketLinks.vue:82,144`), `CloseButton` (`TicketLinks.vue:86`), `SelectButton` (`TicketLinks.vue:104`), `EmptyMessage` (`SectionEmpty.vue` replaced, `TicketLinks.vue:148`), `Popover` (`BodyEditor.vue:155`), `Tabs` (`BodyEditor.vue:135`), `AvatarLabel` (`CommentItem.vue:17`), `ModalBody` (`AddDocumentModal.vue:16`), `SectionHeader` and `RelativeTime` from DEV-0107 (`TicketLinks.vue:57`, `CommentItem.vue:21`). The kind list and form rows in `AddDocumentModal.vue` become `Flex` and `Grid columns="2"`.
- References a rename must update, with file:line: `composables/useBodyEditor.js:170` (`.dk-src`), `:239` (`.dk-editable`), `:355,357,381` (`.dk-tb`), `:188` (class `dk-md`), `:365,381` (`[role="tab"]`); `useTicketLinks.js:46,47,50` (`.dk-links`, `.dk-unlink`); `useTitleEdit.js:67` (`.dk-notice`, in `ConflictNotice.vue`); `useOutline.js:35` (`.dk-thread`); `useEditorKit.js:28,30`, `useHints.js:31` and `styles/app.css:107,111` (`.dk-hint`, shared with DEV-0108's `Markdown.vue`, so both change together). Tests that query these classes or build fixtures with them: `useEditorKit`, `useOutline`, `useHints`.
- Before and after for the user's approval: every visible change from rounding an off-scale gap in the files above to the nearest step of the gap scale (`x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px; a tie rounds up; a two-value gap becomes nested `Flex` elements), shown as screenshots of the editor toolbar, the links panel, the comment thread and the notices before it is built.
- Document props and emits with JSDoc.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** in the files above, `vue/no-restricted-html-elements`, `local/no-unstyled-class`, `local/class-name-prefix` and `local/no-shared-class` report nothing with suppressions ignored, no class rule duplicates a primitive or an atom, native elements are only the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a`, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks as before apart from the before-and-after changes the user approved.
