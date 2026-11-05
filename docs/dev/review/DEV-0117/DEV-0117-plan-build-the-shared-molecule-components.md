# Build the shared molecule components

> **For agentic workers:** REQUIRED: use the delegating skill to build this task by task. Steps use `- [ ]` checkboxes for tracking.

**Goal:** build the shared components the folder migration tickets convert their call sites to, give `Flex`, `Grid`, `Banner`, `Avatar` and `Kbd` the props those call sites need, and move the composables' popover selectors from classes to a `data-popover` attribute, with no call site converted.

**Architecture:** atoms and generic molecules in `web/src/components/controls/` and `containers/`; domain molecules in `board/`, `ticket/` and `shells/`, which compose `Flex`, `Grid`, `Block` and `List` from `containers/`. Each component carries the vendored rules it replaces in its own scoped style under its own class names; the vendored globals stay for the unconverted call sites.

**Tech stack:** Vue 3 `<script setup>`, plain JavaScript with JSDoc, Vitest with happy-dom, ESLint with local rules, Stylelint, Prettier, cspell, vue-tsc.

## Global constraints

- Branch: `feature/DEV-0117-shared-molecules`, in `/storage/development/lioneil/diskette`. Stage only the files your task names.
- One command per Bash call: no `&&`, `;`, pipes or redirects. Use `npm --prefix /storage/development/lioneil/diskette/web` or `git -C /storage/development/lioneil/diskette`. Alternation in a grep pattern counts as a pipe, so use several `-e` arguments.
- Commit subjects are Conventional Commits, one line, with no trailer and no attribution of any kind (no `Co-Authored-By`, no `Generated with`, no session URL). Source commits, code comments and test names name no ticket code, phase, task, spec or plan.
- No em dash or en dash anywhere. No "X rather than Y" or "not X but Y" in comments.
- **No new class starts with `dk-`.** A class starts with its component's file name in kebab case (`local/class-name-prefix`): `badge-*` in `Badge.vue`, `column-status-*` in `ColumnStatus.vue`, and so on. Class names spell out whole words.
- **Layout goes through `containers/` components** (`Flex`, `Grid`, `Block`, `List`) wherever one fits, and no class repeats what a primitive prop does. Never add a class or raise a suppression just to make a lint rule pass; the fix is a primitive's prop. In `board/`, `ticket/` and `shells/`, native layout elements (`div`, `span` for layout, `section`, `ul`, `li`) are refused by lint: draw them with `Flex`, `Block` or `List` and `tag`.
- Native elements in the new files are only the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a`, plus the one element an atom exists for (the `span` of a badge or dot, the `button` of `Chip`'s X). Read `docs/wiki/coding/vue/components.md` sections "Higher tiers compose layout primitives", "A text part is a prop, a markup part is a family component" and "ARIA attributes pass through" before writing a component. Never edit `docs/wiki/coding/`.
- Every prop has a one-sentence JSDoc comment on its key, `defineEmits` has a call-signature `@type`, exported functions have JSDoc with `@param` and `@returns`. Mirror `web/src/components/containers/Flex.vue` (props through `makeLayoutProps`, typed string unions in `PropType` casts) and `web/src/components/containers/ModalHeader.vue`.
- Props use Vuetify vocabulary: `size` (`x-small`, `small`, `default`, `large`, `x-large`), `variant`, `color`, `closable`, `location`.
- The gap scale: `none`, `x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px. The phone width is `max-width: 760px`.
- Convert only the call sites whose vendored class a new component owns under `local/no-shared-class` (`badge`, `status-dot`, `info-note`, `popover`, `drawer-body`), as Task 2 Step 5b and Task 3 Step 7b say, plus the `data-popover` attributes in Task 4. Every other call site stays as it is. A vendored rule in `web/src/styles/imago-components.css` that no call site uses any more is deleted in the same commit.
- Tests only for logic, by the Sprint 3 test decision: `web/tests/KeyCombo.test.js` is the one new test file; `web/tests/useDrawerShortcuts.test.js` and `web/tests/useShortcutsGo.test.js` change their fixtures.
- Whole web check: `npm --prefix /storage/development/lioneil/diskette/web run lint`, `npm --prefix /storage/development/lioneil/diskette/web run lint:rules`, `npm --prefix /storage/development/lioneil/diskette/web test`, `npm --prefix /storage/development/lioneil/diskette/web run build`. Run `npm --prefix /storage/development/lioneil/diskette/web exec prettier -- --write <files>` on the files you change before linting.

## Confidence notes

