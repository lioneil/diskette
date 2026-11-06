---
title: 'Read components as material: the Sheet atom, icon sizes and the shared atoms, with Banner, Modal and Popover on Sheet'
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 5
parent: DEV-0094
created: 2026-11-03T21:49:29+08:00
updated: 2026-11-06T22:31:30+08:00
links: {blocks: [DEV-0107, DEV-0108, DEV-0109, DEV-0110, DEV-0113, DEV-0118, DEV-0136, DEV-0137]}
sprint: SPRINT-0003
rank: 1024
resolved: 2026-11-06T22:31:30+08:00
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. This ticket changes the guide so that components are read as material, then builds the atoms the remaining migration tickets need and reshapes `Banner`, `Modal` and `Popover` on the new surface atom. The `controls/` migration and the `shells/` and layout migration that DEV-0106 used to hold are DEV-0136 and DEV-0137, both blocked by this ticket.

### Scope

- **Guide**, through a pull request to `codrasil/coding`, then `install.sh` here:
  - `vue/structure.md` and `vue/components.md`: a component's tier comes from the atoms it is made of, read as material. `Sheet` is the surface atom, the plane with a background, a border, a radius and an elevation, and `Banner`, `Modal`, `Popover` and cards are molecules shaped from it. A component never styles its own surface on a native element. What a caller puts in a slot never changes a component's tier. The import test stays as the lint's floor.
  - `vue/icons.md`: a consumer sizes an icon with the `size` attribute on the icon component (`x-small` 12px, `small` 14px, `default` 16px, `large` 18px, `x-large` 24px), which falls through to its `<svg>`; an icon with no `size` takes the text size around it. This replaces "a consumer sizes it with `font-size` on its own class".
  - `vue/linting.md`: the new surface rule below.
- **Lint**: `local/no-own-surface` reports, in any component that imports another component (a molecule or an organism, as `local/molecule-elements` decides it), a scoped style rule that sets a background together with a border or a radius; the message points to `Sheet`. An atom, which imports no component, styles its own native element and is not checked, and neither is `Sheet.vue`. Its reports in files other tickets migrate (among them `ConflictNotice`, `ItemDetail`, `BodyEditor`, `SettingsModal` and the Planning rows) are suppressed for those tickets to clear.
- **Atoms and shared molecules**, each shape approved by the user before code:
  - `containers/Sheet.vue` (atom): props `tag`, `color` (`surface`, `surface-2`, `bg`, and the soft fills `info`, `success`, `warning`, `error`), `border` (`true` or a side, `t`, `b`, `s`, `e`), `border-color` (`default`, `strong`), `rounded` (one value per `--radius-*` token) and `elevation` (one value per `--shadow-*` token); a default slot; no padding and no layout.
  - Icon sizes: five `svg[size]` rules beside the `svg` reset in `styles/app.css`. `Button` keeps its zero-specificity 18px for a bare icon, which `size` overrides.
  - `Divider` for the `DropMenu` separator, `ProgressBar` for `shells/SprintProgress.vue`'s `.bar`, `Toolbar` in `containers/` for the app bar, page header and sprint details strips, and the `Button` `pressed` prop with a `ButtonGroup` (`board/BoardToolbar.vue`, `settings/SettingsModal.vue`).
- **Reshaped on `Sheet`**:
  - `feedback/Banner.vue`: `Sheet` (color from `variant`, `rounded="none"`, border `b` or `t` from `location`) holding a `Flex` row: the `icon` slot, a column `Flex` with the title (`strong`) and the body (`p`), and a `Flex` for the `actions` slot. Its own classes only (`banner`, `banner-inset`, `banner-pointing`, `banner-text`); the global `.callout` rules no longer apply to it and its slotted icon rule goes. Its callers (`shells/OfflineBanner.vue`, `board/KanbanBoard.vue`) pass `size` to their icons.
  - `containers/Modal.vue`: the dialog panel is a `Sheet` (`border`, `border-color="strong"`, `rounded="dialog"`, `elevation="dialog"`); the phone layout keeps its top-only radius in Modal's own class.
  - `containers/Popover.vue`: the panel is a `Sheet` (`border`, `border-color="strong"`, `rounded="float"`, `elevation="float"`); the caret keeps its own rule. Its one `local/molecule-elements` report (the arrow `span`) is cleared. It already marks itself with `data-popover`, which `useFocusTrap.js`, `useEscapeClose.js`, `useShortcuts.js` and `useDrawerShortcuts.js` read.
  - Suppressions today in these files: `Banner` and `Popover` hold 20 `local/class-name-prefix`, 4 `jsdoc/require-jsdoc` and 1 `local/molecule-elements`.
