// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import TicketStamps from '@/components/ticket/TicketStamps.vue';

let app;
const host = document.createElement('div');

// Renders the ticket's dates into the host, and returns the list element.
function mount(ticket, columns) {
  app = createApp({ render: () => h(TicketStamps, { ticket, columns }) });
  app.mount(host);
  return host.firstElementChild;
}

afterEach(() => app?.unmount());

const ticket = { code: 'DEV-0010', created: '2026-01-01T00:00:00Z', updated: '2026-01-02T00:00:00Z', reporter: 'ada' };

describe('TicketStamps', () => {
  it('shows the reporter in the Opened row and a time in the Updated row', () => {
    const [opened, updated] = mount(ticket).querySelectorAll('dd');
    expect(opened.textContent).toContain('ada,');
    expect(opened.querySelector('time')).not.toBeNull();
    expect(updated.querySelector('time')).not.toBeNull();
    expect(updated.textContent).not.toContain('ada');
  });

  it('shows only a time in the Opened row when there is no reporter', () => {
    const opened = mount({ ...ticket, reporter: undefined }).querySelector('dd');
    expect(opened.textContent).not.toContain(',');
    expect(opened.querySelector('time')).not.toBeNull();
  });

  it('draws the whole Opened value dim, the reporter included', () => {
    const opened = mount(ticket).querySelector('dd .ticket-stamps-opened');
    expect(opened).not.toBeNull();
    expect(opened.textContent).toContain('ada,');
  });

  it('lets a long Opened value wrap', () => {
    const opened = mount(ticket).querySelector('dd .ticket-stamps-opened');
    expect(opened.classList).toContain('flex-wrap');
  });

  it('sets the columns it is given on its list', () => {
    const list = mount(ticket, 1);
    expect(list.style.getPropertyValue('--description-list-columns')).toBe('76px minmax(0, 1fr)');
  });
});