- Props factories and typed unions follow `web/src/components/containers/Flex.vue` and `web/src/props/makeLayoutProps.js`.
- `Kbd` reads `usePlatform().isMac` from `web/src/composables/usePlatform.js`; the `KeyCombo` test mocks that module with `vi.mock('@/composables/usePlatform.js', ...)`, as other tests mock composables.
- `columnDot(name)` and `columnTitle(name)` come from `useBoard()` in `web/src/composables/useBoard.js:14-16`; `labelClass(name)` from `useLabels()` in `web/src/composables/useLabels.js:4`.
- `Button` (`web/src/components/controls/Button.vue`) takes `variant`, `size` and `icon`; `ItemDetail.vue` focuses its close button through a template ref on `Button` (`closeBtn`), so `CloseButton` must keep that working when its folder ticket converts it: forward the ref the way `Button` exposes its element.
- The DropMenu rows already carry `role` `menuitem`, `menuitemradio` or `menuitemcheckbox` (`web/src/components/controls/DropMenu.vue`, the `:role` bindings on the rows), so `[role^="menuitem"]` finds the same rows as `.mi`.
- Untested while planning: how lint treats a component with no caller yet (none of the rules reports unused files today), and whether cspell knows every new word.

## Code grounding

- Modify: `web/src/components/containers/Flex.vue` (`inline`), `containers/Grid.vue` (`template`, `phoneTemplate`), `controls/Banner.vue` (`role`, `inset`, `location`), `controls/Avatar.vue` (`size`, the empty `handle` fallback), `controls/Kbd.vue` (`size`).
- Create in `web/src/components/controls/`: `SheetGrabber.vue`, `StatusDot.vue`, `Badge.vue`, `VisuallyHidden.vue`, `CloseButton.vue`, `OverflowButton.vue`, `AvatarLabel.vue`, `SelectButton.vue`, `EmptyMessage.vue`, `InfoNote.vue`, `Chip.vue`, `KeyCombo.vue`.
- Create in `web/src/components/containers/`: `EmptyState.vue`, `Popover.vue`.
- Create: `web/src/components/board/ColumnStatus.vue`, `ticket/LabelChip.vue`, `ticket/TicketLine.vue`, `shells/DrawerHeader.vue`, `shells/DrawerBody.vue`.
- Modify: `web/src/composables/useFocusTrap.js:25`, `useEscapeClose.js:11`, `useShortcuts.js:75`, `useDrawerShortcuts.js:88`, `useDropMenu.js:117,121`: read the attribute and the roles.
- Modify: `web/src/components/controls/DropMenu.vue` (both `role="menu"` panels), `ticket/TicketMeta.vue` (the `.popover.dk-pop` element), `ticket/BodyEditor.vue` (the `.dk-linkpop` element), `shells/SprintChip.vue` (the `.popover.dk-sprint-popover` element): add `data-popover`.
- Test: `web/tests/KeyCombo.test.js` (new), `web/tests/useDrawerShortcuts.test.js:90,166`, `web/tests/useShortcutsGo.test.js:86`.
- Modify: `web/eslint-suppressions.json`: prune.

## Phase 1: The components and the selectors

### Task 1: Props on the primitives and atoms

**Kind:** peripheral (props that set styles)
**Breaking cases:** a `Grid` with both `columns="3"` and a `template` must draw the template's columns (precedence); a `Grid` with `phoneTemplate` and no `template` must keep its equal columns on a desktop and switch only at 760px.

**Files:**
- Modify: `web/src/components/containers/Flex.vue`, `containers/Grid.vue`, `controls/Banner.vue`, `controls/Avatar.vue`, `controls/Kbd.vue`

**Interfaces:**
- Consumes: `makeLayoutProps(own)` from `@/props/makeLayoutProps.js`, adding `tag` and `gap`; `useAvatar(() => handle) => { name, agent, initials }` from `@/composables/useAvatar.js`; `usePlatform() => { isMac: boolean }`.
- Produces: `Flex` prop `inline: Boolean = false`. `Grid` props `template: String = ''`, `phoneTemplate: String = ''`. `Banner` props `role: 'alert' | 'status' = 'alert'`, `inset: Boolean = false`, `location: 'top' | 'bottom' = 'top'`. `Avatar` prop `size: 'small' | 'default' | 'large' = 'default'`. `Kbd` prop `size: 'small' | 'default' = 'default'`.

