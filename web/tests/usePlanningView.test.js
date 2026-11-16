// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';

const ticket = (code, extra = {}) => ({ code, title: code, column: 'todo', ...extra });
const A1 = ticket('A-1', {
  rank: 3072,
  priority: 'High',
  points: 5,
  type: 'task',
  assignee: 'bea',
  updated: '2026-11-10',
});
const A2 = ticket('A-2', {
  rank: 1024,
  priority: 'Low',
  points: 2,
  type: 'bug',
  assignee: 'ari',
  updated: '2026-11-12',
});
const A3 = ticket('A-3', { type: 'feature' });
const A4 = ticket('A-4', {
  rank: 2048,
  priority: 'Critical',
  points: 13,
  type: 'task',
  assignee: 'bea',
  updated: '2026-11-11',
});
const codes = (rows) => rows.map((t) => t.code);

// A fresh copy of the modules each time, since the view is restored when they load.
async function load(stored) {
  vi.resetModules();
  localStorage.clear();
  if (stored !== undefined) localStorage.setItem('diskette.planning.view', stored);
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = {
    dir: '/w',
    columns: [
      { name: 'backlog' },
      { name: 'todo' },
      { name: 'in-progress' },
      { name: 'done', resolved: true },
      { name: 'archived', hidden: true },
    ],
  };
  useBoard().tickets.value = [A1, A2, A3, A4];
  const { usePlanningView } = await import('@/composables/usePlanningView.js');
  return usePlanningView();
}

