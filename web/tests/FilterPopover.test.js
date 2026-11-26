// @vitest-environment happy-dom
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import FilterPopover from '@/components/board/FilterPopover.vue';

let app;
let root;

// Mounts a filter menu with the props, opens it from its button, and returns the body holding its teleported panel.
async function open(props) {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  root = document.createElement('div');
  document.body.append(root);
  const selection = ref([]);
  app = createApp({
    render: () =>
      h(FilterPopover, {
        text: 'Menu',
        modelValue: selection.value,
        'onUpdate:modelValue': (v) => (selection.value = v),
        ...props,
      }),
  });
  app.mount(root);
  root.querySelector('button').click();
  await nextTick();
  await nextTick();
  return document.body;
}

afterEach(() => {
  app?.unmount();
  root?.remove();
  document.body.innerHTML = '';
});

describe('FilterPopover', () => {
  it('draws its text on the button', async () => {
    await open({ text: 'Priority', options: [] });

    expect(root.querySelector('button').textContent).toContain('Priority');
  });

  it('draws a type glyph in a Type option', async () => {
    const body = await open({ options: [{ value: 'bug', label: 'bug', type: 'bug' }] });
    const row = body.querySelector('[role^="menuitem"]');
    expect(row.textContent).toContain('bug');
    expect(row.querySelector('svg')).not.toBe(null);
  });

  it('draws its noDataText as the one row of a menu with no options', async () => {
    const body = await open({ options: [], noDataText: 'No labels' });
    const rows = body.querySelectorAll('.drop-menu-empty');
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain('No labels');
  });
});