- [x] **Step 1: Flex `inline`.** A `flex-inline` class in the `:where()` style of `Flex.vue`, `display: inline-flex`, added when `inline` is true.
- [x] **Step 2: Grid `template` and `phoneTemplate`.** When `template` is set, the root takes a `grid-template` class and the inline style `--grid-template: <template>`, and the rule `:where(.grid-template) { grid-template-columns: var(--grid-template); }` follows the `grid-columns-*` rules so it wins. When `phoneTemplate` is set, the root takes `grid-phone-template` and `--grid-phone-template`, and `@media (max-width: 760px) { :where(.grid-phone-template) { grid-template-columns: var(--grid-phone-template); } }` comes last.
- [x] **Step 3: Banner.** Bind `role` from the prop in place of the fixed `role="alert"`. `location="top"` keeps today's bottom border; `location="bottom"` draws the top border and no bottom border. `inset` drops `flex-shrink: 0` and the `dk-entering` and `dk-leaving` animations. New classes are `banner-inset` and `banner-location-bottom`; the existing `dk-banner` class stays for the controls folder ticket to rename.
- [x] **Step 4: Avatar.** `size="small"`: 16px, initials 7px, icon 10px, `box-shadow: none`; `default`: today's 24px; `large`: today's `.lg` look, 32px, 12px initials, 17px icon. An empty `handle` (or `nobody`) draws the nobody face with `title="Unassigned"`; a `title` attribute from the caller overrides it (`inheritAttrs` falls through after the prop title). Keep the `nobody` prop. New classes are `avatar-small` and `avatar-large`; draw `large` through the vendored `.lg` only if that keeps the markup simpler, and say which in your report.
- [x] **Step 5: Kbd.** `size="small"`: `height: 20px; font-size: 11px` under a `kbd-small` class.
- [x] **Step 6: Check:** `npm --prefix /storage/development/lioneil/diskette/web test` passes, and `npm --prefix /storage/development/lioneil/diskette/web run lint` passes.
- [x] **Step 7: Commit:** add the five files, then `git -C /storage/development/lioneil/diskette commit -m "feat(web): add inline, template, inset and size props to the primitives"`.

### Task 2: The controls atoms and KeyCombo

**Kind:** core for `KeyCombo` (its token rules decide what the palette and the shortcuts modal show); peripheral for the rest (markup and styles).
**Breaking cases:** `['Mod', 'Shift', 'P']` and `['mod', ',']` must both show the platform key first (a token in either case, targets a case-sensitive match); `['1', 'to', '9']` must show two keycaps and the word `to` (a connector between keys, targets a keycap drawn for a word).

**Files:**
- Create: `web/src/components/controls/SheetGrabber.vue`, `StatusDot.vue`, `Badge.vue`, `VisuallyHidden.vue`, `CloseButton.vue`, `OverflowButton.vue`, `AvatarLabel.vue`, `SelectButton.vue`, `EmptyMessage.vue`, `InfoNote.vue`, `Chip.vue`, `KeyCombo.vue`
- Test: `web/tests/KeyCombo.test.js`

**Interfaces:**
- Consumes: `Button` props `variant`, `size` (`x-small`, `small`, `default`, `large`, `x-large`), `icon: Boolean`; `Avatar` props `handle`, `size` (`small` 16px, `default` 24px, `large` 32px); `Kbd` props `mod: Boolean`, `size` (`small`, `default`); `Flex` props `tag`, `direction`, `align`, `justify`, `gap`, `inline`; `IconX`, `IconEllipsis`, `IconInfo`, `IconChevronDown` from `@/components/icons/`.
- Produces:
  - `SheetGrabber`: no props.
  - `StatusDot`: `color: String = ''`.
  - `Badge`: `variant: 'default' | 'soft' | 'warning' = 'default'`, default slot.
  - `VisuallyHidden`: `tag: String = 'span'`, default slot.
  - `CloseButton`: `label: String = 'Close'`, `size` = `'default'`.
  - `OverflowButton`: `label: String` (required), `expanded: Boolean = false`.
  - `AvatarLabel`: `handle: String = ''`, `name: String = ''`, `size: 'small' | 'default' | 'large' = 'default'`, `emptyLabel: String = 'Unassigned'`.
  - `SelectButton`: `label: String = ''`, `expanded: Boolean = false`, `value: String = ''`, `size: 'small' | 'default' = 'default'`, default slot.
  - `EmptyMessage`: `variant: 'inline' | 'centered' = 'inline'`, `bordered: Boolean = false`, default slot, slot `icon`.
  - `InfoNote`: `variant: 'info' | 'warning' = 'info'`, default slot.
  - `Chip`: `color: 'secondary' | 'editor' | 'bug' | 'models' | 'ux' | 'infra' = 'secondary'`, `size: 'small' | 'default' = 'default'`, `closable: Boolean = false`, `closeLabel: String = 'Remove'`, default slot; emits `click:close: [event: MouseEvent]`.
  - `KeyCombo`: `keys: string[] = []`, `size: 'small' | 'default' = 'default'`.

- [x] **Step 1: KeyCombo test.** Write `web/tests/KeyCombo.test.js`, mounting `KeyCombo` with `@vue/test-utils` and mocking `@/composables/usePlatform.js` to return `{ isMac: true }` in one `describe` and `{ isMac: false }` in another. Tests and key assertions:
  - `renders mod in either case as the platform key`: `['Mod', 'P']` on a Mac gives keycap texts `['⌘', 'P']`; `['mod', ',']` elsewhere gives `['Ctrl', ',']`.
  - `renders then and to as words between keycaps`: `['G', 'then', 'B']` gives keycap texts `['G', 'B']` and one connector with text `then`; `['1', 'to', '9']` gives `['1', '9']` and `to`.
  - `keeps any other token verbatim and in order`: `['Shift', 'Esc', 'Enter']` gives `['Shift', 'Esc', 'Enter']`.
  - `renders nothing inside for an empty list`: `[]` gives no keycap and no connector.
  - Query keycaps by the `Kbd` component (`findAllComponents(Kbd)`) and connectors by the `key-combo-word` class.
