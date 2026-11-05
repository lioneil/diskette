# Build the control atoms and rebuild the form controls

Ticket: DEV-0104, part of the epic DEV-0094. The guide pages are `docs/wiki/coding/vue/components.md` ("A control draws its own parts" at line 883, "Checkbox, radio and switch share one selection base" at line 1096, "Compose through slots" at line 1264) and `docs/wiki/coding/vue/composables.md` ("A composable that reads shared props takes props" at line 345). The work starts from `main` at `d59b607`, on `feature/DEV-0104-control-atoms` in the main checkout. The user approved the before and after and the component shapes on 2026-11-05, with two amendments recorded under Decisions: https://claude.ai/artifact/7tc76wtxGxsBRWk3jx57nN

## Summary

`ControlLabel`, `ControlField`, `ControlErrorMessages`, `ControlGroup` and `ControlSelection` are added to `web/src/components/controls/`, with the composables `useControlHint`, `useErrorMessages`, `useDescribedBy`, `useSelection`, `useSplitAttrs` and `useRadioGroup`. `TextField`, `TextArea`, `SearchInput`, `RadioOption` and `RadioGroup` are rebuilt on them, and `ControlHint` moves to its own class. The molecule rules that override a field's size or parts move to props, or to a class the molecule passes to the control's root. The board looks as before apart from the changes the user approved.

## Facts

- `TextField.vue` and `TextArea.vue` render `.field`, `.field-label`, `.input` or `.textarea` and `.field-hint`, send all attributes to the native element, and overwrite a passed `id` with their `useId()` value. `SearchInput.vue` renders `.field-text`, with `sm dk-filter-text` when `shortcut` is true. `RadioOption.vue` renders `.radio-option` and `.radio`, and `RadioGroup.vue` takes an `options` array. `SettingsModal.vue:71` (the `RadioGroup` element) is the only `RadioGroup` caller.
- The vendored field rules are in `web/src/styles/imago-components.css:163` to `:193` and the radio rules at `:219` to `:225`. `web/src/styles/app.css:148` (`.input`, 34px tall) and `:153` and `:157` (`.field:has(:required) > .field-label`, the required mark) style the field classes.
- `.field`, `.field-label` and `.field-hint` stay in use by molecules that their folder tickets convert: `board/NewTicketModal.vue:59` (`div.field`) and `:60` (`span.field-label`), `ticket/TicketMeta.vue:238` (`span.field-label`) and `ticket/AddDocumentModal.vue:55` (`p.field-hint`).
- 9 molecule rules override `.input` or `.textarea`: `board/NewTicketModal.vue:137` (`.dk-form .input`), `planning/SprintDialog.vue:93` and `:94` (`.dk-sprint-form :deep(.input)`, `:deep(.textarea)`), `ticket/AddDocumentModal.vue:107` (`.dk-new-kind-row :deep(.input)`), `ticket/BodyEditor.vue:426` and `:568` (`.dk-linkpop :deep(.input)`), `ticket/TicketLinks.vue:261` (`.dk-link-panel :deep(.input)`), `ticket/TicketMeta.vue:372` (`.dk-pop :deep(.input)`), `ticket/TicketTitle.vue:92` and `:103` (`.kd-title :deep(.input)`). Six of them only set `font-size: 16px` at up to 760px wide.
- Further rules reach a control's parts: `ticket/TicketTitle.vue:87` and `:97` (`.kd-title :deep(.field)`, `:deep(.field-hint)`), `ticket/AddDocumentModal.vue:102` (`.dk-new-kind-row :deep(.field)`), `ticket/BodyEditor.vue:423` (`.dk-linkpop .field`), `:539` and `:551` (`.dk-pane :deep(.dk-src)`), `command/CommandPaletteDialog.vue:145` and `:204` (`.dk-palette :deep(.dialog-head .field-text input)`), `planning/PlanningMainWindow.vue:134`, `:142`, `:147`, `:150`, `:171` and `:177` (`.dk-planning-header .dk-filter-text`). The vendored `.palette .dialog-head .field-text` at `imago-components.css:346` and `:347` draws the palette's search with no border or fill.
- `web/eslint.config.js:82` to `:118` exempts `components/controls/` from `vue/no-restricted-html-elements` and `local/no-unstyled-class`, so the ticket's rule on native elements is checked by review. `controls/DropMenu.vue:7` shows that a control may import from `components/containers/`.
- `web/tests/` holds `TextField.test.js`, `TextArea.test.js`, `RadioGroup.test.js`, `makeControlProps.test.js` and `useSearchInput.test.js`, and they assert the current classes and the `options` prop.
- The native text of a field starts 12px from its outer edge: a 1px border and 11px of padding.

## Decisions

