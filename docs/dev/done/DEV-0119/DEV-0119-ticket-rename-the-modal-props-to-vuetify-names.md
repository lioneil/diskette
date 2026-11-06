---
title: Rename the Modal props to Vuetify names
type: task
priority: Critical
assignee: lioneil
reporter: lioneil
labels: [web, style-guide, components]
points: 2
parent: DEV-0094
sprint: SPRINT-0002
created: 2026-11-05T01:17:48+08:00
updated: 2026-11-06T13:58:18+08:00
links: {blocks: [DEV-0105]}
resolved: 2026-11-05T02:08:35+08:00
rank: 108544
---

Part of DEV-0094, the migration of `web/` to the Coding Style Guide in `docs/wiki/coding/`. Split from DEV-0103, which renamed the `TextField`, `TextArea` and `Button` props and merged without the `Modal` half. The design is DEV-0103's, approved on 2026-11-04: its spec and plan (Phase 3, Task 6) carry the full detail and the test list.

### Scope

- `Modal.vue` sets `inheritAttrs: false`. The plain `class` attribute goes to the backdrop with `backdrop` and `dk-sheet`; every other attribute goes to the dialog through a `withoutClass($attrs)` function the template calls, because `useAttrs()` is not reactive. The dialog's own `role`, `aria-modal`, `aria-labelledby` and `aria-label` come after the bind, so a caller cannot override them.
- Props: `title`, `label`, `contentClass` (`[String, Array]`), `maxWidth` (`[Number, String]`), `autofocusClose`, `closable` and `sheet`. `describedby`, `backdropClass`, `dialogClass` and `narrow` are removed with no alias. Each prop key gets a JSDoc comment, and `defineEmits` gets `/** @type {{(e: 'close'): void}} */`.
- `maxWidth` sets `--dialog-max-width` on the dialog (a number in px), and the scoped `.dialog` rule reads `max-width: var(--dialog-max-width, 480px)` in place of `.dialog.dk-narrow`, so the phone sheet's `max-width: none` still wins.
- Callers:
  - `CommandPaletteDialog.vue`: `class="dk-palette"`, `:content-class="['flush', 'palette']"`, `:sheet="false"` stays.
  - `ConfirmDialog.vue`: `:content-class=`, `:aria-describedby="messageId"`.
  - `ShortcutsModal.vue`: `class="dk-shortcuts"`.
  - `SettingsModal.vue`: `class="dk-settings"`, `content-class="flush"`.
  - `AddDocumentModal.vue`, `NewTicketModal.vue`, `SprintDialog.vue`: `:max-width="440"`.
- Test: `web/tests/Modal.test.js` (title labelling, class to the backdrop and other attributes to the dialog, `contentClass`, `maxWidth` as a number and a string, close button, `sheet`).
- Prune `Modal.vue`'s 10 `jsdoc/require-jsdoc` entries from `web/eslint-suppressions.json` with `npx eslint --prune-suppressions`.

**Done when:** `grep -rnE "backdrop-class|dialog-class|:describedby|<Modal[^>]*\bnarrow\b" web/src/components --include=*.vue` prints nothing, `Modal.vue` has no `jsdoc/require-jsdoc` entry in `web/eslint-suppressions.json`, `npm run lint`, `npm run lint:rules` and the web tests pass, and the palette, confirm, settings, shortcuts and three form modals open with their widths, classes and description as before, at 1440 px and 390 px.

### Outcome

Merged in #29 on 2026-11-05. Two changes beyond the scope above, from the final review: a unitless string `maxWidth` such as `"440"` is read as pixels (Vuetify's `convertToUnit` reading), and `style` goes to the backdrop with `class`, as the coding guide's attribute split sends both to the root. The template splits the attributes inline with `{ ...$attrs, class: undefined, style: undefined }`, because a `withoutClass` helper in `<script setup>` fails `local/no-littering`. The seven dialogs measured the same before and after at 1440 px and 390 px. Left for DEV-0105: tests that a caller cannot override the dialog's own `role` and labels, and that a changed `aria-describedby` reaches the dialog; the `max-height` cap now applies to every dialog, with no measured change.
