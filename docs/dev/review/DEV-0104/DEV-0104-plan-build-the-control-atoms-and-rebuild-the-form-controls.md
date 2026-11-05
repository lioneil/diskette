# Build the control atoms and rebuild the form controls

> **For agentic workers:** REQUIRED: use the delegating skill to build this task by task. Steps use `- [ ]` checkboxes for tracking.

**Goal:** add the control atoms and rebuild `TextField`, `TextArea`, `SearchInput`, `RadioOption` and `RadioGroup` on them, so molecules stop reaching into a control's parts.

**Architecture:** atoms in `web/src/components/controls/`, behavior in composables in `web/src/composables/`, each copied from the guide's example. Each control draws its own parts, sends `class` and `style` to its root and every other attribute to its native element. Molecule overrides move to props, or to a class the molecule passes to the control's root.

**Tech stack:** Vue 3 `<script setup>`, plain JavaScript with JSDoc, Vitest with happy-dom, ESLint with local rules, Stylelint.

## Global constraints

- Branch: `feature/DEV-0104-control-atoms`. Stage only named files; never stage `docs/dev/backlog/DEV-0068/`, which holds the user's own edit.
- One command per Bash call: no `&&`, `;`, pipes or redirects. Change directory with a `cd /storage/development/lioneil/diskette/web` call of its own, or use `git -C`. Alternation in a grep pattern counts as a pipe, so use several `-e` arguments.
- Commit subjects are Conventional Commits, one line, with no trailer and no attribution. Source commits name no ticket code, phase, task or spec. Code comments and test names do the same.
- No em dash or en dash anywhere. No "X rather than Y" or "not X but Y" in comments.
- Read `docs/wiki/coding/vue/components.md:883-1372` and `docs/wiki/coding/vue/composables.md:345-505` before writing a control. Never edit `docs/wiki/coding/`.
- Native elements in `controls/` files: only `p`, `h1` to `h6`, `strong`, `em`, `small`, `code`, `a`, and `label`, `input`, `textarea`, `button`, `fieldset`, `legend` where the control exists for that element. `div` and `span` become `Flex` or `Block` from `@/components/containers/`, with `tag="span"` where it sits inside a `label`.
- A class in a component starts with that component's file name in kebab case (`local/class-name-prefix`). Allowed bare state classes: `active`, `checked`, `disabled`, `invalid`, `loading`, `open`, `selected`.
- Every prop has a JSDoc comment on its key, and `defineEmits` has a call-signature `@type`. Exported functions have JSDoc with `@param` and `@returns`.
- A molecule never names a control's inner class, and never uses `:deep` into a control.
- Test command: `npm --prefix /storage/development/lioneil/diskette/web test -- tests/<File>.test.js`.

## Confidence notes

- Atoms and composables mirror the guide's examples at the lines each task names; the alternative of a shared `VInput` style wrapper is rejected by `components.md:892`.
- `:where` for a low-specificity default follows `web/src/components/containers/Flex.vue:43` (`:where(.flex)`). A custom property for a value a molecule sets follows `--dialog-max-width` in `web/src/components/controls/Modal.vue`.
- The heights of the board filter and the palette search are measured in the browser in the last phase, since this plan was not run.

## Code grounding

- Create: `web/src/composables/useControlHint.js`, `useErrorMessages.js`, `useDescribedBy.js`, `useControlId.js`, `useSelection.js`, `useSplitAttrs.js`, `useRadioGroup.js`.
- Create: `web/src/components/controls/ControlLabel.vue`, `ControlField.vue`, `ControlErrorMessages.vue`, `ControlGroup.vue`, `ControlSelection.vue`.
- Modify: `web/src/components/controls/ControlHint.vue:9` (`p.field-hint`), `TextField.vue`, `TextArea.vue`, `SearchInput.vue`, `RadioOption.vue`, `RadioGroup.vue`.
- Modify callers: `web/src/components/settings/SettingsModal.vue:27,71` (`windows`, `RadioGroup`), `board/BoardToolbar.vue:19` (`SearchInput`), `planning/PlanningMainWindow.vue:50,134-152,171-179` (`SearchInput`, `.dk-filter-text` rules), `command/CommandPaletteDialog.vue:28,42,145,204` (`SearchInput`, `#prefix`, `.field-text input` rules), `board/NewTicketModal.vue:137` (`.dk-form .input`), `planning/SprintDialog.vue:92-97` (the phone media rule), `ticket/AddDocumentModal.vue:43,55,102,106-110`, `ticket/BodyEditor.vue:156,195,423,426,539-553,568`, `ticket/TicketLinks.vue:261`, `ticket/TicketMeta.vue:372`, `ticket/TicketTitle.vue:41,87-106`.
- Modify: `web/src/styles/app.css:146-161` (`.input`, `.field:has(:required)`), `web/eslint-suppressions.json`.
- Test: `web/tests/TextField.test.js`, `TextArea.test.js`, `RadioGroup.test.js`, new `useControlParts.test.js`, `useSelection.test.js`, `useSplitAttrs.test.js`, `SearchInput.test.js`, `ControlAtoms.test.js`.

---

## Phase 1: Atoms and composables

The new parts exist with tests and nothing consumes them yet, except `ControlHint`, which keeps its look under its own class.

