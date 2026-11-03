# Coding guide migration: gap analysis for web/

Read-only audit of `web/` against the Coding Style Guide in `docs/wiki/coding/` (Vue guide and JavaScript guide). Paths are relative to `web/` unless they start with `docs/`.

## Summary

- Current state: `npm run lint:js`, `lint:format`, `lint:css`, `lint:spelling` and `lint:rules` (83 specs) all pass today. Everything below is a gap against the guide's stricter config, not a regression.
- To measure the gap, the guide's own `eslint.config.js`, its ten local rules and `jsconfig.json` were run against `web/src` from a scratch folder outside the repo (no repo config was touched). Result: 3171 ESLint reports across 19 rules, plus 56 `vue-tsc` errors in `src/`.
- Rule tally over the 116 rules in both guides: 25 violated, 25 partly followed, 58 complied with, 8 not audited (review-only or process rules that no tool or sample could settle).
- The structural core of the guide is already in place: the `src/` tree, `useX` composables with the `local/*` rules, one `api/` client, `pages/` and `layouts/`, `App.vue` with one `useBootstrap()`, icons as SFCs, scoped styles in 64 components, tokens-only color, and US spelling.
- The biggest gap is class naming and layout primitives: 1892 `local/class-name-prefix` reports in 148 files (401 distinct class names, 259 of them `dk-*` and 142 vendored from `src/styles/imago-components.css`), 289 raw layout elements in 47 files, and 117 classes with no scoped selector in 35 files.
- Missing building blocks: no `components/containers/` (no `Block`, `Grid`, `List`, table family), no `components/renderless/`, no `props/` folder, no `ControlLabel`, `ControlField`, `ControlErrorMessages` or `ControlGroup`, and `Modal` has no header, body and footer parts.
- JSDoc is the second biggest gap: 229 `jsdoc/require-jsdoc` reports (135 in 44 `.vue` files for props and emits, 94 in 78 `.js` files), 65 `tag-lines` and 5 hyphen reports, 29 `check-types` (`Object` should be `object`), and no `@returns` on 73 of 111 composables.
- Function style: 481 `func-style` reports in 114 files (`export function useX()` and `async function` declarations instead of `const` arrows). Converting to `const` also makes definition order matter, so some helpers will need reordering.
- The lint setup lacks `eslint-plugin-jsdoc`, `typescript`, `vue-tsc`, `jsconfig.json`, the `lint:types` script, the JavaScript rule block, four of the ten local rules (`class-name-prefix`, `import-direction`, `no-unstyled-class`, `props-shape`) and the extension-import pattern. Adding all of it at once turns lint red, so the migration enables each rule only after its reports are cleared.
- Two points need a decision before the ticket is filed (see Open questions): the `dk-` app prefix and the 142 vendored Imago classes, and a stored preference for `@typedef Props` that the guide's JSDoc page replaces with comments on each prop key.

## Lint setup gaps

### Configs and scripts

| Item | Guide | `web/` today | Gap |
|---|---|---|---|
| `jsconfig.json` | `checkJs`, `paths` for `@/*`, includes `.vue` | absent | Missing |
| `lint:types` script | `vue-tsc --noEmit -p jsconfig.json`, last step of `lint` | absent, `lint` runs four steps | Missing, 56 errors to clear |
| `typescript`, `vue-tsc` | 6.0.3, 3.3.14 | not installed | Missing |
| `eslint-plugin-jsdoc` | 65.4.2, `flat/recommended` plus the rule block | not installed | Missing |
| `eslint` version | 10.14.0 | 10.13.0 | Differs |
| `vite` version | 8.3.5 | 8.3.4 | Differs |
| `/// <reference types="vite/client" />` in `src/main.js` | required for the CSS import under `vue-tsc` | absent | Missing, 3 TS2882 errors |
| `.prettierrc.json` | adds `"tabWidth": 2` | same without `tabWidth` (2 is the default) | Cosmetic difference |
| `.prettierignore` | `dist`, `node_modules`, `package-lock.json`, `types` | adds the two Imago CSS files and `tests/fixtures`, no `types` | Differs, extras are legitimate |
| `stylelint.config.js` | `color-no-hex`, `color-named`, `ignoreFiles: ['dist/**']` | same plus the two Imago files in `ignoreFiles` | Matches the guide's vendored rule |
| `cspell.json` | five-entry `files`, `types` in `ignorePaths`, 4 words | larger `files` and `ignorePaths`, 38 words, longer `flagWords` | Differs, `types` missing |
| `jsdoc` settings `mode: 'typescript'` | on | absent | Missing |

### `eslint.config.js` blocks

