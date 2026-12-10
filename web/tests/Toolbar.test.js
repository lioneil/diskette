// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import Toolbar from '@/components/containers/Toolbar.vue';

let app;
const host = document.createElement('div');

// Renders the toolbar with the props into the host, and returns its root element.
function mount(props) {
  app = createApp({ render: () => h(Toolbar, props) });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('Toolbar', () => {
  it('draws a bottom border by default', () => {
    expect(mount({}).classList.contains('sheet-border-bottom')).toBe(true);
  });

  it('draws no border when plain', () => {
    expect([...mount({ variant: 'plain' }).classList].some((name) => name.startsWith('sheet-border'))).toBe(false);
  });

  it('passes the fill and the contextual color on to its sheet', () => {
    const el = mount({ bgColor: 'sidebar', color: 'primary' });
    expect(el.classList.contains('sheet-bg-color-sidebar')).toBe(true);
    expect(el.getAttribute('data-color')).toBe('primary');
  });

  it('passes the chrome fill to its sheet', () => {
    expect(mount({ bgColor: 'chrome' }).classList.contains('sheet-bg-color-chrome')).toBe(true);
  });
});
