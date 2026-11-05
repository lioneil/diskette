# Build the shared molecule components

Ticket: DEV-0117, part of the epic DEV-0094. The guide pages are `docs/wiki/coding/vue/structure.md` ("A component's tier decides its folder", "Imports go down the tiers") and `docs/wiki/coding/vue/components.md` ("Higher tiers compose layout primitives", "A text part is a prop, a markup part is a family component", "ARIA attributes pass through"). The call site inventory behind every value below is `docs/sdd/DEV-0117-inventory.md` (gitignored). The work starts from `origin/main` at `6a8f78e`, on `feature/DEV-0117-shared-molecules` in the main checkout. The user approved the design on 2026-11-05, and the before and after mockup https://claude.ai/artifact/KzXAhtnZvieiVhxBX13Rk3 (all 15 items, with item 9's field-to-chips gap at 12px) the same day.

## Summary

The ticket builds the components that markup repeated across folders turns into, each with one look settled here: `SheetGrabber`, `StatusDot`, `Badge`, `VisuallyHidden`, `CloseButton`, `OverflowButton`, `AvatarLabel`, `SelectButton`, `EmptyMessage`, `InfoNote`, `Chip` and `KeyCombo` in `controls/`; `EmptyState` and `Popover` in `containers/`; `ColumnStatus` in `board/`; `LabelChip` and `TicketLine` in `ticket/`; `DrawerHeader` and `DrawerBody` in `shells/`. `Flex`, `Grid`, `Banner`, `Avatar` and `Kbd` gain the props the call sites need. The composables stop reading the `.dk-menu`, `.dk-pop`, `.dk-linkpop` and `.mi` classes and read a `data-popover` attribute and the menu item roles. No call site is converted: each folder's migration ticket swaps its own markup for these components, so the board looks and behaves as before, apart from the sprint popover now pausing single-key shortcuts while it is open.

## Facts

