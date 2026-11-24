// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';

async function load() {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  const { useBoardView } = await import('@/composables/useBoardView.js');
  useMeta().meta.value = { dir: '/work/a', columns: [{ name: 'todo' }, { name: 'done' }] };
  await nextTick();
  return { ...useBoardView(), board: useBoard() };
}

const card = (code, extra = {}) => ({ code, title: code, column: 'todo', type: 'task', priority: 'Medium', ...extra });
const lane = (view, name) => view.viewColumns.value.find((c) => c.name === name).tickets.map((t) => t.code);

describe('the Planning order', () => {
  it('names the manual sort Planning order', async () => {
    localStorage.setItem('diskette.board.view', JSON.stringify({ sort: { field: 'manual' } }));
    const view = await load();
    const { useBoardSort } = await import('@/composables/useBoardSort.js');
    expect(useBoardSort().sortItems.value.find((s) => s.key === 'manual').label).toBe('Planning order');
    expect(view.sort.field).toBe('manual');
    localStorage.clear();
  });

  it('names the manual sort Board order while sprints are off', async () => {
    localStorage.setItem('diskette.board.view', JSON.stringify({ sort: { field: 'manual' } }));
    await load();
    const { useMeta } = await import('@/composables/useMeta.js');
    const { useBoardSort } = await import('@/composables/useBoardSort.js');
    const sort = useBoardSort();
    useMeta().meta.value.sprints = false;
    expect(sort.sortItems.value.find((s) => s.key === 'manual').label).toBe('Board order');
    expect(sort.sortLabel.value).toBe('Board order');
    useMeta().meta.value.sprints = true;
    expect(sort.sortLabel.value).toBe('Planning order');
    localStorage.clear();
  });

  it('lists a lane by rank, whatever order the server sent', async () => {
    const view = await load();
    view.sort.field = 'manual';
    view.board.tickets.value = [card('A', { rank: 2048 }), card('B', { rank: 1024 })];
    expect(lane(view, 'todo')).toEqual(['B', 'A']);
  });

  it('lists a ticket with no rank last in its lane', async () => {
    const view = await load();
    view.sort.field = 'manual';
    view.board.tickets.value = [card('A'), card('B', { rank: 1024 }), card('C', { rank: 2048 })];
    expect(lane(view, 'todo')).toEqual(['B', 'C', 'A']);
  });

  it('sorts again when a reload replaces the tickets', async () => {
    const view = await load();
    view.sort.field = 'manual';
    view.board.tickets.value = [card('A', { rank: 1 }), card('B', { rank: 2 })];
    expect(lane(view, 'todo')).toEqual(['A', 'B']);
    view.board.tickets.value = [card('A', { rank: 3 }), card('B', { rank: 2 })];
    expect(lane(view, 'todo')).toEqual(['B', 'A']);
  });
});
