# Add shared props factories and rename props to Vuetify names

Ticket: DEV-0103, part of the epic DEV-0094 (row 9 of the analysis's ticket table). The guide pages are `docs/wiki/coding/vue/structure.md` ("`props/` holds shared prop declarations" at line 325) and `docs/wiki/coding/vue/components.md` ("A family shares its props through a factory" at line 321). The work starts from `main` at `6dc8247`, on `feature/DEV-0103-vuetify-props` in the main checkout.

## Summary

`web/src/props/makeControlProps.js` is created with the guide's `label`, `hint`, `errorMessages` and `disabled`, and `TextField` and `TextArea` declare their props through it. `TextField`'s `error` becomes `errorMessages`, both controls render `hint` with `ControlHint` and bind `disabled` to their native element. `Button`'s `iconOnly` becomes `icon` and its `size` takes Vuetify's scale with Vuetify's default, so buttons that name no size grow to the plain `.btn` size, a visible change the user approves from a before and after. `Modal`'s `dialogClass` becomes `contentClass`, `backdropClass` becomes the plain `class` attribute, `describedby` becomes a plain `aria-describedby` attribute, and `narrow` becomes `maxWidth`. Every caller changes with them, and the `jsdoc/require-jsdoc` reports of `Modal`, `TextField` and `TextArea` leave `web/eslint-suppressions.json`.

## Facts

- `web/src/props/` holds `makeLayoutProps.js` only. `web/eslint.config.js:80` applies `local/props-shape` to `src/props/**/*.js`, and `web/eslint-suppressions.json` has no `local/props-shape` entry.
- `Button.vue` declares `variant`, `size` (`xs`, `sm`, `lg` or `xl`, default `sm`), `iconOnly`, `to` and `href`, and renders `['btn', variant, size, { 'icon-only': iconOnly }]`. The Gesso rules are in `web/src/styles/imago-components.css:34` to `:51`: `.btn` is `fs-ui` with `9px 16px` padding, `.btn.sm` is 13px with `7px 12px`, `.btn.icon-only` has `8px` padding and `.btn.icon-only.sm` `4px`. The class names `xs`, `sm`, `lg`, `xl` and `icon-only` stay; only the props change.
- 16 files use `icon-only` on a `Button`: `shells/SprintChip.vue`, `shells/AppBar.vue`, `controls/CopyButton.vue`, `controls/SearchInput.vue`, `controls/Modal.vue`, `document/DocumentDrawer.vue`, `planning/SprintGroup.vue`, `planning/BacklogGroup.vue`, `planning/PlanningRow.vue`, `board/KanbanColumn.vue`, `shortcuts/ShortcutsTrigger.vue`, `settings/SettingsTrigger.vue`, `ticket/TicketMenu.vue`, `ticket/ItemDetail.vue` and `ticket/TicketLinks.vue`, plus `Button.vue` itself.
- 20 `Button` elements pass `size="xs"` or `size="sm"`, in `shells/OfflineBanner.vue`, `shells/SprintDetails.vue`, `controls/SearchInput.vue`, `ticket/BodyEditor.vue`, `board/KanbanColumn.vue`, `ticket/ItemDetail.vue`, `board/KanbanBoard.vue`, `ticket/TicketLinks.vue` and `ticket/ConflictNotice.vue`. The others pass no size and render `sm` today.
- `Modal.vue` declares `title`, `label`, `describedby`, `backdropClass`, `dialogClass`, `autofocusClose`, `closable`, `sheet` and `narrow` with line comments, and inherits attributes onto its `.backdrop` root. `narrow` adds `dk-narrow`, a scoped rule with `max-width: 440px` and `max-height: calc(100dvh - 40px)`; the vendored `.dialog` has `max-width: 480px` and `max-height: calc(100vh - 40px)`, and on a phone the scoped `.dk-sheet .dialog` sets `max-width: none`.
- `Modal` callers: `CommandPaletteDialog.vue` (`backdrop-class`, `:dialog-class`, `:sheet="false"`), `ConfirmDialog.vue` (`:dialog-class`, `:describedby`), `ShortcutsModal.vue` and `SettingsModal.vue` (`backdrop-class`, `SettingsModal` also `dialog-class`), and `AddDocumentModal.vue`, `NewTicketModal.vue` and `SprintDialog.vue` (`narrow`). `app.css` and the callers' styles select the backdrop by the classes they pass (`.backdrop.dk-shortcuts`, `.dk-settings`, `.dk-palette`).
- `TextField.vue` declares `label`, `type`, `placeholder`, `error` (a string) and `autofocus`, renders `.field.invalid` with the error in a `p.field-hint` that the input's `aria-describedby` names, and passes other attributes to the input. Its `error` callers are `BodyEditor.vue:158`, `NewTicketModal.vue:39` and `:56`, `TicketMeta.vue:209`, `AddDocumentModal.vue:47`, `TicketTitle.vue:48` and `SprintDialog.vue:53`. `TextArea.vue` declares `label` only. Neither declares `hint` or `disabled`, and no caller passes `hint` to either.
- `ControlHint.vue` renders `<p class="field-hint"><slot /></p>` and takes its `id` as an attribute.
- With suppressions ignored, `jsdoc/require-jsdoc` reports 10 times in `Modal.vue` (its props and `defineEmits`), 6 in `TextField.vue` and 1 in `TextArea.vue`; their other entries (`local/class-name-prefix`, `local/no-global-component-class`) belong to DEV-0104 and DEV-0106. `Button.vue` has no `jsdoc` report.
- `npx vitest run` in `web/` passes 83 files and 754 tests. The component tests mount with `createApp` and `h` under `// @vitest-environment happy-dom`.

## Decisions

- `makeControlProps.js` copies `structure.md:368` to `:387`, with its `@template`. `TextField` and `TextArea` are its two consumers. `RadioGroup`, `RadioOption` and `SearchInput` wait for the DEV-0104 rebuild; `SearchInput`'s `label` is an accessible name, a different meaning. Each consumer carries the comment `components.md:370` gives above the call.
- `errorMessages` is a string or a list. Any non-empty message marks the control invalid (`.invalid`, `aria-invalid`), and the control shows the first one, as Vuetify's default `maxErrors` of 1 does. `hint` shows through `ControlHint` under the field while there is no error message; the native element's `aria-describedby` names whichever is shown. `disabled` binds to the native `input` or `textarea`.
- `Button`'s `size` takes `x-small`, `small`, `default`, `large` or `x-large`, default `default` (the user's choice), and maps them to `xs`, `sm`, no class, `lg` and `xl`. Callers change `xs` to `x-small` and `sm` to `small`. Buttons that pass no size are left as they are and grow to `.btn` (`9px 16px`, icon buttons `8px`); the user chose that over adding `size="small"` to each.
- That growth is a visible change. Right after the `Button` change, a before and after of the board, the ticket drawer, a modal and the planning view at 1440 px and 390 px goes to the user, and the work waits for approval before the next task.
- The user approved the before and after on 2026-11-05 with amendments, to save vertical space and line up the action controls. The app bar's buttons (sidebar toggle, sprint chip, keyboard shortcuts, settings) take `x-small`. The board header's filter menus, sort button and Clear take `small`. Primary buttons are `default`, so the body editor's link Apply and Remove link and its Cancel and Save drop their smaller sizes. A text field is as tall as a default button: every `.input` is 34px (`web/src/styles/app.css`), which replaces the 41px form dialog rule and the add-document row's 40px rule; the ticket title field keeps its own height because it takes the heading's font.
- `Button`'s `iconOnly` becomes `icon`, a `Boolean` as before, and still adds the `icon-only` class.
- `Modal` sets `inheritAttrs: false`, binds `$attrs.class` to `.backdrop` and every other attribute to `.dialog`. That is where VDialog's `class` lands (its overlay), and it lets `ConfirmDialog` pass `aria-describedby` as a plain attribute. `dialogClass` becomes `contentClass`, the VDialog name.
- `narrow` becomes `maxWidth`, VDialog's name: a number of pixels or a CSS length. It sets `--dialog-max-width` on the dialog, and a scoped `.dialog { max-width: var(--dialog-max-width, 480px) }` reads it, so the phone sheet's `max-width: none` still wins. The three form modals pass `:max-width="440"`. The `100dvh` max-height that only narrow dialogs had moves to every `Modal` dialog; on a desktop browser `dvh` equals `vh`.
- `sheet` stays: Vuetify's nearest names (`fullscreen`, `VBottomSheet`) mean something else.
- Every rewritten prop declaration gets a JSDoc comment per key and `defineEmits` a call-signature `@type`, which clears the `jsdoc/require-jsdoc` reports of the three files. `npx eslint --prune-suppressions` then removes their entries.
- A Feature checklist is not needed: the ticket's type is `task`.