| Guide block | In `web/` | Status |
|---|---|---|
| `extensionImports` pattern (with `@/` and `vue`) in both `no-restricted-imports` blocks | only `parentImports` and `apiImports` | Missing, 0 reports against it today |
| `jsdoc.configs['flat/recommended']` for `src/**/*.{js,vue}` | absent | Missing |
| `jsdoc/*` rule block (`require-jsdoc` with `publicOnly`, `require-param`, `require-returns`, hyphen, `tag-lines`, `check-types`, `check-tag-names`) | absent | Missing |
| `.vue` block for `jsdoc/require-jsdoc` with the three `contexts` selectors | absent | Missing |
| `no-restricted-syntax` for `ClassDeclaration`, `ClassExpression`, `ThisExpression` | absent | Missing, 0 reports against it today |
| JavaScript rule block (`prefer-const`, `no-var`, `func-style`, `prefer-arrow-callback`, `eqeqeq`, `prefer-template`, `no-else-return`, `no-nested-ternary`, `object-shorthand`, `no-throw-literal`, `prefer-promise-reject-errors`, `sort-imports`, `camelcase`, `line-comment-position`, `no-warning-comments`, `no-console`) | absent | Missing. Reports today: `func-style` 481, `no-nested-ternary` 6, `camelcase` 3, `prefer-template` 2. The other twelve have 0 |
| `curly: ['error', 'multi-line']` after `prettier` | absent | Missing, 3 reports |
| `vue/no-restricted-html-elements`, higher tiers (layout, table, list, fieldset, form elements) | one block: `button`, `input`, `select`, `textarea` outside `controls/` | Differs, 289 reports once widened |
| `vue/no-restricted-html-elements`, atomic folders block | absent | Missing |
| `local/class-name-prefix`, `local/import-direction`, `local/no-unstyled-class`, `local/props-shape` | not registered | Missing |
| `local/no-shared-class` with no options | configured with an allow map for `dk-fi` | Differs, rule semantics differ (see below) |
| Node globals for `*.config.js` and `eslint/**` | also `scripts/**` and `stubs/**` | Differs, a superset the guide's config would break (`scripts/compress.mjs:53` reports `no-undef`) |

### Local rules

| Rule | Guide | `web/eslint/rules/` | Status |
|---|---|---|---|
| `class-name-prefix`, `import-direction`, `no-unstyled-class`, `props-shape` and their specs | present | absent | Missing, 8 files |
| `eslint/classes.js` | shared helpers (`kebab`, `elementClasses`, `styleClasses`, TypeScript parser load) | only the `dk-*` helpers (`renderedClasses`, `classesOfFile`) | Differs, 168 diff lines, must be replaced |
| `no-shared-class` | reports a class owned by another component, takes `allow` and `guide` options | reports `dk-*` markup that two files both write, takes an allow map | Differs, 57 diff lines, spec differs by 190 |
| `no-global-component-class` | any class named in `app.css`, ignores attribute selectors | only `dk-*` classes | Differs, 6 lines |
| `folder-structure` | adds the `props/makeXProps.js` pattern and `.ts` | no `props/`, `.js` only | Differs, 9 lines |
| `composable-shape`, `no-littering` | TypeScript-aware | `.js` only | Differs, 10 and 9 lines, no behavior change for a JS project |
| `icon-shape` | present | identical | Matches |
| `plugin.js` | registers ten rules | registers six | Differs |

### What `web/` has that the guide lacks

- `--max-warnings 0` on `lint:js`, a `test` script (Vitest, 70 test files in `tests/`), `happy-dom`, a `build` script that runs `scripts/compress.mjs`, and `@fontsource-variable/eb-garamond`.
- Node globals for `scripts/**` and `stubs/**`, and `embed.go`, `scripts/**/*.mjs` and `stubs/**/*.js` in the cspell `files`.
- A `flagWords` list longer than the guide's, and 38 project words, several of which are abbreviated class names (`kcard`, `kcol`, `fbtn`, `vsep`, `prio`, `dcode`, `nosq`, `barwrap`, `bodywrap`, `bodyedit`, `linkpop`).
- `.githooks/pre-push` and `.github/workflows/ci.yml` run `npm run lint` and `npm run lint:rules`, so a new `lint:types` step is picked up by CI without further wiring.

### Measured reports of the guide's config against `web/src`

| Rule | Reports | Files |
|---|---|---|
| `local/class-name-prefix` | 1892 | 148 |
| `func-style` | 481 | 114 |
| `vue/no-restricted-html-elements` | 289 | 47 |
| `jsdoc/require-jsdoc` | 229 | 122 |
| `local/no-unstyled-class` | 117 | 35 |
| `jsdoc/tag-lines` | 65 | 33 |
| `jsdoc/check-types` | 29 | 18 |
| `local/no-global-component-class` | 17 | 11 |
| `local/no-shared-class` | 16 | 9 |
| `local/import-direction` | 6 | 2 |
| `no-nested-ternary` | 6 | 6 |
| `jsdoc/reject-function-type` | 6 | 3 |
| `jsdoc/require-hyphen-before-param-description` | 5 | 2 |
| `jsdoc/no-defaults` | 4 | 4 |
| `camelcase`, `curly` | 3 each | 3 each |
| `prefer-template` | 2 | 2 |
| `vue-tsc` errors in `src/` | 56 | 28 |

