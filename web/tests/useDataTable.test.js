// @vitest-environment happy-dom
import { ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDataTable } from '@/composables/useDataTable.js';

const base = {
  itemValue: 'id',
  headers: [{ key: 'p', title: 'P' }],
  sortBy: [],
  mustSort: false,
  customKeySort: {},
  stack: false,
};

// Builds the table's rows over the props, and returns them with the calls the handlers made.
const table = (props) => {
  const onSort = vi.fn();
  const onRow = vi.fn();
  const rows = useDataTable({ ...base, ...props }, ref(undefined), onSort, onRow);
  return { rows, onSort, onRow };
};
const ordered = (items, sortBy, customKeySort = {}) =>
  table({ items, sortBy, customKeySort }).rows.shown.value.map((item) => item.p);

beforeEach(() => {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});

describe('the order of the shown rows', () => {
  const rows = [{ p: 10 }, { p: 9 }, { p: '' }, { p: 2 }];

  it('compares numbers and numeric text as numbers', () => {
    expect(ordered([{ p: 10 }, { p: 9 }], [{ key: 'p', order: 'asc' }])).toEqual([9, 10]);
    expect(ordered([{ p: '10' }, { p: '9' }], [{ key: 'p', order: 'asc' }])).toEqual(['9', '10']);
  });

  it('compares text with numeric parts by value, ignoring case', () => {
    expect(ordered([{ p: 'DEV-0010' }, { p: 'DEV-0009' }], [{ key: 'p', order: 'asc' }])).toEqual([
      'DEV-0009',
      'DEV-0010',
    ]);
    expect(ordered([{ p: 'b' }, { p: 'A' }], [{ key: 'p', order: 'asc' }])).toEqual(['A', 'b']);
  });

  it('puts empty values last in both directions', () => {
    expect(ordered(rows, [{ key: 'p', order: 'desc' }])).toEqual([10, 9, 2, '']);
    expect(ordered(rows, [{ key: 'p', order: 'asc' }])).toEqual([2, 9, 10, '']);
  });

  it('keeps ties in arrival order', () => {
    const ties = [
      { id: 'a', p: 1 },
      { id: 'b', p: 1 },
    ];
    for (const order of ['asc', 'desc']) {
      expect(table({ items: ties, sortBy: [{ key: 'p', order }] }).rows.shown.value.map((x) => x.id)).toEqual([
        'a',
        'b',
      ]);
    }
  });

  it('uses a custom comparison for its key', () => {
    const custom = { p: (a, b) => b - a };
    expect(ordered([{ p: 2 }, { p: 10 }, { p: 9 }], [{ key: 'p', order: 'asc' }], custom)).toEqual([10, 9, 2]);
  });

  it('never changes the items passed in', () => {
    const input = [{ p: 2 }, { p: 10 }, { p: 9 }];
    table({ items: input, sortBy: [{ key: 'p', order: 'desc' }] }).rows.shown.value;
    expect(input.map((item) => item.p)).toEqual([2, 10, 9]);
  });

  it('returns a copy when nothing sorts', () => {
    const input = [{ p: 2 }, { p: 10 }];
    const shown = table({ items: input, sortBy: [] }).rows.shown.value;
    expect(shown).not.toBe(input);
    expect(shown).toEqual(input);
  });

  it('sorts the same items twice without compounding the first sort', () => {
    const input = [{ p: 10 }, { p: 9 }, { p: 2 }];
    expect(ordered(input, [{ key: 'p', order: 'asc' }])).toEqual([2, 9, 10]);
    expect(ordered(input, [{ key: 'p', order: 'desc' }])).toEqual([10, 9, 2]);
  });
});

describe('the sort a pressed heading asks for', () => {
  const press = (sortBy, key, mustSort = false) => {
    const { rows, onSort } = table({ items: [], sortBy, mustSort });
    rows.sort(key);
    return onSort.mock.calls[0][0];
  };

  it('steps a heading ascending, then descending', () => {
    const first = press([], 'a');
    expect(first).toEqual([{ key: 'a', order: 'asc' }]);
    expect(press(first, 'a')).toEqual([{ key: 'a', order: 'desc' }]);
  });

  it('clears the sort on a third press without mustSort', () => {
    expect(press([{ key: 'a', order: 'desc' }], 'a')).toEqual([]);
  });

  it('returns to ascending on a third press with mustSort', () => {
    expect(press([{ key: 'a', order: 'desc' }], 'a', true)).toEqual([{ key: 'a', order: 'asc' }]);
  });

  it('sorts another heading ascending', () => {
    expect(press([{ key: 'a', order: 'desc' }], 'b')).toEqual([{ key: 'b', order: 'asc' }]);
  });
});
