# Add the layout primitives in containers

Ticket: DEV-0101. Spec: `DEV-0101-spec-add-the-layout-primitives-in-containers.md` beside this file. Branch: `feature/DEV-0101-layout-containers`, cut from `main` at `f479bb3`, worked in the main checkout `/storage/development/lioneil/diskette` (no worktree).

## Open points the guide leaves

The material ones first. Each names my answer and the alternative.

1. **Where `makeLayoutProps.js` goes.** Answer: here, in Task 1. The guide's `Flex` and `Grid` call it (`docs/wiki/coding/vue/components.md:654` and `:784`) and `structure.md:330` and `:331` ask for two consumers giving the props one meaning, which `Flex` and `Grid` are. Alternative: declare `tag` and `gap` in each component and extract them in DEV-0103, which edits both components twice. DEV-0103 still owns `makeControlProps.js` and the `Button`, `Modal` and `TextField` renames, and its ticket text should drop the `Flex` rename and the layout factory.
2. **The sidebar's 2px gap.** The guide's `gap` scale starts at `x-small` (4px). The user chose on 2026-11-04 to stay on the scale: both navs take `gap="x-small"`, and their rows move 2px further apart. Rejected: a `sidebar-nav` class with a scoped `gap: 2px` rule, and an inline `style`.
3. **`DataTable` is not built.** Answer: the table family is `PlainTable` with `TableHead`, `TableBody`, `TableFoot`, `TableRow` and `TableCell`, the guide's atoms (`structure.md:171`). `DataTable` is a generic molecule (`structure.md:172`) with no caller. Alternative: add it from `components.md:1556` to `:1591` with a `DataTable.test.js` (about 30 lines and 4 tests).
4. **No default styling for `List`, `ListItem` and the table parts.** Answer: they ship as the guide shows them, a root class and no style, so a bare `List` draws the browser's bullets and padding, and `ListItem`'s title and subtitle are inline. The app has no global `ul` reset (each styled list writes its own `margin`, `padding` and `list-style`). Alternative: a `:where(.list)` reset and `:where(.list-item-title)` block display. The first consumer ticket that replaces a styled `ul` decides, because it knows the markup it must match.
5. **Class collisions with the vendored stylesheet.** `imago-components.css` has `.checkbox.block` (lines 205 to 208) and `.viz .grid` (line 1059). Answer: leave both. A compound selector needing `.checkbox` and a descendant selector needing `.viz` never match a primitive's root. The guide's remedy (`styling.md:62`: rename in the vendored file) waits for DEV-0106, which moves that file's rules into the controls. `.list-state` and `.grid-t` are different classes.
6. **`as` has no alias.** Answer: `Flex` drops `as` and takes `tag`, and the two callers change. The analysis asked whether to keep `as` as an override; the ticket decided the rename.
7. **`Block`'s `tag` is a plain `String`.** Answer: as the guide has it, because `Block` renders `div`, `section`, `article`, `nav`, `main` and more. `List`'s `tag` is `'ul' | 'ol'`.
8. **Test mounting.** `@vue/test-utils` is not installed, so the tests mount with `createApp` and `h` under happy-dom, as `web/tests/PageHeader.test.js` does. Alternative: add the dependency, which this ticket has no other use for.
9. **No composables.** The primitives hold no logic, so there are no `use*` files and no composable tests.
10. **No `data-component` is added.** `data-component="Sidebar"` appears in the guide's examples for finding a component in a test, and `Sidebar.vue` has no test, so it is left to the migration ticket.

## Code grounding

