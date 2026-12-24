# Formatting and Linting

Five tools check a project against this guide: Prettier formats it, ESLint checks the code with the guide's custom rules, the TypeScript compiler checks the types that JSDoc declares, Stylelint checks the CSS, and cspell checks spelling. The config builds on the [JavaScript guide's config](../javascript/linting.md), which has no Vue in it. This page gives each config in full, as the working copy from a scratch Vue project that passes `npm run lint`, and explains what Vue adds. The `eslint/` rules are written for both languages, so a TypeScript project copies the same folder, as the [TypeScript guide](https://github.com/codrasil/coding/blob/17fcc51d36c722799ea3e7f4c91e2444dffc13c2/typescript/linting.md) describes.

## Semicolons

### Every statement ends with a semicolon
**Priority:** Essential · **Enforced by:** Prettier (`"semi": true`)

Each statement ends with an explicit semicolon. A reader sees where a statement stops without knowing the rules of automatic semicolon insertion, and a line that starts with `(` or `[` cannot join the line above it by accident. It is also Prettier's default and the habit of TypeScript and most JavaScript code. The Vue documentation omits them, but the formatter writes them either way, so the choice costs nobody anything.

<details><summary>Bad</summary>

```js
import { ref } from 'vue'

const isShown = ref(true)

/**
 * Shares the sidebar visibility across components.
 *
 * @returns {{ isShown: import('vue').Ref<boolean>, toggle: () => void }} Whether the sidebar is shown, and a
 * function that flips it.
 */
export const useSidebarToggle = () => {
  const toggle = () => {
    isShown.value = !isShown.value
  }

  return { isShown, toggle }
}
```
</details>

<details><summary>Good</summary>

```js
import { ref } from 'vue';

const isShown = ref(true);

/**
 * Shares the sidebar visibility across components.
 *
 * @returns {{ isShown: import('vue').Ref<boolean>, toggle: () => void }} Whether the sidebar is shown, and a
 * function that flips it.
 */
export const useSidebarToggle = () => {
  const toggle = () => {
    isShown.value = !isShown.value;
  };

  return { isShown, toggle };
};
```
</details>

## Prettier

Prettier sets the layout: quotes, semicolons, line width, trailing commas and indentation. `eslint-config-prettier` switches off every ESLint rule that would argue with it, so the two tools never disagree. The config is the one in the [JavaScript guide](../javascript/linting.md#prettier), and `.prettierignore` adds `types`, the folder that `vue-tsc --declaration --emitDeclarationOnly --outDir types` writes when a project inspects how its JSDoc reaches the editor.

`.prettierrc.json`:

```json
{
  "semi": true,
  "singleQuote": true,
  "printWidth": 120,
  "trailingComma": "all",
  "tabWidth": 2
}
```

`.prettierignore`:

```
dist
node_modules
package-lock.json
types
```

## ESLint

`eslint.config.js` is a flat config. It starts from the ESLint and `eslint-plugin-vue` recommended sets, applies the guide's rules to `src/`, and adds the JavaScript guide's rule blocks for `.js` and `.vue` files alike, which its [ESLint section](../javascript/linting.md#eslint) explains. The `local` plugin in `eslint/plugin.js` registers the thirteen custom rules, which are in [The local rules](#the-local-rules). The same rule files are TypeScript-aware and identical to the ones in the [TypeScript guide](https://github.com/codrasil/coding/blob/17fcc51d36c722799ea3e7f4c91e2444dffc13c2/typescript/linting.md#the-local-rules), so a project that moves to TypeScript keeps the folder.

Vue adds these to the JavaScript config:

- **`flat/recommended` of `eslint-plugin-vue`** and a `src/**/*.{js,vue}` block with the Vue rules and the guide's import rules.
- **The `local` rules**, each applied to the folders it checks.
- **`extensionImports`** is the JavaScript guide's pattern with `vue` added, so `@/components/controls/Button.vue` needs its extension like a `.js` import. The patterns are repeated in the `composables/` and `api/` block, because each block for `no-restricted-imports` replaces the earlier one.
- **A second `jsdoc/require-jsdoc` block for `.vue` files.** With `publicOnly`, the rule skips everything in `<script setup>`, because a `<script setup>` exports nothing. The `.vue` block repeats the rule without `publicOnly`, with arrow and function requirements off, and names two `contexts` selectors: each `defineProps` key, which includes the keys a component writes beside its factory spread, and the `defineEmits` declaration. A spread is not a key, so the shared keys keep their comments in the factory and the component documents only its own keys, and the defaults a component passes to a factory are values for keys the factory already documents. See [JSDoc](jsdoc.md).
- **`globals.node`** applies to `*.config.js` and `eslint/**`. Source files get `globals.browser`.

`eslint.config.js`:

```js
import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import jsdoc from 'eslint-plugin-jsdoc';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';
import local from './eslint/plugin.js';

const parentImports = { group: ['../**'], message: 'Import across folders with the @/ alias.' };
const extensionImports = {
  regex: '^(\\.{1,2}/|@/).*(?<!\\.(js|vue|css|json))$',
  message: 'Write the file extension: .js, .vue, .css or .json.',
};
const apiImports = { group: ['@/api/*'], message: 'Only composables call the API; reach it through a composable.' };

const exportedFunctions = [
  'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression',
  'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > FunctionExpression',
  'ExportNamedDeclaration > FunctionDeclaration',
];

export default [
  { ignores: ['dist/**', 'node_modules/**'] },
  js.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    plugins: { local },
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser } },
  },
  {
    files: ['*.config.js', 'eslint/**'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ['src/**/*.{js,vue}'],
    rules: {
      'vue/multi-word-component-names': 'off',
      'vue/no-reserved-component-names': [
        'error',
        { disallowVueBuiltInComponents: true, disallowVue3BuiltInComponents: true, htmlElementCaseSensitive: true },
      ],
      'vue/block-order': ['error', { order: ['script', 'template', 'style'] }],
      'vue/attributes-order': [
        'error',
        {
          order: [
            'DEFINITION',
            'LIST_RENDERING',
            'CONDITIONALS',
            'RENDER_MODIFIERS',
            'GLOBAL',
            ['UNIQUE', 'SLOT'],
            'TWO_WAY_BINDING',
            'OTHER_DIRECTIVES',
            'ATTR_DYNAMIC',
            ['ATTR_STATIC', 'ATTR_SHORTHAND_BOOL'],
            'CONTENT',
            'EVENTS',
          ],
          alphabetical: true,
        },
      ],
      'vue/component-api-style': ['error', ['script-setup']],
      'vue/define-macros-order': 'error',
      'vue/no-v-html': 'error',
      'local/folder-structure': 'error',
      'no-restricted-imports': ['error', { patterns: [parentImports, apiImports, extensionImports] }],
    },
  },
  {
    files: ['src/composables/**/*.js', 'src/api/**/*.js'],
    rules: { 'no-restricted-imports': ['error', { patterns: [parentImports, extensionImports] }] },
  },
  {
    files: ['src/**/*.vue'],
    rules: {
      'local/no-littering': 'error',
      'local/class-name-prefix': 'error',
      'local/no-global-component-class': 'error',
      'local/no-own-surface': 'error',
      'local/no-shared-class': 'error',
      'local/import-direction': 'error',
      'local/props-from-factory': 'error',
    },
  },
  { files: ['src/composables/**/*.js'], rules: { 'local/composable-shape': 'error' } },
  { files: ['src/props/**/*.js'], rules: { 'local/props-shape': 'error' } },
  { files: ['src/components/icons/**/*.vue'], rules: { 'local/icon-shape': 'error' } },
  {
    files: ['src/**/*.vue'],
    ignores: [
      'src/components/{containers,controls,feedback,display,images,selection,animations,icons,illustrations}/**',
    ],
    rules: {
      'local/no-unstyled-class': 'error',
      'vue/no-restricted-html-elements': [
        'error',
        {
          element: ['div', 'span', 'section', 'article', 'aside', 'nav', 'header', 'footer', 'main', 'form'],
          message: 'Use Flex, Grid or Block from components/containers/, and pass the element as tag.',
        },
        {
          element: ['table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td'],
          message: 'Use PlainTable and its parts, or DataTable, from components/display/.',
        },
        { element: ['ul', 'ol', 'li'], message: 'Use List and ListItem from components/containers/.' },
        { element: ['fieldset', 'legend'], message: 'Use ControlGroup from components/controls/.' },
        {
          element: ['button', 'input', 'select', 'textarea', 'label'],
          message: 'Use a control from components/controls/.',
        },
      ],
    },
  },
  {
    files: [
      'src/components/{containers,controls,feedback,display,images,selection,animations,icons,illustrations}/**/*.vue',
    ],
    rules: { 'local/molecule-elements': 'error' },
  },
  {
    ...jsdoc.configs['flat/recommended'],
    files: ['src/**/*.{js,vue}'],
  },
  {
    files: ['src/**/*.{js,vue}'],
    settings: { jsdoc: { mode: 'typescript' } },
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        {
          publicOnly: true,
          require: { ArrowFunctionExpression: true, FunctionExpression: true },
        },
      ],
      'jsdoc/check-tag-names': 'error',
      'jsdoc/check-types': 'error',
      'jsdoc/require-param': ['error', { contexts: exportedFunctions }],
      'jsdoc/require-returns': ['error', { contexts: exportedFunctions }],
      'jsdoc/require-hyphen-before-param-description': ['error', 'always'],
      'jsdoc/tag-lines': ['error', 'never', { startLines: 1 }],
      'no-restricted-syntax': [
        'error',
        { selector: 'ClassDeclaration', message: 'Write functions, not classes.' },
        { selector: 'ClassExpression', message: 'Write functions, not classes.' },
        { selector: 'ThisExpression', message: 'Avoid this; close over the values instead.' },
      ],
    },
  },
  {
    files: ['src/**/*.{js,vue}'],
    rules: {
      'prefer-const': 'error',
      'no-var': 'error',
      'func-style': ['error', 'expression'],
      'prefer-arrow-callback': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-template': 'error',
      'no-else-return': 'error',
      'no-nested-ternary': 'error',
      'object-shorthand': 'error',
      'no-throw-literal': 'error',
      'prefer-promise-reject-errors': 'error',
      'sort-imports': ['error', { ignoreDeclarationSort: true }],
      camelcase: 'error',
      'line-comment-position': ['error', { position: 'above' }],
      'no-warning-comments': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    // publicOnly skips everything in <script setup>, which exports nothing, so components list the macro contexts.
    files: ['src/**/*.vue'],
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        {
          require: { ArrowFunctionExpression: false, FunctionExpression: false, FunctionDeclaration: false },
          contexts: [
            'CallExpression[callee.name="defineProps"] > ObjectExpression > Property',
            'VariableDeclaration:has(VariableDeclarator > CallExpression[callee.name="defineEmits"])',
          ],
        },
      ],
    },
  },
  prettier,
  // eslint-config-prettier turns curly off, so it is set again after it.
  {
    files: ['src/**/*.{js,vue}'],
    rules: { curly: ['error', 'multi-line'] },
  },
];
```

The two blocks cover files that do not overlap. Outside the generic folders, `vue/no-restricted-html-elements` reports the layout, grouping, table, list and control elements, and `local/no-unstyled-class` reports a class that no scoped selector names. Inside the generic folders, a component's tier comes from its imports, so `local/molecule-elements` reports the same elements only in a file that imports another `.vue` component. A file that imports none is an atom and renders them freely.

`eslint/plugin.js`:

```js
import classNamePrefix from './rules/class-name-prefix.js';
import composableShape from './rules/composable-shape.js';
import folderStructure from './rules/folder-structure.js';
import iconShape from './rules/icon-shape.js';
import importDirection from './rules/import-direction.js';
import moleculeElements from './rules/molecule-elements.js';
import noGlobalComponentClass from './rules/no-global-component-class.js';
import noLittering from './rules/no-littering.js';
import noOwnSurface from './rules/no-own-surface.js';
import noSharedClass from './rules/no-shared-class.js';
import noUnstyledClass from './rules/no-unstyled-class.js';
import propsFromFactory from './rules/props-from-factory.js';
import propsShape from './rules/props-shape.js';

export default {
  meta: { name: 'local' },
  rules: {
    'class-name-prefix': classNamePrefix,
    'composable-shape': composableShape,
    'folder-structure': folderStructure,
    'icon-shape': iconShape,
    'import-direction': importDirection,
    'molecule-elements': moleculeElements,
    'no-global-component-class': noGlobalComponentClass,
    'no-littering': noLittering,
    'no-own-surface': noOwnSurface,
    'no-shared-class': noSharedClass,
    'no-unstyled-class': noUnstyledClass,
    'props-from-factory': propsFromFactory,
    'props-shape': propsShape,
  },
};
```

### What the config turns on

The JavaScript rules apply to `.js` and `.vue` files under `src/`, and the [JavaScript guide](../javascript/linting.md#what-the-config-turns-on) lists them. This table lists what Vue adds.

| Rule | Where it applies | What it does | Explained in |
|---|---|---|---|
| `js.configs.recommended` and `flat/recommended` of `eslint-plugin-vue` | every file | The baseline sets, which include `vue/require-prop-types` and `vue/require-default-prop` | [Components](components.md) |
| `vue/multi-word-component-names` set to `off` | `src/**/*.{js,vue}` | Allows single-word component names such as `Button.vue` | [Vue Style Guide Overrides](overrides.md) |
| `vue/no-reserved-component-names` | `src/**/*.{js,vue}` | Reports a component named like an HTML element or a Vue built-in | [Components](components.md) |
| `vue/block-order` | `src/**/*.{js,vue}` | Script, then template, then style | [Components](components.md) |
| `vue/attributes-order` | `src/**/*.{js,vue}` | One order for the attributes on a template tag, alphabetical within each group; replaces the order `flat/recommended` sets | [Components](components.md#attributes-come-in-one-order) |
| `vue/component-api-style` | `src/**/*.{js,vue}` | Only `<script setup>` | [Components](components.md) |
| `vue/define-macros-order` | `src/**/*.{js,vue}` | `defineProps` and `defineEmits` first | [Components](components.md) |
| `vue/no-v-html` | `src/**/*.{js,vue}` | Reports `v-html` | [Components](components.md) |
| `local/folder-structure` | `src/**/*.{js,vue}` | Reports a file outside the allowed folders and names | [Project Structure](structure.md) |
| `no-restricted-imports`, parent folders | `src/**/*.{js,vue}` | Reports a `../` import; use `@/` | [Project Structure](structure.md) |
| `no-restricted-imports`, extensions | `src/**/*.{js,vue}` | Reports a relative or `@/` import without `.js`, `.vue`, `.css` or `.json` | [Project Structure](structure.md) |
| `no-restricted-imports`, `@/api/*` | `src/**/*.{js,vue}` except `composables/` and `api/` | Reports an import of `api/` outside the composables | [API Layer](api.md) |
| `local/no-littering` | `src/**/*.vue` | Keeps `<script setup>` to wiring | [Principles](principles.md) |
| `local/class-name-prefix` | `src/**/*.vue` | Reports a class that does not start with its component's name | [Styling](styling.md) |
| `local/no-global-component-class` | `src/**/*.vue` | Reports a class a component renders and `src/styles/app.css` styles | [Styling](styling.md) |
| `local/no-own-surface` | `src/**/*.vue` | Reports a scoped style rule that sets a background with a border or a radius, in a component that imports another component, outside `Sheet.vue` | [Project Structure](structure.md#a-components-tier-is-read-as-material-and-its-folder-comes-from-its-purpose) |
| `local/no-shared-class` | `src/**/*.vue` | Reports a class that starts with another component's name | [Styling](styling.md) |
| `local/no-unstyled-class` | `src/**/*.vue` except the generic folders | Reports a class that the component's own `<style scoped>` does not name | [Styling](styling.md) |
| `local/import-direction` | `src/**/*.vue` | A shared component imports only from the folders its tier allows | [Project Structure](structure.md) |
| `local/composable-shape` | `src/composables/**/*.js` | One `useX` export per file | [Composables](composables.md) |
| `local/props-shape` | `src/props/**/*.js` | One `make<Name>Props` per file, at most one parameter, no reactive state | [Project Structure](structure.md) |
| `local/props-from-factory` | `src/**/*.vue` | Reports a `defineProps` key that a factory in `props/` declares | [Project Structure](structure.md#props-holds-shared-prop-declarations) |
| `local/icon-shape` | `src/components/icons/**/*.vue` | One decorative `<svg>` painted with `currentColor` | [Icons](icons.md) |
| `vue/no-restricted-html-elements` | `src/**/*.vue` except the generic folders | Reports layout, grouping, table, list and form elements; use the primitives in `containers/` and the controls | [Components](components.md) |
| `local/molecule-elements` | the generic folders (`containers/`, `controls/`, `feedback/`, `display/`, `images/`, `selection/`, `animations/`, `icons/` and `illustrations/`) | Reports layout, grouping, table, list and control elements in a file that imports a `.vue` component | [Components](components.md) |
| `jsdoc/require-jsdoc`, `.vue` block | `src/**/*.vue` | A block on each `defineProps` key and on the `defineEmits` declaration | [JSDoc](jsdoc.md) |
| `eslint-config-prettier` | every file | Turns off the rules that overlap with Prettier | this page |

## The local rules

Each rule is a plain ESLint rule file with a spec next to it. The spec uses ESLint's `RuleTester` on top of Node's built-in test runner, so `npm run lint:rules` needs no extra dependency. The files are TypeScript-aware and identical to the ones in a TypeScript project, which the [TypeScript guide's page](https://github.com/codrasil/coding/blob/17fcc51d36c722799ea3e7f4c91e2444dffc13c2/typescript/linting.md#the-local-rules) describes: they accept `.ts` names, and the three class rules read a `<script lang="ts">` block when `@typescript-eslint/parser` is installed. `class-name-prefix`, `no-global-component-class`, `no-shared-class` and `no-unstyled-class` share the helpers in `eslint/classes.js`, which is below with them, and `no-own-surface` reads the scoped styles with the `parseCss` and `resolved` helpers it exports. The rule messages point at `docs/wiki/coding/vue/…`, where the repository's `install.sh` copies the guide, and a project that keeps the guide elsewhere sets the `guide` option of the six rules that take it: `local/class-name-prefix`, `local/no-shared-class`, `local/no-unstyled-class`, `local/no-own-surface`, `local/import-direction` and `local/props-from-factory`.

### `local/folder-structure`

Reports a `.js` or `.vue` file under `src/` (and a `.ts` file in a TypeScript project, as the [TypeScript guide](https://github.com/codrasil/coding/blob/17fcc51d36c722799ea3e7f4c91e2444dffc13c2/typescript/README.md) describes) whose path matches none of the allowed patterns: the root files, `api/` modules, `composables/useX.js`, `props/makeXProps.js`, `directives/`, `pages/`, `layouts/` and `components/<folder>/<Name>.vue`. It reads the path only. It does not read the file, check what a folder contains, or look at other file types such as CSS.

<details><summary>folder-structure.js</summary>

```js
// Every file under src/ is in one of the folders the style guide allows, named the way that folder names files.
const ALLOWED = [
  /^(main\.[jt]s|App\.vue|router\.[jt]s|preferences\.[jt]s)$/,
  /^api\/[a-z][A-Za-z0-9]*\.[jt]s$/,
  /^composables\/use[A-Z][A-Za-z0-9]*\.[jt]s$/,
  /^props\/make[A-Z][A-Za-z0-9]*Props\.[jt]s$/,
  /^directives\/[a-z][A-Za-z0-9]*\.[jt]s$/,
  /^pages\/([a-z0-9-]+\/)*([a-z0-9-]+|\[[a-z][A-Za-z0-9]*\])\.vue$/,
  /^layouts\/[a-z0-9-]+\.vue$/,
  /^components\/[a-z][a-z0-9-]*\/[A-Z][A-Za-z0-9]*\.vue$/,
];

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Keep src/ to the folders the style guide allows' },
    schema: [],
    messages: { place: '{{ path }} is outside the folders and names the style guide allows (Project Structure).' },
  },
  create(context) {
    return {
      Program(node) {
        const path = context.filename.replaceAll('\\', '/');
        const at = path.lastIndexOf('/src/');
        if (at < 0) return;
        const rel = path.slice(at + 5);
        if (!ALLOWED.some((re) => re.test(rel)))
          context.report({ node, messageId: 'place', data: { path: `src/${rel}` } });
      },
    };
  },
};
```
</details>

<details><summary>folder-structure.test.js</summary>

```js
import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import rule from './folder-structure.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } });
const file = (path) => ({ filename: `/app/src/${path}`, code: 'export {};' });
const bad = (path) => ({ ...file(path), errors: [{ messageId: 'place' }] });

tester.run('folder-structure', rule, {
  valid: [
    file('main.js'),
    file('App.vue'),
    file('router.js'),
    file('preferences.js'),
    file('api/tickets.js'),
    file('composables/useSidebar.js'),
    file('main.ts'),
    file('router.ts'),
    file('preferences.ts'),
    file('api/tickets.ts'),
    file('composables/useSidebar.ts'),
    file('props/makeControlProps.js'),
    file('props/makeControlProps.ts'),
    file('directives/autofocus.ts'),
    file('directives/autofocus.js'),
    file('pages/board/[code].vue'),
    file('pages/not-found.vue'),
    file('layouts/default.vue'),
    file('components/controls/Button.vue'),
    file('components/icons/IconSearch.vue'),
  ],
  invalid: [
    bad('lib/dates.js'),
    bad('utils/format.js'),
    bad('api.js'),
    bad('components/Button.vue'),
    bad('components/controls/button.vue'),
    bad('components/Controls/Button.vue'),
    bad('pages/Board.vue'),
    bad('composables/sidebar.js'),
    bad('composables/sidebar.ts'),
    bad('lib/dates.ts'),
    bad('api.ts'),
    bad('main.tsx'),
    bad('api/Tickets.ts'),
    bad('composables/use-sidebar.ts'),
    bad('props/control.js'),
    bad('props/useControlProps.js'),
  ],
});
```
</details>

### `local/composable-shape`

Reports a file in `composables/` that is not named `useX.js`, and a file that exports anything other than one named export called `useX`. A default export, a second export and `export *` are all reported. A type export does not count as a second export.

<details><summary>composable-shape.js</summary>

```js
import { basename } from 'node:path';

// composables/useX.js (or useX.ts) exports one named function, useX, and nothing else. Type exports do not count.
export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'One composable per file, exported by name' },
    schema: [],
    messages: {
      name: 'A composable file is named useX.js or useX.ts.',
      exports: 'A composable file exports one named function, {{ name }}, and nothing else.',
    },
  },
  create(context) {
    return {
      Program(node) {
        const file = basename(context.filename);
        if (!/^use[A-Z][A-Za-z0-9]*\.[jt]s$/.test(file)) {
          context.report({ node, messageId: 'name' });
          return;
        }
        const name = file.slice(0, -3);
        const exported = [];
        for (const s of node.body) {
          if (s.type === 'ExportDefaultDeclaration') exported.push('default');
          if (s.type === 'ExportAllDeclaration') exported.push('*');
          if (s.type !== 'ExportNamedDeclaration' || s.exportKind === 'type') continue;
          if (s.declaration?.type === 'FunctionDeclaration' || s.declaration?.type === 'ClassDeclaration')
            exported.push(s.declaration.id.name);
          if (s.declaration?.type === 'VariableDeclaration')
            exported.push(...s.declaration.declarations.map((d) => d.id.name ?? '(pattern)'));
          for (const spec of s.specifiers) if (spec.exportKind !== 'type') exported.push(spec.exported.name);
        }
        if (exported.length !== 1 || exported[0] !== name)
          context.report({ node, messageId: 'exports', data: { name } });
      },
    };
  },
};
```
</details>

<details><summary>composable-shape.test.js</summary>

```js
import { describe, it } from 'node:test';
import { createRequire } from 'node:module';
import { RuleTester } from 'eslint';
import rule from './composable-shape.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } });
// The TypeScript cases run only where @typescript-eslint/parser is installed.
const tsParser = (() => {
  try {
    return createRequire(import.meta.url)('@typescript-eslint/parser');
  } catch {
    return null;
  }
})();
const at = (name) => `/app/src/composables/${name}`;

tester.run('composable-shape', rule, {
  valid: [
    { filename: at('useSidebar.js'), code: 'export function useSidebar() { return {}; }' },
    { filename: at('useSidebar.js'), code: 'const shown = 1;\nexport const useSidebar = () => ({ shown });' },
  ],
  invalid: [
    { filename: at('sidebar.js'), code: 'export function sidebar() {}', errors: [{ messageId: 'name' }] },
    {
      filename: at('useShortcuts.js'),
      code: 'export const isMac = true;\nexport function useShortcuts() {}',
      errors: [{ messageId: 'exports' }],
    },
    { filename: at('useA.js'), code: 'export default function useA() {}', errors: [{ messageId: 'exports' }] },
    { filename: at('useA.js'), code: 'export function useB() {}', errors: [{ messageId: 'exports' }] },
    {
      filename: at('useA.js'),
      code: 'export function useA() {}\nexport class Helper {}',
      errors: [{ messageId: 'exports' }],
    },
  ],
});

if (tsParser) {
  const tsTester = new RuleTester({
    languageOptions: { parser: tsParser, ecmaVersion: 'latest', sourceType: 'module' },
  });

  tsTester.run('composable-shape (TypeScript)', rule, {
    valid: [
      { filename: at('useSidebar.ts'), code: 'export function useSidebar(): object { return {}; }' },
      { filename: at('useSidebar.ts'), code: 'export const useSidebar = (n: number): number => n;' },
      // A type export does not count as a second export.
      {
        filename: at('useSidebar.ts'),
        code: 'export type UseSidebar = { shown: boolean };\nexport const useSidebar = (): UseSidebar => ({ shown: true });',
      },
      {
        filename: at('useSidebar.ts'),
        code: 'export interface UseSidebar { shown: boolean }\nexport const useSidebar = (): UseSidebar => ({ shown: true });',
      },
      {
        filename: at('useSidebar.ts'),
        code: 'type Shape = { shown: boolean };\nconst useSidebar = (): Shape => ({ shown: true });\nexport { useSidebar, type Shape };',
      },
    ],
    invalid: [
      { filename: at('sidebar.ts'), code: 'export const sidebar = () => {};', errors: [{ messageId: 'name' }] },
      { filename: at('useA.tsx'), code: 'export const useA = () => {};', errors: [{ messageId: 'name' }] },
      {
        filename: at('useA.ts'),
        code: 'export type UseA = number;\nexport const useA = (): UseA => 1;\nexport const isMac = true;',
        errors: [{ messageId: 'exports' }],
      },
      { filename: at('useA.ts'), code: 'export type UseA = number;', errors: [{ messageId: 'exports' }] },
      { filename: at('useA.ts'), code: 'export default function useA(): void {}', errors: [{ messageId: 'exports' }] },
      { filename: at('useA.ts'), code: 'export const useB = (): void => {};', errors: [{ messageId: 'exports' }] },
    ],
  });
}
```
</details>

### `local/props-shape`

Reports a file in `props/` that is not named `make<Name>Props.js` (or `.ts`), a file that exports anything other than one function called after the file, a file that imports from `vue`, and a factory that declares two or more parameters. A factory takes at most one parameter, the `defaults` a component sets by prop name, which the factory applies over the shared props with the [`usePropDefaults` composable](composables.md#a-props-factory-sets-its-defaults-with-usepropdefaults), and a factory with no parameter is accepted. A type export does not count as a second export, and a type-only import from `vue` (`import type { PropType } from 'vue'`) is allowed, because `PropType` is how TypeScript annotates a prop. An import from `composables/` is allowed, because the factory imports `usePropDefaults` there. The factory is exported where it is declared (`export const makeXProps = …`); a separate `export { makeXProps }` list is reported. The shared props are a module constant that is not exported, because the `@returns` type names them as `typeof controlProps`.

<details><summary>props-shape.js</summary>

```js
import { basename } from 'node:path';

// props/makeXProps.js (or .ts) exports one function, makeXProps(defaults), that takes at most one parameter, the defaults a component sets by prop name, and returns a fresh object. It holds no state.
const NAME = /^make[A-Z][A-Za-z0-9]*Props\.[jt]s$/;
const isFunction = (n) => n?.type === 'ArrowFunctionExpression' || n?.type === 'FunctionExpression';
const isRuntimeVue = (s) =>
  s.type === 'ImportDeclaration' &&
  (s.source.value === 'vue' || s.source.value.startsWith('@vue/')) &&
  s.importKind !== 'type' &&
  !(s.specifiers.length > 0 && s.specifiers.every((spec) => spec.importKind === 'type'));

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'One props factory per file, with no state and at most one parameter' },
    schema: [],
    messages: {
      name: 'A props file is named make<Name>Props.js.',
      exports: '{{ file }} exports one function, {{ expected }}, and nothing else.',
      vue: 'A props factory holds no state, so it imports nothing from vue. Put behavior in a composable.',
      param: '{{ expected }} takes at most one parameter: the defaults a component sets, by prop name.',
    },
  },
  create(context) {
    return {
      Program(node) {
        const file = basename(context.filename);
        if (!NAME.test(file)) {
          context.report({ node, messageId: 'name' });
          return;
        }
        const expected = file.slice(0, -3);
        for (const s of node.body) if (isRuntimeVue(s)) context.report({ node: s, messageId: 'vue' });

        const exported = [];
        let factory = null;
        for (const s of node.body) {
          if (s.type === 'ExportDefaultDeclaration') exported.push('default');
          if (s.type === 'ExportAllDeclaration') exported.push('*');
          if (s.type !== 'ExportNamedDeclaration' || s.exportKind === 'type') continue;
          const d = s.declaration;
          if (d?.type === 'FunctionDeclaration') {
            exported.push(d.id.name);
            if (d.id.name === expected) factory = d;
          }
          if (d?.type === 'ClassDeclaration') exported.push(d.id.name);
          if (d?.type === 'VariableDeclaration') {
            for (const v of d.declarations) {
              exported.push(v.id.name ?? '(pattern)');
              if (v.id.name === expected && isFunction(v.init)) factory = v.init;
            }
          }
          for (const spec of s.specifiers) if (spec.exportKind !== 'type') exported.push(spec.exported.name);
        }
        if (exported.length !== 1 || exported[0] !== expected || !factory) {
          context.report({ node, messageId: 'exports', data: { file, expected } });
          return;
        }
        if (factory.params.length > 1) context.report({ node: factory, messageId: 'param', data: { expected } });
      },
    };
  },
};
```
</details>

<details><summary>props-shape.test.js</summary>

```js
import { describe, it } from 'node:test';
import { createRequire } from 'node:module';
import { RuleTester } from 'eslint';
import rule from './props-shape.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } });
// The TypeScript cases run only where @typescript-eslint/parser is installed.
const tsParser = (() => {
  try {
    return createRequire(import.meta.url)('@typescript-eslint/parser');
  } catch {
    return null;
  }
})();
const at = (name) => `/app/src/props/${name}`;

const factory = `const controlProps = {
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
 * The props every form control declares. A component spreads this into defineProps and writes its own props after it.
 *
 * @returns {typeof controlProps} The options object to spread into defineProps.
 */
export const makeControlProps = () => ({ ...controlProps });
`;

tester.run('props-shape', rule, {
  valid: [
    { filename: at('makeControlProps.js'), code: factory },
    // A factory needs no JSDoc.
    {
      filename: at('makeControlProps.js'),
      code: "const shared = { label: { type: String, default: '' } };\nexport const makeControlProps = () => ({ ...shared });",
    },
    // A factory takes the defaults a component sets, by prop name.
    {
      filename: at('makeControlProps.js'),
      code: "const shared = { label: { type: String, default: '' } };\nexport const makeControlProps = (defaults) => applyDefaults(shared, defaults);",
    },
    // An import from composables/ is allowed, because a factory imports usePropDefaults there.
    {
      filename: at('makeControlProps.js'),
      code: "import { usePropDefaults } from '@/composables/usePropDefaults.js';\nconst { applyDefaults } = usePropDefaults();\nconst shared = { label: { type: String, default: '' } };\nexport const makeControlProps = (defaults) => applyDefaults(shared, defaults);",
    },
    // A function declaration is a factory too.
    {
      filename: at('makeControlProps.js'),
      code: "const shared = { label: { type: String, default: '' } };\nexport function makeControlProps() {\n  return { ...shared };\n}",
    },
  ],
  invalid: [
    { filename: at('useControlProps.js'), code: factory, errors: [{ messageId: 'name' }] },
    { filename: at('control.js'), code: factory, errors: [{ messageId: 'name' }] },
    {
      filename: at('makeControlProps.js'),
      code: `${factory}export const useControlSelection = () => {};`,
      errors: [{ messageId: 'exports' }],
    },
    {
      filename: at('makeControlProps.js'),
      code: 'export default () => ({ label: String });',
      errors: [{ messageId: 'exports' }],
    },
    {
      filename: at('makeControlProps.js'),
      code: 'export const makeOtherProps = () => ({ label: String });',
      errors: [{ messageId: 'exports' }],
    },
    {
      filename: at('makeControlProps.js'),
      code: `import { computed } from 'vue';\n${factory}`,
      errors: [{ messageId: 'vue' }],
    },
    {
      filename: at('makeControlProps.js'),
      code: `import { ref } from '@vue/reactivity';\n${factory}`,
      errors: [{ messageId: 'vue' }],
    },
    {
      filename: at('makeControlProps.js'),
      code: 'export const makeControlProps = (defaults, extra) => ({ label: String, ...defaults, ...extra });',
      errors: [{ messageId: 'param' }],
    },
  ],
});

if (tsParser) {
  const tsTester = new RuleTester({
    languageOptions: { parser: tsParser, ecmaVersion: 'latest', sourceType: 'module' },
  });
  const tsFactory = `export const makeControlProps = (): typeof controlProps => ({ ...controlProps });
`;

  tsTester.run('props-shape (TypeScript)', rule, {
    valid: [
      // The factory returns the shared props' own type.
      { filename: at('makeControlProps.ts'), code: tsFactory },
      // A type export is not a second export.
      {
        filename: at('makeControlProps.ts'),
        code: `export type ControlProps = { label: string };\n${tsFactory}`,
      },
      // A type-only import from vue is how a prop is annotated.
      {
        filename: at('makeControlProps.ts'),
        code: `import type { PropType } from 'vue';\nimport { type ExtractPropTypes } from 'vue';\n${tsFactory}`,
      },
    ],
    invalid: [
      { filename: at('useControlProps.ts'), code: tsFactory, errors: [{ messageId: 'name' }] },
      {
        filename: at('makeControlProps.ts'),
        code: `import { computed } from 'vue';\n${tsFactory}`,
        errors: [{ messageId: 'vue' }],
      },
      {
        filename: at('makeControlProps.ts'),
        code: 'export const makeControlProps = (defaults?: object, extra?: object) => ({ ...defaults, ...extra });',
        errors: [{ messageId: 'param' }],
      },
      {
        filename: at('makeControlProps.ts'),
        code: `${tsFactory}export const isMac = true;`,
        errors: [{ messageId: 'exports' }],
      },
    ],
  });
}
```
</details>

### `local/props-from-factory`

Reports a key in a component's `defineProps` object that a props factory in `src/props/` declares. A factory declares the keys of each object it passes to `applyDefaults` as its first argument or spreads into the object it returns, written inline or as a top-level `const`, and the rule skips a spread of another `make*Props` call. So `makeDisabledProps.js` declares `disabled`, `makeTagProps.js` declares `tag` and `makeControlProps.js` declares `label`, `errorMessages` and `hideDetails`. The rule reads them from the files in `props/` instead of a list of its own, so a new factory is covered when it is added, and a lookup map elsewhere in the file is not read. It keeps its own cache keyed by path and modification time. A component takes such a key by spreading the factory, and passes a default it changes by name as the factory's argument. A key written beside the spread replaces the shared declaration whole, so the component restates every option and an option the factory adds later never reaches it, and a key written with no spread at all repeats a declaration that already exists. The message names the key, the factory and the guide page, and ends by telling the author to take the prop from the factory, or to give a prop with another meaning another name. The rule checks the object literal passed to `defineProps` and skips a spread, a key of another name, and a file outside a `src/` folder that has a `props/` folder. It takes one option, `guide`, the path the message names, which defaults to `docs/wiki/coding/vue/structure.md`.

<details><summary>props-from-factory.js</summary>

```js
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { srcRoot } from '../classes.js';

// A component takes every prop a props factory declares from that factory, so defineProps never writes such a key by hand.
const GUIDE = 'docs/wiki/coding/vue/structure.md';
const FACTORY = /^(make[A-Z][A-Za-z0-9]*Props)\.[jt]s$/;
const SKIPPED = new Set(['parent', 'loc', 'range', 'tokens', 'comments']);

// The keys each factory file declares, by file path, kept while the file's modification time is unchanged.
const cache = new Map();

// The name of an object property's key, or null when it is computed or not a name or a literal.
const keyName = (p) =>
  p.key.type === 'Identifier' && !p.computed ? p.key.name : p.key.type === 'Literal' ? String(p.key.value) : null;

// Calls `visit` with every node under `node`.
const walk = (node, visit) => {
  if (!node || typeof node.type !== 'string') return;
  visit(node);
  for (const [key, value] of Object.entries(node)) {
    if (SKIPPED.has(key)) continue;
    for (const child of Array.isArray(value) ? value : [value]) walk(child, visit);
  }
};

const isCall = (node, test) =>
  node?.type === 'CallExpression' && node.callee.type === 'Identifier' && test(node.callee.name);

// The keys a factory file declares itself: the properties of each object that reaches `applyDefaults` as its first
// argument or is spread into an object the factory returns, written inline or as a top-level `const x = { ... }`.
// A spread of another `make*Props` call is skipped, since that file declares its own keys.
const declaredKeys = (ast) => {
  const constants = new Map();
  for (const statement of ast.body) {
    const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
    if (declaration?.type !== 'VariableDeclaration') continue;
    for (const { id, init } of declaration.declarations) {
      if (id.type === 'Identifier' && init?.type === 'ObjectExpression') constants.set(id.name, init);
    }
  }
  const resolve = (node) => (node?.type === 'Identifier' ? constants.get(node.name) : node);
  const objects = [];
  walk(ast, (node) => {
    if (isCall(node, (name) => name === 'applyDefaults')) objects.push(resolve(node.arguments[0]));
    if (node.type !== 'ObjectExpression') return;
    for (const property of node.properties) {
      if (property.type !== 'SpreadElement') continue;
      if (isCall(property.argument, () => true)) continue;
      objects.push(resolve(property.argument));
    }
  });
  return objects
    .filter((object) => object?.type === 'ObjectExpression')
    .flatMap((object) => object.properties.filter((p) => p.type === 'Property').map(keyName))
    .filter(Boolean);
};

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Take every prop a props factory declares from that factory' },
    schema: [{ type: 'object', properties: { guide: { type: 'string' } }, additionalProperties: false }],
    messages: {
      handWritten:
        '{{ key }} is declared by {{ factory }}. Spread {{ factory }}() and pass a default it changes by name, or give a prop with another meaning another name ({{ guide }}).',
    },
  },
  create: (context) => {
    const { guide = GUIDE } = context.options[0] ?? {};
    let owners;
    const load = () => {
      const map = new Map();
      const root = srcRoot(context.filename);
      if (!root) return map;
      const dir = join(root, 'props');
      let names;
      try {
        names = readdirSync(dir).sort();
      } catch {
        return map;
      }
      const { parser, parserOptions } = context.languageOptions;
      for (const name of names) {
        const match = FACTORY.exec(name);
        if (!match) continue;
        const file = join(dir, name);
        const { mtimeMs } = statSync(file);
        let hit = cache.get(file);
        if (hit?.mtimeMs !== mtimeMs) {
          const { ast } = parser.parseForESLint(readFileSync(file, 'utf8'), {
            ...parserOptions,
            ecmaVersion: 'latest',
            sourceType: 'module',
            filePath: file,
          });
          hit = { mtimeMs, keys: declaredKeys(ast) };
          cache.set(file, hit);
        }
        const { keys } = hit;
        for (const key of keys) if (!map.has(key)) map.set(key, match[1]);
      }
      return map;
    };
    return {
      CallExpression: (node) => {
        if (node.callee.type !== 'Identifier' || node.callee.name !== 'defineProps') return;
        const [argument] = node.arguments;
        if (argument?.type !== 'ObjectExpression') return;
        owners ??= load();
        for (const property of argument.properties) {
          if (property.type !== 'Property') continue;
          const key = keyName(property);
          const factory = key && owners.get(key);
          if (factory) context.report({ node: property, messageId: 'handWritten', data: { key, factory, guide } });
        }
      },
    };
  },
};
```
</details>

<details><summary>props-from-factory.test.js</summary>

```js
import { after, before, describe, it } from 'node:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './props-from-factory.js';

RuleTester.describe = describe;
RuleTester.it = it;

const guide = 'docs/wiki/coding/vue/structure.md';
const dir = mkdtempSync(join(tmpdir(), 'props-from-factory-'));
const factory = (name, object, result) => `import { usePropDefaults } from '@/composables/usePropDefaults.js';
${result ? "import { makeDisabledProps } from '@/props/makeDisabledProps.js';\n" : ''}
const { applyDefaults } = usePropDefaults();

const ${object.name} = { ${object.body} };

export const ${name} = (defaults) => ${result ?? `applyDefaults(${object.name}, defaults)`};
`;

const factories = {
  makeDisabledProps: factory('makeDisabledProps', {
    name: 'disabledProps',
    body: 'disabled: { type: Boolean, default: false }',
  }),
  makeTagProps: factory('makeTagProps', { name: 'tagProps', body: "tag: { type: String, default: 'div' }" }),
  makeControlProps: factory(
    'makeControlProps',
    { name: 'controlProps', body: 'label: { type: String }, errorMessages: { type: Array }' },
    '({ ...applyDefaults(controlProps, defaults), ...makeDisabledProps(defaults) })',
  ),
};

before(() => {
  mkdirSync(join(dir, 'src', 'props'), { recursive: true });
  mkdirSync(join(dir, 'src', 'components', 'controls'), { recursive: true });
  for (const [name, code] of Object.entries(factories)) writeFileSync(join(dir, 'src', 'props', `${name}.js`), code);
  writeFileSync(
    join(dir, 'src', 'props', 'makeDensityProps.js'),
    factory('makeDensityProps', { name: 'densityProps', body: "density: { type: String, default: 'default' }" }),
  );
  writeFileSync(
    join(dir, 'src', 'props', 'makeInlineProps.js'),
    `const { applyDefaults } = usePropDefaults();

export const makeInlineProps = (defaults) => applyDefaults({ inline: { type: String, default: '' } }, defaults);
`,
  );
  writeFileSync(
    join(dir, 'src', 'props', 'makeLookupProps.js'),
    `const { applyDefaults } = usePropDefaults();

const sizes = { small: 1 };

const lookupProps = { lookup: { type: String, default: 'small' } };

export const makeLookupProps = (defaults) => applyDefaults(lookupProps, defaults);
`,
  );
});
after(() => rmSync(dir, { recursive: true, force: true }));

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});
const sfc = (props) => `<script setup>\n${props}\n</script>\n<template><div /></template>\n`;
const file = (props, extra = {}) => ({
  filename: join(dir, 'src/components/controls/X.vue'),
  code: sfc(props),
  ...extra,
});
const bad = (props, key, name) =>
  file(props, { errors: [{ messageId: 'handWritten', data: { key, factory: name, guide } }] });

tester.run('props-from-factory', rule, {
  valid: [
    file('defineProps({ ...makeDisabledProps(), open: { type: Boolean, default: false } });'),
    file('defineProps({ ticketType: { type: String, required: true } });'),
    file("defineProps({ ...makeControlProps({ label: 'Status' }) });"),
    file('defineProps({ small: { type: Number, default: 1 } });'),
    {
      filename: join(dir, 'elsewhere/X.vue'),
      code: sfc('defineProps({ disabled: { type: Boolean, default: false } });'),
    },
  ],
  invalid: [
    bad('defineProps({ disabled: { type: Boolean, default: false } });', 'disabled', 'makeDisabledProps'),
    bad("defineProps({ ...makeTagProps(), tag: { type: String, default: 'section' } });", 'tag', 'makeTagProps'),
    bad(
      'defineProps({ ...makeControlProps(), label: { type: String, required: true } });',
      'label',
      'makeControlProps',
    ),
    bad("defineProps({ inline: { type: String, default: '' } });", 'inline', 'makeInlineProps'),
    bad('defineProps({ ...makeControlProps(), disabled: { type: Boolean } });', 'disabled', 'makeDisabledProps'),
    bad("defineProps({ density: { type: String, default: 'default' } });", 'density', 'makeDensityProps'),
    bad("const props = defineProps({ 'disabled': { type: Boolean } });", 'disabled', 'makeDisabledProps'),
  ],
});
```
</details>

### `local/icon-shape`

Reports an icon file in `components/icons/` that breaks any of four checks: the file name is `Icon<Name>.vue`, the template is a single `<svg>` root, that `<svg>` has `aria-hidden="true"`, and the `<svg>` or a child paints with `currentColor` on its `stroke` or `fill`. It reads the icon file only. It does not check the control around an icon, whether the file has a script, or which folder an icon is in.

<details><summary>icon-shape.js</summary>

```js
import { basename } from 'node:path';

// components/icons/IconX.vue is one decorative <svg> that paints with currentColor.
const attr = (el, name) => el.startTag.attributes.find((a) => !a.directive && a.key.name === name)?.value?.value;
const elements = (el) => el.children.filter((c) => c.type === 'VElement');
const paintsCurrentColor = (el) =>
  attr(el, 'fill') === 'currentColor' || attr(el, 'stroke') === 'currentColor' || elements(el).some(paintsCurrentColor);

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Icons are one decorative svg each, tinted by currentColor' },
    schema: [],
    messages: {
      name: 'An icon file is named Icon<Name>.vue.',
      root: 'An icon template is a single <svg>.',
      hidden: 'An icon <svg> carries aria-hidden="true"; the control around it carries the label.',
      color: 'An icon paints with currentColor on its stroke or fill, so it takes the text color.',
    },
  },
  create(context) {
    return {
      Program(node) {
        if (!/^Icon[A-Z][A-Za-z0-9]*\.vue$/.test(basename(context.filename)))
          context.report({ node, messageId: 'name' });
        const template = context.sourceCode.ast.templateBody;
        const roots = template ? elements(template) : [];
        if (roots.length !== 1 || roots[0].name !== 'svg') {
          context.report({ node, messageId: 'root' });
          return;
        }
        const svg = roots[0];
        if (attr(svg, 'aria-hidden') !== 'true') context.report({ node: svg, messageId: 'hidden' });
        if (!paintsCurrentColor(svg)) context.report({ node: svg, messageId: 'color' });
      },
    };
  },
};
```
</details>

<details><summary>icon-shape.test.js</summary>

```js
import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './icon-shape.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});
const at = '/app/src/components/icons/IconX.vue';
const icon = (svg) => `<template>\n  ${svg}\n</template>\n`;

tester.run('icon-shape', rule, {
  valid: [
    {
      filename: at,
      code: icon(
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M18 6 6 18" /></svg>',
      ),
    },
    {
      filename: at,
      code: icon('<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M1 1h2" /></svg>'),
    },
  ],
  invalid: [
    {
      filename: '/app/src/components/icons/Close.vue',
      code: icon('<svg stroke="currentColor" aria-hidden="true"><path d="M1 1" /></svg>'),
      errors: [{ messageId: 'name' }],
    },
    { filename: at, code: icon('<span><svg /></span>'), errors: [{ messageId: 'root' }] },
    {
      filename: at,
      code: icon('<svg stroke="currentColor"><path d="M1 1" /></svg>'),
      errors: [{ messageId: 'hidden' }],
    },
    {
      filename: at,
      code: icon('<svg stroke="#000" aria-hidden="true"><path d="M1 1" /></svg>'),
      errors: [{ messageId: 'color' }],
    },
  ],
});
```
</details>

### `local/no-littering`

Keeps a component's `<script setup>` to wiring. At the top level it allows imports, `define*` macros and `withDefaults`, bare `use*()` calls, and `const` declarations whose value is `ref`, `shallowRef`, `reactive`, `useTemplateRef`, `computed`, a macro, a `use*()` call, or plain data. Plain data is a literal, a template literal, or an array or object literal holding no calls or functions. Identifiers and member reads are allowed inside such a literal, so `const THEMES = [{ icon: IconSun }]` passes, while a bare `const x = other` or `const address = window.location.origin` is reported. Any other top-level statement is reported.

A function is allowed as an argument of `computed` or of a `use*()` call, and inside the arguments of `defineProps` or `withDefaults`, when its body is a single expression. A function anywhere else is reported, including the ones in `defineExpose` and `defineEmits`. In the template, the rule reports a function expression in a binding, the `v-on="{ … }"` object form, and a `v-on` handler that is anything other than a method reference or one call. The optional call `menu?.close()` counts as one call.

<details><summary>no-littering.js</summary>

```js
// Keeps a component's <script setup> to wiring: imports, type declarations, macros, composable calls and reactive
// declarations. Behavior comes from a composable, a directive, a library or a renderless component.
const REACTIVE = new Set(['computed', 'ref', 'shallowRef', 'reactive', 'useTemplateRef']);

const nameOf = (node) => (node?.type === 'CallExpression' && node.callee.type === 'Identifier' ? node.callee.name : '');
const isMacro = (node) => /^define[A-Z]/.test(nameOf(node)) || nameOf(node) === 'withDefaults';
const isComposable = (node) => /^use[A-Z]/.test(nameOf(node));

// Inside an array or object literal: literals, names, property reads and nested literals. No calls, no functions.
function isMember(node) {
  switch (node?.type) {
    case 'Literal':
    case 'Identifier':
      return true;
    case 'MemberExpression':
      return isMember(node.object) && (!node.computed || isMember(node.property));
    case 'ChainExpression':
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
      return isMember(node.expression);
    case 'TemplateLiteral':
      return node.expressions.every(isMember);
    case 'UnaryExpression':
      return isMember(node.argument);
    case 'ArrayExpression':
      return node.elements.every((el) => el === null || isMember(el.type === 'SpreadElement' ? el.argument : el));
    case 'ObjectExpression':
      return node.properties.every((p) =>
        p.type === 'SpreadElement' ? isMember(p.argument) : !p.method && p.kind === 'init' && isMember(p.value),
      );
    default:
      return false;
  }
}

// A const initializer that is data: a literal, a template literal, a signed literal, or an array or object literal.
function isData(node) {
  switch (node?.type) {
    case 'Literal':
      return true;
    case 'TemplateLiteral':
      return node.expressions.every(isMember);
    case 'UnaryExpression':
      return node.argument.type === 'Literal';
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
      return isData(node.expression);
    case 'ArrayExpression':
    case 'ObjectExpression':
      return isMember(node);
    default:
      return false;
  }
}

const isWiring = (init) =>
  (init?.type === 'CallExpression' && (REACTIVE.has(nameOf(init)) || isMacro(init) || isComposable(init))) ||
  isData(init);

function checkStatement(context, node) {
  if (['ImportDeclaration', 'TSInterfaceDeclaration', 'TSTypeAliasDeclaration'].includes(node.type)) return;
  if (node.type === 'ExpressionStatement' && (isMacro(node.expression) || isComposable(node.expression))) return;
  if (node.type === 'VariableDeclaration' && node.kind === 'const' && node.declarations.every((d) => isWiring(d.init)))
    return;
  context.report({ node, messageId: node.type === 'FunctionDeclaration' ? 'function' : 'statement' });
}

// Prop default factories and validators sit inside defineProps() or withDefaults().
function insidePropsMacro(node) {
  for (let n = node.parent; n; n = n.parent) if (['defineProps', 'withDefaults'].includes(nameOf(n))) return true;
  return false;
}

function checkFunction(context, fn) {
  const call = fn.parent?.type === 'CallExpression' && fn.parent.arguments.includes(fn) ? fn.parent : null;
  const allowed = insidePropsMacro(fn) || (call && (nameOf(call) === 'computed' || isComposable(call)));
  if (!allowed) {
    context.report({ node: fn, messageId: 'function' });
    return;
  }
  if (fn.body.type === 'BlockStatement') context.report({ node: fn, messageId: 'body' });
}

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Keep component scripts to wiring; behavior belongs in composables and directives' },
    schema: [],
    messages: {
      statement:
        'Only imports, macros, composable calls and reactive declarations belong in <script setup>. Move this into a composable.',
      function: 'Functions belong in a composable, a directive or a renderless component, not in a component.',
      body: 'Keep this getter to one expression; move the logic into a composable.',
      templateFunction: 'Templates hold no function expressions; call a function from a composable.',
      handler: 'An event handler is a method reference, one call or $emit(); move the rest into a composable.',
    },
  },
  create(context) {
    const script = {
      Program(node) {
        if (!context.filename.endsWith('.vue')) return;
        for (const statement of node.body) checkStatement(context, statement);
      },
      'ArrowFunctionExpression, FunctionExpression'(node) {
        if (context.filename.endsWith('.vue')) checkFunction(context, node);
      },
    };
    const services = context.sourceCode.parserServices;
    if (!services?.defineTemplateBodyVisitor) return script;
    const template = {
      'VExpressionContainer ArrowFunctionExpression, VExpressionContainer FunctionExpression'(node) {
        context.report({ node, messageId: 'templateFunction' });
      },
      "VAttribute[directive=true][key.name.name='on']"(node) {
        const expression = node.value?.expression;
        if (!node.key.argument) {
          context.report({ node: node.value ?? node, messageId: 'handler' });
          return;
        }
        if (expression?.type !== 'VOnExpression') return;
        const [first, ...rest] = expression.body;
        const call = first?.type === 'ExpressionStatement' ? first.expression : null;
        const isCall =
          call?.type === 'CallExpression' ||
          (call?.type === 'ChainExpression' && call.expression.type === 'CallExpression');
        if (!rest.length && isCall) return;
        context.report({ node: node.value, messageId: 'handler' });
      },
    };
    return services.defineTemplateBodyVisitor(template, script);
  },
};
```
</details>

<details><summary>no-littering.test.js</summary>

```js
import { describe, it } from 'node:test';
import { createRequire } from 'node:module';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './no-littering.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});

// The TypeScript cases run only where @typescript-eslint/parser is installed.
const tsParser = (() => {
  try {
    return createRequire(import.meta.url)('@typescript-eslint/parser');
  } catch {
    return null;
  }
})();

const sfc = (script, template = '<div />') =>
  `<script setup>\n${script}\n</script>\n<template>${template}</template>\n`;

tester.run('no-littering', rule, {
  valid: [
    {
      filename: 'Sidebar.vue',
      code: sfc(
        [
          "import { computed } from 'vue';",
          "import { useSidebar } from '@/composables/useSidebar.js';",
          'const props = defineProps({ items: { type: Array, default: () => [] } });',
          'const { shown, toggle } = useSidebar();',
          'const count = computed(() => props.items.length);',
          'useFocusTrap(panel);',
        ].join('\n'),
        '<button @click="toggle">Toggle</button>',
      ),
    },
    { filename: 'Sort.vue', code: sfc("const SORTS = [{ key: 'manual', label: 'Manual order' }];") },
    {
      filename: 'Close.vue',
      code: sfc("const emit = defineEmits(['close']);", '<button @click="emit(\'close\')">x</button>'),
    },
    { filename: 'Dialog.vue', code: sfc("useEscapeClose(() => emit('close'));") },
    { filename: 'Panel.vue', code: sfc("const panel = useTemplateRef('panel');") },
    { filename: 'Themes.vue', code: sfc("const THEMES = [{ key: 'light', icon: IconSun }];") },
    {
      filename: 'Items.vue',
      code: sfc('const props = withDefaults(defineProps({ items: Array }), { items: () => [] });'),
    },
    { filename: 'Toggle.vue', code: sfc('const a = useA();', '<button @click="toggle">x</button>') },
    { filename: 'Pick.vue', code: sfc('const a = useA();', '<button @click="$emit(\'pick\', $event)">x</button>') },
    { filename: 'Menu.vue', code: sfc('const a = useA();', '<button @click="menu?.close()">x</button>') },
    { filename: 'plain.js', code: 'const f = () => {};' },
  ],
  invalid: [
    {
      filename: 'Info.vue',
      code: sfc('const address = window.location.origin;'),
      errors: [{ messageId: 'statement' }],
    },
    { filename: 'Alias.vue', code: sfc('const toggle = other;'), errors: [{ messageId: 'statement' }] },
    { filename: 'A.vue', code: sfc('defineExpose({ reset: () => a() });'), errors: [{ messageId: 'function' }] },
    { filename: 'A.vue', code: sfc('defineEmits({ pick: (v) => !!v });'), errors: [{ messageId: 'function' }] },
    {
      filename: 'A.vue',
      code: sfc('defineProps({ x: { type: Array, default: () => { return []; } } });'),
      errors: [{ messageId: 'body' }],
    },
    { filename: 'A.vue', code: sfc('useThing(() => { a(); });'), errors: [{ messageId: 'body' }] },
    {
      filename: 'A.vue',
      code: sfc('const a = useA();', '<button v-on="{ click: open }">x</button>'),
      errors: [{ messageId: 'handler' }],
    },
    { filename: 'A.vue', code: sfc('function toggle() {}'), errors: [{ messageId: 'function' }] },
    {
      filename: 'A.vue',
      code: sfc('const toggle = () => {};'),
      errors: [{ messageId: 'statement' }, { messageId: 'function' }],
    },
    {
      filename: 'A.vue',
      code: sfc('watch(x, () => y());'),
      errors: [{ messageId: 'statement' }, { messageId: 'function' }],
    },
    { filename: 'A.vue', code: sfc('onMounted(load);'), errors: [{ messageId: 'statement' }] },
    { filename: 'A.vue', code: sfc('let open = ref(false);'), errors: [{ messageId: 'statement' }] },
    { filename: 'A.vue', code: sfc('const n = computed(() => { return 1; });'), errors: [{ messageId: 'body' }] },
    {
      filename: 'A.vue',
      code: sfc('const names = computed(() => items.map((i) => i.name));'),
      errors: [{ messageId: 'function' }],
    },
    {
      filename: 'A.vue',
      code: sfc('const shown = ref(false);', '<button @click="shown = false">x</button>'),
      errors: [{ messageId: 'handler' }],
    },
    {
      filename: 'A.vue',
      code: sfc('const a = useA();', '<button @click="a.x(); a.y()">x</button>'),
      errors: [{ messageId: 'handler' }],
    },
    {
      filename: 'A.vue',
      code: sfc('const a = useA();', '<Copy :copy="() => a.x()" />'),
      errors: [{ messageId: 'templateFunction' }],
    },
  ],
});

if (tsParser) {
  const tsTester = new RuleTester({
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tsParser },
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
  });
  const tsSfc = (script, template = '<div />') =>
    `<script setup lang="ts">\n${script}\n</script>\n<template>${template}</template>\n`;

  tsTester.run('no-littering (TypeScript)', rule, {
    valid: [
      { filename: 'A.vue', code: tsSfc("const NAMES = ['a', 'b'] as const;") },
      { filename: 'A.vue', code: tsSfc("const LABEL = 'x' as string;") },
      { filename: 'A.vue', code: tsSfc("const SORTS = [{ key: 'manual' }] satisfies Sort[];") },
      { filename: 'A.vue', code: tsSfc("const SORTS = { key: 'manual' } as const satisfies Sort;") },
      { filename: 'A.vue', code: tsSfc('const typed: number = 2;') },
      { filename: 'A.vue', code: tsSfc('const shown = ref<boolean>(false);') },
      { filename: 'A.vue', code: tsSfc("interface Row { id: number }\ntype Key = 'a' | 'b';") },
      { filename: 'A.vue', code: tsSfc('const props = defineProps<{ title: string }>();') },
      { filename: 'A.vue', code: tsSfc("import type { Row } from '@/composables/useRows.ts';") },
      {
        filename: 'A.vue',
        code: tsSfc('const emit = defineEmits<{ close: [] }>();', '<button @click="emit(\'close\')">x</button>'),
      },
    ],
    invalid: [
      {
        filename: 'A.vue',
        code: tsSfc('const address = window.location.origin as string;'),
        errors: [{ messageId: 'statement' }],
      },
      { filename: 'A.vue', code: tsSfc('const n = load() as number;'), errors: [{ messageId: 'statement' }] },
      {
        filename: 'A.vue',
        code: tsSfc('const toggle = (() => {}) satisfies Fn;'),
        errors: [{ messageId: 'statement' }, { messageId: 'function' }],
      },
      { filename: 'A.vue', code: tsSfc('function toggle(): void {}'), errors: [{ messageId: 'function' }] },
    ],
  });
}
```
</details>

### `local/no-global-component-class`

Reports a class that a component renders and that `src/styles/app.css` also styles. A component's styles are written in its own `<style scoped>` block, and a global rule for a class that only that component renders puts its style in the wrong file. The rule compares every class a component renders, read from the class-bearing attributes of the template (`class`, `:class` and every `*-class` prop such as `backdrop-class`), with every class that a selector of `src/styles/app.css` names. It ignores a selector inside a `prefers-reduced-motion` block, because that block names component classes on purpose, and it stops quietly when the project has no `app.css`. Only `.vue` files under `src/` are checked.

<details><summary>no-global-component-class.js</summary>

```js
import { join } from 'node:path';
import postcss from 'postcss';
import { cached, renderedClasses, srcRoot } from '../classes.js';

const isReducedMotion = (rule) => rule.parent?.name === 'media' && /prefers-reduced-motion/.test(rule.parent.params);

// The classes the global stylesheet names in selectors. The reduced-motion block names component classes on purpose.
const globalClasses = (css) => {
  const classes = new Set();
  postcss.parse(css).walkRules((rule) => {
    if (isReducedMotion(rule)) return;
    // Attribute selectors and strings can hold a dot that is not a class.
    const selector = rule.selector.replace(/\[[^\]]*\]|"[^"]*"|'[^']*'/g, '');
    for (const [, name] of selector.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)) classes.add(name);
  });
  return classes;
};

// A class a component renders is styled in that component, not in the global stylesheet.
export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Keep the styles of a component class out of src/styles/app.css' },
    schema: [],
    messages: {
      global:
        '{{ name }} is rendered by this component but styled in src/styles/app.css. Move the rule into the component.',
    },
  },
  create(context) {
    return {
      Program(node) {
        const root = srcRoot(context.filename);
        if (!root) return;
        let styled;
        try {
          styled = cached(join(root, 'styles', 'app.css'), globalClasses);
        } catch {
          return;
        }
        for (const name of renderedClasses(context.sourceCode.text))
          if (styled.has(name)) context.report({ node, messageId: 'global', data: { name } });
      },
    };
  },
};
```
</details>

<details><summary>no-global-component-class.test.js</summary>

```js
import { after, before, describe, it } from 'node:test';
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './no-global-component-class.js';

RuleTester.describe = describe;
RuleTester.it = it;

// The TypeScript cases run only where @typescript-eslint/parser is installed.
const tsParser = (() => {
  try {
    return createRequire(import.meta.url)('@typescript-eslint/parser');
  } catch {
    return null;
  }
})();
const css = `
@font-face { font-family: X; src: url(x.woff2); }
body.app-resizing { cursor: col-resize; }
@keyframes spin { from { opacity: 0; } to { opacity: 1; } }
.hint { color: red; }
.banner { margin: 0; }
a[href$=".pdf"] .badge { color: red; }
@media (prefers-reduced-motion: reduce) {
  .fade-transition-enter-active, .live.pulse { animation: none !important; }
}
`;
const dir = mkdtempSync(join(tmpdir(), 'no-global-component-class-'));
const sfc = (template) => `<template>${template}</template>\n`;

before(() => {
  mkdirSync(join(dir, 'src', 'styles'), { recursive: true });
  writeFileSync(join(dir, 'src', 'styles', 'app.css'), css);
});
after(() => rmSync(dir, { recursive: true, force: true }));

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});
const file = (template) => ({ filename: join(dir, 'src', 'components', 'misc', 'Own.vue'), code: sfc(template) });
const bad = (template, name) => ({ ...file(template), errors: [{ messageId: 'global', data: { name } }] });

tester.run('no-global-component-class', rule, {
  valid: [
    file('<div class="settings-modal" />'),
    // A keyframes name is not a class, and an attribute value is not a selector class.
    file('<div class="spin pdf" />'),
    // The reduced-motion block names component classes on purpose.
    file('<div class="fade-transition-enter-active" />'),
    file("<div :class=\"['live', 'pulse']\" />"),
    // An id is not a class.
    file('<div id="banner" />'),
    { filename: '/elsewhere/Own.vue', code: sfc('<div class="banner" />') },
  ],
  invalid: [
    bad('<div class="callout banner" />', 'banner'),
    bad('<div :class="[\'banner\']" />', 'banner'),
    bad('<Modal backdrop-class="banner" />', 'banner'),
    // An object key is a class, so a key that app.css styles is reported.
    bad('<div :class="{ banner: isOn }" />', 'banner'),
    // A body class that app.css styles is reported when a component renders it.
    bad('<div class="app-resizing" />', 'app-resizing'),
    // A class in the last compound of a selector is a class too.
    bad('<div class="badge" />', 'badge'),
  ],
});

if (tsParser) {
  const tsTester = new RuleTester({
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tsParser },
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
  });
  const tsFile = (script, template) => ({
    filename: join(dir, 'src', 'components', 'misc', 'Own.vue'),
    code: `<script setup lang="ts">\n${script}\n</script>\n<template>${template}</template>\n`,
  });

  tsTester.run('no-global-component-class (TypeScript)', rule, {
    valid: [tsFile('const n = 1 as number;', '<div class="settings-modal" />')],
    invalid: [
      {
        ...tsFile('const n: number = 1;\ndefineProps<{ title: string }>();', '<div class="banner" />'),
        errors: [{ messageId: 'global', data: { name: 'banner' } }],
      },
    ],
  });
}
```
</details>

### `local/class-name-prefix`

Reports a class that does not start with the name of the component that writes it. `ControlHint.vue` writes `control-hint` and `control-hint-text`, and a class such as `field-hint` is reported, because a reader cannot tell which file a class belongs to and two components can reach for the same generic name. The rule reads the class-bearing attributes of the template (`class`, `:class` and every `*-class` prop) and the selectors of each `<style scoped>` block. A `:class` binding contributes the strings in class positions (a string, an array element, either branch of a conditional, the right side of `&&`, the operands of `||` and `??`, and the keys of an object); a comparison, a call argument and an object value are conditions and are never read. A class inside `:deep()` that a third-party component renders goes in `allow`. A class is valid when it equals the component's kebab-case name or starts with that name and a hyphen. A bare modifier (by default `active`, `checked`, `disabled`, `invalid`, `loading`, `open` or `selected`) is valid only on an element that also has the component's root class, so `:class="['text-field', { invalid: isInvalid }]"` passes and `class="invalid"` on an inner element is reported. A scoped selector may name a modifier together with the root class, as in `.text-field.invalid .text-field-input`, and the rule resolves a nested `&` to its parent selector and reads the classes inside `:is()` as part of their compound. A `<Transition>` takes the component's kebab-case name as its `name` (`<Transition name="fade-transition">` in `FadeTransition.vue`), so its classes start with it. Only `.vue` files under `src/components/` are checked. Three options adjust the rule: `modifiers` replaces the list of bare modifiers, such as a project's `flushed` beside the defaults, `allow` maps a path under `components/` to the classes that file may write without the prefix, as `{ 'controls/TextField.vue': ['field'] }`, and `guide` replaces the path that the message points to.

<details><summary>class-name-prefix.js</summary>

```js
import { basename } from 'node:path';
import { elementClasses, kebab, styleClasses } from '../classes.js';

const MODIFIERS = ['active', 'checked', 'disabled', 'invalid', 'loading', 'open', 'selected'];
const GUIDE = 'docs/wiki/coding/vue/styling.md';

// A class a component writes is the component's name, or the name followed by a hyphen and a part.
export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Start every class a component writes with the name of the component' },
    schema: [
      {
        type: 'object',
        properties: {
          modifiers: { type: 'array', items: { type: 'string' } },
          allow: { type: 'object', additionalProperties: { type: 'array', items: { type: 'string' } } },
          guide: { type: 'string' },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      prefix:
        '{{ name }} does not start with {{ prefix }}. Name it {{ prefix }}-<part>, or move the markup into the component that draws it ({{ guide }}).',
    },
  },
  create(context) {
    return {
      Program(node) {
        const path = context.filename.replaceAll('\\', '/');
        const at = path.lastIndexOf('/src/components/');
        if (at < 0 || !path.endsWith('.vue')) return;
        const { modifiers = MODIFIERS, allow = {}, guide = GUIDE } = context.options[0] ?? {};
        const own = allow[path.slice(at + '/src/components/'.length)] ?? [];
        const prefix = kebab(basename(path));
        const starts = (name) => name === prefix || name.startsWith(`${prefix}-`);
        const report = (name, loc) => context.report({ node, loc, messageId: 'prefix', data: { name, prefix, guide } });
        const code = context.sourceCode.text;
        for (const { names, loc } of elementClasses(code)) {
          // A bare modifier is valid only on the element that has the root class.
          const isRoot = names.includes(prefix);
          for (const name of names) {
            if (starts(name) || own.includes(name) || (isRoot && modifiers.includes(name))) continue;
            report(name, loc);
          }
        }
        for (const { name, loc, compound } of styleClasses(code)) {
          // A bare modifier is valid in a selector only in the compound that names the root class.
          if (starts(name) || own.includes(name) || (compound.includes(prefix) && modifiers.includes(name))) continue;
          report(name, { start: { line: loc.line, column: loc.column } });
        }
      },
    };
  },
};
```
</details>

<details><summary>class-name-prefix.test.js</summary>

```js
import { describe, it } from 'node:test';
import { createRequire } from 'node:module';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './class-name-prefix.js';

RuleTester.describe = describe;
RuleTester.it = it;

// The TypeScript cases run only where @typescript-eslint/parser is installed.
const tsParser = (() => {
  try {
    return createRequire(import.meta.url)('@typescript-eslint/parser');
  } catch {
    return null;
  }
})();
const guide = 'docs/wiki/coding/vue/styling.md';
const sfc = (template, style = '') => `<template>${template}</template>\n${style}`;

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});
const file = (path, template, { style, ...extra } = {}) => ({
  filename: `/project/src/${path}`,
  code: sfc(template, style),
  ...extra,
});
const bad = (path, template, name, prefix, { at: pointer = guide, ...extra } = {}) =>
  file(path, template, { ...extra, errors: [{ messageId: 'prefix', data: { name, prefix, guide: pointer } }] });

tester.run('class-name-prefix', rule, {
  valid: [
    file('components/controls/ControlHint.vue', '<p class="control-hint" />'),
    // The class may extend the component's name with a hyphen.
    file('components/controls/RadioOption.vue', '<input class="radio-option-input" />', {
      style: '<style scoped>\n.radio-option-input { color: red; }\n</style>\n',
    }),
    // A bare modifier is valid next to the root class.
    file('components/controls/TextField.vue', '<div :class="[\'text-field\', { invalid: isInvalid }]" />'),
    file('components/controls/TextField.vue', '<div class="text-field active" />'),
    // The allowlist names a path under components/ and the classes it may write.
    file('components/controls/TextField.vue', '<div class="field" />', {
      options: [{ allow: { 'controls/TextField.vue': ['field'] } }],
    }),
    // The modifier list is replaceable.
    file('components/controls/TextField.vue', '<div class="text-field busy" />', {
      options: [{ modifiers: ['busy'] }],
    }),
    // A checked state is a default modifier next to the root class.
    file('components/controls/Switch.vue', '<label class="switch checked" />', {
      style: '<style scoped>\n.switch.checked .switch-track { color: red; }\n</style>\n',
    }),
    // Only components under src/components/ are checked.
    file('views/ControlHint.vue', '<p class="field-hint" />'),
    { filename: '/elsewhere/components/ControlHint.vue', code: sfc('<p class="field-hint" />') },
    // Only a class position counts: a comparison, a call argument and an object value are conditions.
    file('components/controls/TextField.vue', "<div :class=\"[size === 'small' ? 'text-field-small' : '']\" />"),
    file('components/controls/TextField.vue', "<div :class=\"{ 'text-field-error': errors.includes('email') }\" />"),
    // A stylesheet that is not plain CSS is not parsed.
    file('components/controls/ControlHint.vue', '<p class="control-hint" />', {
      style: '<style scoped lang="scss">\n// a comment\n.field-hint { margin: 0; }\n</style>\n',
    }),
    // A non-scoped block is not checked.
    file('components/controls/ControlHint.vue', '<p class="control-hint" />', {
      style: '<style>\n.field-hint { margin: 0; }\n</style>\n',
    }),
    // A scoped selector may name a modifier together with the root class.
    file('components/controls/TextField.vue', '<div class="text-field" />', {
      style: '<style scoped>\n.text-field.invalid .text-field-input { color: red; }\n</style>\n',
    }),
    file('components/controls/TextField.vue', '<div class="text-field" />', {
      style: '<style scoped>\n.text-field.invalid { border-color: red; }\n</style>\n',
    }),
    // A nested selector resolves & to the parent selector.
    file('components/controls/TextField.vue', '<div class="text-field" />', {
      style: '<style scoped>\n.text-field {\n  &.invalid .text-field-input { color: red; }\n}\n</style>\n',
    }),
    // A modifier inside :is() is in the compound of the root class.
    file('components/controls/TextField.vue', '<div class="text-field" />', {
      style: '<style scoped>\n.text-field:is(.open, .invalid) { color: red; }\n</style>\n',
    }),
    // A <Transition> takes the component's kebab name, so its classes start with it.
    file('components/animations/FadeTransition.vue', '<Transition name="fade-transition" />', {
      style: '<style scoped>\n.fade-transition-enter-active { opacity: 0; }\n</style>\n',
    }),
  ],
  invalid: [
    bad('components/controls/ControlHint.vue', '<p class="field-hint" />', 'field-hint', 'control-hint'),
    // A modifier in a selector is valid only in the compound that holds the root class.
    bad('components/controls/TextField.vue', '<div class="text-field" />', 'invalid', 'text-field', {
      style: '<style scoped>\n.invalid .text-field-input { }\n</style>\n',
    }),
    bad('components/controls/TextField.vue', '<div class="text-field" />', 'invalid', 'text-field', {
      style: '<style scoped>\n.text-field-input.invalid { }\n</style>\n',
    }),
    // A nested modifier without the root class in its compound.
    bad('components/controls/TextField.vue', '<div class="text-field" />', 'invalid', 'text-field', {
      style: '<style scoped>\n.text-field-input {\n  &.invalid { color: red; }\n}\n</style>\n',
    }),
    // A bare modifier without the root class on its element.
    bad(
      'components/controls/TextField.vue',
      '<div class="text-field"><span class="invalid" /></div>',
      'invalid',
      'text-field',
    ),
    bad('components/controls/TextField.vue', '<span :class="{ invalid: isInvalid }" />', 'invalid', 'text-field'),
    // A prefix that only starts the same letters is another name.
    bad('components/controls/TextField.vue', '<div class="text-fields" />', 'text-fields', 'text-field'),
    bad('components/overlays/Modal.vue', '<Panel backdrop-class="dim" />', 'dim', 'modal'),
    bad('components/controls/ControlHint.vue', '<p class="control-hint" />', 'field-hint', 'control-hint', {
      style: '<style scoped>\n.control-hint { color: red; }\n.field-hint { margin: 0; }\n</style>\n',
    }),
    bad('components/controls/TextField.vue', "<div :class=\"isOpen ? 'menu' : ''\" />", 'menu', 'text-field'),
    // :deep() reaches a child's class, which is still a name this file writes.
    bad('components/controls/ControlHint.vue', '<p class="control-hint" />', 'field-hint', 'control-hint', {
      style: '<style scoped>\n.control-hint :deep(.field-hint) { margin: 0; }\n</style>\n',
    }),
    // A custom guide path appears in the message.
    bad('components/controls/ControlHint.vue', '<p class="field-hint" />', 'field-hint', 'control-hint', {
      options: [{ guide: 'docs/styling.md' }],
      at: 'docs/styling.md',
    }),
    // The allowlist covers only the classes it names.
    bad('components/controls/TextField.vue', '<div class="field other" />', 'other', 'text-field', {
      options: [{ allow: { 'controls/TextField.vue': ['field'] } }],
    }),
  ],
});

if (tsParser) {
  const tsTester = new RuleTester({
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tsParser },
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
  });
  const tsFile = (script, template, extra = {}) => ({
    filename: '/project/src/components/controls/ControlHint.vue',
    code: `<script setup lang="ts">\n${script}\n</script>\n<template>${template}</template>\n`,
    ...extra,
  });

  tsTester.run('class-name-prefix (TypeScript)', rule, {
    valid: [tsFile('const n = 1 as number;', '<p class="control-hint" />')],
    invalid: [
      tsFile('const n: number = 1;\ndefineProps<{ title: string }>();', '<p class="field-hint" />', {
        errors: [{ messageId: 'prefix', data: { name: 'field-hint', prefix: 'control-hint', guide } }],
      }),
    ],
  });
}
```
</details>

### `local/no-shared-class`

Reports a class that belongs to another component. A class belongs to the component whose kebab-case name is the class or starts it followed by a hyphen, so `control-hint` and `control-hint-text` belong to `ControlHint.vue`. When two names fit, the longer one wins: `radio-option-group-label` belongs to `RadioOptionGroup.vue` and not to `RadioOption.vue`. A component that writes another component's class, in a template or in a `<style scoped>` selector such as `:deep(.control-hint)`, writes markup it does not draw, and the repair is to pass the content through that component's props or slots. A consumer that puts another component's name on its own wrapper (`<div class="modal">` in `SettingsModal.vue` while `containers/Modal.vue` exists) is reported by this rule and by `local/class-name-prefix`, and the repair is a class named after the consumer (`settings-modal-dialog`). The rule collects the names of every `.vue` file under `src/components/`, reads the class-bearing attributes of the linted template and the selectors of its scoped styles, and reports each class whose owner is another file. A component's own classes are never reported here, because `local/class-name-prefix` covers a misnamed one, and a class with no owner is not this rule's concern. Two components with the same file name in different folders (`board/Toolbar.vue` and `ticket/Toolbar.vue`) share their root class, and each styles it in its own scoped style. Two options adjust the rule: `allow` maps a class to the reason it may be written outside its component, as `{ 'control-hint': 'A layout restyles every hint.' }`, and `guide` replaces the path that the message points to. Ids and attributes such as `point-at` are not classes and are not compared.

<details><summary>no-shared-class.js</summary>

```js
import { existsSync } from 'node:fs';
import { basename, relative } from 'node:path';
import { elementClasses, kebab, srcRoot, styleClasses, vueFiles } from '../classes.js';

const GUIDE = 'docs/wiki/coding/vue/styling.md';

// The component that draws a class: the longest kebab-case name that equals the class or starts it with a hyphen.
const ownerOf = (name, components) =>
  components
    .filter(({ kebab: own }) => name === own || name.startsWith(`${own}-`))
    .sort((a, b) => b.kebab.length - a.kebab.length)[0];

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Report a class that belongs to another component' },
    schema: [
      {
        type: 'object',
        properties: { allow: { type: 'object', additionalProperties: { type: 'string' } }, guide: { type: 'string' } },
        additionalProperties: false,
      },
    ],
    messages: {
      owned:
        "{{ name }} belongs to {{ owner }}. Pass its content through that component's props or slots ({{ guide }}).",
    },
  },
  create(context) {
    return {
      Program(node) {
        const root = srcRoot(context.filename);
        if (!root) return;
        const self = context.filename.replaceAll('\\', '/');
        const { allow = {}, guide = GUIDE } = context.options[0] ?? {};
        const ownName = kebab(basename(self));
        const folder = `${root}/components`;
        const components = (existsSync(folder) ? vueFiles(folder) : [])
          .map((file) => file.replaceAll('\\', '/'))
          .map((file) => ({ file, kebab: kebab(basename(file)) }));
        const report = (name, loc) => {
          if (name in allow) return;
          const owner = ownerOf(name, components);
          if (!owner || owner.file === self || owner.kebab === ownName) return;
          context.report({
            node,
            loc,
            messageId: 'owned',
            data: { name, owner: relative(root, owner.file).replaceAll('\\', '/'), guide },
          });
        };
        const code = context.sourceCode.text;
        for (const { names, loc } of elementClasses(code)) for (const name of names) report(name, loc);
        for (const { name, loc } of styleClasses(code)) report(name, { start: { line: loc.line, column: loc.column } });
      },
    };
  },
};
```
</details>

<details><summary>no-shared-class.test.js</summary>

```js
import { after, before, describe, it } from 'node:test';
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './no-shared-class.js';

RuleTester.describe = describe;
RuleTester.it = it;

// The TypeScript cases run only where @typescript-eslint/parser is installed.
const tsParser = (() => {
  try {
    return createRequire(import.meta.url)('@typescript-eslint/parser');
  } catch {
    return null;
  }
})();
const guide = 'docs/wiki/coding/vue/styling.md';
const sfc = (template, style = '') => `<template>${template}</template>\n${style}`;
const tsSfc = (script, template) =>
  `<script setup lang="ts">\n${script}\n</script>\n<template>${template}</template>\n`;
const dir = mkdtempSync(join(tmpdir(), 'no-shared-class-'));
const at = (path) => join(dir, 'src', 'components', path);

// The components that exist in the project, each drawing its own root class.
const components = {
  'controls/ControlHint.vue': '<p class="control-hint" />',
  'controls/RadioGroup.vue': '<div class="radio-group"><slot /></div>',
  'controls/RadioOption.vue': '<label class="radio-option"><input class="radio-option-input" /></label>',
  'controls/RadioOptionGroup.vue': '<div class="radio-option-group" />',
  'board/Toolbar.vue': '<div class="toolbar" />',
  'ticket/Toolbar.vue': '<div class="toolbar" />',
};

before(() => {
  for (const [path, template] of Object.entries(components)) {
    mkdirSync(dirname(at(path)), { recursive: true });
    writeFileSync(at(path), sfc(template));
  }
  if (tsParser)
    writeFileSync(at('controls/TextField.vue'), tsSfc('const n: number = 1;', '<input class="text-field" />'));
});
after(() => rmSync(dir, { recursive: true, force: true }));

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});
const file = (path, template, { style, ...extra } = {}) => ({
  filename: at(path),
  code: sfc(template, style),
  ...extra,
});
const bad = (path, template, name, owner, { at: pointer = guide, ...extra } = {}) =>
  file(path, template, { ...extra, errors: [{ messageId: 'owned', data: { name, owner, guide: pointer } }] });

tester.run('no-shared-class', rule, {
  valid: [
    // A component writes its own class.
    file('controls/ControlHint.vue', '<p class="control-hint" />'),
    // Content goes through props and slots, and a component tag is not a class.
    file('settings/SettingsModal.vue', '<RadioOption hint="Shown under the option" />'),
    file(
      'settings/SettingsModal.vue',
      '<RadioGroup label="Done column"><RadioOption value="sprint">Active sprint</RadioOption></RadioGroup>',
    ),
    // The longer name draws the class, and this file is that component.
    file('controls/RadioOptionGroup.vue', '<div class="radio-option-group-label" />'),
    // Two components with the same file name each write their own root class.
    file('board/Toolbar.vue', '<div class="toolbar" />'),
    file('ticket/Toolbar.vue', '<div class="toolbar" />'),
    // A class that no component draws is not this rule's concern.
    file('settings/SettingsModal.vue', '<div class="settings-modal" />'),
    // A class that only starts with the same letters is another name.
    file('settings/SettingsModal.vue', '<p class="control-hints" />'),
    // An id and a point-at target are not classes.
    file('settings/SettingsModal.vue', '<div id="control-hint" point-at="control-hint" />'),
    // An allowed class may be written outside its component.
    file('settings/SettingsModal.vue', '<p class="control-hint" />', {
      options: [{ allow: { 'control-hint': 'A layout restyles every hint.' } }],
    }),
    // A file outside src/ is not checked.
    { filename: '/elsewhere/SettingsModal.vue', code: sfc('<p class="control-hint" />') },
    // A project that has no components folder yet is linted without an error.
    { filename: join(dir, 'app', 'src', 'views', 'Zed.vue'), code: sfc('<div class="zed-title" />') },
  ],
  invalid: [
    bad(
      'settings/SettingsModal.vue',
      '<p class="control-hint" />',
      'control-hint',
      'components/controls/ControlHint.vue',
    ),
    bad(
      'settings/SettingsModal.vue',
      '<p class="callout control-hint-text" />',
      'control-hint-text',
      'components/controls/ControlHint.vue',
    ),
    bad(
      'settings/SettingsModal.vue',
      "<p :class=\"['x', { 'control-hint': on }]\" />",
      'control-hint',
      'components/controls/ControlHint.vue',
    ),
    bad(
      'settings/SettingsModal.vue',
      '<Modal backdrop-class="control-hint" />',
      'control-hint',
      'components/controls/ControlHint.vue',
    ),
    // The longest matching name draws the class.
    bad(
      'settings/SettingsModal.vue',
      '<div class="radio-option-group-label" />',
      'radio-option-group-label',
      'components/controls/RadioOptionGroup.vue',
    ),
    // A scoped selector that names another component's class.
    bad(
      'settings/SettingsModal.vue',
      '<div class="settings-modal" />',
      'control-hint',
      'components/controls/ControlHint.vue',
      {
        style: '<style scoped>\n.settings-modal :deep(.control-hint) { margin: 0; }\n</style>\n',
      },
    ),
    // The allowlist covers only the classes it names.
    bad(
      'settings/SettingsModal.vue',
      '<p class="control-hint radio-option" />',
      'radio-option',
      'components/controls/RadioOption.vue',
      { options: [{ allow: { 'control-hint': 'A layout restyles every hint.' } }] },
    ),
    // The guide path is replaceable.
    bad(
      'settings/SettingsModal.vue',
      '<p class="control-hint" />',
      'control-hint',
      'components/controls/ControlHint.vue',
      {
        options: [{ guide: 'docs/styling.md' }],
        at: 'docs/styling.md',
      },
    ),
  ],
});

if (tsParser) {
  const tsTester = new RuleTester({
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tsParser },
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
  });
  const tsFile = (path, script, template, extra = {}) => ({
    filename: at(path),
    code: tsSfc(script, template),
    ...extra,
  });

  tsTester.run('no-shared-class (TypeScript)', rule, {
    valid: [
      // Linting a lang="ts" file while a lang="ts" sibling exists must not crash.
      tsFile('settings/SettingsModal.vue', 'defineProps<{ title: string }>();', '<div class="settings-modal" />'),
    ],
    invalid: [
      tsFile('settings/SettingsModal.vue', 'const n: number = 1;', '<p class="control-hint" />', {
        errors: [
          { messageId: 'owned', data: { name: 'control-hint', owner: 'components/controls/ControlHint.vue', guide } },
        ],
      }),
      // A plain-JS template is still compared against a TypeScript sibling.
      {
        filename: at('settings/SettingsModal.vue'),
        code: sfc('<input class="text-field" />'),
        errors: [
          { messageId: 'owned', data: { name: 'text-field', owner: 'components/controls/TextField.vue', guide } },
        ],
      },
    ],
  });
}
```
</details>

### `local/no-unstyled-class`

Reports a class that a component writes and that none of its own `<style scoped>` selectors names. Outside the generic folders (domain folders, `shells/`, `renderless/`, `layouts/`, `pages/` and `App.vue`) a class exists for the component's own style. A component whose look the primitives already give, such as `<Flex align="center" gap="small">`, writes no class, and when a test or a debugging session needs to find it, it identifies itself with `data-component="KanbanToolbar"`. The rule reads the class-bearing attributes of the template (`class`, `:class` and every `*-class` prop, as `local/class-name-prefix` does) and the classes named in the selectors of each `<style scoped>` block, including a class inside `:deep()`, `:where()` or `:is()` and a nested `&-part` selector. A file with no scoped style reports every class it writes, and so does a file whose only style is a plain `<style>` block, because the rule reads only scoped plain CSS. A component whose scoped style the rule cannot read (another `lang`, or CSS that does not parse) is not checked. The config turns the rule on for `src/**/*.vue` except the generic folders (`containers/`, `controls/`, `feedback/`, `display/`, `images/`, `selection/`, `animations/`, `icons/` and `illustrations/`), where a primitive's class is its own style hook and a consumer's restyle goes through that class. Two options adjust the rule: `allow` lists classes that need no style in the component, as `['dark']`, and `guide` replaces the path that the message points to.

<details><summary>no-unstyled-class.js</summary>

```js
import { basename } from 'node:path';
import { elementClasses, hasUnreadScopedStyle, styleClasses } from '../classes.js';

const GUIDE = 'docs/wiki/coding/vue/styling.md';

// A class a component writes is styled by that component's own scoped style.
export default {
  meta: {
    type: 'suggestion',
    docs: { description: "Write a class outside the generic folders only for the component's own scoped style" },
    schema: [
      {
        type: 'object',
        properties: { allow: { type: 'array', items: { type: 'string' } }, guide: { type: 'string' } },
        additionalProperties: false,
      },
    ],
    messages: {
      unstyled:
        '{{ name }} is not styled in this component. A class outside the generic folders is for the component\'s own styles; identify the component with data-component="{{ component }}" ({{ guide }}).',
    },
  },
  create(context) {
    return {
      Program(node) {
        const path = context.filename.replaceAll('\\', '/');
        if (!path.endsWith('.vue')) return;
        const { allow = [], guide = GUIDE } = context.options[0] ?? {};
        const component = basename(path, '.vue');
        const code = context.sourceCode.text;
        // Without the classes of a scoped style the rule cannot read, it cannot tell which classes are styled.
        if (hasUnreadScopedStyle(code)) return;
        const styled = new Set(styleClasses(code).map(({ name }) => name));
        for (const { names, loc } of elementClasses(code)) {
          for (const name of names) {
            if (styled.has(name) || allow.includes(name)) continue;
            context.report({ node, loc, messageId: 'unstyled', data: { name, component, guide } });
          }
        }
      },
    };
  },
};
```
</details>

<details><summary>no-unstyled-class.test.js</summary>

```js
import { describe, it } from 'node:test';
import { createRequire } from 'node:module';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './no-unstyled-class.js';

RuleTester.describe = describe;
RuleTester.it = it;

// The TypeScript cases run only where @typescript-eslint/parser is installed.
const tsParser = (() => {
  try {
    return createRequire(import.meta.url)('@typescript-eslint/parser');
  } catch {
    return null;
  }
})();
const guide = 'docs/wiki/coding/vue/styling.md';
const sfc = (template, style = '') => `<template>${template}</template>\n${style}`;
const scoped = (css) => `<style scoped>\n${css}\n</style>\n`;

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});
const file = (path, template, { style, ...extra } = {}) => ({
  filename: `/project/src/${path}`,
  code: sfc(template, style),
  ...extra,
});
const bad = (path, template, name, component, { at: pointer = guide, ...extra } = {}) =>
  file(path, template, { ...extra, errors: [{ messageId: 'unstyled', data: { name, component, guide: pointer } }] });

tester.run('no-unstyled-class', rule, {
  valid: [
    // A component the primitives already style identifies itself with data-component and writes no class.
    file('components/board/KanbanToolbar.vue', '<Flex data-component="KanbanToolbar" gap="small" align="center" />'),
    // A class is valid when the component's scoped style names it.
    file('components/board/KanbanColumn.vue', '<Flex class="kanban-column" />', {
      style: scoped('.kanban-column { background: var(--surface-muted); }'),
    }),
    // A *-class prop is styled through :deep().
    file('components/settings/SettingsModal.vue', '<Modal content-class="settings-modal-content" />', {
      style: scoped(':deep(.settings-modal-content) { padding: 0; }'),
    }),
    // A scoped block in a preprocessor language is not read, so the component is not checked.
    file('components/board/KanbanColumn.vue', '<Flex class="kanban-column" />', {
      style: '<style scoped lang="scss">\n.kanban-column { &:hover { color: red; } }\n</style>\n',
    }),
    // A scoped block of CSS that does not parse is skipped without throwing, so the component is not checked.
    file('components/board/KanbanColumn.vue', '<Flex class="kanban-column" />', {
      style: scoped('.kanban-column { background: var(--surface-muted);'),
    }),
    // A class in :where(), :is() or a nested selector is named.
    file('components/board/KanbanColumn.vue', '<Flex class="kanban-column"><p class="kanban-column-title" /></Flex>', {
      style: scoped('.kanban-column {\n  &-title { margin: 0; }\n}'),
    }),
    file('components/board/KanbanColumn.vue', '<Flex :class="[\'kanban-column\', { active: isActive }]" />', {
      style: scoped(':where(.kanban-column.active) { outline: 1px solid; }'),
    }),
    // An allowed class needs no style.
    file('components/board/KanbanColumn.vue', '<Flex class="dark" />', { options: [{ allow: ['dark'] }] }),
    // A file that writes no class has nothing to report.
    file('pages/BoardPage.vue', '<Flex data-component="BoardPage" />'),
  ],
  invalid: [
    // A class that only names the component.
    bad('components/board/KanbanToolbar.vue', '<Flex class="kanban-toolbar" />', 'kanban-toolbar', 'KanbanToolbar'),
    // Only the class the style does not name is reported.
    bad(
      'components/board/KanbanColumn.vue',
      '<Flex class="kanban-column"><p class="kanban-column-title" /></Flex>',
      'kanban-column-title',
      'KanbanColumn',
      { style: scoped('.kanban-column { background: var(--surface-muted); }') },
    ),
    // A plain <style> block is not the component's own scoped style.
    bad('components/board/KanbanColumn.vue', '<Flex class="kanban-column" />', 'kanban-column', 'KanbanColumn', {
      style: '<style>\n.kanban-column { background: var(--surface-muted); }\n</style>\n',
    }),
    // A *-class prop and a :class binding are classes the component writes.
    bad(
      'components/settings/SettingsModal.vue',
      '<Modal content-class="settings-modal-content" />',
      'settings-modal-content',
      'SettingsModal',
    ),
    bad('pages/BoardPage.vue', '<Flex :class="[\'board-page\']" />', 'board-page', 'BoardPage'),
    // The allowlist covers only the classes it names.
    bad('components/board/KanbanColumn.vue', '<Flex class="dark light" />', 'light', 'KanbanColumn', {
      options: [{ allow: ['dark'] }],
    }),
    // A custom guide path appears in the message.
    bad('components/board/KanbanToolbar.vue', '<Flex class="kanban-toolbar" />', 'kanban-toolbar', 'KanbanToolbar', {
      options: [{ guide: 'docs/styling.md' }],
      at: 'docs/styling.md',
    }),
  ],
});

if (tsParser) {
  const tsTester = new RuleTester({
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tsParser },
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
  });
  const tsFile = (script, template, extra = {}) => ({
    filename: '/project/src/components/board/KanbanToolbar.vue',
    code: `<script setup lang="ts">\n${script}\n</script>\n<template>${template}</template>\n`,
    ...extra,
  });

  tsTester.run('no-unstyled-class (TypeScript)', rule, {
    valid: [tsFile('const n = 1 as number;', '<Flex data-component="KanbanToolbar" />')],
    invalid: [
      tsFile('const n: number = 1;\ndefineProps<{ title: string }>();', '<Flex class="kanban-toolbar" />', {
        errors: [{ messageId: 'unstyled', data: { name: 'kanban-toolbar', component: 'KanbanToolbar', guide } }],
      }),
    ],
  });
}
```
</details>

### `local/import-direction`

Reports an import that points the wrong way between component folders. A shared folder is a tier: `controls/`, `containers/`, `feedback/`, `display/`, `images/`, `selection/`, `shells/` and `renderless/` may import components from `controls/`, `icons/`, `animations/`, `illustrations/`, `renderless/`, `containers/`, `feedback/`, `display/`, `images/` and `selection/`, `icons/` and `illustrations/` import nothing from another folder, and `animations/` imports only from `animations/`. A shell that needs a domain piece takes it through a slot, and a layout fills the slot. The rule reads each `ImportDeclaration` whose source starts with `@/components/<folder>/`, and likewise each re-export with a source (`export { x } from`, `export * from`) and each `import()` with a string literal, in a `.vue`, `.js` or `.ts` file under `src/components/<folder>/` where `<folder>` is a key of the `folders` option. An import from the file's own folder is always valid, and a folder that is not a key (a domain folder such as `settings/`) is not checked. An import of anything other than a component, such as `@/composables/useSidebarToggle.js`, is not this rule's concern. Two options adjust the rule: `folders` maps a folder to the folders it may import from and replaces the default map, as `{ folders: { controls: ['icons'] } }`, and `guide` replaces the path that the message points to. The message names the importing folder, the allowed folders joined with a comma, and the full import source, and an empty list renders as `its own folder`.

<details><summary>import-direction.js</summary>

```js
const GUIDE = 'docs/wiki/coding/vue/structure.md';
const SHARED = [
  'controls',
  'icons',
  'animations',
  'illustrations',
  'renderless',
  'containers',
  'feedback',
  'display',
  'images',
  'selection',
];
const DIRECTIONS = {
  controls: SHARED,
  shells: SHARED,
  renderless: SHARED,
  containers: SHARED,
  feedback: SHARED,
  display: SHARED,
  images: SHARED,
  selection: SHARED,
  icons: [],
  illustrations: [],
  animations: ['animations'],
};

// A component folder may import only the folders its tier lists, and always its own.
export default {
  meta: {
    type: 'problem',
    docs: { description: 'Keep component imports pointing from a tier toward the folders it may use' },
    schema: [
      {
        type: 'object',
        properties: {
          folders: { type: 'object', additionalProperties: { type: 'array', items: { type: 'string' } } },
          guide: { type: 'string' },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      direction:
        'components/{{ from }}/ may import components only from {{ allowed }}. Take {{ target }} through a slot or a prop ({{ guide }}).',
    },
  },
  create(context) {
    const path = context.filename.replaceAll('\\', '/');
    const at = path.lastIndexOf('/src/components/');
    if (at < 0 || !/\.(vue|js|ts)$/.test(path)) return {};
    const parts = path.slice(at + '/src/components/'.length).split('/');
    if (parts.length < 2) return {};
    const from = parts[0];
    const { folders: directions = DIRECTIONS, guide = GUIDE } = context.options[0] ?? {};
    if (!Object.hasOwn(directions, from)) return {};
    const allowed = directions[from];
    const check = (node, target) => {
      if (typeof target !== 'string') return;
      const folder = /^@\/components\/([a-z][a-z0-9-]*)\//.exec(target)?.[1];
      if (!folder || folder === from || allowed.includes(folder)) return;
      context.report({
        node,
        messageId: 'direction',
        data: { from, allowed: allowed.length ? allowed.join(', ') : 'its own folder', target, guide },
      });
    };
    return {
      ImportDeclaration(node) {
        check(node, node.source.value);
      },
      ExportNamedDeclaration(node) {
        if (node.source) check(node, node.source.value);
      },
      ExportAllDeclaration(node) {
        check(node, node.source.value);
      },
      ImportExpression(node) {
        check(node, node.source.value);
      },
    };
  },
};
```
</details>

<details><summary>import-direction.test.js</summary>

```js
import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './import-direction.js';

RuleTester.describe = describe;
RuleTester.it = it;

const guide = 'docs/wiki/coding/vue/structure.md';
const shared =
  'controls, icons, animations, illustrations, renderless, containers, feedback, display, images, selection';
const sfc = (source) => `<script setup>\nimport Piece from '${source}';\n</script>\n<template><Piece /></template>\n`;

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});
const file = (path, source, extra = {}) => ({ filename: `/project/src/${path}`, code: sfc(source), ...extra });
const bad = (path, source, from, allowed, extra = {}) =>
  file(path, source, {
    ...extra,
    errors: [{ messageId: 'direction', data: { from, allowed, target: source, guide } }],
  });

tester.run('import-direction', rule, {
  valid: [
    // A control may import an icon.
    file('components/controls/Select.vue', '@/components/icons/IconChevron.vue'),
    // A control may import a renderless component.
    file('components/controls/Select.vue', '@/components/renderless/MediaQuery.vue'),
    // Every tier may import the feedback, display and images folders.
    file('components/controls/Select.vue', '@/components/feedback/Badge.vue'),
    file('components/images/Avatar.vue', '@/components/display/VisuallyHidden.vue'),
    // A shell may import something that is not a component.
    file('components/shells/AppBar.vue', '@/composables/useSidebarToggle.js'),
    // A domain folder is not checked.
    file('components/settings/SettingsModal.vue', '@/components/controls/RadioGroup.vue'),
    file('components/settings/SettingsModal.vue', '@/components/ticket/PriorityMark.vue'),
    // An import from the file's own folder is always valid.
    file('components/icons/IconCheck.vue', '@/components/icons/BaseStroke.vue'),
    file('components/animations/Fade.vue', '@/components/animations/Easing.vue'),
    // A layout is outside components/ and is not checked.
    file('layouts/default.vue', '@/components/settings/SettingsTrigger.vue'),
    { filename: '/elsewhere/components/controls/Select.vue', code: sfc('@/components/ticket/PriorityMark.vue') },
    // A file directly in components/ has no folder.
    file('components/Loose.vue', '@/components/ticket/PriorityMark.vue'),
    // A .js file is checked with the same map.
    {
      filename: '/project/src/components/controls/options.js',
      code: "import Chevron from '@/components/icons/IconChevron.vue';\n",
    },
    // The option replaces the map.
    file('components/controls/Select.vue', '@/components/ticket/PriorityMark.vue', {
      options: [{ folders: { controls: ['ticket'] } }],
    }),
    // An export without a source declares nothing to check.
    { filename: '/project/src/components/controls/options.js', code: 'export const size = 4;\n' },
    // A dynamic import of a variable is not a string literal and is not checked.
    { filename: '/project/src/components/controls/options.js', code: 'const load = (path) => import(path);\n' },
  ],
  invalid: [
    bad('components/containers/DropMenu.vue', '@/components/ticket/PriorityMark.vue', 'containers', shared),
    bad('components/shells/AppBar.vue', '@/components/settings/SettingsTrigger.vue', 'shells', shared),
    bad('components/renderless/Toggle.vue', '@/components/ticket/PriorityMark.vue', 'renderless', shared),
    bad('components/containers/Card.vue', '@/components/settings/SettingsTrigger.vue', 'containers', shared),
    bad('components/feedback/Banner.vue', '@/components/settings/SettingsTrigger.vue', 'feedback', shared),
    // A folder with an empty list imports only its own.
    bad('components/icons/IconCheck.vue', '@/components/controls/Button.vue', 'icons', 'its own folder'),
    bad('components/illustrations/Empty.vue', '@/components/icons/IconCheck.vue', 'illustrations', 'its own folder'),
    bad('components/animations/Fade.vue', '@/components/icons/IconCheck.vue', 'animations', 'animations'),
    // A named re-export from a shared folder is checked as well.
    {
      filename: '/project/src/components/containers/DropMenu.vue',
      code: "<script>\nexport { default as Mark } from '@/components/ticket/PriorityMark.vue';\n</script>\n",
      errors: [
        {
          messageId: 'direction',
          data: { from: 'containers', allowed: shared, target: '@/components/ticket/PriorityMark.vue', guide },
        },
      ],
    },
    // An export-all from a shared folder is checked as well.
    {
      filename: '/project/src/components/controls/options.js',
      code: "export * from '@/components/ticket/PriorityMark.vue';\n",
      errors: [
        {
          messageId: 'direction',
          data: { from: 'controls', allowed: shared, target: '@/components/ticket/PriorityMark.vue', guide },
        },
      ],
    },
    // A dynamic import with a string literal is checked as well.
    {
      filename: '/project/src/components/controls/options.js',
      code: "const Mark = () => import('@/components/ticket/PriorityMark.vue');\n",
      errors: [
        {
          messageId: 'direction',
          data: { from: 'controls', allowed: shared, target: '@/components/ticket/PriorityMark.vue', guide },
        },
      ],
    },
    // A script file under a shared folder is checked as well.
    {
      filename: '/project/src/components/controls/options.js',
      code: "import Mark from '@/components/ticket/PriorityMark.vue';\n",
      errors: [
        {
          messageId: 'direction',
          data: { from: 'controls', allowed: shared, target: '@/components/ticket/PriorityMark.vue', guide },
        },
      ],
    },
    // The option replaces the map, so a default folder can become forbidden.
    bad('components/controls/Select.vue', '@/components/icons/IconChevron.vue', 'controls', 'ticket', {
      options: [{ folders: { controls: ['ticket'] } }],
    }),
    // A custom guide path appears in the message.
    {
      ...file('components/containers/DropMenu.vue', '@/components/ticket/PriorityMark.vue', {
        options: [{ guide: 'docs/structure.md' }],
      }),
      errors: [
        {
          messageId: 'direction',
          data: {
            from: 'containers',
            allowed: shared,
            target: '@/components/ticket/PriorityMark.vue',
            guide: 'docs/structure.md',
          },
        },
      ],
    },
  ],
});
```
</details>

### `local/molecule-elements`

Reports a layout, grouping, table, list or control element in a component that imports another component. A component's tier comes from its imports: a file whose script imports no `.vue` component is an atom and renders native elements freely, and a file that imports one is a molecule or an organism and composes the primitives. The rule reads each `ImportDeclaration` and each dynamic `import()` of the script (a plain `<script>`, a `<script setup>` or both) whose source ends in `.vue`, so a component loaded with `defineAsyncComponent` counts too, and then reports these elements of the template, each with a message that names the component to use: `div`, `span`, `section`, `article`, `aside`, `nav`, `header`, `footer`, `main` and `form` (`Flex`, `Grid` or `Block`, with the element in `tag`), `table` and its parts (`PlainTable` and its parts, or `DataTable`), `ul`, `ol` and `li` (`List` and `ListItem`), `fieldset` and `legend` (`ControlGroup`), `button`, `select` and `label` (a control), and `dialog` (`Modal`). `input` and `textarea` pass because a molecule renders them, as `TextField` renders its `input`. Elements outside the list (`img`, `hr`, `dl`, `svg` and the text elements `p`, `h1` to `h6`, `strong`, `em`, `small`, `code` and `a`) pass. An import of a module that is not a `.vue` file, such as `@/composables/useToggle.js`, does not make the file a molecule. The config turns the rule on for the generic folders (`containers/`, `controls/`, `feedback/`, `display/`, `images/`, `selection/`, `animations/`, `icons/` and `illustrations/`); outside them `vue/no-restricted-html-elements` reports the layout, grouping, table, list and control elements in every file, `input` and `textarea` included. The rule takes no options.

<details><summary>molecule-elements.js</summary>

```js
const LAYOUT = ['div', 'span', 'section', 'article', 'aside', 'nav', 'header', 'footer', 'main', 'form'];
const TABLE = ['table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td'];
const LIST = ['ul', 'ol', 'li'];
const GROUP = ['fieldset', 'legend'];
const CONTROL = ['button', 'select', 'label'];

const MESSAGE_OF = new Map([
  ...LAYOUT.map((name) => [name, 'layout']),
  ...TABLE.map((name) => [name, 'table']),
  ...LIST.map((name) => [name, 'list']),
  ...GROUP.map((name) => [name, 'group']),
  ...CONTROL.map((name) => [name, 'control']),
  ['dialog', 'dialog'],
]);

// A component that imports another component is a molecule or an organism, and composes the primitives.
export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Report layout, grouping, table, list and control elements in a component that imports components',
    },
    schema: [],
    messages: {
      layout: 'Use Flex, Grid or Block from components/containers/, and pass the element as tag.',
      table: 'Use PlainTable and its parts, or DataTable, from components/display/.',
      list: 'Use List and ListItem from components/containers/.',
      group: 'Use ControlGroup from components/controls/.',
      control: 'Use a control from components/controls/.',
      dialog: 'Use Modal from components/containers/.',
    },
  },
  create(context) {
    if (!context.filename.endsWith('.vue')) return {};
    const services = context.sourceCode.parserServices;
    if (!services?.defineTemplateBodyVisitor) return {};
    let composes = false;
    const markComposing = (node) => {
      if (typeof node.source.value === 'string' && node.source.value.endsWith('.vue')) composes = true;
    };
    const script = { ImportDeclaration: markComposing, ImportExpression: markComposing };
    const template = {
      VElement(node) {
        if (!composes) return;
        const messageId = MESSAGE_OF.get(node.rawName);
        if (messageId) context.report({ node: node.startTag, messageId });
      },
    };
    return services.defineTemplateBodyVisitor(template, script);
  },
};
```
</details>

<details><summary>molecule-elements.test.js</summary>

```js
import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './molecule-elements.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});
const component = "import Flex from '@/components/containers/Flex.vue';";
const composable = "import { useToggle } from '@/composables/useToggle.js';";
const sfc = (template, script = component) =>
  `<script setup>\n${script}\n</script>\n<template>${template}</template>\n`;
const file = (template, script, extra = {}) => ({
  filename: '/project/src/components/controls/TextField.vue',
  code: sfc(template, script),
  ...extra,
});
const bad = (template, messageId, script) => file(template, script, { errors: [{ messageId }] });
const raw = (code, extra = {}) => ({ filename: '/project/src/components/controls/TextField.vue', code, ...extra });
const relative = "import Flex from './Flex.vue';";

tester.run('molecule-elements', rule, {
  valid: [
    // A file that imports no component is an atom and renders any element.
    file('<div><button type="button" /></div>', ''),
    // An import of a composable does not make the file a molecule.
    file('<div />', composable),
    // input, textarea, the text elements and img pass in a molecule.
    file('<Flex><input /><textarea /><p /><img /></Flex>'),
    file('<Flex><h2 /><strong /><a /><hr /><dl /></Flex>'),
    // A component tag in a molecule is not a native element.
    file('<Flex><Button /></Flex>', `${component}\nimport Button from '@/components/controls/Button.vue';`),
    // A file whose only import is the plain script's composable stays an atom.
    raw(`<script>\n${composable}\n</script>\n<script setup>\nconst a = 1;\n</script>\n<template><div /></template>\n`),
    // A file that is not a Vue component is not checked.
    { filename: '/project/src/composables/useToggle.js', code: 'export const a = 1;' },
  ],
  invalid: [
    bad('<div />', 'layout'),
    bad('<Flex><span /></Flex>', 'layout'),
    bad('<Flex><button type="button" /></Flex>', 'control'),
    bad('<Flex><label /></Flex>', 'control'),
    bad('<Flex><select /></Flex>', 'control'),
    file('<Flex><ul /></Flex>', undefined, { errors: [{ messageId: 'list' }] }),
    // Both the ul and its li are reported.
    file('<Flex><ul><li /></ul></Flex>', undefined, { errors: [{ messageId: 'list' }, { messageId: 'list' }] }),
    bad('<Flex><fieldset /></Flex>', 'group'),
    bad('<Flex><dialog /></Flex>', 'dialog'),
    bad('<Flex><table /></Flex>', 'table'),
    // A composable import next to a component import still leaves a molecule.
    bad('<div />', 'layout', `${composable}\n${component}`),
    // A plain script with a relative import marks the file as composing.
    raw(`<script>\n${relative}\n</script>\n<template><Flex><span /></Flex></template>\n`, {
      errors: [{ messageId: 'layout' }],
    }),
    // With both script blocks, the import in the plain one marks the file.
    raw(
      `<script>\n${relative}\n</script>\n<script setup>\nconst a = 1;\n</script>\n<template><Flex><span /></Flex></template>\n`,
      {
        errors: [{ messageId: 'layout' }],
      },
    ),
    // A lazily loaded component marks the file as composing.
    bad(
      '<div />',
      'layout',
      "import { defineAsyncComponent } from 'vue';\nconst Lazy = defineAsyncComponent(() => import('./Lazy.vue'));",
    ),
  ],
});
```
</details>

### `local/no-own-surface`
**Priority:** Strongly Recommended · **Enforced by:** `local/no-own-surface`

Reports a component that imports another component and draws its own surface. A surface is the plane with a background, a border, a radius and an elevation, and `Sheet` in `containers/` is the atom that paints it from the design tokens, so a molecule or an organism composes `Sheet` and styles no surface. The component is a molecule or an organism as `local/molecule-elements` decides it: its script, plain or `<script setup>`, has an `ImportDeclaration` or a dynamic `import()` whose source ends in `.vue`. The rule then reads each plain-CSS rule of the `<style scoped>` blocks, resolving nested selectors, and reports a rule that sets a background (`background` or `background-color` with a value other than `transparent`, `none`, `inherit`, `initial`, `unset` or `currentColor`) together with a border (a `border` shorthand or a side or logical-side border, other than `none` or a zero width) or a radius (`border-radius` or a corner radius, other than a zero value). A background alone, a border alone and a transparent background with a radius pass, and so do a mark drawn by a pseudo-element such as `::before` and a rule whose subject is inside `:deep()`, which styles content the component's template does not render, and so does a rule in a style that is not scoped, a style in a language other than plain CSS and CSS that does not parse. An atom styles its own native element and is not checked, and `containers/Sheet.vue` is skipped because it is the surface. The message names the selector and points to `Sheet`, and the `guide` option replaces the path that it ends with. The rule is in the config block of every `.vue` file under `src/`.

<details><summary>no-own-surface.js</summary>

```js
import { parseCss, resolved } from '../classes.js';

const GUIDE = 'docs/wiki/coding/vue/structure.md';

const NO_FILL = new Set(['transparent', 'none', 'inherit', 'initial', 'unset', 'currentcolor']);
const BORDER = /^border(-(top|right|bottom|left|block|inline)(-(start|end))?)?$/;
const RADIUS = /^border(-(top|bottom)-(left|right)|-(start|end)-(start|end))?-radius$/;
const PSEUDO_ELEMENT = /::[\w-]+(\([^)]*\))?$|:(before|after|first-line|first-letter)$/i;
const ZERO = /^[+-]?0*\.?0+([a-z%]+)?$/;

const isFill = (decl) => /^background(-color)?$/.test(decl.prop) && !NO_FILL.has(decl.value.trim().toLowerCase());
const isBorder = (decl) => {
  if (!BORDER.test(decl.prop)) return false;
  const value = decl.value.trim().toLowerCase();
  return value !== 'none' && !ZERO.test(value.split(/\s+/)[0]);
};
const isRadius = (decl) =>
  RADIUS.test(decl.prop) &&
  !decl.value
    .trim()
    .split(/\s+/)
    .every((part) => ZERO.test(part));

// A mark drawn on an element by a pseudo-element is not a surface a component could compose.
const isPseudoElement = (selector) => PSEUDO_ELEMENT.test(selector.trim());

// A selector whose last compound sits inside :deep() styles content rendered outside the component's template.
function isDeep(selector) {
  const text = selector.trim();
  for (let at = text.indexOf(':deep('); at !== -1; at = text.indexOf(':deep(', at + 1)) {
    let depth = 0;
    let close = -1;
    for (let i = at + 5; i < text.length; i++) {
      if (text[i] === '(') depth++;
      else if (text[i] === ')' && --depth === 0) {
        close = i;
        break;
      }
    }
    if (close !== -1 && !/[\s>+~]/.test(text.slice(close + 1))) return true;
  }
  return false;
}

// The plain-CSS rules of the <style scoped> blocks, each with its selectors, its declarations and its line in the file.
function scopedRules(code) {
  const found = [];
  for (const block of code.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>/g)) {
    if (!/\bscoped\b/.test(block[1])) continue;
    const lang = /\blang=["']?([\w-]+)/.exec(block[1])?.[1];
    const root = !lang || lang === 'css' ? parseCss(block[2]) : null;
    if (!root) continue;
    const start = block.index + block[0].indexOf('>') + 1;
    const line = code.slice(0, start).split('\n').length;
    root.walkRules((rule) => {
      const declarations = rule.nodes.filter((node) => node.type === 'decl');
      const loc = { line: line + rule.source.start.line - 1, column: rule.source.start.column - 1 };
      const selectors = resolved(rule).filter((selector) => !isPseudoElement(selector) && !isDeep(selector));
      if (selectors.length) found.push({ selector: selectors.join(', '), declarations, loc });
    });
  }
  return found;
}

// A component that imports another component composes Sheet for its surface; only an atom draws one on a native element.
export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Report a component that imports components and draws its own surface instead of composing Sheet',
    },
    schema: [{ type: 'object', properties: { guide: { type: 'string' } }, additionalProperties: false }],
    messages: {
      surface:
        '{{ selector }} draws its own surface. Compose Sheet from components/containers/ for the background, border and radius ({{ guide }}).',
    },
  },
  create(context) {
    const path = context.filename.replaceAll('\\', '/');
    if (!path.endsWith('.vue') || path.endsWith('/containers/Sheet.vue')) return {};
    const services = context.sourceCode.parserServices;
    if (!services?.defineTemplateBodyVisitor) return {};
    const { guide = GUIDE } = context.options[0] ?? {};
    let composes = false;
    const markComposing = (node) => {
      if (typeof node.source.value === 'string' && node.source.value.endsWith('.vue')) composes = true;
    };
    const script = {
      ImportDeclaration: markComposing,
      ImportExpression: markComposing,
      'Program:exit'(node) {
        if (!composes) return;
        for (const { selector, declarations, loc } of scopedRules(context.sourceCode.text)) {
          if (declarations.some(isFill) && (declarations.some(isBorder) || declarations.some(isRadius))) {
            context.report({ node, loc, messageId: 'surface', data: { selector, guide } });
          }
        }
      },
    };
    return services.defineTemplateBodyVisitor({}, script);
  },
};
```
</details>

<details><summary>no-own-surface.test.js</summary>

```js
import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './no-own-surface.js';

RuleTester.describe = describe;
RuleTester.it = it;

const guide = 'docs/wiki/coding/vue/structure.md';
const IMPORT = "<script setup>\nimport Flex from '@/components/containers/Flex.vue';\n</script>\n";
const scoped = (css) => `<style scoped>\n${css}\n</style>\n`;
const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});
const molecule = (style, path = 'components/board/KanbanCard.vue') => ({
  filename: `/project/src/${path}`,
  code: `${IMPORT}<template><Flex class="card" /></template>\n${style}`,
});
const atom = (style, path = 'components/controls/Badge.vue') => ({
  filename: `/project/src/${path}`,
  code: `<template><span class="badge" /></template>\n${style}`,
});
const bad = (style, selector, { path, at = guide, line = 6, ...extra } = {}) => ({
  ...molecule(style, path),
  ...extra,
  errors: [{ messageId: 'surface', data: { selector, guide: at }, line }],
});

tester.run('no-own-surface', rule, {
  valid: [
    // An atom styles its own native element.
    atom(scoped('.badge { background: var(--surface); border: 1px solid var(--border); border-radius: 4px; }')),
    // A border alone, a background alone, or a transparent background with a radius is not a surface.
    molecule(scoped('.card { border: 1px solid var(--border); }')),
    molecule(scoped('.card { background: var(--surface); }')),
    molecule(scoped('.card { background: transparent; border-radius: 4px; }')),
    molecule(scoped('.card { background-color: none; border-bottom: 1px solid red; }')),
    // A zero border or radius is not drawn.
    molecule(scoped('.card { background: var(--surface); border: 0; border-radius: 0; border-top: none; }')),
    molecule(scoped('.card { background: var(--surface); border-top: 0px solid red; }')),
    // Sheet is the surface atom, even when it imports a component.
    {
      ...molecule(
        scoped('.sheet { background: var(--surface); border: 1px solid red; }'),
        'components/containers/Sheet.vue',
      ),
    },
    // A file that imports only scripts does not compose components.
    {
      filename: '/project/src/components/board/Plain.vue',
      code: `<script setup>\nimport { ref } from 'vue';\nimport { x } from './x.js';\n</script>\n<template><div /></template>\n${scoped('.a { background: red; border: 1px solid; }')}`,
    },
    // An inherited background is not a fill.
    molecule(scoped('.card { background: inherit; border: 1px solid var(--border); }')),
    // A mark drawn by a pseudo-element is not a surface.
    molecule(scoped('.card::before { background: red; border-radius: 2px; border: 1px solid; }')),
    molecule(scoped('.card:after { background: red; border-radius: 2px; }')),
    // Content outside the component's template is styled through :deep().
    molecule(scoped(':deep(.inner) { background: red; border: 1px solid; }')),
    molecule(scoped('.card :deep(.x) { background: red; border-radius: 2px; }')),
    // A border color without a border width draws nothing.
    molecule(scoped('.card { background: red; border-color: var(--border); }')),
    // A style that is not scoped, or not plain CSS, is not read.
    molecule('<style>\n.card { background: red; border: 1px solid; }\n</style>\n'),
    molecule('<style scoped lang="scss">\n.card { background: red; border: 1px solid; }\n</style>\n'),
    molecule(scoped('.card { background: red; border: 1px solid;')),
  ],
  invalid: [
    bad(scoped('.card { background: var(--surface); border: 1px solid var(--border); }'), '.card'),
    bad(scoped('.card { background: var(--surface); border-radius: 4px; }'), '.card'),
    bad(scoped('.card {\n  background-color: red;\n  border-bottom: 1px solid red;\n}'), '.card'),
    bad(
      scoped('@media (max-width: 600px) {\n  .card { background: red; border-start-start-radius: 4px; }\n}'),
      '.card',
      {
        line: 7,
      },
    ),
    bad(scoped(':deep(.inner) .own { background: red; border: 1px solid; }'), ':deep(.inner) .own'),
    bad(scoped('.card {\n  &-title { background: red; border-radius: 2px; }\n}'), '.card-title', { line: 7 }),
    // An organism in a domain folder is checked the same way.
    bad(scoped('.panel { background: red; border: 1px solid; }'), '.panel', {
      path: 'components/settings/SettingsPanel.vue',
    }),
    // A dynamic import marks the file as composing.
    {
      filename: '/project/src/components/board/Lazy.vue',
      code: `<script setup>\nconst Panel = () => import('./Panel.vue');\n</script>\n<template><div /></template>\n${scoped('.a { background: red; border: 1px solid; }')}`,
      errors: [{ messageId: 'surface', data: { selector: '.a', guide }, line: 6 }],
    },
    // A custom guide path appears in the message.
    bad(scoped('.card { background: red; border: 1px solid; }'), '.card', {
      options: [{ guide: 'docs/styling.md' }],
      at: 'docs/styling.md',
    }),
    // The message text.
    {
      ...molecule(scoped('.card { background: red; border: 1px solid; }')),
      errors: [
        {
          message:
            '.card draws its own surface. Compose Sheet from components/containers/ for the background, border and radius (docs/wiki/coding/vue/structure.md).',
        },
      ],
    },
  ],
});
```
</details>

## Stylelint

Stylelint reads the CSS in `.css` files and in the `<style>` blocks of `.vue` files, through `stylelint-config-html`. The two rules ban hex and named colors, so every color is a design token (see [Styling](styling.md)). A project that vendors a design system adds its CSS files to `ignoreFiles`.

`stylelint.config.js`:

```js
export default {
  extends: ['stylelint-config-html/vue'],
  ignoreFiles: ['dist/**'],
  rules: {
    'color-no-hex': true,
    'color-named': 'never',
  },
};
```

## cspell

cspell checks spelling in the files the `files` list names, against the `en-US` dictionary. The script passes no path, so cspell uses that list and skips folders such as `public/` and `src/assets/`. The config lists itself in `ignorePaths`, because its `flagWords` entries would otherwise be reported as forbidden words. The `flagWords` list reports the British spellings that most often slip in, which enforces the US spelling rule in [Principles](principles.md). To add a project word, append it to `words`, keeping the list to real terms such as product, library and domain names. `types` is in `ignorePaths` for the declaration output described under [Prettier](#prettier).

`cspell.json`:

```json
{
  "version": "0.2",
  "language": "en-US",
  "files": ["src/**/*.{js,vue,css}", "eslint/**/*.js", "*.config.js", "index.html", "package.json"],
  "ignorePaths": ["node_modules", "dist", "package-lock.json", "cspell.json", "types"],
  "words": ["composables", "describedby", "quasis", "renderless"],
  "flagWords": ["colour", "behaviour", "normalise", "neighbour", "centre", "favour", "honour", "organise", "grey"]
}
```

## Type check

`jsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "checkJs": true,
    "strict": false,
    "noEmit": true,
    "skipLibCheck": true,
    "paths": { "@/*": ["./src/*"] }
  },
  "vueCompilerOptions": { "htmlAttributes": [] },
  "include": ["src/**/*.js", "src/**/*.vue"]
}
```

This is the JavaScript guide's [type-check config](../javascript/linting.md#type-check) with three changes: `paths` declares the `@/` alias, so the checker resolves the same imports the build does, `include` adds `.vue` files, which `vue-tsc` reads, and `vueCompilerOptions.htmlAttributes` is empty. `@vue/language-core` defaults `htmlAttributes` to `['aria-*']` and then type-checks `aria-label` as the native attribute only. With the empty list, `vue-tsc` maps `aria-label` to the `ariaLabel` prop as Vue does at runtime, so a component can declare `ariaLabel` as `required`. The `lint:types` script is `vue-tsc --noEmit -p jsconfig.json`. The `-p jsconfig.json` is required: without it `vue-tsc` looks for a `tsconfig.json`, finds none and prints its help. `strict` is `false` for the reason the JavaScript guide gives, and there is no `baseUrl`, which TypeScript 6 rejects with error TS5101. TypeScript is pinned to `6.0.3`, because `typescript-eslint` in a TypeScript project declares `typescript >=4.8.4 <6.1.0`.

## Scripts and dependencies

`npm run lint` runs the five checks in order (`lint:js`, `lint:format`, `lint:css`, `lint:spelling`, `lint:types`) and stops at the first one that fails, so a later check does not run until the earlier ones pass. While adopting the guide, run the sub-scripts one at a time to see each report in full. `npm run lint:rules` runs the specs of the local rules and is not part of `lint`. `npm run format` rewrites the files with Prettier and then applies the ESLint fixes.

The `scripts`, `dependencies` and `devDependencies` of `package.json`:

```json
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "lint": "npm run lint:js && npm run lint:format && npm run lint:css && npm run lint:spelling && npm run lint:types",
    "lint:js": "eslint .",
    "lint:format": "prettier --check .",
    "lint:css": "stylelint \"src/**/*.{vue,css}\"",
    "lint:spelling": "cspell --no-progress",
    "lint:types": "vue-tsc --noEmit -p jsconfig.json",
    "lint:rules": "node --test \"eslint/rules/*.test.js\"",
    "format": "prettier --write . && eslint --fix ."
  },
  "dependencies": {
    "vue": "3.5.44"
  },
  "devDependencies": {
    "@eslint/js": "10.0.1",
    "@vitejs/plugin-vue": "6.0.10",
    "cspell": "10.4.0",
    "eslint": "10.14.0",
    "eslint-config-prettier": "10.1.8",
    "eslint-plugin-jsdoc": "65.4.2",
    "eslint-plugin-vue": "10.12.0",
    "globals": "17.13.0",
    "postcss-html": "2.0.0",
    "prettier": "3.9.10",
    "stylelint": "17.16.0",
    "stylelint-config-html": "2.0.0",
    "typescript": "6.0.3",
    "vite": "8.3.5",
    "vue-eslint-parser": "10.4.1",
    "vue-tsc": "3.3.14"
  }
```

The versions are exact, with no `^`, so every project installs the same toolchain. The file also needs `"type": "module"`, because the configs are ES modules. The four class rules import `postcss` through `eslint/classes.js`, and `stylelint` installs it.

## Adopting in a project

The steps below take an empty folder through the Vite Vue template to a passing `npm run lint` and `npm run lint:rules`. The configs use ES modules, so `package.json` needs `"type": "module"`, which the template sets.

1. Create the project in an empty folder and install what the template lists:

   ```sh
   npm create vite@latest . -- --template vue --no-interactive
   npm install
   ```

2. Install the packages at the exact versions of [Scripts and dependencies](#scripts-and-dependencies):

   ```sh
   npm install --save-exact vue@3.5.44
   npm install --save-dev --save-exact @eslint/js@10.0.1 @vitejs/plugin-vue@6.0.10 cspell@10.4.0 eslint@10.14.0 eslint-config-prettier@10.1.8 eslint-plugin-jsdoc@65.4.2 eslint-plugin-vue@10.12.0 globals@17.13.0 postcss-html@2.0.0 prettier@3.9.10 stylelint@17.16.0 stylelint-config-html@2.0.0 typescript@6.0.3 vite@8.3.5 vue-eslint-parser@10.4.1 vue-tsc@3.3.14
   ```

3. Set the scripts, copying the `scripts` block above:

   ```sh
   npm pkg set scripts.lint="npm run lint:js && npm run lint:format && npm run lint:css && npm run lint:spelling && npm run lint:types"
   npm pkg set scripts.lint:js="eslint ."
   npm pkg set scripts.lint:format="prettier --check ."
   npm pkg set scripts.lint:css='stylelint "src/**/*.{vue,css}"'
   npm pkg set scripts.lint:spelling="cspell --no-progress"
   npm pkg set scripts.lint:types="vue-tsc --noEmit -p jsconfig.json"
   npm pkg set scripts.lint:rules='node --test "eslint/rules/*.test.js"'
   npm pkg set scripts.format="prettier --write . && eslint --fix ."
   ```

4. Copy `.prettierrc.json`, `.prettierignore`, `eslint.config.js`, `stylelint.config.js`, `cspell.json` and `jsconfig.json` into the project root. Create the `eslint/` and `eslint/rules/` folders, and copy `eslint/plugin.js`, `eslint/classes.js`, the thirteen rule files and their thirteen specs from [The local rules](#the-local-rules). Replace `vite.config.js` with the one in [The `@/` alias](#the--alias).
5. Run `npm run lint:rules` and expect every spec to pass.
6. Replace the template's sample code, as [What a fresh Vite template needs](#what-a-fresh-vite-template-needs) shows.
7. Run `npm run format` once, so the formatting reports are gone before the others are read. The script ends with `eslint --fix`, which exits 1 while reports it cannot fix remain.
8. Run `npm run lint` and expect all five checks to pass. While a check fails, run the sub-scripts one at a time to read each report in full.

### `eslint/classes.js`

The class rules share one helper file. It parses a template with `vue-eslint-parser`, reads every class in the class-bearing attributes (`class`, `:class` and each `*-class` prop) and the selectors of each scoped `<style>` block of plain CSS, and caches the `app.css` that `no-global-component-class` reads by its modification time. `no-shared-class` lists the components folder on each lint of a file, so it sees a component that was added since the last run. For a `<script lang="ts">` block it loads `@typescript-eslint/parser` on first use, and stops with a message that names the package when it is missing.

<details><summary>classes.js</summary>

```js
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import postcss from 'postcss';
import { parse } from 'vue-eslint-parser';

const cache = new Map();

// A class-bearing attribute is class, :class and any *-class prop such as backdrop-class.
const isClassName = (name) => name === 'class' || name.endsWith('-class');

// Collects the strings of a :class expression that are classes. A comparison, a call argument, a member access
// and the value of an object entry are conditions or data, so they are skipped.
function strings(node, out) {
  if (!node) return;
  switch (node.type) {
    case 'Literal':
      if (typeof node.value === 'string') out.push(node.value);
      break;
    case 'TemplateLiteral':
      // The text parts of the template; the ${} expressions are values.
      for (const part of node.quasis) out.push(part.value.cooked ?? '');
      break;
    case 'ArrayExpression':
      for (const element of node.elements) strings(element, out);
      break;
    case 'ConditionalExpression':
      strings(node.consequent, out);
      strings(node.alternate, out);
      break;
    case 'LogicalExpression':
      // In `a && 'x'` the left side is a condition; in `a || 'x'` and `a ?? 'x'` both sides can be classes.
      if (node.operator !== '&&') strings(node.left, out);
      strings(node.right, out);
      break;
    case 'ObjectExpression':
      // The key is the class, as the invalid in { invalid: isInvalid }, and the value is its condition.
      for (const prop of node.properties) {
        if (prop.type !== 'Property' || prop.computed) continue;
        if (prop.key.type === 'Identifier') out.push(prop.key.name);
        else strings(prop.key, out);
      }
      break;
  }
}

function walk(element, out) {
  const found = [];
  for (const attr of element.startTag?.attributes ?? []) {
    if (!attr.directive) {
      if (isClassName(attr.key.name) && attr.value) found.push(attr.value.value);
    } else if (attr.key.name.name === 'bind' && attr.key.argument?.name && isClassName(attr.key.argument.name)) {
      strings(attr.value?.expression, found);
    }
  }
  const names = found.flatMap((text) => text.split(/\s+/).filter(Boolean));
  if (names.length) out.push({ names, loc: element.startTag.loc });
  for (const child of element.children ?? []) if (child.type === 'VElement') walk(child, out);
}

// A TypeScript project installs @typescript-eslint/parser; a JavaScript project does not need it, so load it on first use.
let tsParser;
function typescriptParser() {
  if (tsParser) return tsParser;
  try {
    tsParser = createRequire(import.meta.url)('@typescript-eslint/parser');
  } catch {
    throw new Error(
      'A <script lang="ts"> block needs @typescript-eslint/parser. Install it with: npm i -D @typescript-eslint/parser',
    );
  }
  return tsParser;
}

const isTypeScript = (code) => /<script\b[^>]*\blang=["']tsx?["']/.test(code);

// The elements of a template that carry classes, each with its class names and the location of its start tag.
export function elementClasses(code) {
  const options = { ecmaVersion: 'latest', sourceType: 'module' };
  if (isTypeScript(code)) options.parser = typescriptParser();
  const body = parse(code, options).templateBody;
  const elements = [];
  if (body) walk(body, elements);
  return elements;
}

// The classes a template renders, read from its class-bearing attributes only.
export function renderedClasses(code) {
  const classes = new Set();
  for (const { names } of elementClasses(code)) for (const name of names) classes.add(name);
  return classes;
}

// A component file name in kebab case: RadioOption.vue becomes radio-option.
export const kebab = (fileName) =>
  fileName
    .replace(/\.[^.]+$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();

// Splits a selector on the characters that match, ignoring those inside parentheses.
const splitOutside = (text, separator) => {
  const parts = [''];
  let depth = 0;
  for (const char of text) {
    if (char === '(') depth++;
    if (char === ')') depth--;
    if (depth === 0 && separator.test(char)) {
      if (parts.at(-1)) parts.push('');
    } else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
};

// The selectors of a rule with each & replaced by the selectors of the rule around it. A nested selector
// without & is a descendant of its parent.
export const resolved = (rule) => {
  const own = splitOutside(rule.selector, /,/);
  let parent = rule.parent;
  while (parent && parent.type !== 'rule') parent = parent.parent;
  if (!parent) return own;
  const outer = resolved(parent);
  return own.flatMap((selector) =>
    outer.map((up) => (selector.includes('&') ? selector.replaceAll('&', up) : `${up} ${selector}`)),
  );
};

// The root of a block of plain CSS, or null when the CSS does not parse.
export const parseCss = (css) => {
  try {
    return postcss.parse(css);
  } catch {
    return null;
  }
};

// Reads the <style scoped> blocks. It returns the classes their selectors name, each with its line and column in the
// file and the other classes of its compound selector (the classes joined to it with no combinator), and whether a
// scoped block was not read: a preprocessor language is not plain CSS, and CSS that does not parse has no selectors.
function readStyles(code) {
  const found = [];
  let unread = false;
  for (const block of code.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>/g)) {
    if (!/\bscoped\b/.test(block[1])) continue;
    const lang = /\blang=["']?([\w-]+)/.exec(block[1])?.[1];
    const root = !lang || lang === 'css' ? parseCss(block[2]) : null;
    if (!root) {
      unread = true;
      continue;
    }
    const start = block.index + block[0].indexOf('>') + 1;
    const line = code.slice(0, start).split('\n').length;
    root.walkRules((rule) => {
      const loc = { line: line + rule.source.start.line - 1, column: rule.source.start.column - 1 };
      for (const full of resolved(rule)) {
        // Attribute selectors and strings can hold a dot that is not a class.
        const selector = full.replace(/\[[^\]]*\]|"[^"]*"|'[^']*'/g, '');
        for (const compound of splitOutside(selector, /[\s>+~]/)) {
          const names = [...compound.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)].map((match) => match[1]);
          for (const name of names) found.push({ name, loc, compound: names.filter((other) => other !== name) });
        }
      }
    });
  }
  return { found, unread };
}

// The classes named in the selectors of the <style scoped> blocks, each with its line and column in the file
// and the other classes of its compound selector (the classes joined to it with no combinator).
export function styleClasses(code) {
  return readStyles(code).found;
}

// True when a <style scoped> block cannot be read, so the classes the component styles are unknown.
export function hasUnreadScopedStyle(code) {
  return readStyles(code).unread;
}

// Reads a file through a cache keyed by its modification time.
export function cached(file, make) {
  const { mtimeMs } = statSync(file);
  const hit = cache.get(file);
  if (hit && hit.mtimeMs === mtimeMs) return hit.value;
  const value = make(readFileSync(file, 'utf8'));
  cache.set(file, { mtimeMs, value });
  return value;
}

// The src/ folder a linted file belongs to, or null.
export function srcRoot(filename) {
  const path = filename.replaceAll('\\', '/');
  const at = path.lastIndexOf('/src/');
  return at < 0 ? null : path.slice(0, at + 4);
}

export function vueFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...vueFiles(path));
    else if (entry.name.endsWith('.vue')) files.push(path);
  }
  return files;
}
```
</details>

### The `@/` alias

The import rules tell files to cross folders with `@/`, so the alias has to resolve in the build, in the type check and in the editor. In `vite.config.js`:

```js
import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

const src = fileURLToPath(new URL('./src/', import.meta.url));

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: [{ find: /^@\//, replacement: src }],
  },
});
```

The `paths` entry in `jsconfig.json`, shown under [Type check](#type-check), makes the type check and editors follow the alias.

### What a fresh Vite template needs

The stock template breaks several rules. These are the moves that clear its reports:

- Move `src/components/HelloWorld.vue` into a feature folder, `src/components/<feature>/HelloWorld.vue`, or delete it. `local/folder-structure` reports a component directly in `components/`.
- Switch imports such as `../assets/vue.svg` to `@/assets/vue.svg`, which clears the `no-restricted-imports` reports. A side-effect import of a stylesheet, as in `main.js`, stays `./style.css`.
- Move logic out of `<script setup>` into composables. Functions, watchers and `onMounted` calls are what `local/no-littering` reports, and so is an assignment in a handler: the template's `@click="count++"` becomes `@click="increment()"`, with `count` and `increment` returned by a `composables/useCounter.js`. A native `<button>` is reported until it becomes a control (see [Components](components.md) for the variants a project usually needs).
- Give colors one home. Declare each color once as a custom property in a token stylesheet (for example `src/styles/tokens.css` with `--accent: #646cff;`), list that file in `ignoreFiles` in `stylelint.config.js`, and write `var(--accent)` everywhere else, including the rest of `src/style.css`. Rewriting a hex value as `rgb()` only hides it from the lint: review treats it as the same violation. A vendored design system's CSS goes in `ignoreFiles`, `.prettierignore` and `cspell.json` the same way.
- Add the project's own terms to `words` in `cspell.json`, such as library and product names that the dictionary does not know.
- Write a `/// <reference types="vite/client" />` line at the top of `main.js`. Without it `vue-tsc` reports TS2882 on the stylesheet import, because it does not know that Vite handles `.css` files.

The commands below do all of this for the stock template. They replace its sample with a counter made of a control, a composable and a component, and a `style.css` with no colors:

```sh
rm -r src/components/HelloWorld.vue src/assets
mkdir -p src/components/controls src/components/counter src/composables
```

`src/components/controls/Button.vue`:

```vue
<template>
  <button type="button"><slot /></button>
</template>
```

This `Button` is the smallest control that clears the reports; [Only atoms and the controls render native elements](components.md#only-atoms-and-the-controls-render-native-elements) shows the full one.

`src/composables/useCounter.js`:

```js
import { ref } from 'vue';

/**
 * Counts up from zero.
 *
 * @returns {{ count: import('vue').Ref<number>, increment: () => void }} The count and a function that adds one.
 */
export const useCounter = () => {
  const count = ref(0);

  const increment = () => {
    count.value += 1;
  };

  return { count, increment };
};
```

`src/components/counter/Counter.vue`:

```vue
<script setup>
import Button from '@/components/controls/Button.vue';
import { useCounter } from '@/composables/useCounter.js';

const { count, increment } = useCounter();
</script>

<template>
  <Button @click="increment()">Count is {{ count }}</Button>
</template>
```

`src/App.vue`:

```vue
<script setup>
import Counter from '@/components/counter/Counter.vue';
</script>

<template>
  <Counter />
</template>
```

`src/main.js`:

```js
/// <reference types="vite/client" />

import { createApp } from 'vue';
import './style.css';
import App from './App.vue';

createApp(App).mount('#app');
```

`src/style.css`:

```css
body {
  margin: 0;
  font-family: system-ui, sans-serif;
}
```

[Project Structure](structure.md) explains the order of the first steps. Fix the reports in this order: folders and names (`local/folder-structure`), then API imports (`no-restricted-imports`), then littering (`local/no-littering`), then styles (Stylelint).
