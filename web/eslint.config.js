import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';
import local from './eslint/plugin.js';

const parentImports = { group: ['../**'], message: 'Import across folders with the @/ alias.' };
const apiImports = { group: ['@/api/*'], message: 'Only composables call the API; reach it through a composable.' };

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
      'vue/component-api-style': ['error', ['script-setup']],
      'vue/define-macros-order': 'error',
      'vue/no-v-html': 'error',
      'local/folder-structure': 'error',
      'no-restricted-imports': ['error', { patterns: [parentImports, apiImports] }],
    },
  },
  {
    files: ['src/composables/**/*.js', 'src/api/**/*.js'],
    rules: { 'no-restricted-imports': ['error', { patterns: [parentImports] }] },
  },
  {
    files: ['src/**/*.vue'],
    rules: {
      'local/no-littering': 'error',
      'local/no-global-component-class': 'error',
      'local/no-shared-class': [
        'error',
        // The six illustrations each carry dk-fi, a family of glyphs that Sidebar.vue styles, like Gesso's .i.
        { 'dk-fi': "Names a family of glyphs that their parent, Sidebar.vue, styles, like Gesso's .i." },
      ],
    },
  },
  { files: ['src/composables/**/*.js'], rules: { 'local/composable-shape': 'error' } },
  { files: ['src/components/icons/**/*.vue'], rules: { 'local/icon-shape': 'error' } },
  {
    files: ['src/**/*.vue'],
    ignores: ['src/components/controls/**'],
    rules: {
      'vue/no-restricted-html-elements': [
        'error',
        { element: ['button', 'input', 'select', 'textarea'], message: 'Use a control from components/controls/.' },
      ],
    },
  },
  prettier,
];
