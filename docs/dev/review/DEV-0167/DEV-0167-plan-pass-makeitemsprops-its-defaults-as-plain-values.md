# Props factories take plain default values

**Goal:** `makeItemsProps`, `makeColorProps` and `makeVariantProps` take the defaults a component sets as plain values by prop name, as Vuetify's `propsFactory` factories do, with no visible change on the board.

**Architecture:** a composable, `usePropDefaults`, replaces `useMerge`: its `applyDefaults(props, defaults)` returns a fresh copy of the shared props with `default` replaced on each key the defaults name, keeping `type` and `validator`. `items` defaults to an empty list, as Vuetify's `makeItemsProps` does, and a caller narrows its type by passing a typed default, which `makeItemsProps`'s JSDoc `@template` turns into the prop's `PropType`. The `codrasil/coding` guide, CLAUDE.md and the `local/props-shape` rule's messages describe the one form.

**Tech stack:** Vue 3.5.44 single-file components with `<script setup>` and JSDoc types, `vue-tsc` 3.3.14 with TypeScript 6.0.3 through `npm run lint:types`, Vitest with happy-dom, ESLint with the local rules in `web/eslint/rules/`.

## Global constraints

- Nothing on any page looks or behaves differently. Every default each component has today stays the same value.
- Each comment a caller writes today on a key of its factory argument stays on that key, word for word.
- Source files, tests, comments and commit messages name no ticket code, phase, task or path under `docs/`. Write what the code does.
- Commit subjects are Conventional Commits with no body unless a future reader needs one, and no trailer or attribution of any kind.
- No class, lint suppression or rule exception is added only to make lint pass. No `any` in a JSDoc type.
- Prose in files has no em dash or en dash, and no negative parallelism ("X rather than Y", "not X but Y").
- Code in Markdown (guide pages, CLAUDE.md) goes in fenced blocks; inline backticks hold a single name only.

## Code grounding

- Create: `web/src/composables/usePropDefaults.js`: provides `applyDefaults`, the one step every props factory shares.
  - Reuse: `web/src/composables/useMerge.js` (`useMerge`, `merge`) is the closest unit and is replaced: it deep-merges prop options, and the value form needs one level, `default` set on each named prop. Vuetify 3.7.2's `propsFactory` (`util/propsFactory.mjs`) does the same job by writing `default: defaults[prop]` over each prop's definition. A composable that returns its function mirrors `useMerge` (`const { merge } = useMerge()`), since the guide bans `utils/` and `helpers/` folders and `props/` holds only `make<Name>Props.js` files.
  - Events and docs: a JSDoc block on `usePropDefaults` with `@returns`, typing `applyDefaults` as a generic call signature, as `useMerge`'s `@returns {{ merge: <T extends object>(...objects: Partial<T>[]) => T }}` does.
  - Composable state: none. It holds no reactive state and no module-level state.
  - Tests: new `web/tests/usePropDefaults.test.js`. Core: every factory reads it.
  - Layers: web only. The server, API, CLI and MCP tools have no props.
- Modify: `web/src/props/makeColorProps.js` and `web/src/props/makeVariantProps.js`: the argument becomes `defaults`, typed to the value union, and the body calls `applyDefaults`. The return type becomes `typeof colorProps` and `typeof variantProps`.
  - Props: the shared `color` and `variant` declarations are unchanged (type, default, validator).
  - Shared defaults: the 2 `makeColorProps` and 10 `makeVariantProps` callers that pass an argument change to the value form; the callers that pass none are unchanged.
  - Tests: `web/tests/makeColorProps.test.js`, which covers both factories.
- Modify: `web/src/props/makeItemsProps.js`: `items` loses `required: true` and gains `default: () => []`; the argument becomes `defaults` with a `@template` for the item list.
  - Props: `itemTitle` (`'title'`) and `itemValue` (`'value'`) keep their type and default.
  - Shared defaults: all 12 callers change. `useItems` in `web/src/composables/useItems.js` already reads a null or missing `items` as an empty list (`props.items ?? []`), so the empty-list default changes nothing it returns.
  - Tests: `web/tests/makeItemsProps.test.js`, rewritten.
