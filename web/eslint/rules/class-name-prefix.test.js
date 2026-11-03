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
