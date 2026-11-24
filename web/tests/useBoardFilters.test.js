// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ticket = (code, extra = {}) => ({ code, title: `Title ${code}`, column: 'todo', type: 'task', ...extra });
const TICKETS = [ticket('A-1', { sprint: 'SPRINT-0001' }), ticket('A-2')];

// A fresh copy of the modules each time, since the board view is restored when they load.
async function load(meta) {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = meta;
  useBoard().tickets.value = TICKETS;
  const { useBoardFilters } = await import('@/composables/useBoardFilters.js');
  return { ...useBoardFilters(), meta: useMeta().meta };
}

const keys = (view) => view.menus.value.map((m) => m.key);

describe('useBoardFilters menus', () => {
  beforeEach(() => localStorage.clear());

  it('offers the Sprint menu with sprints on', async () => {
    const view = await load({ sprints: true, columns: [{ name: 'todo' }] });
    expect(keys(view)).toEqual(['type', 'priority', 'assignee', 'label', 'sprint']);
  });

  it('leaves the Sprint menu out while sprints are off', async () => {
    const view = await load({ sprints: false, columns: [{ name: 'todo' }] });
    expect(keys(view)).toEqual(['type', 'priority', 'assignee', 'label']);
  });

  it('offers the Sprint menu before the meta loads', async () => {
    const view = await load(null);
    expect(keys(view)).toContain('sprint');
  });

  it('brings the Sprint menu back when sprints are turned on again', async () => {
    const view = await load({ sprints: false, columns: [{ name: 'todo' }] });
    view.meta.value.sprints = true;
    await nextTick();
    expect(keys(view)).toContain('sprint');
  });
});