### Task 1: Part composables

**Files:**
- Create: `web/src/composables/useControlHint.js`, `useErrorMessages.js`, `useDescribedBy.js`, `useControlId.js`
- Test: `web/tests/useControlParts.test.js`

**Interfaces:**
- Produces: `useControlHint(props: { hint: string }) -> { hintId: string, hasHint: ComputedRef<boolean> }`
- Produces: `useErrorMessages(props: { errorMessages: string | string[] }) -> { errorId: string, messages: ComputedRef<string[]>, isInvalid: ComputedRef<boolean> }`
- Produces: `useDescribedBy({ hintId, hasHint, errorId?, isInvalid? }) -> { describedBy: ComputedRef<string | undefined>, showsHint: ComputedRef<boolean> }`
- Produces: `useControlId() -> { controlId: ComputedRef<string> }`

- [x] **Step 1: Write the failing tests** in `web/tests/useControlParts.test.js`. Call the composables inside a component mounted with `createApp` and `h` under `// @vitest-environment happy-dom`, since `useId` and `useAttrs` need a component instance. Cases: `messages` is `['A']` for `'A'`, `['A','B']` for `['A','','B']`, `[]` for `''`, and `isInvalid` follows; `hasHint` is false for `''`; `describedBy` is `errorId` while invalid, `hintId` when only a hint exists, `undefined` with neither; `showsHint` is false while invalid; `controlId` returns the passed `id` attribute when the component is given one, and a non-empty generated id otherwise.
- [x] **Step 2: Run it, watch it fail**: `npm --prefix /storage/development/lioneil/diskette/web test -- tests/useControlParts.test.js` fails because the modules do not exist.
- [x] **Step 3: Implement**: copy `useControlHint`, `useErrorMessages` and `useDescribedBy` from `docs/wiki/coding/vue/composables.md:391-460`. `useControlId` is:

```js
import { computed, useAttrs, useId } from 'vue';

/**
 * Names a control's native element: the id the consumer passed, or a generated one.
 *
 * @returns {{ controlId: import('vue').ComputedRef<string> }} The id for the element and for its label's `for`.
 */
export const useControlId = () => {
  const attrs = useAttrs();
  const generatedId = useId();
  const controlId = computed(() => /** @type {string | undefined} */ (attrs.id) ?? generatedId);

  return { controlId };
};
```

- [x] **Step 4: Run it, watch it pass**: the same command passes.
- [x] **Step 5: Commit**: `git -C /storage/development/lioneil/diskette add web/src/composables/useControlHint.js web/src/composables/useErrorMessages.js web/src/composables/useDescribedBy.js web/src/composables/useControlId.js web/tests/useControlParts.test.js`, then `git -C /storage/development/lioneil/diskette commit -m "feat(web): add the composables of a control's parts"`.

### Task 2: Selection, attribute and radio group composables

**Files:**
- Create: `web/src/composables/useSelection.js`, `useSplitAttrs.js`, `useRadioGroup.js`
- Test: `web/tests/useSelection.test.js`, `web/tests/useSplitAttrs.test.js`

**Interfaces:**
- Produces: `useSelection({ model: Ref, type, value, trueValue, falseValue }) -> { isChecked: ComputedRef<boolean>, select: (checked: boolean) => void }`
- Produces: `useSplitAttrs() -> { rootAttrs: ComputedRef<{ class, style }>, elementAttrs: ComputedRef<Record<string, unknown>> }`
- Produces: `useRadioGroup(group?: { model: Ref<string>, name: string }) -> { model: Ref<string>, name: string }`

- [x] **Step 1: Write the failing tests.** `useSelection`: a radio is checked when `model === value`, and `select(true)` sets the model to `value`; a checkbox with an array model is checked when it includes `value`, `select(true)` adds it and `select(false)` removes it; a single checkbox is checked when `model === trueValue`, and `select` writes `trueValue` or `falseValue`. `useSplitAttrs`: in a mounted component, `class` and `style` land in `rootAttrs` and `id`, `aria-label` and `onKeydown` land in `elementAttrs`.
- [x] **Step 2: Run it, watch it fail**: `npm --prefix /storage/development/lioneil/diskette/web test -- tests/useSelection.test.js` and the same for `tests/useSplitAttrs.test.js` fail.
- [x] **Step 3: Implement**: copy `useSelection` and `useSplitAttrs` from `docs/wiki/coding/vue/components.md:1172-1237` and `useRadioGroup` from `components.md:1352-1372`.
- [x] **Step 4: Run it, watch it pass**: the same commands pass.
- [x] **Step 5: Commit**: add the three composables and two tests by path, then commit `feat(web): add the selection, split attribute and radio group composables`.

### Task 3: Atoms

**Files:**
- Create: `web/src/components/controls/ControlLabel.vue`, `ControlField.vue`, `ControlErrorMessages.vue`, `ControlGroup.vue`, `ControlSelection.vue`
- Modify: `web/src/components/controls/ControlHint.vue`
- Test: `web/tests/ControlAtoms.test.js`

