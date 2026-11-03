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
