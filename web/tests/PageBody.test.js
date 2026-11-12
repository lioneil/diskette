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
        header: () => h('u', { id: 'head' }),
        aside: () => h('i', { id: 'side' }),
        default: () => h('b', { id: 'main' }),
        footer: () => h('s', { id: 'foot' }),
      }),
  });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

const PLACEMENTS = ['top', 'pane'];

describe('PageBody', () => {
  it.each(PLACEMENTS)('keeps the header, aside, main content and footer in order with %s', (placement) => {
    const root = mount({ placement });
    const order = [...root.querySelectorAll('#head, #side, #main, #foot')].map((el) => el.id);
    expect(order).toEqual(['head', 'side', 'main', 'foot']);
  });

  it('marks the root and the aside as a pane', () => {
    const root = mount({ placement: 'pane' });
    expect(root.classList).toContain('page-body-pane');
    expect(root.querySelector('#side').closest('.page-body-aside').classList).toContain('page-body-aside-pane');
  });

  it('gives no pane class with top', () => {
    const root = mount({ placement: 'top' });
    expect(root.classList).not.toContain('page-body-pane');
    expect(root.querySelector('#side').closest('.page-body-aside').classList).not.toContain('page-body-aside-pane');
  });

  it('puts the aside before the main content in the DOM', () => {
    const root = mount({});
    expect(root.querySelector('#side').compareDocumentPosition(root.querySelector('#main'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('passes the aside width to the CSS and defaults it to 248px', () => {
    expect(mount({}).style.getPropertyValue('--page-body-aside-width')).toBe('248px');
    expect(mount({ asideWidth: '300px' }).style.getPropertyValue('--page-body-aside-width')).toBe('300px');
  });
});
