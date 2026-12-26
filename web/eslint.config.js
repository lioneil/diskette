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
    files: ['*.config.js', 'scripts/**', 'eslint/**', 'stubs/**'],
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
      'local/class-name-prefix': [
        'error',
        // FadeTransition sets fade-transition-entering and fade-transition-leaving on the root it wraps, and the Modal parts take flushed when the dialog is flush, beside the seven default state classes.
        {
          // Modal's root is the scrim, which FadeTransition marks; the dialog inside carries the `modal` class.
          // Tiptap's table extension sets selectedCell on the cells in a selection, and ProseMirror gives an empty line a
          // ProseMirror-trailingBreak, so the Markdown editor styles them by those names.
          allow: {
            'containers/Modal.vue': ['fade-transition-leaving'],
            'document/MarkdownEditor.vue': ['selectedCell', 'ProseMirror-trailingBreak'],
          },
          modifiers: [
            'active',
            'checked',
            'disabled',
            'invalid',
            'loading',
            'open',
            'selected',
            'flushed',
            'fade-transition-entering',
            'fade-transition-leaving',
          ],
        },
      ],
      'local/no-global-component-class': 'error',
      'local/no-own-surface': 'error',
      'local/no-shared-class': [
        'error',
        {
          allow: {
            'fade-transition-entering': 'Set by FadeTransition on the root it wraps.',
            'fade-transition-leaving': 'Set by FadeTransition on the root it wraps.',
          },
        },
      ],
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
    ...jsdoc.configs['flat/recommended-error'],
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
