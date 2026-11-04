# Add shared props factories and rename props to Vuetify names

*Closed 2026-11-05 after Phase 2: #28 merged with Phases 1 and 2 and the text fields' suppressions pruned. Phase 3 (the `Modal` rename) and the `Modal` half of Phase 4 moved to DEV-0119.*


Ticket: DEV-0103. Spec: `DEV-0103-spec-add-shared-props-factories-and-rename-props-to-vuetify-names.md` beside this file. Branch: `feature/DEV-0103-vuetify-props`, cut from `main` at `6dc8247`, worked in the main checkout `/storage/development/lioneil/diskette` (no worktree).

## Code grounding

- Create: `web/src/props/makeControlProps.js`: the form controls' shared props, `label`, `hint`, `errorMessages`, `disabled`.
- Modify: `web/src/components/controls/TextField.vue:1-38`: props through the factory, `errorMessages` in place of `error`, `hint` through `ControlHint`, `disabled` on the input.
- Modify: `web/src/components/controls/TextArea.vue:1-17`: props through the factory, `hint` and `disabled`.
- Modify: `web/src/components/controls/Button.vue:1-34`: `size` on Vuetify's scale mapped to the Gesso class, `iconOnly` renamed `icon`.
- Modify: `web/src/components/controls/Modal.vue:1-90`: `contentClass`, `maxWidth`, `class` to the backdrop and other attributes to the dialog, JSDoc on every prop and on `defineEmits`.
- Modify (callers of `error`): `ticket/BodyEditor.vue:158`, `board/NewTicketModal.vue:39,56`, `ticket/TicketMeta.vue:209`, `ticket/AddDocumentModal.vue:47`, `ticket/TicketTitle.vue:48`, `planning/SprintDialog.vue:53`, all under `web/src/components/`.
- Modify (callers of `icon-only`): `shells/SprintChip.vue`, `shells/AppBar.vue`, `controls/CopyButton.vue`, `controls/SearchInput.vue`, `controls/Modal.vue`, `document/DocumentDrawer.vue`, `planning/SprintGroup.vue`, `planning/BacklogGroup.vue`, `planning/PlanningRow.vue`, `board/KanbanColumn.vue`, `shortcuts/ShortcutsTrigger.vue`, `settings/SettingsTrigger.vue`, `ticket/TicketMenu.vue`, `ticket/ItemDetail.vue`, `ticket/TicketLinks.vue`.
- Modify (callers of `size="xs"` and `size="sm"`): `shells/OfflineBanner.vue:17`, `shells/SprintDetails.vue:34`, `controls/SearchInput.vue:44`, `ticket/BodyEditor.vue:168,169,209,210`, `board/KanbanColumn.vue:54`, `ticket/ItemDetail.vue:111,142,161`, `board/KanbanBoard.vue:30`, `ticket/TicketLinks.vue:62,89,128`, `ticket/ConflictNotice.vue:36,39,48,49,50`.
- Modify (callers of `Modal`): `command/CommandPaletteDialog.vue:26-31`, `controls/ConfirmDialog.vue:17-25`, `shortcuts/ShortcutsModal.vue:20`, `settings/SettingsModal.vue:37`, `ticket/AddDocumentModal.vue:15`, `board/NewTicketModal.vue:33`, `planning/SprintDialog.vue:37`.
- Modify: `web/eslint-suppressions.json`: pruned by `npx eslint --prune-suppressions`, never by hand.
- Test: `web/tests/makeControlProps.test.js`, `web/tests/TextField.test.js`, `web/tests/TextArea.test.js`, `web/tests/Button.test.js`, `web/tests/Modal.test.js` (all new).

## Global Constraints

