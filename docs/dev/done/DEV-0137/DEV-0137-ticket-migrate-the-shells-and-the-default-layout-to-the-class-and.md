---
title: Migrate the shells and the default layout to the class and layout rules
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 5
parent: DEV-0094
sprint: SPRINT-0003
created: 2026-11-06T18:55:45+08:00
updated: 2026-11-07T13:42:42+08:00
links: {blocks: [DEV-0113]}
rank: 9216
resolved: 2026-11-07T13:42:42+08:00
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. Split from DEV-0106, which builds `Toolbar`, `ProgressBar`, the `Sheet` atom and the icon `size` scale that this ticket uses; DEV-0106 blocks it. The audit behind the numbers is the epic's analysis document, sections "Molecule audit: primitives, atoms and repeated markup" and "Classes that duplicate a primitive".

### Scope

- Files: `components/shells/` (12 files) and `layouts/default.vue`. Shells and the layout are organisms: they compose molecules and the primitives, render no native element other than the text elements, and write no bespoke override class.
- Suppressed reports today: 78 `local/class-name-prefix`, 24 `vue/no-restricted-html-elements` (all layout kind), 3 `local/no-unstyled-class` and 1 `jsdoc/require-jsdoc`. The text elements the lint does not report stay, except `b`, which becomes `strong` or the `AvatarLabel` markup.
- `Toolbar` for the app bar, page header and sprint details strips. The app bar splits into molecules filled through `AppBar`'s `prepend`, default and `append` slots from `layouts/default.vue`: the sidebar toggle, the brand, the version, the sprint, and the notification, shortcuts and user menus.
- Classes that duplicate a primitive, to drop for `Flex`, `Grid`, `Block` or `List` props: 16 rules, at `shells/AppBar.vue` (`.dk-bar` and its groups), `shells/PageHeader.vue`, `shells/SprintDetails.vue`, `shells/SprintProgress.vue`, `shells/LiveStatus.vue` (`.live-status`), `shells/ReadOnlyBadge.vue` and `layouts/default.vue` (`Block tag="main"`). The full table is in the analysis section "Classes that duplicate a primitive".
- `shells/SprintProgress.vue`'s `.bar` becomes `ProgressBar`. Shared components used: `Badge` (`AppBar`, `ReadOnlyBadge`, `SprintDetails`), `SheetGrabber` and `Popover` (`SprintChip`), `VisuallyHidden` (`LiveRegion`), `DrawerHeader` and `DrawerBody` as parts of `DrawerPanel`.
- Gaps round to the scale (`x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px; a tie rounds up). A two-value gap that only differs when a row wraps takes the one column value: `PageHeader`'s row becomes 12px and `SprintProgress`'s numbers 8px.
- Icons: the per-call-site icon classes DEV-0111 added in these files become the `size` attribute, rounding 13 and 17px to the nearest step.
- References a rename must update: `composables/useSidebar.js` (the app bar toggle, `.dk-bar button[aria-label="Toggle sidebar"]`), `useDrawerStack.js` with `styles/app.css` (`body.dk-resizing`), the reduced-motion overrides in `styles/app.css` that name shell classes, and the tests that query them (`useDrawerStack`, `PageHeader` and the others listed in the analysis section "Classes read from JavaScript and global CSS").
- Before and after for the user's approval, as screenshots of the app bar, page header, sprint details and sprint progress before it is built: every visible change from rounding a gap or an icon size.
- Document props and emits with JSDoc.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`.

### Decisions (2026-11-06)

- Until the user lifts it, every component this ticket creates or changes has its files and pseudo-code shape approved by the user before code is written.

**Done when:** in the files listed under Scope, `vue/no-restricted-html-elements`, `local/no-unstyled-class`, `local/class-name-prefix`, `local/no-shared-class`, `jsdoc/require-jsdoc` and the surface rule report nothing with suppressions ignored, no class duplicates a primitive or an atom, native elements are only the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a`, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks as before apart from the before-and-after changes the user approved.
