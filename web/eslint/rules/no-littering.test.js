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
