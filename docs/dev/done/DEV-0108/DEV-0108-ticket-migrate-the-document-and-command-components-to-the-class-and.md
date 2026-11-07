---
title: Migrate the document and command components to the class and layout rules
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 8
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-08T01:06:31+08:00
links: {blocks: [DEV-0113]}
sprint: SPRINT-0003
rank: 3072
resolved: 2026-11-08T01:06:31+08:00
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document, section "Molecule audit: primitives, atoms and repeated markup", subsection "Per ticket". The shared components used here are built in DEV-0117, which blocks this ticket.

### Scope

- Files: `components/document/` (5 files: `DocSection.vue`, `DocumentDrawer.vue`, `Markdown.vue`, `MarkdownWindow.vue`, `OutlineRail.vue`) and `components/command/` (3 files: `CommandPalette.vue`, `CommandPaletteDialog.vue`, `CommandPaletteTrigger.vue`), including the `:deep()` rules for `Markdown.vue`.
- Raw elements by rule: `vue/no-restricted-html-elements` 41 (`document/` 21, `command/` 20, all layout kind). 7 elements the lint does not report: `mark` 3 (`CommandPaletteDialog.vue:74,103,109`, which become `HighlightedText`), `p` 2, `h2` 1, `b` 1 (`OutlineRail.vue:28`, which becomes `strong`). `local/no-unstyled-class` 18 (`document/` 10, `command/` 8). `local/class-name-prefix` 325 (`document/` 243, `command/` 82). `local/no-shared-class` 3 (`CommandPaletteDialog.vue` 1, `CommandPaletteTrigger.vue` 2).
- Classes that duplicate a primitive, to drop for `Flex`, `Grid`, `Block` or `List` props: 15 rules (`document/OutlineRail.vue:54,64,93,123,133`, `document/DocSection.vue:50,65`, `document/DocumentDrawer.vue:170,180,190`, `command/CommandPaletteTrigger.vue:21,48`, `command/CommandPaletteDialog.vue:137,165,190`), 10 with off-scale gaps to round (`OutlineRail.vue:54,64,93,123,133`, `DocSection.vue:65`, `DocumentDrawer.vue:180,190`, `CommandPaletteTrigger.vue:48`, `CommandPaletteDialog.vue:165`), 3 that use `Flex` `inline`. `document/Markdown.vue:89,105` style third-party output through `:deep()` and stay. The full table is in the analysis section "Classes that duplicate a primitive".
- Classes that restyle an atom, to drop: 13 (`.dialog`, `.backdrop`, `.dialog-head`, `.dialog-foot` and `.field-text` 7 in `CommandPaletteDialog.vue:137,142,148,151,207,210,219`, `.kbd` 3 in `CommandPaletteDialog.vue:171` and `CommandPaletteTrigger.vue:59,70`, `.dock-panel` 3 in `DocumentDrawer.vue:128,136,324`). The dialog rules go with the `Modal` `maxWidth` from DEV-0119 and the `flush` and motion props from DEV-0105; `.dock-panel` goes with `DrawerPanel` and `DrawerHeader`.
- Components built here: `KeyHint` (`controls/`, slot `keys`, default slot label; `CommandPaletteDialog.vue:126` to `:129`, 4 times) and `HighlightedText` (`controls/`, prop `parts` of `{ text, mark }`; `CommandPaletteDialog.vue:74,103,109`).
- Shared components used: `KeyCombo` (`CommandPaletteDialog.vue:78`), `TicketLine` (`:93`), `ColumnStatus` (`:114`), `EmptyMessage` (`:85,118,121`), `DrawerHeader` and `DrawerBody` (`DocumentDrawer.vue:66,105`), `SheetGrabber` (`DocumentDrawer.vue:65`), `CloseButton` (`DocumentDrawer.vue:93`), `Banner` or `InfoNote` (`DocumentDrawer.vue:109`), `ModalBody` and the `Modal` size props (`CommandPaletteDialog.vue`).
- References a rename must update, with file:line: `composables/useOutline.js:30,56` (`.dk-md`), `useMarkdown.js:144,193,201` (classes `dk-inert-link`, `mermaid` and `dk-diagram-note` created in script and styled by `:deep()` in `Markdown.vue`), `useCoverFocus.js:20` (`h2.dk-document-title`, changed together with DEV-0107's `:16`), `styles/app.css:90` to `:95` (`.dk-palette .dialog.palette` in the reduced-motion block), `:98` to `:101` (`.dk-document-swap-*`, `.dk-outline-pop`), `:107` and `:111` (`.dk-hint`, changed together with DEV-0118). Tests that build fixtures with these classes: `useOutline`.
- Before and after for the user's approval: every visible change from rounding an off-scale gap in `OutlineRail`, `DocSection`, `DocumentDrawer`, `CommandPaletteTrigger` and `CommandPaletteDialog` to the nearest step of the gap scale (`x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px; a tie rounds up; a two-value gap becomes nested `Flex` elements), shown as screenshots of the outline rail, the document drawer and the command palette before it is built.
- Document props and emits with JSDoc.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** in the files above, `vue/no-restricted-html-elements`, `local/no-unstyled-class`, `local/class-name-prefix` and `local/no-shared-class` report nothing with suppressions ignored, no class rule duplicates a primitive or an atom, native elements are only the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a`, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks as before apart from the before-and-after changes the user approved.