## Acceptance Criteria

1. `web/src/props/makeControlProps.js` exports `makeControlProps`, which returns `label`, `hint`, `errorMessages` and `disabled` with the caller's own props spread last, and its test passes.
2. `TextField` and `TextArea` declare their props through `makeControlProps`. `TextField` shows the first error message and marks itself invalid when `errorMessages` holds any message, shows `hint` while it has none, points `aria-describedby` at the shown text, and both bind `disabled` to their native element.
3. `grep -rnE ":error=|\berror=\"" web/src --include=*.vue` finds no `TextField` attribute, and the seven former `error` callers pass `error-messages`.
4. `Button` takes `icon` and `size` on Vuetify's scale with default `default`, renders the matching Gesso class, and `grep -rnE "icon-only|size=\"(xs|sm|lg|xl)\"" web/src --include=*.vue` finds only the `icon-only` class inside `Button.vue`.
5. `Modal` takes `contentClass` and `maxWidth`, sends `class` to the backdrop and other attributes to the dialog, and `grep -rnE "backdrop-class|dialog-class|:describedby|<Modal[^>]*\bnarrow\b" web/src/components --include=*.vue` prints nothing.
6. The user approved the before and after of the grown buttons, and the board otherwise looks and behaves as before: the palette, confirm, settings, shortcuts and three form modals open with their sizes, classes and description as before.
7. With suppressions ignored, `jsdoc/require-jsdoc` reports nothing in `Modal.vue`, `TextField.vue` and `TextArea.vue`, and `src/props` has no report. `web/eslint-suppressions.json` lost those entries and gained nothing.
8. `npm run lint`, `npm run lint:rules`, `npx vitest run` and `npm run build` in `web/` exit 0.
9. `docs/wiki/coding/` is unchanged.