- Create: `web/src/props/makeLayoutProps.js`; `web/src/components/containers/{Block,Flex,Grid,List,ListItem,PlainTable,TableHead,TableBody,TableFoot,TableRow,TableCell}.vue`; `web/tests/{makeLayoutProps,Block,Flex,Grid,List,PlainTable}.test.js`.
- Move: `web/src/components/shells/Flex.vue` to `web/src/components/containers/Flex.vue` with `git mv`, then rewrite it.
- Modify: `web/src/components/sidebar/Sidebar.vue` (import at line 11, the `Flex` elements at lines 38 and 58, the scoped block at line 79 onward) and `web/eslint-suppressions.json` (pruned).
- Read only: `docs/wiki/coding/vue/components.md` (lines 545 to 562, 638 to 880, 1375 to 1400, 1477 to 1624), `docs/wiki/coding/vue/structure.md` (lines 196 to 205, 325 to 411), `docs/wiki/coding/vue/styling.md` (lines 57 to 62), `docs/wiki/coding/vue/jsdoc.md` (props on their keys); `web/eslint/rules/{class-name-prefix,no-shared-class,import-direction,props-shape,folder-structure}.js`.
- Mirror: `web/tests/PageHeader.test.js` for mounting and teardown, `web/src/components/shells/SprintProgress.vue:9` for a `PropType` cast above a one-sentence prop comment.
- Rules that apply to the new files: `local/folder-structure` (`components/<folder>/<Name>.vue`, `props/make<Name>Props.js`), `local/class-name-prefix` (every class starts with the file's kebab name: `flex`, `flex-row`, `list-item-title`, `plain-table-caption`, `table-cell`), `local/no-shared-class` (the longest matching component owns a class, so `list-item` belongs to `ListItem` and not `List`), `local/import-direction` (`containers/` imports only from `controls/`, `icons/`, `animations/`, `illustrations/`, `renderless/`, `containers/`; the new files import none), `local/props-shape` (one `make<Name>Props` export, no `vue` import, `@template` on the factory), `vue/no-restricted-html-elements` in `containers/` (form elements and `fieldset` only, so `table`, `ul` and `li` are allowed), and `jsdoc/require-jsdoc` (a comment on each `defineProps` key). `local/no-unstyled-class` does not run in `containers/`.
- Baselines (recorded in Task 1 Step 1): `npx vitest run` passes 70 files and 656 tests, `npm run lint:types` reports 0 errors, and `src/components/shells/Flex.vue` has 2 `local/class-name-prefix` reports with suppressions ignored.

## Global Constraints

- Run everything from `/storage/development/lioneil/diskette/web` unless a step says otherwise. `docs/wiki/coding/` is an installed copy of `codrasil/coding`: read it, never edit it.
- Each component and the factory is the guide's text, with the guide page and line named in its step. Prettier formats it, and nothing else about it changes: prop names, defaults, class names, element and `:where()` rules stay as the guide has them.
- Test first: write the test file, run it and watch it fail because the module is missing, then add the component and watch it pass.
- Tests mount with `createApp` and `h` and a first line `// @vitest-environment happy-dom`, unmount in `afterEach`, and name their element through a class or tag the component renders. A test never asserts computed style: happy-dom does not apply scoped CSS, and the browser pass covers the look.
- Never run `npm run format` or `eslint --fix` on the tree: `eslint --fix` rewrites suppressed reports. Format touched files with `npx prettier --write <files>`.
- After each task: `npx eslint <the task's files>` exits 0, `npx prettier --check <the task's files>` exits 0, and `npm run lint:types` still prints 0 errors. A type error in a new file is fixed at its cause, never with `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck` or `any`.
- `web/eslint.config.js`, `web/cspell.json` and `docs/wiki/coding/` do not change. A cspell hit on a table word (`tfoot`, `thead`) in a new file is the one exception to cspell.json: add the word to its `words` list, in its own commit `build(web): allow the table element names in the spelling check`.
- Source comments describe the code and never name a ticket, a phase, a task, a plan or a spec. No em or en dash anywhere.
- Commit messages are Conventional Commits subjects only, with no body and no trailer of any kind (no `Co-Authored-By`, no `Generated with`, no session URL). Commits describe the code and never name a ticket code, a phase or a task. Attribution is off and binds every subagent that runs a step.

## Phase 1: The layout factory, Block, Flex and Grid

### Task 1: The shared layout props factory

**Files:** create `web/src/props/makeLayoutProps.js`, `web/tests/makeLayoutProps.test.js`.

- [x] **Step 1:** Record the baselines in the progress note: `npx vitest run 2>&1 | grep -E 'Test Files|Tests '` (expect 70 files, 656 tests), `npm run lint:types 2>&1 | grep -c 'error TS'` (expect 0), and, with an empty `{}` file at `/tmp/empty-suppressions.json`, `npx eslint src/components/shells/Flex.vue --suppressions-location /tmp/empty-suppressions.json` (expect 2 `local/class-name-prefix` errors, `dk-flex`).
- [x] **Step 2:** Write `tests/makeLayoutProps.test.js` (plain vitest, no DOM) with four tests, then run it and expect the import to fail:
  - `declares tag and gap`: `makeLayoutProps()` has the keys `tag` and `gap`, with `tag.default === 'div'`, `tag.type === String`, `gap.default === 'none'` and `gap.type === String`.
  - `adds the caller's own props after the shared ones`: `Object.keys(makeLayoutProps({ columns: { type: Number, default: 1 } }))` equals `['tag', 'gap', 'columns']`.
  - `lets an own prop replace a shared one`: `makeLayoutProps({ tag: { type: String, default: 'nav' } }).tag.default` is `'nav'`.
  - `returns only the shared props without an argument`: `Object.keys(makeLayoutProps())` equals `['tag', 'gap']`.
- [x] **Step 3:** Create `src/props/makeLayoutProps.js` as `docs/wiki/coding/vue/structure.md:391` to `:411` writes it. The decision in it is the `@template` block, without which `vue-tsc` drops the own props from the component's type, and the cast on `gap`:

```js
/**
 * The props every layout primitive declares, followed by the component's own.
 *
 * @template {Record<string, unknown>} [T={}]
 * @param {T} [own] - The component's own props, merged after the shared ones.
 * @returns {typeof layoutProps & T} The options object for `defineProps`.
 */
export const makeLayoutProps = (own) => ({ ...layoutProps, .../** @type {T} */ (own) });
```

  `layoutProps` above it is the guide's object: `tag` (`String`, default `'div'`, comment "The element to render, such as `section`, `nav` or `ul`.") and `gap` (`type: /** @type {import('vue').PropType<'none' | 'x-small' | 'small' | 'default' | 'large' | 'x-large'>} */ (String)`, default `'none'`, comment "The space between children, on the size scale."). The file imports nothing from `vue`.
- [x] **Step 4:** `npx vitest run tests/makeLayoutProps.test.js` passes 4 tests. `npx eslint src/props tests/makeLayoutProps.test.js` exits 0 (`local/props-shape` and `local/folder-structure` run on the new file), `npx prettier --write` the two files, and `npm run lint:types` prints 0 errors.
- [x] **Step 5:** Commit: `feat(web): add the shared layout props factory`.

### Task 2: Block, and Flex moved with its callers

**Files:** create `web/src/components/containers/Block.vue`, `web/tests/Block.test.js`, `web/tests/Flex.test.js`; move `web/src/components/shells/Flex.vue` to `web/src/components/containers/Flex.vue`; modify `web/src/components/sidebar/Sidebar.vue`, `web/eslint-suppressions.json`.

- [x] **Step 1:** Write `tests/Block.test.js` with three tests (a `mount(props, slots)` helper renders `Block` through `createApp` and `h` into a detached `div` and returns the root element), and run it expecting the import to fail:
  - `renders a div with the block class`: root `tagName` is `DIV` and `className` is `block`.
  - `renders the element named by tag`: with `{ tag: 'article' }` the root is `ARTICLE`.
  - `passes the slot, class and attributes through`: with `{ class: 'kanban-card', 'data-component': 'KanbanCard' }` and a `span` in the default slot, the root has classes `block` and `kanban-card`, `dataset.component` is `KanbanCard`, and its first child is the `span`.
- [x] **Step 2:** Write `tests/Flex.test.js` with six tests, and expect the import of `@/components/containers/Flex.vue` to fail:
  - `defaults to a row of stretched, start-justified children with no gap`: root `div` with `className` `flex flex-row flex-align-stretch flex-justify-start flex-gap-none`.
  - `renders the element named by tag and keeps its aria attributes`: `{ tag: 'nav', 'aria-label': 'Views' }` gives a `NAV` with `aria-label` `Views`.
  - `names the direction`: `{ direction: 'column' }` adds `flex-column` and has no `flex-row`.
  - `names align, justify and gap`: `{ align: 'center', justify: 'space-between', gap: 'small' }` adds `flex-align-center`, `flex-justify-space-between` and `flex-gap-small`.
  - `wraps only when asked`: the default root has no `flex-wrap`, and `{ wrap: true }` adds it.
  - `merges the consumer's class and renders the slot`: `{ class: 'kanban-toolbar' }` with two `span` children keeps `flex` and `kanban-toolbar` on the root and the root has 2 children.
- [x] **Step 3:** Create `src/components/containers/Block.vue` as `components.md:638` to `:650` writes it: `defineProps` with one key, `tag: { type: String, default: 'div' }` under the comment "The element to render, such as `section`, `nav` or `ul`.", and a template `<component :is="props.tag" class="block"><slot /></component>`. It has no style block.
- [x] **Step 4:** `git mv src/components/shells/Flex.vue src/components/containers/Flex.vue`, then replace the file with `components.md:652` to `:779`. The decisions in it: the script calls `defineProps(makeLayoutProps({ direction, align, justify, wrap }))` with `import { makeLayoutProps } from '@/props/makeLayoutProps.js'`, where `direction` is `PropType<'row' | 'column'>` defaulting to `'row'`, `align` is `PropType<'start' | 'center' | 'end' | 'baseline' | 'stretch'>` defaulting to `'stretch'`, `justify` is `PropType<'start' | 'center' | 'end' | 'space-between' | 'space-around' | 'space-evenly'>` defaulting to `'start'`, and `wrap` is a `Boolean` defaulting to `false`, each under the guide's one-sentence comment. The template binds `:class="['flex', `flex-${props.direction}`, `flex-align-${props.align}`, `flex-justify-${props.justify}`, `flex-gap-${props.gap}`, { 'flex-wrap': props.wrap }]"`. The scoped style is the guide's rules, each inside `:where()`: `.flex` (`display: flex`), `.flex-row` and `.flex-column`, the five `flex-align-*` (`flex-start`, `center`, `flex-end`, `baseline`, `stretch` on `align-items`), the six `flex-justify-*` (`flex-start`, `center`, `flex-end`, `space-between`, `space-around`, `space-evenly`), `.flex-wrap`, and the six `flex-gap-*` (`0`, `var(--space-1)`, `var(--space-2)`, `var(--space-3)`, `var(--space-4)`, `var(--space-5)` for `none`, `x-small`, `small`, `default`, `large`, `x-large`). The old `as` prop, inline `style` and `dk-flex` class do not survive.
- [x] **Step 5:** `npx vitest run tests/Block.test.js tests/Flex.test.js` passes 9 tests.
- [x] **Step 6:** In `src/components/sidebar/Sidebar.vue`: the import at line 11 becomes `import Flex from '@/components/containers/Flex.vue';` and moves between the `@/components/controls/SectionLabel.vue` import and the `@/components/illustrations/IllustrationBoard.vue` import so the imports stay in path order. The two elements become `<Flex tag="nav" direction="column" gap="x-small" aria-label="Views">` and `<Flex tag="nav" direction="column" gap="x-small" aria-label="Columns">`: `as` becomes `tag`, `gap="2px"` becomes `gap="x-small"` (4px, chosen by the user), and everything inside them is untouched. The style block does not change.
- [x] **Step 7:** Run `npx eslint --prune-suppressions` and then `git diff -- eslint-suppressions.json`: expect only removed lines, all inside the `src/components/shells/Flex.vue` entry (2 `class-name-prefix`). Any other removed or added line is a bug in the step.
- [x] **Step 8:** `grep -rnE "shells/Flex|dk-flex|<Flex as=" src tests` prints nothing. `npx eslint src/components/containers src/components/sidebar src/props` exits 0, and `npx eslint src/components/containers src/props --suppressions-location /tmp/empty-suppressions.json` exits 0 (the new files carry no report even without suppressions). `npx prettier --write` the touched files, and `npm run lint:types` prints 0 errors.
- [x] **Step 9:** Commit: `feat(web): add the Block container and move Flex into containers`.

### Task 3: Grid

**Files:** create `web/src/components/containers/Grid.vue`, `web/tests/Grid.test.js`.

- [x] **Step 1:** Write `tests/Grid.test.js` with four tests and expect the import to fail:
  - `defaults to one column and no gap`: root `div` with `className` `grid grid-columns-1 grid-gap-none`.
  - `names the columns and the gap`: `{ columns: 3, gap: 'large' }` gives `grid grid-columns-3 grid-gap-large`.
  - `renders the element named by tag`: `{ tag: 'section' }` gives a `SECTION`.
  - `merges the consumer's class and renders the slot`: `{ class: 'board' }` with two `span` children keeps `grid` and `board` and has 2 children.
- [x] **Step 2:** Create `src/components/containers/Grid.vue` as `components.md:782` to `:879` writes it: `defineProps(makeLayoutProps({ columns }))` where `columns` is `type: /** @type {import('vue').PropType<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12>} */ (Number)`, default `1`, comment "The number of equal columns, from 1 to 12.". The template is `<component :is="props.tag" :class="['grid', `grid-columns-${props.columns}`, `grid-gap-${props.gap}`]"><slot /></component>`. The scoped style, all inside `:where()`: `.grid` (`display: grid`), `.grid-columns-1` to `.grid-columns-12` (`grid-template-columns: repeat(N, minmax(0, 1fr))`), and the six `grid-gap-*` rules with the same `gap` values as `Flex`.
- [x] **Step 3:** `npx vitest run tests/Grid.test.js` passes 4 tests. `npx eslint src/components/containers` and `npx prettier --check` on the files exit 0, and `npm run lint:types` prints 0 errors.
- [x] **Step 4:** Commit: `feat(web): add the Grid container`.

### Testing

- [x] **Unit** · `npx vitest run` in `web/`: 74 files and 673 tests pass (70 files and 656 tests, plus 4 files and 17 tests: 4, 3, 6 and 4).
- [x] **Feature** · `npm run lint:js` and `npm run lint:types` exit 0 with 0 type errors, and `npx eslint src/components/containers src/props --suppressions-location /tmp/empty-suppressions.json` exits 0.
- [x] **Verification** · Spec VP-1, and VP-3's `grep` (AC 4). Verified 2026-11-04: the four test files pass and the `grep` prints nothing.

##### Manual *(covers VP-1, VP-3)*

1. In `/storage/development/lioneil/diskette/web`: `npx vitest run tests/makeLayoutProps.test.js tests/Block.test.js tests/Flex.test.js tests/Grid.test.js`. Expect 4 files and 17 tests passing.
2. `ls src/components/shells | grep -c Flex`. Expect `0`. `ls src/components/containers`. Expect `Block.vue Flex.vue Grid.vue`.
3. `git diff f479bb3 -- src/components/sidebar/Sidebar.vue`. Expect the import line and the two `Flex` lines, and no other change.

## Phase 2: Lists and tables

### Task 4: List and ListItem

**Files:** create `web/src/components/containers/List.vue`, `web/src/components/containers/ListItem.vue`, `web/tests/List.test.js`.

- [x] **Step 1:** Write `tests/List.test.js` with five tests and expect the imports to fail:
  - `renders a ul with the list class`: root `UL`, `className` `list`.
  - `renders an ol when tag is ol`: `{ tag: 'ol' }` gives an `OL`.
  - `renders a list item with a title and a subtitle`: a `List` holding `ListItem` with `{ title: 'Board', subtitle: 'Kanban' }` gives an `LI.list-item` whose `.list-item-title` text is `Board` and whose `.list-item-subtitle` text is `Kanban`.
  - `draws no title or subtitle element when they are empty`: `ListItem` with no props has no `.list-item-title` and no `.list-item-subtitle`.
  - `renders the slot after the title`: `ListItem` with `{ title: 'Board' }` and a `b` in its slot has the `b` as its last child, after `.list-item-title`.
- [x] **Step 2:** Create `List.vue` as `components.md:1593` to `:1605` writes it: `tag` is `type: /** @type {import('vue').PropType<'ul' | 'ol'>} */ (String)`, default `'ul'`, comment "The element to render.", and the template is `<component :is="props.tag" class="list"><slot /></component>`. Create `ListItem.vue` as `:1607` to `:1623` writes it: props `title` and `subtitle`, both `String` defaulting to `''`, with the comments "The first line of the item." and "The second line of the item.", and a template `<li class="list-item">` holding `<span v-if="props.title" class="list-item-title">{{ props.title }}</span>`, the same for `subtitle` with `list-item-subtitle`, then `<slot />`. Neither file has a style block (open point 4).
- [x] **Step 3:** `npx vitest run tests/List.test.js` passes 5 tests. `npx eslint src/components/containers` exits 0: `list-item`, `list-item-title` and `list-item-subtitle` are owned by `ListItem` (the longest matching name), so `no-shared-class` stays quiet in `List.vue`, and `npx prettier --check` and `npm run lint:types` pass.
- [x] **Step 4:** Commit: `feat(web): add the List and ListItem containers`.

### Task 5: The table family

**Files:** create `web/src/components/containers/{PlainTable,TableHead,TableBody,TableFoot,TableRow,TableCell}.vue`, `web/tests/PlainTable.test.js`.

- [x] **Step 1:** Write `tests/PlainTable.test.js` (the family's one file) with twelve tests and expect the imports to fail:
  - `renders a table with the plain-table class and its slot`: root `TABLE`, `className` `plain-table`, with a `TableBody` in the slot.
  - `draws the caption when given`: `{ caption: 'Sprints' }` gives a first child `CAPTION.plain-table-caption` with text `Sprints`.
  - `draws no caption by default`: no `caption` element.
  - `renders each part as its table element` (`it.each`, 3 cases): `TableHead` as `THEAD.table-head`, `TableBody` as `TBODY.table-body`, `TableFoot` as `TFOOT.table-foot`.
  - `renders a row as a tr`: `TableRow` gives `TR.table-row`.
  - `renders a cell as a td by default`: `TableCell` gives `TD.table-cell` with no `scope` attribute.
  - `renders a header cell as a th`: `{ header: true }` gives `TH.table-cell`.
  - `puts scope on a header cell`: `{ header: true, scope: 'col' }` gives `getAttribute('scope') === 'col'`.
  - `leaves scope off a data cell`: `{ scope: 'col' }` on a `TableCell` without `header` has no `scope` attribute.
  - `nests head, body and foot in a table`: a `PlainTable` holding `TableHead > TableRow > TableCell(header)`, `TableBody > TableRow > TableCell` and `TableFoot > TableRow > TableCell` renders `table > thead > tr > th`, `table > tbody > tr > td` and `table > tfoot > tr > td`.
- [x] **Step 2:** Create the six files as `components.md:1477` to `:1553` writes them. `PlainTable.vue`: prop `caption` (`String`, default `''`, comment "The caption of the table."), template `<table class="plain-table">` with `<caption v-if="props.caption" class="plain-table-caption">` holding the caption text, then `<slot />`. `TableHead.vue`, `TableBody.vue` and `TableFoot.vue`: no script, a template of `<thead class="table-head">`, `<tbody class="table-body">` and `<tfoot class="table-foot">` each holding `<slot />`. `TableRow.vue`: no script, `<tr class="table-row"><slot /></tr>`. `TableCell.vue`: props `header` (`Boolean`, default `false`, comment "Whether the cell is a header, drawn as a `th`.") and `scope` (`type: /** @type {import('vue').PropType<'col' | 'row' | ''>} */ (String)`, default `''`, comment "What a header cell names, for assistive technology."), and the root `<component :is="props.header ? 'th' : 'td'" class="table-cell" :scope="props.header && props.scope ? props.scope : undefined"><slot /></component>`. None has a style block. `DataTable` is not created (open point 3).
- [x] **Step 3:** `npx vitest run tests/PlainTable.test.js` passes 12 tests. `npx eslint src/components/containers` exits 0 (`plain-table-caption` belongs to `PlainTable`, and `table-head`, `table-body`, `table-foot`, `table-row` and `table-cell` each match one file), `npx prettier --check` exits 0, and `npm run lint:types` prints 0 errors. `npm run lint:spelling` exits 0, or the cspell exception of Global Constraints applies.
- [x] **Step 4:** Commit: `feat(web): add the plain table containers`.

### Testing

- [x] **Unit** · `npx vitest run` in `web/`: 76 files and 690 tests pass (70 files and 656 tests, plus 6 files and 34 tests: 4, 3, 6, 4, 5 and 12).
- [x] **Feature** · `npm run lint:js`, `npm run lint:css`, `npm run lint:spelling` and `npm run lint:types` exit 0, and `ls src/components/containers | wc -l` prints 11.
- [x] **Verification** · Spec VP-2. Verified 2026-11-04: `tests/List.test.js` and `tests/PlainTable.test.js` pass, and `containers/` holds the eleven files.

##### Manual *(covers VP-2)*

1. In `/storage/development/lioneil/diskette/web`: `npx vitest run tests/List.test.js tests/PlainTable.test.js`. Expect 2 files and 17 tests passing.
2. `ls src/components/containers`. Expect the eleven files of the spec.
3. `grep -c "<style" src/components/containers/*.vue`. Expect `1` for `Flex.vue` and `Grid.vue` and `0` for the other nine.

## Phase 3: Prove the lint and the board

### Task 6: Lint, suppressions, suite, build and browser pass

**Files:** none expected. A step that changes a file gets its own commit, `build(web): drop the suppressions the containers cleared` for `web/eslint-suppressions.json`.

- [x] **Step 1:** `npx eslint --prune-suppressions` then `git diff f479bb3 -- eslint-suppressions.json | grep -E '^[-+][^-+]'`. Expect lines starting `-` only, all inside `src/components/shells/Flex.vue`'s entry, and `grep -c '^+'` on the same diff prints 0. A nonzero count is a new report: fix it at its cause.
- [x] **Step 2:** `npm run lint`, `npm run lint:rules`, `npx vitest run` (76 files, 690 tests) and `npm run build` exit 0.
- [x] **Step 3:** `git diff f479bb3 --stat -- ../docs/wiki/coding` prints nothing.
- [x] **Step 4:** From the repository root: `go build -o /tmp/diskette ./cmd/diskette`, then `/tmp/diskette serve` in the foreground (it listens on `127.0.0.1:7700`; `--port 0` takes a free port). In the browser at 1440 px and at 390 px, with the console open, run:

```js
[...document.querySelectorAll('#side nav')].map((n) => {
  const s = getComputedStyle(n);
  return [n.getAttribute('aria-label'), n.className, s.display, s.flexDirection, s.gap].join(' | ');
});
```

  Expect two entries, `Views | flex flex-column flex-align-stretch flex-justify-start flex-gap-x-small ... | flex | column | 4px` and the same with `Columns`. Before this change `align-items` and `justify-content` computed to `normal` and now compute to `stretch` and `flex-start`, which lay out identically in a column of links.
- [x] **Step 5:** Stop the server with Ctrl+C, then `rm /tmp/diskette /tmp/empty-suppressions.json` and `git status --short`: only the intended files are changed.

### Testing

- [x] **Unit** · `npx vitest run` in `web/`: 76 files and 690 tests pass. After the review's test additions: 76 files, 698 tests.
- [x] **Feature** · `npm run lint`, `npm run lint:rules` and `npm run build` exit 0, and `npm run lint:types` reports 0 errors.
- [x] **Verification** · Spec VP-3 and VP-4. Verified 2026-11-04: `npm run lint`, `lint:rules` and the build exit 0; eslint on `containers` and `props` with an empty suppressions file exits 0; the suppressions file only lost lines; `docs/wiki/coding` is unchanged; a headless pass at 1440 px and 390 px read both sidebar navs as `flex`, `column`, `4px` with 4px between rows, the sidebar sheet opened and closed on a phone with no sideways scroll, and the run had 0 console and 0 page errors.

##### Manual *(covers VP-3, VP-4)*

1. In `/storage/development/lioneil/diskette/web`: `npm run lint; echo $?`. Expect `0`.
2. `npm run lint:rules && npx vitest run && npm run build`. Expect exit 0 and 76 test files passing.
3. `echo '{}' > /tmp/empty-suppressions.json && npx eslint src/components/containers src/props --suppressions-location /tmp/empty-suppressions.json; echo $?`. Expect `0`.
4. `git diff f479bb3 -- eslint-suppressions.json | grep -E '^[-+][^-+]' | grep -c '^+'`. Expect `0`.
5. `grep -rnE "shells/Flex|dk-flex|<Flex as=" src tests`. Expect no output.
6. From the repository root: `go build -o /tmp/diskette ./cmd/diskette`, `(cd web && npm run build)`, then `/tmp/diskette serve` in the foreground and open the URL it prints.
7. Load the board. Expect the sidebar with Views (Board, Planning) and Columns (one row per lane with its count), the rows 4px apart, no horizontal scroll, and no console or page error.
8. Narrow the window to 390 px. Expect the sidebar sheet to open and close as before and its rows to keep their spacing.
9. Run the console snippet of Task 6 Step 4. Expect the two entries it names.
10. Open a ticket drawer and the Planning page. Expect no console or page error.
11. Cleanup: stop the server with Ctrl+C, `rm /tmp/diskette /tmp/empty-suppressions.json`, and `git status --short` shows only the intended changes.

## User Testing Guide

N/A: no visible UI ships. The only rendered change is the two sidebar navs, whose rows are 4px apart where they were 2px; Manual steps 6 to 10 of Phase 3 are the browser pass that shows it.

## Confidence notes

- The components are the guide's examples, copied, so the shape risk is low. The checks I ran while planning: the scoped compiler puts the attribute inside `:where()` (`:where(.flex[data-v-abc])`), which gives the zero specificity `styling.md:62` relies on, and `Flex.vue` has exactly the 2 `class-name-prefix` reports the suppressions file records.
- Untested while planning: `vue-tsc` on the guide's `Flex` and `Grid` (the `makeLayoutProps` `@template` is what keeps their own props in the type; Task 2 Step 8 and Task 3 Step 3 run the check), `local/no-shared-class` on `ListItem.vue`'s three classes (the rule's longest-name match should give them to `ListItem`), and cspell on `tfoot`.
- The test count, 76 files and 690 tests, is the sum of the tests this plan lists (4, 3, 6, 4, 5, 12 for the six files). If a test is merged or split while writing it, the count in the Testing blocks changes with it.
- The biggest judgment call is open point 1, `makeLayoutProps` here. The cost of being wrong is small: DEV-0103 either finds the file already written or moves it. Open point 4, the unstyled `List`, is the one most likely to need a follow-up when the first consumer migrates.
- `Sidebar.vue` has no test, and happy-dom does not apply scoped CSS, so the 4px gap is proved only by the browser console read in Task 6.
