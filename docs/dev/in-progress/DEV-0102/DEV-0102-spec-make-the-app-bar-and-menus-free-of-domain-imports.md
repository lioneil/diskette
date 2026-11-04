# Make the app bar and menus free of domain imports

Ticket: DEV-0102, part of the epic DEV-0094. The guide pages are `docs/wiki/coding/vue/structure.md`: "A shared component that needs a domain piece takes it through a slot" (line 207) and "A shell takes domain pieces through slots" (line 251). The work is on `feature/DEV-0102-domain-free-app-bar-and-menus` in the main checkout, cut from `23eac34`.

## Summary

`local/import-direction` reports 6 imports in 2 files, the two `web/eslint-suppressions.json` entries (count 3 each). `AppBar.vue` imports three domain components and `DropMenu.vue` imports two ticket components and one shell. After this ticket `AppBar` draws two named slots that `layouts/default.vue` fills, `DropMenu` draws two named slots (`type`, `priority`) that three consumers fill, `Scrim` moves from `shells/` to `containers/` so `DropMenu` keeps drawing its own phone scrim, and both suppression entries are gone. The board looks and behaves as before, so there is no mockup and no new setting, shortcut or menu entry.

## Facts

Counted with `npx eslint src` against an empty suppressions file at `23eac34`. No other file reports `local/import-direction`.

- `web/src/components/shells/AppBar.vue:4` imports `@/components/command/CommandPaletteTrigger.vue`, drawn at `:35` between the start and end clusters.
- `web/src/components/shells/AppBar.vue:8` and `:9` import `@/components/shortcuts/ShortcutsTrigger.vue` and `@/components/settings/SettingsTrigger.vue`, drawn at `:40` and `:41` at the end of the end cluster. Its other imports are `controls/`, `icons/` and its own folder (`ReadOnlyBadge`, `SprintChip`, `LiveStatus`), which the rule allows.
- `web/src/components/controls/DropMenu.vue:6` and `:7` import `@/components/ticket/PriorityMark.vue` and `@/components/ticket/TypeGlyph.vue`, drawn at `:108` (`it.type`) and `:109` (`it.prio`) in the leading cell of a row.
- `web/src/components/controls/DropMenu.vue:9` imports `@/components/shells/Scrim.vue`, drawn at `:69` as `<Scrim v-if="isOpen && isPhone" class="dk-menu-scrim" />` inside a `FadeTransition`, with the style `.dk-scrim.dk-menu-scrim` at `:216` that lifts it to the popover layer. `Scrim` has no domain import and no props: it is a generic backdrop. Its importers are `shells/SprintChip.vue:5`, `controls/DropMenu.vue:9` and `layouts/default.vue:4`, and no test imports it.
- `containers/` is an atom folder that `controls/` and `shells/` may import (`import-direction.js` `SHARED`). Its files follow the guide: a comment on each `defineProps` key, classes that start with the file's name, and no native `button`, `input`, `select`, `textarea` or `label`. `Scrim.vue` has three suppressed reports in `eslint-suppressions.json:860` (`jsdoc/require-jsdoc` 1, `local/class-name-prefix` 4, `vue/no-restricted-html-elements` 1, the last being its root `div`). Suppressions are keyed by path, so the move orphans them.
- `DropMenu` already takes domain glyphs through a slot: `<slot v-else name="lead" :item="it" />` at `:112`, filled by `web/src/components/ticket/TicketMenu.vue:32`. The new slots copy that shape.
- `DropMenu` is rendered by 9 components: `board/FilterPopover.vue:23`, `board/NewTicketModal.vue:60`, `board/SortControl.vue:12`, `planning/PlanningRowMenu.vue:16`, `planning/SprintGroup.vue:100`, `ticket/FieldChip.vue:35`, `ticket/TicketLinks.vue:100`, `ticket/TicketMenu.vue:31` and `ticket/TicketMeta.vue:184`. The composables that name `DropMenu` (`useNewTicketModal`, `useTicketActions`, `useStepSelect`, `useSprintMenu`, `useTicketFields`, `useFieldMenus`, `useDropMenu`, `usePlanningRowMenu`, `useContextMenu`) only type or call it and render nothing.
- Items with `type` come from `useFieldMenus.js:31` and items with `prio` from `useFieldMenus.js:37` and `useBoardFilters.js:46`. They reach `DropMenu` through `FieldChip` (the ticket fields), `NewTicketModal` (its type and priority fields) and `FilterPopover` (the priority filter). The other six consumers carry no `type` or `prio` item and change nothing.
- There is no `defineSlots` in `web/src` and none in `docs/wiki/coding`, so slots are documented in the component's leading comment, as `DropMenu.vue:11` does for `lead`, and each `<slot>` keeps its props bound by name.
- `web/tests/` has no test of `AppBar` or `DropMenu` as components, and `@vue/test-utils` is not installed. Tests mount with `createApp` and `h` under `// @vitest-environment happy-dom` (`web/tests/KanbanColumn.test.js`).

