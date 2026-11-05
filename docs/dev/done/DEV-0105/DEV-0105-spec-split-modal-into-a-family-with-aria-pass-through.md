# Split Modal into a family with ARIA pass-through

Ticket: DEV-0105, part of the epic DEV-0094. The guide pages are `docs/wiki/coding/vue/components.md` ("A text part is a prop, a markup part is a family component" at line 1375, the `Modal` row at `:1385`; "ARIA attributes pass through" at line 1627) and `docs/wiki/coding/vue/structure.md:21` (`Modal` in `containers/`). The work starts from `main` at `6e8549b`, on `feature/DEV-0105-modal-family` in the main checkout. The user approved the design, with the uniform phone sheet, on 2026-11-05.

## Summary

`web/src/components/controls/Modal.vue` moves to `web/src/components/containers/Modal.vue` and gains three part components beside it, `ModalHeader`, `ModalBody` and `ModalFooter`, which read the dialog's state from a new `useModal` composable through provide and inject. `Modal` sends `class` and `style` to its scrim and every other attribute to the `role="dialog"` element through the existing `useSplitAttrs`, so callers write `aria-label` and `aria-describedby` as plain attributes. The seven dialogs use the parts, the 16 molecule rules that restyle the dialog go, and the vendored `.backdrop` and `.dialog` rules move into the family. The board looks as before on a desktop; on a phone every sheet dialog slides up and stops at 90dvh.

## Facts

- `controls/Modal.vue` renders `.backdrop` (with `dk-sheet` when `sheet` is true) around `.dialog`, a `.dialog-head` with a `head` slot that replaces the title row and the close `Button`, the default slot, and `.dialog-foot` from a `foot` slot. Its props are `title`, `label`, `contentClass`, `maxWidth`, `autofocusClose`, `closable` and `sheet`, and it already splits `class` and `style` from the other attributes by hand. It calls `useEscapeClose` and `useFocusTrap`.
- The seven callers: `controls/ConfirmDialog.vue`, `settings/SettingsModal.vue`, `shortcuts/ShortcutsModal.vue`, `ticket/AddDocumentModal.vue`, `planning/SprintDialog.vue`, `board/NewTicketModal.vue` and `command/CommandPaletteDialog.vue`. Each but the palette wraps `Modal` in `Teleport` and `FadeTransition`, which adds `dk-leaving` to the scrim while it leaves.
- `label` is passed by `ConfirmDialog.vue` (always, with `title` empty when the confirm shows art) and `CommandPaletteDialog.vue`. The `head` slot is used by `ConfirmDialog.vue` (the art hero, with `h2.dialog-title`) and `CommandPaletteDialog.vue` (the `SearchInput`). The `foot` slot is used by `ConfirmDialog.vue`, `SprintDialog.vue`, `NewTicketModal.vue`, `AddDocumentModal.vue` and `CommandPaletteDialog.vue` (the key hint bar).
- 5 raw `.dialog-body` call sites: `SettingsModal.vue:35`, `ShortcutsModal.vue:21`, `AddDocumentModal.vue:16`, `SprintDialog.vue:46` (a `form`) and `NewTicketModal.vue:34` (a `form`).
- The 16 molecule rules: `CommandPaletteDialog.vue` `.backdrop.dk-palette` (top alignment, `padding: 7px 12px 12px`, `background: rgba(0, 0, 0, 0.14)`; `padding: 6px 6px 12px` up to 760px), `.dk-palette :deep(.dialog.palette)` (`max-width: 640px`, `dk-pop-in` from top center), `.backdrop.dk-leaving :deep(.dialog)` (`dk-sink`), `.dk-palette :deep(.dialog-foot)` (hidden up to 760px); `SettingsModal.vue` `.dk-settings :deep(.dialog)` (`max-width: 640px`, `max-height: min(860px, calc(100dvh - 40px))`; `90dvh` up to 760px), `.dk-settings .dialog-body` (`padding: 4px 22px 24px`, `color: var(--text)`; `0 16px 20px` up to 760px), and the phone `dk-sheet-in` and `dk-sheet-out` rules; `ShortcutsModal.vue` the phone `90dvh` and the `dk-sheet-in` and `dk-sheet-out` rules.
- `styles/app.css:89` to `:95` list `.backdrop`, `.backdrop .dialog`, `.backdrop.dk-leaving`, `.backdrop.dk-leaving .dialog`, `.dk-palette .dialog.palette`, `.backdrop.dk-settings .dialog` and `.backdrop.dk-shortcuts .dialog` in the reduced-motion block; `:141` gives `.dialog-body` room for focus rings.
- `styles/imago-components.css:325` to `:342` hold `.backdrop`, `.backdrop[hidden]`, `.backdrop.top`, `.dialog`, `.dialog-head`, `.dialog-title`, `.dialog-body` (with the `:not(.flush)` edge rules and `.dialog-body p`), `.dialog-foot`, `.dialog.flush` with its head and foot, and `.dialog.confirm`; `:1663` and `:1664` the unused `.sheet-phone` rules. `.dialog.confirm`, `.backdrop.top` and `.sheet-phone` have no user. `.palette*` at `:345` to `:355` belongs to the palette's content.
- `containers/` is exempt from `local/no-unstyled-class` and from the layout part of `vue/no-restricted-html-elements` in `web/eslint.config.js` (the `ignores` of the `src/**/*.vue` block), so the family's native elements are checked by review, as the control atoms were.
- `web/tests/Modal.test.js` asserts `.backdrop`, `.dialog`, the attribute split and `maxWidth`.
- `web/eslint-suppressions.json` has entries for `controls/Modal.vue` and for each of the seven callers.