- [x] **Step 2: Run it, watch it fail:** `npm --prefix /storage/development/lioneil/diskette/web test -- tests/KeyCombo.test.js` fails because `KeyCombo.vue` does not exist yet; then create a `KeyCombo.vue` that renders every token as a `Kbd` and run again, and the `then`/`to` and `mod` tests fail on their assertions. Record both in your report.
- [x] **Step 3: KeyCombo.** An inline `Flex` at `gap="x-small"` and `align="center"`. Per token, in order: a token whose lower case is `mod` renders `<Kbd mod :size="size" />`; `then` or `to` renders `<small class="key-combo-word">` with the token's text (`--fs-xs`, `--text-dim`, `padding: 0 2px`, `align-self: center`); anything else renders `<Kbd :size="size">` with the token. Key the `v-for` by index.
- [x] **Step 4: Run it, watch it pass:** the same command passes.
- [x] **Step 5: The other atoms.** Each carries the vendored rule it replaces, from `web/src/styles/imago-components.css`, under its own class names. Values:
  - `SheetGrabber`: a `span` (`display: block`), 36 by 4px, radius 4px, `--border-strong`, `flex-shrink: 0`, `margin: 8px auto 0`, `aria-hidden="true"`.
  - `StatusDot`: a `span`, 8 by 8px, radius 50%, background `var(--status-dot-color, var(--secondary))` set from `color` by an inline custom property, `flex-shrink: 0`, `aria-hidden="true"`.
  - `Badge`: a `span`, inline-flex centered, `min-width: 18px; height: 18px; padding: 0 6px; border-radius: 9px`, `--fs-2xs`, weight 600, `line-height: 1`, tabular numbers, `font-family: var(--font-sans)`, no margin; default background `--hover` and color `--text-dim`; `soft` `--accent` on `--accent-soft`; `warning` `--warning` on `--warning-soft`.
  - `VisuallyHidden`: `<component :is="tag">` with the `.sr-only` rules (absolute, 1 by 1px, margin -1px, `clip-path: inset(50%)`, `overflow: hidden`, `white-space: nowrap`).
  - `CloseButton`: `<Button icon :size="size" :aria-label="label">` with `IconX`; other attributes fall through to `Button`. Expose the inner `Button`'s element so a parent template ref can focus it.
  - `OverflowButton`: `<Button icon :aria-label="label" aria-haspopup="menu" :aria-expanded="expanded">` with `IconEllipsis`; other attributes fall through.
  - `AvatarLabel`: a `Flex` row, `align="center"`, gap `small` when `size` is `small` and `default` otherwise; an `Avatar` with `handle` and `size`; a `Flex` column (gap `none`, `min-width: 0`) holding `<strong>` with `handle` (or `emptyLabel` in `--text-dim` when `handle` is empty) and, when `name` is set, `<small>` with `name` (`--fs-xs`, `--text-dim`, ellipsed). The strong text is `--fs-md` weight 600 at `large`, inherited otherwise.
  - `SelectButton`: `<Button variant="bare">` with `aria-haspopup="menu"`, `:aria-expanded="expanded"`, `:aria-label="label || undefined"`, inside it a `Flex` row at gap `small` with the default slot then the `value` in a `span` that ellipses. Look from the vendored `.select`: `--bg` background, 1px `--border-strong`, `--radius-control`, the chevron (use `IconChevronDown` at the right, 10px in, `--text-dim`, `aria-hidden`) and the 3px accent focus ring. `size="default"`: width 100%, padding `9px 28px 9px 11px`, 14px (16px at phone width). `size="small"`: width auto, padding `5px 28px 5px 8px`, `--fs-md`.
  - `EmptyMessage`: a `p`, `font-size: 12.5px` (`--fs-sm`), `--text-dim`, `line-height: 1.45`, margin 0, no italic. `inline`: an inline `Flex` at gap `small` when the `icon` slot is used, left aligned, no padding. `centered`: centered text, padding `20px 12px`. `bordered`: `1.5px dashed var(--border-strong)`, `border-radius: var(--radius-sm)`.
  - `InfoNote`: a `p`, flex, `align-items: flex-start`, gap 6px rounded to 8px, margin 0, `--fs-xs`, `line-height: 1.45`, `--text-dim`; `IconInfo` at 14px with `margin-top: 1px`, `aria-hidden`; `warning` colors the text `--warning`; inline `code` in `--font-mono`, 0.95em, `--text`. Attributes such as `role` fall through to the `p`.
  - `Chip`: a `span` with the `.label` look (inline-flex centered, padding `0 7px`, radius 5px, 11px, weight 600, nowrap) and the tint of `color` (copy the six tint rules of `.label` in `imago-components.css` under `chip-` names); height 20px at `small`, 22px at `default`. When `closable`: gap 2px, `padding-right: 2px`, and a native `button` (type `button`, `:aria-label="closeLabel"`) holding `IconX` at 12px: 18 by 18px, padding 0, no border, radius 4px, transparent, `color: inherit`, opacity 0.7; on hover opacity 1 and background `color-mix(in srgb, currentColor 16%, transparent)`; it emits `click:close`.
