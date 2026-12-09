// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';

const columns = [{ name: 'backlog' }, { name: 'todo' }, { name: 'done', resolved: true }];
const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'backlog',
  type: 'task',
  priority: 'Medium',
  ...extra,
});
const planned = { code: 'SPRINT-0003', state: 'planned' };
const closed = { code: 'SPRINT-0001', state: 'closed' };

// A fresh copy of the modules each time, since the remembered rows and the choices are created when they load.
async function load() {
  vi.resetModules();
  localStorage.clear();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useSprints } = await import('@/composables/useSprints.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  useMeta().meta.value = { dir: '/w', columns };
  useSprints().sprints.value = [{ code: 'SPRINT-0002', state: 'active' }, planned, closed];
  useSprints().isLoaded.value = true;
  useBoard().tickets.value = [
    ticket('DEV-0009', { sprint: 'SPRINT-0002' }),
    ticket('DEV-0010', { sprint: 'SPRINT-0002' }),
    ticket('DEV-0011', { sprint: 'SPRINT-0003' }),
    ticket('DEV-0012', { sprint: 'SPRINT-0001', column: 'done' }),
    ticket('DEV-0013'),
    ticket('DEV-0014'),
  ];
  await nextTick();
  const { usePlanningCollapse } = await import('@/composables/usePlanningCollapse.js');
  const { usePlanningRows } = await import('@/composables/usePlanningRows.js');
  return { rows: usePlanningRows(), collapse: usePlanningCollapse() };
}

describe('the Planning rows', () => {
  it('make the first row the one Tab stop until a row is focused', async () => {
    const { rows } = await load();
    expect(['DEV-0009', 'DEV-0010', 'DEV-0011', 'DEV-0013', 'DEV-0014'].map((c) => rows.isTabbable('main', c))).toEqual(
      [true, false, false, false, false],
    );
  });

  it('move the Tab stop to the row last focused, and back to the first when its group collapses', async () => {
    const { rows, collapse } = await load();
    rows.remember('main', 'DEV-0011');
    expect(rows.isTabbable('main', 'DEV-0011')).toBe(true);
    expect(rows.isTabbable('main', 'DEV-0009')).toBe(false);
    collapse.toggle(planned);
    expect(rows.isTabbable('main', 'DEV-0009')).toBe(true);
  });

  it('step between rows across the groups, skipping a collapsed group', async () => {
    const { rows, collapse } = await load();
    expect(rows.stepFrom('main', 'DEV-0010', 'ArrowDown')).toBe('DEV-0011');
    expect(rows.stepFrom('main', 'DEV-0011', 'ArrowUp')).toBe('DEV-0010');
    collapse.toggle(planned);
    expect(rows.stepFrom('main', 'DEV-0010', 'ArrowDown')).toBe('DEV-0013');
  });

  it('stop at the ends, and jump with Home and End', async () => {
    const { rows } = await load();
    expect(rows.stepFrom('main', 'DEV-0009', 'ArrowUp')).toBe('DEV-0009');
    expect(rows.stepFrom('main', 'DEV-0014', 'ArrowDown')).toBe('DEV-0014');
    expect(rows.stepFrom('main', 'DEV-0011', 'Home')).toBe('DEV-0009');
    expect(rows.stepFrom('main', 'DEV-0011', 'End')).toBe('DEV-0014');
    expect(rows.stepFrom('main', 'DEV-0011', 'PageDown')).toBeUndefined();
  });

  it('keep the closed sprints rows as their own list, empty until the toggle and the sprint are open', async () => {
    const { rows, collapse } = await load();
    expect(rows.isTabbable('closed', 'DEV-0012')).toBe(false);
    collapse.toggleClosed();
    expect(rows.isTabbable('closed', 'DEV-0012')).toBe(false);
    collapse.toggle(closed);
    expect(rows.isTabbable('closed', 'DEV-0012')).toBe(true);
  });

  it('step through a group in rank order', async () => {
    const { rows } = await load();
    const { useBoard } = await import('@/composables/useBoard.js');
    useBoard().tickets.value = [
      ticket('DEV-0010', { sprint: 'SPRINT-0002', column: 'done', rank: 3072 }),
      ticket('DEV-0009', { sprint: 'SPRINT-0002', column: 'todo', rank: 1024 }),
      ticket('DEV-0008', { sprint: 'SPRINT-0002', column: 'todo', rank: 2048 }),
    ];
    await nextTick();
    expect(rows.stepFrom('main', 'DEV-0009', 'ArrowDown')).toBe('DEV-0008');
    expect(rows.stepFrom('main', 'DEV-0008', 'ArrowDown')).toBe('DEV-0010');
    expect(rows.stepFrom('main', 'DEV-0010', 'ArrowUp')).toBe('DEV-0008');
  });

  it('lists the shown codes of each list in page order', async () => {
    const { rows, collapse } = await load();
    expect(rows.shownCodes('main')).toEqual(['DEV-0009', 'DEV-0010', 'DEV-0011', 'DEV-0013', 'DEV-0014']);
    expect(rows.shownCodes('closed')).toEqual([]);
    collapse.toggle(planned);
    expect(rows.shownCodes('main')).toEqual(['DEV-0009', 'DEV-0010', 'DEV-0013', 'DEV-0014']);
    collapse.toggleClosed();
    collapse.toggle(closed);
    expect(rows.shownCodes('closed')).toEqual(['DEV-0012']);
  });

  it('leaves the rows a filter hides out of the shown codes', async () => {
    const { rows } = await load();
    const { useBoard } = await import('@/composables/useBoard.js');
    const { usePlanningFilter } = await import('@/composables/usePlanningFilter.js');
    for (const t of useBoard().tickets.value) t.title = t.code === 'DEV-0013' ? 'Cart' : 'Other';
    usePlanningFilter().text.value = 'cart';
    await nextTick();
    expect(rows.shownCodes('main')).toEqual(['DEV-0013']);
  });

  it('steps over the rows the filter hides', async () => {
    const { rows } = await load();
    const { useBoard } = await import('@/composables/useBoard.js');
    const { usePlanningFilter } = await import('@/composables/usePlanningFilter.js');
    for (const t of useBoard().tickets.value) t.title = ['DEV-0010', 'DEV-0013'].includes(t.code) ? 'Cart' : 'Other';
    usePlanningFilter().text.value = 'cart';
    await nextTick();
    expect(rows.stepFrom('main', 'DEV-0010', 'ArrowDown')).toBe('DEV-0013');
    expect(rows.stepFrom('main', 'DEV-0013', 'ArrowUp')).toBe('DEV-0010');
    expect(rows.stepFrom('main', 'DEV-0013', 'Home')).toBe('DEV-0010');
    expect(rows.isTabbable('main', 'DEV-0010')).toBe(true);
    expect(rows.isTabbable('main', 'DEV-0009')).toBe(false);
  });
});
