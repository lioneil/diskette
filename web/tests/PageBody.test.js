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

  it('sets two columns, the second as wide as the aside, when beside', () => {
    expect(mount({ beside: true }).style.getPropertyValue('--grid-template')).toBe('minmax(0, 1fr) 232px');
  });

  it('sets no columns when not beside', () => {
    expect(mount({}).style.getPropertyValue('--grid-template')).toBe('');
  });
});