- [x] **Step 5b: Convert the sites that draw the owned classes.** The user chose this on 2026-11-05 because `local/no-shared-class` gives `badge`, `status-dot` and `info-note` to the new components. Find every element in `web/src` (outside the new components) with class `badge`, `status-dot` or `info-note` and swap it:
  - `badge` (plus `soft` or `warning`) becomes `<Badge variant="...">`. In `shells/ReadOnlyBadge.vue` the 28px pill is not a `Badge`: draw it under `read-only-badge-*` class names carrying the `.badge` and `.badge.warning` values it relies on, with no visible change. In `controls/DropMenu.vue` the item label's badge loses `margin-left: 6px` and the label lays out at an 8px gap; in `board/FilterPopover.vue` the `-2px` margin goes and the button's content is 8px apart. Drop the `font-family: var(--font-sans)` restyles the `Badge` now carries.
  - `status-dot` becomes `<StatusDot :color="...">` with the same color expression. At `PlanningRow`, both `TicketLinks` rows and the `CommandPaletteDialog` meta, leave the dot as `StatusDot` for now; Task 3 swaps those four to `ColumnStatus`. The `TicketMeta` dot is 8px: delete its 9px restyle.
  - `info-note` becomes `<InfoNote>` (`variant="warning"` and `role="alert"` at `document/DocumentDrawer.vue`; the default at `ticket/CliHint.vue`, whose `code` restyle and margin move to `InfoNote` and the parent).
  - Delete the vendored `.badge*`, `.status-dot` and `.info-note*` rules from `imago-components.css` once nothing uses them, and any restyle rule left with no element.
- [x] **Step 6: Check:** `npm --prefix /storage/development/lioneil/diskette/web test` passes and `npm --prefix /storage/development/lioneil/diskette/web run lint` passes. If cspell flags a word that is correct, add it to the project word list the repo already uses.
- [x] **Step 7: Commit:** add the twelve components, the test, the converted call sites and the stylesheet, then `git -C /storage/development/lioneil/diskette commit -m "feat(web): add the shared control atoms and KeyCombo"`.

### Task 3: The container and domain molecules

**Kind:** peripheral (markup and styles)
**Breaking cases:** `Popover` with `above` must put its arrow on the bottom edge and enter from below (a flipped popover, targets the arrow drawn on the wrong edge); `TicketLine` with a 200-character title must ellipse the title and keep the code and the `end` slot whole (very long input, targets a row that pushes the status out).

**Files:**
- Create: `web/src/components/containers/EmptyState.vue`, `containers/Popover.vue`, `board/ColumnStatus.vue`, `ticket/LabelChip.vue`, `ticket/TicketLine.vue`, `shells/DrawerHeader.vue`, `shells/DrawerBody.vue`

**Interfaces:**
- Consumes: `Flex` (`tag`, `direction`, `align`, `justify`, `gap`, `inline`, `wrap`) and `Block` (`tag`) from `@/components/containers/`; `StatusDot` prop `color: String`; `Chip` props `color`, `size` (`small`, `default`), `closable`, `closeLabel`, emitting `click:close`; `TypeGlyph` prop `type: String` from `@/components/ticket/TypeGlyph.vue`; `useBoard() => { columnDot(name: string): string, columnTitle(name: string): string }`; `useLabels() => { labelClass(name: string): string }`.
- Produces:
  - `EmptyState`: `title: String = ''`, `text: String = ''`, `icon: Object` (a component, optional); slots `art`, `actions`, default.
  - `Popover`: `open: Boolean = false`, `top: Number = 0`, `left: Number = 0`, `above: Boolean = false`, `arrow: Number` (optional, px from the left edge), `maxHeight: [Number, String]` (optional); default slot.
  - `ColumnStatus`: `column: String` (required).
  - `LabelChip`: `label: String` (required), `size: 'small' | 'default' = 'default'`, `closable: Boolean = false`; emits `close: []`.
  - `TicketLine`: `ticket: Object` (required, with `code`, `title`, `type`); slots `code`, `title`, `end`.
  - `DrawerHeader`: default slot.
  - `DrawerBody`: `reading: Boolean = false`, `indent: Boolean = false`, default slot; exposes `scroller` (the scrolling element).

