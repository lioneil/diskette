// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import Button from '@/components/controls/Button.vue';

let app;
const host = document.createElement('div');

// Renders the button with the props into the host, and returns its root element.
function mount(props) {
  app = createApp({ render: () => h(Button, props, () => 'Label') });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('Button', () => {
  it('renders a ghost button with no size class by default', () => {
    const el = mount({});
    expect(el.className).toBe('btn ghost');
    expect(el.getAttribute('type')).toBe('button');
  });

  it.each([
    ['x-small', 'xs'],
    ['small', 'sm'],
    ['large', 'lg'],
    ['x-large', 'xl'],
  ])('maps the %s size to the %s class', (size, cls) => {
    expect(mount({ size }).classList.contains(cls)).toBe(true);
  });

  it('adds icon-only for an icon button', () => {
    expect(mount({ icon: true }).classList.contains('icon-only')).toBe(true);
  });

  it('drops the button classes for the bare variant', () => {
    expect(mount({ variant: 'bare', size: 'small' }).className).toBe('');
  });

  it('renders an anchor for href', () => {
    const el = mount({ href: '/x' });
    expect(el.tagName).toBe('A');
    expect(el.getAttribute('href')).toBe('/x');
    expect(el.hasAttribute('type')).toBe(false);
  });
});
