// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import Banner from '@/components/feedback/Banner.vue';

let app;
const host = document.createElement('div');

// Renders the banner with the props into the host, and returns its root element.
function mount(props) {
  app = createApp({ render: () => h(Banner, { title: 'Heads up', ...props }) });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('Banner', () => {
  it('is an info soft banner by default', () => {
    const el = mount({});
    expect(el.getAttribute('data-color')).toBe('info');
    expect(el.classList.contains('banner-variant-soft')).toBe(true);
  });

  it.each(['solid', 'soft', 'outline', 'ghost', 'plain'])('names the %s variant in a class', (variant) => {
    expect(mount({ variant }).classList.contains(`banner-variant-${variant}`)).toBe(true);
  });

  it('draws the border that faces the content', () => {
    expect(mount({ location: 'top' }).classList.contains('sheet-border-bottom')).toBe(true);
    app.unmount();
    expect(mount({ location: 'bottom' }).classList.contains('sheet-border-top')).toBe(true);
  });

  it('draws no border when plain', () => {
    expect([...mount({ variant: 'plain' }).classList].some((name) => name.startsWith('sheet-border'))).toBe(false);
  });
});
