# Split Modal into a family with ARIA pass-through

> **For agentic workers:** REQUIRED: use the delegating skill to build this task by task. Steps use `- [ ]` checkboxes for tracking.

**Goal:** move `Modal` to `containers/` as a family with `ModalHeader`, `ModalBody` and `ModalFooter`, sharing state through `useModal`, so the seven dialogs stop restyling the dialog and pass ARIA attributes as plain attributes.

**Architecture:** the four components in `web/src/components/containers/`, the shared state in `web/src/composables/useModal.js` (provide and inject, as `useRadioGroup.js` does). `Modal` splits attributes with the existing `useSplitAttrs`. The vendored `.backdrop` and `.dialog` rules move into the family's scoped styles; the molecule rules that restyle the dialog become `Modal` props.

**Tech stack:** Vue 3 `<script setup>`, plain JavaScript with JSDoc, Vitest with happy-dom, ESLint with local rules, Stylelint.

## Global constraints

- Branch: `feature/DEV-0105-modal-family`, in `/storage/development/lioneil/diskette`. Stage only the files your task names.
- One command per Bash call: no `&&`, `;`, pipes or redirects. Use `npm --prefix /storage/development/lioneil/diskette/web` or `git -C /storage/development/lioneil/diskette`. Alternation in a grep pattern counts as a pipe, so use several `-e` arguments.
- Commit subjects are Conventional Commits, one line, with no trailer and no attribution of any kind (no `Co-Authored-By`, no `Generated with`, no session URL). Source commits, code comments and test names name no ticket code, phase, task, spec or plan.
- No em dash or en dash anywhere. No "X rather than Y" or "not X but Y" in comments.
- Read `docs/wiki/coding/vue/components.md:1375-1440` (families) and `:1627-1700` (ARIA pass-through) before writing a family file. Never edit `docs/wiki/coding/`.
- Native elements in the family files: only `h2` and the text elements `p`, `strong`, `em`, `small`, `code`, `a`. `div`, `section` and `form` are drawn through `Flex` or `Block` from `@/components/containers/` with `tag`. The close control is `Button` from `@/components/controls/Button.vue`.
- A class in a component starts with that component's file name in kebab case (`local/class-name-prefix`): `modal-*` in `Modal.vue`, `modal-header-*` in `ModalHeader.vue`, and so on. A caller never writes a family class and never uses `:deep` into a family part (`local/no-shared-class`).
- Every prop has a one-sentence JSDoc comment on its key, `defineEmits` has a call-signature `@type`, and exported functions have JSDoc with `@param` and `@returns`.
- Tests only for logic, by the Sprint 3 test decision: `web/tests/Modal.test.js` is the one test file this work changes.
- Test command: `npm --prefix /storage/development/lioneil/diskette/web test -- tests/Modal.test.js`.
- The phone width is `max-width: 760px`, as every current rule uses.

## Confidence notes

- Provide and inject mirrors `web/src/composables/useRadioGroup.js` (`useRadioGroup(group)` provides when given a group and injects when called with none); a module-level store is rejected because two open dialogs (a confirm over Settings) would share it.
- Attribute splitting reuses `web/src/composables/useSplitAttrs.js`, already used by `controls/TextField.vue:46`.
- Width and height through a custom property follows `--dialog-max-width` in `web/src/components/controls/Modal.vue`, so the phone sheet's own limits still win.
- The animations use the global keyframes already in the styles (`fade`, `rise`, `dk-fade-out`, `dk-sink`, `dk-pop-in`, `dk-sheet-in`, `dk-sheet-out`); no keyframe is added.
- Untested while planning: the exact pixel match of each dialog, checked in the browser in Phase 3.

## Code grounding