- Mirror `web/src/props/makeLayoutProps.js` for the factory file and `web/tests/Flex.test.js` for component tests: `// @vitest-environment happy-dom`, `createApp` and `h` mounted into a detached `div`, `app.unmount()` in `afterEach`. `@vue/test-utils` is not installed.
- Every prop key gets a `/** … */` JSDoc comment; `defineEmits` gets a call-signature `@type` comment, as `web/src/components/containers/Scrim.vue:5-9` writes it. A component that spreads a factory carries `/** The shared control props come from makeControlProps: label, hint, errorMessages and disabled. */` above `defineProps`.
- The Gesso class names `btn`, `xs`, `sm`, `lg`, `xl`, `icon-only`, `dialog`, `backdrop`, `field`, `field-label`, `field-hint`, `input`, `textarea` and `invalid` stay. Only props change.
- No item code, phase or task label, or spec reference in source, tests or commit messages. Commits are a Conventional Commits subject only, with no trailer of any kind (no `Co-Authored-By`, no `Claude-Session`, no "Generated with").
- No em dash or en dash anywhere.
- Never edit `docs/wiki/coding/`.
- Run every `npm`/`npx` command from `/storage/development/lioneil/diskette/web`.
- No new `web/eslint-suppressions.json` entry. If a rule reports in a touched line, fix it; the suppressions file only shrinks.

## Phase 1: The control factory and its two consumers

### Task 1: makeControlProps

**Files:**
- Create: `web/src/props/makeControlProps.js`
- Test: `web/tests/makeControlProps.test.js`

**Interfaces:**
- Produces: `makeControlProps(own?: T) => typeof controlProps & T`, where `controlProps` is `{ label: { type: String, default: '' }, hint: { type: String, default: '' }, errorMessages: { type: [String, Array], default: '' }, disabled: { type: Boolean, default: false } }`.

