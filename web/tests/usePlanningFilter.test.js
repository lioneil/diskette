// @vitest-environment happy-dom
import { createApp, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const columns = [{ name: 'todo' }, { name: 'done', resolved: true }];
const ticket = (code, title, extra = {}) => ({
  code,
  title,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  ...extra,
});
const active = { code: 'SPRINT-0003', state: 'active' };
const closedSprint = { code: 'SPRINT-0001', state: 'closed' };
const sprint = { code: 'SPRINT-0003' };
const backlog = { code: 'backlog' };

// Mounts a page that runs the filter announcement, as the Planning page does.
async function mountAnnouncement() {
  const { usePlanningFilterAnnouncement } = await import('@/composables/usePlanningFilterAnnouncement.js');
  const app = createApp({ setup: () => void usePlanningFilterAnnouncement(), render: () => null });
  app.mount(document.createElement('div'));
  apps.push(app);
  return app;
}

// A fresh copy of the modules each time, since the filter text is created when they load.
async function load() {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/w', columns };
  useSprints().sprints.value = [active, closedSprint];
  useSprints().isLoaded.value = true;
  useBoard().tickets.value = [
    ticket('PLN-0002', 'Pay with a saved card', { sprint: 'SPRINT-0003', rank: 1024 }),
    ticket('PLN-0007', 'Cart icon badge', { sprint: 'SPRINT-0003', rank: 2048 }),
    ticket('PLN-0005', 'Coupon field', { sprint: 'SPRINT-0003', rank: 3072 }),
    ticket('PLN-0006', 'Empty cart message', { sprint: 'SPRINT-0003', rank: 4096 }),
    ticket('PLN-0003', 'Fix the total rounding', { sprint: 'SPRINT-0003', rank: 5120 }),
    ticket('PLN-0008', 'Wishlist page'),
    ticket('PLN-0010', 'Order history'),
    ticket('PLN-0011', 'Old cart work', { sprint: 'SPRINT-0001', column: 'done' }),
  ];
  await nextTick();
  const { usePlanningFilter } = await import('@/composables/usePlanningFilter.js');
  const { useAnnounce } = await import('@/composables/useAnnounce.js');
  const { usePlanningCollapse } = await import('@/composables/usePlanningCollapse.js');
  const app = await mountAnnouncement();
  return { filter: usePlanningFilter(), announce: useAnnounce(), collapse: usePlanningCollapse(), app };
}

const codes = (rows) => rows.map((t) => t.code);

const apps = [];

afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
  vi.useRealTimers();
});

describe('the Planning filter', () => {
  it('is not filtering for an empty or blank text, and is for any other', async () => {
    const { filter } = await load();
    filter.text.value = '';
    expect(filter.isFiltering.value).toBe(false);
    filter.text.value = '   ';
    expect(filter.isFiltering.value).toBe(false);
    filter.text.value = 'cart';
    expect(filter.isFiltering.value).toBe(true);
  });

  it('narrows a group to the rows that match the trimmed text in any case, and counts them', async () => {
    const { filter } = await load();
    filter.text.value = '  CART ';
    expect(codes(filter.shownRowsFor(sprint))).toEqual(['PLN-0007', 'PLN-0006']);
    expect(filter.shownRowsFor(backlog)).toEqual([]);
    expect(filter.matchText(sprint)).toBe('2 of 5 match');
    expect(filter.matchText(backlog)).toBe('0 of 2 match');
  });

  it('has no words for a group with no tickets', async () => {
    const { filter } = await load();
    filter.text.value = 'cart';
    expect(filter.matchText({ code: 'SPRINT-0009' })).toBe('');
  });

  it('shows the whole group and keeps every index when the text is empty', async () => {
    const { filter } = await load();
    expect(codes(filter.shownRowsFor(sprint))).toHaveLength(5);
    expect(filter.placeAmongShown('PLN-0006', sprint, 2)).toBe(2);
  });

  it('places a ticket among the shown rows by the whole group', async () => {
    const { filter } = await load();
    filter.text.value = 'cart';
    expect(filter.placeAmongShown('PLN-0006', sprint, 0)).toBe(1);
    expect(filter.placeAmongShown('PLN-0007', sprint, 1)).toBe(3);
    expect(filter.placeAmongShown('PLN-0008', sprint, 2)).toBe(4);
    expect(filter.placeAmongShown('PLN-0008', sprint, 0)).toBe(1);
  });

  it('places nothing in a group that shows no other row', async () => {
    const { filter } = await load();
    filter.text.value = 'cart';
    expect(filter.placeAmongShown('PLN-0002', backlog, 0)).toBeNull();
  });
});

