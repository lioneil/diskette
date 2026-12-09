// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import Sheet from '@/components/containers/Sheet.vue';

let app;
const host = document.createElement('div');

// Renders the sheet with the props into the host, and returns its root element.
function mount(props) {
  app = createApp({ render: () => h(Sheet, props, () => 'Content') });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('Sheet', () => {
  it('renders a solid surface of the default color with no props', () => {
    const el = mount({});
    expect(el.className).toBe('sheet sheet-variant-solid sheet-bg-color-surface');
    expect(el.getAttribute('data-color')).toBe('default');
  });

  it('names its color in a class', () => {
    expect(mount({ bgColor: 'primary-soft' }).classList.contains('sheet-bg-color-primary-soft')).toBe(true);
  });

  it('gives a chrome sheet its class', () => {
    expect(mount({ bgColor: 'chrome' }).classList.contains('sheet-bg-color-chrome')).toBe(true);
  });

  it('gives a search sheet its class', () => {
    expect(mount({ bgColor: 'search' }).classList.contains('sheet-bg-color-search')).toBe(true);
  });

  it('sets the color attribute and the variant class', () => {
    const el = mount({ color: 'warning', variant: 'soft' });
    expect(el.getAttribute('data-color')).toBe('warning');
    expect(el.classList.contains('sheet-variant-soft')).toBe(true);
  });

  it('renders the border, rounded and elevation classes', () => {
    const el = mount({ border: 'b', borderColor: 'strong', rounded: 'pill', elevation: 'float' });
    expect(el.className).toBe(
      'sheet sheet-variant-solid sheet-bg-color-surface sheet-border-bottom sheet-border-color-strong sheet-rounded-pill sheet-elevation-float',
    );
  });
});