- Modify: each factory argument moves to the value form, in these components under `web/src/components/`:
  - `makeItemsProps` (12): `display/DataTable.vue`, `feedback/ConfirmDialogItems.vue`, `epics/EpicsMenu.vue`, `ticket/TicketComments.vue`, `ticket/FieldChip.vue`, `board/FilterSortMenu.vue`, `board/SortControl.vue`, `planning/PlanningRows.vue`, `ticket/TicketLinks.vue`, `containers/DropMenu.vue`, `controls/SelectField.vue`, `ticket/TicketTypeMenu.vue`.
  - `makeColorProps` (2): `feedback/ProgressBar.vue`, `feedback/Banner.vue`.
  - `makeVariantProps` (10): `feedback/InfoNote.vue`, `feedback/Banner.vue`, `controls/SearchInput.vue`, `controls/TextArea.vue`, `controls/Button.vue`, `containers/Sheet.vue`, `ticket/FieldChip.vue`, `controls/ControlField.vue`, `ticket/TicketMeta.vue`, `containers/Toolbar.vue`.
  - Shared defaults: every default keeps its value; the only change a parent can notice is that `items` is optional in the 10 components that required it.
- Modify: `web/tests/FieldChip.test.js`: a chip with no items, and one with `items` null, emits `open` when pressed.
- Delete: `web/src/composables/useMerge.js` and `web/tests/useMerge.test.js`, once no factory imports `useMerge`.
- Modify: `web/eslint/rules/props-shape.js` and `web/eslint/rules/props-shape.test.js`: the header comment, the `param` message and the test's sample factories name `defaults`. The rule's logic is unchanged.
- Modify: `CLAUDE.md`, Code grounding check 1: the sentence on the factory argument describes the value form.
- Modify: DEV-0166's ticket body (through `diskette edit`): its "merged with `useMerge`" line follows the value form.
- Modify (other repository, `/storage/development/codrasil/coding`): `vue/structure.md` (the `props/` section, lines 457 to 589), `vue/composables.md` (the Bad example at lines 356 to 390 and the section "A props factory merges its overrides with `useMerge`" at lines 512 to about 620), `vue/components.md` (line 620 and its section), `vue/linting.md` (the `local/props-shape` section, lines 578 to 797), `typescript/vue.md` (the section at lines 96 to about 200), and every link to a renamed anchor.
- Modify: `docs/wiki/coding/` in diskette, replaced by `install.sh` after the guide's pull request merges.

**Confidence notes.** On 2026-11-26 a typed default was run against the pinned `vue-tsc`: with `items: () => /** @type {Ticket[]} */ ([])` in `PlanningRows`, `vue-tsc` read each row's `raw` as `Ticket` (it rejected `raw.columnX` with "Did you mean 'column'?"), and `FieldChip` with a typed `null` default passed with its callers still binding `null`. The cast inside `makeItemsProps` from `applyDefaults`'s result to its `@returns` type is untested: that experiment cast through `any`, which the build must not.

## Phase 1: the value form in `web/`

The composable, the three factories and their 24 call sites, the lint rule's wording and CLAUDE.md. Each task leaves `npm test` and `npm run lint` green, so the phase is proven by the suite and the type check.

### Task 1: usePropDefaults

**Kind:** core (every props factory returns what it builds)
**Breaking cases:** a caller that changes a prop on the object it got must leave the shared props and the next call's result intact (reused state, targets a shallow copy that shares each prop object); a default of `null` must be set as `null` (targets a `??` or truthiness check that falls back to the shared default).

**Files:**

- Create: `web/src/composables/usePropDefaults.js`
- Test: `web/tests/usePropDefaults.test.js`

**Interfaces:**

- Produces:

  ```js
  usePropDefaults(): { applyDefaults: <P extends object>(props: P, defaults?: object) => P }
  ```

- [x] **Step 1: Write the tests** in `web/tests/usePropDefaults.test.js`, with a shared object of two props, `color: { type: String, default: 'default', validator }` and `size: { type: String, default: 'small' }`:
  - "sets the default a key names and keeps its type and validator": `applyDefaults(shared, { color: 'info' }).color` has `default` `'info'`, `type` `String` and the same `validator`.
  - "keeps the default of a key the defaults leave out": `.size.default` is `'small'`.
  - "sets a null default": `applyDefaults(shared, { color: null }).color.default` is `null`.
  - "returns fresh props each call": set `applyDefaults(shared).color.default = 'x'`, then expect `applyDefaults(shared).color.default` and `shared.color.default` to be `'default'`.
  - "ignores a key no prop declares": `Object.keys(applyDefaults(shared, { other: 1 }))` equals `['color', 'size']`.
