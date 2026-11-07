---
title: Migrate controls and the moved generic components to the class and layout rules
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 5
parent: DEV-0094
sprint: SPRINT-0003
created: 2026-11-06T18:55:45+08:00
updated: 2026-11-07T09:48:40+08:00
links: {blocks: [DEV-0113]}
rank: 8192
resolved: 2026-11-07T09:48:40+08:00
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. Split from DEV-0106, which builds the `Sheet` atom, the icon `size` scale, `Divider` and the reshaped `Banner`, `Modal` and `Popover` that this ticket uses; DEV-0106 blocks it. The audit behind the numbers is the epic's analysis document, section "Molecule audit: primitives, atoms and repeated markup".

### Scope

- Files: `components/controls/` (17 files) and the generic components DEV-0134 moved out of `controls/`: `containers/Chip.vue`, `containers/DropMenu.vue`, `feedback/ConfirmDialog.vue`, `feedback/InfoNote.vue`, `feedback/SkeletonLines.vue`, `feedback/Toaster.vue`, `display/SectionLabel.vue` and `images/Avatar.vue`.
- Suppressed reports today: in `controls/` (8 files), 28 `local/class-name-prefix`, 6 `local/molecule-elements` and 2 `jsdoc/require-jsdoc`; in the moved files, 139 `local/class-name-prefix`, 34 `local/molecule-elements` (`ConfirmDialog` 15, `DropMenu` 10, `Avatar` 3, `Toaster` 3, `Chip` 2, `InfoNote` 1), 9 `jsdoc/require-jsdoc` and 1 `local/no-shared-class` (`DropMenu`). The surface rule DEV-0106 adds reports these files' hand-drawn surfaces too (among them `ControlField`, `SelectButton`, `SearchInput`, `RadioOption`, `Chip` and `ConfirmDialog`), and each takes `Sheet`.
- Each file's tier is named from the atoms it is made of; molecules compose atoms and the allowed text elements, and write no class that duplicates a primitive or an atom.
- Class names take the component's name and spell out whole words; styles are scoped. The vendored Imago rules these components use move from `src/styles/imago-components.css` into them.
- `DropMenu` uses `Divider` for its separator, `StatusDot`, `Avatar`, `Badge` and `SheetGrabber` for its parts; `ConfirmDialog` uses `Badge` and `EmptyMessage`.
- Icons: the per-call-site icon classes DEV-0111 added in these files become the `size` attribute, rounding 10, 13, 15 and 17px to the nearest step.
- References a rename must update: `useDropMenu.js` (`.mi`), and `.dk-menu` and `.dk-linkpop` in `useFocusTrap.js`, `useEscapeClose.js`, `useShortcuts.js` and `useDrawerShortcuts.js`, which read the `data-popover` attribute once DEV-0106 adds it; tests that query these classes.
- Before and after for the user's approval: every icon whose size rounds, and any other visible change.
- Document props and emits with JSDoc.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`.

### Decisions (2026-11-06)

- Open: whether `ControlLabel` becomes an atom (its asterisk a native `span`) or molecules may render `label`.
- Until the user lifts it, every component this ticket creates or changes has its files and pseudo-code shape approved by the user before code is written.

**Done when:** in the files listed under Scope, `local/molecule-elements`, `local/class-name-prefix`, `local/no-shared-class`, `local/no-unstyled-class`, `jsdoc/require-jsdoc` and the surface rule report nothing with suppressions ignored, no class duplicates a primitive or an atom, native elements in molecules are only the allowed text elements and `input` and `textarea`, their entries are out of `web/eslint-suppressions.json`, `npm run lint` and the web tests pass, and the board looks as before apart from the before-and-after changes the user approved.