**Interfaces:**
- `ControlLabel`: props `for: String, required`, `required: Boolean, default false`; default slot. Default attribute fallthrough, since its root is the `label`.
- `ControlField`: props `invalid: Boolean`, `disabled: Boolean`, `variant: 'outlined' | 'plain', default 'outlined'`; slots `prepend`, default, `append`.
- `ControlHint`: prop `id: String, required`; default slot.
- `ControlErrorMessages`: props `id: String, required`, `messages: String[], required`.
- `ControlGroup`: prop `legend: String, required`; default slot.
- `ControlSelection`: props `type: 'checkbox' | 'radio', required`, `value`, `trueValue`, `falseValue`; model; slots `visual({ checked })`, default.

- [x] **Step 1: Write the failing tests** in `web/tests/ControlAtoms.test.js`, using `createApp` and `h` with `// @vitest-environment happy-dom`. Cases: `ControlLabel` renders `label.control-label` with `for`, a `.control-label-required` mark with `aria-hidden="true"` only when `required`, and an `id` passed as an attribute lands on the `label`; `ControlField` root has `control-field`, gains `invalid`, `disabled` and `control-field-plain`, and renders `prepend` and `append` only when given; `ControlHint` renders `p.control-hint` with its `id`; `ControlErrorMessages` renders `ul.control-error-messages` with `id` and one `li` per message; `ControlGroup` renders `fieldset.control-group > legend.control-group-legend`; `ControlSelection` renders `label.control-selection`, sends `class` to the `label` and `name` to the `input`, passes `checked` to the `visual` slot, and updates its model on `change`.
- [x] **Step 2: Run it, watch it fail**: `npm --prefix /storage/development/lioneil/diskette/web test -- tests/ControlAtoms.test.js` fails.
- [x] **Step 3: Implement** from the guide's examples at `components.md:963` (`ControlLabel`), `:982` (`ControlField`), `:1017` (`ControlHint`), `:1031` (`ControlErrorMessages`), `:1129` (`ControlSelection`) and `:1315` (`ControlGroup`), with `Flex`, `Block` and `List`, `ListItem` in place of `div`, `span`, `ul` and `li`. CSS values:
  - `ControlLabel`: `font-size: var(--fs-sm); font-weight: 700; color: var(--text)`. The mark: `color: var(--error); margin-left: var(--space-1)`.
  - `ControlField`, all through `:where(...)`: `align-items: center; width: 100%; min-width: 0; background: var(--bg); border: 1px solid var(--border-strong); border-radius: var(--radius-control); transition: border-color var(--dur-fast) var(--ease), box-shadow var(--dur-fast) var(--ease)`. Focus within: `border-color: var(--accent); box-shadow: 0 0 0 3px rgba(var(--accent-rgb), 0.14)`. `.invalid`: `border-color: var(--error)`, and focus within `box-shadow: 0 0 0 3px color-mix(in srgb, var(--error) 18%, transparent)`. `.disabled`: `background: var(--surface-2)`. `.control-field-plain`, last and with its focus state: `border: 0; border-radius: 0; background: transparent; box-shadow: none`. Prepend and append wrappers: `display: flex; align-items: center; flex-shrink: 0`, and the prepend's `svg` is `width: 16px; height: 16px; color: var(--text-dim)`.
  - `ControlHint`: `margin: 0; font-size: 12px; color: var(--text-dim)`. `ControlErrorMessages`: `margin: 0; padding: 0; list-style: none; font-size: 12px; color: var(--error)`.
  - `ControlGroup`: `border: 0; padding: 0; margin: 0`. Legend: `padding: 0; margin-bottom: var(--space-2); font-size: var(--fs-ui); font-weight: 600`.
  - `ControlSelection`: `position: relative; display: inline-flex; align-items: center; gap: var(--space-2); cursor: pointer; font-size: var(--fs-md); color: var(--text)`. The input: `position: absolute; width: 16px; height: 16px; margin: 0; opacity: 0; cursor: pointer`. `.control-selection-input:focus-visible + .control-selection-visual`: `outline: var(--focus-width) solid var(--accent); outline-offset: var(--focus-offset); border-radius: 50%`. The input precedes the visual, and the visual is `Block tag="span"`.
- [x] **Step 4: Run it, watch it pass**: the same command passes, then `npm --prefix /storage/development/lioneil/diskette/web run lint:js`. `ControlHint`'s entry leaves the suppressions in the last phase; if ESLint reports an unused suppression now, run `npx eslint --prune-suppressions` from `web/`.
- [x] **Step 5: Commit**: add by path, then commit `feat(web): add the control atoms`.

### Testing

- [x] **Unit** · `web/tests/useControlParts.test.js`, `useSelection.test.js`, `useSplitAttrs.test.js`: the composable cases listed in Task 1 and Task 2.
- [x] **Feature** · `web/tests/ControlAtoms.test.js`: each atom's root class, slots and attribute routing.
- [x] **Verification** · Spec VP-1: the web suite passes, 843 tests.

##### Manual
N/A: nothing on the board renders the new atoms in this phase except `ControlHint`, which the last phase's browser pass covers.

---

## Phase 2: Text fields and their callers

`TextField` and `TextArea` draw their parts from the atoms, and the molecule rules that reached into them go.

### Task 4: Rebuild TextField and TextArea

**Files:**
- Modify: `web/src/components/controls/TextField.vue`, `TextArea.vue`
- Test: `web/tests/TextField.test.js`, `web/tests/TextArea.test.js`

