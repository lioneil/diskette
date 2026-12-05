// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import FilterSortMenu from '@/components/board/FilterSortMenu.vue';

let app;
let root;

afterEach(() => {
  app?.unmount();
  root?.remove();
  document.body.innerHTML = '';
});

describe('FilterSortMenu', () => {
  it('draws a box on each submenu row and on Show archived', async () => {
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    const items = [
      {
        key: 'menu:type',
        label: 'Type',
        keepOpen: true,
        submenu: [
          { key: 'type:bug', label: 'Bug', role: 'menuitemcheckbox', checked: true },
          { key: 'type:task', label: 'Task', role: 'menuitemcheckbox', checked: false },
        ],
      },
      { separator: true },
      { key: 'archived', label: 'Show archived', role: 'menuitemcheckbox', checked: true },
    ];
    root = document.createElement('div');
    document.body.append(root);
    app = createApp({ render: () => h(FilterSortMenu, { items }) });
    app.mount(root);
    root.querySelector('button').click();
    await nextTick();
    const archived = document.body.querySelector('[role="menuitemcheckbox"]');
    expect(archived.querySelector('input[type="checkbox"]').checked).toBe(true);
    expect(archived.querySelector('.drop-menu-row-tick')).toBeNull();
    document.body.querySelector('[role="menuitem"]').click();
    await nextTick();
    await nextTick();
    const rows = document.body.querySelectorAll('.drop-menu-submenu [role="menuitemcheckbox"]');
    expect(rows).toHaveLength(2);
    expect([...rows].map((r) => r.querySelector('input[type="checkbox"]').checked)).toEqual([true, false]);
    for (const r of rows) expect(r.querySelector('.drop-menu-row-tick')).toBeNull();
  });
});