- [x] **Step 1: EmptyState.** A `Flex` column, centered both ways, gap `small`, padding `36px 20px`, `--text-dim`. With `icon`: a 52px circle, `--accent-soft` background, `--accent` color, the icon at 24px, `margin-bottom: 8px`. Then the `art` slot. `title` in `<p class="empty-state-title">`: `--font-serif`, `--fs-title`, `--heading`, margin 0, `line-height: 1.2`. `text` (or the default slot) in a `p`: margin 0, `--fs-ui`, `max-width: 42ch`. The `actions` slot in a `Flex` at gap `small`, wrapping, centered, `margin-top: 12px`. The illustration size and `.dk-fi` art rules stay with the planning page. Mirror the vendored `.empty` rules at `imago-components.css` (`.empty`, `.glyph`, `.t`, `.actions`).
- [x] **Step 2: Popover.** Renders nothing while `open` is false. Else a `Flex` column at gap `default` with `data-popover="popover"`, fixed at `top` and `left` (inline style), `z-index: var(--z-popover)`, `--surface`, 1px `--border-strong`, `--radius-float`, `--shadow-float`, padding 12px, `max-height` from `maxHeight` (default `calc(100vh - 16px)`), `overflow-y: auto`, `animation: dk-pop-in var(--dur) var(--ease-out)` with `transform-origin` at the top, or the bottom when `above`. With `arrow` set: `overflow: visible`, and an `aria-hidden` arrow element at `left: <arrow>px`, drawn as the `.dk-sprint-popover .arrow` rules in `web/src/components/shells/SprintChip.vue` draw it (on the top edge; on the bottom edge rotated 225deg when `above`). Attributes (`role`, `aria-label`, `id`, `tabindex`, listeners) fall through to the root. Reduced motion: no animation.
- [x] **Step 3: ColumnStatus.** `<Flex inline align="center" gap="small" tag="span">` holding `<StatusDot :color="columnDot(column)" />` and the text `columnTitle(column)`. No font size or color of its own.
- [x] **Step 4: LabelChip.** `<Chip :color="labelClass(label)" :size="size" :closable="closable" :close-label="`Remove ${label}`" @click:close="emit('close')">{{ label }}</Chip>`.
- [x] **Step 5: TicketLine.** `<Flex align="center" gap="small" tag="span">` with `min-width: 0`: `<TypeGlyph :type="ticket.type" />`; the `code` slot defaulting to `ticket.code` in a `span` (`--text-dim`, tabular numbers, `flex-shrink: 0`); the `title` slot defaulting to `ticket.title` in a `span` that grows and ellipses (`flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap`); then the `end` slot. A `span` used only to hold text is a text container; draw any wrapper that lays out children with `Flex` or `Block`.
- [x] **Step 6: DrawerHeader.** A `Flex` row, `align="center"`, gap `small`, `min-height: 55px` (46px at phone width), padding `0 10px 0 18px`, `border-bottom: 1px solid var(--border)`, `flex-shrink: 0`. Mirror the header rules at `web/src/components/ticket/ItemDetail.vue` (`.drawer-head`) and the vendored `.dock-panel .drawer-head`.
- [x] **Step 7: DrawerBody.** A `Block` that grows (`flex: 1`) and scrolls (`overflow-y: auto`), padding `16px 22px 28px`; at phone width `14px 18px calc(24px + env(safe-area-inset-bottom))`. `reading`: padding `30px clamp(22px, 6%, 40px) 56px`, `scrollbar-gutter: stable`; at phone width `18px 18px calc(28px + env(safe-area-inset-bottom))`. `indent`: `padding-left: 34px`, or `max(34px, clamp(22px, 6%, 40px))` with `reading`. `defineExpose({ scroller })` where `scroller` is the root element (take it from the `Block` ref). Mirror the body rules at `web/src/components/ticket/ItemDetail.vue` (`.drawer-body`) and `web/src/components/document/DocumentDrawer.vue` (`.drawer-body`).
- [x] **Step 7b: Convert the sites that draw the owned classes.** `Popover` owns `popover` and `DrawerBody` owns `drawer-body` under `local/no-shared-class`; the user chose on 2026-11-05 to convert them here.
  - `ticket/TicketMeta.vue` label popover and `shells/SprintChip.vue` desktop popover become `Popover`, keeping their `role`, `aria-label`, `id`, listeners, positioning composables and `data-popover="popover"`. Their padding becomes 12px and the label popover's field and chips sit 12px apart (the `Popover` column gap). The sprint popover's arrow uses the `arrow` prop. `SprintChip`'s phone sheet stays as it is.
  - `ticket/ItemDetail.vue` and `document/DocumentDrawer.vue` take `DrawerHeader` for their header markup and `DrawerBody` for their body (`reading` and `indent` at the document drawer, `indent` at the ticket drawer when the outline rail shows); the `OutlineRail :scroller` reads the `DrawerBody` exposed `scroller`. Delete the header and body restyles they no longer need. The header gap is 8px.
  - The four status label sites (`planning/PlanningRow.vue`, both rows in `ticket/TicketLinks.vue`, the meta in `command/CommandPaletteDialog.vue`) become `ColumnStatus`; delete their 6px gap rules.
  - Delete the vendored `.popover`, `.dock-panel .drawer-head` and `.drawer-body` rules from `imago-components.css` once nothing uses them.