## Decisions

1. **`AppBar` takes `search` and `actions` slots.** `search` replaces `<CommandPaletteTrigger />` in the center column and `actions` ends the end cluster after `LiveStatus`, holding the shortcuts and settings triggers in the order they have today. Confidence: high, it is the slot the guide names (`structure.md:254`) and the DOM is unchanged. Alternative rejected: one `actions` slot holding every trigger including the palette, which moves the grid's center column into the slot and makes the layout rebuild the bar's layout. Alternative rejected: moving `ReadOnlyBadge`, `SprintChip` and `LiveStatus` into the layout too, which the rule does not ask for.
2. **`DropMenu` takes `type` and `priority` slots.** Each receives `:item="it"` and replaces the `TypeGlyph` and `PriorityMark` branch in the same `v-else-if` chain, so a row picks the same cell as today. Confidence: high, mirroring `DropMenu.vue:112` and `TicketMenu.vue:32`. Alternative rejected: one generic `lead` slot for every glyph, which makes each consumer redraw the row's glyph logic for avatars, dots and icons that `DropMenu` already draws.
3. **`Scrim` moves to `components/containers/Scrim.vue` and `DropMenu` keeps drawing it.** The user's decision. A scrim is a generic backdrop with no domain data, so it belongs in an atom folder the controls may import, and `DropMenu` needs no `scrim` slot, no layer prop and no change to the `.dk-scrim.dk-menu-scrim` rule. Importers `SprintChip.vue`, `DropMenu.vue` and `layouts/default.vue` change one path each. Confidence: high. Alternatives rejected: a `scrim` slot filled by 9 consumers, and a `layer` prop on `Scrim`, which the move makes unnecessary.
4. **`Scrim.vue` changes only its path.** It already meets the folder's rules except for the three suppressed reports (Facts), and clearing them means renaming `dk-scrim`, which `DropMenu.vue:216`, `SprintChip.vue` and the leaving styles reference, or wrapping its `div` in `Block`. Both are visible-risk edits outside this ticket's reports, so the three suppressed rules carry over to the new path, with the same counts, through the CLI: `npx eslint --prune-suppressions` drops the old path and `npx eslint src/components/containers/Scrim.vue --suppress-all` records the new one. Confidence: medium, the suppress step is checked in Task 2 by reading the diff.
5. **Both import-direction entries leave through `npx eslint --prune-suppressions`**, which also removes any other count the changes bring to zero in those two files, and the file is not edited by hand.
6. **Molecule bar.** Every slot template adds components only: no native element and no class. `AppBar` keeps its 4 native elements and `DropMenu` its markup, both outside this ticket, so no count rises and no migration starts.

## Acceptance Criteria

1. `AppBar.vue` imports no component from `command/`, `shortcuts/` or `settings/`, draws `<slot name="search" />` and `<slot name="actions" />`, and `layouts/default.vue` fills them with `CommandPaletteTrigger`, `ShortcutsTrigger` and `SettingsTrigger`, in the order the bar shows today.
2. `DropMenu.vue` imports nothing from `ticket/` or `shells/`, draws the `type` and `priority` slots where it drew `TypeGlyph` and `PriorityMark`, and still draws the phone scrim itself.
3. `Scrim.vue` is in `components/containers/`, `shells/Scrim.vue` is gone, its three importers use the new path, and its rendered markup and style are unchanged.
4. `FieldChip` and `NewTicketModal` fill `type` and `priority`, and `FilterPopover` fills `priority`, with the same glyph components and props `DropMenu` used.
5. `npx eslint src` against an empty suppressions file reports 0 `local/import-direction`, and `web/eslint-suppressions.json` has no `local/import-direction` entry and no `shells/Scrim.vue` entry, and the three Scrim reports it held now sit under `containers/Scrim.vue` with the same counts.
6. `npm run lint`, `npm run lint:rules` and `npx vitest run` exit 0, and the new tests fail on the old code for the stated reason before the change.
7. At 1440 px and 390 px the app bar, every drop menu (type, priority, filter, sort, ticket actions, row menu, sprint menu, link kind) and the phone bottom sheet with its scrim and the sidebar sheet's scrim look and behave as before, with no console warning.
8. `docs/wiki/coding/` is unchanged.

## Out of Scope

