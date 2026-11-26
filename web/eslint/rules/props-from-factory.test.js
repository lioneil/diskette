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