- Create: `web/src/composables/useModal.js`: shares `close`, `closable`, `autofocusClose`, `flush` and `titleId` from `Modal` with its parts.
- Create: `web/src/components/containers/Modal.vue`: the scrim and the `role="dialog"` element, Escape, scrim press and focus trap, the props and the motion.
- Create: `web/src/components/containers/ModalHeader.vue`, `ModalBody.vue`, `ModalFooter.vue`: the parts.
- Delete: `web/src/components/controls/Modal.vue`.
- Modify: `web/src/components/controls/ConfirmDialog.vue`, `settings/SettingsModal.vue`, `shortcuts/ShortcutsModal.vue`, `ticket/AddDocumentModal.vue`, `planning/SprintDialog.vue`, `board/NewTicketModal.vue`, `command/CommandPaletteDialog.vue`: use the family.
- Modify: `web/src/styles/app.css:89-95` (reduced-motion selectors) and `:139-144` (`.dialog-body` focus room): remove.
- Modify: `web/src/styles/imago-components.css:325-342` (`.backdrop` to `.dialog.confirm`) and `:1663-1664` (`.sheet-phone`): remove. `:345-355` (`.palette*`) stays.
- Modify: `web/src/styles/imago-tokens.css:50` (beside `--scrim`): add `--scrim-light: rgba(0, 0, 0, 0.14);`, which applies in both themes.
- Modify: `web/eslint-suppressions.json`: prune.
- Test: `web/tests/Modal.test.js`.

## Phase 1: The family

### Task 1: useModal and the four components

**Files:**
- Create: `web/src/composables/useModal.js`, `web/src/components/containers/Modal.vue`, `ModalHeader.vue`, `ModalBody.vue`, `ModalFooter.vue`
- Modify: `web/src/styles/imago-tokens.css:50`
- Test: `web/tests/Modal.test.js`

`controls/Modal.vue` stays in place until Task 4, so the board keeps working while the callers move.

