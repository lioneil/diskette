// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import AppBar from '@/components/shells/AppBar.vue';

let app;
let root;

// Mounts a fresh bar with the slots and returns its header element.
async function mount(slots) {
  root = document.createElement('div');
  document.body.append(root);
  app = createApp({ render: () => h(AppBar, null, slots) });
  app.mount(root);
  await nextTick();
  return root.querySelector('header.app-bar');
}

const index = (row, selector) => [...row.children].indexOf(row.querySelector(`:scope > ${selector}`));

afterEach(() => {
  app?.unmount();
  root?.remove();
});

describe('AppBar', () => {
  it('draws the default slot between the prepend and append content', async () => {
    const header = await mount({
      prepend: () => h('i', { class: 'probe-prepend' }),
      default: () => h('i', { class: 'probe-middle' }),
      append: () => h('i', { class: 'probe-append' }),
    });
    const row = header.querySelector('.toolbar-row');
    expect(index(row, '.probe-middle')).toBeGreaterThan(index(row, '.toolbar-prepend'));
    expect(index(row, '.probe-middle')).toBeLessThan(index(row, '.toolbar-append'));
    expect(header.querySelector('.toolbar-prepend .probe-prepend')).not.toBeNull();
  });

  it('draws the append content last', async () => {
    const header = await mount({ append: () => h('i', { class: 'probe-append' }) });
    const row = header.querySelector('.toolbar-row');
    expect(row.lastElementChild.classList.contains('toolbar-append')).toBe(true);
    expect(row.lastElementChild.querySelector('.probe-append')).not.toBeNull();
  });

  it('draws on the chrome fill', async () => {
    const header = await mount({ default: () => h('i') });
    expect(header.classList.contains('sheet-bg-color-chrome')).toBe(true);
  });

  it('draws no side and no domain trigger when the slots are empty', async () => {
    const header = await mount();
    expect(header.querySelector('.toolbar-prepend, .toolbar-append')).toBeNull();
    expect(header.querySelector('button')).toBeNull();
  });
});
