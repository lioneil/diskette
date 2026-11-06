# Coding guide migration: gap analysis for web/

Read-only audit of `web/` against the Coding Style Guide in `docs/wiki/coding/` (Vue guide and JavaScript guide). Paths are relative to `web/` unless they start with `docs/`.

*Line numbers and counts are as of the audit on 2026-11-03. DEV-0101, DEV-0102 and DEV-0103 have merged since, and the child tickets carry the current references (refreshed on 2026-11-05).*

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
| SOLID, applied | Strongly Recommended | partly | `RadioGroup` takes an `options` array (`controls/RadioGroup.vue:32`), `DropMenu` imports domain components (`containers/DropMenu.vue:6,7`) | Covered by the slots and import-direction changes |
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
| Imports go down the tiers | Strongly Recommended | violates | 6 reports in 2 files: `containers/DropMenu.vue:6,7,9` (`PriorityMark`, `TypeGlyph`, `Scrim`) | Pass domain pieces through slots |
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

## Molecule audit: primitives, atoms and repeated markup

*Re-checked 2026-11-04 against f479bb3: 14 corrections.*

Method, one line: element counts come from a `@vue/compiler-sfc` AST walk over the template of each of the 60 audited `.vue` files, lint counts from `web/eslint-suppressions.json` read with `node`, and class rules from a `postcss` walk over each scoped `<style>` block and `web/src/styles/app.css`; the AST count for `vue/no-restricted-html-elements` equals the suppressions count in all 60 files, and `grep -n` against the source confirmed sampled file:line references.