- The other suppressions of `AppBar.vue` and `DropMenu.vue` (`local/class-name-prefix`, `local/no-unstyled-class`, `jsdoc/require-jsdoc`, `local/no-shared-class`, `vue/no-restricted-html-elements`), which later tickets of the epic clear.
- Clearing `Scrim`'s three suppressed reports, a domain wrapper around `DropMenu` and a `scrim` slot (decisions 3 and 4).
- A mockup, a Feature checklist and wiki pages: no UI changes.

## Verification Plan

### VP-1: The app bar takes its domain pieces through slots (covers AC 1)

- **Preconditions:** the branch, with `web/node_modules` installed.
- **Expectations:** `AppBar` renders what the layout passes into `search` and `actions` at the old positions, and renders neither a palette trigger nor a settings button when given nothing.
- **Verified when:** `npx vitest run tests/AppBar.test.js` passes, `grep -n "components/\(command\|shortcuts\|settings\)/" src/components/shells/AppBar.vue` prints nothing, and `grep -n "CommandPaletteTrigger\|ShortcutsTrigger\|SettingsTrigger" src/layouts/default.vue` prints the three imports and the three uses.

### VP-2: The drop menu takes its glyphs through slots and the scrim is a container (covers AC 2, 3, 4)

- **Preconditions:** the branch.
- **Expectations:** a row with `type` renders the `type` slot, a row with `prio` renders the `priority` slot, both receive the row's item, and a row with a `dot` still draws its own cell. At phone width an open menu still draws its own scrim in `body`. `Scrim` lives in `containers/` and every importer follows it.
- **Verified when:** `npx vitest run tests/DropMenu.test.js` passes, `grep -n "ticket/\|shells/" src/components/controls/DropMenu.vue` prints nothing, `ls src/components/shells/Scrim.vue` fails and `ls src/components/containers/Scrim.vue` succeeds, `grep -rn "shells/Scrim" src tests` prints nothing, and `grep -L "TypeGlyph\|PriorityMark" src/components/ticket/FieldChip.vue src/components/board/NewTicketModal.vue src/components/board/FilterPopover.vue` prints nothing.

### VP-3: The scrims look as before (covers AC 3)

- **Preconditions:** VP-2 holds and `npm run build` succeeds.
- **Expectations:** `git diff -M` shows `Scrim.vue` as a rename with no content change, the menu's phone scrim sits one step under the menu panel, and the sidebar sheet's scrim sits under the sheet.
- **Verified when:** `git diff -M --stat 23eac34 -- src/components` lists `Scrim.vue` as a rename with 0 changed lines, and the browser step of VP-6 at 390 px shows the menu panel above its scrim and the sidebar sheet above its own.

### VP-4: No import-direction report remains (covers AC 5)

- **Preconditions:** VP-1 and VP-2 hold.
- **Expectations:** the rule reports nothing with suppressions ignored, and the pruned suppressions file has no entry for it.
- **Verified when:** `echo '{}' > /tmp/no-suppressions.json && npx eslint src --suppressions-location /tmp/no-suppressions.json 2>&1 | grep -c 'local/import-direction'` prints `0`, `npx eslint --prune-suppressions` exits 0, `grep -c "local/import-direction" eslint-suppressions.json` prints `0`, `grep -c "shells/Scrim" eslint-suppressions.json` prints `0`, and `grep -c "containers/Scrim" eslint-suppressions.json` prints `1`.

### VP-5: Lint, tests and docs (covers AC 6, 8)

- **Preconditions:** VP-1 to VP-4 hold.
- **Expectations:** every check passes and the guide folder is unchanged.
- **Verified when:** `npm run lint`, `npm run lint:rules` and `npx vitest run` in `web/` exit 0, and `git diff 23eac34 --stat -- docs/wiki/coding` prints nothing.

### VP-6: The board looks and behaves as before (covers AC 7)

- **Preconditions:** `npm run build` in `web/`, then `go build -o /tmp/diskette ./cmd/diskette` from the repository root, then `/tmp/diskette serve` in the foreground (`127.0.0.1:7700`), driven in a headless browser with the console captured.
- **Expectations:** at 1440 px the app bar shows the toggle, the brand, the palette trigger in the center, then the read-only badge (when read-only), the sprint chip, the live status, the shortcuts button and the settings button, and each opens its dialog. The type and priority menus of a ticket and of the New ticket modal show their glyphs, the board's priority filter shows the priority marks, and the sort, ticket actions, link kind, planning row and sprint menus open, move with the arrows and close on Escape. At 390 px a menu rises as a bottom sheet with a dimmed scrim behind it that closes the menu when tapped, and the sidebar sheet still opens over its own scrim.
- **Verified when:** the run lists each observation as seen and the console shows 0 errors and 0 warnings.
