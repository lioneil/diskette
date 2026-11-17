// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const columns = [
  { name: 'backlog', resolved: false },
  { name: 'todo', resolved: false },
  { name: 'in-progress', resolved: false },
  { name: 'review', resolved: false },
  { name: 'done', resolved: true },
];

const ticket = (code, column, extra = {}) => ({ code, column, type: 'feature', ...extra });
const TODAY = '2026-11-03T09:00:00';
const TICKETS = [
  ticket('ABC-0001', 'in-progress', { priority: 'Low' }),
  ticket('ABC-0002', 'in-progress', { type: 'epic', labels: ['payments'] }),
  ticket('ABC-0003', 'in-progress', { priority: 'High' }),
  ticket('ABC-0004', 'backlog', { type: 'epic' }),
  ticket('ABC-0005', 'backlog'),
  ticket('ABC-0007', 'review', { type: 'epic' }),
  ticket('ABC-0009', 'done', { resolved: TODAY }),
  ticket('ABC-0010', 'done', { type: 'epic', resolved: TODAY }),
];

// A fresh copy of the modules each time, since the view's state is created when they load.
async function load() {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  const { useBoardView } = await import('@/composables/useBoardView.js');
  const { useBoardFilters } = await import('@/composables/useBoardFilters.js');
  const { useBoardEpics } = await import('@/composables/useBoardEpics.js');
  useMeta().meta.value = { dir: '/work/a', columns };
  useBoard().tickets.value = TICKETS;
  await nextTick();
  return { view: useBoardView(), filters: useBoardFilters(), epics: useBoardEpics() };
}

const lane = (view, name) => view.viewColumns.value.find((c) => c.name === name);
const codes = (c) => c.tickets.map((t) => t.code);
const menu = (filters, key) => filters.menus.value.find((m) => m.key === key).options.map((o) => o.value);

describe('epics in the board', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-03T12:00:00'));
  });
  afterEach(() => vi.useRealTimers());

  it('leaves epics out of every lane while off', async () => {
    const { view } = await load();
    expect(codes(lane(view, 'in-progress'))).toEqual(['ABC-0001', 'ABC-0003']);
    expect(codes(lane(view, 'backlog'))).toEqual(['ABC-0005']);
  });

  it('counts a lane without its epics', async () => {
    const { view } = await load();
    expect(lane(view, 'in-progress').total).toBe(2);
  });

  it('shows a lane of only epics as empty', async () => {
    const { view } = await load();
    expect(lane(view, 'review').tickets).toEqual([]);
    expect(lane(view, 'review').total).toBe(0);
  });

  it('leaves a resolved epic out of the Done window', async () => {
    const { view } = await load();
    const done = lane(view, 'done');
    expect(codes(done)).toEqual(['ABC-0009']);
    expect(done.total).toBe(1);
    expect(done.hidden).toBe(0);
  });

  it('puts epics back when the setting turns on, and out again when it turns off', async () => {
    const { view, epics } = await load();
    view.sort.field = 'priority';
    epics.isShowingEpics.value = true;
    expect(lane(view, 'in-progress').tickets).toHaveLength(3);
    expect(codes(lane(view, 'review'))).toEqual(['ABC-0007']);
    epics.isShowingEpics.value = false;
    expect(lane(view, 'in-progress').tickets).toHaveLength(2);
    expect(lane(view, 'review').tickets).toHaveLength(0);
    epics.isShowingEpics.value = true;
    expect(lane(view, 'in-progress').tickets).toHaveLength(3);
  });

  it('offers no epic type while off', async () => {
    const { filters } = await load();
    expect(menu(filters, 'type')).not.toContain('epic');
    expect(menu(filters, 'label')).not.toContain('payments');
  });

  it('offers epic while on', async () => {
    const { filters, epics } = await load();
    epics.isShowingEpics.value = true;
    expect(menu(filters, 'type')).toContain('epic');
  });

  it('keeps a chosen epic type listed while off', async () => {
    const { view, filters } = await load();
    view.filters.type = ['epic'];
    expect(menu(filters, 'type')).toContain('epic');
    for (const c of view.viewColumns.value) expect(c.tickets).toEqual([]);
  });

  it('counts the toolbar without epics', async () => {
    const { view, filters } = await load();
    expect(filters.count.value).toBe('4 tickets');
    view.text.value = 'ABC-0001';
    expect(filters.count.value).toBe('1 of 4 tickets');
  });
});