**Interfaces:**
- Consumes: `useSplitAttrs() => { rootAttrs: ComputedRef<{ class, style }>, elementAttrs: ComputedRef<Record<string, unknown>> }` from `@/composables/useSplitAttrs.js`; `useEscapeClose(onClose: () => void)` from `@/composables/useEscapeClose.js`; `useFocusTrap(elementRef, isActive: () => boolean)` from `@/composables/useFocusTrap.js`; `Flex` (`tag`, `direction`, `align`, `justify`, and `gap` on the scale `none`, `x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px) and `Block` (`tag`) from `@/components/containers/`.
- Produces: `useModal(modal?: ModalState) => ModalState`, where `ModalState` is `{ close: () => void, closable: Ref<boolean>, autofocusClose: Ref<boolean>, flush: Ref<boolean>, titleId: string }`. Given a state it provides it and returns it; called with none it returns the injected state.
- Produces: `Modal` props `title: String = ''`, `contentClass: [String, Array] = ''`, `maxWidth: [Number, String]`, `maxHeight: [Number, String]`, `closable: Boolean = true`, `autofocusClose: Boolean = false`, `sheet: Boolean = true`, `flush: Boolean = false`, `location: 'center' | 'top' = 'center'`; emits `close`. `ModalHeader` prop `title: String = ''`. `ModalBody` prop `tag: String = 'div'`.

- [x] **Step 1: Write the failing tests.** Rewrite `web/tests/Modal.test.js` to import from `@/components/containers/Modal.vue`, keep its `mount(props, slots)` helper, and assert:
  - `labels the dialog by its title`: `[role=dialog]` has `aria-labelledby` equal to the `id` of `.modal-header-title`, whose text is `Settings`.
  - `sends class and style to the scrim and other attributes to the dialog`: with `{ class: 'settings-modal-scrim', style: 'color: red', 'aria-label': 'Settings', 'aria-describedby': 'help', 'data-x': '1' }`, `.modal-scrim` has the class and the style and none of the three attributes; `[role=dialog]` has all three and not the class.
  - `takes an aria-label without a title`: `{ 'aria-label': 'Command palette' }` gives `[role=dialog]` that label and no `aria-labelledby`, and renders no `.modal-header`.
  - `adds the content class to the dialog`: `{ contentClass: ['confirm-dialog-art'] }` puts the class on `.modal`.
  - `limits the width`: `maxWidth: 440` sets `--modal-max-width: 440px`, `'440'` the same, `'30rem'` gives `30rem`.
  - `limits the height`: `maxHeight: 'min(860px, calc(100dvh - 40px))'` sets `--modal-max-height` to that string, and `860` gives `860px`.
  - `marks the top location and the sheet`: `{ location: 'top', sheet: false }` gives `.modal-scrim` the classes `modal-scrim-top` and not `modal-scrim-sheet`; the defaults give `modal-scrim-sheet` and not `modal-scrim-top`.
  - `closes from the header button`: a click on the `ModalHeader` `Button` (`[aria-label=Close]`) emits `close` once (pass `onClose` in props and count calls); `{ closable: false }` renders no such button.
  - `shares flush with its parts`: with `{ flush: true }` and a default slot rendering `h(ModalBody)` and `h(ModalFooter)`, `.modal-body` has `modal-body-flush` and `.modal-footer` has `modal-footer-flush`; without `flush` neither has it.
  - `draws the body as a form`: `h(ModalBody, { tag: 'form' })` in the slot renders a `form.modal-body`.
- [x] **Step 2: Run it, watch it fail:** the test command fails to resolve `@/components/containers/Modal.vue`.
- [x] **Step 3: Write `useModal.js`,** a copy of the shape of `useRadioGroup.js` with its own `Symbol('modal')`, JSDoc with a `@typedef ModalState`.
- [x] **Step 4: Write `Modal.vue`.** Start from `controls/Modal.vue` and change:
  - `defineOptions({ inheritAttrs: false })` and `const { rootAttrs, elementAttrs } = useSplitAttrs()`. The root is `<Flex v-bind="rootAttrs" align="center" justify="center" :class="['modal-scrim', { 'modal-scrim-sheet': sheet, 'modal-scrim-top': location === 'top' }]" @mousedown.self="emit('close')">`; `align` becomes `start` when `location` is `top`.
  - The dialog is `<Flex v-bind="elementAttrs" ref="dialog" tag="section" direction="column" :class="['modal', contentClass]" :style="sizeStyle" role="dialog" aria-modal="true" :aria-labelledby="title ? titleId : undefined">`. `useFocusTrap` needs the element: take it from the component ref's `$el` if `Flex` does not forward the ref (check `containers/Flex.vue`).
  - Inside: `<ModalHeader v-if="title" :title="title" />`, then `<slot />`.
  - `sizeStyle` sets `--modal-max-width` and `--modal-max-height` with the same rule the old `widthStyle` used for numbers and unitless strings.
  - `useModal({ close: () => emit('close'), closable: toRef(props, 'closable'), autofocusClose: toRef(props, 'autofocusClose'), flush: toRef(props, 'flush'), titleId })`.
  - Styles, scoped, with the values from `imago-components.css:325` and `:329`: `.modal-scrim` fixed over the window at `z-index: var(--z-modal)`, `padding: 20px`, `background: var(--scrim)`, `animation: fade var(--dur) var(--ease)`. `.modal` `width: 100%`, `max-width: var(--modal-max-width, 480px)`, `max-height: var(--modal-max-height, calc(100dvh - 40px))`, `background: var(--surface)`, `border: 1px solid var(--border-strong)`, `border-radius: var(--radius-dialog)`, `box-shadow: var(--shadow-dialog)`, `padding: 20px 22px 22px`, `animation: rise var(--dur) var(--ease-out)`; `.modal.modal-flush` (the class `Modal` adds when `flush`) `padding: 0; overflow: hidden`. Leaving: `.modal-scrim.dk-leaving` `dk-fade-out 130ms` and `.dk-leaving .modal` `dk-sink 130ms`, as the old file had them.
  - Top: `.modal-scrim-top` `padding: 7px 12px 12px; background: var(--scrim-light)`, and `.modal-scrim-top .modal` `animation: dk-pop-in var(--dur-fast) var(--ease-out); transform-origin: top center`; up to 760px, `padding: 6px 6px 12px`. The leaving rule must come after the top rule so `dk-sink` wins while it leaves (the reason the palette had `CommandPaletteDialog.vue:144`).
  - Phone sheet, up to 760px: `.modal-scrim-sheet` `align-items: flex-end; padding: 0`; `.modal-scrim-sheet .modal` `max-width: none; max-height: 90dvh; border-radius: var(--radius-dialog) var(--radius-dialog) 0 0; padding-bottom: calc(22px + env(safe-area-inset-bottom)); animation: dk-sheet-in var(--dur) var(--ease-out)`, and with `.dk-leaving` `dk-sheet-out 140ms var(--ease) forwards`. A flush sheet keeps `padding: 0`, with the bottom inset on the last part.
  - `@media (prefers-reduced-motion: reduce)`: `.modal-scrim` and `.modal` in every state take `animation: none !important`, replacing `app.css:89-95`.
  - In `imago-tokens.css`, add `--scrim-light: rgba(0, 0, 0, 0.14);` after `--scrim` at `:50`.
- [x] **Step 5: Write `ModalHeader.vue`.** `const { close, closable, autofocusClose, flush, titleId } = useModal()`. Root `<Flex align="center" justify="space-between" gap="default" :class="['modal-header', { 'modal-header-flush': flush }]">`, then `<h2 v-if="title" :id="titleId" class="modal-header-title">{{ title }}</h2>`, `<slot />`, and `<Button v-if="closable" v-autofocus="autofocusClose" icon aria-label="Close" @click="close"><IconX /></Button>`. Styles from `imago-components.css:331`, `:332` and `:339`: `margin-bottom: 14px`; title `margin: 0; font-size: var(--fs-title-sm)`; flush `margin: 0; padding: 13px 18px; border-bottom: 1px solid var(--border)`.
- [x] **Step 6: Write `ModalBody.vue`.** `const { flush } = useModal()`. Root `<Block :tag="tag" :class="['modal-body', { 'modal-body-flush': flush }]"><slot /></Block>`, with `inheritAttrs` left on so a form's `@submit.prevent` reaches the element. Styles from `imago-components.css:333-336` and `app.css:141`: `flex: 1; min-height: 0; overflow-y: auto; font-size: var(--fs-ui); color: var(--text-dim)`; the not-flush edge rule as `margin: 0 -22px; padding: 0 22px` and, as the last child, `margin-bottom: -22px; padding-bottom: 22px`; the focus room `calc(var(--focus-width) + var(--focus-offset))` added to that padding and taken back by the margin, so the ring of a control at an edge is whole; flush `padding: 4px 22px 24px`, up to 760px `0 16px 20px`; `.modal-body :where(p) { margin: 0 0 12px }`.
- [x] **Step 7: Write `ModalFooter.vue`.** `const { flush } = useModal()`. Root `<Flex justify="end" gap="default" :class="['modal-footer', { 'modal-footer-flush': flush }]">`. Styles from `imago-components.css:337` and `:340`: `margin-top: 20px` (the gap goes from 10px to the scale's 12px, approved by the user on 2026-11-05); flush `margin: 0; padding: 10px 18px; border-top: 1px solid var(--border); justify-content: flex-start`.
- [x] **Step 8: Run the tests, watch them pass:** the test command passes. Then `npm --prefix /storage/development/lioneil/diskette/web run lint:js` reports nothing new for the five files.
- [x] **Step 9: Commit:** `git -C /storage/development/lioneil/diskette add web/src/composables/useModal.js web/src/components/containers/Modal.vue web/src/components/containers/ModalHeader.vue web/src/components/containers/ModalBody.vue web/src/components/containers/ModalFooter.vue web/src/styles/imago-tokens.css web/tests/Modal.test.js`, then `git -C /storage/development/lioneil/diskette commit -m "feat(web): add the Modal family in containers"`.

### Testing

- [x] **Unit** · `web/tests/Modal.test.js`: the ten cases in Step 1 pass, plus one for unset size properties added after the final review (11 passed).
- [x] **Feature** · N/A: no caller uses the family until Phase 2.
- [x] **Verification** · Spec VP-1, ticked after Phase 2 removes the last import of `controls/Modal.vue`.

##### Manual

N/A: the family has no caller yet; the browser check is in Phase 3.

## Phase 2: The callers

### Task 2: The form and list dialogs

**Files:**
- Modify: `web/src/components/board/NewTicketModal.vue`, `web/src/components/planning/SprintDialog.vue`, `web/src/components/ticket/AddDocumentModal.vue`, `web/src/components/shortcuts/ShortcutsModal.vue`, `web/src/components/settings/SettingsModal.vue`

**Interfaces:** `Modal` from `@/components/containers/Modal.vue` with props `title`, `maxWidth`, `maxHeight`, `flush`, `autofocusClose`, `sheet`, `location`, emitting `close`; `ModalBody` with `tag`; `ModalFooter` with a default slot; `ModalHeader` with `title` and a default slot.

- [x] **Step 1: NewTicketModal and SprintDialog.** Import the family from `containers/`. `<form class="dialog-body dk-form" @submit.prevent="submit">` becomes `<ModalBody tag="form" class="dk-form" @submit.prevent="submit">` (and `dk-sprint-form` in `SprintDialog.vue`); `<template #foot>` becomes `<ModalFooter>` as the last child of `Modal`.
- [x] **Step 2: AddDocumentModal.** `<div class="dialog-body">` becomes `<ModalBody>`; its `#foot` becomes `<ModalFooter>`.
- [x] **Step 3: ShortcutsModal.** Drop `class="dk-shortcuts"`; `<div class="dialog-body">` becomes `<ModalBody>`; delete the three phone rules at `ShortcutsModal.vue:79-87` (the `.dk-shortcuts :deep(.dialog)` max-height and the two sheet animations), since every sheet now does this.
- [x] **Step 4: SettingsModal.** `<Modal v-if="isOpen" title="Settings" flush :max-width="640" max-height="min(860px, calc(100dvh - 40px))" @close="close">`; `<div class="dialog-body">` becomes `<ModalBody>`. Delete `.dk-settings :deep(.dialog)`, `.dk-settings .dialog-body` and the phone rules for the dialog, the sheet animations and the body padding. Move `color: var(--text)` to the `.dk-set` rule. `.dk-settings .meta-grid` loses its `.dk-settings` ancestor: write it as `.dk-set .meta-grid` if the grid is inside a `.dk-set`, otherwise give the grid's own element a `dk-set-meta` class.
- [x] **Step 5: Run the tests and lint:** `npm --prefix /storage/development/lioneil/diskette/web test` passes and `npm --prefix /storage/development/lioneil/diskette/web run lint:js` passes.
- [x] **Step 6: Commit:** add the five files, then `git -C /storage/development/lioneil/diskette commit -m "refactor(web): build the form and list dialogs on the Modal family"`.

### Task 3: ConfirmDialog and the command palette

**Files:**
- Modify: `web/src/components/controls/ConfirmDialog.vue`, `web/src/components/command/CommandPaletteDialog.vue`

**Interfaces:** `Modal` props `title`, `contentClass`, `maxWidth`, `closable`, `sheet`, `flush`, `location`, plain `aria-label` and `aria-describedby`; `ModalHeader` with a default slot and the close button it draws when `closable`; `ModalBody`; `ModalFooter`. `useMediaQuery(query: string) => Ref<boolean>` from `@/composables/useMediaQuery.js`.

- [x] **Step 1: ConfirmDialog.** `:label="request.title"` becomes `:aria-label="request.title"`, kept only when `request.art` is set (with a title the heading labels the dialog). `:content-class` names `confirm-dialog-art` in place of `dk-confirm-art`, and the `.dk-confirm-art .dk-confirm-items` rule follows the new name. `<template v-if="request.art" #head>` becomes `<ModalHeader v-if="request.art">` as the first child, holding the hero; its `h2.dialog-title` becomes `h2.confirm-dialog-title`, and `.dk-confirm-hero .dialog-title` becomes `.confirm-dialog-title`. With art and `closable` false, `ModalHeader` draws no button. `#foot` becomes `<ModalFooter>`. The message, subject, items and form stay where they are, inside the default slot.
- [x] **Step 2: CommandPaletteDialog.** `<Modal aria-label="Command palette" location="top" flush :sheet="false" :max-width="640" @close="close">`. `<template #head>` becomes `<ModalHeader>` around the `SearchInput`. The `.palette-list` and the rows stay. `<template #foot>` becomes `<ModalFooter v-if="isWide">` with `const isWide = useMediaQuery('(min-width: 761px)')`. The vendored `.palette` rule only set `max-width: 620px`, which `max-width="640"` replaces, so `palette` leaves the content class. The `.dk-palette` ancestor on the content rules (`.dk-palette .palette-row …` at `CommandPaletteDialog.vue:147-198` and the phone rules) moves to a class on the palette's own element: put `class="dk-palette"` on the `.palette-list` element, so `.dk-palette .palette-row` keeps matching. Delete `.backdrop.dk-palette`, `.dk-palette :deep(.dialog.palette)`, `.backdrop.dk-leaving :deep(.dialog)`, the phone `.backdrop.dk-palette` padding and `.dk-palette :deep(.dialog-foot)`.
- [x] **Step 3: Run the tests and lint:** `npm --prefix /storage/development/lioneil/diskette/web test` passes and `npm --prefix /storage/development/lioneil/diskette/web run lint:js` passes.
- [x] **Step 4: Commit:** add the two files, then `git -C /storage/development/lioneil/diskette commit -m "refactor(web): build the confirm dialog and command palette on the Modal family"`.

### Task 4: Remove the old Modal and its global rules

**Files:**
- Delete: `web/src/components/controls/Modal.vue`
- Modify: `web/src/styles/app.css`, `web/src/styles/imago-components.css`, `web/eslint-suppressions.json`

- [x] **Step 1: Confirm no caller is left:** `grep -rn -e "controls/Modal.vue" -e "'./Modal.vue'" /storage/development/lioneil/diskette/web/src` prints nothing, then `git -C /storage/development/lioneil/diskette rm web/src/components/controls/Modal.vue`.
- [x] **Step 2: app.css.** Remove the seven dialog selectors from the reduced-motion list at `app.css:89-95` (`.backdrop`, `.backdrop .dialog`, `.backdrop.dk-leaving`, `.backdrop.dk-leaving .dialog`, `.dk-palette .dialog.palette`, `.backdrop.dk-settings .dialog`, `.backdrop.dk-shortcuts .dialog`), keeping the comma list valid, and the `.dialog-body` rule with its comment at `:139-144`.
- [x] **Step 3: imago-components.css.** Remove `:325-342` (`.backdrop` to `.dialog.confirm .dialog-title`) and `:1663-1664` (`.backdrop.sheet-phone`). Keep `.palette*` (`:345-355`); `.palette .dialog-head .field-text` at `:346-347` has no match now and goes too.
- [x] **Step 4: Search for leftovers:** `grep -rn -e "dialog-body" -e "dialog-title" -e "dialog-head" -e "dialog-foot" -e "backdrop" -e "dk-sheet\b" /storage/development/lioneil/diskette/web/src` prints nothing that names the old classes (the `dk-sheet-in` and `dk-sheet-out` keyframes are expected).
- [x] **Step 5: Prune the suppressions:** `cd /storage/development/lioneil/diskette/web` in its own call, then `npx eslint --prune-suppressions`.
- [x] **Step 6: Check the family with suppressions off:** write a file holding `{}` to the scratchpad, then `npx eslint --suppressions-location <that file> src/components/containers/Modal.vue src/components/containers/ModalHeader.vue src/components/containers/ModalBody.vue src/components/containers/ModalFooter.vue src/composables/useModal.js src/composables/useModalSize.js src/composables/useComponentElement.js` reports nothing (ESLint refuses a path that does not exist, and an empty suppressions file suppresses no report).
- [x] **Step 7: Run every web check:** `npm run lint`, `npm run lint:rules`, `npm test` and `npm run build`, each in its own call from `web/`, exit 0.
- [x] **Step 8: Commit:** add `web/src/styles/app.css`, `web/src/styles/imago-components.css` and `web/eslint-suppressions.json` (the delete is staged), then `git -C /storage/development/lioneil/diskette commit -m "refactor(web): remove the old Modal and its global dialog rules"`.

### Testing

- [x] **Unit** · `web/tests/Modal.test.js` passes with the full suite (`npm test`).
- [x] **Feature** · N/A: dialog markup is covered by lint, the type check and the browser check, by the Sprint 3 test decision.
- [x] **Verification** · Spec VP-1, VP-2 and VP-3: the Task 4 Step 1 and Step 4 searches are empty, Step 6 reports nothing, Step 7 exits 0.

##### Manual

N/A: the browser check for every dialog is Phase 3.

### Task 6: The flush header by default, and the form bodies on Flex

Approved by the user on 2026-11-05 from the mockup https://claude.ai/artifact/JRZfxkjZV9FjfHPApLem7U: every dialog but the confirm takes the flush header, and the two form bodies lay out their fields with `Flex` at a 12px gap.

**Files:**
- Modify: `web/src/components/containers/Modal.vue`, `ModalBody.vue`, `ModalFooter.vue`
- Modify: `web/src/components/controls/ConfirmDialog.vue`, `settings/SettingsModal.vue`, `command/CommandPaletteDialog.vue`, `board/NewTicketModal.vue`, `planning/SprintDialog.vue`
- Test: `web/tests/Modal.test.js`

**Interfaces:**
- `Modal` prop `flush: Boolean`, default changes from `false` to `true`. `ModalFooter` gains prop `justify: 'start' | 'end' = 'end'`, passed to its `Flex`.

- [ ] **Step 1: Tests.** In `web/tests/Modal.test.js`, the `shares flush with its parts` case now mounts with `{ flush: false }` for the not-flush half and with no prop for the flush half. Add `aligns the footer to the start`: `h(ModalFooter, { justify: 'start' })` in the slot renders a `.modal-footer` whose `Flex` justify class (read `containers/Flex.vue` for its class) is the start one. Run the test command and watch both fail.
- [ ] **Step 2: Modal.** `flush` default `true`. The phone rule `.modal-scrim-sheet .modal.modal-flush` becomes `padding: 0 0 env(safe-area-inset-bottom);`, since the last part now carries its own bottom padding.
- [ ] **Step 3: ModalBody.** The flush rule keeps the focus room taken back by the margin, `margin: calc(-1 * var(--modal-body-focus-room))`, and its content sits 16px from the top and 18px from the sides: `padding: calc(16px + var(--modal-body-focus-room)) calc(18px + var(--modal-body-focus-room));`. As the last child, `padding-bottom: calc(20px + var(--modal-body-focus-room));`. Up to 760px, the sides are `calc(12px + var(--modal-body-focus-room))`. The not-flush rules stay as they are.
- [ ] **Step 4: ModalFooter.** Add `justify` (JSDoc: "Where the footer's items line up.") and pass it to `Flex`. When flush: `margin: 0; padding: 12px 18px; border-top: 1px solid var(--border);`, with no `justify-content` rule of its own. When not flush: `margin-top: 20px`, as now.
- [ ] **Step 5: Callers.** ConfirmDialog passes `:flush="false"`. SettingsModal and CommandPaletteDialog drop their `flush` attribute. CommandPaletteDialog's footer becomes `<ModalFooter v-if="isWide" justify="start">`. In SettingsModal, add `.dk-set:first-child { padding-top: 4px; }` so its first section keeps its place under the header (the body's 16px plus 4px equals the 20px every later section has above it).
- [ ] **Step 6: Form bodies.** NewTicketModal: `<ModalBody tag="form" @submit.prevent="submit"><Flex direction="column" gap="default">` around the fields, with no class on either. Delete the `.dk-form` rule (its flex column, gap, overflow and focus padding are now `ModalBody`'s and `Flex`'s), and re-anchor `.dk-form .select` (both the desktop rule and the one in the media query) on the field's own class, as `.new-ticket-modal-menu-field .select`. SprintDialog: the same structure, and delete the `.dk-sprint-form` rule. Leave `.dk-form-row` and `.dk-sprint-form-dates`: their owner tickets convert them.
- [ ] **Step 7: Run** the test command, then `npm --prefix /storage/development/lioneil/diskette/web run lint`, `npm --prefix /storage/development/lioneil/diskette/web test` and `npm --prefix /storage/development/lioneil/diskette/web run build`. If `lint:js` reports unused suppressions for the touched files, run `npx eslint --prune-suppressions` from `web/` and run `lint` again.
- [ ] **Step 8: Commit:** add the eight files (and `web/eslint-suppressions.json` if pruned), then `git -C /storage/development/lioneil/diskette commit -m "feat(web): give every dialog but the confirm the flush header"`.