- Each atom follows the guide's example: `ControlLabel` at `components.md:963`, `ControlField` at `:982`, `ControlHint` at `:1017`, `ControlErrorMessages` at `:1031`, `ControlSelection` at `:1129`, `ControlGroup` at `:1315`. The composables copy `composables.md:391` to `:460`, and `components.md:1172` to `:1237` and `:1352`.
- Native elements are the text elements, `label`, `input`, `textarea`, `button`, `fieldset` and `legend`. `div` and `span` become `Flex` or `Block`, and the error list uses `List` and `ListItem`.
- `ControlLabel` keeps Vue's default attribute fallthrough, since its root is the `<label>` that takes the attributes. `inheritAttrs: false` with `useSplitAttrs` is for a control whose attributes go to an element other than its root: `TextField`, `TextArea`, `SearchInput` and `ControlSelection`. They send `class` and `style` to the root and every other attribute to the native element. This answers the user's question on `ControlLabel`.
- Amendment: `TextField` and `TextArea` use a passed `id` for the native element and call `useId()` only when none is given, so a caller's id is kept and the label's `for` follows it. A label needs no id of its own, since nothing points `aria-labelledby` at a text field's label; a caller can still pass one to `ControlLabel`.
- Amendment: the hint and the error list of `TextField` and `TextArea` take `padding-left: var(--space-3)`, so they line up with the field's text. The control applies it through its own class on those parts, because `RadioOption` reuses `ControlHint` with its own 24px indent. `AddDocumentModal.vue:55` (`p.field-hint`) gets the same padding through a scoped class, so its hint and the field's error line up with each other.
- `TextField` and `TextArea` take `size`, `default` or `inherit`. `default` is the 14px field, and in `TextField` 34px tall, which replaces `app.css:148`. `inherit` takes the surrounding font and lets the height follow it, with `padding-block: 9px`, as the ticket title's field does. The font size is set on the control's root, and the native element inherits it.
- `ControlField` takes `variant`, `outlined` or `plain`. `plain` draws no border, fill, radius or focus ring. `TextArea` and `SearchInput` pass it through. The palette's search and the Markdown source editor use `plain`, which replaces `imago-components.css:346` for the palette and the border rules of `.dk-src`.
- `TextField` declares `required` and passes it to both `ControlLabel` and the input. `ControlLabel` draws the mark, which replaces `app.css:153` and `:157`.
- `SearchInput` declares `label` (required, the accessible name), `placeholder` (default `''`), `disabled`, `autofocus` (renamed from `focus`), `shortcut`, `clearable`, `size` (`small` or `large`, default `small`) and `variant`, and its `prefix` slot becomes `prepend`. It does not use `makeControlProps`, because it draws no visible label, hint or error. `BoardToolbar` and `PlanningMainWindow` pass their own label and placeholder. `large` is the palette's 15px with `padding-block: 4px`. The board's layout rules from `.dk-filter-text` (flex basis, minimum width, the narrow container and phone rules) move to a class `BoardToolbar` passes, and `PlanningMainWindow` keeps its own through a class it passes.
- `RadioGroup` takes `RadioOption` children and shares its model and name through `useRadioGroup`. `SettingsModal` writes its two options in the template and drops `windows`. `RadioOption` draws `.radio-option-dot` in the `visual` slot of `ControlSelection`; the native input is visually hidden and its focus ring is drawn on the visual, so the radio looks as it does today.
- `useSelection` is written as the guide has it, with the checkbox branches, and they are tested. `Checkbox` and `Switch` are not added.
- The atoms style themselves through `:where` where a consumer needs to win, following `containers/Flex.vue:43` (`:where(.flex)`), and a value a molecule must set on a part goes through a custom property, following `--dialog-max-width` in `Modal`. `TextArea` reads `--text-area-min-height`, default 82px, which with the field's two 1px borders keeps the 84px outer height, and the Markdown source's class sets it to 180px. A class a molecule adds for a control's root starts with the molecule's file name, as `local/class-name-prefix` requires: `.dk-src` becomes `.body-editor-source`, and the others are `.board-toolbar-filter`, `.planning-main-window-filter`, `.ticket-title-field`, `.add-document-modal-kind`, `.add-document-modal-hint` and `.body-editor-link-field`.
- Approved visual changes: the gap between a label, a field and its message goes from 5px to 4px; the required mark's gap from 2px to 4px; the filter's icon gap from 7px to 8px and the palette's from 9px to 8px; the radio legend's margin from 10px to 8px and an option hint's from 2px to 4px; the ticket title's error drops its own 13px gap and 12.5px size for the shared 4px and 12px; the Planning filter while loading uses the disabled field background in place of 60% opacity; and every text field takes `font-size: 16px` at up to 760px wide, set once in each control, which replaces the six rules.
- A visual change outside the approved page: a field's error in a dialog had 12px below it from `.dialog-body p` and now has 0px. The user confirmed the board with this change on 2026-11-05.
- `ControlErrorMessages` lists every message, as the guide does; callers pass one string today, so what they show is unchanged. `web/tests/TextField.test.js` changes with it.
- A Feature checklist is not needed: the ticket's type is `task`.

## Acceptance Criteria

