// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import TicketStamps from '@/components/ticket/TicketStamps.vue';

let app;
const host = document.createElement('div');

// Renders the ticket's dates into the host, and returns the list element.
function mount(ticket) {
  app = createApp({ render: () => h(TicketStamps, { ticket }) });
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
});
