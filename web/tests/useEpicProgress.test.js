// @vitest-environment happy-dom
import { computed } from 'vue';
import { describe, expect, it, vi } from 'vitest';

async function load(tickets = [], started = true) {
  vi.resetModules();
  const { useMeta } = await import('@/composables/useMeta.js');
  const { useBoard } = await import('@/composables/useBoard.js');
  const { useEpicProgress } = await import('@/composables/useEpicProgress.js');
  useMeta().meta.value = {
    dir: '/work/a',
    columns: [
      { name: 'backlog' },
      { name: 'todo' },
      { name: 'in-progress', started },
      { name: 'review', started },
      { name: 'done', resolved: true },
      { name: 'archived', resolved: true, hidden: true },
    ],
  };
  const board = useBoard();
  board.tickets.value = tickets;
  return { ...useEpicProgress(), board };
}

const ticket = (code, extra = {}) => ({
  code,
  title: code,
  column: 'todo',
  type: 'task',
  priority: 'Medium',
  ...extra,
});

describe('the progress of an epic', () => {
  it('counts the tickets whose parent is the epic and no others', async () => {
    const { progressOf } = await load([
      ticket('T-1', { parent: 'E-1' }),
      ticket('T-2', { parent: 'E-1' }),
      ticket('T-3', { parent: 'E-2' }),
      ticket('T-4'),
    ]);
    expect(progressOf('E-1').total).toBe(2);
    expect(progressOf('E-2').total).toBe(1);
  });

  it('does not match a parent by prefix', async () => {
    const { progressOf } = await load([ticket('T-1', { parent: 'E-1' }), ticket('T-2', { parent: 'E-10' })]);
    expect(progressOf('E-1').total).toBe(1);
    expect(progressOf('E-10').total).toBe(1);
  });

  it('counts a ticket done when its column is resolved, with its points', async () => {
    const { progressOf } = await load([
      ticket('T-1', { parent: 'E-1', column: 'done', points: 5 }),
      ticket('T-2', { parent: 'E-1', points: 3 }),
      ticket('T-3', { parent: 'E-1' }),
    ]);
    expect(progressOf('E-1')).toMatchObject({ done: 1, total: 3, donePoints: 5, totalPoints: 8 });
  });

  it('leaves a ticket in a hidden column out', async () => {
    const { progressOf } = await load([
      ticket('T-1', { parent: 'E-1', points: 2 }),
      ticket('T-2', { parent: 'E-1', column: 'archived', points: 13 }),
    ]);
    const progress = progressOf('E-1');
    expect(progress).toMatchObject({ done: 0, total: 1, donePoints: 0, totalPoints: 2 });
    expect(progress.tickets.map((t) => t.code)).toEqual(['T-1']);
  });

  it('reads zero for an epic with no ticket', async () => {
    const { progressOf } = await load([ticket('T-1', { parent: 'E-1' })]);
    expect(progressOf('E-9')).toEqual({ tickets: [], done: 0, total: 0, donePoints: 0, totalPoints: 0, percent: 0 });
  });

  it('rounds the percent', async () => {
    const { progressOf } = await load([
      ticket('A-1', { parent: 'E-1', column: 'done' }),
      ticket('A-2', { parent: 'E-1' }),
      ticket('A-3', { parent: 'E-1' }),
      ticket('B-1', { parent: 'E-2', column: 'done' }),
      ticket('B-2', { parent: 'E-2', column: 'done' }),
      ticket('B-3', { parent: 'E-2' }),
      ticket('C-1', { parent: 'E-3', column: 'done' }),
    ]);
    expect(progressOf('E-1').percent).toBe(33);
    expect(progressOf('E-2').percent).toBe(67);
    expect(progressOf('E-3').percent).toBe(100);
  });

  it('lists the tickets in planning order', async () => {
    const { progressOf } = await load([
      ticket('T-1', { parent: 'E-1', rank: 2048 }),
      ticket('T-2', { parent: 'E-1', rank: 1024 }),
    ]);
    expect(progressOf('E-1').tickets.map((t) => t.code)).toEqual(['T-2', 'T-1']);
  });

  it('follows the tickets', async () => {
    const { progressOf, board } = await load([ticket('T-1', { parent: 'E-1' })]);
    const total = computed(() => progressOf('E-1').total);
    expect(total.value).toBe(1);
    board.tickets.value = [ticket('T-1', { parent: 'E-1' }), ticket('T-2', { parent: 'E-1' })];
    expect(total.value).toBe(2);
  });
});

describe('the column an epic follows', () => {
  const epic = (column = 'backlog') => ticket('E', { type: 'epic', column });
  const under = (...columns) => [epic(), ...columns.map((column, i) => ticket(`T-${i}`, { parent: 'E', column }))];

  it('is null when no ticket names the epic', async () => {
    const { columnOf } = await load([ticket('T-1')]);
    expect(columnOf('E')).toBeNull();
  });

  it.each([
    [['backlog', 'todo'], 'backlog'],
    [['todo', 'review'], 'in-progress'],
    [['backlog', 'done'], 'in-progress'],
    [['done', 'done'], 'done'],
    [['done', 'archived'], 'done'],
  ])('is derived from tickets in %j', async (cols, expected) => {
    const { columnOf } = await load(under(...cols));
    expect(columnOf('E')).toBe(expected);
  });

  it('is null for a ticket that is not an epic, though a ticket names it as its parent', async () => {
    const { columnOf } = await load([ticket('E', { type: 'feature' }), ticket('T-1', { parent: 'E' })]);
    expect(columnOf('E')).toBeNull();
  });

  it('is null for an epic in a hidden column', async () => {
    const { columnOf } = await load([epic('archived'), ticket('T-1', { parent: 'E' })]);
    expect(columnOf('E')).toBeNull();
  });

  it('is the epic column of an epic in a visible column', async () => {
    const { columnOf } = await load([epic('backlog'), ticket('T-1', { parent: 'E' })]);
    expect(columnOf('E')).toBe('backlog');
  });

  it('is the first column when no column is started', async () => {
    const { columnOf } = await load(under('backlog', 'done'), false);
    expect(columnOf('E')).toBe('backlog');
  });
});