- [x] **Step 2: Run them, watch them fail** (the module does not exist yet, so every case fails on the import):

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/usePropDefaults.test.js
  ```

- [x] **Step 3: Implement.** `usePropDefaults` returns `{ applyDefaults }`. `applyDefaults(props, defaults = {})` maps each entry of `props` to `{ ...prop, default: defaults[key] }` when `Object.hasOwn(defaults, key)`, and to `{ ...prop }` otherwise, and returns the object `Object.fromEntries` builds. The JSDoc says what it does in words: a factory's shared props with each default the component names written over that prop's `default`, every other option kept, and a fresh copy of each prop returned so no caller shares one.
- [x] **Step 4: Run them, watch them pass**, with the same command. Then check that each case can fail: change `{ ...prop }` to `prop` and see "returns fresh props each call" fail, and restore it.
- [x] **Step 5: Commit:**

  ```
  git add web/src/composables/usePropDefaults.js web/tests/usePropDefaults.test.js
  git commit -m "feat(web): add usePropDefaults for props factories"
  ```

### Task 2: makeColorProps and makeVariantProps

**Kind:** core (the shared declarations of every colored and varied component)
**Breaking cases:** `makeVariantProps({ variant: 'ghost' })` followed by `makeVariantProps()` must give `'soft'` (reused state, targets a factory that writes the default onto its shared object); `makeVariantProps({ variant: 'sold' })` written in any component must fail `npm run lint:types` (targets an argument typed as `string`).

**Files:**

- Modify: `web/src/props/makeColorProps.js`, `web/src/props/makeVariantProps.js`
- Modify: the 11 components listed in Step 3
- Test: `web/tests/makeColorProps.test.js`

**Interfaces:**

- Consumes:

  ```js
  usePropDefaults(): { applyDefaults: <P extends object>(props: P, defaults?: object) => P }
  ```

- Produces:

  ```js
  makeColorProps(defaults?: { color?: 'primary' | 'info' | 'success' | 'warning' | 'error' | 'default' }): typeof colorProps
  makeVariantProps(defaults?: { variant?: 'solid' | 'soft' | 'outline' | 'ghost' | 'plain' }): typeof variantProps
  ```

- [x] **Step 1: Write the tests** in `web/tests/makeColorProps.test.js`:
  - In `makeColorProps`, add "takes its own default by name and keeps the validator": `makeColorProps({ color: 'info' }).color` has `default` `'info'`, `type` `String`, and its `validator('danger')` is `false`.
  - In `makeVariantProps`, the case "takes its own default through the overrides and keeps the validator" becomes "takes its own default by name and keeps the validator", calling `makeVariantProps({ variant: 'ghost' })`.
  - Add "leaves the next call at the shared default": call `makeVariantProps({ variant: 'ghost' })`, then expect `makeVariantProps().variant.default` to be `'soft'`.
- [x] **Step 2: Run them, watch them fail** (`useMerge` merges `'ghost'` over the prop object, so `variant.default` is still `'soft'`):

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/makeColorProps.test.js
  ```

- [x] **Step 3: Implement.**
  - In each factory file, replace the `useMerge` import and `const { merge } = useMerge();` with `usePropDefaults` and `const { applyDefaults } = usePropDefaults();`. The factory becomes `(defaults) => applyDefaults(colorProps, defaults)`, with no cast.
  - Name the value union once in each file with a JSDoc `@typedef` (`Color` for `'primary' | 'info' | 'success' | 'warning' | 'error' | 'default'`, `Variant` for `'solid' | 'soft' | 'outline' | 'ghost' | 'plain'`), and use it in the prop's `PropType` and in the argument's type.
  - Rewrite each factory's JSDoc: the `@param {{ color?: Color }} [defaults]` line reads "The default a component sets for `color`, by name", the `@returns {typeof colorProps}` line keeps "The options object to spread into defineProps.", and the description says a component passes its own default by name (and the same for `variant`). Remove the `@template`.
  - Change each caller, keeping the rest of its `defineProps` as it is:

    ```
    feedback/ProgressBar.vue     ...makeColorProps({ color: 'primary' }),
    feedback/Banner.vue          ...makeColorProps({ color: 'info' }),
    feedback/Banner.vue          ...makeVariantProps({ variant: 'soft' }),
    feedback/InfoNote.vue        ...makeVariantProps({ variant: 'ghost' }),
    controls/SearchInput.vue     ...makeVariantProps({ variant: 'outline' }),
    controls/TextArea.vue        ...makeVariantProps({ variant: 'outline' }),
    controls/Button.vue          ...makeVariantProps({ variant: 'ghost' }),
    controls/ControlField.vue    ...makeVariantProps({ variant: 'outline' }),
    containers/Sheet.vue         ...makeVariantProps({ variant: 'solid' }),
    containers/Toolbar.vue       ...makeVariantProps({ variant: 'solid' }),
    ticket/FieldChip.vue         ...makeVariantProps({ variant: 'outline' }),
    ticket/TicketMeta.vue        ...makeVariantProps({ variant: 'solid' }),
    ```

    The paths are under `web/src/components/`.