- [x] **Step 1: Write the failing test** in `web/tests/makeControlProps.test.js`, mirroring `web/tests/makeLayoutProps.test.js`. Three tests: `returns the four shared props with their defaults` (keys `label`, `hint`, `errorMessages`, `disabled`; defaults `''`, `''`, `''`, `false`; `errorMessages.type` equals `[String, Array]`), `spreads the component's own props after the shared ones` (`makeControlProps({ rows: { type: Number, default: 3 } })` has `rows` and the four shared keys), `lets an own prop override a shared one` (`makeControlProps({ label: { type: String, default: 'Name' } }).label.default` is `'Name'`).
- [x] **Step 2: Run it, watch it fail**: `npx vitest run tests/makeControlProps.test.js` fails, since the module does not exist.
- [x] **Step 3: Implement**: create `web/src/props/makeControlProps.js` with exactly this content (the guide's `structure.md:368-387`):

```js
const controlProps = {
  /** Visible text above the control. */
  label: { type: String, default: '' },
  /** Help text under the control, shown while the control has no errors. */
  hint: { type: String, default: '' },
  /** One message or a list of messages; any message marks the control invalid. */
  errorMessages: { type: /** @type {import('vue').PropType<string | string[]>} */ ([String, Array]), default: '' },
  /** Whether the control is disabled. */
  disabled: { type: Boolean, default: false },
};

/**
 * The props every form control declares, followed by the component's own.
 *
 * @template {Record<string, unknown>} [T={}]
 * @param {T} [own] - The component's own props, merged after the shared ones.
 * @returns {typeof controlProps & T} The options object for `defineProps`.
 */
export const makeControlProps = (own) => ({ ...controlProps, .../** @type {T} */ (own) });
```

- [x] **Step 4: Run it, watch it pass**: same command passes 3 tests. `npx eslint src/props` exits 0.
- [x] **Step 5: Commit**: `git add -A && git commit -m "feat(web): add the shared form control props factory"`.

### Task 2: TextField and TextArea on the factory

**Files:**
- Modify: `web/src/components/controls/TextField.vue`, `web/src/components/controls/TextArea.vue`
- Modify: the seven `error` callers, `web/src/components/ticket/BodyEditor.vue:158`, `web/src/components/board/NewTicketModal.vue:39` and `:56`, `web/src/components/ticket/TicketMeta.vue:209`, `web/src/components/ticket/AddDocumentModal.vue:47`, `web/src/components/ticket/TicketTitle.vue:48`, `web/src/components/planning/SprintDialog.vue:53`
- Test: `web/tests/TextField.test.js`, `web/tests/TextArea.test.js`

**Interfaces:**
- Consumes: `makeControlProps(own?: T) => { label, hint, errorMessages: string | string[], disabled, ...own }` from `@/props/makeControlProps.js`.
- Consumes: `ControlHint.vue` (`web/src/components/controls/ControlHint.vue`), which renders `<p class="field-hint"><slot /></p>` and takes its `id` as an attribute.
- Produces: `TextField` props `label`, `hint`, `errorMessages`, `disabled` plus its own `type` (`String`, default `'text'`), `placeholder` (`String`, default `''`), `autofocus` (`[Boolean, String]`, default `false`); emits `commit` and `cancel`; `v-model` a string. `TextArea` props `label`, `hint`, `errorMessages`, `disabled`; `v-model` a string.

Behaviour both controls share:
- The shown error is the first message: `const errorMessage = computed(() => [props.errorMessages].flat().find(Boolean) ?? '')`. It is shown when not empty, as `<p :id="`${id}-error`" class="field-hint">` inside the `.field`, exactly where `TextField` shows `error` today.
- The `.field` root gets `invalid` when `errorMessage` is not empty, and the native element gets `aria-invalid="true"`.
- `hint` shows through `<ControlHint :id="`${id}-hint`">` under the native element only while `errorMessage` is empty.
- The native element's `aria-describedby` is `${id}-error` while an error shows, `${id}-hint` while a hint shows, and absent otherwise.
- The native element gets `:disabled="disabled"`, since a declared prop no longer reaches it through `$attrs`.
- `TextArea` takes the same error markup as `TextField`; no caller passes it one today.

- [x] **Step 1: Write the failing tests** in `web/tests/TextField.test.js` and `web/tests/TextArea.test.js`, mirroring `web/tests/Flex.test.js`. `TextField` tests: `shows the label for the input` (`label: 'Title'` gives a `label.field-label` whose `for` equals the input `id`); `shows the first error message and marks the field invalid` (`errorMessages: ['Required', 'Too long']` gives one `p.field-hint` with text `Required`, `.field.invalid`, input `aria-invalid="true"` and `aria-describedby` equal to that `p`'s `id`); `accepts a single error message string` (`errorMessages: 'Required'`); `shows the hint while there is no error` (`hint: 'Short'` gives a `p.field-hint` with text `Short` that the input's `aria-describedby` names, and no `invalid`); `hides the hint while an error shows` (`hint: 'Short', errorMessages: 'Required'` gives exactly one `p.field-hint`, text `Required`); `disables the input` (`disabled: true` gives `input.disabled === true`); `passes other attributes to the input` (`name: 'title'` lands on the input, not the root). `TextArea` tests: the label, hint, first error and disabled cases above against the `textarea`.
- [x] **Step 2: Run them, watch them fail**: `npx vitest run tests/TextField.test.js tests/TextArea.test.js` fails on the hint, `errorMessages` and `disabled` cases.
- [x] **Step 3: Implement** both controls: `defineProps(makeControlProps({ ... }))` with the own props listed in Interfaces, each with a JSDoc comment; the factory comment `/** The shared control props come from makeControlProps: label, hint, errorMessages and disabled. */` above it; `defineEmits` in `TextField` with `/** @type {{(e: 'commit'): void, (e: 'cancel'): void}} */`. Keep the file's top description comment, rewritten as a `/** … */` block. Template markup follows the shared behaviour list above. Mirror `RadioOption.vue:22-35` for the `ControlHint` placement and its `aria-describedby`.
- [x] **Step 4: Update the seven callers**: `:error="…"` becomes `:error-messages="…"` with the same expression.
- [x] **Step 5: Run them, watch them pass**: same command passes. Then `npx vitest run` passes every file, and `grep -rnE ":error=|\berror=\"" src --include=*.vue` prints no `TextField` attribute.
- [x] **Step 6: Lint the files**: `npx eslint src/components/controls/TextField.vue src/components/controls/TextArea.vue --suppressions-location /tmp/claude-1000/-storage-development-lioneil-diskette/3b5d9fdd-6c87-4b96-84f2-30ff06f7c852/scratchpad/empty.json` reports no `jsdoc/` error (the `local/class-name-prefix` and `local/no-global-component-class` reports stay; they belong to the later control rebuild). `npm run lint:types` reports 0 errors.
- [x] **Step 7: Commit**: `git add -A && git commit -m "refactor(web): declare the text field props through makeControlProps"`.

### Testing

- [x] **Unit** · `web/tests/makeControlProps.test.js`: 3 tests, the four shared props and their defaults, own props spread last.
- [x] **Feature** · `web/tests/TextField.test.js` and `web/tests/TextArea.test.js`: first error shown and marked invalid, hint while no error, `aria-describedby` names the shown text, `disabled` on the native element.
- [x] **Verification** · Spec VP-1: `npx vitest run tests/makeControlProps.test.js tests/TextField.test.js tests/TextArea.test.js` passes and `grep -rnE ":error=|\berror=\"" src --include=*.vue` prints no `TextField` attribute.

##### Manual *(covers VP-1)*

N/A: the seven callers pass the same expression under a new name and render the same markup, so the browser pass of Phase 4 covers them (the new ticket and sprint forms show their error).

## Phase 2: Button on Vuetify's names

### Task 3: Before screenshots

The user approves the grown buttons from a before and after. The before is the build of `main` at `6dc8247`, taken before Task 4 changes `Button`.

- [x] **Step 1: Build the board**: `npm run build` in `/storage/development/lioneil/diskette/web`, then `go build -o /tmp/diskette ./cmd/diskette` in `/storage/development/lioneil/diskette`. The branch's only change so far is the text fields, which no screenshot below shows.
- [x] **Step 2: Serve it in the foreground**: `/tmp/diskette serve` in `/storage/development/lioneil/diskette`; it prints the URL (http://localhost:7700 by default).
- [x] **Step 3: Capture at 1440 px wide**: the board (`/board`), the ticket drawer open on DEV-0103, the planning view (`/planning`), and the Settings modal (the sidebar's Settings button). Save each to `/tmp/claude-1000/-storage-development-lioneil-diskette/3b5d9fdd-6c87-4b96-84f2-30ff06f7c852/scratchpad/before-<view>-1440.png`.
- [x] **Step 4: Capture the same four at 390 px wide** as `before-<view>-390.png` in the same folder.
- [x] **Step 5: Stop the server** with Ctrl+C.

Captured 2026-11-04 with headless Chrome over the DevTools protocol (the desktop window cannot shrink to 390 px), as `before-{board,drawer,planning,settings}-{1440,390}.png` in the scratchpad folder above.

### Task 4: Button size and icon

**Files:**
- Modify: `web/src/components/controls/Button.vue`
- Modify: the 15 `icon-only` caller files and the 9 `size` caller files listed in Code grounding
- Test: `web/tests/Button.test.js`

**Interfaces:**
- Produces: `Button` props `variant` (unchanged), `size`: `'x-small' | 'small' | 'default' | 'large' | 'x-large'`, default `'default'`; `icon`: `Boolean`, default `false`; `to` and `href` unchanged.

The size map, written in `Button.vue`:

```js
/** The Gesso class of each size; the default size has none. */
const sizeClasses = { 'x-small': 'xs', small: 'sm', default: null, large: 'lg', 'x-large': 'xl' };
```

The class binding becomes `variant === 'bare' ? null : ['btn', variant, sizeClasses[size], { 'icon-only': icon }]`. The `size` JSDoc names the five values; its type is `/** @type {import('vue').PropType<'x-small' | 'small' | 'default' | 'large' | 'x-large'>} */ (String)`.

- [x] **Step 1: Write the failing test** `web/tests/Button.test.js`, mirroring `web/tests/Flex.test.js`: `renders a ghost button with no size class by default` (`className` is `btn ghost`, `type` is `button`); `maps each size to its Gesso class` (`x-small` to `xs`, `small` to `sm`, `large` to `lg`, `x-large` to `xl`, one `it.each` row each); `adds icon-only for an icon button` (`icon: true` adds `icon-only`); `drops the button classes for the bare variant` (`variant: 'bare', size: 'small'` gives no `class`); `renders an anchor for href` (`href: '/x'` gives an `A` with that `href` and no `type`).
- [x] **Step 2: Run it, watch it fail**: `npx vitest run tests/Button.test.js` fails on the default and size cases.
- [x] **Step 3: Implement** `Button.vue` with the Interfaces above.
- [x] **Step 4: Update callers**: every `icon-only` attribute on a `Button` becomes `icon` (kebab and bare: `icon-only` alone becomes `icon`, `:icon-only="x"` becomes `:icon="x"`); `size="xs"` becomes `size="x-small"` and `size="sm"` becomes `size="small"`. `Modal.vue`'s close button is one of them. Buttons that pass no size stay as they are.
- [x] **Step 5: Run it, watch it pass**: same command passes; `npx vitest run` passes every file; `grep -rnE "icon-only|size=\"(xs|sm|lg|xl)\"" src --include=*.vue` prints only the class line in `Button.vue`; `npm run lint:types` reports 0 errors.
- [x] **Step 6: Commit**: `git add -A && git commit -m "refactor(web): name the button props after Vuetify"`.

### Task 5: After screenshots and the user's approval

- [x] **Step 1: Build and serve** the branch: `npm run build` in `web/`, `go build -o /tmp/diskette ./cmd/diskette` at the repository root, `/tmp/diskette serve` in the foreground.
- [x] **Step 2: Capture** the same eight views as Task 3 (board, ticket drawer on DEV-0103, planning view, Settings modal, at 1440 px and 390 px) as `after-<view>-<width>.png` in `/tmp/claude-1000/-storage-development-lioneil-diskette/3b5d9fdd-6c87-4b96-84f2-30ff06f7c852/scratchpad/`.
- [x] **Step 3: Stop the server** with Ctrl+C.
- [x] **Step 4: Show the user** the before and after pairs and wait for approval. Record the answer and its date in this plan's progress notes. If the user wants a button back at its old size, that button takes `size="small"` and Steps 1 to 4 run again.

*Approved 2026-11-05 with amendments: the app bar's buttons take `x-small`; the board header's filter menus, sort button and Clear take `small`; the body editor's link Apply and Remove link and its Cancel and Save take the default size; every `.input` is 34px, as tall as a default button, replacing the 41px form dialog rule and the add-document row's 40px rule, and the ticket title field keeps its own height. `TextArea.vue`'s `local/class-name-prefix` suppression rose from 3 to 5 for the `invalid` and `field-hint` classes it now renders, as `TextField.vue` does. The user checked the amendments in their own browser, so no second set of shots was taken.*

### Testing

- [x] **Unit** · `web/tests/Button.test.js`: no size class by default, each size to its class, `icon` to `icon-only`, `bare` drops classes, `href` renders an anchor.
- [x] **Feature** · N/A: callers only renamed attributes; the full suite run in Task 4 Step 5 is the guard.
- [x] **Verification** · Spec VP-2 (the Button half) and VP-3 (the approval): the Button test and the AC 4 grep pass, and the user's approval of the before and after is recorded.

##### Manual *(covers VP-3)*

1. Build: `npm run build` in `/storage/development/lioneil/diskette/web`, then `go build -o /tmp/diskette ./cmd/diskette` in `/storage/development/lioneil/diskette`.
2. Serve: `/tmp/diskette serve` in the foreground; open http://localhost:7700/board at 1440 px wide.
3. Expect the column header's add button and the toolbar's icon buttons to be 8px-padded squares, and text buttons without a size to use 9px 16px padding.
4. Read in the console: `getComputedStyle(document.querySelector('.btn.icon-only:not(.xs):not(.sm)')).padding` returns `8px`.
5. Stop the server with Ctrl+C.

## Phase 3: Modal on Vuetify's names

### Task 6: Modal attributes, contentClass and maxWidth

**Files:**
- Modify: `web/src/components/controls/Modal.vue`
- Modify: `web/src/components/command/CommandPaletteDialog.vue:26-31`, `web/src/components/controls/ConfirmDialog.vue:17-25`, `web/src/components/shortcuts/ShortcutsModal.vue:20`, `web/src/components/settings/SettingsModal.vue:37`, `web/src/components/ticket/AddDocumentModal.vue:15`, `web/src/components/board/NewTicketModal.vue:33`, `web/src/components/planning/SprintDialog.vue:37`
- Test: `web/tests/Modal.test.js`

**Interfaces:**
- Produces: `Modal` props `title` (`String`, `''`), `label` (`String`, `''`), `contentClass` (`[String, Array]`, `''`), `maxWidth` (`[Number, String]`, `undefined`), `autofocusClose` (`Boolean`, `false`), `closable` (`Boolean`, `true`), `sheet` (`Boolean`, `true`); emits `close`; slots `head`, default, `foot`. `describedby`, `backdropClass`, `dialogClass` and `narrow` are removed with no alias.

Attribute routing. `defineOptions({ inheritAttrs: false })`. The backdrop binds `:class="['backdrop', { 'dk-sheet': sheet }, $attrs.class]"`; the dialog binds the remaining attributes with `v-bind="dialogAttrs"`. Write the split in the template's reach as a function of `$attrs` called from the template, because the object from `useAttrs()` is not reactive and a `computed` over it goes stale:

```js
/**
 * The attributes that go to the dialog: every one but `class`, which goes to the backdrop.
 *
 * @param {Record<string, unknown>} attrs - The component's `$attrs`.
 * @returns {Record<string, unknown>} The attributes without `class`.
 */
const withoutClass = ({ class: _class, ...rest }) => rest;
```

The dialog keeps its own `role`, `aria-modal`, `aria-labelledby` and `aria-label` bindings, written after `v-bind="withoutClass($attrs)"` so a caller cannot override them. `aria-describedby` reaches it from the caller.

Width. The dialog binds `:class="['dialog', contentClass]"` and `:style="maxWidth == null ? undefined : { '--dialog-max-width': typeof maxWidth === 'number' ? `${maxWidth}px` : maxWidth }"`. The scoped style replaces `.dialog.dk-narrow { … }` with:

```css
.dialog {
  max-width: var(--dialog-max-width, 480px);
  max-height: calc(100dvh - 40px);
}
```

The phone rule `.dk-sheet .dialog { max-width: none; … }` stays and wins on specificity (0,3,0 against 0,2,0 once scoped). `SettingsModal.vue:106` (`.dk-settings :deep(.dialog)`) and `CommandPaletteDialog.vue:142` (`.dk-palette :deep(.dialog.palette)`) also outrank it, so those two dialogs keep their widths.

Callers:
- `CommandPaletteDialog.vue`: `backdrop-class="dk-palette"` becomes `class="dk-palette"`, `:dialog-class="['flush', 'palette']"` becomes `:content-class="['flush', 'palette']"`, `:sheet="false"` stays.
- `ConfirmDialog.vue`: `:dialog-class=` becomes `:content-class=`, `:describedby="messageId"` becomes `:aria-describedby="messageId"`.
- `ShortcutsModal.vue`: `backdrop-class="dk-shortcuts"` becomes `class="dk-shortcuts"`.
- `SettingsModal.vue`: `backdrop-class="dk-settings"` becomes `class="dk-settings"`, `dialog-class="flush"` becomes `content-class="flush"`.
- `AddDocumentModal.vue`, `NewTicketModal.vue`, `SprintDialog.vue`: `narrow` becomes `:max-width="440"`.

Every prop key gets a JSDoc comment carrying the meaning of today's line comment, and `defineEmits` gets `/** @type {{(e: 'close'): void}} */`. The file's top line comments become a `/** … */` block.

- [ ] **Step 1: Write the failing test** `web/tests/Modal.test.js`, mirroring `web/tests/Flex.test.js` and mounting with `h(Modal, props, slots)`: `labels the dialog by its title` (`title: 'Settings'` gives `.dialog[role=dialog]` whose `aria-labelledby` names the `h2`); `sends class to the backdrop and other attributes to the dialog` (`class: 'dk-settings', 'aria-describedby': 'msg', 'data-x': '1'` gives `.backdrop.dk-settings`, and `.dialog` with `aria-describedby="msg"` and `data-x="1"`, neither on the backdrop, and no `dk-settings` on the dialog); `adds contentClass to the dialog` (`contentClass: ['flush', 'palette']` gives `.dialog.flush.palette`); `sets the max width from a number` (`maxWidth: 440` gives `style.getPropertyValue('--dialog-max-width') === '440px'`); `sets the max width from a CSS length` (`maxWidth: '30rem'` gives `30rem`); `leaves the max width unset by default` (no `--dialog-max-width`); `is a sheet unless told otherwise` (`.backdrop.dk-sheet` by default, absent with `sheet: false`); `emits close from the close button` (a click on `button[aria-label=Close]` emits `close` once, caught with an `onClose` prop).
- [ ] **Step 2: Run it, watch it fail**: `npx vitest run tests/Modal.test.js` fails on the attribute, `contentClass` and `maxWidth` cases.
- [ ] **Step 3: Implement** `Modal.vue` as above.
- [ ] **Step 4: Update the seven callers** as listed.
- [ ] **Step 5: Run it, watch it pass**: same command passes; `npx vitest run` passes every file (`web/tests/SettingsModal.test.js` included); `grep -rnE "backdrop-class|dialog-class|:describedby|<Modal[^>]*\bnarrow\b" src/components --include=*.vue` prints nothing; `npm run lint:types` reports 0 errors.
- [ ] **Step 6: Commit**: `git add -A && git commit -m "refactor(web): name the modal props after Vuetify"`.

### Testing

- [ ] **Unit** · `web/tests/Modal.test.js`: class to the backdrop, other attributes and `contentClass` to the dialog, `maxWidth` as a number and a length, `sheet`, close.
- [ ] **Feature** · `web/tests/SettingsModal.test.js` (existing) passes with `class="dk-settings"`.
- [ ] **Verification** · Spec VP-2 (the Modal half): the Modal test passes and the AC 5 grep prints nothing.

##### Manual *(covers VP-3)*

N/A here: the dialogs' computed widths and classes are read in the browser pass of Phase 4.

## Phase 4: Lint, suppressions and the board

### Task 7: Prune, full checks and the browser pass

**Files:**
- Modify: `web/eslint-suppressions.json` (by the command only)

- [ ] **Step 1: Prune**: `npx eslint --prune-suppressions`. `git diff -- eslint-suppressions.json` shows only removed or lowered counts: the `jsdoc/require-jsdoc` entries of `src/components/controls/Modal.vue` (10), `src/components/controls/TextField.vue` (6) and `src/components/controls/TextArea.vue` (1) go. No line is added.
- [ ] **Step 2: Check the rewritten files with suppressions ignored**: `npx eslint src/props src/components/controls/Modal.vue src/components/controls/TextField.vue src/components/controls/TextArea.vue src/components/controls/Button.vue --suppressions-location /tmp/claude-1000/-storage-development-lioneil-diskette/3b5d9fdd-6c87-4b96-84f2-30ff06f7c852/scratchpad/empty.json` (that file holds `{}`) reports no `jsdoc/` and no `local/props-shape` error.
- [ ] **Step 3: Full checks**: `npm run lint`, `npm run lint:rules`, `npx vitest run` and `npm run build` each exit 0. `npx vitest run` passes 88 files (83 plus the five new ones).
- [ ] **Step 4: Wiki untouched**: `git diff 6dc8247 --stat -- ../docs/wiki/coding` prints nothing.
- [ ] **Step 5: Browser pass**: run the Manual below.
- [ ] **Step 6: Commit**: `git add -A && git commit -m "chore(web): prune the cleared lint suppressions"`.

### Testing

- [ ] **Unit** · N/A: no new unit; the five new test files are counted in Step 3.
- [ ] **Feature** · `npx vitest run` passes 88 files.
- [ ] **Verification** · Spec VP-3 and VP-4: the Manual below holds, and Steps 1 to 4 pass.

##### Manual *(covers VP-3, VP-4)*

1. Build: `npm run build` in `/storage/development/lioneil/diskette/web`, then `go build -o /tmp/diskette ./cmd/diskette` in `/storage/development/lioneil/diskette`.
2. Serve: `/tmp/diskette serve` in the foreground; open http://localhost:7700/board in a 1440 px wide window.
3. Press `c` to open the new ticket modal. Expect the console read `getComputedStyle(document.querySelector('.dialog')).maxWidth` to return `440px`. Submit with an empty title: expect the error under the title field, the field outlined as invalid. Press Escape.
4. Open the command palette with Ctrl+P. Expect `document.querySelector('.backdrop').classList.contains('dk-palette')` true and `document.querySelector('.dialog').className` to include `flush palette`. Press Escape.
5. Open Settings from the sidebar. Expect `.backdrop.dk-settings` and `.dialog.flush` to exist. Close it.
6. Press `?` to open Keyboard shortcuts. Expect `.backdrop.dk-shortcuts` to exist. Close it.
7. Open a ticket, open its menu, choose Delete to raise the confirm dialog. Expect `document.querySelector('.dialog').getAttribute('aria-describedby')` to name the id of the confirm's message paragraph. Press Cancel; nothing is deleted.
8. Resize the window to 390 px wide. Press `c`. Expect the new ticket modal to sit on the bottom edge at full width (`maxWidth` computes to `none`). Press Escape. Open the palette with Ctrl+P: expect a floating dialog, not a bottom sheet.
9. Expect no error in the console through steps 3 to 8.
10. Stop the server with Ctrl+C.

## User Testing Guide

### Setup

1. Build: `npm run build` in `/storage/development/lioneil/diskette/web`, then `go build -o /tmp/diskette ./cmd/diskette` in `/storage/development/lioneil/diskette`.
2. Serve: `/tmp/diskette serve` in `/storage/development/lioneil/diskette`, in the foreground, and open http://localhost:7700/board.

### Walkthrough *(covers VP-3)*

1. Look at the board at desktop width: the app bar's icon buttons are extra small, the board header's filter menus and sort button are small, and the other buttons that name no size are the plain size you approved. Primary buttons and text fields are the same height, 34px, in the planning header, on a sprint card and in the Plan a sprint modal.
2. Press `c`: the new ticket modal is 440 px wide. Submit with an empty title: the error shows under the title field. Press Escape.
3. Press Ctrl+P: the command palette opens as before. Press Escape.
4. Open Settings from the sidebar, then close it; open Keyboard shortcuts with `?`, then close it. Both look as before.
5. Open a ticket, open its menu and choose Delete: the confirm dialog shows its message; a screen reader reads the message as the dialog's description. Press Cancel.
6. Narrow the window to a phone width: the new ticket modal rises as a bottom sheet; the palette stays a floating dialog.

### Cleanup

1. Stop the server with Ctrl+C.

## Confidence notes

- `makeControlProps.js` is the guide's file verbatim (`structure.md:368-387`), and the factory pattern mirrors `web/src/props/makeLayoutProps.js`, so its risk is low.
- `Modal`'s attribute split is the one piece of logic with a trap: `useAttrs()` is not reactive, so the split is a function the template calls with `$attrs`. The rejected option, a `computed` over `useAttrs()`, goes stale when a caller's attribute changes (ConfirmDialog's `aria-describedby` changes with each request).
- `maxWidth` goes through a custom property so the phone sheet's `max-width: none` still wins; an inline `max-width` would beat every stylesheet rule and keep a 440 px sheet on a tablet.
- Parent scope ids still land on `Modal`'s root with `inheritAttrs: false`, so `CommandPaletteDialog.vue:142` and `SettingsModal.vue:106` keep matching. This is read from Vue's behaviour, untested while planning; the browser pass of Task 7 reads both.
- Untested while planning: `vue-tsc` on the `size` union and on `[String, Array]` for `errorMessages` (Task 2 Step 6 and Task 4 Step 5 run it), and whether the new ticket form shows its error through `TextField` (Manual step 3 of Phase 4 checks it).
- The test count, 88 files, is 83 today plus the five new files.
