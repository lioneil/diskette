// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick, reactive, ref } from 'vue';
import { useDropMenu } from '@/composables/useDropMenu.js';

// Runs useDropMenu inside a mounted component, since it registers an unmount hook.
function setup(items) {
  const props = reactive({ items, role: 'menuitemradio', keepOpen: false, name: '' });
  let result;
  const app = createApp({
    setup() {
      result = useDropMenu(props, () => {}, ref(null));
      return () => h('div');
    },
  });
  app.mount(document.createElement('div'));
  return { props, menu: result, app };
}

const plain = [
  { key: 'manual', label: 'Manual order', checked: false },
  { key: 'priority', label: 'Priority', checked: true },
];

describe('hasGlyph', () => {
  it.each([
    ['handle', { handle: 'lioneil' }],
    ['nobody', { nobody: true }],
    ['glyph', { glyph: 'tag' }],
    ['type', { type: 'bug' }],
    ['prio', { prio: 'high' }],
    ['dot', { dot: '#fff' }],
    ['icon', { icon: {} }],
  ])('is true when an item has a %s', (_name, extra) => {
    const { menu, app } = setup([...plain, { key: 'x', label: 'X', checked: false, ...extra }]);
    expect(menu.hasGlyph.value).toBe(true);
    app.unmount();
  });

  it('is false when items have only a key and a label', () => {
    const { menu, app } = setup(plain);
    expect(menu.hasGlyph.value).toBe(false);
    app.unmount();
  });

  it('follows a change of items', async () => {
    const { props, menu, app } = setup(plain);
    props.items = [{ key: 'a', label: 'A', type: 'task', checked: true }];
    await nextTick();
    expect(menu.hasGlyph.value).toBe(true);
    props.items = plain;
    await nextTick();
    expect(menu.hasGlyph.value).toBe(false);
    app.unmount();
  });
});
