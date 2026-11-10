// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, describe, expect, it } from 'vitest';
import Button from '@/components/controls/Button.vue';

let app;
const host = document.createElement('div');

// Renders the button with the props into the host, and returns its root element.
function mount(props) {
  app = createApp({ render: () => h(Button, props, () => 'Label') });
  app.use(createRouter({ history: createMemoryHistory(), routes: [] }));
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('Button', () => {
  it('renders a ghost button with no size class by default', () => {
    const el = mount({});
    expect(el.className).toBe('button button-variant-ghost');
    expect(el.getAttribute('data-color')).toBe('default');
    expect(el.getAttribute('type')).toBe('button');
  });

  it('renders the native type the button is given', () => {
    expect(mount({ type: 'submit' }).getAttribute('type')).toBe('submit');
  });

  it('renders no type attribute on a link', () => {
    expect(mount({ href: '/x', type: 'submit' }).hasAttribute('type')).toBe(false);
  });

  it('renders no type attribute on a router link', () => {
    const el = mount({ to: '/x', type: 'submit' });
    expect(el.tagName).toBe('A');
    expect(el.hasAttribute('type')).toBe(false);
  });

  it.each([
    ['x-small', 'button-x-small'],
    ['small', 'button-small'],
    ['large', 'button-large'],
    ['x-large', 'button-x-large'],
  ])('maps the %s size to the %s class', (size, cls) => {
    expect(mount({ size }).classList.contains(cls)).toBe(true);
  });

  it('adds button-icon for an icon button', () => {
    expect(mount({ icon: true }).classList.contains('button-icon')).toBe(true);
  });

  it('sets aria-pressed from active only when it is given', () => {
    expect(mount({ active: true }).getAttribute('aria-pressed')).toBe('true');
    expect(mount({ active: false }).getAttribute('aria-pressed')).toBe('false');
    expect(mount({}).hasAttribute('aria-pressed')).toBe(false);
  });

  it('names the variant class and the color attribute from the props', () => {
    const el = mount({ variant: 'solid', color: 'error' });
    expect(el.classList.contains('button-variant-solid')).toBe(true);
    expect(el.getAttribute('data-color')).toBe('error');
  });

  it('renders no class when unstyled', () => {
    expect(mount({ unstyled: true, size: 'small', icon: true }).className).toBe('');
  });

  it('renders an anchor for href', () => {
    const el = mount({ href: '/x' });
    expect(el.tagName).toBe('A');
    expect(el.getAttribute('href')).toBe('/x');
    expect(el.hasAttribute('type')).toBe(false);
  });
});
