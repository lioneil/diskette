# Add the layout primitives in containers

Ticket: DEV-0101, part of the epic DEV-0094 (row 7 of the analysis's ticket table). The guide pages are `docs/wiki/coding/vue/components.md` ("Higher tiers compose layout primitives" at line 545, the `Block`, `Flex` and `Grid` examples at lines 638 to 880, "A text part is a prop, a markup part is a family component" at line 1375 with the table and list examples at lines 1477 to 1624), `docs/wiki/coding/vue/structure.md` ("`props/` holds shared prop declarations" at line 325, "Imports go down the tiers" at line 196) and `docs/wiki/coding/vue/styling.md` ("Layout CSS is in the primitives" at line 57). The work starts from `main` at `f479bb3`, on `feature/DEV-0101-layout-containers` in the main checkout.

## Summary

`web/src/components/containers/` is created with `Block`, `Flex` (moved from `shells/`), `Grid`, `List`, `ListItem`, `PlainTable`, `TableHead`, `TableBody`, `TableFoot`, `TableRow` and `TableCell`, each written as the guide's example shows it, and `web/src/props/makeLayoutProps.js` is created because `Flex` and `Grid` both declare `tag` and `gap` through it. `Flex`'s `as` prop becomes `tag`, its `gap` becomes the guide's size scale (`none`, `x-small`, `small`, `default`, `large`, `x-large`, drawn from the `--space-1` to `--space-5` tokens), and its two callers, both in `web/src/components/sidebar/Sidebar.vue`, change with it. The two sidebar navs take `gap="x-small"`, the smallest step of the scale, so their rows move from 2px to 4px apart; the board otherwise looks and behaves as before. The two `local/class-name-prefix` reports of `shells/Flex.vue` leave `web/eslint-suppressions.json`, and every new file is free of reports with suppressions ignored.

No other component changes. Replacing the raw `div`, `ul` and `table` markup of the other components with these primitives is the work of DEV-0106 to DEV-0110, so `List`, `ListItem` and the table family have no caller after this ticket. No composable holds logic here: the primitives only choose an element and class names from their props.

## Facts

- `web/src/components/shells/Flex.vue` today declares `as` (default `'div'`), `direction` (default `'row'`) and `gap` (a CSS length, default `undefined`), renders `<component :is="as" class="dk-flex" :style="{ flexDirection: direction, gap }">`, and styles `.dk-flex { display: flex; }` in a scoped block. Its callers are `Sidebar.vue:38` and `:58`, each `<Flex as="nav" direction="column" gap="2px" aria-label="...">`. No test, stylesheet or other component names `Flex` or `dk-flex`.
- `web/src/props/` does not exist. `web/eslint.config.js` already applies `local/props-shape` to `src/props/**/*.js`, `local/folder-structure` allows `props/make[A-Z]*Props.js`, and `local/import-direction` lets `containers/` import components from `controls/`, `icons/`, `animations/`, `illustrations/`, `renderless/` and `containers/` only. The rule `vue/no-restricted-html-elements` and `local/no-unstyled-class` skip `containers/`, which may render any layout element and only the form elements are reported there.
- The size tokens `--space-1` (4px), `--space-2` (8px), `--space-3` (12px), `--space-4` (16px) and `--space-5` (20px) exist in `web/src/styles/imago-tokens.css:77` to `:82`.
- `web/src/styles/imago-components.css` (vendored, ignored by stylelint and cspell) holds selectors on the guide's root class names: `.checkbox.block` (lines 205 to 208, a compound that needs `checkbox` on the same element) and `.viz .grid` (line 1059, a descendant of `.viz`, setting SVG stroke properties). `.list-state` (line 1002) and `.grid-t` (line 1377) start with a primitive's name but are different classes. No `.vue` file or `app.css` rule writes a class equal to or starting with `block`, `flex`, `grid`, `list`, `table-` or `plain-table`, so `local/no-shared-class` and `local/no-global-component-class` have nothing to report on the new names.
- Vue's scoped compiler puts the scope attribute inside `:where()` (`:where(.flex[data-v-abc])`), checked with `compileStyle` from `@vue/compiler-sfc`, so the primitives' rules have zero specificity and a consumer's root class always wins, as `styling.md:62` says.
- `npx vitest run` in `web/` passes 70 files and 656 tests. `@vue/test-utils` is not installed: the component tests mount with `createApp` and `h` under `// @vitest-environment happy-dom`, as `web/tests/PageHeader.test.js` does.
- With suppressions ignored, `web/src/components/shells/Flex.vue` has 2 reports, both `local/class-name-prefix` on `dk-flex` (lines 16 and 22), and `web/eslint-suppressions.json` holds that entry. The `Sidebar.vue` entries (58 `class-name-prefix`, 1 `no-shared-class`, 3 `no-unstyled-class`, 10 `no-restricted-html-elements`) belong to DEV-0109 and do not change.

## Decisions

- `makeLayoutProps.js` belongs here. The guide's `Flex` and `Grid` call it (`components.md:654` and `:784`), its own condition for a factory is two components that give the props one meaning (`structure.md:330` and `:331`), and `Flex` and `Grid` meet it in this ticket. Declaring `tag` and `gap` twice and extracting them in DEV-0103 would edit `Flex` and `Grid` a second time. DEV-0103 keeps `makeControlProps.js` and the `Button`, `Modal` and `TextField` renames; its `Flex` rename and its `makeLayoutProps.js` line are done here, which the ticket's author should trim from that ticket.
- The factory and the components copy the guide's text: the file `structure.md:391` to `:411` for `makeLayoutProps.js` (with its `@template`), `components.md:638` to `:650` for `Block`, `:652` to `:779` for `Flex`, `:782` to `:880` for `Grid`, `:1477` to `:1553` for the table family and `:1593` to `:1624` for `List` and `ListItem`. Prettier formats them, and nothing else changes in them.
- `Flex` and `Grid` write their layout rules in a scoped style inside `:where()`, with the gap classes on the guide's scale. `Block`, `List`, `ListItem` and the table parts write a root class and no style, as the guide shows them.
- `Flex` moves with `git mv`. The rewrite replaces most of the file, so git does not record a rename and `git log --follow` stops at the move; the squash merge keeps one commit anyway. Its callers use `tag="nav"` (`as` is removed with no alias).
- The sidebar navs ask for a 2px gap, which is not on the scale. The user chose on 2026-11-04 to stay on the scale: both `Flex` elements in `Sidebar.vue` take `gap="x-small"` (`--space-1`, 4px), and the sidebar's rows move 2px further apart. The rejected options are a `sidebar-nav` class with a scoped `gap: 2px` rule (off the scale) and an inline `style` (layout CSS in the template).
- `DataTable` is left out. The ticket lists the table family, the guide's atom row names `PlainTable` with its five parts, and `DataTable` is a generic molecule in the next row with no caller in the app.
- `Block`'s `tag` is a plain `String`, as in the guide, because `Block` is the primitive for `div`, `section`, `article`, `nav`, `main` and the rest. `List`'s `tag` is `'ul' | 'ol'`.
- The class collisions with the vendored stylesheet are left alone: `.checkbox.block` never matches an element that is not a `.checkbox`, and `.viz .grid` matches only inside `.viz`, where its stroke properties have no effect on a `display: grid` element. DEV-0106 moves the vendored rules into the controls and renames them then.
- No mockup: the ticket ships no visible UI, and the sidebar is the only rendered consumer.
- A Feature checklist is not needed: the ticket's type is `task`.
- Code that changes at runtime: `Flex`'s props and classes, and the two `Flex` elements in `Sidebar.vue`. The new files have no caller, and the suite plus the new tests are the guard.

## Acceptance Criteria

1. `web/src/props/makeLayoutProps.js` exports `makeLayoutProps`, which returns `tag` (`String`, default `'div'`) and `gap` (the six-value scale, default `'none'`) with the caller's own props spread last, and its test passes.
2. `web/src/components/containers/` holds `Block.vue`, `Flex.vue`, `Grid.vue`, `List.vue`, `ListItem.vue`, `PlainTable.vue`, `TableHead.vue`, `TableBody.vue`, `TableFoot.vue`, `TableRow.vue` and `TableCell.vue`, each with the props, root element, class names and style of the guide's example.
3. `Flex` takes `tag`, `direction`, `align`, `justify`, `wrap` and `gap`, `Grid` takes `tag`, `columns` and `gap`, and a consumer's `class`, `data-*` and `aria-*` attributes reach the root element.
4. `web/src/components/shells/Flex.vue` is gone, `Sidebar.vue` imports `@/components/containers/Flex.vue`, and `grep -rnE "shells/Flex|dk-flex|<Flex as=" web/src web/tests` prints nothing.
5. The two sidebar navs compute `display: flex`, `flex-direction: column` and `gap: 4px`, and the sidebar otherwise looks and behaves as before.
6. With suppressions ignored, `npx eslint src/components/containers src/props` reports nothing, `web/eslint-suppressions.json` lost the `src/components/shells/Flex.vue` entry and gained nothing, and no other entry changed.
7. One test file per component, or per family, covers each component's tag, class names, props and slots.
8. `npm run lint`, `npm run lint:rules`, `npx vitest run` and `npm run build` in `web/` exit 0, and `npm run lint:types` reports 0 errors.
9. `docs/wiki/coding/` is unchanged.

## Out of Scope

- Replacing raw `div`, `span`, `ul`, `li` and `table` markup in any component other than the two `Flex` elements of `Sidebar.vue` (DEV-0106 to DEV-0110).
- `makeControlProps.js` and the renames on `Button`, `Modal` and `TextField` (DEV-0103), and the `Modal` family (DEV-0104).
- `DataTable`, `Card`, `Tabs` and `Modal`, which are container families outside the layout primitives.
- Moving or renaming the vendored `.block`, `.grid` and `.list-state` rules (DEV-0106).
- A default reset for `List` (list style, margin and padding): the guide's `List` has none, and the first consumer that replaces a styled `ul` adds the rules its markup needs.
- A mockup, a Feature checklist and wiki pages: no visible UI ships and the guide already documents these components.

## Verification Plan

### VP-1: The factory and the three layout primitives (covers AC 1, 3)

- **Preconditions:** the branch, with `web/node_modules` installed.
- **Expectations:** `makeLayoutProps` merges the shared and own props, and `Block`, `Flex` and `Grid` render the element and classes their props name.
- **Verified when:** `npx vitest run tests/makeLayoutProps.test.js tests/Block.test.js tests/Flex.test.js tests/Grid.test.js` in `web/` passes, and a read of `Flex.vue` and `Grid.vue` shows the guide's props, classes and `:where()` rules.

### VP-2: The list and table components (covers AC 2, 7)

- **Preconditions:** VP-1 holds.
- **Expectations:** `List` renders `ul` or `ol`, `ListItem` draws its title and subtitle only when given, and the table parts render `table`, `thead`, `tbody`, `tfoot`, `tr`, and `td` or `th` with `scope` on a header cell.
- **Verified when:** `npx vitest run tests/List.test.js tests/PlainTable.test.js` passes, and `ls web/src/components/containers` lists the eleven files.

### VP-3: Flex moved and the sidebar is unchanged (covers AC 4, 5)

- **Preconditions:** `npm run build` in `web/`, then `go build -o /tmp/diskette ./cmd/diskette` from the repository root, then `/tmp/diskette serve` in the foreground.
- **Expectations:** the sidebar's two navs lay out as before: same rows, 4px between them where there was 2px, same collapse behavior on a narrow window, and no console or page error.
- **Verified when:** the `grep` of AC 4 prints nothing, the browser console read of the two navs returns `flex`, `column` and `4px` for each, the sidebar works at 1440 px and at 390 px, and the console shows no error.

### VP-4: Lint, suppressions and the suite (covers AC 6, 8, 9)

- **Preconditions:** VP-1 and VP-2 hold.
- **Expectations:** the new files have no report, the moved file's suppressions are gone and nothing was added, and every check passes.
- **Verified when:** `npx eslint src/components/containers src/props --suppressions-location <an empty {} file>` exits 0, `git diff f479bb3 -- web/eslint-suppressions.json` shows only removed lines naming `src/components/shells/Flex.vue`, `npm run lint`, `npm run lint:rules`, `npx vitest run` (76 files) and `npm run build` exit 0, and `git diff f479bb3 --stat -- docs/wiki/coding` prints nothing.
