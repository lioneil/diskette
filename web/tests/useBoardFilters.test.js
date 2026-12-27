// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ticket = (code, extra = {}) => ({ code, title: `Title ${code}`, column: 'todo', type: 'task', ...extra });
const TICKETS = [ticket('A-1', { sprint: 'SPRINT-0001' }), ticket('A-2')];

// A fresh copy of the modules each time, since the board view is restored when they load.
async function load(meta, tickets = TICKETS, sprints = []) {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  useMeta().meta.value = meta;
  useBoard().tickets.value = tickets;
  useSprints().sprints.value = sprints;
  const { useBoardFilters } = await import('@/composables/useBoardFilters.js');
  return useBoardFilters();
}

const keys = (view) => view.menus.value.map((m) => m.key);

describe('useBoardFilters menus', () => {
  beforeEach(() => localStorage.clear());

  it('never offers a Sprint menu', async () => {
    for (const meta of [
      { sprints: true, columns: [{ name: 'todo' }] },
      { sprints: false, columns: [{ name: 'todo' }] },
      null,
    ]) {
      expect(keys(await load(meta))).toEqual(['type', 'priority', 'assignee', 'label', 'due']);
    }
  });

  it("counts and offers only the active sprint's tickets", async () => {
    const view = await load(
      { sprints: true, columns: [{ name: 'todo' }] },
      [
        ticket('A-1', { sprint: 'SPRINT-0002', type: 'bug' }),
        ticket('A-2', { sprint: 'SPRINT-0001', type: 'task' }),
        ticket('A-3', { type: 'story' }),
      ],
      [{ code: 'SPRINT-0002', state: 'active' }],
    );
    expect(view.count.value).toBe('1 ticket');
    const type = view.menus.value.find((m) => m.key === 'type');
    expect(type.options.map((o) => o.value)).toEqual(['bug']);
  });
});

describe('useBoardFilters epic', () => {
  beforeEach(() => localStorage.clear());

  it('counts an epic as a filter', async () => {
    const view = await load({ columns: [{ name: 'todo' }] }, [
      ticket('E-1', { type: 'epic' }),
      ticket('A-1', { parent: 'E-1' }),
      ticket('A-2'),
    ]);
    const { useBoardView } = await import('@/composables/useBoardView.js');
    const { filters } = useBoardView();
    expect(view.anyMenuFilter.value).toBe(false);
    filters.epic = ['E-1'];
    expect(view.anyMenuFilter.value).toBe(true);
    expect(view.filtering.value).toBe(true);
    expect(view.count.value).toBe('1 of 2 tickets');
    view.clear();
    expect(filters.epic).toEqual([]);
  });
});