**Interfaces:**
- Consumes: `useControlId() -> { controlId }`, `useSplitAttrs() -> { rootAttrs, elementAttrs }`, `useControlHint(props)`, `useErrorMessages(props)`, `useDescribedBy({ hintId, hasHint, errorId, isInvalid }) -> { describedBy, showsHint }`, `makeControlProps(own)`.
- `TextField` props: `label`, `hint`, `errorMessages`, `disabled` from the factory; `type: String 'text'`, `placeholder: String ''`, `autofocus: Boolean | String false`, `required: Boolean false`, `size: 'default' | 'inherit', default 'default'`. Model String. Emits `commit`, `cancel`.
- `TextArea` props: the factory's; `size` as above; `variant: 'outlined' | 'plain', default 'outlined'`. Model String.

- [x] **Step 1: Rewrite the tests for the new markup.** `TextField.test.js`: the root has `text-field`; `label.control-label`'s `for` equals the input's id; `id: 'title-input'` passed as an attribute becomes the input's id and the label's `for`; with `errorMessages: ['Required', 'Too long']`, `ul.control-error-messages` has two `li`, the root has `invalid`, the input has `aria-invalid="true"` and `aria-describedby` equal to the list's id; a hint shows `p.control-hint` while there is no error and is gone while an error shows; `required: true` renders `.control-label-required` and a required input; `class: 'x'` lands on the root and `name: 'title'` on the input; `size: 'inherit'` adds `text-field-size-inherit`. `TextArea.test.js`: the same label, id, class and message cases, and `variant: 'plain'` adds `control-field-plain` to the field.
- [x] **Step 2: Run them, watch them fail**: `npm --prefix /storage/development/lioneil/diskette/web test -- tests/TextField.test.js` and the same for `tests/TextArea.test.js` fail.
- [x] **Step 3: Implement**, following `docs/wiki/coding/vue/components.md:918-958`, with `defineOptions({ inheritAttrs: false })`. The root is `<Flex direction="column" gap="x-small" v-bind="rootAttrs" :class="['text-field', `text-field-size-${size}`, { invalid: isInvalid }]">`. `ControlLabel` renders only when `label` is set, because `TicketTitle` passes `label=""`. The input binds `v-bind="elementAttrs"` first, then `:id="controlId"`, so the passed id is the one used. Keep `v-autofocus`, `@keydown.enter.prevent` emitting `commit` and `@keydown.esc.prevent` emitting `cancel` on `TextField`. Hint and errors take the class `text-field-message` (`text-area-message`). CSS, with `:where` on the root selectors so a molecule's class wins:
  - Root: `min-width: 0`. `:where(.text-field-size-default)`: `font-size: var(--fs-ui)`. `@media (max-width: 760px)`, after it: `:where(.text-field) { font-size: 16px }`.
  - `.text-field .text-field-message`: `padding-left: var(--space-3)`. Same in `TextArea`.
  - `.text-field-input`: `flex: 1; min-width: 0; height: 32px; padding: 0 11px; border: 0; background: transparent; color: var(--text); font: inherit; outline: none`. Placeholder `color: var(--text-dim)`. Disabled `color: var(--text-dim); cursor: not-allowed`.
  - `.text-field-size-inherit .text-field-input`: `height: auto; padding-block: 9px`.
  - `TextArea` root: `font-size: var(--fs-ui); line-height: 1.45`, through `:where`, with the same phone rule. `.text-area-input`: `display: block; flex: 1; width: 100%; min-height: var(--text-area-min-height, 84px); padding: 9px 11px; border: 0; background: transparent; color: var(--text); font: inherit; outline: none; resize: vertical`.
- [x] **Step 4: Run them, watch them pass**: the same commands pass.
- [x] **Step 5: Commit**: add by path, then commit `refactor(web): rebuild the text controls on the control atoms`.

### Task 5: Move the molecule rules to props and classes

**Files:**
- Modify: `web/src/components/board/NewTicketModal.vue:137`, `planning/SprintDialog.vue:92-97`, `ticket/AddDocumentModal.vue:43,55,102,106-110`, `ticket/BodyEditor.vue:156,195,423,426,539-553,568`, `ticket/TicketLinks.vue:261`, `ticket/TicketMeta.vue:372`, `ticket/TicketTitle.vue:41,87-106`, `web/src/styles/app.css:146-161`

**Interfaces:**
- Consumes: `<TextField size="inherit" class="ticket-title-field" />`, `<TextArea variant="plain" size="inherit" class="body-editor-source" />`.

