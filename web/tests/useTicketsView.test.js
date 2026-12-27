// @vitest-environment happy-dom
import { ref, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const listTickets = vi.fn();
vi.mock('@/api/tickets.js', () => ({ listTickets: (...args) => listTickets(...args) }));
// Each fresh copy of the modules gets its own pulse, so a view from an earlier test never reacts to a later one.
let pulse;
let reloaded;
vi.mock('@/composables/useLiveUpdates.js', () => ({
  useLiveUpdates: () => {
    pulse = ref(0);
    reloaded = ref(0);
    return { pulse, reloaded };
  },
}));

const ticket = (code, extra = {}) => ({ code, title: `Title ${code}`, column: 'todo', ...extra });
const A1 = ticket('A-1', { type: 'task', priority: 'High', assignee: 'bea', labels: ['ui'], sprint: 'SPRINT-0001' });
const A2 = ticket('A-2', { type: 'bug', priority: 'Low', assignee: 'ari', column: 'done' });
const A3 = ticket('A-3', { type: 'feature', title: 'Search box' });
const codes = (rows) => rows.map((t) => t.code);

const settle = async () => {
  await new Promise((resolve) => setTimeout(resolve));
  await nextTick();
};

// A fresh copy of the modules each time, since the view is restored when they load.
async function load(stored, board = [A1, A2, A3], sprints) {
  await settle();
  vi.resetModules();
  localStorage.clear();
  if (stored !== undefined) localStorage.setItem('diskette.tickets.view', stored);
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = {
    dir: '/w',
    ...(sprints === undefined ? {} : { sprints }),
    columns: [
      { name: 'backlog' },
      { name: 'todo' },
      { name: 'in-progress' },
      { name: 'done', resolved: true },
      { name: 'archived', hidden: true },
    ],
  };
  useBoard().tickets.value = board;
  const { useTicketsView } = await import('@/composables/useTicketsView.js');
  return useTicketsView();
}

describe('useTicketsView', () => {
  beforeEach(() => {
    listTickets.mockReset();
    listTickets.mockResolvedValue([]);
  });

  it("lists the board's tickets by default", async () => {
    const view = await load();
    expect(codes(view.rows.value)).toEqual(['A-1', 'A-2', 'A-3']);
    expect(view.sortBy.value).toEqual([{ key: 'updated', order: 'desc' }]);
    expect(view.archived.value).toBe(false);
    expect(listTickets).not.toHaveBeenCalled();
  });

  it('narrows the rows by code or title', async () => {
    const view = await load();
    view.text.value = ' a-2 ';
    expect(codes(view.rows.value)).toEqual(['A-2']);
    view.text.value = 'search';
    expect(codes(view.rows.value)).toEqual(['A-3']);
    view.clearAll();
    expect(view.text.value).toBe('');
    expect(codes(view.rows.value)).toHaveLength(3);
  });

  it('narrows the rows by every menu with a value', async () => {
    const view = await load();
    const cases = {
      type: ['bug'],
      priority: ['High'],
      assignee: ['ari'],
      label: ['ui'],
      sprint: ['SPRINT-0001'],
      column: ['done'],
    };
    const expected = { type: 'A-2', priority: 'A-1', assignee: 'A-2', label: 'A-1', sprint: 'A-1', column: 'A-2' };
    for (const [key, value] of Object.entries(cases)) {
      view.filters[key] = value;
      expect(codes(view.rows.value)).toEqual([expected[key]]);
      expect(view.anyMenuFilter.value).toBe(true);
      view.clear();
      expect(view.anyMenuFilter.value).toBe(false);
    }
  });

  it('counts the listed and shown tickets', async () => {
    const many = Array.from({ length: 183 }, (_, i) => ticket(`B-${i + 1}`, { type: i < 12 ? 'bug' : 'task' }));
    const view = await load(undefined, many);
    expect(view.count.value).toBe('183 tickets');
    view.filters.type = ['bug'];
    expect(view.count.value).toBe('12 of 183 tickets');
    const one = await load(undefined, [A1]);
    expect(one.count.value).toBe('1 ticket');
    one.text.value = 'a-1';
    expect(one.count.value).toBe('1 of 1 ticket');
  });

  it('offers the seven menus with the hidden columns while Show archived is on', async () => {
    const view = await load();
    expect(view.menus.value.map((m) => m.key)).toEqual([
      'type',
      'priority',
      'assignee',
      'label',
      'due',
      'sprint',
      'column',
    ]);
    const labels = () => view.menus.value.find((m) => m.key === 'column').options.map((o) => o.value);
    expect(labels()).toEqual(['backlog', 'todo', 'in-progress', 'done']);
    view.pickExtra('archived');
    expect(labels()).toEqual(['backlog', 'todo', 'in-progress', 'done', 'archived']);
  });

  it('fetches every column when Show archived turns on', async () => {
    const view = await load();
    listTickets.mockResolvedValue([A1, ticket('A-9', { column: 'archived' })]);
    view.pickExtra('archived');
    await settle();
    expect(listTickets).toHaveBeenCalledWith('', true);
    expect(codes(view.rows.value)).toEqual(['A-1', 'A-9']);
    expect(view.extraItems.value).toEqual([
      { key: 'archived', label: 'Show archived', role: 'menuitemcheckbox', checked: true },
    ]);
    view.pickExtra('archived');
    expect(codes(view.rows.value)).toEqual(['A-1', 'A-2', 'A-3']);
  });

  it('fetches again when the live pulse rises while it is on and the page is open, and never while it is off', async () => {
    const view = await load();
    view.isOpen.value = true;
    vi.useFakeTimers();
    pulse.value += 1;
    await vi.advanceTimersByTimeAsync(150);
    expect(listTickets).not.toHaveBeenCalled();
    view.pickExtra('archived');
    await vi.advanceTimersByTimeAsync(0);
    expect(listTickets).toHaveBeenCalledTimes(1);
    pulse.value += 1;
    await vi.advanceTimersByTimeAsync(150);
    expect(listTickets).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it('keeps the second of two fetches that answer out of order', async () => {
    const view = await load();
    view.isOpen.value = true;
    let first;
    listTickets.mockReturnValueOnce(new Promise((resolve) => (first = resolve)));
    view.pickExtra('archived');
    await nextTick();
    listTickets.mockResolvedValueOnce([ticket('NEW-1')]);
    await view.retryArchive();
    first([ticket('OLD-1')]);
    await settle();
    expect(codes(view.rows.value)).toEqual(['NEW-1']);
  });

  it("keeps listing the board's tickets when the archived fetch fails", async () => {
    const view = await load();
    listTickets.mockRejectedValue(new Error('down'));
    view.pickExtra('archived');
    await settle();
    expect(view.archiveError.value).toBeTruthy();
    expect(codes(view.rows.value)).toEqual(['A-1', 'A-2', 'A-3']);
    listTickets.mockResolvedValue([ticket('A-9')]);
    await view.retryArchive();
    expect(view.archiveError.value).toBeNull();
    expect(codes(view.rows.value)).toEqual(['A-9']);
    listTickets.mockRejectedValue(new Error('down again'));
    await view.retryArchive();
    expect(view.archiveError.value).toBeTruthy();
    expect(codes(view.rows.value)).toEqual(['A-1', 'A-2', 'A-3']);
  });

  it('saves the filters, the sort and the switch', async () => {
    const view = await load();
    view.filters.type = ['bug'];
    view.pickSort('points');
    view.pickSort('desc');
    view.pickExtra('archived');
    await nextTick();
    expect(JSON.parse(localStorage.getItem('diskette.tickets.view'))).toEqual({
      filters: { type: ['bug'], priority: [], assignee: [], label: [], due: [], sprint: [], column: [], epic: [] },
      sortBy: [{ key: 'points', order: 'desc' }],
      archived: true,
      itemsPerPage: 50,
    });
  });

  it('keeps 50 rows per page by default', async () => {
    const view = await load();
    expect(view.itemsPerPage.value).toBe(50);
  });

  it('saves the page size', async () => {
    const view = await load();
    view.itemsPerPage.value = 25;
    await nextTick();
    expect(JSON.parse(localStorage.getItem('diskette.tickets.view')).itemsPerPage).toBe(25);
  });

  it.each([25, 50, 100])('restores a page size of %i', async (size) => {
    const view = await load(`{"itemsPerPage":${size}}`);
    expect(view.itemsPerPage.value).toBe(size);
  });

  it('keeps 50 for any other stored value and restores the rest', async () => {
    const view = await load('{"itemsPerPage":30,"sortBy":[{"key":"code","order":"asc"}]}');
    expect(view.itemsPerPage.value).toBe(50);
    expect(view.sortBy.value).toEqual([{ key: 'code', order: 'asc' }]);
  });

  it('is pending until the first archived fetch settles, and not on a live refetch', async () => {
    const view = await load();
    view.isOpen.value = true;
    await settle();
    expect(view.isArchivePending.value).toBe(false);
    let answer;
    listTickets.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    view.pickExtra('archived');
    await nextTick();
    expect(view.isArchivePending.value).toBe(true);
    answer([A1]);
    await settle();
    expect(view.isArchivePending.value).toBe(false);
    listTickets.mockReturnValueOnce(new Promise(() => {}));
    view.retryArchive();
    await nextTick();
    expect(view.isFetchingArchive.value).toBe(true);
    expect(view.isArchivePending.value).toBe(false);
  });

  it('is not pending after a failed archived fetch', async () => {
    const view = await load();
    listTickets.mockRejectedValue(new Error('down'));
    view.pickExtra('archived');
    await settle();
    expect(view.isArchivePending.value).toBe(false);
  });

  it('saves a cleared sort and restores it as cleared', async () => {
    const view = await load();
    view.sortBy.value = [];
    await nextTick();
    expect(JSON.parse(localStorage.getItem('diskette.tickets.view')).sortBy).toEqual([]);
    const restored = await load('{"sortBy":[],"archived":false}');
    expect(restored.sortBy.value).toEqual([]);
    expect(codes(restored.rows.value)).toEqual(['A-1', 'A-2', 'A-3']);
  });

  it('restores each readable part and keeps the default for the rest', async () => {
    const view = await load(
      '{"filters":{"type":["bug"],"priority":"High"},"sortBy":[{"key":"nope","order":"asc"}],"archived":"yes"}',
    );
    expect(view.filters.type).toEqual(['bug']);
    expect(view.filters.priority).toEqual([]);
    expect(view.sortBy.value).toEqual([{ key: 'updated', order: 'desc' }]);
    expect(view.archived.value).toBe(false);
    expect(view.itemsPerPage.value).toBe(50);

    const good = await load('{"sortBy":[{"key":"code","order":"asc"}],"archived":true}');
    expect(good.sortBy.value).toEqual([{ key: 'code', order: 'asc' }]);
    expect(good.archived.value).toBe(true);
    await settle();
    expect(listTickets).toHaveBeenCalledWith('', true);

    const bad = await load('not json');
    expect(bad.sortBy.value).toEqual([{ key: 'updated', order: 'desc' }]);
  });

  it('orders priorities, columns, codes, sprints and times with customKeySort', async () => {
    const { customKeySort: by } = await load();
    expect(by.priority('Critical', 'Low')).toBeLessThan(0);
    expect(by.priority('Low', undefined)).toBeLessThan(0);
    expect(by.column('backlog', 'done')).toBeLessThan(0);
    expect(by.column('nowhere', 'done')).toBeGreaterThan(0);
    expect(by.code('A-2', 'A-10')).toBeLessThan(0);
    expect(by.sprint('SPRINT-0002', 'SPRINT-0010')).toBeLessThan(0);
    expect(by.updated('2026-11-10', '2026-11-12')).toBeLessThan(0);
    expect(by.updated('', '2026-11-12')).toBeLessThan(0);
  });

  it('picks a sort field ascending and a direction', async () => {
    const view = await load();
    view.pickSort('code');
    expect(view.sortBy.value).toEqual([{ key: 'code', order: 'asc' }]);
    expect(view.sortSaid.value).toBe('Sorted by Code, ascending');
    view.pickSort('desc');
    expect(view.sortBy.value).toEqual([{ key: 'code', order: 'desc' }]);
    expect(view.sortSaid.value).toBe('Sorted by Code, descending');
    const checked = view.sortItems.value.filter((i) => i.checked).map((i) => i.key);
    expect(checked).toEqual(['code', 'desc']);
    expect(view.sortItems.value.find((i) => i.key === 'asc').skipStep).toBe(true);
  });

  it('says the sort is cleared, and checks no sort row while it is', async () => {
    const view = await load();
    view.sortBy.value = [];
    expect(view.sortSaid.value).toBe('Sort cleared');
    expect(view.sortItems.value.filter((i) => i.checked)).toEqual([]);
  });

  it('sorts by Updated in the direction picked while no field is sorted', async () => {
    const view = await load();
    view.sortBy.value = [];
    view.pickSort('asc');
    expect(view.sortBy.value).toEqual([{ key: 'updated', order: 'asc' }]);
    view.sortBy.value = [];
    view.pickSort('desc');
    expect(view.sortBy.value).toEqual([{ key: 'updated', order: 'desc' }]);
    view.sortBy.value = [];
    view.pickSort('code');
    expect(view.sortBy.value).toEqual([{ key: 'code', order: 'asc' }]);
  });

  describe('the archived refetch', () => {
    afterEach(() => vi.useRealTimers());

    // Opens the page over a view with the switch on, lets its fetch settle and then fakes the clock.
    const open = async () => {
      const view = await load('{"archived":true}');
      view.isOpen.value = true;
      await settle();
      listTickets.mockClear();
      vi.useFakeTimers();
      return view;
    };

    it('waits 150 ms after the last live event and fetches once', async () => {
      await open();
      for (let i = 0; i < 3; i++) {
        pulse.value += 1;
        await vi.advanceTimersByTimeAsync(50);
      }
      expect(listTickets).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(100);
      expect(listTickets).toHaveBeenCalledTimes(1);
    });

    it('fetches after the board reloads everything', async () => {
      await open();
      reloaded.value += 1;
      await vi.advanceTimersByTimeAsync(150);
      expect(listTickets).toHaveBeenCalledTimes(1);
    });

    it('holds its fetches while the page is closed and fetches once on return', async () => {
      const view = await open();
      view.isOpen.value = false;
      pulse.value += 1;
      reloaded.value += 1;
      await vi.advanceTimersByTimeAsync(500);
      expect(listTickets).not.toHaveBeenCalled();
      view.isOpen.value = true;
      await vi.advanceTimersByTimeAsync(0);
      expect(listTickets).toHaveBeenCalledTimes(1);
    });

    it('does not fetch twice when the page opens while its first fetch is running', async () => {
      listTickets.mockReturnValue(new Promise(() => {}));
      const view = await load('{"archived":true}');
      view.isOpen.value = true;
      await nextTick();
      expect(listTickets).toHaveBeenCalledTimes(1);
    });

    it('drops the previous list and error when the switch turns on, until the fetch answers', async () => {
      const view = await load();
      const toggle = async () => {
        view.pickExtra('archived');
        await nextTick();
      };
      listTickets.mockResolvedValue([ticket('A-9')]);
      await toggle();
      await settle();
      expect(codes(view.rows.value)).toEqual(['A-9']);
      await toggle();
      listTickets.mockReturnValue(new Promise(() => {}));
      await toggle();
      expect(codes(view.rows.value)).toEqual(['A-1', 'A-2', 'A-3']);
      await toggle();
      listTickets.mockRejectedValue(new Error('down'));
      await toggle();
      await settle();
      expect(view.archiveError.value).toBeTruthy();
      await toggle();
      listTickets.mockReturnValue(new Promise(() => {}));
      await toggle();
      expect(view.archiveError.value).toBeNull();
    });
  });
});

describe('useTicketsView with sprints off', () => {
  beforeEach(() => {
    listTickets.mockReset();
    listTickets.mockResolvedValue([]);
  });

  const turnOff = async () => {
    const { useMeta } = await import('@/composables/useMeta.js');
    useMeta().meta.value.sprints = false;
    await nextTick();
  };
  const sortKeys = (view) => view.sortItems.value.map((r) => r.key);

  it('leaves the Sprint menu and sort row out while sprints are off', async () => {
    const off = await load(undefined, [A1, A2, A3], false);
    expect(off.menus.value.map((m) => m.key)).toEqual(['type', 'priority', 'assignee', 'label', 'due', 'column']);
    expect(sortKeys(off)).not.toContain('sprint');
    const on = await load(undefined, [A1, A2, A3], true);
    expect(on.menus.value.map((m) => m.key)).toContain('sprint');
    expect(sortKeys(on)).toContain('sprint');
  });

  it('clears a stored sprint filter once the meta says sprints are off', async () => {
    const view = await load(JSON.stringify({ filters: { sprint: ['SPRINT-0001'] } }));
    expect(view.filters.sprint).toEqual(['SPRINT-0001']);
    await turnOff();
    expect(view.filters.sprint).toEqual([]);
    expect(view.anyMenuFilter.value).toBe(false);
  });

  it('replaces a sort by sprint with the default sort', async () => {
    const view = await load(JSON.stringify({ sortBy: [{ key: 'sprint', order: 'asc' }] }));
    expect(view.sortBy.value).toEqual([{ key: 'sprint', order: 'asc' }]);
    await turnOff();
    expect(view.sortBy.value).toEqual([{ key: 'updated', order: 'desc' }]);
    const other = await load(JSON.stringify({ sortBy: [{ key: 'code', order: 'asc' }] }));
    await turnOff();
    expect(other.sortBy.value).toEqual([{ key: 'code', order: 'asc' }]);
  });

  it('clears a stored sprint filter and a stored sort by sprint when the meta already reads off', async () => {
    const stored = JSON.stringify({
      filters: { sprint: ['SPRINT-0001'] },
      sortBy: [{ key: 'sprint', order: 'asc' }],
    });
    const view = await load(stored, [A1, A2, A3], false);
    expect(view.filters.sprint).toEqual([]);
    expect(view.sortBy.value).toEqual([{ key: 'updated', order: 'desc' }]);
  });

  it('says the sort without throwing while sprints are off', async () => {
    const view = await load(JSON.stringify({ sortBy: [{ key: 'sprint', order: 'asc' }] }));
    await turnOff();
    expect(view.sortSaid.value).toBe('Sorted by Updated, descending');
  });
});

describe('useTicketsView epic filter', () => {
  const E1 = ticket('E-1', { type: 'epic' });
  const C1 = ticket('C-1', { type: 'task', parent: 'E-1' });
  const C2 = ticket('C-2', { type: 'task' });
  const board = [E1, C1, C2];

  it('restores a saved epic filter and keeps [] for what it cannot read', async () => {
    const list = await load(JSON.stringify({ filters: { epic: ['E-1'] } }), board);
    expect(list.filters.epic).toEqual(['E-1']);
    const text = await load(JSON.stringify({ filters: { epic: 'E-1', type: ['bug'] } }), board);
    expect(text.filters.epic).toEqual([]);
    expect(text.filters.type).toEqual(['bug']);
  });

  it('keeps [] for an epic list that holds a non-string and still reads the others', async () => {
    const view = await load(JSON.stringify({ filters: { epic: ['E-1', 2], type: ['bug'] } }), board);
    expect(view.filters.epic).toEqual([]);
    expect(view.filters.type).toEqual(['bug']);
  });

  it('narrows the rows to the tickets of a chosen epic', async () => {
    const view = await load(undefined, board);
    view.filters.epic = ['E-1'];
    expect(codes(view.rows.value)).toEqual(['C-1']);
  });

  it('narrows the rows to the tickets with no epic', async () => {
    const view = await load(undefined, board);
    const { useTicketView } = await import('@/composables/useTicketView.js');
    view.filters.epic = [useTicketView().NONE];
    expect(codes(view.rows.value)).toEqual(['C-2']);
  });

  it('clear empties the epic filter with the others', async () => {
    const view = await load(undefined, board);
    view.filters.epic = ['E-1'];
    view.filters.type = ['task'];
    view.clear();
    expect(view.filters.epic).toEqual([]);
    expect(view.filters.type).toEqual([]);
  });

  it('counts the epic filter as a menu filter', async () => {
    const view = await load(undefined, board);
    expect(view.anyMenuFilter.value).toBe(false);
    view.filters.epic = ['E-1'];
    expect(view.anyMenuFilter.value).toBe(true);
  });

  it('keeps the epic out of the menus the table lists', async () => {
    const view = await load(undefined, board);
    expect(view.menus.value.map((m) => m.key)).not.toContain('epic');
  });
});
