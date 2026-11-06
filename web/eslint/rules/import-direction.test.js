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