## Phase 3: The board

### Task 5: Check every dialog in the browser

- [ ] **Step 1:** build the board with `npm --prefix /storage/development/lioneil/diskette/web run build`, then `go build -o /tmp/diskette ./cmd/diskette` from `/storage/development/lioneil/diskette`, and serve it in the foreground with `/tmp/diskette serve` from the repo root. Stop it with Ctrl+C when done.
- [ ] **Step 2:** at 1440 px and at 390 px, in the light and dark theme, open each dialog and compare it with `main`: Settings (Ctrl+,), Keyboard shortcuts (`?`), New ticket (`c`), Add a document (a ticket's drawer, Add document), a sprint's edit dialog (Planning page, a sprint's menu, Edit), a confirm (delete a test ticket's comment, or complete a sprint, then Cancel) and the command palette (Ctrl+P).
- [ ] **Step 3:** for each, Escape closes it, a press on the scrim closes it (the palette too), the close button closes it where shown, and Tab stays inside.
- [ ] **Step 4:** with reduced motion on (DevTools, Rendering, Emulate CSS prefers-reduced-motion: reduce), nothing animates on open or close.

### Testing

- [x] **Unit** · N/A: covered in Phase 1.
- [x] **Feature** · N/A: covered by the browser check.
- [ ] **Verification** · Spec VP-4, ticked when the user confirms the dialogs on the board.

##### Manual *(covers VP-4)*

1. Serve the board from the branch: `/tmp/diskette serve` in `/storage/development/lioneil/diskette`, and open the address it prints.
2. At 1440 px, open Settings with Ctrl+,. Expect the same 640px dialog with the border under the title, the same body padding and no change in height.
3. Press Escape. Expect it to close.
4. Press `?`. Expect Keyboard shortcuts with the close button focused; Tab cycles inside it.
5. Press `c`. Expect New ticket at 440px with its actions on the right; a press on the dark area outside closes it.
6. Press Ctrl+P. Expect the palette at the top with the lighter scrim, the search in the header, the key hints at the bottom, and the pop-in from the top.
7. Switch the window to 390 px and repeat steps 2, 4 and 5. Expect each to slide up from the bottom edge as a sheet, at most 90% of the window tall, and slide down on close. Press Ctrl+P: the palette stays at the top with no key hints.
8. Turn on reduced motion and open Settings. Expect no animation.
9. Cleanup: stop the server with Ctrl+C.

## User Testing Guide

*Not rehearsed by an agent: this change is meant to look the same on a desktop, so the user checks the dialogs by eye, with no scripted captures.*
*Needs you: the whole walkthrough.*

### Setup

1. Build the board and the binary from the branch: `npm --prefix /storage/development/lioneil/diskette/web run build`, then `go build -o /tmp/diskette ./cmd/diskette` in `/storage/development/lioneil/diskette`.
2. Serve it in the foreground: `/tmp/diskette serve` in `/storage/development/lioneil/diskette`, and open the address it prints.

### Walkthrough *(covers VP-4)*

1. At full width, open Settings with Ctrl+,. Expect it to look as on `main`: 640px wide, a border under the title, the theme buttons and the meta grid unchanged.
2. Press Escape, then press `?`. Expect Keyboard shortcuts with the close button focused; press Tab a few times and the focus stays in the dialog.
3. Press Escape, then `c`. Expect New ticket, 440px wide, Cancel and Create on the right. Click the dark area outside: it closes.
4. Open a ticket, choose Add document in its drawer. Expect the document type list and its actions as before.
5. On the Planning page, edit a sprint from its menu. Expect the sprint form, 440px wide, Save on the right.
6. Press Ctrl+P. Expect the palette near the top under a lighter dim, the search field in its header, the key hints along the bottom, and a quick pop-in.
7. Narrow the window to a phone width (390 px in DevTools). Open Settings, Keyboard shortcuts and New ticket in turn. Expect each to slide up from the bottom edge, fill the width, stop short of the top, and slide down when it closes.
8. Press Ctrl+P at that width. Expect the palette at the top, with no key hints.
9. Switch to the dark theme in Settings and repeat step 1.

### Cleanup

1. Stop the server with Ctrl+C.
