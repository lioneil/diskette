// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import PageHeader from '@/components/shells/PageHeader.vue';

let app;
const root = document.createElement('div');

// Mounts the header with the props and a button in its slot, and returns the header element.
function render(props, slotText = 'Tool') {
  app = createApp({ render: () => h(PageHeader, props, { default: () => h('button', slotText) }) });
  app.mount(root);
  return root.querySelector('header');
}

afterEach(() => app?.unmount());

describe('PageHeader', () => {
  it('renders the title in an h1 and the slot after it', () => {
    const header = render({ title: 'Board' });
    const row = header.querySelector('.page-header-row');
    expect([...row.children].map((el) => el.tagName)).toEqual(['H1', 'BUTTON']);
    expect(row.querySelector('h1').textContent).toBe('Board');
  });

  it('draws no heading without a title', () => {
    const header = render({}, 'Board');
    expect(header.querySelector('h1')).toBeNull();
    expect(header.textContent).toBe('Board');
  });

  it('has neither modifier class by default', () => {
    const classes = render({ title: 'Board' }).classList;
    expect(classes.contains('page-header')).toBe(true);
    expect(classes.contains('page-header-container')).toBe(false);
    expect(classes.contains('page-header-sticky')).toBe(false);
  });

  it('adds the container class for the container width', () => {
    expect(render({ title: 'Planning', width: 'container' }).classList.contains('page-header-container')).toBe(true);
  });

  it('draws on the chrome fill', () => {
    expect(render({ title: 'Board' }).classList.contains('sheet-bg-color-chrome')).toBe(true);
  });

  it('adds the sticky class when sticky', () => {
    expect(render({ title: 'Planning', sticky: true }).classList.contains('page-header-sticky')).toBe(true);
  });
});