1. `ControlLabel`, `ControlField`, `ControlHint`, `ControlErrorMessages`, `ControlGroup` and `ControlSelection` exist in `web/src/components/controls/` with the approved props, slots and root classes, and `useControlHint`, `useErrorMessages`, `useDescribedBy`, `useControlId`, `useSelection`, `useSplitAttrs` and `useRadioGroup` exist in `web/src/composables/` with tests; `web/tests/RadioGroup.test.js` covers `useRadioGroup`.
2. `TextField` and `TextArea` draw their parts from the atoms, send `class` and `style` to the root and other attributes to the native element, keep a passed `id` and generate one otherwise, and show errors in place of the hint with `aria-describedby` pointing at what is shown.
3. `TextField` and `TextArea` take `size`, and `TextField` takes `required`, with the label drawing the mark. `app.css` no longer holds the `.input` and `.field:has(:required)` rules.
4. `SearchInput` is built on `ControlField` and `Kbd`, with the approved props and `prepend` slot, and its three callers pass what they need.
5. `RadioGroup` takes `RadioOption` children and has no `options` prop, `RadioOption` is built on `ControlSelection`, and the arrow keys still move between options in the Settings modal.
6. No file in `web/src/components/` outside `controls/` has a rule naming `.input`, `.textarea`, `.field-text`, or `.field` or `.field-hint` for a rebuilt control. The rules for `NewTicketModal.vue:59`, `TicketMeta.vue:238` and `AddDocumentModal.vue:55` remain theirs until their folder tickets.
7. With suppressions ignored, `vue/no-restricted-html-elements`, `local/no-unstyled-class`, `local/class-name-prefix` and `local/no-shared-class` report nothing in the files this ticket rebuilds or adds, and their entries are out of `web/eslint-suppressions.json`, where no count rose.
8. Native elements in those files are only the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a`, plus `label`, `input`, `textarea`, `button`, `fieldset` and `legend` where the control exists for that element.
9. The hints and errors of `TextField` and `TextArea` start 12px from the field's outer edge, matching the field's text.
10. The board looks as before apart from the approved changes, at 1440 px and 390 px, in both themes.
11. `npm run lint`, `npm run lint:rules`, `npx vitest run` and `npm run build` in `web/` exit 0.
12. `docs/wiki/coding/` is unchanged.

## Out of Scope

- The shared molecule atoms `SelectButton`, `CloseButton` and the others (DEV-0117).
- Converting `div.field` and `span.field-label` in `NewTicketModal`, `span.field-label` in `TicketMeta` and `p.field-hint` in `AddDocumentModal` to the atoms (their folder tickets), beyond the padding named under Decisions.
- Removing vendored rules from `imago-components.css` (DEV-0113).
- `Checkbox`, `Switch` and `Select`.
- A generated id for a label.

## Verification Plan

### VP-1: Atoms and composables (covers AC 1)

- **Preconditions:** the branch, with `web/node_modules` installed.
- **Expectations:** each composable returns what the guide states, including the rule that errors replace the hint and the three ways `useSelection` reads checked; each atom renders its approved root class and slots.
- **Verified when:** `npx vitest run` over the new test files in `web/` passes.

### VP-2: Rebuilt controls and their callers (covers AC 2, 3, 4, 5, 9)

- **Preconditions:** VP-1 holds.
- **Expectations:** the rebuilt controls route attributes, ids, sizes, the required mark, messages and the radio model as approved, and each caller passes the new props and slots.
- **Verified when:** `web/tests/TextField.test.js`, `TextArea.test.js`, `RadioGroup.test.js` and new tests for `SearchInput` pass, and a search of `web/src` finds no `:options` on `RadioGroup` and no `#prefix` or `focus` attribute on `SearchInput`.

### VP-3: Override rules and lint (covers AC 3, 6, 7, 8, 11, 12)

- **Preconditions:** VP-2 holds.
- **Expectations:** the molecule rules are gone or moved, the rebuilt files report nothing with suppressions ignored, and every check passes.
- **Verified when:** the `git grep` for the selectors of AC 6 finds only the three named call sites and vendored or global files, `npx eslint` over the rebuilt files with `--suppressions-location` pointing at an empty `{}` file reports none of the four rules, `git diff d59b607 -- web/eslint-suppressions.json` shows only removed entries and lowered counts, `npm run lint`, `npm run lint:rules`, `npx vitest run` and `npm run build` exit 0, and `git diff d59b607 --stat -- docs/wiki/coding` prints nothing.

### VP-4: The board in a browser (covers AC 5, 9, 10)

- **Preconditions:** `npm run build` in `web/`, then `go build -o /tmp/diskette ./cmd/diskette` from the repository root, then `/tmp/diskette serve` in the foreground.
- **Expectations:** each field and search looks as the approved page shows, focus rings and disabled states work, the filter and palette keep their heights, the `/` shortcut, clear button, commit and cancel keys and palette combobox behave as before, radios move with the arrow keys, and the console shows no error.
- **Verified when:** a browser pass at 1440 px and 390 px, in both themes, reads the computed gaps and sizes against this spec and exercises each behavior with no console error.
