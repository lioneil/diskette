// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import Grid from '@/components/containers/Grid.vue';

let app;
const host = document.createElement('div');

// Renders the grid with the props and slots into the host, and returns its root element.
function mount(props, slots) {
  app = createApp({ render: () => h(Grid, props, slots) });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('Grid', () => {
  it('defaults to one column at the default gap', () => {
    const el = mount({});
    expect(el.tagName).toBe('DIV');
    expect(el.className).toBe('grid grid-columns-1 grid-gap-default');
  });

  it('names the columns and the gap', () => {
    expect(mount({ columns: 3, gap: 'large' }).className).toBe('grid grid-columns-3 grid-gap-large');
  });

  it('renders the element named by tag', () => {
    expect(mount({ tag: 'section' }).tagName).toBe('SECTION');
  });

  it("merges the consumer's class and renders the slot", () => {
    const el = mount({ class: 'board' }, { default: () => [h('span'), h('span')] });
    expect(el.classList.contains('grid')).toBe(true);
    expect(el.classList.contains('board')).toBe(true);
    expect(el.children).toHaveLength(2);
  });

  it('passes aria and data attributes to the root', () => {
    const el = mount({ 'aria-label': 'Boards', 'data-component': 'grid' });
    expect(el.getAttribute('aria-label')).toBe('Boards');
    expect(el.getAttribute('data-component')).toBe('grid');
  });
});