describe('usePlanningView', () => {
  it('orders by each field in both directions with missing values last', async () => {
    const { orderRows } = await load();
    const rows = [A2, A4, A1, A3];
    const none = () => false;
    const order = (field, direction) => codes(orderRows(rows, none, { field, direction, doneLast: false }));
    const expected = {
      priority: [
        ['A-4', 'A-1', 'A-2', 'A-3'],
        ['A-2', 'A-1', 'A-4', 'A-3'],
      ],
      points: [
        ['A-2', 'A-1', 'A-4', 'A-3'],
        ['A-4', 'A-1', 'A-2', 'A-3'],
      ],
      type: [
        ['A-2', 'A-3', 'A-4', 'A-1'],
        ['A-4', 'A-1', 'A-3', 'A-2'],
      ],
      assignee: [
        ['A-2', 'A-4', 'A-1', 'A-3'],
        ['A-4', 'A-1', 'A-2', 'A-3'],
      ],
      code: [
        ['A-1', 'A-2', 'A-3', 'A-4'],
        ['A-4', 'A-3', 'A-2', 'A-1'],
      ],
      updated: [
        ['A-1', 'A-4', 'A-2', 'A-3'],
        ['A-2', 'A-4', 'A-1', 'A-3'],
      ],
      planning: [
        ['A-2', 'A-4', 'A-1', 'A-3'],
        ['A-1', 'A-4', 'A-2', 'A-3'],
      ],
    };
    for (const [field, [asc, desc]] of Object.entries(expected)) {
      expect(order(field, 'asc'), `${field} asc`).toEqual(asc);
      expect(order(field, 'desc'), `${field} desc`).toEqual(desc);
    }
  });

  it('puts done tickets last while Done last is on', async () => {
    const { orderRows } = await load();
    const done = { ...A4, rank: 1536 };
    const rows = [A2, done, A1];
    const isDone = (t) => t.code === 'A-4';
    expect(codes(orderRows(rows, isDone, { field: 'planning', direction: 'asc', doneLast: true }))).toEqual([
      'A-2',
      'A-1',
      'A-4',
    ]);
    expect(codes(orderRows(rows, isDone, { field: 'planning', direction: 'asc', doneLast: false }))).toEqual([
      'A-2',
      'A-4',
      'A-1',
    ]);
    expect(codes(orderRows(rows, isDone, { field: 'priority', direction: 'asc', doneLast: true }))).toEqual([
      'A-1',
      'A-2',
      'A-4',
    ]);
  });

  it('sets the natural direction when a field is picked', async () => {
    const { sort, pickSort } = await load();
    pickSort('updated');
    expect(sort.direction).toBe('desc');
    pickSort('priority');
    expect(sort.direction).toBe('asc');
    pickSort('desc');
    expect(sort.direction).toBe('desc');
    expect(sort.field).toBe('priority');
    pickSort('done-last');
    expect(sort.doneLast).toBe(false);
    pickSort('done-last');
    expect(sort.doneLast).toBe(true);
  });

  it('can reorder only in planning order, ascending', async () => {
    const { canReorder, pickSort } = await load();
    expect(canReorder.value).toBe(true);
    pickSort('desc');
    expect(canReorder.value).toBe(false);
    pickSort('asc');
    pickSort('points');
    expect(canReorder.value).toBe(false);
  });

  it('says the sort', async () => {
    const { sort, sortSaid, sortName, pickSort } = await load();
    pickSort('priority');
    expect(sortSaid.value).toBe('Sorted by Priority, ascending, Done last');
    pickSort('planning');
    pickSort('desc');
    sort.doneLast = false;
    expect(sortSaid.value).toBe('Sorted by Planning order, descending');
    expect(sortName.value).toBe('Planning order, descending');
  });

  it('keeps the view in its own storage key', async () => {
    const { filters, pickSort } = await load();
    filters.type = ['bug'];
    pickSort('points');
    await nextTick();
    expect(JSON.parse(localStorage.getItem('diskette.planning.view'))).toEqual({
      filters: { type: ['bug'], priority: [], assignee: [], label: [], column: [], epic: [] },
      sort: { field: 'points', direction: 'asc', doneLast: true },
    });
    expect(localStorage.getItem('diskette.board.view')).toBeNull();
  });

  it('restores what it can read and defaults the rest', async () => {
    const view = await load(
      '{"sort":{"field":"size","direction":"up","doneLast":"yes"},"filters":{"type":"bug","label":["ui"]}}',
    );
    expect(view.sort).toEqual({ field: 'planning', direction: 'asc', doneLast: true });
    expect(view.filters.type).toEqual([]);
    expect(view.filters.label).toEqual(['ui']);

    const bad = await load('not json');
    expect(bad.sort).toEqual({ field: 'planning', direction: 'asc', doneLast: true });
    expect(bad.filters.label).toEqual([]);

    vi.resetModules();
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    const blocked = usePlanningView();
    spy.mockRestore();
    expect(blocked.sort).toEqual({ field: 'planning', direction: 'asc', doneLast: true });
    expect(blocked.filters.type).toEqual([]);
  });

  it("offers the project's shown columns in workflow order", async () => {
    const { menus, filters } = await load();
    const labels = () => menus.value.find((m) => m.key === 'column').options.map((o) => o.label);
    expect(labels()).toEqual(['Backlog', 'Todo', 'In progress', 'Done']);
    filters.column = ['review'];
    expect(labels()).toEqual(['Backlog', 'Todo', 'In progress', 'Done', 'Review']);
  });

  it('offers no value that only an epic has', async () => {
    const { menus } = await load();
    const { useBoard } = await import('@/composables/useBoard.js');
    useBoard().tickets.value = [
      ticket('A-1', { type: 'epic', labels: ['roadmap'], assignee: 'ada' }),
      ticket('A-2', { type: 'feature', labels: ['web'], assignee: 'bea' }),
    ];
    const offered = (key) => menus.value.find((m) => m.key === key).options.map((o) => o.value);
    expect(offered('type')).toEqual(['feature']);
    expect(offered('label')).toEqual(['web']);
    expect(offered('assignee')).not.toContain('ada');
    expect(offered('assignee')).toContain('bea');
  });

  describe('the Epic filter', () => {
    const epics = [
      ticket('E-1', { type: 'epic', title: 'Title one', column: 'done', rank: 1024 }),
      ticket('E-2', { type: 'epic', title: 'Title two', rank: 2048 }),
    ];
    const withEpics = async (stored) => {
      const view = await load(stored);
      const { useBoard } = await import('@/composables/useBoard.js');
      useBoard().tickets.value = [A1, A2, A3, A4, ...epics];
      await nextTick();
      return view;
    };

    it('offers the epics of the card as the Epic menu after Column', async () => {
      const { menus } = await withEpics();
      expect(menus.value.map((m) => m.key)).toEqual(['type', 'priority', 'assignee', 'label', 'column', 'epic']);
      const epic = menus.value.find((m) => m.key === 'epic');
      expect(epic.label).toBe('Epic');
      expect(epic.options).toEqual([
        { value: 'E-2', label: 'E-2 Title two' },
        { value: 'E-1', label: 'E-1 Title one' },
      ]);
    });

    it('keeps a chosen epic that is gone in the menu', async () => {
      const { menus, filters } = await withEpics();
      filters.epic = ['E-9'];
      expect(menus.value.find((m) => m.key === 'epic').options.at(-1)).toEqual({ value: 'E-9', label: 'E-9' });
    });

    it('toggleEpic adds and removes a code', async () => {
      const { filters, toggleEpic } = await withEpics();
      toggleEpic('E-2');
      expect(filters.epic).toEqual(['E-2']);
      toggleEpic('E-2');
      expect(filters.epic).toEqual([]);
    });

    it('clear empties the Epic filter with the others', async () => {
      const { filters, clear } = await withEpics();
      filters.epic = ['E-1'];
      filters.type = ['bug'];
      clear();
      expect(filters.epic).toEqual([]);
      expect(filters.type).toEqual([]);
    });

    it('restores a saved Epic filter and keeps [] for what it cannot read', async () => {
      const list = await withEpics('{"filters":{"epic":["E-1"]}}');
      expect(list.filters.epic).toEqual(['E-1']);
      const text = await withEpics('{"filters":{"epic":"E-1"}}');
      expect(text.filters.epic).toEqual([]);
    });

    it('anyMenuFilter is true with only an epic chosen', async () => {
      const { filters, anyMenuFilter } = await withEpics();
      expect(anyMenuFilter.value).toBe(false);
      filters.epic = ['E-1'];
      expect(anyMenuFilter.value).toBe(true);
    });
  });
});
