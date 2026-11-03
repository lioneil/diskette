// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const columns = [
  { name: 'todo', resolved: false },
  { name: 'done', resolved: true },
  { name: 'archived', resolved: true, hidden: true },
];

const ticket = (code, column, extra = {}) => ({ code, column, ...extra });
const D1 = ticket('D1', 'done', { resolved: '2026-11-02T09:00:00' });
const D2 = ticket('D2', 'done', { resolved: '2026-10-20T09:00:00', priority: 'Medium' });
const D3 = ticket('D3', 'done');
const T1 = ticket('T1', 'todo', { priority: 'High' });
const A1 = ticket('A1', 'archived', { resolved: '2026-11-02T09:00:00' });

// A fresh copy of the modules each time, since the view's state is created when they load.
async function load(extra = []) {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoardView } = await import('@/composables/useBoardView.js');
  const { useBoardFilters } = await import('@/composables/useBoardFilters.js');
  const { useDoneWindow } = await import('@/composables/useDoneWindow.js');
  useMeta().meta.value = { dir: '/work/a', columns };
  useBoard().tickets.value = [T1, D1, D2, D3, A1, ...extra];
  useSprints().sprints.value = [{ state: 'active', start: '2026-11-01' }];
  await nextTick();
  return { view: useBoardView(), filters: useBoardFilters(), done: useDoneWindow() };
}

const lane = (view, name) => view.viewColumns.value.find((c) => c.name === name);
const codes = (c) => c.tickets.map((t) => t.code);

describe('the window in resolved lanes', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-03T12:00:00'));
  });
  afterEach(() => vi.useRealTimers());

  it('shows only recent tickets in a resolved lane and counts the rest', async () => {
    const { view } = await load();
    const done = lane(view, 'done');
    expect(codes(done)).toEqual(['D1']);
    expect(done.total).toBe(3);
    expect(done.hidden).toBe(2);
  });

  it('shows every ticket of an unresolved lane', async () => {
    const { view } = await load();
    const todo = lane(view, 'todo');
    expect(codes(todo)).toEqual(['T1']);
    expect(todo.hidden).toBe(0);
  });

  it('leaves out a hidden column', async () => {
    const { view } = await load();
    expect(lane(view, 'archived')).toBeUndefined();
  });

  it('shows every match while searching', async () => {
    const { view } = await load();
    view.text.value = 'D2';
    expect(codes(lane(view, 'done'))).toEqual(['D2']);
    expect(lane(view, 'done').hidden).toBe(0);
    expect(view.filtering.value).toBe(true);
  });

  it('shows every match while a filter is set', async () => {
    const { view } = await load();
    view.filters.priority = ['Medium'];
    expect(codes(lane(view, 'done'))).toEqual(['D2']);
    expect(lane(view, 'done').hidden).toBe(0);
    expect(view.filtering.value).toBe(true);
  });

  it('shows every done ticket with isShowingAll and keeps the hidden count', async () => {
    const { view, done } = await load();
    done.isShowingAll.value = true;
    expect(codes(lane(view, 'done'))).toEqual(['D1', 'D2', 'D3']);
    expect(lane(view, 'done').hidden).toBe(2);
  });

  it('uses the last 14 days with the days setting', async () => {
    const { view, done } = await load([ticket('D4', 'done', { resolved: '2026-10-21T09:00:00' })]);
    done.setting.value = 'days';
    expect(codes(lane(view, 'done'))).toEqual(['D1', 'D4']);
    expect(lane(view, 'done').hidden).toBe(2);
  });

  it('gives the filters composable the same filtering as the view', async () => {
    const { view, filters } = await load();
    expect(filters.filtering.value).toBe(view.filtering.value);
    view.text.value = 'D2';
    expect(filters.filtering.value).toBe(view.filtering.value);
    view.text.value = '';
    view.filters.priority = ['Medium'];
    expect(filters.filtering.value).toBe(view.filtering.value);
    expect(filters.filtering.value).toBe(true);
  });
});
