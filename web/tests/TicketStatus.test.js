// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import TicketStatus from '@/components/ticket/TicketStatus.vue';
import { useMeta } from '@/composables/useMeta.js';

let app;
let status;
const host = document.createElement('div');
const ticket = { code: 'DEV-0001', column: 'waiting-on-review' };

// Renders the status for a board that can or cannot be written, and returns the host.
async function mount(canWrite) {
  useMeta().meta.value = { can_write: canWrite, columns: [{ name: 'todo' }, { name: 'waiting-on-review' }] };
  app = createApp({ render: () => h(TicketStatus, { ticket, writes: null, ref: (r) => (status = r) }) });
  app.mount(host);
  await nextTick();
  return host;
}

afterEach(() => app?.unmount());

describe('TicketStatus', () => {
  it('names the button with the column and its key', async () => {
    const button = (await mount(true)).querySelector('button');
    expect(button.getAttribute('aria-label')).toBe('Status: Waiting on review');
    expect(button.getAttribute('title')).toBe('Status: Waiting on review (M)');
    expect(button.getAttribute('aria-haspopup')).toBe('menu');
  });

  it('shows plain text to a viewer', async () => {
    const el = await mount(false);
    expect(el.querySelector('button')).toBeNull();
    expect(el.textContent).toContain('Waiting on review');
  });

  it('opens its menu from the keyboard', async () => {
    const el = await mount(true);
    status.open();
    await nextTick();
    expect(el.querySelector('button').getAttribute('aria-expanded')).toBe('true');
  });
});
