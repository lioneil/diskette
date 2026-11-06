---
title: Migrate controls, shells and layouts to the class and layout rules
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 8
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-06T13:58:17+08:00
links: {blocks: [DEV-0107, DEV-0108, DEV-0109, DEV-0110, DEV-0113, DEV-0118]}
sprint: SPRINT-0003
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. The audit behind the numbers is the epic's analysis document, section "Molecule audit: primitives, atoms and repeated markup", subsection "Per ticket". The shared components this ticket's call sites use are built in DEV-0117, which blocks this ticket; this ticket migrates `controls/`, `shells/` and `layouts/` and converts their call sites.

### Scope

- Files: `components/controls/` (17 files), `components/shells/` (12 files), `layouts/default.vue`, and the files DEV-0134 moved out of `controls/` that still have reports: `containers/Chip.vue`, `containers/DropMenu.vue`, `feedback/Banner.vue`, `feedback/ConfirmDialog.vue`, `feedback/InfoNote.vue`, `feedback/SkeletonLines.vue`, `feedback/Toaster.vue`, `display/SectionLabel.vue` and `images/Avatar.vue`. `containers/Popover.vue` joins them for its one `local/molecule-elements` report.
- `local/molecule-elements` (added by DEV-0134): 41 suppressed reports in these files (`ConfirmDialog` 15, `DropMenu` 10, `Avatar` 3, `Toaster` 3, `Chip` 2, `TextField` 2, and one each in `Popover`, `ControlLabel`, `ControlSelection`, `SelectButton`, `TextArea`, `InfoNote`). Open: whether `ControlLabel` becomes an atom (its asterisk a native `span`) or molecules may render `label`.
- Class names take the component's name and spell out whole words; layout uses the primitives; styles are scoped.
- Move the vendored Imago rules from `src/styles/imago-components.css` into the controls that use them.
- Raw elements by rule: `vue/no-restricted-html-elements` 28 (`shells/` 24, `layouts/default.vue` 4, all layout kind) and 0 in `controls/`; 7 elements the lint does not report (`h1` 1, `h2` 1, `p` 3, `b` 2), which stay as the text elements decision 2 allows, except `b`, which becomes `strong` or the `AvatarLabel` markup. `local/no-unstyled-class` 9. `local/class-name-prefix` 381 (271 in `controls/`, 110 in `shells/`; 51 of the `controls/` reports are in `TextField`, `TextArea`, `SearchInput`, `RadioOption` and `Modal`, which DEV-0104 and DEV-0105 clear). `local/no-shared-class` 4 (`containers/DropMenu.vue` 1, `controls/SearchInput.vue` 3, the latter cleared by DEV-0104). `local/import-direction` 0 (DEV-0102 cleared it).
- Classes that duplicate a primitive, to drop for `Flex`, `Grid`, `Block` or `List` props: 16 rules, 5 with off-scale or two-value gaps to round: `shells/AppBar.vue:49,62,69,73`, `shells/PageHeader.vue:29,40`, `shells/SprintDetails.vue:41,46,79`, `shells/SprintProgress.vue:34,60`, `shells/LiveStatus.vue:25`, `shells/ReadOnlyBadge.vue:21`, `layouts/default.vue:50,58,65`. `shells/AppBar.vue:49` and `shells/LiveStatus.vue:25` use the `Grid` `template` prop; `shells/AppBar.vue:73` and `shells/ReadOnlyBadge.vue:21` use `Flex` `inline`. `shells/Flex.vue` is already replaced by `containers/Flex.vue` (DEV-0101), and its callers at `sidebar/Sidebar.vue:38,58` already use `tag`. The full table is in the analysis section "Classes that duplicate a primitive".
- Classes that restyle an atom, to drop: 2 (`shells/SprintProgress.vue:44,48`, the `.bar`). Build `ProgressBar` for it, and the `Button` `pressed` prop and a `ButtonGroup` that the later tickets need (`board/BoardToolbar.vue:76,101`, `settings/SettingsModal.vue:158,162,185`). `Button` already has `size` (`x-small`, `small`, `default`, `large`, `x-large`) and `icon` from DEV-0103: the app bar's buttons are `size="x-small"`, and the board header's filter menus, sort button and Clear are `size="small"`.
- Shared components used, from DEV-0117: `Flex` for `AppBar`, `PageHeader`, `SprintDetails`, `SprintProgress`, `layouts/default.vue` (`Block tag="main"`); `Badge` for `shells/AppBar.vue:35`, `shells/ReadOnlyBadge.vue:11`, `shells/SprintDetails.vue:29`, `containers/DropMenu.vue:113,149`, `feedback/ConfirmDialog.vue:37`; `SheetGrabber` for `shells/SprintChip.vue:68` and `containers/DropMenu.vue:78`; `Popover` for `shells/SprintChip.vue:48`; `VisuallyHidden` for `shells/LiveRegion.vue:8`; `StatusDot` and `Avatar` for `containers/DropMenu.vue:108,104`; `CloseButton` for `controls/Modal.vue:51`; `EmptyMessage` for `feedback/ConfirmDialog.vue:55`; `DrawerHeader` and `DrawerBody` as parts of `shells/DrawerPanel.vue`.
- References a rename must update, with file:line: `composables/useSidebar.js:55` (the app bar toggle, `.dk-bar button[aria-label="Toggle sidebar"]`, from `shells/AppBar.vue:25`), `useFocusTrap.js:25`, `useEscapeClose.js:11`, `useShortcuts.js:75`, `useDrawerShortcuts.js:88` (`.dk-menu`, `.dk-pop`, `.dk-linkpop`, which become the `Popover` `data-popover` attribute), `useDropMenu.js:117,121` (`.mi`), `useDrawerStack.js:145,157,225` with `styles/app.css:20` (`body.dk-resizing`), `styles/imago-components.css:483`, `styles/app.css:98` to `:101` (reduced-motion overrides naming `.dk-copy .i` and others), and the `.dk-fi` restyles at `sidebar/Sidebar.vue:119` and `planning/PlanningMainWindow.vue:253` that the illustrations define. Tests that query these classes: `useDrawerStack`, `PageHeader` and the others listed in the analysis section "Classes read from JavaScript and global CSS".
- Before and after for the user's approval: every visible change from rounding an off-scale gap (`shells/PageHeader.vue:40`, `shells/ReadOnlyBadge.vue:21`, `shells/SprintDetails.vue:41`, `shells/SprintProgress.vue:34,60`) to the nearest step of the gap scale (`x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px; a tie rounds up; a two-value gap becomes nested `Flex` elements), shown as screenshots of the app bar, page header, sprint details and sprint progress before it is built.
- Document props and emits with JSDoc.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`, so the rules guard them from then on.

### Decisions (2026-11-06)

- DEV-0134 comes first: it moves the generic components into folders by purpose and makes a component's tier a matter of its imports. Atoms render native elements only; molecules compose atoms and the allowed natives; organisms (`AppBar`, `PageHeader`, `SprintDetails` and the other shells) render no native element and write no bespoke override class. The file paths in this ticket change with that move, and the estimate is redone after it.
- Atoms and molecules this ticket needs are built here: `Toolbar` in `containers/` for the app bar, page header and sprint details strips, `Divider` for the `DropMenu` separator, and the molecules the app bar splits into (the sidebar toggle, the brand, the version, the sprint, notification, shortcuts and user menus).
- A two-value gap that only differs when a row wraps takes the one column value: `PageHeader`'s row becomes 12px and `SprintProgress`'s numbers 8px, so wrapped lines move 4px further apart. The before and after screenshots show it.
- `ConfirmDialog`'s illustration restyles (`:deep(.dk-fi)`, `.ink`, `.tint`) are cleared by DEV-0111, which converts the illustrations to `--illustration-ink` and `--illustration-tint`.
- Open: whether the board's filter and sort triggers keep their grey fill while their menu is open (`aria-expanded`) or take the `pressed` accent.
- The call site inventory is `progress/DEV-0106-inventory.md` (gitignored); its paths predate DEV-0134.

**Done when:** in the files listed under Scope, `vue/no-restricted-html-elements`, `local/molecule-elements`, `local/no-unstyled-class`, `local/class-name-prefix` and `local/no-shared-class` report nothing with suppressions ignored, no class rule duplicates a primitive or an atom, native elements are only the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a`, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks as before apart from the before-and-after changes the user approved.