`vue-tsc` breakdown: 27 TS2339 (7 in `src/api/client.js`: `hint`, `code`, `status`, `hash`, `content`, `offline` assigned on `Error`), 13 TS2345, 9 TS2322, 3 TS2882 (`src/main.js`). Running it against `sortablejs` in `node_modules` adds noise that a real `jsconfig.json` should cut (see Open questions).

## Rule-by-rule findings

Legend: complies, partly (most code follows it, or a bounded set of sites differs), violates (widespread or not started), not audited (review-only rule with no tool and no safe sample).

### Vue: Principles

| Rule | Priority | Verdict | Count and examples | Migration change |
|---|---|---|---|---|
| Componentize, always | Strongly Recommended | violates | 289 raw layout elements in 47 files: `components/ticket/TicketMeta.vue:71`, `components/planning/PlanningMainWindow.vue:48`, `layouts/default.vue` | Replace with `Flex`, `Grid`, `Block`, `List` and `ListItem` from `containers/` |
| No littering | Essential | complies | `local/no-littering` passes on all 158 SFCs | None |
| A component owns its state | Essential | partly | State composable is not named after the component in 3 places: `NewTicketModal` uses `useNewTicket`, `AddDocumentModal` uses `useAddDocument`, `ConfirmDialog` uses `useConfirm` | Rename the composables to `use<Component>` |
| SOLID, applied | Strongly Recommended | partly | `RadioGroup` takes an `options` array (`controls/RadioGroup.vue:32`), `DropMenu` imports domain components (`controls/DropMenu.vue:6,7`) | Covered by the slots and import-direction changes |
| Placement is not abstraction | Strongly Recommended | complies | Spot check: `ControlHint` and `RadioOption`'s `hint` follow it | None |
| US spelling | Essential | complies | cspell: 0 issues in 302 files | None |

### Vue: Project structure

| Rule | Priority | Verdict | Count and examples | Migration change |
|---|---|---|---|---|
| Four files at the top of `src/` | Strongly Recommended | complies | `main.js`, `App.vue`, `router.js`, `preferences.js` | None |
| `api/` talks to the server | Strongly Recommended | complies | Six modules, `fetch` only in `api/client.js:19` | None |
| `pages/` mirrors the URL | Essential | complies | `pages/board/[code].vue`, `pages/planning/[code].vue` | None |
| `layouts/` holds the frames | Strongly Recommended | complies | `layouts/default.vue` | None |
| `components/` grouped by kind, then feature | Strongly Recommended | partly | No `containers/` and no `renderless/` folder; `Flex.vue` is in `shells/` | Create `containers/` (and `renderless/` when a generic one exists), move `Flex` |
| A component's tier decides its folder | Recommended | partly | `controls/` holds domain-aware `ConfirmDialog.vue`, `DropMenu.vue`; `Modal` is a container family | Move `Modal` family to `containers/`, make `DropMenu` generic |
| Imports go down the tiers | Strongly Recommended | violates | 6 reports in 2 files: `controls/DropMenu.vue:6,7,9` (`PriorityMark`, `TypeGlyph`, `Scrim`) | Pass domain pieces through slots |
| A shell takes domain pieces through slots | Strongly Recommended | violates | `shells/AppBar.vue:4,8,9` imports three trigger components | Add an `actions` slot, fill it in `layouts/default.vue` |
| `composables/` holds every composable | Essential | complies | 111 `useX.js`, `local/composable-shape` passes | None |
| `props/` holds shared prop declarations | Recommended | violates | Folder absent. Label, hint and error props repeat in `TextField.vue:7-14`, `TextArea.vue:5`, `SearchInput.vue:11`, `RadioOption.vue:15`, `RadioGroup.vue` | Add `makeControlProps.js` and `makeLayoutProps.js`, `local/props-shape` |
| `directives/` holds DOM behaviors | Recommended | complies | `directives/autofocus.js`, registered in `main.js` | None |
| `styles/` holds the global CSS | Strongly Recommended | complies | `styles/app.css` has 161 lines and each global block is commented; Imago files are vendored | None |
| Imports use the `@/` alias | Strongly Recommended | complies | 0 `../` and 0 extensionless imports under the guide's config | Add the extension pattern to the config |
| No `lib/`, `utils/`, `helpers/`, `services/` | Essential | complies | None exist | None |

### Vue: Components

