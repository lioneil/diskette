// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TicketStatus from '@/components/ticket/TicketStatus.vue';
import { useMeta } from '@/composables/useMeta.js';

let app;
let status;
const host = document.createElement('div');
const ticket = { code: 'DEV-0001', column: 'waiting-on-review' };
const todo = { code: 'DEV-0001', column: 'todo' };

// Renders the status for a board that can or cannot be written, and returns the host.
async function mount(canWrite, props = { ticket, writes: null }) {
  useMeta().meta.value = { can_write: canWrite, columns: [{ name: 'todo' }, { name: 'waiting-on-review' }] };
  app = createApp({ render: () => h(TicketStatus, { ...props, ref: (r) => (status = r) }) });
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

  it('moves the ticket to the column picked in its menu', async () => {
    const writes = { move: vi.fn(), setFields: vi.fn(), preview: vi.fn() };
    const el = await mount(true, { ticket: todo, writes });
    status.open();
    await nextTick();
    const row = [...document.body.querySelectorAll('[role^="menuitem"]')].find((r) =>
      r.textContent.includes('Waiting on review'),
    );
    row.click();
    await nextTick();
    expect(writes.move).toHaveBeenCalledWith('DEV-0001', 'waiting-on-review', null);
    expect(el.querySelector('button')).not.toBeNull();
  });
});