- [x] **Step 4: Run the checks:**

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/makeColorProps.test.js tests/colorAndVariantSet.test.js
  npm run lint:types
  ```

  Then prove the argument type: write `makeVariantProps({ variant: 'sold' })` in `Sheet.vue`, see `npm run lint:types` report it, and restore `'solid'`.
- [x] **Step 5: Commit:**

  ```
  git add -A web/src web/tests
  git commit -m "refactor(web): pass makeColorProps and makeVariantProps plain defaults"
  ```

### Task 3: makeItemsProps

**Kind:** core (the shared declarations of every list, menu and table)
**Breaking cases:** a `FieldChip` with no items, or with `items` bound to `null`, must still emit `open` when pressed (targets the empty-list default reaching `FieldChip`, whose `DropMenu` branch tests `items`); `makeItemsProps({ itemValue: 'code' })` followed by `makeItemsProps()` must give `'value'` (reused state).

**Files:**

- Modify: `web/src/props/makeItemsProps.js`
- Modify: the 12 components listed in Step 3
- Delete: `web/src/composables/useMerge.js`, `web/tests/useMerge.test.js`
- Test: `web/tests/makeItemsProps.test.js`, `web/tests/FieldChip.test.js`

**Interfaces:**

- Consumes:

  ```js
  usePropDefaults(): { applyDefaults: <P extends object>(props: P, defaults?: object) => P }
  useItems(props: { items?: T[] | null, itemTitle: string, itemValue: string }): ComputedRef<{ title: string, value: string, raw: T }[]>
  ```

- Produces:

  ```js
  /**
   * @template {Record<string, unknown>[] | null} [T=Record<string, unknown>[]]
   * @param {{ items?: () => T, itemTitle?: string, itemValue?: string }} [defaults]
   * @returns {Omit<typeof itemsProps, 'items'> & { items: { type: import('vue').PropType<T>, default: () => T } }}
   */
  makeItemsProps(defaults)
  ```

- [x] **Step 1: Write the tests.**
  - Rewrite `web/tests/makeItemsProps.test.js`:
    - "declares the shared props with a title and a value key": keys are `['items', 'itemTitle', 'itemValue']`, `items.required` is `undefined`, `items.default()` equals `[]`, `itemTitle.default` is `'title'` and `itemValue.default` is `'value'`.
    - "sets the defaults it is given by name": `makeItemsProps({ itemTitle: 'label', itemValue: 'key' })` gives `itemTitle.default` `'label'`, `itemValue.default` `'key'`, and `type` `String` on both.
    - "takes a typed items default": `makeItemsProps({ items: () => null }).items.default()` is `null`, and its `type` is `Array`.
    - "leaves the next call at the shared defaults": after `makeItemsProps({ itemValue: 'code' })`, `makeItemsProps().itemValue.default` is `'value'`.
  - In `web/tests/FieldChip.test.js`, add "emits open when pressed without items" (mount with `field: 'labels'`, `label: 'Labels: none'` and no `items`, click the chip's button, expect one `open` event) and "emits open when items is null" (the same with `items: null`). Use the file's existing mount helper.
- [x] **Step 2: Run them, watch them fail** (`items` is required with no default, and `{ itemTitle: 'label' }` replaces the whole prop with a string):

  ```
  cd /storage/development/lioneil/diskette/web
  npx vitest run tests/makeItemsProps.test.js tests/FieldChip.test.js
  ```

  The two `FieldChip` cases pass already, since today's `items` defaults to `null` there; they guard the change.
- [x] **Step 3: Implement.**
  - In `makeItemsProps.js`, `items` becomes `{ type: /** @type {import('vue').PropType<Record<string, unknown>[]>} */ (Array), default: () => [] }`, with its JSDoc line kept. The factory calls `applyDefaults(itemsProps, defaults)` and casts the result to the `@returns` type above. If TypeScript rejects that cast as a conversion between unrelated types, cast through `unknown`; never `any`. The JSDoc describes the value form: a component passes the defaults it changes by name, plain strings for `itemTitle` and `itemValue`, and a function returning a typed list for `items`, whose return type becomes the prop's type, so a component narrows `items` to its own item type.
  - Change each caller to the form below. Keep every existing comment on its key, word for word, and keep the `@type` expressions exactly as each file writes them today (each `import('...')` path unchanged):

    ```
    display/DataTable.vue
      ...makeItemsProps({ itemValue: 'id' }),

    feedback/ConfirmDialogItems.vue
      ...makeItemsProps({
        items: () => /** @type {{ code: string, title: string, points?: number | null }[]} */ ([]),
        itemValue: 'code',
      }),

    epics/EpicsMenu.vue, containers/DropMenu.vue, controls/SelectField.vue
      ...makeItemsProps({
        items: () => /** @type {import('@/composables/useDropMenu.js').MenuItem[]} */ ([]),
        itemTitle: 'label',
        itemValue: 'key',
      }),

    ticket/FieldChip.vue, ticket/TicketTypeMenu.vue
      ...makeItemsProps({
        items: () => /** @type {import('@/composables/useDropMenu.js').MenuItem[] | null} */ (null),
        itemTitle: 'label',
        itemValue: 'key',
      }),

    ticket/TicketComments.vue
      ...makeItemsProps({
        items: () => /** @type {import('@/api/tickets.js').Comment[]} */ ([]),
        itemTitle: 'body',
        itemValue: 'id',
      }),

    ticket/TicketLinks.vue
      ...makeItemsProps({
        items: () => /** @type {import('@/api/tickets.js').Link[]} */ ([]),
        itemValue: 'code',
      }),

    planning/PlanningRows.vue
      ...makeItemsProps({
        items: () => /** @type {import('@/api/tickets.js').Ticket[]} */ ([]),
        itemValue: 'code',
      }),

    board/SortControl.vue, board/FilterSortMenu.vue
      ...makeItemsProps({ itemTitle: 'label', itemValue: 'key' }),
    ```

    The paths are under `web/src/components/`. A caller whose argument holds comments keeps the multi-line form with each comment above its key.
  - Delete `web/src/composables/useMerge.js` and `web/tests/useMerge.test.js`, and confirm nothing imports it:

    ```
    grep -rn "useMerge" /storage/development/lioneil/diskette/web/src /storage/development/lioneil/diskette/web/tests
    ```

    It prints nothing.
- [x] **Step 4: Run the checks:**

  ```
  cd /storage/development/lioneil/diskette/web
  npm test
  npm run lint
  ```

  Then prove the narrowing holds: change `entry.row?.raw.column` in `PlanningRows.vue` to `entry.row?.raw.columnX`, see `npm run lint:types` report "Property 'columnX' does not exist on type 'Ticket'", and restore it.
- [x] **Step 5: Commit:**

  ```
  git add -A web/src web/tests
  git commit -m "refactor(web): pass makeItemsProps plain defaults and drop useMerge"
  ```

### Task 4: the lint rule's wording, CLAUDE.md and DEV-0166

**Kind:** peripheral (messages and documentation)
**Breaking cases:** N/A: wording only; the rule's spec file runs in Step 2.

**Files:**

- Modify: `web/eslint/rules/props-shape.js`, `web/eslint/rules/props-shape.test.js`
- Modify: `CLAUDE.md`
- Modify: DEV-0166's ticket body

- [x] **Step 1: Rewrite.**
  - In `props-shape.js`, the header comment becomes:

    ```
    // props/makeXProps.js (or .ts) exports one function, makeXProps(defaults), that takes at most one parameter, the defaults a component sets by prop name, and returns a fresh object. It holds no state.
    ```

    and the `param` message becomes:

    ```
    '{{ expected }} takes at most one parameter: the defaults a component sets, by prop name.'
    ```

  - In `props-shape.test.js`, the comment "A factory takes the overrides a component merges over the shared props." becomes "A factory takes the defaults a component sets, by prop name.", the sample factory becomes `export const makeControlProps = (defaults) => applyDefaults(shared, defaults);`, and the two invalid samples name their first parameter `defaults` in place of `overrides`.
  - In `CLAUDE.md`, Code grounding check 1, replace the sentence "The options a component changes go in the factory's argument and are merged with `useMerge`; a key written again after the spread is never the way." with: "A component passes the defaults it changes in the factory's argument, as plain values by prop name, as Vuetify's factories take them; a function returning a typed list, as the `items` default, narrows the prop's type. A key written again after the spread is never the way." In the next sentence, "changes one of their options" becomes "changes one of their defaults".
  - In DEV-0166, replace the line "Each factory takes its argument, merged with `useMerge`." with "Each factory takes its argument in the value form DEV-0167 settled: plain defaults by prop name, set with `usePropDefaults`." Take the body (everything after the frontmatter's closing `---`), change the line, and apply it through the CLI:

    ```
    S=/tmp/claude-1000/-storage-development-lioneil-diskette/c97ea443-9962-4d2b-be05-31fda1a7eef5/scratchpad
    cd /storage/development/lioneil/diskette
    F=$(/tmp/diskette find DEV-0166 | cut -f2)
    awk 'n >= 2; /^---$/ && n < 2 { n++ }' "$F" > $S/DEV-0166-body.md
    ```

    Edit the one line in `$S/DEV-0166-body.md` with the Edit tool, then:

    ```
    /tmp/diskette edit DEV-0166 --body-file $S/DEV-0166-body.md
    git diff --stat docs/dev
    ```

    The diff shows one ticket file with one line changed.

- [x] **Step 2: Run the checks:**

  ```
  cd /storage/development/lioneil/diskette/web
  npm run lint:rules
  npm run lint
  ```

- [x] **Step 3: Commit** the source and CLAUDE.md, then the ticket on its own, since a commit that touches source names no ticket:

  ```
  git add web/eslint CLAUDE.md
  git commit -m "docs: describe props factories that take plain defaults"
  git add docs/dev .diskette
  git commit -m "docs: point DEV-0166 at the value form of props factories"
  ```

### Testing

- [x] **Unit** · `web/tests/usePropDefaults.test.js` (five cases), `web/tests/makeItemsProps.test.js` (four cases), `web/tests/makeColorProps.test.js` (the value-form and next-call cases), `web/tests/FieldChip.test.js` (the two no-items cases), all inside `npm test`. Ran at `c0d94ae`: 201 files, 2091 passed.
- [x] **Feature** · `npm run lint` (ESLint, Prettier, Stylelint, cspell and `vue-tsc`), `npm run lint:rules` and `npm run build` pass. Ran at `c0d94ae`: lint exit 0, lint:rules 247 pass 0 fail, build exit 0.
- [x] **Verification** · the ticket's Done when items for the code: the factory tests, no caller passing `{ default: ... }` (the search below prints nothing), `useMerge.js` gone, each caller's `items` typed as before (the `columnX` probe in Task 3), `FieldChip`'s popover without items. Held at `c0d94ae`: both Manual searches print nothing, `useMerge.js` is gone, the `columnX` probe reported "Property 'columnX' does not exist on type 'Ticket'", and the two no-items `FieldChip` cases pass.

##### Manual

1. Search for any factory argument left in the old form:

   ```
   cd /storage/development/lioneil/diskette/web
   grep -rnE "make(Items|Color|Variant)Props\(\{[^}]*\{ *default" src
   grep -rn -A3 "make\(Items\|Color\|Variant\)Props({$" src | grep "default:"
   ```

2. Expect both to print nothing.
3. Expect `ls src/composables/useMerge.js` to report no such file.

## Phase 2: the coding guide

The `codrasil/coding` guide states the value form, through a pull request in that repository; after it merges, `install.sh` brings the pages back into `docs/wiki/coding`.

### Task 5: the value form in the `codrasil/coding` guide

**Kind:** peripheral (documentation)
**Breaking cases:** N/A: a text change; the repository's checks run in Step 3, and the anchor search in Step 2 catches a link left on a renamed heading.

**Files:**

- Modify: `/storage/development/codrasil/coding/vue/structure.md`, `vue/composables.md`, `vue/components.md`, `vue/linting.md`, `typescript/vue.md`, and any other file a search for `useMerge`, `overrides` (as a factory parameter) or `merges its overrides` finds.

- [x] **Step 1: Branch** in `/storage/development/codrasil/coding` from an up-to-date `origin/main`, leaving the untracked `HANDOFF.md` alone:

  ```
  cd /storage/development/codrasil/coding
  git fetch origin
  git switch -c docs/vue-props-factory-defaults origin/main
  ```

- [x] **Step 2: Rewrite.**
  - `vue/structure.md`, the `props/` section: the paragraph says a factory takes one optional parameter, `defaults`, the default values a component sets by prop name, and returns a fresh copy of the shared props with each named prop's `default` replaced by the `usePropDefaults` composable, `type` and `validator` kept. A component that narrows an array or object prop passes a function returning a typed value as its default, which the factory's JSDoc `@template` makes the prop's type. Rewrite the Bad `makeBadgeProps` example (still bad for its one consumer) and the Good `makeControlProps` and `makeLayoutProps` examples in the value form, with JSDoc as `web/src/props/makeVariantProps.js` in diskette now has it. Add a Good caller in a fenced block:

    ```js
    const props = defineProps({
      ...makeItemsProps({
        items: () => /** @type {Ticket[]} */ ([]),
        itemValue: 'code',
      }),
    });
    ```

  - `vue/composables.md`: the section "A props factory merges its overrides with `useMerge`" becomes "A props factory sets its defaults with `usePropDefaults`". It explains `applyDefaults` (one level: `default` replaced on each named prop, everything else kept, a fresh copy of each prop), cites Vuetify's `propsFactory` as the model, keeps a Bad example of a factory that writes `{ color: { default: defaults.color } }` and so drops `type` and `validator`, and shows the composable's source and `makeColorProps` as Good, copied from diskette's `web/src/composables/usePropDefaults.js` and `web/src/props/makeColorProps.js`. The Bad example at lines 356 to 390 (a factory and behavior in one file) moves to the value form, and the link at line 348 follows the new heading.
  - `vue/components.md`, line 620 and its section: the factory call in the example passes plain defaults, and the wording says "the defaults it changes" where it says "overrides" or "merge".
  - `vue/linting.md`, the `local/props-shape` section: the description and the rule's source take the header comment and `param` message from diskette's `web/eslint/rules/props-shape.js`, and the spec's samples take the `defaults` names from `props-shape.test.js`, so the two stay byte-for-byte equal. The JavaScript sample factory imports `usePropDefaults`.
  - `typescript/vue.md`, the section "A props factory merges its overrides into a typed result": becomes "A props factory sets its defaults into a typed result", with `composables/usePropDefaults.ts` typing `applyDefaults<P extends object>(props: P, defaults?: Partial<Record<keyof P, unknown>>): P`, and `makeItemsProps` taking `<T extends Record<string, unknown>[] | null = Record<string, unknown>[]>(defaults?: { items?: () => T; itemTitle?: string; itemValue?: string })`.
  - Find every link to a renamed heading and update it:

    ```
    cd /storage/development/codrasil/coding
    grep -rn "merges-its-overrides\|useMerge\|overrides" --include=*.md .
    ```

  - The prose rules apply: one paragraph per line, no em or en dashes, no negative parallelisms, code in fenced blocks.
- [x] **Step 3: Check:**

  ```
  cd /storage/development/codrasil/coding
  npx cspell --no-progress "**/*.md"
  bash install.test.sh
  ```

- [x] **Step 4: Commit.** Do not push; the controller pushes and opens the pull request with the `lioneil` GitHub account:

  ```
  git add vue typescript
  git commit -m "docs(vue): props factories take plain defaults by prop name"
  ```

### Task 6: reinstall the guide

**Kind:** peripheral (generated copy)
**Breaking cases:** N/A: `install.sh` replaces the folder; the search in Step 3 checks the result.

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
  grep -rc "useMerge" docs/wiki/coding/vue/structure.md docs/wiki/coding/vue/composables.md
  grep -c "usePropDefaults" docs/wiki/coding/vue/composables.md
  ```

  The first prints `0` for each file, and the second a number above 0.
