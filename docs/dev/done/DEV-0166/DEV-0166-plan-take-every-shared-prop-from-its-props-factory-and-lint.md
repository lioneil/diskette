# Take every shared prop from its props factory, and lint components for hand-written ones

**Goal:** every prop a factory in `web/src/props/` declares comes from that factory, a lint rule fails a hand-written one, and the factories hold one shared concept each.

**Architecture:** four concept factories join the props folder (`makeGapProps`, `makeDisabledProps`, `makeHintProps`, and `makeTagProps` with an argument), and the two family factories become compositions of them (`makeLayoutProps`, `makeControlProps`). 43 hand-written props in 36 components move onto their factory or take the name their meaning has (`aria-label`, `ariaLabel`, `<part>AriaLabel`, `text`). A local ESLint rule, `local/props-from-factory`, parses the factory files for their keys and reports any key a component writes by hand. CLAUDE.md and the `codrasil/coding` guide state the concept scope.

**Tech stack:** Vue 3.5.44 (`<script setup>`, runtime `defineProps`), Vitest with `@vue/test-utils` and happy-dom, ESLint 10.14.0 with `vue-eslint-parser` 10.4.2 and the local plugin in `web/eslint/`, `vue-tsc`, `node --test` for the rule specs.

## Global constraints

- Run every `npm` command from `/storage/development/lioneil/diskette/web`.
- Work on the branch `feature/DEV-0166-props-from-factory` in `/storage/development/lioneil/diskette`; no worktree.
- Commit messages are a Conventional Commits subject only, with no body unless a future reader needs it, and no trailer of any kind: no `Co-Authored-By`, no `Generated with`, no session URL. This binds every subagent.
- No item code, phase, task, AC or spec reference in source, tests, comments or commit messages that touch source. Describe what the code does.
- No em dash or en dash anywhere, comments and commit messages included.
- Never add a lint suppression, a rule exception or a class only to make lint pass.
- Every `defineProps` key has a JSDoc comment; every factory and composable has `@param` and `@returns`.
- A factory takes one optional parameter, `defaults`, plain default values by prop name, applied with `applyDefaults` from `web/src/composables/usePropDefaults.js`. A key written again after the spread is never the way.
- A visible change to the board is a regression: no text, accessible name, tooltip, layout or color may differ from `main`.
- Never edit `docs/wiki/coding/` in this repository; it is replaced by `install.sh` from `/storage/development/codrasil/coding`.
- Servers run in the foreground and are stopped before an agent finishes.

## Code grounding

Paths under `components/` are `web/src/components/`.

- Create: `web/src/props/makeGapProps.js`: the `gap` prop, the space between children on the size scale.
  - Props: declares `gap` (`'none' | 'x-small' | 'small' | 'default' | 'large' | 'x-large'`, default `'default'`), moved from `web/src/props/makeLayoutProps.js` (`layoutProps.gap`).
  - Reuse: mirrors `web/src/props/makeColorProps.js` (`makeColorProps`): a module-level object, `const { applyDefaults } = usePropDefaults();`, and `export const makeGapProps = (defaults) => applyDefaults(gapProps, defaults);`.
  - Events and docs: JSDoc on the key and on the factory, with `@param {{ gap?: Gap }} [defaults]` and `@returns {typeof gapProps}`, as `makeColorProps.js` has them.
  - Tests: new `web/tests/makeGapProps.test.js`, core.
  - Layers: web only; the server, API, CLI and MCP have no props.
- Create: `web/src/props/makeDisabledProps.js`: the `disabled` prop. Same shape as `makeGapProps.js`, `disabled: { type: Boolean, default: false }`, moved from `web/src/props/makeControlProps.js`. Tests: new `web/tests/makeDisabledProps.test.js`, core.
- Create: `web/src/props/makeHintProps.js`: the `hint` prop, help text under a control. Same shape, `hint: { type: String, default: '' }`, moved from `makeControlProps.js`. Tests: new `web/tests/makeHintProps.test.js`, core.
- Modify: `web/src/props/makeTagProps.js` (`makeTagProps`): takes `defaults` and applies them with `applyDefaults`, as `makeColorProps.js` does. Tests: `web/tests/makeTagProps.test.js`, core.
- Modify: `web/src/props/makeLayoutProps.js` (`makeLayoutProps`): becomes `(defaults) => ({ ...makeTagProps(defaults), ...makeGapProps(defaults) })` with `@returns {ReturnType<typeof makeTagProps> & ReturnType<typeof makeGapProps>}`. `applyDefaults` maps only the keys a part declares (`usePropDefaults.js`, `Object.entries(props).map`), so each part ignores the other's default. Tests: `web/tests/makeLayoutProps.test.js`, core.
- Modify: `web/src/props/makeControlProps.js` (`makeControlProps`): keeps `label`, `errorMessages` and `hideDetails` in its own object, applied with `applyDefaults`, and spreads `makeDisabledProps(defaults)` and `makeHintProps(defaults)`. Tests: `web/tests/makeControlProps.test.js`, core.
  - Shared defaults: callers of `makeControlProps()` (`controls/TextField.vue`, `controls/TextArea.vue`, `controls/Switch.vue` and every other spread a search for `makeControlProps(` finds) pass no argument and keep the same five keys and defaults.
- Modify, `tag` (9): `containers/Block.vue` (`makeTagProps()`), `containers/List.vue` (`makeLayoutProps({ tag: 'ul', gap: undefined })`, which also takes its `gap`), `containers/ModalBody.vue` (`makeTagProps()`), `containers/Sheet.vue` (`makeTagProps()`), `containers/Toolbar.vue` (`makeTagProps({ tag: 'header' })`), `display/SectionLabel.vue` (`makeTagProps({ tag: 'p' })`), `display/VisuallyHidden.vue` (`makeTagProps({ tag: 'span' })`), `shells/DrawerPanel.vue` (`makeTagProps()`), `planning/PlanningGroupHeader.vue` (`makeTagProps({ tag: 'h2' })`).
  - Props: each hand-written `tag` key is deleted and the spread takes its place, first in `defineProps`, as `containers/CardBody.vue` spreads `makeTagProps()`. `List`'s `'ul' | 'ol'` and `PlanningGroupHeader`'s `'h2' | 'h3'` widen to `String`.
  - Tests: `web/tests/List.test.js`, `web/tests/Block.test.js`, `web/tests/Sheet.test.js`, `web/tests/Toolbar.test.js` run unchanged; peripheral.
- Modify, `gap` (2 beyond `List`): `containers/DescriptionList.vue` (`makeGapProps({ gap: 'small' })`; its own `columnGap` stays), `controls/ButtonGroup.vue` (`makeGapProps({ gap: 'x-small' })`).
- Modify, `disabled` (10): `board/FilterPopover.vue`, `board/FilterSortMenu.vue`, `board/SortControl.vue`, `controls/ControlField.vue`, `controls/SearchInput.vue`, `controls/SelectButton.vue`, `epics/EpicsButton.vue`, `planning/PlanningToolbar.vue`, `sidebar/NavRow.vue`, `ticket/TypeGlyph.vue`: each takes `...makeDisabledProps()` in place of `disabled: { type: Boolean, default: false }`.
- Modify, `hint` (2): `controls/ControlDetails.vue` and `controls/RadioOption.vue` take `...makeHintProps()`. `web/src/composables/useControlHint.js` reads `props.hint` and is unchanged.
- Modify: `controls/RadioGroup.vue`: spreads `makeControlProps()`, draws `ControlDetails` under its options and passes `disabled` and `aria-describedby` to its `ControlGroup`.
  - Reuse: `controls/Switch.vue` wires the same parts: `useControlHint(props)`, `useErrorMessages(props)`, `useControlDetails(props)` and `useDescribedBy({ hintId, hasHint, errorId, isInvalid, hasDetails })`; `controls/TextField.vue` draws the `ControlDetails` element with `messages`, `error-id`, `hint`, `hint-id`, `invalid`, `shows-hint` and `reserved`.
  - Tier and composition: molecule in `controls/`, made of `ControlGroup` and `ControlDetails`.
  - Tests: `web/tests/RadioGroup.test.js`, core.
