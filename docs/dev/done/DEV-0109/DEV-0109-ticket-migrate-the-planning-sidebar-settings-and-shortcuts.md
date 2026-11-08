---
title: Migrate the planning, sidebar, settings and shortcuts components to the class and layout rules
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 8
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-08T12:13:24+08:00
links: {blocks: [DEV-0113, DEV-0124]}
sprint: SPRINT-0003
rank: 4096
resolved: 2026-11-08T12:13:24+08:00
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document, section "Molecule audit: primitives, atoms and repeated markup", subsection "Per ticket". The shared components used here are built in DEV-0117, which blocks this ticket.

### Scope

- Files: `components/planning/` (8 files: `BacklogGroup.vue`, `PlanningMainWindow.vue`, `PlanningMatch.vue`, `PlanningRowMenu.vue`, `PlanningRows.vue`, `PlanningRow.vue`, `SprintDialog.vue`, `SprintGroup.vue`), `components/sidebar/Sidebar.vue`, `components/settings/` (`SettingsModal.vue`, `SettingsTrigger.vue`) and `components/shortcuts/` (`ShortcutsModal.vue`, `ShortcutsTrigger.vue`).
- Raw elements by rule: `vue/no-restricted-html-elements` 75 (`planning/` 50: 39 layout and 11 list; `sidebar/` 10; `settings/` 12; `shortcuts/` 3). 32 elements the lint does not report: `settings/` 18 (`code` 5, `dd` 5, `dt` 4, `p` 3, `dl` 1), `planning/` 8, `sidebar/` 3 (`a` 1, `b` 2), `shortcuts/` 3 (`dl`, `dt`, `dd`). The `dl` family becomes `DescriptionList`, `DescriptionTerm` and `DescriptionDetails`, the `b` become `strong` or `AvatarLabel`, the `a` at `Sidebar.vue:59` becomes `NavRow`, and the other text elements stay as decision 2 allows. `local/no-unstyled-class` 25 (`planning/` 18, `sidebar/` 3, `settings/` 3, `shortcuts/` 1). `local/class-name-prefix` 349 (`planning/` 207, `sidebar/` 58, `settings/` 60, `shortcuts/` 24). `local/no-shared-class` 4 (`PlanningMainWindow.vue` 2, `ShortcutsModal.vue` 1, `Sidebar.vue` 1).
- Classes that duplicate a primitive, to drop for `Flex`, `Grid`, `Block` or `List` props: 28 rules, 14 with off-scale or two-value gaps to round, 8 that use `Flex` `inline` (mostly `planning/PlanningRow.vue:140,171,181,185`). `planning/PlanningMainWindow.vue:195` and `planning/PlanningRows.vue:76` become `List`. `planning/PlanningRow.vue:109,127` and `shortcuts/ShortcutsModal.vue:55` use the `Grid` `template` prop; `planning/SprintDialog.vue:87` is `Grid columns="2"`. The full table is in the analysis section "Classes that duplicate a primitive".
- Classes that restyle an atom, to drop: 22 (`.btn` 5 in `settings/SettingsModal.vue:158,162,185` and `planning/SprintGroup.vue:213,217`, `.dialog`, `.backdrop` and `.dialog-body` 9 in `settings/SettingsModal.vue:106,110,170,173,176,179` and `shortcuts/ShortcutsModal.vue:78,81,84`, `.field-text` 2, `.kbd` 2, `.badge` 1, `.section-label` 2, `.input` 1). They go with `Button` `pressed` and `ButtonGroup` (DEV-0106; `Button` `size` is DEV-0103's), the `Modal` props (`maxWidth` from DEV-0119, `flush` and motion from DEV-0105) and the field atoms (DEV-0104).
- Components built here: the `DescriptionList` family (`containers/`, prop `columns`; `settings/SettingsModal.vue:80` to `:94`, `shortcuts/ShortcutsModal.vue:29` to `:40`), `SettingsSection` (`settings/`, props `title` and `text`; `SettingsModal.vue:39,63,75`), `NavRow` (`sidebar/`, props `to`, `href`, `active`, `disabled` and `count`, slot `icon`; `Sidebar.vue:39,48,59,74` and the count spans at `:46,70`) and `PlanningGroupHeader` (`planning/`, props `id`, `title`, `collapsed` and `controls`, slots `sub`, `actions` and `hint`; `SprintGroup.vue:55` to `:76`, `BacklogGroup.vue:32` to `:52`, with the identical `-sub` rules at `SprintGroup.vue:179` and `BacklogGroup.vue:101`).
- Shared components used: `ColumnStatus` (`Sidebar.vue:68`, `PlanningRow.vue:57`), `Badge` (`PlanningMainWindow.vue:103`, `SprintGroup.vue:70,71`), `OverflowButton` (`PlanningRow.vue:72`, `SprintGroup.vue:102`), `AvatarLabel` (`Sidebar.vue:84`), `Avatar` (`PlanningRow.vue:65`), `SheetGrabber` (`Sidebar.vue:37`), `EmptyState` (`PlanningMainWindow.vue:70,78`), `EmptyMessage` (`PlanningRows.vue:37`), `KeyCombo` (`ShortcutsModal.vue:33`), `TicketLine` (`PlanningRow.vue:53`), `ModalBody` (`SettingsModal.vue:38`, `ShortcutsModal.vue:21`, `SprintDialog.vue:46` as `tag="form"`), `VisuallyHidden` (`PlanningRow.vue:62`, `SprintGroup.vue:89`).
- The clear scrim under the ticket drawer, `.dk-planning-scrim` in `PlanningMainWindow.vue` (the `div` in its `Teleport` and its two rules), becomes `Scrim`. `Scrim` gains a clear variant for it: no background, `absolute` over the page at desktop width, and `fixed` below the sheet on a phone.
- References a rename must update, with file:line: `composables/useSidebar.js:49` (`.dk-side a, .dk-side button`) and `:53` (`.dk-side`) with the `.dk-side` rule in `styles/app.css:83`, `usePlanningNavigation.js:21,29`, `usePlanningMotion.js:27,29,30,63`, `usePlanningSortable.js:12,38,39,94,97,98,99,100` (`.dk-planning-row`, `.dk-planning-row-actions` and the classes `dk-planning-arrived`, `-lifted`, `-line`, `-chosen`, `-origin` added from script), `planning/PlanningRows.vue:59` (`.dk-planning-line > *`), `styles/app.css:90` to `:95` (the settings and shortcuts modal classes in the reduced-motion block). Where markup moves to a primitive or atom, select on a `data-` attribute, as `data-row` does. Tests that query these classes or build fixtures with them: `usePlanningSortable`, `usePlanningMotion`, `SettingsModal`, `usePlanningNavigation`, `useShortcutsGo`.
- Before and after for the user's approval: every visible change from rounding an off-scale gap in `planning/`, `settings/`, `shortcuts/` and `sidebar/` to the nearest step of the gap scale (`x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px; a tie rounds up; a two-value gap becomes nested `Flex` elements), shown as screenshots of the planning page, the sidebar, the settings modal and the shortcuts modal before it is built.
- Document props and emits with JSDoc.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

**Done when:** in the files above, `vue/no-restricted-html-elements`, `local/no-unstyled-class`, `local/class-name-prefix` and `local/no-shared-class` report nothing with suppressions ignored, no class rule duplicates a primitive or an atom, native elements are only the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a`, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks as before apart from the before-and-after changes the user approved.
