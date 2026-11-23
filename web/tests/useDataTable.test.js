import { describe, expect, it } from 'vitest';
import { useDataTable } from '@/composables/useDataTable.js';

const { compareValues, sortItems, nextSortBy } = useDataTable();

const ordered = (items, sortBy, customKeySort) => sortItems(items, sortBy, customKeySort).map((item) => item.p);

describe('compareValues', () => {
  it('compares numbers as numbers', () => {
    expect(compareValues(9, 10)).toBeLessThan(0);
    expect(compareValues('9', '10')).toBeLessThan(0);
  });

  it('compares text with numeric parts', () => {
    expect(compareValues('DEV-0009', 'DEV-0010')).toBeLessThan(0);
    expect(compareValues('b', 'A')).toBeGreaterThan(0);
  });
});

describe('sortItems', () => {
  const rows = [{ p: 10 }, { p: 9 }, { p: '' }, { p: 2 }];

  it('puts empty values last in both directions', () => {
    expect(ordered(rows, [{ key: 'p', order: 'desc' }])).toEqual([10, 9, 2, '']);
    expect(ordered(rows, [{ key: 'p', order: 'asc' }])).toEqual([2, 9, 10, '']);
  });

  it('keeps ties in arrival order', () => {
    const ties = [
      { id: 'a', p: 1 },
      { id: 'b', p: 1 },
    ];
    expect(sortItems(ties, [{ key: 'p', order: 'asc' }]).map((x) => x.id)).toEqual(['a', 'b']);
    expect(sortItems(ties, [{ key: 'p', order: 'desc' }]).map((x) => x.id)).toEqual(['a', 'b']);
  });

  it('uses a custom comparison for its key', () => {
    const custom = { p: (a, b) => b - a };
    expect(ordered([{ p: 2 }, { p: 10 }, { p: 9 }], [{ key: 'p', order: 'asc' }], custom)).toEqual([10, 9, 2]);
  });

  it('never changes the items passed in', () => {
    const input = [{ p: 2 }, { p: 10 }, { p: 9 }];
    sortItems(input, [{ key: 'p', order: 'desc' }]);
    expect(input.map((item) => item.p)).toEqual([2, 10, 9]);
  });

  it('returns a copy when nothing sorts', () => {
    const input = [{ p: 2 }, { p: 10 }];
    const result = sortItems(input, []);
    expect(result).not.toBe(input);
    expect(result).toEqual(input);
  });

  it('sorts the same items twice without compounding the first sort', () => {
    const input = [{ p: 10 }, { p: 9 }, { p: 2 }];
    expect(ordered(input, [{ key: 'p', order: 'asc' }])).toEqual([2, 9, 10]);
    expect(ordered(input, [{ key: 'p', order: 'desc' }])).toEqual([10, 9, 2]);
  });
});

describe('nextSortBy', () => {
  it('steps a heading ascending, then descending', () => {
    const first = nextSortBy([], 'a', false);
    expect(first).toEqual([{ key: 'a', order: 'asc' }]);
    expect(nextSortBy(first, 'a', false)).toEqual([{ key: 'a', order: 'desc' }]);
  });

  it('clears the sort on a third press without mustSort', () => {
    expect(nextSortBy([{ key: 'a', order: 'desc' }], 'a', false)).toEqual([]);
  });

  it('returns to ascending on a third press with mustSort', () => {
    expect(nextSortBy([{ key: 'a', order: 'desc' }], 'a', true)).toEqual([{ key: 'a', order: 'asc' }]);
  });

  it('sorts another heading ascending', () => {
    expect(nextSortBy([{ key: 'a', order: 'desc' }], 'b', false)).toEqual([{ key: 'b', order: 'asc' }]);
  });
});
