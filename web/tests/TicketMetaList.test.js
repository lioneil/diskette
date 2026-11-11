// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import TicketMetaList from '@/components/ticket/TicketMetaList.vue';

let app;
const host = document.createElement('div');

// Renders the list with the props and one marked item into the host, and returns its list element.
function mount(props) {
  app = createApp({ render: () => h(TicketMetaList, props, () => h('b', { id: 'item' })) });
  app.mount(host);
  return host.querySelector('dl');
}

afterEach(() => app?.unmount());

describe('TicketMetaList', () => {
  it('sets two pairs per row by default', () => {
    expect(mount({}).style.getPropertyValue('--description-list-columns')).toBe(
      '64px minmax(0, 1fr) 64px minmax(0, 1fr)',
    );
  });

  it('sets two pairs per row when columns is 2', () => {
    expect(mount({ columns: 2 }).style.getPropertyValue('--description-list-columns')).toBe(
      '64px minmax(0, 1fr) 64px minmax(0, 1fr)',
    );
  });

  it('sets three pairs per row when columns is 3', () => {
    expect(mount({ columns: 3 }).style.getPropertyValue('--description-list-columns')).toBe(
      '64px minmax(0, 1fr) 64px minmax(0, 1fr) 64px minmax(0, 1fr)',
    );
  });

  it('sets one pair per row when columns is 1', () => {
    expect(mount({ columns: 1 }).style.getPropertyValue('--description-list-columns')).toBe('76px minmax(0, 1fr)');
  });

  it('holds its slot and carries its class', () => {
    const list = mount({});
    expect(list.querySelector('#item')).not.toBeNull();
    expect(list.classList).toContain('ticket-meta-list');
  });
});