| Rule | Priority | Verdict | Count and examples | Migration change |
|---|---|---|---|---|
| The folder is the namespace | Essential | complies | PascalCase names, `vue/no-reserved-component-names` passes | None |
| Component folders | Strongly Recommended | partly | Same gap as the structure rule: `containers/`, `renderless/` | As above |
| Script setup only | Essential | complies | `vue/component-api-style` passes | None |
| Block order | Recommended | complies | `vue/block-order` passes | None |
| Macros first, in order | Recommended | complies | `vue/define-macros-order` passes | None |
| Props typed with defaults | Essential | complies | Passes | None |
| Prop names follow Vuetify | Recommended | partly | `Flex.vue:15` `as` (Vuetify `tag`), `Button.vue:19,20` `size: 'sm'` and `iconOnly`, `Modal.vue:15,16` `backdropClass` and `dialogClass`, `describedby`, `narrow`, `sheet`; `TextField.vue` `error` (Vuetify `errorMessages`) | Rename props to Vuetify vocabulary, update callers |
| A family shares props through a factory | Recommended | violates | 0 factories, about 6 controls repeat label, hint, error props | Add `props/` factories, call them in `defineProps` |
| Emit only what the component's markup triggers | Strongly Recommended | not audited | 9 components use `defineEmits`, none looked wrong in a spot check | Review while migrating each folder |
| Only controls render native elements | Strongly Recommended | complies | 0 reports for `button`, `input`, `select`, `textarea`, `label` outside `controls/` | None |
| Higher tiers compose layout primitives | Strongly Recommended | violates | 289 element reports in 47 files, 117 `no-unstyled-class` reports in 35 files, 0 `data-component` attributes | Compose primitives, drop classes the primitives already give |
| A control draws its own parts | Strongly Recommended | violates | No `ControlLabel`, `ControlField`, `ControlErrorMessages`, `ControlGroup`; `TextField.vue:26-37` hand-draws label, field and hint with the global `field`, `field-label`, `field-hint`; `RadioGroup.vue` writes `<fieldset>` and `<legend>` directly | Add the four atoms and their composables, rebuild the controls on them |
| Checkbox, radio, switch share one selection base | Recommended | partly | Only `RadioOption` exists, no `ControlSelection` or `useSelection` | Introduce the base when `RadioOption` is rebuilt |
| Compose through slots | Recommended | violates | `controls/RadioGroup.vue:9-32` takes `options` and draws each option | Group holds `RadioOption` children, shares the model through `useRadioGroup` |
| A text part is a prop, a markup part is a family component | Recommended | violates | `Modal` has `head` slot and global `dialog-head`, `dialog-body`, `dialog-foot`; 7 dialog components repeat them | `ModalHeader`, `ModalBody`, `ModalFooter` in `containers/` |
| ARIA attributes pass through | Strongly Recommended | partly | `inheritAttrs: false` in 5 components; `controls/Modal.vue` fixes its aria attributes with props (`label`, `describedby`) and has no `useSplitAttrs` | Split attrs in `Modal` |
| No `v-html` | Essential | complies | 0 uses, `vue/no-v-html` passes | None |
| A component's shape is approved before it is written | Recommended | not audited | Process rule | Follow it for each new component in the tickets |

### Vue: Composables

| Rule | Priority | Verdict | Count and examples | Migration change |
|---|---|---|---|---|
| One composable per file, one named export | Essential | complies | `local/composable-shape` passes | None |
| Name it after what it manages | Strongly Recommended | partly | Action names: `useOpenTicket`, `useAddLink`, `useAddDocument`, `useNewTicket`, `useCopy`, plus `useCardMoves` and `useBacklogMoves` | Rename the ones that name an action |
| Shared state at module scope | Strongly Recommended | complies | `useToast`, `useSettingsModal`, `useTicketRoute` pattern | None |
| Watchers on shared state run once, in a detached scope | Strongly Recommended | partly | 5 files watch at module scope without `effectScope(true)`: `composables/useBoardView.js:126,156,182`, `usePlanningCollapse.js:49,65,67`, `useNewTicket.js:20,26`, `useAddDocument.js:17`, `useDoneWindow.js:35`; only `useSidebar.js:25` uses a scope | Wrap in a module-scope detached scope created on first call |
| Inputs are refs or getters, read with `toValue` | Recommended | complies | 21 files use `toValue` | None |
| Clean up with `onScopeDispose` | Essential | violates | 17 composables use `onBeforeUnmount` (`useDropMenu.js:287`, `useShortcuts.js:105`, `useEscapeClose.js:13`, `useSearchShortcut.js:16`); 5 use `onScopeDispose`; 12 add listeners with no `onScopeDispose` | Replace with `onScopeDispose` |
| A composable that reads shared props takes props | Recommended | violates | No `useControlHint`, `useErrorMessages`, `useDescribedBy`, `useSelection` | Add with the control atoms |
| A composable never receives `emit` | Strongly Recommended | complies | 0 composables take `emit` | None |
| Pure logic is a private function in the composable's file | Strongly Recommended | complies | No `lib/` | None |
| Composables call `api/`; components never do | Essential | complies | `no-restricted-imports` passes | None |
| When to add Pinia | Use with Caution | complies | Not installed | None |

### Vue: JSDoc

