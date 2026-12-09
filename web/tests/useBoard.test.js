import { beforeEach, describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { useBoard } from '@/composables/useBoard.js';
import { useMeta } from '@/composables/useMeta.js';

const { tickets, ordered, isResolved, isHidden, isStarted } = useBoard();

describe('useBoard ordered', () => {
  beforeEach(() => {
    tickets.value = [];
  });

  it('follows rank after the tickets are replaced', async () => {
    tickets.value = [
      { code: 'ABC-0001', column: 'todo', rank: 2048 },
      { code: 'ABC-0002', column: 'todo', rank: 1024 },
    ];
    expect(ordered.value.map((t) => t.code)).toEqual(['ABC-0002', 'ABC-0001']);
    tickets.value = [
      { code: 'ABC-0001', column: 'todo', rank: 1 },
      { code: 'ABC-0002', column: 'todo' },
      { code: 'ABC-0003', column: 'done', rank: 5 },
    ];
    await nextTick();
    expect(ordered.value.map((t) => t.code)).toEqual(['ABC-0001', 'ABC-0003', 'ABC-0002']);
  });

  it('leaves the tickets array as the server sent it', () => {
    tickets.value = [
      { code: 'ABC-0001', column: 'todo', rank: 2048 },
      { code: 'ABC-0002', column: 'todo', rank: 1024 },
    ];
    expect(ordered.value).not.toBe(tickets.value);
    expect(tickets.value[0].code).toBe('ABC-0001');
  });
});

describe('useBoard isResolved and isHidden', () => {
  it('follow the resolved and hidden flags of the project columns', () => {
    useMeta().meta.value = {
      columns: [{ name: 'todo' }, { name: 'done', resolved: true }, { name: 'archive', resolved: true, hidden: true }],
    };
    expect(isResolved('done')).toBe(true);
    expect(isResolved('archive')).toBe(true);
    expect(isResolved('todo')).toBe(false);
    expect(isResolved('unknown')).toBe(false);
    expect(isHidden('archive')).toBe(true);
    expect(isHidden('done')).toBe(false);
    expect(isHidden('unknown')).toBe(false);
  });

  it('follow the columns when they load', () => {
    useMeta().meta.value = { columns: [{ name: 'todo' }] };
    expect(isResolved('todo')).toBe(false);
    useMeta().meta.value = { columns: [{ name: 'todo', resolved: true, hidden: true }] };
    expect(isResolved('todo')).toBe(true);
    expect(isHidden('todo')).toBe(true);
  });
});

describe('useBoard columnDot', () => {
  it('names a lane token for each known column', () => {
    const { columnDot } = useBoard();
    expect(['backlog', 'todo', 'in-progress', 'review', 'done'].map(columnDot)).toEqual([
      'var(--lane-backlog)',
      'var(--lane-todo)',
      'var(--lane-in-progress)',
      'var(--lane-review)',
      'var(--lane-done)',
    ]);
  });

  it('keeps the secondary color for a column it does not know', () => {
    const { columnDot } = useBoard();
    expect(columnDot('qa')).toBe('var(--secondary)');
  });
});

describe('useBoard isStarted', () => {
  it('follows the started flag of the project columns', () => {
    useMeta().meta.value = {
      columns: [{ name: 'todo' }, { name: 'review', started: true }, { name: 'done', resolved: true }],
    };
    expect(isStarted('review')).toBe(true);
    expect(isStarted('todo')).toBe(false);
  });
});