The bar (2026-11-04): a molecule has no class that duplicates what a primitive or an atom does, and it renders almost no native HTML elements (an exception such as the `input` inside `TextField` is allowed). Markup that repeats becomes one component. The atomic folders are `controls/`, `containers/`, `icons/`, `illustrations/` and `animations/`; everything else in `web/src/components/`, plus `web/src/layouts/`, `web/src/pages/` and `web/src/App.vue`, is audited. The primitives are the `containers/` components from the unmerged branch `feature/DEV-0101-layout-containers`: `Block`, `Flex` (gap `none`, `x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px), `Grid` (1 to 12 equal columns), `List`, `ListItem` and the table family.

- Audited scope: 60 `.vue` files (56 in 9 component folders, `layouts/default.vue`, 2 pages, `App.vue`). Pages and `App.vue` have 0 raw elements.
- Raw elements the lint reports (`vue/no-restricted-html-elements`): 286 in 47 files: 275 layout (`div` 131, `span` 128, `section` 6, `article` 3, `header` 2, `form` 2, `nav` 1, `aside` 1, `main` 1), 11 list (`ul` 4, `li` 7), 0 table, 0 form. The epic's analysis gave 289 from a scratch run; the suppressions file, which the lint enforces today, gives 286.
- Raw elements the lint does not report: 74 in 28 files (`p` 26, `code` 8, `b` 7, `dd` 6, `h2` 5, `dt` 5, `h5` 3, `em` 3, `time` 3, `mark` 3, `dl` 2, `h1` 1, `h4` 1, `a` 1). There is no `img`, `hr`, `kbd` or `svg` in an audited template. The guide allows `p`, `h1` to `h6`, `strong`, `em`, `small`, `code`, `a` everywhere and names no atom for them (see the first subsection).
- `local/no-unstyled-class`: 116 reports in 35 files. `local/class-name-prefix`: 1451 in 52 files (the audited slice of the 1892 in the epic). `local/no-shared-class`: 12. `local/no-global-component-class`: 9. `local/import-direction`: 3.
- Class rules that duplicate a primitive: 111 rules in 38 files (87 with `display: flex` or `inline-flex`, 8 with `display: grid` or `inline-grid`, 16 with no `display`: 13 adjust `gap`, `align-items`, `justify-content`, `flex-wrap` or `flex-direction`, 2 are list resets and 1 overrides `grid-template-columns`), plus 7 responsive overrides that stay. 82 of the 111 set a `gap`: 26 on the 4/8/12/16/20 scale, 47 off it (`6px` 15 times, `2px` 12, `10px` 6, `14px` 4, `5px` 4, `9px` 3, `1px` 2, `7px` 1), 9 with two values. 21 rules use `inline-flex` and 1 uses `inline-grid`, which no primitive draws. 5 of the 8 grids have unequal columns and 1 is a one-cell `inline-grid`, which `Grid` cannot express.
- Class rules that restyle an atom: 75 rules in 21 files (`.input` or `.textarea` 10, `.btn` 10, `.dialog` or `.backdrop` 16, `.dock-panel`, `.drawer-head` or `.drawer-body` 13, `.field*` 8, `.kbd` 5, `.avatar` 5, and `.badge`, `.select`, `.tab`, `.bar`, `.section-label`).
- Repeated markup: 24 components to build (15 shared across tickets, so DEV-0106; 2 in DEV-0107; 2 in DEV-0108; 4 in DEV-0109; 1 in DEV-0110), and 6 call-site rewrites (`Banner`, `info-note`, `Avatar`, `Kbd`, `Button`, `Tabs`).
- JavaScript and global CSS that read component classes: references in 22 composables, and 14 rules in `web/src/styles/app.css` (list in the fifth subsection). 7 test files query the rendered DOM by those classes, and 6 more build fixture markup with them.
- Counts per ticket (raw elements the lint reports / `no-unstyled-class` / primitive-duplicating rules / atom-restyling rules): DEV-0106 29 / 9 / 17 / 2; DEV-0107 102 / 39 / 43 / 31; DEV-0108 41 / 18 / 15 / 13; DEV-0109 75 / 25 / 28 / 22; DEV-0110 39 / 25 / 8 / 7.
- Estimates: DEV-0106 8 to 13 (split in two), DEV-0107 8 to 13 (split in two), DEV-0104, DEV-0105, DEV-0108, DEV-0109 and DEV-0110 hold.

### Native elements by file

Per-folder totals (the first four columns are what the lint reports; `Rest` is not linted):

| Folder | Files | Layout | List | Table | Form | Rest | no-unstyled-class | Ticket |
|---|---|---|---|---|---|---|---|---|
| `components/board` | 7 | 39 | 0 | 0 | 0 | 2 | 25 | DEV-0110 |
| `components/command` | 3 | 20 | 0 | 0 | 0 | 3 | 8 | DEV-0108 |
| `components/document` | 5 | 21 | 0 | 0 | 0 | 4 | 10 | DEV-0108 |
| `components/planning` | 8 | 39 | 11 | 0 | 0 | 8 | 18 | DEV-0109 |
| `components/settings` | 2 | 12 | 0 | 0 | 0 | 18 | 3 | DEV-0109 |
| `components/shells` | 12 | 25 | 0 | 0 | 0 | 7 | 9 | DEV-0106 |
| `components/shortcuts` | 2 | 3 | 0 | 0 | 0 | 3 | 1 | DEV-0109 |
| `components/sidebar` | 1 | 10 | 0 | 0 | 0 | 3 | 3 | DEV-0109 |
| `components/ticket` | 16 | 102 | 0 | 0 | 0 | 26 | 39 | DEV-0107 |
| `layouts` | 1 | 4 | 0 | 0 | 0 | 0 | 0 | DEV-0106 |
| `pages` and `App.vue` | 3 | 0 | 0 | 0 | 0 | 0 | 0 | none |
| Total | 60 | 275 | 11 | 0 | 0 | 74 | 116 | |

The form kind is 0 everywhere: every `button`, `input`, `select`, `textarea` and `label` in an audited template is already a control. The 2 `form` elements are counted under layout (`board/NewTicketModal.vue:33`, `planning/SprintDialog.vue:46`), and both can become `ModalBody tag="form"` in DEV-0105. `sidebar/Sidebar.vue` still uses the old `shells/Flex.vue` (`as`, inline `gap="2px"`) at `sidebar/Sidebar.vue:38` and `:58`; the primitive replaces it with `tag`.

Atoms for the elements the lint does not report. The guide (`components.md`, "Higher tiers compose layout primitives") allows `p`, `h1` to `h6`, `strong`, `em`, `small`, `code`, `a`, `RouterLink`, `slot`, `template`, `component`, `Transition` and `Teleport` everywhere, and says the elements it does not list (`img`, `hr`, `br`, `pre`, `dl`, `figure`, `blockquote`, `time`) pass. It names no `Heading`, `Text`, `Link` or `Typography` atom; `controls/` has `Kbd` and `SectionLabel`, and `Button` takes `to` and `href`.

| Kind | Count | Call sites | Proposed atom |
|---|---|---|---|
| `p` | 26 | `ticket/SectionEmpty.vue:2`, `ticket/CliHint.vue:6`, `shells/LiveRegion.vue:8`, `planning/PlanningMainWindow.vue:72,81,86`, and 20 more across 12 files | Guide allows it and names no atom. Keep native; a text part that repeats becomes a component (`EmptyMessage`, `CliHint`). The guide is silent on a `Text` atom. |
| `h1` to `h5` | 10 | `shells/PageHeader.vue:21`, `document/DocumentDrawer.vue:78`, `planning/BacklogGroup.vue:45`, `planning/PlanningMainWindow.vue:95`, `shells/SprintDetails.vue:28`, `ticket/TicketTitle.vue:39`, `board/KanbanColumn.vue:46`, `ticket/ItemDetail.vue:157,175`, `ticket/TicketLinks.vue:57` | Guide allows them; no atom named. `SectionLabel` takes `tag="h3"` already. The three `h5` become `SectionHeader` (below). A `Heading` atom with `level` is the one addition worth deciding. |
| `em` | 3 | `ticket/ItemDetail.vue:158,176`, `ticket/TicketLinks.vue:58` | Allowed; the count inside `SectionHeader`. |
| `code` | 8 | `planning/PlanningMainWindow.vue:86`, `settings/SettingsModal.vue:77,85,89,92,93`, `ticket/BodyEditor.vue:230`, `ticket/TicketComments.vue:27` | Allowed; no atom. |
| `b` | 7 | `document/OutlineRail.vue:28`, `shells/AppBar.vue:31`, `shells/SprintProgress.vue:26`, `sidebar/Sidebar.vue:88,91`, `ticket/CommentItem.vue:20`, `ticket/ConflictNotice.vue:31` | `b` is outside the guide's allowed list. Use `strong`, or the `AvatarLabel` and `NavRow` components below. |
| `time` | 3 | `ticket/CommentItem.vue:21`, `ticket/TicketMeta.vue:176,179` | Passes the lint; the same markup three times, so `RelativeTime`. |
| `mark` | 3 | `command/CommandPaletteDialog.vue:74,103,109` | Passes; the same loop three times, so `HighlightedText`. |
| `dl`, `dt`, `dd` | 13 | `settings/SettingsModal.vue:80` to `:94`, `shortcuts/ShortcutsModal.vue:29` to `:38` | Passes the lint, no atom exists: `DescriptionList`, `DescriptionTerm`, `DescriptionDetails` in `containers/`. |
| `a` | 1 | `sidebar/Sidebar.vue:59` | `RouterLink` or `Button variant="bare"`; the 4 `nav-row` elements become `NavRow`. |

Where the guide is silent: whether `p`, `h1` to `h6`, `code` and `em` should route through atoms when the bar says "almost always no native elements". They have no class of their own in these files (the classes on them are the molecule's own), so a pass-through `Text` would add a component with no style. This audit keeps them native and builds atoms only for the repeated or unlisted kinds. Decision for the user: add `Heading` and `Text` atoms, or keep the guide's allowance.

Per-file detail (files with no raw element and no unstyled class are left out; the ticket column is the DEV number's last digit pair, so 06 is DEV-0106):

| File | Ticket | Layout | List | Table | Form | Rest | Rest by tag | no-unstyled-class |
|---|---|---|---|---|---|---|---|---|
| `board/BoardToolbar.vue` | 0110 | 5 | 0 | 0 | 0 | 0 |  | 1 |
| `board/FilterPopover.vue` | 0110 | 1 | 0 | 0 | 0 | 0 |  | 2 |
| `board/KanbanBoard.vue` | 0110 | 3 | 0 | 0 | 0 | 0 |  | 0 |
| `board/KanbanCard.vue` | 0110 | 16 | 0 | 0 | 0 | 1 | p 1 | 10 |
| `board/KanbanColumn.vue` | 0110 | 7 | 0 | 0 | 0 | 1 | h4 1 | 6 |
| `board/NewTicketModal.vue` | 0110 | 6 | 0 | 0 | 0 | 0 |  | 4 |
| `board/SortControl.vue` | 0110 | 1 | 0 | 0 | 0 | 0 |  | 2 |
| `command/CommandPaletteDialog.vue` | 0108 | 18 | 0 | 0 | 0 | 3 | mark 3 | 8 |
| `command/CommandPaletteTrigger.vue` | 0108 | 2 | 0 | 0 | 0 | 0 |  | 0 |
| `document/DocSection.vue` | 0108 | 3 | 0 | 0 | 0 | 0 |  | 1 |
| `document/DocumentDrawer.vue` | 0108 | 9 | 0 | 0 | 0 | 2 | h2 1, p 1 | 7 |
| `document/Markdown.vue` | 0108 | 1 | 0 | 0 | 0 | 0 |  | 0 |
| `document/MarkdownWindow.vue` | 0108 | 1 | 0 | 0 | 0 | 0 |  | 0 |
| `document/OutlineRail.vue` | 0108 | 7 | 0 | 0 | 0 | 2 | p 1, b 1 | 2 |
| `planning/BacklogGroup.vue` | 0109 | 5 | 0 | 0 | 0 | 2 | h2 1, p 1 | 2 |
| `planning/PlanningMainWindow.vue` | 0109 | 10 | 8 | 0 | 0 | 5 | p 3, code 1, h2 1 | 5 |
| `planning/PlanningMatch.vue` | 0109 | 1 | 0 | 0 | 0 | 0 |  | 0 |
| `planning/PlanningRow.vue` | 0109 | 10 | 0 | 0 | 0 | 0 |  | 2 |
| `planning/PlanningRows.vue` | 0109 | 0 | 3 | 0 | 0 | 0 |  | 0 |
| `planning/SprintDialog.vue` | 0109 | 2 | 0 | 0 | 0 | 0 |  | 1 |
| `planning/SprintGroup.vue` | 0109 | 11 | 0 | 0 | 0 | 1 | p 1 | 8 |
| `settings/SettingsModal.vue` | 0109 | 12 | 0 | 0 | 0 | 18 | p 3, code 5, dl 1, dt 4, dd 5 | 3 |
| `shells/AppBar.vue` | 0106 | 4 | 0 | 0 | 0 | 1 | b 1 | 1 |
| `shells/DrawerPanel.vue` | 0106 | 0 | 0 | 0 | 0 | 0 |  | 1 |
| `shells/LiveRegion.vue` | 0106 | 0 | 0 | 0 | 0 | 1 | p 1 | 1 |
| `shells/LiveStatus.vue` | 0106 | 1 | 0 | 0 | 0 | 0 |  | 0 |
| `shells/OfflineBanner.vue` | 0106 | 0 | 0 | 0 | 0 | 0 |  | 1 |
| `shells/PageHeader.vue` | 0106 | 2 | 0 | 0 | 0 | 1 | h1 1 | 0 |
| `shells/ReadOnlyBadge.vue` | 0106 | 2 | 0 | 0 | 0 | 0 |  | 2 |
| `shells/Scrim.vue` | 0106 | 1 | 0 | 0 | 0 | 0 |  | 0 |
| `shells/SprintChip.vue` | 0106 | 4 | 0 | 0 | 0 | 0 |  | 2 |
| `shells/SprintDetails.vue` | 0106 | 3 | 0 | 0 | 0 | 3 | h2 1, p 2 | 1 |
| `shells/SprintProgress.vue` | 0106 | 8 | 0 | 0 | 0 | 1 | b 1 | 0 |
| `shortcuts/ShortcutsModal.vue` | 0109 | 3 | 0 | 0 | 0 | 3 | dl 1, dt 1, dd 1 | 1 |
| `sidebar/Sidebar.vue` | 0109 | 10 | 0 | 0 | 0 | 3 | a 1, b 2 | 3 |
| `ticket/AddDocumentModal.vue` | 0107 | 4 | 0 | 0 | 0 | 3 | p 3 | 2 |
| `ticket/BodyEditor.vue` | 0107 | 17 | 0 | 0 | 0 | 1 | code 1 | 5 |
| `ticket/CliHint.vue` | 0107 | 1 | 0 | 0 | 0 | 1 | p 1 | 1 |
| `ticket/CommentItem.vue` | 0107 | 3 | 0 | 0 | 0 | 2 | b 1, time 1 | 0 |
| `ticket/ConflictNotice.vue` | 0107 | 9 | 0 | 0 | 0 | 1 | b 1 | 7 |
| `ticket/FieldChip.vue` | 0107 | 4 | 0 | 0 | 0 | 0 |  | 2 |
| `ticket/ItemDetail.vue` | 0107 | 15 | 0 | 0 | 0 | 6 | p 2, h5 2, em 2 | 10 |
| `ticket/PriorityMark.vue` | 0107 | 2 | 0 | 0 | 0 | 0 |  | 1 |
| `ticket/SectionEmpty.vue` | 0107 | 0 | 0 | 0 | 0 | 1 | p 1 | 0 |
| `ticket/TicketComments.vue` | 0107 | 2 | 0 | 0 | 0 | 1 | code 1 | 0 |
| `ticket/TicketLinks.vue` | 0107 | 14 | 0 | 0 | 0 | 4 | h5 1, em 1, p 2 | 4 |
| `ticket/TicketMeta.vue` | 0107 | 27 | 0 | 0 | 0 | 3 | p 1, time 2 | 6 |
| `ticket/TicketOffline.vue` | 0107 | 1 | 0 | 0 | 0 | 2 | p 2 | 0 |
| `ticket/TicketTitle.vue` | 0107 | 2 | 0 | 0 | 0 | 1 | h2 1 | 1 |
| `ticket/TypeGlyph.vue` | 0107 | 1 | 0 | 0 | 0 | 0 |  | 0 |
| `layouts/default.vue` | 0106 | 4 | 0 | 0 | 0 | 0 |  | 0 |

### Classes that duplicate a primitive

111 rules in 38 files set layout that `Flex`, `Grid` or `List` give. The table lists each rule. "Replace with" names the primitive and the props that give the declarations; "Stays" lists the other declarations that remain in the class (padding, border, color, `flex` as a child's own sizing). The 7 responsive overrides in an `@media` or `@container` block keep their rule on the molecule's own root class, as the guide's "Layout CSS is in the primitives" allows: `board/BoardToolbar.vue:88` and `:94`, `board/NewTicketModal.vue:131`, `planning/PlanningMainWindow.vue:164`, `planning/PlanningRow.vue:220`, `shells/AppBar.vue:90`, `ticket/TicketLinks.vue:254`.

Findings across the table:

- Gap values off the scale: 47 rules use a single value that is not 4, 8, 12, 16 or 20 px, and 9 more use two values (`4px 8px`, `4px 10px`, `8px 12px`, `10px 20px`, `2px 7px`, `4px 6px`), which `Flex` cannot take because it has one `gap`. `6px` (15) and `2px` (12) are the common ones. Decision for the user: add `xx-small` (2px) and a 6px step to the scale, round each to the nearest step (a visual change, so a mockup first), or keep the gap in the class.
- `inline-flex` (21 rules) and `inline-grid` (1): `Flex` and `Grid` are block-level, so an inline icon or label cluster needs an `inline` prop on `Flex`, or becomes a block `Flex` inside an inline parent.
- Grids `Grid` cannot express (5, plus the column override at `planning/PlanningRow.vue:127`): `planning/PlanningRow.vue:109` and `:127` (`auto auto minmax(0, 1fr) auto auto auto 26px`, 7 columns), `shells/AppBar.vue:47` (`minmax(0, 1fr) auto minmax(0, 1fr)`), `shortcuts/ShortcutsModal.vue:55` (`1fr auto`), `ticket/CommentItem.vue:32` (`28px 1fr`), `ticket/TicketLinks.vue:193` (`auto minmax(0, 1fr) auto`). `shells/LiveStatus.vue:25` is an `inline-grid` with `place-items: center` on one cell, which no primitive draws. Their `grid-template-columns` stays in the class on a `Grid` or `Flex`. The 2 equal grids (`board/NewTicketModal.vue:112`, `planning/SprintDialog.vue:87`) become `Grid columns="2"`.
- List resets (3): `planning/PlanningMainWindow.vue:195` and `planning/PlanningRows.vue:76` become `List`; `ticket/BodyEditor.vue:513` styles Tiptap's task list through `:deep()` and stays.
- Rules whose selector targets markup the component does not draw (`.dk-form .select`, `.dk-outline-pop button`, `.dk-board-wrap .kcol-foot`) cannot move to a prop on one `Flex`; each such markup gets its own `Flex` or an atom.
- 16 rules set no `display`. 13 adjust `gap`, `align-items`, `justify-content`, `flex-wrap` or `flex-direction` (for example `shells/ReadOnlyBadge.vue:21`, `ticket/TicketMeta.vue:387`, `sidebar/Sidebar.vue:99`), 2 are list resets (`planning/PlanningRows.vue:76`, `ticket/BodyEditor.vue:513`) and 1 overrides `grid-template-columns` (`planning/PlanningRow.vue:127`). The 13 refine a `Flex` that an atom draws (`Badge`, `Button`, a vendored class), so they become props or a variant on that atom.
- `web/src/styles/app.css:153` (`.field:has(:required) > .field-label { justify-content: flex-start; gap: 2px }`) restyles the field atom, and goes with DEV-0104.
- `shells/Flex.vue:22` (`.dk-flex { display: flex }`) is replaced by the primitive.

| File:line | Selector | Layout declarations | Replace with | Stays in the class or note |
|---|---|---|---|---|
| `board/BoardToolbar.vue:46` | `.dk-tools` | `display: flex; align-items: center; justify-content: flex-end; gap: 8px` | Flex align="center" justify="end" gap="small" | stays: flex, min-width, margin-left |
| `board/BoardToolbar.vue:55` | `.dk-filterbar` | `display: flex; align-items: center; gap: 2px` | Flex align="center" | stays: min-width; gap 2px is off the 4/8/12/16/20 scale |
| `board/BoardToolbar.vue:66` | `.dk-filters` | `display: flex; align-items: center; gap: 2px` | Flex align="center" | stays: min-width, overflow-x, scrollbar-width, padding, margin; gap 2px is off the 4/8/12/16/20 scale |
| `board/KanbanBoard.vue:57` | `.dk-board-wrap` | `display: flex` | Flex | stays: flex, min-height |
| `board/KanbanColumn.vue:102` | `.dk-board-wrap .kcol-foot` | `display: flex; flex-direction: column; gap: 2px` | Flex direction="column" | stays: padding, flex-shrink; gap 2px is off the 4/8/12/16/20 scale; selector targets inner markup |
| `board/NewTicketModal.vue:104` | `.dk-form` | `display: flex; flex-direction: column; gap: 14px` | Flex direction="column" | stays: overflow-y, padding, margin; gap 14px is off the 4/8/12/16/20 scale |
| `board/NewTicketModal.vue:112` | `.dk-form-row` | `display: grid; grid-template-columns: 1fr 1fr; gap: 12px` | Grid columns=2 gap="default" |  |
| `board/NewTicketModal.vue:117` | `.dk-form .select` | `display: flex; align-items: center; gap: 8px` | Flex align="center" gap="small" | stays: padding-right, text-align; selector targets inner markup |
| `command/CommandPaletteDialog.vue:137` | `.backdrop.dk-palette` | `align-items: flex-start` | (no display: refines a Flex or Grid) | stays: padding, background |
| `command/CommandPaletteDialog.vue:165` | `.dk-palette .palette-row .meta` | `display: inline-flex; align-items: center; gap: 6px` | Flex align="center" | stays: flex-shrink; inline-flex has no primitive; gap 6px is off the 4/8/12/16/20 scale; selector targets inner markup |
| `command/CommandPaletteDialog.vue:190` | `.dk-mode` | `display: inline-flex; align-items: center; justify-content: center` | Flex align="center" justify="center" | stays: width, height, border-radius, background, color, flex-shrink; inline-flex has no primitive |
| `command/CommandPaletteTrigger.vue:21` | `.dk-command` | `display: flex; align-items: center; gap: 8px` | Flex align="center" gap="small" | stays: width, height, padding, border, border-radius, background, color, font, font-size, cursor, transition |
| `command/CommandPaletteTrigger.vue:48` | `.dk-command .lbl` | `display: inline-flex; align-items: center; justify-content: center; gap: 7px` | Flex align="center" justify="center" | stays: flex, min-width, white-space, overflow, text-overflow; inline-flex has no primitive; gap 7px is off the 4/8/12/16/20 scale; selector targets inner markup |
| `document/DocSection.vue:50` | `.dk-document-row` | `display: flex; align-items: center; gap: 4px` | Flex align="center" gap="x-small" | stays: margin, padding-right, border-radius, transition |
| `document/DocSection.vue:65` | `.dk-document-toggle` | `display: flex; align-items: center; gap: 9px` | Flex align="center" | stays: flex, min-width, padding, border, border-radius, background, font, font-size, font-weight, color, text-align, cursor; gap 9px is off the 4/8/12/16/20 scale |
| `document/DocumentDrawer.vue:170` | `.dk-document-clip` | `display: flex; flex-direction: column` | Flex direction="column" | stays: position, inset, overflow |
| `document/DocumentDrawer.vue:180` | `.dk-document-drawer .dk-document-head` | `gap: 6px` | (no display: refines a Flex or Grid) | stays: min-height, flex-shrink, padding; gap 6px is off the 4/8/12/16/20 scale; selector targets inner markup |
| `document/DocumentDrawer.vue:190` | `.dk-document-title` | `display: flex; align-items: baseline; gap: 9px` | Flex align="baseline" | stays: flex, min-width, margin, font-family, font-size, font-weight, line-height, color; gap 9px is off the 4/8/12/16/20 scale |
| `document/OutlineRail.vue:54` | `.dk-outline-rail` | `display: flex; flex-direction: column; gap: 14px` | Flex direction="column" | stays: padding, max-height, overflow, border-radius, outline-offset; gap 14px is off the 4/8/12/16/20 scale |
| `document/OutlineRail.vue:64` | `.dk-outline-rail .marks` | `display: flex; flex-direction: column; gap: 6px` | Flex direction="column" | gap 6px is off the 4/8/12/16/20 scale; selector targets inner markup |
| `document/OutlineRail.vue:93` | `.dk-outline-pop` | `display: flex; flex-direction: column; gap: 1px` | Flex direction="column" | stays: position, top, left, width, max-height, overflow-y, padding, background, border, border-radius, box-shadow, opacity, visibility, translate, transition; gap 1px is off the 4/8/12/16/20 scale |
| `document/OutlineRail.vue:123` | `.dk-outline-pop .grp` | `display: flex; flex-direction: column; gap: 1px` | Flex direction="column" | gap 1px is off the 4/8/12/16/20 scale; selector targets inner markup |
| `document/OutlineRail.vue:133` | `.dk-outline-pop .grp-head` | `display: flex; align-items: baseline; gap: 6px` | Flex align="baseline" | stays: min-width, margin, padding, font-size, color, white-space; gap 6px is off the 4/8/12/16/20 scale; selector targets inner markup |
| `planning/BacklogGroup.vue:70` | `.dk-backlog-group-head` | `display: flex; align-items: flex-start; gap: 8px` | Flex align="start" gap="small" | stays: padding |
| `planning/BacklogGroup.vue:101` | `.dk-backlog-group-sub` | `display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px` | Flex align="center" wrap | stays: margin-top, font-size, color, font-variant-numeric; two-value gap `4px 8px` (Flex takes one) |
| `planning/PlanningMainWindow.vue:195` | `.dk-planning-list` | `display: flex; flex-direction: column; gap: 12px; list-style: none` | Flex direction="column" gap="default" List (list reset) | stays: margin, padding |
| `planning/PlanningMainWindow.vue:211` | `.dk-planning-closed-toggle` | `display: inline-flex; align-items: center; gap: 6px` | Flex align="center" | stays: padding, border, border-radius, background, color, font-family, font-size, font-weight, letter-spacing, text-transform, cursor; inline-flex has no primitive; gap 6px is off the 4/8/12/16/20 scale |
| `planning/PlanningMainWindow.vue:253` | `.dk-planning-art :deep(.dk-fi)` | `display: inline-flex` | Flex | stays: width, height, margin-bottom; inline-flex has no primitive; selector targets inner markup |
| `planning/PlanningRow.vue:88` | `.dk-planning-row` | `display: flex; align-items: center; gap: 2px` | Flex align="center" | stays: border-radius; gap 2px is off the 4/8/12/16/20 scale |
| `planning/PlanningRow.vue:109` | `.dk-planning-row-button` | `display: grid; grid-template-columns: auto auto minmax(0, 1fr) auto auto auto 26px; align-items: center; gap: 4px 10px` | no primitive | stays: grid-template-areas, flex, min-width, padding, border, border-radius, background, color, font, font-size, text-align, cursor; Grid cannot express `auto auto minmax(0, 1fr) auto auto auto 26px`; align-items: center stays in the class; two-value gap `4px 10px` (Flex takes one) |
| `planning/PlanningRow.vue:127` | `.dk-planning-row-button.dk-planning-row-handled` | `grid-template-columns: 16px auto auto minmax(0, 1fr) auto auto auto 26px` | (no display: refines a Flex or Grid) | stays: grid-template-areas, padding-left |
| `planning/PlanningRow.vue:140` | `.dk-planning-row-handle` | `display: inline-flex` | Flex | stays: grid-area, color, opacity, cursor, transition; inline-flex has no primitive |
| `planning/PlanningRow.vue:171` | `.dk-planning-row-status` | `display: inline-flex; align-items: center; gap: 6px` | Flex align="center" | stays: grid-area, min-width, font-size, color, white-space; inline-flex has no primitive; gap 6px is off the 4/8/12/16/20 scale |
| `planning/PlanningRow.vue:181` | `.dk-planning-row-priority` | `display: inline-flex` | Flex | stays: grid-area; inline-flex has no primitive |
| `planning/PlanningRow.vue:185` | `.dk-planning-row-assignee` | `display: inline-flex` | Flex | stays: grid-area; inline-flex has no primitive |
| `planning/PlanningRows.vue:76` | `.dk-planning-rows` | `list-style: none` | (no display: refines a Flex or Grid) List (list reset) | stays: margin, padding, border-top |
| `planning/SprintDialog.vue:79` | `.dk-sprint-form` | `display: flex; flex-direction: column; gap: 14px` | Flex direction="column" | stays: overflow-y, padding, margin; gap 14px is off the 4/8/12/16/20 scale |
| `planning/SprintDialog.vue:87` | `.dk-sprint-form-dates` | `display: grid; grid-template-columns: 1fr 1fr; gap: 12px` | Grid columns=2 gap="default" |  |
| `planning/SprintGroup.vue:147` | `.dk-sprint-group-head` | `display: flex; align-items: flex-start; gap: 8px` | Flex align="start" gap="small" | stays: padding |
| `planning/SprintGroup.vue:179` | `.dk-sprint-group-sub` | `display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px` | Flex align="center" wrap | stays: margin-top, font-size, color, font-variant-numeric; two-value gap `4px 8px` (Flex takes one) |
| `planning/SprintGroup.vue:189` | `.dk-sprint-group-body` | `display: flex; flex-direction: column; gap: 10px` | Flex direction="column" | stays: padding; gap 10px is off the 4/8/12/16/20 scale |
| `planning/SprintGroup.vue:207` | `.dk-sprint-group-actions` | `display: flex; align-items: center; gap: 6px` | Flex align="center" | stays: flex-shrink; gap 6px is off the 4/8/12/16/20 scale |
| `settings/SettingsModal.vue:133` | `.dk-set-row` | `display: flex; align-items: flex-start; justify-content: space-between; gap: 20px` | Flex align="start" justify="space-between" gap="x-large" | stays: padding |
| `settings/SettingsModal.vue:143` | `.dk-set-row.dk-set-stack` | `flex-direction: column; align-items: stretch; gap: 10px` | (no display: refines a Flex or Grid) | gap 10px is off the 4/8/12/16/20 scale |
| `settings/SettingsModal.vue:154` | `.dk-theme` | `display: flex; gap: 6px` | Flex | gap 6px is off the 4/8/12/16/20 scale |
| `shells/AppBar.vue:47` | `.dk-bar` | `display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 12px` | no primitive gap="default" | stays: flex-shrink, height, padding, background, border-bottom, position, z-index; Grid cannot express `minmax(0, 1fr) auto minmax(0, 1fr)`; align-items: center stays in the class |
| `shells/AppBar.vue:60` | `.dk-bar-start, .dk-bar-end` | `display: flex; align-items: center; gap: 4px` | Flex align="center" gap="x-small" | stays: min-width; selector targets inner markup |
| `shells/AppBar.vue:67` | `.dk-bar-end` | `justify-content: flex-end` | (no display: refines a Flex or Grid) |  |
| `shells/AppBar.vue:70` | `.dk-brand` | `display: inline-flex; align-items: center; gap: 8px` | Flex align="center" gap="small" | stays: margin-left, color, text-decoration, min-width; inline-flex has no primitive |
| `shells/Flex.vue:22` | `.dk-flex` | `display: flex` | Flex |  |
| `shells/LiveStatus.vue:25` | `.dk-live` | `display: inline-grid` | no primitive | stays: place-items, width, height, margin-right, border-radius, background, color, cursor; inline-grid has no primitive; a single centred cell, which `Grid` has no prop for |
| `shells/PageHeader.vue:29` | `.dk-page-header` | `display: flex; align-items: center` | Flex align="center" | stays: flex-shrink, min-width, min-height, padding, box-sizing, background, border-bottom |
| `shells/PageHeader.vue:40` | `.dk-page-header-row` | `display: flex; align-items: center; gap: 8px 12px` | Flex align="center" | stays: flex, min-width; two-value gap `8px 12px` (Flex takes one) |
| `shells/ReadOnlyBadge.vue:21` | `.dk-readonly` | `gap: 5px` | (no display: refines a Flex or Grid) | stays: margin-right, height, padding, border-radius, cursor; gap 5px is off the 4/8/12/16/20 scale |
| `shells/SprintDetails.vue:41` | `.dk-sprint-details` | `display: flex; flex-direction: column; gap: 10px` | Flex direction="column" | gap 10px is off the 4/8/12/16/20 scale |
| `shells/SprintDetails.vue:46` | `.dk-sprint-head` | `display: flex; align-items: center; gap: 8px` | Flex align="center" gap="small" |  |
| `shells/SprintDetails.vue:79` | `.dk-sprint-action` | `justify-content: center` | (no display: refines a Flex or Grid) | stays: margin-top |
| `shells/SprintProgress.vue:34` | `.dk-sprint-progress` | `display: flex; flex-direction: column; gap: 10px` | Flex direction="column" | stays: margin-top; gap 10px is off the 4/8/12/16/20 scale |
| `shells/SprintProgress.vue:60` | `.dk-sprint-numbers` | `display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px 8px` | Flex justify="space-between" wrap | stays: font-size, font-variant-numeric, color; two-value gap `4px 8px` (Flex takes one) |
| `shortcuts/ShortcutsModal.vue:55` | `.dk-keys` | `display: grid; grid-template-columns: 1fr auto; gap: 10px 20px` | no primitive | stays: margin, font-size, color; Grid cannot express `1fr auto`; two-value gap `10px 20px` (Flex takes one) |
| `shortcuts/ShortcutsModal.vue:63` | `.dk-keys dd` | `display: inline-flex; gap: 4px; justify-content: flex-end` | Flex justify="end" gap="x-small" | stays: margin; inline-flex has no primitive; selector targets inner markup |
| `sidebar/Sidebar.vue:99` | `.dk-side.sidebar` | `gap: 2px` | (no display: refines a Flex or Grid) | stays: width, padding, overflow-y; gap 2px is off the 4/8/12/16/20 scale |
| `sidebar/Sidebar.vue:119` | `.dk-fi` | `display: inline-flex` | Flex | stays: width, height, flex-shrink, margin; inline-flex has no primitive |
| `sidebar/Sidebar.vue:157` | `.dk-me` | `display: flex; align-items: center; gap: 10px` | Flex align="center" | stays: width, padding, border, border-radius, background, color, font, text-align, cursor; gap 10px is off the 4/8/12/16/20 scale |
| `sidebar/Sidebar.vue:174` | `.dk-me .txt` | `display: flex; flex-direction: column` | Flex direction="column" | stays: min-width, line-height; selector targets inner markup |
| `ticket/AddDocumentModal.vue:63` | `.dk-kinds` | `display: flex; flex-direction: column; gap: 2px` | Flex direction="column" | stays: padding, margin, border, border-radius, background; gap 2px is off the 4/8/12/16/20 scale |
| `ticket/AddDocumentModal.vue:73` | `.dk-kind-opt` | `display: flex; align-items: center; gap: 9px` | Flex align="center" | stays: padding, border-radius, color, font-size, cursor; gap 9px is off the 4/8/12/16/20 scale |
| `ticket/AddDocumentModal.vue:97` | `.dk-new-kind-row` | `display: flex; align-items: flex-end; gap: 8px` | Flex align="end" gap="small" |  |
| `ticket/BodyEditor.vue:322` | `.dk-toolbar` | `display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px` | Flex align="center" wrap | stays: padding, background, border-bottom, border-radius, animation; two-value gap `4px 10px` (Flex takes one) |
| `ticket/BodyEditor.vue:339` | `.dk-grp` | `display: flex; gap: 2px` | Flex | gap 2px is off the 4/8/12/16/20 scale |
| `ticket/BodyEditor.vue:343` | `.dk-tb` | `display: inline-flex; align-items: center; justify-content: center` | Flex align="center" justify="center" | stays: width, height, padding, border, border-radius, background, color, cursor, transition; inline-flex has no primitive |
| `ticket/BodyEditor.vue:380` | `.dk-seg` | `gap: 2px` | (no display: refines a Flex or Grid) | stays: margin-left, padding, border, border-radius, background; gap 2px is off the 4/8/12/16/20 scale |
| `ticket/BodyEditor.vue:408` | `.dk-linkpop` | `display: flex; flex-wrap: wrap; align-items: center; gap: 6px` | Flex align="center" wrap | stays: position, top, left, width, padding, border, border-radius, background, box-shadow; gap 6px is off the 4/8/12/16/20 scale |
| `ticket/BodyEditor.vue:513` | `.dk-pm :deep(.ProseMirror ul[data-type='taskList'])` | `list-style: none` | (no display: refines a Flex or Grid) List (list reset) | stays: padding-left; selector targets inner markup |
| `ticket/BodyEditor.vue:517` | `.dk-pm :deep(.ProseMirror ul[data-type='taskList'] li)` | `display: flex; align-items: flex-start; gap: 8px` | Flex align="start" gap="small" | ; selector targets inner markup |
| `ticket/BodyEditor.vue:554` | `.dk-foot` | `display: flex; justify-content: flex-end; gap: 8px` | Flex justify="end" gap="small" | stays: padding, border-top |
| `ticket/CommentItem.vue:32` | `.dk-comment` | `display: grid; grid-template-columns: 28px 1fr; gap: 10px` | no primitive | Grid cannot express `28px 1fr`; gap 10px is off the 4/8/12/16/20 scale |
| `ticket/CommentItem.vue:41` | `.dk-comment .who` | `display: flex; gap: 6px; flex-wrap: wrap; align-items: baseline` | Flex align="baseline" wrap | stays: font-size; gap 6px is off the 4/8/12/16/20 scale; selector targets inner markup |
| `ticket/ConflictNotice.vue:71` | `.dk-note-callout .callout-actions` | `flex-wrap: wrap; justify-content: flex-end` | (no display: refines a Flex or Grid) | ; selector targets inner markup |
| `ticket/FieldChip.vue:78` | `.dk-prop` | `display: inline-flex; align-items: center; gap: 5px` | Flex align="center" | stays: min-height, max-width, padding, border, border-radius, background, color, font, font-size, line-height, text-decoration, cursor, transition; inline-flex has no primitive; gap 5px is off the 4/8/12/16/20 scale |
| `ticket/FieldChip.vue:120` | `.dk-prop.dk-labs` | `gap: 4px` | (no display: refines a Flex or Grid) gap="x-small" | stays: padding, border-color |
| `ticket/ItemDetail.vue:264` | `.dk-drawer .drawer-head` | `gap: 6px` | (no display: refines a Flex or Grid) | stays: min-height, flex-shrink, padding; gap 6px is off the 4/8/12/16/20 scale; selector targets inner markup |
| `ticket/ItemDetail.vue:271` | `.dk-dcode` | `display: flex; align-items: center; gap: 2px` | Flex align="center" | stays: font-size, font-weight, color, font-variant-numeric, flex; gap 2px is off the 4/8/12/16/20 scale |
| `ticket/ItemDetail.vue:290` | `.dk-drawer .drawer-body.dk-body-offline` | `display: flex; flex-direction: column` | Flex direction="column" | ; selector targets inner markup |
| `ticket/ItemDetail.vue:300` | `.dk-drawer .kd-sec h5, .dk-drawer .kd-sec :deep(h5)` | `justify-content: flex-start` | (no display: refines a Flex or Grid) | ; selector targets inner markup |
| `ticket/ItemDetail.vue:319` | `.dk-docs` | `display: flex; flex-direction: column; gap: 2px` | Flex direction="column" | gap 2px is off the 4/8/12/16/20 scale |
| `ticket/PriorityMark.vue:26` | `.dk-priority-mark` | `display: inline-flex; align-items: center; gap: 5px` | Flex align="center" | inline-flex has no primitive; gap 5px is off the 4/8/12/16/20 scale |
| `ticket/TicketComments.vue:32` | `.dk-thread` | `display: flex; flex-direction: column; gap: 16px` | Flex direction="column" gap="large" |  |
| `ticket/TicketComments.vue:37` | `.dk-replies` | `display: flex; flex-direction: column; gap: 14px` | Flex direction="column" | stays: grid-column, margin-top, padding-left, border-left; gap 14px is off the 4/8/12/16/20 scale |
| `ticket/TicketLinks.vue:156` | `.dk-links` | `display: flex; flex-direction: column; gap: 12px` | Flex direction="column" gap="default" |  |
| `ticket/TicketLinks.vue:166` | `.dk-link-row` | `display: flex; align-items: center; gap: 2px` | Flex align="center" | stays: margin, border-radius; gap 2px is off the 4/8/12/16/20 scale |
| `ticket/TicketLinks.vue:176` | `.dk-link` | `display: flex; align-items: center; gap: 8px` | Flex align="center" gap="small" | stays: padding, flex, border-radius, color, text-decoration, font-size, min-width |
| `ticket/TicketLinks.vue:193` | `.dk-link-panel` | `display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 8px` | no primitive gap="small" | stays: margin-top; Grid cannot express `auto minmax(0, 1fr) auto`; align-items: center stays in the class |
| `ticket/TicketLinks.vue:205` | `.dk-link-results` | `display: flex; flex-direction: column` | Flex direction="column" | stays: grid-column, border, border-radius, background, padding |
| `ticket/TicketLinks.vue:214` | `.dk-lr` | `display: flex; align-items: center; gap: 8px` | Flex align="center" gap="small" | stays: padding, border-radius, font-size, cursor, min-width |
| `ticket/TicketLinks.vue:239` | `.dk-lr .col` | `display: inline-flex; align-items: center; gap: 6px` | Flex align="center" | stays: font-size, color, flex-shrink; inline-flex has no primitive; gap 6px is off the 4/8/12/16/20 scale; selector targets inner markup |
| `ticket/TicketLinks.vue:281` | `.dk-link .col` | `display: inline-flex; align-items: center; gap: 6px` | Flex align="center" | stays: font-size, color, flex-shrink; inline-flex has no primitive; gap 6px is off the 4/8/12/16/20 scale; selector targets inner markup |
| `ticket/TicketMeta.vue:268` | `.dk-props` | `display: flex; flex-wrap: wrap; gap: 6px` | Flex wrap | stays: margin; gap 6px is off the 4/8/12/16/20 scale |
| `ticket/TicketMeta.vue:277` | `.dk-slot` | `display: inline-flex; align-items: center; justify-content: center` | Flex align="center" justify="center" | stays: width, height, flex-shrink; inline-flex has no primitive |
| `ticket/TicketMeta.vue:325` | `.dk-meta` | `display: flex; flex-wrap: wrap; align-items: center; gap: 2px 7px` | Flex align="center" wrap | stays: margin, font-size, color; two-value gap `2px 7px` (Flex takes one) |
| `ticket/TicketMeta.vue:334` | `.dk-meta > span` | `display: inline-flex; align-items: center; gap: 5px` | Flex align="center" | inline-flex has no primitive; gap 5px is off the 4/8/12/16/20 scale; selector targets inner markup |
| `ticket/TicketMeta.vue:355` | `.dk-pop` | `display: flex; flex-direction: column; gap: 8px` | Flex direction="column" gap="small" | stays: width, max-width |
| `ticket/TicketMeta.vue:375` | `.dk-pop-act` | `display: flex; justify-content: flex-end; gap: 6px` | Flex justify="end" | stays: margin-top; gap 6px is off the 4/8/12/16/20 scale |
| `ticket/TicketMeta.vue:381` | `.dk-labels` | `display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px` | Flex align="center" wrap | two-value gap `4px 6px` (Flex takes one) |
| `ticket/TicketMeta.vue:387` | `.dk-chip` | `gap: 2px` | (no display: refines a Flex or Grid) | stays: height, padding-right; gap 2px is off the 4/8/12/16/20 scale |
| `ticket/TicketMeta.vue:392` | `.dk-chip-x` | `display: inline-flex; align-items: center; justify-content: center` | Flex align="center" justify="center" | stays: width, height, padding, border, border-radius, background, color, cursor, opacity; inline-flex has no primitive |
| `ticket/TicketOffline.vue:16` | `.dk-offline` | `display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px` | Flex direction="column" align="center" justify="center" gap="small" | stays: flex, min-height, text-align |
| `ticket/TypeGlyph.vue:17` | `.dk-type` | `display: inline-flex` | Flex | stays: color; inline-flex has no primitive |
| `layouts/default.vue:41` | `.dk-app` | `display: flex; flex-direction: column` | Flex direction="column" | stays: height, min-width |
| `layouts/default.vue:49` | `.dk-body` | `display: flex` | Flex | stays: position, flex, min-height, overflow |
| `layouts/default.vue:56` | `.dk-main` | `display: flex; flex-direction: column` | Flex direction="column" | stays: flex, min-width, container |

### Classes that duplicate an atom

75 rules in 21 files restyle an element an atom in `controls/` already draws, through a class selector or `:deep()`. Each rule overrides the atom from outside, so the atom needs a prop or a variant, or the markup stops using the atom's class. The `.input` and `.textarea` font-size and height overrides (10 rules) point to one `size` prop on `TextField` and `TextArea` (DEV-0104). The `.dialog`, `.backdrop` and `.dialog-body` overrides (16 rules, plus `web/src/styles/app.css:90` to `:95`, `:141` and `:148`) point to `Modal` size and animation props and to `ModalBody` (DEV-0105). Classes with no atom yet: `.badge`, `.select`, `.tab`, `.bar`, `.dock-panel`, `.drawer-head`, `.drawer-body`. The audited templates also use 85 distinct vendored Imago class names directly (the most common are `status-dot` 8 times in 7 files, `badge` 7 in 6, `sr-only` 8 in 6, `s16` 8 in 5, `dialog-body` 5 in 5, `grabber` 4 in 4, `callout` 4 in 3), so each is either an atom's class or a molecule's own class once DEV-0106 moves the vendored rules into the atoms.

| File:line | Selector | Atom classes | Atom | Declarations |
|---|---|---|---|---|
| `board/BoardToolbar.vue:76` | `.dk-filters :deep(.btn), .dk-clear` | `.btn` | .btn | flex-shrink |
| `board/BoardToolbar.vue:101` | `.dk-filters :deep(.btn), .dk-clear` | `.btn` | .btn | min-height |
| `board/FilterPopover.vue:40` | `.dk-fbtn .badge` | `.badge` | .badge | margin-left |
| `board/KanbanColumn.vue:123` | `.dk-board-wrap .kcol-head .btn .i` | `.btn` | .btn | transition |
| `board/KanbanColumn.vue:126` | `.dk-board-wrap .kcol.collapsed .kcol-head .btn .i` | `.btn` | .btn | transform |
| `board/NewTicketModal.vue:117` | `.dk-form .select` | `.select` | .select | display,align-items,gap,padding-right,text-align |
| `board/NewTicketModal.vue:134` | `.dk-form .input, .dk-form .select` | `.input .select` | .input; .select | font-size |
| `command/CommandPaletteDialog.vue:137` | `.backdrop.dk-palette` | `.backdrop` | .backdrop | align-items,padding,background |
| `command/CommandPaletteDialog.vue:142` | `.dk-palette :deep(.dialog.palette)` | `.dialog` | .dialog | max-width,animation,transform-origin |
| `command/CommandPaletteDialog.vue:148` | `.backdrop.dk-leaving :deep(.dialog)` | `.backdrop .dialog` | .backdrop; .dialog | animation |
| `command/CommandPaletteDialog.vue:151` | `.dk-palette :deep(.dialog-head .field-text input)` | `.dialog-head .field-text` | .dialog-head; .field-text | font-size |
| `command/CommandPaletteDialog.vue:171` | `.dk-palette .palette-row .meta .kbd` | `.kbd` | .kbd | height,font-size |
| `command/CommandPaletteDialog.vue:207` | `.backdrop.dk-palette` | `.backdrop` | .backdrop | padding |
| `command/CommandPaletteDialog.vue:210` | `.dk-palette :deep(.dialog-head .field-text input)` | `.dialog-head .field-text` | .dialog-head; .field-text | font-size |
| `command/CommandPaletteDialog.vue:219` | `.dk-palette :deep(.dialog-foot)` | `.dialog-foot` | .dialog-foot | display |
| `command/CommandPaletteTrigger.vue:59` | `.dk-command .kbd` | `.kbd` | .kbd | height,font-size,color |
| `command/CommandPaletteTrigger.vue:70` | `.dk-command .kbd` | `.kbd` | .kbd | display |
| `document/DocumentDrawer.vue:128` | `.dk-document-drawer.dock-panel` | `.dock-panel` | .dock-panel | position,top,bottom,left,width,z-index |
| `document/DocumentDrawer.vue:136` | `.dk-document-drawer.cover.dock-panel` | `.dock-panel` | .dock-panel | left,right,width,z-index,box-shadow |
| `document/DocumentDrawer.vue:324` | `.dk-document-drawer.cover.dock-panel` | `.dock-panel` | .dock-panel | border-left,border-radius,box-shadow |
| `planning/PlanningMainWindow.vue:134` | `.dk-planning-header .dk-filter-text.field-text` | `.field-text` | .field-text | flex,width,min-width,margin-left,height,box-sizing |
| `planning/PlanningMainWindow.vue:153` | `.dk-planning-plan .kbd` | `.kbd` | .kbd | margin-left,border-color,background,color |
| `planning/PlanningMainWindow.vue:160` | `.dk-planning-plan .kbd` | `.kbd` | .kbd | display |
| `planning/PlanningMainWindow.vue:171` | `.dk-planning-header .dk-filter-text.field-text` | `.field-text` | .field-text | order,flex,margin,height |
| `planning/PlanningMainWindow.vue:244` | `.dk-planning-closed-toggle .badge` | `.badge` | .badge | font-family |
| `planning/SprintDialog.vue:93` | `.dk-sprint-form :deep(.input), .dk-sprint-form :deep(.textarea)` | `.input .textarea` | .input; .textarea | font-size |
| `planning/SprintGroup.vue:213` | `.dk-sprint-group-actions .btn[aria-disabled='true']` | `.btn` | .btn | opacity,cursor |
| `planning/SprintGroup.vue:217` | `.dk-sprint-group-actions .btn[aria-disabled='true']::before` | `.btn` | .btn | display |
| `settings/SettingsModal.vue:106` | `.dk-settings :deep(.dialog)` | `.dialog` | .dialog | max-width,max-height |
| `settings/SettingsModal.vue:110` | `.dk-settings .dialog-body` | `.dialog-body` | .dialog-body | padding,color |
| `settings/SettingsModal.vue:158` | `.dk-theme .btn` | `.btn` | .btn | flex,border-color |
| `settings/SettingsModal.vue:162` | `.dk-theme .btn[aria-pressed='true']` | `.btn` | .btn | border-color |
| `settings/SettingsModal.vue:170` | `.dk-settings :deep(.dialog)` | `.dialog` | .dialog | max-height |
| `settings/SettingsModal.vue:173` | `.backdrop.dk-settings:not(.dk-leaving) :deep(.dialog)` | `.backdrop .dialog` | .backdrop; .dialog | animation |
| `settings/SettingsModal.vue:176` | `.backdrop.dk-settings.dk-leaving :deep(.dialog)` | `.backdrop .dialog` | .backdrop; .dialog | animation |
| `settings/SettingsModal.vue:179` | `.dk-settings .dialog-body` | `.dialog-body` | .dialog-body | padding |
| `settings/SettingsModal.vue:185` | `.dk-theme .btn` | `.btn` | .btn | min-height |
| `shells/SprintProgress.vue:44` | `.dk-sprint-track .bar` | `.bar` | .bar | display,height |
| `shells/SprintProgress.vue:48` | `.dk-sprint-track .bar > span` | `.bar` | .bar | background |
| `shortcuts/ShortcutsModal.vue:52` | `.dk-keys-group :deep(.section-label)` | `.section-label` | .section-label | margin |
| `shortcuts/ShortcutsModal.vue:78` | `.dk-shortcuts :deep(.dialog)` | `.dialog` | .dialog | max-height |
| `shortcuts/ShortcutsModal.vue:81` | `.backdrop.dk-shortcuts:not(.dk-leaving) :deep(.dialog)` | `.backdrop .dialog` | .backdrop; .dialog | animation |
| `shortcuts/ShortcutsModal.vue:84` | `.backdrop.dk-shortcuts.dk-leaving :deep(.dialog)` | `.backdrop .dialog` | .backdrop; .dialog | animation |
| `sidebar/Sidebar.vue:108` | `.dk-side :deep(.section-label)` | `.section-label` | .section-label | padding |
| `ticket/AddDocumentModal.vue:102` | `.dk-new-kind-row :deep(.field)` | `.field` | .field | flex,min-width |
| `ticket/AddDocumentModal.vue:107` | `.dk-new-kind-row :deep(.input), .dk-new-kind-row :deep(.btn)` | `.input .btn` | .input; .btn | height |
| `ticket/AddDocumentModal.vue:112` | `.dk-new-kind-row :deep(.input)` | `.input` | .input | font-size |
| `ticket/BodyEditor.vue:388` | `.dk-seg .tab` | `.tab` | .tab | padding,border,border-radius,margin,font-size |
| `ticket/BodyEditor.vue:395` | `.dk-seg .tab:hover` | `.tab` | .tab | background,color |
| `ticket/BodyEditor.vue:399` | `.dk-seg .tab[aria-selected='true']` | `.tab` | .tab | background,color,box-shadow |
| `ticket/BodyEditor.vue:404` | `.dk-seg .tab:focus-visible` | `.tab` | .tab | outline,outline-offset |
| `ticket/BodyEditor.vue:423` | `.dk-linkpop .field` | `.field` | .field | flex |
| `ticket/BodyEditor.vue:426` | `.dk-linkpop :deep(.input)` | `.input` | .input | min-width |
| `ticket/BodyEditor.vue:568` | `.dk-linkpop :deep(.input)` | `.input` | .input | font-size |
| `ticket/CommentItem.vue:37` | `.dk-comment .avatar` | `.avatar` | .avatar | width,height |
| `ticket/ItemDetail.vue:209` | `.dk-drawer.dock-panel` | `.dock-panel` | .dock-panel | position,top,right,bottom,width,z-index,box-shadow |
| `ticket/ItemDetail.vue:223` | `.dk-drawer.dock-panel::after` | `.dock-panel` | .dock-panel | content,position,top,bottom,left,width,background,box-shadow |
| `ticket/ItemDetail.vue:264` | `.dk-drawer .drawer-head` | `.drawer-head` | .drawer-head | min-height,flex-shrink,gap,padding |
| `ticket/ItemDetail.vue:286` | `.dk-drawer .drawer-body` | `.drawer-body` | .drawer-body | --dk-body-padding-top,padding |
| `ticket/ItemDetail.vue:290` | `.dk-drawer .drawer-body.dk-body-offline` | `.drawer-body` | .drawer-body | display,flex-direction |
| `ticket/ItemDetail.vue:325` | `.dk-outline + .drawer-body` | `.drawer-body` | .drawer-body | padding-left |
| `ticket/ItemDetail.vue:335` | `.dk-drawer.dock-panel` | `.dock-panel` | .dock-panel | position,top,left,right,bottom,width,height,z-index,border-left,border-top,border-radius,box-shadow |
| `ticket/ItemDetail.vue:355` | `.dk-drawer :deep(.dk-resize-handle), .dk-drawer.dock-panel::after` | `.dock-panel` | .dock-panel | display |
| `ticket/ItemDetail.vue:368` | `.dk-drawer .drawer-head` | `.drawer-head` | .drawer-head | min-height |
| `ticket/ItemDetail.vue:371` | `.dk-drawer .drawer-body` | `.drawer-body` | .drawer-body | --dk-body-padding-top,padding |
| `ticket/TicketLinks.vue:261` | `.dk-link-panel :deep(.input)` | `.input` | .input | font-size |
| `ticket/TicketMeta.vue:310` | `.dk-props .avatar` | `.avatar` | .avatar | width,height,font-size,box-shadow |
| `ticket/TicketMeta.vue:316` | `.dk-props .avatar :deep(.i)` | `.avatar` | .avatar | width,height |
| `ticket/TicketMeta.vue:339` | `.dk-meta .avatar` | `.avatar` | .avatar | width,height,font-size,box-shadow |
| `ticket/TicketMeta.vue:345` | `.dk-meta .avatar :deep(.i)` | `.avatar` | .avatar | width,height |
| `ticket/TicketMeta.vue:372` | `.dk-pop :deep(.input)` | `.input` | .input | width |
| `ticket/TicketTitle.vue:87` | `.kd-title :deep(.field)` | `.field` | .field | width,margin |
| `ticket/TicketTitle.vue:91` | `.kd-title :deep(.input)` | `.input` | .input | font |
| `ticket/TicketTitle.vue:94` | `.kd-title :deep(.field-hint)` | `.field-hint` | .field-hint | margin,font-size,color |
| `ticket/TicketTitle.vue:100` | `.kd-title :deep(.input)` | `.input` | .input | font-size |

Call-site rewrites onto atoms that exist (no new component):

- `Banner` replaces the raw `callout` markup at `ticket/ItemDetail.vue:144`, `ticket/ConflictNotice.vue:25` and `:44`, and `ticket/BodyEditor.vue:172`. `Banner` already has an `actions` slot (`ConflictNotice` has up to three buttons) and needs an `inset` variant (`ticket/ConflictNotice.vue:61`) and a `role` choice: it fixes `role="alert"`, and `ticket/ConflictNotice.vue:25` and `ticket/BodyEditor.vue:172` use `role="status"`.
- `info-note` at `document/DocumentDrawer.vue:109` and `ticket/CliHint.vue:6` is a second banner shape; fold it into `Banner` as a `variant` or `compact` prop, or build `InfoNote` once.
- `Avatar` absorbs the `v-if="handle" ... v-else nobody` pair at `planning/PlanningRow.vue:65`, `ticket/TicketMeta.vue:124`, `sidebar/Sidebar.vue:84` and `containers/DropMenu.vue:106`: it renders the nobody face when `handle` is empty.
- `Kbd` replaces the raw `kbd` class at `controls/SearchInput.vue:52` (an atomic file, DEV-0104).
- `Button` takes the `:deep(.btn)` height and flex overrides at `board/BoardToolbar.vue:76` and `:101`, `settings/SettingsModal.vue:158`, `:162`, `:185`, `ticket/AddDocumentModal.vue:107` through a `size` prop and a `pressed` state; the segmented theme control at `settings/SettingsModal.vue:48` is a `ButtonGroup` (no atom today).
- `Tabs` for `ticket/BodyEditor.vue:135` (`tablist`, `role="tab"`, `.dk-seg .tab` rules at `:388`, `:395`, `:399`, `:404`): the guide's `Tabs` family (`components.md`, text part and markup part) is the atom.

### Repeated markup

24 components. The ticket column follows one rule: call sites inside one ticket's folders go to that ticket; call sites that cross tickets go to DEV-0106, which blocks the others. Names use whole words and `Vuetify` prop vocabulary where one applies.

| Component | Folder and tier | Props and slots | Call sites | Ticket |
|---|---|---|---|---|
| `SheetGrabber` | `containers/`, atom | none; `aria-hidden` built in | `sidebar/Sidebar.vue:37`, `shells/SprintChip.vue:67`, `document/DocumentDrawer.vue:65` and `ticket/ItemDetail.vue:104` (the last two lack `aria-hidden`), `containers/DropMenu.vue:80`; rule `styles/imago-components.css:483`; overrides `Sidebar.vue:105,226`, `DocumentDrawer.vue:177,332`, `ItemDetail.vue:260,359`, `SprintChip.vue:116`, `DropMenu.vue:228` | DEV-0106 |
| `StatusDot` and `ColumnStatus` | `feedback/` atom; `board/` domain molecule | `StatusDot` prop `color`; `ColumnStatus` prop `column`, draws the dot and `columnTitle` | `sidebar/Sidebar.vue:68`, `planning/PlanningRow.vue:57`, `command/CommandPaletteDialog.vue:114`, `ticket/TicketLinks.vue:82` and `:144`, `board/NewTicketModal.vue:81`, `ticket/TicketMeta.vue:111`, `board/KanbanColumn.vue:45`, `containers/DropMenu.vue:110` | DEV-0106 |
| `Badge` | `feedback/`, atom | prop `variant` (soft); default slot | `shells/AppBar.vue:32`, `shells/ReadOnlyBadge.vue:11`, `board/FilterPopover.vue:32`, `shells/SprintDetails.vue:29`, `planning/PlanningMainWindow.vue:103`, `planning/SprintGroup.vue:70` and `:71`, `containers/DropMenu.vue:115` and `:151`, `feedback/ConfirmDialog.vue:37`; restyles `FilterPopover.vue:40`, `PlanningMainWindow.vue:244` | DEV-0106 |
| `VisuallyHidden` | `controls/`, atom | prop `tag`; default slot | `board/KanbanCard.vue:40,44`, `planning/PlanningRow.vue:62`, `planning/SprintGroup.vue:89`, `ticket/TicketTitle.vue:54`, `ticket/FieldChip.vue:28,32`, `shells/LiveRegion.vue:8` | DEV-0106 |
| `CloseButton` | `controls/`, atom | prop `label`, `size`; `Button` attributes pass through | `ticket/ItemDetail.vue:130`, `document/DocumentDrawer.vue:93`, `ticket/TicketLinks.vue:86`, `ticket/TicketMeta.vue:242`, `controls/Modal.vue:51`, `controls/SearchInput.vue:50` | DEV-0106 |
| `OverflowButton` | `controls/`, atom | props `label`, `expanded`; sets `aria-haspopup="menu"` | `planning/PlanningRow.vue:72`, `planning/SprintGroup.vue:102`, `ticket/TicketMenu.vue:39` | DEV-0106 |
| `AvatarLabel` | `controls/`, molecule | props `handle`, `name`, `size`; nobody fallback in `Avatar` | `sidebar/Sidebar.vue:84` to `:91`, `ticket/TicketMeta.vue:124` and `:175`, `ticket/CommentItem.vue:17` (the ones that draw a label; `planning/PlanningRow.vue:65` and `board/KanbanCard.vue:47` draw the avatar alone, so they use `Avatar`) | DEV-0106 |
| `SelectButton` | `controls/`, atom | props `label`, `expanded`, `value`; slot `default` | `board/NewTicketModal.vue:72`, `ticket/TicketLinks.vue:104`; rules `NewTicketModal.vue:117,134` | DEV-0106 |
| `EmptyState` | `containers/`, molecule | props `title`, `text`; slots `art`, `actions` | `planning/PlanningMainWindow.vue:70` and `:78`, `ticket/ItemDetail.vue:138` | DEV-0106 |
| `EmptyMessage` (replaces `ticket/SectionEmpty.vue`) | `feedback/`, molecule | default slot; slot `icon` | `command/CommandPaletteDialog.vue:85,118,121`, `board/KanbanColumn.vue:64`, `planning/PlanningRows.vue:37`, `ticket/SectionEmpty.vue:2` (used at `TicketLinks.vue:73`, `ItemDetail.vue:172`), `ticket/TicketLinks.vue:148`, `feedback/ConfirmDialog.vue:55` | DEV-0106 |
| `DrawerHeader` and `DrawerBody` (parts of `DrawerPanel`) | `shells/`, molecule | slots `default`; `DrawerBody` exposes its scroller | `ticket/ItemDetail.vue:105` to `:133` and `:136`, `document/DocumentDrawer.vue:66` to `:103` and `:105`; rules `ItemDetail.vue:264,286,290,325,368,371` | DEV-0106 |
| `Popover` | `containers/`, molecule | props `open`, `top`, `left`, `above`, `arrow`, `max-height`; default slot; sets one `data-popover` attribute for the JavaScript below | `shells/SprintChip.vue:47` to `:54`, `ticket/TicketMeta.vue:188` to `:197`, `ticket/BodyEditor.vue:155` (`dk-linkpop`) | DEV-0106 |
| `KeyCombo` | `controls/`, molecule | prop `keys` (strings, with `mod`, `then`, `to` tokens) | `command/CommandPaletteDialog.vue:78` to `:82`, `shortcuts/ShortcutsModal.vue:33` to `:37` | DEV-0106 |
| `LabelChip` | `ticket/`, domain molecule | prop `label`; `removable`; emits `remove` | `board/KanbanCard.vue:33`, `ticket/TicketMeta.vue:146` and `:240` | DEV-0106 |
| `TicketLine` | `ticket/`, domain molecule | prop `ticket`; slot `end` (type glyph, code, title, `ColumnStatus`) | `ticket/TicketLinks.vue:77` and `:140`, `command/CommandPaletteDialog.vue:93` to `:114`, `planning/PlanningRow.vue:53` to `:59` | DEV-0106 |
| `SectionHeader` | `ticket/`, domain molecule | props `title`, `count`; slot `actions` | `ticket/ItemDetail.vue:157` and `:175`, `ticket/TicketLinks.vue:57` | DEV-0107 |
| `RelativeTime` | `controls/`, molecule | prop `iso` (draws `time`, `datetime`, formatted `title`) | `ticket/CommentItem.vue:21`, `ticket/TicketMeta.vue:176` and `:179` | DEV-0107 |
| `KeyHint` | `controls/`, molecule | slot `keys`; default slot label | `command/CommandPaletteDialog.vue:126` to `:129` (4 times) | DEV-0108 |
| `HighlightedText` | `controls/`, molecule | prop `parts` (`{ text, mark }`) | `command/CommandPaletteDialog.vue:74`, `:103`, `:109` | DEV-0108 |
| `DescriptionList`, `DescriptionTerm`, `DescriptionDetails` | `containers/`, family | `DescriptionList` prop `columns`; terms and details take slots | `settings/SettingsModal.vue:80` to `:94`, `shortcuts/ShortcutsModal.vue:29` to `:40` | DEV-0109 |
| `SettingsSection` | `settings/`, domain molecule | props `title`, `text`; default slot is the card | `settings/SettingsModal.vue:39`, `:63`, `:75` | DEV-0109 |
| `NavRow` | `sidebar/`, domain molecule | props `to`, `href`, `active`, `disabled`, `count`; slot `icon` | `sidebar/Sidebar.vue:39`, `:48`, `:59`, `:74` (and the `dk-count` spans at `:46`, `:70`) | DEV-0109 |
| `PlanningGroupHeader` | `planning/`, domain molecule | props `id`, `title`, `collapsed`, `controls`; slots `sub`, `actions`, `hint` | `planning/SprintGroup.vue:55` to `:76`, `planning/BacklogGroup.vue:32` to `:52` (also the two identical `-sub` rules at `SprintGroup.vue:179` and `BacklogGroup.vue:101`) | DEV-0109 |
| `CountStat` | `board/`, domain molecule | props `count`, `label`; slot `icon` (icon, count, hidden text) | `board/KanbanCard.vue:38` to `:41` and `:42` to `:45` | DEV-0110 |

Repeated structure with no new component: the form stack and two-column row in `board/NewTicketModal.vue:33` and `:43`, `planning/SprintDialog.vue:46` and `:56`, and the kind list in `ticket/AddDocumentModal.vue` are `ModalBody tag="form"` over a `Flex direction="column"` and a `Grid columns="2"` (their `14px` gap is off the scale). The `dk-pop-act` button row repeated 3 times in `ticket/TicketMeta.vue` (`:213`, `:231`, `:256`) is a `Flex justify="end" gap="small"`.

### Classes read from JavaScript and global CSS

A rename in a component ticket must update each reference below, or the focus handling, drag and drop and outline code stops finding its element. Where the markup moves to a primitive or atom, give the element a `data-` attribute and select on that, as `data-row`, `data-code` and `data-chevron` already do. 7 test files in `web/tests/` also query the rendered DOM by class (27 lines: `useCoverFocus`, `PageHeader`, `usePlanningSortable`, `KanbanColumn`, `SettingsModal`, `useDrawerStack`, `usePlanningMotion`), and 6 more build fixture markup with component classes (`usePlanningNavigation`, `useHints`, `useDrawerShortcuts`, `useEditorKit`, `useOutline`, `useShortcutsGo`).

| Reference | What it reads | Component | Ticket |
|---|---|---|---|
| `composables/useSidebar.js:49` `.dk-side a, .dk-side button`; `:53` `.dk-side` | focus into and out of the sidebar | `sidebar/Sidebar.vue` | DEV-0109 |
| `composables/useSidebar.js:55` `.dk-bar button[aria-label="Toggle sidebar"]` | the app bar's toggle | `shells/AppBar.vue:22` | DEV-0106 |
| `composables/usePlanningNavigation.js:21,29`; `usePlanningMotion.js:27,29,30,63`; `usePlanningSortable.js:12,38,39,94,97,98,99,100` | `.dk-planning-row`, `.dk-planning-row-actions`, and the classes `dk-planning-arrived`, `-lifted`, `-line`, `-chosen`, `-origin` added from script; style `planning/PlanningRows.vue:59` `.dk-planning-line > *` | `planning/PlanningRow.vue`, `PlanningRows.vue` | DEV-0109 |
| `composables/useBodyEditor.js:170` `.dk-src`, `:239` `.dk-editable`, `:355,357,381` `.dk-tb`, `:188` class `dk-md`, `:365,381` `[role="tab"]` | editor focus and the toolbar's roving focus | `ticket/BodyEditor.vue` | DEV-0107 |
| `composables/useTicketLinks.js:46,47,50` `.dk-links`, `.dk-unlink` | focus after an unlink | `ticket/TicketLinks.vue` | DEV-0107 |
| `composables/useTitleEdit.js:67` `.dk-notice` | blur into the conflict notice | `ticket/ConflictNotice.vue` | DEV-0107 |
| `composables/useTicketFields.js:190,193` classes `dk-overdue`, `dk-labs` | tone class per field chip | `ticket/TicketMeta.vue`, `FieldChip.vue` | DEV-0107 |
| `composables/useOutline.js:35` `.dk-thread` | outline label for comments | `ticket/TicketComments.vue` | DEV-0107 |
| `composables/useOutline.js:30,56` `.dk-md` | headings inside rendered Markdown | `document/Markdown.vue` | DEV-0108 |
| `composables/useMarkdown.js:144,193,201` classes `dk-inert-link`, `mermaid`, `dk-diagram-note` created in script | styled by `:deep()` in `Markdown.vue` | `document/Markdown.vue` | DEV-0108 |
| `composables/useCoverFocus.js:16` `.dk-ticket-view`; `:20` `h2.dk-document-title` | focus between the ticket and the document drawer | `ticket/ItemDetail.vue`, `document/DocumentDrawer.vue` | DEV-0107 and DEV-0108 together |
| `composables/useBoardScroll.js:19,27,54,71,75,76,82,85`; `useCardMoveKeys.js:54,65` | `.kcard`, `.kcol`, `.kcol:not(.collapsed)`, `.dk-drawer` (`:27`, the drawer is in DEV-0107) | `board/KanbanCard.vue`, `KanbanColumn.vue` | DEV-0110 |
| `composables/useLaneSortable.js:60,61,62` classes `dk-ghost`, `dk-chosen`, `dk-drag`; `styles/app.css:117,123,126,131,135` | drag state on a card's list item | `board/KanbanCard.vue` | DEV-0110 |
| `composables/useFocusTrap.js:25`; `useEscapeClose.js:11`; `useShortcuts.js:75`; `useDrawerShortcuts.js:88` | `.dk-menu`, `.dk-pop`, `.dk-linkpop` (open popover or menu) | `containers/DropMenu.vue`, `ticket/TicketMeta.vue`, `ticket/BodyEditor.vue` | DEV-0106 (the `Popover` `data-popover` attribute) |
| `composables/useDropMenu.js:117,121` `.mi` | menu items | `containers/DropMenu.vue` | DEV-0106 |
| `composables/useDrawerStack.js:145,157,225` `document.body` class `dk-resizing`; `styles/app.css:20` `body.dk-resizing` | resize state | `controls/ResizeHandle.vue`, `shells/DrawerPanel.vue` | DEV-0106 |
| `composables/useEditorKit.js:28,30`; `useHints.js:31`; `styles/app.css:107,111` `.dk-hint` | template hint HTML made at runtime | `ticket/BodyEditor.vue`, `document/Markdown.vue` | DEV-0107 and DEV-0108 together |
| `styles/app.css:90` to `:95` `.backdrop.dk-shortcuts .dialog`, `.dk-palette .dialog.palette`, `.backdrop.dk-settings .dialog`; `:98` to `:101` `.dk-copy .i`, `.dk-document-swap-*`, `.dk-outline-pop` | reduced-motion overrides that name three modals, the outline and the copy button | `shortcuts/`, `command/`, `settings/`, `document/OutlineRail.vue`, `controls/CopyButton.vue` | DEV-0109, DEV-0108, DEV-0106 |
| `styles/app.css:141` `.dialog-body`; `:148` and `:149` `.dialog:has(form) .input, .dialog-foot .btn`; `:153,157` `.field:has(:required) > .field-label` | modal body, form-modal heights, required marker | `controls/Modal.vue` and the field atoms | DEV-0105 and DEV-0104 |
| `styles/imago-components.css:483` `.bottom-sheet .grabber` | the sheet grabber | `containers/DropMenu.vue` | DEV-0106 |
| `.dk-fi` restyled from molecules: `sidebar/Sidebar.vue:119`, `planning/PlanningMainWindow.vue:253`; defined by the illustrations | illustration inline display | `illustrations/` | DEV-0106 |

The vendored classes `kcard`, `kcol`, `nav-row`, `popover`, `mi`, `menu-panel`, `dialog` and `status-dot` are read by script and drawn from `imago-components.css`, so the rename in DEV-0106 and the later tickets moves script and CSS together.

### Per ticket

#### DEV-0104

- Raw elements: 0 (atomic folder). `no-unstyled-class`: 0.
- Atoms to build: `ControlLabel`, `ControlField`, `ControlErrorMessages`, `ControlGroup` and the rebuilt text controls, as scoped. Give `TextField` and `TextArea` a `size` prop: 10 molecule rules override `.input` or `.textarea` size (`board/NewTicketModal.vue:134`, `planning/SprintDialog.vue:93`, `ticket/AddDocumentModal.vue:107,112`, `ticket/BodyEditor.vue:426,568`, `ticket/TicketLinks.vue:261`, `ticket/TicketMeta.vue:372`, `ticket/TicketTitle.vue:91,100`), and 8 rules override `.field`, `.field-label` or `.field-hint` (`ticket/TicketTitle.vue:87,94`, `ticket/AddDocumentModal.vue:102`, `ticket/BodyEditor.vue:423`, `command/CommandPaletteDialog.vue:151,210`, `planning/PlanningMainWindow.vue:134,171`).
- Call sites that use the atoms once built: `board/NewTicketModal.vue:58` (`div.field` and `span.field-label`), `ticket/TicketMeta.vue:238` (`span.field-label`).
- References to update: `styles/app.css:153` and `:157` (required marker, `:has(:required)`), `:148` and `:149` (`.input` and button height in form modals).
- Estimate: 8 holds. `SelectButton` and the other new atoms from the repeated-markup table go to the new shared-components ticket under DEV-0106.

#### DEV-0105

- Raw elements: 0 in the atomic `Modal`. The 7 dialog components' markup: 5 raw `class="dialog-body"` call sites (`settings/SettingsModal.vue:38`, `shortcuts/ShortcutsModal.vue:21`, `ticket/AddDocumentModal.vue:16`, `planning/SprintDialog.vue:46`, `board/NewTicketModal.vue:33`); the last two are `form` elements, so `ModalBody` takes `tag="form"`.
- Classes to drop: the 16 `.dialog`, `.backdrop`, `.dialog-head`, `.dialog-foot` and `.dialog-body` overrides in the molecules (`command/CommandPaletteDialog.vue:137,142,148,151,207,210,219`, `settings/SettingsModal.vue:106,110,170,173,176,179`, `shortcuts/ShortcutsModal.vue:78,81,84`): size, `flush` and animation become `Modal` props (`size`, `flush`, a `no-animation` or motion variant), and `backdrop-class` and `dialog-class` stop naming `dk-settings`, `dk-shortcuts`, `dk-palette`.
- References to update: `styles/app.css:90` to `:95` (three modal classes in the reduced-motion block), `:141` (`.dialog-body`), `:148` and `:149` (`.dialog:has(form)`).
- Estimate: 5 holds.

#### DEV-0106

- Raw elements by rule: 29 `vue/no-restricted-html-elements` (shells 25, `layouts/default.vue` 4), all layout kind; 7 unreported (`h1` 1, `h2` 1, `p` 3, `b` 2 in shells). `no-unstyled-class`: 9. `no-global-component-class`: 0. `import-direction`: 3 (`shells/AppBar.vue`).
- Primitive-duplicating classes to drop (17 rules: 12 `Flex`, 2 `Grid`, 3 that refine an atom): `shells/AppBar.vue:47,60,67,70` (`:47` is a 3-column grid with `minmax`, stays in the class), `shells/PageHeader.vue:29,40`, `shells/SprintDetails.vue:41,46`, `shells/SprintProgress.vue:34,60`, `shells/LiveStatus.vue:25` (`inline-grid`), `shells/SprintDetails.vue:79`, `shells/ReadOnlyBadge.vue:21`, `layouts/default.vue:41,49,56`, `shells/Flex.vue:22`. Off-scale gaps: 5 of the 17.
- Atom-restyling rules: 2 (`shells/SprintProgress.vue:44,48`, the `.bar`).
- Components to build: the 15 shared entries marked DEV-0106 in the repeated-markup table (`SheetGrabber`, `StatusDot` with `ColumnStatus`, `Badge`, `VisuallyHidden`, `CloseButton`, `OverflowButton`, `AvatarLabel`, `SelectButton`, `EmptyState`, `EmptyMessage`, `DrawerHeader` with `DrawerBody`, `Popover`, `KeyCombo`, `LabelChip`, `TicketLine`), plus the `Banner` `inset` variant and `role` choice, a `ProgressBar` for `shells/SprintProgress.vue:44`, and the move of every vendored Imago rule into those atoms.
- Use: `Flex` for `AppBar`, `PageHeader`, `SprintDetails`, `SprintProgress`, `layouts/default.vue` (`Block tag="main"`); `Badge` for `shells/AppBar.vue:32`, `shells/ReadOnlyBadge.vue:11`, `shells/SprintDetails.vue:29`; `SheetGrabber` for `shells/SprintChip.vue:67`; `Popover` for `shells/SprintChip.vue:47`; `VisuallyHidden` for `shells/LiveRegion.vue:8`.
- References to update: `composables/useSidebar.js:55` (AppBar label), `useFocusTrap.js:25`, `useEscapeClose.js:11`, `useShortcuts.js:75`, `useDrawerShortcuts.js:88`, `useDropMenu.js:117,121`, `useDrawerStack.js:145,157,225` with `styles/app.css:20`, `styles/imago-components.css:483`, `styles/app.css:98` to `:101`, and the `Flex` callers at `sidebar/Sidebar.vue:38,58` (`as` to `tag`).
- Estimate: 8 is too small. The ticket now holds 15 shared components with their specs, the move of the vendored stylesheet into the controls (274 `class-name-prefix` reports in `controls/` and `animations/`), and the shells and layout migration. Suggest 13, which means split: DEV-0106a "Build the shared atoms and molecules" (the 15 components, the `Banner` and `Avatar` changes, 8) and DEV-0106b "Migrate controls, shells and layouts" (the existing scope, 8). Total 16.

#### DEV-0107

- Raw elements by rule: 102 `vue/no-restricted-html-elements` (layout `div` 54, `span` 48), 0 list, 0 table, 0 form; 26 unreported (`p` 12, `h5` 3, `em` 3, `time` 3, `code` 2, `b` 2, `h2` 1). `no-unstyled-class`: 39. `no-shared-class`: 5. `no-global-component-class`: 2.
- Heaviest files: `ticket/TicketMeta.vue` 27, `ticket/BodyEditor.vue` 17, `ticket/ItemDetail.vue` 15, `ticket/TicketLinks.vue` 14, `ticket/ConflictNotice.vue` 9.
- Primitive-duplicating classes to drop: 43 rules (34 `Flex`, 2 `Grid`, 7 that refine an atom), 23 with off-scale or two-value gaps. Notable: `ticket/TicketMeta.vue:268,325,334,355,375,381`, `ticket/TicketLinks.vue:156,166,176,193,205,214,239,281`, `ticket/BodyEditor.vue:322,339,408,554`, `ticket/ItemDetail.vue:271,290,319`, `ticket/AddDocumentModal.vue:63,73,97`. `ticket/CommentItem.vue:32` and `ticket/TicketLinks.vue:193` are grids `Grid` cannot express. 9 rules use `inline-flex`.
- Atom-restyling rules to drop: 31 (`.input` 8, `.drawer-head`, `.drawer-body` and `.dock-panel` 10, `.tab` 4, `.avatar` 5, `.field*` 4). Use the `size` prop on `TextField`, `DrawerHeader` and `DrawerBody`, `Tabs`, and an `Avatar` `size`.
- Components to build: `SectionHeader`, `RelativeTime`. Use: `ColumnStatus` (`TicketMeta.vue:111`, `TicketLinks.vue:82,144`), `TicketLine` (`TicketLinks.vue:77,140`), `LabelChip` (`TicketMeta.vue:146,240`), `CloseButton` (`ItemDetail.vue:130`, `TicketLinks.vue:86`, `TicketMeta.vue:242`), `OverflowButton` (`TicketMenu.vue:39`), `AvatarLabel` (`TicketMeta.vue:124,175`, `CommentItem.vue:17`), `Popover` (`TicketMeta.vue:188`, `BodyEditor.vue:155`), `EmptyState` (`ItemDetail.vue:138`), `EmptyMessage` (`SectionEmpty.vue`, `TicketLinks.vue:148`), `Banner` (`ItemDetail.vue:144`, `ConflictNotice.vue:25,44`, `BodyEditor.vue:172`), `SelectButton` (`TicketLinks.vue:104`), `Tabs` (`BodyEditor.vue:135`), `SheetGrabber` (`ItemDetail.vue:104`), `VisuallyHidden`.
- References to update: `useBodyEditor.js:170,188,239,355,357,365,381`, `useTicketLinks.js:46,47,50`, `useTitleEdit.js:67`, `useTicketFields.js:190,193`, `useOutline.js:35`, `useBoardScroll.js:27` (`.dk-drawer`), `useCoverFocus.js:16`, `useEditorKit.js:28,30`, `useHints.js:31`, `styles/app.css:107,111`.
- Estimate: 8 is too small. 102 elements, 43 layout rules and 31 atom rules are 1.5 to 3 times any other ticket. Suggest 13, which means split: DEV-0107a "Migrate the drawer and field components" (`ItemDetail`, `TicketMeta`, `FieldChip`, `TicketTitle`, `TicketMenu`, `TicketOffline`, `TypeGlyph`, `PriorityMark`; about 52 raw elements, 8) and DEV-0107b "Migrate the body, links, comments and notices" (`BodyEditor`, `TicketLinks`, `TicketComments`, `CommentItem`, `ConflictNotice`, `AddDocumentModal`, `CliHint`, `SectionEmpty`; about 50 raw elements, 8). Total 16.

#### DEV-0108

- Raw elements by rule: 41 `vue/no-restricted-html-elements` (`document/` 21, `command/` 20), all layout kind; 7 unreported (`mark` 3, `p` 2, `h2` 1, `b` 1). `no-unstyled-class`: 18 (`document/` 10, `command/` 8). `no-shared-class`: 3.
- Primitive-duplicating classes to drop: 15 rules (13 `Flex`, 2 that refine an atom), 10 with off-scale gaps, among them `document/OutlineRail.vue:54,64,93,123,133`, `document/DocSection.vue:50,65`, `document/DocumentDrawer.vue:170,180,190`, `command/CommandPaletteTrigger.vue:21,48`, `command/CommandPaletteDialog.vue:137,165,190`. `document/Markdown.vue:89,105` style third-party output through `:deep()` and stay.
- Atom-restyling rules to drop: 13 (`.kbd` 3, `.dialog` and `.backdrop` and `.dialog-head` 7 in `CommandPaletteDialog.vue`, `.dock-panel` 3 in `DocumentDrawer.vue`).
- Components to build: `KeyHint`, `HighlightedText`. Use: `KeyCombo` (`CommandPaletteDialog.vue:78`), `TicketLine` (`:93`), `ColumnStatus` (`:114`), `EmptyMessage` (`:85,118,121`), `DrawerHeader` and `DrawerBody` (`DocumentDrawer.vue:66,105`), `SheetGrabber` (`DocumentDrawer.vue:65`), `CloseButton` (`DocumentDrawer.vue:93`), `Banner` or `InfoNote` (`DocumentDrawer.vue:109`), `ModalBody` and the `Modal` size props (`CommandPaletteDialog.vue`).
- References to update: `useOutline.js:30,56` (`.dk-md`), `useMarkdown.js:144,193,201`, `useCoverFocus.js:20` (`h2.dk-document-title`), `styles/app.css:90` to `:95`, `:98` to `:101`, `:107`, `:111`.
- Estimate: 8 holds.

#### DEV-0109

- Raw elements by rule: 75 `vue/no-restricted-html-elements` (`planning/` 50: 39 layout and 11 list; `sidebar/` 10; `settings/` 12; `shortcuts/` 3); 32 unreported (`settings/` 18: `code` 5, `dd` 5, `dt` 4, `p` 3, `dl` 1; `planning/` 8; `sidebar/` 3; `shortcuts/` 3). `no-unstyled-class`: 25 (`planning/` 18, `sidebar/` 3, `settings/` 3, `shortcuts/` 1). `no-shared-class`: 4. `no-global-component-class`: 3.
- Primitive-duplicating classes to drop: 28 rules (21 `Flex`, 3 `Grid`, 4 that refine an atom), 14 with off-scale or two-value gaps. Lists: `planning/PlanningMainWindow.vue:195` and `planning/PlanningRows.vue:76` become `List`. Grids `Grid` cannot express: `planning/PlanningRow.vue:109,127`, `shortcuts/ShortcutsModal.vue:55`. Equal grid: `planning/SprintDialog.vue:87` (`Grid columns="2"`). 8 rules use `inline-flex`, mostly in `planning/PlanningRow.vue:140,171,181,185`.
- Atom-restyling rules to drop: 22 (`.btn` 5 in `settings/SettingsModal.vue` and `planning/SprintGroup.vue`, `.dialog` and `.backdrop` and `.dialog-body` 9 in `settings/` and `shortcuts/`, `.field-text` 2, `.kbd` 2, `.badge` 1, `.section-label` 2, `.input` 1).
- Components to build: `DescriptionList` family, `SettingsSection`, `NavRow`, `PlanningGroupHeader`. Use: `ColumnStatus` (`Sidebar.vue:68`, `PlanningRow.vue:57`), `Badge` (`PlanningMainWindow.vue:103`, `SprintGroup.vue:70,71`), `OverflowButton` (`PlanningRow.vue:72`, `SprintGroup.vue:102`), `AvatarLabel` (`Sidebar.vue:84`), `Avatar` (`PlanningRow.vue:65`), `SheetGrabber` (`Sidebar.vue:37`), `EmptyState` (`PlanningMainWindow.vue:70,78`), `EmptyMessage` (`PlanningRows.vue:37`), `KeyCombo` (`ShortcutsModal.vue:33`), `ModalBody` (`SettingsModal.vue:38`, `ShortcutsModal.vue:21`, `SprintDialog.vue:46`), `VisuallyHidden` (`PlanningRow.vue:62`, `SprintGroup.vue:89`).
- References to update: `useSidebar.js:49,53`, `usePlanningNavigation.js:21,29`, `usePlanningMotion.js:27,29,30,63`, `usePlanningSortable.js:12,38,39,94,97,98,99,100`, `planning/PlanningRows.vue:59`, `styles/app.css:90` to `:95` (settings and shortcuts modal classes).
- Estimate: 8 holds, at the upper edge. If `planning/` grows past its list, split `planning/` (50 raw elements, 18 unstyled) from `sidebar/`, `settings/` and `shortcuts/`.

#### DEV-0110

- Raw elements by rule: 39 `vue/no-restricted-html-elements` (layout: `span` 21, `div` 16, `section` 1, `form` 1), 2 unreported (`p` 1, `h4` 1). `no-unstyled-class`: 25 (`KanbanCard.vue` 10, `KanbanColumn.vue` 6, `NewTicketModal.vue` 4). `no-global-component-class`: 4. `animations/` has 0 raw elements and no template layout; its 2 `class-name-prefix` reports are in `FadeTransition.vue`.
- Primitive-duplicating classes to drop: 8 rules (7 `Flex`, 1 `Grid`), 4 with off-scale gaps: `board/BoardToolbar.vue:46,55,66`, `board/KanbanBoard.vue:57`, `board/KanbanColumn.vue:102`, `board/NewTicketModal.vue:104,112,117`. `NewTicketModal.vue:112` is `Grid columns="2"`.
- Atom-restyling rules to drop: 7 (`.btn` at `BoardToolbar.vue:76,101` and `KanbanColumn.vue:123,126`, `.badge` at `FilterPopover.vue:40`, `.select` and `.input` at `NewTicketModal.vue:117,134`).
- Components to build: `CountStat`. Use: `ColumnStatus` (`KanbanColumn.vue:45`, `NewTicketModal.vue:81`), `LabelChip` (`KanbanCard.vue:33`), `Avatar` (`KanbanCard.vue:47`), `Badge` (`FilterPopover.vue:32`), `EmptyMessage` (`KanbanColumn.vue:64`), `SelectButton` (`NewTicketModal.vue:72`), `VisuallyHidden` (`KanbanCard.vue:40,44`), `ModalBody tag="form"` (`NewTicketModal.vue:33`), `Flex tag="section"` for `KanbanColumn.vue:43`.
- References to update: `useBoardScroll.js:19,54,71,75,76,82,85`, `useCardMoveKeys.js:54,65`, `useLaneSortable.js:60,61,62` with `styles/app.css:117,123,126,131,135` (`kcard`, `kcol`, `dk-ghost`, `dk-chosen`, `dk-drag`). The `kcard` and `kcol` classes are vendored Imago rules, so the rename and the script selectors move in one change (`data-code`, `data-column` already exist).
- Estimate: 5 holds.

### Decisions (2026-11-04)

- Off-scale gaps round to the nearest step of the gap scale (`x-small` 4px, `small` 8px, `default` 12px, `large` 16px, `x-large` 20px), the way the sidebar's 2px became `x-small`, and a tie rounds up. It is a visible change, so each migration ticket shows the user a before and after of the screens it changes for approval before the change is built. A two-value gap becomes nested `Flex` elements.
- Native text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a` stay native, as the guide allows. `dl`, `dt` and `dd` go through the `DescriptionList` family, `time` through `RelativeTime`, and `b` and `mark` through the components that already render them (`HighlightedText` for `mark`).
- `Flex` gets an `inline` boolean prop for the 21 `inline-flex` rules, and `Grid` a `template` prop for an explicit `grid-template-columns` (the grids with unequal columns), so no molecule class keeps layout CSS. Both are built in DEV-0117 and noted for `codrasil/coding`.
- DEV-0106 and DEV-0107, each audit-estimated at 13, are split. DEV-0117 "Build the shared molecule components" (8) builds the components that several folders use, plus `Flex` `inline`, `Grid` `template` and the `Banner` `inset` and `role` change, and converts no call sites. DEV-0106 keeps the migration of `controls/`, `shells/` and `layouts/` (8) and converts its own call sites. DEV-0107 keeps the drawer and field components (`ItemDetail`, `TicketMeta`, `FieldChip`, `TicketTitle`, `TicketMenu`, `TicketOffline`, `TypeGlyph`, `PriorityMark`; 8), and DEV-0118 "Migrate the ticket body, links, comments and notices to the class and layout rules" (8) takes `BodyEditor`, `TicketLinks`, `TicketComments`, `CommentItem`, `ConflictNotice`, `AddDocumentModal`, `CliHint` and `SectionEmpty`.

### Notes for codrasil/coding

- `Flex` `inline`: 21 `inline-flex` rules in the audited components need an inline flex container, and the guide's `Flex` is block-level only.
- `Grid` `template`: grids with unequal columns (`auto minmax(0, 1fr) auto`, `1fr auto`, `28px 1fr`) need an explicit `grid-template-columns`, and `Grid` takes only 1 to 12 equal columns.
- `TableCell` `scope` without `colgroup` and `rowgroup`: the table family has `scope` on `TableCell` and no `colgroup` or `rowgroup` part to scope against.
- The gap scale has no 2px or 6px step, and 2px (12 rules) and 6px (15 rules) are the most common off-scale gaps in `web/`.
- `jsconfig.json` without `maxNodeModuleJsDepth`: a project that imports an untyped package gets its minified source type-checked (the first scratch run reported errors from `node_modules/sortablejs/Sortable.min.js`).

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
| DEV-0117 | Build the shared molecule components | The 15 shared components with the audit's corrections (`SheetGrabber`, `StatusDot` with `ColumnStatus`, `Badge`, `VisuallyHidden`, `CloseButton`, `OverflowButton`, `AvatarLabel`, `SelectButton`, `EmptyState`, `EmptyMessage`, `DrawerHeader` with `DrawerBody`, `Popover`, `KeyCombo`, `LabelChip`, `TicketLine`), `Flex` `inline`, `Grid` `template`, `Banner` `inset` and `role`. Builds components, converts no call sites. | 8 | 9, 10, 11 |
| 12 | Migrate controls, shells and layouts to the class and layout rules | Prefix and spell out classes, compose primitives, move vendored Imago rules into the controls, scope the styles, document props and emits with JSDoc; enable the rules for those folders. | 8 | 9, 10, 11 |
| 13 | Migrate the ticket drawer and field components to the class and layout rules | `ItemDetail`, `TicketMeta`, `FieldChip`, `TicketTitle`, `TicketMenu`, `TicketOffline`, `TypeGlyph`, `PriorityMark`; 243 class reports and 52 raw elements; props and emits JSDoc; enable the rules for those files. | 8 | 12, DEV-0117 |
| DEV-0118 | Migrate the ticket body, links, comments and notices to the class and layout rules | `BodyEditor`, `TicketLinks`, `TicketComments`, `CommentItem`, `ConflictNotice`, `AddDocumentModal`, `CliHint`, `SectionEmpty`; 50 raw elements; split from row 13. | 8 | 12, DEV-0117 |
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