- Modify: `controls/ControlGroup.vue`: takes `disabled` from `makeDisabledProps()` and binds it on its `fieldset`. Other attributes, `aria-describedby` among them, fall through to the `fieldset` as today.
- Modify, `label` to `text` (4): `board/FilterPopover.vue`, `board/SortControl.vue`, `ticket/LabelChip.vue`, `ticket/PriorityMark.vue`, and their callers: `board/BoardToolbar.vue`, `tickets/TicketsToolbar.vue`, `planning/PlanningToolbar.vue` (FilterPopover, SortControl); `ticket/TicketMeta.vue`, `board/KanbanCard.vue`, `planning/PlanningRow.vue` (LabelChip); `board/NewTicketModal.vue`, `tickets/TicketsTable.vue`, `board/FilterSortMenu.vue`, `board/KanbanCard.vue`, `ticket/FieldChip.vue`, `board/FilterPopover.vue`, `ticket/TicketContextMenu.vue`, `ticket/TicketMeta.vue`, `planning/PlanningRow.vue` (PriorityMark).
- Modify, `label` to `<part>AriaLabel` (2): `planning/PlanningGroupHeader.vue` (`toggleAriaLabel`, callers `planning/BacklogGroup.vue` and `planning/SprintGroup.vue`), `shells/DrawerPanel.vue` (`handleAriaLabel`, callers `epics/EpicsSheet.vue`, `document/DocumentDrawer.vue`, `ticket/ItemDetail.vue`).
- Modify, `label` to `ariaLabel` (7): `board/CountStat.vue` (caller `board/KanbanCard.vue`), `containers/DropMenu.vue` (callers: every `<DropMenu` a search finds, 13 files today), `controls/SearchHeaderButton.vue` and `controls/SearchHeaderField.vue` (caller `shells/SearchHeader.vue`), `shells/SearchHeader.vue` (callers `board/BoardToolbar.vue`, `epics/EpicsHeader.vue`, `tickets/TicketsHeader.vue`, `planning/PlanningHeader.vue`), `ticket/FieldChip.vue` (callers `ticket/TicketBreadcrumbs.vue`, `ticket/TicketMeta.vue`, `ticket/TicketStatus.vue`), `ticket/TicketTypeMenu.vue` (caller `ticket/TicketBreadcrumbs.vue`). Callers write `aria-label`; Vue 3.5.44 fills the declared `ariaLabel` prop from it (checked with `renderToString`).
- Modify, `label` to the `aria-label` attribute with no prop (5): `controls/CloseButton.vue` (root `Button` sets `aria-label="Close"`, which a caller's attribute overrides; Vue 3.5.44 checked with `renderToString`; callers `epics/EpicsSheet.vue`, `document/DocumentDrawer.vue`, `ticket/ItemDetail.vue`, `ticket/TicketLinks.vue`), `controls/OverflowButton.vue` (root `Button`; callers `epics/EpicsItem.vue`, `planning/SprintGroup.vue`, `ticket/TicketMenu.vue`, `planning/PlanningRow.vue`), `controls/ResizeHandle.vue` (root `div`; caller `shells/DrawerPanel.vue`), `controls/SearchInput.vue` (`elementAttrs` from `useSplitAttrs` reach the `input`, `SearchInput.vue` lines 81 to 84; callers `controls/SearchHeaderField.vue`, `command/CommandPaletteDialog.vue`), `controls/SelectButton.vue` (`elementAttrs` reach the `button`, lines 40 to 45; callers `controls/SelectField.vue`, `ticket/TicketLinks.vue`).
  - Tests for the renames: `web/tests/FilterPopover.test.js`, `FieldChip.test.js`, `TicketTypeMenu.test.js`, `SearchHeader.test.js`, `BoardToolbar.test.js`, `SearchInput.test.js`, `useSearchInput.test.js`, `DropMenu.test.js`, `TicketContextMenu.test.js`, `usePriorityMark.test.js`: each passes the new name; every expected accessible name, tooltip and text string stays as it is. Peripheral.
- Create: `web/eslint/rules/props-from-factory.js`: the rule.
  - Reuse: mirrors `web/eslint/rules/no-shared-class.js` (`srcRoot` and `cached` from `web/eslint/classes.js`, a `guide` option, `Program`-level work) and parses each factory file with the linted file's own parser (`context.languageOptions.parser.parseForESLint`), which for `vue-eslint-parser` parses a plain `.js` file (checked: `parseForESLint` on `src/props/makeLayoutProps.js` returns `ImportDeclaration VariableDeclaration ExportNamedDeclaration`).
  - Tests: new `web/eslint/rules/props-from-factory.test.js`, mirroring `no-shared-class.test.js` (a `mkdtempSync` `src/` tree, `vue-eslint-parser`); core.
- Modify: `web/eslint/plugin.js`: registers `'props-from-factory'`.
- Modify: `web/eslint.config.js`: the `files: ['src/**/*.vue']` block turns on `'local/props-from-factory': 'error'`.
- Modify: `CLAUDE.md`: Code grounding check 1 and Lessons for agent briefs.
- Modify (other repository): `/storage/development/codrasil/coding/vue/structure.md` (the `props/` tree line 28 and the `props/` section from line 457), `vue/components.md` ("Prop names follow Vuetify" at line 256, "A family shares its props through a factory", "ARIA attributes pass through" at line 2022), `vue/linting.md` (a new `local/props-from-factory` section after `local/props-shape`, lines 578 to 797, and the config listing at line 308), and any other page a search for "per component family" or "one family" finds.
- Modify: `docs/wiki/coding/`, replaced by `install.sh` after the guide's pull request merges.

## Traceability

| Story | Criteria | VP | Task or test |
|---|---|---|---|
| US-1 | AC-3, AC-4, AC-5, AC-15 | VP-1, VP-2, VP-6 | Tasks 1, 2, 3, 4; `web/tests/makeTagProps.test.js`, `makeGapProps.test.js`, `makeLayoutProps.test.js`, `makeDisabledProps.test.js`, `makeHintProps.test.js`, `makeControlProps.test.js` |
| US-2 | AC-7, AC-8, AC-9, AC-12, AC-15 | VP-3, VP-5, VP-6 | Tasks 7, 8; `web/eslint/rules/props-from-factory.test.js` |
| US-3 | AC-1, AC-2, AC-4, AC-10, AC-11 | VP-1, VP-4 | Tasks 1, 2, 5; `web/tests/RadioGroup.test.js` |
| US-4 | AC-6 | VP-2 | Task 6; the caller search in Task 6 Step 4 |
| US-5 | AC-12, AC-13 | VP-5 | Tasks 1, 2 (JSDoc), 8, 9, 10 |
| US-6 | AC-14, AC-15 | VP-6 | Phase 2 Manual; User Testing Guide |

## Phase 1: concept factories

The props folder gains the concept factories and the family factories become compositions of them. Nothing spreads the new factories yet, so the slice is proven by the factory tests alone.

### Task 1: makeTagProps, makeGapProps and makeLayoutProps

**Kind:** core (the shared declarations every layout component reads)
**Breaking cases:** `makeLayoutProps({ tag: 'ul', gap: undefined })` must give `tag.default` `'ul'` and `gap.default` `undefined` with `gap` still a key (a default of `undefined` dropped by a truthiness check, targets `Object.hasOwn`); two calls must not share a prop object (a mutation of the first call's `tag` leaking into the second, targets reused state).

**Files:**

- Modify: `web/src/props/makeTagProps.js`, `web/src/props/makeLayoutProps.js`
- Create: `web/src/props/makeGapProps.js`
- Test: `web/tests/makeTagProps.test.js`, `web/tests/makeLayoutProps.test.js`, new `web/tests/makeGapProps.test.js`

**Interfaces:**

- Consumes: `usePropDefaults(): { applyDefaults: <P extends object>(props: P, defaults?: object) => P }` from `web/src/composables/usePropDefaults.js`; `applyDefaults` returns a fresh copy of each prop in `props`, with `default` replaced on each key `defaults` names (`Object.hasOwn`), and ignores keys `props` does not declare.
- Produces:

  ```
  makeTagProps(defaults?: { tag?: string }) => { tag: { type: String, default: string } }
  makeGapProps(defaults?: { gap?: Gap }) => { gap: { type: PropType<Gap>, default: Gap } }
  makeLayoutProps(defaults?: { tag?: string, gap?: Gap }) => ReturnType<typeof makeTagProps> & ReturnType<typeof makeGapProps>
  Gap = 'none' | 'x-small' | 'small' | 'default' | 'large' | 'x-large'
  ```

- [x] **Step 1: Write the tests.**
  - `makeTagProps.test.js` adds `it('takes a default by name')`: `makeTagProps({ tag: 'section' }).tag.default` is `'section'` and `.type` is `String`; and `it('ignores a default it does not declare')`: `Object.keys(makeTagProps({ gap: 'small' }))` equals `['tag']`.
  - `makeGapProps.test.js` (new), mirroring `makeTagProps.test.js`: `it('declares gap')` (keys `['gap']`, `type` `String`, default `'default'`), `it('takes a default by name')` (`makeGapProps({ gap: 'x-small' }).gap.default` is `'x-small'`), `it('returns a fresh object each call')`.
  - `makeLayoutProps.test.js`: drop the `vi.mock` of `makeTagProps` and the sentinel. Cases: `it('declares tag and gap')` (keys `['tag', 'gap']` in that order, defaults `'div'` and `'default'`), `it('passes each default to the factory that declares it')` (`makeLayoutProps({ tag: 'ul', gap: 'small' })` gives `tag.default` `'ul'` and `gap.default` `'small'`), `it('keeps a default of undefined')` (`makeLayoutProps({ tag: 'ul', gap: undefined })` has `'gap'` in its keys and `gap.default` `undefined`), `it('returns a fresh object each call')`.
- [x] **Step 2: Run them, watch them fail:**

  ```
  npx vitest run tests/makeTagProps.test.js tests/makeGapProps.test.js tests/makeLayoutProps.test.js
  ```

  The `makeTagProps` default case fails on `expected 'div' to be 'section'`; `makeGapProps.test.js` fails on its import (a missing file is not a watched failure, so also see the `makeLayoutProps` default case fail on `expected 'div' to be 'ul'`).
- [x] **Step 3: Implement.** `makeTagProps.js` and the new `makeGapProps.js` follow `makeColorProps.js`: the module-level props object with a JSDoc comment on its key, `const { applyDefaults } = usePropDefaults();`, and the exported arrow taking `defaults`. Each factory's JSDoc names its concept and says which components spread it: `makeTagProps`, "The `tag` prop, the element a component renders, shared by every component that renders a chosen element."; `makeGapProps`, "The `gap` prop, the space between a component's children on the size scale, shared by every component that spaces its children." `makeLayoutProps.js` keeps no props object of its own and returns `{ ...makeTagProps(defaults), ...makeGapProps(defaults) }`; its JSDoc says it is the family factory of `Flex`, `Grid` and `List`, made of `makeTagProps` and `makeGapProps`, and that it passes `defaults` to both.
- [x] **Step 4: Run them, watch them pass:** the same command, all green; then `npm run lint:js` and `npm run lint:types` exit 0 (Flex and Grid still spread `makeLayoutProps()`).
- [x] **Step 5: Commit:**

  ```
  git add web/src/props web/tests
  git commit -m "refactor(web): give makeTagProps its defaults and split gap into makeGapProps"
  ```

### Task 2: makeDisabledProps, makeHintProps and makeControlProps

**Kind:** core (the shared declarations every form control reads)
**Breaking cases:** `makeControlProps({ disabled: true, hint: 'Pick one', label: 'Status' })` must give all three defaults, each from its own part (a family factory that applies defaults only to its own object, targets the composition); `makeControlProps()` must still return exactly `label`, `hint`, `errorMessages`, `hideDetails` and `disabled` with today's defaults (a key lost in the split, targets every existing control).

**Files:**

- Create: `web/src/props/makeDisabledProps.js`, `web/src/props/makeHintProps.js`
- Modify: `web/src/props/makeControlProps.js`
- Test: new `web/tests/makeDisabledProps.test.js`, new `web/tests/makeHintProps.test.js`, `web/tests/makeControlProps.test.js`

**Interfaces:**

- Consumes: `usePropDefaults(): { applyDefaults: <P extends object>(props: P, defaults?: object) => P }`.
- Produces:

  ```
  makeDisabledProps(defaults?: { disabled?: boolean }) => { disabled: { type: Boolean, default: boolean } }
  makeHintProps(defaults?: { hint?: string }) => { hint: { type: String, default: string } }
  makeControlProps(defaults?: { label?: string, hint?: string, errorMessages?: string | string[], hideDetails?: boolean | 'auto', disabled?: boolean })
    => typeof controlProps & ReturnType<typeof makeDisabledProps> & ReturnType<typeof makeHintProps>
  ```

- [x] **Step 1: Write the tests.**
  - `makeDisabledProps.test.js` and `makeHintProps.test.js` (new), mirroring `makeTagProps.test.js`: the one key with its type and default (`Boolean`, `false`; `String`, `''`), a default by name, a fresh object each call.
  - `makeControlProps.test.js`: the first case checks the five keys with `expect(Object.keys(props)).toEqual(expect.arrayContaining(['label', 'hint', 'errorMessages', 'hideDetails', 'disabled']))` and `toHaveLength(5)`, with the same five defaults it asserts today; add `it('passes each default to the factory that declares it')` with the breaking case above.
- [x] **Step 2: Run them, watch them fail:**

  ```
  npx vitest run tests/makeDisabledProps.test.js tests/makeHintProps.test.js tests/makeControlProps.test.js
  ```

  The new `makeControlProps` case fails on `expected false to be true` for `disabled.default`, since the factory takes no argument today.
- [x] **Step 3: Implement.** `makeDisabledProps.js` and `makeHintProps.js` follow `makeColorProps.js`. JSDoc: `makeDisabledProps`, "The `disabled` prop, shared by every component that can be disabled: the form controls through `makeControlProps`, and on its own a menu trigger, a nav row or a glyph button."; `makeHintProps`, "The `hint` prop, help text under a control that describes it, shared by the form controls through `makeControlProps` and on its own by a radio option and the details line." `makeControlProps.js` keeps `label`, `errorMessages` and `hideDetails` with their JSDoc in `controlProps`, and returns `{ ...applyDefaults(controlProps, defaults), ...makeDisabledProps(defaults), ...makeHintProps(defaults) }`. Its JSDoc says it is the family factory of the form controls, that `label` is a form control's visible name, and that a component which draws only `disabled` or `hint` spreads that factory alone.
- [x] **Step 4: Run them, watch them pass:** the same command; then `npm test` (every control test still passes) and `npm run lint:types` exit 0.
- [x] **Step 5: Commit:**

  ```
  git add web/src/props web/tests
  git commit -m "refactor(web): split disabled and hint into their own props factories"
  ```

### Testing

- [x] **Unit** · `web/tests/makeTagProps.test.js`, `makeGapProps.test.js`, `makeLayoutProps.test.js`, `makeDisabledProps.test.js`, `makeHintProps.test.js`, `makeControlProps.test.js`: each factory's keys and defaults, a default by name, `undefined` kept, a fresh object each call, a family factory passing each default to its part.
- [x] **Feature** · N/A: nothing spreads the new factories until Phase 2; `npm test` shows every existing control unchanged.
- [x] **Verification** · Spec VP-1: the factory tests pass in `npm test`, and `ls web/src/props` lists exactly `makeColorProps.js makeControlProps.js makeDisabledProps.js makeGapProps.js makeHintProps.js makeItemsProps.js makeLayoutProps.js makeTagProps.js makeVariantProps.js`. Held at `e8e7d94`: AC-1: pass (VP-1); AC-2: pass (VP-1); AC-3: pass (VP-1); AC-4: pass (VP-1). `npm test` 204 files passed, `npm run lint` exit 0, `npm run lint:rules` 248 pass 0 fail, `ls src/props` lists the nine factories.

##### Manual *(covers VP-1)*

1. List the factories:

   ```
   ls /storage/development/lioneil/diskette/web/src/props
   ```

2. Expect the nine files above and nothing else.

## Phase 2: the sweep

Every hand-written prop moves onto its factory or takes its new name, with every caller and test. The board is the check: it must look, read and work as on `main`.

### Task 3: tag and gap from their factories

**Kind:** peripheral (a mechanical move of declarations)
**Breaking cases:** N/A: a move of declarations; `List` with no `gap` must still render a plain list, and `Toolbar` a `header` (`web/tests/List.test.js` and `web/tests/Toolbar.test.js`, and the board's lanes and the drawer in the User Testing Guide).

**Files:**

- Modify: `components/containers/Block.vue`, `containers/List.vue`, `containers/ModalBody.vue`, `containers/Sheet.vue`, `containers/Toolbar.vue`, `display/SectionLabel.vue`, `display/VisuallyHidden.vue`, `shells/DrawerPanel.vue`, `planning/PlanningGroupHeader.vue`, `containers/DescriptionList.vue`, `controls/ButtonGroup.vue`

**Interfaces:**

- Consumes: `makeTagProps(defaults?: { tag?: string })`, `makeGapProps(defaults?: { gap?: Gap })`, `makeLayoutProps(defaults?: { tag?: string, gap?: Gap })`.

- [x] **Step 1: Move each prop.** Delete each hand-written `tag` or `gap` key with its JSDoc, import the factory from `@/props/…`, and put the spread first in `defineProps`: `Block`, `ModalBody`, `Sheet`, `DrawerPanel` take `...makeTagProps()`; `Toolbar` `...makeTagProps({ tag: 'header' })`; `SectionLabel` `...makeTagProps({ tag: 'p' })`; `VisuallyHidden` `...makeTagProps({ tag: 'span' })`; `PlanningGroupHeader` `...makeTagProps({ tag: 'h2' })`; `List` `...makeLayoutProps({ tag: 'ul', gap: undefined })`; `DescriptionList` `...makeGapProps({ gap: 'small' })`; `ButtonGroup` `...makeGapProps({ gap: 'x-small' })`. `List`'s component comment gains the sentence its `gap` JSDoc held: "With no `gap`, the items flow as a plain list." A component with no comment block above `defineProps` gets one for it.
- [x] **Step 2: Check:**

  ```
  npm test
  npm run lint:js
  npm run lint:types
  ```

  All exit 0. A `vue-tsc` error on a caller that relied on `List`'s or `PlanningGroupHeader`'s narrowed `tag` is fixed at the caller, never with a cast.
- [x] **Step 3: Commit:**

  ```
  git add web/src/components
  git commit -m "refactor(web): take tag and gap from their props factories"
  ```

### Task 4: disabled and hint from their factories

**Kind:** peripheral (a mechanical move of declarations)
**Breaking cases:** N/A: a move of declarations with the same type and default; the component tests that assert a disabled state run unchanged.

**Files:**

- Modify: `components/board/FilterPopover.vue`, `board/FilterSortMenu.vue`, `board/SortControl.vue`, `controls/ControlField.vue`, `controls/SearchInput.vue`, `controls/SelectButton.vue`, `epics/EpicsButton.vue`, `planning/PlanningToolbar.vue`, `sidebar/NavRow.vue`, `ticket/TypeGlyph.vue`, `controls/ControlDetails.vue`, `controls/RadioOption.vue`

**Interfaces:**

- Consumes: `makeDisabledProps(defaults?: { disabled?: boolean })`, `makeHintProps(defaults?: { hint?: string })`.

- [x] **Step 1: Move each prop.** Each of the ten replaces `disabled: { type: Boolean, default: false }` and its JSDoc with `...makeDisabledProps()`; `ControlDetails` and `RadioOption` replace `hint` with `...makeHintProps()`. The spread goes after the existing factory spreads, before the component's own keys.
- [x] **Step 2: Check:**

  ```
  npm test
  npm run lint:js
  npm run lint:types
  ```

  All exit 0.
- [x] **Step 3: Commit:**

  ```
  git add web/src/components
  git commit -m "refactor(web): take disabled and hint from their props factories"
  ```

### Task 5: RadioGroup as a form control

**Kind:** core (new behaviour: the group draws its hint and errors and can be disabled)
**Breaking cases:** a group with `errorMessages: ['Pick a theme']` and `hint: 'Applies to this browser'` must show the error and point `aria-describedby` at the error's id, never at the hint's (a hint and an error both described, targets `useDescribedBy`); a group set `disabled` after it rendered enabled must disable both options (a prop change after mount, targets binding the attribute once).

**Files:**

- Modify: `components/controls/RadioGroup.vue`, `components/controls/ControlGroup.vue`
- Test: `web/tests/RadioGroup.test.js`

**Interfaces:**

- Consumes:

  ```
  makeControlProps(defaults?) => { label, hint, errorMessages, hideDetails, disabled }
  makeDisabledProps(defaults?) => { disabled }
  useControlHint(props) => { hintId: string, hasHint: ComputedRef<boolean> }
  useErrorMessages(props) => { errorId: string, messages: ComputedRef<string[]>, isInvalid: ComputedRef<boolean> }
  useControlDetails(props) => { hasDetails: ComputedRef<boolean>, reservesDetails: ComputedRef<boolean> }
  useDescribedBy({ hintId, hasHint, errorId, isInvalid, hasDetails }) => { describedBy: ComputedRef<string | undefined>, showsHint: ComputedRef<boolean> }
  ```

- Produces: `RadioGroup` props `label` (required, the legend), `hint`, `errorMessages`, `hideDetails`, `disabled`; `ControlGroup` prop `disabled`.

- [x] **Step 1: Write the tests** in `RadioGroup.test.js`, mounting a group with two `RadioOption` children as the file does today:
  - `it('shows its hint under the options and describes the group with it')`: with `hint: 'Applies to this browser'`, the text shows and the `fieldset`'s `aria-describedby` equals the hint element's `id`.
  - `it('shows its errors in place of the hint')`: with the hint and `errorMessages: ['Pick a theme']`, the error text shows, the hint does not, and `aria-describedby` equals the error element's `id`.
  - `it('disables every option while disabled')`: set `disabled: true` with `setProps` after mount; both radio inputs report `element.disabled === true`, read through the `fieldset`'s `disabled` attribute.
  - The existing `label` case keeps its `required` legend.
- [x] **Step 2: Run them, watch them fail:**

  ```
  npx vitest run tests/RadioGroup.test.js
  ```

  Each new case fails on its assertion (the hint text is not found; `aria-describedby` is `undefined`; `disabled` is `false`).
- [x] **Step 3: Implement.** `ControlGroup.vue` spreads `...makeDisabledProps()` beside `legend` and binds `:disabled="props.disabled"` on its `fieldset`. `RadioGroup.vue` replaces its `label` key with `...makeControlProps()`. Its `label` loses `required` and defaults to `''`, as every other control's `label` from `makeControlProps` does; the component's comment says a group always takes a label, its legend. It wires `useControlHint`, `useErrorMessages`, `useControlDetails` and `useDescribedBy` as `Switch.vue` does, passes `:disabled` and `:aria-describedby="describedBy"` to `ControlGroup`, and draws `ControlDetails` after the slot with the props `TextField.vue` passes it (`messages`, `error-id`, `hint`, `hint-id`, `invalid`, `shows-hint`, `reserved`), inside `v-if="hasDetails"`.
- [x] **Step 4: Run them, watch them pass:** the same command; then `npm test` and `npm run lint:types` exit 0.
- [x] **Step 5: Commit:**

  ```
  git add web/src/components/controls web/tests/RadioGroup.test.js
  git commit -m "feat(web): give RadioGroup the form control props, with its hint and errors"
  ```

### Task 6: names that say one meaning

**Kind:** peripheral (a rename across components, callers and tests; the meaning of each value is unchanged)
**Breaking cases:** a caller still passing `label` to a renamed component makes Vue put a stray `label` attribute on the root and the name, text or tooltip disappears, with no type error (targets a missed caller; the search in Step 4 and the User Testing Guide catch it); `CloseButton` with no `aria-label` must still be named `Close` (targets the root default).

**Files:**

- Modify, to `text`: `components/board/FilterPopover.vue`, `board/SortControl.vue`, `ticket/LabelChip.vue`, `ticket/PriorityMark.vue`
- Modify, to `<part>AriaLabel`: `components/planning/PlanningGroupHeader.vue` (`toggleAriaLabel`), `shells/DrawerPanel.vue` (`handleAriaLabel`)
- Modify, to `ariaLabel`: `components/board/CountStat.vue`, `containers/DropMenu.vue`, `controls/SearchHeaderButton.vue`, `controls/SearchHeaderField.vue`, `shells/SearchHeader.vue`, `ticket/FieldChip.vue`, `ticket/TicketTypeMenu.vue`
- Modify, to the `aria-label` attribute with no prop: `components/controls/CloseButton.vue`, `controls/OverflowButton.vue`, `controls/ResizeHandle.vue`, `controls/SearchInput.vue`, `controls/SelectButton.vue`
- Modify: every caller a search for `<Name` finds, for each name above
- Test: `web/tests/FilterPopover.test.js`, `FieldChip.test.js`, `TicketTypeMenu.test.js`, `SearchHeader.test.js`, `BoardToolbar.test.js`, `SearchInput.test.js`, `useSearchInput.test.js`, `DropMenu.test.js`, `TicketContextMenu.test.js`, `usePriorityMark.test.js`, and any other test a search for these component names finds

- [x] **Step 1: Rename the props.**
  - `text`: the key `label` becomes `text` with the same type, default or `required`; each `props.label` or template `label` reading it becomes `text`. JSDoc: FilterPopover, "The menu's name, drawn on its button."; SortControl, "The current choice, drawn on the button."; LabelChip, "The label's name, drawn on the chip, which also picks its tint."; PriorityMark, "Text written beside the icon in the same color."
  - `<part>AriaLabel`: `PlanningGroupHeader`'s `label` becomes `toggleAriaLabel` ("The accessible name of the chevron that shows and hides the rows."), `DrawerPanel`'s becomes `handleAriaLabel` ("The accessible name of the left resize handle."). DrawerPanel then passes it to `ResizeHandle` as `:aria-label`.
  - `ariaLabel`: the key `label` becomes `ariaLabel`; its JSDoc starts "The accessible name, which a caller writes as `aria-label`," and goes on with what the component also does with it: CountStat, "written as hidden text and shown as the tooltip."; DropMenu, "bound on the menu's panel; the panel has none when empty."; SearchHeaderButton, "also shown, with the shortcut, as the tooltip."; SearchHeaderField, "given to its search input."; SearchHeader, "given to its button and its field, and the field's placeholder when none is set."; FieldChip, "written as hidden text and shown, with the shortcut, as the tooltip, such as `Priority: High`."; TicketTypeMenu, "shown, with the shortcut, as the tooltip, such as `Type: Bug`." Every internal read of `label` becomes `ariaLabel`, and a child that took the old `label` prop takes `:aria-label` (SearchHeader to SearchHeaderButton and SearchHeaderField; SearchHeaderField to SearchInput; FieldChip and TicketTypeMenu to DropMenu where they pass it).
  - No prop: delete the `label` key and its JSDoc, and the `:aria-label="props.label"` binding. CloseButton's root `Button` takes the static attribute `aria-label="Close"`, which a caller's `aria-label` overrides (Vue puts fallthrough attributes over the root's own). OverflowButton and ResizeHandle let the caller's attribute fall through to their root. SearchInput and SelectButton already bind `v-bind="elementAttrs"` on the `input` and the `button`, so the attribute reaches them; remove only the explicit binding. Each component's comment block says the caller names it with `aria-label`.
- [x] **Step 2: Update every caller.** For each component, find its callers and change the attribute: `label`/`:label` to `text`/`:text`, `toggle-aria-label`, `handle-aria-label`, or `aria-label`/`:aria-label`, keeping the value. Find them with:

  ```
  cd /storage/development/lioneil/diskette/web
  grep -rln -E "<(FilterPopover|SortControl|LabelChip|PriorityMark|PlanningGroupHeader|DrawerPanel|CountStat|DropMenu|SearchHeaderButton|SearchHeaderField|SearchHeader|FieldChip|TicketTypeMenu|CloseButton|OverflowButton|ResizeHandle|SearchInput|SelectButton)\b" src
  ```

- [x] **Step 3: Update the tests.** Each test that mounts one of these components with `label` in `props` or `attrs`, or in an `h()` call, passes the new name. No expected string changes: a test that asserts an accessible name, a tooltip or a text keeps its expected value.
- [x] **Step 4: Search for a missed caller.** This prints each renamed component tag that still carries a `label` attribute; it must print nothing:

  ```
  cd /storage/development/lioneil/diskette/web
  node -e "
  const fs = require('fs'), path = require('path');
  const names = ['FilterPopover','SortControl','LabelChip','PriorityMark','PlanningGroupHeader','DrawerPanel','CountStat','DropMenu','SearchHeaderButton','SearchHeaderField','SearchHeader','FieldChip','TicketTypeMenu','CloseButton','OverflowButton','ResizeHandle','SearchInput','SelectButton'];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.vue') ? [path.join(d, e.name)] : []);
  for (const f of walk('src')) {
    const s = fs.readFileSync(f, 'utf8');
    for (const n of names) for (const m of s.matchAll(new RegExp('<' + n + '\\\\b([^]*?)/?>(?=\\\\s*(\\\\n|<))', 'g'))) if (/(^|\\s)(:|v-bind:)?label=/.test(m[1])) console.log(f, n);
  }"
  grep -rn -E "label:" tests/FilterPopover.test.js tests/FieldChip.test.js tests/TicketTypeMenu.test.js tests/SearchHeader.test.js tests/SearchInput.test.js tests/DropMenu.test.js
  ```

  The `grep` lists only item data (`{ label: … }` inside `items`), never a component prop.
- [x] **Step 5: Check:**

  ```
  npm test
  npm run lint
  ```

  Both exit 0.
- [x] **Step 6: Commit:**

  ```
  git add web/src web/tests
  git commit -m "refactor(web): name accessible names aria-label and drawn text text"
  ```

### Testing

- [x] **Unit** · `web/tests/RadioGroup.test.js`: hint shown and described, errors in place of the hint, disabled group. Passed at `239b5ae`.
- [x] **Feature** · every existing component test passes with its expected strings unchanged: `FilterPopover.test.js`, `FieldChip.test.js`, `TicketTypeMenu.test.js`, `SearchHeader.test.js`, `BoardToolbar.test.js`, `SearchInput.test.js`, `DropMenu.test.js`, `TicketContextMenu.test.js`. Passed at `239b5ae`: 2109 tests, no expected string changed.
- [x] **Verification** · Spec VP-2 and VP-6: `npm run lint:js` and `npm run lint:types` exit 0, the Task 6 Step 4 search prints nothing, and the Manual below finds every accessible name, tooltip and text equal in both builds. VP-2 held at `239b5ae`: `npm run lint` exit 0 (lint:js and lint:types included), the search checked 66 tags and printed no missed caller; VP-6 held at `dec768c` in the guide rehearsal: the accessible-name, `title` and text lists of both builds had zero differences in every state compared, light and dark, at 1440 px and 390 px. AC-5: pass (VP-2); AC-6: pass (VP-2); AC-10: pass (VP-4, Task 5's tests); AC-11: pass (VP-4); AC-14: pass (VP-6, the user's check by eye outstanding); AC-15: pass (VP-6: `npm test` 2120 passed, every lint step and `npm run build` exit 0, `npm run lint:rules` 260 pass 0 fail, at `879ac25`).

##### Manual *(covers VP-2, VP-6)*

1. Build the before binary from the commit the branch starts at, into the scratchpad:

   ```
   B=/tmp/claude-1000/-storage-development-lioneil-diskette/9ff2f42c-cd19-4873-bcc0-15b4fd71e1ae/scratchpad/before
   rm -rf $B
   mkdir -p $B
   cd /storage/development/lioneil/diskette
   git archive 062ecec | tar -x -C $B
   cd $B
   make build
   ```

2. Build the branch:

   ```
   cd /storage/development/lioneil/diskette
   make build
   ```

3. In one terminal, in the foreground, serve the branch on port 17700:

   ```
   cd /storage/development/lioneil/diskette
   ./diskette serve --port 17700
   ```

4. In a second terminal, in the foreground, serve the before build on port 17701:

   ```
   cd /storage/development/lioneil/diskette
   /tmp/claude-1000/-storage-development-lioneil-diskette/9ff2f42c-cd19-4873-bcc0-15b4fd71e1ae/scratchpad/before/diskette serve --port 17701
   ```

5. In a browser at 1440 px, for each of the board, the drawer of DEV-0166, the Planning page, the Tickets page and the search header (press `/` on the board), read the accessibility tree of both ports and compare every accessible name; expect no difference.
6. Hover the type glyph and the Priority chip in DEV-0166's drawer, and the search button in the board's toolbar, in both; expect the same tooltip text.
7. Stop both servers with Ctrl+C.

## Phase 3: the lint rule

`local/props-from-factory` fails a component that writes a factory's prop by hand. Phase 2 leaves no such prop, so the rule turns on with `npm run lint` passing.

### Task 7: local/props-from-factory

**Kind:** core (the check that keeps the rule from being waived)
**Breaking cases:** a factory the ESLint config never names, such as a new `makeDensityProps.js`, must be read (a hard-coded list of factory names, targets the config-free reading); a key written after its factory's spread must be reported (a check that skips a component which spreads the factory, targets AC-8's case).

**Files:**

- Create: `web/eslint/rules/props-from-factory.js`, `web/eslint/rules/props-from-factory.test.js`
- Modify: `web/eslint/plugin.js`, `web/eslint.config.js`

**Interfaces:**

- Consumes: from `web/eslint/classes.js`: `srcRoot(filename: string): string | null` (the `…/src` folder a file belongs to), `cached(file: string, make: (code: string) => T): T` (reads a file through a cache keyed by its modification time).
- Produces: the rule object `{ meta, create }` with `meta.messages.handWritten` and one option, `{ guide?: string }`.

- [x] **Step 1: Write the spec** in `props-from-factory.test.js`, mirroring `no-shared-class.test.js`: `RuleTester.describe = describe; RuleTester.it = it;`, a `mkdtempSync(join(tmpdir(), 'props-from-factory-'))` folder with `src/props/` and `src/components/`, and `languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' }`. Write these factories into `src/props/`, each in the value form:

  ```js
  // makeDisabledProps.js
  import { usePropDefaults } from '@/composables/usePropDefaults.js';
  const { applyDefaults } = usePropDefaults();
  const disabledProps = { disabled: { type: Boolean, default: false } };
  export const makeDisabledProps = (defaults) => applyDefaults(disabledProps, defaults);

  // makeTagProps.js: tagProps = { tag: { type: String, default: 'div' } }, same shape
  // makeControlProps.js: controlProps = { label: …, errorMessages: … }, returning
  //   { ...applyDefaults(controlProps, defaults), ...makeDisabledProps(defaults) }
  ```

  Each case's `filename` is `join(dir, 'src/components/controls/X.vue')` and its `code` an SFC with `<script setup>`. Cases:
  - valid: `defineProps({ ...makeDisabledProps(), open: { type: Boolean, default: false } })`.
  - valid: `defineProps({ ticketType: { type: String, required: true } })`.
  - valid: `defineProps({ ...makeControlProps({ label: 'Status' }) })`.
  - valid: a file outside any `src/` folder that writes `disabled`.
  - invalid: `defineProps({ disabled: { type: Boolean, default: false } })`, one error, `messageId: 'handWritten'`, `data: { key: 'disabled', factory: 'makeDisabledProps' }`.
  - invalid: `defineProps({ ...makeTagProps(), tag: { type: String, default: 'section' } })`, one error for `tag` naming `makeTagProps`.
  - invalid: `defineProps({ ...makeControlProps(), label: { type: String, required: true } })`, one error for `label` naming `makeControlProps`.
  - invalid: with `src/props/makeDensityProps.js` (`densityProps = { density: … }`) written in the setup beside the other factories, `defineProps({ density: { type: String, default: 'default' } })` reports `density` naming `makeDensityProps`.
  - invalid: `const props = defineProps({ 'disabled': { type: Boolean } })`, a string key, reported.
- [x] **Step 2: Run it, watch it fail:** create the rule as `export default { meta: { messages: { handWritten: '' }, schema: [] }, create: () => ({}) }`, then:

  ```
  node --test eslint/rules/props-from-factory.test.js
  ```

  Every invalid case fails with "Should have 1 error but had 0".
- [x] **Step 3: Implement** `props-from-factory.js`. The parts a careful engineer could still get wrong, verbatim:

  ```js
  import { readdirSync } from 'node:fs';
  import { join } from 'node:path';
  import { cached, srcRoot } from '../classes.js';

  const GUIDE = 'docs/wiki/coding/vue/structure.md';
  const FACTORY = /^(make[A-Z][A-Za-z0-9]*Props)\.[jt]s$/;
  const keyName = (p) => (p.key.type === 'Identifier' && !p.computed ? p.key.name : p.key.type === 'Literal' ? String(p.key.value) : null);

  // The keys a factory file declares itself: the properties of each top-level `const x = { ... }` object.
  const declaredKeys = (ast) =>
    ast.body
      .flatMap((s) => (s.type === 'VariableDeclaration' ? s.declarations : s.declaration?.type === 'VariableDeclaration' ? s.declaration.declarations : []))
      .filter((d) => d.init?.type === 'ObjectExpression')
      .flatMap((d) => d.init.properties.filter((p) => p.type === 'Property').map(keyName))
      .filter(Boolean);
  ```

  `create(context)` returns a `CallExpression` visitor for `callee.type === 'Identifier' && callee.name === 'defineProps'` with an `ObjectExpression` first argument. On the first such call in a file it builds the map once for that file: `root = srcRoot(context.filename)` (no root: return), `dir = join(root, 'props')`, and for each entry of `readdirSync(dir)` matching `FACTORY`, `cached(join(dir, name), (code) => declaredKeys(parser.parseForESLint(code, { ...context.languageOptions.parserOptions, ecmaVersion: 'latest', sourceType: 'module', filePath: join(dir, name) }).ast))`, with `parser = context.languageOptions.parser`; each key maps to the factory's name (the first file in sorted order wins a key two files declare). A missing `props/` folder gives an empty map. It reports each `Property` (never a `SpreadElement`) whose key is in the map:

  ```js
  messages: {
    handWritten: '{{ key }} is declared by {{ factory }}. Spread {{ factory }}() and pass a default it changes by name ({{ guide }}).',
  },
  ```

  `meta`: `type: 'suggestion'`, `docs.description: 'Take every prop a props factory declares from that factory'`, `schema: [{ type: 'object', properties: { guide: { type: 'string' } }, additionalProperties: false }]`. A header comment states the rule in one line, as `props-shape.js` has one.
- [x] **Step 4: Run it, watch it pass:**

  ```
  node --test eslint/rules/props-from-factory.test.js
  npm run lint:rules
  ```

- [x] **Step 5: Turn it on.** `plugin.js` imports it as `propsFromFactory` and registers `'props-from-factory': propsFromFactory` in alphabetical order; `eslint.config.js` adds `'local/props-from-factory': 'error'` to the `files: ['src/**/*.vue']` block, after `'local/import-direction'`. Then:

  ```
  npm run lint
  ```

  Exit 0. A report here is a prop Phase 2 missed: move it onto its factory, never suppress it.
- [x] **Step 6: Show the rule bites on the real tree.** Add `disabled: { type: Boolean, default: false },` by hand to `defineProps` in `src/components/sidebar/NavRow.vue`, run `npx eslint src/components/sidebar/NavRow.vue`, expect `disabled is declared by makeDisabledProps`, then restore the file with `git checkout -- src/components/sidebar/NavRow.vue`.
- [x] **Step 7: Commit:**

  ```
  git add web/eslint web/eslint.config.js
  git commit -m "feat(web): lint components for props a props factory declares"
  ```

### Testing

- [x] **Unit** · `web/eslint/rules/props-from-factory.test.js`: the valid and invalid cases in Task 7 Step 1.
- [x] **Feature** · `npm run lint` exits 0 with the rule on, and Task 7 Step 6 reports the hand-written `disabled`.
- [x] **Verification** · Spec VP-3: `npm run lint:rules` passes, and each invalid case failed against the empty rule in Task 7 Step 2. AC-7: pass (VP-3); AC-8: pass (VP-3); AC-9: pass (VP-3). Held at `cc933fb`: `npm run lint:rules` 257 pass 0 fail (the rule's 9 cases pass), `npm run lint` exit 0, the 5 invalid cases failed against the empty rule, and a hand-written `disabled` in `NavRow.vue` reported `disabled is declared by makeDisabledProps`.

##### Manual *(covers VP-3)*

1. Run the rule's spec:

   ```
   cd /storage/development/lioneil/diskette/web
   node --test eslint/rules/props-from-factory.test.js
   ```

2. Expect every case to pass and `fail 0`.

## Phase 4: the scope in writing

CLAUDE.md and the `codrasil/coding` guide state the concept scope, the key meanings and the no-exception line; `install.sh` brings the guide back.

### Task 8: CLAUDE.md

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: a text change; Task 10 Step 3 compares it with the guide.

**Files:**

- Modify: `/storage/development/lioneil/diskette/CLAUDE.md`

- [x] **Step 1: Rewrite Code grounding check 1** as this one paragraph:

  ```
  1. **Props.** A prop that a factory in `web/src/props/` declares comes from that factory, and `local/props-from-factory` fails a component that writes one by hand. A factory holds one concept that two or more components share, as Vuetify's `makeTagProps` does, and a component spreads each concept it draws, whatever its family: `makeTagProps` (`tag`, the element to render), `makeGapProps` (`gap`, the space between children), `makeDisabledProps` (`disabled`), `makeHintProps` (`hint`, help text under a control), `makeColorProps` (`color`), `makeVariantProps` (`variant`) and `makeItemsProps` (`items`, `itemTitle`, `itemValue`). A family factory is made of concept factories and its own keys: `makeLayoutProps` (`makeTagProps` and `makeGapProps`) for `Flex`, `Grid` and `List`, and `makeControlProps` (`label`, a form control's visible name, `errorMessages`, `hideDetails`, `makeDisabledProps` and `makeHintProps`) for the form controls. A component never spreads a factory whose props it does not draw. A component passes the defaults it changes in the factory's argument, as plain values by prop name, as Vuetify's factories take them; a function returning a typed list, as the `items` default, narrows the prop's type. A key written again after the spread is never the way. A prop with another meaning takes another name: an accessible name is the `aria-label` attribute, which a component that only binds it takes as a plain attribute and a component that also shows it or hands it to an inner element declares as `ariaLabel`; `<part>AriaLabel` names one part; `text` is visible text the component draws. Names match Vuetify's. A component that wraps another passes the shared props through, as `FieldChip.vue` passes `itemTitle` and `itemValue` to `DropMenu`. No exception. When the factory cannot express the prop, the plan gives the factory its argument; when that is impossible, the plan asks the user before the build. An existing file that breaks the rule is debt: cite the rule, never the file.
  ```

- [x] **Step 2: Add to Lessons for agent briefs**, after the line about a claim that the code already does X:

  ```
  - A prop that a factory declares comes from that factory, with no exception. When the factory cannot express the prop, the plan gives the factory its argument; when that is impossible, the plan asks the user before the build. An existing file that breaks the rule is debt: cite the rule, never the file.
  ```

- [x] **Step 3: Commit:**

  ```
  git add CLAUDE.md
  git commit -m "docs: state the props factory scope and its no-exception rule"
  ```

### Task 9: the concept scope in the `codrasil/coding` guide

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: a text change; the repository's checks run in Step 4, and the rule's source in `linting.md` is compared byte for byte in Step 3.

**Files:**

- Modify: `/storage/development/codrasil/coding/vue/structure.md`, `vue/components.md`, `vue/linting.md`, and any page Step 2's search finds

- [x] **Step 1: Branch** from an up-to-date `origin/main`, leaving the untracked `HANDOFF.md` alone:

  ```
  cd /storage/development/codrasil/coding
  git fetch origin
  git switch -c docs/vue-props-factory-concepts origin/main
  ```

- [x] **Step 2: Rewrite.**
  - `vue/structure.md`: the tree comment at line 28 becomes `one make<Name>Props.js per shared concept or family`. The `props/` section's first paragraph says a factory holds one concept two or more components share, as Vuetify's `makeTagProps`, `makeBorderProps` and `makeRoundedProps` do, and any component that draws the concept spreads it whatever its family; a family factory, such as `makeControlProps` for the form controls and `makeLayoutProps` for `Flex` and `Grid`, is made of concept factories and its own keys, and passes its `defaults` to each part; a component never spreads a factory whose props it does not draw. The condition "It serves one family of components." becomes "It holds one concept, or one family's set of concepts." Add a Good example, `makeControlProps` built from `makeDisabledProps` and `makeHintProps`, copied from diskette's `web/src/props/makeControlProps.js`, and a Bad example of a menu trigger spreading `makeControlProps()` for its `disabled` and receiving `label`, `hint` and `errorMessages` it never draws.
  - `vue/components.md`, "Prop names follow Vuetify": add rows for `label` (a form control's visible name, `VTextField`), `aria-label` and `ariaLabel` (an accessible name with no visible text, `VPagination`'s `ariaLabel`), `<part>AriaLabel` (one part's name, `VPagination`'s `nextAriaLabel`) and `text` (visible text the component draws, `VBtn` and `VChip`), and a sentence that a prop with another meaning takes another name. "ARIA attributes pass through" gains a paragraph: a component that also shows the name, as a tooltip or hidden text, or hands it to an inner element or a second one, declares it as `ariaLabel`, which Vue fills from the same `aria-label` attribute, so the consumer writes `aria-label` either way. "A family shares its props through a factory" follows the concept scope.
  - `vue/linting.md`: a new `### \`local/props-from-factory\`` section after `local/props-shape`, in that section's shape: the priority and enforcement line, what the rule reports and why, the config line, and the rule's source and spec copied byte for byte from diskette's `web/eslint/rules/props-from-factory.js` and `props-from-factory.test.js`. Add the rule to "What the config turns on" at line 308.
  - Find every other statement of the family scope and update it:

    ```
    cd /storage/development/codrasil/coding
    grep -rn -i "per component family\|one family of components\|factory of the form controls" --include=*.md .
    ```

  - The prose rules apply: one paragraph per line, no em or en dashes, no negative parallelisms, code in fenced blocks.
- [x] **Step 3: Compare the rule's copy:**

  ```
  cd /storage/development/codrasil/coding
  awk '/^### `local\/props-from-factory`/,/^### `local\/icon-shape`/' vue/linting.md > /tmp/claude-1000/-storage-development-lioneil-diskette/9ff2f42c-cd19-4873-bcc0-15b4fd71e1ae/scratchpad/section.md
  grep -c "Spread {{ factory }}()" /tmp/claude-1000/-storage-development-lioneil-diskette/9ff2f42c-cd19-4873-bcc0-15b4fd71e1ae/scratchpad/section.md
  ```

  Prints `1` or more; then diff each fenced block against the diskette file it copies and expect no difference.
- [x] **Step 4: Check:**

  ```
  cd /storage/development/codrasil/coding
  npx cspell --no-progress "**/*.md"
  bash install.test.sh
  ```

- [x] **Step 5: Commit.** Do not push; the controller pushes and opens the pull request with the `lioneil` GitHub account, and the user merges it:

  ```
  git add vue
  git commit -m "docs(vue): props factories hold one shared concept each"
  ```

### Task 10: reinstall the guide

**Kind:** peripheral (generated copy)
**Breaking cases:** N/A: `install.sh` replaces the folder; Step 3 checks the result.

**Files:**

- Modify: `docs/wiki/coding/` (replaced whole by `install.sh`)

- [x] **Step 1: After the pull request merges**, update the guide's clone:

  ```
  cd /storage/development/codrasil/coding
  git switch main
  git pull
  ```

- [x] **Step 2: Reinstall** the stacks recorded in `docs/wiki/coding/.coding` (`vue javascript`); the script refuses to run while either tree has uncommitted changes:

  ```
  cd /storage/development/codrasil/coding
  ./install.sh /storage/development/lioneil/diskette
  ```

- [x] **Step 3: Check:**

  ```
  cd /storage/development/lioneil/diskette
  grep -c "per component family" docs/wiki/coding/vue/structure.md
  grep -c "props-from-factory" docs/wiki/coding/vue/linting.md
  ```

  The first prints `0`, the second a number above 0. Then read CLAUDE.md's check 1, the JSDoc of the nine factories and the `props/` section of `docs/wiki/coding/vue/structure.md` side by side, and expect the same factories, keys and meanings in all three.
- [x] **Step 4: Commit:**

  ```
  git add docs/wiki/coding
  git commit -m "docs: reinstall the coding guides"
  ```

### Testing

- [x] **Unit** · N/A: documentation.
- [x] **Feature** · `bash install.test.sh` and `cspell` in the guide repository pass. Ran at `86c7cb8`: install.test.sh exit 0, cspell 0 issues in `vue/` and `typescript/`; codrasil/coding#14 opened.
- [x] **Verification** · Spec VP-5: the pull request merged, the guide reinstalled, and the comparison in Task 10 Step 3 finds no factory, key or meaning that one of CLAUDE.md, the JSDoc and `structure.md` contradicts or leaves out. Then Spec VP-6's suite: `npm test`, `npm run lint`, `npm run lint:rules` and `npm run build` exit 0. Held at `2c64df3`: codrasil/coding#14 merged as `f40dcdd` and reinstalled, the first search prints 0 and the second 11, and CLAUDE.md check 1, the nine factories' JSDoc, `structure.md` and `components.md` name the same factories, keys and meanings; `npm test` 2120 passed, lint:js, prettier, lint:css, lint:spelling, lint:types and `npm run build` exit 0, `npm run lint:rules` 260 pass 0 fail. AC-12: pass (VP-5); AC-13: pass (VP-5); AC-15: pass (VP-6).

##### Manual

N/A: the searches and the side-by-side read in Task 10 Step 3 are the check.

## User Testing Guide

*Rehearsed 2026-11-26: driven once in headless Chromium, 3 steps corrected (Walkthrough 3, 6 and 9, wording only; each was driven as corrected in the same run). Every accessible name, `title` and text matched the `062ecec` build on the board, the filter header, DEV-0166's drawer, the Planning and Tickets pages, the New ticket modal, the command palette and the Epics sheet, in both themes and at 390 px.*
*Needs you: Setup steps 3 and 4 (two servers in two terminals), step 6's drag, and every Walkthrough step: the board is meant to look and work the same, so you compare by eye; headless Chromium draws no native tooltip bubble, so a tooltip is yours to see.*

Each step compares the branch's board on port 17700 (after) with the board built from `062ecec`, the commit the branch starts from, on port 17701 (before). Open both in two windows of the same width.

### Setup

1. Built the before binary already. To build it again:

   ```
   B=/tmp/claude-1000/-storage-development-lioneil-diskette/9ff2f42c-cd19-4873-bcc0-15b4fd71e1ae/scratchpad/before
   rm -rf $B
   mkdir -p $B
   cd /storage/development/lioneil/diskette
   git archive 062ecec | tar -x -C $B
   cd $B
   make build
   ```

2. Built the branch's binary already. To build it again:

   ```
   cd /storage/development/lioneil/diskette
   make build
   ```

3. In one terminal, serve the branch's board for this repository; leave it running and stop it with Ctrl+C at the end:

   ```
   cd /storage/development/lioneil/diskette
   ./diskette serve --port 17700
   ```

4. In a second terminal, serve the before board for the same repository; leave it running and stop it with Ctrl+C at the end:

   ```
   cd /storage/development/lioneil/diskette
   /tmp/claude-1000/-storage-development-lioneil-diskette/9ff2f42c-cd19-4873-bcc0-15b4fd71e1ae/scratchpad/before/diskette serve --port 17701
   ```

### Walkthrough *(covers VP-6)*

1. Open http://localhost:17700 and http://localhost:17701 side by side, each window 1440 px wide.
2. On the board, compare the toolbar: the filter buttons show the same names, and the sort control shows the same current choice.
3. Hover the filter button in the toolbar (named Filter by code or title). Expect the same tooltip, ending in `(/)`, in both. Press `/` to open the filter header; expect the same placeholder, `Filter by code or title`. Type `props` and expect DEV-0166 and DEV-0167 in both. Press Escape.
4. Compare the cards in the In Progress lane: DEV-0166's label chip reads `web`, its priority mark matches, and any count beside it shows the same tooltip on hover.
5. Open DEV-0166 so its drawer opens. Hover the type glyph and then the Priority chip in the drawer; expect the same tooltips (`Type: Task` and `Priority: Medium`, each with its shortcut). Press the Priority chip and expect the same menu, each level with its mark and text. Press Escape.
6. Drag the drawer's left edge to resize it; expect it to resize in both. Close the drawer with its Close ticket button.
7. Open the Planning page from the sidebar. Expect the same group headers, the same chevrons that hide and show each group's rows, and the same filter and sort buttons. At a window narrower than 1256 px, the Epics button in the header opens the Epics sheet; expect the same sheet and close button in both.
8. Open the Tickets page. Expect the same filter buttons and the same priority marks with their text in the table.
9. Press New ticket in the Todo lane. Expect the same select fields, the priority select showing its mark and text. Close it.
10. Press Ctrl+P to open the command palette. Expect the same search field and placeholder. Press Escape.
11. Narrow both windows to 390 px. Open DEV-0166 again; expect the drawer as a sheet from the bottom with the same top edge, and the same toolbar. Close it.
12. Switch both windows to the dark theme (Settings, the gear in the sidebar, Theme: Dark) and repeat steps 2, 5 and 7. Expect the same.

### Cleanup

1. Stop both servers with Ctrl+C in their terminals.
2. Remove the before build:

   ```
   rm -rf /tmp/claude-1000/-storage-development-lioneil-diskette/9ff2f42c-cd19-4873-bcc0-15b4fd71e1ae/scratchpad/before
   ```

## Confidence notes

- Factories: high. The value form, `applyDefaults` and the factory tests exist from the previous factory change; composition relies on `applyDefaults` mapping only declared keys (`web/src/composables/usePropDefaults.js`, `Object.entries(props).map`).
- `aria-label` binding: high. Vue 3.5.44 fills a declared `ariaLabel` prop from `aria-label`, and a caller's `aria-label` overrides a root's own; both were run with `renderToString` while planning. `vue-tsc` does not make the same mapping: it type-checks `aria-label` as the native attribute, so each `ariaLabel` prop defaults to `''` (found at the Phase 2 boundary, 15 errors).
- The rule's parsing: high. `vue-eslint-parser` 10.4.2's `parseForESLint` parsed `src/props/makeLayoutProps.js` while planning; the rest of the rule is untested until Task 7.
- The caller search in Task 6 Step 4 is a regex over templates and can miss a tag whose attributes hold a `>`; the User Testing Guide and the whole-ticket review are the backstop.
- Untested while planning: every code block in this plan; each is checked by its task's run.