| Rule | Priority | Verdict | Count and examples | Migration change |
|---|---|---|---|---|
| Document each prop on its key | Strongly Recommended | violates | 135 `require-jsdoc` reports in 44 `.vue` files (`components/board/FilterPopover.vue:9,10`, `KanbanCard.vue:13`, `KanbanColumn.vue:16`); 17 components use the older `@typedef Props` block (`controls/Button.vue:5`, `controls/RadioGroup.vue:9`, `shells/Flex.vue:5`) | Move each prop's sentence onto its key, drop the typedef |
| Type the emits with call signatures | Strongly Recommended | violates | 9 `defineEmits([...])` arrays, none typed | Add a `@type` with one call signature per event |
| Leave a ref alone when its value shows the type | Recommended | complies | Spot check | None |
| Annotate `ref(null)` and `ref([])` | Recommended | violates | 26 declarations, 3 preceded by `@type`; for example `composables/useNewTicket.js:18` | Add `@type` with the real type |
| A composable's block names and describes each member it returns | Strongly Recommended | violates | 73 of 111 composables have no `@returns` (`useToggle.js` has a `//` comment); 94 `require-jsdoc` reports in 78 `.js` files | Write the complete block |
| A composable calls the API function | Recommended | partly | `api/*.js` has 0 `@returns`; `Promise<T>` and typedefs are missing, 7 `vue-tsc` errors in `api/client.js` | Add typedefs and `Promise<T>` returns |

### Vue: Directives, routing, API

| Rule | Priority | Verdict | Count and examples | Migration change |
|---|---|---|---|---|
| A directive is DOM behavior with no state | Recommended | complies | `directives/autofocus.js` | None |
| A renderless component wraps lifecycle behavior and a slot | Use with Caution | complies | None exist | None |
| A routed view is a page | Essential | partly | `router.js:6,7` import pages inline as `() => import(...)`, not under a `BoardPage` identifier | Import each page by name |
| A page is thin | Strongly Recommended | complies | `pages/board/[code].vue` is 12 lines | None |
| A frame is a layout | Strongly Recommended | complies | `layouts/default.vue` | None |
| Routes are written by hand | Recommended | complies | `router.js` | None |
| `App.vue` holds layout, router view and overlays | Essential | complies | 30 lines, one `useBootstrap()` | None |
| One module per REST resource | Strongly Recommended | complies | `tickets.js`, `sprints.js`, `files.js`, `meta.js`, `events.js` | None |
| One client | Essential | complies | `api/client.js` is the only `fetch` | None |
| Only composables import `api/` | Essential | complies | Passes | None |

### Vue: Styling and icons

| Rule | Priority | Verdict | Count and examples | Migration change |
|---|---|---|---|---|
| Scoped by default | Strongly Recommended | partly | 17 `no-global-component-class` reports in 11 files (`components/board/KanbanCard.vue:1`, `NewTicketModal.vue:1`); 160 `:deep()` uses, 47 in `ticket/BodyEditor.vue`, 38 in `document/Markdown.vue` | Move the rules from `app.css` and Imago into the components |
| Layout CSS is in the primitives | Recommended | violates | `Flex` has `as` and `gap` only, 2 callers; flex and grid written per component, for example `layouts/default.vue:34-52` | Use `Flex` and `Grid` props, keep only the component's own rules |
| A class starts with its component's name | Strongly Recommended | violates | 1892 reports, 148 files, 401 names (259 `dk-*`, 142 vendored): `components/animations/FadeTransition.vue:2` (`dk-entering`), `components/board/BoardToolbar.vue:17`; by folder: ticket 517, controls 272, document 243, planning 207, board 144, shells 142, command 82, icons 77, illustrations 64, settings 60, sidebar 58, shortcuts 24 | Rename every class to the component's kebab name plus parts |
| A class above the atomic tier is for the component's own styles | Strongly Recommended | violates | 117 reports in 35 files (`board/BoardToolbar.vue:30` `s16`, `board/FilterPopover.vue:27` `soft`, `:28` `s14`) | Delete classes the primitives cover, add `data-component` |
| Class names spelled out in full | Strongly Recommended | violates | `kcard`, `kcol`, `kd-sec`, `k-meta`, `grp`, `lbl`, `btn`, `s14`, `s16`, `t`, `l`; 11 abbreviated words in `cspell.json` | Rename with whole words |
| Tokens only | Essential | partly | Hex and named colors: 0 (Stylelint passes). 11 `rgba()` uses (`shells/SprintChip.vue:143`, `command/CommandPaletteDialog.vue:140`, `ticket/BodyEditor.vue:303`); about 660 raw `px` literals in scoped styles | Replace color functions and spacing with tokens |
| Global CSS only for a vendored design system and a few rules | Strongly Recommended | complies | `app.css` blocks each carry a "Global:" comment | None |
| A vendored design system moves into the controls | Recommended | violates | Not started: 142 Imago classes still used from `styles/imago-components.css` (1665 lines), no `allow` option in use | Move rules into controls one at a time, shrink the vendored file |
| One SFC per icon | Essential | complies | 69 `Icon<Name>.vue`, `local/icon-shape` passes | None |
| Lucide first, Tabler fallback | Essential | complies | Every icon carries a source comment | None |
| `currentColor` on the paint | Essential | complies | Passes | None |
| Decorative | Essential | complies | Passes | None |
| An icon chosen by data holds the component | Recommended | partly | `composables/useBodyEditor.js:9-24` (16 string names) mapped by `components/ticket/BodyEditor.vue:40`; `TypeGlyph`, `usePriorityMark`, `useDocumentLabel` already hold components | Store the icon components in the tool data |
| Illustrations in their own folder | Recommended | violates | 10 files use `class="dk-fi"`, `ink` and `tint` classes (`illustrations/IllustrationBoard.vue:3`), 0 use `--illustration-ink` or `--illustration-tint` | Paint with the two custom properties, rename classes |