describe('the rows of a group under the menus and the sort', () => {
  const inSprint = (code, rank, extra = {}) => ticket(code, `Row ${code}`, { sprint: 'SPRINT-0003', rank, ...extra });

  async function withRows(rows) {
    const loaded = await load();
    const { useBoard } = await import('@/composables/useBoard.js');
    useBoard().tickets.value = rows;
    await nextTick();
    return loaded;
  }

  const split = [
    inSprint('o1', 1024),
    inSprint('d1', 1536, { column: 'done' }),
    inSprint('o2', 2048),
    inSprint('d2', 3072, { column: 'done' }),
  ];

  async function loadFourByParent() {
    const loaded = await load();
    const { useBoard } = await import('@/composables/useBoard.js');
    useBoard().tickets.value = [
      ticket('t1', 'One', { sprint: 'SPRINT-0003', rank: 1024, parent: 'E-1' }),
      ticket('t2', 'Two', { sprint: 'SPRINT-0003', rank: 2048, parent: 'E-2' }),
      ticket('t3', 'Three', { sprint: 'SPRINT-0003', rank: 3072, parent: 'E-3' }),
      ticket('t4', 'Four', { sprint: 'SPRINT-0003', rank: 4096 }),
    ];
    await nextTick();
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    return { ...loaded, view: usePlanningView() };
  }

  it('narrows every group to the tickets of the chosen epics', async () => {
    const { filter, view } = await loadFourByParent();
    view.filters.epic = ['E-1', 'E-2'];
    expect(codes(filter.shownRowsFor(sprint))).toEqual(['t1', 't2']);
  });

  it('counts the matches by epic', async () => {
    const { filter, view } = await loadFourByParent();
    view.filters.epic = ['E-1', 'E-2'];
    expect(filter.matchText(sprint)).toBe('2 of 4 match');
  });

  it('announces the match count when the Epic filter changes', async () => {
    vi.useFakeTimers();
    const { announce, view } = await loadFourByParent();
    view.filters.epic = ['E-1'];
    await nextTick();
    await vi.advanceTimersByTimeAsync(500);
    expect(announce.message.value).toBe('1 ticket matches');
  });

  it('narrows every group by the menus and the text together', async () => {
    const { filter } = await load();
    const { useBoard } = await import('@/composables/useBoard.js');
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    useBoard().tickets.value = [
      ticket('PLN-0002', 'Pay with a saved card', { sprint: 'SPRINT-0003', rank: 1024, type: 'bug' }),
      ticket('PLN-0007', 'Cart icon badge', { sprint: 'SPRINT-0003', rank: 2048 }),
      ticket('PLN-0005', 'Coupon field', { sprint: 'SPRINT-0003', rank: 3072, type: 'bug' }),
      ticket('PLN-0006', 'Empty cart message', { sprint: 'SPRINT-0003', rank: 4096 }),
      ticket('PLN-0003', 'Fix the total rounding', { sprint: 'SPRINT-0003', rank: 5120 }),
    ];
    await nextTick();
    usePlanningView().filters.type = ['bug'];
    expect(codes(filter.shownRowsFor(sprint))).toEqual(['PLN-0002', 'PLN-0005']);
    filter.text.value = 'coupon';
    expect(codes(filter.shownRowsFor(sprint))).toEqual(['PLN-0005']);
    expect(filter.matchText(sprint)).toBe('1 of 5 match');
  });

  it('lists done tickets after the open ones', async () => {
    const { filter } = await withRows([
      inSprint('PLN-0001', 1024),
      inSprint('PLN-0012', 1536, { column: 'done' }),
      inSprint('PLN-0002', 2048),
    ]);
    expect(codes(filter.viewRowsFor(sprint))).toEqual(['PLN-0001', 'PLN-0002', 'PLN-0012']);
    expect(codes(filter.viewRowsFor(sprint)).at(-1)).toBe('PLN-0012');
  });

  it('keeps the rank order in rowsFor while the view lists done tickets last', async () => {
    await withRows([inSprint('o1', 1024), inSprint('d1', 1536, { column: 'done' }), inSprint('o2', 2048)]);
    const { usePlanningGroups } = await import('@/composables/usePlanningGroups.js');
    expect(codes(usePlanningGroups().rowsFor(sprint))).toEqual(['o1', 'd1', 'o2']);
  });

  it("places a drop between the neighbours shown, within the ticket's part", async () => {
    const { filter } = await withRows([...split, ticket('d3', 'Row d3', { column: 'done' }), ticket('o3', 'Row o3')]);
    expect(codes(filter.viewRowsFor(sprint))).toEqual(['o1', 'o2', 'd1', 'd2']);
    expect(filter.placeAmongShown('o1', sprint, 1)).toBe(2);
    expect(filter.placeAmongShown('d3', sprint, 2)).toBe(1);
    expect(filter.placeAmongShown('o3', sprint, 3)).toBe(3);
    expect(filter.placeAmongShown('d3', sprint, 0)).toBe(1);
  });

  it('maps with a filter and parts together', async () => {
    const { filter } = await withRows([
      inSprint('o1', 1024, { labels: ['x'] }),
      inSprint('d1', 1536, { column: 'done' }),
      inSprint('o2', 2048),
      inSprint('o3', 2560, { labels: ['x'] }),
      inSprint('d2', 3072, { column: 'done', labels: ['x'] }),
    ]);
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    usePlanningView().filters.label = ['x'];
    expect(codes(filter.shownRowsFor(sprint))).toEqual(['o1', 'o3', 'd2']);
    expect(filter.placeAmongShown('o1', sprint, 1)).toBe(3);
  });

  it("returns null when the ticket's part has no other row", async () => {
    const { filter } = await withRows([inSprint('o1', 1024), inSprint('d1', 1536, { column: 'done' })]);
    expect(filter.placeAmongShown('o1', sprint, 0)).toBeNull();
  });

  it('clears the text and the menus', async () => {
    const { filter } = await load();
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    const view = usePlanningView();
    filter.text.value = 'cart';
    view.filters.type = ['bug'];
    expect(filter.isFiltering.value).toBe(true);
    filter.clearAll();
    expect(filter.text.value).toBe('');
    expect(view.filters.type).toEqual([]);
    expect(filter.isFiltering.value).toBe(false);
  });

  it('counts the shown rows of groups', async () => {
    const { filter } = await load();
    filter.text.value = 'cart';
    const total = filter.shownRowsFor(sprint).length + filter.shownRowsFor(backlog).length;
    expect(total).toBeGreaterThan(0);
    expect(filter.countShown([sprint, backlog])).toBe(total);
  });
});

