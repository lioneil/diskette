// @vitest-environment happy-dom
import { nextTick, reactive, ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDataTable } from '@/composables/useDataTable.js';

const base = {
  itemValue: 'id',
  headers: [{ key: 'p', title: 'P' }],
  sortBy: [],
  mustSort: false,
  customKeySort: {},
  stack: false,
  page: 1,
  itemsPerPage: 10,
  loading: false,
};

// Builds the table's rows over the props, and returns them with the calls the handlers made.
const table = (props) => {
  const onSort = vi.fn();
  const onRow = vi.fn();
  const onPage = vi.fn();
  const onItemsPerPage = vi.fn();
  const state = reactive({ ...base, ...props });
  const rows = useDataTable(state, ref(undefined), onSort, onRow, onPage, onItemsPerPage);
  return { rows, state, onSort, onRow, onPage, onItemsPerPage };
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

describe('the pages of the rows', () => {
  const many = (count) => Array.from({ length: count }, (_, i) => ({ id: `r${i + 1}`, p: i + 1 }));

  it('shows the rows of the current page', () => {
    const { rows } = table({ items: many(120), page: 2, itemsPerPage: 50, sortBy: [{ key: 'p', order: 'asc' }] });
    expect(rows.shown.value.map((item) => item.p)).toEqual(Array.from({ length: 50 }, (_, i) => 51 + i));
  });

  it('sorts across every page', () => {
    const { rows } = table({ items: many(120), page: 1, itemsPerPage: 50, sortBy: [{ key: 'p', order: 'desc' }] });
    expect(rows.shown.value[0].p).toBe(120);
  });

  it('counts the pages', () => {
    expect(table({ items: many(120), itemsPerPage: 50 }).rows.pageCount.value).toBe(3);
    expect(table({ items: [], itemsPerPage: 50 }).rows.pageCount.value).toBe(1);
  });

  it('moves to the last page when the rows shrink', async () => {
    const { state, onPage } = table({ items: many(183), page: 4, itemsPerPage: 50 });
    expect(onPage).not.toHaveBeenCalled();
    state.items = many(120);
    await nextTick();
    expect(onPage).toHaveBeenCalledWith(3);
  });

  it('keeps the page while loading', async () => {
    const { state, onPage } = table({ items: many(183), page: 4, itemsPerPage: 50, loading: true });
    state.items = many(120);
    await nextTick();
    expect(onPage).not.toHaveBeenCalled();
  });

  it('starts again from page 1 on a new sort', async () => {
    const { state, onPage } = table({ items: many(120), page: 3, itemsPerPage: 50 });
    state.sortBy = [{ key: 'p', order: 'asc' }];
    await nextTick();
    expect(onPage).toHaveBeenCalledTimes(1);
    expect(onPage).toHaveBeenCalledWith(1);
  });

  it('starts again from page 1 on a new page size', async () => {
    const { state, onPage } = table({ items: many(120), page: 3, itemsPerPage: 25 });
    state.itemsPerPage = 50;
    await nextTick();
    expect(onPage).toHaveBeenCalledWith(1);
  });

  it('calls nothing when already on page 1', async () => {
    const { state, onPage } = table({ items: many(120), page: 1, itemsPerPage: 25 });
    state.sortBy = [{ key: 'p', order: 'asc' }];
    state.itemsPerPage = 50;
    await nextTick();
    expect(onPage).not.toHaveBeenCalled();
  });

  it('moves no focus for a page change from outside after a press on the current page', async () => {
    const root = document.createElement('div');
    root.innerHTML = `<table><tbody>${'<tr tabindex="-1"></tr>'.repeat(10)}</tbody></table>`;
    const first = root.querySelector('tbody > tr');
    first.focus = vi.fn();
    const state = reactive({ ...base, items: many(120), page: 2, itemsPerPage: 10 });
    const rows = useDataTable(state, ref(root), vi.fn(), vi.fn(), vi.fn(), vi.fn());
    rows.setPage(2);
    state.page = 3;
    await nextTick();
    expect(first.focus).not.toHaveBeenCalled();
  });

  it('focuses the first row once a page change from the footer arrives', async () => {
    const root = document.createElement('div');
    root.innerHTML = `<table><tbody>${'<tr tabindex="-1"></tr>'.repeat(10)}</tbody></table>`;
    const first = root.querySelector('tbody > tr');
    first.focus = vi.fn();
    const state = reactive({ ...base, items: many(120), page: 2, itemsPerPage: 10 });
    const rows = useDataTable(state, ref(root), vi.fn(), vi.fn(), vi.fn(), vi.fn());
    rows.setPage(3);
    state.page = 3;
    await nextTick();
    expect(first.focus).toHaveBeenCalledTimes(1);
  });

  it('passes the page size on', () => {
    const { rows, onItemsPerPage } = table({ items: many(120) });
    rows.setItemsPerPage(25);
    expect(onItemsPerPage).toHaveBeenCalledWith(25);
  });

  it('moves Home and End within the page', () => {
    const root = document.createElement('div');
    root.innerHTML = '<table><tbody>' + '<tr tabindex="-1"></tr>'.repeat(2) + '</tbody></table>';
    document.body.append(root);
    const state = reactive({ ...base, items: many(5), page: 2, itemsPerPage: 2 });
    const { onKeydown, shown } = useDataTable(state, ref(root), vi.fn(), vi.fn(), vi.fn(), vi.fn());
    expect(shown.value.map((item) => item.id)).toEqual(['r3', 'r4']);
    const first = root.querySelectorAll('tr')[0];
    first.focus();
    onKeydown({ key: 'End', target: first, currentTarget: first, preventDefault() {} }, shown.value[0], 0);
    expect(document.activeElement).toBe(root.querySelectorAll('tr')[1]);
    root.remove();
  });
});