- `controls/` and `containers/` are exempt from the layout part of `vue/no-restricted-html-elements` and (except `controls/`) from `local/no-unstyled-class` in `web/eslint.config.js`. `board/`, `ticket/` and `shells/` are not: their components compose `Flex`, `Grid`, `Block` and `List` from `containers/`.
- `Flex` and `Grid` take `tag` and `gap` (`none`, `x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px) from `props/makeLayoutProps.js`. `Grid` has `columns` 1 to 12. Their rules are wrapped in `:where()`.
- `Avatar` has `handle` and `nobody` and renders the vendored `.avatar` (24px; `.lg` 32px). `Kbd` has `mod` and renders `.kbd` (22px, 12px). `Banner` renders `.callout.dk-banner` with a fixed `role="alert"`.
- The vendored rules for these shapes are in `web/src/styles/imago-components.css`: `.sr-only`, `.badge`, `.label`, `.kbd`, `.info-note`, `.callout`, `.select`, `.popover`, `.menu-panel`, `.mi`, `.dock-panel .drawer-head`, `.drawer-body`, `.bottom-sheet .grabber`, `.empty`, `.avatar`, `.kcol-empty`, `.status-dot`. Unconverted call sites still use every one of them.
- The composables read classes: `composables/useFocusTrap.js` (`onKey`, `closest('.dk-menu, .dk-pop')`), `useEscapeClose.js` (`closest('.dk-menu')`), `useShortcuts.js` (`free`, `querySelector('.dk-menu, .dk-pop, .dk-linkpop')`), `useDrawerShortcuts.js` (`onKey`, the same selector) and `useDropMenu.js` (`querySelectorAll('.mi')` on the panel and the submenu panel). `tests/useDrawerShortcuts.test.js` and `tests/useShortcutsGo.test.js` build fixtures with these classes.
- The elements that carry them: the `DropMenu` panel and submenu panel (`.dk-menu`, rows `.mi` with `role` `menuitem`, `menuitemradio` or `menuitemcheckbox`), the label popover in `ticket/TicketMeta.vue` (`.popover.dk-pop`), the link popover in `ticket/BodyEditor.vue` (`.dk-linkpop`), and the sprint popover in `shells/SprintChip.vue` (`.popover.dk-sprint-popover`, in no selector today).
- `CommandPaletteDialog.vue` renders key tokens from `composables/useCommands.js` (`mod`, `then`, any other key); `ShortcutsModal.vue` renders tokens from `composables/useShortcutTable.js` (`Mod`, `then`, `to`, any other key). `mod` shows `⌘` when `usePlatform().isMac` and `Ctrl` otherwise.

## Decisions

### Rules for every file

- No new class starts with `dk-`. A class takes its component's file name in kebab case (`local/class-name-prefix`) and spells out whole words.
- Layout goes through `containers/` components (`Flex`, `Grid`, `Block`, `List`, and `Popover` once built) wherever one fits; no class repeats what a primitive or an atom does. A rule added only so lint passes, or a raised suppression, is a defect: the fix is a primitive's prop.
- Every prop has a one-sentence JSDoc comment on its key, `defineEmits` has a call-signature `@type`, and props use Vuetify vocabulary (`size`, `variant`, `color`, `closable`, `location`).
- Each component carries, in its scoped style and under its own class names, the vendored rules it replaces. The vendored global rules stay in `imago-components.css` while unconverted call sites use them; the folder tickets and DEV-0113 remove them.

### Changes to existing primitives and atoms

- **`Flex`**: `inline` boolean, `display: inline-flex`.
- **`Grid`**: `template` and `phoneTemplate` strings, set as `grid-template-columns` through custom properties; `phoneTemplate` applies at `max-width: 760px`. When `template` is set it replaces `columns`. Named areas are left to the planning folder ticket.
- **`Banner`**: `role` (`alert` default, `status`), `inset` boolean (square, no entry or leave animation, no `flex-shrink`) and `location` (`top` default draws the bottom border, `bottom` draws the top border). An inset banner keeps Banner's `10px 16px` padding and the variant's tint.
- **`Avatar`**: `size` (`small` 16px with 7px initials, 10px icon and no halo; `default` 24px; `large` 32px with 12px initials and a 17px icon). An empty `handle` draws the nobody face with the title "Unassigned", which a `title` attribute overrides. The `nobody` prop keeps working until its callers convert.
- **`Kbd`**: `size` (`default` 22px at 12px; `small` 20px at 11px).

### New components

- **`SheetGrabber`** (`controls/`): no props, 36 by 4px, radius 4px, `--border-strong`, `flex-shrink: 0`, margin `8px auto 0`, `aria-hidden="true"`. The sheet below it spaces its content with a 12px gap. A caller hides it outside a sheet.
- **`StatusDot`** (`controls/`): prop `color` (any CSS color, falling back to `--secondary`), 8px, `aria-hidden="true"`.
- **`ColumnStatus`** (`board/`): prop `column`; an inline `Flex` at gap `small` holding a `StatusDot` with `columnDot(column)` and `columnTitle(column)`. Text size and color inherit.
- **`Badge`** (`controls/`): prop `variant` (`default`, `soft`, `warning`), default slot; 18px high, `0 6px`, radius 9px, `--fs-2xs`, weight 600, sans face, tabular numbers, no margin.
- **`VisuallyHidden`** (`controls/`): prop `tag` (`span` default), default slot; the `.sr-only` rules. `id` and `aria-live` pass through.
- **`CloseButton`** (`controls/`): props `label` (the `aria-label`, default "Close") and `size`; renders `Button icon` with `IconX`; other attributes pass through; the element is reachable from a template ref as `Button`'s is. At `x-small` it is the shared extra small icon button, which replaces the search field's 18px clear button.
- **`OverflowButton`** (`controls/`): props `label` and `expanded`; `Button icon` with `IconEllipsis`, `aria-haspopup="menu"`, `aria-expanded`; `title`, `tabindex` and `aria-keyshortcuts` pass through.
- **`AvatarLabel`** (`controls/`): props `handle`, `name`, `size` and `emptyLabel` (default "Unassigned"). An `Avatar` beside a column of the handle in `strong` (or `emptyLabel`, dim, when `handle` is empty) over `name` in `small`, dim, ellipsed. Gap `small` at `size="small"` and `default` otherwise.
- **`SelectButton`** (`controls/`): props `label` (the `aria-label`), `expanded`, `value` and `size` (`default`: full width, `9px 28px 9px 11px`; `small`: auto width, `5px 28px 5px 8px` at `--fs-md`); default slot for leading content before the ellipsed value; the select look with its chevron; `aria-haspopup="menu"`; `aria-labelledby` passes through.
- **`EmptyState`** (`containers/`): props `title`, `text` and `icon` (a component drawn in the 52px accent-soft circle); slots `art` (an illustration), `actions` and default (text holding markup). A centered column at gap `small`, `36px 20px` padding, dim text, a serif title. `role` passes through.
- **`EmptyMessage`** (`controls/`): props `variant` (`inline`, `centered`) and `bordered`; default slot and slot `icon`. 12.5px, dim, line height 1.45, no italic. `inline`: left aligned, no padding, icon gap 8px. `centered`: centered, `20px 12px` padding. `bordered`: the 1.5px dashed `--border-strong` box at `--radius-sm`. `ticket/SectionEmpty.vue` stays until its callers convert.
- **`InfoNote`** (`controls/`): prop `variant` (`info` default, `warning`), default slot, `IconInfo` built in, root `p`; the `.info-note` rules and the inline `code` rule from `ticket/CliHint.vue` (mono, 0.95em, `--text`). `role` passes through.
- **`Chip`** (`controls/`): props `color` (one of the label tints `secondary`, `editor`, `bug`, `models`, `ux`, `infra`), `size` (`small` 20px, `default` 22px), `closable` and `closeLabel`; emits `click:close`. The `.label` look; when closable, a right-hand 18px X (12px icon, opacity 0.7, 1 on hover with a 16% `currentColor` fill), 2px gap and 2px right padding, as `TicketMeta`'s removable chip draws it today.
- **`LabelChip`** (`ticket/`): props `label`, `size` and `closable`; emits `close`. A `Chip` with `color` from `labelClass(label)` and `closeLabel` "Remove {label}".
- **`KeyCombo`** (`controls/`): props `keys` (strings) and `size` (passed to `Kbd`). An inline `Flex` at gap `x-small`. A `mod` token, in any case, is `<Kbd mod>`; `then` and `to` are plain words at `--fs-xs`, dim, `0 2px` padding, centered; any other token is a `Kbd` with its text unchanged; order is kept; an empty list renders an empty row.
- **`TicketLine`** (`ticket/`): prop `ticket`; slots `code` and `title` (defaulting to the ticket's code and title, so the palette can highlight matches) and `end`. A `Flex` at gap `small`: `TypeGlyph` in its type color, the code (dim, tabular, no shrink), the title (grows, ellipsed), then `end`. The caller supplies the row element (`router-link`, `Button`). `PlanningRow` keeps its own grid.
- **`Popover`** (`containers/`): props `open`, `top`, `left`, `above`, `arrow` (the arrow's offset in px, none when unset) and `maxHeight`; default slot. Fixed at `top` and `left`, `--z-popover`, surface, 1px `--border-strong`, `--radius-float`, `--shadow-float`, `12px` padding, scrolls past `maxHeight`, a `Flex` column at gap `default`, entering with `dk-pop-in` at `--dur` from the edge nearest its trigger. It sets `data-popover="popover"`; `role`, `aria-label`, `id` and listeners pass through. Placement math stays in the callers' composables. The phone bottom sheet and the editor's anchored link popover stay out of it.
- **`DrawerHeader`** (`shells/`, a part of `DrawerPanel`): default slot; a `Flex` row, centered, gap `small`, `min-height: 55px` (46px at phone width), `0 10px 0 18px` padding, a bottom border, no shrink.
- **`DrawerBody`** (`shells/`, a part of `DrawerPanel`): props `reading` (the document padding, `30px clamp(22px, 6%, 40px) 56px`, stable scrollbar gutter; `18px 18px` plus the safe-area inset at phone width) and `indent` (the 34px left padding beside the outline rail); default padding `16px 22px 28px` (`14px 18px` plus the safe-area inset at phone width). It grows and scrolls, and exposes its scroller element.

### The `data-popover` attribute

- In this ticket the existing elements gain it beside their classes: `data-popover="menu"` on both `DropMenu` panels, `data-popover="popover"` on the `TicketMeta` label popover and the `SprintChip` popover, `data-popover="link"` on the `BodyEditor` link popover.
- `useFocusTrap` reads `[data-popover="menu"], [data-popover="popover"]`; `useEscapeClose` reads `[data-popover="menu"]`; `useShortcuts` and `useDrawerShortcuts` read `[data-popover]`; `useDropMenu` reads `[role^="menuitem"]`.
- Behavior stays as it is, except that the open sprint popover now pauses single-key shortcuts and lets Tab move within it, as the label popover does. The user chose this on 2026-11-05. The guide rehearsal found that the board's single keys (such as `c` for New ticket) never checked for an open popover, only key sequences did, so `useShortcuts` now checks `[data-popover]` on that path too: while any menu or popover is open, single board keys do nothing.
- The two test files' fixtures move to the attribute.

### Amendment: call sites whose classes the new components own

`local/no-shared-class` gives a class to the component whose kebab name it equals or starts, so `Badge`, `StatusDot`, `InfoNote`, `Popover` and `DrawerBody` own the vendored `badge`, `status-dot`, `info-note`, `popover` and `drawer-body` classes, and every call site still drawing them fails lint. The user chose on 2026-11-05 to convert those call sites in this ticket, with the looks approved in the mockup:

- Every `badge` site becomes `Badge`. `shells/ReadOnlyBadge.vue` keeps its 28px pill and draws it under its own class names, with no visible change. The badge in a `DropMenu` item label and in the `FilterPopover` button is spaced by the parent's 8px gap.
- Every `status-dot` site becomes `StatusDot`; the four label sites (`PlanningRow`, both rows in `TicketLinks`, the palette's meta) become `ColumnStatus`. The `TicketMeta` dot is 8px.
- Both `info-note` sites (`DocumentDrawer`'s load failure, `CliHint`) become `InfoNote`.
- The `TicketMeta` label popover and the `SprintChip` desktop popover become `Popover`.
- The ticket and document drawers take `DrawerHeader` and `DrawerBody` together.
- A vendored rule no call site uses any more is deleted from `imago-components.css` in the same change.
- Approved by the user after the final review on 2026-11-05: all three `TicketMeta` popovers (label, points, due) take `Popover`'s 12px gap, including above their action rows; `Popover` owns the entrance of every converted popover (180ms from the edge nearest the trigger); `InfoNote`'s icon gap is 8px.

### Tests

By the Sprint 3 test decision, only logic gets a test: `tests/KeyCombo.test.js` covers the token rules on both platforms, and the composable tests follow the new selectors. The linters and the type check cover the components' markup.

A Feature checklist is not needed: the ticket's type is `task`.

## Acceptance Criteria

1. Every component in "New components" exists in its folder with the props, slots and emits listed, and `Flex`, `Grid`, `Banner`, `Avatar` and `Kbd` take the props listed.
2. `KeyCombo` renders `mod` in either case as `⌘` on a Mac and `Ctrl` elsewhere, `then` and `to` as plain words, any other token as a keycap with its text unchanged, in order, and its test passes.
3. The composables read `data-popover` and the menu item roles, no file in `web/src` selects `.dk-menu`, `.dk-pop`, `.dk-linkpop` or `.mi` from JavaScript, and the four popover elements carry the attribute.
4. In the new files, `vue/no-restricted-html-elements`, `local/no-unstyled-class`, `local/class-name-prefix` and `local/no-shared-class` report nothing with suppressions ignored; native elements are only the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a`, plus the one element an atom exists for; no new class starts with `dk-`, and no class repeats a primitive or an atom.
5. The fixed entries are pruned from `web/eslint-suppressions.json`, and `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build` pass in `web/`.
6. The board looks as before apart from the approved mockup changes at the converted call sites, menus, the label popover and the link popover behave as before, and the open sprint popover pauses single-key shortcuts.
7. No file in `web/src` outside the new components draws the `badge`, `status-dot`, `info-note`, `popover` or `drawer-body` class, and `local/no-shared-class` reports none of them.

## Out of Scope

- Converting call sites to the new components, beyond the ones the amendment lists; each folder's ticket does it (DEV-0106 to DEV-0110, DEV-0118).
- Removing the vendored global rules, `ticket/SectionEmpty.vue` and `Avatar`'s `nobody` prop while callers use them (DEV-0113 at the latest).
- `ReadOnlyBadge`, which stays its own 28px pill; the phone bottom sheet; the planning row grid's named areas; the editor's anchored link popover as a `Popover`.

## Verification Plan

### VP-1: The components and props exist (covers AC 1)

- **Preconditions:** the branch.
- **Expectations:** each listed file exists in its folder and declares the listed props, slots and emits with JSDoc.
- **Verified when:** a review of each new and changed file against "Decisions" finds every prop, slot and emit, and `npm run build` in `web/` exits 0.

### VP-2: KeyCombo tokens (covers AC 2)

- **Preconditions:** the branch, `web/node_modules` installed.
- **Expectations:** the token rules hold with `usePlatform` mocked as a Mac and as another platform.
- **Verified when:** `npx vitest run tests/KeyCombo.test.js` in `web/` passes.

### VP-3: Selectors moved to attributes (covers AC 3, 6)

- **Preconditions:** the branch.
- **Expectations:** no JavaScript reads the old classes; the composable tests pass with attribute fixtures.
- **Verified when:** a search of `web/src` for `.dk-menu`, `.dk-pop`, `.dk-linkpop` and `'.mi'` inside `querySelector`, `querySelectorAll` and `closest` finds nothing, the four elements carry `data-popover`, and `npx vitest run tests/useDrawerShortcuts.test.js tests/useShortcutsGo.test.js` passes.

### VP-4: Lint, tests and build (covers AC 4, 5)

- **Preconditions:** the branch, after `npx eslint --prune-suppressions`.
- **Expectations:** the new files are clean with suppressions ignored, and every web check passes.
- **Verified when:** `npx eslint --suppressions-location <a file holding {}>` over the new and changed component files reports nothing for the four rules, a search of the new files finds no `dk-` class, and `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build` in `web/` exit 0.

### VP-5: The board in a browser (covers AC 6)

- **Preconditions:** the board served from the branch at 1440 px.
- **Expectations:** the board looks as before; a drop menu, the label popover and the link popover keep Escape, Tab and shortcut behavior; with the sprint popover open, a single-key shortcut does nothing.
- **Verified when:** the user checks these on the board and confirms them.