- [x] **Step 1: `NewTicketModal.vue:137`**: remove `.dk-form .input,` and keep the `.dk-form .select` rule, which styles the menu buttons.
- [x] **Step 2: `SprintDialog.vue:92-97`**: remove the whole phone media rule (`.dk-sprint-form :deep(.input)`, `:deep(.textarea)`).
- [x] **Step 3: `AddDocumentModal.vue`**: give the `TextField` at `:43` `class="add-document-modal-kind"`, and turn `.dk-new-kind-row :deep(.field)` at `:102` into `.add-document-modal-kind { flex: 1; min-width: 0; }`. Remove the phone rule at `:106-110`. Add `add-document-modal-hint` to the `p.field-hint` at `:55`, with `.add-document-modal-hint { padding-left: var(--space-3); }`.
- [x] **Step 4: `BodyEditor.vue` link field**: give the `TextField` at `:156` `class="body-editor-link-field"`, turn `.dk-linkpop .field` at `:423` into `.body-editor-link-field { flex: 1 1 160px; }`, and remove `.dk-linkpop :deep(.input)` at `:426` and the phone rule at `:568`.
- [x] **Step 5: `BodyEditor.vue` source**: the `TextArea` at `:195` becomes `<TextArea v-model="draft" class="body-editor-source" variant="plain" size="inherit" aria-label="Description, Markdown source" spellcheck="false" />`. The rules at `:539-553` become `.body-editor-source { --text-area-min-height: 180px; font-family: var(--font-mono); line-height: 1.55; }` and `@media (min-width: 761px) { .body-editor-source { font-size: var(--fs-md); } }`, so a phone gets the control's 16px.
- [x] **Step 6: `TicketLinks.vue:261` and `TicketMeta.vue:372`**: remove `.dk-link-panel :deep(.input)` and `.dk-pop :deep(.input)`. The control is full width and takes 16px on a phone.
- [x] **Step 7: `TicketTitle.vue`**: the `TextField` at `:41` takes `size="inherit" class="ticket-title-field"`. `.kd-title :deep(.field)` at `:87` becomes `.ticket-title-field { width: calc(100% + 16px); margin: -4px -8px; }`. Remove `:deep(.input)` at `:92`, `:deep(.field-hint)` at `:97` and the phone rule at `:102-106`.
- [x] **Step 8: `app.css:146-161`**: remove the comment and the `.input` and `.field:has(:required)` rules.
- [x] **Step 9: Check the callers**: from the repository root, `git grep -n -e ":deep(.input)" -e ":deep(.textarea)" -e ":deep(.field)" -e ":deep(.field-hint)" -e "\.dk-src" -- web/src` prints nothing. `NewTicketModal.vue:38` passes `required` to `TextField`, which is now a prop that also reaches the input.
- [x] **Step 10: Run the suite**: `npm --prefix /storage/development/lioneil/diskette/web test` passes. Fix a test that asserts the old field classes by asserting the new ones.
- [x] **Step 11: Commit**: add the changed files by path, then commit `refactor(web): replace field overrides with control props and root classes`.

### Testing

- [x] **Unit** · `web/tests/TextField.test.js`, `TextArea.test.js`: label, id, attributes, messages, required, size and variant.
- [x] **Feature** · `npm --prefix /storage/development/lioneil/diskette/web test`: the suite passes with the callers changed.
- [x] **Verification** · Spec VP-2 for the text controls: the web suite passes, 843 tests.

##### Manual
N/A: the last phase's browser pass covers every field together, after `SearchInput` and the radios change too.

---

## Phase 3: SearchInput

### Task 6: Rebuild SearchInput and its three callers

**Files:**
- Modify: `web/src/components/controls/SearchInput.vue`, `board/BoardToolbar.vue:19`, `planning/PlanningMainWindow.vue:50,134-152,171-179`, `command/CommandPaletteDialog.vue:28,42,145,204`
- Test: `web/tests/SearchInput.test.js`

**Interfaces:**
- Consumes: `useSearchShortcut(input, () => props.shortcut)`, `useSearchInput(model, input, () => props.clearable) -> { clear, onKeydown }`, `useSplitAttrs()`.
- Props: `label: String, required`; `placeholder: String ''`; `disabled: Boolean false`; `autofocus: Boolean false`; `shortcut: Boolean true`; `clearable: Boolean false`; `size: 'small' | 'large', default 'small'`; `variant: 'outlined' | 'plain', default 'outlined'`. Model String. Slot `prepend`, defaulting to `IconSearch`.

- [x] **Step 1: Write the failing test** `web/tests/SearchInput.test.js`: the root has `search-input` and `control-field`; `label` becomes the input's `aria-label`; `class: 'x'` lands on the root and `role: 'combobox'` on the input; `disabled` disables the input and adds `disabled` to the root; with `shortcut: true` and an empty model a `.kbd` shows `/`; with `clearable: true` and text, `.search-input-clear` replaces it and clicking it empties the model; `variant: 'plain'` adds `control-field-plain`; a `prepend` slot replaces the default icon.
- [x] **Step 2: Run it, watch it fail**: `npm --prefix /storage/development/lioneil/diskette/web test -- tests/SearchInput.test.js` fails.
- [x] **Step 3: Implement**, with `inheritAttrs: false`. The root is `<ControlField v-bind="rootAttrs" :class="['search-input', `search-input-size-${size}`, `search-input-variant-${variant}`]" :disabled="disabled" :variant="variant">`. The `prepend` slot forwards `<slot name="prepend"><IconSearch /></slot>`. The default slot holds `<input ref="input" v-autofocus="autofocus" class="search-input-field" ... v-bind="elementAttrs" @keydown="onKeydown" />`, keeping `v-bind` before `@keydown` so a caller's handler runs too. The `append` slot holds the clear `Button` (`class="search-input-clear"`, as today) or `<Kbd class="search-input-shortcut" aria-hidden="true">/</Kbd>`. Write the root rules through `.search-input`, so they outrank the atom's `:where` defaults. CSS:
  - `.search-input`: `gap: var(--space-2)`. `.search-input-size-small`: `padding-inline: 8px; font-size: 13px`, input `padding-block: 5px`. `.search-input-size-large`: `padding-inline: 11px; font-size: var(--fs-base)`, input `padding-block: 4px`. `.search-input-variant-plain`: `padding: 0`. `.search-input-variant-outlined:not(.disabled)`: `background: var(--surface)`.
  - `.search-input-field`: `flex: 1; align-self: stretch; min-width: 0; border: 0; background: transparent; color: var(--text); font: inherit; outline: none`. Placeholder `color: var(--text-dim)`. Disabled `color: var(--text-dim); cursor: not-allowed`.
  - `.search-input-shortcut`: `height: 18px; min-width: 18px; padding: 0 5px; font-size: 11px; color: var(--text-dim)`. `.search-input-clear`: the values of `.dk-search-clear` at `SearchInput.vue:70-80`, raising specificity with `.search-input .search-input-clear` so they beat `.btn.icon-only.xs`.
  - `@media (max-width: 760px)`: `.search-input-shortcut { display: none }`, the clear button 28px with `margin-right: -5px`, and `.search-input-field { font-size: 16px }`.