## Decisions

- **Shared state.** `Modal` calls `useModal(state)` from `composables/useModal.js`, which provides `close`, `closable`, `autofocusClose`, `flush` and `titleId`, and the parts call `useModal()` to inject it. Provide and inject keep two open dialogs separate, as `useRadioGroup` does.
- **`Modal`** (`containers/Modal.vue`): props `title`, `contentClass`, `maxWidth`, `maxHeight` (new, same forms as `maxWidth`), `closable`, `autofocusClose`, `sheet`, `flush` (new) and `location` (new, `center` or `top`, default `center`). `label` is removed: callers pass `aria-label`. `inheritAttrs: false` with `useSplitAttrs`: `rootAttrs` on the scrim, `elementAttrs` on the dialog. The root is `Flex` with class `modal-scrim`, the dialog `Flex tag="section" direction="column"` with class `modal`, `role="dialog"`, `aria-modal="true"`, and `aria-labelledby` set to `titleId` when `title` is given. With a `title`, `Modal` draws `<ModalHeader :title="title" />` before the default slot; without one, a caller that wants a header puts `ModalHeader` in the default slot.
- **`location="top"`** aligns the dialog to the top with the palette's padding (7px 12px 12px; 6px 6px 12px up to 760px), the lighter scrim (`rgba(0, 0, 0, 0.14)` becomes a `--scrim-light` token in `styles/imago-tokens.css`, the same in both themes) and the `dk-pop-in` entrance from top center.
- **The phone sheet** (`sheet` true, up to 760px): every sheet dialog fills the width, rests on the bottom edge, stops at `max-height: 90dvh`, enters with `dk-sheet-in` and leaves with `dk-sheet-out`. This is the one approved visual change; it replaces the per-dialog rules of Settings and Shortcuts.
- **`ModalHeader`**: prop `title`, default slot for markup. It draws `h2` with class `modal-header-title` and `id` from `titleId` when `title` is given, then the slot, then the close `Button` when `closable` (autofocused when `autofocusClose`). When `flush`, it takes the flush padding and bottom border.
- **`ModalBody`**: prop `tag` (`div` by default; `form` for the two form dialogs). It grows, scrolls, and keeps room for focus rings (the rule from `app.css:141`). Its padding comes from `flush`: Settings' `4px 22px 24px`, `0 16px 20px` up to 760px, when flush; the edge-to-edge scroll padding of `.dialog:not(.flush) > .dialog-body` otherwise. `.dialog-body p` becomes a margin rule inside `ModalBody`.
- **`ModalFooter`**: default slot, actions on the right with 20px above and a 12px gap (`default` on the gap scale; it was 10px, and the user chose 12px on 2026-11-05); when `flush`, its own padding, a top border and the items start on the left.
- **Callers.** Settings: `flush`, `max-width="640"`, `max-height="min(860px, calc(100dvh - 40px))"`, and its `color: var(--text)` moves to its own section class. Shortcuts: no props beyond what it has. The palette: `location="top"`, `flush`, `:sheet="false"`, `max-width="640"`, `aria-label="Command palette"`, `ModalHeader` around the `SearchInput`, and `ModalFooter` under `v-if` on `useMediaQuery('(min-width: 761px)')`. ConfirmDialog: `aria-label` in place of `label`, `ModalHeader` around the art hero, whose heading takes a class named after `ConfirmDialog`. The two forms become `ModalBody tag="form"`. The callers' `class` and `content-class` no longer carry `dk-settings`, `dk-shortcuts`, `dk-palette`, `flush` or `palette`; `palette` stays only if the palette's own `.palette*` content rules need it, and then on an element of the palette.
- **Amendment, approved by the user on 2026-11-05 from the mockup https://claude.ai/artifact/JRZfxkjZV9FjfHPApLem7U:** `flush` defaults to true, so every dialog but ConfirmDialog (which passes `:flush="false"`) has the flush header (`13px 18px`, a line under the title). A flush body's content is 16px from the top and 18px from the sides (12px up to 760px), 20px from the bottom as the last part; a flush footer pads `12px 18px` with a line above it and its actions on the right, 12px apart; `ModalFooter` takes `justify` so the palette's hint bar keeps its start alignment. NewTicketModal and SprintDialog lay out their fields with `ModalBody tag="form"` around a `Flex` column at the `default` 12px gap, replacing `.dk-form` and `.dk-sprint-form`. On a phone a flush sheet adds only the safe-area inset below its last part. The Keyboard shortcuts search, width and columns are DEV-0124.
- **Removed:** the 16 molecule rules, `app.css:89` to `:95` and `:141` (the family states its own reduced-motion rule), and `imago-components.css:325` to `:342`, `:1663` and `:1664`.
- **Tests:** `web/tests/Modal.test.js` follows the new classes and covers the attribute split, `maxWidth` and `maxHeight`, and `useModal` reaching a part. No other component tests, by the Sprint 3 test decision.
- A Feature checklist is not needed: the ticket's type is `task`.

