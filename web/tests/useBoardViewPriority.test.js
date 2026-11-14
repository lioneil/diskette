// @vitest-environment happy-dom
import { nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';

async function load() {
  vi.resetModules();
  const { useBoard } = await import('@/composables/useBoard.js');
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoardView } = await import('@/composables/useBoardView.js');
  useMeta().meta.value = { dir: '/work/a', columns: [{ name: 'backlog' }] };
  await nextTick();
  return { ...useBoardView(), board: useBoard() };
}

const card = (code, extra = {}) => ({
  code,
  title: code,
  column: 'backlog',
  type: 'task',
  priority: 'Medium',
  ...extra,
});
const codes = (view) => view.viewColumns.value[0].tickets.map((t) => t.code);

describe('the priority ranks', () => {
  it('run from Critical to Trivial', async () => {
    const { PRIORITY_RANK } = await load();
    expect(PRIORITY_RANK).toEqual({ Critical: 0, High: 1, Medium: 2, Low: 3, Trivial: 4 });
  });
});

describe('the Code sort', () => {
  it('orders the numbers in a code by value', async () => {
    const view = await load();
    view.sort.field = 'code';
    view.board.tickets.value = [card('ABC-10'), card('ABC-9')];
    expect(codes(view)).toEqual(['ABC-9', 'ABC-10']);
  });
});

describe('the Unassigned filter', () => {
  it('keeps a ticket with no assignee', async () => {
    const view = await load();
    view.filters.assignee = [view.NONE];
    view.board.tickets.value = [card('A', { assignee: 'ann' }), card('B')];
    expect(codes(view)).toEqual(['B']);
  });
});