describe('the index where the done rows start', () => {
  const rows = (...codes) => codes.map((c) => ticket(c, c, { column: c.startsWith('d') ? 'done' : 'todo' }));

  it('is the first resolved row while Done last is on', async () => {
    const { filter } = await load();
    expect(filter.doneFrom(rows('o1', 'o2', 'd1', 'd2'))).toBe(2);
  });

  it('is -1 when no row is resolved', async () => {
    const { filter } = await load();
    expect(filter.doneFrom(rows('o1', 'o2'))).toBe(-1);
  });

  it('is -1 with Done last off, even over a mixed list', async () => {
    const { filter } = await load();
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    usePlanningView().sort.doneLast = false;
    expect(filter.doneFrom(rows('o1', 'o2', 'd1'))).toBe(-1);
  });
});

describe('the announcement of the matches', () => {
  async function typed(value, setup) {
    vi.useFakeTimers();
    const loaded = await load();
    setup?.(loaded);
    loaded.filter.text.value = value;
    await nextTick();
    return loaded;
  }

  it('waits 500ms and then says how many tickets match', async () => {
    const { announce } = await typed('cart');
    await vi.advanceTimersByTimeAsync(499);
    expect(announce.message.value).toBe('');
    await vi.advanceTimersByTimeAsync(1);
    expect(announce.message.value).toBe('2 tickets match');
  });

  it('says 1 ticket matches for one and No tickets match for none', async () => {
    const one = await typed('wishlist');
    await vi.advanceTimersByTimeAsync(500);
    expect(one.announce.message.value).toBe('1 ticket matches');
    const none = await typed('zzz');
    await vi.advanceTimersByTimeAsync(500);
    expect(none.announce.message.value).toBe('No tickets match');
  });

  it('restarts the wait when typing goes on, so only the last text is said', async () => {
    const { filter, announce } = await typed('cart');
    await vi.advanceTimersByTimeAsync(300);
    filter.text.value = 'wishlist';
    await nextTick();
    await vi.advanceTimersByTimeAsync(300);
    expect(announce.message.value).toBe('');
    await vi.advanceTimersByTimeAsync(200);
    expect(announce.message.value).toBe('1 ticket matches');
  });

  it('says nothing when the text is cleared', async () => {
    const { filter, announce } = await typed('cart');
    filter.text.value = '';
    await nextTick();
    await vi.advanceTimersByTimeAsync(1000);
    expect(announce.message.value).toBe('');
  });

  it('counts the matches of a collapsed group, and of a closed sprint only while the closed sprints are open', async () => {
    const { announce } = await typed('cart', ({ collapse }) => collapse.toggle(active));
    await vi.advanceTimersByTimeAsync(500);
    expect(announce.message.value).toBe('2 tickets match');
    const open = await typed('cart', ({ collapse }) => collapse.toggleClosed());
    await vi.advanceTimersByTimeAsync(500);
    expect(open.announce.message.value).toBe('3 tickets match');
  });
});