## Acceptance Criteria

1. `containers/Modal.vue`, `ModalHeader.vue`, `ModalBody.vue`, `ModalFooter.vue` and `composables/useModal.js` exist, `controls/Modal.vue` is gone, and every import points at the new path.
2. `aria-label`, `aria-describedby` and any other non-class attribute passed to `Modal` land on the `role="dialog"` element; `class` and `style` land on the scrim; `Modal` has no `label` prop.
3. The seven dialogs use `ModalHeader`, `ModalBody` and `ModalFooter` for their header markup, body and actions, with no `head` or `foot` slot left and no `.dialog-body`, `.dialog-title`, `.dialog`, `.backdrop`, `.dialog-head` or `.dialog-foot` class in `web/src`.
4. The 16 molecule rules, `app.css:89` to `:95` and `:141`, and the vendored dialog rules are gone, and no molecule rule restyles a family part.
5. In the family files, `vue/no-restricted-html-elements`, `local/no-unstyled-class`, `local/class-name-prefix` and `local/no-shared-class` report nothing with suppressions ignored, and native elements are only `h2` and the text elements.
6. The fixed entries are pruned from `web/eslint-suppressions.json`, and `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build` pass in `web/`.
7. On a desktop each dialog looks and moves as before, apart from the approved flush header, footer and form gap; on a phone each sheet dialog slides up from the bottom edge and stops at 90dvh, and the palette keeps its top placement; with reduced motion nothing animates.
8. Escape, a press on the scrim and the close button close each dialog, Tab stays inside it, and the dialog's accessible name and description read as before.

## Out of Scope

- `CloseButton` (DEV-0117); `ModalHeader` keeps the current `Button` with `IconX`.
- The palette's own `.palette*` content rules and the dialogs' `dk-*` content classes, which their folder tickets migrate.
- `Card`, `Tabs` and other families.

## Verification Plan

### VP-1: The family and its composable (covers AC 1, 2)

- **Preconditions:** the branch, with `web/node_modules` installed.
- **Expectations:** `Modal` splits attributes between scrim and dialog, applies `maxWidth` and `maxHeight`, labels itself by its title, and a part reads `close`, `closable` and `flush` through `useModal`.
- **Verified when:** `npx vitest run tests/Modal.test.js` in `web/` passes, and a search of `web/src` finds no import of `controls/Modal.vue`.

### VP-2: Callers and removed rules (covers AC 3, 4)

- **Preconditions:** the branch.
- **Expectations:** no dialog class from the old markup and no `head` or `foot` slot on `Modal` remains in `web/src`; the 16 rules and the `app.css` and vendored rules are absent.
- **Verified when:** a search of `web/src` for `dialog-body`, `dialog-title`, `dialog-head`, `dialog-foot`, `.backdrop`, `class="dialog`, `#head` and `#foot` on a `Modal` returns nothing, and review of the seven callers' styles finds no rule reaching a family part.

### VP-3: Lint, tests and build (covers AC 5, 6)

- **Preconditions:** the branch, after `npx eslint --prune-suppressions`.
- **Expectations:** the family files are clean with suppressions ignored and every web check passes.
- **Verified when:** `npx eslint --suppressions-location <a file holding {}> src/components/containers/Modal*.vue src/composables/useModal.js src/composables/useModalSize.js src/composables/useComponentElement.js` reports nothing for the four rules; `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build` in `web/` exit 0.

### VP-4: The board in a browser (covers AC 7, 8)

- **Preconditions:** the board served from the branch, at 1440 px and at 390 px, in both themes and with reduced motion on.
- **Expectations:** each of the seven dialogs opens, looks as before on a desktop, slides up as a sheet on a phone (the palette excepted), closes by Escape, scrim and close button, keeps Tab inside, and announces its name and description.
- **Verified when:** the user checks the dialogs on the board and confirms them.