### Vue: Formatting and linting

| Rule | Priority | Verdict | Count and examples | Migration change |
|---|---|---|---|---|
| Every statement ends with a semicolon | Essential | complies | `prettier --check` passes | None |

### JavaScript: Async, comments, errors

| Rule | Priority | Verdict | Count and examples | Migration change |
|---|---|---|---|---|
| `async`/`await` over `.then` chains | Strongly Recommended | partly | 5 chains: `composables/useSprints.js:37,55`, `useMeta.js:16`, `useBacklogMoves.js:172`, `useBodyEditor.js:319` | Convert to `await` |
| Comments are full sentences above the code | Strongly Recommended | complies | `line-comment-position` 0 reports | None |
| A comment gives the reason | Strongly Recommended | not audited | Review rule | Check while editing each file |
| No `TODO` or `FIXME` | Strongly Recommended | complies | `no-warning-comments` 0 reports | None |
| Throw `Error` objects | Essential | complies | 0 reports | None |
| Extra fields added with `Object.assign` | Strongly Recommended | violates | `api/client.js:8-12,22,24` assign `hint`, `code`, `status`, `hash`, `content`, `offline` on an `Error`: 7 type errors | `Object.assign(new Error(message), { ... })` |
| A `catch` that does not use the error has no binding | Strongly Recommended | complies | Passes | None |
| An empty `catch` holds a comment | Strongly Recommended | complies | Passes | None |

### JavaScript: Expressions

| Rule | Priority | Verdict | Count and examples | Migration change |
|---|---|---|---|---|
| `===` always, `== null` | Essential | complies | 0 reports | None |
| Template literals over concatenation | Recommended | partly | 2: `api/files.js:5`, `composables/useDocumentLabel.js:31` | Convert |
| No nested ternaries | Strongly Recommended | partly | 6: `composables/useBoardScroll.js:46`, `useBoardView.js:62`, `useBodyEditor.js:311` | Lookup object or early return |
| Early return, one-line `if` without braces | Strongly Recommended | partly | 3 `curly`: `useBodyEditor.js:283`, `usePlanningNavigation.js:34`, `useTicketWrites.js:217` | Add braces or join the line |
| Use `?.` and `??` | Strongly Recommended | complies | 2 `|| ''` fallbacks seen (`useSprintActions.js:99`, `useTicketFields.js:72`), both on strings | Optional tidy |
| No `console` except `warn` and `error` | Strongly Recommended | complies | 0 reports | None |

### JavaScript: Functions, JSDoc

| Rule | Priority | Verdict | Count and examples | Migration change |
|---|---|---|---|---|
| Functions are `const` arrow functions | Recommended | violates | 481 `func-style` in 114 files: `api/client.js:4,16,35`, every `export function useX` | Convert to `const` arrows, reorder helpers above first use |
| A `function` expression is for generators, `this`, `arguments`, `new` | Recommended | complies | No exceptions needed | None |
| A function in an object literal is an arrow | Recommended | not audited | `func-style` ignores methods | Check while converting |
| A function is defined above the first line that calls it at load | Strongly Recommended | not audited | Becomes live after the `const` conversion | Reorder as the conversion reveals |
| Every exported function has a complete block | Strongly Recommended | violates | 94 `require-jsdoc` in 78 `.js` files | Add description, `@param`, `@returns` |
| A private helper has a one-sentence description | Recommended | not audited | Guide-only rule | Add while documenting |
| Block form: description, tags, hyphen | Strongly Recommended | partly | 65 `tag-lines` in 33 files (`useBacklogMoves.js:27`, `useContextMenu.js:6`), 5 hyphen reports in `usePlanningRanks.js:11-13` | Reformat |
| Types in `typescript` mode | Recommended | partly | 29 `check-types` (`Object` should be `object`: `controls/Button.vue:5,12`), 6 `reject-function-type` (`useContextMenu.js:7`, `useDrawerShortcuts.js:19`), 4 `no-defaults` (`useDropMenu.js:114`, `useKeySequence.js:3`, `useSearchInput.js:9`) | Fix the types |
| Name a repeated object shape with `@typedef` | Recommended | partly | Typedefs exist in components, none for `api/` payloads | Add API typedefs |
| An async function is documented by what it resolves to | Recommended | violates | `api/*.js` has no `Promise<T>` returns | Add them |
| Annotate a variable when its value hides the type | Recommended | partly | Same as the `ref(null)` and `ref([])` rule above | Add `@type` |