- [x] **Step 4: `BoardToolbar.vue:19`** becomes `<SearchInput v-model="text" class="board-toolbar-filter" clearable label="Filter by code or title" placeholder="Filter by code or title" />`, with `.board-toolbar-filter { flex: 0 1 240px; min-width: 120px; }`, and inside the existing `@container dk-main (max-width: 940px)` block `.board-toolbar-filter { flex: 1 1 160px; width: auto; margin-left: 6px; }`. These come from `SearchInput.vue:57-61,83-89`.
- [x] **Step 5: `PlanningMainWindow.vue:50`** takes `class="planning-main-window-filter"`, drops nothing else. The rules at `:134-141` become `.planning-main-window-filter` with `flex: 0 1 240px; width: auto; min-width: 120px; margin-left: auto; height: 32px; box-sizing: border-box`, under `.dk-planning-header` so it outranks the atom. Remove `:142-152`: the input stretches by itself, and a disabled field uses the field's disabled look. The phone rules at `:171-179` become `order: 3; flex: 1 1 100%; margin: 0; height: 36px`, and the input font rule goes.
- [x] **Step 6: `CommandPaletteDialog.vue:28`** takes `size="large" variant="plain" autofocus` in place of `focus`, and `<template #prefix>` at `:42` becomes `<template #prepend>`. Remove `.dk-palette :deep(.dialog-head .field-text input)` at `:145` and `:204`.
- [x] **Step 7: Run the tests**: `npm --prefix /storage/development/lioneil/diskette/web test -- tests/SearchInput.test.js` and `tests/useSearchInput.test.js` pass, then the whole suite with `npm --prefix /storage/development/lioneil/diskette/web test`.
- [x] **Step 8: Commit**: add by path, then commit `refactor(web): rebuild the search input on the control field`.

### Testing

- [x] **Unit** · `web/tests/SearchInput.test.js`: label, attributes, disabled, shortcut, clear, variant, prepend.
- [x] **Feature** · `npm --prefix /storage/development/lioneil/diskette/web test`: the suite passes with the three callers changed.
- [x] **Verification** · Spec VP-2 for `SearchInput`: the web suite passes, 843 tests, and a search finds no `#prefix` in the palette.

##### Manual
N/A: the last phase's browser pass covers the board filter, the Planning filter and the palette.

---

## Phase 4: Radios

### Task 7: Rebuild RadioOption and RadioGroup, and write the options in SettingsModal

**Files:**
- Modify: `web/src/components/controls/RadioOption.vue`, `RadioGroup.vue`, `web/src/components/settings/SettingsModal.vue:27-30,71`
- Test: `web/tests/RadioGroup.test.js`

**Interfaces:**
- Consumes: `useRadioGroup(group?) -> { model, name }`, `useControlHint(props)`, `useDescribedBy({ hintId, hasHint })`.
- `RadioGroup`: prop `label: String, required`; model String; default slot of `RadioOption`; calls `useRadioGroup({ model, name: useId() })`.
- `RadioOption`: props `value: String, required`, `hint: String ''`; default slot.

- [x] **Step 1: Rewrite `web/tests/RadioGroup.test.js`** to mount `h(RadioGroup, props, () => [h(RadioOption, { value: 'a', hint }, () => 'Choice A'), h(RadioOption, { value: 'b' }, () => 'Choice B')])`. Keep the cases: `fieldset.radio-group > legend` holds the label; both inputs share one non-empty name and the first is checked; a `change` on the second sets the model; a hint is `p.control-hint` with the id in `aria-describedby`; no hint means no `aria-describedby`.
- [x] **Step 2: Run it, watch it fail**: `npm --prefix /storage/development/lioneil/diskette/web test -- tests/RadioGroup.test.js` fails.
- [x] **Step 3: Implement** from `docs/wiki/coding/vue/components.md:1049` (`RadioOption`) and `:1332` (`RadioGroup`). `RadioOption` draws `<Block tag="span" class="radio-option-dot"><Block tag="span" :class="['radio-option-dot-mark', { checked }]" /></Block>` in the `visual` slot, and `ControlHint` takes `class="radio-option-hint"`. The mark is always rendered so its scale transition stays. CSS, from `imago-components.css:222-225`:
  - `.radio-option-dot`: `display: grid; place-content: center; width: 16px; height: 16px; border: 1.5px solid var(--border-strong); border-radius: 50%; background: var(--surface); transition: border-color var(--dur-instant) var(--ease)`.
  - `.radio-option-dot:has(.checked)`: `border-color: var(--accent)`.
  - `.radio-option-dot-mark`: `display: block; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); transform: scale(0); transition: transform var(--dur-instant) var(--ease-out)`. `.radio-option-dot-mark.checked`: `transform: scale(1)`.
  - `.radio-option .radio-option-hint`: `margin: var(--space-1) 0 0 24px`, the 16px radio plus its 8px gap.
  - `.radio-group`: `display: flex; flex-direction: column; gap: var(--space-2)`.
