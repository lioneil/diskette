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
