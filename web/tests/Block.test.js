// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import Block from '@/components/containers/Block.vue';

let app;
const host = document.createElement('div');

// Renders the block with the props and slots into the host, and returns its root element.
function mount(props, slots) {
  app = createApp({ render: () => h(Block, props, slots) });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('Block', () => {
  it('renders a div with the block class', () => {
    const el = mount({});
    expect(el.tagName).toBe('DIV');
    expect(el.className).toBe('block');
  });

  it('renders the element named by tag', () => {
    expect(mount({ tag: 'article' }).tagName).toBe('ARTICLE');
  });

  it('passes the slot, class and attributes through', () => {
    const el = mount({ class: 'kanban-card', 'data-component': 'KanbanCard' }, { default: () => h('span') });
    expect([...el.classList]).toEqual(['block', 'kanban-card']);
    expect(el.dataset.component).toBe('KanbanCard');
    expect(el.firstElementChild.tagName).toBe('SPAN');
  });
});