- [x] **Step 4: `SettingsModal.vue`**: remove `windows` at `:27-30`, and `:71` becomes:

```vue
<RadioGroup v-model="setting" label="Done column">
  <RadioOption value="sprint" hint="Falls back to the last 14 days when no sprint is active.">Active sprint</RadioOption>
  <RadioOption value="days">Last 14 days</RadioOption>
</RadioGroup>
```

- [x] **Step 5: Run it, watch it pass**: `npm --prefix /storage/development/lioneil/diskette/web test -- tests/RadioGroup.test.js` passes.
- [x] **Step 6: Commit**: add by path, then commit `refactor(web): rebuild the radio controls on the selection base`.

### Testing

- [x] **Unit** · `web/tests/RadioGroup.test.js`: legend, shared name, model, hint and description.
- [x] **Feature** · `web/tests/SettingsModal.test.js` exists after all and now selects `label.control-selection`; it passes.
- [x] **Verification** · Spec VP-2 for the radios: the web suite passes, 843 tests, and a search finds no `:options` on `RadioGroup`.

##### Manual
N/A: the last phase's browser pass covers the Settings modal.

---

## Phase 5: Lint, suppressions and the board

### Task 8: Clear the rules and prune the suppressions

**Files:**
- Modify: `web/eslint-suppressions.json`

- [x] **Step 1: Prune**: `cd /storage/development/lioneil/diskette/web` as its own call, then `npx eslint --prune-suppressions`.
- [x] **Step 2: Check the rebuilt files with suppressions ignored.** Write `{}` to `/tmp/claude-1000/-storage-development-lioneil-diskette/8ce7df11-3b8a-4fb3-b7c8-fb6820845ed9/scratchpad/empty-suppressions.json` with the Write tool. From `web/`, run `npx eslint src/components/controls/ControlLabel.vue src/components/controls/ControlField.vue src/components/controls/ControlHint.vue src/components/controls/ControlErrorMessages.vue src/components/controls/ControlGroup.vue src/components/controls/ControlSelection.vue src/components/controls/TextField.vue src/components/controls/TextArea.vue src/components/controls/SearchInput.vue src/components/controls/RadioOption.vue src/components/controls/RadioGroup.vue --suppressions-location /tmp/claude-1000/-storage-development-lioneil-diskette/8ce7df11-3b8a-4fb3-b7c8-fb6820845ed9/scratchpad/empty-suppressions.json`. Expect no report at all. Fix any by renaming to the file's prefix.
- [x] **Step 3: Confirm the suppressions only shrank**: `git -C /storage/development/lioneil/diskette diff d59b607 -- web/eslint-suppressions.json` shows removed entries and lower counts only. A raised count means a molecule gained a report: fix the molecule.
- [x] **Step 4: Search for leftovers**: `git -C /storage/development/lioneil/diskette grep -n -e "\.input\b" -e "\.textarea\b" -e "\.field-text" -e "\.field-hint" -e "\.field\b" -- web/src/components` finds no CSS rule. Its only hits are the JavaScript property reads `s.field`, `c.field` and `shown.field` in `NewTicketModal.vue` and `TicketMeta.vue`. `git -C /storage/development/lioneil/diskette grep -n -e ":options=" -e "#prefix" -- web/src/components/settings web/src/components/command` prints nothing.
- [x] **Step 5: Run every check**: `npm --prefix /storage/development/lioneil/diskette/web run lint`, `npm --prefix /storage/development/lioneil/diskette/web run lint:rules`, `npm --prefix /storage/development/lioneil/diskette/web test` and `npm --prefix /storage/development/lioneil/diskette/web run build` each exit 0, and `git -C /storage/development/lioneil/diskette diff d59b607 --stat -- docs/wiki/coding` prints nothing.
- [x] **Step 6: Commit**: `git -C /storage/development/lioneil/diskette add web/eslint-suppressions.json`, then commit `chore(web): prune the suppressions of the rebuilt controls`.

### Testing