- Document props and emits with JSDoc.
- Prune the entries of the files this ticket fixes from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`.

### Decisions (2026-11-06)

- DEV-0106 was re-estimated after DEV-0134 and split in three: this ticket (the guide and the shared atoms, 5 points), DEV-0136 (`controls/` and the moved generic components, 5 points) and DEV-0137 (`shells/` and `layouts/default.vue`, 5 points).
- `containers/Sheet.vue` is the missing surface atom. Components are read as material: `Banner`, `Modal` and `Popover` are molecules shaped from `Sheet`, so none of them styles its own surface. The other components that draw a bordered, rounded surface by hand take `Sheet` in the tickets that migrate their folders.
- An icon takes its size from a `size` attribute on the icon component (`<IconUnplug size="large" />`). Icons at 10, 13, 15 and 17px round to the nearest step (a tie rounds up) when their folder's ticket converts them, shown in that ticket's before and after. The per-call-site icon classes DEV-0111 added (such as `kanban-column-footer-icon` and `sort-control-chevron`) become `size` in the ticket that migrates each folder. A probe found no console warning from the browser or Vue for the attribute.
- `FontSizer`, a wrapping `span` that sets the size, was considered and set aside: it adds an element per icon and breaks the `> svg` rules.
- Open: whether the board's filter and sort triggers keep their grey fill while their menu is open (`aria-expanded`) or take the `pressed` accent.
- Shapes approved (2026-11-06):
  - `display/Divider.vue` (atom, Vuetify `VDivider`): an `hr`, props `vertical` and `color` (`default`, `strong`), no margin of its own; `DropMenu` keeps its 4px by 6px spacing in its own `drop-menu-divider` class (DEV-0136).
  - `feedback/ProgressBar.vue` (atom, Vuetify `VProgressLinear`): props `model-value` (0 to 100), `color` (`accent`, `success`, `warning`, `error`), `height` (px, default 6) and `indeterminate`; `role="progressbar"` with its values; a caller passes `aria-hidden` when its numbers are in text.
  - `containers/Toolbar.vue` (molecule on `Sheet` and `Flex`, Vuetify `VToolbar`): props `tag` (`header`), `color` (`Sheet` gains `sidebar`) and `density` (`compact` 48px tall with 10px sides, `default` 55px with 22px sides, both kept as they are today); slots `prepend`, default and `append`, the sides `flex: 1 1 0` so the default slot is centred.
  - `Button` `active` (Vuetify's name, replacing `pressed`): sets `aria-pressed` only when given, with the pressed look per variant.
  - `controls/ButtonGroup.vue` (atom, Vuetify `VBtnGroup`): `role="group"`, props `grow` and `gap` (the `Flex` scale, default `x-small`); the theme picker's 6px gap rounds to 8px, shown in its before and after. `divided` was dropped after review: no caller needs it, and a joined frame would be a surface, built on `Sheet` when one does.
- No abbreviations in class names: `.sep` becomes `.divider` and `.btn` becomes `.button`. Button's classes become `button`, `button-<variant>`, `button-<size>` and `button-icon`, its rules move from `styles/imago-components.css` into `Button.vue`, and every `.btn` reference in the app (`SettingsModal`, `SprintGroup`, `KanbanColumn`, `BoardToolbar`, `CopyButton`) follows. A group or a caller styles a slotted button with `:slotted(*)`, never Button's class.
- After review (2026-11-06): `Banner` keeps its `icon` slot and colors the slotted icon per variant (the owner chose the slot over a Vuetify `VAlert`-style `icon` prop). `Sheet`'s `rounded` values are spelled out (`x-small`, `small`, `button`, `x-large`). `local/no-own-surface` skips a pseudo-element mark and a `:deep()` subject, which can never compose `Sheet`. The board's load-error banner with a hint changes from one row (title, hint, Retry) to the title over the hint; the owner approved the title over the hint from the mockup at `progress/mockup/error-banner.html`.
- Until the user lifts it, every component this ticket creates or changes has its files and pseudo-code shape approved by the user before code is written.

**Done when:** the guide pull request is merged and installed here; `Sheet`, `Divider`, `ProgressBar`, `Toolbar`, `Button` `active` and `ButtonGroup` exist with JSDoc; `Banner`, `Modal` and `Popover` compose `Sheet` and set no background, border, radius or shadow of their own; the surface rule reports a hand-drawn surface and its rule tests pass; `local/class-name-prefix`, `local/molecule-elements` and `jsdoc/require-jsdoc` report nothing in `Banner.vue`, `Modal.vue`, `Popover.vue` and the new components with suppressions ignored, and their entries are out of `web/eslint-suppressions.json`; `npm run lint`, the web tests, the rule tests and the build pass; and the banners, modals and popovers look as before.