- [x] **Step 4: Commit:**

  ```
  git add docs/wiki/coding
  git commit -m "docs: reinstall the coding guides"
  ```

### Testing

- [x] **Unit** · N/A: documentation.
- [x] **Feature** · `bash install.test.sh` and `cspell` in the guide repository pass. Ran at `1b67ae4`: install.test.sh exit 0, cspell 0 issues in `vue/` and `typescript/`.
- [x] **Verification** · the ticket's Done when item for the guide: the pull request merged, reinstalled, and the search in Task 6 Step 3 holds. codrasil/coding#13 merged as `c77234a`, reinstalled in `a7f74bb`; `structure.md` and `composables.md` have 0 `useMerge`, and `composables.md` has 9 `usePropDefaults`. Full checks at `a7f74bb`: 2092 tests passed, lint exit 0, lint:rules 248 pass 0 fail, build exit 0.

##### Manual

N/A: the searches in Task 6 Step 3 are the check.

## User Testing Guide

*Rehearsed 2026-11-26: driven once without a browser (over HTTP, the JSON API and the Vue sources), 7 steps corrected and re-driven (Walkthrough 3 to 5, 8 and 14 moved from the epic DEV-0094 to DEV-0106 and DEV-0007, 4 names four types, 11 uses the Epics card and its width, 13 opens search with Ctrl+P).*
*Needs you: Setup steps 3 and 4 (two servers in two terminals), and every Walkthrough step: the board is meant to look and work the same, so you compare by eye.*