describe('the announcement of the menus and the sort', () => {
  async function loadedWithHighs() {
    vi.useFakeTimers();
    const loaded = await load();
    const { useBoard } = await import('@/composables/useBoard.js');
    const { usePlanningView } = await import('@/composables/usePlanningView.js');
    const { tickets } = useBoard();
    tickets.value = tickets.value.map((t) =>
      ['PLN-0002', 'PLN-0008'].includes(t.code) ? { ...t, priority: 'High' } : t,
    );
    await nextTick();
    return { ...loaded, view: usePlanningView() };
  }

  it('announces the count when a menu changes', async () => {
    const { announce, view } = await loadedWithHighs();
    view.filters.priority = ['High'];
    await nextTick();
    await vi.advanceTimersByTimeAsync(500);
    expect(announce.message.value).toBe('2 tickets match');
    view.clear();
    await nextTick();
    await vi.advanceTimersByTimeAsync(500);
    expect(announce.message.value).toBe('7 tickets match');
  });

  it('announces the count once, for the final menus, when two menus change together', async () => {
    const { announce, view } = await loadedWithHighs();
    view.filters.priority = ['High'];
    view.filters.type = ['task'];
    view.filters.priority = ['Medium'];
    await nextTick();
    await vi.advanceTimersByTimeAsync(500);
    expect(announce.message.value).toBe('5 tickets match');
  });

  it('announces the sort', async () => {
    const { announce, view } = await loadedWithHighs();
    view.pickSort('priority');
    await nextTick();
    await vi.advanceTimersByTimeAsync(500);
    expect(announce.message.value).toBe('Sorted by Priority, ascending, Done last');
  });

  it('keeps announcing counts after a sort change with a filter set', async () => {
    const { announce, filter, view } = await loadedWithHighs();
    filter.text.value = 'cart';
    await nextTick();
    view.pickSort('priority');
    await nextTick();
    await vi.advanceTimersByTimeAsync(500);
    expect(announce.message.value).toBe('Sorted by Priority, ascending, Done last');
    view.filters.priority = ['Medium'];
    await nextTick();
    await vi.advanceTimersByTimeAsync(500);
    expect(announce.message.value).toBe('2 tickets match');
  });
});

describe('the announcement across pages', () => {
  it('announces on a page mounted after another was left', async () => {
    vi.useFakeTimers();
    const { filter, announce, app } = await load();
    app.unmount();
    await mountAnnouncement();
    filter.text.value = 'cart';
    await nextTick();
    await vi.advanceTimersByTimeAsync(500);
    expect(announce.message.value).toBe('2 tickets match');
  });

  it('announces nothing when the page is left within 500ms', async () => {
    vi.useFakeTimers();
    const { filter, announce, app } = await load();
    filter.text.value = 'cart';
    await nextTick();
    await vi.advanceTimersByTimeAsync(300);
    app.unmount();
    await vi.advanceTimersByTimeAsync(1000);
    expect(announce.message.value).toBe('');
  });
});

describe('the Escape key in the filter field', () => {
  const press = (field) => {
    const e = { key: 'Escape', defaultPrevented: false, target: field };
    return e;
  };

  it('leaves the field when it is already empty', async () => {
    const { filter } = await load();
    const field = { blur: vi.fn() };
    filter.onFieldKeydown(press(field));
    expect(field.blur).toHaveBeenCalled();
  });

  it('stays in a field that holds text, or when the key was handled', async () => {
    const { filter } = await load();
    const field = { blur: vi.fn() };
    filter.text.value = 'cart';
    filter.onFieldKeydown(press(field));
    filter.text.value = '';
    filter.onFieldKeydown({ ...press(field), defaultPrevented: true });
    filter.onFieldKeydown({ ...press(field), key: 'a' });
    expect(field.blur).not.toHaveBeenCalled();
  });
});
