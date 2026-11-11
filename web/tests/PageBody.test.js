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

const PLACEMENTS = ['wrap', 'top', 'pane'];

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
    expect(root.classList).not.toContain('page-body-wrap');
  });

  it('gives no pane class with wrap or top', () => {
    for (const placement of ['wrap', 'top']) {
      const root = mount({ placement });
      expect(root.classList).not.toContain('page-body-pane');
      expect(root.querySelector('#side').closest('.page-body-aside').classList).not.toContain('page-body-aside-pane');
    }
  });

  it.each([
    ['wrap', true],
    ['top', true],
    ['pane', false],
  ])('marks the footer for the float clear with %s: %s', (placement, cleared) => {
    const footer = mount({ placement }).querySelector('#foot').parentElement;
    expect(footer.classList).toContain('page-body-footer');
    expect(footer.classList.contains('page-body-footer-clear')).toBe(cleared);
  });

  it('puts the aside before the main content in the DOM', () => {
    const root = mount({});
    expect(root.querySelector('#side').compareDocumentPosition(root.querySelector('#main'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('gives the root and the aside the wrap classes when wrapping', () => {
    const root = mount({ placement: 'wrap' });
    expect(root.classList).toContain('page-body-wrap');
    expect(root.querySelector('#side').closest('.page-body-aside').classList).toContain('page-body-aside-wrap');
  });

  it('gives neither wrap class by default', () => {
    const root = mount({});
    expect(root.classList).not.toContain('page-body-wrap');
    expect(root.querySelector('#side').closest('.page-body-aside').classList).not.toContain('page-body-aside-wrap');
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
