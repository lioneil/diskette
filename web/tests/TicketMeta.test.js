// @vitest-environment happy-dom
import { createApp, h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import TicketMeta from '@/components/ticket/TicketMeta.vue';

let app;
const host = document.createElement('div');

// Renders the drawer's fields row for the ticket into the host.
function mount(fields) {
  const ticket = { code: 'DEV-0010', column: 'done', type: 'feature', labels: [], ...fields };
  app = createApp({ render: () => h(TicketMeta, { ticket }) });
  app.mount(host);
  return host;
}

afterEach(() => app?.unmount());

describe('TicketMeta priority chip', () => {
  it('has no prepend padding when the ticket has no priority', () => {
    const chip = mount({}).querySelector('[data-field="priority"]');
    expect(chip.classList.contains('field-chip-prepended')).toBe(false);
  });

  it('has prepend padding when the ticket has a priority', () => {
    const chip = mount({ priority: 'High' }).querySelector('[data-field="priority"]');
    expect(chip.classList.contains('field-chip-prepended')).toBe(true);
  });
});