- [x] **Step 8: Check:** `npm --prefix /storage/development/lioneil/diskette/web test` passes and `npm --prefix /storage/development/lioneil/diskette/web run lint` passes.
- [x] **Step 9: Commit:** add the seven files, the converted call sites and the stylesheet, then `git -C /storage/development/lioneil/diskette commit -m "feat(web): add the shared popover, empty state, drawer parts and ticket molecules"`.

### Task 4: Popover selectors become a data attribute

**Kind:** core (which surface pauses shortcuts, keeps Escape and lets Tab out of a focus trap)
**Breaking cases:** with a drop menu open inside a drawer, a single-key drawer shortcut must do nothing (targets a selector that no longer matches); with the editor's link popover open, Tab must stay trapped in the editor (targets `[data-popover]` used where `useFocusTrap` needs only `menu` and `popover`).

**Files:**
- Modify: `web/src/composables/useFocusTrap.js:25`, `useEscapeClose.js:11`, `useShortcuts.js:75`, `useDrawerShortcuts.js:88`, `useDropMenu.js:117,121`
- Modify: `web/src/components/controls/DropMenu.vue` (both elements with `role="menu"`), `ticket/TicketMeta.vue` (the element with class `popover dk-pop`), `ticket/BodyEditor.vue` (the element with class `dk-linkpop`), `shells/SprintChip.vue` (the element with class `dk-sprint-popover`)
- Test: `web/tests/useDrawerShortcuts.test.js:90,166`, `web/tests/useShortcutsGo.test.js:86`

**Interfaces:** the attribute values are exactly `data-popover="menu"`, `data-popover="popover"` and `data-popover="link"`.

- [x] **Step 1: Fixtures first.** In `useDrawerShortcuts.test.js`, the fixture `'<div class="dk-linkpop"></div>'` becomes `'<div data-popover="link"></div>'` and `'<div class="dk-menu"></div>'` becomes `'<div data-popover="menu"></div>'`; in `useShortcutsGo.test.js` the `className: 'dk-menu'` element becomes a `div` with `dataset.popover = 'menu'`. Run `npm --prefix /storage/development/lioneil/diskette/web test -- tests/useDrawerShortcuts.test.js tests/useShortcutsGo.test.js` and watch the tests that expect a paused shortcut fail; quote the failing assertion lines in your report.
- [x] **Step 2: Composables.**
  - `useFocusTrap.js`: `closest('.dk-menu, .dk-pop')` becomes `closest('[data-popover="menu"], [data-popover="popover"]')`.
  - `useEscapeClose.js`: `closest('.dk-menu')` becomes `closest('[data-popover="menu"]')`.
  - `useShortcuts.js` and `useDrawerShortcuts.js`: `querySelector('.dk-menu, .dk-pop, .dk-linkpop')` becomes `querySelector('[data-popover]')`.
  - `useDropMenu.js`: both `querySelectorAll('.mi')` become `querySelectorAll('[role^="menuitem"]')`.
  - Update any comment beside these lines that names the old classes.
- [x] **Step 3: Elements.** Add `data-popover="menu"` to both `role="menu"` panels in `DropMenu.vue`, `data-popover="popover"` to the `TicketMeta.vue` label popover and the `SprintChip.vue` desktop popover, and `data-popover="link"` to the `BodyEditor.vue` link popover. Keep their classes; the folder tickets rename them.
- [x] **Step 4: Run them, watch them pass:** the Step 1 command passes, then `npm --prefix /storage/development/lioneil/diskette/web test` passes in full.
- [x] **Step 5: Check no reader is left:** `grep -rn -e "dk-menu" -e "dk-pop'" -e "dk-pop," -e "dk-linkpop" -e "'.mi'" /storage/development/lioneil/diskette/web/src/composables` finds nothing.
- [x] **Step 6: Commit:** add the five composables, the four components and the two tests, then `git -C /storage/development/lioneil/diskette commit -m "refactor(web): find menus and popovers by a data-popover attribute"`.

### Task 5: Prune the suppressions and run every check

**Kind:** peripheral (lint configuration)
**Breaking cases:** N/A: a mechanical prune and a full run.

**Files:**
- Modify: `web/eslint-suppressions.json`