Each step compares the branch's board on port 17700 (after) with the board built from `origin/main` on port 17701 (before). Open both in two windows of the same width.

### Setup

1. Built the before binary already, from `e77a964`, the commit the branch starts from, into the scratchpad. To build it again:

   ```
   B=/tmp/claude-1000/-storage-development-lioneil-diskette/c97ea443-9962-4d2b-be05-31fda1a7eef5/scratchpad/before
   rm -rf $B
   mkdir -p $B
   cd /storage/development/lioneil/diskette
   git archive e77a964 | tar -x -C $B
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
   /tmp/claude-1000/-storage-development-lioneil-diskette/c97ea443-9962-4d2b-be05-31fda1a7eef5/scratchpad/before/diskette serve --port 17701
   ```

### Walkthrough

1. Open http://localhost:17700 and http://localhost:17701 side by side.
2. On the board, open the sort control in the toolbar. Expect the same options, the current one marked, in both.
3. Open the ticket DEV-0106 from the board (in the Done column), so its drawer opens.
4. In the drawer's breadcrumbs, press the type glyph. Expect the type menu with the same four types (Feature, Task, Bug, Epic) in both.
5. Press the Epic chip, then the Sprint chip. Expect the same menus in both.
6. In the drawer's fields, press the Priority chip. Expect the priority menu, each level with its mark.
7. Press the Labels chip. Expect a popover to open (this chip has no menu items), the same in both.
8. Scroll the drawer to its links. Expect the same link rows in both. Then open DEV-0007 (in the Backlog column) and scroll to its comments. Expect the same one comment in both.
9. Open the Tickets page from the sidebar. Expect the same table rows and the same rows-per-page select in its footer.
10. Open the Planning page from the sidebar. Expect the same rows and the same sort and filter menus in its toolbar.
11. On the Planning page, with the main area 1024 px wide or wider (the window 1256 px or wider with the sidebar open, 1024 px or wider with it hidden), the Epics card is beside the lists; narrower, the Epics button in the header opens it as a sheet. Right-click an epic in it (or focus it and press Shift+F10). Expect the same menu in both. Press Escape to close it.
12. Press New ticket on the board. Expect the same select fields and the same outlined description box. Close it.
13. Press Ctrl+P to open Search tickets, and type `props`. Expect the same outlined search field and the same results (DEV-0166 and DEV-0167 among them). Press Escape.
14. Switch both windows to the dark theme (Settings, the gear in the sidebar, Theme: Dark) and, in DEV-0106's drawer, press the type glyph, the Priority chip and the Labels chip again. Expect the menus, the popover and the chips to match.

### Cleanup

1. Stop both servers with Ctrl+C in their terminals.
2. Remove the before build:

   ```
   rm -rf /tmp/claude-1000/-storage-development-lioneil-diskette/c97ea443-9962-4d2b-be05-31fda1a7eef5/scratchpad/before
   ```
