// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import PageHeader from '@/components/shells/PageHeader.vue';

let app;
const root = document.createElement('div');

// Mounts the header with the props and a button in its slot, and returns the header element.
function render(props) {
  app = createApp({ render: () => h(PageHeader, props, { default: () => h('button', 'Tool') }) });
  app.mount(root);
  return root.querySelector('header');
}

afterEach(() => app?.unmount());

describe('PageHeader', () => {
  it('renders the title in an h1 and the slot after it', () => {
    const header = render({ title: 'Board' });
    const row = header.querySelector('.dk-page-header-row');
    expect([...row.children].map((el) => el.tagName)).toEqual(['H1', 'BUTTON']);
    expect(row.querySelector('h1').textContent).toBe('Board');
  });

  it('has neither modifier class by default', () => {
    expect([...render({ title: 'Board' }).classList]).toEqual(['dk-page-header']);
  });

  it('adds the container class for the container width', () => {
    expect(render({ title: 'Planning', width: 'container' }).classList.contains('dk-page-header-container')).toBe(true);
  });

  it('adds the sticky class when sticky', () => {
    expect(render({ title: 'Planning', sticky: true }).classList.contains('dk-page-header-sticky')).toBe(true);
  });
});
