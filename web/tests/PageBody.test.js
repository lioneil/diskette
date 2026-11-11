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

  it('sets no grid template in either placement', () => {
    expect(mount({ placement: 'wrap' }).style.getPropertyValue('--grid-template')).toBe('');
    expect(mount({}).style.getPropertyValue('--grid-template')).toBe('');
  });
});
