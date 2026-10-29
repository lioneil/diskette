import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './no-littering.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});

const sfc = (script, template = '<div />') => `<script setup>\n${script}\n</script>\n<template>${template}</template>\n`;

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
    { filename: 'Close.vue', code: sfc("const emit = defineEmits(['close']);", '<button @click="emit(\'close\')">x</button>') },
    { filename: 'Dialog.vue', code: sfc("useEscapeClose(() => emit('close'));") },
    { filename: 'Panel.vue', code: sfc("const panel = useTemplateRef('panel');") },
    { filename: 'Info.vue', code: sfc('const address = window.location.origin;') },
  ],
  invalid: [
    { filename: 'A.vue', code: sfc('function toggle() {}'), errors: [{ messageId: 'function' }] },
    { filename: 'A.vue', code: sfc('const toggle = () => {};'), errors: [{ messageId: 'statement' }, { messageId: 'function' }] },
    { filename: 'A.vue', code: sfc('watch(x, () => y());'), errors: [{ messageId: 'statement' }, { messageId: 'function' }] },
    { filename: 'A.vue', code: sfc('onMounted(load);'), errors: [{ messageId: 'statement' }] },
    { filename: 'A.vue', code: sfc('let open = ref(false);'), errors: [{ messageId: 'statement' }] },
    { filename: 'A.vue', code: sfc('const n = computed(() => { return 1; });'), errors: [{ messageId: 'body' }] },
    { filename: 'A.vue', code: sfc('const names = computed(() => items.map((i) => i.name));'), errors: [{ messageId: 'function' }] },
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
