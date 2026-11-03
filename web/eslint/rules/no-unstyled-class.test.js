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