- [x] **Unit** · `npm --prefix /storage/development/lioneil/diskette/web test`: the whole suite passes.
- [x] **Feature** · `npm --prefix /storage/development/lioneil/diskette/web run build` exits 0 and stays inside its budget.
- [x] **Verification** · Spec VP-3: lint exits 0, rule specs 195 passed and 0 failed, web suite 843 passed, build exits 0 at 116 KB gzipped, the 11 rebuilt files report nothing with suppressions ignored, the suppressions diff only removes entries and lowers counts, and `docs/wiki/coding` is unchanged.
- [x] **Verification** · Spec VP-4: the user drove the User Testing Guide and confirmed the board on 2026-11-05. Measured by the agent run: the board and Planning filters' heights, icon gaps, the New ticket error's 4px gap, 12px text and 12px inset, the radios' arrow keys and focus ring, the Markdown source, phone widths through a same-origin iframe, and readable dark colors. Not run: the ticket title's error (the permission check refused it), the Due popover, the Tab path to the radios, the Planning filter's disabled look while loading, a numeric contrast reading in the light theme, and the first part of the run's console. The full results are in this ticket's `progress/verification-report.md`.

##### Manual *(covers VP-4)*
1. From the repository root, `npm --prefix /storage/development/lioneil/diskette/web run build`, then `go build -o /tmp/diskette ./cmd/diskette`, then start `/tmp/diskette serve --port 7799` from the repository root in the background. The board is at http://localhost:7799/.
2. At 1440 px, open http://localhost:7799/board. Read the filter's computed height and compare it with a `span.field-text.sm` holding an `input`, added to the same page, since those global rules are still loaded. Expect equal heights (31.5px measured), with an 8px icon gap.
3. Type `dev` in the filter. Expect the clear button in place of `/`. Press Escape. Expect the field to clear. Press `/`. Expect the filter to take focus.
4. Press `c` to open the New ticket modal. Press Create with an empty title. Expect a red `*` 4px after `Title`, a red field border and an error line 12px from the field's outer edge, with no ticket created. Press Escape to close it.
5. Open a ticket on the board, click its title, clear it and press Enter. Expect the error 4px under the title field at 12px text, starting 12px from the field's edge. Press Escape. Expect the title unchanged.
6. In the drawer, open the Points, Due and Labels popovers. Expect full-width 34px fields with a blue ring on focus.
7. Press Ctrl+K. Expect the palette with no border around its search, at 15px. Type `>`. Expect the command icon beside the search icon. Press Escape.
8. Open http://localhost:7799/planning. Expect the filter 32px tall, pushed right before Plan a sprint. Reload and expect the disabled background while the page loads.
9. Open Settings. Tab to Done column. Expect a focus ring on the radio. Press the Down arrow. Expect the choice to move to `Last 14 days`, then press the Up arrow to put it back. Expect the hint 24px in and 4px under `Active sprint`, and the legend 8px above the first option.
10. Open a ticket's body editor and switch to the Markdown source. Expect no border, a mono font and a 180px minimum height.
11. Resize to 390 px wide and repeat steps 2, 7, 8 and 10. Expect 16px text in every field, no sideways scroll, and the filter on its own line on Planning.
12. Switch to the dark theme in Settings and repeat steps 4 and 9. Expect the same layout, with readable colors.
13. Throughout, read the console. Expect no error.
14. Cleanup: stop `/tmp/diskette serve`.

---

## User Testing Guide

*Rehearsed 2026-11-05: driven by a subagent in a 1910 px window, with a same-origin iframe for 390 px; 4 steps corrected (the port, and steps 4, 5 and 8).*
*Needs you: step 3's error line, which the rehearsal could not drive because a permission check refused Enter on a cleared title of a real ticket. `web/src/composables/useTitleEdit.js:57` (`commit`) refuses an empty title before it saves, so the step changes nothing. Also the Ctrl+K key in step 5, which the automation could not send.*

### Setup
1. Build the board: `npm --prefix /storage/development/lioneil/diskette/web run build`.
2. Build the binary from the repository root: `go build -o /tmp/diskette ./cmd/diskette`.
3. Start it from the repository root on its own port, so another board on 7700 is left alone: `/tmp/diskette serve --port 7799 --open`. The board opens at http://localhost:7799/.

### Walkthrough *(covers VP-4)*
1. On the board, type `dev` in the filter. Expect the clear button in place of `/`. Click it. Expect the field to clear.
2. Press `c`. In New ticket, the label reads `Title` with a red `*`. Press Create with no title. Expect the error line starting at the same left edge as the field's text. Press Cancel.
3. Open any ticket. Click its title, clear the text and press Enter. Expect the error under the title, lined up with the title's text. Press Escape.
4. Open a ticket that has points, such as DEV-0026, and open the Points popover in the drawer. Expect the field to look as it did before, with a blue ring on focus. Press Escape without changing the value, then close the drawer.
5. Press Ctrl+K, or click the search box in the top bar. Expect the search with no border. Type `>` and expect the command icon. Press Escape.
6. Open http://localhost:7799/planning. Expect the filter on the right, before Plan a sprint.
7. Open Settings. Under Done column, click `Last 14 days`, then `Active sprint`. Expect the dot to move and the choice to be remembered after closing and reopening Settings.
8. Open a ticket, click its body text to edit it, then click the Markdown tab (the `#` icon) in the editor's toolbar. Expect a borderless mono editor. Leave without saving.
9. Narrow the window to about 390 px wide. Expect no sideways scroll, and no zoom when focusing a field on a real phone.

### Cleanup
1. Stop `/tmp/diskette serve` with Ctrl+C.