### JavaScript: Modules, naming, objects, variables

| Rule | Priority | Verdict | Count and examples | Migration change |
|---|---|---|---|---|
| Named exports, default for four kinds of file | Strongly Recommended | complies | Defaults only in `router.js` and `directives/autofocus.js` | None |
| Imports carry the extension | Strongly Recommended | complies | 0 reports under the guide's pattern | Add the pattern to the config |
| Named imports are sorted | Strongly Recommended | complies | `sort-imports` 0 reports | None |
| Names are camelCase | Recommended | partly | 3: `api/sprints.js:12`, `api/tickets.js:21` (`expected_hash`), `useAddDocument.js:49` (`doc_kinds`) | Copy to camelCase at the boundary |
| Module constants are UPPER_SNAKE | Recommended | not audited | `AWAY`, `TOOLS`, `COMMANDS` follow it, no tool checks the rest | Check while converting |
| Booleans start with `is`, `has`, `can` | Recommended | partly | 23 `ref(true\|false)` names: `connected` (`useLiveUpdates.js:16`), `loaded` (`useSprints.js:11`), `busy` (`useNewTicket.js:18`), `done`, `editing`, `open`, `on` | Rename, update consumers |
| One or two letter names are for a few lines | Recommended | not audited | About 326 short names, scope not checked | Check while converting |
| Use object shorthand | Recommended | complies | 0 reports | None |
| No classes, no `this` | Essential | complies | 0 reports | None |
| A library that calls a member with `this` takes a disable comment | Strongly Recommended | complies | No such case, 0 disable comments | None |
| `const` by default, no `var` | Strongly Recommended | complies | 0 reports | None |

### Tally

| Verdict | Count |
|---|---|
| violates | 25 |
| partly | 25 |
| complies | 58 |
| not audited | 8 (shape approval, emit scope, reason comments, arrow in object literal, definition order, private helper description, UPPER_SNAKE, short names) |

## Proposed child tickets

Rule enabling strategy: ticket 1 installs everything and enables only the rules that already have 0 reports. Each later ticket adds its folders or files to the `files` of the rule it clears (for `local/class-name-prefix`, `local/no-unstyled-class` and `vue/no-restricted-html-elements`, one folder at a time), so `npm run lint` stays green on every merge. The last ticket makes every block global, as in the guide.

| # | Title | Scope | Points | Depends on |
|---|---|---|---|---|
| 1 | Install the guide's lint tooling and local rules | Add `eslint-plugin-jsdoc`, `typescript`, `vue-tsc`, `jsconfig.json`, `lint:types`, the guide's `eslint/` folder with its ten rules and specs, the extension pattern and the class and `this` ban. Enable only rules with 0 reports now; add the `vite/client` reference. | 5 | none |
| 2 | Fix the small JavaScript rule reports | Nested ternaries (6), `curly` (3), `prefer-template` (2), camelCase copies at the API boundary (3), `.then` chains (5), boolean ref names (23), `Object.assign` for error fields in `api/client.js`. | 3 | 1 |
| 3 | Convert function declarations to const arrow functions | 481 reports in 114 files, reordering helpers above first use, then enable `func-style` and `prefer-arrow-callback`. | 5 | 1 |
| 4 | Document every composable and API function with complete JSDoc | Description, `@param`, `@returns` and typedefs for 78 `.js` files, fix `tag-lines`, hyphen, `check-types`, `Function` and default reports, then enable the `.js` JSDoc rules. | 8 | 3 |
| 5 | Add the type check and clear its errors | Turn on `lint:types` in `lint`, fix the 56 errors in `src/`, typed `Promise<T>` for `api/`, `@type` on `ref(null)` and `ref([])`. | 3 | 4 |
| 6 | Clean up composables with onScopeDispose and detached watcher scopes | Replace `onBeforeUnmount` in 17 composables, add `onScopeDispose` to the 12 that add listeners without it, and wrap 5 modules' shared watchers in a detached scope. | 3 | 3 |
| 7 | Add the layout primitives in containers | Create `components/containers/` with `Block`, `Flex` (moved from `shells/`, `as` becomes `tag`), `Grid`, `List`, `ListItem` and the table family, with their composables and specs where logic exists. | 5 | 1 |
| 8 | Make the app bar and menus free of domain imports | `AppBar` gets an `actions` slot filled by `layouts/default.vue`; `DropMenu` takes `PriorityMark`, `TypeGlyph` and `Scrim` through slots; enable `local/import-direction`. | 3 | 7 |
| 9 | Add shared prop factories and rename props to Vuetify names | `props/makeControlProps.js` and `makeLayoutProps.js`, `local/props-shape`, rename `Button`, `Modal`, `Flex`, `TextField` props and update every caller. | 5 | 7 |
| 10 | Build the control atoms and rebuild the form controls | `ControlLabel`, `ControlField`, `ControlErrorMessages`, `ControlGroup`, their composables, rebuild `TextField`, `TextArea`, `SearchInput`, `RadioOption`, `RadioGroup` on slots with `useRadioGroup` and a selection base. Mockup first for any visual change. | 8 | 9 |
| 11 | Split Modal into a family with ARIA pass-through | `ModalHeader`, `ModalBody`, `ModalFooter`, `useSplitAttrs`, move `Modal` to `containers/`, convert the 7 dialog components' markup to the parts. | 5 | 8, 10 |
| 12 | Migrate controls, shells and layouts to the class and layout rules | Prefix and spell out classes, compose primitives, move vendored Imago rules into the controls, scope the styles, document props and emits with JSDoc; enable the rules for those folders. | 8 | 9, 10, 11 |
| 13 | Migrate the ticket components to the class and layout rules | 517 class reports and the largest raw element counts (`TicketMeta`, `BodyEditor`, `ItemDetail`, `TicketLinks`); props and emits JSDoc; enable the rules for `ticket/`. | 8 | 12 |
| 14 | Migrate the document and command components | `document/` (243 reports) and `command/` (82), including `:deep()` rules for `Markdown.vue`; enable the rules for both folders. | 8 | 12 |
| 15 | Migrate the planning, sidebar, settings and shortcuts components | `planning/` (207), `sidebar/` (58), `settings/` (60), `shortcuts/` (24); enable the rules for them. | 8 | 12 |
| 16 | Migrate the board components and animations | `board/` (144) and `animations/`; enable the rules for them. | 5 | 12 |
| 17 | Align icons and illustrations with the guide | Illustrations paint with `--illustration-ink` and `--illustration-tint`, prefixed classes, icon components stored in the editor tool data. | 3 | 1 |
| 18 | Name pages and composables as the guide asks | Import pages as `BoardPage` and `PlanningPage` in `router.js`, rename action-named composables and the three state composables to match their components, update tests. | 2 | 1 |
| 19 | Close out the migration | Shrink `imago-components.css`, drop the `no-shared-class` allow entry, make every rule global, match `package.json` versions to the guide, update the wiki pages that describe web lint. | 3 | 2, 4, 5, 6, 12, 13, 14, 15, 16, 17, 18 |

