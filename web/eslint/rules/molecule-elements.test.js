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