- [x] **Step 1: Prune:** `npm --prefix /storage/development/lioneil/diskette/web exec eslint -- --prune-suppressions .` and read the diff of `web/eslint-suppressions.json`: only entries for fixed files go.
- [x] **Step 2: The new files with suppressions ignored:** write `{}` to a file in the scratchpad, then run `npm --prefix /storage/development/lioneil/diskette/web exec eslint -- --suppressions-location <that file> src/components/controls/SheetGrabber.vue src/components/controls/StatusDot.vue src/components/controls/Badge.vue src/components/controls/VisuallyHidden.vue src/components/controls/CloseButton.vue src/components/controls/OverflowButton.vue src/components/controls/AvatarLabel.vue src/components/controls/SelectButton.vue src/components/controls/EmptyMessage.vue src/components/controls/InfoNote.vue src/components/controls/Chip.vue src/components/controls/KeyCombo.vue src/components/containers/EmptyState.vue src/components/containers/Popover.vue src/components/board/ColumnStatus.vue src/components/ticket/LabelChip.vue src/components/ticket/TicketLine.vue src/components/shells/DrawerHeader.vue src/components/shells/DrawerBody.vue`. It reports nothing.
- [x] **Step 3: No `dk-` class in the new files:** `grep -n -e "dk-" <the nineteen files above>` finds only the shared keyframe name `dk-pop-in`.
- [x] **Step 4: Every web check:** `npm --prefix /storage/development/lioneil/diskette/web run lint`, `npm --prefix /storage/development/lioneil/diskette/web run lint:rules`, `npm --prefix /storage/development/lioneil/diskette/web test` and `npm --prefix /storage/development/lioneil/diskette/web run build` each exit 0.
- [x] **Step 5: Commit** (when Step 1 changed the file): `git -C /storage/development/lioneil/diskette commit -m "chore(web): prune fixed lint suppressions" -- web/eslint-suppressions.json`.

### Testing

- [x] **Unit** · `web/tests/KeyCombo.test.js`: `mod` in either case shows `⌘` or `Ctrl`; `then` and `to` are words; other tokens are verbatim keycaps in order; an empty list draws nothing.
- [x] **Feature** · `web/tests/useDrawerShortcuts.test.js` and `web/tests/useShortcutsGo.test.js`: an open `data-popover` menu or link popover pauses single-key shortcuts.
- [x] **Verification** · Spec VP-1 to VP-4: held on 2026-11-05 (lint, lint:rules 195 pass, 851 tests, build; selector and owned-class searches empty; the Opus review checked every prop against the spec).

##### Manual *(covers VP-3, VP-5)*

1. Build and serve the board from the branch: `npm --prefix /storage/development/lioneil/diskette/web run build`, then `go build -o /tmp/diskette ./cmd/diskette` in `/storage/development/lioneil/diskette`, then `/tmp/diskette serve` in the foreground, and open the address it prints at 1440 px.
2. Open a ticket's drawer, press `.` to open its menu, then press a single-key drawer shortcut such as `e`. Expect nothing beyond the open menu; press Escape and the menu closes while the drawer stays open.
3. In the drawer, open the labels popover, type a few letters, press Tab. Expect the focus to move within the popover.
4. Edit the ticket body, select a word, add a link. With the link popover open, press Tab several times. Expect the focus to stay inside the editor.
5. Click the sprint timer in the app bar. With its popover open, press `c`. Expect no New ticket dialog. Press Escape; the popover closes.
6. Stop the server with Ctrl+C.

## User Testing Guide

*Rehearsed 2026-11-05: driven once (steps 2 to 6), 2 steps corrected and re-driven.*
*Needs you: steps 7 and 8, the look of the board.*

### Setup

1. Build the board and the binary from the branch: `npm --prefix /storage/development/lioneil/diskette/web run build`, then `go build -o /tmp/diskette ./cmd/diskette` in `/storage/development/lioneil/diskette`.
2. In a second terminal, run `/tmp/diskette serve --port 0` in `/storage/development/lioneil/diskette` (your own boards keep 7700 and 7701), leave it running, and open the address it prints at full width.

### Walkthrough *(covers VP-5)*

1. Open the board at full width.
2. Open any ticket. Press `.` to open its menu, then press `e`. Expect the menu to stay open and nothing else to happen. Press Escape: the menu closes and the drawer stays.
3. In the drawer, press `l` to open the labels picker, type `bu`, press Tab. Expect the focus to move to the picker's Done button and stay in the picker.
4. Press `e` to edit the body, select a word and click the Link button in the editor toolbar. Press Tab three times. Expect the focus to go to the link form's Apply button, then the body text, then the editor's Cancel button. Press Escape to close the link form, then Escape again to leave the edit without saving a change; the drawer stays open.
5. Close the drawer. Click the sprint timer in the app bar. With its popover open, press `c`. Expect no New ticket dialog.
6. Press Escape. The popover closes. Press `c` again: New ticket opens. Close it.
7. Look at the board, a ticket drawer (its header, its labels, points and due pickers, the comment hint), the Planning page, the sprint timer popover, a drop menu with a count badge and the command palette (Ctrl+P), in the light and the dark theme. Expect them to look as on `main`, apart from the approved changes: an 8px gap between a status dot and its column name, 8px between the drawer header's controls, 12px padding and a 12px gap in every popover, popovers growing in from the edge nearest their trigger, badges spaced by an 8px gap, and the info note's icon 8px from its text.
8. Narrow the window to 390 px and open the sidebar, a drop menu and the sprint timer. Expect them to look as on `main`, with the sidebar's avatar icon at its full size.

### Cleanup

1. Stop the server with Ctrl+C.
