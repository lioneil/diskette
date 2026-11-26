# Take every shared prop from its props factory, and lint components for hand-written ones

Every prop that a factory in `web/src/props/` declares comes from that factory, and a lint rule fails any component that writes one by hand. The factories are cut to one shared concept each, as Vuetify's are, so a component spreads the concepts it draws and receives no prop it never uses; every factory takes plain defaults by prop name; and a prop's name says one meaning, so `label` stops naming an accessible name, a chip's text and a stat's caption at once. CLAUDE.md, the factories' JSDoc and the coding guide's `structure.md` state the same scope. Nothing a board user sees or hears changes.

## Decisions

- **One factory per shared concept.** A factory holds one concept that two or more components share, as Vuetify's `makeTagProps`, `makeBorderProps` and `makeRoundedProps` do, and any component that draws the concept spreads it, whatever its family. A family factory is made of concept factories and its own keys. Rejected: spreading a family factory and ignoring the keys a component does not draw, which hands a menu trigger `hint` and `errorMessages`; and a `pick` argument on the family factory, which no Vuetify factory has and which `local/props-shape` forbids (one parameter, the defaults).
- **`disabled` and `hint` get factories of their own (Q1).** `makeDisabledProps` and `makeHintProps`, which `makeControlProps` spreads. Vuetify keeps `disabled` in `makeValidationProps` and `makeGroupItemProps`; neither family fits a menu trigger, so `disabled` gets a factory of its own.
- **`tag` and `gap` get factories of their own (Q3).** `makeTagProps` (decided in DEV-0179) and `makeGapProps`; `makeLayoutProps` is made of the two.
- **A name says one meaning, after Vuetify (Q2).** `label` is a form control's visible name; an accessible name with no visible text of its own is the `aria-label` attribute, which a component that only binds it to the element its attributes reach takes as a plain attribute, as the coding guide's "ARIA attributes pass through" has it, and which a component declares as `ariaLabel` (Vuetify's `VPagination`), a prop Vue fills from the same `aria-label` attribute, only when it also shows the name as a tooltip or hidden text, hands it to two elements, or binds it on an element its other attributes never reach; a component that hands it to one inner element takes the attribute through `useSplitAttrs`; `<part>AriaLabel` (Vuetify's `nextAriaLabel`) names one part of a component; `text` (Vuetify's `VBtn` and `VChip`) is visible text the component draws. Vue 3.5.44, the pinned version, binds an `aria-label` attribute to a declared `ariaLabel` prop, and a caller's `aria-label` overrides the one a component's root sets (both checked with `renderToString` on 2026-11-26).
- **`RadioGroup` is a full form control.** Its `label` is its legend, a form control's name, so it spreads `makeControlProps` and draws its hint and errors under its options, as Vuetify's `VRadioGroup` does. It is not used on the board yet, so nothing visible changes.
- **The rule reads the factories.** `local/props-from-factory` parses the files in `src/props/` for the keys each declares, so a new factory or key needs no config change. Rejected: a key map in `eslint.config.js`, which goes stale the day a factory gains a key.
- **The surface props are out of scope.** `Card`, `Toolbar` and `DrawerPanel` restating `Sheet`'s `bgColor`, `border` and `rounded`, and `CardHeader` and `CardFooter` passing `Flex` options as attributes, moved to DEV-0188 when this ticket passed 8 points. That ticket adds their factories, which this rule then checks.

## User Stories

**US-1. As a contributor adding a component**, _I want every prop that a factory declares to come from that factory_, **so that** _its type, default and meaning are written once_. Where: this ticket.

**US-2. As a contributor**, _I want lint to fail a component that writes a factory's prop by hand_, **so that** _no plan or review can waive the rule_. Where: this ticket.

**US-3. As a contributor**, _I want each factory to hold one concept I can spread alone_, **so that** _a menu trigger takes `disabled` without control props it never draws_. Where: this ticket.

**US-4. As a contributor**, _I want a prop's name to say its meaning_, **so that** _`label` stops meaning three things_. Where: this ticket.

**US-5. As a contributor reading the guides**, _I want CLAUDE.md, the factories' JSDoc and `structure.md` to state one scope_, **so that** _a plan cannot read them two ways_. Where: this ticket.

**US-6. As a board user**, _I want the board to look, read and work as it did_, **so that** _the refactor costs me nothing_. Where: this ticket.

**US-7. As a contributor**, _I want the surface props of `Sheet` and its wrappers from shared factories_, **so that** _a wrapper declares the same types and values as `Sheet`_. Where: sibling: Surface props come from shared factories (DEV-0188).

## Acceptance Criteria

- AC-1: The props folder shall hold one factory per shared concept: `makeTagProps` (`tag`), `makeGapProps` (`gap`), `makeDisabledProps` (`disabled`) and `makeHintProps` (`hint`), beside the existing `makeColorProps`, `makeVariantProps` and `makeItemsProps`. (US-3)
- AC-2: `makeLayoutProps` shall return the props of `makeTagProps` and `makeGapProps`, and `makeControlProps` shall return `label`, `errorMessages` and `hideDetails` with the props of `makeDisabledProps` and `makeHintProps`. (US-3)
- AC-3: When a component passes a factory plain defaults by prop name, the factory shall return each named prop with that default and every other option unchanged. (US-1)
- AC-4: When a component passes a family factory defaults, the family factory shall apply each default to the concept factory that declares the prop. (US-1, US-3)
- AC-5: The components under `web/src` shall declare no key in `defineProps` by hand that a factory in `web/src/props/` declares. (US-1)
- AC-6: The components under `web/src` shall name each renamed prop as the Prop names table in Design lists. (US-4)
- AC-7: When a component's `defineProps` writes by hand a key that a factory declares, `local/props-from-factory` shall report the key and the factory that declares it. (US-2)
- AC-8: When a component spreads a factory and writes one of its keys again after the spread, `local/props-from-factory` shall report the key. (US-2)
- AC-9: When a factory file in `src/props/` declares a key, directly or through a factory it spreads, `local/props-from-factory` shall check that key with no change to `eslint.config.js`. (US-2)
- AC-10: Where `RadioGroup` has a hint or error messages, it shall draw them under its options and point the group's `aria-describedby` at the message shown. (US-3)
- AC-11: While `RadioGroup` is disabled, its options shall be disabled. (US-3)
- AC-12: CLAUDE.md's Code grounding check 1 and its Lessons for agent briefs shall include the no-exception line. (US-2, US-5)
- AC-13: The factories' JSDoc, CLAUDE.md's check 1 and `docs/wiki/coding/vue/structure.md` after `install.sh` shall state the concept scope and the meaning of each factory key. (US-5)
- AC-14: The board shall show the same visible text, accessible names and tooltips as on `main`, at 1440 px and 390 px, in both themes. (US-6)
- AC-15: The web project shall pass `npm test`, `npm run lint`, `npm run lint:rules` and `npm run build`. (US-1, US-2, US-6)

## Design

### Concept factories

Each file in `web/src/props/` exports one `make<Concept>Props(defaults)` that applies `defaults` with `usePropDefaults`, as `makeColorProps.js` does.

```
makeTagProps({ tag })              tag: String, default 'div'
makeGapProps({ gap })              gap: 'none' | 'x-small' | 'small' | 'default' | 'large' | 'x-large', default 'default'
makeDisabledProps({ disabled })    disabled: Boolean, default false
makeHintProps({ hint })            hint: String, default ''
```

`applyDefaults` maps only the keys the factory declares, so a family factory passes its whole argument to each part and each part takes the defaults that name its keys.

### Family factories

```
makeLayoutProps(defaults)
  ...makeTagProps(defaults)
  ...makeGapProps(defaults)
makeControlProps(defaults)
  label, errorMessages, hideDetails    (applyDefaults)
  ...makeDisabledProps(defaults)
  ...makeHintProps(defaults)
```

The JSDoc `@returns` of a family factory is the intersection of its parts' return types, so `vue-tsc` reads every key.

### The sweep

Each hand-written prop moves onto its factory, with any default it changed passed by name: `List` takes `makeLayoutProps({ tag: 'ul', gap: undefined })`, `Toolbar` takes `makeTagProps({ tag: 'header' })`, `DescriptionList` takes `makeGapProps({ gap: 'small' })` and `ButtonGroup` takes `makeGapProps({ gap: 'x-small' })`. `PlanningGroupHeader` takes `makeTagProps({ tag: 'h2' })`. `List`'s `tag` widens from `'ul' | 'ol'` and `PlanningGroupHeader`'s from `'h2' | 'h3'` to `String`, as Vuetify's `VList` takes it, since a narrowed string default would also narrow every other caller's `tag` to that one literal. The ticket lists each of the 43 props and what it becomes.

### Prop names

| Component | Before | After |
|---|---|---|
| `board/CountStat.vue` | `label` | `ariaLabel`, which it writes as hidden text and its tooltip also shows |
| `containers/DropMenu.vue` | `label` | `ariaLabel`, which it binds on its panel, an element its other attributes do not reach |
| `controls/CloseButton.vue` | `label` | no prop: the `aria-label` attribute falls through to its root `Button`, which sets `Close` when the caller sets none |
| `controls/OverflowButton.vue` | `label` | no prop: the `aria-label` attribute falls through to its root `Button` |
| `controls/ResizeHandle.vue` | `label` | no prop: the `aria-label` attribute falls through to its root element |
| `controls/SearchHeaderButton.vue` | `label` | `ariaLabel`, which its tooltip also shows |
| `controls/SearchHeaderField.vue` | `label` | no prop: the `aria-label` attribute reaches its inner `SearchInput` through `useSplitAttrs` |
| `controls/SearchInput.vue` | `label` | no prop: the `aria-label` attribute reaches the input through `useSplitAttrs` |
| `controls/SelectButton.vue` | `label` | no prop: the `aria-label` attribute reaches the button through `useSplitAttrs` |
| `shells/SearchHeader.vue` | `label` | `ariaLabel`, which it hands to its button and its field |
| `ticket/FieldChip.vue` | `label` | `ariaLabel`, which its tooltip also shows |
| `ticket/TicketTypeMenu.vue` | `label` | `ariaLabel`, which its tooltip also shows |
| `planning/PlanningGroupHeader.vue` | `label` | `toggleAriaLabel` |
| `shells/DrawerPanel.vue` | `label` | `handleAriaLabel` |
| `board/FilterPopover.vue` | `label` | `text` |
| `board/SortControl.vue` | `label` | `text` |
| `ticket/LabelChip.vue` | `label` | `text` |
| `ticket/PriorityMark.vue` | `label` | `text` |

Paths are under `web/src/components/`. Every caller writes `aria-label` for each of the 12 accessible names, whether the component declares `ariaLabel` or takes the attribute, and every test changes with its component. An `ariaLabel` prop that was a `required` `label` stays `required`. `web/jsconfig.json` sets `vueCompilerOptions.htmlAttributes` to `[]`, so `vue-tsc` maps a caller's `aria-label` to the `ariaLabel` prop, as Vue does at runtime; `@vue/language-core` 3.3.14 defaults it to `['aria-*']`, which type-checks `aria-label` as the native attribute only.

### `RadioGroup`

`RadioGroup` spreads `makeControlProps()` and draws, as `Switch.vue` does with `useControlHint`, `useErrorMessages`, `useControlDetails` and `useDescribedBy`, a `ControlDetails` line under its options. `ControlGroup` takes the group's `aria-describedby` and `disabled`; a disabled `fieldset` disables every input in it. As `Switch` does with `hideDetails` at its default of `false`, the group keeps the details line's height while it is empty, and errors reach a screen reader through the group's `aria-describedby`; no option is marked `aria-invalid`, since a `fieldset` takes no `aria-invalid` and the options read the group's description.

### `local/props-from-factory`

A rule in `web/eslint/rules/props-from-factory.js`, on for `src/**/*.vue`. On each file it finds the `src/` root with `srcRoot` from `eslint/classes.js`, parses each `make*Props.js` in `src/props/` once per lint run, and records the keys each factory declares: the keys of each object it passes to `applyDefaults` or spreads into the object it returns, inline or through a top-level `const`, and a key two factories declare belongs to the concept factory that declares it in its own object. Its file cache is its own, keyed by path and modification time. In a component it reads the object passed to `defineProps` and reports every non-spread key that a factory declares:

```
label is declared by makeControlProps. Spread makeControlProps() and pass a default it changes by name, or give a prop with another meaning another name (docs/wiki/coding/vue/structure.md).
```

A key written after the factory's spread is reported the same way. Its spec file, `props-from-factory.test.js`, runs the rule against fixture factories with `RuleTester`.

### Documentation

- CLAUDE.md check 1 lists every factory and the meaning of its keys, and gains the no-exception line; Lessons for agent briefs gains the same line.
- Each factory's JSDoc states its concept and the meaning of its keys.
- `structure.md` in `/storage/development/codrasil/coding` replaces "one `make<Family>Props.js` per component family" with one factory per shared concept and family factories made of them, and states the naming of `label`, `aria-label` and `ariaLabel`, `<part>AriaLabel` and `text`; `install.sh` brings it to `docs/wiki/coding/`.

## Verification Plan

### VP-1: Factories (covers AC-1, AC-2, AC-3, AC-4)

- **Preconditions:** the branch is built; `web/tests/` holds the factory tests.
- **Expectations:** each concept factory returns its key with the default a caller names and the other options unchanged; each family factory returns its parts' keys and routes each default to the part that declares it.
- **Verified when:** the factory tests pass in `npm test`, and `src/props/` holds exactly the nine factories AC-1 and AC-2 name.

### VP-2: The sweep and the names (covers AC-5, AC-6)

- **Preconditions:** the branch is built with `local/props-from-factory` on.
- **Expectations:** no component writes a factory's key by hand, and each renamed prop has its new name at the component, every caller and every test.
- **Verified when:** `npm run lint:js` exits 0, `npm run lint:types` exits 0, and a search of `web/src` and `web/tests` finds no caller passing `label` to a component in the Prop names table.

### VP-3: The rule (covers AC-7, AC-8, AC-9)

- **Preconditions:** `web/eslint/rules/props-from-factory.test.js` exists with fixture factories.
- **Expectations:** the rule reports a hand-written `disabled`, a key written after its factory's spread, and a key that reaches a family factory through a spread; it passes a component that only spreads the factory, and a key no factory declares.
- **Verified when:** `npm run lint:rules` passes, and each reporting case fails when the rule is replaced by a rule that reports nothing.

### VP-4: `RadioGroup` (covers AC-10, AC-11)

- **Preconditions:** `web/tests/RadioGroup.test.js`.
- **Expectations:** a hint shows under the options and the group's `aria-describedby` points at it; error messages replace the hint and the reference follows them; a disabled group disables every option.
- **Verified when:** the new cases pass in `npm test`.

### VP-5: Documentation (covers AC-12, AC-13)

- **Preconditions:** the `codrasil/coding` change is merged and `install.sh` has run in this repo.
- **Expectations:** CLAUDE.md, the factories' JSDoc and `docs/wiki/coding/vue/structure.md` name the same factories, keys and meanings, and the no-exception line is in check 1 and in Lessons.
- **Verified when:** a reader comparing the three finds no factory, key or meaning in one that the others contradict or leave out.

### VP-6: No visible change (covers AC-14, AC-15)

- **Preconditions:** the branch is served with `diskette serve` on a copy of this repo's tickets.
- **Expectations:** the board, the drawer, the Planning page, the Tickets page and the search header show and announce the same text as on `main`.
- **Verified when:** `npm test`, `npm run lint`, `npm run lint:rules` and `npm run build` exit 0, the existing tests that assert an accessible name or a tooltip pass unchanged in their expected strings, and the user checks the board at 1440 px and 390 px in both themes and sees no change.

## Amendments

- 2026-11-26, planning: the Prop names table changed for `CloseButton`, `OverflowButton`, `ResizeHandle`, `SearchInput` and `SelectButton` from "`ariaLabel`" to "no prop: the `aria-label` attribute reaches the element", and the Q2 decision says when a component declares `ariaLabel`. The coding guide's "ARIA attributes pass through" (`vue/components.md`) has a component add no prop for an `aria-*` attribute it only binds; callers write `aria-label` in both cases, so no caller differs from the approved design.
- 2026-11-26, implementation: Design's Prop names, the six `ariaLabel` props that were a `required` `label` changed from `required` to a default of `''`, because `vue-tsc` reported 15 "Property 'ariaLabel' is missing" errors. Reversed by the review entry below.
- 2026-11-26, review: Design's Prop names, those six `ariaLabel` props changed back to `required`, and `web/jsconfig.json` sets `vueCompilerOptions.htmlAttributes` to `[]` so `vue-tsc` maps `aria-label` to `ariaLabel`. The default removed the missing-name check on icon buttons whose only name is this prop.
- 2026-11-26, review: the Q2 decision and the Prop names table, `SearchHeaderField` changed from "`ariaLabel`, which it hands to its inner `SearchInput`" to "no prop: the `aria-label` attribute reaches its inner `SearchInput` through `useSplitAttrs`". The coding guide's "ARIA attributes pass through" sends an attribute to one inner element with `useSplitAttrs`; a prop is for a name the component shows, hands to two elements, or binds where its other attributes never reach.
- 2026-11-26, review: AC-7's message changed to "{{ key }} is declared by {{ factory }}. Spread {{ factory }}() and pass a default it changes by name, or give a prop with another meaning another name", since for `label` the fix is often a rename.
- 2026-11-26, review: Design's `local/props-from-factory` reads the objects a factory passes to `applyDefaults` or spreads into its result, in place of every top-level object, so a lookup map is never read as props and an inline props object is.
- 2026-11-26, review: Design's `RadioGroup` states its details line and invalid state, which the first caller would otherwise meet unreviewed.