## Out of Scope

- Rebuilding `TextField`, `TextArea`, `SearchInput`, `RadioOption` and `RadioGroup` on the control atoms, a `size` prop on the fields, and the `field` and `field-hint` classes (DEV-0104).
- The `class-name-prefix` and `no-global-component-class` reports of the four files (DEV-0104, DEV-0106).
- Renaming `sheet`, `autofocusClose` or `closable`.
- Restoring the old look of buttons that pass no size.

## Verification Plan

### VP-1: The control factory and its two consumers (covers AC 1, 2, 3)

- **Preconditions:** the branch, with `web/node_modules` installed.
- **Expectations:** `makeControlProps` merges the shared and own props; `TextField` and `TextArea` render the label, hint, first error message, invalid state, `aria-describedby` and `disabled` their props name.
- **Verified when:** `npx vitest run tests/makeControlProps.test.js tests/TextField.test.js tests/TextArea.test.js` in `web/` passes, and the `grep` of AC 3 finds no `TextField` `error` attribute.

### VP-2: Button and Modal props (covers AC 4, 5)

- **Preconditions:** VP-1 holds.
- **Expectations:** `Button` maps each size to its class and `icon` to `icon-only`; `Modal` routes `class` to the backdrop, other attributes and `contentClass` to the dialog, and `maxWidth` to `--dialog-max-width`.
- **Verified when:** `npx vitest run tests/Button.test.js tests/Modal.test.js` passes and the `grep` of AC 4 prints only the `icon-only` class line of `Button.vue` and the `grep` of AC 5 prints nothing.

### VP-3: The board in a browser (covers AC 6)

- **Preconditions:** `npm run build` in `web/`, then `go build -o /tmp/diskette ./cmd/diskette` from the repository root, then `/tmp/diskette serve` in the foreground.
- **Expectations:** buttons that name no size are the plain `.btn` size the user approved; the palette is a floating dialog on a phone, the confirm dialog is described by its message, the settings and shortcuts backdrops keep their classes, the three form modals are 440px wide on a desktop and a sheet on a phone, and the console shows no error.
- **Verified when:** the user's approval of the before and after is recorded in the plan's progress notes, and a browser pass at 1440 px and 390 px reads those computed values from each dialog with no console error.

### VP-4: Lint, suppressions and the suite (covers AC 7, 8, 9)

- **Preconditions:** VP-1 and VP-2 hold.
- **Expectations:** the rewritten files have no `jsdoc` report, their entries are gone and nothing was added, and every check passes.
- **Verified when:** `npx eslint src/props src/components/controls/{Modal,TextField,TextArea}.vue --suppressions-location <an empty {} file>` reports no `jsdoc` or `props-shape` error, `git diff 6dc8247 -- web/eslint-suppressions.json` shows only removed lines, `npm run lint`, `npm run lint:rules`, `npx vitest run` and `npm run build` exit 0, and `git diff 6dc8247 --stat -- docs/wiki/coding` prints nothing.
