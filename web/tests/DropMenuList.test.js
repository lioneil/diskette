// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import DropMenuList from '@/components/containers/DropMenuList.vue';

let app;
const root = document.body.appendChild(document.createElement('div'));

// Mounts the list around two rows with the given props.
function render(props) {
  app = createApp({
    render: () => h(DropMenuList, props, { default: () => [h('i', 'one'), h('i', 'two')] }),
  });
  app.mount(root);
}

afterEach(() => app?.unmount());

describe('DropMenuList', () => {
  it('draws a named menu element around the rows when it scrolls', () => {
    render({ scrolls: true, ariaLabel: 'People' });
    const list = root.querySelector('.drop-menu-list');
    expect(list.getAttribute('role')).toBe('menu');
    expect(list.getAttribute('aria-label')).toBe('People');
    expect(list.querySelectorAll('i')).toHaveLength(2);
  });

  it('draws the rows with no element of its own otherwise', () => {
    render({ ariaLabel: 'People' });
    expect(root.querySelector('.drop-menu-list')).toBeNull();
    expect(root.querySelectorAll('i')).toHaveLength(2);
  });
});