Order: 1, 2, 3, 7, 17, 18 can start together after ticket 1. Then 4, 5, 6 (after 3), 8 and 9 (after 7), 10, 11, then 12 to 16 (12 first, the rest in parallel), then 19. Total about 103 points. Tickets 12 to 15 are 8 each because the class renames, primitives and JSDoc in one folder edit the same templates, so splitting them further would edit each file twice.

## Open questions

- The `dk-` prefix: `local/class-name-prefix` requires every class to start with the component's own name (`kanban-card`, not `dk-kcard`). The guide has no allowance for an app-wide prefix. Keep `dk-` out entirely, or add an app-prefix option to the rule in the `codrasil/coding` guide?
- The 142 vendored Imago classes (`btn`, `field`, `dialog-body`, `badge`, `callout` and others): the guide wants them moved into controls over time, with the rule's `allow` option listing what is not yet moved. Decide whether the migration moves them all (tickets 12 to 16 as written) or lists them in `allow` and defers the move.
- JSDoc for props: a stored preference says components use `@typedef Props` and `@typedef Emits` plus `@type`, while `docs/wiki/coding/vue/jsdoc.md` documents each prop on its key and types emits with call signatures. 17 components use the typedef form today. Confirm the guide wins and update the preference.
- `Flex` uses `as`, the guide uses `tag`. The guide's `no-restricted-html-elements` message also says "pass the element as tag". Accept the rename across all callers, or keep `as` as an override?
- Third-party markup: Tiptap's `ProseMirror` classes, Mermaid output and Markdown output are styled through 160 `:deep()` selectors (47 in `ticket/BodyEditor.vue`, 38 in `document/Markdown.vue`). The guide permits `:deep()` for these, but `class-name-prefix` and `no-global-component-class` may need `allow` entries.
- `local/no-shared-class` today allows `dk-fi` for the illustrations; the guide's version has no such class once illustrations use custom properties. Confirm the allow entry goes away in ticket 17.
- Type check noise: the first scratch run reported errors from `node_modules/sortablejs/Sortable.min.js`. A project `jsconfig.json` may need `maxNodeModuleJsDepth: 0` or a type stub for `sortablejs`, which is outside the guide's file.
- `scripts/` and `stubs/` need Node globals in the ESLint config, which the guide's config does not give. Keep as a diskette addition (listed under "has that the guide lacks").
- `--max-warnings 0` on `lint:js`: the guide's `lint:js` is plain `eslint .`. Keep it as an addition.
- The `PlanningMainWindow.vue` name follows the stored "MainWindow" naming preference, which the guide does not mention (it only has `pages/`). Keep as is.
- The 70 Vitest files in `tests/` select by class name or component structure in places. Renames in tickets 12 to 16 will break those, so each ticket carries its test updates.
- Function order: converting 481 declarations to `const` can expose use-before-define at module load. The guide has no rule that detects it, so the full test suite is the check in ticket 3.
