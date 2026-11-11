// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import PageBody from '@/components/containers/PageBody.vue';

let app;
const host = document.createElement('div');

// Renders the page body with the props and a marked slot each into the host, and returns its root element.
function mount(props) {
  app = createApp({
    render: () =>
      h(PageBody, props, {
        aside: () => h('i', { id: 'side' }),
        default: () => h('b', { id: 'main' }),
      }),
  });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

describe('PageBody', () => {
  it('puts the aside before the main content in the DOM', () => {
    const root = mount({});
    expect(root.querySelector('#side').compareDocumentPosition(root.querySelector('#main'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('gives the root and the aside the wrap classes when wrapping', () => {
    const root = mount({ placement: 'wrap' });
    expect(root.classList).toContain('page-body-wrap');
    expect(root.querySelector('#side').parentElement.classList).toContain('page-body-aside-wrap');
  });

  it('gives neither wrap class by default', () => {
    const root = mount({});
    expect(root.classList).not.toContain('page-body-wrap');
    expect(root.querySelector('#side').parentElement.classList).not.toContain('page-body-aside-wrap');
  });

  it('passes the aside width to the CSS and defaults it to 232px', () => {
    expect(mount({}).style.getPropertyValue('--page-body-aside-width')).toBe('232px');
    expect(mount({ asideWidth: '300px' }).style.getPropertyValue('--page-body-aside-width')).toBe('300px');
  });

  it('passes the bleed to the CSS as a block and an inline distance and defaults it to none', () => {
    const none = mount({});
    expect(none.style.getPropertyValue('--page-body-bleed-block')).toBe('0px');
    expect(none.style.getPropertyValue('--page-body-bleed-inline')).toBe('0px');
    const root = mount({ bleedBlock: '7px', bleedInline: '11px' });
    expect(root.style.getPropertyValue('--page-body-bleed-block')).toBe('7px');
    expect(root.style.getPropertyValue('--page-body-bleed-inline')).toBe('11px');
  });
});
