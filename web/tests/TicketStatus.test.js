// @vitest-environment happy-dom
import { createApp, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TicketStatus from '@/components/ticket/TicketStatus.vue';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';

let app;
const host = document.createElement('div');
const ticket = { code: 'DEV-0001', column: 'waiting-on-review' };
const todo = { code: 'DEV-0001', column: 'todo' };

// Renders the status for a board that can or cannot be written, and returns the host.
async function mount(canWrite, props = { ticket, writes: null }) {
  useMeta().meta.value = { can_write: canWrite, columns: [{ name: 'todo' }, { name: 'waiting-on-review' }] };
  app = createApp({ render: () => h(TicketStatus, props) });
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

  it('moves the ticket to the column picked in its menu', async () => {
    const writes = { move: vi.fn(), setFields: vi.fn(), preview: vi.fn() };
    const el = await mount(true, { ticket: todo, writes });
    el.querySelector('button').click();
    await nextTick();
    const row = [...document.body.querySelectorAll('[role^="menuitem"]')].find((r) =>
      r.textContent.includes('Waiting on review'),
    );
    row.click();
    await nextTick();
    expect(writes.move).toHaveBeenCalledWith('DEV-0001', 'waiting-on-review', null);
    expect(el.querySelector('button')).not.toBeNull();
  });

  describe('of an epic that follows its tickets', () => {
    const lanes = [
      { name: 'backlog' },
      { name: 'todo' },
      { name: 'in-progress', started: true },
      { name: 'review', started: true },
      { name: 'done', resolved: true },
    ];
    const epic = { code: 'E', column: 'in-progress', type: 'epic' };

    // Mounts the status of a ticket on a board whose tickets are given, with the columns above.
    async function mountOn(shown, tickets) {
      useBoard().tickets.value = tickets;
      const writes = { move: vi.fn(), setFields: vi.fn(), preview: vi.fn() };
      const el = await mount(true, { ticket: shown, writes });
      useMeta().meta.value = { can_write: true, columns: lanes };
      await nextTick();
      return { el, writes };
    }

    const rows = () => [...document.body.querySelectorAll('[role^="menuitem"]')];

    it('disables every lane but its own', async () => {
      const { el } = await mountOn(epic, [epic, { code: 'T', column: 'review', parent: 'E' }]);
      el.querySelector('button').click();
      await nextTick();
      const disabled = rows()
        .filter((r) => r.getAttribute('aria-disabled') === 'true')
        .map((r) => r.textContent.trim());
      expect(disabled).toEqual(['Backlog', 'Todo', 'Review', 'Done']);
    });

    it('does not move it when ArrowDown steps the closed chip', async () => {
      const { el, writes } = await mountOn(epic, [epic, { code: 'T', column: 'review', parent: 'E' }]);
      const button = el.querySelector('button');
      button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await nextTick();
      button.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      expect(writes.move).not.toHaveBeenCalled();
    });

    it('keeps every lane of a feature ticket enabled', async () => {
      const feature = { code: 'F', column: 'todo', type: 'feature' };
      const { el } = await mountOn(feature, [feature, epic, { code: 'T', column: 'review', parent: 'E' }]);
      el.querySelector('button').click();
      await nextTick();
      expect(rows().some((r) => r.getAttribute('aria-disabled') === 'true')).toBe(false);
    });
  });
});
